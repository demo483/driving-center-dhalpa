/**
 * packages.js
 * ---------------------------------------------------------------------------
 * 1. PACKAGE DATA - the ONLY place package information lives. Edit prices,
 *    durations and which cards are emphasised right here.
 * 2. FILTERING   - Bike / Scooter (default) or Car; bike also has a session
 *    length selector (1 Hour / 30 Minutes). No page reload.
 * 3. RENDERING   - createPackageCard() builds one card from one package.
 * 4. WHATSAPP    - every "Interested" button is a wa.me link whose message
 *    holds the vehicle, package duration, session duration and price.
 *
 * `featured: true` gives a card a stronger look. It is a design choice only.
 * It does NOT claim the package is popular.
 * ---------------------------------------------------------------------------
 */
const pkg = (days, session, price, featured = false) => ({ days, session, price, featured });

const PACKAGES = {
  bike: {
    label: 'Bike / Scooter',
    sessions: {
      '1 Hour': [
        pkg('23 Days', '1 Hour', 9000, true),
        pkg('13 Days', '1 Hour', 5000, true),
        pkg('8 Days', '1 Hour', 3000),
        pkg('Regular / Single Session', '1 Hour', 400)
      ],
      '30 Minutes': [
        pkg('23 Days', '30 Minutes', 4500, true),
        pkg('13 Days', '30 Minutes', 2500, true),
        pkg('8 Days', '30 Minutes', 1500),
        pkg('Regular / Single Session', '30 Minutes', 200)
      ]
    }
  },
  car: {
    label: 'Car',
    items: [
      pkg('17 Days', '1 Hour', 18500, true),
      pkg('11 Days', '1 Hour', 12500, true),
      pkg('7 Days', '1 Hour', 8500)
    ]
  }
};

const DEFAULT_VEHICLE = 'bike';
const DEFAULT_SESSION = '1 Hour';
const packageState = { vehicle: DEFAULT_VEHICLE, session: DEFAULT_SESSION };

/** @returns {object[]} Packages for a vehicle (and session length for bikes). */
function getPackages(vehicle, session) {
  return vehicle === 'car' ? PACKAGES.car.items : (PACKAGES.bike.sessions[session] || []);
}

const formatPackagePrice = (price) => `NPR ${Number(price).toLocaleString('en-US')}`;

/** Builds the WhatsApp message text for one package. */
function packageMessage(vehicleLabel, p) {
  return [
    'Hello Dhalpa Driving Center, I am interested in this package:',
    `Vehicle: ${vehicleLabel}`,
    `Package duration: ${p.days}`,
    `Session duration: ${p.session}`,
    `Price: ${formatPackagePrice(p.price)}`
  ].join('\n');
}
const whatsappUrl = (text) => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;

function createPackageCard(vehicle, p, index) {
  const label = PACKAGES[vehicle].label;
  const href = whatsappUrl(packageMessage(label, p));
  const name = `${p.days} ${label} package, ${p.session}, ${formatPackagePrice(p.price)}`;
  return `
    <article class="package-card pk ${p.featured ? 'pk-feat' : ''} card-enter" style="--enter-delay:${index * 70}ms">
      <div class="pk-art" aria-hidden="true">${DD_ART.icon(vehicle)}</div>
      <h3 class="pk-days">${escapeHtml(p.days)}</h3>
      <dl class="pk-meta">
        <div><dt>Vehicle</dt><dd>${escapeHtml(label)}</dd></div>
        <div><dt>Session duration</dt><dd>${escapeHtml(p.session)}</dd></div>
      </dl>
      <p class="pk-price"><span>NPR</span>${Number(p.price).toLocaleString('en-US')}</p>
      <a class="btn btn-primary w-full" href="${href}" target="_blank" rel="noopener noreferrer" aria-label="Interested in the ${escapeHtml(name)}">Interested</a>
    </article>`;
}

function renderPackageCards(container, vehicle, list) {
  container.innerHTML = list.map((p, i) => createPackageCard(vehicle, p, i)).join('');
}

/* ---- Packages page ---- */
function renderSessionSelector() {
  const wrap = document.getElementById('session-selector');
  if (!wrap) return;
  const isBike = packageState.vehicle === 'bike';
  wrap.classList.toggle('hidden', !isBike);
  if (!isBike) return;
  wrap.querySelector('[data-session-buttons]').innerHTML = Object.keys(PACKAGES.bike.sessions).map((s) =>
    `<button type="button" class="segment-btn" data-session-select="${escapeHtml(s)}" aria-pressed="${s === packageState.session}">${escapeHtml(s)}</button>`
  ).join('');
}

function renderPackagePage() {
  const grid = document.getElementById('package-grid');
  if (!grid) return;
  const { vehicle, session } = packageState;
  renderPackageCards(grid, vehicle, getPackages(vehicle, session));
  const title = document.getElementById('package-browser-title');
  if (title) title.textContent = vehicle === 'bike' ? `${PACKAGES.bike.label} packages, ${session} sessions` : `${PACKAGES.car.label} packages`;
}

function selectVehicle(vehicle, { updateHash = true } = {}) {
  if (!PACKAGES[vehicle]) return;
  packageState.vehicle = vehicle;
  if (vehicle === 'bike') packageState.session = DEFAULT_SESSION;
  document.querySelectorAll('[data-vehicle-select]').forEach((b) =>
    b.setAttribute('aria-pressed', String(b.dataset.vehicleSelect === vehicle)));
  renderSessionSelector();
  renderPackagePage();
  // Only the packages page keeps #bike / #car in the URL (the home page keeps its own anchors).
  if (updateHash && document.querySelector('[data-hash-sync]')) history.replaceState(null, '', `#${vehicle}`);
}

function selectSession(session) {
  if (!PACKAGES.bike.sessions[session]) return;
  packageState.session = session;
  renderSessionSelector();
  renderPackagePage();
}

function initPackagesPage() {
  if (!document.getElementById('package-grid')) return;
  document.querySelectorAll('[data-vehicle-select]').forEach((b) =>
    b.addEventListener('click', () => selectVehicle(b.dataset.vehicleSelect)));
  document.getElementById('session-selector')?.addEventListener('click', (e) => {
    const b = e.target.closest('[data-session-select]');
    if (b) selectSession(b.dataset.sessionSelect);
  });
  const requested = document.querySelector('[data-hash-sync]') ? window.location.hash.replace('#', '') : '';
  selectVehicle(PACKAGES[requested] ? requested : DEFAULT_VEHICLE, { updateHash: false });
}

document.addEventListener('DOMContentLoaded', () => {
  initPackagesPage();
});
