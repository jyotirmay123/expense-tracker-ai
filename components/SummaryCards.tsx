'use client';

import { SpendingSummary, CATEGORY_ICONS } from '@/lib/types';
import { formatCurrency } from '@/lib/utils';

interface Props {
  summary: SpendingSummary;
}

interface CardProps {
  label: string;
  value: string;
  sub?: string;
  icon: React.ReactNode;
  accent: string;
}

function Card({ label, value, sub, icon, accent }: CardProps) {
  return (
    <div className="bg-white rounded-xl border border-gray-100 p-5 flex items-start gap-4">
      <div className={`flex-shrink-0 w-11 h-11 rounded-xl flex items-center justify-center ${accent}`}>
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">{label}</p>
        <p className="text-2xl font-bold text-gray-900 mt-0.5 leading-none">{value}</p>
        {sub && <p className="text-xs text-gray-500 mt-1">{sub}</p>}
      </div>
    </div>
  );
}

export default function SummaryCards({ summary }: Props) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      <Card
        label="Total Spending"
        value={formatCurrency(summary.total)}
        sub={`${summary.expenseCount} expenses total`}
        accent="bg-indigo-50 text-indigo-600"
        icon={
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        }
      />
      <Card
        label="This Month"
        value={formatCurrency(summary.thisMonth)}
        sub={`Avg ${formatCurrency(summary.avgPerDay)}/day`}
        accent="bg-emerald-50 text-emerald-600"
        icon={
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
        }
      />
      <Card
        label="This Week"
        value={formatCurrency(summary.thisWeek)}
        accent="bg-amber-50 text-amber-600"
        icon={
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
          </svg>
        }
      />
      <Card
        label="Top Category"
        value={summary.topCategory ?? '—'}
        sub={summary.topCategory
          ? formatCurrency(summary.byCategory[summary.topCategory])
          : undefined}
        accent="bg-purple-50 text-purple-600"
        icon={
          <span className="text-xl">
            {summary.topCategory ? CATEGORY_ICONS[summary.topCategory] : '📊'}
          </span>
        }
      />
    </div>
  );
}
