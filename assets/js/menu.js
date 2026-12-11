const menuData = {
  categories: [
    {
      id: "drinks",
      name: "نوشیدنی‌ها",
      code: "01",
      products: [
        {
          id: 1,
          name: "اسموتی پروتئین",
          description: "موز، شیر، پروتئین وی و کره بادام‌زمینی",
          price: 185000,
          image: "",
          available: true
        },
        {
          id: 2,
          name: "آیس لاته",
          description: "اسپرسو دوبل با شیر سرد",
          price: 125000,
          image: "",
          available: true
        },
        {
          id: 3,
          name: "آب سبزیجات",
          description: "ترکیب تازه سبزیجات و لیمو",
          price: 95000,
          image: "",
          available: false
        }
      ]
    },
    {
      id: "food",
      name: "غذاهای سالم",
      code: "02",
      products: [
        {
          id: 4,
          name: "چیکن فیت",
          description: "سینه مرغ گریل، سبزیجات تازه و سس مخصوص",
          price: 245000,
          image: "",
          available: true
        },
        {
          id: 5,
          name: "ساندویچ پروتئینی",
          description: "نان سبوس‌دار، مرغ و سبزیجات",
          price: 195000,
          image: "",
          available: true
        }
      ]
    },
    {
      id: "snacks",
      name: "میان‌وعده",
      code: "03",
      products: [
        {
          id: 6,
          name: "بار پروتئینی",
          description: "میان‌وعده مناسب بعد از تمرین",
          price: 85000,
          image: "",
          available: true
        }
      ]
    }
  ]
};

const categoryNav = document.querySelector("#categoryNav");
const menuContent = document.querySelector("#menuContent");
const themeToggle = document.querySelector("#themeToggle");
const themeIcon = document.querySelector("#themeIcon");
const yearEl = document.querySelector("#currentYear");

let activeCategoryId = menuData.categories[0] ? menuData.categories[0].id : null;

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatPrice(price) {
  return new Intl.NumberFormat("fa-IR").format(price);
}

function formatCount(count) {
  const number = new Intl.NumberFormat("fa-IR").format(count);
  return number + " مورد";
}

function getActiveCategory() {
  return (
    menuData.categories.find((category) => category.id === activeCategoryId) ||
    menuData.categories[0] ||
    null
  );
}

function renderCategories() {
  if (!categoryNav) return;

  categoryNav.innerHTML = menuData.categories
    .map((category) => {
      const isActive = category.id === activeCategoryId;
      return `
        <button
          class="category-tab${isActive ? " active" : ""}"
          type="button"
          data-category-id="${escapeHtml(category.id)}"
          aria-pressed="${isActive ? "true" : "false"}"
          aria-label="${escapeHtml(category.name)}"
        >
          <span class="category-tab-label">${escapeHtml(category.name)}</span>
        </button>
      `;
    })
    .join("");
}

function renderProduct(product) {
  const unavailableClass = product.available ? "" : " product-unavailable";
  const safeName = escapeHtml(product.name);
  const safeDescription = escapeHtml(product.description);
  const safeImage = escapeHtml(product.image || "");

  const imageMarkup =
    product.image && String(product.image).trim()
      ? `<img class="product-thumb" src="${safeImage}" alt="${safeName}" loading="lazy">`
      : "";

  return `
    <article class="product-item${unavailableClass}">
      <div class="product-row">
        <h3 class="product-name">${safeName}</h3>
        <span class="product-leader" aria-hidden="true"></span>
        <div class="product-price">
          <span class="price-amount">${formatPrice(product.price)}</span>
          <span class="price-unit">ریال</span>
        </div>
      </div>
      ${safeDescription ? `<p class="product-description">${safeDescription}</p>` : ""}
      ${!product.available ? '<span class="unavailable-badge">ناموجود</span>' : ""}
      ${imageMarkup}
    </article>
  `;
}

function renderActiveCategory() {
  if (!menuContent) return;

  const category = getActiveCategory();
  if (!category) {
    menuContent.innerHTML = '<div class="empty-state">موردی برای نمایش وجود ندارد.</div>';
    return;
  }

  // Keep state in sync if fallback was used.
  activeCategoryId = category.id;

  const products = [...category.products].sort((a, b) =>
    a.name.localeCompare(b.name, "fa")
  );

  const productsMarkup = products.length
    ? `<div class="product-list">${products.map(renderProduct).join("")}</div>`
    : '<div class="empty-state">محصولی در این دسته موجود نیست.</div>';

  menuContent.innerHTML = `
    <section class="category-panel" aria-label="${escapeHtml(category.name)}">
      <div class="category-panel-header">
        <div class="category-panel-title-wrap">
          <span class="category-panel-index">${escapeHtml(category.code || "")}</span>
          <h2 class="category-panel-title">${escapeHtml(category.name)}</h2>
        </div>
        <span class="category-panel-count">${formatCount(products.length)}</span>
      </div>
      ${productsMarkup}
    </section>
  `;
}

function selectCategory(categoryId) {
  if (!categoryId || categoryId === activeCategoryId) return;

  const exists = menuData.categories.some((category) => category.id === categoryId);
  if (!exists) return;

  activeCategoryId = categoryId;
  renderCategories();
  renderActiveCategory();
}

function setupCategoryNavigation() {
  if (!categoryNav) return;

  categoryNav.addEventListener("click", (event) => {
    const button = event.target.closest(".category-tab");
    if (!button || !categoryNav.contains(button)) return;

    const { categoryId } = button.dataset;
    if (!categoryId) return;

    // State-driven switch only. No scrolling, no URL changes.
    selectCategory(categoryId);
  });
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

  // Follow system preference only when there is no explicit manual selection.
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

function renderYear() {
  if (!yearEl) return;
  yearEl.textContent = new Intl.DateTimeFormat("en-US", {
    year: "numeric"
  }).format(new Date());
}

function initializeMenu() {
  renderYear();
  renderCategories();
  renderActiveCategory();
  setupCategoryNavigation();
  setupTheme();
}

initializeMenu();
