'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { useExpenses } from '@/lib/useExpenses';
import { computeSummary } from '@/lib/utils';
import SummaryCards from '@/components/SummaryCards';
import SpendingChart from '@/components/SpendingChart';
import ExpenseList from '@/components/ExpenseList';
import ExpenseModal from '@/components/ExpenseModal';
import DeleteConfirmModal from '@/components/DeleteConfirmModal';
import ExportHub from '@/components/ExportHub';
import { Expense, ExpenseFormData } from '@/lib/types';

export default function DashboardPage() {
  const { expenses, addExpense, updateExpense, deleteExpense, isLoaded } = useExpenses();

  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [showExportHub, setShowExportHub] = useState(false);

  const summary = useMemo(() => computeSummary(expenses), [expenses]);
  const recentExpenses = useMemo(
    () => [...expenses].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)).slice(0, 5),
    [expenses]
  );

  function handleSubmit(data: ExpenseFormData) {
    if (editingExpense) {
      updateExpense(editingExpense.id, data);
      setEditingExpense(null);
    } else {
      addExpense(data);
      setShowAddModal(false);
    }
  }

  function handleDelete() {
    if (deletingId) {
      deleteExpense(deletingId);
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-sm text-gray-500 mt-0.5">Your spending overview</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowExportHub(true)}
            disabled={expenses.length === 0}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700 text-white text-sm font-medium transition disabled:opacity-40 disabled:cursor-not-allowed shadow-sm"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            Export Hub
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 transition"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Add Expense
          </button>
        </div>
      </div>

      {/* Summary cards */}
      <SummaryCards summary={summary} />

      {/* Charts */}
      <SpendingChart expenses={expenses} />

      {/* Recent expenses */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-semibold text-gray-900">Recent Expenses</h2>
          <Link href="/expenses" className="text-sm text-indigo-600 hover:text-indigo-800 font-medium transition">
            View all →
          </Link>
        </div>
        <ExpenseList
          expenses={recentExpenses}
          onEdit={setEditingExpense}
          onDelete={setDeletingId}
          isLoaded={isLoaded}
        />
      </div>

      {/* Modals */}
      {(showAddModal || editingExpense) && (
        <ExpenseModal
          expense={editingExpense}
          onClose={() => { setShowAddModal(false); setEditingExpense(null); }}
          onSubmit={handleSubmit}
        />
      )}
      {deletingId && (
        <DeleteConfirmModal onConfirm={handleDelete} onCancel={() => setDeletingId(null)} />
      )}
      {showExportHub && (
        <ExportHub expenses={expenses} onClose={() => setShowExportHub(false)} />
      )}
    </div>
  );
}
