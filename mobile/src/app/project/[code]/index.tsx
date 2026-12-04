import * as Clipboard from 'expo-clipboard';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, RefreshControl, ScrollView, Share, View, type ScrollViewInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DayStrip } from '@/components/DayStrip';
import { SideNav } from '@/components/Nav';
import { GanttTimeline, ListTimeline } from '@/components/Timelines';
import { Avatar, AvatarStack, Button, Icon, IconButton, Pill, statusFor, T } from '@/components/ui';
import { API_URL, formatCode, normaliseCode } from '@/lib/api';
import { useClassidy } from '@/lib/classidy';
import { useLayout, useNow } from '@/lib/hooks';
import { useLiveProject } from '@/lib/live';
import { colors } from '@/lib/theme';
import { dayKey, hhmm, projectDays, relativeStart } from '@/lib/time';
import type { Activity } from '@/lib/types';

type Tab = 'timeline' | 'members';

export default function ProjectScreen() {
  const params = useLocalSearchParams<{ code: string; created?: string }>();
  const code = normaliseCode(params.code ?? '');
  const { ready, bundles, memberIdFor, refresh, refreshing, leaveProject, deleteActivity, missing, newSignInCode } = useClassidy();
  const layout = useLayout();
  const now = useNow();
  const bundle = bundles[code];
  const myId = memberIdFor(code);
  const [tab, setTab] = useState<Tab>('timeline');
  const [picked, setPicked] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [showShare, setShowShare] = useState(params.created === '1');

  useEffect(() => {
    if (myId) void refresh(code);
  }, [code, myId, refresh]);

  // Live: others' changes show up here within about a second.
  const refreshThis = useCallback(() => refresh(code), [code, refresh]);
  useLiveProject(myId ? code : null, refreshThis);

  // Phone list: scroll the red "now" line into view when today opens.
  const scroller = useRef<ScrollViewInstance>(null);
  const listTop = useRef(0);
  const scrolledFor = useRef<string | null>(null);

  const days = useMemo(() => (bundle ? projectDays(bundle.project.startDate, bundle.project.endDate) : []), [bundle]);
  const members = useMemo(() => new Map((bundle?.members ?? []).map((m) => [m.id, m])), [bundle]);

  if (!ready) return null;
  // Opened from a link without having joined: go through the join screen first.
  if (!myId) return <Redirect href={{ pathname: '/join', params: { code } }} />;

  if (!bundle) {
    return (
      <SafeAreaView style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24, backgroundColor: colors.bg }}>
        {missing[code] ? (
          <>
            <T w="bold" style={{ fontSize: 18 }}>This project no longer exists</T>
            <Button title="Remove from my list" variant="danger" onPress={() => leaveProject(code).then(() => router.replace('/'))} style={{ alignSelf: 'stretch' }} />
          </>
        ) : (
          <ActivityIndicator color={colors.blue} />
        )}
      </SafeAreaView>
    );
  }

  const { project } = bundle;
  const displayCode = formatCode(project.code);
  const today = dayKey(now);
  const selected = picked ?? (today >= project.startDate && today <= project.endDate ? today : project.startDate);
  const dayActs = bundle.activities.filter((a) => dayKey(new Date(a.startsAt)) === selected);
  const isOwner = project.ownerId === myId;

  const copyCode = async () => {
    await Clipboard.setStringAsync(displayCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  const shareCode = () =>
    Share.share({
      message: `Join “${project.name}” on Classidy with code ${displayCode}\n${API_URL}/p/${project.code}`,
    });

  const showSignInCode = () =>
    Alert.alert(
      'Use on another device',
      'Get a personal sign-in code. Type it into "Join with code" on another phone or tablet to open this project as you, with your name and activities.\n\nAnyone with it can act as you in this project, so only share it with people you trust. Getting a new code turns off the old one.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Get code',
          onPress: () =>
            void newSignInCode(code)
              .then((signIn) =>
                Alert.alert('Your sign-in code', `${signIn}\n\nOn the other device: Join with code, type this code, then Sign in.`, [
                  { text: 'Copy', onPress: () => void Clipboard.setStringAsync(signIn) },
                  { text: 'Share', onPress: () => void Share.share({ message: `Sign in to “${project.name}” on Classidy with this code: ${signIn}` }) },
                  { text: 'Done', style: 'cancel' },
                ]),
              )
              .catch((e: Error) => Alert.alert("Couldn't get a code", e.message)),
        },
      ],
    );

  const openMenu = () =>
    Alert.alert(project.name, undefined, [
      { text: 'Share code', onPress: () => void shareCode() },
      { text: 'Use on another device', onPress: showSignInCode },
      {
        text: 'Leave project',
        style: 'destructive',
        onPress: () =>
          Alert.alert('Leave this project?', 'You will stop getting its reminders. You can join again with the code.', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Leave', style: 'destructive', onPress: () => leaveProject(code).then(() => router.replace('/')) },
          ]),
      },
      { text: 'Cancel', style: 'cancel' },
    ]);

  const onActivityLongPress = (a: Activity) => {
    const canRemove = a.authorId === myId || isOwner;
    Alert.alert(a.title, `${hhmm(new Date(a.startsAt))} – ${hhmm(new Date(a.endsAt))} · added by ${a.authorName}`, [
      ...(canRemove
        ? [{ text: 'Remove activity', style: 'destructive' as const, onPress: () => deleteActivity(code, a.id).catch((e: Error) => Alert.alert('Could not remove it', e.message)) }]
        : []),
      { text: 'Close', style: 'cancel' as const },
    ]);
  };

  const addActivity = () => router.push({ pathname: '/project/[code]/add', params: { code, day: selected } });
  const wide = layout.tablet;
  const pad = wide ? 24 : 16;

  const header = (
    <View style={{ backgroundColor: colors.white, borderBottomWidth: 1, borderColor: colors.line, paddingHorizontal: pad, paddingTop: 6, gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <IconButton icon="chevron-left" label="Back to projects" bordered={false} style={{ marginLeft: -10 }} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
        <T w="semibold" style={{ fontSize: 13, color: colors.muted }}>
          Projects / <T w="semibold" style={{ fontSize: 13 }}>Details</T>
        </T>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          {wide && <Button title="Add activity" icon="plus" onPress={addActivity} style={{ height: 44, paddingHorizontal: 16, borderRadius: 12 }} />}
          <IconButton icon="more-vertical" label="More options" bordered={false} style={{ marginRight: -10 }} onPress={openMenu} />
        </View>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <T w="extrabold" accessibilityRole="header" style={{ fontSize: wide ? 28 : 22, letterSpacing: -0.4 }}>{project.name}</T>
        <Pill text={statusFor(project.startDate, project.endDate, today)} />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <AvatarStack people={bundle.members} size={wide ? 36 : 32} max={wide ? 5 : 4} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Copy project code ${displayCode}`}
          onPress={copyCode}
          onLongPress={shareCode}
          style={{ height: 40, borderRadius: 10, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.blueBorder, backgroundColor: colors.blueSoft, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 8 }}
        >
          <T w="extrabold" style={{ color: colors.blueDark, fontSize: 13, letterSpacing: 1 }}>{wide ? `Code ${displayCode}` : displayCode}</T>
          <Icon name={copied ? 'check' : 'copy'} size={14} color={colors.blueDark} />
        </Pressable>
      </View>
      <View accessibilityRole="tablist" style={{ flexDirection: 'row', gap: 24 }}>
        {(['timeline', 'members'] as Tab[]).map((t) => {
          const on = tab === t;
          return (
            <Pressable key={t} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => setTab(t)} style={{ paddingTop: 10, paddingBottom: on ? 10 : 12, borderBottomWidth: on ? 2 : 0, borderColor: colors.blue, flexDirection: 'row', gap: 6, alignItems: 'center' }}>
              <T w={on ? 'bold' : 'semibold'} style={{ fontSize: 14, color: on ? colors.blue : colors.muted }}>{t === 'timeline' ? 'Timeline' : 'Members'}</T>
              {t === 'members' && (
                <View style={{ backgroundColor: '#F1EAFE', borderRadius: 6, paddingHorizontal: 5, paddingVertical: 1 }}>
                  <T w="bold" style={{ fontSize: 11, color: '#6D28D9' }}>{bundle.members.length}</T>
                </View>
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );

  const shareBanner = showShare && (
    <View style={{ margin: pad, marginBottom: 0, padding: 14, borderRadius: 16, backgroundColor: colors.blue, gap: 10 }}>
      <T w="extrabold" style={{ color: colors.white, fontSize: 16 }}>Your project is ready</T>
      <T style={{ color: '#DCE7FF', fontSize: 14 }}>Share the code {displayCode} so others can add their activities.</T>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Pressable accessibilityRole="button" onPress={shareCode} style={{ flex: 1, height: 44, borderRadius: 12, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' }}>
          <T w="bold" style={{ color: colors.blueDark }}>Share code</T>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => setShowShare(false)} style={{ height: 44, paddingHorizontal: 16, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.5)', alignItems: 'center', justifyContent: 'center' }}>
          <T w="bold" style={{ color: colors.white }}>Later</T>
        </Pressable>
      </View>
    </View>
  );

  const empty = (
    <View style={{ alignItems: 'center', padding: 32, gap: 8 }}>
      <Icon name="clock" size={28} color={colors.blue} />
      <T w="bold" style={{ fontSize: 16 }}>Nothing on this day yet</T>
      <T style={{ color: colors.text2, textAlign: 'center' }}>Add an activity and everyone gets a reminder when it&apos;s time.</T>
    </View>
  );

  const timeline =
    tab === 'members' ? (
      <View style={{ padding: pad, gap: 10 }}>
        {bundle.members.map((m) => (
          <View key={m.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: 14, padding: 12 }}>
            <Avatar name={m.name} color={m.color} size={36} ring={false} />
            <T w="bold" style={{ flex: 1, fontSize: 15 }}>{m.name}</T>
            {m.id === project.ownerId && <Pill text="Started it" tone="blue" />}
            {m.id === myId && <Pill text="You" tone="grey" />}
          </View>
        ))}
      </View>
    ) : dayActs.length === 0 ? (
      empty
    ) : wide ? (
      <View style={{ paddingTop: 0 }}>
        <GanttTimeline activities={dayActs} members={members} now={now} day={selected} onActivityLongPress={onActivityLongPress} width={layout.kind === 'tablet-landscape' ? layout.width - 232 : layout.width} />
      </View>
    ) : (
      <View style={{ padding: 16, paddingBottom: 110 }} onLayout={(e) => (listTop.current = e.nativeEvent.layout.y)}>
        <ListTimeline
          activities={dayActs}
          members={members}
          now={now}
          day={selected}
          onActivityLongPress={onActivityLongPress}
          onNowY={(y) => {
            if (scrolledFor.current === selected) return; // only once per day opened
            scrolledFor.current = selected;
            setTimeout(() => scroller.current?.scrollTo({ y: Math.max(0, listTop.current + 16 + y - 140), animated: true }), 200);
          }}
        />
      </View>
    );

  const upNext = bundle.activities
    .filter((a) => a.remindMinutes !== null && Date.parse(a.startsAt) > now.getTime() && (a.notifyAll || a.authorId === myId))
    .slice(0, 2);

  const body = (
    <>
      {header}
      {tab === 'timeline' && <DayStrip days={days} selected={selected} onSelect={setPicked} wide={wide} />}
      <ScrollView
        ref={scroller}
        style={{ flex: 1 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh(code)} tintColor={colors.blue} />}
      >
        {shareBanner}
        {timeline}
      </ScrollView>
      {layout.kind === 'tablet-portrait' && upNext.length > 0 && (
        <View style={{ borderTopWidth: 1, borderColor: colors.line, backgroundColor: colors.bg, padding: 24, paddingTop: 18, gap: 12 }}>
          <T w="extrabold" accessibilityRole="header" style={{ fontSize: 16 }}>Up next · reminders</T>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            {upNext.map((a, i) => (
              <View key={a.id} style={{ flex: 1, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: 14, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={{ width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: i === 0 ? colors.redSoft : colors.greenSoft }}>
                  <Icon name={i === 0 ? 'bell' : 'clock'} size={20} color={i === 0 ? colors.red : colors.green} />
                </View>
                <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                  <T w="bold" numberOfLines={1} style={{ fontSize: 14 }}>{a.title}</T>
                  <T numberOfLines={1} style={{ fontSize: 12, color: colors.text2 }}>Starts {relativeStart(a.startsAt, now)}</T>
                </View>
              </View>
            ))}
          </View>
        </View>
      )}
      {!wide && tab === 'timeline' && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add activity"
          onPress={addActivity}
          style={({ pressed }) => ({
            position: 'absolute',
            right: 20,
            bottom: 28,
            width: 60,
            height: 60,
            borderRadius: 20,
            backgroundColor: colors.blue,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: pressed ? 0.85 : 1,
            shadowColor: colors.blue,
            shadowOpacity: 0.35,
            shadowRadius: 12,
            shadowOffset: { width: 0, height: 10 },
            elevation: 6,
          })}
        >
          <Icon name="plus" size={26} color={colors.white} />
        </Pressable>
      )}
    </>
  );

  if (layout.kind === 'tablet-landscape') {
    return (
      <View style={{ flex: 1, flexDirection: 'row', backgroundColor: colors.white }}>
        <SideNav />
        <SafeAreaView edges={['top', 'right', 'bottom']} style={{ flex: 1 }}>{body}</SafeAreaView>
      </View>
    );
  }
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: colors.bg }}>
      {body}
    </SafeAreaView>
  );
}
