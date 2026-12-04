import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BottomNav, SideNav } from '@/components/Nav';
import { ProjectCard } from '@/components/ProjectCard';
import { Icon, IconButton, LogoMark, T, type IconName } from '@/components/ui';
import { useClassidy } from '@/lib/classidy';
import { useLayout, useNow } from '@/lib/hooks';
import { colors, fonts } from '@/lib/theme';
import { longDate } from '@/lib/time';

function ActionCard({ title, sub, icon, primary, onPress }: { title: string; sub: string; icon: IconName; primary?: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({
        flex: 1,
        borderRadius: 18,
        padding: 16,
        gap: 14,
        backgroundColor: primary ? colors.blue : colors.white,
        borderWidth: primary ? 0 : 1,
        borderColor: colors.line,
        opacity: pressed ? 0.85 : 1,
      })}
    >
      <View style={{ width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: primary ? 'rgba(255,255,255,0.18)' : colors.blueSoft }}>
        <Icon name={icon} size={20} color={primary ? colors.white : colors.blue} />
      </View>
      <View style={{ gap: 2 }}>
        <T w="bold" style={{ fontSize: 15, color: primary ? colors.white : colors.ink }}>{title}</T>
        <T w="medium" style={{ fontSize: 12, color: primary ? '#DCE7FF' : colors.muted }}>{sub}</T>
      </View>
    </Pressable>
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
      contentContainerStyle={{ padding: layout.tablet ? 28 : 20, paddingTop: 12, gap: 18, maxWidth: 880, width: '100%', alignSelf: 'center' }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refreshAll} tintColor={colors.blue} />}
      keyboardShouldPersistTaps="handled"
    >
      <View style={{ gap: 4 }}>
        <T w="semibold" style={{ fontSize: 14, color: colors.muted }}>{longDate(now)}</T>
        <T w="extrabold" accessibilityRole="header" style={{ fontSize: 26, lineHeight: 32, letterSpacing: -0.5 }}>What are we timing today?</T>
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
          placeholderTextColor="#94A3B8"
          style={{ height: 48, borderRadius: 14, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white, paddingLeft: 42, paddingRight: 14, fontFamily: fonts.medium, fontSize: 14, color: colors.ink }}
        />
      </View>

      {lastError && (
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: colors.redSoft, padding: 12, borderRadius: 12 }}>
          <Icon name="wifi-off" size={16} color={colors.red} />
          <T w="semibold" style={{ flex: 1, fontSize: 13, color: '#991B1B' }}>{lastError}</T>
        </View>
      )}

      <T w="extrabold" accessibilityRole="header" style={{ fontSize: 17 }}>Your projects</T>

      {ready && joined.length === 0 ? (
        <View style={{ alignItems: 'center', padding: 32, gap: 8, borderRadius: 18, borderWidth: 1, borderColor: colors.line, borderStyle: 'dashed', backgroundColor: colors.white }}>
          <Icon name="calendar" size={28} color={colors.blue} />
          <T w="bold" style={{ fontSize: 16 }}>No projects yet</T>
          <T style={{ fontSize: 14, color: colors.text2, textAlign: 'center' }}>Start one and share its code, or join with a code someone sent you.</T>
        </View>
      ) : list.length === 0 && query ? (
        <T style={{ color: colors.muted, textAlign: 'center', padding: 24 }}>Nothing matches “{query}”.</T>
      ) : (
        <View style={{ gap: 12, flexDirection: layout.tablet ? 'row' : 'column', flexWrap: 'wrap' }}>
          {list.map((p, i) => (
            <View key={p.code} style={layout.tablet ? { width: '48.5%' } : undefined}>
              <ProjectCard joined={p} bundle={bundles[p.code]} missing={missing[p.code]} now={now} index={i} />
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );

  const header = (
    <View style={{ paddingHorizontal: layout.tablet ? 28 : 20, paddingTop: 12, paddingBottom: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      {layout.kind === 'tablet-landscape' ? <View /> : (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <LogoMark size={34} />
          <T w="extrabold" style={{ fontSize: 21, letterSpacing: -0.4 }}>Classidy</T>
        </View>
      )}
      <IconButton icon="bell" label={upcomingCount ? `Alerts, ${upcomingCount} within the hour` : 'Alerts'} badge={upcomingCount > 0} onPress={() => router.replace('/alerts')} />
    </View>
  );

  if (layout.kind === 'tablet-landscape') {
    return (
      <View style={{ flex: 1, flexDirection: 'row', backgroundColor: colors.bg }}>
        <SideNav badge={upcomingCount} />
        <SafeAreaView edges={['top', 'right']} style={{ flex: 1 }}>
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
