import { useEffect, useState } from 'react'
import { Alert, Pressable, ScrollView, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { api, fieldError } from '../lib/api'
import { loadDraft, saveDraft, type Draft, type ExerciseDraft, type SetDraft } from '../lib/draft'
import { formatClock, kindOf, noonOf, parseNumber, toDateString, today, type LibraryExercise, type Workout, type WorkoutRequest } from '../lib/shared'
import { fonts, useTheme } from '../lib/theme'
import DateField from './DateField'
import DurationInput from './DurationInput'
import { ExerciseDetailSheet, ExercisePicker, ExerciseThumb, useExerciseLibrary } from './Exercises'
import { Button, Card, digitsOnly, Empty, ErrorBox, Field, Icon, IconButton, Input, Row, T } from './ui'

let nextKey = Date.now()
const emptySet = (): SetDraft => ({ weightKg: '', reps: '', done: false })

function fromWorkout(workout: Workout): ExerciseDraft[] {
  return workout.exercises.map((x) => ({
    key: nextKey++,
    name: x.name,
    exerciseId: x.exerciseId,
    kind: x.kind,
    sets: x.sets.map((s) => ({ weightKg: s.weightKg ? String(s.weightKg) : '', reps: String(s.reps), done: true })),
    seconds: x.durationSeconds,
    distanceKm: x.distanceKm == null ? '' : String(x.distanceKm),
  }))
}

function useStopwatch(startedAt: string | null) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!startedAt) return
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [startedAt])
  return startedAt ? Math.max(0, Math.floor((now - new Date(startedAt).getTime()) / 1000)) : 0
}

interface Props {
  /** Leave out to log a new workout. */
  workout?: Workout
  defaultName: string
  onSaved: (workout: Workout) => void
  onClose: () => void
  onDelete?: () => void
}

export default function WorkoutEditor({ workout, defaultName, onSaved, onClose, onDelete }: Props) {
  const c = useTheme()
  const isNew = !workout
  const [draft, setDraft] = useState<Draft | null>(() =>
    workout
      ? {
          startedAt: workout.performedAt,
          name: workout.name,
          date: toDateString(new Date(workout.performedAt)),
          manualSeconds: workout.durationSeconds,
          notes: workout.notes ?? '',
          exercises: fromWorkout(workout),
        }
      : null,
  )
  const [picking, setPicking] = useState(false)
  const [editingTime, setEditingTime] = useState(false)
  const [info, setInfo] = useState<LibraryExercise | null>(null)
  const [error, setError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)
  const library = useExerciseLibrary()

  // A new workout picks up where the last unfinished one left off, or starts the stopwatch now
  useEffect(() => {
    if (!isNew) return
    void loadDraft().then(
      (saved) =>
        setDraft(
          saved ?? { startedAt: new Date().toISOString(), name: defaultName, date: today(), manualSeconds: null, notes: '', exercises: [] },
        ),
    )
  }, [isNew, defaultName])

  useEffect(() => {
    if (isNew && draft) saveDraft(draft)
  }, [isNew, draft])

  const running = isNew && draft?.manualSeconds === null
  const elapsed = useStopwatch(running && draft ? draft.startedAt : null)
  if (!draft) return null
  const seconds = draft.manualSeconds ?? elapsed

  const change = (patch: Partial<Draft>) => setDraft((d) => (d ? { ...d, ...patch } : d))
  const changeExercise = (key: number, patch: Partial<ExerciseDraft>) =>
    setDraft((d) => (d ? { ...d, exercises: d.exercises.map((x) => (x.key === key ? { ...x, ...patch } : x)) } : d))
  const changeSet = (key: number, index: number, patch: Partial<SetDraft>) =>
    setDraft((d) =>
      d ? { ...d, exercises: d.exercises.map((x) => (x.key === key ? { ...x, sets: x.sets.map((s, i) => (i === index ? { ...s, ...patch } : s)) } : x)) } : d,
    )

  function addExercise(exercise: LibraryExercise) {
    const kind = kindOf(exercise.category)
    setDraft((d) =>
      d
        ? {
            ...d,
            exercises: [...d.exercises, { key: nextKey++, name: exercise.name, exerciseId: exercise.id, kind, sets: kind === 'Strength' ? [emptySet()] : [], seconds: null, distanceKm: '' }],
          }
        : d,
    )
    setPicking(false)
  }

  // A new set starts with the numbers of the one before it
  const addSet = (x: ExerciseDraft) => {
    const last = x.sets.at(-1)
    changeExercise(x.key, { sets: [...x.sets, last ? { ...last, done: false } : emptySet()] })
  }

  const unticked = draft.exercises.filter((x) => x.kind === 'Strength').reduce((n, x) => n + x.sets.filter((s) => !s.done).length, 0)

  async function finish() {
    if (!draft) return
    const exercises = draft.exercises
      .map((x) => ({ ...x, sets: x.kind === 'Strength' ? x.sets.filter((s) => s.done) : [] }))
      .filter((x) => x.kind === 'Cardio' || x.sets.length > 0)

    if (exercises.length === 0) {
      setError(new Error(draft.exercises.length === 0 ? 'Add an exercise first.' : 'Tick off the sets you did before finishing.'))
      return
    }
    const emptyCardio = exercises.find((x) => x.kind === 'Cardio' && !x.seconds && parseNumber(x.distanceKm) == null)
    if (emptyCardio) {
      setError(new Error(`Enter a time or a distance for ${emptyCardio.name}.`))
      return
    }

    const keepTime = workout && toDateString(new Date(workout.performedAt)) === draft.date
    const performedAt = workout && keepTime ? workout.performedAt : isNew && draft.date === toDateString(new Date(draft.startedAt)) ? draft.startedAt : noonOf(draft.date)

    const body: WorkoutRequest = {
      name: draft.name.trim() || defaultName,
      performedAt,
      durationSeconds: Math.max(1, seconds),
      notes: draft.notes.trim() || null,
      exercises: exercises.map((x) => ({
        name: x.name,
        exerciseId: x.exerciseId,
        kind: x.kind,
        durationSeconds: x.kind === 'Cardio' ? x.seconds : null,
        distanceKm: x.kind === 'Cardio' ? parseNumber(x.distanceKm) : null,
        sets: x.sets.map((s) => ({ reps: Number(s.reps), weightKg: parseNumber(s.weightKg) ?? 0 })),
      })),
    }

    setBusy(true)
    setError(null)
    try {
      const saved = workout ? await api.put<Workout>(`/api/workouts/${workout.id}`, body) : await api.post<Workout>('/api/workouts', body)
      if (isNew) saveDraft(null)
      onSaved(saved)
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }

  function discard() {
    if (!isNew || !draft || draft.exercises.length === 0) {
      if (isNew) saveDraft(null)
      onClose()
      return
    }
    Alert.alert('Discard this workout?', 'Nothing will be saved.', [
      { text: 'Keep going', style: 'cancel' },
      {
        text: 'Discard',
        style: 'destructive',
        onPress: () => {
          saveDraft(null)
          onClose()
        },
      },
    ])
  }

  return (
    <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: c.paper }}>
      <Row style={{ paddingHorizontal: 8, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: c.line, backgroundColor: c.paper }}>
        <IconButton name={isNew ? 'close' : 'chevron-back'} label={isNew ? 'Discard or leave' : 'Back'} onPress={isNew ? onClose : discard} />
        <Input
          value={draft.name}
          onChangeText={(name) => change({ name })}
          accessibilityLabel="Workout name"
          maxLength={100}
          selectTextOnFocus
          style={{ flex: 1, borderColor: 'transparent', backgroundColor: 'transparent', fontFamily: fonts.displayBold, fontSize: 22, paddingHorizontal: 4 }}
        />
        <Pressable
          onPress={() => setEditingTime((v) => !v)}
          accessibilityRole="button"
          accessibilityLabel={`Duration ${formatClock(seconds)}. Change it`}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 4, height: 40, paddingHorizontal: 10, borderRadius: 10, borderWidth: 1, borderColor: c.lineStrong, backgroundColor: c.surface }}
        >
          <Icon name="timer-outline" size={16} color={running ? c.green : c.inkSoft} />
          <T style={{ fontFamily: fonts.display, fontSize: 19, fontVariant: ['tabular-nums'] }}>{formatClock(seconds)}</T>
        </Pressable>
        <Button title={isNew ? 'Finish' : 'Save'} small busy={busy} onPress={finish} style={{ marginLeft: 6 }} />
      </Row>

      <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 48 }} keyboardShouldPersistTaps="handled">
        {editingTime && (
          <Card>
            <T v="label">Duration</T>
            <DurationInput label="Duration" value={seconds} onChange={(s) => change({ manualSeconds: s ?? 0 })} invalid={Boolean(fieldError(error, 'durationSeconds'))} />
            {isNew && draft.manualSeconds !== null && <Button title="Go back to the stopwatch" variant="link" onPress={() => change({ manualSeconds: null })} />}
          </Card>
        )}

        <ErrorBox error={error} />

        <Field label="Date" style={{ maxWidth: 220 }}>
          <DateField value={draft.date} onChange={(date) => change({ date })} label="Date" />
        </Field>

        {draft.exercises.length === 0 && <Empty>{isNew ? 'Add the first exercise. The stopwatch is already running.' : 'Add an exercise.'}</Empty>}

        {draft.exercises.map((x, i) => {
          const fromLibrary = x.exerciseId ? library.byId.get(x.exerciseId) : undefined
          return (
            <Card key={x.key} style={{ padding: 12, gap: 8 }}>
              <Row>
                <Pressable
                  onPress={() => fromLibrary && setInfo(fromLibrary)}
                  disabled={!fromLibrary}
                  style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 }}
                  accessibilityLabel={fromLibrary ? `${x.name}: how to do it` : x.name}
                >
                  <ExerciseThumb exercise={fromLibrary} />
                  <T v="strong" color={fromLibrary ? c.blue : c.ink} style={{ flex: 1, fontSize: 17 }}>
                    {x.name}
                  </T>
                </Pressable>
                <IconButton name="close" label={`Remove ${x.name}`} size={20} onPress={() => change({ exercises: draft.exercises.filter((e) => e.key !== x.key) })} />
              </Row>

              {x.kind === 'Strength' ? (
                <>
                  <Row gap={8} style={{ paddingHorizontal: 4 }}>
                    <T v="label" style={{ width: 32, textAlign: 'center' }}>Set</T>
                    <T v="label" style={{ flex: 1, textAlign: 'center' }}>kg</T>
                    <T v="label" style={{ flex: 1, textAlign: 'center' }}>Reps</T>
                    <View style={{ width: 48 }} />
                    <View style={{ width: 28 }} />
                  </Row>
                  {x.sets.map((s, j) => {
                    const canTick = s.done || Number(s.reps) > 0
                    return (
                      <Row key={j} gap={8} style={{ padding: 4, borderRadius: 10, backgroundColor: s.done ? c.green + '29' : 'transparent' }}>
                        <T v="num" color={c.inkSoft} style={{ width: 32, textAlign: 'center' }}>
                          {j + 1}
                        </T>
                        <Input
                          big
                          keyboardType="decimal-pad"
                          accessibilityLabel={`Set ${j + 1}, kg`}
                          placeholder="0"
                          value={s.weightKg}
                          onChangeText={(t) => changeSet(x.key, j, { weightKg: digitsOnly(t, true) })}
                          style={{ flex: 1, textAlign: 'center', minHeight: 44, paddingVertical: 4, borderColor: 'transparent', backgroundColor: s.done ? 'transparent' : c.surface2 }}
                        />
                        <Input
                          big
                          keyboardType="number-pad"
                          accessibilityLabel={`Set ${j + 1}, reps`}
                          placeholder="0"
                          value={s.reps}
                          onChangeText={(t) => changeSet(x.key, j, { reps: digitsOnly(t).slice(0, 4) })}
                          style={{ flex: 1, textAlign: 'center', minHeight: 44, paddingVertical: 4, borderColor: 'transparent', backgroundColor: s.done ? 'transparent' : c.surface2 }}
                        />
                        <Pressable
                          onPress={() => canTick && changeSet(x.key, j, { done: !s.done })}
                          disabled={!canTick}
                          accessibilityRole="checkbox"
                          accessibilityState={{ checked: s.done, disabled: !canTick }}
                          accessibilityLabel={`Set ${j + 1} done`}
                          style={{ width: 48, height: 42, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: s.done ? c.green : c.surface2, opacity: canTick ? 1 : 0.4 }}
                        >
                          <Icon name="checkmark" size={22} color={s.done ? c.onPlate : c.inkSoft} />
                        </Pressable>
                        <IconButton name="close" size={16} label={`Remove set ${j + 1}`} onPress={() => changeExercise(x.key, { sets: x.sets.filter((_, k) => k !== j) })} />
                      </Row>
                    )
                  })}
                  {fieldError(error, `exercises[${i}].sets`) ? <T v="small" color={c.danger}>{fieldError(error, `exercises[${i}].sets`)}</T> : null}
                  <Button title="Add set" icon="add" variant="secondary" small onPress={() => addSet(x)} />
                </>
              ) : (
                <View style={{ gap: 8 }}>
                  <T v="label">Time</T>
                  <DurationInput label={`${x.name} time`} value={x.seconds} onChange={(s) => changeExercise(x.key, { seconds: s })} />
                  <Field label="Distance (km)" style={{ maxWidth: 160 }}>
                    <Input big keyboardType="decimal-pad" placeholder="0" value={x.distanceKm} onChangeText={(t) => changeExercise(x.key, { distanceKm: digitsOnly(t, true) })} />
                  </Field>
                </View>
              )}
            </Card>
          )
        })}

        <Button title="Add exercise" icon="add" large onPress={() => setPicking(true)} />

        <Field label="Notes">
          <Input multiline value={draft.notes} onChangeText={(notes) => change({ notes })} maxLength={1000} style={{ minHeight: 64, textAlignVertical: 'top' }} />
        </Field>

        {unticked > 0 && <T v="muted">{unticked} set{unticked === 1 ? ' is' : 's are'} not ticked off and will be left out.</T>}

        <Row style={{ borderTopWidth: 1, borderTopColor: c.line, paddingTop: 12 }}>
          <Button title={isNew ? 'Finish workout' : 'Save changes'} onPress={finish} busy={busy} />
          <Button title={isNew ? 'Discard' : 'Cancel'} variant="secondary" onPress={discard} />
          {onDelete && (
            <View style={{ marginLeft: 'auto' }}>
              <Button title="Delete" variant="danger" onPress={onDelete} />
            </View>
          )}
        </Row>
      </ScrollView>

      <ExercisePicker visible={picking} onClose={() => setPicking(false)} onPick={addExercise} />
      <ExerciseDetailSheet exercise={info} onClose={() => setInfo(null)} />
    </SafeAreaView>
  )
}
