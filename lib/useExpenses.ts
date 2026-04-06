'use client';

import { useState, useEffect, useCallback } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { Expense, ExpenseFormData, ExpenseFilters } from './types';
import { applyFilters } from './utils';

const STORAGE_KEY = 'expense-tracker-data';

function loadFromStorage(): Expense[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : seedData();
  } catch {
    return [];
  }
}

function saveToStorage(expenses: Expense[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
}

/** Seed with realistic demo data so the dashboard isn't empty on first load */
function seedData(): Expense[] {
  const now = new Date();
  const d = (daysAgo: number) => {
    const date = new Date(now);
    date.setDate(date.getDate() - daysAgo);
    return date.toISOString().split('T')[0];
  };

  const seed: Omit<Expense, 'id' | 'createdAt'>[] = [
    { amount: 85.5, category: 'Food', description: 'Weekly groceries', date: d(0) },
    { amount: 12.99, category: 'Entertainment', description: 'Netflix subscription', date: d(1) },
    { amount: 45.0, category: 'Transportation', description: 'Gas fill-up', date: d(2) },
    { amount: 120.0, category: 'Bills', description: 'Electric bill', date: d(3) },
    { amount: 34.5, category: 'Food', description: 'Dinner out', date: d(4) },
    { amount: 89.99, category: 'Shopping', description: 'New shoes', date: d(5) },
    { amount: 9.99, category: 'Entertainment', description: 'Spotify', date: d(6) },
    { amount: 22.0, category: 'Transportation', description: 'Uber rides', date: d(7) },
    { amount: 65.0, category: 'Food', description: 'Restaurant with friends', date: d(8) },
    { amount: 200.0, category: 'Bills', description: 'Internet + phone', date: d(9) },
    { amount: 44.99, category: 'Shopping', description: 'Books', date: d(12) },
    { amount: 18.5, category: 'Food', description: 'Lunch', date: d(14) },
    { amount: 30.0, category: 'Transportation', description: 'Parking fees', date: d(16) },
    { amount: 55.0, category: 'Entertainment', description: 'Concert tickets', date: d(18) },
    { amount: 150.0, category: 'Shopping', description: 'Clothing', date: d(20) },
    { amount: 95.0, category: 'Food', description: 'Groceries', date: d(22) },
    { amount: 350.0, category: 'Bills', description: 'Rent utilities', date: d(25) },
    { amount: 15.0, category: 'Other', description: 'Miscellaneous', date: d(27) },
  ];

  return seed.map((s) => ({
    ...s,
    id: uuidv4(),
    createdAt: new Date().toISOString(),
  }));
}

const DEFAULT_FILTERS: ExpenseFilters = {
  search: '',
  category: 'All',
  dateFrom: '',
  dateTo: '',
};

export function useExpenses() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [filters, setFilters] = useState<ExpenseFilters>(DEFAULT_FILTERS);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const data = loadFromStorage();
    setExpenses(data);
    setIsLoaded(true);
  }, []);

  useEffect(() => {
    if (isLoaded) saveToStorage(expenses);
  }, [expenses, isLoaded]);

  const addExpense = useCallback((data: ExpenseFormData) => {
    const expense: Expense = {
      id: uuidv4(),
      amount: parseFloat(data.amount),
      category: data.category,
      description: data.description.trim(),
      date: data.date,
      createdAt: new Date().toISOString(),
    };
    setExpenses((prev) => [expense, ...prev]);
    return expense;
  }, []);

  const updateExpense = useCallback((id: string, data: ExpenseFormData) => {
    setExpenses((prev) =>
      prev.map((e) =>
        e.id === id
          ? { ...e, amount: parseFloat(data.amount), category: data.category, description: data.description.trim(), date: data.date }
          : e
      )
    );
  }, []);

  const deleteExpense = useCallback((id: string) => {
    setExpenses((prev) => prev.filter((e) => e.id !== id));
  }, []);

  const filteredExpenses = applyFilters(expenses, filters).sort(
    (a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)
  );

  const resetFilters = useCallback(() => setFilters(DEFAULT_FILTERS), []);

  return {
    expenses,
    filteredExpenses,
    filters,
    setFilters,
    resetFilters,
    addExpense,
    updateExpense,
    deleteExpense,
    isLoaded,
  };
}
