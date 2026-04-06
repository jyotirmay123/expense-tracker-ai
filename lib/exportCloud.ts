import { format, subDays, subHours, subMinutes, addMonths } from 'date-fns';

// ─── Integration types ────────────────────────────────────────────────────────

export type IntegrationId =
  | 'google-drive'
  | 'google-sheets'
  | 'dropbox'
  | 'onedrive'
  | 'notion'
  | 'slack';

export type IntegrationStatus = 'connected' | 'disconnected' | 'syncing' | 'error';
export type SyncFrequency = 'realtime' | 'hourly' | 'daily';

export interface Integration {
  id: IntegrationId;
  name: string;
  tagline: string;
  initials: string;    // shown in the icon circle
  color: string;       // hex bg color for the icon
  textColor: string;   // text color for initials
  status: IntegrationStatus;
  accountEmail?: string;
  lastSync?: string;   // ISO
  autoSync: boolean;
  syncFrequency: SyncFrequency;
}

// ─── Template types ───────────────────────────────────────────────────────────

export type TemplateId = 'tax-report' | 'monthly-summary' | 'category-analysis' | 'yearly-overview';
export type ExportFormat = 'csv' | 'pdf' | 'json';

export interface ExportTemplate {
  id: TemplateId;
  name: string;
  description: string;
  icon: string;
  accentColor: string;
  bgColor: string;
  format: ExportFormat;
  tags: string[];
  columns: string[];
  dateRange: 'this-month' | 'last-month' | 'this-year' | 'all-time';
  groupBy: 'category' | 'date' | 'month';
  includeCharts: boolean;
  useCases: string[];
}

// ─── Schedule types ───────────────────────────────────────────────────────────

export type ScheduleFrequency = 'daily' | 'weekly' | 'monthly';
export type ScheduleDestination = IntegrationId | 'email' | 'download';

export interface ScheduledExport {
  id: string;
  templateId: TemplateId;
  templateName: string;
  templateIcon: string;
  frequency: ScheduleFrequency;
  destination: ScheduleDestination;
  destinationLabel: string;
  nextRun: string;  // ISO
  lastRun?: string; // ISO
  enabled: boolean;
  createdAt: string;
  emailAddress?: string;
}

// ─── History types ────────────────────────────────────────────────────────────

export type ExportStatus = 'completed' | 'failed' | 'sending';

export interface ExportHistoryEntry {
  id: string;
  timestamp: string;
  templateName: string;
  templateIcon: string;
  destination: string;
  destinationIcon: string;
  recordCount: number;
  totalAmount: number;
  format: ExportFormat;
  status: ExportStatus;
  shareLink?: string;
  fileSize: string;
  errorMessage?: string;
}

// ─── Share link types ─────────────────────────────────────────────────────────

export type LinkExpiry = '24h' | '7d' | '30d' | 'never';

export interface ShareLink {
  url: string;
  expiry: LinkExpiry;
  createdAt: string;
  views: number;
}

// ─── Default data ─────────────────────────────────────────────────────────────

export const DEFAULT_INTEGRATIONS: Integration[] = [
  {
    id: 'google-drive',
    name: 'Google Drive',
    tagline: 'Save exports to your Drive automatically',
    initials: 'GD',
    color: '#4285F4',
    textColor: '#ffffff',
    status: 'connected',
    accountEmail: 'me@gmail.com',
    lastSync: subHours(new Date(), 2).toISOString(),
    autoSync: true,
    syncFrequency: 'daily',
  },
  {
    id: 'google-sheets',
    name: 'Google Sheets',
    tagline: 'Live spreadsheet that updates with your expenses',
    initials: 'GS',
    color: '#34A853',
    textColor: '#ffffff',
    status: 'disconnected',
    autoSync: false,
    syncFrequency: 'daily',
  },
  {
    id: 'dropbox',
    name: 'Dropbox',
    tagline: 'Automatic backups to your Dropbox folder',
    initials: 'DB',
    color: '#0061FF',
    textColor: '#ffffff',
    status: 'disconnected',
    autoSync: false,
    syncFrequency: 'daily',
  },
  {
    id: 'onedrive',
    name: 'OneDrive',
    tagline: 'Sync with Microsoft 365 and Excel Online',
    initials: 'OD',
    color: '#0078D4',
    textColor: '#ffffff',
    status: 'error',
    accountEmail: 'me@outlook.com',
    lastSync: subDays(new Date(), 3).toISOString(),
    autoSync: true,
    syncFrequency: 'daily',
  },
  {
    id: 'notion',
    name: 'Notion',
    tagline: 'Push data to a Notion database page',
    initials: 'N',
    color: '#000000',
    textColor: '#ffffff',
    status: 'disconnected',
    autoSync: false,
    syncFrequency: 'hourly',
  },
  {
    id: 'slack',
    name: 'Slack',
    tagline: 'Get weekly summaries sent to a channel',
    initials: 'Sl',
    color: '#4A154B',
    textColor: '#ffffff',
    status: 'connected',
    accountEmail: '#finance channel',
    lastSync: subMinutes(new Date(), 15).toISOString(),
    autoSync: true,
    syncFrequency: 'daily',
  },
];

export const EXPORT_TEMPLATES: ExportTemplate[] = [
  {
    id: 'tax-report',
    name: 'Tax Report',
    description: 'Deductible expenses grouped by IRS category, ready to hand to your accountant.',
    icon: '🧾',
    accentColor: '#059669',
    bgColor: '#ecfdf5',
    format: 'pdf',
    tags: ['PDF', 'Annual', 'Grouped'],
    columns: ['Date', 'Category', 'Amount', 'Description', 'Deductible'],
    dateRange: 'this-year',
    groupBy: 'category',
    includeCharts: true,
    useCases: ['Tax filing', 'Accountant handoff', 'Audit prep'],
  },
  {
    id: 'monthly-summary',
    name: 'Monthly Summary',
    description: 'Spending overview for the current month with category breakdown and trends.',
    icon: '📅',
    accentColor: '#7c3aed',
    bgColor: '#f5f3ff',
    format: 'pdf',
    tags: ['PDF', 'Monthly', 'Charts'],
    columns: ['Category', 'Total', 'Transactions', '% of Budget'],
    dateRange: 'this-month',
    groupBy: 'category',
    includeCharts: true,
    useCases: ['Budget review', 'Monthly check-in', 'Partner sharing'],
  },
  {
    id: 'category-analysis',
    name: 'Category Analysis',
    description: 'Deep-dive breakdown across all categories with month-over-month comparison.',
    icon: '📊',
    accentColor: '#d97706',
    bgColor: '#fffbeb',
    format: 'csv',
    tags: ['CSV', 'All-time', 'Pivot'],
    columns: ['Month', 'Category', 'Amount', 'Count', 'Avg', 'Max'],
    dateRange: 'all-time',
    groupBy: 'month',
    includeCharts: false,
    useCases: ['Spreadsheet analysis', 'Trend tracking', 'Budget planning'],
  },
  {
    id: 'yearly-overview',
    name: 'Yearly Overview',
    description: 'Full-year report with month-by-month timeline, milestones, and annual totals.',
    icon: '📈',
    accentColor: '#db2777',
    bgColor: '#fdf2f8',
    format: 'pdf',
    tags: ['PDF', 'Yearly', 'Timeline'],
    columns: ['Month', 'Total', 'Top Category', 'Largest Expense'],
    dateRange: 'this-year',
    groupBy: 'month',
    includeCharts: true,
    useCases: ['Annual review', 'Year-end planning', 'Goal tracking'],
  },
];

export const DEFAULT_SCHEDULES: ScheduledExport[] = [
  {
    id: 'sched-1',
    templateId: 'monthly-summary',
    templateName: 'Monthly Summary',
    templateIcon: '📅',
    frequency: 'monthly',
    destination: 'email',
    destinationLabel: 'me@gmail.com',
    nextRun: addMonths(new Date(), 1).toISOString(),
    lastRun: subDays(new Date(), 2).toISOString(),
    enabled: true,
    createdAt: subDays(new Date(), 30).toISOString(),
    emailAddress: 'me@gmail.com',
  },
  {
    id: 'sched-2',
    templateId: 'tax-report',
    templateName: 'Tax Report',
    templateIcon: '🧾',
    frequency: 'monthly',
    destination: 'google-drive',
    destinationLabel: 'Google Drive / Expenses',
    nextRun: addMonths(new Date(), 1).toISOString(),
    enabled: false,
    createdAt: subDays(new Date(), 60).toISOString(),
  },
];

export function buildDefaultHistory(expenseCount: number, totalAmount: number): ExportHistoryEntry[] {
  const destinations = [
    { label: 'me@gmail.com', icon: '✉️' },
    { label: 'Google Drive', icon: '🌐' },
    { label: 'Downloaded', icon: '⬇️' },
    { label: '#finance (Slack)', icon: '💬' },
  ];

  const templates = [
    { name: 'Monthly Summary', icon: '📅', format: 'pdf' as ExportFormat },
    { name: 'Tax Report', icon: '🧾', format: 'pdf' as ExportFormat },
    { name: 'Category Analysis', icon: '📊', format: 'csv' as ExportFormat },
    { name: 'Monthly Summary', icon: '📅', format: 'pdf' as ExportFormat },
    { name: 'Yearly Overview', icon: '📈', format: 'pdf' as ExportFormat },
    { name: 'Category Analysis', icon: '📊', format: 'csv' as ExportFormat },
  ];

  const sizes = ['48 KB', '124 KB', '12 KB', '98 KB', '210 KB', '8 KB'];

  return templates.map((t, i) => ({
    id: `hist-${i + 1}`,
    timestamp: subDays(new Date(), i * 4 + (i % 2)).toISOString(),
    templateName: t.name,
    templateIcon: t.icon,
    destination: destinations[i % destinations.length].label,
    destinationIcon: destinations[i % destinations.length].icon,
    recordCount: Math.max(5, expenseCount - i * 2),
    totalAmount: totalAmount * (0.9 - i * 0.05),
    format: t.format,
    status: i === 2 ? 'failed' : 'completed',
    shareLink: i !== 2 ? `https://expenses.share/${Math.random().toString(36).slice(2, 10)}` : undefined,
    fileSize: sizes[i],
    errorMessage: i === 2 ? 'Connection to Google Drive timed out' : undefined,
  }));
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

export function relativeTime(isoString: string): string {
  const diff = Date.now() - new Date(isoString).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export function nextRunLabel(isoString: string): string {
  const diff = new Date(isoString).getTime() - Date.now();
  const days = Math.floor(diff / 86400000);
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  if (days < 7) return `In ${days} days`;
  return format(new Date(isoString), 'MMM d');
}

export function fileSizeLabel(recordCount: number, fmt: ExportFormat): string {
  const base = recordCount * (fmt === 'pdf' ? 8 : fmt === 'json' ? 0.3 : 0.1);
  const kb = Math.max(4, Math.round(base));
  return kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`;
}

export function generateShareUrl(): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  const id = Array.from({ length: 8 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  return `https://expenses.share/${id}`;
}
