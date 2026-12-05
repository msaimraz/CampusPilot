/**
 * Knowledge Map Module (knowledge-map.html)
 */
(function (global, $) {
  'use strict';

  $(async function () {
    const layout = global.CampusPilot.Layout;
    const api = global.CampusPilot.API;

    const session = await layout.initAppShell({ activePage: 'knowledge-map' });
    if (!session) return;

    const response = await api.getKnowledgeMap();
    const cytoReady = typeof global.cytoscape === 'function';

    layout.renderFoundationCard('#cp-page-mount', {
      title: 'Interactive Knowledge Map Shell',
      summary: 'Graph of cross-course concepts, prerequisites, and mastery links powered by Cytoscape.js.',
      endpoint: 'GET /api/v1/knowledge-map/graph',
      isSynthetic: response.meta && response.meta.synthetic,
      statusText: response.ok
        ? `Mock graph loaded (Cytoscape.js ready: ${cytoReady})`
        : 'Unable to fetch knowledge map graph',
    });
  });
})(window, window.jQuery);

