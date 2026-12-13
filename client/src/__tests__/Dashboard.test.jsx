import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import DashboardPage from '../pages/DashboardPage.jsx';
import { formatCurrency } from '../utils/format.js';
import {
  mockEmptySummary,
  mockServerError,
  mockSummary,
  mockUser,
} from './fixtures/mockData.js';

vi.mock('../api/summary.js', () => ({
  getSummary: vi.fn(),
}));

vi.mock('../context/AuthContext.jsx', () => ({
  useAuth: vi.fn(),
}));

import { getSummary } from '../api/summary.js';
import { useAuth } from '../context/AuthContext.jsx';

const inr = (amount) => formatCurrency(amount, mockUser.currency);

function renderDashboard() {
  return render(
    <MemoryRouter>
      <DashboardPage />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  useAuth.mockReturnValue({ user: mockUser });
});

describe('DashboardPage', () => {
  it('shows the loading indicator while the summary request is pending', () => {
    getSummary.mockReturnValue(new Promise(() => {})); // never resolves

    renderDashboard();

    expect(
      screen.getByRole('status', { name: 'Loading spending summary' }),
    ).toBeInTheDocument();
    expect(screen.queryByText('Monthly spend')).not.toBeInTheDocument();
  });

  it('shows a first-subscription call-to-action when the account is empty', async () => {
    getSummary.mockResolvedValue(mockEmptySummary);

    renderDashboard();

    expect(
      await screen.findByText('Start tracking your subscriptions'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Add your first subscription' }),
    ).toHaveAttribute('href', '/subscriptions/new');
    expect(screen.queryByText('Monthly spend')).not.toBeInTheDocument();
    expect(
      screen.queryByText('No upcoming renewals or trial endings in your reminder windows.'),
    ).not.toBeInTheDocument();
  });

  it('renders the server error message when the summary request rejects', async () => {
    getSummary.mockRejectedValue(mockServerError);

    renderDashboard();

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(
      'Unable to load your summary. Please retry.',
    );
    expect(
      screen.getByRole('button', { name: 'Try again' }),
    ).toBeInTheDocument();
    expect(screen.queryByText('Monthly spend')).not.toBeInTheDocument();
  });

  it('renders totals, counts, and trial spend from the summary payload', async () => {
    getSummary.mockResolvedValue(mockSummary);

    renderDashboard();

    expect(await screen.findByText(inr(5557))).toBeInTheDocument(); // monthlyTotal
    expect(screen.getByText(inr(66684))).toBeInTheDocument(); // yearlyTotal
    expect(screen.getByText('4')).toBeInTheDocument(); // activeCount
    expect(screen.getByText('1')).toBeInTheDocument(); // trialCount
    expect(
      screen.getByText(`${inr(499)} / month after trial conversion`),
    ).toBeInTheDocument();
  });

  it('renders upcoming alerts with severity badges (urgent -> "Soon", soon -> "Upcoming")', async () => {
    getSummary.mockResolvedValue(mockSummary);

    renderDashboard();

    expect(await screen.findByText('YouTube Premium')).toBeInTheDocument();
    expect(screen.getByText('MasterClass Trial')).toBeInTheDocument();
    expect(screen.getByText('Notion Plus')).toBeInTheDocument();

    // SubscriptionCard-style "Renews ... - In 1 day" lines come from
    // formatDaysUntil(daysLeft).
    expect(screen.getByText(/Renews .*In 1 day/)).toBeInTheDocument();
    expect(screen.getByText(/Trial ends .*In 2 days/)).toBeInTheDocument();
    expect(screen.getByText(/Renews .*In 3 days/)).toBeInTheDocument();

    // Severity presentation (see DashboardPage UpcomingAlerts).
    expect(screen.getAllByText('Soon')).toHaveLength(1); // the urgent alert
    expect(screen.getAllByText('Upcoming')).toHaveLength(2); // the two soon alerts

    // Alert amounts are formatted in the user's currency.
    expect(screen.getByText(inr(129))).toBeInTheDocument();
    expect(screen.getByText(inr(499))).toBeInTheDocument();
    expect(screen.getByText(inr(450))).toBeInTheDocument();
  });

  it('shows all recent payment entries with paid dates and amounts', async () => {
    getSummary.mockResolvedValue(mockSummary);

    renderDashboard();

    expect(await screen.findByText('Recently paid')).toBeInTheDocument();
    expect(
      screen.getByText('Payments marked in the last 30 days'),
    ).toBeInTheDocument();
    expect(screen.getByText('Paid subscription sample')).toBeInTheDocument();
    expect(screen.getByText('Earlier payment sample')).toBeInTheDocument();
    expect(screen.getByText(inr(220))).toBeInTheDocument();
    expect(screen.getByText(inr(1500))).toBeInTheDocument();
  });

  it('retries the request when Try again is clicked after an error', async () => {
    getSummary
      .mockRejectedValueOnce(mockServerError)
      .mockResolvedValueOnce(mockSummary);

    const user = (await import('@testing-library/user-event')).default.setup();
    renderDashboard();

    expect(await screen.findByRole('alert')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Try again' }));

    await waitFor(() => expect(getSummary).toHaveBeenCalledTimes(2));
    expect(await screen.findByText(inr(5557))).toBeInTheDocument();
  });
});
