/* Home hero: cream intro (logo + wordmark), then the photo opens from the centre as you scroll.
   Drives the CSS variables --r / --intro / --t and the header's data-state.
   Progress is eased toward the scroll position every frame, so it glides instead of jumping. */
(function () {
  "use strict";

  var hero = document.getElementById("hero-scroll");
  var header = document.querySelector(".site-header");
  if (!hero || !header) return;

  document.documentElement.classList.add("js-hero");

  var SMOOTHING = 0.1; // lower = floatier, higher = snappier (0.05 – 0.2)

  var current = null; // eased progress, 0..1
  var target = 0;     // real scroll progress, 0..1
  var running = false;

  function clamp(n) { return Math.max(0, Math.min(1, n)); }
  function ease(n) { return 1 - Math.pow(1 - n, 3); } // easeOutCubic

  function readScroll() {
    var range = hero.offsetHeight - window.innerHeight;
    var y = window.scrollY || window.pageYOffset;
    target = range > 0 ? clamp(y / range) : 1;

    // Header follows the real scroll position, not the eased one
    var state = y >= range - 1 ? "solid" : target > 0.45 ? "image" : "paper";
    if (header.getAttribute("data-state") !== state) header.setAttribute("data-state", state);
  }

  function paint(p) {
    hero.style.setProperty("--r", ease(clamp(p / 0.7)).toFixed(4));
    hero.style.setProperty("--intro", (1 - clamp(p / 0.4)).toFixed(4));
    hero.style.setProperty("--t", clamp((p - 0.72) / 0.28).toFixed(4));
  }

  function frame() {
    var diff = target - current;
    if (Math.abs(diff) < 0.0005) {
      current = target;
      paint(current);
      running = false;
      return;
    }
    current += diff * SMOOTHING;
    paint(current);
    window.requestAnimationFrame(frame);
  }

  function onScroll() {
    readScroll();
    if (!running) {
      running = true;
      window.requestAnimationFrame(frame);
    }
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);

  readScroll();
  current = target; // no animation on first load / refresh mid-page
  paint(current);
})();