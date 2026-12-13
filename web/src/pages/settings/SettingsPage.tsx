import { useRef, useState, type FormEvent } from 'react'
import { ApiError, api, getAccessToken, request } from '../../api/client'
import type { ActivityLevel, DietStyle, Me, Sex } from '../../api/types'
import { useAuth } from '../../auth/AuthContext'
import Avatar from '../../components/Avatar'
import { ErrorAlert, Field, fieldError } from '../../components/Form'
import { CameraIcon, CarbsIcon, FatIcon, LogOutIcon, PaletteIcon, ProteinIcon } from '../../components/Icons'
import { parseNumber } from '../../lib/format'
import { activityLevels, dietStyles } from '../../lib/nutrition'
import { savedTheme, setTheme, type ThemeName } from '../../lib/theme'

/** Crops the picture to a centred square and scales it to 320 px, so the upload is a few dozen KB. */
async function squareJpeg(file: File, size = 320): Promise<Blob> {
  const bitmap = await createImageBitmap(file)
  const side = Math.min(bitmap.width, bitmap.height)
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext('2d')
  if (!context) throw new Error('This browser cannot resize pictures.')
  context.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, size, size)
  bitmap.close()
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('The picture could not be read.'))), 'image/jpeg', 0.85),
  )
}

async function uploadAvatar(file: File): Promise<Me> {
  const blob = await squareJpeg(file)
  const response = await fetch('/api/me/avatar', {
    method: 'PUT',
    headers: { 'Content-Type': 'image/jpeg', Authorization: `Bearer ${getAccessToken()}` },
    body: blob,
  })
  if (!response.ok) throw new ApiError(response.status, 'The picture did not upload. Try another one.')
  return (await response.json()) as Me
}

const dietIcons: Record<DietStyle, typeof ProteinIcon> = { Balanced: CarbsIcon, HighProtein: ProteinIcon, LowFat: FatIcon }
const dietMacro: Record<DietStyle, string> = { Balanced: 'carbs', HighProtein: 'protein', LowFat: 'fat' }

const themes: { value: ThemeName; label: string }[] = [
  { value: 'classic', label: 'Classic' },
  { value: 'pink', label: 'Pink' },
]

/** Classic or pink colours. Saved on this device only. */
function ThemePicker() {
  const [theme, setChosen] = useState(savedTheme())
  return (
    <section className="card settings-section">
      <div className="title-row" style={{ marginBottom: 'var(--space-3)' }}>
        <span className="badge-icon">
          <PaletteIcon size={20} />
        </span>
        <h2>Colours</h2>
      </div>
      <div className="theme-options" role="group" aria-label="Colours">
        {themes.map((t) => (
          <button
            key={t.value}
            type="button"
            className="theme-option"
            aria-pressed={theme === t.value}
            onClick={() => {
              setTheme(t.value)
              setChosen(t.value)
            }}
          >
            <span className="theme-swatch" data-swatch={t.value} />
            {t.label}
          </button>
        ))}
      </div>
      <p className="muted small" style={{ margin: 'var(--space-3) 0 0' }}>
        Only changes this device.
      </p>
    </section>
  )
}

function AvatarPicker() {
  const { user, updateUser } = useAuth()
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)
  if (!user) return null

  async function choose(file: File | undefined) {
    if (!file) return
    setBusy(true)
    setError(null)
    try {
      updateUser(await uploadAvatar(file))
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
      if (input.current) input.current.value = ''
    }
  }

  async function remove() {
    try {
      updateUser(await request<Me>('DELETE', '/api/me/avatar'))
    } catch (err) {
      setError(err)
    }
  }

  return (
    <div className="avatar-picker">
      <button type="button" className="avatar-button" onClick={() => input.current?.click()} disabled={busy} aria-label="Change profile picture">
        <Avatar name={user.displayName} url={user.avatarUrl} size={96} />
        <span className="avatar-badge">
          <CameraIcon size={18} />
        </span>
      </button>
      <input ref={input} type="file" accept="image/*" hidden onChange={(e) => choose(e.target.files?.[0])} />
      <div>
        <h2>{user.displayName}</h2>
        <div className="actions">
          <button type="button" className="btn btn-secondary btn-small" onClick={() => input.current?.click()} disabled={busy}>
            {busy ? 'Uploading…' : user.avatarUrl ? 'New picture' : 'Add a picture'}
          </button>
          {user.avatarUrl && (
            <button type="button" className="btn-link" onClick={remove}>
              Remove
            </button>
          )}
        </div>
        <ErrorAlert error={error} />
      </div>
    </div>
  )
}

export default function SettingsPage() {
  const { user, updateUser, logout } = useAuth()
  const [form, setForm] = useState({
    displayName: user?.displayName ?? '',
    sex: user?.sex ?? null,
    birthYear: user?.birthYear ? String(user.birthYear) : '',
    heightCm: user?.heightCm ? String(user.heightCm) : '',
    activityLevel: user?.activityLevel ?? null,
    dietStyle: user?.dietStyle ?? 'Balanced',
  })
  const [error, setError] = useState<unknown>(null)
  const [saved, setSaved] = useState(false)
  const [busy, setBusy] = useState(false)

  if (!user) return null

  async function save(event: FormEvent) {
    event.preventDefault()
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
    <main className="page">
      <div className="page-header">
        <h1>Me</h1>
        <button className="btn btn-secondary btn-small" onClick={logout}>
          <LogOutIcon size={16} /> Log out
        </button>
      </div>

      <AvatarPicker />

      <form className="card form" onSubmit={save}>
        <ErrorAlert error={error} />
        {saved && (
          <div className="notice" role="status">
            Saved.
          </div>
        )}
        <Field label="Name" error={fieldError(error, 'displayName')}>
          {(p) => <input {...p} required maxLength={50} value={form.displayName} onChange={(e) => setForm({ ...form, displayName: e.target.value })} />}
        </Field>

        <div className="field">
          <span className="field-label">Sex</span>
          <div className="segmented" role="group" aria-label="Sex">
            {(['Female', 'Male'] as Sex[]).map((s) => (
              <button key={s} type="button" aria-pressed={form.sex === s} onClick={() => setForm({ ...form, sex: s })}>
                {s}
              </button>
            ))}
          </div>
        </div>

        <div className="form-row">
          <Field label="Birth year" error={fieldError(error, 'birthYear')}>
            {(p) => (
              <input {...p} inputMode="numeric" placeholder="1998" value={form.birthYear} onChange={(e) => setForm({ ...form, birthYear: e.target.value.replace(/\D/g, '').slice(0, 4) })} />
            )}
          </Field>
          <Field label="Height (cm)" error={fieldError(error, 'heightCm')}>
            {(p) => (
              <input {...p} inputMode="decimal" placeholder="175" value={form.heightCm} onChange={(e) => setForm({ ...form, heightCm: e.target.value.replace(/[^\d.,]/g, '') })} />
            )}
          </Field>
        </div>

        <fieldset className="choice-list">
          <legend>A normal day, without workouts</legend>
          {activityLevels.map((a) => (
            <label key={a.value} className="choice">
              <input
                type="radio"
                name="activity"
                checked={form.activityLevel === a.value}
                onChange={() => setForm({ ...form, activityLevel: a.value as ActivityLevel })}
              />
              <span>
                <strong>{a.label}</strong>
                <span className="muted">{a.hint}</span>
              </span>
            </label>
          ))}
        </fieldset>

        <fieldset className="choice-list">
          <legend>Diet</legend>
          {dietStyles.map((d) => {
            const DietIcon = dietIcons[d.value]
            return (
              <label key={d.value} className="choice" data-macro={dietMacro[d.value]}>
                <input type="radio" name="diet" checked={form.dietStyle === d.value} onChange={() => setForm({ ...form, dietStyle: d.value })} />
                <span className="badge-icon badge-icon-small">
                  <DietIcon size={17} />
                </span>
                <span>
                  <strong>{d.label}</strong>
                  <span className="muted">
                    {d.hint}: {d.proteinPerKg} g protein per kg, {Math.round(d.fatShare * 100)}% of calories from fat
                  </span>
                </span>
              </label>
            )
          })}
        </fieldset>

        <div>
          <button className="btn" type="submit" disabled={busy}>
            {busy ? 'Saving…' : 'Save'}
          </button>
        </div>
      </form>

      <ThemePicker />
    </main>
  )
}
