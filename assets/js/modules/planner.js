/**
 * Adaptive Study Planner Module (planner.html)
 */
(function (global, $) {
  'use strict';

  $(async function () {
    const layout = global.CampusPilot.Layout;
    const api = global.CampusPilot.API;

    const session = await layout.initAppShell({ activePage: 'planner' });
    if (!session) return;

    const response = await api.getPlannerSchedule();
    const fcReady = Boolean(global.FullCalendar && global.FullCalendar.Calendar);

    layout.renderFoundationCard('#cp-page-mount', {
      title: 'Adaptive Study Planner Shell',
      summary: 'Time-blocked study schedule integrating FullCalendar and backend plan adjustments.',
      endpoint: 'GET /api/v1/planner/schedule',
      isSynthetic: response.meta && response.meta.synthetic,
      statusText: response.ok
        ? `Mock schedule loaded (FullCalendar ready: ${fcReady})`
        : 'Unable to fetch planner schedule',
    });
  });
})(window, window.jQuery);

