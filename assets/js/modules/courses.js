/**
 * My Courses & Academic Recommendations Module (courses.html)
 *
 * Connects to confirmed backend endpoints:
 * - GET /api/courses
 * - GET /api/courses/{course_id}
 * - GET /api/documents?course_id=...
 * - GET /api/notes?course_id=...
 * - GET /api/enrollment/proposals
 * - POST /api/enrollment/recommendations
 */
(function (global, $) {
  'use strict';

  async function loadCourses() {
    const layout = global.CampusPilot.Layout;
    const api = global.CampusPilot.API;
    const utils = global.CampusPilot.Utils;
    const mount = '#cp-page-mount';

    layout.renderModuleLoading(mount, 'Loading enrolled courses');

    const [coursesRes, proposalsRes] = await Promise.all([
      api.getCourses(false),
      api.listEnrollmentProposals(),
    ]);

    if (!coursesRes.ok) {
      layout.renderModuleError(mount, {
        title: 'Unable to Load Courses',
        endpoint: 'GET /api/courses',
        code: coursesRes.error && coursesRes.error.code,
        message: coursesRes.error && coursesRes.error.message,
      });
      return;
    }

    const raw = coursesRes.data;
    const list = Array.isArray(raw) ? raw : (raw && Array.isArray(raw.courses) ? raw.courses : []);

    if (list.length === 0) {
      layout.renderModuleEmpty(mount, {
        title: 'No courses found',
        message: 'No active courses were returned by GET /api/courses.',
      });
      return;
    }

    const proposals = proposalsRes.ok && Array.isArray(proposalsRes.data) ? proposalsRes.data : [];

    const cardsHtml = list.map((c) => {
      const code = c.course_code || c.code || 'COURSE';
      const title = c.course_title || c.title || c.name || 'Untitled Course';
      const credits = c.credits != null ? `${c.credits} Credits` : 'Enrolled';
      const metaParts = [
        c.instructor ? `Instructor: ${c.instructor}` : '',
        c.section ? `Sec ${c.section}` : '',
        c.semester_name || c.term || '',
        c.upcoming_deadlines != null ? `${c.upcoming_deadlines} deadlines` : '',
      ].filter(Boolean);
      const id = c.course_id || c.id || '';

      return `
        <div class="cp-bento-4 card cp-card cp-card-interactive cp-course-card">
          <div class="d-flex align-items-center justify-content-between gap-2">
            <span class="cp-course-code">${utils.escapeHtml(code)}</span>
            <span class="cp-status-pill cp-status-pill--primary">${utils.escapeHtml(credits)}</span>
          </div>
          <h3 class="cp-course-title">${utils.escapeHtml(title)}</h3>
          <div class="cp-course-meta">
            ${metaParts.map((m) => `<span>${utils.escapeHtml(m)}</span>`).join('')}
          </div>
          ${id ? `
            <div class="mt-auto pt-2">
              <button type="button" class="cp-btn cp-btn-secondary cp-btn-sm" data-cp-course-detail="${utils.escapeHtml(id)}">
                Inspect Course Details
              </button>
            </div>
          ` : ''}
        </div>
      `;
    }).join('');

    const proposalsHtml = proposals.length === 0
      ? '<div class="small cp-text-secondary">No enrollment proposals recorded on /api/enrollment/proposals.</div>'
      : proposals.map((p) => `
          <div class="cp-radar-item d-flex justify-content-between align-items-center">
            <span class="small fw-medium">Proposal ${utils.escapeHtml(p.id || '')}</span>
            <span class="cp-status-pill cp-status-pill--info">${utils.escapeHtml(p.status || 'draft')}</span>
          </div>
        `).join('');

    document.querySelector(mount).innerHTML = `
      <div class="d-flex flex-column gap-4 cp-fade-in">
        <div class="cp-bento-grid">${cardsHtml}</div>
        <div class="card cp-card cp-card-body">
          <div class="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
            <div>
              <h3 class="h4 mb-1">Enrollment Recommendations (<code class="cp-mono small">POST /api/enrollment/recommendations</code>)</h3>
              <p class="small cp-text-secondary mb-0">Request schedule-checked course recommendations based on your interests and credit cap.</p>
            </div>
          </div>
          <form id="cp-rec-form" class="row g-2 align-items-end mb-3">
            <div class="col-md-6">
              <label for="cp-rec-interests" class="form-label small cp-text-secondary mb-1">Academic Interests (comma-separated)</label>
              <input id="cp-rec-interests" type="text" class="form-control cp-input" placeholder="e.g. systems, algorithms, math" value="systems, algorithms">
            </div>
            <div class="col-md-3">
              <label for="cp-rec-credits" class="form-label small cp-text-secondary mb-1">Max Credits</label>
              <input id="cp-rec-credits" type="number" class="form-control cp-input" min="3" max="24" value="12">
            </div>
            <div class="col-md-3 d-grid">
              <button type="submit" id="cp-rec-submit" class="cp-btn cp-btn-primary">
                <i class="ti ti-sparkles"></i> Recommend Courses
              </button>
            </div>
          </form>
          <div id="cp-rec-results" class="small cp-text-secondary">
            Submit interests and credit limit to query live course recommendations.
          </div>
        </div>
        <div class="card cp-card cp-card-body">
          <h3 class="h4 mb-3">Enrollment Proposals (<code class="cp-mono small">GET /api/enrollment/proposals</code>)</h3>
          <div class="cp-list-stack">${proposalsHtml}</div>
        </div>
        <div id="cp-course-detail-panel"></div>
      </div>
    `;
  }

  async function runEnrollmentRecommendations() {
    const api = global.CampusPilot.API;
    const utils = global.CampusPilot.Utils;
    const resultsEl = document.getElementById('cp-rec-results');
    const submitBtn = document.getElementById('cp-rec-submit');
    if (!resultsEl) return;

    const rawInterests = (document.getElementById('cp-rec-interests')?.value || '').trim();
    const interests = rawInterests
      ? rawInterests.split(',').map((s) => s.trim()).filter(Boolean)
      : [];
    const maxCreditsRaw = parseInt(document.getElementById('cp-rec-credits')?.value || '12', 10);
    const maxCredits = Number.isFinite(maxCreditsRaw) ? Math.min(24, Math.max(3, maxCreditsRaw)) : 12;

    if (submitBtn) submitBtn.disabled = true;
    resultsEl.innerHTML = `
      <div class="cp-indeterminate-track mb-2" role="progressbar" aria-label="Fetching course recommendations">
        <div class="cp-indeterminate-bar"></div>
      </div>
      <div class="small cp-text-secondary">Checking semester catalog, prerequisites, and seat availability...</div>
    `;

    const res = await api.getEnrollmentRecommendations({
      interests: interests.length ? interests : undefined,
      max_credits: maxCredits,
    });

    if (submitBtn) submitBtn.disabled = false;

    if (!res.ok || !res.data) {
      resultsEl.innerHTML = `
        <div class="cp-error-banner">
          <div class="fw-semibold text-danger">Unable to retrieve enrollment recommendations</div>
          <div class="small cp-text-secondary mt-1">${utils.escapeHtml((res.error && res.error.message) || 'Backend error')}</div>
        </div>
      `;
      return;
    }

    const d = res.data;
    const rec = Array.isArray(d.recommended) ? d.recommended : [];
    const notRec = Array.isArray(d.not_recommended) ? d.not_recommended : [];

    resultsEl.innerHTML = `
      <div class="d-flex flex-column gap-3 cp-fade-in">
        <div class="d-flex flex-wrap align-items-center justify-content-between gap-2">
          <span class="small cp-text-secondary">${utils.escapeHtml(d.note || 'Recommendations computed from catalog and prerequisite rules.')}</span>
          <span class="cp-status-pill cp-status-pill--primary">${utils.escapeHtml(`${d.total_credits ?? 0} / ${d.max_credits ?? maxCredits} Credits`)}</span>
        </div>
        <div class="row g-3">
          <div class="col-md-6">
            <div class="small fw-semibold mb-2">Recommended (${rec.length})</div>
            <div class="cp-list-stack">
              ${rec.length ? rec.map((item) => `
                <div class="cp-citation-card">
                  <div class="d-flex justify-content-between align-items-center gap-2">
                    <span class="fw-semibold small">${utils.escapeHtml(item.course_code || '')} &mdash; ${utils.escapeHtml(item.course_title || '')}</span>
                    <span class="cp-status-pill cp-status-pill--success">${utils.escapeHtml(`${item.credits ?? '-'} cr`)}</span>
                  </div>
                  <div class="small cp-text-secondary mt-1">${utils.escapeHtml(item.reason || '')}</div>
                  <div class="small cp-text-muted mt-1">
                    ${item.section ? `Sec ${utils.escapeHtml(item.section)}` : ''}${item.seats_left != null ? ` &middot; ${utils.escapeHtml(String(item.seats_left))} seats left` : ''}
                  </div>
                </div>
              `).join('') : '<div class="small cp-text-secondary">No matching courses within current constraints.</div>'}
            </div>
          </div>
          <div class="col-md-6">
            <div class="small fw-semibold mb-2">Not Recommended / Ineligible (${notRec.length})</div>
            <div class="cp-list-stack">
              ${notRec.length ? notRec.map((item) => `
                <div class="cp-citation-card">
                  <div class="d-flex justify-content-between align-items-center gap-2">
                    <span class="fw-semibold small">${utils.escapeHtml(item.course_code || '')} &mdash; ${utils.escapeHtml(item.course_title || '')}</span>
                    <span class="cp-status-pill cp-status-pill--muted">${utils.escapeHtml(`${item.credits ?? '-'} cr`)}</span>
                  </div>
                  <div class="small cp-text-secondary mt-1">${utils.escapeHtml(item.reason || '')}</div>
                </div>
              `).join('') : '<div class="small cp-text-secondary">None excluded.</div>'}
            </div>
          </div>
        </div>
      </div>
    `;
  }

  async function inspectCourseDetail(courseId) {
    const api = global.CampusPilot.API;
    const utils = global.CampusPilot.Utils;
    const panel = document.getElementById('cp-course-detail-panel');
    if (!panel || !courseId) return;

    panel.innerHTML = '<div class="card cp-card cp-card-body small cp-text-secondary">Loading course details, documents, and notes...</div>';

    const [detailRes, docsRes, notesRes] = await Promise.all([
      api.getCourseDetail(courseId),
      api.listDocuments(courseId),
      api.listNotes(courseId),
    ]);

    if (!detailRes.ok) {
      panel.innerHTML = `<div class="cp-alert-card cp-alert-card--danger"><i class="ti ti-alert-circle cp-alert-card-icon"></i><div class="small">${utils.escapeHtml((detailRes.error && detailRes.error.message) || 'Unable to load course detail.')}</div></div>`;
      return;
    }

    const d = detailRes.data || {};
    const docs = docsRes.ok && Array.isArray(docsRes.data) ? docsRes.data : [];
    const notes = notesRes.ok && Array.isArray(notesRes.data) ? notesRes.data : [];
    const detailCode = d.course_code || d.code || '';
    const detailTitle = d.course_title || d.title || 'Course Detail';
    const detailMeta = [
      d.instructor ? `Instructor: ${d.instructor}` : '',
      d.section ? `Section ${d.section}` : '',
      d.credits != null ? `${d.credits} credits` : '',
      d.semester_name || '',
    ].filter(Boolean).join(' • ');

    panel.innerHTML = `
      <div class="card cp-card cp-card-body cp-fade-in">
        <div class="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">
          <h3 class="h4 mb-0">${utils.escapeHtml(detailCode)} &mdash; ${utils.escapeHtml(detailTitle)}</h3>
          <button type="button" class="cp-btn cp-btn-secondary cp-btn-sm" data-cp-ask-course-copilot="${utils.escapeHtml(courseId)}">
            <i class="ti ti-sparkles"></i> Ask Copilot about Course
          </button>
        </div>
        <p class="small cp-text-secondary mb-3">${utils.escapeHtml(d.description || detailMeta || 'Retrieved from GET /api/courses/{course_id}.')}</p>
        <div class="row g-3">
          <div class="col-md-6">
            <div class="small fw-semibold mb-1">Course Documents (${docs.length})</div>
            <div class="small cp-text-secondary">${docs.length ? docs.map((doc) => utils.escapeHtml(doc.title || doc.filename || doc.id)).join(', ') : 'No documents uploaded.'}</div>
          </div>
          <div class="col-md-6">
            <div class="small fw-semibold mb-1">Revision Notes (${notes.length})</div>
            <div class="small cp-text-secondary">${notes.length ? notes.map((n) => utils.escapeHtml(n.topic || n.id)).join(', ') : 'No revision notes generated.'}</div>
          </div>
        </div>
      </div>
    `;
  }

  $(async function () {
    const layout = global.CampusPilot.Layout;
    await layout.initAppShell({ activePage: 'courses' });

    $(document).off('click.cpCoursesRetry').on('click.cpCoursesRetry', '[data-cp-module-retry]', loadCourses);
    $(document).off('click.cpCourseDetail').on('click.cpCourseDetail', '[data-cp-course-detail]', function () {
      inspectCourseDetail($(this).attr('data-cp-course-detail'));
    });
    $(document).off('click.cpAskCourseCopilot').on('click.cpAskCourseCopilot', '[data-cp-ask-course-copilot]', function () {
      const courseId = $(this).attr('data-cp-ask-course-copilot');
      if (global.CampusPilot.Copilot && typeof global.CampusPilot.Copilot.open === 'function') {
        global.CampusPilot.Copilot.open({
          kind: 'general',
          courseId,
          prompt: 'Summarize key concepts and upcoming deadlines for this course.',
        });
      }
    });
    $(document).off('submit.cpRecForm').on('submit.cpRecForm', '#cp-rec-form', function (e) {
      e.preventDefault();
      runEnrollmentRecommendations();
    });

    await loadCourses();
  });
})(window, window.jQuery);
