import { addDays, addMonths, startOfDay, subDays, subMonths } from 'date-fns';
import { SUBSCRIPTION_STATUS } from '../constants/subscription.constants.js';

function getLastJanuary31(date) {
  const anchor = new Date(date.getFullYear(), 0, 31);

  if (anchor > date) {
    anchor.setFullYear(anchor.getFullYear() - 1);
  }

  return anchor;
}

function monthlyAnchorBefore(targetDate) {
  for (let monthsBack = 1; monthsBack <= 12; monthsBack += 1) {
    const anchor = subMonths(targetDate, monthsBack);

    if (addMonths(anchor, monthsBack).getTime() === targetDate.getTime()) {
      return anchor;
    }
  }

  throw new Error('Unable to create monthly anchor for demo renewal');
}

export function createDemoSubscriptions(userId, today = new Date()) {
  const date = startOfDay(today);
  const dueDate = (daysFromNow) =>
    monthlyAnchorBefore(addDays(date, daysFromNow));

  return [
    {
      user: userId,
      name: 'Netflix',
      category: 'Entertainment',
      amount: 649,
      billingCycle: 'monthly',
      startDate: dueDate(1),
      status: SUBSCRIPTION_STATUS.ACTIVE,
      reminderDaysBefore: 7,
      paymentMethod: 'HDFC Credit Card',
      url: 'https://www.netflix.com',
    },
    {
      user: userId,
      name: 'Spotify Premium',
      category: 'Music',
      amount: 119,
      billingCycle: 'monthly',
      startDate: dueDate(3),
      status: SUBSCRIPTION_STATUS.ACTIVE,
      reminderDaysBefore: 7,
      paymentMethod: 'UPI AutoPay',
      url: 'https://www.spotify.com',
    },
    {
      user: userId,
      name: 'iCloud+',
      category: 'Utilities',
      amount: 75,
      billingCycle: 'monthly',
      startDate: dueDate(5),
      status: SUBSCRIPTION_STATUS.ACTIVE,
      reminderDaysBefore: 7,
      paymentMethod: 'Apple Pay',
      url: 'https://www.icloud.com',
    },
    {
      user: userId,
      name: 'Notion Plus Trial',
      category: 'Productivity',
      amount: 800,
      billingCycle: 'monthly',
      startDate: subDays(date, 5),
      status: SUBSCRIPTION_STATUS.TRIAL,
      trialEndsAt: addDays(date, 2),
      reminderDaysBefore: 3,
      paymentMethod: 'Visa ending 4242',
      url: 'https://www.notion.so',
    },
    {
      user: userId,
      name: 'Canva Pro Trial',
      category: 'Productivity',
      amount: 499,
      billingCycle: 'monthly',
      startDate: subDays(date, 4),
      status: SUBSCRIPTION_STATUS.TRIAL,
      trialEndsAt: addDays(date, 6),
      reminderDaysBefore: 7,
      paymentMethod: 'UPI AutoPay',
      url: 'https://www.canva.com',
    },
    {
      user: userId,
      name: 'Cult.fit Pass',
      category: 'Fitness',
      amount: 4499,
      billingCycle: 'quarterly',
      startDate: subDays(date, 80),
      status: SUBSCRIPTION_STATUS.ACTIVE,
      reminderDaysBefore: 7,
      paymentMethod: 'ICICI Credit Card',
      url: 'https://www.cult.fit',
    },
    {
      user: userId,
      name: 'Amazon Prime',
      category: 'Entertainment',
      amount: 1499,
      billingCycle: 'yearly',
      startDate: subDays(date, 350),
      status: SUBSCRIPTION_STATUS.ACTIVE,
      reminderDaysBefore: 7,
      paymentMethod: 'Amazon Pay',
      url: 'https://www.amazon.in/prime',
    },
    {
      user: userId,
      name: 'Weekly Tiffin Service',
      category: 'Other',
      amount: 1100,
      billingCycle: 'weekly',
      startDate: subDays(date, 3),
      status: SUBSCRIPTION_STATUS.ACTIVE,
      reminderDaysBefore: 3,
      paymentMethod: 'UPI',
    },
    {
      user: userId,
      name: "Gold's Gym Membership",
      category: 'Fitness',
      amount: 2500,
      billingCycle: 'monthly',
      startDate: subDays(date, 40),
      status: SUBSCRIPTION_STATUS.PAUSED,
      reminderDaysBefore: 3,
      paymentMethod: 'RuPay Credit Card',
    },
    {
      user: userId,
      name: 'Disney+ Hotstar',
      category: 'Entertainment',
      amount: 1499,
      billingCycle: 'yearly',
      startDate: subDays(date, 200),
      status: SUBSCRIPTION_STATUS.CANCELLED,
      cancelledAt: subDays(date, 20),
      reminderDaysBefore: 7,
      paymentMethod: 'UPI AutoPay',
    },
    {
      user: userId,
      name: 'DigitalOcean',
      category: 'Cloud/Dev Tools',
      amount: 549,
      billingCycle: 'monthly',
      startDate: getLastJanuary31(date),
      status: SUBSCRIPTION_STATUS.ACTIVE,
      reminderDaysBefore: 7,
      paymentMethod: 'Visa ending 4242',
      url: 'https://www.digitalocean.com',
    },
  ];
}
