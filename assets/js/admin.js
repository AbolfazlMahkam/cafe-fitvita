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
const adminApp = $("#adminApp");
const loginForm = $("#loginForm");
const loginError = $("#loginError");
const usernameInput = $("#username");
const passwordInput = $("#password");
const togglePassword = $("#togglePassword");
const logoutButton = $("#logoutButton");
const themeToggle = $("#themeToggle");
const themeIcon = $("#themeIcon");
const panelSubtitle = $("#panelSubtitle");
const currentDate = $("#currentDate");
const categoriesTable = $("#categoriesTable");
const productsTable = $("#productsTable");
const navButtons = Array.from(document.querySelectorAll(".nav-item[data-panel]"));
const panels = Array.from(document.querySelectorAll(".panel[data-panel]"));

function formatPrice(price) {
  return new Intl.NumberFormat("fa-IR").format(Number(price) || 0);
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getPreferredTheme() {
  const savedTheme = localStorage.getItem("fitvita-theme");

  if (savedTheme === "light" || savedTheme === "dark") {
    return savedTheme;
  }

  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;

  if (themeIcon) {
    themeIcon.textContent = theme === "dark" ? "☾" : "☼";
  }

  if (themeToggle) {
    themeToggle.setAttribute(
      "aria-label",
      theme === "dark" ? "تغییر به پوسته روشن" : "تغییر به پوسته تیره"
    );
  }
}

function setupTheme() {
  let currentTheme = getPreferredTheme();
  applyTheme(currentTheme);

  if (themeToggle) {
    themeToggle.addEventListener("click", () => {
      currentTheme = currentTheme === "dark" ? "light" : "dark";
      localStorage.setItem("fitvita-theme", currentTheme);
      applyTheme(currentTheme);
    });
  }

  const media = window.matchMedia("(prefers-color-scheme: dark)");
  const handleSystemChange = (event) => {
    const savedTheme = localStorage.getItem("fitvita-theme");
    if (savedTheme === "light" || savedTheme === "dark") return;
    currentTheme = event.matches ? "dark" : "light";
    applyTheme(currentTheme);
  };

  if (typeof media.addEventListener === "function") {
    media.addEventListener("change", handleSystemChange);
  } else if (typeof media.addListener === "function") {
    media.addListener(handleSystemChange);
  }
}

function renderDate() {
  if (!currentDate) return;

  currentDate.textContent = new Intl.DateTimeFormat("fa-IR", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric"
  }).format(new Date());
}

function isAuthenticated() {
  return sessionStorage.getItem("fitvita-admin-auth") === "true";
}

function showDashboard() {
  loginScreen.hidden = true;
  adminApp.hidden = false;
}

function showLogin() {
  adminApp.hidden = true;
  loginScreen.hidden = false;
}

function activatePanel(panelName) {
  navButtons.forEach((button) => {
    const isActive = button.dataset.panel === panelName;
    button.classList.toggle("active", isActive);
    button.setAttribute("aria-selected", String(isActive));
  });

  panels.forEach((panel) => {
    panel.classList.toggle("active", panel.dataset.panel === panelName);
  });

  if (panelSubtitle) {
    panelSubtitle.textContent =
      panelName === "categories" ? "مدیریت دسته‌بندی‌ها" : "مدیریت محصولات";
  }
}

function renderCategories() {
  if (!categoriesTable) return;

  categoriesTable.innerHTML = categories
    .map((category, index) => {
      const code = String(category.code || index + 1).padStart(2, "0");
      return `
      <tr>
        <td class="table-code">${escapeHtml(code)}</td>
        <td><strong>${escapeHtml(category.name || "")}</strong></td>
        <td>${escapeHtml(category.description || "")}</td>
        <td>
          <div class="row-actions">
            <button class="row-action" type="button" disabled>ویرایش</button>
            <button class="row-action" type="button" disabled>حذف</button>
          </div>
        </td>
      </tr>
    `;
    })
    .join("");
}

function renderProducts() {
  if (!productsTable) return;

  productsTable.innerHTML = products
    .map((product) => {
      const isAvailable = product.available !== false && product.is_available !== false;
      const categoryName = product.category || product.category_name || "";
      return `
      <tr>
        <td><strong>${escapeHtml(product.name || "")}</strong></td>
        <td>${escapeHtml(categoryName)}</td>
        <td>${formatPrice(product.price)} ریال</td>
        <td>
          <span class="status-badge ${isAvailable ? "available" : "unavailable"}">
            ${isAvailable ? "موجود" : "ناموجود"}
          </span>
        </td>
        <td>
          <div class="row-actions">
            <button class="row-action" type="button" disabled>ویرایش</button>
            <button class="row-action" type="button" disabled>حذف</button>
          </div>
        </td>
      </tr>
    `;
    })
    .join("");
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

function setupLogin() {
  if (togglePassword && passwordInput) {
    togglePassword.addEventListener("click", () => {
      const isHidden = passwordInput.type === "password";
      passwordInput.type = isHidden ? "text" : "password";
      togglePassword.textContent = isHidden ? "پنهان کردن" : "نمایش";
      togglePassword.setAttribute("aria-pressed", String(isHidden));
    });
  }

  if (loginForm) {
    loginForm.addEventListener("submit", (event) => {
      event.preventDefault();

      const username = usernameInput.value.trim();
      const password = passwordInput.value;

      const isValid =
        username === ADMIN_CREDENTIALS.username &&
        password === ADMIN_CREDENTIALS.password;

      if (!isValid) {
        loginError.hidden = false;
        passwordInput.value = "";
        passwordInput.focus();
        return;
      }

      loginError.hidden = true;
      sessionStorage.setItem("fitvita-admin-auth", "true");
      openDashboard();
    });
  }

  if (logoutButton) {
    logoutButton.addEventListener("click", () => {
      sessionStorage.removeItem("fitvita-admin-auth");
      showLogin();
      loginForm.reset();
      loginError.hidden = true;
      passwordInput.type = "password";
      togglePassword.textContent = "نمایش";
      togglePassword.setAttribute("aria-pressed", "false");
    });
  }
}

function setupNavigation() {
  navButtons.forEach((button) => {
    button.addEventListener("click", () => {
      activatePanel(button.dataset.panel);
    });
  });
}

async function openDashboard() {
  showDashboard();
  await loadAdminData();
  renderCategories();
  renderProducts();
  activatePanel("products");
}

function initializeAdmin() {
  setupTheme();
  renderDate();
  setupLogin();
  setupNavigation();

  if (isAuthenticated()) {
    openDashboard();
  } else {
    showLogin();
  }
}

initializeAdmin();
