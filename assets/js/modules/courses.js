/**
 * My Courses & Academic Recommendations Module (courses.html)
 *
 * Connects to confirmed backend endpoints:
 * - GET /api/courses
 * - GET /api/courses/{course_id}
 * - GET /api/documents?course_id=...
 * - GET /api/notes?course_id=...
 * - GET /api/enrollment/proposals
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
          <h3 class="h4 mb-3">Enrollment Proposals (<code class="cp-mono small">GET /api/enrollment/proposals</code>)</h3>
          <div class="cp-list-stack">${proposalsHtml}</div>
        </div>
        <div id="cp-course-detail-panel"></div>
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
        <h3 class="h4 mb-2">${utils.escapeHtml(detailCode)} &mdash; ${utils.escapeHtml(detailTitle)}</h3>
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

    await loadCourses();
  });
})(window, window.jQuery);
