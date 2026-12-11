export const SUBSCRIPTION_CATEGORIES = [
  'Entertainment',
  'Music',
  'Productivity',
  'Cloud/Dev Tools',
  'Fitness',
  'Education',
  'News',
  'Shopping',
  'Utilities',
  'Other',
];

export const BILLING_CYCLE = Object.freeze({
  WEEKLY: 'weekly',
  MONTHLY: 'monthly',
  QUARTERLY: 'quarterly',
  YEARLY: 'yearly',
});

export const BILLING_CYCLES = Object.values(BILLING_CYCLE);

export const SUBSCRIPTION_STATUS = Object.freeze({
  TRIAL: 'trial',
  ACTIVE: 'active',
  PAUSED: 'paused',
  CANCELLED: 'cancelled',
});

export const SUBSCRIPTION_STATUSES = Object.values(SUBSCRIPTION_STATUS);

export const TRANSITION_STATUSES = [
  SUBSCRIPTION_STATUS.ACTIVE,
  SUBSCRIPTION_STATUS.PAUSED,
  SUBSCRIPTION_STATUS.CANCELLED,
];

export const ALERT_TYPE = Object.freeze({
  RENEWAL: 'renewal',
  TRIAL_ENDING: 'trial_ending',
});

export const ALERT_SEVERITY = Object.freeze({
  URGENT: 'urgent',
  SOON: 'soon',
});
