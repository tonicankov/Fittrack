import * as Clipboard from 'expo-clipboard'
import { router } from 'expo-router'
import { useState } from 'react'
import { Share, View } from 'react-native'
import Avatar from '../../components/Avatar'
import { Button, Card, Empty, EntryCard, ErrorBox, Field, Input, Notice, PageTitle, Row, Screen, T } from '../../components/ui'
import { api, fieldError } from '../../lib/api'
import { API_BASE } from '../../lib/config'
import { useHubEvent } from '../../lib/hub'
import { formatDate, type Friend, type FriendRequest, type Invite } from '../../lib/shared'
import { useAsync } from '../../lib/useAsync'

const inviteLink = (code: string) => `${API_BASE}/register?code=${code}`

function InviteSection() {
  const { data: invites, reload } = useAsync(() => api.get<Invite[]>('/api/invites'), [])
  const [error, setError] = useState<unknown>(null)
  const [copied, setCopied] = useState<string | null>(null)

  async function create() {
    setError(null)
    try {
      await api.post<Invite>('/api/invites')
      await reload()
    } catch (err) {
      setError(err)
    }
  }

  async function copy(code: string) {
    await Clipboard.setStringAsync(inviteLink(code))
    setCopied(code)
  }

  const open = invites?.filter((i) => !i.isUsed && !i.isExpired) ?? []
  const used = invites?.filter((i) => i.isUsed) ?? []

  return (
    <View style={{ gap: 10, marginTop: 12 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <T v="h2">Invite someone</T>
        <Button title="Create invite" small variant="secondary" onPress={create} />
      </Row>
      <ErrorBox error={error} />
      {open.map((invite) => (
        <Card key={invite.id} style={{ padding: 12, gap: 8 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <T v="h2" style={{ letterSpacing: 2 }}>
              {invite.code}
            </T>
            <T v="small">until {formatDate(invite.expiresAt.slice(0, 10))}</T>
          </Row>
          <Row>
            <Button title="Share" icon="share-outline" small onPress={() => void Share.share({ message: `Join me on FitTrack: ${inviteLink(invite.code)}` })} />
            <Button title={copied === invite.code ? 'Link copied' : 'Copy link'} small variant="secondary" onPress={() => void copy(invite.code)} />
          </Row>
        </Card>
      ))}
      {used.map((invite) => (
        <Row key={invite.id} style={{ justifyContent: 'space-between' }}>
          <T>{invite.usedByName ?? 'Someone'} joined with your invite</T>
          <T v="small">{invite.usedAt ? formatDate(invite.usedAt.slice(0, 10)) : ''}</T>
        </Row>
      ))}
    </View>
  )
}

export default function FriendsScreen() {
  const friends = useAsync(() => api.get<Friend[]>('/api/friends'), [])
  const requests = useAsync(() => api.get<FriendRequest[]>('/api/friends/requests'), [])
  const [email, setEmail] = useState('')
  const [sendError, setSendError] = useState<unknown>(null)
  const [sent, setSent] = useState<string | null>(null)
  const [error, setError] = useState<unknown>(null)

  async function send() {
    setSendError(null)
    setSent(null)
    try {
      const request = await api.post<FriendRequest>('/api/friends/requests', { email: email.trim() })
      setSent(`Request sent to ${request.displayName}.`)
      setEmail('')
      await requests.reload()
    } catch (err) {
      setSendError(err)
    }
  }

  async function act(action: () => Promise<unknown>) {
    setError(null)
    try {
      await action()
      await Promise.all([friends.reload(), requests.reload()])
    } catch (err) {
      setError(err)
    }
  }

  useHubEvent('FriendRequestReceived', () => void requests.reload())
  useHubEvent('FriendRequestAccepted', () => void Promise.all([friends.reload(), requests.reload()]))

  const incoming = requests.data?.filter((r) => r.direction === 'incoming') ?? []
  const outgoing = requests.data?.filter((r) => r.direction === 'outgoing') ?? []

  return (
    <Screen onRefresh={() => void Promise.all([friends.reload(), requests.reload()])}>
      <PageTitle>Friends</PageTitle>
      <ErrorBox error={error} />

      {incoming.length > 0 && (
        <View style={{ gap: 8 }}>
          <T v="h2">Friend requests</T>
          {incoming.map((r) => (
            <Card key={r.id} style={{ padding: 12, gap: 8 }}>
              <T v="strong">{r.displayName}</T>
              <Row>
                <Button title="Accept" small onPress={() => act(() => api.post(`/api/friends/requests/${r.id}/accept`))} />
                <Button title="Decline" small variant="secondary" onPress={() => act(() => api.delete(`/api/friends/requests/${r.id}`))} />
              </Row>
            </Card>
          ))}
        </View>
      )}

      {!friends.loading && friends.data?.length === 0 && <Empty>No friends yet.</Empty>}
      {friends.data?.map((f) => (
        <EntryCard key={f.userId} kind="workout" onPress={() => router.push(`/friend/${f.userId}`)}>
          <Row gap={12}>
            <Avatar name={f.displayName} url={f.avatarUrl} />
            <T v="strong">{f.displayName}</T>
          </Row>
        </EntryCard>
      ))}

      <View style={{ gap: 10, marginTop: 12 }}>
        <T v="h2">Add a friend</T>
        <Card>
          {sent && <Notice>{sent}</Notice>}
          {sendError && !fieldError(sendError, 'email') ? <ErrorBox error={sendError} /> : null}
          <Field label="Their e-mail address" error={fieldError(sendError, 'email')}>
            <Input value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
          </Field>
          <Button title="Send friend request" onPress={send} disabled={!email.trim()} />
        </Card>
        {outgoing.map((r) => (
          <Row key={r.id} style={{ justifyContent: 'space-between' }}>
            <T>Waiting for {r.displayName}</T>
            <Button title="Cancel" small variant="secondary" onPress={() => act(() => api.delete(`/api/friends/requests/${r.id}`))} />
          </Row>
        ))}
      </View>

      <InviteSection />
    </Screen>
  )
}
