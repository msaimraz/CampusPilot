(function (global, $) {
  'use strict';
  $(async function () {
    const layout = global.CampusPilot.Layout;
    const api = global.CampusPilot.API;
    await layout.initAppShell({ activePage: 'planner' });
    const response = await api.getCurrentStudyPlan();
    layout.renderFoundationCard('#cp-page-mount', {
      title: 'Smart Planner',
      summary: 'Adaptive study plan blocks backed by /api/study-plans/current.',
      endpoint: 'GET /api/study-plans/current',
      isSynthetic: response.meta && response.meta.synthetic,
      isError: !response.ok,
      statusText: response.ok ? 'Active study plan retrieved' : (response.error && response.error.message) || 'Backend unavailable',
    });
  });
})(window, window.jQuery);
