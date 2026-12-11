import assert from 'node:assert/strict';
import test from 'node:test';
import {
  SUBSCRIPTION_STATUS,
} from '../src/constants/subscription.constants.js';
import Subscription from '../src/models/Subscription.js';
import { syncTrialConversions } from '../src/services/subscription.service.js';

test('syncs expired trials with one owner-scoped idempotent update', async () => {
  const originalUpdateMany = Subscription.updateMany;
  const now = new Date('2026-03-01T12:00:00.000Z');
  let callCount = 0;
  let filter;
  let update;

  Subscription.updateMany = async (receivedFilter, receivedUpdate) => {
    callCount += 1;
    filter = receivedFilter;
    update = receivedUpdate;
    return { modifiedCount: 1 };
  };

  try {
    await syncTrialConversions('0123456789abcdef01234567', now);
  } finally {
    Subscription.updateMany = originalUpdateMany;
  }

  assert.equal(callCount, 1);
  assert.deepEqual(filter, {
    user: '0123456789abcdef01234567',
    status: SUBSCRIPTION_STATUS.TRIAL,
    trialEndsAt: { $lt: now },
  });
  assert.deepEqual(update, [
    {
      $set: {
        status: SUBSCRIPTION_STATUS.ACTIVE,
        startDate: '$trialEndsAt',
      },
    },
  ]);
});
