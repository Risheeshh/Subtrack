import { Router } from 'express';
import * as subscriptionController from '../controllers/subscription.controller.js';
import authenticate from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import asyncHandler from '../utils/asyncHandler.js';
import {
  createSubscriptionSchema,
  listSubscriptionsQuerySchema,
  subscriptionIdSchema,
  subscriptionStatusSchema,
  updateSubscriptionSchema,
} from '../validators/subscription.validators.js';

const router = Router();

router.use(authenticate);
router.get(
  '/',
  validate(listSubscriptionsQuerySchema, 'query'),
  asyncHandler(subscriptionController.listSubscriptions),
);
router.post(
  '/',
  validate(createSubscriptionSchema),
  asyncHandler(subscriptionController.createSubscription),
);
router.get(
  '/:id',
  validate(subscriptionIdSchema, 'params'),
  asyncHandler(subscriptionController.getSubscription),
);
router.patch(
  '/:id',
  validate(subscriptionIdSchema, 'params'),
  validate(updateSubscriptionSchema),
  asyncHandler(subscriptionController.updateSubscription),
);
router.patch(
  '/:id/status',
  validate(subscriptionIdSchema, 'params'),
  validate(subscriptionStatusSchema),
  asyncHandler(subscriptionController.updateSubscriptionStatus),
);
router.post(
  '/:id/paid',
  validate(subscriptionIdSchema, 'params'),
  asyncHandler(subscriptionController.markSubscriptionPaid),
);
router.delete(
  '/:id',
  validate(subscriptionIdSchema, 'params'),
  asyncHandler(subscriptionController.deleteSubscription),
);

export default router;
