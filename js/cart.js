/**
 * BEK ATELIER — Savat va Tanlanganlar (Wishlist) Boshqaruvi
 * localStorage yordamida ma'lumotlarni saqlash va tiklash
 */

import { getProductById, formatUZS, attachImageFallback } from './products.js';

const CART_STORAGE_KEY = 'bek_atelier_cart_v1';
const WISHLIST_STORAGE_KEY = 'bek_atelier_wishlist_v1';

export const FREE_DELIVERY_THRESHOLD = 1500000;
export const STANDARD_DELIVERY_FEE = 45000;

let cartState = [];
let wishlistState = [];
let onToastCallback = null;

export function initCartSystem({ onToast } = {}) {
  onToastCallback = onToast || null;
  cartState = loadJSON(CART_STORAGE_KEY, []);
  wishlistState = loadJSON(WISHLIST_STORAGE_KEY, []);
  updateBadges();
  renderCartDrawer();
  renderWishlistDrawer();
}

function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function saveCart() {
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartState));
  } catch {
    // Ignore storage quota issues safely
  }
}

function saveWishlist() {
  try {
    localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlistState));
  } catch {
    // Ignore storage quota issues safely
  }
}

export function getCart() {
  return [...cartState];
}

export function getWishlist() {
  return [...wishlistState];
}

export function isInWishlist(productId) {
  return wishlistState.includes(Number(productId));
}

export function calculateCartTotals() {
  const subtotal = cartState.reduce((sum, item) => {
    const product = getProductById(item.productId);
    return product ? sum + product.price * item.quantity : sum;
  }, 0);

  const itemCount = cartState.reduce((sum, item) => sum + item.quantity, 0);
  const delivery =
    subtotal === 0 ? 0 : subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : STANDARD_DELIVERY_FEE;
  const total = subtotal + delivery;

  return { subtotal, delivery, total, itemCount };
}

export function addToCart(productId, size, color, quantity = 1) {
  const product = getProductById(productId);
  if (!product) return false;

  const chosenSize = size || (product.sizes.includes('Universal') ? 'Universal' : '');
  if (!chosenSize) {
    if (onToastCallback) {
      onToastCallback("Iltimos, avval mahsulot o'lchamini tanlang.");
    }
    return false;
  }

  const chosenColor = color || product.defaultColor;
  const qty = Math.max(1, Number(quantity) || 1);

  const existing = cartState.find(
    (item) =>
      item.productId === product.id &&
      item.size === chosenSize &&
      item.color === chosenColor
  );

  if (existing) {
    existing.quantity += qty;
  } else {
    cartState.push({
      productId: product.id,
      size: chosenSize,
      color: chosenColor,
      quantity: qty,
    });
  }

  saveCart();
  updateBadges();
  renderCartDrawer();

  if (onToastCallback) {
    onToastCallback(`${product.name} (${chosenSize}) savatga qo'shildi.`);
  }
  return true;
}

export function updateCartQuantity(index, delta) {
  const item = cartState[index];
  if (!item) return;
  item.quantity += delta;
  if (item.quantity <= 0) {
    cartState.splice(index, 1);
  }
  saveCart();
  updateBadges();
  renderCartDrawer();
}

export function removeFromCart(index) {
  cartState.splice(index, 1);
  saveCart();
  updateBadges();
  renderCartDrawer();
}

export function clearCart() {
  cartState = [];
  saveCart();
  updateBadges();
  renderCartDrawer();
}

export function toggleWishlist(productId) {
  const id = Number(productId);
  const product = getProductById(id);
  if (!product) return false;

  const idx = wishlistState.indexOf(id);
  let added = false;
  if (idx > -1) {
    wishlistState.splice(idx, 1);
    if (onToastCallback) {
      onToastCallback(`${product.name} tanlanganlardan olib tashlandi.`);
    }
  } else {
    wishlistState.push(id);
    added = true;
    if (onToastCallback) {
      onToastCallback(`${product.name} tanlanganlarga saqlandi.`);
    }
  }

  saveWishlist();
  updateBadges();
  renderWishlistDrawer();
  syncWishlistButtons();
  return added;
}

export function syncWishlistButtons() {
  document.querySelectorAll('[data-wishlist-id]').forEach((btn) => {
    const id = Number(btn.getAttribute('data-wishlist-id'));
    const active = isInWishlist(id);
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  });
}

export function updateBadges() {
  const { itemCount } = calculateCartTotals();
  const cartBadge = document.getElementById('cart-count');
  const drawerCartBadge = document.getElementById('drawer-cart-count');
  const wishlistBadge = document.getElementById('wishlist-count');
  const drawerWishlistBadge = document.getElementById('drawer-wishlist-count');

  if (cartBadge) cartBadge.textContent = String(itemCount);
  if (drawerCartBadge) drawerCartBadge.textContent = String(itemCount);
  if (wishlistBadge) wishlistBadge.textContent = String(wishlistState.length);
  if (drawerWishlistBadge) drawerWishlistBadge.textContent = String(wishlistState.length);
}

export function renderCartDrawer() {
  const container = document.getElementById('cart-items-container');
  const footer = document.getElementById('cart-drawer-footer');
  const subtotalEl = document.getElementById('cart-subtotal');
  const deliveryEl = document.getElementById('cart-delivery');
  const totalEl = document.getElementById('cart-total');
  const noteEl = document.getElementById('cart-free-shipping-note');
  const checkoutBtn = document.getElementById('checkout-open-btn');

  if (!container) return;

  const { subtotal, delivery, total } = calculateCartTotals();

  if (cartState.length === 0) {
    container.innerHTML = `
      <div class="cart-empty-state">
        <h3>Savatingiz hozircha bo'sh</h3>
        <p>Katalogdan o'zingizga yoqqan kiyim yoki aksessuarlarni tanlang.</p>
      </div>
    `;
    if (footer) footer.style.display = 'none';
    return;
  }

  if (footer) footer.style.display = 'block';
  if (checkoutBtn) checkoutBtn.disabled = false;

  container.innerHTML = '';
  cartState.forEach((item, index) => {
    const product = getProductById(item.productId);
    if (!product) return;

    const row = document.createElement('article');
    row.className = 'cart-item';
    row.innerHTML = `
      <img
        src="${product.image}"
        alt="${product.name}"
        class="cart-item-img"
        style="object-position: ${product.objectPosition}"
        referrerpolicy="no-referrer"
      />
      <div class="cart-item-info">
        <div>
          <div class="cart-item-top">
            <h3 class="cart-item-title">${product.name}</h3>
            <button type="button" class="cart-remove-btn" data-remove-cart="${index}" aria-label="Mahsulotni o'chirish">O'chirish</button>
          </div>
          <p class="cart-item-meta">O'lcham: ${item.size} · Rang: ${item.color}</p>
        </div>
        <div class="cart-item-bottom">
          <div class="qty-stepper">
            <button type="button" data-qty-minus="${index}" aria-label="Soni kamaytirish">&minus;</button>
            <span>${item.quantity}</span>
            <button type="button" data-qty-plus="${index}" aria-label="Soni oshirish">+</button>
          </div>
          <strong class="tabular-nums">${formatUZS(product.price * item.quantity)}</strong>
        </div>
      </div>
    `;

    attachImageFallback(row.querySelector('img'), product.name);
    container.appendChild(row);
  });

  if (subtotalEl) subtotalEl.textContent = formatUZS(subtotal);
  if (deliveryEl) deliveryEl.textContent = delivery === 0 ? 'Bepul' : formatUZS(delivery);
  if (totalEl) totalEl.textContent = formatUZS(total);

  if (noteEl) {
    if (delivery === 0) {
      noteEl.textContent = "Tabriklaymiz! Siz uchun yetkazib berish bepul.";
    } else {
      const remaining = FREE_DELIVERY_THRESHOLD - subtotal;
      noteEl.textContent = `Bepul yetkazib berish uchun yana ${formatUZS(remaining)} qo'shing.`;
    }
  }
}

export function renderWishlistDrawer() {
  const container = document.getElementById('wishlist-items-container');
  if (!container) return;

  if (wishlistState.length === 0) {
    container.innerHTML = `
      <div class="cart-empty-state">
        <h3>Tanlanganlar ro'yxati bo'sh</h3>
        <p>Yoqqan mahsulotlarni yurakcha tugmasi orqali saqlab qo'yishingiz mumkin.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = '';
  wishlistState.forEach((id) => {
    const product = getProductById(id);
    if (!product) return;

    const item = document.createElement('article');
    item.className = 'cart-item';
    item.innerHTML = `
      <img
        src="${product.image}"
        alt="${product.name}"
        class="cart-item-img ${product.toneClass}"
        style="object-position: ${product.objectPosition}"
        referrerpolicy="no-referrer"
      />
      <div class="cart-item-info">
        <div>
          <div class="cart-item-top">
            <h3 class="cart-item-title">${product.name}</h3>
            <button type="button" class="cart-remove-btn" data-remove-wishlist="${product.id}">O'chirish</button>
          </div>
          <p class="cart-item-meta">${product.category} · ${formatUZS(product.price)}</p>
        </div>
        <div class="cart-item-bottom">
          <button type="button" class="btn btn--sm btn--dark" data-quick-open="${product.id}">
            Tanlash va savatga qo'shish
          </button>
        </div>
      </div>
    `;

    attachImageFallback(item.querySelector('img'), product.name);
    container.appendChild(item);
  });
}
