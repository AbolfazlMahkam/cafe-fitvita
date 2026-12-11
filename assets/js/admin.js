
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
  { name: "اسموتی پروتئین", category: "نوشیدنی‌ها", price: 185000, available: true },
  { name: "آیس لاته", category: "نوشیدنی‌ها", price: 125000, available: true },
  { name: "آب سبزیجات", category: "نوشیدنی‌ها", price: 95000, available: false },
  { name: "چیکن فیت", category: "غذاهای سالم", price: 245000, available: true },
  { name: "ساندویچ پروتئینی", category: "غذاهای سالم", price: 195000, available: true },
  { name: "بار پروتئینی", category: "میان‌وعده", price: 85000, available: true }
];

const $ = (selector) => document.querySelector(selector);

const loginScreen = $("#loginScreen");
const adminLayout = $("#adminLayout");
const loginForm = $("#loginForm");
const loginError = $("#loginError");
const passwordInput = $("#password");

const formatPrice = (price) =>
  `${new Intl.NumberFormat("fa-IR").format(price)} ریال`;

function showDashboard() {
  loginScreen.hidden = true;
  adminLayout.hidden = false;

  renderDashboard();
  renderProducts();
  renderCategories();

  $("#adminYear").textContent = new Date().getFullYear();
  setupAdminTheme();
}

function showLogin() {
  adminLayout.hidden = true;
  loginScreen.hidden = false;
}

function handleLogin(event) {
  event.preventDefault();

  const username = $("#username").value.trim();
  const password = passwordInput.value;

  if (
    username === ADMIN_CREDENTIALS.username &&
    password === ADMIN_CREDENTIALS.password
  ) {
    sessionStorage.setItem("fitvita-admin-session", "active");
    loginError.textContent = "";
    loginForm.reset();
    showDashboard();
    return;
  }

  loginError.textContent = "نام کاربری یا رمز عبور صحیح نیست.";
}

function handleLogout() {
  sessionStorage.removeItem("fitvita-admin-session");
  $("#adminSidebar").classList.remove("open");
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
      <td>${product.name}</td>
      <td>${product.category}</td>
      <td>${formatPrice(product.price)}</td>
      <td>${renderStatus(product.available)}</td>
    </tr>
  `;
}

function renderDashboard() {
  const available = demoProducts.filter((product) => product.available).length;
  const unavailable = demoProducts.length - available;

  $("#totalProducts").textContent =
    new Intl.NumberFormat("fa-IR").format(demoProducts.length);

  $("#availableProducts").textContent =
    new Intl.NumberFormat("fa-IR").format(available);

  $("#unavailableProducts").textContent =
    new Intl.NumberFormat("fa-IR").format(unavailable);

  $("#totalCategories").textContent =
    new Intl.NumberFormat("fa-IR").format(demoCategories.length);

  const recentProducts = [...demoProducts]
    .sort((a, b) => a.name.localeCompare(b.name, "fa"))
    .slice(0, 5);

  $("#recentProductsBody").innerHTML =
    recentProducts.map(renderProductRow).join("");
}

function renderProducts(searchTerm = "") {
  const normalizedSearch = searchTerm.trim().toLocaleLowerCase("fa");

  const filteredProducts = [...demoProducts]
    .filter((product) =>
      product.name.toLocaleLowerCase("fa").includes(normalizedSearch)
    )
    .sort((a, b) => a.name.localeCompare(b.name, "fa"));

  $("#productsTableBody").innerHTML = filteredProducts.length
    ? filteredProducts.map(renderProductRow).join("")
    : '<tr><td colspan="4">محصولی پیدا نشد.</td></tr>';
}

function renderCategories() {
  $("#adminCategories").innerHTML = demoCategories
    .map((category) => {
      const count = demoProducts.filter(
        (product) => product.category === category.name
      ).length;

      return `
        <article class="category-admin-card">
          <span>SECTION ${category.code}</span>
          <h3>${category.name}</h3>
          <p>${category.description}</p>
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
    button.classList.toggle(
      "active",
      button.dataset.page === pageName
    );
  });

  $("#pageTitle").textContent = pageTitles[pageName];
  $("#adminSidebar").classList.remove("open");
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
  $("#adminThemeToggle").textContent = theme === "dark" ? "☾" : "☼";
}

function setupAdminTheme() {
  let currentTheme = getAdminTheme();

  applyAdminTheme(currentTheme);

  $("#adminThemeToggle").addEventListener("click", () => {
    currentTheme = currentTheme === "dark" ? "light" : "dark";

    localStorage.setItem("fitvita-admin-theme", currentTheme);
    applyAdminTheme(currentTheme);
  });
}

function setupPasswordToggle() {
  $("#togglePassword").addEventListener("click", () => {
    const isPassword = passwordInput.type === "password";

    passwordInput.type = isPassword ? "text" : "password";
    $("#togglePassword").textContent = isPassword ? "مخفی" : "نمایش";
    $("#togglePassword").setAttribute(
      "aria-label",
      isPassword ? "مخفی کردن رمز عبور" : "نمایش رمز عبور"
    );
  });
}

function setupMobileMenu() {
  $("#mobileMenuButton").addEventListener("click", () => {
    $("#adminSidebar").classList.toggle("open");
  });

  document.addEventListener("click", (event) => {
    const sidebar = $("#adminSidebar");
    const menuButton = $("#mobileMenuButton");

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
  $("#productSearch").addEventListener("input", (event) => {
    renderProducts(event.target.value);
  });
}

function setupSettings() {
  const savedSettings = JSON.parse(
    localStorage.getItem("fitvita-demo-settings") || "{}"
  );

  $("#cafeName").value = savedSettings.name || "FITVITA";
  $("#cafeTagline").value =
    savedSettings.tagline || "Healthy Food · Better You";
  $("#cafePhone").value = savedSettings.phone || "";
  $("#cafeInstagram").value = savedSettings.instagram || "";

  $("#saveSettingsButton").addEventListener("click", () => {
    const settings = {
      name: $("#cafeName").value.trim(),
      tagline: $("#cafeTagline").value.trim(),
      phone: $("#cafePhone").value.trim(),
      instagram: $("#cafeInstagram").value.trim()
    };

    localStorage.setItem(
      "fitvita-demo-settings",
      JSON.stringify(settings)
    );

    $("#settingsFeedback").textContent =
      "تنظیمات نمونه در همین مرورگر ذخیره شد.";
  });
}

function initializeAdmin() {
  loginForm.addEventListener("submit", handleLogin);
  $("#logoutButton").addEventListener("click", handleLogout);

  setupPasswordToggle();

  $("#adminYear").textContent = new Date().getFullYear();

  if (sessionStorage.getItem("fitvita-admin-session") === "active") {
    showDashboard();
  } else {
    showLogin();
  }

  if (!adminLayout.hidden) {
    setupNavigation();
    setupMobileMenu();
    setupProductSearch();
    setupSettings();
  }

  // These controls are also initialized after a successful login.
  loginForm.addEventListener("submit", () => {
    if (!adminLayout.hidden) {
      setupNavigation();
      setupMobileMenu();
      setupProductSearch();
      setupSettings();
    }
  });
}

initializeAdmin();
