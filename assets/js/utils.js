/**
 * CampusPilot Shared Utilities & XSS Sanitization Helpers
 *
 * Security mandate: Never render unsanitized AI-generated HTML or raw user text via innerHTML.
 * Always use escapeHtml(), setSafeText(), or createSafeElement() when rendering dynamic content.
 */
(function (global) {
  'use strict';

  const HTML_ESCAPE_MAP = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
    '`': '&#96;',
  };

  function escapeHtml(value) {
    if (value === null || value === undefined) return '';
    return String(value).replace(/[&<>"'`]/g, (char) => HTML_ESCAPE_MAP[char]);
  }

  function setSafeText(elementOrSelector, text) {
    const el = typeof elementOrSelector === 'string'
      ? document.querySelector(elementOrSelector)
      : elementOrSelector;
    if (!el) return null;
    el.textContent = text === null || text === undefined ? '' : String(text);
    return el;
  }

  function sanitizePlainText(value) {
    if (value === null || value === undefined) return '';
    const template = document.createElement('template');
    template.innerHTML = String(value);
    return (template.content.textContent || '').trim();
  }

  function isSafeHttpUrl(url) {
    if (!url || typeof url !== 'string') return false;
    try {
      const parsed = new URL(url, global.location.origin);
      return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
      return false;
    }
  }

  function getQueryParam(name) {
    try {
      return new URLSearchParams(global.location.search).get(name);
    } catch {
      return null;
    }
  }

  function formatDateShort(isoString) {
    if (!isoString) return '—';
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return '—';
    return date.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }

  global.CampusPilot = global.CampusPilot || {};
  global.CampusPilot.Utils = Object.freeze({
    escapeHtml,
    setSafeText,
    sanitizePlainText,
    isSafeHttpUrl,
    getQueryParam,
    formatDateShort,
  });
})(window);

