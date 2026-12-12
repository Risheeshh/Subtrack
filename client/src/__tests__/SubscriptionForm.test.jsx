import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import SubscriptionForm from '../components/SubscriptionForm.jsx';

function isoDaysFromNow(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

const TOMORROW = isoDaysFromNow(1);
const IN_14_DAYS = isoDaysFromNow(14);
const TODAY = isoDaysFromNow(0);

function renderForm(overrides = {}) {
  const onSubmit = vi.fn();
  const onCancel = vi.fn();
  render(
    <SubscriptionForm
      isSubmitting={false}
      onCancel={onCancel}
      onSubmit={onSubmit}
      {...overrides}
    />,
  );
  return { onSubmit, onCancel };
}

const field = (label) => screen.getByLabelText(label, { exact: false });
const submitButton = () => screen.getByRole('button', { name: 'Add subscription' });

describe('SubscriptionForm — validation blocks submission', () => {
  it('shows errors and does not call onSubmit when name and amount are missing', async () => {
    const user = userEvent.setup();
    const { onSubmit } = renderForm();

    await user.click(submitButton());

    expect(onSubmit).not.toHaveBeenCalled();
    expect(
      screen.getByText('Name must be between 1 and 80 characters'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Amount must be a non-negative number'),
    ).toBeInTheDocument();
    expect(field('Name')).toHaveAttribute('aria-invalid', 'true');
    expect(field('Amount per cycle')).toHaveAttribute('aria-invalid', 'true');
  });

  it('rejects a negative amount', async () => {
    const user = userEvent.setup();
    const { onSubmit } = renderForm();

    await user.type(field('Name'), 'Netflix');
    // min="0" does not stop typing a negative value in jsdom; the form's
    // own validate() must catch it.
    await user.type(field('Amount per cycle'), '-5');
    await user.click(submitButton());

    expect(onSubmit).not.toHaveBeenCalled();
    expect(
      screen.getByText('Amount must be a non-negative number'),
    ).toBeInTheDocument();
  });

  it('rejects a reminderDaysBefore outside 0..30', async () => {
    const user = userEvent.setup();
    const { onSubmit } = renderForm();

    await user.type(field('Name'), 'Netflix');
    await user.type(field('Amount per cycle'), '649');
    await user.clear(field('Reminder days before'));
    await user.type(field('Reminder days before'), '45');
    await user.click(submitButton());

    expect(onSubmit).not.toHaveBeenCalled();
    expect(
      screen.getByText('Reminder must be between 0 and 30 days'),
    ).toBeInTheDocument();
  });
});

describe('SubscriptionForm — trial status reveals trialEndsAt', () => {
  it('hides the trial-end field until status is switched to trial', async () => {
    const user = userEvent.setup();
    renderForm();

    expect(screen.queryByLabelText('Trial ends')).not.toBeInTheDocument();

    await user.selectOptions(field('Status'), 'trial');

    expect(field('Trial ends')).toBeInTheDocument();
  });

  it('rejects submission when trialEndsAt is left empty', async () => {
    const user = userEvent.setup();
    const { onSubmit } = renderForm();

    await user.type(field('Name'), 'MasterClass Trial');
    await user.type(field('Amount per cycle'), '499');
    await user.selectOptions(field('Status'), 'trial');
    await user.click(submitButton());

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText('Choose when the trial ends')).toBeInTheDocument();
  });

  it('rejects a trial end date that is today (must be after today)', async () => {
    const user = userEvent.setup();
    const { onSubmit } = renderForm();

    await user.type(field('Name'), 'MasterClass Trial');
    await user.type(field('Amount per cycle'), '499');
    await user.selectOptions(field('Status'), 'trial');
    await user.type(field('Trial ends'), TODAY);
    await user.click(submitButton());

    expect(onSubmit).not.toHaveBeenCalled();
    expect(
      screen.getByText('Trial end date must be after today and the start date'),
    ).toBeInTheDocument();
  });

  it('submits a valid trial payload including trialEndsAt', async () => {
    const user = userEvent.setup();
    const { onSubmit } = renderForm();

    await user.type(field('Name'), 'MasterClass Trial');
    await user.type(field('Amount per cycle'), '499');
    await user.selectOptions(field('Category'), 'Education');
    await user.selectOptions(field('Status'), 'trial');
    await user.type(field('Trial ends'), IN_14_DAYS);
    await user.click(submitButton());

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'MasterClass Trial',
        amount: 499,
        category: 'Education',
        status: 'trial',
        trialEndsAt: IN_14_DAYS,
      }),
    );
  });
});

describe('SubscriptionForm — clean typed payload', () => {
  it('submits numbers as numbers and trims strings', async () => {
    const user = userEvent.setup();
    const { onSubmit } = renderForm();

    await user.type(field('Name'), '  Netflix  ');
    await user.selectOptions(field('Category'), 'Entertainment');
    await user.type(field('Amount per cycle'), '649');
    await user.selectOptions(field('Billing cycle'), 'monthly');
    // The date input starts pre-filled with today; clear it first or the
    // typed digits land on top of the existing segments.
    await user.clear(field('First charge date'));
    await user.type(field('First charge date'), TOMORROW);
    await user.type(field('Payment method'), 'HDFC Credit Card');
    await user.type(field('Website'), 'https://www.netflix.com');
    await user.click(submitButton());

    expect(onSubmit).toHaveBeenCalledTimes(1);
    const payload = onSubmit.mock.calls[0][0];
    expect(payload).toMatchObject({
      name: 'Netflix',
      category: 'Entertainment',
      billingCycle: 'monthly',
      startDate: TOMORROW,
      status: 'active',
      reminderDaysBefore: 3,
      paymentMethod: 'HDFC Credit Card',
      url: 'https://www.netflix.com',
    });
    expect(typeof payload.amount).toBe('number');
    expect(payload.amount).toBe(649);
    expect(typeof payload.reminderDaysBefore).toBe('number');
  });

  it('omits empty optional strings (undefined) instead of sending ""', async () => {
    const user = userEvent.setup();
    const { onSubmit } = renderForm();

    await user.type(field('Name'), 'Netflix');
    await user.type(field('Amount per cycle'), '649');
    await user.click(submitButton());

    expect(onSubmit).toHaveBeenCalledTimes(1);
    const payload = onSubmit.mock.calls[0][0];
    expect(payload.paymentMethod).toBeUndefined();
    expect(payload.url).toBeUndefined();
    expect(payload.notes).toBeUndefined();
    expect(payload.trialEndsAt).toBeUndefined();
  });

  it('calls onCancel without submitting', async () => {
    const user = userEvent.setup();
    const { onSubmit, onCancel } = renderForm();

    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
