import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ALERT_TYPE,
  ALERT_SEVERITY,
  BILLING_CYCLE,
  SUBSCRIPTION_STATUS,
} from '../src/constants/subscription.constants.js';
import { buildSummary } from '../src/services/summary.service.js';

function futureDay(days, today) {
  return new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate() + days,
    12,
  );
}

test('summarizes active spend, trials, categories, and sorted alerts', () => {
  const today = new Date(2024, 2, 1, 12);
  const summary = buildSummary(
    [
      {
        _id: 'active-monthly',
        name: 'Monthly',
        category: 'Entertainment',
        amount: 100,
        billingCycle: BILLING_CYCLE.MONTHLY,
        startDate: futureDay(0, today),
        status: SUBSCRIPTION_STATUS.ACTIVE,
        reminderDaysBefore: 3,
      },
      {
        _id: 'active-weekly',
        name: 'Weekly',
        category: 'Music',
        amount: 12,
        billingCycle: BILLING_CYCLE.WEEKLY,
        startDate: futureDay(2, today),
        status: SUBSCRIPTION_STATUS.ACTIVE,
        reminderDaysBefore: 3,
      },
      {
        _id: 'recently-paid',
        name: 'Recently Paid',
        amount: 50,
        billingCycle: BILLING_CYCLE.MONTHLY,
        lastPaidAt: today,
      },
      {
        _id: 'older-paid',
        name: 'Older Paid',
        amount: 50,
        billingCycle: BILLING_CYCLE.MONTHLY,
        lastPaidAt: new Date(2024, 0, 1),
      },
      {
        _id: 'trial-soon',
        name: 'Trial Soon',
        category: 'Education',
        amount: 20,
        billingCycle: BILLING_CYCLE.MONTHLY,
        trialEndsAt: futureDay(1, today),
        status: SUBSCRIPTION_STATUS.TRIAL,
        reminderDaysBefore: 3,
      },
      {
        _id: 'trial-later',
        name: 'Trial Later',
        category: 'News',
        amount: 1200,
        billingCycle: BILLING_CYCLE.YEARLY,
        trialEndsAt: futureDay(10, today),
        status: SUBSCRIPTION_STATUS.TRIAL,
        reminderDaysBefore: 3,
      },
      {
        _id: 'paused',
        name: 'Paused',
        amount: 900,
        billingCycle: BILLING_CYCLE.MONTHLY,
        status: SUBSCRIPTION_STATUS.PAUSED,
      },
      {
        _id: 'cancelled',
        name: 'Cancelled',
        amount: 900,
        billingCycle: BILLING_CYCLE.MONTHLY,
        status: SUBSCRIPTION_STATUS.CANCELLED,
      },
    ],
    today,
  );

  assert.equal(summary.monthlyTotal, 152);
  assert.equal(summary.yearlyTotal, 1824);
  assert.equal(summary.activeCount, 2);
  assert.equal(summary.trialCount, 2);
  assert.equal(summary.pendingAfterTrials, 120);
  assert.deepEqual(
    summary.recentlyPaid.map(({ name }) => name),
    ['Recently Paid'],
  );
  assert.deepEqual(summary.byCategory, [
    { category: 'Entertainment', monthly: 100, count: 1 },
    { category: 'Music', monthly: 52, count: 1 },
  ]);
  assert.deepEqual(
    summary.alerts.map(
      ({ subscriptionId, type, date, daysLeft, amount, severity }) => ({
      subscriptionId,
      type,
      date: date.getTime(),
      daysLeft,
      amount,
      severity,
      }),
    ),
    [
      {
        subscriptionId: 'active-monthly',
        type: ALERT_TYPE.RENEWAL,
        date: new Date(2024, 2, 1).getTime(),
        daysLeft: 0,
        amount: 100,
        severity: ALERT_SEVERITY.URGENT,
      },
      {
        subscriptionId: 'trial-soon',
        type: ALERT_TYPE.TRIAL_ENDING,
        date: futureDay(1, today).getTime(),
        daysLeft: 1,
        amount: 20,
        severity: ALERT_SEVERITY.URGENT,
      },
      {
        subscriptionId: 'active-weekly',
        type: ALERT_TYPE.RENEWAL,
        date: new Date(2024, 2, 3).getTime(),
        daysLeft: 2,
        amount: 12,
        severity: ALERT_SEVERITY.SOON,
      },
    ],
  );
});

test('omits paid billings from upcoming alerts and lists recent payments', () => {
  const today = new Date(2024, 2, 1, 12);
  const dueDate = futureDay(1, today);
  const summary = buildSummary(
    [
      {
        _id: 'paid-active',
        name: 'Paid subscription',
        category: 'Entertainment',
        amount: 100,
        billingCycle: BILLING_CYCLE.MONTHLY,
        startDate: dueDate,
        paidThrough: dueDate,
        lastPaidAt: today,
        status: SUBSCRIPTION_STATUS.ACTIVE,
        reminderDaysBefore: 3,
      },
    ],
    today,
  );

  assert.equal(summary.alerts.length, 0);
  assert.deepEqual(summary.recentlyPaid, [
    {
      subscriptionId: 'paid-active',
      name: 'Paid subscription',
      amount: 100,
      billingCycle: BILLING_CYCLE.MONTHLY,
      paidAt: today,
    },
  ]);
});
