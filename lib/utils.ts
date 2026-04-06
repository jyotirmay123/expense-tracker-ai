import { format, startOfMonth, startOfWeek, parseISO } from 'date-fns';
import { Category, CATEGORIES, Expense, ExpenseFilters, SpendingSummary } from './types';

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
  }).format(amount);
}

export function formatDate(dateStr: string): string {
  return format(parseISO(dateStr), 'MMM d, yyyy');
}

export function today(): string {
  return format(new Date(), 'yyyy-MM-dd');
}

export function applyFilters(expenses: Expense[], filters: ExpenseFilters): Expense[] {
  return expenses.filter((e) => {
    if (filters.search) {
      const q = filters.search.toLowerCase();
      if (
        !e.description.toLowerCase().includes(q) &&
        !e.category.toLowerCase().includes(q)
      ) {
        return false;
      }
    }
    if (filters.category !== 'All' && e.category !== filters.category) return false;
    if (filters.dateFrom && e.date < filters.dateFrom) return false;
    if (filters.dateTo && e.date > filters.dateTo) return false;
    return true;
  });
}

export function computeSummary(expenses: Expense[]): SpendingSummary {
  const now = new Date();
  const monthStart = format(startOfMonth(now), 'yyyy-MM-dd');
  const weekStart = format(startOfWeek(now, { weekStartsOn: 1 }), 'yyyy-MM-dd');

  const total = expenses.reduce((s, e) => s + e.amount, 0);
  const thisMonth = expenses
    .filter((e) => e.date >= monthStart)
    .reduce((s, e) => s + e.amount, 0);
  const thisWeek = expenses
    .filter((e) => e.date >= weekStart)
    .reduce((s, e) => s + e.amount, 0);

  const byCategory = Object.fromEntries(
    CATEGORIES.map((c) => [c, expenses.filter((e) => e.category === c).reduce((s, e) => s + e.amount, 0)])
  ) as Record<Category, number>;

  const topCategory =
    expenses.length === 0
      ? null
      : (Object.entries(byCategory).sort((a, b) => b[1] - a[1])[0][0] as Category);

  // avg per day over the range of dates
  const dates = expenses.map((e) => e.date).sort();
  let avgPerDay = 0;
  if (dates.length > 0) {
    const first = parseISO(dates[0]);
    const last = parseISO(dates[dates.length - 1]);
    const days = Math.max(1, Math.ceil((last.getTime() - first.getTime()) / 86400000) + 1);
    avgPerDay = total / days;
  }

  return { total, thisMonth, thisWeek, byCategory, topCategory, avgPerDay, expenseCount: expenses.length };
}

export function exportToCsv(expenses: Expense[]): void {
  const header = ['Date', 'Category', 'Description', 'Amount'];
  const rows = expenses.map((e) => [
    e.date,
    e.category,
    `"${e.description.replace(/"/g, '""')}"`,
    e.amount.toFixed(2),
  ]);
  const csv = [header, ...rows].map((r) => r.join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `expenses-${format(new Date(), 'yyyy-MM-dd')}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
