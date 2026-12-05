/**
 * Deadline Radar Module (radar.html)
 */
(function (global, $) {
  'use strict';

  $(async function () {
    const layout = global.CampusPilot.Layout;
    const api = global.CampusPilot.API;

    const session = await layout.initAppShell({ activePage: 'radar' });
    if (!session) return;

    const response = await api.getRadarConflicts();
    const count = response.ok && response.data && Array.isArray(response.data.conflicts)
      ? response.data.conflicts.length
      : 0;

    layout.renderFoundationCard('#cp-page-mount', {
      title: 'Deadline Conflict Radar Shell',
      summary: 'Detects overlapping exams, lab submissions, and workload bottlenecks across courses.',
      endpoint: 'GET /api/v1/radar/conflicts',
      isSynthetic: response.meta && response.meta.synthetic,
      statusText: response.ok
        ? `Loaded ${count} synthetic conflict alert(s)`
        : 'Unable to fetch deadline radar data',
    });
  });
})(window, window.jQuery);

