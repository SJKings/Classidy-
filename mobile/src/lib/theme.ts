export const colors = {
  blue: '#2563EB',
  blueDark: '#1D4ED8',
  blueSoft: '#EAF1FF',
  blueBorder: '#93B4F8',
  ink: '#0F172A',
  text2: '#475569',
  text3: '#334155',
  muted: '#64748B',
  line: '#E5E9F0',
  field: '#CBD5E1',
  bg: '#F6F8FC',
  white: '#FFFFFF',
  red: '#DC2626',
  redSoft: '#FDECEC',
  green: '#15803D',
  greenSoft: '#E8F7EE',
  chip: '#F1F5F9',
  scrim: 'rgba(15,23,42,0.45)',
};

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
