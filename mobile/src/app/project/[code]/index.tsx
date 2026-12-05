import * as Clipboard from 'expo-clipboard';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, View, type ScrollViewInstance } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { DayStrip } from '@/components/DayStrip';
import { SideNav } from '@/components/Nav';
import { GanttTimeline, ListTimeline } from '@/components/Timelines';
import { Avatar, AvatarStack, Button, GradientFill, Icon, IconButton, Pill, Segmented, statusFor, statusTone, T } from '@/components/ui';
import { API_URL, formatCode, normaliseCode } from '@/lib/api';
import { useClassidy } from '@/lib/classidy';
import { showDialog } from '@/lib/dialog';
import { useLayout, useNow } from '@/lib/hooks';
import { useLiveProject } from '@/lib/live';
import { shareText } from '@/lib/share';
import { colors, shadow } from '@/lib/theme';
import { addDays, dayKey, hhmm, parseDay, projectDays, relativeStart } from '@/lib/time';
import type { Activity } from '@/lib/types';

type Tab = 'timeline' | 'members';

export default function ProjectScreen() {
  const params = useLocalSearchParams<{ code: string; created?: string }>();
  const code = normaliseCode(params.code ?? '');
  const { ready, bundles, memberIdFor, refresh, refreshing, leaveProject, deleteActivity, missing } = useClassidy();
  const layout = useLayout();
  const insets = useSafeAreaInsets();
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
          <ActivityIndicator color={colors.accent} />
        )}
      </SafeAreaView>
    );
  }

  const { project } = bundle;
  const displayCode = formatCode(project.code);
  const today = dayKey(now);
  const selected = picked ?? (today >= project.startDate && today <= project.endDate ? today : project.startDate);
  // Every activity that touches the selected day, including ones carried over from the day before.
  const dayStart = parseDay(selected).getTime();
  const dayEnd = addDays(parseDay(selected), 1).getTime();
  const dayActs = bundle.activities.filter((a) => Date.parse(a.startsAt) < dayEnd && Date.parse(a.endsAt) > dayStart);
  const isOwner = project.ownerId === myId;

  const copyCode = async () => {
    await Clipboard.setStringAsync(displayCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  const shareCode = () =>
    shareText(`Join “${project.name}” on Classidy with code ${displayCode}\n${API_URL}/p/${project.code}`);

  const openMenu = () =>
    showDialog(project.name, undefined, [
      { text: 'Share code', onPress: () => void shareCode() },
      {
        text: 'Leave project',
        style: 'destructive',
        onPress: () =>
          showDialog('Leave this project?', 'You will stop getting its reminders. You can join again with the code.', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Leave', style: 'destructive', onPress: () => leaveProject(code).then(() => router.replace('/')) },
          ]),
      },
      { text: 'Cancel', style: 'cancel' },
    ]);

  const onActivityLongPress = (a: Activity) => {
    const canRemove = a.authorId === myId || isOwner;
    showDialog(a.title, `${hhmm(new Date(a.startsAt))} – ${hhmm(new Date(a.endsAt))} · added by ${a.authorName}`, [
      ...(canRemove
        ? [{ text: 'Remove activity', style: 'destructive' as const, onPress: () => deleteActivity(code, a.id).catch((e: Error) => showDialog('Could not remove it', e.message)) }]
        : []),
      { text: 'Close', style: 'cancel' as const },
    ]);
  };

  const addActivity = () => router.push({ pathname: '/project/[code]/add', params: { code, day: selected } });
  const wide = layout.tablet;
  const pad = wide ? 24 : 16;

  const status = statusFor(project.startDate, project.endDate, today);
  const header = (
    <View style={{ backgroundColor: colors.white, borderBottomWidth: tab === 'timeline' ? 0 : 1, borderColor: colors.line }}>
      {/* Top bar: back, breadcrumb, actions. */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: pad, paddingVertical: 6, borderBottomWidth: 1, borderColor: colors.line }}>
        <IconButton icon="arrow-left" label="Back to projects" bordered={false} size={40} style={{ marginLeft: -8 }} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
        <View style={{ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Icon name="folder" size={14} color={colors.muted} />
          <T w="semibold" numberOfLines={1} style={{ fontSize: 13, color: colors.muted, flexShrink: 1 }}>Projects</T>
          <Icon name="chevron-right" size={14} color={colors.field} />
          <T w="semibold" numberOfLines={1} style={{ fontSize: 13, flexShrink: 1 }}>{tab === 'timeline' ? 'Timeline' : 'Members'}</T>
        </View>
        {wide && (
          <Pressable accessibilityRole="button" onPress={shareCode} style={{ height: 36, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Icon name="share-2" size={15} color={colors.text2} />
            <T w="semibold" style={{ fontSize: 13, color: colors.text2 }}>Share</T>
          </Pressable>
        )}
        {wide && <Button title="Add activity" icon="plus" onPress={addActivity} style={{ height: 38, paddingHorizontal: 14, borderRadius: 10 }} />}
        <IconButton icon="more-horizontal" label="More options" bordered={false} size={40} style={{ marginRight: -8 }} onPress={openMenu} />
      </View>

      {/* Title block, like "Timeline" with its description in the reference. */}
      <View style={{ paddingHorizontal: pad, paddingTop: wide ? 18 : 14, paddingBottom: 12, gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
          <View style={{ flex: 1, minWidth: 0, gap: 6 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <T w="extrabold" accessibilityRole="header" style={{ fontSize: wide ? 24 : 21, letterSpacing: -0.5, flexShrink: 1 }}>{project.name}</T>
              <Pill text={status} tone={statusTone(status)} />
            </View>
            <T style={{ fontSize: 13, color: colors.text2 }}>
              {bundle.activities.length} activit{bundle.activities.length === 1 ? 'y' : 'ies'} · {bundle.members.length} member{bundle.members.length === 1 ? '' : 's'}
            </T>
          </View>
          <AvatarStack people={bundle.members} size={wide ? 30 : 28} max={wide ? 5 : 3} />
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <Segmented
            options={[
              { key: 'timeline', label: 'Timeline' },
              { key: 'members', label: 'Members', count: bundle.members.length },
            ]}
            value={tab}
            onChange={(t) => setTab(t as Tab)}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Copy project code ${displayCode}`}
            onPress={copyCode}
            onLongPress={shareCode}
            style={{ height: 36, borderRadius: 10, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.field, backgroundColor: colors.white, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 8 }}
          >
            <T w="bold" style={{ color: colors.ink, fontSize: 13, letterSpacing: 1 }}>{wide ? `Code ${displayCode}` : displayCode}</T>
            <Icon name={copied ? 'check' : 'copy'} size={14} color={copied ? colors.green : colors.muted} />
          </Pressable>
        </View>
      </View>
    </View>
  );

  const shareBanner = showShare && (
    <View style={{ margin: pad, marginBottom: 0, padding: 16, borderRadius: 16, overflow: 'hidden', backgroundColor: '#7F86FA', gap: 10 }}>
      <GradientFill id="share-banner" />
      <T w="extrabold" style={{ color: colors.white, fontSize: 16 }}>Your project is ready</T>
      <T style={{ color: 'rgba(255,255,255,0.92)', fontSize: 14 }}>Share the code {displayCode} so others can add their activities.</T>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Pressable accessibilityRole="button" onPress={shareCode} style={{ flex: 1, height: 42, borderRadius: 10, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' }}>
          <T w="bold" style={{ color: colors.ink }}>Share code</T>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => setShowShare(false)} style={{ height: 42, paddingHorizontal: 16, borderRadius: 10, backgroundColor: 'rgba(22,24,29,0.22)', alignItems: 'center', justifyContent: 'center' }}>
          <T w="bold" style={{ color: colors.white }}>Later</T>
        </Pressable>
      </View>
    </View>
  );

  const empty = (
    <View style={{ alignItems: 'center', padding: 32, gap: 8 }}>
      <Icon name="clock" size={26} color={colors.accent} />
      <T w="bold" style={{ fontSize: 16 }}>Nothing on this day yet</T>
      <T style={{ color: colors.text2, textAlign: 'center' }}>Add an activity and everyone gets a reminder when it&apos;s time.</T>
    </View>
  );

  const timeline =
    tab === 'members' ? (
      <View style={{ padding: pad, gap: 10 }}>
        {bundle.members.map((m) => (
          <View key={m.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: 14, padding: 12, ...shadow }}>
            <Avatar name={m.name} color={m.color} size={36} ring={false} />
            <T w="bold" style={{ flex: 1, fontSize: 15 }}>{m.name}</T>
            {m.id === project.ownerId && <Pill text="Started it" tone="violet" />}
            {m.id === myId && <Pill text="You" tone="grey" />}
          </View>
        ))}
      </View>
    ) : dayActs.length === 0 ? (
      empty
    ) : wide ? (
      <View style={{ paddingTop: 0 }}>
        <GanttTimeline activities={dayActs} members={members} now={now} day={selected} onActivityLongPress={onActivityLongPress} width={layout.kind === 'tablet-landscape' ? layout.width - 233 : layout.width} />
      </View>
    ) : (
      <View style={{ padding: 16, paddingBottom: 110 + insets.bottom }} onLayout={(e) => (listTop.current = e.nativeEvent.layout.y)}>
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
      {missing[code] && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.redSoft, paddingHorizontal: pad, paddingVertical: 10 }}>
          <Icon name="alert-circle" size={16} color={colors.red} />
          <T w="semibold" style={{ flex: 1, fontSize: 13, color: '#991B1B' }}>This project no longer exists. You are seeing a saved copy.</T>
          <Pressable accessibilityRole="button" onPress={() => leaveProject(code).then(() => router.replace('/'))}>
            <T w="bold" style={{ fontSize: 13, color: colors.red }}>Remove</T>
          </Pressable>
        </View>
      )}
      <ScrollView
        ref={scroller}
        style={{ flex: 1 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh(code)} tintColor={colors.accent} />}
      >
        {shareBanner}
        {timeline}
      </ScrollView>
      {layout.kind === 'tablet-portrait' && upNext.length > 0 && (
        <View style={{ borderTopWidth: 1, borderColor: colors.line, backgroundColor: colors.bg, padding: 24, paddingTop: 18, gap: 12 }}>
          <T w="extrabold" accessibilityRole="header" style={{ fontSize: 16 }}>Up next · reminders</T>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            {upNext.map((a, i) => (
              <View key={a.id} style={{ flex: 1, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: 14, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12, ...shadow }}>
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
            bottom: 28 + insets.bottom,
            width: 60,
            height: 60,
            borderRadius: 18,
            backgroundColor: colors.primary,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: pressed ? 0.85 : 1,
            shadowColor: colors.primary,
            shadowOpacity: 0.3,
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
