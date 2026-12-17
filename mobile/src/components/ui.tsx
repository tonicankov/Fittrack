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
import { errorMessage } from '../lib/api'
import { fonts, useTheme } from '../lib/theme'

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
    title: { fontFamily: fonts.displayBold, fontSize: 34, lineHeight: 41, letterSpacing: -0.9, color: c.ink },
    h2: { fontFamily: fonts.bold, fontSize: 22, letterSpacing: -0.4, color: c.ink },
    h3: { fontFamily: fonts.bold, fontSize: 18, letterSpacing: -0.3, color: c.ink },
    num: { fontFamily: fonts.bold, fontSize: 18, letterSpacing: -0.2, color: c.ink },
    bigNum: { fontFamily: fonts.displayBold, fontSize: 56, lineHeight: 62, letterSpacing: -2, color: c.ink },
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
            contentContainerStyle={{ padding: 16, paddingBottom: 48, gap: 14 }}
            keyboardShouldPersistTaps="handled"
            refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.inkSoft} colors={[c.tint]} /> : undefined}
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

/** A grouped surface on the page background, like a section of an iOS list. */
export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const c = useTheme()
  return <View style={[{ backgroundColor: c.surface, borderRadius: 16, padding: 16, gap: 12, overflow: 'hidden' }, style]}>{children}</View>
}

/** A card that opens something when pressed. */
export function EntryCard({ onPress, children, style }: { onPress?: () => void; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const c = useTheme()
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [{ backgroundColor: pressed ? c.surface2 : c.surface, borderRadius: 16, paddingVertical: 12, paddingHorizontal: 16, gap: 4 }, style]}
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
  const colors: Record<ButtonVariant, { bg: string; fg: string }> = {
    primary: { bg: c.primary, fg: c.onPrimary },
    secondary: { bg: c.fill, fg: c.ink },
    danger: { bg: 'transparent', fg: c.danger },
    link: { bg: 'transparent', fg: c.tint },
  }
  const look = colors[variant]
  const height = variant === 'link' ? undefined : small ? 34 : large ? 52 : 46
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || busy}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={({ pressed }) => [
        {
          height,
          paddingHorizontal: variant === 'link' ? 0 : small ? 14 : 18,
          borderRadius: small ? 17 : large ? 14 : 12,
          backgroundColor: look.bg,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 6,
          opacity: disabled ? 0.4 : pressed ? 0.7 : 1,
          alignSelf: variant === 'link' ? 'flex-start' : undefined,
        },
        style,
      ]}
    >
      {busy ? <ActivityIndicator color={look.fg} /> : icon ? <Ionicons name={icon} size={small ? 16 : 19} color={look.fg} /> : null}
      <Text style={{ color: look.fg, fontFamily: fonts.semibold, fontSize: large ? 17 : small ? 15 : 16 }}>{title}</Text>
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
      style={({ pressed }) => ({ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? c.fill : 'transparent', opacity: disabled ? 0.3 : 1 })}
    >
      <Ionicons name={name} size={size} color={color ?? c.inkSoft} />
    </Pressable>
  )
}

/** An iOS segmented control: a grey track with a raised thumb on the chosen option. */
export function Segmented<V extends string>({ value, options, onChange, style }: { value: V; options: { value: V; label: string; icon?: IconName }[]; onChange: (v: V) => void; style?: StyleProp<ViewStyle> }) {
  const c = useTheme()
  return (
    <View style={[{ flexDirection: 'row', backgroundColor: c.fill, borderRadius: 10, padding: 2, gap: 2 }, style]}>
      {options.map((o) => {
        const active = o.value === value
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            style={[
              { flex: 1, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', paddingVertical: 7, borderRadius: 8 },
              active
                ? { backgroundColor: c.thumb, shadowColor: '#000000', shadowOpacity: 0.12, shadowRadius: 6, shadowOffset: { width: 0, height: 3 }, elevation: 2 }
                : null,
            ]}
          >
            {o.icon && <Ionicons name={o.icon} size={15} color={c.ink} />}
            <Text style={{ fontFamily: active ? fonts.semibold : fonts.medium, fontSize: 14, color: c.ink }} numberOfLines={1}>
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
      placeholderTextColor={c.inkFaint}
      {...rest}
      style={[
        {
          minHeight: 46,
          paddingHorizontal: 12,
          paddingVertical: 10,
          borderRadius: 10,
          borderWidth: invalid ? 1.5 : 0,
          borderColor: c.danger,
          backgroundColor: c.fill,
          color: c.ink,
          fontFamily: big ? fonts.semibold : fonts.regular,
          fontSize: big ? 20 : 16,
        },
        style,
      ]}
    />
  )
}

export function Field({ label, error, children, style }: { label: string; error?: string; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const c = useTheme()
  return (
    <View style={[{ gap: 6 }, style]}>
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
    <View style={{ backgroundColor: c.dangerSoft, borderRadius: 12, padding: 12 }}>
      <T color={c.danger}>{message}</T>
    </View>
  )
}

export function Notice({ children }: { children: ReactNode }) {
  const c = useTheme()
  return (
    <View style={{ backgroundColor: c.fill, borderRadius: 12, padding: 12 }}>
      {typeof children === 'string' ? <T>{children}</T> : children}
    </View>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  const c = useTheme()
  return (
    <View style={{ backgroundColor: c.surface, borderRadius: 16, padding: 28, alignItems: 'center', gap: 12 }}>
      {typeof children === 'string' ? <T v="muted" style={{ textAlign: 'center' }}>{children}</T> : children}
    </View>
  )
}

export function Loading() {
  const c = useTheme()
  return <ActivityIndicator style={{ marginTop: 32 }} color={c.inkSoft} />
}

/** A rounded square in a kind or macro colour with a white glyph, like the icons in iOS Settings. */
export function Badge({ name, color, size = 32 }: { name: IconName; color: string; size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.25, alignItems: 'center', justifyContent: 'center', backgroundColor: color }}>
      <Ionicons name={name} size={size * 0.56} color="#ffffff" />
    </View>
  )
}

/** A small label with a coloured dot, e.g. "18 g protein". */
export function Chip({ color, children }: { color: string; children: ReactNode }) {
  const c = useTheme()
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
      <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: color }} />
      <Text style={{ fontFamily: fonts.regular, fontSize: 13, color: c.inkSoft }}>{children}</Text>
    </View>
  )
}

/** Only digits, and one decimal separator when decimals are allowed. */
export const digitsOnly = (text: string, decimals = false) => (decimals ? text.replace(/[^\d.,]/g, '') : text.replace(/\D/g, ''))

/** A large screen title. */
export function PageTitle({ children }: { children: ReactNode }) {
  return <T v="title">{children}</T>
}
