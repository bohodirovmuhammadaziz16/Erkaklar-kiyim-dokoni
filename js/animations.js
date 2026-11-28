/**
 * BEK ATELIER — 3D Animatsiyalar, Interaktiv 3D Ko'rish (360°), Parallax va Kursorni Kuzatish
 */

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isFinePointer = window.matchMedia('(pointer: fine)').matches;

let active3DFrameId = null;

export function initAnimations() {
  initPreloader();
  initScrollReveal();
  initCraftFlipCard();
  initSliderControls();

  if (!prefersReducedMotion) {
    initParallaxHero();
    if (isFinePointer) {
      initCustomCursor();
      initMagneticButtons();
      initHeroMouseMove();
      refreshTiltCards();
    }
  }
}

function initPreloader() {
  const preloader = document.getElementById('preloader');
  if (!preloader) return;
  const delay = prefersReducedMotion ? 0 : 420;
  window.setTimeout(() => {
    preloader.classList.add('is-done');
  }, delay);
}

function initScrollReveal() {
  const items = document.querySelectorAll('.reveal-up');
  if (prefersReducedMotion || !('IntersectionObserver' in window)) {
    items.forEach((el) => el.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -32px 0px' }
  );

  items.forEach((el) => observer.observe(el));
}

function initParallaxHero() {
  const parallaxEl = document.querySelector('[data-parallax]');
  if (!parallaxEl) return;

  let ticking = false;
  window.addEventListener(
    'scroll',
    () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        const y = window.scrollY;
        if (y < window.innerHeight * 1.2) {
          const factor = Number(parallaxEl.getAttribute('data-parallax')) || 0.16;
          parallaxEl.style.transform = `translate3d(0, ${y * factor}px, 0)`;
        }
        ticking = false;
      });
    },
    { passive: true }
  );
}

function initHeroMouseMove() {
  const hero = document.getElementById('bosh-sahifa');
  const floatCard = document.querySelector('[data-hero-float]');
  if (!hero || !floatCard) return;

  hero.addEventListener('mousemove', (e) => {
    const rect = hero.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    floatCard.style.transform = `perspective(1100px) translate3d(${(nx * 16).toFixed(1)}px, ${(ny * 12).toFixed(1)}px, 0) rotateY(${(nx * 12).toFixed(2)}deg) rotateX(${(-ny * 10).toFixed(2)}deg)`;
  });

  hero.addEventListener('mouseleave', () => {
    floatCard.style.transform = '';
  });
}

export function refreshTiltCards() {
  if (prefersReducedMotion || !isFinePointer) return;

  document.querySelectorAll('[data-tilt]').forEach((card) => {
    if (card.dataset.tiltBound === 'true') return;
    card.dataset.tiltBound = 'true';

    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width;
      const y = (e.clientY - rect.top) / rect.height;
      const rotateX = (0.5 - y) * 9;
      const rotateY = (x - 0.5) * 9;
      card.style.transform = `perspective(1000px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateY(-3px)`;
    });

    card.addEventListener('mouseleave', () => {
      card.style.transform = '';
    });
  });
}

function initMagneticButtons() {
  document.querySelectorAll('[data-magnetic]').forEach((btn) => {
    btn.addEventListener('mousemove', (e) => {
      const rect = btn.getBoundingClientRect();
      const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.16;
      const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.16;
      btn.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
    });

    btn.addEventListener('mouseleave', () => {
      btn.style.transform = '';
    });
  });
}

function initCustomCursor() {
  const dot = document.getElementById('cursor-dot');
  const ring = document.getElementById('cursor-ring');
  if (!dot || !ring) return;

  let mouseX = -100;
  let mouseY = -100;
  let ringX = -100;
  let ringY = -100;

  document.body.classList.add('cursor-active');

  window.addEventListener(
    'mousemove',
    (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      dot.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0)`;

      const interactive = e.target.closest('a, button, input, select, [role="button"]');
      ring.classList.toggle('is-hovering', Boolean(interactive));
    },
    { passive: true }
  );

  function renderRing() {
    ringX += (mouseX - ringX) * 0.18;
    ringY += (mouseY - ringY) * 0.18;
    ring.style.transform = `translate3d(${ringX.toFixed(1)}px, ${ringY.toFixed(1)}px, 0)`;
    window.requestAnimationFrame(renderRing);
  }
  window.requestAnimationFrame(renderRing);
}

function initCraftFlipCard() {
  const flipCard = document.getElementById('craft-flip-card');
  if (!flipCard) return;

  const toggle = () => {
    const flipped = flipCard.classList.toggle('is-flipped');
    flipCard.setAttribute('aria-pressed', String(flipped));
  };

  flipCard.addEventListener('click', toggle);
  flipCard.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      toggle();
    }
  });
}

function initSliderControls() {
  const track = document.getElementById('new-collection-track');
  const prevBtn = document.getElementById('slider-prev');
  const nextBtn = document.getElementById('slider-next');
  if (!track || !prevBtn || !nextBtn) return;

  const step = () => Math.min(track.clientWidth * 0.78, 660);

  prevBtn.addEventListener('click', () => {
    track.scrollBy({ left: -step(), behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  });

  nextBtn.addEventListener('click', () => {
    track.scrollBy({ left: step(), behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  });
}

/**
 * Interactive 360° 3D Product Viewer Controller
 * Pointer / touch drag rotation, zoom, specular sheen, and preset angles
 */
export function destroyInteractive3DViewer() {
  if (active3DFrameId) {
    window.cancelAnimationFrame(active3DFrameId);
    active3DFrameId = null;
  }
}

export function initInteractive3DViewer(stageEl) {
  destroyInteractive3DViewer();
  if (!stageEl) return;

  const obj = stageEl.querySelector('.pdp-3d-object');
  const floor = stageEl.querySelector('.pdp-3d-floor');
  const sheen = stageEl.querySelector('.pdp-3d-sheen');
  const angleReadout = stageEl.querySelector('[data-3d-angle]');
  const root = stageEl.parentElement;
  const spinBtn = root?.querySelector('[data-3d-spin]');
  const zoomInput = root?.querySelector('[data-3d-zoom]');

  if (!obj) return;

  let targetRotY = -18;
  let targetRotX = 6;
  let currentRotY = -18;
  let currentRotX = 6;
  let zoom = 1;
  let autoSpin = !prefersReducedMotion;
  let isDragging = false;
  let lastX = 0;
  let lastY = 0;

  if (spinBtn) {
    spinBtn.classList.toggle('is-active', autoSpin);
  }

  const updateTransform = () => {
    if (autoSpin && !isDragging) {
      targetRotY += 0.45;
    }

    currentRotY += (targetRotY - currentRotY) * 0.14;
    currentRotX += (targetRotX - currentRotX) * 0.14;

    obj.style.transform = `scale3d(${zoom}, ${zoom}, ${zoom}) rotateX(${currentRotX.toFixed(2)}deg) rotateY(${currentRotY.toFixed(2)}deg)`;

    if (floor) {
      const shadowScale = Math.max(0.55, Math.abs(Math.cos((currentRotY * Math.PI) / 180)));
      floor.style.transform = `scaleX(${(0.75 + shadowScale * 0.25).toFixed(3)})`;
    }

    if (sheen) {
      const norm = ((currentRotY % 360) + 360) % 360;
      sheen.style.opacity = String(0.18 + Math.abs(Math.sin((norm * Math.PI) / 180)) * 0.45);
    }

    if (angleReadout) {
      const deg = Math.round(((currentRotY % 360) + 360) % 360);
      angleReadout.textContent = `${deg}°`;
    }

    active3DFrameId = window.requestAnimationFrame(updateTransform);
  };

  active3DFrameId = window.requestAnimationFrame(updateTransform);

  const onPointerDown = (e) => {
    isDragging = true;
    autoSpin = false;
    spinBtn?.classList.remove('is-active');
    lastX = e.clientX;
    lastY = e.clientY;
    stageEl.setPointerCapture?.(e.pointerId);
  };

  const onPointerMove = (e) => {
    if (!isDragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;

    targetRotY += dx * 0.65;
    targetRotX = Math.max(-28, Math.min(28, targetRotX - dy * 0.45));
  };

  const onPointerUp = (e) => {
    isDragging = false;
    stageEl.releasePointerCapture?.(e.pointerId);
  };

  stageEl.addEventListener('pointerdown', onPointerDown);
  stageEl.addEventListener('pointermove', onPointerMove);
  stageEl.addEventListener('pointerup', onPointerUp);
  stageEl.addEventListener('pointercancel', onPointerUp);

  stageEl.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      zoom = Math.max(0.8, Math.min(1.35, zoom - e.deltaY * 0.001));
      if (zoomInput) zoomInput.value = zoom.toFixed(2);
    },
    { passive: false }
  );

  spinBtn?.addEventListener('click', () => {
    autoSpin = !autoSpin;
    spinBtn.classList.toggle('is-active', autoSpin);
  });

  zoomInput?.addEventListener('input', (e) => {
    zoom = Number(e.target.value) || 1;
  });

  root?.querySelectorAll('[data-3d-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      autoSpin = false;
      spinBtn?.classList.remove('is-active');
      const preset = btn.getAttribute('data-3d-preset');
      if (preset === 'front') {
        targetRotY = 0;
        targetRotX = 4;
      } else if (preset === 'side') {
        targetRotY = -36;
        targetRotX = 8;
      } else if (preset === 'back') {
        targetRotY = 180;
        targetRotX = 4;
      } else if (preset === 'reset') {
        targetRotY = -18;
        targetRotX = 6;
        zoom = 1;
        if (zoomInput) zoomInput.value = '1';
      }
    });
  });
}
