import { useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';

import { ModuleHeader } from '@/components/ui/ModuleHeader';
import {
  Card,
  EmptyState,
  PrimaryButton,
  ScreenContainer,
  SectionTitle,
} from '@/components/ui/Primitives';
import {
  DriveBackupConfigState,
  RestorePreviewResult,
  applyValidatedBackupRestore,
  exportCsvRecords,
  exportJsonBackup,
  getBackupHistoryList,
  getGoogleDriveBackupState,
  pickAndPreviewBackupFile,
} from '@/features/backup/backupService';
import { useMyAIStore } from '@/store/useMyAIStore';
import { useMyAITheme } from '@/theme/ThemeProvider';

export default function BackupCenterScreen() {
  const { theme } = useMyAITheme();
  const c = theme.colors;
  const refreshAll = useMyAIStore((s) => s.refreshAll);

  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [preview, setPreview] = useState<RestorePreviewResult | null>(null);
  const [driveState, setDriveState] = useState<DriveBackupConfigState | null>(null);
  const [history, setHistory] = useState<
    { id: number; backupType: string; fileName: string; recordCount: number; status: string; createdAt: string }[]
  >([]);

  const loadBackupState = useCallback(async () => {
    const [drv, hist] = await Promise.all([
      getGoogleDriveBackupState(),
      getBackupHistoryList(),
    ]);
    setDriveState(drv);
    setHistory(hist);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadBackupState().catch(() => {});
    }, [loadBackupState])
  );

  const handleExportJson = async () => {
    const res = await exportJsonBackup();
    setStatusMsg(`Exported ${res.recordCount} records to ${res.fileName}.`);
    await loadBackupState();
  };

  const handleExportCsv = async () => {
    const res = await exportCsvRecords();
    setStatusMsg(`Exported ${res.rowCount} CSV rows to ${res.fileName}.`);
    await loadBackupState();
  };

  const handlePickRestore = async () => {
    const result = await pickAndPreviewBackupFile();
    if (!result) return;
    setPreview(result);
  };

  const handleConfirmRestore = () => {
    if (!preview?.valid || !preview.payload) return;
    Alert.alert(
      'Confirm Restore',
      'Restoring will replace your current local records with the validated backup file. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Restore Now',
          style: 'destructive',
          onPress: async () => {
            const count = await applyValidatedBackupRestore(preview.payload!);
            await refreshAll();
            setPreview(null);
            setStatusMsg(`Restored ${count} records safely.`);
            await loadBackupState();
          },
        },
      ]
    );
  };

  return (
    <ScreenContainer>
      <ModuleHeader
        title="Backup, Restore & Export"
        subtitle="Account-free local backups — no silent uploads"
      />

      {statusMsg ? (
        <View style={[styles.banner, { backgroundColor: c.primarySoft, borderColor: c.primary }]}>
          <Text style={[styles.bannerText, { color: c.text }]}>{statusMsg}</Text>
        </View>
      ) : null}

      <Card elevated>
        <SectionTitle
          title="Manual Export"
          subtitle="Includes profile, food, weight, water, medicine, sleep, cycle, habits & tasks"
        />
        <View style={styles.btnCol}>
          <PrimaryButton label="Export Full JSON Backup" onPress={handleExportJson} />
          <PrimaryButton
            label="Export Records as CSV"
            variant="secondary"
            onPress={handleExportCsv}
          />
        </View>
      </Card>

      <Card>
        <SectionTitle
          title="Restore from JSON Backup"
          subtitle="Validates schema version, malformed records & duplicates before applying"
        />
        <View style={styles.spacer} />
        <PrimaryButton
          label="Choose Backup File (.json)"
          variant="ghost"
          onPress={handlePickRestore}
        />

        {preview && (
          <View
            style={[
              styles.previewBox,
              {
                backgroundColor: c.backgroundSecondary,
                borderColor: preview.valid ? c.primary : c.danger,
              },
            ]}
          >
            <Text style={[styles.previewTitle, { color: preview.valid ? c.primary : c.danger }]}>
              {preview.valid ? 'Backup Validated' : 'Validation Failed'}
            </Text>
            {preview.errors.map((err, idx) => (
              <Text key={idx} style={[styles.errText, { color: c.danger }]}>
                • {err}
              </Text>
            ))}
            {preview.valid && (
              <>
                <Text style={[styles.metaText, { color: c.textSecondary }]}>
                  Schema v{preview.schemaVersion} • Exported {preview.exportedAt.slice(0, 10)}
                  {preview.duplicateCount > 0
                    ? ` • ${preview.duplicateCount} duplicate row(s) will be skipped`
                    : ''}
                </Text>
                <Text style={[styles.metaText, { color: c.text }]}>
                  Tables:{' '}
                  {Object.entries(preview.tableCounts)
                    .filter(([, cnt]) => cnt > 0)
                    .map(([k, cnt]) => `${k}(${cnt})`)
                    .join(', ')}
                </Text>
                <PrimaryButton label="Confirm & Restore Backup" onPress={handleConfirmRestore} />
              </>
            )}
          </View>
        )}
      </Card>

      <Card>
        <SectionTitle
          title="Optional Google Drive Backup"
          subtitle="Least-privilege appDataFolder • zero hardcoded secrets"
        />
        <Text style={[styles.driveInfo, { color: c.textSecondary }]}>
          Status:{' '}
          {driveState?.clientIdConfigured
            ? driveState.connected
              ? `Connected (Last backup: ${driveState.lastBackupAt ?? 'Never'})`
              : 'OAuth Client ID configured — ready for user sign-in'
            : 'Offline-only mode (no EXPO_PUBLIC_GOOGLE_CLIENT_ID configured). MyAI works completely without Google Drive.'}
        </Text>
      </Card>

      <Card>
        <SectionTitle title="Export & Restore History" />
        {history.length === 0 ? (
          <View style={styles.spacer}>
            <EmptyState
              title="No exports yet"
              message="Your backup history will appear here once you export or restore."
            />
          </View>
        ) : (
          <View style={styles.historyList}>
            {history.map((h) => (
              <Text key={h.id} style={[styles.histRow, { color: c.textSecondary }]}>
                {h.createdAt.slice(0, 10)} • {h.backupType.toUpperCase()} • {h.fileName} (
                {h.recordCount} rows) — {h.status}
              </Text>
            ))}
          </View>
        )}
      </Card>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  banner: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  bannerText: {
    fontSize: 13,
    fontWeight: '600',
  },
  btnCol: {
    gap: 10,
    marginTop: 12,
  },
  spacer: {
    height: 10,
  },
  previewBox: {
    marginTop: 12,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    gap: 6,
  },
  previewTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  errText: {
    fontSize: 12,
    fontWeight: '600',
  },
  metaText: {
    fontSize: 12,
    lineHeight: 18,
  },
  driveInfo: {
    fontSize: 13,
    lineHeight: 19,
    marginTop: 8,
  },
  historyList: {
    gap: 6,
    marginTop: 10,
  },
  histRow: {
    fontSize: 12,
  },
});
