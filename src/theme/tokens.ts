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
    gradientBottom: string;
  };
}

export const THEMES: Record<ThemeId, AppTheme> = {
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
      shadow: 'rgba(30, 62, 42, 0.08)',
      glow: 'rgba(78, 154, 110, 0.18)',
      chartGrid: '#E4EFE0',
      sparkle: '#E8BE6B',
    },
    decorations: {
      showBotanicalAccents: false,
      showStars: false,
      gradientTop: '#FAFDF8',
      gradientBottom: '#E0F1DE',
    },
  },
  dark_aqua: {
    id: 'dark_aqua',
    name: 'Dark Aqua Green',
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
      shadow: 'rgba(0, 0, 0, 0.35)',
      glow: 'rgba(86, 200, 168, 0.22)',
      chartGrid: '#1F423D',
      sparkle: '#A8F5D8',
    },
    decorations: {
      showBotanicalAccents: false,
      showStars: false,
      gradientTop: '#071413',
      gradientBottom: '#133531',
    },
  },
  butterfly_garden: {
    id: 'butterfly_garden',
    name: 'Butterfly Garden',
    subtitle: 'Botanical greens, cream & delicate petals',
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
      secondary: '#8DB383',
      secondarySoft: '#EDF5E7',
      accent: '#D08C9E',
      accentSoft: '#FBECEF',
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
      shadow: 'rgba(46, 62, 42, 0.08)',
      glow: 'rgba(208, 140, 158, 0.18)',
      chartGrid: '#E6ECDC',
      sparkle: '#E2A3B2',
    },
    decorations: {
      showBotanicalAccents: true,
      showStars: false,
      gradientTop: '#FCF9F2',
      gradientBottom: '#E6F0DF',
    },
  },
  galaxy: {
    id: 'galaxy',
    name: 'Galaxy',
    subtitle: 'Midnight cosmos, aurora aqua & starlight',
    isDark: true,
    colors: {
      background: '#090D1D',
      backgroundSecondary: '#0F152D',
      surface: '#141D3A',
      surfaceElevated: '#1A2548',
      surfaceTint: '#1E2D55',
      border: '#283868',
      borderSubtle: '#1E2A4F',
      text: '#EEF3FF',
      textSecondary: '#B3C0E4',
      textMuted: '#7888B5',
      primary: '#49D2C4',
      primarySoft: '#153944',
      primaryText: '#071B22',
      secondary: '#5DE0A7',
      secondarySoft: '#153B38',
      accent: '#9E8CFF',
      accentSoft: '#27234B',
      success: '#5EE0A8',
      successSoft: '#143934',
      warning: '#F0B665',
      warningSoft: '#392C1D',
      danger: '#EF7C8E',
      dangerSoft: '#3C1D2A',
      water: '#57C9F0',
      waterSoft: '#153348',
      medicine: '#A99BFF',
      medicineSoft: '#25234B',
      food: '#F0A770',
      foodSoft: '#3B2820',
      sleep: '#8EA8FF',
      sleepSoft: '#1E284D',
      cycle: '#ED8EB7',
      cycleSoft: '#3D2036',
      movement: '#56DDB7',
      movementSoft: '#153A3B',
      tabBar: '#0D1329',
      tabActive: '#55DFD0',
      tabInactive: '#6D7CA8',
      shadow: 'rgba(2, 5, 18, 0.45)',
      glow: 'rgba(73, 210, 196, 0.25)',
      chartGrid: '#222F58',
      sparkle: '#C6F7FF',
    },
    decorations: {
      showBotanicalAccents: false,
      showStars: true,
      gradientTop: '#070B19',
      gradientBottom: '#152248',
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
