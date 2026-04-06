'use client';

import { useState, useEffect } from 'react';
import { CATEGORIES, Expense, ExpenseFormData, CATEGORY_ICONS } from '@/lib/types';
import { today } from '@/lib/utils';

interface Props {
  onSubmit: (data: ExpenseFormData) => void;
  onCancel?: () => void;
  initialData?: Expense | null;
  isModal?: boolean;
}

const EMPTY: ExpenseFormData = {
  amount: '',
  category: 'Food',
  description: '',
  date: today(),
};

interface FormErrors {
  amount?: string;
  description?: string;
  date?: string;
}

export default function ExpenseForm({ onSubmit, onCancel, initialData, isModal }: Props) {
  const [form, setForm] = useState<ExpenseFormData>(EMPTY);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (initialData) {
      setForm({
        amount: initialData.amount.toString(),
        category: initialData.category,
        description: initialData.description,
        date: initialData.date,
      });
    } else {
      setForm({ ...EMPTY, date: today() });
    }
    setErrors({});
    setSubmitted(false);
  }, [initialData]);

  function validate(f: ExpenseFormData): FormErrors {
    const e: FormErrors = {};
    const amt = parseFloat(f.amount);
    if (!f.amount || isNaN(amt) || amt <= 0) e.amount = 'Enter a positive amount';
    if (amt > 1_000_000) e.amount = 'Amount too large';
    if (!f.description.trim()) e.description = 'Description is required';
    if (f.description.trim().length > 100) e.description = 'Max 100 characters';
    if (!f.date) e.date = 'Date is required';
    return e;
  }

  function handleChange(field: keyof ExpenseFormData, value: string) {
    const updated = { ...form, [field]: value };
    setForm(updated);
    if (submitted) setErrors(validate(updated));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitted(true);
    const errs = validate(form);
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    onSubmit(form);
    if (!initialData) {
      setForm({ ...EMPTY, date: today() });
      setSubmitted(false);
      setErrors({});
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {/* Amount */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Amount</label>
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 font-medium">$</span>
          <input
            type="number"
            step="0.01"
            min="0.01"
            placeholder="0.00"
            value={form.amount}
            onChange={(e) => handleChange('amount', e.target.value)}
            className={`w-full pl-7 pr-4 py-2.5 rounded-lg border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition
              ${errors.amount ? 'border-red-400 bg-red-50' : 'border-gray-300 bg-white'}`}
          />
        </div>
        {errors.amount && <p className="mt-1 text-xs text-red-600">{errors.amount}</p>}
      </div>

      {/* Category */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
        <div className="grid grid-cols-3 gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => handleChange('category', cat)}
              className={`flex flex-col items-center py-2 px-1 rounded-lg border text-xs font-medium transition
                ${form.category === cat
                  ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                  : 'border-gray-200 bg-white text-gray-600 hover:border-indigo-300 hover:bg-gray-50'}`}
            >
              <span className="text-lg mb-0.5">{CATEGORY_ICONS[cat]}</span>
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Description */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
        <input
          type="text"
          placeholder="What did you spend on?"
          value={form.description}
          onChange={(e) => handleChange('description', e.target.value)}
          maxLength={100}
          className={`w-full px-3 py-2.5 rounded-lg border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition
            ${errors.description ? 'border-red-400 bg-red-50' : 'border-gray-300 bg-white'}`}
        />
        <div className="flex justify-between mt-1">
          {errors.description
            ? <p className="text-xs text-red-600">{errors.description}</p>
            : <span />}
          <span className="text-xs text-gray-400">{form.description.length}/100</span>
        </div>
      </div>

      {/* Date */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
        <input
          type="date"
          value={form.date}
          max={today()}
          onChange={(e) => handleChange('date', e.target.value)}
          className={`w-full px-3 py-2.5 rounded-lg border text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition
            ${errors.date ? 'border-red-400 bg-red-50' : 'border-gray-300 bg-white'}`}
        />
        {errors.date && <p className="mt-1 text-xs text-red-600">{errors.date}</p>}
      </div>

      {/* Actions */}
      <div className={`flex gap-3 pt-1 ${isModal ? 'justify-end' : ''}`}>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2.5 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50 transition"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          className={`px-6 py-2.5 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 active:bg-indigo-800 transition ${!onCancel ? 'w-full' : ''}`}
        >
          {initialData ? 'Save Changes' : 'Add Expense'}
        </button>
      </div>
    </form>
  );
}
