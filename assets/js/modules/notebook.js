/**
 * Single Notebook Workspace Module (notebook.html)
 */
(function (global, $) {
  'use strict';

  $(async function () {
    const layout = global.CampusPilot.Layout;
    const api = global.CampusPilot.API;
    const utils = global.CampusPilot.Utils;

    const session = await layout.initAppShell({ activePage: 'notebooks' });
    if (!session) return;

    const notebookId = utils.getQueryParam('id') || 'nb-demo-001';
    const response = await api.getNotebookDetail(notebookId);

    layout.renderFoundationCard('#cp-page-mount', {
      title: 'Notebook Detail Workspace Shell',
      summary: 'Document viewer, grounded source citations, and sanitized study Q&A pane.',
      endpoint: 'GET /api/v1/notebooks/detail',
      isSynthetic: response.meta && response.meta.synthetic,
      statusText: response.ok && response.data
        ? `Resolved stub for notebook "${response.data.id}"`
        : 'Unable to fetch notebook detail',
    });
  });
})(window, window.jQuery);

