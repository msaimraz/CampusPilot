/**
 * Academic Mission Control Module (dashboard.html)
 *
 * Connects to the deployed FastAPI backend (/api/health and /api/dashboard) via CampusPilot.API.
 * - Never fabricates database values or silently falls back to mock data in live mode.
 * - Displays exact backend diagnostic errors (e.g., 503 database_not_configured) when unavailable.
 * - Supports explicit offline UI preview when ?mock=1 is passed.
 */
(function (global, $) {
  'use strict';

  const INTEL_LABELS = {
    idle: 'Idle',
    retrieving_sources: 'Retrieving Sources',
    processing: 'Processing',
    planning: 'Planning',
    awaiting_approval: 'Awaiting Approval',
    completed: 'Completed',
  };

  const SEVERITY_PILL = {
    danger: 'cp-status-pill--danger',
    warning: 'cp-status-pill--warning',
    info: 'cp-status-pill--info',
    success: 'cp-status-pill--success',
  };

  const PRIORITY_PILL = {
    high: 'cp-status-pill--danger',
    medium: 'cp-status-pill--warning',
    low: 'cp-status-pill--muted',
  };

  let state = {
    session: null,
    data: null,
    health: null,
    chartInstance: null,
  };

  function getDisplayName() {
    if (state.data && (state.data.student_name || state.data.display_name)) {
      return state.data.student_name || state.data.display_name;
    }
    const domName = (document.querySelector('[data-cp-user-name]') || {}).textContent;
    if (domName && domName.trim()) return domName.trim();
    const user = state.session && state.session.user;
    return (user && user.user_metadata && user.user_metadata.display_name) || 'Demo Student';
  }

  function setIntelligenceState(nextState, detailText) {
    const mount = document.getElementById('cp-intel-indicator-mount');
    if (!mount) return;
    const utils = global.CampusPilot.Utils;
    const safeKey = INTEL_LABELS[nextState] ? nextState : 'idle';
    const label = INTEL_LABELS[safeKey];
    const detail = detailText || 'Reflects live API and backend agent status.';

    mount.innerHTML = `
      <span
        class="cp-intel-pill"
        data-cp-intel-state="${utils.escapeHtml(safeKey)}"
        data-bs-toggle="tooltip"
        data-bs-placement="bottom"
        title="${utils.escapeHtml(detail)}"
      >
        <span class="cp-status-dot" aria-hidden="true"></span>
        <span>Copilot: ${utils.escapeHtml(label)}</span>
      </span>
    `;
    if (global.CampusPilot.UI) {
      global.CampusPilot.UI.initTooltips(mount);
    }
  }

  function renderLoadingSkeleton() {
    const mount = document.getElementById('cp-page-mount');
    if (!mount) return;
    setIntelligenceState('retrieving_sources', 'Querying backend endpoints...');

    mount.innerHTML = `
      <div class="d-flex flex-column gap-4" aria-busy="true" aria-label="Loading Mission Control">
        <div class="cp-bento-grid">
          <div class="cp-bento-8 card cp-card cp-card-body d-flex flex-column gap-3">
            <div class="cp-skeleton cp-skeleton-title"></div>
            <div class="cp-skeleton cp-skeleton-line"></div>
            <div class="cp-skeleton cp-skeleton-line cp-skeleton-line-md"></div>
          </div>
          <div class="cp-bento-4 card cp-card cp-card-body d-flex flex-column gap-2">
            <div class="cp-skeleton cp-skeleton-line"></div>
            <div class="cp-skeleton cp-skeleton-line"></div>
            <div class="cp-skeleton cp-skeleton-line"></div>
          </div>
        </div>
        <div class="cp-overview-strip">
          ${Array.from({ length: 5 }).map(() => `
            <div class="card cp-card cp-stat-card">
              <div class="cp-skeleton cp-skeleton-line cp-skeleton-line-sm"></div>
              <div class="cp-skeleton cp-skeleton-title"></div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  function renderEmptyState() {
    const mount = document.getElementById('cp-page-mount');
    if (!mount) return;
    setIntelligenceState('idle', 'Backend returned empty academic dataset.');

    mount.innerHTML = `
      <div class="cp-empty-state cp-fade-in">
        <div class="cp-state-icon"><i class="ti ti-books" aria-hidden="true"></i></div>
        <h2 class="h3 mb-2">No academic workspace data returned</h2>
        <p class="cp-text-secondary mb-4">
          The backend responded successfully, but no courses, deadlines, or study sessions exist yet for this demo workspace.
        </p>
        <div class="d-flex justify-content-center flex-wrap gap-2">
          <button type="button" class="cp-btn cp-btn-primary" data-cp-action="add-deadline">
            <i class="ti ti-plus" aria-hidden="true"></i>
            <span>Create Deadline</span>
          </button>
          <button type="button" class="cp-btn cp-btn-secondary" data-cp-retry>
            <span>Reload Live Data</span>
          </button>
        </div>
      </div>
    `;
  }

  function renderBackendErrorState(errorObj, healthData) {
    const mount = document.getElementById('cp-page-mount');
    const utils = global.CampusPilot.Utils;
    if (!mount) return;

    const code = (errorObj && errorObj.code) || 'BACKEND_UNAVAILABLE';
    const message = (errorObj && errorObj.message) || 'Unable to retrieve dashboard data from backend.';
    const dbStatus = (healthData && healthData.database) || 'Unknown';
    const agentInfo = healthData && healthData.agent
      ? `${healthData.agent.name || 'stub'} (connected: ${Boolean(healthData.agent.connected)})`
      : 'Unavailable';
    const nlmStatus = (healthData && healthData.notebooklm && healthData.notebooklm.status) || 'Unknown';
    const lmsLabel = (healthData && healthData.lms && healthData.lms.label) || 'Unknown';

    setIntelligenceState('idle', `Backend returned ${code}.`);

    mount.innerHTML = `
      <div class="d-flex flex-column gap-4 cp-fade-in">
        <div class="cp-error-state text-start" role="alert">
          <div class="d-flex align-items-start gap-3 flex-wrap">
            <div class="cp-state-icon m-0 flex-shrink-0"><i class="ti ti-database-off" aria-hidden="true"></i></div>
            <div class="flex-fill min-w-0">
              <div class="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-2">
                <h2 class="h3 mb-0">Live Backend Database Not Ready</h2>
                <span class="cp-status-pill cp-status-pill--danger">
                  <span class="cp-status-dot" aria-hidden="true"></span>
                  <span>${utils.escapeHtml(code)}</span>
                </span>
              </div>
              <p class="cp-text-secondary mb-3">
                Mission Control queried <code class="cp-mono">GET /api/dashboard</code> on
                <code class="cp-mono">${utils.escapeHtml(global.CampusPilot.Config.API_BASE_URL)}</code>
                and received: <strong>${utils.escapeHtml(message)}</strong>
              </p>
              <div class="d-flex flex-wrap gap-2">
                <button type="button" class="cp-btn cp-btn-primary" data-cp-retry>
                  <i class="ti ti-refresh" aria-hidden="true"></i>
                  <span>Retry Live Backend</span>
                </button>
                <a href="./dashboard.html?mock=1" class="cp-btn cp-btn-secondary">
                  <i class="ti ti-flask" aria-hidden="true"></i>
                  <span>Open Explicit Offline UI Preview (?mock=1)</span>
                </a>
                <button type="button" class="cp-btn cp-btn-ghost" data-cp-copilot-open>
                  <i class="ti ti-sparkles text-primary" aria-hidden="true"></i>
                  <span>Test AI Copilot (/api/chat)</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        <div class="card cp-card cp-card-body">
          <h3 class="h4 mb-3">Live Backend Health Diagnostics (<code class="cp-mono">GET /api/health</code>)</h3>
          <div class="row g-3">
            <div class="col-md-6 col-lg-3">
              <div class="cp-text-muted small text-uppercase fw-semibold mb-1">Database</div>
              <div class="small fw-medium text-warning">${utils.escapeHtml(dbStatus)}</div>
            </div>
            <div class="col-md-6 col-lg-3">
              <div class="cp-text-muted small text-uppercase fw-semibold mb-1">AI Agent</div>
              <div class="small fw-medium">${utils.escapeHtml(agentInfo)}</div>
            </div>
            <div class="col-md-6 col-lg-3">
              <div class="cp-text-muted small text-uppercase fw-semibold mb-1">NotebookLM</div>
              <div class="small fw-medium">${utils.escapeHtml(nlmStatus)}</div>
            </div>
            <div class="col-md-6 col-lg-3">
              <div class="cp-text-muted small text-uppercase fw-semibold mb-1">LMS Connector</div>
              <div class="small fw-medium">${utils.escapeHtml(lmsLabel)}</div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function buildBriefingHtml(data) {
    const utils = global.CampusPilot.Utils;
    const b = data.briefing || {};
    const greeting = `${utils.escapeHtml(b.greeting || 'Welcome')}, ${utils.escapeHtml(getDisplayName())}`;
    const proposalBtn = b.proposal
      ? `<button type="button" class="cp-btn cp-btn-primary cp-btn-sm" data-cp-open-proposal>
           <i class="ti ti-checklist" aria-hidden="true"></i>
           <span>Review Proposal</span>
         </button>`
      : '';

    return `
      <section class="cp-bento-8 card cp-card cp-briefing-hero" aria-labelledby="cp-briefing-heading">
        <div class="cp-briefing-header">
          <span class="cp-briefing-tag">
            <i class="ti ti-sparkles" aria-hidden="true"></i>
            <span>Academic Intelligence Briefing</span>
          </span>
          <span class="cp-status-pill cp-status-pill--primary">${utils.escapeHtml(data.term || 'Active Term')}</span>
        </div>

        <h2 id="cp-briefing-heading" class="h2 mb-2">${greeting}</h2>
        <p class="cp-text-secondary mb-3">${utils.escapeHtml(b.situation || '')}</p>

        <div class="cp-briefing-issue mb-3">
          <div class="small fw-semibold text-warning mb-1">
            <i class="ti ti-alert-triangle me-1" aria-hidden="true"></i>Priority Academic Issue
          </div>
          <div class="small mb-2">${utils.escapeHtml(b.primaryIssue || '')}</div>
          <div class="small cp-text-secondary">
            <strong class="text-body">Recommended next action:</strong>
            ${utils.escapeHtml(b.recommendedAction || '')}
          </div>
        </div>

        <div class="d-flex flex-wrap gap-2 mt-auto">
          ${proposalBtn}
          <button type="button" class="cp-btn cp-btn-secondary cp-btn-sm" data-cp-open-evidence>
            <i class="ti ti-file-search" aria-hidden="true"></i>
            <span>View Supporting Evidence</span>
          </button>
          <button type="button" class="cp-btn cp-btn-ghost cp-btn-sm" data-cp-copilot-open>
            <i class="ti ti-sparkles text-primary" aria-hidden="true"></i>
            <span>Ask AI Copilot</span>
          </button>
        </div>
      </section>
    `;
  }

  function buildQuickActionsHtml() {
    return `
      <section class="cp-bento-4 card cp-card cp-card-body d-flex flex-column" aria-labelledby="cp-quick-actions-heading">
        <div class="d-flex align-items-center justify-content-between mb-3">
          <h2 id="cp-quick-actions-heading" class="h4 mb-0">Quick Actions</h2>
          <span class="cp-status-pill cp-status-pill--muted">Workspace</span>
        </div>
        <div class="cp-quick-actions-grid my-auto">
          <button type="button" class="cp-btn cp-btn-secondary cp-quick-action-btn" data-cp-action="add-deadline">
            <span><i class="ti ti-calendar-plus me-2 text-warning" aria-hidden="true"></i>Add deadline</span>
            <i class="ti ti-plus cp-text-muted" aria-hidden="true"></i>
          </button>
          <button type="button" class="cp-btn cp-btn-secondary cp-quick-action-btn" data-cp-action="upload-resource">
            <span><i class="ti ti-upload me-2 text-info" aria-hidden="true"></i>Upload document</span>
            <i class="ti ti-chevron-right cp-text-muted" aria-hidden="true"></i>
          </button>
          <button type="button" class="cp-btn cp-btn-secondary cp-quick-action-btn" data-cp-action="generate-plan">
            <span><i class="ti ti-wand me-2 text-success" aria-hidden="true"></i>Generate study plan</span>
            <i class="ti ti-chevron-right cp-text-muted" aria-hidden="true"></i>
          </button>
          <button type="button" class="cp-btn cp-btn-primary cp-quick-action-btn" data-cp-copilot-open>
            <span><i class="ti ti-sparkles me-2" aria-hidden="true"></i>Open AI Copilot</span>
            <span class="cp-kbd">Ctrl+J</span>
          </button>
        </div>
      </section>
    `;
  }

  function buildOverviewHtml(overview) {
    const utils = global.CampusPilot.Utils;
    const o = overview || {};
    const tasks = o.completedTasks || { completed: 0, total: 0, caption: '' };
    const hasTasks = Number(tasks.total) > 0;
    const tasksDisplay = hasTasks ? `${tasks.completed}/${tasks.total}` : 'Not scheduled';
    const tasksCaption = hasTasks
      ? (tasks.caption || 'Scheduled study blocks')
      : 'Ready to generate plan';
    const conflictMetric = o.deadlineConflicts || o.diagnosticGaps || { value: 0, caption: '48h overlapping windows' };

    const cards = [
      { label: 'Active Courses', value: (o.activeCourses && o.activeCourses.value) ?? 0, caption: o.activeCourses?.caption || 'Current semester', icon: 'ti-books', compact: false },
      { label: 'Upcoming Deadlines', value: (o.upcomingDeadlines && o.upcomingDeadlines.value) ?? 0, caption: o.upcomingDeadlines?.caption || 'Tracked deliverables', icon: 'ti-clock-exclamation', compact: false },
      { label: 'Deadline Conflicts', value: conflictMetric.value ?? 0, caption: conflictMetric.caption || '48h overlapping windows', icon: 'ti-alert-triangle', compact: false },
      { label: 'Study Sessions', value: tasksDisplay, caption: tasksCaption, icon: 'ti-circle-check', compact: !hasTasks },
      { label: 'Available Study Time', value: (o.availableStudyHours && o.availableStudyHours.value) || '0h', caption: o.availableStudyHours?.caption || 'Weekly availability', icon: 'ti-hourglass', compact: false },
    ];

    return `
      <section class="cp-overview-strip" aria-label="Academic Overview">
        ${cards.map((c) => `
          <div class="card cp-card cp-stat-card">
            <div class="cp-stat-header">
              <span class="cp-stat-label">${utils.escapeHtml(c.label)}</span>
              <span class="cp-stat-icon"><i class="ti ${c.icon}" aria-hidden="true"></i></span>
            </div>
            <div class="cp-stat-value ${c.compact ? 'cp-stat-value--compact' : ''}">${utils.escapeHtml(c.value)}</div>
            <div class="cp-stat-meta">${utils.escapeHtml(c.caption)}</div>
          </div>
        `).join('')}
      </section>
    `;
  }

  function buildRadarHtml(alerts) {
    const utils = global.CampusPilot.Utils;
    const list = Array.isArray(alerts) ? alerts : [];
    const body = list.length === 0
      ? '<div class="small cp-text-secondary">No prioritized alerts detected.</div>'
      : `<div class="cp-list-stack">
          ${list.map((a) => {
            const pill = SEVERITY_PILL[a.severity] || 'cp-status-pill--muted';
            return `
              <div class="cp-radar-item">
                <div class="d-flex align-items-center justify-content-between gap-2 mb-1">
                  <span class="cp-course-code">${utils.escapeHtml(a.courseCode || 'COURSE')}</span>
                  <span class="cp-status-pill ${pill}">
                    <span class="cp-status-dot" aria-hidden="true"></span>
                    <span>${utils.escapeHtml(a.severity || 'info')}</span>
                  </span>
                </div>
                <div class="fw-medium small mb-1">${utils.escapeHtml(a.description || '')}</div>
                <div class="small cp-text-muted mb-1">Evidence: ${utils.escapeHtml(a.evidence || '—')}</div>
                <div class="small cp-text-secondary">Action: ${utils.escapeHtml(a.recommendedAction || '—')}</div>
              </div>
            `;
          }).join('')}
        </div>`;

    return `
      <section class="cp-bento-6 card cp-card cp-card-body" aria-labelledby="cp-radar-heading">
        <div class="d-flex align-items-center justify-content-between mb-3">
          <h2 id="cp-radar-heading" class="h4 mb-0">Academic Radar Preview</h2>
          <a href="./radar.html" class="cp-btn cp-btn-ghost cp-btn-sm">
            <span>Full Radar</span>
            <i class="ti ti-arrow-right" aria-hidden="true"></i>
          </a>
        </div>
        ${body}
      </section>
    `;
  }

  function buildScheduleHtml(sessions) {
    const utils = global.CampusPilot.Utils;
    const list = Array.isArray(sessions) ? sessions : [];
    const body = list.length === 0
      ? `<div class="cp-schedule-empty">
           <div class="d-flex align-items-center gap-2 mb-1">
             <i class="ti ti-calendar-stats text-info" aria-hidden="true"></i>
             <h3 class="h4 mb-0">Ready to plan your day?</h3>
           </div>
           <p class="small cp-text-secondary mb-3">
             Build focused study sessions from your weekly availability and upcoming deadlines.
           </p>
           <div class="d-flex flex-wrap gap-2">
             <button type="button" class="cp-btn cp-btn-primary cp-btn-sm" data-cp-action="generate-plan">
               <i class="ti ti-wand" aria-hidden="true"></i>
               <span>Generate Study Plan</span>
             </button>
             <a href="./planner.html" class="cp-btn cp-btn-secondary cp-btn-sm">
               <span>Open Smart Planner</span>
               <i class="ti ti-arrow-right" aria-hidden="true"></i>
             </a>
           </div>
         </div>`
      : `<div class="cp-list-stack">
          ${list.map((s) => {
            const isDone = s.status === 'completed' || Boolean(s.is_done);
            const pill = isDone ? 'cp-status-pill--success' : 'cp-status-pill--info';
            const statusLabel = isDone ? 'completed' : (s.status || 'scheduled');
            return `
              <div class="cp-schedule-item ${isDone ? 'is-completed' : ''}">
                <div class="d-flex align-items-center justify-content-between gap-2 mb-1">
                  <div class="d-flex align-items-center gap-2">
                    <span class="cp-schedule-time">${utils.escapeHtml(s.startTime || '')} &ndash; ${utils.escapeHtml(s.endTime || '')}</span>
                    <span class="cp-course-code">${utils.escapeHtml(s.courseCode || 'STUDY')}</span>
                  </div>
                  <span class="cp-status-pill ${pill}">${utils.escapeHtml(statusLabel)}</span>
                </div>
                <div class="d-flex align-items-center justify-content-between gap-2 mt-2">
                  <span class="small fw-medium">${utils.escapeHtml(s.topic || '')}</span>
                  <button
                    type="button"
                    class="cp-btn cp-btn-sm ${isDone ? 'cp-btn-ghost' : 'cp-btn-secondary'}"
                    data-cp-toggle-session="${utils.escapeHtml(s.id)}"
                  >
                    <i class="ti ${isDone ? 'ti-rotate-clockwise' : 'ti-check'}" aria-hidden="true"></i>
                    <span>${isDone ? 'Undo' : 'Complete'}</span>
                  </button>
                </div>
              </div>
            `;
          }).join('')}
        </div>`;

    return `
      <section class="cp-bento-6 card cp-card cp-card-body" aria-labelledby="cp-schedule-heading">
        <div class="d-flex align-items-center justify-content-between mb-3">
          <h2 id="cp-schedule-heading" class="h4 mb-0">Today&apos;s Smart Schedule</h2>
          <a href="./planner.html" class="cp-btn cp-btn-ghost cp-btn-sm">
            <span>Planner</span>
            <i class="ti ti-arrow-right" aria-hidden="true"></i>
          </a>
        </div>
        ${body}
      </section>
    `;
  }

  function buildDeadlinesHtml(deadlines) {
    const utils = global.CampusPilot.Utils;
    const list = Array.isArray(deadlines) ? deadlines : [];
    const body = list.length === 0
      ? '<div class="small cp-text-secondary">No upcoming deadlines recorded.</div>'
      : `<div class="cp-list-stack">
          ${list.map((d) => {
            const pill = PRIORITY_PILL[d.priority] || 'cp-status-pill--muted';
            return `
              <div class="cp-deadline-item">
                <div class="d-flex align-items-center justify-content-between gap-2 mb-1">
                  <span class="fw-medium small">${utils.escapeHtml(d.title)}</span>
                  <span class="cp-status-pill ${pill}">${utils.escapeHtml(d.priority || 'medium')}</span>
                </div>
                <div class="d-flex flex-wrap align-items-center gap-3 small cp-text-secondary">
                  <span class="cp-course-code">${utils.escapeHtml(d.courseCode || 'COURSE')}</span>
                  <span><i class="ti ti-calendar me-1" aria-hidden="true"></i>${utils.escapeHtml(utils.formatDateShort(d.dueDate || d.due_at))}</span>
                  <span><i class="ti ti-clock me-1" aria-hidden="true"></i>${utils.escapeHtml(d.remainingLabel || 'Upcoming')}</span>
                  <span><i class="ti ti-hourglass me-1" aria-hidden="true"></i>Est. ${utils.escapeHtml(d.estimatedEffort || '—')}</span>
                </div>
              </div>
            `;
          }).join('')}
        </div>`;

    return `
      <section class="cp-bento-6 card cp-card cp-card-body" aria-labelledby="cp-deadlines-heading">
        <div class="d-flex align-items-center justify-content-between mb-3">
          <h2 id="cp-deadlines-heading" class="h4 mb-0">Upcoming Deadlines</h2>
          <span class="small cp-text-muted">${list.length} tracked</span>
        </div>
        ${body}
      </section>
    `;
  }

  function buildProgressHtml(progress) {
    const utils = global.CampusPilot.Utils;
    const p = progress || {};
    const tasks = p.weeklyTasks || { completed: 0, remaining: 0 };
    const total = tasks.completed + tasks.remaining;
    const pct = total > 0 ? Math.round((tasks.completed / total) * 100) : 0;

    const taskSummaryHtml = total > 0
      ? `<div class="pt-2 border-top">
           <div class="d-flex justify-content-between small mb-1">
             <span class="cp-text-secondary">Scheduled Study Blocks</span>
             <span class="fw-semibold">${tasks.completed} / ${total} completed (${pct}%)</span>
           </div>
           <div class="cp-progress cp-progress-lg">
             <div class="cp-progress-bar cp-progress-bar--success" id="cp-weekly-task-bar"></div>
           </div>
         </div>`
      : `<div class="pt-2 border-top d-flex align-items-center justify-content-between flex-wrap gap-2 small">
           <span class="cp-text-secondary">No study blocks scheduled yet for this week.</span>
           <a href="./planner.html" class="link-primary text-decoration-none fw-medium">Configure Planner &rarr;</a>
         </div>`;

    return `
      <section class="cp-bento-6 card cp-card cp-card-body d-flex flex-column gap-3" aria-labelledby="cp-progress-heading">
        <div class="d-flex align-items-center justify-content-between">
          <div>
            <h2 id="cp-progress-heading" class="h4 mb-0">Assessment Weight Distribution</h2>
            <div class="small cp-text-muted">${utils.escapeHtml(p.diagnosticNote || 'Course grade weight across upcoming assessments.')}</div>
          </div>
          <a href="./courses.html" class="cp-btn cp-btn-ghost cp-btn-sm">
            <span>My Courses</span>
            <i class="ti ti-arrow-right" aria-hidden="true"></i>
          </a>
        </div>

        <div class="cp-chart-container">
          <canvas id="cp-dashboard-progress-chart" aria-label="Assessment weight distribution by deliverable"></canvas>
        </div>

        ${taskSummaryHtml}
      </section>
    `;
  }

  function renderProgressChart(progress) {
    const canvas = document.getElementById('cp-dashboard-progress-chart');
    const bar = document.getElementById('cp-weekly-task-bar');
    if (bar && progress && progress.weeklyTasks) {
      const total = progress.weeklyTasks.completed + progress.weeklyTasks.remaining;
      const pct = total > 0 ? Math.round((progress.weeklyTasks.completed / total) * 100) : 0;
      bar.style.width = `${pct}%`;
    }

    if (!canvas || typeof global.Chart !== 'function') return;
    if (state.chartInstance) {
      state.chartInstance.destroy();
      state.chartInstance = null;
    }

    const topics = (progress && Array.isArray(progress.diagnosticTopics)) ? progress.diagnosticTopics : [];
    const isLight = document.documentElement.getAttribute('data-bs-theme') === 'light';
    const textColor = isLight ? '#475569' : '#94A3B8';
    const gridColor = isLight ? 'rgba(15, 23, 42, 0.08)' : 'rgba(148, 163, 184, 0.12)';

    state.chartInstance = new global.Chart(canvas, {
      type: 'bar',
      data: {
        labels: topics.map((t) => t.label),
        datasets: [{
          label: (progress && progress.chartTitle) || 'Score (%)',
          data: topics.map((t) => t.accuracyPercent),
          backgroundColor: topics.map((t) => (t.accuracyPercent >= 20 ? '#F59E0B' : '#6366F1')),
          borderRadius: 6,
          barThickness: 18,
        }],
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => `${ctx.parsed.x}%`,
            },
          },
        },
        scales: {
          x: {
            min: 0,
            max: 100,
            ticks: { color: textColor, callback: (v) => `${v}%` },
            grid: { color: gridColor },
          },
          y: {
            ticks: { color: textColor },
            grid: { display: false },
          },
        },
      },
    });
  }

  // Adapt either explicit mock fixture or live FastAPI /api/dashboard response
  function computeWeeklyAvailabilityHours(slots) {
    if (!Array.isArray(slots) || slots.length === 0) return '0h';
    let totalMinutes = 0;
    slots.forEach((s) => {
      if (!s.start_time || !s.end_time) return;
      const [sh, sm] = s.start_time.split(':').map(Number);
      const [eh, em] = s.end_time.split(':').map(Number);
      if (!Number.isNaN(sh) && !Number.isNaN(eh)) {
        totalMinutes += Math.max(0, (eh * 60 + (em || 0)) - (sh * 60 + (sm || 0)));
      }
    });
    const hrs = Math.round((totalMinutes / 60) * 10) / 10;
    return `${hrs}h`;
  }

  function formatRelativeRemaining(dueIso) {
    if (!dueIso) return 'Upcoming';
    const diffMs = new Date(dueIso).getTime() - Date.now();
    if (Number.isNaN(diffMs)) return 'Upcoming';
    const days = Math.ceil(diffMs / 86400000);
    if (days < 0) return `${Math.abs(days)}d ago`;
    if (days === 0) return 'Due today';
    if (days === 1) return '1 day left';
    return `${days} days left`;
  }

  function adaptDashboardPayload(raw, availabilitySlots, healthData) {
    if (raw && raw.briefing && raw.overview) {
      return raw;
    }
    const student = (raw && raw.student) || {};
    const courses = Array.isArray(raw && raw.courses) ? raw.courses : [];
    const deadlines = Array.isArray(raw && raw.upcoming_deadlines)
      ? raw.upcoming_deadlines
      : (Array.isArray(raw && raw.deadlines) ? raw.deadlines : []);
    const planItems = Array.isArray(raw && raw.today_schedule) ? raw.today_schedule : [];
    const studyProgress = (raw && raw.study_progress) || { total: 0, done: 0, percent: 0 };
    const availHours = computeWeeklyAvailabilityHours(availabilitySlots);

    // Derive real deadline proximity alerts from actual upcoming_deadlines
    const sortedDeadlines = deadlines.slice().sort((a, b) => new Date(a.due_at) - new Date(b.due_at));
    const derivedAlerts = [];
    for (let i = 0; i < sortedDeadlines.length - 1; i++) {
      const curr = sortedDeadlines[i];
      const next = sortedDeadlines[i + 1];
      const gapHours = (new Date(next.due_at) - new Date(curr.due_at)) / 3600000;
      if (!Number.isNaN(gapHours) && gapHours <= 48) {
        derivedAlerts.push({
          id: `proximity-${curr.assessment_id || i}`,
          severity: gapHours <= 24 ? 'warning' : 'info',
          courseCode: `${curr.course_code || 'COURSE'} / ${next.course_code || 'COURSE'}`,
          description: `"${curr.title}" and "${next.title}" fall within ${Math.round(gapHours)} hours.`,
          evidence: `Due ${global.CampusPilot.Utils.formatDateShort(curr.due_at)} and ${global.CampusPilot.Utils.formatDateShort(next.due_at)}.`,
          recommendedAction: 'Start preparation ahead of the earlier assessment window.',
        });
      }
    }

    const nextDl = sortedDeadlines[0];
    const agentConnected = healthData && healthData.agent && healthData.agent.connected;

    return {
      student_name: student.full_name || 'Demo Student',
      term: student.semester || 'Active Term',
      intelligenceState: {
        state: agentConnected ? 'completed' : 'idle',
        label: agentConnected ? 'Live Data Loaded' : 'Workspace Ready',
        detail: `${student.program_name || 'Demo Program'} (${student.semester || 'Active Term'}). Agent: ${(healthData && healthData.agent && healthData.agent.name) || 'stub'}.`,
      },
      briefing: {
        greeting: 'Welcome back',
        situation: `${student.program_name || 'Program'} • ${student.semester || 'Current Term'}. Tracking ${courses.length} active course(s), ${deadlines.length} upcoming assessment(s), and ${availHours}/week study availability.`,
        primaryIssue: nextDl
          ? `Next deliverable: ${nextDl.course_code || ''} ${nextDl.title || ''} (${formatRelativeRemaining(nextDl.due_at)}, ${nextDl.weight_percent ?? 0}% course weight).`
          : 'No upcoming deadlines reported.',
        recommendedAction: planItems.length === 0
          ? 'No active study plan scheduled for today. Use Generate Study Plan to build sessions around your availability.'
          : `${studyProgress.done} of ${studyProgress.total} scheduled study sessions completed.`,
        evidence: sortedDeadlines.slice(0, 3).map((d) => ({
          sourceTitle: `${d.course_code || 'COURSE'} — ${d.title}`,
          locator: `${d.type || 'assessment'} • ${d.weight_percent ?? 0}% weight`,
          excerpt: `Due ${global.CampusPilot.Utils.formatDateShort(d.due_at)}`,
        })),
      },
      overview: {
        activeCourses: { value: courses.length, caption: courses.map((c) => c.course_code).join(', ') || 'Current semester' },
        upcomingDeadlines: { value: deadlines.length, caption: nextDl ? `Next: ${formatRelativeRemaining(nextDl.due_at)}` : 'Tracked deliverables' },
        deadlineConflicts: { value: derivedAlerts.length, caption: '48h overlapping windows' },
        completedTasks: { completed: studyProgress.done || 0, total: studyProgress.total || 0, caption: studyProgress.total ? 'Scheduled study blocks' : 'Ready to plan' },
        availableStudyHours: { value: availHours, caption: 'Weekly availability slots' },
      },
      radarAlerts: derivedAlerts,
      todaySchedule: planItems.map((it) => ({
        id: it.id || it.item_id,
        startTime: it.starts_at ? new Date(it.starts_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '',
        endTime: it.ends_at ? new Date(it.ends_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '',
        courseCode: it.course_code || 'STUDY',
        topic: it.title || it.topic || 'Study block',
        status: it.is_done ? 'completed' : 'scheduled',
      })),
      upcomingDeadlines: sortedDeadlines.map((d) => ({
        id: d.assessment_id || d.id,
        title: d.title,
        courseCode: d.course_code || 'COURSE',
        dueDate: d.due_at,
        remainingLabel: formatRelativeRemaining(d.due_at),
        estimatedEffort: d.weight_percent != null ? `${d.weight_percent}% weight` : '—',
        priority: (d.weight_percent >= 20 || d.type === 'midterm' || d.type === 'final') ? 'high' : (d.weight_percent >= 10 ? 'medium' : 'low'),
      })),
      progress: {
        diagnosticNote: 'Share of course grade weight across upcoming deliverables.',
        chartTitle: 'Assessment Weight (%)',
        diagnosticTopics: sortedDeadlines.map((d) => ({
          label: `${d.course_code || ''} ${d.title}`.trim().slice(0, 26),
          accuracyPercent: Number(d.weight_percent || 0),
        })),
        weeklyTasks: { completed: studyProgress.done || 0, remaining: Math.max(0, (studyProgress.total || 0) - (studyProgress.done || 0)) },
      },
    };
  }

  function renderMissionControl() {
    const mount = document.getElementById('cp-page-mount');
    const data = state.data;
    if (!mount || !data) return;

    const intel = data.intelligenceState || { state: 'idle', label: 'Idle', detail: '' };
    setIntelligenceState(intel.state, intel.detail);

    mount.innerHTML = `
      <div class="d-flex flex-column gap-4 cp-fade-in">
        <div class="cp-bento-grid">
          ${buildBriefingHtml(data)}
          ${buildQuickActionsHtml()}
        </div>
        ${buildOverviewHtml(data.overview)}
        <div class="cp-bento-grid">
          ${buildRadarHtml(data.radarAlerts)}
          ${buildScheduleHtml(data.todaySchedule)}
        </div>
        <div class="cp-bento-grid">
          ${buildDeadlinesHtml(data.upcomingDeadlines)}
          ${buildProgressHtml(data.progress)}
        </div>
      </div>
    `;

    renderProgressChart(data.progress);
  }

  function showModal(id, title, bodyHtml, footerHtml) {
    const mount = document.getElementById('cp-dashboard-modal-mount');
    const utils = global.CampusPilot.Utils;
    if (!mount) return null;

    mount.innerHTML = `
      <div class="modal modal-blur fade cp-modal" id="${id}" tabindex="-1" aria-hidden="true">
        <div class="modal-dialog modal-dialog-centered" role="document">
          <div class="modal-content">
            <div class="modal-header">
              <h3 class="modal-title h4">${utils.escapeHtml(title)}</h3>
              <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <div class="modal-body">${bodyHtml}</div>
            <div class="modal-footer">${footerHtml}</div>
          </div>
        </div>
      </div>
    `;

    const el = document.getElementById(id);
    const bs = (global.tabler && (global.tabler.bootstrap || global.tabler)) || global.bootstrap;
    if (bs && bs.Modal) {
      bs.Modal.getOrCreateInstance(el).show();
    }
    return el;
  }

  function hideModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    const bs = (global.tabler && (global.tabler.bootstrap || global.tabler)) || global.bootstrap;
    if (bs && bs.Modal) {
      bs.Modal.getOrCreateInstance(el).hide();
    }
  }

  function openProposalModal() {
    const utils = global.CampusPilot.Utils;
    const p = state.data && state.data.briefing && state.data.briefing.proposal;
    if (!p) return;

    const changesHtml = (p.changes || [])
      .map((c) => `<li class="mb-1">${utils.escapeHtml(c)}</li>`)
      .join('');

    showModal(
      'cp-proposal-modal',
      p.title || 'Schedule Proposal',
      `<p class="cp-text-secondary">${utils.escapeHtml(p.summary || '')}</p>
       <ul class="small mb-0">${changesHtml}</ul>`,
      `<button type="button" class="cp-btn cp-btn-secondary" data-bs-dismiss="modal">Dismiss</button>
       <button type="button" class="cp-btn cp-btn-primary" id="cp-approve-proposal-btn">Approve Proposal</button>`
    );

    $('#cp-approve-proposal-btn').off('click').on('click', async function () {
      setIntelligenceState('processing', 'Submitting study plan request...');
      const res = await global.CampusPilot.API.createStudyPlan({ notes: p.title });
      hideModal('cp-proposal-modal');

      if (!res.ok) {
        setIntelligenceState('awaiting_approval', 'Backend unavailable.');
        global.CampusPilot.UI.toast({
          title: 'Proposal Not Applied',
          message: (res.error && res.error.message) || 'Backend planner endpoint unavailable.',
          variant: 'danger',
        });
        return;
      }

      state.data.intelligenceState = {
        state: 'completed',
        label: 'Completed',
        detail: res.meta && res.meta.synthetic ? 'Recorded in offline mock preview.' : 'Applied on backend.',
      };
      renderMissionControl();
      global.CampusPilot.UI.toast({
        title: 'Study Plan Updated',
        message: 'Study plan request acknowledged.',
        variant: 'success',
      });
    });
  }

  function openEvidenceModal() {
    const utils = global.CampusPilot.Utils;
    const items = (state.data && state.data.briefing && state.data.briefing.evidence) || [];
    const html = items.length === 0
      ? '<p class="cp-text-secondary mb-0">No supporting evidence records attached.</p>'
      : `<div class="cp-list-stack">
          ${items.map((ev) => `
            <div class="cp-citation-card">
              <div class="d-flex justify-content-between gap-2">
                <span class="fw-semibold small">${utils.escapeHtml(ev.sourceTitle)}</span>
                <span class="cp-mono small cp-text-muted">${utils.escapeHtml(ev.locator)}</span>
              </div>
              <blockquote class="cp-citation-quote">${utils.escapeHtml(ev.excerpt)}</blockquote>
            </div>
          `).join('')}
        </div>`;

    showModal(
      'cp-evidence-modal',
      'Supporting Evidence',
      html,
      '<button type="button" class="cp-btn cp-btn-secondary" data-bs-dismiss="modal">Close</button>'
    );
  }

  function openAddDeadlineModal() {
    showModal(
      'cp-add-deadline-modal',
      'Create Deadline (POST /api/deadlines)',
      `<form id="cp-add-deadline-form" class="d-flex flex-column gap-3">
        <div>
          <label class="cp-form-label" for="cp-new-dl-title">Deliverable Title</label>
          <input id="cp-new-dl-title" type="text" class="cp-input" placeholder="e.g. Midterm Review Packet" required />
        </div>
        <div class="row g-2">
          <div class="col-6">
            <label class="cp-form-label" for="cp-new-dl-type">Type</label>
            <select id="cp-new-dl-type" class="cp-select">
              <option value="assignment" selected>Assignment</option>
              <option value="quiz">Quiz</option>
              <option value="midterm">Midterm</option>
              <option value="final">Final</option>
              <option value="project">Project</option>
            </select>
          </div>
          <div class="col-6">
            <label class="cp-form-label" for="cp-new-dl-due">Due Date &amp; Time</label>
            <input id="cp-new-dl-due" type="datetime-local" class="cp-input" required />
          </div>
        </div>
      </form>`,
      `<button type="button" class="cp-btn cp-btn-secondary" data-bs-dismiss="modal">Cancel</button>
       <button type="submit" form="cp-add-deadline-form" class="cp-btn cp-btn-primary">Create Deadline</button>`
    );

    $('#cp-add-deadline-form').off('submit').on('submit', async function (e) {
      e.preventDefault();
      const title = String($('#cp-new-dl-title').val() || '').trim();
      const type = String($('#cp-new-dl-type').val() || 'assignment');
      const dueRaw = String($('#cp-new-dl-due').val() || '');
      const dueAt = dueRaw ? new Date(dueRaw).toISOString() : new Date(Date.now() + 86400000 * 3).toISOString();

      const res = await global.CampusPilot.API.createDeadline({ title, type, due_at: dueAt });
      hideModal('cp-add-deadline-modal');

      if (!res.ok) {
        global.CampusPilot.UI.toast({
          title: 'Deadline Not Created',
          message: (res.error && res.error.message) || 'Backend unavailable.',
          variant: 'danger',
        });
        return;
      }

      if (state.data) {
        state.data.upcomingDeadlines.unshift({
          id: (res.data && res.data.id) || `dl-${Date.now()}`,
          title,
          courseCode: 'COURSE',
          dueDate: dueAt,
          remainingLabel: type,
          estimatedEffort: '—',
          priority: 'medium',
        });
        state.data.overview.upcomingDeadlines.value += 1;
        renderMissionControl();
      }
      global.CampusPilot.UI.toast({
        title: 'Deadline Created',
        message: `${title} submitted to /api/deadlines.`,
        variant: 'success',
      });
    });
  }

  function openUploadResourceModal() {
    showModal(
      'cp-upload-modal',
      'Upload Document (POST /api/documents)',
      `<form id="cp-upload-form" class="d-flex flex-column gap-3">
        <div>
          <label class="cp-form-label" for="cp-upload-course-id">Course UUID</label>
          <input id="cp-upload-course-id" type="text" class="cp-input cp-mono" placeholder="00000000-0000-0000-0000-000000000000" required />
        </div>
        <div>
          <label class="cp-form-label" for="cp-upload-file">Select Document</label>
          <input id="cp-upload-file" type="file" class="cp-input" accept=".pdf,.md,.txt,.docx" required />
        </div>
      </form>`,
      `<button type="button" class="cp-btn cp-btn-secondary" data-bs-dismiss="modal">Cancel</button>
       <button type="submit" form="cp-upload-form" class="cp-btn cp-btn-primary">Upload</button>`
    );

    $('#cp-upload-form').off('submit').on('submit', async function (e) {
      e.preventDefault();
      const courseId = String($('#cp-upload-course-id').val() || '').trim();
      const fileInput = document.getElementById('cp-upload-file');
      const file = fileInput && fileInput.files && fileInput.files[0];
      if (!file) return;

      const formData = new FormData();
      formData.append('course_id', courseId);
      formData.append('file', file);
      formData.append('title', file.name);

      const res = await global.CampusPilot.API.uploadDocument(formData);
      hideModal('cp-upload-modal');

      global.CampusPilot.UI.toast({
        title: res.ok ? 'Document Uploaded' : 'Upload Failed',
        message: res.ok
          ? `"${file.name}" submitted via multipart/form-data.`
          : (res.error && res.error.message) || 'Backend upload unavailable.',
        variant: res.ok ? 'success' : 'danger',
      });
    });
  }

  async function loadDashboard() {
    renderLoadingSkeleton();
    const cfg = global.CampusPilot.Config;
    const api = global.CampusPilot.API;

    const [healthRes, dashRes, availRes] = await Promise.all([
      api.health(),
      api.getDashboardSummary(),
      api.getAvailability(),
    ]);

    state.health = healthRes.ok ? healthRes.data : null;

    if (!dashRes.ok || !dashRes.data) {
      if (!cfg.USE_MOCKS) {
        renderBackendErrorState(dashRes.error, state.health);
      } else {
        renderBackendErrorState(dashRes.error, null);
      }
      return;
    }

    const availSlots = availRes.ok && Array.isArray(availRes.data) ? availRes.data : [];
    const adapted = adaptDashboardPayload(dashRes.data, availSlots, state.health);
    const hasData = adapted.briefing ||
      (adapted.upcomingDeadlines && adapted.upcomingDeadlines.length > 0) ||
      (adapted.todaySchedule && adapted.todaySchedule.length > 0);

    if (!hasData) {
      renderEmptyState();
      return;
    }

    state.data = adapted;
    renderMissionControl();
  }

  function bindDashboardEvents() {
    $(document).off('click.cpDash').on('click.cpDash', '[data-cp-retry]', loadDashboard);
    $(document).off('click.cpProp').on('click.cpProp', '[data-cp-open-proposal]', openProposalModal);
    $(document).off('click.cpEvid').on('click.cpEvid', '[data-cp-open-evidence]', openEvidenceModal);

    $(document).off('click.cpActions').on('click.cpActions', '[data-cp-action]', async function () {
      const action = $(this).attr('data-cp-action');
      if (action === 'add-deadline') openAddDeadlineModal();
      else if (action === 'upload-resource') openUploadResourceModal();
      else if (action === 'generate-plan') {
        setIntelligenceState('planning', 'Generating study plan...');
        const res = await global.CampusPilot.API.createStudyPlan({});
        setIntelligenceState(res.ok ? 'completed' : 'idle', 'Plan request finished.');
        if (res.ok) {
          global.CampusPilot.UI.toast({
            title: 'Study Plan Generated',
            message: 'Study sessions scheduled from your availability.',
            variant: 'success',
          });
          await loadDashboard();
        } else {
          global.CampusPilot.UI.toast({
            title: 'Unable to Generate Plan',
            message: (res.error && res.error.message) || 'Study planner could not create a schedule right now.',
            variant: 'danger',
          });
        }
      }
    });

    $(document).off('click.cpSessionToggle').on('click.cpSessionToggle', '[data-cp-toggle-session]', async function () {
      const id = $(this).attr('data-cp-toggle-session');
      if (!state.data || !Array.isArray(state.data.todaySchedule)) return;
      const item = state.data.todaySchedule.find((s) => s.id === id);
      if (!item) return;

      const nextDone = item.status !== 'completed';
      const res = await global.CampusPilot.API.updatePlanItem(id, { is_done: nextDone });
      if (!res.ok) {
        global.CampusPilot.UI.toast({
          title: 'Update Failed',
          message: (res.error && res.error.message) || 'Could not update session item.',
          variant: 'danger',
        });
        return;
      }

      item.status = nextDone ? 'completed' : 'scheduled';
      const delta = nextDone ? 1 : -1;
      if (state.data.overview && state.data.overview.completedTasks) {
        state.data.overview.completedTasks.completed = Math.max(0, state.data.overview.completedTasks.completed + delta);
      }
      if (state.data.progress && state.data.progress.weeklyTasks) {
        state.data.progress.weeklyTasks.completed = Math.max(0, state.data.progress.weeklyTasks.completed + delta);
        state.data.progress.weeklyTasks.remaining = Math.max(0, state.data.progress.weeklyTasks.remaining - delta);
      }
      renderMissionControl();
    });

    $('#cp-dashboard-state-select').off('change').on('change', function () {
      const mode = $(this).val();
      if (mode === 'empty') renderEmptyState();
      else if (mode === 'error') renderBackendErrorState({ code: 'SIMULATED_ERROR', message: 'Simulated error state.' }, state.health);
      else loadDashboard();
    });

    $(document).off('click.cpDashTheme').on('click.cpDashTheme', '[data-cp-theme-toggle]', function () {
      setTimeout(() => {
        if (state.data && state.data.progress) {
          renderProgressChart(state.data.progress);
        }
      }, 20);
    });
  }

  $(async function () {
    const layout = global.CampusPilot.Layout;
    const session = await layout.initAppShell({ activePage: 'dashboard' });
    state.session = session;
    bindDashboardEvents();
    await loadDashboard();
  });
})(window, window.jQuery);
