/**
 * Academic Notebooks, Documents & Notes Module (notebooks.html)
 *
 * Connects to confirmed backend endpoints:
 * - GET /api/documents
 * - GET /api/notes
 * - GET /api/notebooklm/status
 */
(function (global, $) {
  'use strict';

  async function loadResources() {
    const layout = global.CampusPilot.Layout;
    const api = global.CampusPilot.API;
    const utils = global.CampusPilot.Utils;
    const mount = '#cp-page-mount';

    layout.renderModuleLoading(mount, 'Loading documents and revision notes');

    const [docsRes, notesRes, nlmRes] = await Promise.all([
      api.listDocuments(),
      api.listNotes(),
      api.getNotebookLmStatus(),
    ]);

    const nlmStatus = nlmRes.ok && nlmRes.data
      ? `${nlmRes.data.status || 'unknown'}: ${nlmRes.data.reason || ''}`
      : 'Unavailable';

    if (!docsRes.ok && !notesRes.ok) {
      layout.renderModuleError(mount, {
        title: 'Unable to Load Lecture Resources & Notes',
        endpoint: 'GET /api/documents & GET /api/notes',
        code: (docsRes.error && docsRes.error.code) || 'ERROR',
        message: (docsRes.error && docsRes.error.message) || 'Backend database unavailable.',
      });

      const container = document.querySelector(mount);
      if (container) {
        const nlmBox = document.createElement('div');
        nlmBox.className = 'card cp-card cp-card-body mt-4';
        nlmBox.innerHTML = `
          <div class="d-flex justify-content-between align-items-center mb-1">
            <span class="fw-semibold small">NotebookLM Integration (<code class="cp-mono">GET /api/notebooklm/status</code>)</span>
            <span class="cp-status-pill cp-status-pill--muted">${utils.escapeHtml((nlmRes.data && nlmRes.data.status) || 'unknown')}</span>
          </div>
          <div class="small cp-text-secondary">${utils.escapeHtml(nlmStatus)}</div>
        `;
        container.appendChild(nlmBox);
      }
      return;
    }

    const docs = docsRes.ok && Array.isArray(docsRes.data) ? docsRes.data : [];
    const notes = notesRes.ok && Array.isArray(notesRes.data) ? notesRes.data : [];

    document.querySelector(mount).innerHTML = `
      <div class="cp-bento-grid cp-fade-in">
        <div class="cp-bento-6 card cp-card cp-card-body">
          <h3 class="h4 mb-3">Lecture Resources (<code class="cp-mono small">/api/documents</code>)</h3>
          <div class="cp-list-stack">
            ${docs.length ? docs.map((d) => `
              <div class="cp-citation-card">
                <div class="fw-semibold small">${utils.escapeHtml(d.title || d.filename || d.id)}</div>
                <div class="small cp-text-muted">${utils.escapeHtml(d.status || 'indexed')}</div>
              </div>
            `).join('') : '<div class="small cp-text-secondary">No documents uploaded yet.</div>'}
          </div>
        </div>
        <div class="cp-bento-6 card cp-card cp-card-body">
          <h3 class="h4 mb-3">Revision Notes (<code class="cp-mono small">/api/notes</code>)</h3>
          <div class="cp-list-stack">
            ${notes.length ? notes.map((n) => `
              <div class="cp-citation-card">
                <div class="fw-semibold small">${utils.escapeHtml(n.topic || n.title || n.id)}</div>
                <div class="small cp-text-secondary">${utils.escapeHtml(n.summary || n.content || '')}</div>
              </div>
            `).join('') : '<div class="small cp-text-secondary">No revision notes generated yet.</div>'}
          </div>
        </div>
        <div class="cp-bento-12 card cp-card cp-card-body">
          <div class="d-flex justify-content-between align-items-center">
            <span class="fw-semibold small">NotebookLM Enterprise Status (<code class="cp-mono">GET /api/notebooklm/status</code>)</span>
            <span class="cp-status-pill cp-status-pill--muted">${utils.escapeHtml((nlmRes.data && nlmRes.data.status) || 'unknown')}</span>
          </div>
          <div class="small cp-text-secondary mt-1">${utils.escapeHtml(nlmStatus)}</div>
        </div>
      </div>
    `;
  }

  $(async function () {
    const layout = global.CampusPilot.Layout;
    await layout.initAppShell({ activePage: 'notebooks' });

    $(document).off('click.cpNotesRetry').on('click.cpNotesRetry', '[data-cp-module-retry]', loadResources);
    await loadResources();
  });
})(window, window.jQuery);
