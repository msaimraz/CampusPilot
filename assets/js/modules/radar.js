(function (global, $) {
  'use strict';
  $(async function () {
    const layout = global.CampusPilot.Layout;
    const api = global.CampusPilot.API;
    await layout.initAppShell({ activePage: 'radar' });
    const response = await api.listDeadlines();
    const count = response.ok && Array.isArray(response.data) ? response.data.length : 0;
    layout.renderFoundationCard('#cp-page-mount', {
      title: 'Academic Radar',
      summary: 'Deadline tracking via confirmed /api/deadlines endpoint (conflict detector endpoint not yet exposed).',
      endpoint: 'GET /api/deadlines',
      isSynthetic: response.meta && response.meta.synthetic,
      isError: !response.ok,
      statusText: response.ok ? `Loaded ${count} deadline(s)` : (response.error && response.error.message) || 'Backend unavailable',
    });
  });
})(window, window.jQuery);
