// Cleaner/utils/resolveOnboardingRoute.js
/**
 * Given the response from `getOnboardingStatus`, return which screen to
 * navigate to next. Returns:
 *   'dashboard'      – fully approved, can access app
 *   'pendingReview'  – submitted, awaiting admin action
 *   'step2'          – needs photo
 *   'step3'          – needs bio
 *   'step4'          – needs documents
 *   'step5'          – needs training
 *   null             – no meaningful next step (caller should stay put)
 *
 * Mirrors RootNavigator's own decision tree so every deep-link and holding
 * screen agrees with the initial route the app chose at launch.
 */
export const resolveOnboardingRoute = status => {
  if (!status) return null;

  const onboarding = status.onboarding_status ?? {};
  const canAccessApp =
    status.can_access_app === 1 || status.can_access_app === true;

  const needsBioUpdate =
    onboarding.bio_data === 1 || onboarding.bio_data === true;
  const needsDocumentUpdate =
    onboarding.document_upload === 1 || onboarding.document_upload === true;
  const trainingDone =
    status.training_status === 1 || status.training_status === true;

  // Fully approved + no pending updates → dashboard
  if (
    canAccessApp &&
    onboarding.status === 'approved' &&
    (!onboarding.needs_update ||
      onboarding.needs_update === false ||
      onboarding.needs_update === 0) &&
    !needsBioUpdate &&
    !needsDocumentUpdate
  ) {
    return 'dashboard';
  }

  // Training done + no other update flags → dashboard
  if (canAccessApp && trainingDone && !needsBioUpdate && !needsDocumentUpdate) {
    return 'dashboard';
  }

  // Admin flagged bio / avatar → step2 (avatar) or step3 (bio)
  if (needsBioUpdate) {
    const requiredFields = Array.isArray(onboarding.required_bio_fields)
      ? onboarding.required_bio_fields
      : [];
    if (requiredFields.includes('avatar')) return 'step2';
    return 'step3';
  }

  // Admin flagged docs only → step4
  if (needsDocumentUpdate) return 'step4';

  // Initial onboarding incomplete (resumed user with no flags)
  const required = Array.isArray(onboarding.required_bio_fields)
    ? onboarding.required_bio_fields
    : [];
  if (required.length && required.includes('avatar')) return 'step2';
  if (!trainingDone) return 'step5';

  // Nothing to do → still waiting on review
  return 'pendingReview';
};

export default resolveOnboardingRoute;