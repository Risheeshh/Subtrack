export const TOKEN_STORAGE_KEY = 'subtrack_token';
export const UNAUTHORIZED_EVENT = 'subtrack:unauthorized';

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

export const BILLING_CYCLES = ['weekly', 'monthly', 'quarterly', 'yearly'];
export const DEFAULT_BILLING_CYCLE = 'monthly';

export const SUBSCRIPTION_STATUS = Object.freeze({
  TRIAL: 'trial',
  ACTIVE: 'active',
  PAUSED: 'paused',
  CANCELLED: 'cancelled',
});

export const SUBSCRIPTION_STATUSES = Object.values(SUBSCRIPTION_STATUS);
export const DEFAULT_SUBSCRIPTION_CATEGORY = 'Other';
export const DEFAULT_SUBSCRIPTION_STATUS = SUBSCRIPTION_STATUS.ACTIVE;
