(function (global, $) {
  'use strict';
  $(async function () {
    const layout = global.CampusPilot.Layout;
    const api = global.CampusPilot.API;
    await layout.initAppShell({ activePage: 'agent-activity' });
    const response = await api.getAgentActivity();
    layout.renderFoundationCard('#cp-page-mount', {
      title: 'Agent Activity',
      summary: 'Audit visibility for backend AI agent executions.',
      endpoint: 'Not in /openapi.json',
      isSynthetic: response.meta && response.meta.synthetic,
      isError: !response.ok,
      statusText: response.ok ? 'Activity loaded' : (response.error && response.error.message) || 'Not implemented on backend',
    });
  });
})(window, window.jQuery);
