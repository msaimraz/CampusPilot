/**
 * CampusPilot Authentication Module (Supabase SDK Wrapper)
 *
 * Uses Supabase JavaScript SDK (publishable/anon key only) for student auth.
 * In Phase 01 local mock development, falls back to a clearly marked synthetic
 * development session when Supabase placeholders are not yet configured.
 */
(function (global) {
  'use strict';

  const MOCK_SESSION_KEY = 'campuspilot_mock_session';
  let supabaseClient = null;

  function isPlaceholder(value, token) {
    return !value || typeof value !== 'string' || value.includes(token);
  }

  function isSupabaseConfigured() {
    const cfg = global.CampusPilot && global.CampusPilot.Config;
    if (!cfg) return false;
    return (
      !isPlaceholder(cfg.SUPABASE_URL, 'YOUR_PROJECT_REF') &&
      !isPlaceholder(cfg.SUPABASE_PUBLISHABLE_KEY, 'YOUR_SUPABASE_PUBLISHABLE_KEY')
    );
  }

  function getClient() {
    if (supabaseClient) return supabaseClient;
    const cfg = global.CampusPilot.Config;

    if (!isSupabaseConfigured()) {
      return null;
    }

    if (!global.supabase || typeof global.supabase.createClient !== 'function') {
      console.warn('[CampusPilot Auth] Supabase SDK not loaded on page.');
      return null;
    }

    supabaseClient = global.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_PUBLISHABLE_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });

    return supabaseClient;
  }

  function createSyntheticSession(email) {
    return {
      access_token: 'synthetic-dev-token-phase1',
      token_type: 'bearer',
      is_synthetic: true,
      user: {
        id: 'student-demo-0001',
        email: email || 'student.demo@example.edu',
        user_metadata: {
          display_name: 'Demo Student',
          academic_term: 'Fall 2026',
          synthetic: true,
        },
      },
    };
  }

  function getMockSession() {
    try {
      const raw = global.sessionStorage.getItem(MOCK_SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function setMockSession(session) {
    try {
      if (session) {
        global.sessionStorage.setItem(MOCK_SESSION_KEY, JSON.stringify(session));
      } else {
        global.sessionStorage.removeItem(MOCK_SESSION_KEY);
      }
    } catch {
      // Ignore storage failures in restricted contexts
    }
  }

  async function getSession() {
    const client = getClient();
    if (client) {
      const { data, error } = await client.auth.getSession();
      if (error) {
        console.warn('[CampusPilot Auth] Failed to read Supabase session:', error.message);
        return null;
      }
      return data ? data.session : null;
    }

    const cfg = global.CampusPilot.Config;
    if (cfg.USE_MOCKS && cfg.ALLOW_MOCK_AUTH_SESSION) {
      let session = getMockSession();
      if (!session) {
        session = createSyntheticSession();
        setMockSession(session);
      }
      return session;
    }

    return null;
  }

  async function getAccessToken() {
    const session = await getSession();
    return session ? session.access_token : null;
  }

  async function signInWithPassword(email, password) {
    const client = getClient();
    if (client) {
      const { data, error } = await client.auth.signInWithPassword({ email, password });
      if (error) return { ok: false, error: error.message, data: null };
      return { ok: true, error: null, data };
    }

    const cfg = global.CampusPilot.Config;
    if (cfg.USE_MOCKS && cfg.ALLOW_MOCK_AUTH_SESSION) {
      const session = createSyntheticSession(email);
      setMockSession(session);
      return { ok: true, error: null, data: { session, user: session.user, synthetic: true } };
    }

    return {
      ok: false,
      error: 'Supabase authentication is not configured yet. Update assets/js/config.js.',
      data: null,
    };
  }

  async function signUp(email, password, metadata) {
    const client = getClient();
    if (client) {
      const { data, error } = await client.auth.signUp({
        email,
        password,
        options: { data: metadata || {} },
      });
      if (error) return { ok: false, error: error.message, data: null };
      return { ok: true, error: null, data };
    }

    const cfg = global.CampusPilot.Config;
    if (cfg.USE_MOCKS && cfg.ALLOW_MOCK_AUTH_SESSION) {
      const session = createSyntheticSession(email);
      setMockSession(session);
      return { ok: true, error: null, data: { session, user: session.user, synthetic: true } };
    }

    return {
      ok: false,
      error: 'Supabase authentication is not configured yet. Update assets/js/config.js.',
      data: null,
    };
  }

  async function signOut() {
    const client = getClient();
    if (client) {
      await client.auth.signOut();
    }
    setMockSession(null);
    return { ok: true };
  }

  async function requireAuth(redirectTo) {
    const cfg = global.CampusPilot.Config;
    const session = await getSession();
    if (!session) {
      global.location.replace(redirectTo || cfg.ROUTES.LOGIN);
      return null;
    }
    return session;
  }

  function onAuthStateChange(callback) {
    const client = getClient();
    if (!client || typeof callback !== 'function') return null;
    const { data } = client.auth.onAuthStateChange((event, session) => {
      callback(event, session);
    });
    return data && data.subscription ? data.subscription : null;
  }

  global.CampusPilot = global.CampusPilot || {};
  global.CampusPilot.Auth = Object.freeze({
    isSupabaseConfigured,
    getSession,
    getAccessToken,
    signInWithPassword,
    signUp,
    signOut,
    requireAuth,
    onAuthStateChange,
  });
})(window);

