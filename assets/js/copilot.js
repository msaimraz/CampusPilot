/**
 * CampusPilot Global AI Copilot Drawer Controller
 *
 * Manages the right-side contextual AI Copilot drawer UI, loading skeleton states,
 * safe plain-text message rendering, and API-ready submission to FastAPI.
 * Does NOT fabricate AI responses locally or invoke AI providers directly.
 */
(function (global, $) {
  'use strict';

  let drawerInstance = null;
  let initialized = false;

  function getContextLabel() {
    const pageTitle = (document.querySelector('.page-title') || {}).textContent || '';
    const clean = pageTitle.trim() || document.body.getAttribute('data-cp-page') || 'Workspace';
    return clean;
  }

  function appendMessage(role, label, bodyText) {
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
    container.appendChild(bubble);
    container.scrollTop = container.scrollHeight;
  }

  function setLoading(isLoading) {
    const loadingEl = document.getElementById('cp-copilot-loading');
    const sendBtn = document.getElementById('cp-copilot-send-btn');
    if (loadingEl) loadingEl.classList.toggle('d-none', !isLoading);
    if (sendBtn) sendBtn.disabled = Boolean(isLoading);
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
    const trimmed = String(promptText || '').trim();
    if (!trimmed) return;

    const api = global.CampusPilot.API;
    const page = document.body.getAttribute('data-cp-page') || 'workspace';

    appendMessage('user', 'You', trimmed);
    setLoading(true);

    const response = await api.queryCopilot({
      page,
      contextLabel: getContextLabel(),
      prompt: trimmed,
    });

    setLoading(false);

    if (!response.ok) {
      const errMsg = (response.error && response.error.message) || 'Backend Copilot service unavailable.';
      appendMessage('system', 'System Notice', errMsg);
      return;
    }

    const data = response.data || {};
    const statusLabel = data.connected ? 'CampusPilot Copilot' : 'API-Ready Shell (Not Connected)';
    const reply = data.message || 'Request acknowledged by API client.';
    appendMessage('system', statusLabel, reply);
  }

  function init() {
    const drawerEl = document.getElementById('cp-copilot-drawer');
    if (!drawerEl) return;

    const contextEl = document.getElementById('cp-copilot-context-label');
    if (contextEl) {
      contextEl.textContent = `Context: ${getContextLabel()}`;
    }

    if (!initialized) {
      const container = document.getElementById('cp-copilot-messages');
      if (container && container.children.length === 0) {
        appendMessage(
          'system',
          'Copilot Shell Ready',
          'Contextual assistant interface initialized. Connect the FastAPI + Gemini backend in config.js to enable live responses.'
        );
      }

      $(document).off('click.cpCopilotOpen').on('click.cpCopilotOpen', '[data-cp-copilot-open]', function (e) {
        e.preventDefault();
        open();
      });

      $(document).off('click.cpCopilotChip').on('click.cpCopilotChip', '[data-cp-copilot-chip]', function () {
        const prompt = $(this).attr('data-cp-copilot-chip') || '';
        const $input = $('#cp-copilot-input');
        $input.val(prompt).trigger('focus');
      });

      $(document).off('submit.cpCopilotForm').on('submit.cpCopilotForm', '#cp-copilot-form', async function (e) {
        e.preventDefault();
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
  });
})(window, window.jQuery);

