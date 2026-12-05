(function (global, $) {
  'use strict';
  $(async function () {
    const layout = global.CampusPilot.Layout;
    const api = global.CampusPilot.API;
    await layout.initAppShell({ activePage: 'notebooks' });
    const response = await api.listNotes();
    layout.renderFoundationCard('#cp-page-mount', {
      title: 'Academic Notebooks & Revision Notes',
      summary: 'Document uploads (/api/documents) and revision notes (/api/notes).',
      endpoint: 'GET /api/notes',
      isSynthetic: response.meta && response.meta.synthetic,
      isError: !response.ok,
      statusText: response.ok ? 'Notes loaded' : (response.error && response.error.message) || 'Backend unavailable',
    });
  });
})(window, window.jQuery);
