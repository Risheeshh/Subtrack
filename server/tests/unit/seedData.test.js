import { differenceInCalendarDays, startOfDay } from 'date-fns';
import { describe, expect, it } from 'vitest';
import { SUBSCRIPTION_STATUS } from '../../src/constants/subscription.constants.js';
import { createDemoSubscriptions } from '../../src/scripts/seedData.js';
import { getNextBillingDate } from '../../src/services/billing.service.js';

describe('createDemoSubscriptions', () => {
  it('creates relative alerts, lifecycle examples, and a Jan-31 anchor', () => {
    const today = startOfDay(new Date(2025, 2, 26));
    const subscriptions = createDemoSubscriptions('demo-user', today);
    const byName = new Map(
      subscriptions.map((subscription) => [subscription.name, subscription]),
    );

    expect(subscriptions).toHaveLength(11);
    expect(
      new Set(subscriptions.map((subscription) => subscription.category)).size,
    ).toBeGreaterThanOrEqual(5);

    expect(
      differenceInCalendarDays(byName.get('Notion Plus Trial').trialEndsAt, today),
    ).toBe(2);
    expect(
      differenceInCalendarDays(byName.get('Canva Pro Trial').trialEndsAt, today),
    ).toBe(6);

    for (const [name, daysUntilDue] of [
      ['Netflix', 1],
      ['Spotify Premium', 3],
      ['iCloud+', 5],
    ]) {
      const subscription = byName.get(name);

      expect(subscription.reminderDaysBefore).toBe(7);
      expect(
        differenceInCalendarDays(
          getNextBillingDate(
            subscription.startDate,
            subscription.billingCycle,
            today,
          ),
          today,
        ),
      ).toBe(daysUntilDue);
    }

    expect(byName.get('Cult.fit Pass').billingCycle).toBe('quarterly');
    expect(byName.get('Amazon Prime').billingCycle).toBe('yearly');
    expect(byName.get('Weekly Tiffin Service').billingCycle).toBe('weekly');
    expect(byName.get("Gold's Gym Membership").status).toBe(
      SUBSCRIPTION_STATUS.PAUSED,
    );
    expect(byName.get('Disney+ Hotstar').status).toBe(
      SUBSCRIPTION_STATUS.CANCELLED,
    );
    expect(byName.get('DigitalOcean').startDate).toEqual(
      new Date(2025, 0, 31),
    );
  });
});
