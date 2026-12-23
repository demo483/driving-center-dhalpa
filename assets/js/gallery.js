/**
 * gallery.js
 * ---------------------------------------------------------------------------
 * Gallery page (gallery.html):
 *   - GALLERY_ITEMS: the only list of gallery photos and videos. Add or remove entries here.
 *   - Photos keep their natural shape (portrait or landscape) in a masonry grid.
 *   - Videos are YouTube embeds. The grid shows the YouTube thumbnail with a play
 *     button; the player itself is only loaded when the visitor opens it in the
 *     lightbox, which keeps the page fast. Closing or moving on stops the video.
 *   - Lightbox: previous/next buttons, close button, counter, caption, and keyboard
 *     support (Arrow keys, Escape, Tab trap). Focus returns to the tile that opened it.
 * ---------------------------------------------------------------------------
 */

/**
 * GALLERY ITEMS
 *
 * Photo:  { type: 'photo', filename, ratio, alt, caption, focus? }
 *   filename - File inside assets/images/ (a placeholder shows until it exists).
 *   ratio    - The photo's width/height as '3/4' (portrait) or '4/3' (landscape).
 *   alt      - Describe the picture for screen readers.
 *   caption  - Short label shown on the tile and in the lightbox.
 *
 * Video:  { type: 'video', youtubeId, ratio, title, caption }
 *   youtubeId - The part after /embed/ in the YouTube embed code.
 *   ratio     - '16/9' for normal videos, '9/16' for vertical (Shorts-style) videos.
 *   title     - Accessible name of the player.
 */
const GALLERY_ITEMS = [
  { type: 'photo', filename: 'practice-ground-sunset.webp',    ratio: '4/3', alt: 'Practice ground with traffic cones at sunset, with mountains behind', caption: 'Practice ground at sunset' },
  { type: 'photo', filename: 'bike-lesson-instructor.webp',    ratio: '3/4', alt: 'An instructor guiding a learner on a training motorcycle', caption: 'Bike lesson with an instructor' },
  { type: 'video', youtubeId: 'kTnJw7SqNJ0',                   ratio: '16/9', title: 'Dhalpa Driving Center', caption: 'Video: Dhalpa Driving Center' },
  { type: 'photo', filename: 'car-cream-maruti.webp',          ratio: '3/4', alt: 'Training car parked on the practice ground', caption: 'Training car' },
  { type: 'photo', filename: 'circle-track-riders.webp',       ratio: '3/4', alt: 'Learners riding around the circle practice track', caption: 'Circle track practice' },
  { type: 'video', youtubeId: 'UTZB_Ez89wc',                   ratio: '9/16', title: 'Dhalpa Driving Center 2', caption: 'Video: Dhalpa Driving Center 2' },
  { type: 'photo', filename: 'scooter-red.webp',               ratio: '3/4', alt: 'Red training scooter on the practice ground', caption: 'Training scooter' },
  { type: 'photo', filename: 'riders-cones-track.webp',        ratio: '3/4', alt: 'Riders on the practice track between traffic cones', caption: 'Cone and track practice' },
  { type: 'photo', filename: 'training-car-interior.webp',     ratio: '4/3', alt: 'Two men smiling from inside a training car', caption: 'In the training car' },
  { type: 'video', youtubeId: 'skrzYn7BjZo',                   ratio: '9/16', title: 'Dhalpa Driving Center 3', caption: 'Video: Dhalpa Driving Center 3' },
  { type: 'photo', filename: 'car-white-maruti.webp',          ratio: '3/4', alt: 'White training car parked beside the practice track', caption: 'Training car' },
  { type: 'photo', filename: 'scooters-row.webp',              ratio: '3/4', alt: 'Row of training scooters parked at the center', caption: 'Training scooters' },
  { type: 'photo', filename: 'stop-ramp-track.webp',           ratio: '3/4', alt: 'Paved practice track with traffic cones leading to a stop ramp', caption: 'Stop ramp practice' }
];

/** Items shown in the grid. The lightbox steps through this list. */
let visibleItems = [];

/** Lightbox state (only used on gallery.html). */
const lightboxState = {
  index: 0,
  lastTrigger: null,
  isOpen: false,
  itemsOverride: null
};

/**
 * Returns the active list of items for the lightbox (featured single video or gallery grid).
 * @returns {Array<object>}
 */
function getLightboxItems() {
  return Array.isArray(lightboxState.itemsOverride) ? lightboxState.itemsOverride : visibleItems;
}

/**
 * Converts a ratio string such as '3/4' to a number (width / height).
 * @param {string} ratio
 * @returns {number}
 */
function ratioToNumber(ratio) {
  const [width, height] = String(ratio).split('/').map(Number);
  return width && height ? width / height : 4 / 3;
}

/** YouTube thumbnail for a video id (the 4:3 image is cropped to the tile shape by CSS). */
function youtubeThumbnail(youtubeId) {
  return `https://i.ytimg.com/vi/${encodeURIComponent(youtubeId)}/hqdefault.jpg`;
}

/** Embed address for a video id. Autoplay is only used inside the lightbox, after a click. */
function youtubeEmbedUrl(youtubeId) {
  return `https://www.youtube.com/embed/${encodeURIComponent(youtubeId)}?autoplay=1&rel=0&playsinline=1`;
}

/** Watch URL fallback for YouTube videos. */
function youtubeWatchUrl(youtubeId) {
  return `https://www.youtube.com/watch?v=${encodeURIComponent(youtubeId)}`;
}

const PLAY_TRIANGLE_SVG = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';

/**
 * Markup for one grid tile (photo or video).
 * @param {object} item - Entry from GALLERY_ITEMS.
 * @returns {string} HTML for the tile's media area.
 */
function galleryTileMediaHTML(item) {
  const style = `aspect-ratio:${item.ratio}`;
  if (item.type === 'video') {
    return `<span class="video-slot" style="${style}">
        <img src="${youtubeThumbnail(item.youtubeId)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">
        <span class="video-badge">${PLAY_TRIANGLE_SVG.replace('<svg', '<svg width="12" height="12"')} Video</span>
        <span class="video-play">${PLAY_TRIANGLE_SVG}</span>
      </span>`;
  }
  return mediaSlotHTML({ filename: item.filename, alt: '', aspectClass: '', style });
}

/**
 * Renders every item of GALLERY_ITEMS into the grid.
 * @param {HTMLElement} grid - Grid container.
 */
function renderGalleryGrid(grid) {
  visibleItems = GALLERY_ITEMS;
  grid.innerHTML = visibleItems.map((item, index) => `
    <figure class="gallery-item" style="--enter-delay:${index * 60}ms">
      <button type="button" class="gallery-button card-hover" data-gallery-index="${index}" aria-label="${item.type === 'video' ? 'Play video' : 'Open image'}: ${escapeHtml(item.caption)}">
        ${galleryTileMediaHTML(item)}
        <span class="gallery-caption">${escapeHtml(item.caption)}</span>
      </button>
    </figure>`).join('');

  if (!visibleItems.length) {
    grid.innerHTML = '<p class="py-12 text-center text-muted">No items yet.</p>';
  }
  initMediaFallbacks(grid);
  // If a YouTube thumbnail cannot load (offline, blocked), keep the dark tile with its play button.
  grid.querySelectorAll('.video-slot img').forEach((thumb) => thumb.addEventListener('error', () => thumb.remove(), { once: true }));
}

/**
 * Hydrates featured video thumbnail buttons with the shared play badges and error fallback.
 */
function initFeaturedVideoThumbnails() {
  const buttons = document.querySelectorAll('[data-featured-video]');
  buttons.forEach((btn) => {
    const badge = btn.querySelector('.video-badge');
    const play = btn.querySelector('.video-play');
    if (badge && !badge.querySelector('svg')) {
      badge.insertAdjacentHTML('afterbegin', PLAY_TRIANGLE_SVG.replace('<svg', '<svg width="12" height="12"'));
    }
    if (play && !play.querySelector('svg')) {
      play.innerHTML = PLAY_TRIANGLE_SVG;
    }

    const thumb = btn.querySelector('.video-slot img');
    if (thumb) {
      thumb.addEventListener('error', () => thumb.remove(), { once: true });
    }
  });
}

/* ----- Lightbox -------------------------------------------------------------- */

/**
 * Looks up the lightbox elements. Returns null if the markup is not on the page.
 * @returns {object|null}
 */
function getLightboxElements() {
  const root = document.getElementById('lightbox');
  if (!root) return null;
  return {
    root,
    stage: root.querySelector('[data-lightbox-stage]'),
    caption: root.querySelector('[data-lightbox-caption]'),
    counter: root.querySelector('[data-lightbox-counter]'),
    closeButton: root.querySelector('[data-lightbox-close]'),
    prevButton: root.querySelector('[data-lightbox-prev]'),
    nextButton: root.querySelector('[data-lightbox-next]')
  };
}

/**
 * Markup for the current lightbox item. Photos use the same image helper as the rest of the site;
 * videos load the YouTube player (autoplay, because the visitor just clicked it).
 * @param {object} item - Entry from GALLERY_ITEMS or a featured video item.
 * @returns {string} HTML for the stage.
 */
function lightboxMediaHTML(item) {
  const ratioVar = `--ar:${ratioToNumber(item.ratio)}`;
  if (item.type === 'video') {
    const watchUrl = youtubeWatchUrl(item.youtubeId);
    // Opened from a folder (file://): YouTube refuses embedded playback, so explain how to run the site instead.
    if (typeof OPENED_AS_FILE !== 'undefined' && OPENED_AS_FILE) {
      return `<div class="lb-media lb-fallback" style="${ratioVar}"><div>
          <p><strong>This video can't play when the page is opened from a folder.</strong><br>Open the website from its web address (or a local web server) and it will play right here.</p>
          <a class="btn btn-primary" href="${watchUrl}" target="_blank" rel="noopener noreferrer">Watch on YouTube</a>
        </div></div>`;
    }
    return `<div class="lb-media" style="${ratioVar}">
        <iframe src="${youtubeEmbedUrl(item.youtubeId)}" title="${escapeHtml(item.title)}"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
      </div>
      <p class="lb-yt-link"><a href="${watchUrl}" target="_blank" rel="noopener noreferrer">Not playing? Watch on YouTube</a></p>`;
  }
  return mediaSlotHTML({ filename: item.filename, alt: item.alt, aspectClass: '', extraClass: 'lb-media', style: ratioVar });
}

/**
 * Writes the current lightbox item into the stage. Briefly fades the old item out first.
 * Replacing the stage markup also removes any previous YouTube player, which stops its video.
 * @param {object} lightbox - Elements from getLightboxElements().
 */
function renderLightboxItem(lightbox) {
  const items = getLightboxItems();
  const item = items[lightboxState.index];
  if (!item) return;

  lightbox.stage.classList.add('is-swapping');
  const delay = typeof PREFERS_REDUCED_MOTION !== 'undefined' && PREFERS_REDUCED_MOTION ? 0 : 180;

  window.setTimeout(() => {
    lightbox.stage.innerHTML = lightboxMediaHTML(item);
    if (typeof initMediaFallbacks === 'function') initMediaFallbacks(lightbox.stage);
    lightbox.caption.textContent = item.caption;
    lightbox.counter.textContent = `${lightboxState.index + 1} / ${items.length}`;
    lightbox.stage.classList.remove('is-swapping');
  }, delay);

  // Hide the arrow buttons when there is only one item.
  const hasMultiple = items.length > 1;
  lightbox.prevButton.classList.toggle('is-disabled-for-single', !hasMultiple);
  lightbox.nextButton.classList.toggle('is-disabled-for-single', !hasMultiple);
}

/**
 * Opens the lightbox at a given index.
 * @param {object} lightbox - Elements from getLightboxElements().
 * @param {number} index - Index within the active items list.
 * @param {HTMLElement} trigger - Thumbnail button, so focus can return to it.
 * @param {Array<object>|null} [itemsOverride=null] - Optional standalone item list (e.g. featured video).
 */
function openLightbox(lightbox, index, trigger, itemsOverride = null) {
  lightboxState.itemsOverride = itemsOverride;
  lightboxState.index = index;
  lightboxState.lastTrigger = trigger;
  lightboxState.isOpen = true;

  lightbox.root.classList.add('is-open');
  lightbox.root.setAttribute('aria-hidden', 'false');
  lightbox.root.inert = false;
  document.body.style.overflow = 'hidden';

  renderLightboxItem(lightbox);
  lightbox.closeButton.focus();
}

/**
 * Closes the lightbox and returns focus to the thumbnail that opened it.
 * @param {object} lightbox - Elements from getLightboxElements().
 */
function closeLightbox(lightbox) {
  if (!lightboxState.isOpen) return;
  lightboxState.isOpen = false;
  lightboxState.itemsOverride = null;

  lightbox.root.classList.remove('is-open');
  lightbox.root.setAttribute('aria-hidden', 'true');
  lightbox.root.inert = true;
  document.body.style.overflow = '';

  // Remove a running YouTube player so the video stops playing (photos can stay for the fade-out).
  if (lightbox.stage.querySelector('iframe')) lightbox.stage.innerHTML = '';

  lightboxState.lastTrigger?.focus();
}

/**
 * Moves to the previous or next image. Wraps around at either end.
 * @param {object} lightbox - Elements from getLightboxElements().
 * @param {1|-1} direction - 1 for next, -1 for previous.
 */
function stepLightbox(lightbox, direction) {
  const items = getLightboxItems();
  const total = items.length;
  if (total === 0) return;
  lightboxState.index = (lightboxState.index + direction + total) % total;
  renderLightboxItem(lightbox);
}

/**
 * Keyboard support while the lightbox is open:
 * Escape closes it, Arrow keys move between images, and Tab stays inside the dialog.
 * @param {KeyboardEvent} event
 * @param {object} lightbox - Elements from getLightboxElements().
 */
function handleLightboxKeydown(event, lightbox) {
  if (!lightboxState.isOpen) return;

  if (event.key === 'Escape') {
    closeLightbox(lightbox);
  } else if (event.key === 'ArrowRight') {
    stepLightbox(lightbox, 1);
  } else if (event.key === 'ArrowLeft') {
    stepLightbox(lightbox, -1);
  } else if (event.key === 'Tab') {
    // Simple focus trap across the lightbox buttons (and the video player and links, when there are any).
    const focusable = [lightbox.prevButton, lightbox.nextButton, ...lightbox.stage.querySelectorAll('iframe, a'), lightbox.closeButton];
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }
}

/**
 * Wires the gallery: thumbnail clicks, featured videos, the lightbox, and keyboard controls.
 */
function initGallery() {
  const grid = document.getElementById('gallery-grid');
  if (grid) {
    renderGalleryGrid(grid);

    // Thumbnail clicks open the lightbox.
    grid.addEventListener('click', (event) => {
      const thumbnail = event.target.closest('[data-gallery-index]');
      if (!thumbnail) return;
      const lightbox = getLightboxElements();
      if (lightbox) openLightbox(lightbox, Number(thumbnail.dataset.galleryIndex), thumbnail);
    });
  }

  initFeaturedVideoThumbnails();

  const lightbox = getLightboxElements();
  if (!lightbox) return;

  document.addEventListener('click', (event) => {
    const videoBtn = event.target.closest('[data-featured-video]');
    if (!videoBtn) return;

    const videoItem = {
      type: 'video',
      youtubeId: videoBtn.dataset.featuredVideo,
      ratio: videoBtn.dataset.videoRatio || '16/9',
      title: videoBtn.dataset.videoTitle || 'Practice video',
      caption: videoBtn.dataset.videoCaption || 'Practice video'
    };

    openLightbox(lightbox, 0, videoBtn, [videoItem]);
  });

  lightbox.closeButton.addEventListener('click', () => closeLightbox(lightbox));
  lightbox.prevButton.addEventListener('click', () => stepLightbox(lightbox, -1));
  lightbox.nextButton.addEventListener('click', () => stepLightbox(lightbox, 1));

  // Clicking the dark backdrop (not the image or buttons) closes the lightbox.
  lightbox.root.addEventListener('click', (event) => {
    if (event.target.hasAttribute('data-lightbox-backdrop')) closeLightbox(lightbox);
  });

  document.addEventListener('keydown', (event) => handleLightboxKeydown(event, lightbox));
}

document.addEventListener('DOMContentLoaded', initGallery);
