import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import SubscriptionsPage from '../pages/SubscriptionsPage.jsx';
import { formatCurrency } from '../utils/format.js';
import {
  mockCancelledSub,
  mockNetflix,
  mockPausedSub,
  mockSpotify,
  mockSubscriptions,
  mockTrialActive,
  mockUser,
} from './fixtures/mockData.js';

vi.mock('../api/subscriptions.js', () => ({
  getSubscriptions: vi.fn(),
  deleteSubscription: vi.fn(),
  markSubscriptionPaid: vi.fn(),
  updateSubscriptionStatus: vi.fn(),
}));

vi.mock('../context/AuthContext.jsx', () => ({
  useAuth: vi.fn(),
}));

import {
  deleteSubscription,
  getSubscriptions,
  markSubscriptionPaid,
  updateSubscriptionStatus,
} from '../api/subscriptions.js';
import { useAuth } from '../context/AuthContext.jsx';

const inr = (amount) => formatCurrency(amount, mockUser.currency);

function renderPage() {
  return render(
    <MemoryRouter>
      <SubscriptionsPage />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  useAuth.mockReturnValue({ user: mockUser });
  deleteSubscription.mockResolvedValue({ deleted: true });
  markSubscriptionPaid.mockImplementation(async (id) => ({
    ...mockNetflix,
    _id: id,
    isPaid: true,
    lastPaidAt: new Date().toISOString(),
    nextBillingDate: '2027-01-01T00:00:00.000Z',
    paidThrough: mockNetflix.nextBillingDate,
  }));
  updateSubscriptionStatus.mockResolvedValue({});
});

describe('SubscriptionsPage — list rendering', () => {
  it('renders subscriptions with formatted amounts, billing cycles, and status badges', async () => {
    getSubscriptions.mockResolvedValue([mockNetflix, mockSpotify, mockTrialActive]);

    renderPage();

    expect(await screen.findByText('Netflix')).toBeInTheDocument();
    expect(screen.getByText('Spotify Premium')).toBeInTheDocument();
    expect(screen.getByText('MasterClass Trial')).toBeInTheDocument();

    // Amounts + cycle suffix ("₹649 / monthly" is split across nodes) —
    // scoped per card, since amounts/cycles repeat across cards.
    const netflixCard = screen.getByText('Netflix').closest('article');
    const spotifyCard = screen.getByText('Spotify Premium').closest('article');

    expect(within(netflixCard).getByText(inr(649))).toBeInTheDocument();
    expect(within(netflixCard).getByText('/ monthly')).toBeInTheDocument();
    expect(within(netflixCard).getByText(`${inr(649)} / month`)).toBeInTheDocument();

    expect(within(spotifyCard).getByText(inr(1199))).toBeInTheDocument();
    expect(within(spotifyCard).getByText('/ yearly')).toBeInTheDocument();
    expect(
      within(spotifyCard).getByText(`${inr(mockSpotify.monthlyCost)} / month`),
    ).toBeInTheDocument();

    // Status badges (text is lower-case in the DOM, capitalized via CSS) —
    // scoped per card since two cards are "active".
    expect(within(netflixCard).getByText('active', { selector: 'span' })).toBeInTheDocument();
    expect(within(spotifyCard).getByText('active', { selector: 'span' })).toBeInTheDocument();
    expect(screen.getByText('trial', { selector: 'span' })).toBeInTheDocument();

    // Category labels (scoped: the filter dropdown has same-named options).
    expect(within(netflixCard).getByText('Entertainment')).toBeInTheDocument();
    expect(within(spotifyCard).getByText('Music')).toBeInTheDocument();
  });

  it('shows the empty state when the list is empty', async () => {
    getSubscriptions.mockResolvedValue([]);

    renderPage();

    expect(await screen.findByText('No subscriptions yet')).toBeInTheDocument();
    expect(screen.getByText(/Add a subscription or free trial/)).toBeInTheDocument();
  });

  it('explains subscription statuses and actions when the guide opens', async () => {
    const user = userEvent.setup();
    getSubscriptions.mockResolvedValue([]);

    renderPage();

    const guideButton = await screen.findByRole('button', {
      name: /A quick guide to your subscription labels/,
    });
    expect(guideButton).toHaveAttribute('aria-expanded', 'false');

    await user.click(guideButton);

    expect(guideButton).toHaveAttribute('aria-expanded', 'true');
    for (const label of [
      'Active',
      'Trial',
      'Activate',
      'Reactivate',
      'Paid',
      'Cancelled',
      'Paused',
    ]) {
      expect(screen.getByText(label, { selector: 'dt' })).toBeInTheDocument();
    }
  });
});

describe('SubscriptionsPage — filters and search hit the API', () => {
  beforeEach(() => {
    getSubscriptions.mockResolvedValue(mockSubscriptions);
  });

  describe('SubscriptionsPage — external payment tracking', () => {
    it('marks an active billing period paid and updates the card', async () => {
      const user = userEvent.setup();
      getSubscriptions.mockResolvedValue([mockNetflix]);

      renderPage();

      const card = (await screen.findByText('Netflix')).closest('article');
      await user.click(
        within(card).getByRole('button', { name: 'Mark paid' }),
      );

      await waitFor(() =>
        expect(markSubscriptionPaid).toHaveBeenCalledWith(mockNetflix._id),
      );
      expect(await within(card).findByText('Paid')).toBeInTheDocument();
      expect(
        within(card).queryByRole('button', { name: 'Mark paid' }),
      ).not.toBeInTheDocument();
      expect(screen.getByText('Netflix marked as paid.')).toBeInTheDocument();
    });

    it('shows Subscribed for trials and converts the card to paid active', async () => {
      const user = userEvent.setup();
      getSubscriptions.mockResolvedValue([mockTrialActive]);
      markSubscriptionPaid.mockResolvedValue({
        ...mockTrialActive,
        status: 'active',
        isPaid: true,
        lastPaidAt: new Date().toISOString(),
      });

      renderPage();

      const card = (await screen.findByText('MasterClass Trial')).closest('article');
      await user.click(
        within(card).getByRole('button', { name: 'Subscribed' }),
      );

      await waitFor(() =>
        expect(markSubscriptionPaid).toHaveBeenCalledWith(mockTrialActive._id),
      );
      expect(await within(card).findByText('Paid')).toBeInTheDocument();
      expect(within(card).getByText('active', { selector: 'span' })).toBeInTheDocument();
      expect(screen.getByText('MasterClass Trial subscribed.')).toBeInTheDocument();
    });

    it('does not offer payment actions for paused or cancelled subscriptions', async () => {
      getSubscriptions.mockResolvedValue([mockPausedSub, mockCancelledSub]);

      renderPage();

      expect(await screen.findByText('Audible')).toBeInTheDocument();
      expect(screen.getByText('NordVPN')).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Mark paid' })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Subscribed' })).not.toBeInTheDocument();
    });
  });

  it('passes the initial params and refetches when the status filter changes', async () => {
    const user = userEvent.setup();
    renderPage();

    expect(await screen.findByText('Netflix')).toBeInTheDocument();
    expect(getSubscriptions).toHaveBeenLastCalledWith({
      order: 'asc',
      sort: 'nextBilling',
    });

    await user.selectOptions(screen.getByLabelText('Status'), 'trial');

    await waitFor(() =>
      expect(getSubscriptions).toHaveBeenLastCalledWith(
        expect.objectContaining({ status: 'trial' }),
      ),
    );
  });

  it('passes the category filter to the API', async () => {
    const user = userEvent.setup();
    renderPage();

    expect(await screen.findByText('Netflix')).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Category'), 'Music');

    await waitFor(() =>
      expect(getSubscriptions).toHaveBeenLastCalledWith(
        expect.objectContaining({ category: 'Music' }),
      ),
    );
  });

  it('debounces search input (300ms) before passing it to the API', async () => {
    const user = userEvent.setup();
    renderPage();

    expect(await screen.findByText('Netflix')).toBeInTheDocument();
    const callsBefore = getSubscriptions.mock.calls.length;

    await user.type(screen.getByLabelText('Search by name'), 'net');

    // Immediately after typing, no new request yet (debounce pending).
    expect(getSubscriptions.mock.calls.length).toBe(callsBefore);

    await waitFor(() =>
      expect(getSubscriptions).toHaveBeenLastCalledWith(
        expect.objectContaining({ search: 'net' }),
      ),
    );
  });
});

describe('SubscriptionsPage — delete behind ConfirmationDialog', () => {
  beforeEach(() => {
    getSubscriptions.mockResolvedValue([mockNetflix, mockSpotify]);
  });

  function netflixCard() {
    const heading = screen.getByText('Netflix');
    return heading.closest('article');
  }

  it('does not call the delete API until the dialog is confirmed, then removes the card', async () => {
    const user = userEvent.setup();
    renderPage();

    expect(await screen.findByText('Netflix')).toBeInTheDocument();

    await user.click(within(netflixCard()).getByRole('button', { name: 'Delete' }));

    // Dialog is open; API not called yet.
    expect(deleteSubscription).not.toHaveBeenCalled();
    const dialog = screen.getByRole('alertdialog');
    expect(dialog).toHaveTextContent('Delete Netflix? This cannot be undone.');
    expect(dialog).toHaveTextContent('Delete subscription?');

    await user.click(
      within(dialog).getByRole('button', { name: 'Delete subscription' }),
    );

    await waitFor(() =>
      expect(deleteSubscription).toHaveBeenCalledWith(mockNetflix._id),
    );
    await waitFor(() =>
      expect(screen.queryByText('Netflix')).not.toBeInTheDocument(),
    );
    // Toast confirms the deletion.
    expect(screen.getByText('Netflix deleted.')).toBeInTheDocument();
  });

  it('cancelling the dialog aborts the delete', async () => {
    const user = userEvent.setup();
    renderPage();

    expect(await screen.findByText('Netflix')).toBeInTheDocument();

    await user.click(within(netflixCard()).getByRole('button', { name: 'Delete' }));
    const dialog = screen.getByRole('alertdialog');

    await user.click(within(dialog).getByRole('button', { name: 'Keep it' }));

    expect(deleteSubscription).not.toHaveBeenCalled();
    expect(screen.getByText('Netflix')).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument(),
    );
  });

  it('cancelling a subscription also goes through the dialog', async () => {
    const user = userEvent.setup();
    getSubscriptions.mockResolvedValue([mockCancelledSub, mockNetflix]);
    // A cancelled sub offers only "Reactivate"; use the active Netflix card
    // to trigger the cancel flow.
    renderPage();

    expect(await screen.findByText('Netflix')).toBeInTheDocument();

    await user.click(within(netflixCard()).getByRole('button', { name: 'Cancel' }));

    expect(updateSubscriptionStatus).not.toHaveBeenCalled();
    const dialog = screen.getByRole('alertdialog');
    expect(dialog).toHaveTextContent('Cancel Netflix? You can reactivate it later.');

    await user.click(
      within(dialog).getByRole('button', { name: 'Cancel subscription' }),
    );

    await waitFor(() =>
      expect(updateSubscriptionStatus).toHaveBeenCalledWith(
        mockNetflix._id,
        'cancelled',
      ),
    );
  });
});
