'use client';

import { useState, useEffect, useMemo } from 'react';
import { Category, CATEGORIES, CATEGORY_COLORS, CATEGORY_ICONS, Expense } from '@/lib/types';
import { formatCurrency, formatDate } from '@/lib/utils';
import {
  ExportFormat,
  ExportOptions,
  ExportResult,
  filterForExport,
  buildExportSummary,
  defaultFilename,
  runExport,
} from '@/lib/exportEngine';
import { today } from '@/lib/utils';

interface Props {
  expenses: Expense[];
  onClose: () => void;
}

// ─── Format tab config ────────────────────────────────────────────────────────

const FORMAT_META: Record<ExportFormat, { label: string; icon: string; description: string; color: string }> = {
  csv: {
    label: 'CSV',
    icon: '📊',
    description: 'Spreadsheet-compatible, works with Excel & Google Sheets',
    color: 'emerald',
  },
  json: {
    label: 'JSON',
    icon: '{ }',
    description: 'Structured data format, ideal for developers & APIs',
    color: 'blue',
  },
  pdf: {
    label: 'PDF',
    icon: '📄',
    description: 'Formatted report, ready to print or share',
    color: 'rose',
  },
};

const COLOR_CLASSES: Record<string, { border: string; bg: string; text: string; badge: string }> = {
  emerald: {
    border: 'border-emerald-500',
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    badge: 'bg-emerald-100 text-emerald-700',
  },
  blue: {
    border: 'border-blue-500',
    bg: 'bg-blue-50',
    text: 'text-blue-700',
    badge: 'bg-blue-100 text-blue-700',
  },
  rose: {
    border: 'border-rose-500',
    bg: 'bg-rose-50',
    text: 'text-rose-700',
    badge: 'bg-rose-100 text-rose-700',
  },
};

// ─── Sub-components ───────────────────────────────────────────────────────────

function SectionHeading({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="text-xs font-semibold uppercase tracking-widest text-gray-400 mb-3">
      {children}
    </h3>
  );
}

function PreviewTable({ expenses }: { expenses: Expense[] }) {
  const MAX_ROWS = 8;
  const shown = expenses.slice(0, MAX_ROWS);
  const hidden = expenses.length - shown.length;

  if (expenses.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-8 text-center border border-dashed border-gray-200 rounded-xl">
        <span className="text-3xl mb-2">🔍</span>
        <p className="text-sm text-gray-500 font-medium">No records match your filters</p>
        <p className="text-xs text-gray-400 mt-1">Adjust the date range or categories above</p>
      </div>
    );
  }

  return (
    <div className="border border-gray-100 rounded-xl overflow-hidden">
      <table className="w-full text-xs">
        <thead>
          <tr className="bg-gray-50 border-b border-gray-100">
            <th className="text-left px-3 py-2 font-semibold text-gray-500">Date</th>
            <th className="text-left px-3 py-2 font-semibold text-gray-500">Category</th>
            <th className="text-right px-3 py-2 font-semibold text-gray-500">Amount</th>
            <th className="text-left px-3 py-2 font-semibold text-gray-500 hidden sm:table-cell">Description</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-50">
          {shown.map((e) => (
            <tr key={e.id} className="hover:bg-gray-50 transition">
              <td className="px-3 py-2 text-gray-600 whitespace-nowrap">{formatDate(e.date)}</td>
              <td className="px-3 py-2">
                <span
                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-xs font-medium"
                  style={{ backgroundColor: CATEGORY_COLORS[e.category] + '18', color: CATEGORY_COLORS[e.category] }}
                >
                  {CATEGORY_ICONS[e.category]} {e.category}
                </span>
              </td>
              <td className="px-3 py-2 text-right font-semibold text-gray-800 whitespace-nowrap">
                {formatCurrency(e.amount)}
              </td>
              <td className="px-3 py-2 text-gray-500 truncate max-w-[140px] hidden sm:table-cell">
                {e.description}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {hidden > 0 && (
        <div className="px-3 py-2 bg-gray-50 border-t border-gray-100 text-center">
          <span className="text-xs text-gray-400">
            +{hidden} more {hidden === 1 ? 'record' : 'records'} not shown in preview
          </span>
        </div>
      )}
    </div>
  );
}

function ExportSuccessBanner({ result, onDismiss }: { result: ExportResult; onDismiss: () => void }) {
  return (
    <div className="flex items-start gap-3 p-4 bg-emerald-50 border border-emerald-200 rounded-xl">
      <div className="flex-shrink-0 w-8 h-8 bg-emerald-100 rounded-full flex items-center justify-center">
        <svg className="w-4 h-4 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
        </svg>
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-emerald-800">Export complete!</p>
        <p className="text-xs text-emerald-600 mt-0.5">
          {result.recordCount} records · {formatCurrency(result.totalAmount)} · <span className="font-mono">{result.filename}</span>
        </p>
      </div>
      <button onClick={onDismiss} className="flex-shrink-0 text-emerald-400 hover:text-emerald-600 transition">
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  );
}

// ─── Main drawer ─────────────────────────────────────────────────────────────

export default function ExportDrawer({ expenses, onClose }: Props) {
  const [format, setFormat] = useState<ExportFormat>('csv');
  const [filename, setFilename] = useState(defaultFilename('csv'));
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [selectedCategories, setSelectedCategories] = useState<Category[]>([...CATEGORIES]);
  const [isExporting, setIsExporting] = useState(false);
  const [exportResult, setExportResult] = useState<ExportResult | null>(null);
  const [mounted, setMounted] = useState(false);

  // Animate in
  useEffect(() => { requestAnimationFrame(() => setMounted(true)); }, []);

  // Sync filename extension when format changes
  useEffect(() => {
    setFilename(defaultFilename(format));
    setExportResult(null);
  }, [format]);

  // ESC to close
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handler);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handler);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  const opts: ExportOptions = { format, filename, dateFrom, dateTo, categories: selectedCategories };
  const filteredExpenses = useMemo(
    () => filterForExport(expenses, opts),
    // opts is rebuilt each render from these primitives — list them directly to satisfy exhaustive-deps
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [expenses, format, dateFrom, dateTo, selectedCategories]
  );
  const summary = useMemo(() => buildExportSummary(filteredExpenses), [filteredExpenses]);

  function toggleCategory(cat: Category) {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
    setExportResult(null);
  }

  function toggleAllCategories() {
    setSelectedCategories((prev) =>
      prev.length === CATEGORIES.length ? [] : [...CATEGORIES]
    );
    setExportResult(null);
  }

  async function handleExport() {
    if (filteredExpenses.length === 0 || isExporting) return;
    setIsExporting(true);
    setExportResult(null);
    try {
      // Small artificial delay so loading state is perceptible for CSV/JSON
      await new Promise((r) => setTimeout(r, format === 'pdf' ? 0 : 600));
      const result = await runExport(expenses, opts);
      setExportResult(result);
    } finally {
      setIsExporting(false);
    }
  }

  const colors = COLOR_CLASSES[FORMAT_META[format].color];
  const allCatsSelected = selectedCategories.length === CATEGORIES.length;
  const noCatsSelected = selectedCategories.length === 0;

  return (
    <>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 z-40 bg-black/40 backdrop-blur-sm transition-opacity duration-300 ${mounted ? 'opacity-100' : 'opacity-0'}`}
        onClick={onClose}
      />

      {/* Drawer */}
      <div
        className={`fixed inset-y-0 right-0 z-50 flex flex-col w-full max-w-lg bg-white shadow-2xl transition-transform duration-300 ease-out ${mounted ? 'translate-x-0' : 'translate-x-full'}`}
      >
        {/* ── Drawer header ── */}
        <div className="flex-shrink-0 flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
            </div>
            <div>
              <h2 className="text-base font-bold text-gray-900">Export Expenses</h2>
              <p className="text-xs text-gray-400">{expenses.length} total records available</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* ── Scrollable body ── */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">

          {/* Format selector */}
          <div>
            <SectionHeading>Export Format</SectionHeading>
            <div className="grid grid-cols-3 gap-3">
              {(Object.entries(FORMAT_META) as [ExportFormat, typeof FORMAT_META[ExportFormat]][]).map(([fmt, meta]) => {
                const active = format === fmt;
                const c = COLOR_CLASSES[meta.color];
                return (
                  <button
                    key={fmt}
                    onClick={() => setFormat(fmt)}
                    className={`flex flex-col items-center p-3 rounded-xl border-2 text-center transition
                      ${active ? `${c.border} ${c.bg}` : 'border-gray-100 hover:border-gray-200 bg-white'}`}
                  >
                    <span className={`text-2xl mb-1 font-mono font-bold leading-none ${active ? c.text : 'text-gray-400'}`}>
                      {meta.icon}
                    </span>
                    <span className={`text-sm font-bold ${active ? c.text : 'text-gray-600'}`}>{meta.label}</span>
                    <span className={`text-[10px] mt-0.5 leading-tight ${active ? c.text + ' opacity-80' : 'text-gray-400'}`}>
                      {meta.description}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Date range */}
          <div>
            <SectionHeading>Date Range</SectionHeading>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-gray-500 mb-1">From</label>
                <input
                  type="date"
                  value={dateFrom}
                  max={dateTo || today()}
                  onChange={(e) => { setDateFrom(e.target.value); setExportResult(null); }}
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">To</label>
                <input
                  type="date"
                  value={dateTo}
                  min={dateFrom}
                  max={today()}
                  onChange={(e) => { setDateTo(e.target.value); setExportResult(null); }}
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
                />
              </div>
            </div>
            {(dateFrom || dateTo) && (
              <button
                onClick={() => { setDateFrom(''); setDateTo(''); setExportResult(null); }}
                className="mt-2 text-xs text-indigo-500 hover:text-indigo-700 transition"
              >
                Clear dates
              </button>
            )}
          </div>

          {/* Category filter */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <SectionHeading>Categories</SectionHeading>
              <button
                onClick={toggleAllCategories}
                className="text-xs text-indigo-500 hover:text-indigo-700 transition -mt-3"
              >
                {allCatsSelected ? 'Deselect all' : 'Select all'}
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {CATEGORIES.map((cat) => {
                const selected = selectedCategories.includes(cat);
                return (
                  <button
                    key={cat}
                    onClick={() => toggleCategory(cat)}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-sm transition
                      ${selected
                        ? 'border-transparent text-white'
                        : 'border-gray-200 text-gray-500 bg-white hover:border-gray-300'}`}
                    style={selected ? { backgroundColor: CATEGORY_COLORS[cat] } : {}}
                  >
                    <span className="text-base leading-none">{CATEGORY_ICONS[cat]}</span>
                    <span className="font-medium">{cat}</span>
                    {selected && (
                      <svg className="w-3.5 h-3.5 ml-auto opacity-80" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                      </svg>
                    )}
                  </button>
                );
              })}
            </div>
            {noCatsSelected && (
              <p className="mt-2 text-xs text-amber-600">Select at least one category to export</p>
            )}
          </div>

          {/* Filename */}
          <div>
            <SectionHeading>Filename</SectionHeading>
            <div className="relative">
              <input
                type="text"
                value={filename}
                onChange={(e) => setFilename(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg border border-gray-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500 transition pr-16"
                placeholder="my-expenses"
              />
              <span className={`absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold px-1.5 py-0.5 rounded ${colors.badge}`}>
                .{format}
              </span>
            </div>
          </div>

          {/* ── Preview ── */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <SectionHeading>Data Preview</SectionHeading>
              <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${colors.badge}`}>
                {summary.recordCount} {summary.recordCount === 1 ? 'record' : 'records'}
              </span>
            </div>
            <PreviewTable expenses={filteredExpenses} />
          </div>

          {/* Success banner */}
          {exportResult && (
            <ExportSuccessBanner result={exportResult} onDismiss={() => setExportResult(null)} />
          )}
        </div>

        {/* ── Sticky footer ── */}
        <div className="flex-shrink-0 border-t border-gray-100 bg-gray-50 px-6 py-4">
          {/* Summary strip */}
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-3">
              <div className="text-center">
                <p className="text-lg font-bold text-gray-900 leading-none">{summary.recordCount}</p>
                <p className="text-[10px] text-gray-400 uppercase tracking-wide mt-0.5">Records</p>
              </div>
              <div className="w-px h-8 bg-gray-200" />
              <div className="text-center">
                <p className="text-lg font-bold text-gray-900 leading-none">{formatCurrency(summary.totalAmount)}</p>
                <p className="text-[10px] text-gray-400 uppercase tracking-wide mt-0.5">Total</p>
              </div>
            </div>
            <div className={`text-xs font-semibold px-2.5 py-1 rounded-full ${colors.badge}`}>
              {FORMAT_META[format].label} format
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="flex-shrink-0 px-4 py-2.5 rounded-lg border border-gray-300 text-sm font-medium text-gray-600 hover:bg-white transition"
            >
              Cancel
            </button>
            <button
              onClick={handleExport}
              disabled={isExporting || summary.recordCount === 0 || noCatsSelected}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold text-white transition
                ${isExporting || summary.recordCount === 0 || noCatsSelected
                  ? 'bg-gray-300 cursor-not-allowed'
                  : 'bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800'}`}
            >
              {isExporting ? (
                <>
                  <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  {format === 'pdf' ? 'Generating PDF…' : 'Exporting…'}
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                      d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg>
                  Export {summary.recordCount > 0 ? `${summary.recordCount} Records` : ''}
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
