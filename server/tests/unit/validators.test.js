import { describe, expect, it } from 'vitest';
import { loginSchema, registerSchema } from '../../src/validators/auth.validators.js';
import {
  createSubscriptionSchema,
  listSubscriptionsQuerySchema,
  subscriptionIdSchema,
  subscriptionStatusSchema,
  updateSubscriptionSchema,
} from '../../src/validators/subscription.validators.js';
import {
  cancelledSub,
  expiredTrial,
  jan31Anchor,
  netflix,
  soonRenewal,
  spotify,
  trialActive,
  urgentRenewal,
  userA,
  userALogin,
  userB,
  userBLogin,
} from '../fixtures/sampleData.js';

const issuePaths = (result) =>
  result.error.issues.map((issue) => issue.path.join('.'));

describe('registerSchema', () => {
  it('accepts valid payloads for userA and userB', () => {
    expect(registerSchema.safeParse(userA).success).toBe(true);
    expect(registerSchema.safeParse(userB).success).toBe(true);
  });

  it('lowercases email during parsing', () => {
    const result = registerSchema.parse({ ...userA, email: 'AARAV@EXAMPLE.COM' });
    expect(result.email).toBe('aarav@example.com');
  });

  it.each([
    ['blank name', { ...userA, name: '   ' }],
    ['missing name', { email: userA.email, password: userA.password }],
    ['name over 80 chars', { ...userA, name: 'a'.repeat(81) }],
    ['invalid email', { ...userA, email: 'not-an-email' }],
    ['missing email', { name: userA.name, password: userA.password }],
    ['short password (< 8 chars)', { ...userA, password: 'short' }],
    ['password over 72 bytes', { ...userA, password: 'a'.repeat(73) }],
    ['missing password', { name: userA.name, email: userA.email }],
  ])('rejects %s', (_label, payload) => {
    expect(registerSchema.safeParse(payload).success).toBe(false);
  });

  it('strips unknown keys instead of rejecting them', () => {
    // registerSchema is intentionally not .strict() (unlike the
    // subscription schemas): extra keys are dropped, not an error.
    const result = registerSchema.parse({ ...userA, role: 'admin' });
    expect(result).not.toHaveProperty('role');
  });
});

describe('loginSchema', () => {
  it('accepts valid payloads for userA and userB', () => {
    expect(loginSchema.safeParse(userALogin).success).toBe(true);
    expect(loginSchema.safeParse(userBLogin).success).toBe(true);
  });

  it('allows a 1-char password (length rules only apply at registration)', () => {
    expect(loginSchema.safeParse({ email: userA.email, password: 'x' }).success).toBe(true);
  });

  it.each([
    ['invalid email', { email: 'nope', password: 'x' }],
    ['empty password', { email: userA.email, password: '' }],
    ['missing password', { email: userA.email }],
    ['missing email', { password: 'x' }],
  ])('rejects %s', (_label, payload) => {
    expect(loginSchema.safeParse(payload).success).toBe(false);
  });
});

describe('createSubscriptionSchema — valid payloads', () => {
  it.each(['netflix', 'spotify', 'trialActive', 'urgentRenewal'])(
    'accepts %s',
    (name) => {
      const fixtures = { netflix, spotify, trialActive, urgentRenewal };
      expect(createSubscriptionSchema.safeParse(fixtures[name]).success).toBe(true);
    },
  );

  it('applies defaults: status active, reminderDaysBefore 3', () => {
    const rest = { ...netflix };
    delete rest.status;
    delete rest.reminderDaysBefore;
    const result = createSubscriptionSchema.parse(rest);
    expect(result.status).toBe('active');
    expect(result.reminderDaysBefore).toBe(3);
  });
});

describe('createSubscriptionSchema — strictness (.strict())', () => {
  it('rejects unknown extra field `user`', () => {
    const result = createSubscriptionSchema.safeParse({
      ...netflix,
      user: '507f1f77bcf86cd799439011',
    });
    expect(result.success).toBe(false);
    expect(result.error.issues[0].code).toBe('unrecognized_keys');
    expect(result.error.issues[0].message).toContain('"user"');
  });

  it('rejects the Mongoose-only `cancelledAt` key (see cancelledSub fixture)', () => {
    const result = createSubscriptionSchema.safeParse(cancelledSub);
    expect(result.success).toBe(false);
    expect(result.error.issues[0].code).toBe('unrecognized_keys');
    expect(result.error.issues[0].message).toContain('"cancelledAt"');
  });
});

describe('createSubscriptionSchema — field constraints', () => {
  it('rejects negative amount', () => {
    const result = createSubscriptionSchema.safeParse({ ...netflix, amount: -1 });
    expect(result.success).toBe(false);
    expect(issuePaths(result)).toContain('amount');
  });

  it('rejects NaN amount', () => {
    expect(createSubscriptionSchema.safeParse({ ...netflix, amount: NaN }).success).toBe(false);
  });

  it('rejects invalid billingCycle', () => {
    const result = createSubscriptionSchema.safeParse({ ...netflix, billingCycle: 'daily' });
    expect(result.success).toBe(false);
    expect(issuePaths(result)).toContain('billingCycle');
  });

  it('rejects invalid category', () => {
    const result = createSubscriptionSchema.safeParse({ ...netflix, category: 'Games' });
    expect(result.success).toBe(false);
    expect(issuePaths(result)).toContain('category');
  });

  it('rejects blank name', () => {
    const result = createSubscriptionSchema.safeParse({ ...netflix, name: '   ' });
    expect(result.success).toBe(false);
    expect(issuePaths(result)).toContain('name');
  });

  it.each([
    ['below range (-1)', -1],
    ['above range (31)', 31],
    ['non-integer (2.5)', 2.5],
  ])('rejects reminderDaysBefore %s', (_label, value) => {
    const result = createSubscriptionSchema.safeParse({ ...netflix, reminderDaysBefore: value });
    expect(result.success).toBe(false);
    expect(issuePaths(result)).toContain('reminderDaysBefore');
  });

  it.each([
    ['boundary 0', 0],
    ['boundary 30', 30],
  ])('accepts reminderDaysBefore at %s', (_label, value) => {
    expect(
      createSubscriptionSchema.safeParse({ ...netflix, reminderDaysBefore: value }).success,
    ).toBe(true);
  });
});

describe('createSubscriptionSchema — trial date rules', () => {
  it('rejects status trial without trialEndsAt', () => {
    const rest = { ...trialActive };
    delete rest.trialEndsAt;
    const result = createSubscriptionSchema.safeParse({ ...rest, status: 'trial' });
    expect(result.success).toBe(false);
    expect(issuePaths(result)).toContain('trialEndsAt');
    expect(result.error.issues[0].message).toContain('required');
  });

  it('rejects the expiredTrial fixture (trialEndsAt in the past)', () => {
    const result = createSubscriptionSchema.safeParse(expiredTrial);
    expect(result.success).toBe(false);
    expect(issuePaths(result)).toContain('trialEndsAt');
    expect(result.error.issues[0].message).toContain('after today');
  });

  it('rejects trialEndsAt on or before startDate', () => {
    const result = createSubscriptionSchema.safeParse({
      ...trialActive,
      trialEndsAt: trialActive.startDate,
    });
    expect(result.success).toBe(false);
    expect(issuePaths(result)).toContain('trialEndsAt');
  });

  it('allows trialEndsAt to be omitted for non-trial statuses', () => {
    expect(createSubscriptionSchema.safeParse(netflix).success).toBe(true);
    expect(createSubscriptionSchema.safeParse(soonRenewal).success).toBe(true);
  });
});

describe('updateSubscriptionSchema', () => {
  it('accepts a single-field partial update without injecting defaults', () => {
    // Regression: reminderDaysBefore has a .default(3) in the shared field
    // set. If that default leaks into updates, every PATCH silently resets
    // a custom reminder window to 3. The parsed result must contain only
    // the fields the client actually sent.
    const result = updateSubscriptionSchema.parse({ name: 'Spotify Family' });
    expect(result).toEqual({ name: 'Spotify Family' });
  });

  it('rejects an empty update body', () => {
    // Regression: the "at least one field" guard used to be dead code
    // because the reminderDaysBefore default made {} parse to
    // { reminderDaysBefore: 3 }, which passed the length check.
    const result = updateSubscriptionSchema.safeParse({});
    expect(result.success).toBe(false);
  });

  it('keeps an explicitly provided reminderDaysBefore, including 0', () => {
    expect(updateSubscriptionSchema.parse({ reminderDaysBefore: 0 }).reminderDaysBefore).toBe(0);
    expect(updateSubscriptionSchema.parse({ reminderDaysBefore: 30 }).reminderDaysBefore).toBe(30);
  });

  it('rejects invalid values in partial updates', () => {
    expect(updateSubscriptionSchema.safeParse({ amount: -5 }).success).toBe(false);
    expect(updateSubscriptionSchema.safeParse({ billingCycle: 'daily' }).success).toBe(false);
    expect(updateSubscriptionSchema.safeParse({ reminderDaysBefore: 99 }).success).toBe(false);
  });

  it('rejects unknown keys (.strict())', () => {
    const result = updateSubscriptionSchema.safeParse({ user: '507f1f77bcf86cd799439011' });
    expect(result.success).toBe(false);
  });

  it('rejects status changes — status is not an updatable field', () => {
    expect(updateSubscriptionSchema.safeParse({ status: 'paused' }).success).toBe(false);
  });

  it('rejects a past trialEndsAt (same rule as create)', () => {
    // Regression: update had no trial refine, so a trial end date in the
    // past validated here. (updateSubscription() re-validates the merged
    // document via createSubscriptionSchema, but the update schema itself
    // should reject it too.)
    expect(updateSubscriptionSchema.safeParse({ trialEndsAt: new Date(2020, 0, 1) }).success).toBe(false);
    expect(issuePaths(updateSubscriptionSchema.safeParse({ trialEndsAt: new Date(2020, 0, 1) }))).toContain('trialEndsAt');
  });

  it('accepts a future trialEndsAt', () => {
    expect(updateSubscriptionSchema.safeParse({ trialEndsAt: trialActive.trialEndsAt }).success).toBe(true);
  });
});

describe('subscriptionStatusSchema', () => {
  it.each(['active', 'paused', 'cancelled'])('accepts transition to %s', (status) => {
    expect(subscriptionStatusSchema.safeParse({ status }).success).toBe(true);
  });

  it('rejects transition to trial (trials are only set at creation)', () => {
    const result = subscriptionStatusSchema.safeParse({ status: 'trial' });
    expect(result.success).toBe(false);
    expect(issuePaths(result)).toContain('status');
  });

  it('rejects extra keys (.strict())', () => {
    expect(subscriptionStatusSchema.safeParse({ status: 'active', name: 'x' }).success).toBe(false);
  });
});

describe('subscriptionIdSchema', () => {
  it('accepts a 24-char hex ObjectId string', () => {
    expect(subscriptionIdSchema.safeParse({ id: '507f1f77bcf86cd799439011' }).success).toBe(true);
  });

  it.each([
    ['too short', 'abc'],
    ['non-hex characters', 'zzzzzzzzzzzzzzzzzzzzzzzz'],
    ['missing id', undefined],
  ])('rejects %s', (_label, id) => {
    expect(subscriptionIdSchema.safeParse({ id }).success).toBe(false);
  });
});

describe('listSubscriptionsQuerySchema', () => {
  it('applies defaults sort=nextBilling, order=asc', () => {
    const result = listSubscriptionsQuerySchema.parse({});
    expect(result.sort).toBe('nextBilling');
    expect(result.order).toBe('asc');
  });

  it('rejects invalid sort/order/status values', () => {
    expect(listSubscriptionsQuerySchema.safeParse({ sort: 'newest' }).success).toBe(false);
    expect(listSubscriptionsQuerySchema.safeParse({ order: 'up' }).success).toBe(false);
    expect(listSubscriptionsQuerySchema.safeParse({ status: 'pending' }).success).toBe(false);
  });

  it('accepts the jan31Anchor fixture filters shape', () => {
    expect(
      listSubscriptionsQuerySchema.safeParse({ status: 'active', category: jan31Anchor.category }).success,
    ).toBe(true);
  });
});
