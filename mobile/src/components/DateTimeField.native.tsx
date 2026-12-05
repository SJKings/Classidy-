import DateTimePicker, { DateTimePickerAndroid, type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { Platform, Pressable, TextInput, View } from 'react-native';
import { colors, fonts } from '@/lib/theme';
import { hhmm, longDate } from '@/lib/time';
import { Icon, Label, T } from './ui';

/**
 * A date or time field. Android opens the system dialog, iOS shows the compact
 * native picker. (Browsers use DateTimeField.tsx.)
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
  const text = mode === 'date' ? longDate(value) : hhmm(value);
  const handle = (_e: DateTimePickerEvent, d?: Date) => d && onChange(d);

  const box = {
    height: 52,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.field,
    backgroundColor: colors.white,
    paddingHorizontal: 12,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
  };

  return (
    <View style={{ gap: 6, flex: 1, minWidth: 0 }}>
      <Label>{label}</Label>
      {Platform.OS === 'ios' ? (
        <View style={[box, { paddingHorizontal: 4 }]}>
          <DateTimePicker
            value={value}
            mode={mode}
            display="compact"
            onChange={handle}
            minimumDate={minimumDate}
            maximumDate={maximumDate}
            accentColor={colors.accent}
          />
        </View>
      ) : Platform.OS === 'android' ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${label}, ${text}`}
          onPress={() =>
            DateTimePickerAndroid.open({ value, mode, onChange: handle, is24Hour: true, minimumDate, maximumDate })
          }
          style={box}
        >
          <Icon name={mode === 'date' ? 'calendar' : 'clock'} size={16} color={colors.muted} />
          <T w="semibold" numberOfLines={1} style={{ fontSize: 14, flex: 1 }}>{text}</T>
        </Pressable>
      ) : (
        <TextInput
          accessibilityLabel={label}
          defaultValue={mode === 'date' ? value.toISOString().slice(0, 10) : hhmm(value)}
          placeholder={mode === 'date' ? 'YYYY-MM-DD' : 'HH:MM'}
          onEndEditing={(e) => {
            const v = e.nativeEvent.text.trim();
            const d = new Date(value);
            if (mode === 'date' && /^\d{4}-\d{2}-\d{2}$/.test(v)) {
              const [y, m, day] = v.split('-').map(Number);
              d.setFullYear(y, m - 1, day);
              onChange(d);
            } else if (mode === 'time' && /^\d{1,2}:\d{2}$/.test(v)) {
              const [h, mi] = v.split(':').map(Number);
              d.setHours(h, mi, 0, 0);
              onChange(d);
            }
          }}
          style={[box, { fontFamily: fonts.semibold, fontSize: 14, color: colors.ink }]}
        />
      )}
    </View>
  );
}
