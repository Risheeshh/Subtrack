import { startOfDay } from 'date-fns';
import { z } from 'zod';
import {
  BILLING_CYCLES,
  SUBSCRIPTION_CATEGORIES,
  SUBSCRIPTION_STATUSES,
  SUBSCRIPTION_STATUS,
  TRANSITION_STATUSES,
} from '../constants/subscription.constants.js';

const subscriptionFields = {
  name: z.string().trim().min(1).max(80),
  category: z.enum(SUBSCRIPTION_CATEGORIES),
  amount: z.number().finite().min(0),
  billingCycle: z.enum(BILLING_CYCLES),
  startDate: z.coerce.date(),
  trialEndsAt: z.coerce.date().optional(),
  reminderDaysBefore: z.number().int().min(0).max(30).default(3),
  paymentMethod: z.string().trim().max(100).optional(),
  url: z.string().trim().url().max(2048).optional(),
  notes: z.string().trim().max(500).optional(),
};

function validateTrialDates(subscription, context) {
  if (subscription.status !== SUBSCRIPTION_STATUS.TRIAL) {
    return;
  }

  if (!subscription.trialEndsAt) {
    context.addIssue({
      code: 'custom',
      path: ['trialEndsAt'],
      message: 'Trial end date is required for trial subscriptions',
    });
    return;
  }

  const today = startOfDay(new Date());

  if (
    subscription.trialEndsAt <= subscription.startDate ||
    subscription.trialEndsAt <= today
  ) {
    context.addIssue({
      code: 'custom',
      path: ['trialEndsAt'],
      message: 'Trial end date must be after today and the start date',
    });
  }
}

export const createSubscriptionSchema = z
  .object({
    ...subscriptionFields,
    status: z.enum(SUBSCRIPTION_STATUSES).default(SUBSCRIPTION_STATUS.ACTIVE),
  })
  .strict()
  .superRefine(validateTrialDates);

export const updateSubscriptionSchema = z
  .object(subscriptionFields)
  .partial()
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: 'At least one field must be provided',
  });

export const subscriptionStatusSchema = z
  .object({
    status: z.enum(TRANSITION_STATUSES),
  })
  .strict();

export const subscriptionIdSchema = z
  .object({
    id: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid subscription id'),
  })
  .strict();

export const listSubscriptionsQuerySchema = z
  .object({
    status: z.enum(SUBSCRIPTION_STATUSES).optional(),
    category: z.enum(SUBSCRIPTION_CATEGORIES).optional(),
    search: z.string().trim().max(80).optional(),
    sort: z.enum(['nextBilling', 'cost', 'name']).default('nextBilling'),
    order: z.enum(['asc', 'desc']).default('asc'),
  })
  .strict();
