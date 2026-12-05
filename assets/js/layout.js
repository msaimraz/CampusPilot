/**
 * CampusPilot Shared Layout Controller
 *
 * Hydrates reusable HTML components (sidebar, topbar, footer, status banner),
 * manages active navigation highlighting, dark-first theme switching, and safe user state.
 */
(function (global, $) {
  'use strict';

  const THEME_STORAGE_KEY = 'tabler-theme';

  async function loadPartial(targetSelector, partialPath) {
    const target = document.querySelector(targetSelector);
    if (!target) return false;

    try {
      const response = await fetch(partialPath, { headers: { Accept: 'text/html' } });
      if (!response.ok) {
        console.warn(`[CampusPilot Layout] Unable to load partial ${partialPath}: HTTP ${response.status}`);
        return false;
      }
      const html = await response.text();
      target.innerHTML = html;
      return true;
    } catch (err) {
      console.warn(`[CampusPilot Layout] Error loading partial ${partialPath}:`, err.message);
      return false;
    }
  }

  function highlightActiveNav(activePage) {
    if (!activePage) return;
    $('[data-cp-nav]').each(function () {
      const $item = $(this);
      const isActive = $item.attr('data-cp-nav') === activePage;
      $item.toggleClass('active', isActive);
      if (isActive) {
        $item.attr('aria-current', 'page');
      } else {
        $item.removeAttr('aria-current');
      }
    });
  }

  function applyTheme(theme) {
    const valid = theme === 'dark' || theme === 'light' || theme === 'auto' ? theme : 'dark';
    try {
      global.localStorage.setItem(THEME_STORAGE_KEY, valid);
    } catch {
      // Ignore storage error
    }

    let resolved = valid;
    if (valid === 'auto') {
      resolved = global.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }

    document.documentElement.setAttribute('data-bs-theme', resolved);
    updateThemeToggleIcons(resolved);
  }

  function updateThemeToggleIcons(resolvedTheme) {
    const $btn = $('[data-cp-theme-toggle]');
    if (!$btn.length) return;
    const isDark = resolvedTheme === 'dark';
    $btn.attr('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
    $btn.find('[data-cp-theme-icon="sun"]').toggleClass('d-none', !isDark);
    $btn.find('[data-cp-theme-icon="moon"]').toggleClass('d-none', isDark);
  }

  function bindGlobalEvents() {
    $(document).off('click.cpTheme').on('click.cpTheme', '[data-cp-theme-toggle]', function (e) {
      e.preventDefault();
      const currentlyDark = document.documentElement.getAttribute('data-bs-theme') !== 'light';
      applyTheme(currentlyDark ? 'light' : 'dark');
    });

    $(document).off('click.cpSignout').on('click.cpSignout', '[data-cp-signout]', async function (e) {
      e.preventDefault();
      const auth = global.CampusPilot.Auth;
      const cfg = global.CampusPilot.Config;
      if (auth) {
        await auth.signOut();
      }
      global.location.href = cfg.ROUTES.LOGIN;
    });
  }

  function syncModeIndicators() {
    const cfg = global.CampusPilot.Config;
    const isMock = Boolean(cfg && cfg.USE_MOCKS);
    $('[data-cp-mock-indicator]').toggleClass('d-none', !isMock);
  }

  function hydrateUserDisplay(session) {
    const Utils = global.CampusPilot.Utils;
    const user = session && session.user ? session.user : null;
    const displayName = (user && user.user_metadata && user.user_metadata.display_name) || 'Demo Student';
    const email = (user && user.email) || 'student.demo@example.edu';
    const initials = displayName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join('') || 'DS';

    $('[data-cp-user-name]').each(function () {
      Utils.setSafeText(this, displayName);
    });
    $('[data-cp-user-email]').each(function () {
      Utils.setSafeText(this, email);
    });
    $('[data-cp-user-initials]').each(function () {
      Utils.setSafeText(this, initials);
    });
  }

  function renderFoundationCard(containerSelector, options) {
    const Utils = global.CampusPilot.Utils;
    const container = document.querySelector(containerSelector);
    if (!container) return;

    const title = Utils.escapeHtml(options.title || 'Module Foundation Ready');
    const summary = Utils.escapeHtml(options.summary || 'Shell initialized and connected to centralized API client.');
    const endpoint = Utils.escapeHtml(options.endpoint || '—');
    const sourceLabel = options.isSynthetic ? 'Synthetic Mock Data' : 'Live FastAPI Endpoint';
    const pillClass = options.isSynthetic ? 'cp-status-pill--warning' : 'cp-status-pill--success';
    const statusText = Utils.escapeHtml(options.statusText || 'Ready for Phase 03 feature implementation');

    container.innerHTML = `
      <div class="card cp-card cp-fade-in">
        <div class="card-header">
          <div>
            <h3 class="card-title mb-1">${title}</h3>
            <div class="cp-text-secondary small">${summary}</div>
          </div>
          <div class="card-actions">
            <span class="cp-status-pill ${pillClass}">
              <span class="cp-status-dot" aria-hidden="true"></span>
              <span>${Utils.escapeHtml(sourceLabel)}</span>
            </span>
          </div>
        </div>
        <div class="card-body">
          <div class="row g-3">
            <div class="col-md-4">
              <div class="cp-text-muted small text-uppercase fw-semibold mb-1">API Contract Endpoint</div>
              <code class="cp-mono small">${endpoint}</code>
            </div>
            <div class="col-md-4">
              <div class="cp-text-muted small text-uppercase fw-semibold mb-1">Payload Status</div>
              <div class="fw-medium">${statusText}</div>
            </div>
            <div class="col-md-4">
              <div class="cp-text-muted small text-uppercase fw-semibold mb-1">Design System</div>
              <div class="cp-text-secondary small">Phase 02 Tokens Applied</div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  async function initAppShell(options) {
    const opts = options || {};
    const auth = global.CampusPilot.Auth;

    let session = null;
    if (opts.requireAuth !== false && auth) {
      session = await auth.requireAuth();
      if (!session) return null;
    }

    await Promise.all([
      loadPartial('#cp-sidebar-mount', './components/sidebar.html'),
      loadPartial('#cp-topbar-mount', './components/topbar.html'),
      loadPartial('#cp-footer-mount', './components/footer.html'),
      loadPartial('#cp-status-banner-mount', './components/status-banner.html'),
    ]);

    highlightActiveNav(opts.activePage || document.body.getAttribute('data-cp-page'));
    bindGlobalEvents();
    syncModeIndicators();
    hydrateUserDisplay(session);

    const currentTheme = document.documentElement.getAttribute('data-bs-theme') === 'light' ? 'light' : 'dark';
    updateThemeToggleIcons(currentTheme);

    if (global.CampusPilot.UI && typeof global.CampusPilot.UI.initTooltips === 'function') {
      global.CampusPilot.UI.initTooltips();
    }

    return session;
  }

  global.CampusPilot = global.CampusPilot || {};
  global.CampusPilot.Layout = Object.freeze({
    initAppShell,
    loadPartial,
    applyTheme,
    highlightActiveNav,
    renderFoundationCard,
  });
})(window, window.jQuery);
