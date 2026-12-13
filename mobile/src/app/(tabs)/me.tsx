import * as ImageManipulator from 'expo-image-manipulator'
import * as ImagePicker from 'expo-image-picker'
import { useState } from 'react'
import { Pressable, View } from 'react-native'
import Avatar from '../../components/Avatar'
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg'
import { macroIcons } from '../../components/TargetMeter'
import { Badge, Button, Card, ErrorBox, Field, Icon, Input, Notice, PageTitle, Row, Screen, Segmented, T, digitsOnly } from '../../components/ui'
import { api, fieldError } from '../../lib/api'
import { useAuth } from '../../lib/auth'
import { activityLevels, dietStyles, parseNumber, type ActivityLevel, type DietStyle, type Me, type Sex } from '../../lib/shared'
import { macroColor, themeHero, useTheme, useThemeChoice, type Macro, type ThemeName } from '../../lib/theme'

const dietMacro: Record<DietStyle, Macro> = { Balanced: 'carbs', HighProtein: 'protein', LowFat: 'fat' }

function Swatch({ name }: { name: ThemeName }) {
  const [a, b, c] = themeHero(name)
  return (
    <Svg width="100%" height={44}>
      <Defs>
        <LinearGradient id={`swatch-${name}`} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={a} />
          <Stop offset="0.5" stopColor={b} />
          <Stop offset="1" stopColor={c} />
        </LinearGradient>
      </Defs>
      <Rect x="0" y="0" width="100%" height="44" rx="10" fill={`url(#swatch-${name})`} />
    </Svg>
  )
}

/** Classic or pink colours, kept on this phone. */
function ThemePicker() {
  const c = useTheme()
  const { name, setName } = useThemeChoice()
  const options: { value: ThemeName; label: string }[] = [
    { value: 'classic', label: 'Classic' },
    { value: 'pink', label: 'Pink' },
  ]
  return (
    <Card>
      <Row gap={10}>
        <Badge name="color-palette" color={c.primary} />
        <T v="h2">Colours</T>
      </Row>
      <Row gap={12}>
        {options.map((o) => {
          const selected = name === o.value
          return (
            <Pressable
              key={o.value}
              onPress={() => setName(o.value)}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              style={{ flex: 1, gap: 8, padding: 10, borderRadius: 14, borderWidth: 2, borderColor: selected ? c.primary : c.line, backgroundColor: c.surface }}
            >
              <Swatch name={o.value} />
              <Row style={{ justifyContent: 'space-between' }}>
                <T v="strong">{o.label}</T>
                {selected && <Icon name="checkmark-circle" size={20} color={c.primary} />}
              </Row>
            </Pressable>
          )
        })}
      </Row>
      <T v="small">Only changes this phone.</T>
    </Card>
  )
}

/** Lets the member pick a photo, crops it square, scales it to 320 px and uploads it. */
async function pickAvatar(): Promise<Me | null> {
  const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: 'images', allowsEditing: true, aspect: [1, 1], quality: 1 })
  if (result.canceled) return null
  const image = await ImageManipulator.ImageManipulator.manipulate(result.assets[0].uri).resize({ width: 320, height: 320 }).renderAsync()
  const saved = await image.saveAsync({ format: ImageManipulator.SaveFormat.JPEG, compress: 0.85 })
  const form = new FormData()
  // React Native sends a { uri, name, type } object as a file
  form.append('avatar', { uri: saved.uri, name: 'avatar.jpg', type: 'image/jpeg' } as unknown as Blob)
  return api.upload<Me>('/api/me/avatar', form)
}

function AvatarPicker() {
  const c = useTheme()
  const { user, updateUser } = useAuth()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)
  if (!user) return null

  async function choose() {
    setBusy(true)
    setError(null)
    try {
      const me = await pickAvatar()
      if (me) updateUser(me)
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }

  async function remove() {
    try {
      updateUser(await api.delete<Me>('/api/me/avatar'))
    } catch (err) {
      setError(err)
    }
  }

  return (
    <Row gap={16}>
      <Pressable onPress={choose} disabled={busy} accessibilityRole="button" accessibilityLabel="Change profile picture">
        <Avatar name={user.displayName} url={user.avatarUrl} size={92} ring />
        <View style={{ position: 'absolute', right: -2, bottom: -2, width: 34, height: 34, borderRadius: 17, backgroundColor: c.ink, borderWidth: 3, borderColor: c.paper, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="camera" size={16} color={c.paper} />
        </View>
      </Pressable>
      <View style={{ flex: 1, gap: 6 }}>
        <T v="h2">{user.displayName}</T>
        <Row>
          <Button title={busy ? 'Uploading…' : user.avatarUrl ? 'New picture' : 'Add a picture'} small variant="secondary" onPress={choose} disabled={busy} />
          {user.avatarUrl && <Button title="Remove" variant="link" onPress={remove} />}
        </Row>
        <ErrorBox error={error} />
      </View>
    </Row>
  )
}

export default function MeScreen() {
  const c = useTheme()
  const { user, updateUser, logout } = useAuth()
  const [form, setForm] = useState({
    displayName: user?.displayName ?? '',
    sex: (user?.sex ?? null) as Sex | null,
    birthYear: user?.birthYear ? String(user.birthYear) : '',
    heightCm: user?.heightCm ? String(user.heightCm) : '',
    activityLevel: (user?.activityLevel ?? null) as ActivityLevel | null,
    dietStyle: (user?.dietStyle ?? 'Balanced') as DietStyle,
  })
  const [error, setError] = useState<unknown>(null)
  const [saved, setSaved] = useState(false)
  const [busy, setBusy] = useState(false)

  if (!user) return null

  async function save() {
    setBusy(true)
    setError(null)
    setSaved(false)
    try {
      updateUser(
        await api.put<Me>('/api/me', {
          displayName: form.displayName,
          sex: form.sex,
          birthYear: parseNumber(form.birthYear),
          heightCm: parseNumber(form.heightCm),
          activityLevel: form.activityLevel,
          dietStyle: form.dietStyle,
        }),
      )
      setSaved(true)
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}>
        <PageTitle>Me</PageTitle>
        <Button title="Log out" icon="log-out-outline" small variant="secondary" onPress={logout} />
      </Row>

      <AvatarPicker />

      <Card>
        <ErrorBox error={error} />
        {saved && <Notice>Saved.</Notice>}
        <Field label="Name" error={fieldError(error, 'displayName')}>
          <Input value={form.displayName} onChangeText={(displayName) => setForm({ ...form, displayName })} maxLength={50} />
        </Field>
        <Field label="Sex">
          <Segmented
            value={form.sex ?? ('' as Sex)}
            onChange={(sex) => setForm({ ...form, sex })}
            options={[
              { value: 'Female', label: 'Female' },
              { value: 'Male', label: 'Male' },
            ]}
          />
        </Field>
        <Row gap={8} style={{ alignItems: 'flex-start' }}>
          <Field label="Birth year" error={fieldError(error, 'birthYear')} style={{ flex: 1 }}>
            <Input keyboardType="number-pad" placeholder="1998" value={form.birthYear} onChangeText={(t) => setForm({ ...form, birthYear: digitsOnly(t).slice(0, 4) })} />
          </Field>
          <Field label="Height (cm)" error={fieldError(error, 'heightCm')} style={{ flex: 1 }}>
            <Input keyboardType="decimal-pad" placeholder="175" value={form.heightCm} onChangeText={(t) => setForm({ ...form, heightCm: digitsOnly(t, true) })} />
          </Field>
        </Row>
        <T v="label">A normal day, without workouts</T>
        {activityLevels.map((a) => {
          const selected = form.activityLevel === a.value
          return (
            <Pressable
              key={a.value}
              onPress={() => setForm({ ...form, activityLevel: a.value })}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 10, borderWidth: selected ? 2 : 1, borderColor: selected ? c.primary : c.line }}
            >
              <Icon name={selected ? 'radio-button-on' : 'radio-button-off'} color={selected ? c.primary : c.inkSoft} />
              <View style={{ flex: 1 }}>
                <T v="strong">{a.label}</T>
                <T v="muted">{a.hint}</T>
              </View>
            </Pressable>
          )
        })}
        <T v="label">Diet</T>
        {dietStyles.map((d) => {
          const selected = form.dietStyle === d.value
          const macro = dietMacro[d.value]
          return (
            <Pressable
              key={d.value}
              onPress={() => setForm({ ...form, dietStyle: d.value })}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 12, borderWidth: selected ? 2 : 1, borderColor: selected ? c.primary : c.line }}
            >
              <Badge name={macroIcons[macro]} color={macroColor(c, macro)} size={32} />
              <View style={{ flex: 1 }}>
                <T v="strong">{d.label}</T>
                <T v="muted">
                  {d.hint}: {d.proteinPerKg} g protein per kg, {Math.round(d.fatShare * 100)}% of calories from fat
                </T>
              </View>
              <Icon name={selected ? 'radio-button-on' : 'radio-button-off'} color={selected ? c.primary : c.inkSoft} />
            </Pressable>
          )
        })}
        <Button title="Save" onPress={save} busy={busy} />
      </Card>

      <ThemePicker />
    </Screen>
  )
}
