/**
 * CampusPilot Shared Layout Controller
 *
 * Hydrates reusable HTML components (sidebar, topbar, footer, status banner, Copilot drawer),
 * persists desktop sidebar collapse state, manages mobile drawer accessibility,
 * global search quick-jump, notifications, theme switching, and Demo Workspace state.
 */
(function (global, $) {
  'use strict';

  const THEME_STORAGE_KEY = 'tabler-theme';
  const SIDEBAR_STORAGE_KEY = 'campuspilot-sidebar-collapsed';

  const SEARCH_INDEX = [
    { label: 'Mission Control', section: 'Workspace', href: './dashboard.html', keywords: 'dashboard overview home' },
    { label: 'Academic Radar', section: 'Workspace', href: './radar.html', keywords: 'deadlines conflicts alerts' },
    { label: 'My Courses', section: 'Workspace', href: './courses.html', keywords: 'syllabi classes credits' },
    { label: 'Academic Notebooks', section: 'Workspace', href: './notebooks.html', keywords: 'notes sources citations' },
    { label: 'Smart Planner', section: 'Workspace', href: './planner.html', keywords: 'calendar schedule blocks' },
    { label: 'Learning Hub', section: 'Workspace', href: './learning.html', keywords: 'gaps mastery diagnostics' },
    { label: 'Knowledge Map', section: 'Workspace', href: './knowledge-map.html', keywords: 'graph concepts prerequisites' },
    { label: 'Agent Activity', section: 'Intelligence', href: './agent-activity.html', keywords: 'audit log runs' },
    { label: 'Privacy Shield', section: 'Intelligence', href: './privacy.html', keywords: 'vault consent scopes' },
    { label: 'Settings', section: 'Workspace Info', href: './settings.html', keywords: 'preferences notifications theme' },
    { label: 'Back to Website', section: 'Public', href: './index.html', keywords: 'landing home features website' },
  ];

  function restoreSidebarState() {
    let collapsed = false;
    try {
      collapsed = global.localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true';
    } catch {
      collapsed = false;
    }
    setSidebarCollapsed(collapsed, false);
  }

  function setSidebarCollapsed(collapsed, persist) {
    if (collapsed) {
      document.documentElement.setAttribute('data-cp-sidebar', 'collapsed');
    } else {
      document.documentElement.removeAttribute('data-cp-sidebar');
    }

    if (persist !== false) {
      try {
        global.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(Boolean(collapsed)));
      } catch {
        // Ignore storage errors
      }
    }

    const $btn = $('[data-cp-sidebar-toggle]');
    if ($btn.length) {
      $btn.attr('aria-expanded', String(!collapsed));
      $btn.attr('aria-label', collapsed ? 'Expand sidebar' : 'Collapse sidebar');
      $btn.attr('title', collapsed ? 'Expand sidebar' : 'Collapse sidebar');
      $btn.find('[data-cp-sidebar-icon="collapse"]').toggleClass('d-none', collapsed);
      $btn.find('[data-cp-sidebar-icon="expand"]').toggleClass('d-none', !collapsed);
    }
  }

  function setMobileDrawerOpen(isOpen) {
    const sidebar = document.getElementById('cp-sidebar');
    const backdrop = document.getElementById('cp-sidebar-backdrop');
    const openBtn = document.querySelector('[data-cp-drawer-open]');
    if (!sidebar || !backdrop) return;

    sidebar.classList.toggle('cp-drawer-open', isOpen);
    backdrop.classList.toggle('show', isOpen);
    backdrop.setAttribute('aria-hidden', String(!isOpen));
    if (openBtn) {
      openBtn.setAttribute('aria-expanded', String(isOpen));
    }
  }

  restoreSidebarState();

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

  function hydrateTopbarBreadcrumb() {
    const Utils = global.CampusPilot.Utils;
    const pretitle = (document.querySelector('.page-pretitle') || {}).textContent || 'Workspace';
    const title = (document.querySelector('.page-title') || {}).textContent || document.title.split('—')[0];

    Utils.setSafeText('#cp-topbar-breadcrumb-section', pretitle.trim());
    Utils.setSafeText('#cp-topbar-breadcrumb-title', title.trim());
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

  function renderSearchResults(query) {
    const Utils = global.CampusPilot.Utils;
    const container = document.getElementById('cp-global-search-results');
    if (!container) return;

    const q = String(query || '').trim().toLowerCase();
    if (!q) {
      container.classList.add('d-none');
      container.innerHTML = '';
      return;
    }

    const matches = SEARCH_INDEX.filter((item) =>
      item.label.toLowerCase().includes(q) ||
      item.section.toLowerCase().includes(q) ||
      item.keywords.includes(q)
    ).slice(0, 6);

    if (matches.length === 0) {
      container.innerHTML = '<div class="p-2 small cp-text-secondary">No matching modules found.</div>';
      container.classList.remove('d-none');
      return;
    }

    container.innerHTML = matches
      .map((item) => `
        <a href="${Utils.escapeHtml(item.href)}" class="cp-search-result-item" role="option">
          <span>${Utils.escapeHtml(item.label)}</span>
          <span class="small cp-text-muted">${Utils.escapeHtml(item.section)}</span>
        </a>
      `)
      .join('');
    container.classList.remove('d-none');
  }

  function bindGlobalEvents() {
    $(document).off('click.cpTheme').on('click.cpTheme', '[data-cp-theme-toggle]', function (e) {
      e.preventDefault();
      const currentlyDark = document.documentElement.getAttribute('data-bs-theme') !== 'light';
      applyTheme(currentlyDark ? 'light' : 'dark');
    });

    $(document).off('click.cpSidebarToggle').on('click.cpSidebarToggle', '[data-cp-sidebar-toggle]', function (e) {
      e.preventDefault();
      const isCollapsed = document.documentElement.getAttribute('data-cp-sidebar') === 'collapsed';
      setSidebarCollapsed(!isCollapsed, true);
    });

    $(document).off('click.cpDrawerOpen').on('click.cpDrawerOpen', '[data-cp-drawer-open]', function (e) {
      e.preventDefault();
      setMobileDrawerOpen(true);
    });

    $(document).off('click.cpDrawerClose').on('click.cpDrawerClose', '[data-cp-drawer-close], #cp-sidebar-backdrop', function (e) {
      e.preventDefault();
      setMobileDrawerOpen(false);
    });

    $(document).off('keydown.cpGlobalShortcuts').on('keydown.cpGlobalShortcuts', function (e) {
      if (e.key === 'Escape') {
        setMobileDrawerOpen(false);
        const searchResults = document.getElementById('cp-global-search-results');
        if (searchResults) searchResults.classList.add('d-none');
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        const input = document.getElementById('cp-global-search-input');
        if (input) {
          e.preventDefault();
          input.focus();
          renderSearchResults(input.value || ' ');
        }
      }
    });

    $(document).off('input.cpGlobalSearch').on('input.cpGlobalSearch', '#cp-global-search-input', function () {
      renderSearchResults(this.value);
    });

    $(document).off('click.cpGlobalSearchClose').on('click.cpGlobalSearchClose', function (e) {
      if (!$(e.target).closest('.cp-global-search').length) {
        $('#cp-global-search-results').addClass('d-none');
      }
    });

    $(document).off('click.cpNotifMarkRead').on('click.cpNotifMarkRead', '#cp-notif-mark-read', function () {
      if (global.CampusPilot.UI) {
        global.CampusPilot.UI.renderNotifications([]);
        global.CampusPilot.UI.toast({
          title: 'Notifications Cleared',
          message: 'Workspace notification panel cleared.',
          variant: 'info',
        });
      }
    });
  }

  function syncModeIndicators() {
    const cfg = global.CampusPilot.Config;
    const isMock = Boolean(cfg && cfg.USE_MOCKS);
    $('[data-cp-mock-indicator]').toggleClass('d-none', !isMock);
  }

  function hydrateDemoWorkspaceUser(session, liveMe) {
    const Utils = global.CampusPilot.Utils;
    const user = session && session.user ? session.user : null;
    const displayName = (liveMe && (liveMe.display_name || liveMe.full_name || liveMe.name)) ||
      (user && user.user_metadata && user.user_metadata.display_name) ||
      'Demo Student';
    const label = (liveMe && (liveMe.semester || liveMe.program_name || liveMe.activeTerm)) ||
      'Public Demo Workspace';
    const initials = displayName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join('') || 'DS';

    $('[data-cp-user-name]').each(function () {
      Utils.setSafeText(this, displayName);
    });
    $('[data-cp-user-role], [data-cp-user-email]').each(function () {
      Utils.setSafeText(this, label);
    });
    $('[data-cp-user-initials]').each(function () {
      Utils.setSafeText(this, initials);
    });
  }

  function renderModuleLoading(containerSelector, label) {
    const container = document.querySelector(containerSelector);
    if (!container) return;
    const Utils = global.CampusPilot.Utils;
    container.innerHTML = `
      <div class="card cp-card cp-card-body d-flex flex-column gap-3" aria-busy="true" aria-label="${Utils.escapeHtml(label || 'Loading')}">
        <div class="cp-skeleton cp-skeleton-title"></div>
        <div class="cp-skeleton cp-skeleton-line"></div>
        <div class="cp-skeleton cp-skeleton-line cp-skeleton-line-md"></div>
      </div>
    `;
  }

  function renderModuleError(containerSelector, options) {
    const container = document.querySelector(containerSelector);
    if (!container) return;
    const Utils = global.CampusPilot.Utils;
    const title = Utils.escapeHtml((options && options.title) || 'Backend Endpoint Unavailable');
    const endpoint = Utils.escapeHtml((options && options.endpoint) || '/api');
    const code = Utils.escapeHtml((options && options.code) || 'ERROR');
    const message = Utils.escapeHtml((options && options.message) || 'Unable to fetch data from backend.');
    const mockHref = Utils.escapeHtml((options && options.mockHref) || `${global.location.pathname}?mock=1`);

    container.innerHTML = `
      <div class="cp-error-state text-start cp-fade-in" role="alert">
        <div class="d-flex align-items-start gap-3 flex-wrap">
          <div class="cp-state-icon m-0 flex-shrink-0"><i class="ti ti-database-off" aria-hidden="true"></i></div>
          <div class="flex-fill min-w-0">
            <div class="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-2">
              <h2 class="h3 mb-0">${title}</h2>
              <span class="cp-status-pill cp-status-pill--danger">
                <span class="cp-status-dot" aria-hidden="true"></span>
                <span>${code}</span>
              </span>
            </div>
            <p class="cp-text-secondary mb-3">
              Endpoint <code class="cp-mono">${endpoint}</code> returned: <strong>${message}</strong>
            </p>
            <div class="d-flex flex-wrap gap-2">
              <button type="button" class="cp-btn cp-btn-primary" data-cp-module-retry>
                <i class="ti ti-refresh" aria-hidden="true"></i>
                <span>Retry Request</span>
              </button>
              <a href="${mockHref}" class="cp-btn cp-btn-secondary">
                <i class="ti ti-flask" aria-hidden="true"></i>
                <span>Open Explicit Offline Preview (?mock=1)</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderModuleEmpty(containerSelector, options) {
    const container = document.querySelector(containerSelector);
    if (!container) return;
    const Utils = global.CampusPilot.Utils;
    const title = Utils.escapeHtml((options && options.title) || 'No records available');
    const message = Utils.escapeHtml((options && options.message) || 'The backend returned an empty list for this workspace.');
    container.innerHTML = `
      <div class="cp-empty-state cp-fade-in">
        <div class="cp-state-icon"><i class="ti ti-inbox" aria-hidden="true"></i></div>
        <h2 class="h3 mb-2">${title}</h2>
        <p class="cp-text-secondary mb-3">${message}</p>
        <button type="button" class="cp-btn cp-btn-secondary" data-cp-module-retry>
          <i class="ti ti-refresh" aria-hidden="true"></i>
          <span>Refresh</span>
        </button>
      </div>
    `;
  }

  function renderFoundationCard(containerSelector, options) {
    const Utils = global.CampusPilot.Utils;
    const container = document.querySelector(containerSelector);
    if (!container) return;

    const title = Utils.escapeHtml(options.title || 'Module Status');
    const summary = Utils.escapeHtml(options.summary || 'Connected to centralized API client.');
    const endpoint = Utils.escapeHtml(options.endpoint || '—');
    const isError = Boolean(options.isError);
    const pillClass = isError ? 'cp-status-pill--warning' : 'cp-status-pill--success';
    const sourceLabel = isError ? 'Backend Unavailable / Unsupported' : (options.isSynthetic ? 'Offline Mock Preview' : 'Live FastAPI Endpoint');
    const statusText = Utils.escapeHtml(options.statusText || 'Ready');

    container.innerHTML = `
      <div class="card cp-card cp-fade-in">
        <div class="card-header">
          <div>
            <h3 class="card-title mb-1">${title}</h3>
            <div class="cp-text-secondary small">${summary}</div>
          </div>
          <div class="card-actions d-flex align-items-center gap-2">
            <span class="cp-status-pill ${pillClass}">
              <span class="cp-status-dot" aria-hidden="true"></span>
              <span>${Utils.escapeHtml(sourceLabel)}</span>
            </span>
          </div>
        </div>
        <div class="card-body">
          <div class="row g-3">
            <div class="col-md-4">
              <div class="cp-text-muted small text-uppercase fw-semibold mb-1">Backend Endpoint</div>
              <code class="cp-mono small">${endpoint}</code>
            </div>
            <div class="col-md-4">
              <div class="cp-text-muted small text-uppercase fw-semibold mb-1">Live API Status</div>
              <div class="fw-medium">${statusText}</div>
            </div>
            <div class="col-md-4">
              <div class="cp-text-muted small text-uppercase fw-semibold mb-1">Copilot</div>
              <button type="button" class="cp-btn cp-btn-secondary cp-btn-sm" data-cp-copilot-open>
                <i class="ti ti-sparkles text-primary" aria-hidden="true"></i>
                <span>Open AI Copilot</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  async function initAppShell(options) {
    const opts = options || {};
    const auth = global.CampusPilot.Auth;
    const api = global.CampusPilot.API;

    const session = auth ? await auth.getSession() : null;

    await Promise.all([
      loadPartial('#cp-sidebar-mount', './components/sidebar.html'),
      loadPartial('#cp-topbar-mount', './components/topbar.html'),
      loadPartial('#cp-footer-mount', './components/footer.html'),
      loadPartial('#cp-status-banner-mount', './components/status-banner.html'),
      loadPartial('#cp-copilot-mount', './components/copilot-drawer.html'),
    ]);

    restoreSidebarState();
    highlightActiveNav(opts.activePage || document.body.getAttribute('data-cp-page'));
    hydrateTopbarBreadcrumb();
    bindGlobalEvents();
    syncModeIndicators();
    hydrateDemoWorkspaceUser(session);

    const currentTheme = document.documentElement.getAttribute('data-bs-theme') === 'light' ? 'light' : 'dark';
    updateThemeToggleIcons(currentTheme);

    if (global.CampusPilot.Copilot && typeof global.CampusPilot.Copilot.init === 'function') {
      global.CampusPilot.Copilot.init();
    }

    if (api && global.CampusPilot.UI) {
      const cfg = global.CampusPilot.Config;
      if (cfg.USE_MOCKS) {
        api.getNotifications().then((notifRes) => {
          const items = notifRes.ok && notifRes.data && Array.isArray(notifRes.data.notifications)
            ? notifRes.data.notifications
            : [];
          global.CampusPilot.UI.renderNotifications(items);
        });
      } else {
        Promise.all([api.health(), api.getMe()]).then(([healthRes, meRes]) => {
          if (meRes.ok && meRes.data) {
            hydrateDemoWorkspaceUser(session, meRes.data);
          }
          const items = [];
          if (healthRes.ok && healthRes.data) {
            if (typeof healthRes.data.database === 'string' && healthRes.data.database.startsWith('error:')) {
              items.push({
                title: 'Backend Database Error',
                message: healthRes.data.database,
                read: false,
              });
            }
            if (healthRes.data.agent && healthRes.data.agent.connected === false) {
              items.push({
                title: `AI Agent: ${healthRes.data.agent.name || 'stub'}`,
                message: 'Live agent service is not yet connected on backend.',
                read: true,
              });
            }
          } else {
            items.push({
              title: 'Backend Health Check Failed',
              message: (healthRes.error && healthRes.error.message) || 'Unable to reach backend.',
              read: false,
            });
          }
          global.CampusPilot.UI.renderNotifications(items);
        });
      }
    }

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
    setSidebarCollapsed,
    setMobileDrawerOpen,
    highlightActiveNav,
    renderFoundationCard,
    renderModuleLoading,
    renderModuleError,
    renderModuleEmpty,
  });
})(window, window.jQuery);
