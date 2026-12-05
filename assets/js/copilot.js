/**
 * CampusPilot Global AI Copilot Drawer Controller
 *
 * Connects to confirmed backend endpoints:
 * - POST /api/chat (ChatRequest -> { conversation_id, message: { id, role, content, citations, created_at }, agent, grounded })
 * - GET  /api/conversations & GET /api/conversations/{conv_id}
 * - POST /api/faqs/ask ({ question } -> { found, answer, sources })
 * - GET  /api/courses (populates course context dropdown)
 *
 * Security & Honesty:
 * - Never renders unsanitized HTML (uses textContent / escapeHtml exclusively).
 * - Never fabricates AI answers, citations, or connected agent status.
 * - Supports AbortController cancellation and retry on failures.
 */
(function (global, $) {
  'use strict';

  let drawerInstance = null;
  let initialized = false;
  let isSubmitting = false;
  let activeController = null;
  let activeConversationId = null;
  let lastFailedRequest = null;

  function getContextLabel() {
    const pageTitle = (document.querySelector('.page-title') || {}).textContent || '';
    return pageTitle.trim() || document.body.getAttribute('data-cp-page') || 'Workspace';
  }

  function buildCitationCards(citations) {
    const utils = global.CampusPilot.Utils;
    const wrap = document.createElement('div');
    wrap.className = 'mt-2 pt-2 border-top d-flex flex-column gap-2';

    citations.forEach((cit) => {
      const card = document.createElement('div');
      card.className = 'cp-citation-card p-2';

      const header = document.createElement('div');
      header.className = 'd-flex align-items-center justify-content-between gap-2';

      const titleText = cit.title || cit.document_title || cit.question || cit.source || 'Source';
      const pageNum = cit.page || cit.page_number;
      const loc = pageNum ? `p. ${pageNum}` : (cit.category || cit.locator || '');
      const rawUrl = cit.url || cit.source_url;

      if (rawUrl && utils.isSafeHttpUrl(rawUrl)) {
        const link = document.createElement('a');
        link.href = rawUrl;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.className = 'fw-semibold small text-decoration-none';
        link.textContent = titleText;
        header.appendChild(link);
      } else if (cit.doc_id) {
        const link = document.createElement('a');
        link.href = `./notebook.html?doc_id=${encodeURIComponent(cit.doc_id)}`;
        link.className = 'fw-semibold small text-decoration-none';
        link.textContent = titleText;
        header.appendChild(link);
      } else {
        const titleEl = document.createElement('span');
        titleEl.className = 'fw-semibold small';
        titleEl.textContent = titleText;
        header.appendChild(titleEl);
      }

      if (loc) {
        const locEl = document.createElement('span');
        locEl.className = 'cp-mono small cp-text-muted';
        locEl.textContent = loc;
        header.appendChild(locEl);
      }

      card.appendChild(header);

      if (cit.excerpt) {
        const quote = document.createElement('blockquote');
        quote.className = 'cp-citation-quote mt-1';
        quote.textContent = utils.sanitizePlainText(cit.excerpt);
        card.appendChild(quote);
      }

      wrap.appendChild(card);
    });

    return wrap;
  }

  function appendMessage(role, label, bodyText, options) {
    const opts = options || {};
    const utils = global.CampusPilot.Utils;
    const container = document.getElementById('cp-copilot-messages');
    if (!container) return;

    const bubble = document.createElement('div');
    bubble.className = role === 'user'
      ? 'cp-copilot-bubble cp-copilot-bubble--user'
      : 'cp-copilot-bubble cp-copilot-bubble--system';

    const metaRow = document.createElement('div');
    metaRow.className = 'd-flex align-items-center justify-content-between gap-2 mb-1';

    const meta = document.createElement('span');
    meta.className = 'small fw-semibold cp-text-muted';
    meta.textContent = label;
    metaRow.appendChild(meta);

    if (typeof opts.grounded === 'boolean') {
      const badge = document.createElement('span');
      badge.className = opts.grounded ? 'cp-status-pill cp-status-pill--success' : 'cp-status-pill cp-status-pill--muted';
      badge.textContent = opts.grounded ? 'Grounded' : 'Ungrounded';
      metaRow.appendChild(badge);
    }

    const text = document.createElement('div');
    text.textContent = utils.sanitizePlainText(bodyText);

    bubble.appendChild(metaRow);
    bubble.appendChild(text);

    if (Array.isArray(opts.citations) && opts.citations.length > 0) {
      bubble.appendChild(buildCitationCards(opts.citations));
    }

    if (opts.canRetry) {
      const retryWrap = document.createElement('div');
      retryWrap.className = 'mt-2';
      const retryBtn = document.createElement('button');
      retryBtn.type = 'button';
      retryBtn.className = 'cp-btn cp-btn-secondary cp-btn-sm';
      retryBtn.setAttribute('data-cp-copilot-retry', 'true');
      retryBtn.textContent = 'Retry Request';
      retryWrap.appendChild(retryBtn);
      bubble.appendChild(retryWrap);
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
      utils.setSafeText(statusText, 'Offline synthetic preview active (?mock=1).');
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
    if (agent.connected) {
      pill.className = 'cp-status-pill cp-status-pill--success';
      pill.innerHTML = `<span class="cp-status-dot" aria-hidden="true"></span><span>${utils.escapeHtml(agent.name || 'Connected')}</span>`;
      utils.setSafeText(statusText, `Connected to ${agent.name || 'AI tutor'} via POST /api/chat and University FAQ grounding (/api/faqs/ask).`);
    } else {
      pill.className = 'cp-status-pill cp-status-pill--warning';
      pill.innerHTML = `<span class="cp-status-dot" aria-hidden="true"></span><span>Agent: ${utils.escapeHtml(agent.name || 'stub')}</span>`;
      utils.setSafeText(
        statusText,
        `Tutor agent reports "${agent.name || 'stub'}" (connected: false). University FAQ mode (/api/faqs/ask) is live with grounded policy sources.`
      );
    }
  }

  async function populateCoursesDropdown() {
    const api = global.CampusPilot.API;
    const utils = global.CampusPilot.Utils;
    const select = document.getElementById('cp-copilot-course');
    if (!select || !api) return;

    const res = await api.getCourses(false);
    if (!res.ok || !res.data) return;

    const list = Array.isArray(res.data) ? res.data : (Array.isArray(res.data.courses) ? res.data.courses : []);
    select.innerHTML = '<option value="">All Courses</option>';
    list.forEach((c) => {
      const id = c.course_id || c.id;
      const code = c.course_code || c.code || '';
      const title = c.course_title || c.title || '';
      if (!id) return;
      const opt = document.createElement('option');
      opt.value = id;
      opt.textContent = utils.sanitizePlainText(code ? `${code} — ${title}` : title);
      select.appendChild(opt);
    });
  }

  async function loadConversationHistory() {
    const api = global.CampusPilot.API;
    const utils = global.CampusPilot.Utils;
    const listEl = document.getElementById('cp-copilot-history-list');
    if (!listEl || !api) return;

    listEl.innerHTML = '<div class="small cp-text-secondary">Loading conversations...</div>';
    const res = await api.listConversations();
    if (!res.ok) {
      listEl.innerHTML = `<div class="small text-danger">${utils.escapeHtml((res.error && res.error.message) || 'Unable to load history.')}</div>`;
      return;
    }

    const items = Array.isArray(res.data) ? res.data : [];
    if (items.length === 0) {
      listEl.innerHTML = '<div class="small cp-text-secondary">No saved conversations yet.</div>';
      return;
    }

    listEl.innerHTML = '';
    items.slice(0, 8).forEach((conv) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cp-copilot-history-item';
      btn.setAttribute('data-cp-load-conv', conv.id);

      const title = document.createElement('div');
      title.className = 'fw-semibold text-truncate';
      title.textContent = conv.title || 'Conversation';

      const sub = document.createElement('div');
      sub.className = 'cp-text-muted';
      sub.textContent = `${conv.course_code || 'All Courses'} • ${conv.kind || 'general'}`;

      btn.appendChild(title);
      btn.appendChild(sub);
      listEl.appendChild(btn);
    });
  }

  async function openConversationById(convId) {
    const api = global.CampusPilot.API;
    const container = document.getElementById('cp-copilot-messages');
    if (!convId || !container) return;

    const res = await api.getConversation(convId);
    if (!res.ok || !res.data) return;

    activeConversationId = res.data.id || convId;
    container.innerHTML = '';
    const msgs = Array.isArray(res.data.messages) ? res.data.messages : [];
    msgs.forEach((m) => {
      appendMessage(
        m.role === 'user' ? 'user' : 'system',
        m.role === 'user' ? 'You' : 'Assistant',
        m.content || '',
        { citations: m.citations }
      );
    });
    $('#cp-copilot-history-panel').addClass('d-none');
  }

  function open(preset) {
    const drawerEl = document.getElementById('cp-copilot-drawer');
    if (!drawerEl) return;

    const contextEl = document.getElementById('cp-copilot-context-label');
    if (contextEl) {
      contextEl.textContent = `Context: ${getContextLabel()}`;
    }

    if (preset && preset.kind) {
      $('#cp-copilot-kind').val(preset.kind);
    }
    if (preset && preset.courseId) {
      $('#cp-copilot-course').val(preset.courseId);
    }
    if (preset && preset.prompt) {
      $('#cp-copilot-input').val(preset.prompt);
    }
    if (preset && preset.conversationId) {
      openConversationById(preset.conversationId);
    }

    const bs = (global.tabler && (global.tabler.bootstrap || global.tabler)) || global.bootstrap;
    if (bs && bs.Offcanvas) {
      drawerInstance = bs.Offcanvas.getOrCreateInstance(drawerEl);
      drawerInstance.show();
    } else {
      drawerEl.classList.add('show');
    }
  }

  async function executeQuery(promptText, kind, courseId) {
    if (isSubmitting) return;
    const api = global.CampusPilot.API;

    activeController = new AbortController();
    setLoading(true);
    lastFailedRequest = null;

    let response;
    if (kind === 'faq_policy') {
      response = await api.post('/faqs/ask', { question: promptText }, { signal: activeController.signal });
    } else {
      response = await api.queryCopilot({
        message: promptText,
        kind,
        course_id: courseId || null,
        conversation_id: activeConversationId,
      }, { signal: activeController.signal });
    }

    activeController = null;
    setLoading(false);

    if (!response.ok) {
      lastFailedRequest = { promptText, kind, courseId };
      const code = (response.error && response.error.code) || 'ERROR';
      const errMsg = (response.error && response.error.message) || 'Backend request failed.';
      appendMessage('system', `Request Status (${code})`, errMsg, { canRetry: code !== 'REQUEST_CANCELLED' });
      return;
    }

    const data = response.data || {};
    if (kind === 'faq_policy') {
      appendMessage('system', 'University Policy FAQ', data.answer || 'No policy answer returned.', {
        grounded: Boolean(data.found),
        citations: data.sources || [],
      });
      return;
    }

    if (data.conversation_id) {
      activeConversationId = data.conversation_id;
    }

    // Confirmed /api/chat shape: { conversation_id, message: { content, citations }, agent: { name, connected }, grounded }
    const msgObj = data.message && typeof data.message === 'object' ? data.message : null;
    const replyText = (msgObj && msgObj.content) ||
      data.reply ||
      data.answer ||
      (typeof data.message === 'string' ? data.message : '') ||
      'No content returned by backend.';
    const citations = (msgObj && msgObj.citations) || data.citations || [];
    const agentObj = data.agent || {};
    const label = agentObj.connected
      ? `CampusPilot (${agentObj.name || 'agent'})`
      : `Backend (${agentObj.name || 'stub'} • not connected)`;

    appendMessage('system', label, replyText, {
      grounded: Boolean(data.grounded),
      citations,
    });
  }

  async function handleSubmit(promptText) {
    if (isSubmitting) return;
    const trimmed = String(promptText || '').trim();
    if (!trimmed) return;

    const kind = String($('#cp-copilot-kind').val() || 'general');
    const courseId = String($('#cp-copilot-course').val() || '');
    appendMessage('user', `You (${kind})`, trimmed);
    await executeQuery(trimmed, kind, courseId);
  }

  function init() {
    const drawerEl = document.getElementById('cp-copilot-drawer');
    if (!drawerEl) return;

    const contextEl = document.getElementById('cp-copilot-context-label');
    if (contextEl) {
      contextEl.textContent = `Context: ${getContextLabel()}`;
    }

    refreshAgentStatus();
    populateCoursesDropdown();

    if (!initialized) {
      const container = document.getElementById('cp-copilot-messages');
      if (container && container.children.length === 0) {
        appendMessage(
          'system',
          'Copilot Ready',
          'Ask an academic question via POST /api/chat or select "University FAQ" to query grounded campus policies (/api/faqs/ask).'
        );
      }

      $(document).off('click.cpCopilotOpen').on('click.cpCopilotOpen', '[data-cp-copilot-open]', function (e) {
        e.preventDefault();
        open({
          kind: $(this).attr('data-cp-copilot-kind') || undefined,
          courseId: $(this).attr('data-cp-copilot-course-id') || undefined,
          prompt: $(this).attr('data-cp-copilot-prompt') || undefined,
        });
      });

      $(document).off('click.cpCopilotChip').on('click.cpCopilotChip', '[data-cp-copilot-chip]', function () {
        const prompt = $(this).attr('data-cp-copilot-chip') || '';
        const presetKind = $(this).attr('data-cp-copilot-preset-kind');
        if (presetKind) $('#cp-copilot-kind').val(presetKind);
        if ((presetKind === 'assignment_help' || presetKind === 'notes') && !$('#cp-copilot-course').val()) {
          const firstCourseOpt = $('#cp-copilot-course option[value!=""]').first().val();
          if (firstCourseOpt) $('#cp-copilot-course').val(firstCourseOpt);
        }
        $('#cp-copilot-input').val(prompt).trigger('focus');
      });

      $(document).off('click.cpCopilotCancel').on('click.cpCopilotCancel', '#cp-copilot-cancel-btn', function () {
        if (activeController) activeController.abort();
      });

      $(document).off('click.cpCopilotRetry').on('click.cpCopilotRetry', '[data-cp-copilot-retry]', function () {
        if (lastFailedRequest) {
          executeQuery(lastFailedRequest.promptText, lastFailedRequest.kind, lastFailedRequest.courseId);
        }
      });

      $(document).off('click.cpCopilotNew').on('click.cpCopilotNew', '#cp-copilot-new-thread', function () {
        activeConversationId = null;
        const box = document.getElementById('cp-copilot-messages');
        if (box) box.innerHTML = '';
        appendMessage('system', 'New Conversation', 'Started a fresh thread. Select a mode and enter your question.');
      });

      $(document).off('click.cpCopilotHistToggle').on('click.cpCopilotHistToggle', '#cp-copilot-history-toggle', function () {
        const $panel = $('#cp-copilot-history-panel');
        const opening = $panel.hasClass('d-none');
        $panel.toggleClass('d-none', !opening);
        if (opening) loadConversationHistory();
      });

      $(document).off('click.cpCopilotHistRef').on('click.cpCopilotHistRef', '#cp-copilot-history-refresh', loadConversationHistory);

      $(document).off('click.cpLoadConv').on('click.cpLoadConv', '[data-cp-load-conv]', function () {
        openConversationById($(this).attr('data-cp-load-conv'));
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
