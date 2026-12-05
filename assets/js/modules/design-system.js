/**
 * Development-Only Design System Showcase Module (design-system.html)
 */
(function (global, $) {
  'use strict';

  const TOAST_MESSAGES = {
    success: { title: 'Schedule Updated', message: 'Adaptive study blocks rebalanced without conflicts.' },
    info: { title: 'Privacy Check Passed', message: 'No credentials or PII leave the client sandbox.' },
    warning: { title: 'Deadline Overlap Detected', message: 'CS-DEMO-201 Lab 04 and Problem Set 05 overlap.' },
    danger: { title: 'Connection Interrupted', message: 'Unable to reach FastAPI endpoint. Retrying.' },
  };

  $(async function () {
    const layout = global.CampusPilot.Layout;
    const ui = global.CampusPilot.UI;

    await layout.initAppShell({ requireAuth: false, activePage: 'design-system' });

    $('#cp-ds-theme-btn').on('click', function () {
      const isLight = document.documentElement.getAttribute('data-bs-theme') === 'light';
      layout.applyTheme(isLight ? 'dark' : 'light');
    });

    $('[data-cp-ds-toast]').on('click', function () {
      const variant = $(this).attr('data-cp-ds-toast') || 'info';
      const payload = TOAST_MESSAGES[variant] || TOAST_MESSAGES.info;
      ui.toast({
        title: payload.title,
        message: payload.message,
        variant,
      });
    });

    $('#cp-ds-confirm-btn').on('click', async function () {
      const confirmed = await ui.confirm({
        title: 'Revoke Notebook Scope?',
        message: 'Backend agents will immediately lose read access to this synthetic notebook.',
        confirmLabel: 'Revoke Access',
        cancelLabel: 'Keep Access',
        danger: true,
      });

      ui.toast({
        title: confirmed ? 'Scope Revoked' : 'Action Cancelled',
        message: confirmed
          ? 'Confirmation dialog resolved with true.'
          : 'Confirmation dialog was dismissed safely.',
        variant: confirmed ? 'warning' : 'info',
      });
    });
  });
})(window, window.jQuery);

