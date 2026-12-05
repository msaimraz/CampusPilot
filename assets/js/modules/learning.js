(function (global, $) {
  'use strict';
  $(async function () {
    const layout = global.CampusPilot.Layout;
    const api = global.CampusPilot.API;
    await layout.initAppShell({ activePage: 'learning' });
    const response = await api.getLearningDiagnostics();
    layout.renderFoundationCard('#cp-page-mount', {
      title: 'Learning Hub',
      summary: 'Diagnostic gap tracking and targeted study practice.',
      endpoint: 'Not in /openapi.json',
      isSynthetic: response.meta && response.meta.synthetic,
      isError: !response.ok,
      statusText: response.ok ? 'Diagnostics loaded' : (response.error && response.error.message) || 'Not implemented on backend',
    });
  });
})(window, window.jQuery);
