import { Fragment } from 'react';
import { ScrollView, View } from 'react-native';
import { colors } from '@/lib/theme';
import { dayKey, hhmm } from '@/lib/time';
import type { Activity, Member } from '@/lib/types';
import { ActivityCard } from './ActivityCard';
import { T } from './ui';

type Props = {
  activities: Activity[]; // the selected day's, sorted by start
  members: Map<string, Member>;
  now: Date;
  day: string; // selected day key
  onActivityLongPress?: (a: Activity) => void;
};

function NowLine({ now, labelWidth }: { now: Date; labelWidth: number }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginVertical: 2 }} accessibilityLabel={`Now, ${hhmm(now)}`}>
      <T w="extrabold" style={{ width: labelWidth, fontSize: 11, color: colors.red, textAlign: 'right' }}>{hhmm(now)}</T>
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.red }} />
      <View style={{ flex: 1, height: 2, backgroundColor: colors.red }} />
    </View>
  );
}

/** Phone: one row per activity, time on the left, with a red line at the current time. */
export function ListTimeline({ activities, members, now, day, onActivityLongPress }: Props) {
  const isToday = dayKey(now) === day;
  let nowIndex = isToday ? activities.findIndex((a) => Date.parse(a.startsAt) > now.getTime()) : -1;
  if (isToday && nowIndex === -1 && activities.length) nowIndex = activities.length; // after the last one
  return (
    <View style={{ gap: 10 }}>
      {activities.map((a, i) => (
        <Fragment key={a.id}>
          {i === nowIndex && <NowLine now={now} labelWidth={44} />}
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <T w="bold" style={{ width: 44, paddingTop: 12, fontSize: 12, color: colors.muted, textAlign: 'right' }}>
              {hhmm(new Date(a.startsAt))}
            </T>
            <ActivityCard activity={a} member={members.get(a.authorId)} onLongPress={onActivityLongPress && (() => onActivityLongPress(a))} />
          </View>
        </Fragment>
      ))}
      {nowIndex === activities.length && activities.length > 0 && <NowLine now={now} labelWidth={44} />}
    </View>
  );
}

const hourOf = (d: Date) => d.getHours() + d.getMinutes() / 60;

/** Tablet: hours across the top, activities as bars, packed into as few rows as fit. */
export function GanttTimeline({ activities, members, now, day, onActivityLongPress, minCol = 75, width }: Props & { minCol?: number; width: number }) {
  const starts = activities.map((a) => hourOf(new Date(a.startsAt)));
  const ends = activities.map((a) => (dayKey(new Date(a.endsAt)) === day ? hourOf(new Date(a.endsAt)) : 24));
  const startH = Math.max(0, Math.min(8, ...starts.map(Math.floor)));
  const endH = Math.min(24, Math.max(18, ...ends.map(Math.ceil)));
  const hours = endH - startH;
  // Stretch hour columns to fill the screen; scroll sideways when they can't fit.
  const col = Math.max(minCol, Math.floor((width - 48) / hours));

  // Greedy row packing: put each activity on the first row that is free by its start.
  const rows: number[] = [];
  const rowOf = activities.map((_, i) => {
    let r = rows.findIndex((end) => end <= starts[i] + 1e-6);
    if (r === -1) r = rows.push(0) - 1;
    rows[r] = ends[i];
    return r;
  });
  const rowH = 74;
  const top = 52;
  const height = top + Math.max(rows.length, 3) * rowH;
  const isToday = dayKey(now) === day;
  const nowH = hourOf(now);

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 24 }}>
      <View style={{ width: hours * col, height }}>
        <View style={{ height: 40, flexDirection: 'row', borderBottomWidth: 1, borderColor: colors.line }}>
          {Array.from({ length: hours }, (_, k) => (
            <View key={k} style={{ width: col, justifyContent: 'center', paddingLeft: 6 }}>
              <T w="bold" style={{ fontSize: 12, color: colors.muted }}>{String(startH + k).padStart(2, '0')}:00</T>
            </View>
          ))}
        </View>
        {Array.from({ length: hours }, (_, k) => (
          <View key={k} style={{ position: 'absolute', top: 40, bottom: 0, left: k * col, borderLeftWidth: 1, borderStyle: 'dashed', borderColor: '#E2E8F0' }} />
        ))}
        {isToday && nowH >= startH && nowH <= endH && (
          <>
            <View style={{ position: 'absolute', top: 40, bottom: 0, left: (nowH - startH) * col, width: 2, backgroundColor: colors.red }} />
            <View style={{ position: 'absolute', top: 9, left: (nowH - startH) * col - 22, backgroundColor: colors.red, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 3 }}>
              <T w="extrabold" style={{ color: colors.white, fontSize: 11 }}>{hhmm(now)}</T>
            </View>
          </>
        )}
        {activities.map((a, i) => (
          <View
            key={a.id}
            style={{
              position: 'absolute',
              left: (starts[i] - startH) * col + 3,
              width: Math.max(96, (ends[i] - starts[i]) * col - 6),
              top: top + rowOf[i] * rowH,
              height: 62,
              flexDirection: 'row',
            }}
          >
            <ActivityCard compact activity={a} member={members.get(a.authorId)} onLongPress={onActivityLongPress && (() => onActivityLongPress(a))} />
          </View>
        ))}
      </View>
    </ScrollView>
  );
}
