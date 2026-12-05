import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { colors, shadow } from '@/lib/theme';
import { dayKey, relativeStart } from '@/lib/time';
import type { JoinedProject, ProjectBundle } from '@/lib/types';
import { AvatarStack, Icon, Pill, statusFor, statusTone, T } from './ui';

const TILE = ['#5B7CFA', '#E15FA0', '#22A06B', '#8B5CF6', '#F59E0B', '#0EA5E9'];

export function ProjectCard({ joined, bundle, missing, now, index }: { joined: JoinedProject; bundle?: ProjectBundle; missing?: boolean; now: Date; index: number }) {
  const today = dayKey(now);
  const acts = bundle?.activities ?? [];
  const todays = acts.filter((a) => dayKey(new Date(a.startsAt)) === today);
  const done = todays.filter((a) => Date.parse(a.endsAt) <= now.getTime()).length;
  const next = acts.find((a) => Date.parse(a.startsAt) > now.getTime());
  const mono = joined.name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('') || 'C';
  const status = missing ? 'Removed' : bundle ? statusFor(bundle.project.startDate, bundle.project.endDate, today) : '…';
  const accent = TILE[index % TILE.length]!;
  const progress = todays.length ? done / todays.length : 0;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${joined.name}, ${status}`}
      onPress={() => router.push({ pathname: '/project/[code]', params: { code: joined.code } })}
      style={({ pressed }) => ({
        width: '100%',
        backgroundColor: colors.white,
        borderWidth: 1,
        borderColor: colors.line,
        borderRadius: 16,
        padding: 14,
        gap: 12,
        opacity: pressed ? 0.85 : 1,
        ...shadow,
      })}
    >
      {/* Title row: the name takes what is left and stays on one line. */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 40, height: 40, borderRadius: 11, backgroundColor: accent, alignItems: 'center', justifyContent: 'center' }}>
          <T w="extrabold" style={{ color: colors.white, fontSize: 14 }}>{mono}</T>
        </View>
        <View style={{ flex: 1, flexShrink: 1, minWidth: 0, gap: 2 }}>
          <T w="bold" numberOfLines={1} style={{ fontSize: 15 }}>{joined.name}</T>
          <T w="medium" numberOfLines={1} style={{ fontSize: 12, color: colors.muted }}>
            {bundle ? `${bundle.members.length} member${bundle.members.length === 1 ? '' : 's'} · ${todays.length} today` : missing ? 'This project no longer exists' : 'Loading…'}
          </T>
        </View>
        <View style={{ flexShrink: 0 }}>
          <Pill text={status} tone={missing ? 'grey' : statusTone(status)} />
        </View>
      </View>
      {bundle && (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.bg, borderRadius: 10, paddingVertical: 9, paddingHorizontal: 10 }}>
            <View style={{ width: 3, alignSelf: 'stretch', borderRadius: 2, backgroundColor: next ? accent : colors.field }} />
            <T w="semibold" numberOfLines={1} style={{ flex: 1, minWidth: 0, fontSize: 13, color: colors.text3 }}>
              {next ? next.title : 'Nothing coming up'}
            </T>
            {next && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                <Icon name="clock" size={12} color={colors.muted} />
                <T w="semibold" style={{ fontSize: 12, color: colors.text2 }}>{relativeStart(next.startsAt, now)}</T>
              </View>
            )}
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <AvatarStack people={bundle.members} size={24} />
            <View style={{ flex: 1 }} />
            {todays.length > 0 && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View style={{ width: 56, height: 4, borderRadius: 2, backgroundColor: colors.chip, overflow: 'hidden' }}>
                  <View style={{ width: `${Math.round(progress * 100)}%`, height: 4, backgroundColor: accent }} />
                </View>
                <T w="semibold" style={{ fontSize: 12, color: colors.muted }}>{done}/{todays.length} done</T>
              </View>
            )}
          </View>
        </>
      )}
    </Pressable>
  );
}
