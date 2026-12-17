import { NativeModules, Platform } from 'react-native';

interface MyAINativeModuleSpec {
  refreshWidgets?: () => Promise<boolean>;
  canScheduleExactAlarms?: () => Promise<boolean>;
  openExactAlarmSettings?: () => Promise<boolean>;
  isIgnoringBatteryOptimizations?: () => Promise<boolean>;
  openBatteryOptimizationSettings?: () => Promise<boolean>;
  syncQuickShortcuts?: () => Promise<boolean>;
}

const nativeMod: MyAINativeModuleSpec | undefined =
  Platform.OS === 'android' ? NativeModules.MyAINativeModule : undefined;

export const nativeAndroidBridge = {
  isNativeAvailable(): boolean {
    return Platform.OS === 'android' && Boolean(nativeMod?.refreshWidgets);
  },

  async refreshWidgets(): Promise<boolean> {
    if (Platform.OS !== 'android' || !nativeMod?.refreshWidgets) {
      return false;
    }
    try {
      return await nativeMod.refreshWidgets();
    } catch {
      return false;
    }
  },

  async canScheduleExactAlarms(): Promise<boolean> {
    if (Platform.OS !== 'android') return true;
    if (!nativeMod?.canScheduleExactAlarms) return true;
    try {
      return await nativeMod.canScheduleExactAlarms();
    } catch {
      return false;
    }
  },

  async openExactAlarmSettings(): Promise<boolean> {
    if (Platform.OS !== 'android' || !nativeMod?.openExactAlarmSettings) {
      return false;
    }
    try {
      return await nativeMod.openExactAlarmSettings();
    } catch {
      return false;
    }
  },

  async isIgnoringBatteryOptimizations(): Promise<boolean> {
    if (Platform.OS !== 'android' || !nativeMod?.isIgnoringBatteryOptimizations) {
      return false;
    }
    try {
      return await nativeMod.isIgnoringBatteryOptimizations();
    } catch {
      return false;
    }
  },

  async openBatteryOptimizationSettings(): Promise<boolean> {
    if (Platform.OS !== 'android' || !nativeMod?.openBatteryOptimizationSettings) {
      return false;
    }
    try {
      return await nativeMod.openBatteryOptimizationSettings();
    } catch {
      return false;
    }
  },

  async syncQuickShortcuts(): Promise<boolean> {
    if (Platform.OS !== 'android' || !nativeMod?.syncQuickShortcuts) {
      return false;
    }
    try {
      return await nativeMod.syncQuickShortcuts();
    } catch {
      return false;
    }
  },
};
