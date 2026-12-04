import { Pressable, ScrollView, View } from 'react-native';
import { colors } from '@/lib/theme';
import { dayKey, weekdayShort } from '@/lib/time';
import { T } from './ui';

/** Horizontal day picker (M 14, T 15, …). Scrolls when a project runs longer than a week. */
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
  const cells = days.map((d) => {
    const key = dayKey(d);
    const on = key === selected;
    return (
      <Pressable
        key={key}
        accessibilityRole="button"
        accessibilityState={{ selected: on }}
        accessibilityLabel={d.toDateString()}
        onPress={() => onSelect(key)}
        style={{
          flex: fits ? 1 : undefined,
          width: fits ? undefined : wide ? 72 : 50,
          height: wide ? 60 : 54,
          borderRadius: 14,
          backgroundColor: on ? colors.blue : wide ? colors.bg : 'transparent',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 2,
        }}
      >
        <T w="semibold" style={{ fontSize: wide ? 12 : 11, color: on ? colors.white : colors.text3 }}>
          {wide ? weekdayShort(d) : weekdayShort(d)[0]}
        </T>
        <T w="extrabold" style={{ fontSize: wide ? 18 : 16, color: on ? colors.white : colors.text3 }}>{d.getDate()}</T>
      </Pressable>
    );
  });
  return (
    <View style={{ backgroundColor: colors.white, borderBottomWidth: 1, borderColor: colors.line }}>
      {fits ? (
        <View style={{ flexDirection: 'row', gap: wide ? 8 : 4, paddingVertical: 10, paddingHorizontal: wide ? 24 : 12 }}>{cells}</View>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: wide ? 8 : 4, paddingVertical: 10, paddingHorizontal: wide ? 24 : 12 }}>
          {cells}
        </ScrollView>
      )}
    </View>
  );
}
