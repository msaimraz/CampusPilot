/**
 * Agent Activity & Backend Telemetry Module (agent-activity.html)
 *
 * Connects exclusively to confirmed live backend endpoints:
 * - GET /api/health (database, storage, embeddings, agent, notebooklm, lms)
 * - GET /api/conversations (persisted AI assistant threads)
 * - GET /api/conversations/{conv_id} (message history & citations)
 *
 * Never fabricates agent telemetry, execution traces, or progress percentages.
 */
(function (global, $) {
  'use strict';

  function statusBadgeClass(isConnected) {
    return isConnected ? 'cp-status-pill--success' : 'cp-status-pill--warning';
  }

  async function loadAgentActivity() {
    const layout = global.CampusPilot.Layout;
    const api = global.CampusPilot.API;
    const utils = global.CampusPilot.Utils;
    const mount = '#cp-page-mount';

    layout.renderModuleLoading(mount, 'Loading AI service telemetry and conversation logs');

    const [healthRes, convRes] = await Promise.all([
      api.health(),
      api.listConversations(),
    ]);

    if (!healthRes.ok && !convRes.ok) {
      layout.renderModuleError(mount, {
        title: 'Unable to Load Agent Status & Conversations',
        endpoint: 'GET /api/health & GET /api/conversations',
        code: (healthRes.error && healthRes.error.code) || 'ERROR',
        message: (healthRes.error && healthRes.error.message) || 'Backend service unavailable.',
      });
      return;
    }

    const h = healthRes.ok && healthRes.data ? healthRes.data : {};
    const agent = h.agent || {};
    const nlm = h.notebooklm || {};
    const lms = h.lms || {};
    const conversations = convRes.ok && Array.isArray(convRes.data) ? convRes.data : [];

    document.querySelector(mount).innerHTML = `
      <div class="d-flex flex-column gap-4 cp-fade-in">
        <div class="cp-bento-grid">
          <div class="cp-bento-4 card cp-card cp-card-body">
            <div class="d-flex justify-content-between align-items-center mb-2">
              <span class="cp-text-secondary small">AI Agent (<code class="cp-mono">/api/health</code>)</span>
              <span class="cp-status-pill ${statusBadgeClass(Boolean(agent.connected))}">
                ${utils.escapeHtml(agent.connected ? 'connected' : 'not connected')}
              </span>
            </div>
            <div class="h4 mb-1">${utils.escapeHtml(agent.name || 'unknown')}</div>
            <div class="small cp-text-muted">Embeddings: ${utils.escapeHtml(h.embeddings || 'unknown')}</div>
          </div>

          <div class="cp-bento-4 card cp-card cp-card-body">
            <div class="d-flex justify-content-between align-items-center mb-2">
              <span class="cp-text-secondary small">NotebookLM Service</span>
              <span class="cp-status-pill ${statusBadgeClass(nlm.status === 'ready' || nlm.status === 'connected')}">
                ${utils.escapeHtml(nlm.status || 'unknown')}
              </span>
            </div>
            <div class="h4 mb-1">${utils.escapeHtml(h.storage_mode || 'backend')}</div>
            <div class="small cp-text-muted">${utils.escapeHtml(nlm.reason || 'Reported by GET /api/health')}</div>
          </div>

          <div class="cp-bento-4 card cp-card cp-card-body">
            <div class="d-flex justify-content-between align-items-center mb-2">
              <span class="cp-text-secondary small">Database &amp; LMS</span>
              <span class="cp-status-pill ${statusBadgeClass(h.database === 'ok')}">
                ${utils.escapeHtml(h.database || 'unknown')}
              </span>
            </div>
            <div class="h4 mb-1">${utils.escapeHtml(lms.connector || 'lms')}</div>
            <div class="small cp-text-muted">${utils.escapeHtml(lms.label || 'Backend connector status')}</div>
          </div>
        </div>

        <div class="card cp-card cp-card-body">
          <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
            <div>
              <h3 class="h4 mb-1">Recorded Assistant Conversations (<code class="cp-mono small">GET /api/conversations</code>)</h3>
              <p class="small cp-text-secondary mb-0">
                Real conversation threads stored by the backend agent layer. Fine-grained step/tool-execution trace streams are not exposed in <code class="cp-mono">/openapi.json</code>.
              </p>
            </div>
            <button type="button" class="cp-btn cp-btn-secondary cp-btn-sm" id="cp-activity-refresh">
              <i class="ti ti-refresh"></i> Refresh
            </button>
          </div>

          <div class="row g-3">
            <div class="col-lg-5">
              <div class="cp-list-stack">
                ${conversations.length ? conversations.map((c) => `
                  <button type="button" class="cp-citation-card text-start w-100" data-cp-conv-inspect="${utils.escapeHtml(c.id)}">
                    <div class="d-flex justify-content-between align-items-center gap-2">
                      <span class="fw-semibold small text-truncate">${utils.escapeHtml(c.title || 'Assistant conversation')}</span>
                      <span class="cp-status-pill cp-status-pill--primary">${utils.escapeHtml(c.kind || 'general')}</span>
                    </div>
                    <div class="small cp-text-muted mt-1">
                      ${c.course_code ? utils.escapeHtml(c.course_code) + ' &middot; ' : ''}${c.updated_at ? utils.escapeHtml(utils.formatDateShort(c.updated_at)) : ''}
                    </div>
                  </button>
                `).join('') : '<div class="small cp-text-secondary">No assistant conversations recorded yet.</div>'}
              </div>
            </div>
            <div class="col-lg-7">
              <div id="cp-conv-transcript" class="cp-card cp-card-body" style="background: rgba(15, 23, 42, 0.45);">
                <div class="small cp-text-secondary">Select a conversation on the left to inspect its persisted messages and citations via <code class="cp-mono">GET /api/conversations/{conv_id}</code>.</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  async function inspectConversation(convId) {
    const api = global.CampusPilot.API;
    const utils = global.CampusPilot.Utils;
    const panel = document.getElementById('cp-conv-transcript');
    if (!panel || !convId) return;

    panel.innerHTML = `
      <div class="cp-indeterminate-track mb-2" role="progressbar" aria-label="Loading conversation transcript">
        <div class="cp-indeterminate-bar"></div>
      </div>
      <div class="small cp-text-secondary">Fetching conversation ${utils.escapeHtml(convId)}...</div>
    `;

    const res = await api.getConversation(convId);
    if (!res.ok || !res.data) {
      panel.innerHTML = `<div class="small text-danger">Failed to load conversation: ${utils.escapeHtml((res.error && res.error.message) || 'Unknown error')}</div>`;
      return;
    }

    const d = res.data;
    const messages = Array.isArray(d.messages) ? d.messages : [];
    panel.innerHTML = `
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
          <div class="fw-semibold">${utils.escapeHtml(d.title || 'Conversation Transcript')}</div>
          <div class="small cp-text-muted">Mode: ${utils.escapeHtml(d.kind || 'general')} &middot; Messages: ${messages.length}</div>
        </div>
        <button type="button" class="cp-btn cp-btn-secondary cp-btn-sm" data-cp-open-in-copilot="${utils.escapeHtml(d.kind || 'general')}" data-cp-course-id="${utils.escapeHtml(d.course_id || '')}" data-cp-conv-id="${utils.escapeHtml(d.id || convId)}">
          <i class="ti ti-sparkles"></i> Open in Copilot
        </button>
      </div>
      <div class="cp-list-stack">
        ${messages.length ? messages.map((m) => {
          const cites = Array.isArray(m.citations) ? m.citations : [];
          return `
            <div class="cp-citation-card">
              <div class="d-flex justify-content-between align-items-center mb-1">
                <span class="cp-status-pill ${m.role === 'user' ? 'cp-status-pill--info' : 'cp-status-pill--primary'}">${utils.escapeHtml(m.role || 'assistant')}</span>
                <span class="cp-mono small cp-text-muted">${m.created_at ? utils.escapeHtml(utils.formatDateShort(m.created_at)) : ''}</span>
              </div>
              <div class="small" style="white-space: pre-wrap;">${utils.escapeHtml(m.content || '')}</div>
              ${cites.length ? `<div class="small cp-text-muted mt-1">Citations: ${cites.length}</div>` : ''}
            </div>
          `;
        }).join('') : '<div class="small cp-text-secondary">No messages in this conversation.</div>'}
      </div>
    `;
  }

  $(async function () {
    const layout = global.CampusPilot.Layout;
    await layout.initAppShell({ activePage: 'agent-activity' });

    $(document).off('click.cpActivityRetry').on('click.cpActivityRetry', '[data-cp-module-retry], #cp-activity-refresh', loadAgentActivity);
    $(document).off('click.cpConvInspect').on('click.cpConvInspect', '[data-cp-conv-inspect]', function () {
      inspectConversation($(this).attr('data-cp-conv-inspect'));
    });
    $(document).off('click.cpOpenConvCopilot').on('click.cpOpenConvCopilot', '[data-cp-open-in-copilot]', function () {
      const kind = $(this).attr('data-cp-open-in-copilot') || 'general';
      const courseId = $(this).attr('data-cp-course-id') || '';
      const conversationId = $(this).attr('data-cp-conv-id') || '';
      if (global.CampusPilot.Copilot && typeof global.CampusPilot.Copilot.open === 'function') {
        global.CampusPilot.Copilot.open({ kind, courseId, conversationId });
      }
    });

    await loadAgentActivity();
  });
})(window, window.jQuery);
