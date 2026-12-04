import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { colors } from '@/lib/theme';
import { dayKey, relativeStart } from '@/lib/time';
import type { JoinedProject, ProjectBundle } from '@/lib/types';
import { AvatarStack, Icon, Pill, statusFor, T } from './ui';

const TILE = ['#2563EB', '#DB2777', '#16A34A', '#7C3AED', '#F59E0B', '#0EA5E9'];

export function ProjectCard({ joined, bundle, missing, now, index }: { joined: JoinedProject; bundle?: ProjectBundle; missing?: boolean; now: Date; index: number }) {
  const today = dayKey(now);
  const acts = bundle?.activities ?? [];
  const todays = acts.filter((a) => dayKey(new Date(a.startsAt)) === today);
  const done = todays.filter((a) => Date.parse(a.endsAt) <= now.getTime()).length;
  const next = acts.find((a) => Date.parse(a.startsAt) > now.getTime());
  const mono = joined.name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('') || 'C';
  const status = missing ? 'Removed' : bundle ? statusFor(bundle.project.startDate, bundle.project.endDate, today) : '…';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${joined.name}, ${status}`}
      onPress={() => router.push({ pathname: '/project/[code]', params: { code: joined.code } })}
      style={({ pressed }) => ({ backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: 18, padding: 14, gap: 12, opacity: pressed ? 0.85 : 1 })}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 42, height: 42, borderRadius: 12, backgroundColor: TILE[index % TILE.length], alignItems: 'center', justifyContent: 'center' }}>
          <T w="extrabold" style={{ color: colors.white, fontSize: 15 }}>{mono}</T>
        </View>
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <T w="bold" numberOfLines={1} style={{ fontSize: 15 }}>{joined.name}</T>
          <T w="medium" style={{ fontSize: 12, color: colors.muted }}>
            {bundle ? `${bundle.members.length} member${bundle.members.length === 1 ? '' : 's'} · ${todays.length} today` : missing ? 'This project no longer exists' : 'Loading…'}
          </T>
        </View>
        <Pill text={status} tone={missing ? 'grey' : 'green'} />
      </View>
      {bundle && (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.bg, borderRadius: 12, paddingVertical: 10, paddingHorizontal: 12 }}>
            <Icon name="bell" size={16} color={colors.blue} />
            <T w="semibold" numberOfLines={1} style={{ flex: 1, minWidth: 0, fontSize: 13, color: colors.text3 }}>
              {next ? `Next: ${next.title}` : 'Nothing coming up'}
            </T>
            {next && <T w="bold" style={{ fontSize: 12, color: colors.blueDark }}>{relativeStart(next.startsAt, now)}</T>}
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <AvatarStack people={bundle.members} size={26} />
            <T w="semibold" style={{ fontSize: 12, color: colors.muted }}>
              {todays.length ? `${done} of ${todays.length} done today` : ''}
            </T>
          </View>
        </>
      )}
    </Pressable>
  );
}
