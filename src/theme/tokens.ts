import { ThemeId } from '@/types';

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
  mixed_pastel: {
    id: 'mixed_pastel',
    name: 'Mixed Pastel',
    subtitle: 'Lavender, blush pink, peach & sky aqua',
    isDark: false,
    colors: {
      background: '#FCF8FF',
      backgroundSecondary: '#F6EFFB',
      surface: '#FFFFFF',
      surfaceElevated: '#FFF7FA',
      surfaceTint: '#F2EAFF',
      border: '#E5D5F5',
      borderSubtle: '#EFE6FA',
      text: '#281F38',
      textSecondary: '#5F5375',
      textMuted: '#8D81A3',
      primary: '#8B6CE0',
      primarySoft: '#ECE4FF',
      primaryText: '#FFFFFF',
      secondary: '#E87DA6',
      secondarySoft: '#FFE8F1',
      accent: '#F19B71',
      accentSoft: '#FFEFE5',
      success: '#4BA88D',
      successSoft: '#E2F7F0',
      warning: '#E29E4B',
      warningSoft: '#FFF2DF',
      danger: '#D86378',
      dangerSoft: '#FFE8ED',
      water: '#4EAEC9',
      waterSoft: '#E0F6FC',
      medicine: '#9274E2',
      medicineSoft: '#EFE9FF',
      food: '#EB8F62',
      foodSoft: '#FFEDE3',
      sleep: '#6E7FE0',
      sleepSoft: '#E8ECFF',
      cycle: '#DF6C98',
      cycleSoft: '#FFE6F0',
      movement: '#4EAD93',
      movementSoft: '#E2F7F1',
      tabBar: '#FFFFFF',
      tabActive: '#8B6CE0',
      tabInactive: '#9B90B0',
      shadow: 'rgba(110, 74, 168, 0.12)',
      glow: 'rgba(232, 125, 166, 0.25)',
      chartGrid: '#ECE2F8',
      sparkle: '#F6BE6A',
    },
    decorations: {
      showBotanicalAccents: true,
      showStars: false,
      gradientTop: '#FAF3FF',
      gradientMid: '#FFF1F6',
      gradientBottom: '#E6F9F7',
      heroStart: '#F2E7FF',
      heroMid: '#FFE9F2',
      heroEnd: '#E2F6FA',
    },
  },
  lavender_peach: {
    id: 'lavender_peach',
    name: 'Rose & Sunset',
    subtitle: 'Blush rose, apricot peach & soft lilac',
    isDark: false,
    colors: {
      background: '#FFF8F6',
      backgroundSecondary: '#FFF0EC',
      surface: '#FFFFFF',
      surfaceElevated: '#FFF6F8',
      surfaceTint: '#FFE8EE',
      border: '#F5D2DC',
      borderSubtle: '#FAE5EB',
      text: '#36212A',
      textSecondary: '#6F4E5B',
      textMuted: '#9E7E8B',
      primary: '#D96B90',
      primarySoft: '#FFE6EE',
      primaryText: '#FFFFFF',
      secondary: '#F0986C',
      secondarySoft: '#FFF0E6',
      accent: '#9E7DE0',
      accentSoft: '#F1EAFF',
      success: '#4CA484',
      successSoft: '#E2F6EE',
      warning: '#DF9543',
      warningSoft: '#FFF2DF',
      danger: '#D45B6B',
      dangerSoft: '#FFE8EB',
      water: '#4EAAC6',
      waterSoft: '#E1F5FA',
      medicine: '#9676DE',
      medicineSoft: '#EFEAFF',
      food: '#E68A55',
      foodSoft: '#FFEDE2',
      sleep: '#777BD9',
      sleepSoft: '#ECECFF',
      cycle: '#D8648B',
      cycleSoft: '#FFE4EE',
      movement: '#56A989',
      movementSoft: '#E4F7EE',
      tabBar: '#FFFFFF',
      tabActive: '#D96B90',
      tabInactive: '#A88995',
      shadow: 'rgba(176, 82, 114, 0.12)',
      glow: 'rgba(240, 152, 108, 0.26)',
      chartGrid: '#F7E2E8',
      sparkle: '#F4BC68',
    },
    decorations: {
      showBotanicalAccents: true,
      showStars: false,
      gradientTop: '#FFF6F2',
      gradientMid: '#FFEAF1',
      gradientBottom: '#F3EBFF',
      heroStart: '#FFE7EE',
      heroMid: '#FFF0E4',
      heroEnd: '#F2E9FF',
    },
  },
  pastel_green: {
    id: 'pastel_green',
    name: 'Pastel Green',
    subtitle: 'Soft mint, warm ivory & gentle sage',
    isDark: false,
    colors: {
      background: '#F7FAF5',
      backgroundSecondary: '#EFF6EC',
      surface: '#FFFFFF',
      surfaceElevated: '#F4FBF1',
      surfaceTint: '#E5F3E0',
      border: '#D5E7CE',
      borderSubtle: '#E6F1E2',
      text: '#1E2D24',
      textSecondary: '#4E6355',
      textMuted: '#7A8F81',
      primary: '#4E9A6E',
      primarySoft: '#DCEFE2',
      primaryText: '#FFFFFF',
      secondary: '#7BB892',
      secondarySoft: '#E8F6ED',
      accent: '#C6A15B',
      accentSoft: '#F8F1E1',
      success: '#3F8E61',
      successSoft: '#DDF2E5',
      warning: '#C98A3B',
      warningSoft: '#FBF0DF',
      danger: '#C75C5C',
      dangerSoft: '#FCEAEA',
      water: '#4396B5',
      waterSoft: '#DFF2F8',
      medicine: '#7B6EC6',
      medicineSoft: '#ECEAF9',
      food: '#D1824B',
      foodSoft: '#FBECE2',
      sleep: '#5E72B4',
      sleepSoft: '#E6EBF9',
      cycle: '#C46C89',
      cycleSoft: '#FAE9EF',
      movement: '#4A9C7D',
      movementSoft: '#DFF4EC',
      tabBar: '#FFFFFF',
      tabActive: '#3E875D',
      tabInactive: '#8AA092',
      shadow: 'rgba(30, 62, 42, 0.09)',
      glow: 'rgba(78, 154, 110, 0.22)',
      chartGrid: '#E4EFE0',
      sparkle: '#E8BE6B',
    },
    decorations: {
      showBotanicalAccents: false,
      showStars: false,
      gradientTop: '#FAFDF8',
      gradientMid: '#ECF7E9',
      gradientBottom: '#DCF0DD',
      heroStart: '#EEF9EC',
      heroMid: '#E3F4E7',
      heroEnd: '#F8F2E2',
    },
  },
  dark_aqua: {
    id: 'dark_aqua',
    name: 'Dark Aqua',
    subtitle: 'Deep aqua, rich forest & soft mint glow',
    isDark: true,
    colors: {
      background: '#0A1716',
      backgroundSecondary: '#0F2220',
      surface: '#132B28',
      surfaceElevated: '#183632',
      surfaceTint: '#1D413C',
      border: '#244F49',
      borderSubtle: '#1B3B37',
      text: '#E9F7F4',
      textSecondary: '#A8CFC7',
      textMuted: '#729B93',
      primary: '#56C8A8',
      primarySoft: '#193E38',
      primaryText: '#071B17',
      secondary: '#3FA493',
      secondarySoft: '#163531',
      accent: '#9AE6C7',
      accentSoft: '#1E3C35',
      success: '#62D4A5',
      successSoft: '#173C2F',
      warning: '#E5AF5B',
      warningSoft: '#3A2E1A',
      danger: '#E57C7C',
      dangerSoft: '#3C1E22',
      water: '#5CC3DF',
      waterSoft: '#153440',
      medicine: '#A49BF0',
      medicineSoft: '#252246',
      food: '#E7A26B',
      foodSoft: '#3A281A',
      sleep: '#8EA2E8',
      sleepSoft: '#1E2542',
      cycle: '#E48EAD',
      cycleSoft: '#3D202C',
      movement: '#5FD1AD',
      movementSoft: '#163A32',
      tabBar: '#0F2220',
      tabActive: '#66D6B6',
      tabInactive: '#668D85',
      shadow: 'rgba(0, 0, 0, 0.42)',
      glow: 'rgba(86, 200, 168, 0.28)',
      chartGrid: '#1F423D',
      sparkle: '#A8F5D8',
    },
    decorations: {
      showBotanicalAccents: false,
      showStars: false,
      gradientTop: '#061211',
      gradientMid: '#0D2624',
      gradientBottom: '#143D38',
      heroStart: '#12312D',
      heroMid: '#183F3A',
      heroEnd: '#193848',
    },
  },
  butterfly_garden: {
    id: 'butterfly_garden',
    name: 'Butterfly Garden',
    subtitle: 'Cream, rose blossom & sunlit sage',
    isDark: false,
    colors: {
      background: '#FAF8F2',
      backgroundSecondary: '#F2F5EC',
      surface: '#FFFDF8',
      surfaceElevated: '#F6FAF0',
      surfaceTint: '#E9F1DF',
      border: '#D9E3CA',
      borderSubtle: '#EAEFE0',
      text: '#253124',
      textSecondary: '#586855',
      textMuted: '#83917F',
      primary: '#5C9268',
      primarySoft: '#E2EFE4',
      primaryText: '#FFFFFF',
      secondary: '#D08C9E',
      secondarySoft: '#FBECEF',
      accent: '#E2A85C',
      accentSoft: '#FDF1DD',
      success: '#4D8E62',
      successSoft: '#E0F1E5',
      warning: '#CC9245',
      warningSoft: '#FBF1E1',
      danger: '#C96666',
      dangerSoft: '#FCEBEB',
      water: '#4E9BB0',
      waterSoft: '#E2F2F7',
      medicine: '#8778C4',
      medicineSoft: '#EFEBF9',
      food: '#D28B56',
      foodSoft: '#FBEFE5',
      sleep: '#6A7AB6',
      sleepSoft: '#EAEEF9',
      cycle: '#C9708D',
      cycleSoft: '#FAEAEF',
      movement: '#569D7E',
      movementSoft: '#E2F3EC',
      tabBar: '#FFFDF8',
      tabActive: '#50845C',
      tabInactive: '#8D9A89',
      shadow: 'rgba(46, 62, 42, 0.09)',
      glow: 'rgba(208, 140, 158, 0.24)',
      chartGrid: '#E6ECDC',
      sparkle: '#E2A3B2',
    },
    decorations: {
      showBotanicalAccents: true,
      showStars: false,
      gradientTop: '#FCF9F2',
      gradientMid: '#FBECEF',
      gradientBottom: '#E6F0DF',
      heroStart: '#FBF4EA',
      heroMid: '#FBEAEF',
      heroEnd: '#E5F2E4',
    },
  },
  galaxy: {
    id: 'galaxy',
    name: 'Cosmic Galaxy',
    subtitle: 'Midnight violet, aurora cyan & rose starlight',
    isDark: true,
    colors: {
      background: '#08091B',
      backgroundSecondary: '#111330',
      surface: '#161A3E',
      surfaceElevated: '#1D2250',
      surfaceTint: '#262B63',
      border: '#353C7A',
      borderSubtle: '#262C5E',
      text: '#F2F0FF',
      textSecondary: '#C2BCE8',
      textMuted: '#8882B8',
      primary: '#B388FF',
      primarySoft: '#2B2258',
      primaryText: '#11092B',
      secondary: '#57D7F2',
      secondarySoft: '#16354E',
      accent: '#F08BB4',
      accentSoft: '#3E203C',
      success: '#5EE0A8',
      successSoft: '#143934',
      warning: '#F0B665',
      warningSoft: '#392C1D',
      danger: '#EF7C8E',
      dangerSoft: '#3C1D2A',
      water: '#57C9F0',
      waterSoft: '#153348',
      medicine: '#B39BFF',
      medicineSoft: '#282356',
      food: '#F2A374',
      foodSoft: '#3D2722',
      sleep: '#8EA8FF',
      sleepSoft: '#1E284D',
      cycle: '#F08BB4',
      cycleSoft: '#3D2036',
      movement: '#56DDB7',
      movementSoft: '#153A3B',
      tabBar: '#0E1028',
      tabActive: '#B388FF',
      tabInactive: '#7A76A8',
      shadow: 'rgba(4, 3, 20, 0.5)',
      glow: 'rgba(179, 136, 255, 0.28)',
      chartGrid: '#2A2F63',
      sparkle: '#FFE4A3',
    },
    decorations: {
      showBotanicalAccents: false,
      showStars: true,
      gradientTop: '#070818',
      gradientMid: '#15153B',
      gradientBottom: '#23194A',
      heroStart: '#231B4E',
      heroMid: '#1C2454',
      heroEnd: '#2F1B44',
    },
  },
};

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
