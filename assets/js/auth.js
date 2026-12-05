/**
 * CampusPilot Public Demo Workspace Session Shim
 *
 * MVP Scope: Login, registration, and Supabase frontend authentication are removed.
 * Every visitor enters the public Demo Workspace directly (matching the backend's
 * seeded demo student contract).
 */
(function (global) {
  'use strict';

  const DEMO_SESSION = Object.freeze({
    isDemoWorkspace: true,
    access_token: null,
    user: Object.freeze({
      id: 'seeded-demo-student',
      email: 'Public Demo Workspace',
      user_metadata: Object.freeze({
        display_name: 'Demo Student',
        workspace_label: 'Seeded Demo Workspace',
      }),
    }),
  });

  async function getSession() {
    return DEMO_SESSION;
  }

  async function getAccessToken() {
    return null;
  }

  // No-op guard preserved for module compatibility: never redirects to login.
  async function requireAuth() {
    return DEMO_SESSION;
  }

  global.CampusPilot = global.CampusPilot || {};
  global.CampusPilot.Auth = Object.freeze({
    isDemoMode: () => true,
    getSession,
    getAccessToken,
    requireAuth,
  });
})(window);
