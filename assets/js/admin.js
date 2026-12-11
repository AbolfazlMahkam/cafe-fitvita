// Demo credentials.
// These values are public because this authentication runs in the browser.
const ADMIN_CREDENTIALS = {
  username: "fitvita",
  password: "CHANGE_THIS_PASSWORD"
};

const demoCategories = [
  { id: "drinks", name: "نوشیدنی‌ها", code: "01", description: "نوشیدنی‌های سرد و گرم" },
  { id: "food", name: "غذاهای سالم", code: "02", description: "غذاهای رژیمی و پروتئینی" },
  { id: "snacks", name: "میان‌وعده", code: "03", description: "میان‌وعده‌های سالم" }
];

const demoProducts = [
  { id: "demo-1", name: "اسموتی پروتئین", category: "نوشیدنی‌ها", category_id: "drinks", price: 185000, available: true },
  { id: "demo-2", name: "آیس لاته", category: "نوشیدنی‌ها", category_id: "drinks", price: 125000, available: true },
  { id: "demo-3", name: "آب سبزیجات", category: "نوشیدنی‌ها", category_id: "drinks", price: 95000, available: false },
  { id: "demo-4", name: "چیکن فیت", category: "غذاهای سالم", category_id: "food", price: 245000, available: true },
  { id: "demo-5", name: "ساندویچ پروتئینی", category: "غذاهای سالم", category_id: "food", price: 195000, available: true },
  { id: "demo-6", name: "بار پروتئینی", category: "میان‌وعده", category_id: "snacks", price: 85000, available: true }
];

let categories = [...demoCategories];
let products = [...demoProducts];

const $ = (selector) => document.querySelector(selector);

const loginScreen = $("#loginScreen");
const adminLayout = $("#adminLayout");
const loginForm = $("#loginForm");
const loginError = $("#loginError");
const passwordInput = $("#password");

const formatPrice = (price) =>
  `${new Intl.NumberFormat("fa-IR").format(Number(price) || 0)} ریال`;

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function showLogin() {
  if (adminLayout) adminLayout.hidden = true;
  if (loginScreen) loginScreen.hidden = false;
}

function showDashboard() {
  if (loginScreen) loginScreen.hidden = true;
  if (adminLayout) adminLayout.hidden = false;

  renderDashboard();
  renderProducts();
  renderCategories();

  const yearEl = $("#adminYear");
  if (yearEl) yearEl.textContent = new Date().getFullYear();
  applyAdminTheme(getAdminTheme());
}

function handleLogin(event) {
  event.preventDefault();

  const usernameEl = $("#username");
  const username = usernameEl ? usernameEl.value.trim() : "";
  const password = passwordInput ? passwordInput.value : "";

  if (
    username === ADMIN_CREDENTIALS.username &&
    password === ADMIN_CREDENTIALS.password
  ) {
    sessionStorage.setItem("fitvita-admin-session", "active");
    if (loginError) loginError.textContent = "";
    if (loginForm && typeof loginForm.reset === "function") loginForm.reset();
    openDashboard();
    return;
  }

  if (loginError) loginError.textContent = "نام کاربری یا رمز عبور صحیح نیست.";
}

function handleLogout() {
  sessionStorage.removeItem("fitvita-admin-session");
  const sidebar = $("#adminSidebar");
  if (sidebar) sidebar.classList.remove("open");
  showLogin();
}

function renderStatus(available) {
  return available
    ? '<span class="status-badge status-available">● موجود</span>'
    : '<span class="status-badge status-unavailable">● ناموجود</span>';
}

function renderProductRow(product) {
  return `
    <tr>
      <td>${escapeHtml(product.name)}</td>
      <td>${escapeHtml(product.category)}</td>
      <td>${formatPrice(product.price)}</td>
      <td>${renderStatus(product.available !== false)}</td>
    </tr>
  `;
}

function renderDashboard() {
  const available = products.filter((product) => product.available !== false).length;
  const unavailable = products.length - available;

  const totalProductsEl = $("#totalProducts");
  const availableProductsEl = $("#availableProducts");
  const unavailableProductsEl = $("#unavailableProducts");
  const totalCategoriesEl = $("#totalCategories");

  if (totalProductsEl) totalProductsEl.textContent = new Intl.NumberFormat("fa-IR").format(products.length);
  if (availableProductsEl) availableProductsEl.textContent = new Intl.NumberFormat("fa-IR").format(available);
  if (unavailableProductsEl) unavailableProductsEl.textContent = new Intl.NumberFormat("fa-IR").format(unavailable);
  if (totalCategoriesEl) totalCategoriesEl.textContent = new Intl.NumberFormat("fa-IR").format(categories.length);

  const recentProducts = [...products]
    .sort((a, b) => String(a.name || "").localeCompare(String(b.name || ""), "fa"))
    .slice(0, 5);

  const recentBody = $("#recentProductsBody");
  if (recentBody) {
    recentBody.innerHTML = recentProducts.map(renderProductRow).join("");
  }
}

function renderProducts(searchTerm = "") {
  const normalizedSearch = String(searchTerm).trim().toLocaleLowerCase("fa");

  const filteredProducts = [...products]
    .filter((product) => String(product.name || "").toLocaleLowerCase("fa").includes(normalizedSearch))
    .sort((a, b) => String(a.name || "").localeCompare(String(b.name || ""), "fa"));

  const productsBody = $("#productsTableBody");
  if (!productsBody) return;

  productsBody.innerHTML = filteredProducts.length
    ? filteredProducts.map(renderProductRow).join("")
    : '<tr><td colspan="4">محصولی پیدا نشد.</td></tr>';
}

function renderCategories() {
  const container = $("#adminCategories");
  if (!container) return;

  container.innerHTML = categories
    .map((category, index) => {
      const code = String(category.code || index + 1).padStart(2, "0");
      const count = products.filter((product) => {
        if (product.category_id && category.id) return String(product.category_id) === String(category.id);
        return product.category === category.name;
      }).length;

      return `
        <article class="category-admin-card">
          <span>SECTION ${escapeHtml(code)}</span>
          <h3>${escapeHtml(category.name || "")}</h3>
          <p>${escapeHtml(category.description || "")}</p>
          <p>تعداد محصولات: ${new Intl.NumberFormat("fa-IR").format(count)}</p>
        </article>
      `;
    })
    .join("");
}

const pageTitles = {
  dashboard: "داشبورد",
  products: "مدیریت محصولات",
  categories: "دسته‌بندی‌ها",
  settings: "تنظیمات کافه"
};

function navigateToPage(pageName) {
  const targetPage = $(`#${pageName}Page`);
  if (!targetPage) return;

  document.querySelectorAll(".admin-page").forEach((page) => {
    page.classList.toggle("active", page === targetPage);
  });

  document.querySelectorAll(".sidebar-link[data-page]").forEach((button) => {
    button.classList.toggle("active", button.dataset.page === pageName);
  });

  const pageTitle = $("#pageTitle");
  if (pageTitle) pageTitle.textContent = pageTitles[pageName] || "";
  const sidebar = $("#adminSidebar");
  if (sidebar) sidebar.classList.remove("open");
}

function setupNavigation() {
  document.querySelectorAll(".sidebar-link[data-page]").forEach((button) => {
    button.addEventListener("click", () => {
      navigateToPage(button.dataset.page);
    });
  });

  document.querySelectorAll("[data-go-page]").forEach((button) => {
    button.addEventListener("click", () => {
      navigateToPage(button.dataset.goPage);
    });
  });
}

function getAdminTheme() {
  const savedTheme = localStorage.getItem("fitvita-admin-theme");

  if (savedTheme === "light" || savedTheme === "dark") {
    return savedTheme;
  }

  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function applyAdminTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const toggle = $("#adminThemeToggle");
  if (toggle) toggle.textContent = theme === "dark" ? "☾" : "☼";
}

function setupAdminTheme() {
  let currentTheme = getAdminTheme();
  applyAdminTheme(currentTheme);

  const toggle = $("#adminThemeToggle");
  if (!toggle) return;

  toggle.addEventListener("click", () => {
    currentTheme = currentTheme === "dark" ? "light" : "dark";
    localStorage.setItem("fitvita-admin-theme", currentTheme);
    applyAdminTheme(currentTheme);
  });
}

function setupPasswordToggle() {
  const toggle = $("#togglePassword");
  if (!toggle || !passwordInput) return;

  toggle.addEventListener("click", () => {
    const isPassword = passwordInput.type === "password";
    passwordInput.type = isPassword ? "text" : "password";
    toggle.textContent = isPassword ? "مخفی" : "نمایش";
    toggle.setAttribute(
      "aria-label",
      isPassword ? "مخفی کردن رمز عبور" : "نمایش رمز عبور"
    );
  });
}

function setupMobileMenu() {
  const menuButton = $("#mobileMenuButton");
  const sidebar = $("#adminSidebar");
  if (!menuButton || !sidebar) return;

  menuButton.addEventListener("click", () => {
    sidebar.classList.toggle("open");
  });

  document.addEventListener("click", (event) => {
    if (
      window.innerWidth <= 700 &&
      sidebar.classList.contains("open") &&
      !sidebar.contains(event.target) &&
      !menuButton.contains(event.target)
    ) {
      sidebar.classList.remove("open");
    }
  });
}

function setupProductSearch() {
  const searchInput = $("#productSearch");
  if (!searchInput) return;

  searchInput.addEventListener("input", (event) => {
    renderProducts(event.target.value);
  });
}

function setupSettings() {
  const nameInput = $("#cafeName");
  const taglineInput = $("#cafeTagline");
  const phoneInput = $("#cafePhone");
  const instagramInput = $("#cafeInstagram");
  const saveButton = $("#saveSettingsButton");
  const feedback = $("#settingsFeedback");

  let savedSettings = {};
  try {
    savedSettings = JSON.parse(localStorage.getItem("fitvita-demo-settings") || "{}");
  } catch (error) {
    savedSettings = {};
  }

  if (nameInput) nameInput.value = savedSettings.name || "FITVITA";
  if (taglineInput) taglineInput.value = savedSettings.tagline || "Healthy Food · Better You";
  if (phoneInput) phoneInput.value = savedSettings.phone || "";
  if (instagramInput) instagramInput.value = savedSettings.instagram || "";

  if (!saveButton) return;

  saveButton.addEventListener("click", () => {
    const settings = {
      name: nameInput ? nameInput.value.trim() : "",
      tagline: taglineInput ? taglineInput.value.trim() : "",
      phone: phoneInput ? phoneInput.value.trim() : "",
      instagram: instagramInput ? instagramInput.value.trim() : ""
    };

    localStorage.setItem("fitvita-demo-settings", JSON.stringify(settings));

    if (feedback) {
      feedback.textContent = "تنظیمات نمونه در همین مرورگر ذخیره شد.";
    }
  });
}

function normalizeAdminData(apiCategories, apiProducts) {
  const cats = Array.isArray(apiCategories) ? apiCategories : [];
  const prods = Array.isArray(apiProducts) ? apiProducts : [];

  const normalizedCategories = [...cats]
    .sort((a, b) => (Number(a.sort_order || 0) - Number(b.sort_order || 0)) || String(a.name || "").localeCompare(String(b.name || ""), "fa"))
    .map((category, index) => ({
      id: category.id,
      name: category.name || "",
      code: String(category.code || index + 1).padStart(2, "0"),
      description: category.description || "",
      sort_order: category.sort_order,
      is_active: category.is_active !== false
    }));

  const categoryNameById = {};
  normalizedCategories.forEach((category) => {
    categoryNameById[String(category.id)] = category.name;
  });

  const normalizedProducts = [...prods]
    .sort((a, b) => String(a.name || "").localeCompare(String(b.name || ""), "fa"))
    .map((product) => ({
      id: product.id,
      name: product.name || "",
      category: categoryNameById[String(product.category_id)] || product.category || "",
      category_id: product.category_id || "",
      price: Number(product.price) || 0,
      available: product.is_available !== false && product.is_available !== "FALSE" && product.is_available !== 0 && product.is_available !== "0",
      image_url: product.image_url || "",
      description: product.description || ""
    }));

  return { categories: normalizedCategories, products: normalizedProducts };
}

async function loadAdminData() {
  const api = window.FitvitaData;
  if (api && typeof api.isApiConfigured === "function" && api.isApiConfigured()) {
    try {
      const [apiCategories, apiProducts] = await Promise.all([
        api.getCategories({ includeInactive: true }),
        api.getProducts({ includeUnavailable: true })
      ]);
      const normalized = normalizeAdminData(apiCategories, apiProducts);
      categories = normalized.categories.length ? normalized.categories : [...demoCategories];
      products = normalized.products.length ? normalized.products : [...demoProducts];
      return;
    } catch (error) {
      console.error("FITVITA admin: failed to load API data, using demo data.", error);
    }
  }

  categories = [...demoCategories];
  products = [...demoProducts];
}

async function openDashboard() {
  // Show dashboard shell immediately; data loading must not blank the screen.
  showDashboard();

  try {
    await loadAdminData();
  } catch (error) {
    console.error("FITVITA admin: failed to load data, using demo data.", error);
    categories = [...demoCategories];
    products = [...demoProducts];
  }

  renderDashboard();
  renderProducts();
  renderCategories();
}

function initializeAdmin() {
  if (loginForm) {
    loginForm.addEventListener("submit", handleLogin);
  }

  const logoutButton = $("#logoutButton");
  if (logoutButton) {
    logoutButton.addEventListener("click", handleLogout);
  }

  setupPasswordToggle();
  setupNavigation();
  setupMobileMenu();
  setupProductSearch();
  setupSettings();
  setupAdminTheme();

  const yearEl = $("#adminYear");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  if (sessionStorage.getItem("fitvita-admin-session") === "active") {
    openDashboard();
  } else {
    showLogin();
  }
}

initializeAdmin();
