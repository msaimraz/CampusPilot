/**
 * Public Landing Page Module (index.html)
 *
 * Handles sticky header scroll state, scroll-based section reveals,
 * theme switching, and live backend health status badge.
 */
(function (global, $) {
  'use strict';

  const THEME_STORAGE_KEY = 'tabler-theme';

  function initScrollHeader() {
    const header = document.getElementById('cp-lp-header');
    if (!header) return;
    const onScroll = () => {
      header.classList.toggle('is-scrolled', global.scrollY > 16);
    };
    onScroll();
    global.addEventListener('scroll', onScroll, { passive: true });
  }

  function initSectionReveals() {
    const elements = document.querySelectorAll('.cp-reveal');
    if (!elements.length) return;

    if (
      global.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      typeof global.IntersectionObserver !== 'function'
    ) {
      elements.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const observer = new global.IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08 }
    );

    elements.forEach((el) => observer.observe(el));
  }

  function initThemeToggle() {
    const syncIcons = () => {
      const isLight = document.documentElement.getAttribute('data-bs-theme') === 'light';
      $('[data-cp-theme-icon="sun"]').toggleClass('d-none', isLight);
      $('[data-cp-theme-icon="moon"]').toggleClass('d-none', !isLight);
    };
    syncIcons();

    $('#cp-lp-theme-toggle').on('click', function () {
      const next = document.documentElement.getAttribute('data-bs-theme') === 'light' ? 'dark' : 'light';
      document.documentElement.setAttribute('data-bs-theme', next);
      try {
        global.localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // Ignore storage errors
      }
      syncIcons();
    });
  }

  async function checkBackendHealth() {
    const pill = document.getElementById('cp-lp-backend-pill');
    const api = global.CampusPilot.API;
    const utils = global.CampusPilot.Utils;
    if (!pill || !api) return;

    const health = await api.health();
    if (!health.ok || !health.data) {
      pill.className = 'cp-status-pill cp-status-pill--danger';
      pill.innerHTML = '<span class="cp-status-dot" aria-hidden="true"></span><span>Backend Offline</span>';
      return;
    }

    const dbErr = typeof health.data.database === 'string' && health.data.database.startsWith('error:');
    const label = dbErr ? 'API Online (DB Pending)' : 'Live Backend Ready';
    pill.className = dbErr ? 'cp-status-pill cp-status-pill--warning' : 'cp-status-pill cp-status-pill--success';
    pill.innerHTML = `<span class="cp-status-dot" aria-hidden="true"></span><span>${utils.escapeHtml(label)}</span>`;
  }

  $(async function () {
    initScrollHeader();
    initSectionReveals();
    initThemeToggle();

    if (global.gsap && !global.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      global.gsap.from('.cp-hero-animate', {
        y: 12,
        opacity: 0,
        duration: 0.5,
        stagger: 0.06,
        ease: 'power2.out',
      });
    }

    await checkBackendHealth();
  });
})(window, window.jQuery);
