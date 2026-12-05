/**
 * CampusPilot Global AI Copilot Drawer Controller
 *
 * Connects to the deployed backend's confirmed AI endpoint:
 *   POST /api/chat (ChatRequest: { message, kind, course_id, assessment_id, conversation_id })
 *
 * Strictly renders plain text via textContent / escapeHtml (never unsanitized HTML).
 * Never fabricates AI answers or hides backend 503/stub states.
 */
(function (global, $) {
  'use strict';

  let drawerInstance = null;
  let initialized = false;
  let isSubmitting = false;
  let activeConversationId = null;

  function getContextLabel() {
    const pageTitle = (document.querySelector('.page-title') || {}).textContent || '';
    const clean = pageTitle.trim() || document.body.getAttribute('data-cp-page') || 'Workspace';
    return clean;
  }

  function appendMessage(role, label, bodyText, citations) {
    const utils = global.CampusPilot.Utils;
    const container = document.getElementById('cp-copilot-messages');
    if (!container) return;

    const bubble = document.createElement('div');
    bubble.className = role === 'user'
      ? 'cp-copilot-bubble cp-copilot-bubble--user'
      : 'cp-copilot-bubble cp-copilot-bubble--system';

    const meta = document.createElement('div');
    meta.className = 'small fw-semibold mb-1 cp-text-muted';
    meta.textContent = label;

    const text = document.createElement('div');
    text.textContent = utils.sanitizePlainText(bodyText);

    bubble.appendChild(meta);
    bubble.appendChild(text);

    if (Array.isArray(citations) && citations.length > 0) {
      const citWrap = document.createElement('div');
      citWrap.className = 'mt-2 pt-2 border-top d-flex flex-column gap-1';
      citations.forEach((cit) => {
        const line = document.createElement('div');
        line.className = 'small cp-text-muted';
        const title = cit.title || cit.source || cit.sourceId || 'Source';
        const loc = cit.page ? `p. ${cit.page}` : (cit.locator || '');
        line.textContent = loc ? `${title} (${loc})` : title;
        citWrap.appendChild(line);
      });
      bubble.appendChild(citWrap);
    }

    container.appendChild(bubble);
    container.scrollTop = container.scrollHeight;
  }

  function setLoading(loading) {
    isSubmitting = Boolean(loading);
    const loadingEl = document.getElementById('cp-copilot-loading');
    const sendBtn = document.getElementById('cp-copilot-send-btn');
    if (loadingEl) loadingEl.classList.toggle('d-none', !isSubmitting);
    if (sendBtn) sendBtn.disabled = isSubmitting;
  }

  async function refreshAgentStatus() {
    const cfg = global.CampusPilot.Config;
    const api = global.CampusPilot.API;
    const utils = global.CampusPilot.Utils;
    const pill = document.getElementById('cp-copilot-connection-pill');
    const statusText = document.getElementById('cp-copilot-status-text');
    if (!pill || !statusText) return;

    if (cfg.USE_MOCKS) {
      pill.className = 'cp-status-pill cp-status-pill--warning';
      pill.innerHTML = '<span class="cp-status-dot" aria-hidden="true"></span><span>Mock Preview</span>';
      utils.setSafeText(statusText, 'Offline synthetic preview active (?mock=1). No live backend calls made.');
      return;
    }

    const health = await api.health();
    if (!health.ok || !health.data) {
      pill.className = 'cp-status-pill cp-status-pill--danger';
      pill.innerHTML = '<span class="cp-status-dot" aria-hidden="true"></span><span>Offline</span>';
      utils.setSafeText(statusText, (health.error && health.error.message) || 'Backend unreachable.');
      return;
    }

    const agent = health.data.agent || {};
    const dbMsg = health.data.database || 'unknown';
    if (agent.connected) {
      pill.className = 'cp-status-pill cp-status-pill--success';
      pill.innerHTML = `<span class="cp-status-dot" aria-hidden="true"></span><span>${utils.escapeHtml(agent.name || 'Connected')}</span>`;
      utils.setSafeText(statusText, `Connected to ${agent.name || 'backend agent'} via POST /api/chat.`);
    } else {
      pill.className = 'cp-status-pill cp-status-pill--warning';
      pill.innerHTML = `<span class="cp-status-dot" aria-hidden="true"></span><span>Agent: ${utils.escapeHtml(agent.name || 'stub')}</span>`;
      utils.setSafeText(
        statusText,
        `Backend reports agent="${agent.name || 'stub'}" (connected: false) and database="${dbMsg}". Requests route to POST /api/chat.`
      );
    }
  }

  function open() {
    const drawerEl = document.getElementById('cp-copilot-drawer');
    if (!drawerEl) return;

    const contextEl = document.getElementById('cp-copilot-context-label');
    if (contextEl) {
      contextEl.textContent = `Context: ${getContextLabel()}`;
    }

    const bs = (global.tabler && (global.tabler.bootstrap || global.tabler)) || global.bootstrap;
    if (bs && bs.Offcanvas) {
      drawerInstance = bs.Offcanvas.getOrCreateInstance(drawerEl);
      drawerInstance.show();
    } else {
      drawerEl.classList.add('show');
    }
  }

  async function handleSubmit(promptText) {
    if (isSubmitting) return;
    const trimmed = String(promptText || '').trim();
    if (!trimmed) return;

    const api = global.CampusPilot.API;
    const kind = String($('#cp-copilot-kind').val() || 'general');

    appendMessage('user', `You (${kind})`, trimmed);
    setLoading(true);

    const response = await api.queryCopilot({
      message: trimmed,
      kind,
      conversation_id: activeConversationId,
    });

    setLoading(false);

    if (!response.ok) {
      const code = (response.error && response.error.code) || 'ERROR';
      const errMsg = (response.error && response.error.message) || 'Backend chat request failed.';
      appendMessage('system', `Backend Error (${code})`, errMsg);
      return;
    }

    const data = response.data || {};
    if (data.conversation_id) {
      activeConversationId = data.conversation_id;
    }

    const reply = data.reply || data.answer || data.message || data.response || JSON.stringify(data);
    const label = data.agent_name || (data.connected === false ? 'Copilot (Not Connected)' : 'CampusPilot Copilot');
    appendMessage('system', label, reply, data.citations);
  }

  function init() {
    const drawerEl = document.getElementById('cp-copilot-drawer');
    if (!drawerEl) return;

    const contextEl = document.getElementById('cp-copilot-context-label');
    if (contextEl) {
      contextEl.textContent = `Context: ${getContextLabel()}`;
    }

    refreshAgentStatus();

    if (!initialized) {
      const container = document.getElementById('cp-copilot-messages');
      if (container && container.children.length === 0) {
        appendMessage(
          'system',
          'Copilot Ready',
          'Select a mode and submit a question to test POST /api/chat on the deployed backend.'
        );
      }

      $(document).off('click.cpCopilotOpen').on('click.cpCopilotOpen', '[data-cp-copilot-open]', function (e) {
        e.preventDefault();
        open();
      });

      $(document).off('submit.cpCopilotForm').on('submit.cpCopilotForm', '#cp-copilot-form', async function (e) {
        e.preventDefault();
        if (isSubmitting) return;
        const $input = $('#cp-copilot-input');
        const val = String($input.val() || '').trim();
        if (!val) return;
        $input.val('');
        await handleSubmit(val);
      });

      $(document).off('keydown.cpCopilotShortcut').on('keydown.cpCopilotShortcut', function (e) {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'j') {
          e.preventDefault();
          open();
        }
      });

      initialized = true;
    }
  }

  global.CampusPilot = global.CampusPilot || {};
  global.CampusPilot.Copilot = Object.freeze({
    init,
    open,
    refreshAgentStatus,
  });
})(window, window.jQuery);
