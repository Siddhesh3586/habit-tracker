/* UNIQUE ANIMATION: "Wall Calendar" — pages and ticks stamp in:
   scale 1.15 -> 1 with a slight rotation, back.out overshoot,
   like a rubber date-stamp hitting paper.
   Safe: no-op without GSAP / reduced-motion, never hides content
   in CSS, transform/opacity only, idempotent. */
(function () {
  "use strict";
  if (typeof window === "undefined") return;
  if (window.__uniqueAnimDone) return;
  window.__uniqueAnimDone = true;

  var gsap = window.gsap;
  if (!gsap) return; // CDN failed: leave the page exactly as it was.
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var hasST = typeof window.ScrollTrigger !== "undefined";
  if (hasST) gsap.registerPlugin(window.ScrollTrigger);

  function visible(el) {
    var r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }

  /* One stamp hit: oversized + tilted -> slammed flat. */
  function stamp(targets, delay) {
    gsap.fromTo(targets,
      { scale: 1.15, rotation: -2.5, autoAlpha: 0 },
      {
        scale: 1, rotation: 0, autoAlpha: 1,
        duration: 0.45, stagger: 0.09, delay: delay || 0,
        ease: "back.out(2.2)", overwrite: true,
        clearProps: "transform,opacity,visibility"
      });
  }

  function run() {
    /* Header strip stamps down first. */
    var header = document.querySelector("header,.topbar");
    if (header && visible(header)) stamp(header, 0);

    /* Hero date-page + its stat cells stamp in one after another. */
    var hero = document.querySelector(".hero");
    if (hero && visible(hero)) {
      stamp(hero, 0.08);
      var cells = [].slice.call(
        hero.querySelectorAll(".hero-stats div,.ring-wrap")
      ).filter(visible);
      if (cells.length) stamp(cells, 0.3);
    }

    /* Habit rows already on the page stamp in like ticked dates.
       (Rows re-rendered later keep the site's own CSS entrance.) */
    var rows = [].slice.call(document.querySelectorAll(".habit")).filter(visible);
    if (rows.length) stamp(rows, 0.45);

    /* Cards below the fold stamp in on scroll, once. */
    if (hasST) {
      var targets = [].slice.call(
        document.querySelectorAll("main .card")
      ).filter(function (el) {
        return visible(el) && !(hero && hero.contains(el)) &&
          !el.closest("[hidden],.modal,.sheet,dialog");
      });
      if (targets.length) {
        gsap.set(targets, { scale: 1.15, rotation: -2.5, autoAlpha: 0 });
        window.ScrollTrigger.batch(targets, {
          start: "top 94%",
          once: true,
          onEnter: function (batch) { stamp(batch, 0); }
        });
        /* Safety net: nothing may stay invisible. */
        setTimeout(function () {
          targets.forEach(function (el) {
            if (gsap.getProperty(el, "opacity") === 0) {
              gsap.set(el, { clearProps: "transform,opacity,visibility" });
            }
          });
        }, 3500);
      }
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", run);
  } else {
    run();
  }
})();
