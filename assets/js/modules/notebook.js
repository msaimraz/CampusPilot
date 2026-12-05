(function (global, $) {
  'use strict';
  $(async function () {
    const layout = global.CampusPilot.Layout;
    const api = global.CampusPilot.API;
    const utils = global.CampusPilot.Utils;
    await layout.initAppShell({ activePage: 'notebooks' });
    const notebookId = utils.getQueryParam('id') || 'nb-demo-001';
    const response = await api.getNotebookDetail(notebookId);
    layout.renderFoundationCard('#cp-page-mount', {
      title: 'Notebook Detail',
      summary: 'Source-grounded study workspace.',
      endpoint: 'Not in /openapi.json',
      isSynthetic: response.meta && response.meta.synthetic,
      isError: !response.ok,
      statusText: response.ok ? `Notebook "${notebookId}" loaded` : (response.error && response.error.message) || 'Not implemented on backend',
    });
  });
})(window, window.jQuery);
