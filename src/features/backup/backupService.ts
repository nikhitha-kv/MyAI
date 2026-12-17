import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as SecureStore from 'expo-secure-store';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

import { getRawDb } from '@/database/client';
import { CURRENT_SCHEMA_VERSION } from '@/database/migrations';
import { toDateKey } from '@/utils/date';

const BACKUP_FORMAT_ID = 'myai-backup-v1';
const DRIVE_META_KEY = 'myai_drive_status_meta';

export interface MyAIBackupPayload {
  format: string;
  schemaVersion: number;
  exportedAt: string;
  appVersion: string;
  tables: Record<string, Record<string, unknown>[]>;
}

export interface RestorePreviewResult {
  valid: boolean;
  errors: string[];
  schemaVersion: number;
  exportedAt: string;
  tableCounts: Record<string, number>;
  duplicateCount: number;
  payload: MyAIBackupPayload | null;
}

const BACKUP_TABLES = [
  'user_profile',
  'food_items',
  'meal_logs',
  'weight_logs',
  'hydration_logs',
  'medicines',
  'medicine_logs',
  'sleep_logs',
  'wake_checkin_config',
  'menstrual_cycles',
  'menstrual_daily_logs',
  'movement_logs',
  'habits',
  'habit_logs',
  'tasks',
  'notification_preferences',
] as const;

export async function createFullBackupPayload(): Promise<MyAIBackupPayload> {
  const db = await getRawDb();
  const tables: Record<string, Record<string, unknown>[]> = {};

  for (const tbl of BACKUP_TABLES) {
    const rows = await db.getAllAsync<Record<string, unknown>>(`SELECT * FROM ${tbl}`);
    tables[tbl] = rows;
  }

  return {
    format: BACKUP_FORMAT_ID,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    appVersion: '1.0.0',
    tables,
  };
}

export async function exportJsonBackup(): Promise<{
  fileName: string;
  recordCount: number;
  shared: boolean;
}> {
  const payload = await createFullBackupPayload();
  const recordCount = Object.values(payload.tables).reduce((acc, arr) => acc + arr.length, 0);
  const fileName = `MyAI-backup-${toDateKey()}.json`;
  const jsonText = JSON.stringify(payload, null, 2);

  if (Platform.OS === 'web') {
    return { fileName, recordCount, shared: false };
  }

  const file = new File(Paths.cache, fileName);
  file.write(jsonText);

  const db = await getRawDb();
  await db.runAsync(
    `INSERT INTO backup_metadata (backup_type, file_name, record_count, status, created_at) VALUES (?, ?, ?, ?, ?)`,
    ['json', fileName, recordCount, 'completed', new Date().toISOString()]
  );

  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(file.uri, {
      mimeType: 'application/json',
      dialogTitle: 'Save MyAI Backup (JSON)',
    });
  }

  return { fileName, recordCount, shared: canShare };
}

function escapeCsvCell(val: unknown): string {
  if (val === null || val === undefined) return '';
  const str = String(val);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function exportCsvRecords(): Promise<{
  fileName: string;
  rowCount: number;
  shared: boolean;
}> {
  const db = await getRawDb();
  const [meals, weights, hydration, meds, sleeps] = await Promise.all([
    db.getAllAsync<Record<string, unknown>>('SELECT date_key, meal_type, food_name, portion_label, calories_est, is_homemade FROM meal_logs ORDER BY date_key DESC'),
    db.getAllAsync<Record<string, unknown>>('SELECT date_key, weight_kg, waist_cm, hip_cm, notes FROM weight_logs ORDER BY date_key DESC'),
    db.getAllAsync<Record<string, unknown>>('SELECT date_key, amount_ml, logged_at FROM hydration_logs ORDER BY date_key DESC'),
    db.getAllAsync<Record<string, unknown>>('SELECT date_key, scheduled_time, status, actual_taken_at FROM medicine_logs ORDER BY date_key DESC'),
    db.getAllAsync<Record<string, unknown>>('SELECT date_key, duration_minutes, quality_rating, wake_checkin_status FROM sleep_logs ORDER BY date_key DESC'),
  ]);

  const lines: string[] = ['record_type,date_key,detail_1,detail_2,detail_3,detail_4'];
  for (const r of meals) {
    lines.push(
      ['meal', r.date_key, r.meal_type, r.food_name, `${r.calories_est} kcal`, r.is_homemade ? 'homemade' : 'outside']
        .map(escapeCsvCell)
        .join(',')
    );
  }
  for (const r of weights) {
    lines.push(['weight', r.date_key, `${r.weight_kg} kg`, r.waist_cm ?? '', r.hip_cm ?? '', r.notes ?? ''].map(escapeCsvCell).join(','));
  }
  for (const r of hydration) {
    lines.push(['hydration', r.date_key, `${r.amount_ml} ml`, r.logged_at, '', ''].map(escapeCsvCell).join(','));
  }
  for (const r of meds) {
    lines.push(['medicine', r.date_key, r.scheduled_time, r.status, r.actual_taken_at ?? '', ''].map(escapeCsvCell).join(','));
  }
  for (const r of sleeps) {
    lines.push(['sleep', r.date_key, `${r.duration_minutes} min`, `quality:${r.quality_rating}`, r.wake_checkin_status, ''].map(escapeCsvCell).join(','));
  }

  const rowCount = lines.length - 1;
  const fileName = `MyAI-records-${toDateKey()}.csv`;

  if (Platform.OS === 'web') {
    return { fileName, rowCount, shared: false };
  }

  const file = new File(Paths.cache, fileName);
  file.write(lines.join('\n'));

  await db.runAsync(
    `INSERT INTO backup_metadata (backup_type, file_name, record_count, status, created_at) VALUES (?, ?, ?, ?, ?)`,
    ['csv', fileName, rowCount, 'completed', new Date().toISOString()]
  );

  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(file.uri, {
      mimeType: 'text/csv',
      dialogTitle: 'Export MyAI Records (CSV)',
    });
  }

  return { fileName, rowCount, shared: canShare };
}

export function validateBackupJson(rawJson: string): RestorePreviewResult {
  const errors: string[] = [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return {
      valid: false,
      errors: ['Selected file is not valid JSON.'],
      schemaVersion: 0,
      exportedAt: '',
      tableCounts: {},
      duplicateCount: 0,
      payload: null,
    };
  }

  if (!parsed || typeof parsed !== 'object') {
    return {
      valid: false,
      errors: ['Backup structure is empty or invalid.'],
      schemaVersion: 0,
      exportedAt: '',
      tableCounts: {},
      duplicateCount: 0,
      payload: null,
    };
  }

  const obj = parsed as Partial<MyAIBackupPayload>;
  if (obj.format !== BACKUP_FORMAT_ID) {
    errors.push(`Unsupported backup format: ${String(obj.format ?? 'unknown')}`);
  }
  if (typeof obj.schemaVersion !== 'number' || obj.schemaVersion > CURRENT_SCHEMA_VERSION) {
    errors.push(`Incompatible schema version: ${String(obj.schemaVersion ?? 'missing')}`);
  }
  if (!obj.tables || typeof obj.tables !== 'object') {
    errors.push('Missing tables section in backup.');
  }

  const tableCounts: Record<string, number> = {};
  let duplicateCount = 0;

  if (obj.tables && typeof obj.tables === 'object') {
    for (const [tbl, rows] of Object.entries(obj.tables)) {
      if (!Array.isArray(rows)) {
        errors.push(`Table "${tbl}" is malformed (expected array).`);
        continue;
      }
      tableCounts[tbl] = rows.length;
      const seenIds = new Set<unknown>();
      for (const row of rows) {
        if (!row || typeof row !== 'object') {
          errors.push(`Malformed row found in "${tbl}".`);
          break;
        }
        const id = (row as Record<string, unknown>).id;
        if (id !== undefined) {
          if (seenIds.has(id)) duplicateCount += 1;
          seenIds.add(id);
        }
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    schemaVersion: obj.schemaVersion ?? 0,
    exportedAt: obj.exportedAt ?? '',
    tableCounts,
    duplicateCount,
    payload: errors.length === 0 ? (obj as MyAIBackupPayload) : null,
  };
}

export async function pickAndPreviewBackupFile(): Promise<RestorePreviewResult | null> {
  const picked = await DocumentPicker.getDocumentAsync({
    type: ['application/json', 'text/plain', '*/*'],
    copyToCacheDirectory: true,
    multiple: false,
  });

  if (picked.canceled || !picked.assets[0]) {
    return null;
  }

  const file = new File(picked.assets[0].uri);
  const content = await file.text();
  return validateBackupJson(content);
}

export async function applyValidatedBackupRestore(payload: MyAIBackupPayload): Promise<number> {
  const db = await getRawDb();
  let restoredRows = 0;

  await db.withExclusiveTransactionAsync(async () => {
    // Clear in reverse FK-safe order
    const clearOrder = [...BACKUP_TABLES].reverse();
    for (const tbl of clearOrder) {
      await db.execAsync(`DELETE FROM ${tbl};`);
    }

    for (const tbl of BACKUP_TABLES) {
      const rows = payload.tables[tbl];
      if (!Array.isArray(rows) || rows.length === 0) continue;

      const seenIds = new Set<unknown>();
      for (const row of rows) {
        if (row.id !== undefined) {
          if (seenIds.has(row.id)) continue; // skip duplicate IDs safely
          seenIds.add(row.id);
        }
        const cols = Object.keys(row);
        if (cols.length === 0) continue;
        const placeholders = cols.map(() => '?').join(', ');
        const values = cols.map((c) => row[c] as string | number | null);
        await db.runAsync(
          `INSERT OR REPLACE INTO ${tbl} (${cols.join(', ')}) VALUES (${placeholders})`,
          values
        );
        restoredRows += 1;
      }
    }

    await db.runAsync(
      `INSERT INTO backup_metadata (backup_type, file_name, record_count, status, created_at) VALUES (?, ?, ?, ?, ?)`,
      ['json', 'restored-backup.json', restoredRows, 'restored', new Date().toISOString()]
    );
  });

  return restoredRows;
}

export interface DriveBackupConfigState {
  connected: boolean;
  lastBackupAt: string | null;
  storageScope: 'appDataFolder';
  clientIdConfigured: boolean;
}

export async function getGoogleDriveBackupState(): Promise<DriveBackupConfigState> {
  const clientId = process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID ?? '';
  let lastBackupAt: string | null = null;
  let connected = false;

  if (Platform.OS !== 'web') {
    try {
      const raw = await SecureStore.getItemAsync(DRIVE_META_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { connected?: boolean; lastBackupAt?: string | null };
        connected = Boolean(parsed.connected);
        lastBackupAt = parsed.lastBackupAt ?? null;
      }
    } catch {
      // ignore secure store read issue
    }
  }

  return {
    connected,
    lastBackupAt,
    storageScope: 'appDataFolder',
    clientIdConfigured: clientId.trim().length > 0,
  };
}

export async function getBackupHistoryList(): Promise<
  { id: number; backupType: string; fileName: string; recordCount: number; status: string; createdAt: string }[]
> {
  const db = await getRawDb();
  const rows = await db.getAllAsync<{
    id: number;
    backup_type: string;
    file_name: string;
    record_count: number;
    status: string;
    created_at: string;
  }>('SELECT * FROM backup_metadata ORDER BY id DESC LIMIT 20');

  return rows.map((r) => ({
    id: r.id,
    backupType: r.backup_type,
    fileName: r.file_name,
    recordCount: r.record_count,
    status: r.status,
    createdAt: r.created_at,
  }));
}
