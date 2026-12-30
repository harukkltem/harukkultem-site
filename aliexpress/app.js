/* =========================================================
   하루꿀템 알리익스프레스 — 상품 목록 렌더링 · 검색 · 카테고리 필터
   새 상품은 products.json 배열에만 추가하면 됩니다.
   목록은 상품 번호가 높은(최신) 순으로 표시됩니다.
   ========================================================= */

(function () {
  "use strict";

  const state = {
    products: [],
    category: "전체",
    query: "",
    loaded: false,
  };

  const els = {};
  let initialGridMarkup = "";
  let isComposing = false;

  const HTML_ESCAPES = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  };

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, (char) => HTML_ESCAPES[char]);
  }

  function normalizeText(value) {
    return String(value ?? "")
      .toLowerCase()
      .replace(/[\s#]+/g, "");
  }

  function productOrderValue(product) {
    const numeric = Number.parseInt(product.number, 10);
    return Number.isFinite(numeric) ? numeric : -1;
  }

  // 최신 상품(번호가 가장 높은 상품)이 맨 위, 오래된 상품이 아래로 가도록 내림차순 정렬
  function sortNewestFirst(products) {
    return products.slice().sort((a, b) => {
      const diff = productOrderValue(b) - productOrderValue(a);
      if (diff !== 0) return diff;
      return b.number.localeCompare(a.number);
    });
  }

  function isSafeHttpUrl(value) {
    try {
      const url = new URL(String(value), window.location.href);
      return url.protocol === "https:" || url.protocol === "http:";
    } catch (error) {
      return false;
    }
  }

  function isValidProduct(item) {
    return Boolean(
      item &&
        typeof item === "object" &&
        String(item.name ?? "").trim() &&
        String(item.image ?? "").trim() &&
        isSafeHttpUrl(item.url)
    );
  }

  function normalizeProduct(item, index) {
    const rawNumber = String(item.number ?? index + 1)
      .trim()
      .replace(/^#/, "");
    const number = rawNumber ? rawNumber.padStart(2, "0") : String(index + 1).padStart(2, "0");
    const category = String(item.category ?? "기타").trim() || "기타";
    const name = String(item.name ?? "").trim();
    const point = String(item.point ?? "").trim();
    const optionNote = String(item.optionNote ?? "").trim();
    const keywords = Array.isArray(item.keywords)
      ? item.keywords.map((keyword) => String(keyword))
      : [];
    const price = Number(item.price);
    const numericPrice = Number.isFinite(price) && price > 0 ? price : null;

    const searchSource = [
      number,
      `#${number}`,
      name,
      category,
      point,
      optionNote,
      ...keywords,
    ].join(" ");

    return {
      number,
      category,
      name,
      point,
      optionNote,
      price: numericPrice,
      image: String(item.image ?? "").trim(),
      imageAlt: String(item.imageAlt ?? name).trim() || name,
      url: String(item.url ?? "").trim(),
      keywords,
      _search: normalizeText(searchSource),
    };
  }

  function formatPrice(price) {
    if (!price) return "";
    return price.toLocaleString("ko-KR");
  }

  function categoryClass(category) {
    if (category === "간편식") return "category-food";
    if (category === "생활템") return "category-living";
    if (category === "주방템") return "category-kitchen";
    if (category === "수납템") return "category-storage";
    if (category === "소형 가전") return "category-appliance";
    if (category === "스마트 주방 소품") return "category-kitchen";
    if (category === "컴퓨터·IT 용품") return "category-it";
    if (category === "차량·드라이브 용품") return "category-drive";
    if (category === "생활용품") return "category-living";
    if (category === "휴대폰·태블릿 용품") return "category-mobile";
    if (category === "캠핑용품") return "category-camping";
    return "category-default";
  }

  function getVisibleProducts() {
    const rawQuery = state.query.trim();
    const normalizedQuery = normalizeText(rawQuery);

    const categoryFiltered = sortNewestFirst(
      state.products.filter(
        (product) =>
          state.category === "전체" || product.category === state.category
      )
    );

    if (!normalizedQuery) return categoryFiltered;

    // 상품 번호 검색: "#05"는 5번 상품만, "05"도 번호가 있으면 번호를 우선한다.
    const numberQuery = rawQuery.replace(/^#+/, "").trim();
    const isNumberLike = /^\d{1,3}$/.test(numberQuery);
    const explicitNumber = rawQuery.startsWith("#") && isNumberLike;
    const paddedNumber = isNumberLike
      ? numberQuery.replace(/^0+(?=\d)/, "").padStart(2, "0")
      : "";

    if (explicitNumber) {
      return categoryFiltered.filter(
        (product) =>
          product.number === paddedNumber || product.number === numberQuery
      );
    }

    if (isNumberLike) {
      const numberMatches = categoryFiltered.filter(
        (product) => product.number === paddedNumber
      );
      if (numberMatches.length) return numberMatches;
    }

    return categoryFiltered.filter((product) =>
      product._search.includes(normalizedQuery)
    );
  }

  function productCardMarkup(product, index) {
    const priceText = formatPrice(product.price);
    const optionMarkup = product.optionNote
      ? `<p class="option-note">${escapeHTML(product.optionNote)}</p>`
      : "";
    const priceMarkup = priceText
      ? `<p class="price">
          <span class="price-prefix">약</span><strong>${escapeHTML(priceText)}<span class="price-unit">원</span></strong>
        </p>
        <span class="price-tag">참고가</span>`
      : `<p class="price price-empty"><span class="price-unit">가격은 알리익스프레스에서 확인</span></p>`;

    const loading = index < 2 ? "eager" : "lazy";

    return `
      <a
        class="product-card"
        href="${escapeHTML(product.url)}"
        target="_blank"
        rel="noopener noreferrer"
        data-number="${escapeHTML(product.number)}"
      >
        <div class="card-media">
          <img
            class="product-image"
            src="${escapeHTML(product.image)}"
            alt="${escapeHTML(product.imageAlt)}"
            width="640"
            height="640"
            loading="${loading}"
            decoding="async"
          >
          <span class="rank-badge">#${escapeHTML(product.number)}</span>
          <span class="image-arrow" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none">
              <path d="M7 17 17 7M9 7h8v8" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </span>
        </div>

        <div class="card-body">
          <p class="product-category ${categoryClass(product.category)}">${escapeHTML(product.category)}</p>
          <h3 class="product-name">${escapeHTML(product.name)}</h3>
          <p class="product-point">${escapeHTML(product.point)}</p>
          ${optionMarkup}
          <div class="price-row">
            ${priceMarkup}
          </div>
          <span class="sr-only">알리익스프레스에서 보기 (새 창으로 열림)</span>
        </div>
      </a>
    `;
  }

  function updateSummary(count) {
    const query = state.query.trim();
    let markup = "";

    if (query) {
      markup = `‘<strong>${escapeHTML(query)}</strong>’ 검색 결과 <strong>${count}</strong>개`;
    } else if (state.category !== "전체") {
      markup = `${escapeHTML(state.category)} <strong>${count}</strong>개`;
    } else {
      markup = `전체 <strong>${count}</strong>개의 꿀템`;
    }

    els.resultSummary.innerHTML = markup;
  }

  function renderProducts(products) {
    els.grid.setAttribute("aria-busy", "false");

    if (!state.products.length) {
      els.grid.innerHTML = "";
      els.grid.hidden = true;
      els.emptyState.hidden = false;
      els.resetFilters.hidden = true;
      els.emptyMessage.textContent = "아직 등록된 상품이 없어요. 곧 새로운 꿀템으로 찾아올게요.";
      return;
    }

    els.resetFilters.hidden = false;

    if (!products.length) {
      els.grid.innerHTML = "";
      els.grid.hidden = true;
      els.emptyState.hidden = false;

      const query = state.query.trim();
      els.emptyMessage.textContent = query
        ? `‘${query}’에 맞는 꿀템이 없어요. 다른 검색어를 입력하거나 카테고리를 바꿔 보세요.`
        : "이 카테고리에는 아직 등록된 상품이 없어요. 다른 카테고리를 선택해 보세요.";
      return;
    }

    els.emptyState.hidden = true;
    els.grid.hidden = false;
    els.grid.innerHTML = products
      .map((product, index) => productCardMarkup(product, index))
      .join("");
  }

  function applyFilters() {
    if (!state.loaded) return;

    const visibleProducts = getVisibleProducts();
    updateSummary(visibleProducts.length);
    renderProducts(visibleProducts);
  }

  function updateChipStates() {
    els.filterChips.querySelectorAll(".filter-chip").forEach((chip) => {
      const active = chip.dataset.category === state.category;
      chip.classList.toggle("is-active", active);
      chip.setAttribute("aria-pressed", String(active));
    });
  }

  function setCategory(category) {
    if (state.category === category) return;
    state.category = category;
    updateChipStates();
    applyFilters();
  }

  function ensureCategoryChips() {
    const existing = new Set(
      Array.from(els.filterChips.querySelectorAll(".filter-chip")).map(
        (chip) => chip.dataset.category
      )
    );
    const extraCategories = [];

    state.products.forEach((product) => {
      if (
        product.category &&
        !existing.has(product.category) &&
        !extraCategories.includes(product.category)
      ) {
        extraCategories.push(product.category);
      }
    });

    extraCategories.forEach((category) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "filter-chip";
      button.dataset.category = category;
      button.setAttribute("aria-pressed", "false");
      button.innerHTML = `${escapeHTML(category)} <span class="chip-count" data-count-for="${escapeHTML(category)}">0</span>`;
      els.filterChips.appendChild(button);
      existing.add(category);
    });
  }

  function updateCategoryCounts() {
    const counts = new Map([["전체", state.products.length]]);

    state.products.forEach((product) => {
      counts.set(product.category, (counts.get(product.category) || 0) + 1);
    });

    els.filterChips.querySelectorAll("[data-count-for]").forEach((countEl) => {
      const key = countEl.dataset.countFor;
      countEl.textContent = String(counts.get(key) ?? 0);
    });
  }

  function updateHeroStats() {
    if (!els.heroCount || !els.heroBreakdown) return;

    const total = state.products.length;
    const counts = new Map();

    state.products.forEach((product) => {
      counts.set(product.category, (counts.get(product.category) || 0) + 1);
    });

    const preferredOrder = ["간편식", "생활템"];
    const orderedCategories = [
      ...preferredOrder,
      ...Array.from(counts.keys()).filter((category) => !preferredOrder.includes(category)),
    ];

    els.heroCount.textContent = String(total).padStart(2, "0");
    els.heroBreakdown.textContent = orderedCategories
      .filter((category) => counts.has(category))
      .map((category) => `${category} ${counts.get(category)}`)
      .join(" · ") || `${total}가지 꿀템`;
  }

  function clearSearch(options) {
    const focusInput = !options || options.focus !== false;
    els.searchInput.value = "";
    state.query = "";
    els.clearButton.hidden = true;
    applyFilters();
    if (focusInput) {
      els.searchInput.focus();
    }
  }

  function resetFilters() {
    state.category = "전체";
    state.query = "";
    els.searchInput.value = "";
    els.clearButton.hidden = true;
    updateChipStates();
    applyFilters();

    const firstCard = els.grid.querySelector(".product-card");
    if (firstCard) {
      firstCard.focus({ preventScroll: true });
    }
  }

  function showLoading() {
    els.emptyState.hidden = true;
    els.errorState.hidden = true;
    els.grid.hidden = false;
    els.grid.innerHTML = initialGridMarkup;
    els.grid.setAttribute("aria-busy", "true");
    els.resultSummary.textContent = "상품을 불러오는 중이에요…";
  }

  function showError() {
    els.grid.hidden = true;
    els.grid.setAttribute("aria-busy", "false");
    els.emptyState.hidden = true;
    els.errorState.hidden = false;
    els.resultSummary.textContent = "상품 목록을 불러오지 못했어요";
  }

  async function loadProducts() {
    showLoading();

    try {
      const response = await fetch("products.json", { cache: "no-store" });
      if (!response.ok) {
        throw new Error(`상품 목록 응답 오류: HTTP ${response.status}`);
      }

      const data = await response.json();
      const rawItems = Array.isArray(data) ? data : data && data.items;

      if (!Array.isArray(rawItems)) {
        throw new Error("products.json 형식이 올바르지 않습니다.");
      }

      const validItems = rawItems.filter(isValidProduct);
      if (rawItems.length && !validItems.length) {
        throw new Error("products.json에 표시할 수 있는 상품이 없습니다.");
      }

      state.products = validItems.map(normalizeProduct);
      state.loaded = true;

      ensureCategoryChips();
      updateCategoryCounts();
      updateHeroStats();
      updateChipStates();
      applyFilters();
    } catch (error) {
      console.error("상품 목록을 불러오지 못했습니다.", error);
      state.loaded = false;
      showError();
    }
  }

  function bindEvents() {
    els.searchInput.addEventListener("compositionstart", () => {
      isComposing = true;
    });

    els.searchInput.addEventListener("compositionend", () => {
      isComposing = false;
      state.query = els.searchInput.value;
      els.clearButton.hidden = els.searchInput.value.length === 0;
      applyFilters();
    });

    els.searchInput.addEventListener("input", () => {
      els.clearButton.hidden = els.searchInput.value.length === 0;
      if (isComposing) return;

      state.query = els.searchInput.value;
      applyFilters();
    });

    els.searchInput.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && els.searchInput.value) {
        event.preventDefault();
        clearSearch({ focus: true });
      }
    });

    els.clearButton.addEventListener("click", () => {
      clearSearch({ focus: true });
    });

    els.filterChips.addEventListener("click", (event) => {
      const chip = event.target.closest(".filter-chip");
      if (!chip || !els.filterChips.contains(chip)) return;
      setCategory(chip.dataset.category);
    });

    els.resetFilters.addEventListener("click", resetFilters);
    els.retryButton.addEventListener("click", loadProducts);
  }

  function syncSearchPlaceholder() {
    if (!els.searchInput) return;
    const narrow = window.innerWidth < 380;
    els.searchInput.placeholder = narrow
      ? "상품명 · #22 검색"
      : "상품명 또는 번호(#22) 검색";
  }

  function init() {
    els.searchInput = document.getElementById("searchInput");
    els.clearButton = document.getElementById("clearSearch");
    els.filterChips = document.querySelector(".filter-chips");
    els.grid = document.getElementById("productGrid");
    els.resultSummary = document.getElementById("resultSummary");
    els.emptyState = document.getElementById("emptyState");
    els.emptyMessage = document.getElementById("emptyMessage");
    els.resetFilters = document.getElementById("resetFilters");
    els.errorState = document.getElementById("errorState");
    els.retryButton = document.getElementById("retryButton");
    els.heroCount = document.getElementById("heroCount");
    els.heroBreakdown = document.getElementById("heroBreakdown");
    els.year = document.getElementById("year");

    if (!els.searchInput || !els.grid || !els.filterChips) return;

    initialGridMarkup = els.grid.innerHTML;
    if (els.year) {
      els.year.textContent = String(new Date().getFullYear());
    }

    bindEvents();
    syncSearchPlaceholder();

    let resizeTimer = null;
    window.addEventListener("resize", () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(syncSearchPlaceholder, 200);
    });

    loadProducts();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
