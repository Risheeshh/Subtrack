import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import app from '../../src/app.js';
import Subscription from '../../src/models/Subscription.js';
import { getNextBillingDate } from '../../src/services/billing.service.js';
import User from '../../src/models/User.js';
import {
  cancelledSub,
  expiredTrial,
  mealKit,
  netflix,
  pausedSub,
  soonRenewal,
  spotify,
  trialActive,
  urgentRenewal,
  userA,
  userAId,
  userB,
  userBId,
} from '../fixtures/sampleData.js';

const agent = request.agent(app);

// Users are seeded directly (bcrypt hash precomputed once, then re-inserted
// after each test's collection wipe) and tokens minted with the test
// JWT_SECRET. This gives both users stable ids/tokens without burning the
// /api/auth rate-limit budget (10 req / 15 min / IP) — the HTTP
// register/login flows themselves are covered in auth.test.js.
let tokenA;
let tokenB;
let authA;
let hashA;
let hashB;

beforeAll(async () => {
  [hashA, hashB] = await Promise.all([
    bcrypt.hash(userA.password, 12),
    bcrypt.hash(userB.password, 12),
  ]);
  tokenA = jwt.sign({ sub: userAId }, process.env.JWT_SECRET, { expiresIn: '1h' });
  tokenB = jwt.sign({ sub: userBId }, process.env.JWT_SECRET, { expiresIn: '1h' });
  authA = { Authorization: `Bearer ${tokenA}` };
});

// Re-seed both users after the harness wipes collections between tests
// (setup.js's beforeEach runs first — hooks run in registration order).
beforeEach(async () => {
  await User.insertMany([
    { _id: userAId, name: userA.name, email: userA.email, passwordHash: hashA },
    { _id: userBId, name: userB.name, email: userB.email, passwordHash: hashB },
  ]);
});

const post = (path, token) => agent.post(path).set('Authorization', `Bearer ${token}`);
const get = (path, token) => agent.get(path).set('Authorization', `Bearer ${token}`);
const patch = (path, token) => agent.patch(path).set('Authorization', `Bearer ${token}`);
const del = (path, token) => agent.delete(path).set('Authorization', `Bearer ${token}`);

const dataOf = (res) => res.body.data;
const findByName = (list, name) => list.find((s) => s.name === name);

describe('POST /api/subscriptions — create & strict boundary', () => {
  it.each([
    ['netflix', netflix],
    ['spotify', spotify],
    ['trialActive', trialActive],
    ['urgentRenewal', urgentRenewal],
  ])('creates %s (201) and binds user from the JWT', async (_label, fixture) => {
    const res = await post('/api/subscriptions', tokenA).send(fixture);

    expect(res.status).toBe(201);
    expect(dataOf(res)).toMatchObject({
      name: fixture.name,
      user: userAId,
      status: fixture.status,
      billingCycle: fixture.billingCycle,
    });
    expect(typeof dataOf(res)._id).toBe('string');

    const stored = await Subscription.findById(dataOf(res)._id);
    expect(stored.user.toString()).toBe(userAId);
  });

  it('rejects an unknown `user` field with 400 (ownership comes from the JWT)', async () => {
    const res = await post('/api/subscriptions', tokenA).send({
      ...netflix,
      user: userBId,
    });

    expect(res.status).toBe(400);
    expect(res.body.error.message).toBe('Invalid request data');
    expect(res.body.error.details?.map((d) => d.message).join(' ')).toContain('"user"');
  });

  it('rejects the Mongoose-only `cancelledAt` field with 400', async () => {
    const res = await post('/api/subscriptions', tokenA).send(cancelledSub);

    expect(res.status).toBe(400);
    expect(res.body.error.details?.map((d) => d.message).join(' ')).toContain('"cancelledAt"');
  });

  it('rejects expiredTrial (trialEndsAt in the past) with 400', async () => {
    const res = await post('/api/subscriptions', tokenA).send(expiredTrial);

    expect(res.status).toBe(400);
    expect(res.body.error.details?.map((d) => d.field)).toContain('trialEndsAt');
    expect(await Subscription.countDocuments()).toBe(0);
  });

  it('returns 401 without a token', async () => {
    const res = await agent.post('/api/subscriptions').send(netflix);
    expect(res.status).toBe(401);
  });
});

describe('GET /api/subscriptions — list, filter, fetch', () => {
  beforeEach(async () => {
    await Subscription.insertMany([
      { ...netflix, user: userAId },
      { ...spotify, user: userAId },
      { ...trialActive, user: userAId },
      { ...pausedSub, user: userAId },
      { ...mealKit, user: userBId },
    ]);
  });

  it('returns only the caller\'s subscriptions', async () => {
    const res = await get('/api/subscriptions', tokenA);

    expect(res.status).toBe(200);
    const names = dataOf(res).map((s) => s.name).sort();
    expect(names).toEqual(['Audible', 'MasterClass Trial', 'Netflix', 'Spotify Premium']);
    expect(dataOf(res).every((s) => s.user === userAId)).toBe(true);
  });

  it('filters by status', async () => {
    const res = await get('/api/subscriptions?status=active', tokenA);
    expect(res.status).toBe(200);
    expect(dataOf(res).map((s) => s.name).sort()).toEqual(['Netflix', 'Spotify Premium']);
  });

  it('filters by category', async () => {
    const res = await get('/api/subscriptions?category=Education', tokenA);
    expect(res.status).toBe(200);
    expect(dataOf(res).map((s) => s.name)).toEqual(['MasterClass Trial']);
  });

  it('filters by case-insensitive search on name', async () => {
    const res = await get('/api/subscriptions?search=net', tokenA);
    expect(res.status).toBe(200);
    expect(dataOf(res).map((s) => s.name)).toEqual(['Netflix']);
  });

  it('rejects the unsupported billingCycle query param with 400 (strict schema)', async () => {
    // listSubscriptionsQuerySchema is .strict() and defines no billingCycle
    // key, so the param is rejected rather than honored.
    const res = await get('/api/subscriptions?billingCycle=weekly', tokenA);
    expect(res.status).toBe(400);
  });

  it('rejects an invalid status filter with 400', async () => {
    const res = await get('/api/subscriptions?status=pending', tokenA);
    expect(res.status).toBe(400);
  });

  it('sorts by name when sort=name&order=asc', async () => {
    const res = await get('/api/subscriptions?sort=name&order=asc', tokenA);
    expect(dataOf(res).map((s) => s.name)).toEqual([
      'Audible',
      'MasterClass Trial',
      'Netflix',
      'Spotify Premium',
    ]);
  });

  it('GET /:id returns 200 with computed billing fields for the owner', async () => {
    const created = await Subscription.create({ ...netflix, user: userAId });

    const res = await get(`/api/subscriptions/${created._id}`, tokenA);

    expect(res.status).toBe(200);
    expect(dataOf(res).name).toBe('Netflix');
    expect(dataOf(res).monthlyCost).toBe(649);
    expect(dataOf(res).nextBillingDate).toBeTruthy();
    expect(typeof dataOf(res).daysUntilNextBilling).toBe('number');
  });

  it('GET /:id returns 404 for a well-formed but nonexistent id', async () => {
    const res = await get('/api/subscriptions/507f1f77bcf86cd799439099', tokenA);
    expect(res.status).toBe(404);
  });

  it('GET /:id returns 400 for a malformed id', async () => {
    const res = await get('/api/subscriptions/not-an-id', tokenA);
    expect(res.status).toBe(400);
  });
});

describe('PATCH /api/subscriptions/:id — update', () => {
  let spotifyId;

  beforeEach(async () => {
    const created = await Subscription.create({ ...spotify, user: userAId });
    spotifyId = created._id.toString();
  });

  it('updates editable fields and persists them', async () => {
    const res = await patch(`/api/subscriptions/${spotifyId}`, tokenA).send({
      name: 'Spotify Family',
      amount: 1499,
    });

    expect(res.status).toBe(200);
    expect(dataOf(res)).toMatchObject({ name: 'Spotify Family', amount: 1499 });

    const fetched = await get(`/api/subscriptions/${spotifyId}`, tokenA);
    expect(dataOf(fetched)).toMatchObject({ name: 'Spotify Family', amount: 1499 });
  });

  it('clears paid-through state when the billing schedule changes', async () => {
    const paidThrough = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000);
    await Subscription.findByIdAndUpdate(spotifyId, {
      paidThrough,
      lastPaidAt: new Date(),
    });

    const res = await patch(`/api/subscriptions/${spotifyId}`, tokenA).send({
      billingCycle: 'monthly',
    });

    expect(res.status).toBe(200);
    const stored = await Subscription.findById(spotifyId);
    expect(stored.paidThrough).toBeUndefined();
    expect(stored.lastPaidAt).toBeInstanceOf(Date);
  });

  it('does not clobber reminderDaysBefore when it is not sent (regression)', async () => {
    // spotify.reminderDaysBefore is 7. A PATCH that omits the field must
    // not reset it to the create-default of 3.
    const res = await patch(`/api/subscriptions/${spotifyId}`, tokenA).send({
      name: 'Spotify Duo',
    });

    expect(res.status).toBe(200);
    expect(dataOf(res).reminderDaysBefore).toBe(7);
  });

  it('rejects an empty update body with 400', async () => {
    const res = await patch(`/api/subscriptions/${spotifyId}`, tokenA).send({});
    expect(res.status).toBe(400);
  });

  it('rejects unknown fields (user reassignment) with 400', async () => {
    const res = await patch(`/api/subscriptions/${spotifyId}`, tokenA).send({
      user: userBId,
    });
    expect(res.status).toBe(400);
  });

  it('rejects invalid values with 400', async () => {
    const res = await patch(`/api/subscriptions/${spotifyId}`, tokenA).send({
      amount: -1,
    });
    expect(res.status).toBe(400);
  });

  it('rejects a past trialEndsAt with 400', async () => {
    const res = await patch(`/api/subscriptions/${spotifyId}`, tokenA).send({
      trialEndsAt: expiredTrial.trialEndsAt,
    });
    expect(res.status).toBe(400);
    expect(res.body.error.details?.map((d) => d.field)).toContain('trialEndsAt');
  });

  it('does not support PUT (no PUT route -> 404)', async () => {
    const res = await agent
      .put(`/api/subscriptions/${spotifyId}`)
      .set(authA)
      .send({ name: 'Nope' });
    expect(res.status).toBe(404);
  });
});

describe('PATCH /api/subscriptions/:id/status — transitions', () => {
  let subId;

  beforeEach(async () => {
    const created = await Subscription.create({ ...netflix, user: userAId });
    subId = created._id.toString();
  });

  const setStatus = (status, token = tokenA) =>
    patch(`/api/subscriptions/${subId}/status`, token).send({ status });

  it('pauses an active subscription', async () => {
    const res = await setStatus('paused');
    expect(res.status).toBe(200);
    expect(dataOf(res).status).toBe('paused');
  });

  it('cancelling sets cancelledAt; reactivating to active clears it', async () => {
    const cancelled = await setStatus('cancelled');
    expect(cancelled.status).toBe(200);
    expect(dataOf(cancelled).status).toBe('cancelled');
    expect(dataOf(cancelled).cancelledAt).toBeTruthy();

    const reactivated = await setStatus('active');
    expect(reactivated.status).toBe(200);
    expect(dataOf(reactivated).status).toBe('active');
    expect(dataOf(reactivated).cancelledAt).toBeFalsy();
  });

  it('activating a trial anchors billing to its trial end date', async () => {
    const trial = await Subscription.create({
      ...trialActive,
      user: userAId,
    });

    const res = await patch(`/api/subscriptions/${trial._id}/status`, tokenA)
      .send({ status: 'active' });

    expect(res.status).toBe(200);
    expect(dataOf(res).status).toBe('active');
    expect(new Date(dataOf(res).startDate).getTime()).toBe(
      new Date(trialActive.trialEndsAt).getTime(),
    );
    expect(new Date(dataOf(res).nextBillingDate).getTime()).toBe(
      new Date(trialActive.trialEndsAt).getTime(),
    );

    const stored = await Subscription.findById(trial._id);
    expect(stored.startDate.getTime()).toBe(
      new Date(trialActive.trialEndsAt).getTime(),
    );
  });

  it('re-cancelling keeps the original cancelledAt', async () => {
    const first = await setStatus('cancelled');
    const second = await setStatus('cancelled');

    expect(second.status).toBe(200);
    expect(dataOf(second).cancelledAt).toBe(dataOf(first).cancelledAt);
  });

  it('rejects pausing a cancelled subscription with 400', async () => {
    await setStatus('cancelled');
    const res = await setStatus('paused');
    expect(res.status).toBe(400);
    expect(res.body.error.message).toContain('Reactivate');
  });

  it('rejects transition to trial with 400 (not a valid transition target)', async () => {
    const res = await setStatus('trial');
    expect(res.status).toBe(400);
  });
});

describe('POST /api/subscriptions/:id/paid', () => {
  it('marks an active billing period paid and advances the anchored cycle', async () => {
    const startDate = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000);
    const subscription = await Subscription.create({
      ...netflix,
      startDate,
      user: userAId,
    });
    const dueDate = getNextBillingDate(
      startDate,
      subscription.billingCycle,
      new Date(),
    );

    const res = await post(`/api/subscriptions/${subscription._id}/paid`, tokenA);

    expect(res.status).toBe(200);
    expect(dataOf(res).isPaid).toBe(true);
    expect(new Date(dataOf(res).paidThrough).getTime()).toBe(dueDate.getTime());
    expect(new Date(dataOf(res).nextBillingDate).getTime()).toBe(
      getNextBillingDate(
        startDate,
        subscription.billingCycle,
        new Date(dueDate.getTime() + 24 * 60 * 60 * 1000),
      ).getTime(),
    );

    const stored = await Subscription.findById(subscription._id);
    expect(stored.lastPaidAt).toBeInstanceOf(Date);
    expect(stored.paidThrough.getTime()).toBe(dueDate.getTime());
  });

  it('converts a trial to active when subscribed and anchors at trial end', async () => {
    const subscription = await Subscription.create({
      ...trialActive,
      user: userAId,
    });

    const res = await post(`/api/subscriptions/${subscription._id}/paid`, tokenA);

    expect(res.status).toBe(200);
    expect(dataOf(res)).toMatchObject({ status: 'active', isPaid: true });
    expect(new Date(dataOf(res).startDate).getTime()).toBe(
      new Date(trialActive.trialEndsAt).getTime(),
    );
    expect(new Date(dataOf(res).paidThrough).getTime()).toBe(
      new Date(trialActive.trialEndsAt).getTime(),
    );
  });

  it('rejects duplicate payment marks for the current period', async () => {
    const subscription = await Subscription.create({
      ...netflix,
      user: userAId,
    });

    const first = await post(`/api/subscriptions/${subscription._id}/paid`, tokenA);
    const duplicate = await post(`/api/subscriptions/${subscription._id}/paid`, tokenA);

    expect(first.status).toBe(200);
    expect(duplicate.status).toBe(409);
  });

  it('rejects payment marks for paused subscriptions', async () => {
    const subscription = await Subscription.create({
      ...pausedSub,
      user: userAId,
    });

    const res = await post(`/api/subscriptions/${subscription._id}/paid`, tokenA);

    expect(res.status).toBe(400);
    expect(dataOf(res)).toBeUndefined();
  });
});

describe('DELETE /api/subscriptions/:id', () => {
  it('deletes the record; subsequent GET and DELETE return 404', async () => {
    const created = await Subscription.create({ ...netflix, user: userAId });
    const id = created._id.toString();

    const res = await del(`/api/subscriptions/${id}`, tokenA);
    expect(res.status).toBe(200);
    expect(dataOf(res)).toMatchObject({ deleted: true });
    expect(await Subscription.findById(id)).toBeNull();

    const after = await get(`/api/subscriptions/${id}`, tokenA);
    expect(after.status).toBe(404);

    const again = await del(`/api/subscriptions/${id}`, tokenA);
    expect(again.status).toBe(404);
  });
});

describe('lazy trial auto-conversion (syncTrialConversions)', () => {
  it('GET /api/subscriptions flips an expired trial to active with startDate = trialEndsAt', async () => {
    const seeded = await Subscription.create({ ...expiredTrial, user: userAId });
    expect(seeded.status).toBe('trial');

    const res = await get('/api/subscriptions', tokenA);
    expect(res.status).toBe(200);

    const converted = findByName(dataOf(res), expiredTrial.name);
    expect(converted).toBeDefined();
    expect(converted.status).toBe('active');
    expect(new Date(converted.startDate).getTime()).toBe(
      new Date(expiredTrial.trialEndsAt).getTime(),
    );

    // And it is persisted, not just presented that way.
    const stored = await Subscription.findById(seeded._id);
    expect(stored.status).toBe('active');
  });

  it('GET /api/summary also converts before summarizing (expired trial counts as active)', async () => {
    await Subscription.create({ ...expiredTrial, user: userAId });

    const res = await get('/api/summary', tokenA);
    expect(res.status).toBe(200);

    const summary = dataOf(res);
    expect(summary.subscriptionCount).toBe(1);
    expect(summary.trialCount).toBe(0);
    expect(summary.activeCount).toBe(1);
    expect(summary.monthlyTotal).toBe(expiredTrial.amount);
  });
});

describe('GET /api/summary — dashboard totals and alerts', () => {
  beforeEach(async () => {
    await Subscription.insertMany([
      { ...netflix, user: userAId }, // active monthly 649, Entertainment
      { ...mealKit, user: userAId }, // active weekly 999 -> 4329/mo, Other
      { ...trialActive, user: userAId }, // trial monthly 499, Education
      { ...pausedSub, user: userAId }, // paused -> excluded
      { ...cancelledSub, user: userAId }, // cancelled -> excluded
      { ...urgentRenewal, user: userAId }, // active monthly 129, renews tomorrow
      { ...soonRenewal, user: userAId }, // active monthly 450, renews in 3d
      { ...spotify, user: userBId }, // other user -> excluded from A's summary
    ]);
  });

  it('returns accurate totals, counts, and trial spend for the caller only', async () => {
    const res = await get('/api/summary', tokenA);
    expect(res.status).toBe(200);

    const summary = dataOf(res);
    expect(summary.subscriptionCount).toBe(7);
    // Active monthly: 649 + 999*52/12 (=4329) + 129 + 450
    expect(summary.monthlyTotal).toBe(5557);
    expect(summary.yearlyTotal).toBe(66_684);
    expect(summary.activeCount).toBe(4);
    expect(summary.trialCount).toBe(1);
    expect(summary.pendingAfterTrials).toBe(499);
  });

  it('breaks active spend down by category (trials/paused/cancelled excluded)', async () => {
    const res = await get('/api/summary', tokenA);
    const byCategory = dataOf(res).byCategory;

    expect(byCategory).toEqual([
      { category: 'Entertainment', monthly: 778, count: 2 }, // netflix 649 + urgentRenewal 129 (paused Audible excluded)
      { category: 'Other', monthly: 4329, count: 1 }, // mealKit weekly
      { category: 'Productivity', monthly: 450, count: 1 }, // soonRenewal
    ]);
  });

  it('returns categorized alerts: urgent renewal, trial_ending, soon renewal', async () => {
    const res = await get('/api/summary', tokenA);
    const alerts = dataOf(res).alerts;

    expect(alerts).toHaveLength(3);
    expect(alerts.map((a) => a.daysLeft)).toEqual([1, 2, 3]);

    const [urgent, trialEnding, soon] = alerts;
    expect(urgent).toMatchObject({
      name: urgentRenewal.name,
      type: 'renewal',
      severity: 'urgent',
      daysLeft: 1,
      amount: urgentRenewal.amount,
    });
    expect(trialEnding).toMatchObject({
      name: trialActive.name,
      type: 'trial_ending',
      severity: 'soon',
      daysLeft: 2,
    });
    expect(soon).toMatchObject({
      name: soonRenewal.name,
      type: 'renewal',
      severity: 'soon',
      daysLeft: 3,
      amount: soonRenewal.amount,
    });

    // mealKit renews in 4 days with reminderDaysBefore 3 -> no alert.
    expect(alerts.some((a) => a.name === mealKit.name)).toBe(false);
    // Paused/cancelled never alert.
    expect(alerts.some((a) => a.name === pausedSub.name)).toBe(false);
    expect(alerts.some((a) => a.name === cancelledSub.name)).toBe(false);
  });

  it('returns only the caller\'s payments from the last 30 days, newest first', async () => {
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
    await Subscription.create({
      ...netflix,
      name: 'Recent payment',
      user: userAId,
      lastPaidAt: new Date(),
    });
    await Subscription.create({
      ...spotify,
      name: 'Earlier recent payment',
      user: userAId,
      lastPaidAt: yesterday,
    });
    await Subscription.create({
      ...spotify,
      name: 'Older payment',
      user: userAId,
      lastPaidAt: new Date(Date.now() - 31 * 24 * 60 * 60 * 1000),
    });
    await Subscription.create({
      ...mealKit,
      name: 'Other user payment',
      user: userBId,
      lastPaidAt: new Date(),
    });

    const res = await get('/api/summary', tokenA);

    expect(res.status).toBe(200);
    expect(dataOf(res).recentlyPaid.map(({ name }) => name)).toEqual([
      'Recent payment',
      'Earlier recent payment',
    ]);
  });

  it('requires authentication', async () => {
    const res = await agent.get('/api/summary');
    expect(res.status).toBe(401);
  });
});

describe('cross-user ownership isolation (userB vs userA\'s subscription)', () => {
  let ownedId;

  beforeEach(async () => {
    const created = await Subscription.create({ ...netflix, user: userAId });
    ownedId = created._id.toString();
  });

  it('GET returns 404', async () => {
    const res = await get(`/api/subscriptions/${ownedId}`, tokenB);
    expect(res.status).toBe(404);
  });

  it('PATCH (update) returns 404 and leaves the record untouched', async () => {
    const res = await patch(`/api/subscriptions/${ownedId}`, tokenB).send({
      name: 'Hijacked',
    });
    expect(res.status).toBe(404);

    const stored = await Subscription.findById(ownedId);
    expect(stored.name).toBe('Netflix');
  });

  it('PATCH /status returns 404', async () => {
    const res = await patch(`/api/subscriptions/${ownedId}/status`, tokenB).send({
      status: 'cancelled',
    });
    expect(res.status).toBe(404);
  });

  it('POST /paid returns 404 and leaves the record unpaid', async () => {
    const res = await post(`/api/subscriptions/${ownedId}/paid`, tokenB);
    expect(res.status).toBe(404);

    const stored = await Subscription.findById(ownedId);
    expect(stored.lastPaidAt).toBeUndefined();
  });

  it('DELETE returns 404 and the record survives', async () => {
    const res = await del(`/api/subscriptions/${ownedId}`, tokenB);
    expect(res.status).toBe(404);
    expect(await Subscription.findById(ownedId)).not.toBeNull();
  });

  it('userB\'s list does not contain userA\'s subscriptions', async () => {
    const res = await get('/api/subscriptions', tokenB);
    expect(res.status).toBe(200);
    expect(dataOf(res)).toHaveLength(0);
  });
});
