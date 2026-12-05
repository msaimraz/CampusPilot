/**
 * Public Landing Page Module (index.html)
 *
 * Handles sticky header scroll state, scroll-based section reveals,
 * theme switching, live backend health pill, schedule scenario toggle,
 * and optional live Policy FAQ preview query via CampusPilot.API.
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

  function initScenarioToggle() {
    $(document).off('click.cpLpScenario').on('click.cpLpScenario', '[data-cp-scenario]', function () {
      const mode = $(this).attr('data-cp-scenario');
      $('[data-cp-scenario]').removeClass('active');
      $(this).addClass('active');

      const showProposed = mode === 'proposed';
      $('#cp-lp-scenario-original').toggleClass('d-none', showProposed);
      $('#cp-lp-scenario-proposed').toggleClass('d-none', !showProposed);
    });
  }

  function initLiveFaqPreview() {
    const api = global.CampusPilot.API;
    const utils = global.CampusPilot.Utils;
    if (!api || !utils) return;

    $(document).off('click.cpLpFaq').on('click.cpLpFaq', '#cp-lp-test-faq-btn', async function () {
      const btn = this;
      const answerEl = document.getElementById('cp-lp-ai-answer');
      const labelEl = document.getElementById('cp-lp-ai-label');
      const badgeEl = document.getElementById('cp-lp-faq-mode-badge');
      const typingEl = document.getElementById('cp-lp-ai-typing');
      const citTitle = document.getElementById('cp-lp-cit-title');
      const citLoc = document.getElementById('cp-lp-cit-loc');
      const citQuote = document.getElementById('cp-lp-cit-quote');
      if (!answerEl) return;

      btn.disabled = true;
      if (typingEl) typingEl.classList.remove('d-none');
      answerEl.textContent = 'Querying university policy FAQ service...';

      const res = await api.askFaq('What is the minimum attendance requirement?');
      btn.disabled = false;
      if (typingEl) typingEl.classList.add('d-none');

      if (!res.ok || !res.data) {
        if (labelEl) labelEl.textContent = 'Live Policy FAQ (Unavailable)';
        if (badgeEl) {
          badgeEl.className = 'cp-status-pill cp-status-pill--danger';
          badgeEl.textContent = 'Backend Unavailable';
        }
        answerEl.textContent = (res.error && res.error.message) || 'Could not reach backend FAQ service.';
        return;
      }

      const d = res.data;
      if (labelEl) labelEl.textContent = 'Live University Policy FAQ';
      if (badgeEl) {
        badgeEl.className = d.found ? 'cp-status-pill cp-status-pill--success' : 'cp-status-pill cp-status-pill--muted';
        badgeEl.textContent = d.found ? 'Live Grounded Citation' : 'No Source Matched';
      }
      answerEl.textContent = utils.sanitizePlainText(d.answer || 'No answer returned.');

      const firstSrc = Array.isArray(d.sources) && d.sources[0];
      if (firstSrc) {
        if (citTitle) citTitle.textContent = utils.sanitizePlainText(firstSrc.question || 'Policy Source');
        if (citLoc) citLoc.textContent = utils.sanitizePlainText(firstSrc.category || 'Policy');
        if (citQuote) {
          citQuote.textContent = firstSrc.source_url && utils.isSafeHttpUrl(firstSrc.source_url)
            ? `Verified source: ${firstSrc.source_url}`
            : 'Matched in university policy records.';
        }
      }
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
      pill.innerHTML = '<span class="cp-status-dot" aria-hidden="true"></span><span>Demo Offline</span>';
      return;
    }

    const dbErr = typeof health.data.database === 'string' && health.data.database.startsWith('error:');
    const label = dbErr ? 'Workspace Initializing' : 'Live Demo Online';
    pill.className = dbErr ? 'cp-status-pill cp-status-pill--warning' : 'cp-status-pill cp-status-pill--success';
    pill.innerHTML = `<span class="cp-status-dot" aria-hidden="true"></span><span>${utils.escapeHtml(label)}</span>`;
  }

  $(async function () {
    initScrollHeader();
    initSectionReveals();
    initThemeToggle();
    initScenarioToggle();
    initLiveFaqPreview();

    if (global.gsap && !global.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      global.gsap.from('.cp-hero-animate', {
        y: 14,
        opacity: 0,
        duration: 0.52,
        stagger: 0.07,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
      });
      global.gsap.from('.cp-hero-float', {
        y: 10,
        opacity: 0,
        duration: 0.55,
        delay: 0.25,
        stagger: 0.1,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
      });
    }

    await checkBackendHealth();
  });
})(window, window.jQuery);
