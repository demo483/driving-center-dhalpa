/**
 * hero-slider.js
 * ---------------------------------------------------------------------------
 * Home page hero slideshow + "Watch video" popup.
 *  - EDIT THE SLIDES in HERO_SLIDES below. `file` lives in assets/images/.
 *    Until the file exists, the slide shows the brand illustration (`art`).
 *  - `focus` is a CSS object-position: it chooses which part of a photo stays
 *    visible when the photo is cropped to the 4:3 slider (e.g. 'center 70%').
 *  - The "Watch video" button under the slider opens a popup (the <dialog id="video-modal">
 *    at the bottom of index.html) and plays HERO_VIDEO (a YouTube video) in it. The player
 *    is only created when the popup opens and is removed when it closes, which also stops
 *    the video. Close with the X, the Escape key, or by clicking the dark area.
 *    Change the video by editing `youtubeId` below (and the "Watch on YouTube" link in index.html).
 *  - YouTube cannot play embedded videos when the page is opened as a plain file (file://).
 *    In that case the popup explains that the site must be opened from its web address.
 *  - Auto-advances every SLIDE_MS. Pauses on hover, focus, the pause button, and while the
 *    popup is open. Does not auto-advance when "reduce motion" is on.
 *  - Arrow keys work while the slideshow has focus.
 */
const HERO_VIDEO = {
  youtubeId: 'Qa4duGjkdYk',          
  title: 'Dhalpa Driving Center'
};

const HERO_SLIDES = [
  { file: 'practice-ground-sunset.webp',  focus: 'center center', art: 'ground',  title: 'Dhalpa Driving Center', text: 'Training ground in Kirtipur.',          alt: 'Practice ground with traffic cones at sunset, with mountains behind' },
  { file: 'training-car-interior.webp',        focus: 'center 72%',    art: 'car',     title: 'Car training',     text: 'Steering, clutch and gear control.',    alt: 'Training car parked on the practice ground' },
  { file: 'bike-lesson-instructor.webp',  focus: 'center 80%',    art: 'bike',    title: 'Bike training',         text: 'Balance, braking and road confidence.', alt: 'An instructor guiding a learner on a training motorcycle' },
  { file: 'scooter-red.webp',             focus: 'center 72%',    art: 'scooter', title: 'Bike Ramp training',      text: 'Bike Ramp lessons for beginners.',   alt: 'Red training scooter on the practice ground' },
  { file: 'circle-track-riders.webp',     focus: 'center 62%',    art: 'ground',  title: 'Wide practice ground',  text: 'Plenty of space to learn the basics.',  alt: 'Learners riding around the circle practice track' }
];
const SLIDE_MS = 5500;

/**
 * Builds the markup for one photo slide.
 * @param {object} slide - Entry from HERO_SLIDES.
 * @param {number} index - Position in HERO_SLIDES.
 * @returns {string} HTML string.
 */
function heroSlideHTML(slide, index) {
  const focusStyle = slide.focus ? ` style="object-position:${escapeHtml(slide.focus)}"` : '';
  return `
    <figure class="hs-slide" data-slide aria-roledescription="slide" aria-label="${index + 1} of ${HERO_SLIDES.length}">
      ${DD_ART.svg(slide.art)}
      <img src="assets/images/${escapeHtml(slide.file)}" alt="${escapeHtml(slide.alt)}" ${index === 0 ? '' : 'loading="lazy"'} decoding="async"${focusStyle}>
      <figcaption class="hs-cap"><strong>${escapeHtml(slide.title)}</strong><span>${escapeHtml(slide.text)}</span></figcaption>
    </figure>`;
}

function initHeroSlider() {
  const root = document.querySelector('[data-hero-slider]');
  if (!root || !window.DD_ART) return;

  const viewport = root.querySelector('.hs-viewport');
  const dotsBox = root.querySelector('.hs-dots');
  const pauseBtn = root.querySelector('[data-hs-pause]');
  const watchBtn = root.querySelector('[data-hs-watch]');
  const modal = document.getElementById('video-modal');
  const modalBody = modal?.querySelector('[data-video-body]');
  let current = 0;
  let timer = null;
  let userPaused = PREFERS_REDUCED_MOTION;
  let videoOpen = false;   // true while the video popup is open

  viewport.innerHTML = HERO_SLIDES.map(heroSlideHTML).join('');
  // A missing photo is removed so the illustration underneath stays visible.
  viewport.querySelectorAll('img').forEach((img) => img.addEventListener('error', () => img.remove(), { once: true }));

  dotsBox.innerHTML = HERO_SLIDES.map((s, i) =>
    `<button type="button" class="hs-dot" data-dot="${i}" aria-label="Show slide ${i + 1}: ${escapeHtml(s.title)}"></button>`).join('');

  const slides = [...viewport.querySelectorAll('[data-slide]')];
  const dots = [...dotsBox.querySelectorAll('.hs-dot')];

  // The "Not playing? Watch on YouTube" link in the popup always points at HERO_VIDEO.
  const modalLink = modal?.querySelector('[data-video-link]');
  if (modalLink) modalLink.href = youtubeWatchUrl(HERO_VIDEO.youtubeId);

  /** Opens the popup and starts the YouTube player (or explains why it cannot play, see file:// note above). */
  function openVideo() {
    if (!modal || !modalBody) return;
    if (typeof modal.showModal !== 'function') {          // very old browser without <dialog>
      window.open(youtubeWatchUrl(HERO_VIDEO.youtubeId), '_blank', 'noopener,noreferrer');
      return;
    }
    stop();
    videoOpen = true;

    if (OPENED_AS_FILE) {
      modalBody.innerHTML = `<div class="video-modal-notice">
          <p><strong>The video can't play when the page is opened from a folder.</strong></p>
          <p>Open the website from its web address (or a local web server) and it will play right here.</p>
          <a class="btn btn-primary" href="${youtubeWatchUrl(HERO_VIDEO.youtubeId)}" target="_blank" rel="noopener noreferrer">Watch on YouTube</a>
        </div>`;
    } else {
      // Attributes follow YouTube's standard embed code. Autoplay is allowed because the visitor just clicked.
      const iframe = document.createElement('iframe');
      iframe.src = `https://www.youtube.com/embed/${encodeURIComponent(HERO_VIDEO.youtubeId)}?autoplay=1&rel=0&playsinline=1`;
      iframe.title = HERO_VIDEO.title;
      iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
      iframe.referrerPolicy = 'strict-origin-when-cross-origin';
      iframe.allowFullscreen = true;
      modalBody.replaceChildren(iframe);
    }

    document.body.style.overflow = 'hidden';   // keep the page from scrolling behind the popup
    modal.showModal();
  }

  /** Called whenever the popup closes (X button, Escape, or a click on the dark area). */
  function onVideoClosed() {
    modalBody.replaceChildren();               // removing the player stops the video
    document.body.style.overflow = '';
    videoOpen = false;
    watchBtn.focus();
    start();
  }

  function show(index) {
    current = (index + slides.length) % slides.length;
    slides.forEach((slide, i) => {
      const active = i === current;
      slide.classList.toggle('is-active', active);
      slide.setAttribute('aria-hidden', String(!active));
    });
    dots.forEach((dot, i) => {
      dot.classList.toggle('is-active', i === current);
      if (i === current) dot.setAttribute('aria-current', 'true'); else dot.removeAttribute('aria-current');
    });
  }
  function stop() { clearTimeout(timer); timer = null; }
  function start() {
    stop();
    if (userPaused || videoOpen || slides.length < 2) return;
    timer = setTimeout(() => { show(current + 1); start(); }, SLIDE_MS);
  }
  function setPaused(paused) {
    userPaused = paused;
    pauseBtn.setAttribute('aria-pressed', String(paused));
    pauseBtn.setAttribute('aria-label', paused ? 'Play slideshow' : 'Pause slideshow');
    viewport.setAttribute('aria-live', paused ? 'polite' : 'off');
    start();
  }

  root.querySelector('[data-hs-prev]').addEventListener('click', () => { show(current - 1); start(); });
  root.querySelector('[data-hs-next]').addEventListener('click', () => { show(current + 1); start(); });
  dotsBox.addEventListener('click', (e) => { const d = e.target.closest('[data-dot]'); if (d) { show(Number(d.dataset.dot)); start(); } });
  pauseBtn.addEventListener('click', () => setPaused(!userPaused));
  watchBtn.addEventListener('click', openVideo);
  if (modal) {
    modal.addEventListener('close', onVideoClosed);   // fires for the X, Escape and backdrop clicks
    modal.querySelector('[data-video-close]').addEventListener('click', () => modal.close());
    // Clicking the dark area around the player closes the popup (clicks on the player or its links do not).
    modal.addEventListener('click', (e) => {
      if (!e.target.closest('.video-modal-frame, .video-modal-link, .video-modal-close')) modal.close();
    });
  }
  root.addEventListener('mouseenter', stop);
  root.addEventListener('mouseleave', start);
  root.addEventListener('focusin', stop);
  root.addEventListener('focusout', start);
  root.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { show(current + 1); start(); }
    if (e.key === 'ArrowLeft') { show(current - 1); start(); }
  });

  show(0);
  setPaused(userPaused);
}

document.addEventListener('DOMContentLoaded', initHeroSlider);
