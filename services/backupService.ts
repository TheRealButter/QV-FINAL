import * as db from '../db';

const DEFAULT_INTERVAL_MS = 300_000;

export const exportAllTables = async (): Promise<Record<string, unknown>> => {
  const [orders, menu, settings, users, shifts, sessions, auditEvents, authEvents, voidEvents] = await Promise.all([
    db.getAllOrders(),
    db.getMenu(),
    db.getSettings(),
    db.getAllUsers(),
    db.getAllShifts(),
    db.getAllSessions(),
    db.getAllAuditEvents(),
    db.getAllAuthEvents(),
    db.getAllVoidEvents()
  ]);

  return { orders, menu, settings, users, shifts, sessions, auditEvents, authEvents, voidEvents, exportedAt: Date.now() };
};

export const exportBackup = async (): Promise<void> => {
  const data = await exportAllTables();
  const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const a = document.createElement('a');
  a.href = url;
  a.download = `pos-backup-${new Date().toISOString()}.json`;
  a.click();
  URL.revokeObjectURL(url);
};

export const startAutoBackup = (intervalMs = DEFAULT_INTERVAL_MS): number => window.setInterval(() => {
  exportBackup().catch(() => undefined);
}, intervalMs);
