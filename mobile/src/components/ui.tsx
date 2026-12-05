import { Feather } from '@expo/vector-icons';
import { useState, type ComponentProps, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  Text as RNText,
  TextInput,
  View,
  type PressableProps,
  type StyleProp,
  type TextInputProps,
  type TextProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { colors, fonts, GRADIENT } from '@/lib/theme';
import { initials } from '@/lib/time';

export type IconName = ComponentProps<typeof Feather>['name'];
export const Icon = Feather;

type Weight = keyof typeof fonts;

export function T({ w = 'regular', style, ...rest }: TextProps & { w?: Weight }) {
  return <RNText {...rest} style={[{ fontFamily: fonts[w], color: colors.ink }, style]} />;
}

export function LogoMark({ size = 34, inverted = false }: { size?: number; inverted?: boolean }) {
  const bg = inverted ? colors.white : colors.blue;
  const fg = inverted ? colors.blue : colors.white;
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32" accessibilityElementsHidden importantForAccessibility="no">
      <Rect width="32" height="32" rx="9" fill={bg} />
      <Path d="M21.5 11.2A7.5 7.5 0 1 0 21.5 20.8" fill="none" stroke={fg} strokeWidth={2.6} strokeLinecap="round" />
      <Path d="M16 12v4.2l2.6 1.6" fill="none" stroke={fg} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
      <Circle cx="23.5" cy="16" r="2" fill="#FBBF24" />
    </Svg>
  );
}

/**
 * The highlight blend, drawn behind a card's content (give the card overflow hidden).
 * It measures the card and draws at that exact size: percentage sizes in an absolutely
 * placed SVG don't stretch on Android, which left a hard edge and a flat strip.
 */
export function GradientFill({ id = 'g', radius = 0 }: { id?: string; radius?: number }) {
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        if (!size || Math.abs(size.w - width) > 0.5 || Math.abs(size.h - height) > 0.5) setSize({ w: width, h: height });
      }}
    >
      {size && size.w > 0 && size.h > 0 && (
        <Svg width={size.w} height={size.h}>
          <Defs>
            <LinearGradient id={id} gradientUnits="userSpaceOnUse" x1={0} y1={0} x2={size.w} y2={size.h + size.w * 0.15}>
              {GRADIENT.map((c, i) => (
                <Stop key={c} offset={i / (GRADIENT.length - 1)} stopColor={c} stopOpacity={1} />
              ))}
            </LinearGradient>
          </Defs>
          <Rect x={0} y={0} width={size.w} height={size.h} rx={radius} fill={`url(#${id})`} />
        </Svg>
      )}
    </View>
  );
}

/** Two or three options in a grey track, like Day / Week / Month in the reference. */
export function Segmented<K extends string>({ options, value, onChange }: { options: { key: K; label: string; count?: number }[]; value: K; onChange: (k: K) => void }) {
  return (
    <View accessibilityRole="tablist" style={{ flexDirection: 'row', alignSelf: 'flex-start', backgroundColor: colors.chip, borderRadius: 10, padding: 3, gap: 2 }}>
      {options.map((o) => {
        const on = o.key === value;
        return (
          <Pressable
            key={o.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(o.key)}
            style={{
              height: 32,
              paddingHorizontal: 14,
              borderRadius: 8,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              backgroundColor: on ? colors.white : 'transparent',
              ...(on ? { shadowColor: '#16181D', shadowOpacity: 0.08, shadowRadius: 4, shadowOffset: { width: 0, height: 1 }, elevation: 1 } : null),
            }}
          >
            <T w={on ? 'bold' : 'semibold'} style={{ fontSize: 13, color: on ? colors.ink : colors.muted }}>{o.label}</T>
            {o.count !== undefined && (
              <View style={{ backgroundColor: on ? colors.accentSoft : colors.white, borderRadius: 5, paddingHorizontal: 5, paddingVertical: 1 }}>
                <T w="bold" style={{ fontSize: 11, color: on ? colors.accent : colors.muted }}>{o.count}</T>
              </View>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

export function Avatar({ name, color, size = 26, ring = true }: { name: string; color: string; size?: number; ring?: boolean }) {
  return (
    <View
      accessibilityLabel={name}
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: color,
        borderWidth: ring ? 2 : 0,
        borderColor: colors.white,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <T w="bold" style={{ color: colors.white, fontSize: Math.max(8, size * 0.36) }}>
        {initials(name)}
      </T>
    </View>
  );
}

export function AvatarStack({ people, size = 32, max = 4 }: { people: { name: string; color: string }[]; size?: number; max?: number }) {
  const extra = people.length - max;
  return (
    <View style={{ flexDirection: 'row' }} accessibilityLabel={`${people.length} members`}>
      {people.slice(0, max).map((p, i) => (
        <View key={i} style={{ marginRight: -size * 0.28 }}>
          <Avatar name={p.name} color={p.color} size={size} />
        </View>
      ))}
      {extra > 0 && (
        <View style={{ width: size, height: size, borderRadius: size / 2, borderWidth: 2, borderColor: colors.white, backgroundColor: '#E2E8F0', alignItems: 'center', justifyContent: 'center' }}>
          <T w="bold" style={{ fontSize: size * 0.34, color: colors.text3 }}>+{extra}</T>
        </View>
      )}
    </View>
  );
}

export function IconButton({
  icon,
  label,
  onPress,
  bordered = true,
  size = 44,
  badge = false,
  color = colors.ink,
  style,
}: {
  icon: IconName;
  label: string;
  onPress?: () => void;
  bordered?: boolean;
  size?: number;
  badge?: boolean;
  color?: string;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => [
        {
          width: size,
          height: size,
          borderRadius: 12,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: bordered ? colors.white : 'transparent',
          borderWidth: bordered ? 1 : 0,
          borderColor: colors.line,
          opacity: pressed ? 0.6 : 1,
        },
        style,
      ]}
    >
      <Icon name={icon} size={19} color={color} />
      {badge && (
        <View style={{ position: 'absolute', top: 9, right: 10, width: 9, height: 9, borderRadius: 5, backgroundColor: colors.red, borderWidth: 2, borderColor: colors.white }} />
      )}
    </Pressable>
  );
}

export function Button({
  title,
  icon,
  variant = 'primary',
  loading,
  disabled,
  style,
  ...rest
}: PressableProps & {
  title: string;
  icon?: IconName;
  variant?: 'primary' | 'outline' | 'danger';
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const bg = variant === 'primary' ? colors.primary : colors.white;
  const fg = variant === 'primary' ? colors.white : variant === 'danger' ? colors.red : colors.ink;
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled || loading}
      {...rest}
      style={({ pressed }) => [
        {
          height: 52,
          borderRadius: 12,
          backgroundColor: bg,
          borderWidth: variant === 'primary' ? 0 : 1,
          borderColor: variant === 'danger' ? '#FCA5A5' : colors.field,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          opacity: disabled ? 0.5 : pressed ? 0.85 : 1,
        },
        style,
      ]}
    >
      {loading ? <ActivityIndicator color={fg} /> : icon ? <Icon name={icon} size={18} color={fg} /> : null}
      <T w="bold" style={{ color: fg, fontSize: 15 }}>{title}</T>
    </Pressable>
  );
}

export function Label({ children, nativeID }: { children: ReactNode; nativeID?: string }) {
  return (
    <T w="semibold" nativeID={nativeID} style={{ fontSize: 13, color: colors.text2 }}>
      {children}
    </T>
  );
}

export function Field({
  label,
  hint,
  focused,
  style,
  ...rest
}: TextInputProps & { label: string; hint?: string; focused?: boolean; style?: StyleProp<TextStyle> }) {
  const id = `f-${label.replace(/\W/g, '')}`;
  return (
    <View style={{ gap: 6 }}>
      <Label nativeID={id}>{label}</Label>
      <TextInput
        accessibilityLabelledBy={id}
        accessibilityLabel={label}
        placeholderTextColor="#A4A8B5"
        {...rest}
        style={[
          {
            height: 50,
            borderRadius: 12,
            borderWidth: focused ? 2 : 1,
            borderColor: focused ? colors.accent : colors.field,
            backgroundColor: colors.white,
            paddingHorizontal: 16,
            fontFamily: fonts.semibold,
            fontSize: 15,
            color: colors.ink,
          },
          style,
        ]}
      />
      {hint ? <T style={{ fontSize: 12, color: colors.muted }}>{hint}</T> : null}
    </View>
  );
}

export function Pill({ text, tone = 'green' }: { text: string; tone?: 'green' | 'blue' | 'grey' | 'violet' }) {
  const map = {
    green: [colors.green, colors.greenSoft],
    blue: [colors.blueDark, colors.blueSoft],
    grey: [colors.text2, colors.chip],
    violet: [colors.accent, colors.accentSoft],
  } as const;
  const [fg, bg] = map[tone];
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: bg, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999 }}>
      <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: fg }} />
      <T w="bold" style={{ color: fg, fontSize: 11 }}>{text}</T>
    </View>
  );
}

export function Chip({ icon, text, tone = 'grey', small }: { icon: IconName; text: string; tone?: 'grey' | 'blue'; small?: boolean }) {
  const fg = tone === 'blue' ? colors.accent : colors.text2;
  const bg = tone === 'blue' ? colors.accentSoft : colors.chip;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: bg, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 3 }}>
      <Icon name={icon} size={small ? 10 : 12} color={fg} />
      <T w="bold" style={{ color: fg, fontSize: small ? 10 : 11 }}>{text}</T>
    </View>
  );
}

export function statusTone(status: string): 'green' | 'violet' | 'grey' {
  return status === 'In progress' ? 'green' : status === 'Upcoming' ? 'violet' : 'grey';
}

export function statusFor(startDate: string, endDate: string, today: string): string {
  if (today < startDate) return 'Upcoming';
  if (today > endDate) return 'Finished';
  return 'In progress';
}
