import { Platform, Pressable, View } from 'react-native';
import { colors } from '@/lib/theme';
import { durationLabel, reminderShort } from '@/lib/time';
import type { Activity, Member } from '@/lib/types';
import { Avatar, Chip, T } from './ui';

export function ActivityCard({
  activity: a,
  member,
  compact,
  onLongPress,
}: {
  activity: Activity;
  member?: Member;
  compact?: boolean;
  onLongPress?: () => void;
}) {
  const r = reminderShort(a.remindMinutes);
  return (
    <Pressable
      // In a browser a click opens the options; there is no long press with a mouse.
      onPress={Platform.OS === 'web' ? onLongPress : undefined}
      onLongPress={onLongPress}
      accessibilityRole={onLongPress ? 'button' : undefined}
      accessibilityHint={onLongPress ? (Platform.OS === 'web' ? 'Click for options' : 'Long press for options') : undefined}
      style={{
        flex: 1,
        minWidth: 0,
        backgroundColor: colors.white,
        borderWidth: 1,
        borderColor: colors.line,
        borderRadius: compact ? 10 : 12,
        flexDirection: 'row',
        overflow: 'hidden',
        height: compact ? 62 : undefined,
      }}
    >
      <View style={{ width: 4, backgroundColor: a.color }} />
      <View style={{ flex: 1, minWidth: 0, paddingVertical: compact ? 8 : 10, paddingHorizontal: compact ? 10 : 12, gap: compact ? 7 : 8 }}>
        <T w="bold" numberOfLines={1} style={{ fontSize: compact ? 13 : 14 }}>{a.title}</T>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: compact ? 6 : 8 }}>
          <Avatar name={a.authorName} color={member?.color ?? colors.muted} size={compact ? 20 : 22} ring={false} />
          <T w="semibold" numberOfLines={1} style={{ flex: 1, minWidth: 0, fontSize: compact ? 11 : 12, color: colors.text2 }}>
            {a.authorName}
          </T>
          {!compact && <Chip icon="clock" text={durationLabel(a.startsAt, a.endsAt)} />}
          {r && <Chip icon="bell" text={r} tone="blue" small={compact} />}
        </View>
      </View>
    </Pressable>
  );
}
