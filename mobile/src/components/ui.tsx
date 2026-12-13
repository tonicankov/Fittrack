// Building blocks for every screen, styled like the web app.

import Ionicons from '@expo/vector-icons/Ionicons'
import type { ComponentProps, ReactNode } from 'react'
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native'
import { SafeAreaView, type Edge } from 'react-native-safe-area-context'
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg'
import { errorMessage } from '../lib/api'
import { fonts, kindColor, useTheme, type Kind } from '../lib/theme'

export type IconName = ComponentProps<typeof Ionicons>['name']

export function Icon({ name, size = 22, color }: { name: IconName; size?: number; color?: string }) {
  const c = useTheme()
  return <Ionicons name={name} size={size} color={color ?? c.ink} />
}

type Variant = 'body' | 'title' | 'h2' | 'h3' | 'num' | 'bigNum' | 'label' | 'muted' | 'small' | 'strong'

export function T({ v = 'body', color, style, children, numberOfLines }: { v?: Variant; color?: string; style?: StyleProp<TextStyle>; children: ReactNode; numberOfLines?: number }) {
  const c = useTheme()
  const base: Record<Variant, TextStyle> = {
    body: { fontFamily: fonts.regular, fontSize: 16, color: c.ink },
    strong: { fontFamily: fonts.semibold, fontSize: 16, color: c.ink },
    title: { fontFamily: fonts.displayBold, fontSize: 34, color: c.ink, lineHeight: 38 },
    h2: { fontFamily: fonts.display, fontSize: 24, color: c.ink },
    h3: { fontFamily: fonts.display, fontSize: 20, color: c.ink },
    num: { fontFamily: fonts.display, fontSize: 20, color: c.ink },
    bigNum: { fontFamily: fonts.displayBold, fontSize: 64, lineHeight: 64, color: c.ink },
    label: { fontFamily: fonts.semibold, fontSize: 14, color: c.inkSoft },
    muted: { fontFamily: fonts.regular, fontSize: 15, color: c.inkSoft },
    small: { fontFamily: fonts.regular, fontSize: 13, color: c.inkSoft },
  }
  return (
    <Text style={[base[v], color ? { color } : null, style]} numberOfLines={numberOfLines}>
      {children}
    </Text>
  )
}

interface ScreenProps {
  children: ReactNode
  /** Pull to refresh. */
  onRefresh?: () => void
  refreshing?: boolean
  edges?: Edge[]
  scroll?: boolean
  footer?: ReactNode
}

/** A screen: safe area, page background, scrolling with pull to refresh, and room for the keyboard. */
export function Screen({ children, onRefresh, refreshing = false, edges = ['top'], scroll = true, footer }: ScreenProps) {
  const c = useTheme()
  return (
    <SafeAreaView edges={edges} style={{ flex: 1, backgroundColor: c.paper }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {scroll ? (
          <ScrollView
            contentContainerStyle={{ padding: 16, paddingBottom: 48, gap: 12 }}
            keyboardShouldPersistTaps="handled"
            refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.primary} colors={[c.primary]} /> : undefined}
          >
            {children}
          </ScrollView>
        ) : (
          <View style={{ flex: 1 }}>{children}</View>
        )}
        {footer}
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

export function Row({ children, gap = 8, style }: { children: ReactNode; gap?: number; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>{children}</View>
}

export function Card({ children, style, kind }: { children: ReactNode; style?: StyleProp<ViewStyle>; kind?: Kind }) {
  const c = useTheme()
  return (
    <View
      style={[
        { backgroundColor: c.surface, borderColor: c.line, borderWidth: 1, borderRadius: 18, padding: 16, gap: 12, overflow: 'hidden', ...shadow(c.isDark) },
        kind ? { borderLeftWidth: 5, borderLeftColor: kindColor(c, kind) } : null,
        style,
      ]}
    >
      {children}
    </View>
  )
}

/** A card that opens something when pressed, with the plate colour as a stripe on the left. */
export function EntryCard({ kind, onPress, children, style }: { kind: Kind; onPress?: () => void; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const c = useTheme()
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [
        {
          backgroundColor: pressed ? c.surface2 : c.surface,
          borderColor: c.line,
          borderWidth: 1,
          borderLeftWidth: 5,
          borderLeftColor: kindColor(c, kind),
          borderRadius: 14,
          ...shadow(c.isDark),
          paddingVertical: 12,
          paddingHorizontal: 14,
          gap: 4,
        },
        style,
      ]}
    >
      {children}
    </Pressable>
  )
}

type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'link'

interface ButtonProps {
  title: string
  onPress: () => void
  variant?: ButtonVariant
  icon?: IconName
  disabled?: boolean
  busy?: boolean
  small?: boolean
  large?: boolean
  style?: StyleProp<ViewStyle>
}

export function Button({ title, onPress, variant = 'primary', icon, disabled, busy, small, large, style }: ButtonProps) {
  const c = useTheme()
  const colors: Record<ButtonVariant, { bg: string; fg: string; border: string }> = {
    primary: { bg: c.primary, fg: c.onPrimary, border: c.primary },
    secondary: { bg: c.surface, fg: c.ink, border: c.lineStrong },
    danger: { bg: 'transparent', fg: c.danger, border: 'transparent' },
    link: { bg: 'transparent', fg: c.primaryInk, border: 'transparent' },
  }
  const look = colors[variant]
  const height = variant === 'link' ? undefined : small ? 38 : large ? 56 : 48
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || busy}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={({ pressed }) => [
        {
          height,
          paddingHorizontal: variant === 'link' ? 0 : small ? 12 : 16,
          borderRadius: 12,
          borderWidth: variant === 'link' ? 0 : 1,
          backgroundColor: look.bg,
          borderColor: look.border,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          opacity: disabled ? 0.5 : pressed ? 0.8 : 1,
          transform: [{ scale: pressed && variant !== 'link' ? 0.98 : 1 }],
          alignSelf: variant === 'link' ? 'flex-start' : undefined,
        },
        variant === 'primary' && !disabled ? { shadowColor: c.primary, shadowOpacity: 0.35, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 4 } : null,
        style,
      ]}
    >
      {busy ? <ActivityIndicator color={look.fg} /> : icon ? <Ionicons name={icon} size={small ? 16 : 20} color={look.fg} /> : null}
      <Text style={{ color: look.fg, fontFamily: fonts.bold, fontSize: large ? 18 : small ? 15 : 16 }}>{title}</Text>
    </Pressable>
  )
}

export function IconButton({ name, onPress, label, size = 22, color, disabled }: { name: IconName; onPress: () => void; label: string; size?: number; color?: string; disabled?: boolean }) {
  const c = useTheme()
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      style={({ pressed }) => ({ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? c.surface2 : 'transparent', opacity: disabled ? 0.35 : 1 })}
    >
      <Ionicons name={name} size={size} color={color ?? c.inkSoft} />
    </Pressable>
  )
}

export function Segmented<V extends string>({ value, options, onChange, style }: { value: V; options: { value: V; label: string; icon?: IconName }[]; onChange: (v: V) => void; style?: StyleProp<ViewStyle> }) {
  const c = useTheme()
  return (
    <View style={[{ flexDirection: 'row', backgroundColor: c.surface2, borderColor: c.line, borderWidth: 1, borderRadius: 12, padding: 4, gap: 4 }, style]}>
      {options.map((o) => {
        const active = o.value === value
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            style={{
              flex: 1,
              flexDirection: 'row',
              gap: 6,
              alignItems: 'center',
              justifyContent: 'center',
              paddingVertical: 8,
              borderRadius: 9,
              backgroundColor: active ? c.surface : 'transparent',
              borderWidth: active ? 1 : 0,
              borderColor: c.line,
            }}
          >
            {o.icon && <Ionicons name={o.icon} size={16} color={active ? c.primaryInk : c.inkSoft} />}
            <Text style={{ fontFamily: fonts.semibold, fontSize: 15, color: active ? c.primaryInk : c.inkSoft }} numberOfLines={1}>
              {o.label}
            </Text>
          </Pressable>
        )
      })}
    </View>
  )
}

export function Input(props: TextInputProps & { invalid?: boolean; big?: boolean }) {
  const c = useTheme()
  const { invalid, big, style, ...rest } = props
  return (
    <TextInput
      placeholderTextColor={c.inkSoft + '99'}
      {...rest}
      style={[
        {
          minHeight: 48,
          paddingHorizontal: 12,
          paddingVertical: 10,
          borderRadius: 10,
          borderWidth: 1,
          borderColor: invalid ? c.danger : c.lineStrong,
          backgroundColor: c.surface,
          color: c.ink,
          fontFamily: big ? fonts.display : fonts.regular,
          fontSize: big ? 22 : 16,
        },
        style,
      ]}
    />
  )
}

export function Field({ label, error, children, style }: { label: string; error?: string; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const c = useTheme()
  return (
    <View style={[{ gap: 4 }, style]}>
      <T v="label">{label}</T>
      {children}
      {error ? <T v="small" color={c.danger}>{error}</T> : null}
    </View>
  )
}

export function ErrorBox({ error }: { error: unknown }) {
  const c = useTheme()
  const message = errorMessage(error)
  if (!message) return null
  return (
    <View style={{ backgroundColor: c.dangerSoft, borderRadius: 10, padding: 12 }}>
      <T color={c.danger}>{message}</T>
    </View>
  )
}

export function Notice({ children }: { children: ReactNode }) {
  const c = useTheme()
  return (
    <View style={{ backgroundColor: c.surface2, borderColor: c.line, borderWidth: 1, borderRadius: 10, padding: 12 }}>
      {typeof children === 'string' ? <T>{children}</T> : children}
    </View>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  const c = useTheme()
  return (
    <View style={{ borderWidth: 2, borderStyle: 'dashed', borderColor: c.lineStrong, borderRadius: 16, padding: 24, alignItems: 'center', gap: 12 }}>
      {typeof children === 'string' ? <T v="muted" style={{ textAlign: 'center' }}>{children}</T> : children}
    </View>
  )
}

export function Loading() {
  const c = useTheme()
  return <ActivityIndicator style={{ marginTop: 32 }} color={c.primary} />
}

/** A soft drop shadow for cards in light mode; dark mode relies on the border. */
export const shadow = (isDark: boolean): ViewStyle =>
  isDark ? {} : { shadowColor: '#0f1729', shadowOpacity: 0.06, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 2 }

/** An icon in a small rounded square tinted with a colour: a kind of entry or a macro. */
export function Badge({ name, color, size = 36, solid }: { name: IconName; color: string; size?: number; solid?: boolean }) {
  const c = useTheme()
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.3,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: solid ? color : color + (c.isDark ? '33' : '22'),
      }}
    >
      <Ionicons name={name} size={size * 0.52} color={solid ? c.onPlate : color} />
    </View>
  )
}

/** A rounded label with a coloured dot, e.g. "18 g protein". */
export function Chip({ color, children }: { color: string; children: ReactNode }) {
  const c = useTheme()
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingVertical: 3, paddingLeft: 7, paddingRight: 9, borderRadius: 999, backgroundColor: color + (c.isDark ? '30' : '1f') }}>
      <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: color }} />
      <Text style={{ fontFamily: fonts.semibold, fontSize: 13, color: c.ink }}>{children}</Text>
    </View>
  )
}

/** The theme's gradient behind its children, with plate rings in the corner. */
export function Hero({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const c = useTheme()
  return (
    <View style={[{ borderRadius: 18, overflow: 'hidden', padding: 16, gap: 6 }, style]}>
      <Svg style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} width="100%" height="100%">
        <Defs>
          <LinearGradient id="hero" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={c.hero[0]} />
            <Stop offset="0.55" stopColor={c.hero[1]} />
            <Stop offset="1" stopColor={c.hero[2]} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#hero)" />
      </Svg>
      <View style={{ position: 'absolute', right: -60, top: -60, width: 200, height: 200, borderRadius: 100, borderWidth: 22, borderColor: 'rgba(255,255,255,0.13)' }} />
      {children}
    </View>
  )
}

/** Only digits, and one decimal separator when decimals are allowed. */
export const digitsOnly = (text: string, decimals = false) => (decimals ? text.replace(/[^\d.,]/g, '') : text.replace(/\D/g, ''))

/** A screen title with a short stripe of the theme's gradient under it. */
export function PageTitle({ children }: { children: ReactNode }) {
  const c = useTheme()
  return (
    <View style={{ gap: 6 }}>
      <T v="title">{children}</T>
      <Svg width={44} height={5}>
        <Defs>
          <LinearGradient id="title-stripe" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor={c.hero[0]} />
            <Stop offset="0.55" stopColor={c.hero[1]} />
            <Stop offset="1" stopColor={c.hero[2]} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="44" height="5" rx="2.5" fill="url(#title-stripe)" />
      </Svg>
    </View>
  )
}
