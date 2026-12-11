import { createSubscriptionSchema } from '../validators/subscription.validators.js';
import AppError from '../utils/AppError.js';
import Subscription from '../models/Subscription.js';

const listSortFields = {
  nextBilling: 'startDate',
  cost: 'amount',
  name: 'name',
};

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

  return Subscription.find(query).sort({
    [listSortFields[filters.sort]]: filters.order === 'desc' ? -1 : 1,
    _id: 1,
  });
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

  if (subscription.status === 'cancelled' && status === 'paused') {
    throw new AppError(
      'Reactivate a cancelled subscription before pausing it',
      400,
    );
  }

  if (status === 'cancelled') {
    if (subscription.status !== 'cancelled') {
      subscription.cancelledAt = new Date();
    }
  } else if (status === 'active') {
    subscription.cancelledAt = undefined;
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
