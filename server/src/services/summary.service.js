import { differenceInCalendarDays } from 'date-fns';
import {
  ALERT_SEVERITY,
  ALERT_TYPE,
  SUBSCRIPTION_STATUS,
} from '../constants/subscription.constants.js';
import {
  daysUntil,
  toMonthlyCost,
  toYearlyCost,
  withBillingFields,
} from './billing.service.js';
import { syncTrialConversions } from './subscription.service.js';
import Subscription from '../models/Subscription.js';

const RECENT_PAYMENT_WINDOW_DAYS = 30;

function createAlert(subscription, type, date, daysLeft) {
  return {
    subscriptionId: subscription._id.toString(),
    name: subscription.name,
    type,
    date,
    daysLeft,
    amount: subscription.amount,
    severity:
      daysLeft <= 1 ? ALERT_SEVERITY.URGENT : ALERT_SEVERITY.SOON,
  };
}

function addAlertIfUpcoming(alerts, subscription, type, date, today) {
  if (!date) {
    return;
  }

  const daysLeft = daysUntil(date, today);

  if (daysLeft >= 0 && daysLeft <= subscription.reminderDaysBefore) {
    alerts.push(createAlert(subscription, type, date, daysLeft));
  }
}

export function buildSummary(subscriptions, today = new Date()) {
  const totals = {
    monthlyTotal: 0,
    yearlyTotal: 0,
    activeCount: 0,
    trialCount: 0,
    pendingAfterTrials: 0,
  };
  const categories = new Map();
  const alerts = [];

  for (const subscription of subscriptions) {
    if (subscription.status === SUBSCRIPTION_STATUS.ACTIVE) {
      const monthly = toMonthlyCost(
        subscription.amount,
        subscription.billingCycle,
      );
      totals.monthlyTotal += monthly;
      totals.yearlyTotal += toYearlyCost(
        subscription.amount,
        subscription.billingCycle,
      );
      totals.activeCount += 1;

      const categoryTotal = categories.get(subscription.category) ?? {
        category: subscription.category,
        monthly: 0,
        count: 0,
      };
      categoryTotal.monthly += monthly;
      categoryTotal.count += 1;
      categories.set(subscription.category, categoryTotal);

      const nextBillingDate = withBillingFields(subscription, today).nextBillingDate;
      addAlertIfUpcoming(
        alerts,
        subscription,
        ALERT_TYPE.RENEWAL,
        nextBillingDate,
        today,
      );
    } else if (subscription.status === SUBSCRIPTION_STATUS.TRIAL) {
      totals.trialCount += 1;
      totals.pendingAfterTrials += toMonthlyCost(
        subscription.amount,
        subscription.billingCycle,
      );
      addAlertIfUpcoming(
        alerts,
        subscription,
        ALERT_TYPE.TRIAL_ENDING,
        subscription.trialEndsAt,
        today,
      );
    }
  }

  alerts.sort(
    (left, right) =>
      left.daysLeft - right.daysLeft ||
      left.name.localeCompare(right.name),
  );

  const recentlyPaid = subscriptions
    .filter((subscription) => {
      if (!subscription.lastPaidAt) {
        return false;
      }

      const daysSincePaid = differenceInCalendarDays(
        today,
        subscription.lastPaidAt,
      );
      return daysSincePaid >= 0 && daysSincePaid <= RECENT_PAYMENT_WINDOW_DAYS;
    })
    .sort(
      (left, right) =>
        new Date(right.lastPaidAt).getTime() -
        new Date(left.lastPaidAt).getTime(),
    )
    .map((subscription) => ({
      subscriptionId: subscription._id.toString(),
      name: subscription.name,
      amount: subscription.amount,
      billingCycle: subscription.billingCycle,
      paidAt: subscription.lastPaidAt,
    }));

  return {
    subscriptionCount: subscriptions.length,
    ...totals,
    byCategory: [...categories.values()].sort((left, right) =>
      left.category.localeCompare(right.category),
    ),
    alerts,
    recentlyPaid,
  };
}

/**
 * Converts expired trials and summarizes only the authenticated user's data.
 */
export async function getSummary(userId, today = new Date()) {
  await syncTrialConversions(userId, today);
  const subscriptions = await Subscription.find({ user: userId });

  return buildSummary(subscriptions, today);
}
