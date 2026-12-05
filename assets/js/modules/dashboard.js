/**
 * Dashboard Command Center Module (dashboard.html)
 */
(function (global, $) {
  'use strict';

  $(async function () {
    const layout = global.CampusPilot.Layout;
    const api = global.CampusPilot.API;

    const session = await layout.initAppShell({ activePage: 'dashboard' });
    if (!session) return;

    const response = await api.getDashboardSummary();
    const count = response.ok && response.data ? response.data.summaryCards.length : 0;

    layout.renderFoundationCard('#cp-page-mount', {
      title: 'Academic Command Center Shell',
      summary: 'Unified overview for active courses, upcoming deadlines, and study readiness.',
      endpoint: 'GET /api/v1/dashboard/summary',
      isSynthetic: response.meta && response.meta.synthetic,
      statusText: response.ok
        ? `Loaded ${count} synthetic KPI placeholders (Chart.js ready: ${Boolean(global.Chart)})`
        : 'Unable to fetch dashboard summary',
    });
  });
})(window, window.jQuery);

