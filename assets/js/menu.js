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

const formatPrice = (price) => new Intl.NumberFormat("fa-IR").format(price);

function renderCategories() {
  categoryNav.innerHTML = menuData.categories
    .map(
      (category, index) => `
        <button
          class="category-tab ${index === 0 ? "active" : ""}"
          data-target="${category.id}"
          type="button"
          aria-label="${category.name}"
          aria-controls="${category.id}"
          aria-current="${index === 0 ? "true" : "false"}"
        >
          <span class="category-tab-label">${category.name}</span>
        </button>
      `
    )
    .join("");
}

function renderProduct(product) {
  const unavailableClass = product.available ? "" : "product-unavailable";
  const imageMarkup = product.image
    ? `<img class="product-thumb" src="${product.image}" alt="${product.name}" loading="lazy">`
    : "";

  return `
    <article class="product-item ${unavailableClass}">
      <div class="product-row">
        <h3 class="product-name">${product.name}</h3>
        <span class="product-leader" aria-hidden="true"></span>
        <div class="product-price">
          <span class="price-amount">${formatPrice(product.price)}</span>
          <span class="price-unit">ریال</span>
        </div>
      </div>
      <p class="product-description">${product.description}</p>
      ${!product.available ? '<span class="unavailable-badge">ناموجود</span>' : ""}
      ${imageMarkup}
    </article>
  `;
}

function renderMenu() {
  menuContent.innerHTML = menuData.categories
    .map((category) => {
      const products = [...category.products].sort((a, b) =>
        a.name.localeCompare(b.name, "fa")
      );

      return `
        <section class="menu-section" id="${category.id}" data-category="${category.id}">
          <div class="menu-section-header">
            <div class="menu-section-title">
              <span class="menu-section-index">${category.code}</span>
              <h2>${category.name}</h2>
            </div>
            <span class="section-label">Section ${category.code}</span>
          </div>

          <div class="product-list">
            ${products.map(renderProduct).join("")}
          </div>
        </section>
      `;
    })
    .join("");

  observeSections();
}

function observeSections() {
  const sections = document.querySelectorAll(".menu-section");
  const tabs = document.querySelectorAll(".category-tab");

  if (!sections.length || !tabs.length) return;

  const observer = new IntersectionObserver(
    (entries) => {
      const visibleEntries = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio);

      if (!visibleEntries.length) return;

      const activeId = visibleEntries[0].target.id;

      tabs.forEach((tab) => {
        const isActive = tab.dataset.target === activeId;
        tab.classList.toggle("active", isActive);
        tab.setAttribute("aria-current", isActive ? "true" : "false");
      });
    },
    {
      rootMargin: "-15% 0px -60% 0px",
      threshold: [0, 0.1, 0.3]
    }
  );

  sections.forEach((section) => observer.observe(section));
}

function setupCategoryNavigation() {
  categoryNav.addEventListener("click", (event) => {
    const button = event.target.closest(".category-tab");
    if (!button) return;

    const target = document.getElementById(button.dataset.target);
    if (!target) return;

    target.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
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
  themeIcon.textContent = theme === "dark" ? "☾" : "☼";
  themeToggle.setAttribute(
    "aria-label",
    theme === "dark" ? "تغییر به پوسته روشن" : "تغییر به پوسته تیره"
  );
}

function setupTheme() {
  let currentTheme = getPreferredTheme();

  applyTheme(currentTheme);

  themeToggle.addEventListener("click", () => {
    currentTheme = currentTheme === "dark" ? "light" : "dark";
    localStorage.setItem("fitvita-theme", currentTheme);
    applyTheme(currentTheme);
  });

  // Keep in sync with system preference when no explicit choice is stored.
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  const handleChange = (event) => {
    const savedTheme = localStorage.getItem("fitvita-theme");
    if (savedTheme === "light" || savedTheme === "dark") return;
    currentTheme = event.matches ? "dark" : "light";
    applyTheme(currentTheme);
  };

  if (typeof media.addEventListener === "function") {
    media.addEventListener("change", handleChange);
  } else if (typeof media.addListener === "function") {
    media.addListener(handleChange);
  }
}

function initializeMenu() {
  const yearEl = document.querySelector("#currentYear");
  if (yearEl) {
    yearEl.textContent = new Intl.DateTimeFormat("en-US", {
      year: "numeric"
    }).format(new Date());
  }

  renderCategories();
  renderMenu();
  setupCategoryNavigation();
  setupTheme();
}

initializeMenu();
