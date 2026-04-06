'use client';

import { Expense } from '@/lib/types';
import ExpenseCard from './ExpenseCard';

interface Props {
  expenses: Expense[];
  onEdit: (expense: Expense) => void;
  onDelete: (id: string) => void;
  isLoaded: boolean;
}

export default function ExpenseList({ expenses, onEdit, onDelete, isLoaded }: Props) {
  if (!isLoaded) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-16 rounded-xl bg-gray-100 animate-pulse" />
        ))}
      </div>
    );
  }

  if (expenses.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <span className="text-5xl mb-3">🧾</span>
        <p className="text-gray-600 font-medium">No expenses found</p>
        <p className="text-gray-400 text-sm mt-1">Try adjusting your filters or add a new expense</p>
      </div>
    );
  }

  // Group by date
  const grouped = expenses.reduce<Record<string, Expense[]>>((acc, e) => {
    acc[e.date] = acc[e.date] ?? [];
    acc[e.date].push(e);
    return acc;
  }, {});

  const sortedDates = Object.keys(grouped).sort((a, b) => b.localeCompare(a));

  function dateLabel(dateStr: string): string {
    const today = new Date().toISOString().split('T')[0];
    const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
    if (dateStr === today) return 'Today';
    if (dateStr === yesterday) return 'Yesterday';
    return new Date(dateStr + 'T00:00:00').toLocaleDateString('en-US', {
      weekday: 'long', month: 'short', day: 'numeric',
    });
  }

  return (
    <div className="space-y-4">
      {sortedDates.map((date) => (
        <div key={date}>
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
            {dateLabel(date)}
          </p>
          <div className="space-y-2">
            {grouped[date].map((e) => (
              <ExpenseCard key={e.id} expense={e} onEdit={onEdit} onDelete={onDelete} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
