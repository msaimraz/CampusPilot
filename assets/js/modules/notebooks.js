/**
 * Academic Notebooks, Documents & Notes Module (notebooks.html)
 *
 * Connects to confirmed backend endpoints:
 * - GET /api/documents
 * - GET /api/notes
 * - POST /api/notes
 * - GET /api/courses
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

    const [docsRes, notesRes, nlmRes, coursesRes] = await Promise.all([
      api.listDocuments(),
      api.listNotes(),
      api.getNotebookLmStatus(),
      api.getCourses(false),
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
    const coursesRaw = coursesRes.ok && coursesRes.data ? coursesRes.data : [];
    const courses = Array.isArray(coursesRaw) ? coursesRaw : (Array.isArray(coursesRaw.courses) ? coursesRaw.courses : []);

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
          <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
            <h3 class="h4 mb-0">Revision Notes (<code class="cp-mono small">/api/notes</code>)</h3>
            <button type="button" class="cp-btn cp-btn-secondary cp-btn-sm" data-cp-ask-notes-copilot="true">
              <i class="ti ti-sparkles"></i> Ask Copilot about Notes
            </button>
          </div>
          <form id="cp-note-form" class="row g-2 align-items-end mb-3">
            <div class="col-sm-5">
              <label for="cp-note-course" class="form-label small cp-text-secondary mb-1">Course</label>
              <select id="cp-note-course" class="form-select cp-input">
                ${courses.length ? courses.map((c) => {
                  const id = c.course_id || c.id || '';
                  const label = `${c.course_code || c.code || ''} — ${c.course_title || c.title || ''}`.trim();
                  return `<option value="${utils.escapeHtml(id)}">${utils.escapeHtml(label)}</option>`;
                }).join('') : '<option value="">No enrolled courses</option>'}
              </select>
            </div>
            <div class="col-sm-5">
              <label for="cp-note-topic" class="form-label small cp-text-secondary mb-1">Topic (2–200 chars)</label>
              <input id="cp-note-topic" type="text" class="form-control cp-input" minlength="2" maxlength="200" placeholder="e.g. Binary Search Trees" required>
            </div>
            <div class="col-sm-2 d-grid">
              <button type="submit" id="cp-note-submit" class="cp-btn cp-btn-primary">
                Generate
              </button>
            </div>
          </form>
          <div id="cp-note-status" class="mb-3"></div>
          <div id="cp-notes-list" class="cp-list-stack">
            ${renderNotesHtml(notes)}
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

  function renderNotesHtml(notes) {
    const utils = global.CampusPilot.Utils;
    if (!notes.length) {
      return '<div class="small cp-text-secondary">No revision notes generated yet.</div>';
    }
    return notes.map((n) => {
      const body = n.summary || n.content || n.notes || '';
      const createdAt = n.created_at ? utils.formatDateShort(n.created_at) : '';
      return `
        <div class="cp-citation-card">
          <div class="d-flex justify-content-between align-items-center gap-2">
            <span class="fw-semibold small">${utils.escapeHtml(n.topic || n.title || n.id || 'Revision Note')}</span>
            ${createdAt ? `<span class="cp-mono small cp-text-muted">${utils.escapeHtml(createdAt)}</span>` : ''}
          </div>
          ${body ? `<div class="small cp-text-secondary mt-1" style="white-space: pre-wrap;">${utils.escapeHtml(typeof body === 'string' ? body : JSON.stringify(body))}</div>` : ''}
        </div>
      `;
    }).join('');
  }

  async function generateRevisionNote() {
    const api = global.CampusPilot.API;
    const utils = global.CampusPilot.Utils;
    const ui = global.CampusPilot.UI;
    const courseId = (document.getElementById('cp-note-course')?.value || '').trim();
    const topic = (document.getElementById('cp-note-topic')?.value || '').trim();
    const statusEl = document.getElementById('cp-note-status');
    const submitBtn = document.getElementById('cp-note-submit');
    if (!statusEl) return;

    if (!courseId) {
      statusEl.innerHTML = '<div class="small text-warning">Select an enrolled course first.</div>';
      return;
    }
    if (topic.length < 2) {
      statusEl.innerHTML = '<div class="small text-warning">Topic must be at least 2 characters.</div>';
      return;
    }

    if (submitBtn) submitBtn.disabled = true;
    statusEl.innerHTML = `
      <div class="cp-indeterminate-track mb-1" role="progressbar" aria-label="Generating revision notes">
        <div class="cp-indeterminate-bar"></div>
      </div>
      <div class="small cp-text-secondary">Calling POST /api/notes on backend AI service...</div>
    `;

    const res = await api.createNotes({ course_id: courseId, topic });
    if (submitBtn) submitBtn.disabled = false;

    if (!res.ok) {
      statusEl.innerHTML = `
        <div class="cp-error-banner">
          <div class="fw-semibold text-danger small">Could not generate revision note (${utils.escapeHtml(String((res.meta && res.meta.status) || 'error'))})</div>
          <div class="small cp-text-secondary mt-1">${utils.escapeHtml((res.error && res.error.message) || 'Backend returned an error.')}</div>
        </div>
      `;
      return;
    }

    const payload = res.data || {};
    if (payload.saved === false || payload.found === false) {
      statusEl.innerHTML = `
        <div class="cp-alert-card cp-alert-card--warning">
          <i class="ti ti-info-circle cp-alert-card-icon" aria-hidden="true"></i>
          <div class="small">${utils.escapeHtml(payload.message || 'No matching uploaded lecture files cover this topic yet.')}</div>
        </div>
      `;
      return;
    }

    statusEl.innerHTML = '<div class="small text-success">Revision note saved via POST /api/notes.</div>';
    if (ui && ui.toast) ui.toast('Revision note generated.', 'success');

    const refreshed = await api.listNotes();
    const listEl = document.getElementById('cp-notes-list');
    if (listEl) {
      const notes = refreshed.ok && Array.isArray(refreshed.data)
        ? refreshed.data
        : (res.data ? [res.data] : []);
      listEl.innerHTML = renderNotesHtml(notes);
    }
  }

  $(async function () {
    const layout = global.CampusPilot.Layout;
    await layout.initAppShell({ activePage: 'notebooks' });

    $(document).off('click.cpNotesRetry').on('click.cpNotesRetry', '[data-cp-module-retry]', loadResources);
    $(document).off('submit.cpNoteForm').on('submit.cpNoteForm', '#cp-note-form', function (e) {
      e.preventDefault();
      generateRevisionNote();
    });
    $(document).off('click.cpAskNotesCopilot').on('click.cpAskNotesCopilot', '[data-cp-ask-notes-copilot]', function () {
      const courseId = (document.getElementById('cp-note-course')?.value || '').trim();
      const topic = (document.getElementById('cp-note-topic')?.value || '').trim();
      if (global.CampusPilot.Copilot && typeof global.CampusPilot.Copilot.open === 'function') {
        global.CampusPilot.Copilot.open({
          kind: 'notes',
          courseId,
          prompt: topic ? `Create structured revision notes on: ${topic}` : 'Help me review key concepts from my lecture notes.',
        });
      }
    });
    await loadResources();
  });
})(window, window.jQuery);
