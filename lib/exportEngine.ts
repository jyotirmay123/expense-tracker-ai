import { format } from 'date-fns';
import { Category, Expense } from './types';
import { formatCurrency, formatDate } from './utils';

// ─── Types ───────────────────────────────────────────────────────────────────

export type ExportFormat = 'csv' | 'json' | 'pdf';

export interface ExportOptions {
  format: ExportFormat;
  filename: string;
  dateFrom: string;
  dateTo: string;
  categories: Category[];
}

export interface ExportResult {
  recordCount: number;
  totalAmount: number;
  filename: string;
}

// ─── Filtering ───────────────────────────────────────────────────────────────

export function filterForExport(expenses: Expense[], opts: ExportOptions): Expense[] {
  return expenses
    .filter((e) => {
      if (opts.dateFrom && e.date < opts.dateFrom) return false;
      if (opts.dateTo && e.date > opts.dateTo) return false;
      if (opts.categories.length > 0 && !opts.categories.includes(e.category)) return false;
      return true;
    })
    .sort((a, b) => b.date.localeCompare(a.date));
}

export function buildExportSummary(expenses: Expense[]): { recordCount: number; totalAmount: number } {
  return {
    recordCount: expenses.length,
    totalAmount: expenses.reduce((s, e) => s + e.amount, 0),
  };
}

// ─── Filename helpers ─────────────────────────────────────────────────────────

export function defaultFilename(fmt: ExportFormat): string {
  const stamp = format(new Date(), 'yyyy-MM-dd');
  return `expenses-${stamp}.${fmt === 'pdf' ? 'pdf' : fmt}`;
}

export function ensureExtension(filename: string, fmt: ExportFormat): string {
  const ext = fmt === 'pdf' ? '.pdf' : fmt === 'json' ? '.json' : '.csv';
  const base = filename.replace(/\.(csv|json|pdf)$/i, '');
  return `${base || 'expenses'}${ext}`;
}

// ─── Download helper ──────────────────────────────────────────────────────────

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ─── CSV ─────────────────────────────────────────────────────────────────────

function escapeCell(value: string): string {
  if (/[",\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

export function exportCsv(expenses: Expense[], filename: string): void {
  const header = ['Date', 'Category', 'Amount', 'Description'];
  const rows = expenses.map((e) => [
    e.date,
    e.category,
    e.amount.toFixed(2),
    escapeCell(e.description),
  ]);
  const csv = [header, ...rows].map((r) => r.join(',')).join('\r\n');
  triggerDownload(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), filename);
}

// ─── JSON ─────────────────────────────────────────────────────────────────────

export function exportJson(expenses: Expense[], filename: string): void {
  const payload = {
    exportedAt: new Date().toISOString(),
    recordCount: expenses.length,
    totalAmount: expenses.reduce((s, e) => s + e.amount, 0),
    expenses: expenses.map((e) => ({
      date: e.date,
      category: e.category,
      amount: e.amount,
      description: e.description,
    })),
  };
  const json = JSON.stringify(payload, null, 2);
  triggerDownload(new Blob([json], { type: 'application/json' }), filename);
}

// ─── PDF ─────────────────────────────────────────────────────────────────────

export async function exportPdf(expenses: Expense[], filename: string): Promise<void> {
  // Dynamic import so the 300KB jsPDF bundle is only loaded on demand
  const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ]);

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  // ── Header bar ──
  doc.setFillColor(79, 70, 229); // indigo-600
  doc.rect(0, 0, 210, 22, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('Expense Report', 14, 14);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(`Generated ${format(new Date(), 'MMMM d, yyyy')}`, 196, 14, { align: 'right' });

  // ── Summary strip ──
  const total = expenses.reduce((s, e) => s + e.amount, 0);
  doc.setTextColor(55, 65, 81); // gray-700
  doc.setFontSize(9);
  doc.text(`Total records: ${expenses.length}`, 14, 32);
  doc.text(`Total amount: ${formatCurrency(total)}`, 14, 38);

  // ── Category breakdown ──
  const byCategory: Partial<Record<Category, number>> = {};
  for (const e of expenses) byCategory[e.category] = (byCategory[e.category] ?? 0) + e.amount;
  const catLines = Object.entries(byCategory)
    .sort((a, b) => b[1] - a[1])
    .map(([cat, amt]) => `${cat}: ${formatCurrency(amt as number)}`);
  doc.text(catLines.join('   '), 14, 44);

  // ── Table ──
  autoTable(doc, {
    startY: 52,
    head: [['Date', 'Category', 'Amount', 'Description']],
    body: expenses.map((e) => [
      formatDate(e.date),
      e.category,
      formatCurrency(e.amount),
      e.description,
    ]),
    headStyles: {
      fillColor: [79, 70, 229],
      textColor: 255,
      fontStyle: 'bold',
      fontSize: 9,
    },
    bodyStyles: { fontSize: 8, textColor: [55, 65, 81] },
    alternateRowStyles: { fillColor: [249, 250, 251] },
    columnStyles: {
      0: { cellWidth: 28 },
      1: { cellWidth: 32 },
      2: { cellWidth: 28, halign: 'right' },
      3: { cellWidth: 'auto' },
    },
    margin: { left: 14, right: 14 },
  });

  // ── Footer on each page ──
  const pageCount = (doc as unknown as { internal: { getNumberOfPages: () => number } }).internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(7);
    doc.setTextColor(156, 163, 175); // gray-400
    doc.text(`Page ${i} of ${pageCount} — ExpenseTracker`, 105, 290, { align: 'center' });
  }

  doc.save(filename);
}

// ─── Orchestrator ─────────────────────────────────────────────────────────────

export async function runExport(expenses: Expense[], opts: ExportOptions): Promise<ExportResult> {
  const filtered = filterForExport(expenses, opts);
  const filename = ensureExtension(opts.filename, opts.format);

  switch (opts.format) {
    case 'csv':
      exportCsv(filtered, filename);
      break;
    case 'json':
      exportJson(filtered, filename);
      break;
    case 'pdf':
      await exportPdf(filtered, filename);
      break;
  }

  return {
    recordCount: filtered.length,
    totalAmount: filtered.reduce((s, e) => s + e.amount, 0),
    filename,
  };
}
