(function (global, $) {
  'use strict';
  $(async function () {
    const layout = global.CampusPilot.Layout;
    const api = global.CampusPilot.API;
    await layout.initAppShell({ activePage: 'privacy' });
    const response = await api.getPrivacyControls();
    layout.renderFoundationCard('#cp-page-mount', {
      title: 'Privacy Shield',
      summary: 'Architectural separation between frontend, FastAPI backend, database, and AI services.',
      endpoint: 'Not in /openapi.json',
      isSynthetic: response.meta && response.meta.synthetic,
      isError: !response.ok,
      statusText: response.ok ? 'Privacy controls loaded' : (response.error && response.error.message) || 'Not implemented on backend',
    });
  });
})(window, window.jQuery);
