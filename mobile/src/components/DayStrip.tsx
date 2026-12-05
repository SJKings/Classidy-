import { Pressable, ScrollView, View } from 'react-native';
import { colors } from '@/lib/theme';
import { dayKey, weekdayShort } from '@/lib/time';
import { T } from './ui';

/**
 * Horizontal day picker, read like the reference's column headers ("M 23  T 24").
 * The picked day is a dark pill; today is marked in violet. Scrolls past a week.
 */
export function DayStrip({
  days,
  selected,
  onSelect,
  wide,
}: {
  days: Date[];
  selected: string;
  onSelect: (key: string) => void;
  wide?: boolean;
}) {
  const fits = days.length <= 7;
  const today = dayKey(new Date());
  const cells = days.map((d) => {
    const key = dayKey(d);
    const on = key === selected;
    const isToday = key === today;
    const weekend = d.getDay() === 0 || d.getDay() === 6;
    const fg = on ? colors.white : isToday ? colors.accent : weekend ? colors.muted : colors.text3;
    return (
      <Pressable
        key={key}
        accessibilityRole="button"
        accessibilityState={{ selected: on }}
        accessibilityLabel={`${d.toDateString()}${isToday ? ', today' : ''}`}
        onPress={() => onSelect(key)}
        style={{
          flex: fits ? 1 : undefined,
          width: fits ? undefined : wide ? 76 : 48,
          height: wide ? 40 : 52,
          borderRadius: 10,
          backgroundColor: on ? colors.primary : 'transparent',
          flexDirection: wide ? 'row' : 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: wide ? 6 : 2,
        }}
      >
        <T w="semibold" style={{ fontSize: 12, color: on ? 'rgba(255,255,255,0.75)' : colors.muted }}>
          {wide ? weekdayShort(d) : weekdayShort(d)[0]}
        </T>
        <T w="bold" style={{ fontSize: wide ? 14 : 15, color: fg }}>{d.getDate()}</T>
        {isToday && !on && <View style={{ position: 'absolute', bottom: wide ? 2 : 4, width: 14, height: 2, borderRadius: 1, backgroundColor: colors.accent }} />}
      </Pressable>
    );
  });
  return (
    <View style={{ backgroundColor: colors.white, borderBottomWidth: 1, borderColor: colors.line }}>
      {fits ? (
        <View style={{ flexDirection: 'row', gap: wide ? 6 : 4, paddingVertical: 8, paddingHorizontal: wide ? 24 : 12 }}>{cells}</View>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: wide ? 6 : 4, paddingVertical: 8, paddingHorizontal: wide ? 24 : 12 }}>
          {cells}
        </ScrollView>
      )}
    </View>
  );
}
