/**
 * main.js
 * ---------------------------------------------------------------------------
 * Shared behaviour loaded on every page (with `defer`):
 *   - Navbar state on scroll (solid shadow after scrolling)
 *   - Mobile menu open/close (button, links, Escape key)
 *   - Back-to-top button
 *   - Scroll-triggered reveal animations (IntersectionObserver)
 *   - Image placeholder fallback (hides broken images, keeps placeholder)
 *   - Shared helpers: escapeHtml(), mediaSlotHTML()
 *   - Footer year
 *
 * To change the WhatsApp number used across the site, edit WHATSAPP_NUMBER.
 * Every function checks that its elements exist, so this file is safe to
 * load on any page without console errors.
 * ---------------------------------------------------------------------------
 */

/** WhatsApp number in international format, digits only (no "+" sign). */
const WHATSAPP_NUMBER = '9779823383138';

/** True when the visitor has asked the operating system for less motion. */
const PREFERS_REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * True when the page was opened straight from a folder (address starts with file://).
 * YouTube refuses to play embedded videos in that situation ("Video player configuration
 * error"), so the video buttons open YouTube in a new tab instead. On a web address
 * (npm run dev, or the live site) the videos play inside the page as normal.
 */
const OPENED_AS_FILE = window.location.protocol === 'file:';

/** Normal YouTube page for a video id (used for the fallback links). */
function youtubeWatchUrl(youtubeId) {
  return `https://www.youtube.com/watch?v=${encodeURIComponent(youtubeId)}`;
}

/** Small inline SVG icon used inside image placeholders. */
const PLACEHOLDER_ICON_SVG =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<rect x="3" y="5" width="18" height="14" rx="2.5"/><circle cx="9" cy="10" r="1.6"/><path d="m21 16-5-5-8 8"/></svg>';

/**
 * Escapes text so it can be safely inserted into an HTML string.
 * @param {unknown} value - Any value; converted to string.
 * @returns {string} HTML-safe text.
 */
function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => {
    const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
    return entities[character];
  });
}

/**
 * Builds the markup for an image slot.
 * The placeholder is placed first (behind) and the <img> second (on top).
 * Once the real image exists it covers the placeholder automatically.
 *
 * @param {object} options
 * @param {string} options.filename - File name inside assets/images/.
 * @param {string} options.alt - Alt text ('' for decorative images).
 * @param {string} [options.aspectClass='aspect-[4/3]'] - Tailwind aspect class.
 * @param {string} [options.extraClass=''] - Extra classes for the wrapper.
 * @returns {string} HTML string.
 */
function mediaSlotHTML({ filename, alt, aspectClass = 'aspect-[4/3]', extraClass = '', focus = '', style = '' }) {
  const safeName = escapeHtml(filename);
  // `focus` is a CSS object-position (e.g. 'center 70%') that decides which part of the photo
  // stays visible when it is cropped to the slot. `style` adds inline CSS to the slot itself.
  const imageStyle = focus ? ` style="object-position:${escapeHtml(focus)}"` : '';
  const slotStyle = style ? ` style="${escapeHtml(style)}"` : '';
  return `<div class="media-slot ${aspectClass} ${extraClass}"${slotStyle}>` +
    `<div class="media-placeholder" aria-hidden="true">${PLACEHOLDER_ICON_SVG}` +
    `<span class="font-semibold text-navy">Image placeholder</span>` +
    `<code>assets/images/${safeName}</code></div>` +
    `<img src="assets/images/${safeName}" alt="${escapeHtml(alt)}" loading="lazy" decoding="async"${imageStyle}></div>`;
}

/**
 * Turns declarative image slots into real image markup.
 * Pages write e.g.:
 *   <div data-media="bike-lesson-instructor.webp" data-alt="..." data-aspect="aspect-[4/3]" data-focus="center 70%" class="shadow-2xl"></div>
 * Change only the data-media filename to swap an image. Optional data-focus sets which part
 * of the photo stays visible when it is cropped (a CSS object-position value). Extra classes on the
 * element are kept on the generated wrapper.
 */
function initStaticMediaSlots() {
  document.querySelectorAll('[data-media]').forEach((element) => {
    element.outerHTML = mediaSlotHTML({
      filename: element.dataset.media,
      alt: element.dataset.alt || '',
      aspectClass: element.dataset.aspect || 'aspect-[4/3]',
      extraClass: element.getAttribute('class') || '',
      focus: element.dataset.focus || ''
    });
  });
}

/**
 * Hides broken images so the placeholder stays visible instead.
 * Safe to call again after new markup is inserted (images are only bound once).
 * @param {ParentNode} [root=document] - Area to search.
 */
function initMediaFallbacks(root = document) {
  root.querySelectorAll('.media-slot img').forEach((image) => {
    if (image.dataset.fallbackBound) return;
    image.dataset.fallbackBound = 'true';

    const markMissing = () => image.closest('.media-slot')?.classList.add('is-missing');

    // The error may already have happened before this script ran.
    if (image.complete && image.naturalWidth === 0 && image.getAttribute('src')) {
      markMissing();
    }
    image.addEventListener('error', markMissing, { once: true });
  });
}

/**
 * Navbar shadow and back-to-top visibility, both driven by one rAF-throttled
 * scroll listener (passive, so touch scrolling stays smooth).
 */
function initNavbarAndBackToTop() {
  const header = document.querySelector('[data-site-header]');
  const backToTop = document.querySelector('[data-back-to-top]');
  if (!header && !backToTop) return;

  let frameRequested = false;

  const updateOnScroll = () => {
    const scrollY = window.scrollY;
    header?.classList.toggle('is-scrolled', scrollY > 16);
    backToTop?.classList.toggle('is-visible', scrollY > 600);
    frameRequested = false;
  };

  window.addEventListener('scroll', () => {
    if (!frameRequested) {
      frameRequested = true;
      requestAnimationFrame(updateOnScroll);
    }
  }, { passive: true });

  backToTop?.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: PREFERS_REDUCED_MOTION ? 'auto' : 'smooth' });
  });

  updateOnScroll();
}

/**
 * Mobile menu: toggles the panel, closes it when a link is tapped, on Escape,
 * or when the screen becomes wide enough for the desktop menu.
 */
function initMobileMenu() {
  const toggle = document.querySelector('[data-menu-toggle]');
  const menu = document.querySelector('[data-mobile-menu]');
  if (!toggle || !menu) return;

  /**
   * Opens or closes the menu and keeps ARIA attributes and `inert` in sync.
   * `inert` stops hidden links from being focused while the menu is closed.
   * @param {boolean} isOpen
   */
  const setMenuOpen = (isOpen) => {
    menu.classList.toggle('is-open', isOpen);
    menu.inert = !isOpen;
    toggle.setAttribute('aria-expanded', String(isOpen));
    toggle.setAttribute('aria-label', isOpen ? 'Close menu' : 'Open menu');
  };

  toggle.addEventListener('click', () => {
    setMenuOpen(!menu.classList.contains('is-open'));
  });

  menu.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => setMenuOpen(false));
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menu.classList.contains('is-open')) {
      setMenuOpen(false);
      toggle.focus();
    }
  });

  // Close the mobile panel when the window grows to the desktop layout (768px+).
  window.matchMedia('(min-width: 768px)').addEventListener('change', (event) => {
    if (event.matches) setMenuOpen(false);
  });

  setMenuOpen(false);
}

/**
 * Scroll reveal: adds .is-visible to every .reveal element once it enters the
 * viewport. Elements with [data-stagger] inside the same parent get increasing
 * delays, which creates the staggered card entrance.
 * Falls back to showing everything if IntersectionObserver is missing or
 * reduced motion is requested.
 */
function initScrollReveal() {
  const revealItems = document.querySelectorAll('.reveal');
  if (!revealItems.length) return;

  // Assign staggered delays to siblings marked with data-stagger.
  revealItems.forEach((item) => {
    if (!item.hasAttribute('data-stagger') || !item.parentElement) return;
    const siblings = Array.from(item.parentElement.children).filter((child) => child.hasAttribute('data-stagger'));
    const index = siblings.indexOf(item);
    item.style.setProperty('--reveal-delay', `${Math.max(index, 0) * 110}ms`);
  });

  if (PREFERS_REDUCED_MOTION || !('IntersectionObserver' in window)) {
    revealItems.forEach((item) => item.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver((entries, activeObserver) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        activeObserver.unobserve(entry.target); // Animate once, then stop watching.
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

  revealItems.forEach((item) => observer.observe(item));
}

/** Writes the current year into any element with [data-year]. */
function initFooterYear() {
  const year = new Date().getFullYear();
  document.querySelectorAll('[data-year]').forEach((element) => {
    element.textContent = year;
  });
}

/* Start everything once the HTML is parsed. */
document.addEventListener('DOMContentLoaded', () => {
  initStaticMediaSlots();
  initNavbarAndBackToTop();
  initMobileMenu();
  initScrollReveal();
  initMediaFallbacks();
  initFooterYear();
});
