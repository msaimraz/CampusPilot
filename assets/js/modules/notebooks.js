/**
 * Notebooks Index Module (notebooks.html)
 */
(function (global, $) {
  'use strict';

  $(async function () {
    const layout = global.CampusPilot.Layout;
    const api = global.CampusPilot.API;

    const session = await layout.initAppShell({ activePage: 'notebooks' });
    if (!session) return;

    const response = await api.getNotebooks();
    const count = response.ok && response.data && Array.isArray(response.data.notebooks)
      ? response.data.notebooks.length
      : 0;

    layout.renderFoundationCard('#cp-page-mount', {
      title: 'Academic Notebooks Shell',
      summary: 'Source-grounded lecture notes, concept syntheses, and citation-backed study notebooks.',
      endpoint: 'GET /api/v1/notebooks',
      isSynthetic: response.meta && response.meta.synthetic,
      statusText: response.ok
        ? `Loaded ${count} synthetic notebook stubs`
        : 'Unable to fetch notebooks',
    });
  });
})(window, window.jQuery);

