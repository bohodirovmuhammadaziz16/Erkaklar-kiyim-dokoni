/**
 * BEK ATELIER — Katalog Filtratsiyasi, Saralash va Mahsulot Kartalari
 */

import { PRODUCTS, CATEGORIES, formatUZS, attachImageFallback } from './products.js';
import { isInWishlist } from './cart.js';
import { refreshTiltCards } from './animations.js';

const filterState = {
  category: 'all',
  search: '',
  priceRange: 'all',
  size: 'all',
  color: 'all',
  sort: 'popular',
  discountOnly: false,
};

let callbacks = {
  onOpenProduct: null,
  onAddToCart: null,
  onToggleWishlist: null,
};

export function initFilters(handlers = {}) {
  callbacks = { ...callbacks, ...handlers };
  renderCategoryTabs();
  bindFilterEvents();
  applyFilters();
}

export function setCategoryFilter(category) {
  filterState.category = category || 'all';
  filterState.discountOnly = false;
  syncFilterControlsUI();
  applyFilters();
}

export function setSearchFilter(query) {
  filterState.search = (query || '').trim();
  syncFilterControlsUI();
  applyFilters();
}

export function setDiscountOnlyFilter() {
  resetAllFilters(false);
  filterState.discountOnly = true;
  filterState.sort = 'discount';
  syncFilterControlsUI();
  applyFilters();
}

export function resetAllFilters(shouldApply = true) {
  filterState.category = 'all';
  filterState.search = '';
  filterState.priceRange = 'all';
  filterState.size = 'all';
  filterState.color = 'all';
  filterState.sort = 'popular';
  filterState.discountOnly = false;
  syncFilterControlsUI();
  if (shouldApply) applyFilters();
}

function renderCategoryTabs() {
  const tabsContainer = document.getElementById('category-tabs');
  if (!tabsContainer) return;

  const allTab = `<button type="button" class="category-tab is-active" data-category-tab="all" role="tab" aria-selected="true">Barchasi</button>`;
  const catTabs = CATEGORIES.map(
    (cat) => `
      <button type="button" class="category-tab" data-category-tab="${cat.id}" role="tab" aria-selected="false">
        ${cat.title}
      </button>
    `
  ).join('');

  tabsContainer.innerHTML = allTab + catTabs;
}

function syncFilterControlsUI() {
  document.querySelectorAll('[data-category-tab]').forEach((btn) => {
    const active = btn.getAttribute('data-category-tab') === filterState.category;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', String(active));
  });

  const searchInput = document.getElementById('catalog-search-input');
  const priceSelect = document.getElementById('price-filter');
  const sizeSelect = document.getElementById('size-filter');
  const colorSelect = document.getElementById('color-filter');
  const sortSelect = document.getElementById('sort-select');

  if (searchInput) searchInput.value = filterState.search;
  if (priceSelect) priceSelect.value = filterState.priceRange;
  if (sizeSelect) sizeSelect.value = filterState.size;
  if (colorSelect) colorSelect.value = filterState.color;
  if (sortSelect) sortSelect.value = filterState.sort;
}

function bindFilterEvents() {
  const tabsContainer = document.getElementById('category-tabs');
  tabsContainer?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-category-tab]');
    if (!btn) return;
    filterState.category = btn.getAttribute('data-category-tab');
    filterState.discountOnly = false;
    syncFilterControlsUI();
    applyFilters();
  });

  document.getElementById('catalog-search-input')?.addEventListener('input', (e) => {
    filterState.search = e.target.value.trim();
    applyFilters();
  });

  document.getElementById('price-filter')?.addEventListener('change', (e) => {
    filterState.priceRange = e.target.value;
    applyFilters();
  });

  document.getElementById('size-filter')?.addEventListener('change', (e) => {
    filterState.size = e.target.value;
    applyFilters();
  });

  document.getElementById('color-filter')?.addEventListener('change', (e) => {
    filterState.color = e.target.value;
    applyFilters();
  });

  document.getElementById('sort-select')?.addEventListener('change', (e) => {
    filterState.sort = e.target.value;
    applyFilters();
  });

  document.getElementById('reset-filters-btn')?.addEventListener('click', () => resetAllFilters(true));
  document.getElementById('empty-reset-btn')?.addEventListener('click', () => resetAllFilters(true));
}

export function applyFilters() {
  const q = filterState.search.toLowerCase();

  let filtered = PRODUCTS.filter((product) => {
    if (filterState.category !== 'all' && product.category !== filterState.category) {
      return false;
    }

    if (filterState.discountOnly && product.discount <= 0) {
      return false;
    }

    if (q) {
      const haystack = `${product.name} ${product.category} ${product.description} ${product.colors.join(' ')} ${product.fabric}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }

    if (filterState.priceRange !== 'all') {
      const [minStr, maxStr] = filterState.priceRange.split('-');
      const min = Number(minStr);
      const max = Number(maxStr);
      if (product.price < min || product.price > max) return false;
    }

    if (filterState.size !== 'all' && !product.sizes.includes(filterState.size)) {
      return false;
    }

    if (filterState.color !== 'all' && !product.colors.includes(filterState.color)) {
      return false;
    }

    return true;
  });

  filtered = sortProducts(filtered, filterState.sort);
  renderCatalogGrid(filtered);
}

function sortProducts(list, mode) {
  const copy = [...list];
  switch (mode) {
    case 'price-asc':
      return copy.sort((a, b) => a.price - b.price);
    case 'price-desc':
      return copy.sort((a, b) => b.price - a.price);
    case 'newest':
      return copy.sort((a, b) => Number(b.isNew) - Number(a.isNew) || b.id - a.id);
    case 'discount':
      return copy.sort((a, b) => b.discount - a.discount || b.popularity - a.popularity);
    case 'popular':
    default:
      return copy.sort((a, b) => b.popularity - a.popularity);
  }
}

function renderCatalogGrid(items) {
  const grid = document.getElementById('catalog-grid');
  const emptyState = document.getElementById('catalog-empty');
  const countEl = document.getElementById('catalog-count');

  if (!grid) return;

  if (countEl) {
    countEl.textContent = `${items.length} ta mahsulot`;
  }

  if (items.length === 0) {
    grid.innerHTML = '';
    if (emptyState) emptyState.hidden = false;
    return;
  }

  if (emptyState) emptyState.hidden = true;
  grid.innerHTML = '';
  items.forEach((product) => {
    grid.appendChild(createProductCard(product));
  });

  refreshTiltCards();
}

export function createProductCard(product, { compact = false } = {}) {
  const card = document.createElement('article');
  card.className = 'product-card';
  card.setAttribute('data-tilt', '');

  const wished = isInWishlist(product.id);
  const tagHTML =
    product.discount > 0
      ? `<span class="product-tag product-tag--beige">-${product.discount}%</span>`
      : product.isNew
        ? `<span class="product-tag">Yangi</span>`
        : '';

  const oldPriceHTML = product.oldPrice
    ? `<span class="product-old-price tabular-nums">${formatUZS(product.oldPrice)}</span>`
    : '';

  const isSingleSize = product.sizes.length === 1 && product.sizes[0] === 'Universal';
  const sizeButtonsHTML = !compact && !isSingleSize
    ? `
      <div class="card-size-selector" role="group" aria-label="${product.name} o'lchamini tanlang">
        ${product.sizes
          .map(
            (sz) =>
              `<button type="button" class="mini-size-btn" data-card-size="${sz}">${sz}</button>`
          )
          .join('')}
      </div>
    `
    : '';

  card.innerHTML = `
    <div class="product-media">
      ${tagHTML}
      <div class="product-media-actions">
        <button
          type="button"
          class="card-icon-btn ${wished ? 'is-active' : ''}"
          data-wishlist-id="${product.id}"
          aria-label="${product.name} tanlanganlarga qo'shish"
          aria-pressed="${wished}"
          title="Tanlanganlarga saqlash"
        >
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
            <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"></path>
          </svg>
        </button>
        <button
          type="button"
          class="card-icon-btn"
          data-open-3d="${product.id}"
          aria-label="${product.name} 3D ko'rinishda ochish"
          title="3D ko'rish (360°)"
          style="font-size: 0.7rem; font-weight: 700; letter-spacing: 0.04em;"
        >
          3D
        </button>
        <button
          type="button"
          class="card-icon-btn"
          data-quick-open="${product.id}"
          aria-label="${product.name} tezkor ko'rish"
          title="Tezkor ko'rish"
        >
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
            <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"></path>
            <circle cx="12" cy="12" r="3"></circle>
          </svg>
        </button>
      </div>
      <button type="button" class="product-img-btn" data-quick-open="${product.id}" aria-label="${product.name} tafsilotlarini ochish">
        <img
          src="${product.image}"
          alt="${product.name}"
          style="object-position: ${product.objectPosition}"
          loading="lazy"
          referrerpolicy="no-referrer"
        />
      </button>
    </div>

    <div class="product-body">
      <div class="product-meta-row">
        <span>${product.category} · ${product.defaultColor}</span>
        <span class="product-rating tabular-nums">&#9733; ${product.rating.toFixed(1)}</span>
      </div>
      <button type="button" class="product-title-btn" data-quick-open="${product.id}">
        ${product.name}
      </button>
      <div class="product-price-row">
        <strong class="product-price tabular-nums">${formatUZS(product.price)}</strong>
        ${oldPriceHTML}
      </div>
      ${sizeButtonsHTML}
      <div class="product-card-footer">
        <button type="button" class="btn btn--sm btn--dark" data-card-add="${product.id}">
          Savatga qo'shish
        </button>
      </div>
    </div>
  `;

  attachImageFallback(card.querySelector('img'), product.name);

  let selectedCardSize = isSingleSize ? 'Universal' : '';
  card.querySelectorAll('[data-card-size]').forEach((sizeBtn) => {
    sizeBtn.addEventListener('click', () => {
      card.querySelectorAll('[data-card-size]').forEach((b) => b.classList.remove('is-selected'));
      sizeBtn.classList.add('is-selected');
      selectedCardSize = sizeBtn.getAttribute('data-card-size');
    });
  });

  card.querySelectorAll(`[data-quick-open="${product.id}"]`).forEach((btn) => {
    btn.addEventListener('click', () => callbacks.onOpenProduct?.(product.id));
  });

  card.querySelector(`[data-open-3d="${product.id}"]`)?.addEventListener('click', () => {
    callbacks.onOpenProduct?.(product.id, { initial3D: true });
  });

  card.querySelector(`[data-wishlist-id="${product.id}"]`)?.addEventListener('click', () => {
    callbacks.onToggleWishlist?.(product.id);
  });

  card.querySelector(`[data-card-add="${product.id}"]`)?.addEventListener('click', () => {
    if (!selectedCardSize) {
      // Size-dependent items require size selection first
      callbacks.onOpenProduct?.(product.id, { requireSizeNotice: true });
      return;
    }
    callbacks.onAddToCart?.(product.id, selectedCardSize, product.defaultColor, 1);
  });

  return card;
}
