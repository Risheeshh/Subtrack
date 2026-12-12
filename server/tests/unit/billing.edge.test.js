import { describe, expect, it } from 'vitest';
import {
  ALERT_SEVERITY,
  ALERT_TYPE,
} from '../../src/constants/subscription.constants.js';
import {
  getNextBillingDate,
  toMonthlyCost,
} from '../../src/services/billing.service.js';
import { buildSummary } from '../../src/services/summary.service.js';
import {
  cancelledSub,
  cultfit,
  expiredTrial,
  jan31Anchor,
  mealKit,
  netflix,
  pausedSub,
  soonRenewal,
  spotify,
  trialActive,
  urgentRenewal,
} from '../fixtures/sampleData.js';

// buildSummary reads subscription._id (as on Mongoose documents); the
// fixtures are plain payloads, so stamp ids on the copies we summarize.
const asDocs = (subs) => subs.map((sub, i) => ({ _id: `fixture-${i}`, ...sub }));

const alertFor = (summary, name) => summary.alerts.find((a) => a.name === name);

describe('jan31Anchor — month-end anchor across leap-year February', () => {
  const anchor = jan31Anchor.startDate; // 2024-01-31 (local midnight)

  it('clamps to Feb 29 in leap year 2024', () => {
    expect(getNextBillingDate(anchor, 'monthly', new Date(2024, 1, 15))).toEqual(
      new Date(2024, 1, 29),
    );
  });

  it('returns to the 31st in March — no anchor drift after a short month', () => {
    // The key property: billing is computed from the original Jan 31
    // anchor each cycle, not chained month-to-month (chaining would
    // drift to the 29th here).
    expect(getNextBillingDate(anchor, 'monthly', new Date(2024, 2, 1))).toEqual(
      new Date(2024, 2, 31),
    );
  });

  it('clamps to Apr 30 and back to May 31', () => {
    expect(getNextBillingDate(anchor, 'monthly', new Date(2024, 3, 1))).toEqual(
      new Date(2024, 3, 30),
    );
    expect(getNextBillingDate(anchor, 'monthly', new Date(2024, 4, 1))).toEqual(
      new Date(2024, 4, 31),
    );
  });

  it('lands on the anchor day itself when today is the billing date', () => {
    expect(getNextBillingDate(anchor, 'monthly', new Date(2024, 4, 31))).toEqual(
      new Date(2024, 4, 31),
    );
  });

  it('keeps the day-of-month anchored a year later', () => {
    expect(getNextBillingDate(anchor, 'monthly', new Date(2025, 0, 1))).toEqual(
      new Date(2025, 0, 31),
    );
    // Non-leap February 2025 clamps to the 28th, then March is the 31st again.
    expect(getNextBillingDate(anchor, 'monthly', new Date(2025, 1, 1))).toEqual(
      new Date(2025, 1, 28),
    );
    expect(getNextBillingDate(anchor, 'monthly', new Date(2025, 2, 1))).toEqual(
      new Date(2025, 2, 31),
    );
  });
});

describe('alert severity and filtering (fixtures relative to today)', () => {
  const today = new Date();
  const summary = buildSummary(
    asDocs([urgentRenewal, soonRenewal, trialActive, pausedSub, cancelledSub, expiredTrial]),
    today,
  );

  it('urgentRenewal produces an urgent renewal alert with daysLeft 1', () => {
    const alert = alertFor(summary, urgentRenewal.name);
    expect(alert).toBeDefined();
    expect(alert.type).toBe(ALERT_TYPE.RENEWAL);
    expect(alert.severity).toBe(ALERT_SEVERITY.URGENT);
    expect(alert.daysLeft).toBe(1);
    expect(alert.amount).toBe(urgentRenewal.amount);
  });

  it('soonRenewal produces a soon renewal alert (daysLeft 3 within reminderDaysBefore 7)', () => {
    const alert = alertFor(summary, soonRenewal.name);
    expect(alert).toBeDefined();
    expect(alert.type).toBe(ALERT_TYPE.RENEWAL);
    expect(alert.severity).toBe(ALERT_SEVERITY.SOON);
    expect(alert.daysLeft).toBe(3);
    expect(alert.daysLeft).toBeLessThanOrEqual(soonRenewal.reminderDaysBefore);
  });

  it('trialActive produces a trial_ending alert', () => {
    const alert = alertFor(summary, trialActive.name);
    expect(alert).toBeDefined();
    expect(alert.type).toBe(ALERT_TYPE.TRIAL_ENDING);
    expect(alert.severity).toBe(ALERT_SEVERITY.SOON);
    expect(alert.daysLeft).toBe(2);
  });

  it('pausedSub is excluded from alerts', () => {
    expect(alertFor(summary, pausedSub.name)).toBeUndefined();
  });

  it('cancelledSub is excluded from alerts', () => {
    expect(alertFor(summary, cancelledSub.name)).toBeUndefined();
  });

  it('expiredTrial produces no alert (trial end already in the past)', () => {
    expect(alertFor(summary, expiredTrial.name)).toBeUndefined();
  });

  it('alerts are sorted by daysLeft ascending', () => {
    expect(summary.alerts.map((a) => a.daysLeft)).toEqual([1, 2, 3]);
  });
});

describe('spend totals — only active counts toward totals, trials reported separately', () => {
  const mixed = [
    netflix, // active monthly 649
    spotify, // active yearly 1199 -> 1199/12 per month
    mealKit, // active weekly 999 -> 999*52/12 per month
    cultfit, // active quarterly 4500 -> 1500 per month
    trialActive, // trial monthly 499 -> pending only
    pausedSub, // paused 399 -> excluded everywhere
    cancelledSub, // cancelled 2999/year -> excluded everywhere
  ];
  const summary = buildSummary(asDocs(mixed), new Date());

  it('monthly/yearly totals include active subscriptions only', () => {
    const expectedMonthly =
      toMonthlyCost(netflix.amount, netflix.billingCycle) +
      toMonthlyCost(spotify.amount, spotify.billingCycle) +
      toMonthlyCost(mealKit.amount, mealKit.billingCycle) +
      toMonthlyCost(cultfit.amount, cultfit.billingCycle);
    const expectedYearly =
      toMonthlyCost(netflix.amount, netflix.billingCycle) * 12 +
      toMonthlyCost(spotify.amount, spotify.billingCycle) * 12 +
      toMonthlyCost(mealKit.amount, mealKit.billingCycle) * 12 +
      toMonthlyCost(cultfit.amount, cultfit.billingCycle) * 12;

    expect(summary.monthlyTotal).toBeCloseTo(expectedMonthly, 10);
    expect(summary.yearlyTotal).toBeCloseTo(expectedYearly, 10);
    // Cross-check the normalization arithmetic itself:
    // 649 + 1199/12 + 999*52/12 + 4500/3
    expect(summary.monthlyTotal).toBeCloseTo(649 + 1199 / 12 + (999 * 52) / 12 + 1500, 10);
  });

  it('counts active and trial subscriptions separately', () => {
    expect(summary.activeCount).toBe(4);
    expect(summary.trialCount).toBe(1);
  });

  it('reports trial spend as pendingAfterTrials, not in totals', () => {
    expect(summary.pendingAfterTrials).toBe(trialActive.amount); // monthly: 499
    // The totals test above already proves monthlyTotal excludes the trial:
    // adding pendingAfterTrials to it would no longer match.
  });

  it('paused and cancelled contribute nothing and do not appear in byCategory', () => {
    const categories = summary.byCategory.map((c) => c.category);
    // pausedSub (Entertainment) and cancelledSub (Utilities) must not add
    // counts: Entertainment has only Netflix, Utilities is absent.
    const entertainment = summary.byCategory.find((c) => c.category === 'Entertainment');
    expect(entertainment.count).toBe(1);
    expect(entertainment.monthly).toBe(netflix.amount);
    expect(categories).not.toContain('Utilities');
  });

  it('byCategory aggregates the four active categories, sorted by name', () => {
    expect(summary.byCategory.map((c) => c.category)).toEqual([
      'Entertainment', // netflix
      'Fitness', // cultfit
      'Music', // spotify
      'Other', // mealKit
    ]);
  });
});
