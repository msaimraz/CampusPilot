(function (global, $) {
  'use strict';
  $(async function () {
    const layout = global.CampusPilot.Layout;
    const api = global.CampusPilot.API;
    await layout.initAppShell({ activePage: 'courses' });
    const response = await api.getCourses();
    const count = response.ok && Array.isArray(response.data) ? response.data.length : (response.data && Array.isArray(response.data.courses) ? response.data.courses.length : 0);
    layout.renderFoundationCard('#cp-page-mount', {
      title: 'My Courses',
      summary: 'Enrolled courses and syllabus overview.',
      endpoint: 'GET /api/courses',
      isSynthetic: response.meta && response.meta.synthetic,
      isError: !response.ok,
      statusText: response.ok ? `Loaded ${count} course(s)` : (response.error && response.error.message) || 'Backend unavailable',
    });
  });
})(window, window.jQuery);
