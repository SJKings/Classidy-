export const colors = {
  /** Brand blue: the logo, links and small accents. */
  blue: '#2563EB',
  blueDark: '#1D4ED8',
  blueSoft: '#EEF2FF',
  blueBorder: '#C7D2FE',
  /** Main actions are near-black, like the reference dashboard's "Create task". */
  primary: '#16181D',
  /** The "now" line and today marker. */
  accent: '#7C5CFC',
  accentSoft: '#F1EDFF',
  ink: '#16181D',
  text2: '#5B6170',
  text3: '#3A3F4B',
  muted: '#8B90A0',
  line: '#ECEDF2',
  field: '#E1E3E9',
  bg: '#F6F6F9',
  /** The page behind the floating app panel in a browser. */
  canvas: '#E9EAEF',
  stripe: '#FAFAFC',
  white: '#FFFFFF',
  red: '#E5484D',
  redSoft: '#FDEEEE',
  green: '#16A34A',
  greenSoft: '#EAF7EF',
  chip: '#F2F3F6',
  scrim: 'rgba(22,24,29,0.40)',
};

/** The soft blue, violet, pink and peach blend used on highlighted cards. */
export const GRADIENT = ['#5B7CFA', '#9C8CFB', '#E9A6D2', '#F7C38E'] as const;

/** Soft card shadow (a hairline elevation on Android). */
export const shadow = {
  shadowColor: '#16181D',
  shadowOpacity: 0.06,
  shadowRadius: 14,
  shadowOffset: { width: 0, height: 4 },
  elevation: 1,
} as const;

export const fonts = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extrabold: 'PlusJakartaSans_800ExtraBold',
};

export const ACTIVITY_COLORS = [
  { name: 'Blue', hex: '#2563EB' },
  { name: 'Red', hex: '#EF4444' },
  { name: 'Orange', hex: '#F59E0B' },
  { name: 'Green', hex: '#16A34A' },
  { name: 'Purple', hex: '#7C3AED' },
] as const;

export const REMINDERS: { label: string; minutes: number | null }[] = [
  { label: 'At start', minutes: 0 },
  { label: '5 min', minutes: 5 },
  { label: '15 min', minutes: 15 },
  { label: '30 min', minutes: 30 },
  { label: '1 hour', minutes: 60 },
  { label: 'None', minutes: null },
];

/** Where people reach the Classidy team, and the privacy policy (on the website). */
export const CONTACT_EMAIL = 'classidysystem@gmail.com';
export const PRIVACY_URL = 'https://classidy.site/privacy';
export const TERMS_URL = 'https://classidy.site/terms';
