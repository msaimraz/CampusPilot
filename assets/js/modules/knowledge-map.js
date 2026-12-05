(function (global, $) {
  'use strict';
  $(async function () {
    const layout = global.CampusPilot.Layout;
    const api = global.CampusPilot.API;
    await layout.initAppShell({ activePage: 'knowledge-map' });
    const response = await api.getKnowledgeMap();
    layout.renderFoundationCard('#cp-page-mount', {
      title: 'Knowledge Map',
      summary: 'Concept relationship graph powered by Cytoscape.js.',
      endpoint: 'Not in /openapi.json',
      isSynthetic: response.meta && response.meta.synthetic,
      isError: !response.ok,
      statusText: response.ok ? 'Graph loaded' : (response.error && response.error.message) || 'Not implemented on backend',
    });
  });
})(window, window.jQuery);
