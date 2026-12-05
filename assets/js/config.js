/**
 * CampusPilot Application Configuration
 *
 * Public MVP Demo Configuration:
 * - Connects directly to the deployed FastAPI backend via REST.
 * - No frontend login or Supabase client authentication required.
 * - Never exposes Gemini API keys, database credentials, or service-role keys.
 */
(function (global) {
  'use strict';

  const runtimeOverrides = global.CAMPUSPILOT_RUNTIME_CONFIG || {};

  // Guard against accidental injection of privileged keys into browser globals.
  const FORBIDDEN_KEYS = [
    'GEMINI_API_KEY',
    'SUPABASE_SERVICE_ROLE_KEY',
    'SERVICE_ROLE_KEY',
    'DATABASE_URL',
    'DB_PASSWORD',
  ];

  FORBIDDEN_KEYS.forEach((key) => {
    if (Object.prototype.hasOwnProperty.call(runtimeOverrides, key)) {
      console.error(`[CampusPilot Security] Forbidden key "${key}" detected in runtime config and ignored.`);
    }
  });

  // Allow explicit offline preview only when requested via ?mock=1 or runtimeOverrides.USE_MOCKS
  let explicitMockQuery = false;
  try {
    explicitMockQuery = new URLSearchParams(global.location.search).get('mock') === '1';
  } catch {
    explicitMockQuery = false;
  }

  const useMocks = typeof runtimeOverrides.USE_MOCKS === 'boolean'
    ? runtimeOverrides.USE_MOCKS
    : explicitMockQuery;

  const config = Object.freeze({
    APP_NAME: 'CampusPilot',
    APP_TAGLINE: 'Intelligence without intrusion.',
    APP_VERSION: '0.4.1-mvp',

    // Deployed FastAPI Backend URL (confirmed via OpenAPI 3.1.0 at /openapi.json)
    API_BASE_URL: runtimeOverrides.API_BASE_URL || 'https://backend-lms-gdgk.vercel.app',
    API_PREFIX: '/api',
    REQUEST_TIMEOUT_MS: 15000,

    // Public Demo Mode (no login required)
    DEMO_MODE: true,
    AUTH_REQUIRED: false,

    // Mock mode is OFF by default in live MVP mode; never silently falls back to mock data.
    USE_MOCKS: useMocks,
    MOCK_BASE_PATH: './mocks',
    MOCK_DELAY_MS: 150,

    ROUTES: Object.freeze({
      LANDING: 'index.html',
      DASHBOARD: 'dashboard.html',
      COURSES: 'courses.html',
      NOTEBOOKS: 'notebooks.html',
      NOTEBOOK: 'notebook.html',
      RADAR: 'radar.html',
      PLANNER: 'planner.html',
      LEARNING: 'learning.html',
      KNOWLEDGE_MAP: 'knowledge-map.html',
      PRIVACY: 'privacy.html',
      AGENT_ACTIVITY: 'agent-activity.html',
      SETTINGS: 'settings.html',
      DESIGN_SYSTEM: 'design-system.html',
    }),
  });

  global.CampusPilot = global.CampusPilot || {};
  global.CampusPilot.Config = config;
})(window);
