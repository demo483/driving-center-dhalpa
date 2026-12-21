/**
 * art.js
 * ---------------------------------------------------------------------------
 * Brand illustrations (car, bike, scooter, traffic cones) drawn in SVG.
 * They fill any photo slot whose image file is missing, so the site never
 * shows an empty box. Once a real photo exists, the photo covers the art.
 *   window.DD_ART.svg('car' | 'bike' | 'scooter' | 'ground')  -> HTML string
 *   window.DD_ART.icon('car' | 'bike')                        -> small icon
 */
(function () {
  const sprite = `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>
    <symbol id="dd-car" viewBox="0 0 160 70"><path fill="currentColor" d="M6 50 8 38q1-6 9-8l24-4q9-14 26-16h30q16 2 27 18l18 4q10 2 10 12v6z"/><path fill="#14171A" opacity=".6" d="M50 27q7-10 19-11h8v13H50zm36-11h12q10 3 17 13H86z"/><circle cx="42" cy="52" r="12" fill="#14171A" stroke="currentColor" stroke-width="4"/><circle cx="122" cy="52" r="12" fill="#14171A" stroke="currentColor" stroke-width="4"/></symbol>
    <symbol id="dd-bike" viewBox="0 0 160 70"><g fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><circle cx="30" cy="52" r="12"/><circle cx="130" cy="52" r="12"/><path d="M30 52 44 34h30l6 14H104M104 48l12-34h14M116 14l12 38M46 30q4-8 16-8h14"/></g></symbol>
    <symbol id="dd-scooter" viewBox="0 0 160 70"><g fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><circle cx="32" cy="54" r="10"/><circle cx="128" cy="54" r="10"/><path d="M32 54 48 40h58M106 40l14-30h14M120 10l8 44M50 40q0-14 14-14h10"/></g></symbol>
    <symbol id="dd-cone" viewBox="0 0 40 50"><path d="M14 4h12l8 38H6z" fill="#FF6A13"/><path d="M12 16h16l1.5 7h-19zM9.5 30h21l1.2 7H8.3z" fill="#fff"/><rect x="2" y="42" width="36" height="6" fill="#2B3036"/></symbol>
  </defs></svg>`;
  document.body.insertAdjacentHTML('afterbegin', sprite);

  const road = '<rect x="0" y="176" width="400" height="84" fill="#23272B"/><path d="M0 218H400" stroke="#FF6A13" stroke-width="4" stroke-dasharray="26 20"/>';
  const labels = { car: 'Illustration of a training car', bike: 'Illustration of a training bike', scooter: 'Illustration of a training scooter', ground: 'Illustration of traffic cones on a practice ground' };
  const scenes = {
    car: `<use href="#dd-car" x="80" y="100" width="240" height="105" style="color:#FF6A13"/>`,
    bike: `<use href="#dd-bike" x="110" y="106" width="190" height="83" style="color:#FF6A13"/>`,
    scooter: `<use href="#dd-scooter" x="110" y="106" width="190" height="83" style="color:#fff"/>`,
    ground: [40, 110, 180, 250, 320].map((x, i) => `<use href="#dd-cone" x="${x}" y="${i % 2 ? 128 : 112}" width="44" height="55"/>`).join('') +
      `<use href="#dd-car" x="262" y="150" width="110" height="48" style="color:#6b747b"/>`
  };

  window.DD_ART = {
    svg(kind) {
      const k = scenes[kind] ? kind : 'car';
      return `<svg class="dd-art" viewBox="0 0 400 260" role="img" aria-label="${labels[k]}" preserveAspectRatio="xMidYMid slice">${road}${scenes[k]}</svg>`;
    },
    icon(kind) {
      return `<svg class="dd-icon" viewBox="0 0 160 70" aria-hidden="true" focusable="false"><use href="#dd-${kind === 'bike' ? 'bike' : 'car'}"/></svg>`;
    }
  };
})();
