import { createSubscriptionSchema } from '../validators/subscription.validators.js';
import {
  SUBSCRIPTION_STATUS,
} from '../constants/subscription.constants.js';
import {
  getNextBillingDate,
  toMonthlyCost,
} from './billing.service.js';
import AppError from '../utils/AppError.js';
import Subscription from '../models/Subscription.js';

const editableFields = [
  'name',
  'category',
  'amount',
  'billingCycle',
  'startDate',
  'status',
  'trialEndsAt',
  'reminderDaysBefore',
  'paymentMethod',
  'url',
  'notes',
];

/**
 * Converts expired trials for one user to active subscriptions in one update.
 */
export async function syncTrialConversions(userId, now = new Date()) {
  return Subscription.updateMany(
    {
      user: userId,
      status: SUBSCRIPTION_STATUS.TRIAL,
      trialEndsAt: { $lt: now },
    },
    [
      {
        $set: {
          status: SUBSCRIPTION_STATUS.ACTIVE,
          startDate: '$trialEndsAt',
        },
      },
    ],
    { updatePipeline: true }
  );
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Creates a subscription owned by the authenticated user.
 */
export async function createSubscription(userId, data) {
  return Subscription.create({
    ...data,
    user: userId,
  });
}

/**
 * Lists only the authenticated user's subscriptions with validated filters.
 */
export async function listSubscriptions(userId, filters) {
  await syncTrialConversions(userId);

  const query = { user: userId };

  if (filters.status) {
    query.status = filters.status;
  }
  if (filters.category) {
    query.category = filters.category;
  }
  if (filters.search) {
    query.name = { $regex: escapeRegex(filters.search), $options: 'i' };
  }

  const subscriptions = await Subscription.find(query);
  const today = new Date();
  const direction = filters.order === 'desc' ? -1 : 1;

  subscriptions.sort((left, right) => {
    let comparison;

    if (filters.sort === 'name') {
      comparison = left.name.localeCompare(right.name);
    } else if (filters.sort === 'cost') {
      comparison =
        toMonthlyCost(left.amount, left.billingCycle) -
        toMonthlyCost(right.amount, right.billingCycle);
    } else {
      comparison =
        getNextBillingDate(left.startDate, left.billingCycle, today).getTime() -
        getNextBillingDate(right.startDate, right.billingCycle, today).getTime();
    }

    return (
      comparison * direction ||
      left.name.localeCompare(right.name) ||
      left._id.toString().localeCompare(right._id.toString())
    );
  });

  return subscriptions;
}

/**
 * Finds a subscription only when it belongs to the authenticated user.
 */
export async function getSubscription(userId, subscriptionId) {
  const subscription = await Subscription.findOne({
    _id: subscriptionId,
    user: userId,
  });

  if (!subscription) {
    throw new AppError('Subscription not found', 404);
  }

  return subscription;
}

/**
 * Applies a validated partial update without allowing ownership reassignment.
 */
export async function updateSubscription(userId, subscriptionId, changes) {
  const subscription = await getSubscription(userId, subscriptionId);
  const currentValues = Object.fromEntries(
    editableFields.map((field) => [field, subscription[field]]),
  );
  const updatedValues = createSubscriptionSchema.parse({
    ...currentValues,
    ...changes,
  });

  subscription.set(updatedValues);
  await subscription.save();

  return subscription;
}

/**
 * Changes lifecycle status and maintains cancellation metadata.
 */
export async function updateSubscriptionStatus(
  userId,
  subscriptionId,
  status,
) {
  const subscription = await getSubscription(userId, subscriptionId);

  if (
    subscription.status === SUBSCRIPTION_STATUS.CANCELLED &&
    status === SUBSCRIPTION_STATUS.PAUSED
  ) {
    throw new AppError(
      'Reactivate a cancelled subscription before pausing it',
      400,
    );
  }

  if (status === SUBSCRIPTION_STATUS.CANCELLED) {
    if (subscription.status !== SUBSCRIPTION_STATUS.CANCELLED) {
      subscription.cancelledAt = new Date();
    }
  } else if (status === SUBSCRIPTION_STATUS.ACTIVE) {
    subscription.cancelledAt = undefined;
    if (subscription.status === SUBSCRIPTION_STATUS.TRIAL) {
      subscription.startDate = subscription.trialEndsAt;
    }
  }

  subscription.status = status;
  await subscription.save();

  return subscription;
}

/**
 * Deletes a subscription only when it belongs to the authenticated user.
 */
export async function deleteSubscription(userId, subscriptionId) {
  const subscription = await Subscription.findOneAndDelete({
    _id: subscriptionId,
    user: userId,
  });

  if (!subscription) {
    throw new AppError('Subscription not found', 404);
  }
}
