'use client';

import { useState, useEffect, useCallback } from 'react';
import { v4 as uuidv4 } from 'uuid';
import {
  Integration, IntegrationId, ScheduledExport, ExportHistoryEntry,
  DEFAULT_INTEGRATIONS, DEFAULT_SCHEDULES, ExportFormat,
  buildDefaultHistory, generateShareUrl, fileSizeLabel,
  ScheduleFrequency, ScheduleDestination, TemplateId,
} from './exportCloud';
import { Expense } from './types';

const KEYS = {
  integrations: 'export-hub-integrations',
  schedules: 'export-hub-schedules',
  history: 'export-hub-history',
};

function load<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch { return fallback; }
}

function save(key: string, value: unknown) {
  localStorage.setItem(key, JSON.stringify(value));
}

export function useExportHub(expenses: Expense[]) {
  const [integrations, setIntegrations] = useState<Integration[]>([]);
  const [schedules, setSchedules] = useState<ScheduledExport[]>([]);
  const [history, setHistory] = useState<ExportHistoryEntry[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const totalAmount = expenses.reduce((s, e) => s + e.amount, 0);
    setIntegrations(load(KEYS.integrations, DEFAULT_INTEGRATIONS));
    setSchedules(load(KEYS.schedules, DEFAULT_SCHEDULES));
    setHistory(load(KEYS.history, buildDefaultHistory(expenses.length, totalAmount)));
    setIsLoaded(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { if (isLoaded) save(KEYS.integrations, integrations); }, [integrations, isLoaded]);
  useEffect(() => { if (isLoaded) save(KEYS.schedules, schedules); }, [schedules, isLoaded]);
  useEffect(() => { if (isLoaded) save(KEYS.history, history); }, [history, isLoaded]);

  // ── Integration actions ──────────────────────────────────────────────────────

  const connectIntegration = useCallback(async (id: IntegrationId): Promise<void> => {
    setIntegrations((prev) =>
      prev.map((i) => i.id === id ? { ...i, status: 'syncing' } : i)
    );
    await new Promise((r) => setTimeout(r, 2200));
    setIntegrations((prev) =>
      prev.map((i) =>
        i.id === id
          ? { ...i, status: 'connected', accountEmail: 'me@example.com', lastSync: new Date().toISOString() }
          : i
      )
    );
  }, []);

  const disconnectIntegration = useCallback((id: IntegrationId) => {
    setIntegrations((prev) =>
      prev.map((i) =>
        i.id === id
          ? { ...i, status: 'disconnected', accountEmail: undefined, lastSync: undefined }
          : i
      )
    );
  }, []);

  const toggleAutoSync = useCallback((id: IntegrationId) => {
    setIntegrations((prev) =>
      prev.map((i) => i.id === id ? { ...i, autoSync: !i.autoSync } : i)
    );
  }, []);

  // ── Schedule actions ─────────────────────────────────────────────────────────

  const addSchedule = useCallback((
    templateId: TemplateId,
    templateName: string,
    templateIcon: string,
    frequency: ScheduleFrequency,
    destination: ScheduleDestination,
    destinationLabel: string,
    emailAddress?: string,
  ) => {
    const now = new Date();
    let nextRun: Date;
    if (frequency === 'daily') nextRun = new Date(now.getTime() + 86400000);
    else if (frequency === 'weekly') nextRun = new Date(now.getTime() + 7 * 86400000);
    else nextRun = new Date(now.getFullYear(), now.getMonth() + 1, 1);

    const schedule: ScheduledExport = {
      id: uuidv4(),
      templateId,
      templateName,
      templateIcon,
      frequency,
      destination,
      destinationLabel,
      nextRun: nextRun.toISOString(),
      enabled: true,
      createdAt: now.toISOString(),
      emailAddress,
    };
    setSchedules((prev) => [schedule, ...prev]);
  }, []);

  const toggleSchedule = useCallback((id: string) => {
    setSchedules((prev) => prev.map((s) => s.id === id ? { ...s, enabled: !s.enabled } : s));
  }, []);

  const deleteSchedule = useCallback((id: string) => {
    setSchedules((prev) => prev.filter((s) => s.id !== id));
  }, []);

  // ── Export + history actions ─────────────────────────────────────────────────

  const recordExport = useCallback((
    templateName: string,
    templateIcon: string,
    destination: string,
    destinationIcon: string,
    format: ExportFormat,
    recordCount: number,
    totalAmount: number,
    status: 'completed' | 'failed',
    shareLink?: string,
    errorMessage?: string,
  ) => {
    const entry: ExportHistoryEntry = {
      id: uuidv4(),
      timestamp: new Date().toISOString(),
      templateName,
      templateIcon,
      destination,
      destinationIcon,
      recordCount,
      totalAmount,
      format,
      status,
      shareLink,
      fileSize: fileSizeLabel(recordCount, format),
      errorMessage,
    };
    setHistory((prev) => [entry, ...prev].slice(0, 50));
    return entry;
  }, []);

  const addShareLinkToHistory = useCallback((id: string) => {
    const link = generateShareUrl();
    setHistory((prev) => prev.map((e) => e.id === id ? { ...e, shareLink: link } : e));
    return link;
  }, []);

  const clearHistory = useCallback(() => setHistory([]), []);

  return {
    integrations,
    schedules,
    history,
    isLoaded,
    connectIntegration,
    disconnectIntegration,
    toggleAutoSync,
    addSchedule,
    toggleSchedule,
    deleteSchedule,
    recordExport,
    addShareLinkToHistory,
    clearHistory,
  };
}
