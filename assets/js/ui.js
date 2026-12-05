/**
 * CampusPilot UI Primitives Helper
 *
 * Provides programmatic Toast notifications, Confirmation dialogs, and Tooltip initialization.
 * All user-supplied text is rendered via escapeHtml / textContent to prevent XSS.
 */
(function (global) {
  'use strict';

  const TOAST_ICONS = {
    primary: 'ti-sparkles',
    info: 'ti-info-circle',
    success: 'ti-circle-check',
    warning: 'ti-alert-triangle',
    danger: 'ti-alert-circle',
  };

  function getToastStack() {
    let stack = document.getElementById('cp-toast-stack');
    if (!stack) {
      stack = document.createElement('div');
      stack.id = 'cp-toast-stack';
      stack.className = 'cp-toast-stack';
      stack.setAttribute('aria-live', 'polite');
      stack.setAttribute('aria-atomic', 'false');
      document.body.appendChild(stack);
    }
    return stack;
  }

  function toast(options) {
    const opts = options || {};
    const utils = global.CampusPilot.Utils;
    const variant = TOAST_ICONS[opts.variant] ? opts.variant : 'info';
    const icon = TOAST_ICONS[variant];
    const durationMs = typeof opts.durationMs === 'number' ? opts.durationMs : 4200;

    const stack = getToastStack();
    const el = document.createElement('div');
    el.className = `cp-toast cp-toast--${variant}`;
    el.setAttribute('role', 'status');

    el.innerHTML = `
      <i class="ti ${icon} mt-1 text-${variant === 'primary' ? 'primary' : variant}" aria-hidden="true"></i>
      <div class="flex-fill min-w-0">
        <div class="fw-semibold small">${utils.escapeHtml(opts.title || 'Notification')}</div>
        <div class="text-secondary small mt-1">${utils.escapeHtml(opts.message || '')}</div>
      </div>
      <button type="button" class="cp-icon-btn cp-icon-btn-sm" aria-label="Dismiss notification">
        <i class="ti ti-x" aria-hidden="true"></i>
      </button>
    `;

    const dismiss = () => {
      if (el.parentNode) el.parentNode.removeChild(el);
    };

    el.querySelector('button').addEventListener('click', dismiss);
    stack.appendChild(el);

    if (durationMs > 0) {
      setTimeout(dismiss, durationMs);
    }
    return el;
  }

  function confirm(options) {
    const opts = options || {};
    const utils = global.CampusPilot.Utils;
    const modalId = 'cp-confirm-dialog';

    let modalEl = document.getElementById(modalId);
    if (!modalEl) {
      modalEl = document.createElement('div');
      modalEl.id = modalId;
      modalEl.className = 'modal modal-blur fade cp-modal cp-confirm-modal';
      modalEl.tabIndex = -1;
      modalEl.setAttribute('aria-hidden', 'true');
      modalEl.innerHTML = `
        <div class="modal-dialog modal-sm modal-dialog-centered" role="document">
          <div class="modal-content">
            <div class="modal-header">
              <h5 class="modal-title" data-cp-confirm-title></h5>
              <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <div class="modal-body">
              <p class="text-secondary mb-0" data-cp-confirm-message></p>
            </div>
            <div class="modal-footer">
              <button type="button" class="cp-btn cp-btn-secondary" data-bs-dismiss="modal" data-cp-confirm-cancel>Cancel</button>
              <button type="button" class="cp-btn cp-btn-primary" data-cp-confirm-accept>Confirm</button>
            </div>
          </div>
        </div>
      `;
      document.body.appendChild(modalEl);
    }

    utils.setSafeText(modalEl.querySelector('[data-cp-confirm-title]'), opts.title || 'Confirm action');
    utils.setSafeText(modalEl.querySelector('[data-cp-confirm-message]'), opts.message || 'Are you sure you want to proceed?');
    utils.setSafeText(modalEl.querySelector('[data-cp-confirm-cancel]'), opts.cancelLabel || 'Cancel');

    const acceptBtn = modalEl.querySelector('[data-cp-confirm-accept]');
    utils.setSafeText(acceptBtn, opts.confirmLabel || 'Confirm');
    acceptBtn.className = opts.danger ? 'cp-btn cp-btn-danger' : 'cp-btn cp-btn-primary';

    const bsModal = global.bootstrap && global.bootstrap.Modal
      ? global.bootstrap.Modal.getOrCreateInstance(modalEl)
      : null;

    if (!bsModal) {
      return Promise.resolve(global.confirm(opts.message || 'Confirm action?'));
    }

    return new Promise((resolve) => {
      let settled = false;

      const onAccept = () => {
        if (settled) return;
        settled = true;
        bsModal.hide();
        resolve(true);
      };

      const onHidden = () => {
        acceptBtn.removeEventListener('click', onAccept);
        modalEl.removeEventListener('hidden.bs.modal', onHidden);
        if (!settled) {
          settled = true;
          resolve(false);
        }
      };

      acceptBtn.addEventListener('click', onAccept);
      modalEl.addEventListener('hidden.bs.modal', onHidden);
      bsModal.show();
    });
  }

  function initTooltips(root) {
    if (!global.bootstrap || !global.bootstrap.Tooltip) return;
    const scope = root || document;
    const triggers = scope.querySelectorAll('[data-bs-toggle="tooltip"]');
    triggers.forEach((el) => {
      global.bootstrap.Tooltip.getOrCreateInstance(el);
    });
  }

  global.CampusPilot = global.CampusPilot || {};
  global.CampusPilot.UI = Object.freeze({
    toast,
    confirm,
    initTooltips,
  });
})(window);

