/**
 * Learning Gaps & Diagnostics Module (learning.html)
 */
(function (global, $) {
  'use strict';

  $(async function () {
    const layout = global.CampusPilot.Layout;
    const api = global.CampusPilot.API;

    const session = await layout.initAppShell({ activePage: 'learning' });
    if (!session) return;

    const response = await api.getLearningDiagnostics();
    const chartReady = Boolean(global.Chart);

    layout.renderFoundationCard('#cp-page-mount', {
      title: 'Learning Gaps & Mastery Shell',
      summary: 'Identifies conceptual weak spots, retention decay, and targeted practice queues.',
      endpoint: 'GET /api/v1/learning/diagnostics',
      isSynthetic: response.meta && response.meta.synthetic,
      statusText: response.ok
        ? `Mock diagnostics loaded (Chart.js ready: ${chartReady})`
        : 'Unable to fetch learning diagnostics',
    });
  });
})(window, window.jQuery);

