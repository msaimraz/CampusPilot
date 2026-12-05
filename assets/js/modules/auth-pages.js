/**
 * Authentication Pages Module (login.html & register.html)
 */
(function (global, $) {
  'use strict';

  $(function () {
    const auth = global.CampusPilot.Auth;
    const cfg = global.CampusPilot.Config;
    const utils = global.CampusPilot.Utils;

    const mode = document.body.getAttribute('data-cp-page');
    const $notice = $('#cp-auth-notice');
    const $errorBox = $('#cp-auth-error');

    if ($notice.length && !auth.isSupabaseConfigured()) {
      utils.setSafeText(
        $notice[0],
        'Supabase placeholders are active. Submitting signs into a synthetic Phase 01 dev session.'
      );
      $notice.removeClass('d-none');
    }

    function showError(message) {
      if (!$errorBox.length) return;
      utils.setSafeText($errorBox[0], message);
      $errorBox.removeClass('d-none');
    }

    $('#cp-login-form').on('submit', async function (e) {
      e.preventDefault();
      $errorBox.addClass('d-none');

      const email = String($('#cp-login-email').val() || '').trim();
      const password = String($('#cp-login-password').val() || '');
      const result = await auth.signInWithPassword(email, password);

      if (!result.ok) {
        showError(result.error || 'Sign-in failed.');
        return;
      }
      global.location.href = cfg.ROUTES.DASHBOARD;
    });

    $('#cp-register-form').on('submit', async function (e) {
      e.preventDefault();
      $errorBox.addClass('d-none');

      const displayName = String($('#cp-register-name').val() || '').trim();
      const email = String($('#cp-register-email').val() || '').trim();
      const password = String($('#cp-register-password').val() || '');
      const result = await auth.signUp(email, password, { display_name: displayName });

      if (!result.ok) {
        showError(result.error || 'Registration failed.');
        return;
      }
      global.location.href = cfg.ROUTES.ONBOARDING;
    });

    if (mode === 'login' || mode === 'register') {
      // Ready
    }
  });
})(window, window.jQuery);

