import * as subscriptionService from '../services/subscription.service.js';
import { withBillingFields } from '../services/billing.service.js';

export async function createSubscription(req, res) {
  const subscription = await subscriptionService.createSubscription(
    req.user.id,
    req.validated.body,
  );

  res.status(201).json({
    success: true,
    data: subscription,
  });
}

export async function listSubscriptions(req, res) {
  const subscriptions = await subscriptionService.listSubscriptions(
    req.user.id,
    req.validated.query,
  );

  res.json({
    success: true,
    data: subscriptions.map((subscription) =>
      withBillingFields(subscription),
    ),
  });
}

export async function getSubscription(req, res) {
  const subscription = await subscriptionService.getSubscription(
    req.user.id,
    req.validated.params.id,
  );

  res.json({
    success: true,
    data: withBillingFields(subscription),
  });
}

export async function updateSubscription(req, res) {
  const subscription = await subscriptionService.updateSubscription(
    req.user.id,
    req.validated.params.id,
    req.validated.body,
  );

  res.json({
    success: true,
    data: withBillingFields(subscription),
  });
}

export async function updateSubscriptionStatus(req, res) {
  const subscription = await subscriptionService.updateSubscriptionStatus(
    req.user.id,
    req.validated.params.id,
    req.validated.body.status,
  );

  res.json({
    success: true,
    data: withBillingFields(subscription),
  });
}

export async function markSubscriptionPaid(req, res) {
  const subscription = await subscriptionService.markSubscriptionPaid(
    req.user.id,
    req.validated.params.id,
  );

  res.json({
    success: true,
    data: withBillingFields(subscription),
  });
}

export async function deleteSubscription(req, res) {
  await subscriptionService.deleteSubscription(
    req.user.id,
    req.validated.params.id,
  );

  res.json({
    success: true,
    data: {
      deleted: true,
    },
  });
}
