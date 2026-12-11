/**
 * FITVITA Google Apps Script API
 * --------------------------------
 * Connects the FITVITA static frontend (GitHub Pages) to Google Sheets.
 *
 * Required Script Property:
 *   SPREADSHEET_ID = <your Google Spreadsheet ID>
 *
 * Sheets:
 *   Categories, Products, Settings
 */

var CONFIG = {
  SPREADSHEET_ID_PROPERTY: 'SPREADSHEET_ID',
  SHEETS: {
    CATEGORIES: 'Categories',
    PRODUCTS: 'Products',
    SETTINGS: 'Settings'
  }
};

var SCHEMAS = {
  Categories: ['id', 'name', 'slug', 'sort_order', 'is_active', 'theme_color'],
  Products: [
    'id',
    'category_id',
    'name',
    'description',
    'price',
    'image_url',
    'is_available',
    'sort_order',
    'created_at',
    'updated_at'
  ],
  Settings: ['key', 'value']
};

/* =========================
 * Entry points
 * ========================= */

function doGet(e) {
  return handleRequest_(e, 'GET');
}

function doPost(e) {
  return handleRequest_(e, 'POST');
}

/**
 * Optional one-time setup helper (run manually from Apps Script editor).
 * Creates required sheets and header rows if missing.
 */
function setupSpreadsheet() {
  var ss = getSpreadsheet_();
  Object.keys(SCHEMAS).forEach(function (sheetName) {
    var sheet = ss.getSheetByName(sheetName);
    if (!sheet) {
      sheet = ss.insertSheet(sheetName);
    }
    var headers = SCHEMAS[sheetName];
    var currentHeaders = sheet.getLastColumn() > 0
      ? sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0]
      : [];
    var needsHeaders = headers.some(function (h, i) { return String(currentHeaders[i] || '').trim() !== h; });
    if (needsHeaders) {
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
      sheet.setFrozenRows(1);
    }
  });

  ensureDefaultSettings_();
  return 'Spreadsheet setup complete.';
}

/* =========================
 * Routing
 * ========================= */

function handleRequest_(e, method) {
  try {
    var request = parseRequest_(e, method);
    var action = (request.action || '').trim();
    if (!action) {
      return errorResponse_('BAD_REQUEST', 'Missing "action" parameter.', 400);
    }

    var result = dispatchAction_(action, request, method);
    return okResponse_(result);
  } catch (err) {
    return handleError_(err);
  }
}

function parseRequest_(e, method) {
  var request = {
    action: '',
    data: {},
    query: {}
  };

  if (e && e.parameter) {
    request.query = e.parameter;
    request.action = e.parameter.action || '';
  }

  if (method === 'POST') {
    var body = parseJsonBody_(e);
    request.data = body.data || body.payload || (body.item || {});
    // If the body contains a flat payload (common case), merge it in.
    if (!body.data && !body.payload && !body.item) {
      request.data = body;
    }
    request.action = body.action || request.action;
  }

  // GET convenience: allow simple params as data.
  if (method === 'GET') {
    request.data = request.query;
  }

  return request;
}

function parseJsonBody_(e) {
  var raw = e && e.postData && e.postData.contents ? e.postData.contents : '';
  if (!raw) return {};
  try {
    var parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (error) {
    throw apiError_('INVALID_JSON', 'Request body must be valid JSON.', 400);
  }
}

function dispatchAction_(action, request, method) {
  var routes = {
    'health': function () { return { status: 'ok', service: 'fitvita-api' }; },

    // Reads
    'categories.list': function () { return listCategories_(request.query); },
    'products.list': function () { return listProducts_(request.query); },
    'settings.list': function () { return listSettings_(); },

    // Categories
    'categories.create': function () { assertMethod_(method, ['POST']); return createCategory_(request.data); },
    'categories.update': function () { assertMethod_(method, ['POST']); return updateCategory_(request.data); },
    'categories.delete': function () { assertMethod_(method, ['POST']); return deleteCategory_(request.data); },

    // Products
    'products.create': function () { assertMethod_(method, ['POST']); return createProduct_(request.data); },
    'products.update': function () { assertMethod_(method, ['POST']); return updateProduct_(request.data); },
    'products.delete': function () { assertMethod_(method, ['POST']); return deleteProduct_(request.data); },

    // Settings
    'settings.update': function () { assertMethod_(method, ['POST']); return updateSettings_(request.data); }
  };

  var handler = routes[action];
  if (!handler) {
    throw apiError_('NOT_FOUND', 'Unknown action: ' + action, 404);
  }
  return handler();
}

function assertMethod_(method, allowed) {
  if (allowed.indexOf(method) === -1) {
    throw apiError_('METHOD_NOT_ALLOWED', 'Use ' + allowed.join(' or ') + ' for this action.', 405);
  }
}

/* =========================
 * Categories
 * ========================= */

function listCategories_(query) {
  var includeInactive = String((query && query.include_inactive) || '').toLowerCase() === 'true';
  var rows = readSheetObjects_(CONFIG.SHEETS.CATEGORIES);
  var categories = rows.map(normalizeCategoryOut_);

  if (!includeInactive) {
    categories = categories.filter(function (c) { return c.is_active === true; });
  }

  categories.sort(function (a, b) {
    var ao = Number(a.sort_order || 0);
    var bo = Number(b.sort_order || 0);
    if (ao !== bo) return ao - bo;
    return String(a.name || '').localeCompare(String(b.name || ''), 'fa');
  });

  return { categories: categories };
}

function createCategory_(data) {
  var input = normalizeCategoryInput_(data, true);
  var sheet = getSheet_(CONFIG.SHEETS.CATEGORIES);
  var rows = readSheetObjects_(CONFIG.SHEETS.CATEGORIES);

  if (findRowById_(rows, input.id)) {
    throw apiError_('CONFLICT', 'Category with this id already exists.', 409);
  }
  if (findRowByField_(rows, 'slug', input.slug)) {
    throw apiError_('CONFLICT', 'Category slug already exists.', 409);
  }

  input.id = input.id || generateId_('cat');
  input.is_active = input.is_active !== false;
  if (input.sort_order === '' || input.sort_order === null || typeof input.sort_order === 'undefined') {
    input.sort_order = nextSortOrder_(rows);
  }

  appendObject_(sheet, CONFIG.SHEETS.CATEGORIES, input);
  return { category: normalizeCategoryOut_(input) };
}

function updateCategory_(data) {
  var id = requiredString_(data.id, 'id');
  var existing = getObjectById_(CONFIG.SHEETS.CATEGORIES, id);
  if (!existing) throw apiError_('NOT_FOUND', 'Category not found.', 404);

  var patch = normalizeCategoryInput_(data, false);
  if (patch.slug && patch.slug !== existing.slug) {
    var rows = readSheetObjects_(CONFIG.SHEETS.CATEGORIES);
    var conflict = rows.some(function (r) { return r.id !== id && String(r.slug) === String(patch.slug); });
    if (conflict) throw apiError_('CONFLICT', 'Category slug already exists.', 409);
  }

  var merged = mergeObjects_(existing, patch);
  merged.id = id;
  writeObjectById_(CONFIG.SHEETS.CATEGORIES, id, merged);
  return { category: normalizeCategoryOut_(merged) };
}

function deleteCategory_(data) {
  var id = requiredString_(data.id, 'id');
  var existing = getObjectById_(CONFIG.SHEETS.CATEGORIES, id);
  if (!existing) throw apiError_('NOT_FOUND', 'Category not found.', 404);

  // Prevent orphaned products unless caller explicitly forces.
  var force = toBoolean_(data.force, false);
  var products = readSheetObjects_(CONFIG.SHEETS.PRODUCTS);
  var linked = products.filter(function (p) { return String(p.category_id) === String(id); });
  if (linked.length > 0 && !force) {
    throw apiError_('CONFLICT', 'Category has products. Move/delete products first, or pass force=true.', 409);
  }

  if (linked.length > 0 && force) {
    // Soft-detach by clearing category_id (keeps records visible for admin cleanup).
    linked.forEach(function (p) {
      p.category_id = '';
      p.updated_at = nowIso_();
      writeObjectById_(CONFIG.SHEETS.PRODUCTS, p.id, p);
    });
  }

  deleteRowById_(CONFIG.SHEETS.CATEGORIES, id);
  return { deleted: true, id: id };
}

function normalizeCategoryInput_(data, isCreate) {
  var src = data || {};
  var out = {};

  if (isCreate || typeof src.id !== 'undefined') out.id = optionalString_(src.id);
  if (isCreate || typeof src.name !== 'undefined') out.name = isCreate ? requiredString_(src.name, 'name') : optionalString_(src.name);
  if (isCreate || typeof src.slug !== 'undefined') out.slug = isCreate ? slugify_(src.slug || src.name) : (src.slug ? slugify_(src.slug) : optionalString_(src.slug));
  if (isCreate || typeof src.sort_order !== 'undefined') out.sort_order = toIntegerOrEmpty_(src.sort_order, 'sort_order');
  if (isCreate || typeof src.is_active !== 'undefined') out.is_active = toBoolean_(src.is_active, true);
  if (isCreate || typeof src.theme_color !== 'undefined') out.theme_color = normalizeThemeColor_(src.theme_color);

  if (isCreate) {
    if (!out.name) throw apiError_('VALIDATION_ERROR', 'Field "name" is required.', 400);
    if (!out.slug) throw apiError_('VALIDATION_ERROR', 'Field "slug" is required.', 400);
  }

  if (typeof out.name !== 'undefined' && out.name === '') {
    throw apiError_('VALIDATION_ERROR', 'Field "name" cannot be empty.', 400);
  }
  if (typeof out.slug !== 'undefined' && out.slug === '') {
    throw apiError_('VALIDATION_ERROR', 'Field "slug" cannot be empty.', 400);
  }

  return out;
}

function normalizeCategoryOut_(row) {
  return {
    id: String(row.id || ''),
    name: String(row.name || ''),
    slug: String(row.slug || ''),
    sort_order: toIntegerOrEmpty_(row.sort_order, 'sort_order'),
    is_active: toBoolean_(row.is_active, false),
    theme_color: normalizeThemeColor_(row.theme_color)
  };
}

/* =========================
 * Products
 * ========================= */

function listProducts_(query) {
  var categoryId = optionalString_(query && query.category_id);
  var includeUnavailable = String((query && query.include_unavailable) || '').toLowerCase() === 'true';
  var rows = readSheetObjects_(CONFIG.SHEETS.PRODUCTS);
  var products = rows.map(normalizeProductOut_);

  if (categoryId) {
    products = products.filter(function (p) { return p.category_id === categoryId; });
  }
  if (!includeUnavailable) {
    products = products.filter(function (p) { return p.is_available === true; });
  }

  // Default stable sort for admin/API; public menu sorts alphabetically by Persian name on frontend.
  products.sort(function (a, b) {
    var ao = Number(a.sort_order || 0);
    var bo = Number(b.sort_order || 0);
    if (ao !== bo) return ao - bo;
    return String(a.name || '').localeCompare(String(b.name || ''), 'fa');
  });

  return { products: products };
}

function createProduct_(data) {
  var input = normalizeProductInput_(data, true);
  ensureCategoryExists_(input.category_id);

  var sheet = getSheet_(CONFIG.SHEETS.PRODUCTS);
  var rows = readSheetObjects_(CONFIG.SHEETS.PRODUCTS);

  if (findRowById_(rows, input.id)) {
    throw apiError_('CONFLICT', 'Product with this id already exists.', 409);
  }

  input.id = input.id || generateId_('prd');
  input.is_available = input.is_available !== false;
  if (input.sort_order === '' || input.sort_order === null || typeof input.sort_order === 'undefined') {
    input.sort_order = nextSortOrder_(rows.filter(function (r) { return String(r.category_id) === String(input.category_id); }));
  }
  input.created_at = nowIso_();
  input.updated_at = input.created_at;

  appendObject_(sheet, CONFIG.SHEETS.PRODUCTS, input);
  return { product: normalizeProductOut_(input) };
}

function updateProduct_(data) {
  var id = requiredString_(data.id, 'id');
  var existing = getObjectById_(CONFIG.SHEETS.PRODUCTS, id);
  if (!existing) throw apiError_('NOT_FOUND', 'Product not found.', 404);

  var patch = normalizeProductInput_(data, false);
  if (typeof patch.category_id !== 'undefined' && patch.category_id !== '') {
    ensureCategoryExists_(patch.category_id);
  }

  var merged = mergeObjects_(existing, patch);
  merged.id = id;
  merged.updated_at = nowIso_();
  if (!merged.created_at) merged.created_at = nowIso_();
  writeObjectById_(CONFIG.SHEETS.PRODUCTS, id, merged);
  return { product: normalizeProductOut_(merged) };
}

function deleteProduct_(data) {
  var id = requiredString_(data.id, 'id');
  var existing = getObjectById_(CONFIG.SHEETS.PRODUCTS, id);
  if (!existing) throw apiError_('NOT_FOUND', 'Product not found.', 404);

  deleteRowById_(CONFIG.SHEETS.PRODUCTS, id);
  return { deleted: true, id: id };
}

function ensureCategoryExists_(categoryId) {
  var id = requiredString_(categoryId, 'category_id');
  var category = getObjectById_(CONFIG.SHEETS.CATEGORIES, id);
  if (!category) {
    throw apiError_('VALIDATION_ERROR', 'category_id does not reference an existing category.', 400);
  }
  return category;
}

function normalizeProductInput_(data, isCreate) {
  var src = data || {};
  var out = {};

  if (isCreate || typeof src.id !== 'undefined') out.id = optionalString_(src.id);
  if (isCreate || typeof src.category_id !== 'undefined') out.category_id = isCreate ? requiredString_(src.category_id, 'category_id') : optionalString_(src.category_id);
  if (isCreate || typeof src.name !== 'undefined') out.name = isCreate ? requiredString_(src.name, 'name') : optionalString_(src.name);
  if (isCreate || typeof src.description !== 'undefined') out.description = optionalString_(src.description);
  if (isCreate || typeof src.price !== 'undefined') out.price = isCreate ? requiredInteger_(src.price, 'price', { min: 0 }) : toIntegerOrEmpty_(src.price, 'price', { min: 0 });
  if (isCreate || typeof src.image_url !== 'undefined') out.image_url = optionalString_(src.image_url);
  if (isCreate || typeof src.is_available !== 'undefined') out.is_available = toBoolean_(src.is_available, true);
  if (isCreate || typeof src.sort_order !== 'undefined') out.sort_order = toIntegerOrEmpty_(src.sort_order, 'sort_order');
  if (isCreate || typeof src.created_at !== 'undefined') out.created_at = optionalString_(src.created_at);
  if (isCreate || typeof src.updated_at !== 'undefined') out.updated_at = optionalString_(src.updated_at);

  if (typeof out.name !== 'undefined' && out.name === '') {
    throw apiError_('VALIDATION_ERROR', 'Field "name" cannot be empty.', 400);
  }
  if (typeof out.category_id !== 'undefined' && out.category_id === '') {
    throw apiError_('VALIDATION_ERROR', 'Field "category_id" cannot be empty.', 400);
  }

  return out;
}

function normalizeProductOut_(row) {
  return {
    id: String(row.id || ''),
    category_id: String(row.category_id || ''),
    name: String(row.name || ''),
    description: String(row.description || ''),
    price: toIntegerOrEmpty_(row.price, 'price', { min: 0 }),
    image_url: String(row.image_url || ''),
    is_available: toBoolean_(row.is_available, false),
    sort_order: toIntegerOrEmpty_(row.sort_order, 'sort_order'),
    created_at: String(row.created_at || ''),
    updated_at: String(row.updated_at || '')
  };
}

/* =========================
 * Settings
 * ========================= */

function listSettings_() {
  var rows = readSheetObjects_(CONFIG.SHEETS.SETTINGS);
  var settings = {};
  rows.forEach(function (row) {
    var key = String(row.key || '').trim();
    if (!key) return;
    settings[key] = row.value === null || typeof row.value === 'undefined' ? '' : String(row.value);
  });
  return { settings: settings, rows: rows.map(function (r) { return { key: String(r.key || ''), value: String(r.value || '') }; }) };
}

function updateSettings_(data) {
  var src = data || {};
  var updates = {};

  if (src.key) {
    updates[String(src.key)] = typeof src.value === 'undefined' ? '' : String(src.value);
  } else if (src.settings && typeof src.settings === 'object') {
    Object.keys(src.settings).forEach(function (key) {
      updates[String(key)] = typeof src.settings[key] === 'undefined' ? '' : String(src.settings[key]);
    });
  } else {
    // Treat flat object as key/value map (excluding action fields).
    Object.keys(src).forEach(function (key) {
      if (key === 'action') return;
      if (typeof src[key] === 'object') return;
      updates[String(key)] = String(src[key]);
    });
  }

  var keys = Object.keys(updates).filter(function (k) { return String(k).trim() !== ''; });
  if (keys.length === 0) {
    throw apiError_('VALIDATION_ERROR', 'No settings provided to update.', 400);
  }

  var sheet = getSheet_(CONFIG.SHEETS.SETTINGS);
  var rows = readSheetObjects_(CONFIG.SHEETS.SETTINGS);
  var now = nowIso_();

  keys.forEach(function (key) {
    var existing = rows.find(function (r) { return String(r.key) === String(key); });
    if (existing) {
      writeObjectByKey_(CONFIG.SHEETS.SETTINGS, 'key', key, { key: key, value: updates[key] });
    } else {
      appendObject_(sheet, CONFIG.SHEETS.SETTINGS, { key: key, value: updates[key] });
    }
  });

  // Optional: store updated timestamp if you want it in settings.
  var result = listSettings_();
  result.updated_at = now;
  return result;
}

function ensureDefaultSettings_() {
  var sheet = getSheet_(CONFIG.SHEETS.SETTINGS);
  var rows = readSheetObjects_(CONFIG.SHEETS.SETTINGS);
  var existingKeys = rows.map(function (r) { return String(r.key || ''); });
  var defaults = {
    cafe_name: 'FITVITA',
    tagline: 'Healthy Food · Better You',
    phone: '',
    instagram: ''
  };

  Object.keys(defaults).forEach(function (key) {
    if (existingKeys.indexOf(key) === -1) {
      appendObject_(sheet, CONFIG.SHEETS.SETTINGS, { key: key, value: defaults[key] });
    }
  });
}

/* =========================
 * Sheet / object helpers
 * ========================= */

function getSpreadsheet_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty(CONFIG.SPREADSHEET_ID_PROPERTY);
  if (!id) {
    throw apiError_(
      'CONFIG_ERROR',
      'Missing Script Property "' + CONFIG.SPREADSHEET_ID_PROPERTY + '". Set it to your Google Spreadsheet ID.',
      500
    );
  }
  return SpreadsheetApp.openById(id);
}

function getSheet_(sheetName) {
  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    throw apiError_('CONFIG_ERROR', 'Sheet not found: ' + sheetName + '. Run setupSpreadsheet() first.', 500);
  }
  return sheet;
}

function readSheetObjects_(sheetName) {
  var sheet = getSheet_(sheetName);
  var values = sheet.getDataRange().getValues();
  if (!values || values.length === 0) return [];

  var headers = values[0].map(function (h) { return String(h || '').trim(); });
  var objects = [];

  for (var i = 1; i < values.length; i++) {
    var row = values[i];
    var isEmpty = row.every(function (cell) { return cell === '' || cell === null || typeof cell === 'undefined'; });
    if (isEmpty) continue;

    var obj = { _rowIndex: i + 1 };
    headers.forEach(function (header, idx) {
      if (!header) return;
      obj[header] = row[idx];
    });
    objects.push(obj);
  }

  return objects;
}

function appendObject_(sheet, sheetName, obj) {
  var headers = SCHEMAS[sheetName];
  var row = headers.map(function (header) {
    return typeof obj[header] === 'undefined' ? '' : obj[header];
  });
  sheet.appendRow(row);
}

function getObjectById_(sheetName, id) {
  var rows = readSheetObjects_(sheetName);
  return findRowById_(rows, id);
}

function findRowById_(rows, id) {
  return rows.find(function (row) { return String(row.id) === String(id); }) || null;
}

function findRowByField_(rows, field, value) {
  return rows.find(function (row) { return String(row[field]) === String(value); }) || null;
}

function writeObjectById_(sheetName, id, obj) {
  writeObjectByKey_(sheetName, 'id', id, obj);
}

function writeObjectByKey_(sheetName, keyField, keyValue, obj) {
  var sheet = getSheet_(sheetName);
  var rows = readSheetObjects_(sheetName);
  var target = rows.find(function (row) { return String(row[keyField]) === String(keyValue); });
  if (!target) throw apiError_('NOT_FOUND', 'Record not found for ' + keyField + '=' + keyValue, 404);

  var headers = SCHEMAS[sheetName];
  var row = headers.map(function (header) {
    return typeof obj[header] === 'undefined' ? '' : obj[header];
  });
  sheet.getRange(target._rowIndex, 1, 1, headers.length).setValues([row]);
}

function deleteRowById_(sheetName, id) {
  var sheet = getSheet_(sheetName);
  var rows = readSheetObjects_(sheetName);
  var target = findRowById_(rows, id);
  if (!target) throw apiError_('NOT_FOUND', 'Record not found: ' + id, 404);
  sheet.deleteRow(target._rowIndex);
}

function mergeObjects_(existing, patch) {
  var out = {};
  Object.keys(existing).forEach(function (key) {
    if (key === '_rowIndex') return;
    out[key] = existing[key];
  });
  Object.keys(patch || {}).forEach(function (key) {
    if (typeof patch[key] === 'undefined') return;
    out[key] = patch[key];
  });
  return out;
}

/* =========================
 * Validation / utils
 * ========================= */

function requiredString_(value, fieldName) {
  var str = optionalString_(value);
  if (!str) {
    throw apiError_('VALIDATION_ERROR', 'Field "' + fieldName + '" is required.', 400);
  }
  return str;
}

function optionalString_(value) {
  if (value === null || typeof value === 'undefined') return '';
  return String(value).trim();
}

function requiredInteger_(value, fieldName, options) {
  var num = toIntegerOrEmpty_(value, fieldName, options);
  if (num === '') {
    throw apiError_('VALIDATION_ERROR', 'Field "' + fieldName + '" must be an integer.', 400);
  }
  return num;
}

function toIntegerOrEmpty_(value, fieldName, options) {
  if (value === '' || value === null || typeof value === 'undefined') return '';
  var num = Number(value);
  if (!Number.isFinite(num) || Math.floor(num) !== num) {
    throw apiError_('VALIDATION_ERROR', 'Field "' + fieldName + '" must be an integer.', 400);
  }
  if (options && typeof options.min === 'number' && num < options.min) {
    throw apiError_('VALIDATION_ERROR', 'Field "' + fieldName + '" must be >= ' + options.min + '.', 400);
  }
  if (options && typeof options.max === 'number' && num > options.max) {
    throw apiError_('VALIDATION_ERROR', 'Field "' + fieldName + '" must be <= ' + options.max + '.', 400);
  }
  return num;
}

function toBoolean_(value, defaultValue) {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value !== 0;
  var str = String(value === null || typeof value === 'undefined' ? '' : value).trim().toLowerCase();
  if (str === 'true' || str === '1' || str === 'yes') return true;
  if (str === 'false' || str === '0' || str === 'no') return false;
  return Boolean(defaultValue);
}

function slugify_(value) {
  var str = optionalString_(value).toLowerCase();
  if (!str) return '';
  // Keep Latin letters/numbers, Persian letters, spaces, and hyphens.
  str = str.replace(/[^\u0600-\u06FFa-z0-9\s-]/g, '');
  str = str.replace(/\s+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
  return str;
}

function normalizeThemeColor_(value) {
  var v = optionalString_(value).toLowerCase();
  if (!v) return '';
  var allowed = ['cream', 'green', 'espresso', 'leaf', 'gold', 'dark'];
  if (allowed.indexOf(v) !== -1) return v;
  // Allow hex colors (#abc or #aabbcc)
  if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v)) return v;
  throw apiError_('VALIDATION_ERROR', 'Invalid theme_color value.', 400);
}

function nextSortOrder_(rows) {
  var max = 0;
  (rows || []).forEach(function (row) {
    var n = Number(row.sort_order);
    if (Number.isFinite(n) && n > max) max = n;
  });
  return max + 1;
}

function generateId_(prefix) {
  var raw = Utilities.getUuid().replace(/-/g, '').slice(0, 12);
  return prefix + '_' + raw;
}

function nowIso_() {
  return new Date().toISOString();
}

/* =========================
 * Responses / errors
 * ========================= */

function okResponse_(data) {
  return jsonResponse_({ ok: true, data: data });
}

function errorResponse_(code, message, status, details) {
  var body = {
    ok: false,
    error: {
      code: code || 'ERROR',
      message: message || 'Unexpected error.'
    }
  };
  if (typeof details !== 'undefined') body.error.details = details;
  // Status is included in body for clients; Apps Script web apps don't expose HTTP status codes reliably.
  body.error.status = status || 500;
  return jsonResponse_(body);
}

function apiError_(code, message, status, details) {
  var err = new Error(message || code);
  err.isApiError = true;
  err.code = code;
  err.status = status || 500;
  err.details = details;
  return err;
}

function handleError_(err) {
  if (err && err.isApiError) {
    return errorResponse_(err.code, err.message, err.status, err.details);
  }
  var message = (err && err.message) ? err.message : 'Unexpected server error.';
  return errorResponse_('INTERNAL_ERROR', message, 500);
}

function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
