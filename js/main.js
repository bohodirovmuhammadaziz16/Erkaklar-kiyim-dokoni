/**
 * BEK ATELIER — Asosiy Ilova Kontrolleri
 * Navigatsiya, Qidiruv, Mahsulot tafsilotlari va 3D Ko'rish modali, Drawers, Obuna va Kabinet
 */

import { CATEGORIES, PRODUCTS, formatUZS, getProductById, attachImageFallback } from './products.js';
import {
  initCartSystem,
  addToCart,
  updateCartQuantity,
  removeFromCart,
  toggleWishlist,
  isInWishlist,
  syncWishlistButtons,
} from './cart.js';
import {
  initFilters,
  createProductCard,
  setCategoryFilter,
  setSearchFilter,
  setDiscountOnlyFilter,
} from './filters.js';
import {
  initAnimations,
  refreshTiltCards,
  initInteractive3DViewer,
  destroyInteractive3DViewer,
} from './animations.js';
import { renderCheckoutModal, getSavedOrders } from './checkout.js';

document.addEventListener('DOMContentLoaded', () => {
  initCartSystem({ onToast: showToast });
  renderCategoriesSection();
  renderNewCollectionSlider();
  renderBestSellers();

  initFilters({
    onOpenProduct: openProductModal,
    onAddToCart: handleAddToCart,
    onToggleWishlist: toggleWishlist,
  });

  bindHeaderAndNavigation();
  bindSearchSystem();
  bindDrawersAndModals();
  bindNewsletterForm();
  bindSpecialOffersAction();
  bindFooterInfoModals();
  initAnimations();
});

function handleAddToCart(productId, size, color, quantity = 1) {
  const ok = addToCart(productId, size, color, quantity);
  if (ok) {
    openDrawer('cart-drawer');
  }
  return ok;
}

/* ==========================================================================
   Render Categories, New Collection & Best Sellers
   ========================================================================== */

function renderCategoriesSection() {
  const grid = document.getElementById('categories-grid');
  if (!grid) return;

  grid.innerHTML = '';
  CATEGORIES.forEach((cat) => {
    const count = PRODUCTS.filter((p) => p.category === cat.id).length;
    const card = document.createElement('button');
    card.type = 'button';
    card.className = `category-card ${cat.wide ? 'category-card--wide' : ''}`;
    card.setAttribute('data-tilt', '');
    card.innerHTML = `
      <div class="category-img-wrap">
        <img
          src="${cat.image}"
          alt="${cat.title}"
          style="object-position: ${cat.objectPosition}"
          loading="lazy"
          referrerpolicy="no-referrer"
        />
      </div>
      <div class="category-card-body">
        <h3>${cat.title}</h3>
        <span class="category-count tabular-nums">${count} model &rarr;</span>
      </div>
    `;

    attachImageFallback(card.querySelector('img'), cat.title);
    card.addEventListener('click', () => {
      setCategoryFilter(cat.id);
      document.getElementById('katalog')?.scrollIntoView({ behavior: 'smooth' });
    });

    grid.appendChild(card);
  });
}

function renderNewCollectionSlider() {
  const track = document.getElementById('new-collection-track');
  if (!track) return;

  const newItems = PRODUCTS.filter((p) => p.isNew);
  track.innerHTML = '';
  newItems.forEach((product) => {
    track.appendChild(
      createProductCard(product, {
        compact: true,
      })
    );
  });
}

function renderBestSellers() {
  const grid = document.getElementById('bestsellers-grid');
  if (!grid) return;

  const bestItems = PRODUCTS.filter((p) => p.isBestSeller).slice(0, 4);
  grid.innerHTML = '';
  bestItems.forEach((product) => {
    grid.appendChild(createProductCard(product));
  });
}

/* ==========================================================================
   Header, Sticky Scroll, Mobile Menu
   ========================================================================== */

function bindHeaderAndNavigation() {
  const header = document.getElementById('site-header');
  const mobileBtn = document.getElementById('mobile-menu-btn');
  const mobileDrawer = document.getElementById('mobile-nav-drawer');
  const mobileClose = document.getElementById('mobile-menu-close');

  window.addEventListener(
    'scroll',
    () => {
      header?.classList.toggle('is-scrolled', window.scrollY > 24);
    },
    { passive: true }
  );

  document.querySelectorAll('.main-nav .nav-link').forEach((link) => {
    link.addEventListener('click', () => {
      document.querySelectorAll('.main-nav .nav-link').forEach((l) => l.classList.remove('active'));
      link.classList.add('active');
    });
  });

  const closeMobileMenu = () => {
    mobileDrawer?.classList.remove('is-open');
    mobileDrawer?.setAttribute('aria-hidden', 'true');
    mobileBtn?.setAttribute('aria-expanded', 'false');
    hideBackdropIfIdle();
  };

  mobileBtn?.addEventListener('click', () => {
    mobileDrawer?.classList.add('is-open');
    mobileDrawer?.setAttribute('aria-hidden', 'false');
    mobileBtn.setAttribute('aria-expanded', 'true');
    showBackdrop();
  });

  mobileClose?.addEventListener('click', closeMobileMenu);
  mobileDrawer?.querySelectorAll('a').forEach((a) => {
    a.addEventListener('click', closeMobileMenu);
  });

  // Hero floating 3D showcase quick-open
  document.querySelectorAll('.hero-floating-card [data-open-3d]').forEach((btn) => {
    btn.addEventListener('click', () => {
      openProductModal(Number(btn.getAttribute('data-open-3d')), { initial3D: true });
    });
  });
}

/* ==========================================================================
   Header Search System
   ========================================================================== */

function bindSearchSystem() {
  const toggleBtn = document.getElementById('search-toggle-btn');
  const panel = document.getElementById('header-search-panel');
  const closeBtn = document.getElementById('search-close-btn');
  const form = document.getElementById('header-search-form');
  const input = document.getElementById('header-search-input');
  const resultsBox = document.getElementById('header-search-results');

  const closeSearch = () => {
    if (!panel) return;
    panel.hidden = true;
    toggleBtn?.setAttribute('aria-expanded', 'false');
  };

  toggleBtn?.addEventListener('click', () => {
    if (!panel) return;
    const isHidden = panel.hidden;
    panel.hidden = !isHidden;
    toggleBtn.setAttribute('aria-expanded', String(isHidden));
    if (isHidden) {
      input?.focus();
    }
  });

  closeBtn?.addEventListener('click', closeSearch);

  input?.addEventListener('input', () => {
    const q = input.value.trim().toLowerCase();
    setSearchFilter(q);

    if (!resultsBox) return;
    if (!q) {
      resultsBox.hidden = true;
      resultsBox.innerHTML = '';
      return;
    }

    const matches = PRODUCTS.filter((p) =>
      `${p.name} ${p.category} ${p.colors.join(' ')}`.toLowerCase().includes(q)
    ).slice(0, 4);

    if (matches.length === 0) {
      resultsBox.hidden = false;
      resultsBox.innerHTML = `<p style="grid-column: 1 / -1; color: var(--color-muted); font-size: 0.875rem;">"${input.value}" bo'yicha mahsulot topilmadi.</p>`;
      return;
    }

    resultsBox.hidden = false;
    resultsBox.innerHTML = '';
    matches.forEach((p) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'search-result-item';
      btn.innerHTML = `
        <img src="${p.image}" alt="${p.name}" style="object-position: ${p.objectPosition}" referrerpolicy="no-referrer" />
        <div>
          <h4>${p.name}</h4>
          <span class="tabular-nums">${formatUZS(p.price)}</span>
        </div>
      `;
      attachImageFallback(btn.querySelector('img'), p.name);
      btn.addEventListener('click', () => {
        closeSearch();
        openProductModal(p.id);
      });
      resultsBox.appendChild(btn);
    });
  });

  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    setSearchFilter(input?.value.trim() || '');
    closeSearch();
    document.getElementById('katalog')?.scrollIntoView({ behavior: 'smooth' });
  });
}

/* ==========================================================================
   Drawers & Modals Management
   ========================================================================== */

function showBackdrop() {
  const backdrop = document.getElementById('overlay-backdrop');
  if (backdrop) backdrop.hidden = false;
}

function hideBackdropIfIdle() {
  const hasOpen =
    document.querySelector('.drawer.is-open, .modal.is-open, .mobile-nav-drawer.is-open');
  const backdrop = document.getElementById('overlay-backdrop');
  if (!hasOpen && backdrop) backdrop.hidden = true;
}

export function openDrawer(id) {
  closeAllOverlays();
  const drawer = document.getElementById(id);
  if (!drawer) return;
  drawer.classList.add('is-open');
  drawer.setAttribute('aria-hidden', 'false');
  showBackdrop();
}

export function openModal(id) {
  closeAllOverlays();
  const modal = document.getElementById(id);
  if (!modal) return;
  modal.classList.add('is-open');
  modal.setAttribute('aria-hidden', 'false');
  showBackdrop();
}

export function closeAllOverlays() {
  destroyInteractive3DViewer();
  document.querySelectorAll('.drawer.is-open, .modal.is-open, .mobile-nav-drawer.is-open').forEach((el) => {
    el.classList.remove('is-open');
    el.setAttribute('aria-hidden', 'true');
  });
  hideBackdropIfIdle();
}

function bindDrawersAndModals() {
  document.getElementById('cart-btn')?.addEventListener('click', () => openDrawer('cart-drawer'));
  document.getElementById('wishlist-btn')?.addEventListener('click', () => openDrawer('wishlist-drawer'));
  document.getElementById('account-btn')?.addEventListener('click', openAccountModal);

  document.getElementById('checkout-open-btn')?.addEventListener('click', () => {
    renderCheckoutModal({
      onOrderComplete: () => {
        showToast('Buyurtmangiz muvaffaqiyatli qabul qilindi!');
      },
    });
    openModal('checkout-modal');
  });

  document.addEventListener('click', (e) => {
    const closeDrawerBtn = e.target.closest('[data-close-drawer]');
    if (closeDrawerBtn) {
      closeAllOverlays();
      return;
    }

    const closeModalBtn = e.target.closest('[data-close-modal]');
    if (closeModalBtn) {
      closeAllOverlays();
      return;
    }

    if (e.target.classList.contains('modal')) {
      closeAllOverlays();
      return;
    }

    const minusBtn = e.target.closest('[data-qty-minus]');
    if (minusBtn) {
      updateCartQuantity(Number(minusBtn.getAttribute('data-qty-minus')), -1);
      return;
    }

    const plusBtn = e.target.closest('[data-qty-plus]');
    if (plusBtn) {
      updateCartQuantity(Number(plusBtn.getAttribute('data-qty-plus')), 1);
      return;
    }

    const removeCartBtn = e.target.closest('[data-remove-cart]');
    if (removeCartBtn) {
      removeFromCart(Number(removeCartBtn.getAttribute('data-remove-cart')));
      return;
    }

    const removeWishBtn = e.target.closest('[data-remove-wishlist]');
    if (removeWishBtn) {
      toggleWishlist(Number(removeWishBtn.getAttribute('data-remove-wishlist')));
      return;
    }

    const drawerQuickOpen = e.target.closest('#wishlist-drawer [data-quick-open]');
    if (drawerQuickOpen) {
      openProductModal(Number(drawerQuickOpen.getAttribute('data-quick-open')));
    }
  });

  document.getElementById('overlay-backdrop')?.addEventListener('click', closeAllOverlays);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeAllOverlays();
    }
  });
}

/* ==========================================================================
   Product Details Modal + Interactive 360° 3D Ko'rish Mode
   ========================================================================== */

function openProductModal(productId, { requireSizeNotice = false, initial3D = false } = {}) {
  const product = getProductById(productId);
  const body = document.getElementById('product-modal-body');
  if (!product || !body) return;

  const isSingleSize = product.sizes.length === 1 && product.sizes[0] === 'Universal';
  let selectedSize = isSingleSize ? 'Universal' : '';
  let selectedColor = product.defaultColor;
  let quantity = 1;
  let wished = isInWishlist(product.id);

  const oldPriceHTML = product.oldPrice
    ? `<span class="product-old-price tabular-nums">${formatUZS(product.oldPrice)}</span>`
    : '';

  const thumbsHTML = product.gallery
    .map(
      (g, idx) => `
      <button type="button" class="pdp-thumb-btn ${idx === 0 ? 'is-active' : ''}" data-gallery-idx="${idx}" aria-label="${g.label}">
        <img src="${g.src}" alt="${product.name} - ${g.label}" style="object-position: ${g.pos}" referrerpolicy="no-referrer" />
      </button>
    `
    )
    .join('');

  body.innerHTML = `
    <div class="pdp-grid">
      <div>
        <div class="pdp-view-tabs" role="tablist" aria-label="Ko'rish rejimi">
          <button type="button" class="pdp-view-tab ${!initial3D ? 'is-active' : ''}" data-pdp-mode="photo" role="tab" aria-selected="${!initial3D}">
            Foto galereya
          </button>
          <button type="button" class="pdp-view-tab ${initial3D ? 'is-active' : ''}" data-pdp-mode="3d" role="tab" aria-selected="${initial3D}">
            3D ko'rish (360°)
          </button>
        </div>

        <div id="pdp-photo-panel" ${initial3D ? 'hidden' : ''}>
          <div class="pdp-main-img-wrap">
            <img
              id="pdp-main-img"
              src="${product.gallery[0].src}"
              alt="${product.name}"
              style="object-position: ${product.gallery[0].pos}"
              referrerpolicy="no-referrer"
            />
          </div>
          <div class="pdp-thumbs">${thumbsHTML}</div>
        </div>

        <div id="pdp-3d-panel" ${initial3D ? '' : 'hidden'}>
          <div id="pdp-3d-stage" class="pdp-3d-stage" aria-label="360 darajali 3D ko'rish maydoni">
            <div class="pdp-3d-hint-bar">
              <span>Sichqoncha bilan aylantiring</span>
              <span class="tabular-nums" data-3d-angle>342°</span>
            </div>
            <div class="pdp-3d-floor"></div>
            <div class="pdp-3d-object">
              <div class="pdp-3d-face pdp-3d-face--front">
                <img src="${product.image}" alt="${product.name} 3D ko'rinish" style="object-position: ${product.objectPosition}" referrerpolicy="no-referrer" />
                <div class="pdp-3d-sheen"></div>
                <span class="pdp-3d-float-badge">${product.category}</span>
              </div>
              <div class="pdp-3d-edge pdp-3d-edge--right"></div>
              <div class="pdp-3d-edge pdp-3d-edge--left"></div>
              <div class="pdp-3d-face pdp-3d-face--back">
                <div>
                  <span class="flip-kicker">BEK ATELIER · 3D PASPORT</span>
                  <h3 style="font-family: var(--font-display); font-size: 1.5rem; margin-top: 6px;">${product.name}</h3>
                </div>
                <ul class="craft-specs">
                  <li><span>Kategoriya</span><strong>${product.category}</strong></li>
                  <li><span>Rang</span><strong>${product.defaultColor}</strong></li>
                  <li><span>Mato</span><strong>${product.fabric.split('·')[0].trim()}</strong></li>
                  <li><span>Reyting</span><strong>&#9733; ${product.rating.toFixed(1)} / 5.0</strong></li>
                </ul>
                <span style="font-size: 0.78rem; color: var(--color-beige);">Old tomonga aylantirish uchun torting</span>
              </div>
            </div>
          </div>

          <div class="pdp-3d-controls">
            <button type="button" class="pdp-3d-btn is-active" data-3d-spin>Avto-aylanish</button>
            <button type="button" class="pdp-3d-btn" data-3d-preset="front">Oldi</button>
            <button type="button" class="pdp-3d-btn" data-3d-preset="side">Yon</button>
            <button type="button" class="pdp-3d-btn" data-3d-preset="back">Orqa</button>
            <button type="button" class="pdp-3d-btn" data-3d-preset="reset">Tiklash</button>
            <label class="pdp-3d-zoom-wrap">
              <span>Zoom</span>
              <input type="range" min="0.8" max="1.35" step="0.05" value="1" data-3d-zoom aria-label="3D yaqinlashtirish" />
            </label>
          </div>
        </div>
      </div>

      <div class="pdp-details">
        <div class="product-meta-row">
          <span>${product.category}</span>
          <span class="product-rating tabular-nums">&#9733; ${product.rating.toFixed(1)}</span>
        </div>
        <h2 id="modal-product-title" class="pdp-title">${product.name}</h2>

        <div class="product-price-row">
          <strong class="product-price tabular-nums" style="font-size: 1.25rem;">${formatUZS(product.price)}</strong>
          ${oldPriceHTML}
        </div>

        <p class="pdp-desc">${product.description}</p>
        <p class="shipping-note"><strong>Mato tarkibi:</strong> ${product.fabric}</p>

        <div>
          <span class="pdp-label">Rang: <strong id="pdp-color-label">${selectedColor}</strong></span>
          <div class="pdp-options-row">
            ${product.colors
              .map(
                (c) =>
                  `<button type="button" class="pdp-option-btn ${c === selectedColor ? 'is-selected' : ''}" data-pdp-color="${c}">${c}</button>`
              )
              .join('')}
          </div>
        </div>

        <div>
          <span class="pdp-label">O'lcham ${isSingleSize ? '' : '(tanlash majburiy)'}</span>
          <div class="pdp-options-row">
            ${product.sizes
              .map(
                (sz) =>
                  `<button type="button" class="pdp-option-btn ${isSingleSize ? 'is-selected' : ''}" data-pdp-size="${sz}">${sz}</button>`
              )
              .join('')}
          </div>
          <p id="pdp-size-error" class="pdp-error">${requireSizeNotice && !isSingleSize ? "Iltimos, davom etish uchun o'lchamni tanlang." : ''}</p>
        </div>

        <div>
          <span class="pdp-label">Soni</span>
          <div class="qty-stepper">
            <button type="button" id="pdp-qty-minus" aria-label="Kamaytirish">&minus;</button>
            <span id="pdp-qty-val">1</span>
            <button type="button" id="pdp-qty-plus" aria-label="Oshirish">+</button>
          </div>
        </div>

        <div class="pdp-actions">
          <button type="button" id="pdp-add-cart-btn" class="btn btn--dark">Savatga qo'shish</button>
          <button type="button" id="pdp-wishlist-btn" class="btn btn--outline-dark">
            ${wished ? 'Tanlanganlarda' : "Tanlanganlarga qo'shish"}
          </button>
        </div>
      </div>
    </div>
  `;

  attachImageFallback(document.getElementById('pdp-main-img'), product.name);
  body.querySelectorAll('.pdp-thumb-btn img, #pdp-3d-stage img').forEach((img) => attachImageFallback(img, product.name));

  // Mode Switcher (Foto galereya vs 3D ko'rish)
  const photoPanel = document.getElementById('pdp-photo-panel');
  const panel3D = document.getElementById('pdp-3d-panel');
  const stage3D = document.getElementById('pdp-3d-stage');

  body.querySelectorAll('[data-pdp-mode]').forEach((tab) => {
    tab.addEventListener('click', () => {
      const mode = tab.getAttribute('data-pdp-mode');
      body.querySelectorAll('[data-pdp-mode]').forEach((t) => {
        const active = t === tab;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
      });

      if (mode === '3d') {
        if (photoPanel) photoPanel.hidden = true;
        if (panel3D) panel3D.hidden = false;
        initInteractive3DViewer(stage3D);
      } else {
        destroyInteractive3DViewer();
        if (panel3D) panel3D.hidden = true;
        if (photoPanel) photoPanel.hidden = false;
      }
    });
  });

  // Gallery thumbnails
  body.querySelectorAll('[data-gallery-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const g = product.gallery[Number(btn.getAttribute('data-gallery-idx'))];
      const mainImg = document.getElementById('pdp-main-img');
      if (mainImg && g) {
        mainImg.src = g.src;
        mainImg.style.objectPosition = g.pos;
      }
      body.querySelectorAll('[data-gallery-idx]').forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
    });
  });

  // Color selection
  body.querySelectorAll('[data-pdp-color]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedColor = btn.getAttribute('data-pdp-color');
      document.getElementById('pdp-color-label').textContent = selectedColor;
      body.querySelectorAll('[data-pdp-color]').forEach((b) => b.classList.remove('is-selected'));
      btn.classList.add('is-selected');
    });
  });

  // Size selection
  body.querySelectorAll('[data-pdp-size]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedSize = btn.getAttribute('data-pdp-size');
      document.getElementById('pdp-size-error').textContent = '';
      body.querySelectorAll('[data-pdp-size]').forEach((b) => b.classList.remove('is-selected'));
      btn.classList.add('is-selected');
    });
  });

  // Quantity stepper
  const qtyValEl = document.getElementById('pdp-qty-val');
  document.getElementById('pdp-qty-minus')?.addEventListener('click', () => {
    if (quantity > 1) {
      quantity -= 1;
      qtyValEl.textContent = String(quantity);
    }
  });
  document.getElementById('pdp-qty-plus')?.addEventListener('click', () => {
    quantity += 1;
    qtyValEl.textContent = String(quantity);
  });

  // Add to cart button
  document.getElementById('pdp-add-cart-btn')?.addEventListener('click', () => {
    if (!selectedSize) {
      document.getElementById('pdp-size-error').textContent =
        "Savatga qo'shishdan oldin o'lchamni tanlang.";
      return;
    }
    const ok = addToCart(product.id, selectedSize, selectedColor, quantity);
    if (ok) {
      openDrawer('cart-drawer');
    }
  });

  // Wishlist toggle button
  const wishBtn = document.getElementById('pdp-wishlist-btn');
  wishBtn?.addEventListener('click', () => {
    wished = toggleWishlist(product.id);
    wishBtn.textContent = wished ? 'Tanlanganlarda' : "Tanlanganlarga qo'shish";
    syncWishlistButtons();
  });

  openModal('product-modal');
  if (initial3D) {
    initInteractive3DViewer(stage3D);
  }
}

/* ==========================================================================
   Account, Special Offers, Newsletter & Footer Info Modals
   ========================================================================== */

function openAccountModal() {
  const body = document.getElementById('info-modal-body');
  if (!body) return;

  const orders = getSavedOrders();
  const ordersHTML =
    orders.length === 0
      ? '<p style="color: var(--color-muted);">Hozircha saqlangan buyurtmalar mavjud emas.</p>'
      : orders
          .map(
            (o) => `
          <div class="account-order-card">
            <div style="display:flex; justify-content:space-between; gap:8px; margin-bottom:4px;">
              <strong class="tabular-nums">#${o.orderId}</strong>
              <span>${o.createdAt} · ${o.status}</span>
            </div>
            <div>${o.customer.region}, ${o.customer.district} · ${o.customer.paymentMethod}</div>
            <strong class="tabular-nums">${formatUZS(o.totals.total)}</strong>
          </div>
        `
          )
          .join('');

  body.innerHTML = `
    <p class="section-kicker">Shaxsiy kabinet</p>
    <h2 id="info-modal-title">Mijoz profili va buyurtmalar</h2>
    <p>
      BEK ATELIER do'konidagi savatingiz, tanlangan mahsulotlaringiz va rasmiylashtirilgan buyurtmalar tarixi brauzeringizda xavfsiz saqlanadi.
    </p>
    <div style="padding:14px; background:var(--color-light-gray); border:1px solid var(--color-border); margin: 16px 0;">
      <strong>Hududiy servis:</strong> O'zbekiston (UZS)<br />
      <strong>Aloqa markazi:</strong> +998 71 200 45 90
    </div>
    <h3 style="font-family:var(--font-display); font-size:1.35rem; margin-top:16px;">So'nggi buyurtmalar (Demo)</h3>
    <div class="account-orders-list">${ordersHTML}</div>
  `;

  openModal('info-modal');
}

function bindSpecialOffersAction() {
  document.getElementById('view-discounts-btn')?.addEventListener('click', () => {
    setDiscountOnlyFilter();
    document.getElementById('katalog')?.scrollIntoView({ behavior: 'smooth' });
    showToast('Chegirmadagi modellar filtrlandi.');
  });
}

function bindNewsletterForm() {
  const form = document.getElementById('newsletter-form');
  const emailInput = document.getElementById('newsletter-email');
  const feedback = document.getElementById('newsletter-feedback');

  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    const email = (emailInput?.value || '').trim();
    const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

    if (!valid) {
      feedback.textContent = "Iltimos, to'g'ri elektron pochta manzilini kiriting.";
      feedback.className = 'form-feedback is-error';
      return;
    }

    try {
      localStorage.setItem('bek_atelier_newsletter_email', email);
    } catch {
      // Ignore storage error
    }

    feedback.textContent =
      "Obunangiz tasdiqlandi! Yangi kolleksiya xabarlari pochtangizga yuboriladi (demo).";
    feedback.className = 'form-feedback is-success';
    emailInput.value = '';
    showToast("Yangiliklarga muvaffaqiyatli obuna bo'ldingiz.");
  });
}

function bindFooterInfoModals() {
  const INFO_CONTENT = {
    delivery: {
      title: 'Yetkazib berish haqida',
      html: `
        <p><strong>Toshkent shahri bo'ylab:</strong> Buyurtma tasdiqlangandan so'ng 24 soat ichida kuryer orqali yetkaziladi. 1 500 000 so'mdan yuqori xaridlar uchun yetkazib berish bepul (aks holda 45 000 so'm).</p>
        <p><strong>Viloyatlarga:</strong> Samarqand, Buxoro, Farg'ona, Andijon, Namangan va boshqa hududlarga 2–3 ish kuni ichida yetkazib beriladi.</p>
      `,
    },
    returns: {
      title: 'Qaytarish va almashtirish siyosati',
      html: `
        <p>Kiyilmagan, yorliqlari saqlangan va asl qadoqdagi mahsulotlarni xarid qilingan kundan boshlab <strong>14 kun</strong> ichida boshqa o'lchamga almashtirishingiz yoki qaytarishingiz mumkin.</p>
        <p>Qaytarish bo'yicha murojaat uchun: <strong>+998 71 200 45 90</strong>.</p>
      `,
    },
    sizing: {
      title: "O'lchamlar jadvali",
      html: `
        <p><strong>S (46):</strong> Ko'krak 92–96 sm · Bel 78–82 sm</p>
        <p><strong>M (48):</strong> Ko'krak 96–100 sm · Bel 82–86 sm</p>
        <p><strong>L (50):</strong> Ko'krak 100–104 sm · Bel 86–90 sm</p>
        <p><strong>XL (52):</strong> Ko'krak 104–108 sm · Bel 90–94 sm</p>
        <p><strong>XXL (54):</strong> Ko'krak 108–112 sm · Bel 94–98 sm</p>
      `,
    },
    payments: {
      title: "To'lov usullari",
      html: `
        <p>Siz buyurtmani o'zingizga qulay usulda to'lashingiz mumkin: kuryerga <strong>Naqd pul</strong> orqali, shuningdek <strong>Click</strong>, <strong>Payme</strong>, <strong>Uzcard / Humo</strong> hamda <strong>Visa / Mastercard</strong> kartalari orqali.</p>
      `,
    },
    telegram: {
      title: 'BEK ATELIER Telegram kanali',
      html: `<p>Yangi kelgan modellar, stilist tavsiyalari va tezkor buyurtma uchun rasmiy Telegram kanalimiz: <strong>@bek_atelier_uz</strong> (namoyishiy ma'lumot).</p>`,
    },
    instagram: {
      title: 'BEK ATELIER Instagram sahifasi',
      html: `<p>Mavsumiy lookbook suratlar va video sharhlar: <strong>@bekatelier.official</strong> (namoyishiy ma'lumot).</p>`,
    },
    facebook: {
      title: 'BEK ATELIER Facebook sahifasi',
      html: `<p>Atelye yangiliklari va tadbirlar: <strong>facebook.com/bekatelier.uz</strong> (namoyishiy ma'lumot).</p>`,
    },
  };

  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-info-modal]');
    if (!trigger) return;
    const key = trigger.getAttribute('data-info-modal');
    const data = INFO_CONTENT[key];
    const body = document.getElementById('info-modal-body');
    if (!data || !body) return;

    body.innerHTML = `
      <p class="section-kicker">Ma'lumot</p>
      <h2 id="info-modal-title">${data.title}</h2>
      ${data.html}
    `;
    openModal('info-modal');
  });
}

/* ==========================================================================
   Toast Feedback
   ========================================================================== */

export function showToast(message) {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  container.appendChild(toast);

  window.setTimeout(() => {
    toast.remove();
  }, 3200);
}

refreshTiltCards();
