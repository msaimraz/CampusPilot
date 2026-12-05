/**
 * Onboarding Page Module (onboarding.html)
 */
(function (global, $) {
  'use strict';

  $(async function () {
    const auth = global.CampusPilot.Auth;
    const api = global.CampusPilot.API;
    const layout = global.CampusPilot.Layout;

    const session = await auth.requireAuth();
    if (!session) return;

    const response = await api.getOnboardingStatus();
    const stepsCompleted = response.ok && response.data ? response.data.completedSteps.length : 0;

    layout.renderFoundationCard('#cp-page-mount', {
      title: 'Academic Onboarding Shell',
      summary: 'Guided academic term, course import, and privacy consent setup.',
      endpoint: 'GET /api/v1/onboarding/status',
      isSynthetic: response.meta && response.meta.synthetic,
      statusText: response.ok
        ? `Mock status loaded (${stepsCompleted} steps tracked)`
        : 'Failed to load onboarding status',
    });
  });
})(window, window.jQuery);

