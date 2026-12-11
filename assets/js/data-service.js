/**
 * FITVITA shared data service.
 *
 * This adapter isolates the frontend from the storage backend.
 * Current backend target: Google Apps Script Web App (Google Sheets).
 *
 * If no API URL is configured, callers can fall back to demo data.
 */
(function () {
  "use strict";

  var config = window.FITVITA_CONFIG || {};

  function getApiUrl() {
    return String(config.GOOGLE_APPS_SCRIPT_URL || "").trim();
  }

  function isApiConfigured() {
    return getApiUrl().length > 0;
  }

  function buildUrl(action, params) {
    var base = getApiUrl();
    if (!base) {
      throw createError("CONFIG_ERROR", "Google Apps Script URL is not configured.");
    }

    var url = new URL(base);
    url.searchParams.set("action", action);

    if (params && typeof params === "object") {
      Object.keys(params).forEach(function (key) {
        var value = params[key];
        if (value === undefined || value === null || value === "") return;
        url.searchParams.set(key, String(value));
      });
    }

    return url.toString();
  }

  function createError(code, message, details) {
    var error = new Error(message || code || "Unknown error");
    error.code = code || "ERROR";
    if (details !== undefined) error.details = details;
    return error;
  }

  function withTimeout(promise, ms) {
    var timeoutMs = Number(ms || config.REQUEST_TIMEOUT_MS || 12000);
    var timer;
    var timeoutPromise = new Promise(function (_, reject) {
      timer = window.setTimeout(function () {
        reject(createError("TIMEOUT", "Request timed out."));
      }, timeoutMs);
    });

    return Promise.race([promise, timeoutPromise]).finally(function () {
      window.clearTimeout(timer);
    });
  }

  async function parseJsonResponse(response) {
    var text = await response.text();
    if (!text) {
      throw createError("EMPTY_RESPONSE", "Server returned an empty response.");
    }

    try {
      return JSON.parse(text);
    } catch (error) {
      throw createError("INVALID_JSON", "Server returned invalid JSON.", { raw: text.slice(0, 300) });
    }
  }

  async function request(action, options) {
    if (!isApiConfigured()) {
      throw createError("CONFIG_ERROR", "Google Apps Script URL is not configured.");
    }

    var opts = options || {};
    var method = (opts.method || "GET").toUpperCase();
    var params = opts.params || {};
    var body = opts.body;
    var url = buildUrl(action, method === "GET" ? params : undefined);

    var fetchOptions = {
      method: method,
      // Keep request simple for Apps Script web apps.
      redirect: "follow"
    };

    if (method !== "GET") {
      // Use text/plain to avoid unnecessary CORS preflight.
      fetchOptions.headers = { "Content-Type": "text/plain;charset=utf-8" };
      fetchOptions.body = JSON.stringify(Object.assign({ action: action }, body || {}));
    }

    var response = await withTimeout(fetch(url, fetchOptions), config.REQUEST_TIMEOUT_MS);
    var payload = await parseJsonResponse(response);

    if (!payload || payload.ok !== true) {
      var err = (payload && payload.error) || {};
      throw createError(err.code || "API_ERROR", err.message || "API request failed.", err.details);
    }

    return payload.data;
  }

  // ---- Public API (storage-agnostic) ----

  async function getCategories(options) {
    var opts = options || {};
    var data = await request("categories.list", {
      method: "GET",
      params: {
        include_inactive: opts.includeInactive ? "true" : "false"
      }
    });
    return Array.isArray(data.categories) ? data.categories : [];
  }

  async function getProducts(options) {
    var opts = options || {};
    var data = await request("products.list", {
      method: "GET",
      params: {
        category_id: opts.categoryId || "",
        include_unavailable: opts.includeUnavailable ? "true" : "false"
      }
    });
    return Array.isArray(data.products) ? data.products : [];
  }

  async function getSettings() {
    var data = await request("settings.list", { method: "GET" });
    return data && data.settings ? data.settings : {};
  }

  async function getMenu() {
    // Public menu needs active categories + available products.
    var results = await Promise.all([
      getCategories({ includeInactive: false }),
      getProducts({ includeUnavailable: false })
    ]);

    return {
      categories: results[0],
      products: results[1]
    };
  }

  async function createCategory(category) {
    var data = await request("categories.create", { method: "POST", body: { data: category } });
    return data.category;
  }

  async function updateCategory(category) {
    var data = await request("categories.update", { method: "POST", body: { data: category } });
    return data.category;
  }

  async function deleteCategory(idOrPayload) {
    var payload = typeof idOrPayload === "object" ? idOrPayload : { id: idOrPayload };
    return request("categories.delete", { method: "POST", body: { data: payload } });
  }

  async function createProduct(product) {
    var data = await request("products.create", { method: "POST", body: { data: product } });
    return data.product;
  }

  async function updateProduct(product) {
    var data = await request("products.update", { method: "POST", body: { data: product } });
    return data.product;
  }

  async function deleteProduct(idOrPayload) {
    var payload = typeof idOrPayload === "object" ? idOrPayload : { id: idOrPayload };
    return request("products.delete", { method: "POST", body: { data: payload } });
  }

  async function updateSettings(settings) {
    return request("settings.update", { method: "POST", body: { data: { settings: settings } } });
  }

  window.FitvitaData = {
    isApiConfigured: isApiConfigured,
    getCategories: getCategories,
    getProducts: getProducts,
    getSettings: getSettings,
    getMenu: getMenu,
    createCategory: createCategory,
    updateCategory: updateCategory,
    deleteCategory: deleteCategory,
    createProduct: createProduct,
    updateProduct: updateProduct,
    deleteProduct: deleteProduct,
    updateSettings: updateSettings
  };
})();
