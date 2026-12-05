/**
 * Single Notebook / Document Detail Module (notebook.html)
 *
 * Connects to GET /api/documents/{doc_id} when ?doc_id=... is provided,
 * otherwise inspects GET /api/notebooklm/status and prompts for a document ID.
 */
(function (global, $) {
  'use strict';

  async function loadDetail() {
    const layout = global.CampusPilot.Layout;
    const api = global.CampusPilot.API;
    const utils = global.CampusPilot.Utils;
    const mount = '#cp-page-mount';

    const docId = utils.getQueryParam('doc_id');
    if (!docId) {
      const nlmRes = await api.getNotebookLmStatus();
      layout.renderFoundationCard(mount, {
        title: 'Document & Notebook Viewer',
        summary: 'Pass ?doc_id=<uuid> to inspect GET /api/documents/{doc_id}, or select a document from Academic Notebooks.',
        endpoint: 'GET /api/documents/{doc_id}',
        isError: false,
        statusText: nlmRes.ok && nlmRes.data ? `NotebookLM: ${nlmRes.data.status}` : 'Ready for document selection',
      });
      return;
    }

    layout.renderModuleLoading(mount, 'Loading document');
    const res = await api.getDocument(docId);
    if (!res.ok) {
      layout.renderModuleError(mount, {
        title: 'Unable to Load Document',
        endpoint: `GET /api/documents/${docId}`,
        code: res.error && res.error.code,
        message: res.error && res.error.message,
      });
      return;
    }

    const doc = res.data || {};
    document.querySelector(mount).innerHTML = `
      <div class="card cp-card cp-card-body cp-fade-in">
        <h3 class="h3 mb-2">${utils.escapeHtml(doc.title || doc.filename || docId)}</h3>
        <div class="small cp-text-secondary">${utils.escapeHtml(doc.summary || doc.status || 'Loaded from /api/documents/{doc_id}.')}</div>
      </div>
    `;
  }

  $(async function () {
    const layout = global.CampusPilot.Layout;
    await layout.initAppShell({ activePage: 'notebooks' });
    $(document).off('click.cpDocRetry').on('click.cpDocRetry', '[data-cp-module-retry]', loadDetail);
    await loadDetail();
  });
})(window, window.jQuery);
