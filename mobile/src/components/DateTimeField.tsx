import { createElement } from 'react';
import { View } from 'react-native';
import { colors, fonts } from '@/lib/theme';
import { Label } from './ui';

/**
 * Web version of the date/time field: the browser's own date and time inputs.
 * (Phones and tablets use DateTimeField.native.tsx.)
 */
export function DateTimeField({
  label,
  mode,
  value,
  onChange,
  minimumDate,
  maximumDate,
}: {
  label: string;
  mode: 'date' | 'time';
  value: Date;
  onChange: (d: Date) => void;
  minimumDate?: Date;
  maximumDate?: Date;
}) {
  const pad = (n: number) => String(n).padStart(2, '0');
  const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const current = mode === 'date' ? ymd(value) : `${pad(value.getHours())}:${pad(value.getMinutes())}`;

  return (
    <View style={{ gap: 6, flex: 1, minWidth: 0 }}>
      <Label>{label}</Label>
      {createElement('input', {
        type: mode,
        'aria-label': label,
        value: current,
        min: mode === 'date' && minimumDate ? ymd(minimumDate) : undefined,
        max: mode === 'date' && maximumDate ? ymd(maximumDate) : undefined,
        step: mode === 'time' ? 300 : undefined,
        onChange: (e: { target: { value: string } }) => {
          const v = e.target.value;
          const d = new Date(value);
          if (mode === 'date' && /^\d{4}-\d{2}-\d{2}$/.test(v)) {
            const [y, m, day] = v.split('-').map(Number);
            d.setFullYear(y, m - 1, day);
            onChange(d);
          } else if (mode === 'time' && /^\d{1,2}:\d{2}/.test(v)) {
            const [h, mi] = v.split(':').map(Number);
            d.setHours(h, mi, 0, 0);
            onChange(d);
          }
        },
        style: {
          height: 52,
          boxSizing: 'border-box',
          width: '100%',
          borderRadius: 14,
          border: `1px solid ${colors.field}`,
          backgroundColor: colors.white,
          padding: '0 12px',
          fontFamily: fonts.semibold,
          fontSize: 15,
          color: colors.ink,
          accentColor: colors.accent,
          outline: 'none',
        },
      })}
    </View>
  );
}
