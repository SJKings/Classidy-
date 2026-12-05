import { Platform, Pressable, View } from 'react-native';
import { colors, shadow } from '@/lib/theme';
import { durationLabel, reminderShort } from '@/lib/time';
import type { Activity, Member } from '@/lib/types';
import { Avatar, Chip, GradientFill, Icon, T } from './ui';

/**
 * One activity: a white card with a thin coloured bar inside its left edge.
 * The one happening right now (`live`) is drawn in the highlight blend.
 */
export function ActivityCard({
  activity: a,
  member,
  compact,
  live,
  onLongPress,
}: {
  activity: Activity;
  member?: Member;
  compact?: boolean;
  live?: boolean;
  onLongPress?: () => void;
}) {
  const r = reminderShort(a.remindMinutes);
  const fg = live ? colors.white : colors.ink;
  const sub = live ? 'rgba(255,255,255,0.88)' : colors.text2;
  return (
    <Pressable
      // In a browser a click opens the options; there is no long press with a mouse.
      onPress={Platform.OS === 'web' ? onLongPress : undefined}
      onLongPress={onLongPress}
      accessibilityRole={onLongPress ? 'button' : undefined}
      accessibilityLabel={live ? `${a.title}, happening now` : undefined}
      accessibilityHint={onLongPress ? (Platform.OS === 'web' ? 'Click for options' : 'Long press for options') : undefined}
      style={{
        flex: 1,
        minWidth: 0,
        backgroundColor: live ? '#8E8BFA' : colors.white,
        borderWidth: live ? 0 : 1,
        borderColor: colors.line,
        borderRadius: 12,
        flexDirection: 'row',
        alignItems: 'center',
        overflow: 'hidden',
        height: compact ? 62 : undefined,
        paddingLeft: compact ? 8 : 10,
        ...shadow,
      }}
    >
      {live && <GradientFill id={`live-${a.id}`} />}
      <View style={{ width: 3, borderRadius: 2, alignSelf: 'stretch', marginVertical: compact ? 10 : 12, backgroundColor: live ? 'rgba(255,255,255,0.85)' : a.color }} />
      <View style={{ flex: 1, minWidth: 0, paddingVertical: compact ? 8 : 11, paddingLeft: compact ? 9 : 11, paddingRight: 4, gap: compact ? 6 : 7 }}>
        <T w="bold" numberOfLines={1} style={{ fontSize: compact ? 13 : 14, color: fg }}>{a.title}</T>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: compact ? 6 : 8 }}>
          <Avatar name={a.authorName} color={member?.color ?? colors.muted} size={compact ? 18 : 20} ring={false} />
          <T w="medium" numberOfLines={1} style={{ flex: 1, minWidth: 0, fontSize: compact ? 11 : 12, color: sub }}>
            {live ? 'Now · ' : ''}{a.authorName}
          </T>
          {!compact && !live && <Chip icon="clock" text={durationLabel(a.startsAt, a.endsAt)} />}
          {r && !live && <Chip icon="bell" text={r} tone="blue" small={compact} />}
        </View>
      </View>
      {onLongPress && (
        <View style={{ paddingHorizontal: compact ? 6 : 10, alignSelf: 'stretch', justifyContent: 'center' }}>
          <Icon name="more-vertical" size={15} color={live ? colors.white : colors.muted} />
        </View>
      )}
    </Pressable>
  );
}
