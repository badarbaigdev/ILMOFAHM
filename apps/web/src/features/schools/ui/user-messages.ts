/**
 * End-user copy for the school console (owners, staff, teachers).
 * Avoid developer jargon — platform operators may use technical messaging elsewhere.
 */

export const schoolUserMessages = {
  tryAgainShortly:
    "We couldn't load this page right now. Please wait a moment and try again.",

  planBillingRefreshHint:
    "Some plan details may be out of date. Refresh the page, or contact ILMOFAHM support if you need help.",

  planBillingDefaultPlan: (planName: string) =>
    `Your school is on the ${planName} plan. If that doesn't look right, refresh the page or contact support.`,

  planBillingRequestHistoryUnavailable:
    "We couldn't load your previous plan requests right now. You can still submit a new upgrade or downgrade below.",

  planBillingChangesLater:
    "Upgrade and downgrade requests will appear here once your school's plan is fully active. Try refreshing the page, or contact ILMOFAHM support.",

  leaveLoadFailed:
    "We couldn't load leave requests right now. Please try again in a moment.",

  examsLoadFailed:
    "We couldn't load examinations right now. Please try again in a moment.",

  inventoryLoadFailed:
    "We couldn't load inventory right now. Please try again in a moment.",

  publicListingUnavailable:
    "Public school listing isn't available right now. Please try again later or contact ILMOFAHM support.",
} as const;
