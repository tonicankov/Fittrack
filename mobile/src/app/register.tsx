import { Link } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { Button, Card, ErrorBox, Field, Input, Screen, T } from '../components/ui'
import { fieldError } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useTheme } from '../lib/theme'

export default function RegisterScreen() {
  const { register } = useAuth()
  const c = useTheme()
  const [form, setForm] = useState({ inviteCode: '', displayName: '', email: '', password: '' })
  const [error, setError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)
  const set = (key: keyof typeof form) => (text: string) => setForm({ ...form, [key]: text })

  async function submit() {
    setBusy(true)
    setError(null)
    try {
      await register({ ...form, email: form.email.trim(), inviteCode: form.inviteCode.trim().toUpperCase() })
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Screen edges={['top', 'bottom']}>
      <View style={{ height: 48 }} />
      <T v="title">Join FitTrack</T>
      <T v="muted">FitTrack is invite-only. Ask a friend who uses it for a code.</T>
      <Card>
        <ErrorBox error={error} />
        <Field label="Invite code" error={fieldError(error, 'inviteCode')}>
          <Input value={form.inviteCode} onChangeText={set('inviteCode')} autoCapitalize="characters" autoCorrect={false} />
        </Field>
        <Field label="Your name" error={fieldError(error, 'displayName')}>
          <Input value={form.displayName} onChangeText={set('displayName')} autoComplete="name" maxLength={50} />
        </Field>
        <Field label="E-mail address" error={fieldError(error, 'email')}>
          <Input value={form.email} onChangeText={set('email')} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
        </Field>
        <Field label="Password (at least 8 characters)" error={fieldError(error, 'password')}>
          <Input value={form.password} onChangeText={set('password')} secureTextEntry autoComplete="new-password" />
        </Field>
        <Button title={busy ? 'Creating your account…' : 'Create account'} onPress={submit} busy={busy} />
      </Card>
      <T v="muted">
        Already have an account?{' '}
        <Link href="/login" style={{ color: c.primaryInk, fontFamily: 'Barlow_600SemiBold' }}>
          Log in
        </Link>
      </T>
    </Screen>
  )
}
