/**
 * Academic Radar Module (radar.html)
 *
 * Connects to confirmed backend endpoint:
 * - GET /api/deadlines?include_past=...
 * Read-only view in shared public demo mode (destructive DELETE disabled).
 */
(function (global, $) {
  'use strict';

  let includePast = false;

  async function loadDeadlines() {
    const layout = global.CampusPilot.Layout;
    const api = global.CampusPilot.API;
    const utils = global.CampusPilot.Utils;
    const mount = '#cp-page-mount';

    layout.renderModuleLoading(mount, 'Loading deadlines and assignments');

    const res = await api.listDeadlines({ include_past: includePast });
    if (!res.ok) {
      layout.renderModuleError(mount, {
        title: 'Unable to Load Academic Deadlines',
        endpoint: 'GET /api/deadlines',
        code: res.error && res.error.code,
        message: res.error && res.error.message,
      });
      return;
    }

    const raw = res.data;
    const items = Array.isArray(raw) ? raw : (raw && Array.isArray(raw.conflicts) ? raw.conflicts : []);

    if (items.length === 0) {
      layout.renderModuleEmpty(mount, {
        title: 'No deadlines returned',
        message: 'No deadlines exist in the backend database for this filter.',
      });
      return;
    }

    const rowsHtml = items.map((d) => {
      const title = d.title || d.description || 'Deadline';
      const course = d.course_code ? `${d.course_code}${d.course_title ? ` — ${d.course_title}` : ''}` : '';
      const type = d.type || d.severity || 'assignment';
      const due = d.due_at || d.windowStart || '';
      const weight = d.weight_percent != null ? `${d.weight_percent}% weight` : '';
      const topics = Array.isArray(d.topics) && d.topics.length ? d.topics.join(', ') : '';
      return `
        <div class="cp-deadline-item">
          <div class="d-flex justify-content-between align-items-center gap-2 mb-1">
            <div class="d-flex align-items-center gap-2 flex-wrap">
              ${d.course_code ? `<span class="cp-course-code">${utils.escapeHtml(d.course_code)}</span>` : ''}
              <span class="fw-medium">${utils.escapeHtml(title)}</span>
            </div>
            <span class="cp-status-pill cp-status-pill--info">${utils.escapeHtml(type)}</span>
          </div>
          <div class="d-flex flex-wrap gap-3 small cp-text-secondary mb-1">
            <span><i class="ti ti-calendar me-1" aria-hidden="true"></i>${utils.escapeHtml(utils.formatDateShort(due))}</span>
            ${weight ? `<span>${utils.escapeHtml(weight)}</span>` : ''}
            ${course ? `<span>${utils.escapeHtml(course)}</span>` : ''}
          </div>
          ${topics ? `<div class="small cp-text-muted mb-1">Topics: ${utils.escapeHtml(topics)}</div>` : ''}
          ${d.instructions ? `<div class="small cp-text-secondary">${utils.escapeHtml(d.instructions)}</div>` : ''}
        </div>
      `;
    }).join('');

    document.querySelector(mount).innerHTML = `
      <div class="d-flex flex-column gap-3 cp-fade-in">
        <div class="card cp-card cp-card-body">
          <div class="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
            <div>
              <h3 class="h4 mb-0">Deadlines &amp; Assessments (<code class="cp-mono small">GET /api/deadlines</code>)</h3>
              <div class="small cp-text-muted">Destructive deletion disabled in shared public demo workspace.</div>
            </div>
            <label class="form-check form-switch m-0">
              <input class="form-check-input" type="checkbox" id="cp-radar-include-past" ${includePast ? 'checked' : ''} />
              <span class="form-check-label small">Include past deadlines</span>
            </label>
          </div>
          <div class="cp-list-stack">${rowsHtml}</div>
        </div>
      </div>
    `;
  }

  $(async function () {
    const layout = global.CampusPilot.Layout;
    await layout.initAppShell({ activePage: 'radar' });

    $(document).off('click.cpRadarRetry').on('click.cpRadarRetry', '[data-cp-module-retry]', loadDeadlines);
    $(document).off('change.cpRadarPast').on('change.cpRadarPast', '#cp-radar-include-past', function () {
      includePast = Boolean(this.checked);
      loadDeadlines();
    });

    await loadDeadlines();
  });
})(window, window.jQuery);
