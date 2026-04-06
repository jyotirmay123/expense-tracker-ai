'use client';

import { useState, useEffect } from 'react';
import { Expense } from '@/lib/types';
import { formatCurrency } from '@/lib/utils';
import {
  Integration, IntegrationId, ScheduledExport, ExportHistoryEntry,
  ExportTemplate, TemplateId, EXPORT_TEMPLATES, relativeTime, nextRunLabel,
  generateShareUrl, LinkExpiry,
} from '@/lib/exportCloud';
import { useExportHub } from '@/lib/useExportHub';
import QrCode from '@/components/QrCode';

// ─── Types ────────────────────────────────────────────────────────────────────

type Tab = 'send' | 'cloud' | 'templates' | 'schedule' | 'history';

interface Props {
  expenses: Expense[];
  onClose: () => void;
}

// ─── Small shared components ──────────────────────────────────────────────────

function Badge({ label, color }: { label: string; color: string }) {
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wide"
      style={{ backgroundColor: color + '20', color }}>
      {label}
    </span>
  );
}

function StatusDot({ status }: { status: Integration['status'] }) {
  const cfg = {
    connected: { color: 'bg-emerald-400', label: 'Connected' },
    disconnected: { color: 'bg-gray-300', label: 'Disconnected' },
    syncing: { color: 'bg-amber-400 animate-pulse', label: 'Syncing…' },
    error: { color: 'bg-red-400', label: 'Error' },
  }[status];
  return (
    <span className="flex items-center gap-1.5 text-xs">
      <span className={`w-2 h-2 rounded-full flex-shrink-0 ${cfg.color}`} />
      <span className="text-gray-500">{cfg.label}</span>
    </span>
  );
}

function Toggle({ checked, onChange }: { checked: boolean; onChange: () => void }) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      onClick={onChange}
      className={`relative w-9 h-5 rounded-full transition-colors duration-200 focus:outline-none
        ${checked ? 'bg-violet-600' : 'bg-gray-200'}`}
    >
      <span className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform duration-200
        ${checked ? 'translate-x-4' : 'translate-x-0'}`} />
    </button>
  );
}

function CopyButton({ text, label = 'Copy' }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    await navigator.clipboard.writeText(text).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }
  return (
    <button onClick={copy}
      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition
        ${copied ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
      {copied
        ? <><svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" /></svg>Copied!</>
        : <><svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>{label}</>
      }
    </button>
  );
}

// ─── Tab: Send ────────────────────────────────────────────────────────────────

function SendTab({ expenses, recordExport }: {
  expenses: Expense[];
  recordExport: ReturnType<typeof useExportHub>['recordExport'];
}) {
  const [email, setEmail] = useState('');
  const [format, setFormat] = useState<'pdf' | 'csv'>('pdf');
  const [emailStatus, setEmailStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [shareLink, setShareLink] = useState('');
  const [linkExpiry, setLinkExpiry] = useState<LinkExpiry>('7d');
  const [generatingLink, setGeneratingLink] = useState(false);
  const [showQr, setShowQr] = useState(false);

  const total = expenses.reduce((s, e) => s + e.amount, 0);

  async function sendEmail() {
    if (!email.includes('@')) return;
    setEmailStatus('sending');
    await new Promise((r) => setTimeout(r, 1800));
    setEmailStatus('sent');
    recordExport('Quick Export', '✉️', email, '✉️', format, expenses.length, total, 'completed');
    setTimeout(() => setEmailStatus('idle'), 4000);
  }

  async function generateLink() {
    setGeneratingLink(true);
    setShowQr(false);
    await new Promise((r) => setTimeout(r, 1200));
    setShareLink(generateShareUrl());
    setGeneratingLink(false);
    setTimeout(() => setShowQr(true), 100);
  }

  const expiryLabels: Record<LinkExpiry, string> = {
    '24h': '24 hours', '7d': '7 days', '30d': '30 days', never: 'Never',
  };

  return (
    <div className="space-y-6">

      {/* Email export */}
      <div className="bg-white rounded-2xl border border-gray-100 p-5">
        <div className="flex items-start gap-3 mb-4">
          <div className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center text-xl flex-shrink-0">✉️</div>
          <div>
            <h3 className="text-sm font-semibold text-gray-900">Email Export</h3>
            <p className="text-xs text-gray-500 mt-0.5">Send a formatted report directly to any email address</p>
          </div>
        </div>
        <div className="space-y-3">
          <input
            type="email"
            placeholder="recipient@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 transition"
          />
          <div className="flex gap-2">
            {(['pdf', 'csv'] as const).map((f) => (
              <button key={f} onClick={() => setFormat(f)}
                className={`flex-1 py-2 rounded-xl text-xs font-semibold uppercase tracking-wide border transition
                  ${format === f ? 'border-violet-500 bg-violet-50 text-violet-700' : 'border-gray-200 text-gray-500 hover:border-gray-300'}`}>
                {f}
              </button>
            ))}
          </div>
          <div className="flex items-center justify-between text-xs text-gray-400 px-1">
            <span>{expenses.length} records · {formatCurrency(total)}</span>
            <span>via secure delivery</span>
          </div>
          <button
            onClick={sendEmail}
            disabled={!email.includes('@') || emailStatus !== 'idle'}
            className={`w-full py-2.5 rounded-xl text-sm font-semibold transition flex items-center justify-center gap-2
              ${emailStatus === 'sent' ? 'bg-emerald-500 text-white'
              : emailStatus === 'sending' ? 'bg-violet-400 text-white cursor-wait'
              : !email.includes('@') ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
              : 'bg-violet-600 hover:bg-violet-700 text-white'}`}
          >
            {emailStatus === 'sending' && <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>}
            {emailStatus === 'sent' ? '✓ Report sent!' : emailStatus === 'sending' ? 'Sending…' : 'Send Report'}
          </button>
        </div>
      </div>

      {/* Share link + QR */}
      <div className="bg-white rounded-2xl border border-gray-100 p-5">
        <div className="flex items-start gap-3 mb-4">
          <div className="w-9 h-9 rounded-xl bg-violet-50 flex items-center justify-center text-xl flex-shrink-0">🔗</div>
          <div>
            <h3 className="text-sm font-semibold text-gray-900">Shareable Link + QR Code</h3>
            <p className="text-xs text-gray-500 mt-0.5">Generate a read-only link anyone can view in a browser</p>
          </div>
        </div>

        <div className="flex gap-2 mb-3">
          {(['24h', '7d', '30d', 'never'] as LinkExpiry[]).map((e) => (
            <button key={e} onClick={() => setLinkExpiry(e)}
              className={`flex-1 py-1.5 rounded-lg text-[10px] font-semibold border transition
                ${linkExpiry === e ? 'border-violet-500 bg-violet-50 text-violet-700' : 'border-gray-200 text-gray-400 hover:border-gray-300'}`}>
              {expiryLabels[e]}
            </button>
          ))}
        </div>

        {shareLink ? (
          <div className="space-y-3">
            <div className="flex items-center gap-2 bg-gray-50 rounded-xl px-3 py-2 border border-gray-100">
              <span className="flex-1 text-xs font-mono text-gray-600 truncate">{shareLink}</span>
              <CopyButton text={shareLink} />
            </div>
            <div className={`overflow-hidden transition-all duration-500 ${showQr ? 'max-h-48 opacity-100' : 'max-h-0 opacity-0'}`}>
              <div className="flex items-center gap-5 pt-2">
                <div className="p-2 bg-white border border-gray-200 rounded-xl shadow-sm">
                  <QrCode value={shareLink} size={104} />
                </div>
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-gray-700">Scan to open</p>
                  <p className="text-xs text-gray-400">
                    Expires: <span className="text-gray-600">{expiryLabels[linkExpiry]}</span>
                  </p>
                  <p className="text-xs text-gray-400">
                    Views: <span className="text-gray-600">0</span>
                  </p>
                  <button onClick={() => { setShareLink(''); setShowQr(false); }}
                    className="text-xs text-red-400 hover:text-red-600 transition">
                    Revoke link
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <button onClick={generateLink} disabled={generatingLink}
            className="w-full py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold transition flex items-center justify-center gap-2 disabled:opacity-60">
            {generatingLink
              ? <><svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>Generating…</>
              : '🔗 Generate Link & QR Code'}
          </button>
        )}
      </div>

      {/* Messaging integrations row */}
      <div className="bg-white rounded-2xl border border-gray-100 p-5">
        <h3 className="text-sm font-semibold text-gray-900 mb-3">Send to Team</h3>
        <div className="grid grid-cols-2 gap-3">
          {[
            { name: 'Slack', icon: '💬', color: '#4A154B', hint: 'Post to #finance' },
            { name: 'Teams', icon: '🟦', color: '#6264A7', hint: 'Coming soon' },
          ].map((app) => (
            <button key={app.name} disabled={app.hint === 'Coming soon'}
              className="flex items-center gap-3 p-3 rounded-xl border border-gray-200 hover:border-gray-300 text-left transition disabled:opacity-40 disabled:cursor-not-allowed group">
              <span className="text-2xl">{app.icon}</span>
              <div>
                <p className="text-xs font-semibold text-gray-800 group-hover:text-gray-900">{app.name}</p>
                <p className="text-[10px] text-gray-400">{app.hint}</p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Tab: Cloud Sync ──────────────────────────────────────────────────────────

function CloudTab({ integrations, onConnect, onDisconnect, onToggleAutoSync }: {
  integrations: Integration[];
  onConnect: (id: IntegrationId) => Promise<void>;
  onDisconnect: (id: IntegrationId) => void;
  onToggleAutoSync: (id: IntegrationId) => void;
}) {
  const [connecting, setConnecting] = useState<IntegrationId | null>(null);
  const [expanded, setExpanded] = useState<IntegrationId | null>(null);

  async function handleConnect(id: IntegrationId) {
    setConnecting(id);
    await onConnect(id);
    setConnecting(null);
    setExpanded(id);
  }

  return (
    <div className="space-y-3">
      <p className="text-xs text-gray-400 px-1">
        Connect cloud services to automatically sync your expense data. Your credentials are stored securely via OAuth.
      </p>
      {integrations.map((intg) => {
        const isExpanded = expanded === intg.id;
        const isConnecting = connecting === intg.id || intg.status === 'syncing';

        return (
          <div key={intg.id} className={`bg-white rounded-2xl border transition-shadow
            ${intg.status === 'connected' ? 'border-gray-100 shadow-sm' : 'border-gray-100'}
            ${intg.status === 'error' ? 'border-red-100' : ''}`}>
            {/* Main row */}
            <div className="flex items-center gap-4 p-4">
              {/* Icon */}
              <div className="flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold"
                style={{ backgroundColor: intg.color, color: intg.textColor }}>
                {intg.initials}
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold text-gray-900">{intg.name}</p>
                  {intg.status === 'error' && (
                    <span className="text-[10px] px-1.5 py-0.5 bg-red-50 text-red-600 rounded-full font-semibold">Auth expired</span>
                  )}
                </div>
                <StatusDot status={isConnecting ? 'syncing' : intg.status} />
              </div>

              {/* Action */}
              {intg.status === 'connected' || intg.status === 'error' ? (
                <button onClick={() => setExpanded(isExpanded ? null : intg.id)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-gray-100 text-gray-600 hover:bg-gray-200 transition">
                  {isExpanded ? 'Less' : 'Manage'}
                </button>
              ) : (
                <button onClick={() => handleConnect(intg.id)} disabled={!!connecting}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition
                    ${isConnecting
                      ? 'bg-amber-50 text-amber-600 cursor-wait'
                      : 'bg-violet-600 hover:bg-violet-700 text-white disabled:opacity-50'}`}>
                  {isConnecting
                    ? <><svg className="w-3 h-3 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>Connecting…</>
                    : 'Connect'}
                </button>
              )}
            </div>

            {/* Expanded manage panel */}
            {isExpanded && (
              <div className="px-4 pb-4 border-t border-gray-50 pt-3 space-y-3">
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="bg-gray-50 rounded-xl p-3">
                    <p className="text-gray-400 mb-0.5">Account</p>
                    <p className="font-medium text-gray-700 truncate">{intg.accountEmail ?? '—'}</p>
                  </div>
                  <div className="bg-gray-50 rounded-xl p-3">
                    <p className="text-gray-400 mb-0.5">Last sync</p>
                    <p className="font-medium text-gray-700">{intg.lastSync ? relativeTime(intg.lastSync) : '—'}</p>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-gray-700">Auto-sync</p>
                    <p className="text-[10px] text-gray-400">Sync whenever you add or edit expenses</p>
                  </div>
                  <Toggle checked={intg.autoSync} onChange={() => onToggleAutoSync(intg.id)} />
                </div>
                <div className="flex gap-2">
                  <button onClick={() => onDisconnect(intg.id)}
                    className="flex-1 py-2 rounded-xl border border-red-200 text-red-600 text-xs font-semibold hover:bg-red-50 transition">
                    Disconnect
                  </button>
                  <button className="flex-1 py-2 rounded-xl border border-gray-200 text-gray-600 text-xs font-semibold hover:bg-gray-50 transition">
                    Sync now
                  </button>
                </div>
                {intg.status === 'error' && (
                  <p className="text-xs text-red-500 bg-red-50 rounded-xl p-3">
                    Re-authentication required. Disconnect and reconnect to fix.
                  </p>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─── Tab: Templates ───────────────────────────────────────────────────────────

function TemplatesTab({ expenses, onSchedule, recordExport }: {
  expenses: Expense[];
  onSchedule: (t: ExportTemplate) => void;
  recordExport: ReturnType<typeof useExportHub>['recordExport'];
}) {
  const [exporting, setExporting] = useState<string | null>(null);
  const [exported, setExported] = useState<string | null>(null);

  const total = expenses.reduce((s, e) => s + e.amount, 0);

  async function handleExport(template: ExportTemplate) {
    setExporting(template.id);
    await new Promise((r) => setTimeout(r, 1600));
    setExporting(null);
    setExported(template.id);
    recordExport(template.name, template.icon, 'Downloaded', '⬇️', template.format, expenses.length, total, 'completed');
    setTimeout(() => setExported(null), 3000);
  }

  return (
    <div className="space-y-4">
      <p className="text-xs text-gray-400 px-1">
        Pre-configured export formats tailored for specific purposes. Each template applies the right filters, grouping, and layout automatically.
      </p>
      {EXPORT_TEMPLATES.map((t) => {
        const isExporting = exporting === t.id;
        const isExported = exported === t.id;

        return (
          <div key={t.id} className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
            {/* Accent strip */}
            <div className="h-1.5" style={{ backgroundColor: t.accentColor }} />
            <div className="p-5">
              <div className="flex items-start gap-4">
                {/* Icon */}
                <div className="flex-shrink-0 w-12 h-12 rounded-2xl flex items-center justify-center text-2xl"
                  style={{ backgroundColor: t.bgColor }}>
                  {t.icon}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-sm font-bold text-gray-900">{t.name}</h3>
                    {t.tags.map((tag) => (
                      <Badge key={tag} label={tag} color={t.accentColor} />
                    ))}
                  </div>
                  <p className="text-xs text-gray-500 mt-1 leading-relaxed">{t.description}</p>
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {t.useCases.map((uc) => (
                      <span key={uc} className="text-[10px] text-gray-400 bg-gray-50 px-2 py-0.5 rounded-full">{uc}</span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Columns preview */}
              <div className="mt-4 bg-gray-50 rounded-xl p-3">
                <p className="text-[10px] text-gray-400 font-semibold uppercase tracking-wide mb-1.5">Includes columns</p>
                <div className="flex flex-wrap gap-1.5">
                  {t.columns.map((col) => (
                    <span key={col} className="text-[10px] font-mono bg-white border border-gray-200 text-gray-600 px-2 py-0.5 rounded-md">{col}</span>
                  ))}
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-2 mt-4">
                <button onClick={() => handleExport(t)} disabled={!!exporting}
                  style={isExported ? {} : isExporting ? { backgroundColor: t.accentColor + 'cc' } : { backgroundColor: t.accentColor }}
                  className={`flex-1 py-2.5 rounded-xl text-white text-xs font-bold transition flex items-center justify-center gap-2
                    ${isExported ? 'bg-emerald-500' : ''}
                    ${!isExporting && !isExported ? 'hover:opacity-90' : ''}
                    disabled:opacity-60`}>
                  {isExporting
                    ? <><svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>Generating {t.format.toUpperCase()}…</>
                    : isExported ? '✓ Downloaded!'
                    : `Export as ${t.format.toUpperCase()}`}
                </button>
                <button onClick={() => onSchedule(t)}
                  className="px-4 py-2.5 rounded-xl border border-gray-200 text-gray-600 text-xs font-bold hover:bg-gray-50 transition">
                  Schedule
                </button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─── Tab: Schedule ────────────────────────────────────────────────────────────

function ScheduleTab({ schedules, onToggle, onDelete, onCreate, preselectedTemplate }: {
  schedules: ScheduledExport[];
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onCreate: ReturnType<typeof useExportHub>['addSchedule'];
  preselectedTemplate: ExportTemplate | null;
}) {
  const [showForm, setShowForm] = useState(!!preselectedTemplate);
  const [templateId, setTemplateId] = useState<TemplateId>(preselectedTemplate?.id ?? 'monthly-summary');
  const [frequency, setFrequency] = useState<'daily' | 'weekly' | 'monthly'>('monthly');
  const [destination, setDestination] = useState<'email' | 'download' | 'google-drive'>('email');
  const [email, setEmail] = useState('');

  useEffect(() => {
    if (preselectedTemplate) { setTemplateId(preselectedTemplate.id); setShowForm(true); }
  }, [preselectedTemplate]);

  function submit() {
    const tpl = EXPORT_TEMPLATES.find((t) => t.id === templateId)!;
    const destLabel = destination === 'email' ? email : destination === 'google-drive' ? 'Google Drive' : 'Download';
    onCreate(tpl.id, tpl.name, tpl.icon, frequency, destination, destLabel, destination === 'email' ? email : undefined);
    setShowForm(false);
    setEmail('');
  }

  const freqColors = { daily: '#7c3aed', weekly: '#0891b2', monthly: '#059669' };

  return (
    <div className="space-y-4">
      {/* Active schedules */}
      {schedules.map((s) => (
        <div key={s.id} className="bg-white rounded-2xl border border-gray-100 p-4">
          <div className="flex items-center gap-3">
            <span className="text-2xl">{s.templateIcon}</span>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <p className="text-sm font-semibold text-gray-900">{s.templateName}</p>
                <span className="text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full"
                  style={{ backgroundColor: freqColors[s.frequency] + '20', color: freqColors[s.frequency] }}>
                  {s.frequency}
                </span>
              </div>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-xs text-gray-400">{s.destinationLabel}</span>
                <span className="text-gray-300">·</span>
                <span className="text-xs text-gray-400">Next: <span className="text-gray-600 font-medium">{nextRunLabel(s.nextRun)}</span></span>
                {s.lastRun && (
                  <><span className="text-gray-300">·</span>
                  <span className="text-xs text-gray-400">Last: {relativeTime(s.lastRun)}</span></>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              <Toggle checked={s.enabled} onChange={() => onToggle(s.id)} />
              <button onClick={() => onDelete(s.id)}
                className="p-1.5 rounded-lg text-gray-300 hover:text-red-400 hover:bg-red-50 transition">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
            </div>
          </div>
          {!s.enabled && (
            <p className="mt-2 text-xs text-amber-600 bg-amber-50 rounded-lg px-3 py-1.5">Schedule paused — toggle to resume</p>
          )}
        </div>
      ))}

      {/* Create new */}
      {showForm ? (
        <div className="bg-white rounded-2xl border border-violet-200 p-5 space-y-4">
          <h3 className="text-sm font-bold text-gray-900">New Schedule</h3>

          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1.5">Template</label>
            <select value={templateId} onChange={(e) => setTemplateId(e.target.value as TemplateId)}
              className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 bg-white">
              {EXPORT_TEMPLATES.map((t) => (
                <option key={t.id} value={t.id as string}>{t.icon} {t.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1.5">Frequency</label>
            <div className="grid grid-cols-3 gap-2">
              {(['daily', 'weekly', 'monthly'] as const).map((f) => (
                <button key={f} onClick={() => setFrequency(f)}
                  className={`py-2 rounded-xl text-xs font-semibold border capitalize transition
                    ${frequency === f ? 'border-violet-500 bg-violet-50 text-violet-700' : 'border-gray-200 text-gray-500 hover:border-gray-300'}`}>
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1.5">Destination</label>
            <select value={destination} onChange={(e) => setDestination(e.target.value as typeof destination)}
              className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 bg-white">
              <option value="email">Email</option>
              <option value="google-drive">Google Drive</option>
              <option value="download">Auto-download</option>
            </select>
          </div>

          {destination === 'email' && (
            <div>
              <label className="block text-xs font-semibold text-gray-500 mb-1.5">Email address</label>
              <input type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500" />
            </div>
          )}

          <div className="flex gap-2 pt-1">
            <button onClick={() => setShowForm(false)}
              className="flex-1 py-2.5 rounded-xl border border-gray-200 text-sm font-semibold text-gray-600 hover:bg-gray-50 transition">
              Cancel
            </button>
            <button onClick={submit}
              disabled={destination === 'email' && !email.includes('@')}
              className="flex-1 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold transition disabled:opacity-50">
              Create Schedule
            </button>
          </div>
        </div>
      ) : (
        <button onClick={() => setShowForm(true)}
          className="w-full py-3 rounded-2xl border-2 border-dashed border-gray-200 text-sm font-semibold text-gray-400 hover:border-violet-300 hover:text-violet-600 transition flex items-center justify-center gap-2">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          New Schedule
        </button>
      )}
    </div>
  );
}

// ─── Tab: History ─────────────────────────────────────────────────────────────

function HistoryTab({ history, onGenerateShareLink, onClearAll }: {
  history: ExportHistoryEntry[];
  onGenerateShareLink: (id: string) => string;
  onClearAll: () => void;
}) {
  const [generatingLink, setGeneratingLink] = useState<string | null>(null);
  const [newLink, setNewLink] = useState<Record<string, string>>({});

  async function handleShare(id: string) {
    setGeneratingLink(id);
    await new Promise((r) => setTimeout(r, 800));
    const link = onGenerateShareLink(id);
    setNewLink((prev) => ({ ...prev, [id]: link }));
    setGeneratingLink(null);
  }

  const statusCfg = {
    completed: { label: 'Completed', color: '#059669', bg: '#ecfdf5' },
    failed: { label: 'Failed', color: '#dc2626', bg: '#fef2f2' },
    sending: { label: 'Sending', color: '#d97706', bg: '#fffbeb' },
  };

  if (history.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <span className="text-5xl mb-3">📂</span>
        <p className="text-sm font-semibold text-gray-600">No export history yet</p>
        <p className="text-xs text-gray-400 mt-1">Your completed exports will appear here</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between px-1">
        <p className="text-xs text-gray-400">{history.length} exports</p>
        <button onClick={onClearAll} className="text-xs text-gray-400 hover:text-red-500 transition">Clear all</button>
      </div>

      {history.map((entry) => {
        const st = statusCfg[entry.status];
        const shareLink = newLink[entry.id] ?? entry.shareLink;

        return (
          <div key={entry.id} className="bg-white rounded-2xl border border-gray-100 p-4">
            <div className="flex items-start gap-3">
              <span className="text-2xl flex-shrink-0 mt-0.5">{entry.templateIcon}</span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="text-sm font-semibold text-gray-900">{entry.templateName}</p>
                  <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded-full"
                    style={{ color: st.color, backgroundColor: st.bg }}>
                    {st.label}
                  </span>
                  <span className="text-[10px] font-mono text-gray-400 bg-gray-50 px-1.5 py-0.5 rounded">
                    .{entry.format}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-1">
                  <span className="text-xs text-gray-400">{entry.destinationIcon} {entry.destination}</span>
                  <span className="text-xs text-gray-400">{entry.recordCount} records · {formatCurrency(entry.totalAmount)}</span>
                  <span className="text-xs text-gray-400">{entry.fileSize}</span>
                  <span className="text-xs text-gray-400">{relativeTime(entry.timestamp)}</span>
                </div>
                {entry.status === 'failed' && entry.errorMessage && (
                  <p className="mt-2 text-xs text-red-500 bg-red-50 rounded-lg px-2.5 py-1.5">{entry.errorMessage}</p>
                )}
                {entry.status === 'completed' && (
                  <div className="mt-2">
                    {shareLink ? (
                      <div className="flex items-center gap-2 bg-gray-50 rounded-lg px-2.5 py-1.5 border border-gray-100">
                        <span className="text-[10px] font-mono text-gray-500 flex-1 truncate">{shareLink}</span>
                        <CopyButton text={shareLink} label="Copy link" />
                      </div>
                    ) : (
                      <button onClick={() => handleShare(entry.id)} disabled={generatingLink === entry.id}
                        className="flex items-center gap-1.5 text-xs text-violet-600 hover:text-violet-800 font-semibold transition">
                        {generatingLink === entry.id
                          ? <><svg className="w-3 h-3 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>Generating…</>
                          : '🔗 Get share link'}
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─── Main ExportHub ───────────────────────────────────────────────────────────

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'send',      label: 'Send',      icon: '✉️' },
  { id: 'cloud',     label: 'Cloud',     icon: '☁️' },
  { id: 'templates', label: 'Templates', icon: '📋' },
  { id: 'schedule',  label: 'Schedule',  icon: '🕐' },
  { id: 'history',   label: 'History',   icon: '📂' },
];

export default function ExportHub({ expenses, onClose }: Props) {
  const [activeTab, setActiveTab] = useState<Tab>('templates');
  const [mounted, setMounted] = useState(false);
  const [scheduleTemplate, setScheduleTemplate] = useState<ExportTemplate | null>(null);

  const hub = useExportHub(expenses);

  useEffect(() => { requestAnimationFrame(() => setMounted(true)); }, []);
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handler);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', handler); document.body.style.overflow = ''; };
  }, [onClose]);

  function handleScheduleFromTemplate(t: ExportTemplate) {
    setScheduleTemplate(t);
    setActiveTab('schedule');
  }

  const connectedCount = hub.integrations.filter((i) => i.status === 'connected').length;
  const activeSchedules = hub.schedules.filter((s) => s.enabled).length;

  return (
    <>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 z-40 bg-black/60 backdrop-blur-md transition-opacity duration-300 ${mounted ? 'opacity-100' : 'opacity-0'}`}
        onClick={onClose}
      />

      {/* Hub panel — centered, tall */}
      <div className={`fixed inset-x-0 bottom-0 sm:inset-x-auto sm:inset-y-0 sm:right-0 z-50
        w-full sm:w-[480px] flex flex-col bg-gray-50
        sm:shadow-2xl transition-transform duration-300 ease-out
        ${mounted ? 'translate-y-0 sm:translate-x-0' : 'translate-y-full sm:translate-x-full'}
        max-h-[92vh] sm:max-h-screen rounded-t-3xl sm:rounded-none`}>

        {/* ── Gradient header ── */}
        <div className="flex-shrink-0 bg-gradient-to-br from-violet-700 via-violet-600 to-purple-700 px-6 pt-5 pb-4">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h2 className="text-lg font-bold text-white tracking-tight">Export Hub</h2>
              <p className="text-violet-200 text-xs mt-0.5">
                {expenses.length} records · {connectedCount} connected · {activeSchedules} active schedules
              </p>
            </div>
            <button onClick={onClose}
              className="p-2 rounded-xl bg-white/10 text-white hover:bg-white/20 transition flex-shrink-0">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Tab bar inside header */}
          <div className="flex gap-1">
            {TABS.map((tab) => (
              <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                className={`flex-1 flex flex-col items-center py-2 px-1 rounded-xl text-[10px] font-semibold transition
                  ${activeTab === tab.id
                    ? 'bg-white text-violet-700 shadow-sm'
                    : 'text-violet-200 hover:bg-white/10'}`}>
                <span className="text-base leading-none mb-0.5">{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* ── Scrollable content ── */}
        <div className="flex-1 overflow-y-auto px-5 py-5">
          {activeTab === 'send' && (
            <SendTab expenses={expenses} recordExport={hub.recordExport} />
          )}
          {activeTab === 'cloud' && (
            <CloudTab
              integrations={hub.integrations}
              onConnect={hub.connectIntegration}
              onDisconnect={hub.disconnectIntegration}
              onToggleAutoSync={hub.toggleAutoSync}
            />
          )}
          {activeTab === 'templates' && (
            <TemplatesTab
              expenses={expenses}
              onSchedule={handleScheduleFromTemplate}
              recordExport={hub.recordExport}
            />
          )}
          {activeTab === 'schedule' && (
            <ScheduleTab
              schedules={hub.schedules}
              onToggle={hub.toggleSchedule}
              onDelete={hub.deleteSchedule}
              onCreate={hub.addSchedule}
              preselectedTemplate={scheduleTemplate}
            />
          )}
          {activeTab === 'history' && (
            <HistoryTab
              history={hub.history}
              onGenerateShareLink={hub.addShareLinkToHistory}
              onClearAll={hub.clearHistory}
            />
          )}
        </div>
      </div>
    </>
  );
}
