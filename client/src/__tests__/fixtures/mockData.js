/**
 * Client test fixtures mirroring the backend contracts exactly:
 *
 * - Subscription objects mirror the server `withBillingFields` list shape:
 *   the Mongoose fields (`_id`, `user`, `name`, `category`, `amount`,
 *   `billingCycle`, `startDate`, `status`, `trialEndsAt`,
 *   `reminderDaysBefore`, `paymentMethod`, `url`, `notes`, `cancelledAt`)
 *   plus the computed `nextBillingDate`, `daysUntilNextBilling`,
 *   `monthlyCost`, `yearlyCost`. Dates are ISO strings, as received over JSON.
 * - `mockSummary` mirrors GET /api/summary's `data` payload.
 * - `mockUser` mirrors the serialized user returned by the auth endpoints.
 *
 * Values are consistent with server/tests/fixtures/sampleData.js so totals
 * match the integration suite's expectations. Dates are computed relative
 * to the day the tests run.
 */

function daysFromNowISO(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(0, 0, 0, 0);
  return date.toISOString();
}

export const mockUser = {
  id: '507f1f77bcf86cd799439011',
  name: 'Aarav Sharma',
  email: 'aarav.sharma@example.com',
  currency: 'INR',
};

export const mockSession = {
  token: 'header.payload.signature',
  user: mockUser,
};

export const mockNetflix = {
  _id: '65f1a2b3c4d5e6f708192a01',
  user: mockUser.id,
  name: 'Netflix',
  category: 'Entertainment',
  amount: 649,
  billingCycle: 'monthly',
  startDate: daysFromNowISO(-45),
  status: 'active',
  reminderDaysBefore: 3,
  paymentMethod: 'HDFC Credit Card',
  url: 'https://www.netflix.com',
  notes: 'Premium plan, 4K, 4 screens',
  nextBillingDate: daysFromNowISO(12),
  daysUntilNextBilling: 12,
  monthlyCost: 649,
  yearlyCost: 7788,
};

export const mockSpotify = {
  _id: '65f1a2b3c4d5e6f708192a02',
  user: mockUser.id,
  name: 'Spotify Premium',
  category: 'Music',
  amount: 1199,
  billingCycle: 'yearly',
  startDate: daysFromNowISO(-200),
  status: 'active',
  reminderDaysBefore: 7,
  paymentMethod: 'UPI AutoPay',
  url: 'https://www.spotify.com',
  notes: 'Individual plan, billed yearly',
  nextBillingDate: daysFromNowISO(165),
  daysUntilNextBilling: 165,
  monthlyCost: 1199 / 12,
  yearlyCost: 1199,
};

export const mockMealKit = {
  _id: '65f1a2b3c4d5e6f708192a03',
  user: mockUser.id,
  name: 'Weekly Tiffin Service',
  category: 'Other',
  amount: 999,
  billingCycle: 'weekly',
  startDate: daysFromNowISO(-3),
  status: 'active',
  reminderDaysBefore: 3,
  paymentMethod: 'UPI',
  notes: 'Mon-Fri lunch tiffin, weekly plan',
  nextBillingDate: daysFromNowISO(4),
  daysUntilNextBilling: 4,
  monthlyCost: 4329,
  yearlyCost: 51948,
};

export const mockUrgentRenewal = {
  _id: '65f1a2b3c4d5e6f708192a04',
  user: mockUser.id,
  name: 'YouTube Premium',
  category: 'Entertainment',
  amount: 129,
  billingCycle: 'monthly',
  startDate: daysFromNowISO(1),
  status: 'active',
  reminderDaysBefore: 3,
  paymentMethod: 'UPI AutoPay',
  url: 'https://www.youtube.com',
  notes: 'Renews tomorrow - expect an urgent alert',
  nextBillingDate: daysFromNowISO(1),
  daysUntilNextBilling: 1,
  monthlyCost: 129,
  yearlyCost: 1548,
};

export const mockSoonRenewal = {
  _id: '65f1a2b3c4d5e6f708192a05',
  user: mockUser.id,
  name: 'Notion Plus',
  category: 'Productivity',
  amount: 450,
  billingCycle: 'monthly',
  startDate: daysFromNowISO(3),
  status: 'active',
  reminderDaysBefore: 7,
  paymentMethod: 'Visa ending 4242',
  url: 'https://www.notion.so',
  notes: 'Renews in 3 days - expect a soon alert',
  nextBillingDate: daysFromNowISO(3),
  daysUntilNextBilling: 3,
  monthlyCost: 450,
  yearlyCost: 5400,
};

export const mockTrialActive = {
  _id: '65f1a2b3c4d5e6f708192a06',
  user: mockUser.id,
  name: 'MasterClass Trial',
  category: 'Education',
  amount: 499,
  billingCycle: 'monthly',
  startDate: daysFromNowISO(-5),
  status: 'trial',
  trialEndsAt: daysFromNowISO(2),
  reminderDaysBefore: 3,
  url: 'https://www.masterclass.com',
  notes: 'Free trial ends in 2 days - expect a trial_ending alert',
  nextBillingDate: daysFromNowISO(2),
  daysUntilNextBilling: 2,
  monthlyCost: 499,
  yearlyCost: 5988,
};

export const mockPausedSub = {
  _id: '65f1a2b3c4d5e6f708192a07',
  user: mockUser.id,
  name: 'Audible',
  category: 'Entertainment',
  amount: 399,
  billingCycle: 'monthly',
  startDate: daysFromNowISO(-40),
  status: 'paused',
  reminderDaysBefore: 3,
  paymentMethod: 'Amazon Pay',
  url: 'https://www.audible.in',
  notes: 'Paused until travel is over',
  nextBillingDate: daysFromNowISO(20),
  daysUntilNextBilling: 20,
  monthlyCost: 399,
  yearlyCost: 4788,
};

export const mockCancelledSub = {
  _id: '65f1a2b3c4d5e6f708192a08',
  user: mockUser.id,
  name: 'NordVPN',
  category: 'Utilities',
  amount: 2999,
  billingCycle: 'yearly',
  startDate: daysFromNowISO(-300),
  status: 'cancelled',
  cancelledAt: daysFromNowISO(-10),
  reminderDaysBefore: 3,
  paymentMethod: 'PayPal',
  url: 'https://nordvpn.com',
  notes: 'Cancelled - switched to another provider',
  nextBillingDate: daysFromNowISO(65),
  daysUntilNextBilling: 65,
  monthlyCost: 2999 / 12,
  yearlyCost: 2999,
};

export const mockSubscriptions = [
  mockNetflix,
  mockSpotify,
  mockMealKit,
  mockUrgentRenewal,
  mockSoonRenewal,
  mockTrialActive,
  mockPausedSub,
  mockCancelledSub,
];

/** GET /api/summary `data` for the seed used in the integration suite. */
export const mockSummary = {
  subscriptionCount: 7,
  monthlyTotal: 5557,
  yearlyTotal: 66684,
  activeCount: 4,
  trialCount: 1,
  pendingAfterTrials: 499,
  byCategory: [
    { category: 'Entertainment', monthly: 778, count: 2 },
    { category: 'Other', monthly: 4329, count: 1 },
    { category: 'Productivity', monthly: 450, count: 1 },
  ],
  alerts: [
    {
      subscriptionId: mockUrgentRenewal._id,
      name: 'YouTube Premium',
      type: 'renewal',
      date: daysFromNowISO(1),
      daysLeft: 1,
      amount: 129,
      severity: 'urgent',
    },
    {
      subscriptionId: mockTrialActive._id,
      name: 'MasterClass Trial',
      type: 'trial_ending',
      date: daysFromNowISO(2),
      daysLeft: 2,
      amount: 499,
      severity: 'soon',
    },
    {
      subscriptionId: mockSoonRenewal._id,
      name: 'Notion Plus',
      type: 'renewal',
      date: daysFromNowISO(3),
      daysLeft: 3,
      amount: 450,
      severity: 'soon',
    },
  ],
  recentlyPaid: [
    {
      subscriptionId: '65f1a2b3c4d5e6f708192a09',
      name: 'Paid subscription sample',
      amount: 220,
      billingCycle: 'monthly',
      paidAt: daysFromNowISO(-2),
    },
    {
      subscriptionId: '65f1a2b3c4d5e6f708192a0a',
      name: 'Earlier payment sample',
      amount: 1500,
      billingCycle: 'yearly',
      paidAt: daysFromNowISO(-6),
    },
  ],
};

export const mockEmptySummary = {
  subscriptionCount: 0,
  monthlyTotal: 0,
  yearlyTotal: 0,
  activeCount: 0,
  trialCount: 0,
  pendingAfterTrials: 0,
  byCategory: [],
  alerts: [],
  recentlyPaid: [],
};

/** Axios-shaped server error, as read by getServerErrorMessage(). */
export const mockServerError = {
  response: {
    status: 500,
    data: {
      success: false,
      error: { message: 'Unable to load your summary. Please retry.' },
    },
  },
  message: 'Request failed with status code 500',
};
