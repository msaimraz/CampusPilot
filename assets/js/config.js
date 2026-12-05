/**
 * CampusPilot Application Configuration
 *
 * Centralizes environment, backend API, mock mode, and Supabase client settings.
 * SECURITY NOTE:
 * - Never place Gemini API keys, Supabase service-role keys, or DB credentials here.
 * - Only public/publishable client configuration belongs in frontend config.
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

  const config = Object.freeze({
    APP_NAME: 'CampusPilot',
    APP_TAGLINE: 'Intelligence without intrusion.',
    APP_VERSION: '0.1.0-phase1',

    // FastAPI Backend API Base URL (provisional until backend deployment URL is confirmed)
    API_BASE_URL: runtimeOverrides.API_BASE_URL || 'http://127.0.0.1:8000',
    API_PREFIX: '/api/v1',
    REQUEST_TIMEOUT_MS: 12000,

    // Development Mock Mode:
    // Switch USE_MOCKS to false when integrating with live FastAPI endpoints.
    USE_MOCKS: typeof runtimeOverrides.USE_MOCKS === 'boolean' ? runtimeOverrides.USE_MOCKS : true,
    MOCK_BASE_PATH: './mocks',
    MOCK_DELAY_MS: 180,

    // Supabase Public Auth Configuration (placeholders for local/buildathon setup)
    // Replace with your Supabase project URL and *publishable* (anon) key only.
    SUPABASE_URL: runtimeOverrides.SUPABASE_URL || 'https://YOUR_PROJECT_REF.supabase.co',
    SUPABASE_PUBLISHABLE_KEY: runtimeOverrides.SUPABASE_PUBLISHABLE_KEY || 'YOUR_SUPABASE_PUBLISHABLE_KEY',

    // Allow synthetic dev session only while in mock mode and Supabase placeholders are unset
    ALLOW_MOCK_AUTH_SESSION: true,

    ROUTES: Object.freeze({
      LANDING: 'index.html',
      LOGIN: 'login.html',
      REGISTER: 'register.html',
      ONBOARDING: 'onboarding.html',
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

