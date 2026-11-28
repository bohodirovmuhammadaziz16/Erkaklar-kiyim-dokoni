/**
 * BEK ATELIER — Buyurtmani Rasmiylashtirish va Validatsiya (Demo Backend Tuzilmasi)
 */

import { getCart, calculateCartTotals, clearCart } from './cart.js';
import { getProductById, formatUZS } from './products.js';

const ORDERS_STORAGE_KEY = 'bek_atelier_orders_v1';

const UZBEKISTAN_REGIONS = [
  'Toshkent shahri',
  'Toshkent viloyati',
  'Samarqand viloyati',
  'Buxoro viloyati',
  'Andijon viloyati',
  'Farg\'ona viloyati',
  'Namangan viloyati',
  'Qashqadaryo viloyati',
  'Surxondaryo viloyati',
  'Xorazm viloyati',
  'Navoiy viloyati',
  'Jizzax viloyati',
  'Sirdaryo viloyati',
  "Qoraqalpog'iston Respublikasi",
];

export function getSavedOrders() {
  try {
    const raw = localStorage.getItem(ORDERS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveDemoOrder(order) {
  try {
    const existing = getSavedOrders();
    existing.unshift(order);
    localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(existing.slice(0, 10)));
  } catch {
    // Safe fallback
  }
}

export function renderCheckoutModal({ onOrderComplete } = {}) {
  const container = document.getElementById('checkout-modal-body');
  if (!container) return;

  const cart = getCart();
  const { subtotal, delivery, total } = calculateCartTotals();

  if (cart.length === 0) {
    container.innerHTML = `
      <div class="order-confirmation">
        <h2 id="checkout-modal-title">Savatingiz bo'sh</h2>
        <p>Buyurtma rasmiylashtirish uchun avval kamida bitta mahsulot qo'shing.</p>
      </div>
    `;
    return;
  }

  const miniItemsHTML = cart
    .map((item) => {
      const p = getProductById(item.productId);
      if (!p) return '';
      return `
        <div class="checkout-mini-item">
          <span>${p.name} (${item.size}) &times; ${item.quantity}</span>
          <strong class="tabular-nums">${formatUZS(p.price * item.quantity)}</strong>
        </div>
      `;
    })
    .join('');

  const regionsOptions = UZBEKISTAN_REGIONS.map(
    (region) => `<option value="${region}">${region}</option>`
  ).join('');

  container.innerHTML = `
    <div class="checkout-layout">
      <div>
        <h2 id="checkout-modal-title" class="checkout-title">Buyurtmani rasmiylashtirish</h2>
        <form id="checkout-form" novalidate>
          <div class="checkout-form-grid">
            <div class="form-field form-field--full">
              <label for="co-name">Ism va familiya *</label>
              <input type="text" id="co-name" name="fullName" placeholder="Masalan: Jasur Karimov" required />
              <span class="field-error" data-error-for="fullName"></span>
            </div>

            <div class="form-field">
              <label for="co-phone">Telefon raqam *</label>
              <input type="tel" id="co-phone" name="phone" placeholder="+998 90 123 45 67" required />
              <span class="field-error" data-error-for="phone"></span>
            </div>

            <div class="form-field">
              <label for="co-region">Viloyat *</label>
              <select id="co-region" name="region" required>
                <option value="">Viloyatni tanlang</option>
                ${regionsOptions}
              </select>
              <span class="field-error" data-error-for="region"></span>
            </div>

            <div class="form-field">
              <label for="co-district">Shahar yoki tuman *</label>
              <input type="text" id="co-district" name="district" placeholder="Masalan: Yunusobod tumani" required />
              <span class="field-error" data-error-for="district"></span>
            </div>

            <div class="form-field">
              <label for="co-address">Yetkazib berish manzili *</label>
              <input type="text" id="co-address" name="address" placeholder="Ko'cha, uy va xonadon raqami" required />
              <span class="field-error" data-error-for="address"></span>
            </div>

            <div class="form-field form-field--full">
              <label for="co-note">Qo'shimcha izoh</label>
              <textarea id="co-note" name="note" rows="2" placeholder="Kuryer uchun mo'ljal yoki qulay vaqt..."></textarea>
            </div>

            <div class="form-field form-field--full">
              <label>To'lov usuli *</label>
              <div class="payment-options-grid">
                <label class="payment-option">
                  <input type="radio" name="paymentMethod" value="Naqd pul" checked />
                  <span>Naqd pul</span>
                </label>
                <label class="payment-option">
                  <input type="radio" name="paymentMethod" value="Click" />
                  <span>Click</span>
                </label>
                <label class="payment-option">
                  <input type="radio" name="paymentMethod" value="Payme" />
                  <span>Payme</span>
                </label>
                <label class="payment-option">
                  <input type="radio" name="paymentMethod" value="Bank kartasi" />
                  <span>Bank kartasi</span>
                </label>
              </div>
            </div>
          </div>

          <p class="shipping-note" style="margin: 14px 0 18px;">
            Eslatma: Ushbu shakl buyurtma ma'lumotlarini tuzish va kelajakda Click/Payme hamda CRM tizimiga ulash uchun namoyishiy (demo) rejimda ishlaydi.
          </p>

          <button type="submit" class="btn btn--dark btn--full">
            Buyurtmani tasdiqlash
          </button>
        </form>
      </div>

      <aside class="checkout-summary-box">
        <h3>Buyurtma tarkibi</h3>
        <div class="checkout-mini-list">
          ${miniItemsHTML}
        </div>
        <div class="cart-summary-rows">
          <div class="summary-row">
            <span>Oraliq jami</span>
            <strong class="tabular-nums">${formatUZS(subtotal)}</strong>
          </div>
          <div class="summary-row">
            <span>Yetkazib berish</span>
            <strong class="tabular-nums">${delivery === 0 ? 'Bepul' : formatUZS(delivery)}</strong>
          </div>
          <div class="summary-row summary-row--total">
            <span>Jami</span>
            <strong class="tabular-nums">${formatUZS(total)}</strong>
          </div>
        </div>
      </aside>
    </div>
  `;

  const form = document.getElementById('checkout-form');
  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    const formData = new FormData(form);
    const payload = {
      fullName: String(formData.get('fullName') || '').trim(),
      phone: String(formData.get('phone') || '').trim(),
      region: String(formData.get('region') || '').trim(),
      district: String(formData.get('district') || '').trim(),
      address: String(formData.get('address') || '').trim(),
      note: String(formData.get('note') || '').trim(),
      paymentMethod: String(formData.get('paymentMethod') || 'Naqd pul'),
    };

    const errors = validateCheckout(payload);
    clearFormErrors(form);

    if (Object.keys(errors).length > 0) {
      Object.entries(errors).forEach(([field, msg]) => {
        const errSpan = form.querySelector(`[data-error-for="${field}"]`);
        const inputEl = form.querySelector(`[name="${field}"]`);
        if (errSpan) errSpan.textContent = msg;
        if (inputEl) inputEl.classList.add('is-invalid');
      });
      return;
    }

    // Structured order payload ready for future backend API integration
    const orderRecord = {
      orderId: `BA-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
      createdAt: new Date().toLocaleDateString('uz-UZ'),
      customer: payload,
      items: cart.map((c) => {
        const p = getProductById(c.productId);
        return {
          productId: c.productId,
          name: p?.name || '',
          size: c.size,
          color: c.color,
          quantity: c.quantity,
          unitPrice: p?.price || 0,
        };
      }),
      totals: { subtotal, delivery, total },
      status: 'Demo tasdiqlandi',
    };

    saveDemoOrder(orderRecord);
    clearCart();
    renderConfirmation(container, orderRecord);
    onOrderComplete?.(orderRecord);
  });
}

function validateCheckout(data) {
  const errors = {};
  if (data.fullName.length < 3) {
    errors.fullName = "Ism va familiyangizni to'liq kiriting.";
  }

  const digits = data.phone.replace(/\D/g, '');
  if (digits.length < 9 || digits.length > 12) {
    errors.phone = "To'g'ri telefon raqamini kiriting (masalan: +998 90 123 45 67).";
  }

  if (!data.region) {
    errors.region = 'Viloyatni tanlang.';
  }

  if (data.district.length < 2) {
    errors.district = 'Shahar yoki tumanni kiriting.';
  }

  if (data.address.length < 5) {
    errors.address = "To'liq yetkazib berish manzilini kiriting.";
  }

  return errors;
}

function clearFormErrors(form) {
  form.querySelectorAll('.field-error').forEach((el) => {
    el.textContent = '';
  });
  form.querySelectorAll('.is-invalid').forEach((el) => {
    el.classList.remove('is-invalid');
  });
}

function renderConfirmation(container, order) {
  container.innerHTML = `
    <div class="order-confirmation">
      <p class="section-kicker">Buyurtma rasmiylashtirildi</p>
      <h2 id="checkout-modal-title">Rahmat, ${order.customer.fullName}!</h2>
      <div class="order-ref-code tabular-nums">Buyurtma raqami: #${order.orderId}</div>
      <p>
        Manzil: <strong>${order.customer.region}, ${order.customer.district}, ${order.customer.address}</strong><br />
        Telefon: <strong class="tabular-nums">${order.customer.phone}</strong> · To'lov usuli: <strong>${order.customer.paymentMethod}</strong><br />
        Umumiy summa: <strong class="tabular-nums">${formatUZS(order.totals.total)}</strong>
      </p>
      <div class="demo-notice">
        <strong>Namoyishiy tasdiq (Demo):</strong> Haqiqiy to'lov yechib olinmadi. Ushbu buyurtma ma'lumotlari server API va to'lov tizimlariga (${order.customer.paymentMethod}) ulash uchun tayyor shaklda saqlandi.
      </div>
      <button type="button" class="btn btn--dark" data-close-modal="checkout-modal">
        Xaridni davom ettirish
      </button>
    </div>
  `;
}
