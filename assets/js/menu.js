const demoMenuData = {
  categories: [
    {
      id: "drinks",
      name: "نوشیدنی‌ها",
      code: "01",
      tone: "cream",
      sort_order: 1,
      products: [
        {
          id: "demo-1",
          name: "اسموتی پروتئین",
          description: "موز، شیر، پروتئین وی و کره بادام‌زمینی",
          price: 185000,
          image: "",
          available: true
        },
        {
          id: "demo-2",
          name: "آیس لاته",
          description: "اسپرسو دوبل با شیر سرد",
          price: 125000,
          image: "",
          available: true
        },
        {
          id: "demo-3",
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
      tone: "green",
      sort_order: 2,
      products: [
        {
          id: "demo-4",
          name: "چیکن فیت",
          description: "سینه مرغ گریل، سبزیجات تازه و سس مخصوص",
          price: 245000,
          image: "",
          available: true
        },
        {
          id: "demo-5",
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
      tone: "espresso",
      sort_order: 3,
      products: [
        {
          id: "demo-6",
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

let menuData = { categories: [] };

const categoryNav = document.querySelector("#categoryNav");
const menuContent = document.querySelector("#menuContent");
const menuPaper = document.querySelector("#menuPaper");
const paperMid = document.querySelector(".paper-mid");
const paperBack = document.querySelector(".paper-back");
const themeToggle = document.querySelector("#themeToggle");
const themeIcon = document.querySelector("#themeIcon");
const yearEl = document.querySelector("#currentYear");

let activeCategoryId = null;
let isSwitching = false;

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatPrice(price) {
  return new Intl.NumberFormat("fa-IR").format(Number(price) || 0);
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

function normalizeTone(value) {
  const tone = String(value || "").trim().toLowerCase();
  if (tone === "green" || tone === "leaf") return "green";
  if (tone === "espresso" || tone === "dark" || tone === "brown") return "espresso";
  if (tone === "cream" || tone === "light" || tone === "gold") return "cream";
  return "cream";
}

function getCategoryTone(category) {
  return normalizeTone(category && (category.tone || category.theme_color));
}

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function applyPaperTone(tone) {
  if (!menuPaper) return;
  menuPaper.classList.remove("tone-cream", "tone-green", "tone-espresso");
  menuPaper.classList.add("tone-" + tone);
}

function applyLayerTone(layer, tone) {
  if (!layer) return;
  layer.classList.remove("tone-cream", "tone-green", "tone-espresso");
  layer.classList.add("tone-" + tone);
}

function syncPaperStack(activeCategory) {
  const active = activeCategory || getActiveCategory();
  if (!active) return;

  const activeTone = getCategoryTone(active);
  applyPaperTone(activeTone);

  // Keep the two underlying sheets mapped to the inactive categories.
  // Order is stable (menu data order) so each category always owns its color.
  const inactive = menuData.categories.filter((category) => category.id !== active.id);
  const midCategory = inactive[0] || active;
  const backCategory = inactive[1] || midCategory;

  applyLayerTone(paperMid, getCategoryTone(midCategory));
  applyLayerTone(paperBack, getCategoryTone(backCategory));
}

function renderCategories() {
  if (!categoryNav) return;

  categoryNav.innerHTML = menuData.categories
    .map((category) => {
      const isActive = category.id === activeCategoryId;
      const tone = getCategoryTone(category);
      return `
        <button
          class="category-tab tone-${escapeHtml(tone)}${isActive ? " active" : ""}"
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
  const isAvailable = product.available !== false && product.is_available !== false;
  const unavailableClass = isAvailable ? "" : " product-unavailable";
  const safeName = escapeHtml(product.name || "");
  const safeDescription = escapeHtml(product.description || "");
  const imageValue = product.image || product.image_url || "";
  const safeImage = escapeHtml(imageValue);
  const hasImage = imageValue && String(imageValue).trim();

  const imageMarkup = hasImage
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
      ${!isAvailable ? '<span class="unavailable-badge">ناموجود</span>' : ""}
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

  activeCategoryId = category.id;
  syncPaperStack(category);

  const products = [...(category.products || [])].sort((a, b) =>
    String(a.name || "").localeCompare(String(b.name || ""), "fa")
  );

  const productsMarkup = products.length
    ? `<div class="product-list">${products.map(renderProduct).join("")}</div>`
    : '<div class="empty-state">محصولی در این دسته موجود نیست.</div>';

  menuContent.innerHTML = `
    <section class="category-panel" aria-label="${escapeHtml(category.name)}">
      <div class="category-panel-header">
        <div class="category-panel-title-wrap">
          <span class="category-panel-index">${escapeHtml(category.code || "")}</span>
          <h2 class="category-panel-title">${escapeHtml(category.name || "")}</h2>
        </div>
        <span class="category-panel-count">${formatCount(products.length)}</span>
      </div>
      ${productsMarkup}
    </section>
  `;
}

function finishSwitch(categoryId) {
  activeCategoryId = categoryId;
  renderCategories();
  renderActiveCategory();
  isSwitching = false;
}

function selectCategory(categoryId) {
  if (!categoryId || categoryId === activeCategoryId || isSwitching) return;

  const exists = menuData.categories.some((category) => category.id === categoryId);
  if (!exists) return;

  // No motion: switch instantly.
  if (prefersReducedMotion() || !menuContent) {
    finishSwitch(categoryId);
    return;
  }

  isSwitching = true;
  menuContent.classList.add("is-leaving");

  const completeLeave = () => {
    menuContent.removeEventListener("transitionend", onTransitionEnd);
    menuContent.classList.remove("is-leaving");

    // Switch content and paper tone while content is hidden.
    activeCategoryId = categoryId;
    renderCategories();
    renderActiveCategory();

    // Enter animation: start offset, then settle.
    menuContent.classList.add("is-entering");
    // Force reflow so the entering state is applied before removal.
    void menuContent.offsetWidth;

    requestAnimationFrame(() => {
      menuContent.classList.remove("is-entering");
    });

    const release = () => {
      menuContent.removeEventListener("transitionend", onEnterEnd);
      window.clearTimeout(enterFallback);
      isSwitching = false;
    };

    const onEnterEnd = (event) => {
      if (event.target !== menuContent || event.propertyName !== "opacity") return;
      release();
    };

    const enterFallback = window.setTimeout(release, 260);

    menuContent.addEventListener("transitionend", onEnterEnd);
  };

  const onTransitionEnd = (event) => {
    if (event.target !== menuContent || event.propertyName !== "opacity") return;
    window.clearTimeout(leaveFallback);
    completeLeave();
  };

  const leaveFallback = window.setTimeout(() => {
    menuContent.removeEventListener("transitionend", onTransitionEnd);
    completeLeave();
  }, 220);

  menuContent.addEventListener("transitionend", onTransitionEnd);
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

function normalizeMenuFromApi(categories, products) {
  const safeCategories = Array.isArray(categories) ? categories : [];
  const safeProducts = Array.isArray(products) ? products : [];

  const sortedCategories = [...safeCategories]
    .filter((category) => category && (category.is_active === true || category.is_active === "TRUE" || category.is_active === 1 || category.is_active === "1" || category.is_active === undefined))
    .sort((a, b) => {
      const ao = Number(a.sort_order || 0);
      const bo = Number(b.sort_order || 0);
      if (ao !== bo) return ao - bo;
      return String(a.name || "").localeCompare(String(b.name || ""), "fa");
    });

  return {
    categories: sortedCategories.map((category, index) => {
      const categoryProducts = safeProducts
        .filter((product) => String(product.category_id) === String(category.id))
        .filter((product) => product && (product.is_available === true || product.is_available === "TRUE" || product.is_available === 1 || product.is_available === "1" || product.is_available === undefined))
        .map((product) => ({
          id: product.id,
          name: product.name || "",
          description: product.description || "",
          price: Number(product.price) || 0,
          image: product.image_url || product.image || "",
          available: product.is_available !== false && product.is_available !== "FALSE" && product.is_available !== 0 && product.is_available !== "0",
          sort_order: product.sort_order
        }));

      return {
        id: String(category.id || ""),
        name: String(category.name || ""),
        code: String(category.code || "").trim() || String(index + 1).padStart(2, "0"),
        tone: normalizeTone(category.theme_color || category.tone),
        sort_order: Number(category.sort_order || index + 1),
        products: categoryProducts
      };
    })
  };
}

async function loadMenuData() {
  const api = window.FitvitaData;
  if (api && typeof api.isApiConfigured === "function" && api.isApiConfigured()) {
    const result = await api.getMenu();
    const normalized = normalizeMenuFromApi(result.categories, result.products);
    if (normalized.categories.length > 0) {
      return normalized;
    }
    // If API is configured but empty, fall back to demo so the menu is not blank during setup.
    console.warn("FITVITA: API returned no active categories. Falling back to demo data.");
    return demoMenuData;
  }

  return demoMenuData;
}

function renderMenuError() {
  if (!menuContent) return;
  menuContent.innerHTML = '<div class="empty-state">خطا در بارگذاری منو. لطفاً دوباره تلاش کنید.</div>';
}

async function initializeMenu() {
  renderYear();
  setupCategoryNavigation();
  setupTheme();

  try {
    menuData = await loadMenuData();
  } catch (error) {
    console.error("FITVITA: failed to load menu data, using demo data.", error);
    menuData = demoMenuData;
  }

  activeCategoryId = menuData.categories[0] ? menuData.categories[0].id : null;
  renderCategories();
  renderActiveCategory();
}

initializeMenu();
