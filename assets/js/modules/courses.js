/**
 * Courses Page Module (courses.html)
 */
(function (global, $) {
  'use strict';

  $(async function () {
    const layout = global.CampusPilot.Layout;
    const api = global.CampusPilot.API;

    const session = await layout.initAppShell({ activePage: 'courses' });
    if (!session) return;

    const response = await api.getCourses();
    const count = response.ok && response.data && Array.isArray(response.data.courses)
      ? response.data.courses.length
      : 0;

    layout.renderFoundationCard('#cp-page-mount', {
      title: 'Courses Workspace Shell',
      summary: 'Manage enrolled university courses, syllabi, and weighted assessment structures.',
      endpoint: 'GET /api/v1/courses',
      isSynthetic: response.meta && response.meta.synthetic,
      statusText: response.ok
        ? `Loaded ${count} synthetic course records`
        : 'Unable to fetch courses',
    });
  });
})(window, window.jQuery);

