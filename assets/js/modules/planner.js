/**
 * Smart Planner Module (planner.html)
 *
 * Connects to confirmed backend endpoints:
 * - GET /api/study-plans/current
 * - GET /api/availability
 * - GET /api/study-plans
 */
(function (global, $) {
  'use strict';

  const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  async function loadPlanner() {
    const layout = global.CampusPilot.Layout;
    const api = global.CampusPilot.API;
    const utils = global.CampusPilot.Utils;
    const mount = '#cp-page-mount';

    layout.renderModuleLoading(mount, 'Loading current study plan and availability');

    const [planRes, availRes] = await Promise.all([
      api.getCurrentStudyPlan(),
      api.getAvailability(),
    ]);

    const isPlanNotFound = !planRes.ok && planRes.status === 404;

    if (!planRes.ok && !isPlanNotFound) {
      layout.renderModuleError(mount, {
        title: 'Unable to Load Smart Planner',
        endpoint: 'GET /api/study-plans/current',
        code: planRes.error && planRes.error.code,
        message: planRes.error && planRes.error.message,
      });
      return;
    }

    const plan = planRes.ok && planRes.data ? planRes.data : {};
    const items = Array.isArray(plan.items) ? plan.items : (Array.isArray(plan.blocks) ? plan.blocks : []);
    const slots = availRes.ok
      ? (Array.isArray(availRes.data) ? availRes.data : (availRes.data && Array.isArray(availRes.data.slots) ? availRes.data.slots : []))
      : [];

    if (items.length === 0 && slots.length === 0) {
      layout.renderModuleEmpty(mount, {
        title: 'No active study plan',
        message: 'No study sessions or availability slots were returned by the backend.',
      });
      return;
    }

    const sessionsHtml = items.length
      ? items.map((it) => {
          const done = Boolean(it.is_done);
          return `
            <div class="cp-schedule-item ${done ? 'is-completed' : ''}">
              <div class="d-flex justify-content-between align-items-center gap-2 mb-1">
                <span class="cp-schedule-time">${utils.escapeHtml(utils.formatDateShort(it.starts_at || it.start))}</span>
                <span class="cp-status-pill ${done ? 'cp-status-pill--success' : 'cp-status-pill--info'}">${done ? 'done' : 'scheduled'}</span>
              </div>
              <div class="small fw-medium">${utils.escapeHtml(it.title || it.topic || 'Study Block')}</div>
            </div>
          `;
        }).join('')
      : `<div class="cp-empty-state">
           <div class="cp-state-icon"><i class="ti ti-calendar-event" aria-hidden="true"></i></div>
           <h4 class="h4 mb-1">No Active Study Plan Generated Yet</h4>
           <p class="small cp-text-secondary mb-0">GET /api/study-plans/current returned 404 (not_found). Weekly availability slots are loaded on the right.</p>
         </div>`;

    const availHtml = slots.map((s) => `
      <div class="cp-radar-item d-flex justify-content-between align-items-center">
        <span class="small fw-semibold">${utils.escapeHtml(DAY_NAMES[s.day_of_week] || `Day ${s.day_of_week}`)}</span>
        <span class="cp-mono small cp-text-secondary">${utils.escapeHtml(s.start_time)} &ndash; ${utils.escapeHtml(s.end_time)}</span>
      </div>
    `).join('') || '<div class="small cp-text-secondary">No weekly availability slots configured.</div>';

    document.querySelector(mount).innerHTML = `
      <div class="cp-bento-grid cp-fade-in">
        <div class="cp-bento-8 card cp-card cp-card-body">
          <h3 class="h4 mb-3">Current Study Plan (<code class="cp-mono small">GET /api/study-plans/current</code>)</h3>
          <div class="cp-list-stack">${sessionsHtml}</div>
        </div>
        <div class="cp-bento-4 card cp-card cp-card-body">
          <h3 class="h4 mb-3">Weekly Availability (<code class="cp-mono small">GET /api/availability</code>)</h3>
          <div class="cp-list-stack">${availHtml}</div>
        </div>
      </div>
    `;
  }

  $(async function () {
    const layout = global.CampusPilot.Layout;
    await layout.initAppShell({ activePage: 'planner' });

    $(document).off('click.cpPlannerRetry').on('click.cpPlannerRetry', '[data-cp-module-retry]', loadPlanner);
    await loadPlanner();
  });
})(window, window.jQuery);
