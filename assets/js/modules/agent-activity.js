/**
 * AI Agent Activity & Audit Log Module (agent-activity.html)
 */
(function (global, $) {
  'use strict';

  $(async function () {
    const layout = global.CampusPilot.Layout;
    const api = global.CampusPilot.API;

    const session = await layout.initAppShell({ activePage: 'agent-activity' });
    if (!session) return;

    const response = await api.getAgentActivity();
    const events = response.ok && response.data && Array.isArray(response.data.events)
      ? response.data.events.length
      : 0;

    layout.renderFoundationCard('#cp-page-mount', {
      title: 'Agent Activity Transparency Shell',
      summary: 'Read-only audit log of controlled backend agent runs and accessed academic scopes.',
      endpoint: 'GET /api/v1/agents/activity',
      isSynthetic: response.meta && response.meta.synthetic,
      statusText: response.ok
        ? `Loaded ${events} synthetic agent audit entries`
        : 'Unable to fetch agent activity',
    });
  });
})(window, window.jQuery);

