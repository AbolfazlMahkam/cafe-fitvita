const menuData = {
  categories: [
    {
      id: "drinks",
      name: "نوشیدنی‌ها",
      code: "01",
      tone: "cream",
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
      tone: "green",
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
      tone: "espresso",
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
const menuPaper = document.querySelector("#menuPaper");
const paperMid = document.querySelector(".paper-mid");
const paperBack = document.querySelector(".paper-back");
const themeToggle = document.querySelector("#themeToggle");
const themeIcon = document.querySelector("#themeIcon");
const yearEl = document.querySelector("#currentYear");

let activeCategoryId = menuData.categories[0] ? menuData.categories[0].id : null;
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

function getCategoryTone(category) {
  const tone = category && category.tone;
  if (tone === "green" || tone === "espresso" || tone === "cream") {
    return tone;
  }
  return "cream";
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
  const unavailableClass = product.available ? "" : " product-unavailable";
  const safeName = escapeHtml(product.name);
  const safeDescription = escapeHtml(product.description);
  const safeImage = escapeHtml(product.image || "");
  const hasImage = product.image && String(product.image).trim();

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

  activeCategoryId = category.id;
  syncPaperStack(category);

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

function initializeMenu() {
  renderYear();
  renderCategories();
  renderActiveCategory();
  setupCategoryNavigation();
  setupTheme();
}

initializeMenu();
