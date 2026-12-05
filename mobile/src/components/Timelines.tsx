import { Fragment, useEffect, useRef } from 'react';
import { ScrollView, View, type ScrollViewInstance } from 'react-native';
import { useNow } from '@/lib/hooks';
import { colors } from '@/lib/theme';
import { dayKey, hhmm, hhmmss, weekdayShort } from '@/lib/time';
import type { Activity, Member } from '@/lib/types';
import { ActivityCard } from './ActivityCard';
import { T } from './ui';

type Props = {
  activities: Activity[]; // the selected day's, sorted by start
  members: Map<string, Member>;
  now: Date;
  day: string; // selected day key
  onActivityLongPress?: (a: Activity) => void;
  /** Called with the red line's y position (list) once it is laid out, to scroll it into view. */
  onNowY?: (y: number) => void;
};

/** The red line in the list. Its clock ticks every second on its own, so the list itself doesn't re-render. */
function NowLine({ labelWidth, onY }: { labelWidth: number; onY?: (y: number) => void }) {
  const now = useNow(1000);
  return (
    <View
      onLayout={onY && ((e) => onY(e.nativeEvent.layout.y))}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginVertical: 2 }}
      accessibilityLabel={`Now, ${hhmm(now)}`}
    >
      <T w="bold" style={{ width: labelWidth, fontSize: 11, color: colors.accent, textAlign: 'right', fontVariant: ['tabular-nums'] }}>{hhmmss(now)}</T>
      <View style={{ width: 8, height: 8, borderRadius: 4, borderWidth: 2, borderColor: colors.accent, backgroundColor: colors.white }} />
      <View style={{ flex: 1, height: 1.5, backgroundColor: colors.accent }} />
    </View>
  );
}

/** Phone: one row per activity, time on the left, with a red line at the current time. */
export function ListTimeline({ activities, members, now, day, onActivityLongPress, onNowY }: Props) {
  const isToday = dayKey(now) === day;
  let nowIndex = isToday ? activities.findIndex((a) => Date.parse(a.startsAt) > now.getTime()) : -1;
  if (isToday && nowIndex === -1 && activities.length) nowIndex = activities.length; // after the last one
  return (
    <View style={{ gap: 10 }}>
      {activities.map((a, i) => (
        <Fragment key={a.id}>
          {i === nowIndex && <NowLine labelWidth={56} onY={onNowY} />}
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <T w="semibold" style={{ width: 56, paddingTop: 13, fontSize: 12, color: colors.muted, textAlign: 'right', fontVariant: ['tabular-nums'] }}>
              {dayKey(new Date(a.startsAt)) === day ? hhmm(new Date(a.startsAt)) : `${weekdayShort(new Date(a.startsAt))}\n${hhmm(new Date(a.startsAt))}`}
            </T>
            <ActivityCard
              activity={a}
              member={members.get(a.authorId)}
              live={isToday && Date.parse(a.startsAt) <= now.getTime() && Date.parse(a.endsAt) > now.getTime()}
              onLongPress={onActivityLongPress && (() => onActivityLongPress(a))}
            />
          </View>
        </Fragment>
      ))}
      {nowIndex === activities.length && activities.length > 0 && <NowLine labelWidth={56} onY={onNowY} />}
    </View>
  );
}

const hourOf = (d: Date) => d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600;

/** The red line on the hour grid. Ticks every second and slides across as time passes. */
function GanttNow({ startH, endH, col }: { startH: number; endH: number; col: number }) {
  const now = useNow(1000);
  const h = hourOf(now);
  if (h < startH || h > endH) return null;
  const x = (h - startH) * col;
  return (
    <>
      <View style={{ position: 'absolute', top: 40, bottom: 0, left: x, width: 1.5, backgroundColor: colors.accent, zIndex: 1 }} />
      <View
        accessibilityLabel={`Now, ${hhmm(now)}`}
        style={{ position: 'absolute', top: 9, left: x - 31, width: 64, alignItems: 'center', backgroundColor: colors.accent, borderRadius: 6, paddingVertical: 3, zIndex: 4 }}
      >
        <T w="bold" style={{ color: colors.white, fontSize: 11, fontVariant: ['tabular-nums'] }}>{hhmmss(now)}</T>
      </View>
    </>
  );
}

/** Tablet: hours across the top, activities as bars, packed into as few rows as fit. */
export function GanttTimeline({ activities, members, now, day, onActivityLongPress, minCol = 75, width }: Props & { minCol?: number; width: number }) {
  // Carried over from an earlier day: the bar starts at midnight.
  const starts = activities.map((a) => (dayKey(new Date(a.startsAt)) === day ? hourOf(new Date(a.startsAt)) : 0));
  const ends = activities.map((a) => (dayKey(new Date(a.endsAt)) === day ? hourOf(new Date(a.endsAt)) : 24));
  const startH = Math.max(0, Math.min(8, ...starts.map(Math.floor)));
  const endH = Math.min(24, Math.max(18, ...ends.map(Math.ceil)));
  const hours = endH - startH;
  // Stretch hour columns to fill the screen; scroll sideways when they can't fit.
  const col = Math.max(minCol, Math.floor((width - 48) / hours));

  // Bars are at least BAR_MIN wide so their titles read; pack rows by that drawn width,
  // putting each activity on the first row that is free where its bar begins.
  const BAR_MIN = 188;
  const drawnEnd = activities.map((_, i) => Math.max(ends[i]!, starts[i]! + (BAR_MIN + 8) / col));
  const rows: number[] = [];
  const rowOf = activities.map((_, i) => {
    let r = rows.findIndex((end) => end <= starts[i]! + 1e-6);
    if (r === -1) r = rows.push(0) - 1;
    rows[r] = drawnEnd[i]!;
    return r;
  });
  const rowH = 74;
  const top = 52;
  const height = top + Math.max(rows.length, 3) * rowH;
  const isToday = dayKey(now) === day;

  // Bring the red line into view when the day opens (about a third in from the left).
  // Only on open or day change, so it never fights someone scrolling by hand.
  const scroller = useRef<ScrollViewInstance>(null);
  const gridW = Math.max(hours * col, ...activities.map((_, i) => (starts[i]! - startH) * col + 3 + Math.max(BAR_MIN, (ends[i]! - starts[i]!) * col - 6)));
  const contentW = gridW + 48;
  useEffect(() => {
    if (!isToday || contentW <= width) return;
    const x = (hourOf(new Date()) - startH) * col + 24 - width / 3;
    const id = setTimeout(() => scroller.current?.scrollTo({ x: Math.max(0, Math.min(x, contentW - width)), animated: true }), 250);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [day, isToday, width]);

  return (
    <ScrollView ref={scroller} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 24 }}>
      <View style={{ width: gridW, height }}>
        {/* Every other hour is a faint stripe, like the weekend columns in the reference. */}
        {Array.from({ length: hours }, (_, k) => (
          <View key={`s${k}`} style={{ position: 'absolute', top: 40, bottom: 0, left: k * col, width: col, backgroundColor: k % 2 ? colors.stripe : 'transparent', borderLeftWidth: 1, borderColor: '#F0F1F4' }} />
        ))}
        <View style={{ height: 40, flexDirection: 'row', borderBottomWidth: 1, borderColor: colors.line }}>
          {Array.from({ length: hours }, (_, k) => (
            <View key={k} style={{ width: col, justifyContent: 'center', paddingLeft: 8 }}>
              <T w="semibold" style={{ fontSize: 12, color: colors.muted, fontVariant: ['tabular-nums'] }}>{String(startH + k).padStart(2, '0')}:00</T>
            </View>
          ))}
        </View>
        {isToday && <GanttNow startH={startH} endH={endH} col={col} />}
        {activities.map((a, i) => (
          <View
            key={a.id}
            style={{
              position: 'absolute',
              left: (starts[i] - startH) * col + 3,
              width: Math.max(BAR_MIN, (ends[i]! - starts[i]!) * col - 6),
              zIndex: 3,
              top: top + rowOf[i] * rowH,
              height: 62,
              flexDirection: 'row',
            }}
          >
            <ActivityCard
              compact
              activity={a}
              member={members.get(a.authorId)}
              live={isToday && Date.parse(a.startsAt) <= now.getTime() && Date.parse(a.endsAt) > now.getTime()}
              onLongPress={onActivityLongPress && (() => onActivityLongPress(a))}
            />
          </View>
        ))}
      </View>
    </ScrollView>
  );
}
