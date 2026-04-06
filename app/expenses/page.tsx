'use client';

import { useState } from 'react';
import { useExpenses } from '@/lib/useExpenses';
import { exportToCsv } from '@/lib/utils';
import FilterBar from '@/components/FilterBar';
import ExpenseList from '@/components/ExpenseList';
import ExpenseModal from '@/components/ExpenseModal';
import ExpenseForm from '@/components/ExpenseForm';
import DeleteConfirmModal from '@/components/DeleteConfirmModal';
import { Expense, ExpenseFormData } from '@/lib/types';

export default function ExpensesPage() {
  const {
    expenses,
    filteredExpenses,
    filters,
    setFilters,
    resetFilters,
    addExpense,
    updateExpense,
    deleteExpense,
    isLoaded,
  } = useExpenses();

  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  function handleSubmit(data: ExpenseFormData) {
    if (editingExpense) {
      updateExpense(editingExpense.id, data);
      setEditingExpense(null);
    } else {
      addExpense(data);
      setShowForm(false);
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
          <h1 className="text-2xl font-bold text-gray-900">Expenses</h1>
          <p className="text-sm text-gray-500 mt-0.5">{expenses.length} total expenses</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => exportToCsv(filteredExpenses)}
            disabled={filteredExpenses.length === 0}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-gray-200 text-sm font-medium text-gray-600 hover:bg-gray-100 transition disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            <span className="hidden sm:inline">Export</span>
          </button>
          <button
            onClick={() => setShowForm((v) => !v)}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 transition"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={showForm ? 'M6 18L18 6M6 6l12 12' : 'M12 4v16m8-8H4'} />
            </svg>
            {showForm ? 'Close' : 'Add Expense'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Add form panel (left on desktop) */}
        {showForm && (
          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl border border-gray-100 p-5">
              <h2 className="text-base font-semibold text-gray-900 mb-4">New Expense</h2>
              <ExpenseForm onSubmit={handleSubmit} />
            </div>
          </div>
        )}

        {/* Filters + list */}
        <div className={`space-y-4 ${showForm ? 'lg:col-span-2' : 'lg:col-span-3'}`}>
          <FilterBar
            filters={filters}
            onChange={setFilters}
            onReset={resetFilters}
            resultCount={filteredExpenses.length}
          />
          <ExpenseList
            expenses={filteredExpenses}
            onEdit={setEditingExpense}
            onDelete={setDeletingId}
            isLoaded={isLoaded}
          />
        </div>
      </div>

      {/* Edit modal */}
      {editingExpense && (
        <ExpenseModal
          expense={editingExpense}
          onClose={() => setEditingExpense(null)}
          onSubmit={handleSubmit}
        />
      )}

      {/* Delete confirm */}
      {deletingId && (
        <DeleteConfirmModal onConfirm={handleDelete} onCancel={() => setDeletingId(null)} />
      )}
    </div>
  );
}
