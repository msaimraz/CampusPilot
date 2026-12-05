/**
 * CampusPilot Centralized API Client
 *
 * Communicates with the deployed FastAPI backend (https://backend-lms-gdgk.vercel.app/api/*).
 * Confirmed via OpenAPI 3.1.0 (/openapi.json).
 *
 * Reliability & Security:
 * - Standard CORS requests (never no-cors).
 * - Never silently falls back to mock data when live API fails.
 * - Supports JSON and multipart/form-data (FormData) requests.
 * - Prevents duplicate concurrent mutating submissions.
 */
(function (global) {
  'use strict';

  const inFlightMutations = new Set();

  // Explicit offline-preview mock mapping (used ONLY when Config.USE_MOCKS === true)
  const ENDPOINT_MOCK_MAP = {
    '/health': 'health.json',
    '/me': 'user-profile.json',
    '/dashboard': 'dashboard.json',
    '/courses': 'courses.json',
    '/enrollment/proposals': 'courses.json',
    '/deadlines': 'radar.json',
    '/study-plans/current': 'planner.json',
    '/study-plans/replan': 'planner.json',
    '/availability': 'planner.json',
    '/documents': 'notebooks.json',
    '/notes': 'notebooks.json',
    '/notebooklm/status': 'health.json',
    '/chat': 'copilot.json',
    '/notebooks': 'notebooks.json',
    '/notebooks/detail': 'notebook-detail.json',
    '/radar/conflicts': 'radar.json',
    '/learning/diagnostics': 'learning.json',
    '/knowledge-map/graph': 'knowledge-map.json',
    '/privacy/controls': 'privacy.json',
    '/agents/activity': 'agent-activity.json',
    '/settings/preferences': 'settings.json',
    '/notifications': 'notifications.json',
  };

  // Endpoints confirmed absent from current backend OpenAPI specification
  const UNSUPPORTED_LIVE_ENDPOINTS = {
    '/notebooks': 'Academic Notebooks backend endpoints are not yet exposed in /openapi.json.',
    '/notebooks/detail': 'Notebook detail endpoint is not yet exposed in /openapi.json.',
    '/radar/conflicts': 'Standalone conflict radar endpoint is not exposed; use /api/deadlines.',
    '/learning/diagnostics': 'Learning diagnostics endpoint is not yet implemented on the backend.',
    '/knowledge-map/graph': 'Knowledge map graph endpoint is not yet implemented on the backend.',
    '/privacy/controls': 'Privacy controls endpoint is not yet implemented on the backend.',
    '/agents/activity': 'Agent activity audit endpoint is not yet implemented on the backend.',
    '/settings/preferences': 'User preferences endpoint is not yet implemented on the backend.',
    '/notifications': 'Notifications feed endpoint is not yet implemented on the backend.',
  };

  function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function normalizePath(path) {
    if (!path) return '/';
    const clean = path.split('?')[0];
    return clean.startsWith('/') ? clean : `/${clean}`;
  }

  function buildErrorEnvelope(status, code, message, source, details) {
    return {
      ok: false,
      status: status || 0,
      data: null,
      meta: {
        source: source || 'live',
        synthetic: source === 'mock',
        timestamp: new Date().toISOString(),
      },
      error: {
        code: code || 'REQUEST_FAILED',
        message: message || 'Unable to complete request.',
        details: details || null,
      },
    };
  }

  function normalizeSuccessEnvelope(payload, status, source) {
    if (payload && typeof payload === 'object' && 'ok' in payload && 'data' in payload) {
      return {
        ok: Boolean(payload.ok),
        status: status || 200,
        data: payload.data,
        meta: Object.assign(
          {
            source,
            synthetic: source === 'mock',
            timestamp: new Date().toISOString(),
          },
          payload.meta || {}
        ),
        error: payload.error || null,
      };
    }

    return {
      ok: true,
      status: status || 200,
      data: payload,
      meta: {
        source,
        synthetic: source === 'mock',
        timestamp: new Date().toISOString(),
      },
      error: null,
    };
  }

  function extractFastApiError(payload, status) {
    if (!payload) return { code: 'HTTP_ERROR', message: `Backend returned HTTP ${status}.` };
    if (typeof payload === 'string') return { code: 'HTTP_ERROR', message: payload };
    if (payload.error && typeof payload.error === 'object') {
      return {
        code: payload.error.code || 'BACKEND_ERROR',
        message: payload.error.message || `Backend returned HTTP ${status}.`,
      };
    }
    if (Array.isArray(payload.detail)) {
      const msg = payload.detail
        .map((d) => (d && d.msg ? `${(d.loc || []).join('.')}: ${d.msg}` : JSON.stringify(d)))
        .join('; ');
      return { code: 'VALIDATION_ERROR', message: msg || 'Request validation failed.' };
    }
    if (typeof payload.detail === 'string') {
      return { code: 'BACKEND_ERROR', message: payload.detail };
    }
    return { code: 'HTTP_ERROR', message: `Backend returned HTTP ${status}.` };
  }

  async function requestMock(endpoint, options) {
    const cfg = global.CampusPilot.Config;
    const normalized = normalizePath(endpoint);
    const mockFile = ENDPOINT_MOCK_MAP[normalized];

    if (!mockFile) {
      return buildErrorEnvelope(
        404,
        'MOCK_NOT_FOUND',
        `No synthetic mock mapped for "${normalized}".`,
        'mock'
      );
    }

    if (cfg.MOCK_DELAY_MS > 0) {
      await sleep(cfg.MOCK_DELAY_MS);
    }

    const method = (options && options.method ? options.method : 'GET').toUpperCase();
    if (method !== 'GET' && !(options && options.readMockFile)) {
      return {
        ok: true,
        status: 200,
        data: {
          acknowledged: true,
          endpoint: normalized,
          method,
        },
        meta: {
          source: 'mock',
          synthetic: true,
          timestamp: new Date().toISOString(),
        },
        error: null,
      };
    }

    const url = `${cfg.MOCK_BASE_PATH}/${mockFile}`;
    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
      if (!response.ok) {
        return buildErrorEnvelope(response.status, 'MOCK_HTTP_ERROR', `Failed to load ${mockFile}.`, 'mock');
      }
      const json = await response.json();
      return normalizeSuccessEnvelope(json, response.status, 'mock');
    } catch (err) {
      return buildErrorEnvelope(0, 'MOCK_NETWORK_ERROR', err.message, 'mock');
    }
  }

  async function requestLive(endpoint, options) {
    const cfg = global.CampusPilot.Config;
    const basePath = normalizePath(endpoint);

    if (UNSUPPORTED_LIVE_ENDPOINTS[basePath]) {
      return buildErrorEnvelope(
        501,
        'ENDPOINT_NOT_IMPLEMENTED',
        UNSUPPORTED_LIVE_ENDPOINTS[basePath],
        'live'
      );
    }

    const method = ((options && options.method) || 'GET').toUpperCase();
    const mutationKey = method !== 'GET' ? `${method}:${basePath}` : null;

    if (mutationKey && inFlightMutations.has(mutationKey)) {
      return buildErrorEnvelope(
        429,
        'DUPLICATE_SUBMISSION',
        'A matching request is already in progress. Please wait.',
        'client'
      );
    }

    const normalized = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
    const url = `${cfg.API_BASE_URL}${cfg.API_PREFIX}${normalized}`;
    const isFormData = typeof FormData !== 'undefined' && options && options.body instanceof FormData;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort('timeout'), cfg.REQUEST_TIMEOUT_MS);
    const externalSignal = options && options.signal;
    const onExternalAbort = () => controller.abort('cancelled');

    if (externalSignal) {
      if (externalSignal.aborted) {
        clearTimeout(timeoutId);
        return buildErrorEnvelope(0, 'REQUEST_CANCELLED', 'Request was cancelled by user.', 'client');
      }
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }

    const headers = Object.assign(
      { Accept: 'application/json' },
      isFormData ? {} : { 'Content-Type': 'application/json' },
      (options && options.headers) || {}
    );

    const fetchOptions = {
      method,
      mode: 'cors',
      headers,
      signal: controller.signal,
    };

    if (options && options.body !== undefined) {
      fetchOptions.body = isFormData || typeof options.body === 'string'
        ? options.body
        : JSON.stringify(options.body);
    }

    if (mutationKey) inFlightMutations.add(mutationKey);

    try {
      const response = await fetch(url, fetchOptions);
      clearTimeout(timeoutId);

      if (response.status === 204) {
        return normalizeSuccessEnvelope({ deleted: true }, 204, 'live');
      }

      const contentType = response.headers.get('content-type') || '';
      const payload = contentType.includes('application/json')
        ? await response.json()
        : await response.text();

      if (!response.ok) {
        const extracted = extractFastApiError(payload, response.status);
        return buildErrorEnvelope(response.status, extracted.code, extracted.message, 'live', payload);
      }

      return normalizeSuccessEnvelope(payload, response.status, 'live');
    } catch (err) {
      clearTimeout(timeoutId);
      const isCancelled = controller.signal.aborted && controller.signal.reason === 'cancelled';
      const code = isCancelled ? 'REQUEST_CANCELLED' : (err.name === 'AbortError' ? 'REQUEST_TIMEOUT' : 'NETWORK_ERROR');
      const message = isCancelled
        ? 'Request was cancelled.'
        : (err.name === 'AbortError'
            ? `Request timed out after ${cfg.REQUEST_TIMEOUT_MS}ms.`
            : `Unable to reach backend (${err.message}).`);
      return buildErrorEnvelope(0, code, message, 'live');
    } finally {
      if (externalSignal) {
        externalSignal.removeEventListener('abort', onExternalAbort);
      }
      if (mutationKey) inFlightMutations.delete(mutationKey);
    }
  }

  async function request(endpoint, options) {
    const cfg = global.CampusPilot.Config;
    if (cfg.USE_MOCKS) {
      return requestMock(endpoint, options);
    }
    return requestLive(endpoint, options);
  }

  function buildQuery(params) {
    if (!params) return '';
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') {
        qs.set(k, String(v));
      }
    });
    const str = qs.toString();
    return str ? `?${str}` : '';
  }

  global.CampusPilot = global.CampusPilot || {};
  global.CampusPilot.API = Object.freeze({
    request,
    get: (endpoint, options) => request(endpoint, Object.assign({}, options, { method: 'GET' })),
    post: (endpoint, body, options) => request(endpoint, Object.assign({}, options, { method: 'POST', body })),
    patch: (endpoint, body, options) => request(endpoint, Object.assign({}, options, { method: 'PATCH', body })),
    put: (endpoint, body, options) => request(endpoint, Object.assign({}, options, { method: 'PUT', body })),
    delete: (endpoint, options) => request(endpoint, Object.assign({}, options, { method: 'DELETE' })),

    // Confirmed Live Backend Endpoints (OpenAPI 3.1.0)
    health: () => request('/health'),
    getMe: () => request('/me'),
    getCurrentUser: () => request('/me'),
    getDashboardSummary: () => request('/dashboard'),
    getCourses: (includePast) => request(`/courses${buildQuery({ include_past: includePast })}`),
    getCourseDetail: (courseId) => request(`/courses/${encodeURIComponent(courseId)}`),

    // Documents
    listDocuments: (courseId) => request(`/documents${buildQuery({ course_id: courseId })}`),
    getDocument: (docId) => request(`/documents/${encodeURIComponent(docId)}`),
    uploadDocument: (formData) => request('/documents', { method: 'POST', body: formData }),
    deleteDocument: (docId) => request(`/documents/${encodeURIComponent(docId)}`, { method: 'DELETE' }),
    reprocessDocument: (docId) => request(`/documents/${encodeURIComponent(docId)}/reprocess`, { method: 'POST' }),

    // AI Assistant & Notes
    chat: (payload, options) => request('/chat', Object.assign({}, options, { method: 'POST', body: payload, readMockFile: true })),
    queryCopilot: (payload, options) => request('/chat', Object.assign({}, options, {
      method: 'POST',
      body: {
        message: payload && (payload.message || payload.prompt),
        kind: (payload && payload.kind) || 'general',
        course_id: (payload && payload.course_id) || null,
        assessment_id: (payload && payload.assessment_id) || null,
        conversation_id: (payload && payload.conversation_id) || null,
      },
      readMockFile: true,
    })),
    listConversations: (courseId) => request(`/conversations${buildQuery({ course_id: courseId })}`),
    getConversation: (convId) => request(`/conversations/${encodeURIComponent(convId)}`),
    listNotes: (courseId) => request(`/notes${buildQuery({ course_id: courseId })}`),
    createNotes: (payload) => request('/notes', { method: 'POST', body: payload }),

    // Deadlines, Availability & Study Planner
    listDeadlines: (params) => request(`/deadlines${buildQuery(params)}`),
    createDeadline: (payload) => request('/deadlines', { method: 'POST', body: payload }),
    updateDeadline: (id, payload) => request(`/deadlines/${encodeURIComponent(id)}`, { method: 'PATCH', body: payload }),
    deleteDeadline: (id) => request(`/deadlines/${encodeURIComponent(id)}`, { method: 'DELETE' }),
    getAvailability: () => request('/availability'),
    putAvailability: (slots) => request('/availability', { method: 'PUT', body: { slots } }),
    listStudyPlans: () => request('/study-plans'),
    getCurrentStudyPlan: () => request('/study-plans/current'),
    createStudyPlan: (payload) => request('/study-plans', { method: 'POST', body: payload || {} }),
    reviseStudyPlan: (planId, payload) => request(`/study-plans/${encodeURIComponent(planId)}/revise`, { method: 'POST', body: payload || {} }),
    updatePlanItem: (itemId, payload) => request(`/study-plans/items/${encodeURIComponent(itemId)}`, { method: 'PATCH', body: payload }),

    // Enrollment (Mock LMS) & FAQs & NotebookLM
    listSemesters: () => request('/semesters'),
    getCatalog: (semesterId) => request(`/catalog${buildQuery({ semester_id: semesterId })}`),
    getEnrollmentRecommendations: (payload) => request('/enrollment/recommendations', { method: 'POST', body: payload || {} }),
    listEnrollmentProposals: () => request('/enrollment/proposals'),
    createEnrollmentProposal: (payload) => request('/enrollment/proposals', { method: 'POST', body: payload }),
    getEnrollmentProposal: (proposalId) => request(`/enrollment/proposals/${encodeURIComponent(proposalId)}`),
    replaceEnrollmentItems: (proposalId, items) => request(`/enrollment/proposals/${encodeURIComponent(proposalId)}/items`, { method: 'PUT', body: { items } }),
    validateEnrollmentProposal: (proposalId) => request(`/enrollment/proposals/${encodeURIComponent(proposalId)}/validate`, { method: 'POST' }),
    approveEnrollmentProposal: (proposalId) => request(`/enrollment/proposals/${encodeURIComponent(proposalId)}/approve`, { method: 'POST' }),
    submitEnrollmentProposal: (proposalId, idempotencyKey) => request(`/enrollment/proposals/${encodeURIComponent(proposalId)}/submit`, {
      method: 'POST',
      headers: {
        'Idempotency-Key': idempotencyKey || (global.crypto && typeof global.crypto.randomUUID === 'function' ? global.crypto.randomUUID() : `cp-${Date.now()}`),
      },
    }),
    listFaqs: (category) => request(`/faqs${buildQuery({ category })}`),
    askFaq: (question) => request('/faqs/ask', { method: 'POST', body: { question } }),
    getNotebookLmStatus: () => request('/notebooklm/status'),
    syncCourseNotebook: (courseId) => request(`/courses/${encodeURIComponent(courseId)}/notebook/sync`, { method: 'POST' }),
    generateNotebookAudioOverview: (courseId, focus) => request(`/courses/${encodeURIComponent(courseId)}/notebook/audio-overview${buildQuery({ focus })}`, { method: 'POST' }),

    // Unimplemented Backend Modules (return explicit 501 in live mode)
    getNotebooks: () => request('/notebooks'),
    getNotebookDetail: (id) => request(id ? `/notebooks/detail?id=${encodeURIComponent(id)}` : '/notebooks/detail'),
    getRadarConflicts: () => request('/radar/conflicts'),
    getPlannerSchedule: () => request('/study-plans/current'),
    getLearningDiagnostics: () => request('/learning/diagnostics'),
    getKnowledgeMap: () => request('/knowledge-map/graph'),
    getPrivacyControls: () => request('/privacy/controls'),
    getAgentActivity: () => request('/agents/activity'),
    getSettings: () => request('/settings/preferences'),
    getNotifications: () => request('/notifications'),
  });
})(window);
