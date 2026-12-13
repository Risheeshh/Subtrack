import assert from 'node:assert/strict';
import test from 'node:test';
import { BILLING_CYCLE } from '../src/constants/subscription.constants.js';
import {
  daysUntil,
  getNextBillingDate,
  toMonthlyCost,
  toYearlyCost,
  withBillingFields,
} from '../src/services/billing.service.js';

test('normalizes each billing cycle without rounding', () => {
  assert.equal(toMonthlyCost(120, BILLING_CYCLE.WEEKLY), (120 * 52) / 12);
  assert.equal(toMonthlyCost(120, BILLING_CYCLE.MONTHLY), 120);
  assert.equal(toMonthlyCost(120, BILLING_CYCLE.QUARTERLY), 40);
  assert.equal(toMonthlyCost(120, BILLING_CYCLE.YEARLY), 10);
  assert.equal(toYearlyCost(120, BILLING_CYCLE.QUARTERLY), 480);
});

test('calculates monthly dates from the original month-end anchor', () => {
  const startDate = new Date(2024, 0, 31, 16);
  const today = new Date(2024, 2, 1, 10);
  const nextBillingDate = getNextBillingDate(
    startDate,
    BILLING_CYCLE.MONTHLY,
    today,
  );

  assert.equal(nextBillingDate.getTime(), new Date(2024, 2, 31).getTime());
});

test('returns a billing date that falls exactly on today', () => {
  const nextBillingDate = getNextBillingDate(
    new Date(2023, 0, 31),
    BILLING_CYCLE.MONTHLY,
    new Date(2023, 1, 28, 12),
  );

  assert.equal(nextBillingDate.getTime(), new Date(2023, 1, 28).getTime());
});

test('keeps quarterly dates anchored across a short month', () => {
  const nextBillingDate = getNextBillingDate(
    new Date(2024, 0, 31),
    BILLING_CYCLE.QUARTERLY,
    new Date(2024, 4, 1),
  );

  assert.equal(nextBillingDate.getTime(), new Date(2024, 6, 31).getTime());
});

test('handles leap-day anniversaries and counts calendar days', () => {
  const nextBillingDate = getNextBillingDate(
    new Date(2020, 1, 29),
    BILLING_CYCLE.YEARLY,
    new Date(2021, 2, 1),
  );

  assert.equal(nextBillingDate.getTime(), new Date(2022, 1, 28).getTime());
  assert.equal(
    daysUntil(new Date(2024, 2, 3, 23), new Date(2024, 2, 1, 1)),
    2,
  );
});

test('adds computed fields while preserving source values', () => {
  const subscription = withBillingFields({
    name: 'Monthly',
    amount: 25,
    billingCycle: BILLING_CYCLE.MONTHLY,
    startDate: new Date(2024, 0, 31),
  }, new Date(2024, 2, 1));

  assert.equal(subscription.name, 'Monthly');
  assert.equal(subscription.monthlyCost, 25);
  assert.equal(subscription.yearlyCost, 300);
  assert.equal(
    subscription.nextBillingDate.getTime(),
    new Date(2024, 2, 31).getTime(),
  );
  assert.equal(subscription.daysUntilNextBilling, 30);
});

test('advances paid billing without losing the original month-end anchor', () => {
  const subscription = withBillingFields(
    {
      name: 'Month-end subscription',
      amount: 25,
      billingCycle: BILLING_CYCLE.MONTHLY,
      startDate: new Date(2024, 0, 31),
      status: 'active',
      paidThrough: new Date(2024, 2, 31),
    },
    new Date(2024, 2, 1),
  );

  assert.equal(subscription.isPaid, true);
  assert.equal(
    subscription.nextBillingDate.getTime(),
    new Date(2024, 3, 30).getTime(),
  );
});

test('expires the paid marker after the paid-through date passes', () => {
  const subscription = withBillingFields(
    {
      name: 'Monthly subscription',
      amount: 25,
      billingCycle: BILLING_CYCLE.MONTHLY,
      startDate: new Date(2024, 0, 31),
      status: 'active',
      paidThrough: new Date(2024, 2, 31),
    },
    new Date(2024, 3, 1),
  );

  assert.equal(subscription.isPaid, false);
  assert.equal(
    subscription.nextBillingDate.getTime(),
    new Date(2024, 3, 30).getTime(),
  );
});

test('rejects invalid billing cycles and dates', () => {
  assert.throws(() => toMonthlyCost(1, 'daily'), TypeError);
  assert.throws(
    () => getNextBillingDate(new Date(Number.NaN), BILLING_CYCLE.MONTHLY),
    TypeError,
  );
});
