import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatCurrency } from '../utils/format.js';

function formatCompactCurrency(value, currency) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(value);
}

export default function SpendingByCategoryChart({ categories, currency }) {
  return (
    <section
      aria-labelledby="category-spending-title"
      className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <h2
        className="text-lg font-semibold text-slate-900"
        id="category-spending-title"
      >
        Monthly spend by category
      </h2>
      {categories.length === 0 ? (
        <p className="mt-4 text-sm text-slate-500">
          Active subscription spending will appear here.
        </p>
      ) : (
        <>
          <div
            aria-hidden="true"
            className="mt-4 h-72 w-full"
          >
            <ResponsiveContainer height="100%" width="100%">
              <BarChart
                data={categories}
                layout="vertical"
                margin={{ top: 4, right: 12, bottom: 4, left: 8 }}
              >
                <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" />
                <XAxis
                  axisLine={false}
                  tickFormatter={(value) =>
                    formatCompactCurrency(value, currency)
                  }
                  tickLine={false}
                  type="number"
                />
                <YAxis
                  axisLine={false}
                  dataKey="category"
                  tickLine={false}
                  type="category"
                  width={112}
                />
                <Tooltip
                  formatter={(value) => [
                    formatCurrency(value, currency),
                    'Monthly',
                  ]}
                />
                <Bar
                  dataKey="monthly"
                  fill="#4f46e5"
                  maxBarSize={28}
                  radius={[0, 4, 4, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <ul aria-label="Monthly category spending" className="sr-only">
            {categories.map(({ category, monthly }) => (
              <li key={category}>
                {category}: {formatCurrency(monthly, currency)} per month
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
