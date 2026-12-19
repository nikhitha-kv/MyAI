import { LanguageCode } from '@/types';

type TranslationDictionary = {
  appTagline: string;
  greetings: {
    morning: string;
    afternoon: string;
    evening: string;
    night: string;
  };
  tabs: {
    home: string;
    chat: string;
    myday: string;
    profile: string;
    track: string;
    insights: string;
    calendar: string;
    settings: string;
  };
  quickActions: {
    water: string;
    medicine: string;
    food: string;
    tasks: string;
  };
  prompts: {
    waterQuestion: string;
    waterReminder: string;
    morningWake: string;
    medicineCheck: string;
    breakfastCheck: string;
    movementBreak: string;
    goodProgress: string;
    oneStep: string;
    takeItEasy: string;
    hydrationGoalDone: string;
  };
  actions: {
    save: string;
    cancel: string;
    delete: string;
    edit: string;
    add: string;
    done: string;
    snooze: string;
    skip: string;
    taken: string;
    awake: string;
    notNow: string;
    undo: string;
    skipForNow: string;
    continue: string;
    getStarted: string;
  };
  common: {
    estimateNotice: string;
    offlineNotice: string;
    emptyStateGentle: string;
    maintenanceMode: string;
    homemade: string;
    outsideFood: string;
  };
};

const en: TranslationDictionary = {
  appTagline: 'Your Life. Your Rhythm. Your Growth.',
  greetings: {
    morning: 'Good morning',
    afternoon: 'Good afternoon',
    evening: 'Good evening',
    night: 'Winding down',
  },
  tabs: {
    home: 'Home',
    chat: 'Chat',
    myday: 'My Day',
    profile: 'Profile',
    track: 'My Day',
    insights: 'Insights',
    calendar: 'Calendar',
    settings: 'Profile',
  },
  quickActions: {
    water: 'Water',
    medicine: 'Medicine',
    food: 'Food',
    tasks: 'Tasks',
  },
  prompts: {
    waterQuestion: 'Had some water yet?',
    waterReminder: 'Time for a refreshing sip of water.',
    morningWake: 'Good morning! Are you awake?',
    medicineCheck: 'Have you taken your scheduled medicine?',
    breakfastCheck: 'Had your breakfast yet?',
    movementBreak: 'Time for a small break! Care for a short walk?',
    goodProgress: "Today's progress looks good!",
    oneStep: 'One step at a time.',
    takeItEasy: "Take it easy. You can continue whenever you're ready.",
    hydrationGoalDone: 'Daily hydration target reached! Great balance today.',
  },
  actions: {
    save: 'Save',
    cancel: 'Cancel',
    delete: 'Delete',
    edit: 'Edit',
    add: 'Add',
    done: 'Done',
    snooze: 'Snooze',
    skip: 'Skip',
    taken: 'Taken',
    awake: "I'm awake",
    notNow: 'Not now',
    undo: 'Undo',
    skipForNow: 'Skip for now',
    continue: 'Continue',
    getStarted: 'Begin My Rhythm',
  },
  common: {
    estimateNotice: 'Values shown are helpful estimates, not exact lab measurements.',
    offlineNotice: '100% offline & private on your device.',
    emptyStateGentle: 'Nothing logged yet — start gently whenever you are ready.',
    maintenanceMode: 'Maintenance Mode',
    homemade: 'Homemade',
    outsideFood: 'Outside Food',
  },
};

const tanglish: TranslationDictionary = {
  appTagline: 'Your Life. Your Rhythm. Your Growth.',
  greetings: {
    morning: 'Good morning',
    afternoon: 'Good afternoon',
    evening: 'Good evening',
    night: 'Rest well',
  },
  tabs: {
    home: 'Home',
    chat: 'Chat',
    myday: 'My Day',
    profile: 'Profile',
    track: 'My Day',
    insights: 'Insights',
    calendar: 'Calendar',
    settings: 'Profile',
  },
  quickActions: {
    water: 'Water',
    medicine: 'Medicine',
    food: 'Food',
    tasks: 'Tasks',
  },
  prompts: {
    waterQuestion: 'Konjam water kudichacha?',
    waterReminder: 'Konjam thanni kudichutu varalama?',
    morningWake: 'Good morning! Ezhundhutiya?',
    medicineCheck: 'Medicine eduthutiya?',
    breakfastCheck: 'Breakfast saaptacha?',
    movementBreak: 'Time for a small break! Konjam nadandhutu varalama?',
    goodProgress: "Today's progress looks good!",
    oneStep: 'One step at a time.',
    takeItEasy: "Take it easy. You can continue whenever you're ready.",
    hydrationGoalDone: 'Daily water target mudinjiduchu! Super balance today.',
  },
  actions: {
    save: 'Save',
    cancel: 'Cancel',
    delete: 'Delete',
    edit: 'Edit',
    add: 'Add',
    done: 'Done',
    snooze: 'Snooze',
    skip: 'Skip',
    taken: 'Taken',
    awake: "I'm awake",
    notNow: 'Not now',
    undo: 'Undo',
    skipForNow: 'Skip for now',
    continue: 'Continue',
    getStarted: 'Begin My Rhythm',
  },
  common: {
    estimateNotice: 'Values ellam helpful estimates dhaan — exact lab values illa.',
    offlineNotice: '100% offline & private — unga phone la mattum dhaan store aagum.',
    emptyStateGentle: 'Innum log pannala — ready aana odane gentle-aa start pannalam.',
    maintenanceMode: 'Maintenance Mode',
    homemade: 'Veetu Saapadu',
    outsideFood: 'Outside Food',
  },
};

export const TRANSLATIONS: Record<LanguageCode, TranslationDictionary> = {
  en,
  tanglish,
};

export function getTranslations(language: LanguageCode): TranslationDictionary {
  return TRANSLATIONS[language] ?? TRANSLATIONS.tanglish;
}
