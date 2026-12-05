(function (global, $) {
  'use strict';
  $(async function () {
    const layout = global.CampusPilot.Layout;
    const api = global.CampusPilot.API;
    await layout.initAppShell({ activePage: 'settings' });
    const response = await api.getSettings();
    layout.renderFoundationCard('#cp-page-mount', {
      title: 'Workspace Settings',
      summary: 'Theme and public demo workspace preferences.',
      endpoint: 'Not in /openapi.json',
      isSynthetic: response.meta && response.meta.synthetic,
      isError: !response.ok,
      statusText: response.ok ? 'Settings loaded' : (response.error && response.error.message) || 'Not implemented on backend',
    });
  });
})(window, window.jQuery);
