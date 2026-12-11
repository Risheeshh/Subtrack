import { startOfDay } from 'date-fns';
import { z } from 'zod';
import {
  BILLING_CYCLES,
  SUBSCRIPTION_CATEGORIES,
  SUBSCRIPTION_STATUSES,
  TRANSITION_STATUSES,
} from '../constants/subscription.constants.js';

const subscriptionFields = {
  name: z.string().trim().min(1).max(80),
  category: z.enum(SUBSCRIPTION_CATEGORIES),
  amount: z.number().finite().min(0),
  billingCycle: z.enum(BILLING_CYCLES),
  startDate: z.coerce.date(),
  status: z.enum(SUBSCRIPTION_STATUSES).default('active'),
  trialEndsAt: z.coerce.date().optional(),
  reminderDaysBefore: z.number().int().min(0).max(30).default(3),
  paymentMethod: z.string().trim().max(100).optional(),
  url: z.string().trim().url().max(2048).optional(),
  notes: z.string().trim().max(500).optional(),
};

function validateTrialDates(subscription, context) {
  if (subscription.status !== 'trial') {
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
  .object(subscriptionFields)
  .strict()
  .superRefine(validateTrialDates);

export const updateSubscriptionSchema = z
  .object({
    ...subscriptionFields,
    status: z.enum(SUBSCRIPTION_STATUSES).optional(),
  })
  .partial()
  .strict();

export const subscriptionStatusSchema = z
  .object({
    status: z.enum(TRANSITION_STATUSES),
  })
  .strict();
