import {
  addDays,
  addMonths,
  addWeeks,
  addYears,
  differenceInCalendarDays,
  differenceInCalendarMonths,
  differenceInCalendarYears,
  startOfDay,
} from 'date-fns';
import {
  BILLING_CYCLE,
  SUBSCRIPTION_STATUS,
} from '../constants/subscription.constants.js';

const DAYS_PER_WEEK = 7;
const WEEKS_PER_YEAR = 52;
const MONTHS_PER_QUARTER = 3;
const MONTHS_PER_YEAR = 12;
const BILLING_CYCLES = Object.values(BILLING_CYCLE);

function assertValidDate(value, label) {
  if (!(value instanceof Date) || Number.isNaN(value.getTime())) {
    throw new TypeError(`${label} must be a valid Date`);
  }
}

function addBillingCycles(anchor, cycle, count) {
  switch (cycle) {
    case BILLING_CYCLE.WEEKLY:
      return addWeeks(anchor, count);
    case BILLING_CYCLE.MONTHLY:
      return addMonths(anchor, count);
    case BILLING_CYCLE.QUARTERLY:
      return addMonths(anchor, count * MONTHS_PER_QUARTER);
    case BILLING_CYCLE.YEARLY:
      return addYears(anchor, count);
    default:
      throw new TypeError(`Unsupported billing cycle: ${cycle}`);
  }
}

function estimateCycleCount(anchor, today, cycle) {
  switch (cycle) {
    case BILLING_CYCLE.WEEKLY:
      return Math.floor(
        differenceInCalendarDays(today, anchor) / DAYS_PER_WEEK,
      );
    case BILLING_CYCLE.MONTHLY:
      return differenceInCalendarMonths(today, anchor);
    case BILLING_CYCLE.QUARTERLY:
      return Math.floor(
        differenceInCalendarMonths(today, anchor) / MONTHS_PER_QUARTER,
      );
    case BILLING_CYCLE.YEARLY:
      return differenceInCalendarYears(today, anchor);
    default:
      throw new TypeError(`Unsupported billing cycle: ${cycle}`);
  }
}

export function toMonthlyCost(amount, cycle) {
  switch (cycle) {
    case BILLING_CYCLE.WEEKLY:
      return (amount * WEEKS_PER_YEAR) / MONTHS_PER_YEAR;
    case BILLING_CYCLE.MONTHLY:
      return amount;
    case BILLING_CYCLE.QUARTERLY:
      return amount / MONTHS_PER_QUARTER;
    case BILLING_CYCLE.YEARLY:
      return amount / MONTHS_PER_YEAR;
    default:
      throw new TypeError(`Unsupported billing cycle: ${cycle}`);
  }
}

export function toYearlyCost(amount, cycle) {
  return toMonthlyCost(amount, cycle) * MONTHS_PER_YEAR;
}

export function getNextBillingDate(startDate, cycle, today = new Date()) {
  assertValidDate(startDate, 'startDate');
  assertValidDate(today, 'today');

  if (!BILLING_CYCLES.includes(cycle)) {
    throw new TypeError(`Unsupported billing cycle: ${cycle}`);
  }

  const anchor = startOfDay(startDate);
  const referenceDate = startOfDay(today);

  if (anchor >= referenceDate) {
    return anchor;
  }

  const cycleCount = Math.max(
    0,
    estimateCycleCount(anchor, referenceDate, cycle),
  );
  let nextBillingDate = addBillingCycles(anchor, cycle, cycleCount);

  if (nextBillingDate < referenceDate) {
    nextBillingDate = addBillingCycles(anchor, cycle, cycleCount + 1);
  }

  return nextBillingDate;
}

export function daysUntil(date, today = new Date()) {
  assertValidDate(date, 'date');
  assertValidDate(today, 'today');

  return differenceInCalendarDays(startOfDay(date), startOfDay(today));
}

export function withBillingFields(subscription, today = new Date()) {
  const data =
    typeof subscription.toObject === 'function'
      ? subscription.toObject()
      : subscription;
  const scheduledBillingDate = getNextBillingDate(
    data.startDate,
    data.billingCycle,
    today,
  );
  const paidThrough = data.paidThrough
    ? new Date(data.paidThrough)
    : undefined;
  const isPaid =
    [SUBSCRIPTION_STATUS.ACTIVE, SUBSCRIPTION_STATUS.TRIAL].includes(
      data.status,
    ) &&
    paidThrough &&
    paidThrough >= scheduledBillingDate;
  const nextBillingDate = isPaid
    ? getNextBillingDate(
        data.startDate,
        data.billingCycle,
        addDays(startOfDay(paidThrough), 1),
      )
    : scheduledBillingDate;
  const monthlyCost = toMonthlyCost(data.amount, data.billingCycle);

  return {
    ...data,
    isPaid: Boolean(isPaid),
    nextBillingDate,
    daysUntilNextBilling: daysUntil(nextBillingDate, today),
    monthlyCost,
    yearlyCost: toYearlyCost(data.amount, data.billingCycle),
  };
}
