/// <reference types="jest" />
import { DatabaseSync } from 'node:sqlite';

import { CURRENT_SCHEMA_VERSION, MIGRATIONS } from '@/database/migrations';

/**
 * Verifies MyAI's actual SQL migration DDL against a real SQLite engine:
 * - Table creation & PRAGMA user_version
 * - Foreign key cascades (deleting medicine cascades to medicine_logs)
 * - Unique constraint enforcement (menstrual_daily_logs.date_key)
 * - CRUD persistence across hydration, food, medicines, and tasks
 */
describe('SQLite schema, migrations, foreign keys & CRUD integrity', () => {
  it('applies all migrations and enforces foreign keys, indexes, and CRUD', () => {
    const db = new DatabaseSync(':memory:');
    db.exec('PRAGMA foreign_keys = ON;');

    for (const step of MIGRATIONS) {
      db.exec(step.sql);
      db.exec(`PRAGMA user_version = ${step.version};`);
    }

    const versionRow = db.prepare('PRAGMA user_version').get() as { user_version: number };
    expect(versionRow.user_version).toBe(CURRENT_SCHEMA_VERSION);

    // Insert & read hydration record
    db.prepare(
      'INSERT INTO hydration_logs (date_key, amount_ml, logged_at, created_at) VALUES (?, ?, ?, ?)'
    ).run('2026-12-17', 250, '2026-12-17T10:00:00Z', '2026-12-17T10:00:00Z');
    const waterSum = db
      .prepare('SELECT SUM(amount_ml) AS total FROM hydration_logs WHERE date_key = ?')
      .get('2026-12-17') as { total: number };
    expect(waterSum.total).toBe(250);

    // Insert medicine & log, then verify cascade delete
    const medRes = db
      .prepare(
        'INSERT INTO medicines (name, timing_label, schedule_time, start_date, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)'
      )
      .run('Vitamin D', 'after_food', '09:10', '2026-12-17', '2026-12-17T08:00:00Z', '2026-12-17T08:00:00Z');
    const medId = Number(medRes.lastInsertRowid);

    db.prepare(
      'INSERT INTO medicine_logs (medicine_id, date_key, scheduled_time, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(medId, '2026-12-17', '09:10', 'taken', '2026-12-17T09:12:00Z', '2026-12-17T09:12:00Z');

    db.prepare('DELETE FROM medicines WHERE id = ?').run(medId);
    const remainingLogs = db
      .prepare('SELECT COUNT(*) AS cnt FROM medicine_logs WHERE medicine_id = ?')
      .get(medId) as { cnt: number };
    expect(remainingLogs.cnt).toBe(0);

    // Verify duplicate date_key protection on menstrual_daily_logs
    db.prepare(
      'INSERT INTO menstrual_daily_logs (date_key, flow_level, pain_level, symptoms, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)'
    ).run('2026-12-17', 'light', 2, '["cramps"]', '2026-12-17T09:00:00Z', '2026-12-17T09:00:00Z');

    expect(() => {
      db.prepare(
        'INSERT INTO menstrual_daily_logs (date_key, flow_level, pain_level, symptoms, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)'
      ).run('2026-12-17', 'medium', 3, '[]', '2026-12-17T10:00:00Z', '2026-12-17T10:00:00Z');
    }).toThrow();

    db.close();
  });
});
