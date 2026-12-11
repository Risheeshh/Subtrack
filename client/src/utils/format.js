import { format, isValid, parseISO } from 'date-fns';

export function formatCurrency(amount, currency = 'INR') {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatDate(value, pattern = 'd MMM yyyy') {
  const date = value instanceof Date ? value : parseISO(value);

  if (!isValid(date)) {
    return 'Invalid date';
  }

  return format(date, pattern);
}

export function formatDaysUntil(days) {
  if (days === 0) {
    return 'Today';
  }
  if (days === 1) {
    return 'In 1 day';
  }
  if (days > 1) {
    return `In ${days} days`;
  }
  if (days === -1) {
    return '1 day ago';
  }

  return `${Math.abs(days)} days ago`;
}

export function formatBillingCycle(cycle) {
  return cycle.charAt(0).toUpperCase() + cycle.slice(1);
}
