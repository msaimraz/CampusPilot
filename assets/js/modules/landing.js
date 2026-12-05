/**
 * Landing Page Module (index.html)
 */
(function (global, $) {
  'use strict';

  $(async function () {
    const cfg = global.CampusPilot.Config;
    const api = global.CampusPilot.API;
    const utils = global.CampusPilot.Utils;

    if (global.gsap && !global.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      global.gsap.from('.cp-hero-animate', {
        y: 14,
        opacity: 0,
        duration: 0.55,
        stagger: 0.08,
        ease: 'power2.out',
      });
    }

    const health = await api.health();
    const $status = $('#cp-landing-status');
    if ($status.length) {
      const label = health.ok
        ? `API Ready (${health.meta.synthetic ? 'Synthetic Mock Mode' : 'Live FastAPI'})`
        : 'API Unavailable';
      utils.setSafeText($status[0], `${cfg.APP_NAME} v${cfg.APP_VERSION} • ${label}`);
    }
  });
})(window, window.jQuery);

