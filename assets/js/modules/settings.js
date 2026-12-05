/**
 * Settings & Preferences Module (settings.html)
 */
(function (global, $) {
  'use strict';

  $(async function () {
    const layout = global.CampusPilot.Layout;
    const api = global.CampusPilot.API;

    const session = await layout.initAppShell({ activePage: 'settings' });
    if (!session) return;

    const response = await api.getSettings();

    layout.renderFoundationCard('#cp-page-mount', {
      title: 'Workspace Settings Shell',
      summary: 'Notification cadence, study intensity preferences, and appearance settings.',
      endpoint: 'GET /api/v1/settings/preferences',
      isSynthetic: response.meta && response.meta.synthetic,
      statusText: response.ok
        ? 'Loaded synthetic user preferences'
        : 'Unable to fetch user preferences',
    });
  });
})(window, window.jQuery);

