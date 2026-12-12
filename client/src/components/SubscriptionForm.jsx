import { useState } from 'react';
import {
  BILLING_CYCLES,
  DEFAULT_BILLING_CYCLE,
  DEFAULT_SUBSCRIPTION_CATEGORY,
  DEFAULT_SUBSCRIPTION_STATUS,
  SUBSCRIPTION_CATEGORIES,
  SUBSCRIPTION_STATUSES,
  SUBSCRIPTION_STATUS,
} from '../utils/constants.js';
import { format } from 'date-fns';

function toDateInputValue(value) {
  if (!value) {
    return '';
  }

  return typeof value === 'string'
    ? value.slice(0, 10)
    : format(value, 'yyyy-MM-dd');
}

function getInitialValues(subscription) {
  if (!subscription) {
    return {
      name: '',
      category: DEFAULT_SUBSCRIPTION_CATEGORY,
      amount: '',
      billingCycle: DEFAULT_BILLING_CYCLE,
      startDate: format(new Date(), 'yyyy-MM-dd'),
      status: DEFAULT_SUBSCRIPTION_STATUS,
      trialEndsAt: '',
      reminderDaysBefore: '3',
      paymentMethod: '',
      url: '',
      notes: '',
    };
  }

  return {
    name: subscription.name,
    category: subscription.category,
    amount: String(subscription.amount),
    billingCycle: subscription.billingCycle,
    startDate: toDateInputValue(subscription.startDate),
    status: subscription.status,
    trialEndsAt: toDateInputValue(subscription.trialEndsAt),
    reminderDaysBefore: String(subscription.reminderDaysBefore),
    paymentMethod: subscription.paymentMethod ?? '',
    url: subscription.url ?? '',
    notes: subscription.notes ?? '',
  };
}

function validate(values, isEditing) {
  const errors = {};
  const normalizedName = values.name.trim();
  const amount = Number(values.amount);
  const reminderDaysBefore = Number(values.reminderDaysBefore);

  if (!normalizedName || normalizedName.length > 80) {
    errors.name = 'Name must be between 1 and 80 characters';
  }
  if (!SUBSCRIPTION_CATEGORIES.includes(values.category)) {
    errors.category = 'Choose a category';
  }
  if (!values.amount.trim() || !Number.isFinite(amount) || amount < 0) {
    errors.amount = 'Amount must be a non-negative number';
  }
  if (!BILLING_CYCLES.includes(values.billingCycle)) {
    errors.billingCycle = 'Choose a billing cycle';
  }
  if (!values.startDate || Number.isNaN(Date.parse(values.startDate))) {
    errors.startDate = 'Choose a valid start date';
  }
  if (
    !isEditing &&
    !SUBSCRIPTION_STATUSES.includes(values.status)
  ) {
    errors.status = 'Choose a status';
  }
  if (values.status === SUBSCRIPTION_STATUS.TRIAL) {
    const today = toDateInputValue(new Date());

    if (!values.trialEndsAt) {
      errors.trialEndsAt = 'Choose when the trial ends';
    } else if (
      values.trialEndsAt <= today ||
      values.trialEndsAt <= values.startDate
    ) {
      errors.trialEndsAt =
        'Trial end date must be after today and the start date';
    }
  }
  if (
    !values.reminderDaysBefore.trim() ||
    !Number.isInteger(reminderDaysBefore) ||
    reminderDaysBefore < 0 ||
    reminderDaysBefore > 30
  ) {
    errors.reminderDaysBefore = 'Reminder must be between 0 and 30 days';
  }
  if (values.paymentMethod.trim().length > 100) {
    errors.paymentMethod = 'Payment method must be at most 100 characters';
  }
  if (values.url.trim()) {
    try {
      new URL(values.url);
    } catch {
      errors.url = 'Enter a valid URL';
    }
    if (values.url.trim().length > 2048) {
      errors.url = 'URL must be at most 2048 characters';
    }
  }
  if (values.notes.length > 500) {
    errors.notes = 'Notes must be at most 500 characters';
  }

  return errors;
}

function FieldError({ id, message }) {
  if (!message) {
    return null;
  }

  return (
    <p className="mt-1 text-sm text-rose-700" id={`${id}-error`}>
      {message}
    </p>
  );
}

export default function SubscriptionForm({
  isEditing = false,
  isSubmitting,
  onCancel,
  onSubmit,
  serverError,
  serverFieldErrors = {},
  subscription,
}) {
  const [values, setValues] = useState(() => getInitialValues(subscription));
  const [errors, setErrors] = useState({});
  const [editedFields, setEditedFields] = useState({});

  function updateField(event) {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: '' }));
    setEditedFields((current) => ({ ...current, [name]: true }));
  }

  function fieldError(name) {
    return errors[name] || (editedFields[name] ? '' : serverFieldErrors[name]);
  }

  function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = validate(values, isEditing);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    const payload = {
      name: values.name.trim(),
      category: values.category,
      amount: Number(values.amount),
      billingCycle: values.billingCycle,
      startDate: values.startDate,
      reminderDaysBefore: Number(values.reminderDaysBefore),
      paymentMethod: values.paymentMethod.trim() || undefined,
      url: values.url.trim() || undefined,
      notes: values.notes.trim() || undefined,
    };

    if (!isEditing) {
      payload.status = values.status;
    }
    if (values.status === SUBSCRIPTION_STATUS.TRIAL) {
      payload.trialEndsAt = values.trialEndsAt;
    }

    onSubmit(payload);
  }

  return (
    <form
      className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      noValidate
      onSubmit={handleSubmit}
    >
      {serverError && (
        <p
          className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800"
          role="alert"
        >
          {serverError}
        </p>
      )}
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="mb-1.5 block text-sm font-medium" htmlFor="name">
            Name
          </label>
          <input
            aria-describedby={fieldError('name') ? 'name-error' : undefined}
            aria-invalid={Boolean(fieldError('name'))}
            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 focus:border-indigo-500"
            id="name"
            maxLength={80}
            name="name"
            onChange={updateField}
            required
            value={values.name}
          />
          <FieldError id="name" message={fieldError('name')} />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium" htmlFor="category">
            Category
          </label>
          <select
            aria-describedby={
              fieldError('category') ? 'category-error' : undefined
            }
            aria-invalid={Boolean(fieldError('category'))}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 focus:border-indigo-500"
            id="category"
            name="category"
            onChange={updateField}
            value={values.category}
          >
            {SUBSCRIPTION_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
          <FieldError id="category" message={fieldError('category')} />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium" htmlFor="amount">
            Amount per cycle
          </label>
          <input
            aria-describedby={fieldError('amount') ? 'amount-error' : undefined}
            aria-invalid={Boolean(fieldError('amount'))}
            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 focus:border-indigo-500"
            id="amount"
            min="0"
            name="amount"
            onChange={updateField}
            required
            step="any"
            type="number"
            value={values.amount}
          />
          <FieldError id="amount" message={fieldError('amount')} />
        </div>

        <div>
          <label
            className="mb-1.5 block text-sm font-medium"
            htmlFor="billingCycle"
          >
            Billing cycle
          </label>
          <select
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 focus:border-indigo-500"
            id="billingCycle"
            name="billingCycle"
            onChange={updateField}
            value={values.billingCycle}
          >
            {BILLING_CYCLES.map((cycle) => (
              <option key={cycle} value={cycle}>
                {cycle.charAt(0).toUpperCase() + cycle.slice(1)}
              </option>
            ))}
          </select>
          <FieldError id="billingCycle" message={fieldError('billingCycle')} />
        </div>

        <div>
          <label
            className="mb-1.5 block text-sm font-medium"
            htmlFor="startDate"
          >
            First charge date
          </label>
          <input
            aria-describedby={
              fieldError('startDate') ? 'startDate-error' : undefined
            }
            aria-invalid={Boolean(fieldError('startDate'))}
            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 focus:border-indigo-500"
            id="startDate"
            name="startDate"
            onChange={updateField}
            required
            type="date"
            value={values.startDate}
          />
          <FieldError id="startDate" message={fieldError('startDate')} />
        </div>

        {!isEditing && (
          <div>
            <label
              className="mb-1.5 block text-sm font-medium"
              htmlFor="status"
            >
              Status
            </label>
            <select
              aria-describedby={fieldError('status') ? 'status-error' : undefined}
              aria-invalid={Boolean(fieldError('status'))}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 focus:border-indigo-500"
              id="status"
              name="status"
              onChange={updateField}
              value={values.status}
            >
              {SUBSCRIPTION_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status.charAt(0).toUpperCase() + status.slice(1)}
                </option>
              ))}
            </select>
            <FieldError id="status" message={fieldError('status')} />
          </div>
        )}

        {values.status === SUBSCRIPTION_STATUS.TRIAL && (
          <div>
            <label
              className="mb-1.5 block text-sm font-medium"
              htmlFor="trialEndsAt"
            >
              Trial ends
            </label>
            <input
              aria-describedby={
                fieldError('trialEndsAt') ? 'trialEndsAt-error' : undefined
              }
              aria-invalid={Boolean(fieldError('trialEndsAt'))}
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 focus:border-indigo-500"
              id="trialEndsAt"
              name="trialEndsAt"
              onChange={updateField}
              required
              type="date"
              value={values.trialEndsAt}
            />
            <FieldError id="trialEndsAt" message={fieldError('trialEndsAt')} />
          </div>
        )}

        <div>
          <label
            className="mb-1.5 block text-sm font-medium"
            htmlFor="reminderDaysBefore"
          >
            Reminder days before
          </label>
          <input
            aria-describedby={
              fieldError('reminderDaysBefore')
                ? 'reminderDaysBefore-error'
                : undefined
            }
            aria-invalid={Boolean(fieldError('reminderDaysBefore'))}
            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 focus:border-indigo-500"
            id="reminderDaysBefore"
            max="30"
            min="0"
            name="reminderDaysBefore"
            onChange={updateField}
            required
            step="1"
            type="number"
            value={values.reminderDaysBefore}
          />
          <FieldError
            id="reminderDaysBefore"
            message={fieldError('reminderDaysBefore')}
          />
        </div>

        <div>
          <label
            className="mb-1.5 block text-sm font-medium"
            htmlFor="paymentMethod"
          >
            Payment method <span className="font-normal text-slate-500">(optional)</span>
          </label>
          <input
            aria-describedby={
              fieldError('paymentMethod') ? 'paymentMethod-error' : undefined
            }
            aria-invalid={Boolean(fieldError('paymentMethod'))}
            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 focus:border-indigo-500"
            id="paymentMethod"
            maxLength={100}
            name="paymentMethod"
            onChange={updateField}
            value={values.paymentMethod}
          />
          <FieldError
            id="paymentMethod"
            message={fieldError('paymentMethod')}
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium" htmlFor="url">
            Website <span className="font-normal text-slate-500">(optional)</span>
          </label>
          <input
            aria-describedby={fieldError('url') ? 'url-error' : undefined}
            aria-invalid={Boolean(fieldError('url'))}
            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 focus:border-indigo-500"
            id="url"
            maxLength={2048}
            name="url"
            onChange={updateField}
            type="url"
            value={values.url}
          />
          <FieldError id="url" message={fieldError('url')} />
        </div>

        <div className="sm:col-span-2">
          <label className="mb-1.5 block text-sm font-medium" htmlFor="notes">
            Notes <span className="font-normal text-slate-500">(optional)</span>
          </label>
          <textarea
            aria-describedby={fieldError('notes') ? 'notes-error' : undefined}
            aria-invalid={Boolean(fieldError('notes'))}
            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 focus:border-indigo-500"
            id="notes"
            maxLength={500}
            name="notes"
            onChange={updateField}
            rows={3}
            value={values.notes}
          />
          <FieldError id="notes" message={fieldError('notes')} />
        </div>
      </div>

      <div className="flex flex-col-reverse justify-end gap-3 border-t border-slate-100 pt-4 sm:flex-row">
        <button
          className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          onClick={onCancel}
          type="button"
        >
          Cancel
        </button>
        <button
          className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
          disabled={isSubmitting}
          type="submit"
        >
          {isSubmitting
            ? 'Saving...'
            : isEditing
              ? 'Save changes'
              : 'Add subscription'}
        </button>
      </div>
    </form>
  );
}
