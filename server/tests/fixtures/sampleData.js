/**
 * Sample fixtures for server tests.
 *
 * Field names mirror the actual schemas:
 * - server/src/models/User.js
 * - server/src/models/Subscription.js
 * - server/src/validators/auth.validators.js (registerSchema / loginSchema)
 * - server/src/validators/subscription.validators.js (createSubscriptionSchema)
 *
 * Subscription fixtures are plain payloads matching createSubscriptionSchema:
 * they intentionally omit `user` (the API derives it from the auth token and
 * the Zod schema is .strict()). When seeding via Mongoose, attach it:
 *   Subscription.create({ ...fixture, user: userAId })
 * For plain-object unit tests, note buildSummary reads `subscription._id`
 * (present on Mongoose documents), so spread an _id in if needed.
 *
 * Dates are computed relative to the day the tests run, except jan31Anchor,
 * which is a fixed historical anchor (Jan 31, 2024) for month-end tests.
 */

// ---------------------------------------------------------------------------
// Users
// ---------------------------------------------------------------------------

export const userAId = '507f1f77bcf86cd799439011';
export const userBId = '507f1f77bcf86cd799439012';

/** Valid registerSchema payload: { name, email, password }. */
export const userA = {
  name: 'Aarav Sharma',
  email: 'aarav.sharma@example.com',
  password: 'Aarav@12345',
};

export const userB = {
  name: 'Priya Nair',
  email: 'priya.nair@example.com',
  password: 'Priya#67890',
};

/** Valid loginSchema payloads: { email, password }. */
export const userALogin = { email: userA.email, password: userA.password };
export const userBLogin = { email: userB.email, password: userB.password };

export const sampleUsers = [userA, userB];

// ---------------------------------------------------------------------------
// Date helpers (calendar-day arithmetic, relative to today)
// ---------------------------------------------------------------------------

function startOfToday() {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  return date;
}

function addDays(date, days) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

const today = startOfToday();
const daysFromNow = (days) => addDays(today, days);
const daysAgo = (days) => addDays(today, -days);

// ---------------------------------------------------------------------------
// Subscriptions — baseline active (one per billing cycle)
// ---------------------------------------------------------------------------

export const netflix = {
  name: 'Netflix',
  category: 'Entertainment',
  amount: 649,
  billingCycle: 'monthly',
  startDate: daysAgo(45),
  status: 'active',
  reminderDaysBefore: 3,
  paymentMethod: 'HDFC Credit Card',
  url: 'https://www.netflix.com',
  notes: 'Premium plan, 4K, 4 screens',
};

export const spotify = {
  name: 'Spotify Premium',
  category: 'Music',
  amount: 1199,
  billingCycle: 'yearly',
  startDate: daysAgo(200),
  status: 'active',
  reminderDaysBefore: 7,
  paymentMethod: 'UPI AutoPay',
  url: 'https://www.spotify.com',
  notes: 'Individual plan, billed yearly',
};

export const mealKit = {
  name: 'Weekly Tiffin Service',
  category: 'Other',
  amount: 999,
  billingCycle: 'weekly',
  startDate: daysAgo(3),
  status: 'active',
  reminderDaysBefore: 3,
  paymentMethod: 'UPI',
  notes: 'Mon-Fri lunch tiffin, weekly plan',
};

export const cultfit = {
  name: 'Cult.fit Pass',
  category: 'Fitness',
  amount: 4500,
  billingCycle: 'quarterly',
  startDate: daysAgo(80),
  status: 'active',
  reminderDaysBefore: 3,
  paymentMethod: 'ICICI Credit Card',
  url: 'https://www.cult.fit',
  notes: 'Quarterly all-access pass',
};

// ---------------------------------------------------------------------------
// Subscriptions — alert windows (summary.service.js)
//
// A renewal alert fires when 0 <= daysLeft <= reminderDaysBefore, with
// severity "urgent" when daysLeft <= 1, otherwise "soon". The startDates
// below are chosen so getNextBillingDate lands on the intended day
// regardless of when the tests run.
// ---------------------------------------------------------------------------

/** Renews tomorrow (daysLeft = 1) -> "urgent" renewal alert. */
export const urgentRenewal = {
  name: 'YouTube Premium',
  category: 'Entertainment',
  amount: 129,
  billingCycle: 'monthly',
  startDate: daysFromNow(1),
  status: 'active',
  reminderDaysBefore: 3,
  paymentMethod: 'UPI AutoPay',
  url: 'https://www.youtube.com',
  notes: 'Renews tomorrow - expect an urgent alert',
};

/** Renews in 3 days, reminderDaysBefore = 7 -> "soon" renewal alert. */
export const soonRenewal = {
  name: 'Notion Plus',
  category: 'Productivity',
  amount: 450,
  billingCycle: 'monthly',
  startDate: daysFromNow(3),
  status: 'active',
  reminderDaysBefore: 7,
  paymentMethod: 'Visa ending 4242',
  url: 'https://www.notion.so',
  notes: 'Renews in 3 days - expect a soon alert',
};

// ---------------------------------------------------------------------------
// Subscriptions — trials
// ---------------------------------------------------------------------------

/**
 * Valid trial (trialEndsAt after today and after startDate, so it passes
 * createSubscriptionSchema). Ends in 2 days -> "trial_ending" alert.
 */
export const trialActive = {
  name: 'MasterClass Trial',
  category: 'Education',
  amount: 499,
  billingCycle: 'monthly',
  startDate: daysAgo(5),
  status: 'trial',
  trialEndsAt: daysFromNow(2),
  reminderDaysBefore: 3,
  url: 'https://www.masterclass.com',
  notes: 'Free trial ends in 2 days - expect a trial_ending alert',
};

/**
 * DB-level fixture only: trialEndsAt is in the past, which
 * createSubscriptionSchema rejects. Seed via Mongoose (not the API) to test
 * syncTrialConversions, which flips expired trials to active and sets
 * startDate = trialEndsAt.
 */
export const expiredTrial = {
  name: 'ChatGPT Plus Trial',
  category: 'Productivity',
  amount: 1699,
  billingCycle: 'monthly',
  startDate: daysAgo(20),
  status: 'trial',
  trialEndsAt: daysAgo(3),
  reminderDaysBefore: 3,
  paymentMethod: 'Visa ending 4242',
  url: 'https://chatgpt.com',
  notes: 'Trial expired 3 days ago - awaiting conversion sync',
};

// ---------------------------------------------------------------------------
// Subscriptions — paused / cancelled
// ---------------------------------------------------------------------------

export const pausedSub = {
  name: 'Audible',
  category: 'Entertainment',
  amount: 399,
  billingCycle: 'monthly',
  startDate: daysAgo(40),
  status: 'paused',
  reminderDaysBefore: 3,
  paymentMethod: 'Amazon Pay',
  url: 'https://www.audible.in',
  notes: 'Paused until travel is over',
};

/**
 * `cancelledAt` is a Mongoose-only field set by the status-transition
 * service; it is not part of createSubscriptionSchema. Seed via Mongoose,
 * or omit it when posting a create payload.
 */
export const cancelledSub = {
  name: 'NordVPN',
  category: 'Utilities',
  amount: 2999,
  billingCycle: 'yearly',
  startDate: daysAgo(300),
  status: 'cancelled',
  cancelledAt: daysAgo(10),
  reminderDaysBefore: 3,
  paymentMethod: 'PayPal',
  url: 'https://nordvpn.com',
  notes: 'Cancelled - switched to another provider',
};

// ---------------------------------------------------------------------------
// Subscriptions — month-end anchor
// ---------------------------------------------------------------------------

/**
 * Jan 31 billing anchor: monthly anniversaries are calculated from the
 * original anchor (clamped to Feb 28/29, Apr 30, ...). Pass an explicit
 * `today` to getNextBillingDate/buildSummary to exercise this.
 */
export const jan31Anchor = {
  name: 'DigitalOcean',
  category: 'Cloud/Dev Tools',
  amount: 549,
  billingCycle: 'monthly',
  startDate: new Date(2024, 0, 31),
  status: 'active',
  reminderDaysBefore: 3,
  paymentMethod: 'Visa ending 4242',
  url: 'https://www.digitalocean.com',
  notes: 'Anchored on the 31st - month-end billing edge case',
};

// ---------------------------------------------------------------------------
// Aggregate
// ---------------------------------------------------------------------------

export const sampleSubscriptions = [
  netflix,
  spotify,
  mealKit,
  cultfit,
  urgentRenewal,
  soonRenewal,
  trialActive,
  expiredTrial,
  pausedSub,
  cancelledSub,
  jan31Anchor,
];
