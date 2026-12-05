/**
 * CampusPilot Centralized API Client
 *
 * All page modules communicate exclusively through this client.
 * Switching Config.USE_MOCKS from true to false routes requests to FastAPI
 * without changing any individual page module.
 *
 * SECURITY NOTE:
 * - Only forwards Supabase access tokens to our own FastAPI backend (Config.API_BASE_URL).
 * - Never calls Gemini or external AI providers directly from the browser.
 */
(function (global) {
  'use strict';

  // Logical API path -> synthetic mock file mapping
  const ENDPOINT_MOCK_MAP = {
    '/health': 'health.json',
    '/auth/me': 'user-profile.json',
    '/onboarding/status': 'onboarding.json',
    '/dashboard/summary': 'dashboard.json',
    '/courses': 'courses.json',
    '/notebooks': 'notebooks.json',
    '/notebooks/detail': 'notebook-detail.json',
    '/radar/conflicts': 'radar.json',
    '/planner/schedule': 'planner.json',
    '/learning/diagnostics': 'learning.json',
    '/knowledge-map/graph': 'knowledge-map.json',
    '/privacy/controls': 'privacy.json',
    '/agents/activity': 'agent-activity.json',
    '/settings/preferences': 'settings.json',
    '/notifications': 'notifications.json',
    '/copilot/query': 'copilot.json',
  };

  function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function normalizePath(path) {
    if (!path) return '/';
    const clean = path.split('?')[0];
    return clean.startsWith('/') ? clean : `/${clean}`;
  }

  function buildErrorEnvelope(status, code, message, source) {
    return {
      ok: false,
      status: status || 500,
      data: null,
      meta: {
        source: source || 'client',
        synthetic: source === 'mock',
        timestamp: new Date().toISOString(),
      },
      error: {
        code: code || 'REQUEST_FAILED',
        message: message || 'Unable to complete request.',
      },
    };
  }

  function normalizeSuccessEnvelope(payload, status, source) {
    // Support mock files that already follow the CampusPilot API envelope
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

  async function requestMock(endpoint, options) {
    const cfg = global.CampusPilot.Config;
    const normalized = normalizePath(endpoint);
    const mockFile = ENDPOINT_MOCK_MAP[normalized];

    if (!mockFile) {
      return buildErrorEnvelope(
        404,
        'MOCK_NOT_FOUND',
        `No synthetic mock mapped for endpoint "${normalized}".`,
        'mock'
      );
    }

    if (cfg.MOCK_DELAY_MS > 0) {
      await sleep(cfg.MOCK_DELAY_MS);
    }

    const method = (options && options.method ? options.method : 'GET').toUpperCase();
    if (method !== 'GET' && !(options && options.readMockFile)) {
      // Simulate acknowledged mutation in mock mode without persisting sensitive data
      return {
        ok: true,
        status: 200,
        data: {
          acknowledged: true,
          endpoint: normalized,
          method,
          receivedKeys: options && options.body ? Object.keys(options.body) : [],
        },
        meta: {
          source: 'mock',
          synthetic: true,
          provisional: true,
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
        return buildErrorEnvelope(
          response.status,
          'MOCK_HTTP_ERROR',
          `Failed to load mock file ${mockFile} (HTTP ${response.status}).`,
          'mock'
        );
      }

      const json = await response.json();
      return normalizeSuccessEnvelope(json, response.status, 'mock');
    } catch (err) {
      return buildErrorEnvelope(0, 'MOCK_NETWORK_ERROR', err.message, 'mock');
    }
  }

  async function requestLive(endpoint, options) {
    const cfg = global.CampusPilot.Config;
    const auth = global.CampusPilot.Auth;
    const normalized = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
    const url = `${cfg.API_BASE_URL}${cfg.API_PREFIX}${normalized}`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), cfg.REQUEST_TIMEOUT_MS);

    const headers = Object.assign(
      {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      (options && options.headers) || {}
    );

    // Attach Supabase JWT only for authenticated calls to CampusPilot's FastAPI backend
    if (!(options && options.skipAuth) && auth && typeof auth.getAccessToken === 'function') {
      const token = await auth.getAccessToken();
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
    }

    const fetchOptions = {
      method: (options && options.method) || 'GET',
      headers,
      signal: controller.signal,
    };

    if (options && options.body !== undefined) {
      fetchOptions.body = typeof options.body === 'string'
        ? options.body
        : JSON.stringify(options.body);
    }

    try {
      const response = await fetch(url, fetchOptions);
      clearTimeout(timeoutId);

      const contentType = response.headers.get('content-type') || '';
      const payload = contentType.includes('application/json')
        ? await response.json()
        : await response.text();

      if (!response.ok) {
        const message = (payload && payload.error && payload.error.message) ||
          (payload && payload.detail) ||
          `Request failed with status ${response.status}`;
        return buildErrorEnvelope(response.status, 'API_ERROR', message, 'live');
      }

      return normalizeSuccessEnvelope(payload, response.status, 'live');
    } catch (err) {
      clearTimeout(timeoutId);
      const code = err.name === 'AbortError' ? 'REQUEST_TIMEOUT' : 'NETWORK_ERROR';
      return buildErrorEnvelope(0, code, err.message, 'live');
    }
  }

  async function request(endpoint, options) {
    const cfg = global.CampusPilot.Config;
    if (cfg.USE_MOCKS) {
      return requestMock(endpoint, options);
    }
    return requestLive(endpoint, options);
  }

  global.CampusPilot = global.CampusPilot || {};
  global.CampusPilot.API = Object.freeze({
    request,
    get: (endpoint, options) => request(endpoint, Object.assign({}, options, { method: 'GET' })),
    post: (endpoint, body, options) => request(endpoint, Object.assign({}, options, { method: 'POST', body })),
    patch: (endpoint, body, options) => request(endpoint, Object.assign({}, options, { method: 'PATCH', body })),
    delete: (endpoint, options) => request(endpoint, Object.assign({}, options, { method: 'DELETE' })),

    // Domain-grouped service shortcuts for Phase 02 page implementations
    health: () => request('/health'),
    getCurrentUser: () => request('/auth/me'),
    getOnboardingStatus: () => request('/onboarding/status'),
    getDashboardSummary: () => request('/dashboard/summary'),
    getCourses: () => request('/courses'),
    getNotebooks: () => request('/notebooks'),
    getNotebookDetail: (id) => request(id ? `/notebooks/detail?id=${encodeURIComponent(id)}` : '/notebooks/detail'),
    getRadarConflicts: () => request('/radar/conflicts'),
    getPlannerSchedule: () => request('/planner/schedule'),
    getLearningDiagnostics: () => request('/learning/diagnostics'),
    getKnowledgeMap: () => request('/knowledge-map/graph'),
    getPrivacyControls: () => request('/privacy/controls'),
    getAgentActivity: () => request('/agents/activity'),
    getSettings: () => request('/settings/preferences'),
    getNotifications: () => request('/notifications'),
    queryCopilot: (payload) => request('/copilot/query', { method: 'POST', body: payload, readMockFile: true }),
  });
})(window);

