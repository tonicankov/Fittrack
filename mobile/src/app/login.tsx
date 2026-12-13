import { Link } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { Button, Card, ErrorBox, Field, Input, Screen, T } from '../components/ui'
import { useAuth } from '../lib/auth'
import { useTheme } from '../lib/theme'

export default function LoginScreen() {
  const { login } = useAuth()
  const c = useTheme()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)

  async function submit() {
    setBusy(true)
    setError(null)
    try {
      await login(email.trim(), password)
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Screen edges={['top', 'bottom']}>
      <View style={{ height: 80 }} />
      <T v="bigNum">FitTrack</T>
      <T v="muted">Log your training, food and weight, and keep up with your friends.</T>
      <Card>
        <ErrorBox error={error} />
        <Field label="E-mail address">
          <Input accessibilityLabel="Email" value={email} onChangeText={setEmail} autoCapitalize="none" autoComplete="email" keyboardType="email-address" textContentType="emailAddress" />
        </Field>
        <Field label="Password">
          <Input accessibilityLabel="Password" value={password} onChangeText={setPassword} secureTextEntry autoComplete="password" textContentType="password" onSubmitEditing={submit} />
        </Field>
        <Button title={busy ? 'Logging in…' : 'Log in'} onPress={submit} busy={busy} disabled={!email || !password} />
      </Card>
      <T v="muted">
        Got an invite code?{' '}
        <Link href="/register" style={{ color: c.primaryInk, fontFamily: 'Barlow_600SemiBold' }}>
          Create your account
        </Link>
      </T>
    </Screen>
  )
}
