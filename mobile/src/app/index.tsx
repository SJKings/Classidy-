import { router } from 'expo-router';
import { useMemo, useState, type ReactNode } from 'react';
import { Pressable, RefreshControl, ScrollView, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BottomNav, SideNav } from '@/components/Nav';
import { ProjectCard } from '@/components/ProjectCard';
import { GradientFill, Icon, IconButton, LogoMark, T, type IconName } from '@/components/ui';
import { useClassidy } from '@/lib/classidy';
import { useLayout, useNow } from '@/lib/hooks';
import { colors, fonts, shadow } from '@/lib/theme';
import { longDate } from '@/lib/time';

function ActionCard({ title, sub, icon, primary, onPress }: { title: string; sub: string; icon: IconName; primary?: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({
        flex: 1,
        minWidth: 0,
        borderRadius: 16,
        padding: 14,
        gap: 18,
        overflow: 'hidden',
        backgroundColor: primary ? GRADIENT_BASE : colors.white,
        borderWidth: primary ? 0 : 1,
        borderColor: colors.line,
        opacity: pressed ? 0.88 : 1,
        ...shadow,
      })}
    >
      {primary && <GradientFill id="start-card" />}
      <View style={{ width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: primary ? 'rgba(255,255,255,0.28)' : colors.chip }}>
        <Icon name={icon} size={18} color={primary ? colors.white : colors.ink} />
      </View>
      <View style={{ gap: 2 }}>
        <T w="bold" numberOfLines={1} style={{ fontSize: 15, color: primary ? colors.white : colors.ink }}>{title}</T>
        <T w="medium" numberOfLines={2} style={{ fontSize: 12, color: primary ? 'rgba(255,255,255,0.9)' : colors.muted }}>{sub}</T>
      </View>
    </Pressable>
  );
}

const GRADIENT_BASE = '#7F86FA';

/** Lays cards out in rows of `cols` without percentage widths or wrapping, so they never overlap. */
function Grid({ cols, gap, children }: { cols: number; gap: number; children: ReactNode[] }) {
  if (cols <= 1) return <View style={{ gap }}>{children}</View>;
  const rows: ReactNode[][] = [];
  children.forEach((c, i) => (i % cols === 0 ? rows.push([c]) : rows[rows.length - 1]!.push(c)));
  return (
    <View style={{ gap }}>
      {rows.map((r, i) => (
        <View key={i} style={{ flexDirection: 'row', gap, alignItems: 'stretch' }}>
          {r.map((c, j) => (
            <View key={j} style={{ flex: 1, minWidth: 0 }}>{c}</View>
          ))}
          {Array.from({ length: cols - r.length }, (_, k) => <View key={`pad${k}`} style={{ flex: 1 }} />)}
        </View>
      ))}
    </View>
  );
}

export default function Home() {
  const { joined, bundles, missing, refreshing, refreshAll, lastError, ready } = useClassidy();
  const now = useNow();
  const layout = useLayout();
  const [query, setQuery] = useState('');

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return joined;
    return joined.filter((p) => {
      const b = bundles[p.code];
      return p.name.toLowerCase().includes(q) || b?.activities.some((a) => a.title.toLowerCase().includes(q));
    });
  }, [joined, bundles, query]);

  const upcomingCount = joined.reduce(
    (n, p) => n + (bundles[p.code]?.activities.filter((a) => Date.parse(a.startsAt) > now.getTime() && Date.parse(a.startsAt) - now.getTime() < 3600_000).length ?? 0),
    0,
  );

  const content = (
    <ScrollView
      contentContainerStyle={{ padding: layout.tablet ? 28 : 18, paddingTop: 12, gap: 16, maxWidth: 880, width: '100%', alignSelf: 'center' }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refreshAll} tintColor={colors.accent} />}
      keyboardShouldPersistTaps="handled"
    >
      <View style={{ gap: 4 }}>
        <T w="semibold" style={{ fontSize: 13, color: colors.muted }}>{longDate(now)}</T>
        <T w="extrabold" accessibilityRole="header" style={{ fontSize: 24, lineHeight: 30, letterSpacing: -0.6 }}>What are we timing today?</T>
        <T style={{ fontSize: 13, lineHeight: 19, color: colors.text2 }}>Shared timelines for your projects, with a reminder for everyone when it&apos;s time.</T>
      </View>

      <View style={{ flexDirection: 'row', gap: 12 }}>
        <ActionCard primary title="Start a project" sub="Invite anyone with a code" icon="plus" onPress={() => router.push('/new')} />
        <ActionCard title="Join with code" sub="Enter a shared code" icon="link" onPress={() => router.push('/join')} />
      </View>

      <View style={{ justifyContent: 'center' }}>
        <Icon name="search" size={18} color={colors.muted} style={{ position: 'absolute', left: 14, zIndex: 1 }} />
        <TextInput
          accessibilityLabel="Search projects and activities"
          value={query}
          onChangeText={setQuery}
          placeholder="Search projects or activities"
          placeholderTextColor="#A4A8B5"
          style={{ height: 44, borderRadius: 12, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white, paddingLeft: 40, paddingRight: 14, fontFamily: fonts.medium, fontSize: 14, color: colors.ink }}
        />
      </View>

      {lastError && (
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: colors.redSoft, padding: 12, borderRadius: 12 }}>
          <Icon name="wifi-off" size={16} color={colors.red} />
          <T w="semibold" style={{ flex: 1, fontSize: 13, color: '#991B1B' }}>{lastError}</T>
        </View>
      )}

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 }}>
        <T w="extrabold" accessibilityRole="header" style={{ fontSize: 16 }}>Your projects</T>
        {joined.length > 0 && (
          <View style={{ backgroundColor: colors.chip, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 1 }}>
            <T w="bold" style={{ fontSize: 11, color: colors.text2 }}>{joined.length}</T>
          </View>
        )}
      </View>

      {ready && joined.length === 0 ? (
        <View style={{ alignItems: 'center', padding: 32, gap: 8, borderRadius: 16, borderWidth: 1, borderColor: colors.field, borderStyle: 'dashed', backgroundColor: colors.white }}>
          <Icon name="calendar" size={26} color={colors.accent} />
          <T w="bold" style={{ fontSize: 16 }}>No projects yet</T>
          <T style={{ fontSize: 14, color: colors.text2, textAlign: 'center' }}>Start one and share its code, or join with a code someone sent you.</T>
        </View>
      ) : list.length === 0 && query ? (
        <T style={{ color: colors.muted, textAlign: 'center', padding: 24 }}>Nothing matches “{query}”.</T>
      ) : (
        <Grid cols={layout.tablet ? 2 : 1} gap={12}>
          {list.map((p, i) => (
            <ProjectCard key={p.code} joined={p} bundle={bundles[p.code]} missing={missing[p.code]} now={now} index={i} />
          ))}
        </Grid>
      )}
    </ScrollView>
  );

  const header = (
    <View style={{ paddingHorizontal: layout.tablet ? 28 : 18, paddingTop: 10, paddingBottom: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: layout.kind === 'tablet-landscape' ? 1 : 0, borderColor: colors.line, backgroundColor: layout.kind === 'tablet-landscape' ? colors.white : 'transparent' }}>
      {layout.kind === 'tablet-landscape' ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Icon name="grid" size={14} color={colors.muted} />
          <T w="semibold" style={{ fontSize: 13, color: colors.muted }}>Overview</T>
          <Icon name="chevron-right" size={14} color={colors.field} />
          <T w="semibold" style={{ fontSize: 13 }}>Projects</T>
        </View>
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <LogoMark size={32} />
          <T w="extrabold" style={{ fontSize: 20, letterSpacing: -0.5 }}>Classidy</T>
        </View>
      )}
      <IconButton icon="bell" label={upcomingCount ? `Alerts, ${upcomingCount} within the hour` : 'Alerts'} badge={upcomingCount > 0} onPress={() => router.replace('/alerts')} />
    </View>
  );

  if (layout.kind === 'tablet-landscape') {
    return (
      <View style={{ flex: 1, flexDirection: 'row', backgroundColor: colors.bg }}>
        <SideNav badge={upcomingCount} />
        <SafeAreaView edges={['top', 'right']} style={{ flex: 1, backgroundColor: colors.bg }}>
          {header}
          {content}
        </SafeAreaView>
      </View>
    );
  }
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: colors.bg }}>
      {header}
      <View style={{ flex: 1 }}>{content}</View>
      <BottomNav />
    </SafeAreaView>
  );
}
