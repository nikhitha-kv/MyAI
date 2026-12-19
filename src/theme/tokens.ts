import { ThemeId, ThemePreference } from '@/types';

export interface AppTheme {
  id: ThemeId;
  name: string;
  subtitle: string;
  isDark: boolean;
  colors: {
    background: string;
    backgroundSecondary: string;
    surface: string;
    surfaceElevated: string;
    surfaceTint: string;
    glass: string;
    border: string;
    borderSubtle: string;
    text: string;
    textSecondary: string;
    textMuted: string;
    primary: string;
    primarySoft: string;
    primaryText: string;
    secondary: string;
    secondarySoft: string;
    accent: string;
    accentSoft: string;
    success: string;
    successSoft: string;
    warning: string;
    warningSoft: string;
    danger: string;
    dangerSoft: string;
    water: string;
    waterSoft: string;
    medicine: string;
    medicineSoft: string;
    food: string;
    foodSoft: string;
    sleep: string;
    sleepSoft: string;
    cycle: string;
    cycleSoft: string;
    movement: string;
    movementSoft: string;
    tabBar: string;
    tabActive: string;
    tabInactive: string;
    shadow: string;
    glow: string;
    chartGrid: string;
    sparkle: string;
  };
  decorations: {
    showBotanicalAccents: boolean;
    showStars: boolean;
    gradientTop: string;
    gradientMid: string;
    gradientBottom: string;
    heroStart: string;
    heroMid: string;
    heroEnd: string;
  };
}

export const THEMES: Record<ThemeId, AppTheme> = {
  pastel_dream: {
    id: 'pastel_dream',
    name: 'Pastel Dream',
    subtitle: 'Soft mint, sage, ivory, lavender & peach',
    isDark: false,
    colors: {
      background: '#FBF9F5',
      backgroundSecondary: '#F1F7F3',
      surface: '#FFFFFF',
      surfaceElevated: '#FFFDF9',
      surfaceTint: '#EAF6F0',
      glass: 'rgba(255, 255, 255, 0.84)',
      border: '#D8E8DE',
      borderSubtle: '#EAF2EC',
      text: '#1E2D28',
      textSecondary: '#4E635B',
      textMuted: '#7F948C',
      primary: '#4E9E82',
      primarySoft: '#DCF3EA',
      primaryText: '#FFFFFF',
      secondary: '#9478D6',
      secondarySoft: '#EEE8FC',
      accent: '#EB9473',
      accentSoft: '#FCEBE3',
      success: '#409E7A',
      successSoft: '#DCF4EA',
      warning: '#DF9B47',
      warningSoft: '#FDF1DC',
      danger: '#D45D73',
      dangerSoft: '#FCE7EB',
      water: '#3EA3C4',
      waterSoft: '#DFF4FA',
      medicine: '#8B70D4',
      medicineSoft: '#EDE7FC',
      food: '#E68A62',
      foodSoft: '#FCEBE2',
      sleep: '#6E7FE0',
      sleepSoft: '#E6E9FC',
      cycle: '#D97298',
      cycleSoft: '#FCE7F0',
      movement: '#4DA688',
      movementSoft: '#DEF4EC',
      tabBar: 'rgba(255, 255, 255, 0.94)',
      tabActive: '#3E8F73',
      tabInactive: '#8A9D96',
      shadow: 'rgba(42, 74, 62, 0.09)',
      glow: 'rgba(148, 120, 214, 0.18)',
      chartGrid: '#E0ECE5',
      sparkle: '#EBB05E',
    },
    decorations: {
      showBotanicalAccents: false,
      showStars: false,
      gradientTop: '#F3FAF6',
      gradientMid: '#FBF8F3',
      gradientBottom: '#F5EFFC',
      heroStart: '#E2F5EC',
      heroMid: '#F2ECFC',
      heroEnd: '#FDECE4',
    },
  },
  dark_aqua: {
    id: 'dark_aqua',
    name: 'Dark Aqua',
    subtitle: 'Deep teal, emerald & luminous aqua surfaces',
    isDark: true,
    colors: {
      background: '#071B1E',
      backgroundSecondary: '#0C262B',
      surface: '#0F2F34',
      surfaceElevated: '#153B41',
      surfaceTint: '#11373C',
      glass: 'rgba(15, 47, 52, 0.86)',
      border: '#1F4F56',
      borderSubtle: '#173E44',
      text: '#EAFAF7',
      textSecondary: '#A8D4CE',
      textMuted: '#6FA39D',
      primary: '#46D4B8',
      primarySoft: '#144745',
      primaryText: '#05221E',
      secondary: '#6CD7E8',
      secondarySoft: '#133F4B',
      accent: '#7EE8A5',
      accentSoft: '#144333',
      success: '#5FE09E',
      successSoft: '#134230',
      warning: '#F0B663',
      warningSoft: '#3B2F18',
      danger: '#EF7D8E',
      dangerSoft: '#3E1F2A',
      water: '#57C9ED',
      waterSoft: '#133E4D',
      medicine: '#92B0FF',
      medicineSoft: '#1E2C52',
      food: '#F2A974',
      foodSoft: '#3B2A1E',
      sleep: '#8EA2FF',
      sleepSoft: '#1E264A',
      cycle: '#E88EB5',
      cycleSoft: '#3B2034',
      movement: '#4FDCA8',
      movementSoft: '#133F36',
      tabBar: 'rgba(10, 32, 36, 0.94)',
      tabActive: '#46D4B8',
      tabInactive: '#669690',
      shadow: 'rgba(0, 0, 0, 0.44)',
      glow: 'rgba(70, 212, 184, 0.25)',
      chartGrid: '#1D4950',
      sparkle: '#A3F7E0',
    },
    decorations: {
      showBotanicalAccents: false,
      showStars: false,
      gradientTop: '#061619',
      gradientMid: '#0A252A',
      gradientBottom: '#0E3136',
      heroStart: '#103D42',
      heroMid: '#12463E',
      heroEnd: '#0E3242',
    },
  },
  butterfly_garden: {
    id: 'butterfly_garden',
    name: 'Butterfly Garden',
    subtitle: 'Botanical greens, glowing blossoms & butterflies',
    isDark: false,
    colors: {
      background: '#F8FAF4',
      backgroundSecondary: '#EEF5E8',
      surface: '#FFFFFF',
      surfaceElevated: '#FBFDF7',
      surfaceTint: '#E9F4E1',
      glass: 'rgba(255, 255, 255, 0.85)',
      border: '#D5E4CB',
      borderSubtle: '#E6F0DF',
      text: '#1F3022',
      textSecondary: '#4E6550',
      textMuted: '#7F9680',
      primary: '#4E9A69',
      primarySoft: '#DCEFE1',
      primaryText: '#FFFFFF',
      secondary: '#A37CD4',
      secondarySoft: '#EFE7FA',
      accent: '#E98FA8',
      accentSoft: '#FCE8EE',
      success: '#469C6F',
      successSoft: '#DCF2E4',
      warning: '#DF9B46',
      warningSoft: '#FDF1DC',
      danger: '#D46277',
      dangerSoft: '#FBE6EB',
      water: '#47A3BD',
      waterSoft: '#DFF3F9',
      medicine: '#8D72D6',
      medicineSoft: '#ECE6FC',
      food: '#E28A5B',
      foodSoft: '#FCEBE1',
      sleep: '#6C81D8',
      sleepSoft: '#E6E9FA',
      cycle: '#DA729B',
      cycleSoft: '#FCE7F0',
      movement: '#4E9E6E',
      movementSoft: '#DDF2E4',
      tabBar: 'rgba(255, 255, 255, 0.94)',
      tabActive: '#428A5B',
      tabInactive: '#879B88',
      shadow: 'rgba(42, 74, 46, 0.09)',
      glow: 'rgba(78, 154, 105, 0.2)',
      chartGrid: '#DDEBD4',
      sparkle: '#E8B25E',
    },
    decorations: {
      showBotanicalAccents: true,
      showStars: false,
      gradientTop: '#EDF6E7',
      gradientMid: '#FAF9F2',
      gradientBottom: '#F5ECF8',
      heroStart: '#DDF2E3',
      heroMid: '#F1E8FA',
      heroEnd: '#FDE8EE',
    },
  },
  galaxy: {
    id: 'galaxy',
    name: 'Galaxy',
    subtitle: 'Midnight navy, emerald, glowing teal & stars',
    isDark: true,
    colors: {
      background: '#080B1C',
      backgroundSecondary: '#0E1430',
      surface: '#131A3C',
      surfaceElevated: '#1A234E',
      surfaceTint: '#162246',
      glass: 'rgba(19, 26, 60, 0.86)',
      border: '#27346E',
      borderSubtle: '#1D2756',
      text: '#F2F5FF',
      textSecondary: '#B3C0EB',
      textMuted: '#7885B8',
      primary: '#4FE0C4',
      primarySoft: '#133C45',
      primaryText: '#071724',
      secondary: '#A58AFF',
      secondarySoft: '#262056',
      accent: '#5EE09E',
      accentSoft: '#143D34',
      success: '#5EE0A8',
      successSoft: '#143934',
      warning: '#F0B665',
      warningSoft: '#392C1D',
      danger: '#EF7C8E',
      dangerSoft: '#3C1D2A',
      water: '#57C9F0',
      waterSoft: '#153348',
      medicine: '#A994FF',
      medicineSoft: '#272258',
      food: '#F2A374',
      foodSoft: '#3D2722',
      sleep: '#8EA8FF',
      sleepSoft: '#1E284D',
      cycle: '#F08BB4',
      cycleSoft: '#3D2036',
      movement: '#56DDB7',
      movementSoft: '#153A3B',
      tabBar: 'rgba(11, 15, 38, 0.94)',
      tabActive: '#4FE0C4',
      tabInactive: '#707CB0',
      shadow: 'rgba(3, 5, 18, 0.52)',
      glow: 'rgba(79, 224, 196, 0.28)',
      chartGrid: '#273268',
      sparkle: '#FFE4A3',
    },
    decorations: {
      showBotanicalAccents: false,
      showStars: true,
      gradientTop: '#060918',
      gradientMid: '#0F183B',
      gradientBottom: '#1B1948',
      heroStart: '#14234E',
      heroMid: '#18374E',
      heroEnd: '#261D52',
    },
  },
};

export function normalizeThemeId(preference: ThemePreference | string | null | undefined): ThemePreference {
  if (!preference) return 'pastel_dream';
  if (preference === 'system') return 'system';
  if (preference === 'mixed_pastel' || preference === 'lavender_peach' || preference === 'pastel_green') {
    return 'pastel_dream';
  }
  if (preference in THEMES) {
    return preference as ThemeId;
  }
  return 'pastel_dream';
}

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const Radii = {
  sm: 10,
  md: 14,
  lg: 20,
  xl: 26,
  pill: 999,
} as const;
