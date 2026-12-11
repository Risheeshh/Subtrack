import bcrypt from 'bcryptjs';
import { addDays, startOfDay, subDays } from 'date-fns';
import mongoose from 'mongoose';
import { connectDatabase } from '../config/db.js';
import { env } from '../config/env.js';
import { SUBSCRIPTION_STATUS } from '../constants/subscription.constants.js';
import Subscription from '../models/Subscription.js';
import User from '../models/User.js';
import { registerSchema } from '../validators/auth.validators.js';

function getSeedConfig() {
  const credentials = registerSchema.parse({
    name: process.env.SEED_NAME || 'SubTrack Demo User',
    email: process.env.SEED_EMAIL,
    password: process.env.SEED_PASSWORD,
  });
  const currency = process.env.SEED_CURRENCY || 'INR';

  if (!/^[A-Z]{3}$/.test(currency)) {
    throw new Error('SEED_CURRENCY must be a three-letter uppercase code');
  }

  return { ...credentials, currency };
}

function createDemoSubscriptions(userId, today = new Date()) {
  const date = startOfDay(today);

  return [
    {
      user: userId,
      name: 'Stream Plan',
      category: 'Entertainment',
      amount: 12.99,
      billingCycle: 'monthly',
      startDate: subDays(date, 27),
      status: SUBSCRIPTION_STATUS.ACTIVE,
      reminderDaysBefore: 3,
      paymentMethod: 'Credit card',
    },
    {
      user: userId,
      name: 'Cloud Storage',
      category: 'Cloud/Dev Tools',
      amount: 49.99,
      billingCycle: 'yearly',
      startDate: subDays(date, 360),
      status: SUBSCRIPTION_STATUS.ACTIVE,
      reminderDaysBefore: 7,
      url: 'https://example.com',
    },
    {
      user: userId,
      name: 'Design Trial',
      category: 'Productivity',
      amount: 19.99,
      billingCycle: 'monthly',
      startDate: subDays(date, 2),
      status: SUBSCRIPTION_STATUS.TRIAL,
      trialEndsAt: addDays(date, 10),
      reminderDaysBefore: 3,
    },
    {
      user: userId,
      name: 'Fitness Membership',
      category: 'Fitness',
      amount: 29.99,
      billingCycle: 'monthly',
      startDate: subDays(date, 12),
      status: SUBSCRIPTION_STATUS.PAUSED,
      reminderDaysBefore: 3,
    },
  ];
}

async function seed() {
  if (env.NODE_ENV === 'production') {
    throw new Error('Refusing to seed a production database');
  }

  const config = getSeedConfig();

  try {
    await connectDatabase();
    let user = await User.findOne({ email: config.email });

    if (!user) {
      const passwordHash = await bcrypt.hash(config.password, 12);
      user = await User.create({
        name: config.name,
        email: config.email,
        passwordHash,
        currency: config.currency,
      });
      process.stdout.write(`Created seed account: ${user.email}\n`);
    } else {
      process.stdout.write(`Using existing seed account: ${user.email}\n`);
    }

    const subscriptionCount = await Subscription.countDocuments({
      user: user._id,
    });

    if (subscriptionCount > 0) {
      process.stdout.write(
        `Seed account already has ${subscriptionCount} subscription(s); leaving its data unchanged.\n`,
      );
      return;
    }

    const subscriptions = createDemoSubscriptions(user._id);
    await Subscription.insertMany(subscriptions);
    process.stdout.write(`Added ${subscriptions.length} demo subscriptions.\n`);
  } finally {
    await mongoose.disconnect();
  }
}

seed().catch((error) => {
  process.stderr.write(`Seed failed: ${error.stack ?? error}\n`);
  process.exitCode = 1;
});
