/**
 * road-animation.js
 * ---------------------------------------------------------------------------
 * Scroll-linked winding road and motorcycle for the "Your Driving Journey"
 * section on index.html.
 *
 * HOW IT WORKS
 *  1. getScrollProgress() maps the section's position in the viewport to a
 *     number from 0 (section entering) to 1 (section leaving). It works in
 *     both scroll directions because it is recalculated from the position.
 *  2. The displayed progress eases toward that target inside a
 *     requestAnimationFrame loop, so the motion is smooth, not jumpy.
 *  3. ROAD REVEAL: the asphalt path uses stroke-dasharray = length and
 *     stroke-dashoffset = length * (1 - progress). The road is "drawn" as
 *     the offset shrinks. The dashed centre line is revealed with the same
 *     offset through an SVG <mask>, so it can keep its own dash pattern.
 *  4. MOTORCYCLE POSITION: path.getPointAtLength(progress * totalLength).
 *  5. MOTORCYCLE ROTATION: heading = atan2 of (point slightly ahead minus
 *     point slightly behind). The sprite points up (-Y), so 90 degrees is
 *     added. The bike turns through every curve and reverses direction
 *     naturally when scrolling up.
 *  6. STEP HIGHLIGHTS: each journey step and route marker becomes active
 *     when the bike reaches its marker fraction along the road.
 *
 * LAYOUTS
 *  Desktop (1024px and up): steps on the left, tall road on the right.
 *  Mobile/tablet: a narrow road column beside the steps. The road path,
 *  viewBox and bike size are different for each layout (ROAD_LAYOUTS).
 *
 * PERFORMANCE
 *  - One passive scroll listener. It only schedules a rAF frame.
 *  - The loop stops when the displayed progress has caught up with the target.
 *  - Reduced motion: no listeners and no loop. The full road and a static bike
 *    are drawn once.
 * ---------------------------------------------------------------------------
 */
(function initJourneyRoad() {
  'use strict';

  const journeySection = document.getElementById('journey');
  const roadSvg = document.getElementById('journey-road-svg');
  if (!journeySection || !roadSvg) return; // Not on this page.

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const desktopQuery = window.matchMedia('(min-width: 1024px)');

  /**
   * Layout presets. Edit these to reshape the road or resize the bike.
   *   viewBox          - SVG coordinate space (matches the column's aspect ratio).
   *   pathData         - SVG path 'd' for the road centreline (top to bottom).
   *   roadWidth        - Asphalt width in SVG units.
   *   bikeScale        - Motorcycle size multiplier.
   *   markerRadius     - Radius of the route markers.
   *   markerFractions  - Where along the road (0-1) each step is reached.
   */
  const ROAD_LAYOUTS = {
    desktop: {
      viewBox: '0 0 500 1000',
      pathData: 'M250 0 C250 80 420 120 400 230 S90 300 110 420 S430 520 390 640 S90 720 130 830 S300 930 280 1000',
      roadWidth: 62,
      bikeScale: 1.8,
      markerRadius: 11,
      markerFractions: [0.12, 0.38, 0.64, 0.9]
    },
    mobile: {
      viewBox: '0 0 80 1000',
      pathData: 'M40 0 C40 80 58 120 54 230 S22 300 26 420 S58 520 52 640 S22 720 28 830 S46 930 40 1000',
      roadWidth: 34,
      bikeScale: 1.5,
      markerRadius: 7,
      markerFractions: [0.12, 0.38, 0.64, 0.9]
    }
  };

  // SVG elements used by the animation.
  const elements = {
    ghost: roadSvg.querySelector('#road-ghost'),
    shoulder: roadSvg.querySelector('#road-shoulder'),
    asphalt: roadSvg.querySelector('#road-asphalt'),
    center: roadSvg.querySelector('#road-center'),
    mask: roadSvg.querySelector('#road-mask-path'),
    markers: roadSvg.querySelector('#road-markers'),
    bike: roadSvg.querySelector('#road-bike'),
    steps: Array.from(journeySection.querySelectorAll('[data-journey-step]'))
  };

  // Mutable animation state.
  const state = {
    layout: null,
    totalLength: 0,
    markerElements: [],
    displayedProgress: 0,
    frameId: null,
    activeStepCount: -1
  };

  /** Clamps a number between min and max. */
  const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

  /** Returns the layout preset that matches the current screen width. */
  const getActiveLayout = () => (desktopQuery.matches ? ROAD_LAYOUTS.desktop : ROAD_LAYOUTS.mobile);

  /**
   * Scroll progress for the section.
   * 0 when the section top reaches the bottom of the viewport,
   * 1 when the section bottom leaves the top of the viewport.
   * @returns {number} Value between 0 and 1.
   */
  function getScrollProgress() {
    const rect = journeySection.getBoundingClientRect();
    const viewportHeight = window.innerHeight;
    const travelDistance = rect.height + viewportHeight;
    return clamp((viewportHeight - rect.top) / travelDistance, 0, 1);
  }

  /**
   * Applies a layout preset: sets the viewBox and path data, measures the
   * road length, and rebuilds the route markers.
   * @param {object} layout - One of the ROAD_LAYOUTS presets.
   */
  function applyLayout(layout) {
    state.layout = layout;
    roadSvg.setAttribute('viewBox', layout.viewBox);

    const { pathData, roadWidth } = layout;
    [elements.ghost, elements.shoulder, elements.asphalt, elements.center, elements.mask]
      .forEach((path) => path.setAttribute('d', pathData));

    elements.ghost.setAttribute('stroke-width', roadWidth + 10);
    elements.shoulder.setAttribute('stroke-width', roadWidth + 8);
    elements.asphalt.setAttribute('stroke-width', roadWidth);
    elements.mask.setAttribute('stroke-width', roadWidth + 14);
    elements.center.setAttribute('stroke-width', Math.max(2, roadWidth * 0.05));
    // Dashes for the centre line: a short dash, then a gap.
    elements.center.setAttribute('stroke-dasharray', `${roadWidth * 0.22} ${roadWidth * 0.3}`);

    // Total length of the road. Measured after the path data is set.
    state.totalLength = elements.asphalt.getTotalLength();

    // Dash pattern equal to the full length, so dashoffset reveals the road.
    [elements.shoulder, elements.asphalt, elements.mask].forEach((path) => {
      path.setAttribute('stroke-dasharray', `${state.totalLength} ${state.totalLength}`);
    });

    buildMarkers(layout);
  }

  /**
   * Creates one circular marker on the road for each step.
   * @param {object} layout - Current layout preset.
   */
  function buildMarkers(layout) {
    elements.markers.replaceChildren();
    state.markerElements = layout.markerFractions.map((fraction) => {
      const point = elements.asphalt.getPointAtLength(fraction * state.totalLength);
      const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      circle.setAttribute('cx', point.x.toFixed(2));
      circle.setAttribute('cy', point.y.toFixed(2));
      circle.setAttribute('r', layout.markerRadius);
      circle.setAttribute('class', 'road-marker');
      elements.markers.appendChild(circle);
      return { element: circle, fraction };
    });
    state.activeStepCount = -1; // Force the highlight to refresh.
  }

  /**
   * Places and rotates the motorcycle at a given progress along the road.
   * @param {number} progress - Value between 0 and 1.
   */
  function placeBike(progress) {
    const distance = progress * state.totalLength;
    const position = elements.asphalt.getPointAtLength(distance);

    // Two nearby points give the local direction of the road.
    const lookDistance = 2;
    const behind = elements.asphalt.getPointAtLength(Math.max(0, distance - lookDistance));
    const ahead = elements.asphalt.getPointAtLength(Math.min(state.totalLength, distance + lookDistance));

    const headingDegrees = Math.atan2(ahead.y - behind.y, ahead.x - behind.x) * (180 / Math.PI);
    // The sprite is drawn facing up (-Y), so add 90 degrees to face the travel direction.
    const rotation = headingDegrees + 90;

    elements.bike.setAttribute(
      'transform',
      `translate(${position.x.toFixed(2)} ${position.y.toFixed(2)}) rotate(${rotation.toFixed(2)}) scale(${state.layout.bikeScale})`
    );
  }

  /**
   * Draws the road up to `progress` and moves the bike to match.
   * @param {number} progress - Value between 0 and 1.
   */
  function renderProgress(progress) {
    const dashOffset = (state.totalLength * (1 - progress)).toFixed(2);
    [elements.shoulder, elements.asphalt, elements.mask].forEach((path) => {
      path.setAttribute('stroke-dashoffset', dashOffset);
    });
    placeBike(progress);
    updateActiveSteps(progress);
  }

  /**
   * Highlights the journey steps and markers the bike has passed.
   * Updates the DOM only when the number of active steps changes.
   * @param {number} progress - Value between 0 and 1.
   */
  function updateActiveSteps(progress) {
    const fractions = state.markerElements.map((marker) => marker.fraction);
    // Small tolerance so a step lights up just before the bike arrives.
    const activeCount = fractions.filter((fraction) => progress >= fraction - 0.02).length;
    if (activeCount === state.activeStepCount) return;
    state.activeStepCount = activeCount;

    state.markerElements.forEach((marker, index) => {
      marker.element.classList.toggle('is-active', index < activeCount);
    });
    elements.steps.forEach((step, index) => {
      step.classList.toggle('is-active', index < activeCount);
    });
  }

  /**
   * Animation loop. Eases the displayed progress toward the scroll target,
   * then stops when the two values match.
   */
  function animationFrame() {
    state.frameId = null;
    const targetProgress = getScrollProgress();
    // Ease toward the target (about 14% of the remaining distance per frame).
    state.displayedProgress += (targetProgress - state.displayedProgress) * 0.14;
    if (Math.abs(targetProgress - state.displayedProgress) < 0.0005) {
      state.displayedProgress = targetProgress;
    }
    renderProgress(state.displayedProgress);

    if (state.displayedProgress !== targetProgress) {
      state.frameId = requestAnimationFrame(animationFrame);
    }
  }

  /** Schedules one animation frame. Repeated calls in the same frame are ignored. */
  function requestAnimationUpdate() {
    if (state.frameId === null) {
      state.frameId = requestAnimationFrame(animationFrame);
    }
  }

  /** Handles a switch between the desktop and mobile layouts. */
  function handleLayoutChange() {
    const layout = getActiveLayout();
    if (layout === state.layout) return;
    applyLayout(layout);
    renderProgress(reducedMotion ? 1 : state.displayedProgress);
  }

  /** Starts the road. Reduced motion draws a fixed, complete road with no scroll updates. */
  function init() {
    applyLayout(getActiveLayout());

    if (reducedMotion) {
      // Static version: full road, bike at the finish, all steps highlighted.
      renderProgress(1);
      return;
    }

    // Single passive listeners. Scroll and resize only schedule a frame.
    window.addEventListener('scroll', requestAnimationUpdate, { passive: true });
    window.addEventListener('resize', requestAnimationUpdate, { passive: true });
    desktopQuery.addEventListener('change', handleLayoutChange);

    requestAnimationUpdate();
  }

  init();
})();
