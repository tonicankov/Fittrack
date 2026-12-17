import { useEffect, useMemo, useState } from 'react'
import { FlatList, Image, Pressable, View } from 'react-native'
import { API_BASE } from '../lib/config'
import { capitalize, categories, imageUrl, loadExercises, searchExercises, type ExerciseCategory, type LibraryExercise } from '../lib/shared'
import { useTheme } from '../lib/theme'
import BodyMap from './BodyMap'
import Sheet from './Sheet'
import { Button, Icon, IconButton, Input, Row, T, type IconName } from './ui'

const categoryIcon: Record<ExerciseCategory, IconName> = {
  strength: 'barbell-outline',
  calisthenics: 'body-outline',
  cardio: 'walk-outline',
}

/** The library, loaded once from the server, as a list and a lookup by id. */
export function useExerciseLibrary() {
  const [list, setList] = useState<LibraryExercise[]>([])
  const [error, setError] = useState<unknown>(null)
  useEffect(() => {
    let cancelled = false
    loadExercises(API_BASE)
      .then((l) => !cancelled && setList(l))
      .catch((e) => !cancelled && setError(e))
    return () => {
      cancelled = true
    }
  }, [])
  const byId = useMemo(() => new Map(list.map((x) => [x.id, x])), [list])
  return { list, byId, error }
}

/** The exercise's photo as a small round icon, or its category icon without a photo. */
export function ExerciseThumb({ exercise, size = 44 }: { exercise: LibraryExercise | undefined; size?: number }) {
  const c = useTheme()
  const category = exercise?.category ?? 'strength'
  const color = category === 'cardio' ? c.kcal : category === 'calisthenics' ? c.carbs : c.workout
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        overflow: 'hidden',
        backgroundColor: '#ffffff',
        borderWidth: 1,
        borderColor: c.line,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {exercise?.images[0] ? (
        <Image source={{ uri: imageUrl(exercise.images[0]) }} style={{ width: size, height: size }} />
      ) : (
        <Icon name={categoryIcon[category]} color={color} size={size * 0.5} />
      )}
    </View>
  )
}

/** Start and end photos shown in turn, so they play as the movement. */
function Movement({ exercise }: { exercise: LibraryExercise }) {
  const c = useTheme()
  const [frame, setFrame] = useState(0)
  useEffect(() => {
    if (exercise.images.length < 2) return
    const timer = setInterval(() => setFrame((f) => (f + 1) % exercise.images.length), 900)
    return () => clearInterval(timer)
  }, [exercise])

  if (exercise.images.length === 0) {
    return (
      <View style={{ height: 120, borderRadius: 16, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={categoryIcon[exercise.category]} size={56} color={c.inkFaint} />
      </View>
    )
  }
  return (
    <View style={{ aspectRatio: 4 / 3, borderRadius: 16, overflow: 'hidden', backgroundColor: '#ffffff' }}>
      {exercise.images.map((src, i) => (
        <Image
          key={src}
          source={{ uri: imageUrl(src) }}
          resizeMode="contain"
          accessibilityLabel={i === 0 ? `${exercise.name}, start position` : undefined}
          style={{ position: 'absolute', width: '100%', height: '100%', opacity: i === frame ? 1 : 0 }}
        />
      ))}
    </View>
  )
}

export function ExerciseDetail({ exercise }: { exercise: LibraryExercise }) {
  const c = useTheme()
  const tagColor = exercise.category === 'cardio' ? c.kcal : exercise.category === 'calisthenics' ? c.carbs : c.workout
  const tag = (text: string, color?: string) => (
    <View key={text} style={{ paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999, backgroundColor: color ?? c.surface2, borderWidth: color ? 0 : 1, borderColor: c.line }}>
      <T v="label" color={color ? c.onPlate : c.ink}>
        {text}
      </T>
    </View>
  )
  return (
    <View style={{ gap: 16 }}>
      <Movement exercise={exercise} />
      <Row style={{ flexWrap: 'wrap' }}>
        {tag(capitalize(exercise.category), tagColor)}
        {exercise.equipment ? tag(capitalize(exercise.equipment)) : null}
        {tag(capitalize(exercise.level))}
      </Row>
      <View style={{ gap: 8 }}>
        <T v="h3">Muscles</T>
        <Row gap={12}>
          <BodyMap primary={exercise.primary} secondary={exercise.secondary} width={200} />
          <View style={{ flex: 1, gap: 8 }}>
            <View>
              <Row gap={6}>
                <View style={{ width: 12, height: 12, borderRadius: 3, backgroundColor: c.kcal }} />
                <T v="label">Main</T>
              </Row>
              <T>{exercise.primary.map(capitalize).join(', ') || '–'}</T>
            </View>
            {exercise.secondary.length > 0 && (
              <View>
                <Row gap={6}>
                  <View style={{ width: 12, height: 12, borderRadius: 3, backgroundColor: c.muscleSecondary }} />
                  <T v="label">Also</T>
                </Row>
                <T>{exercise.secondary.map(capitalize).join(', ')}</T>
              </View>
            )}
          </View>
        </Row>
      </View>
      <View style={{ gap: 8 }}>
        <T v="h3">How to do it</T>
        {exercise.instructions.map((step, i) => (
          <Row key={i} gap={10} style={{ alignItems: 'flex-start' }}>
            <T v="num" color={c.inkSoft} style={{ width: 20 }}>
              {i + 1}
            </T>
            <T style={{ flex: 1 }}>{step}</T>
          </Row>
        ))}
      </View>
    </View>
  )
}

export function ExerciseDetailSheet({ exercise, onClose, onAdd }: { exercise: LibraryExercise | null; onClose: () => void; onAdd?: (x: LibraryExercise) => void }) {
  return (
    <Sheet
      title={exercise?.name ?? ''}
      visible={exercise !== null}
      onClose={onClose}
      footer={exercise && onAdd ? <Button title={`Add ${exercise.name}`} onPress={() => onAdd(exercise)} /> : undefined}
    >
      {exercise && <ExerciseDetail exercise={exercise} />}
    </Sheet>
  )
}

export function ExercisePicker({ visible, onClose, onPick }: { visible: boolean; onClose: () => void; onPick: (x: LibraryExercise) => void }) {
  const c = useTheme()
  const { list, error } = useExerciseLibrary()
  const [category, setCategory] = useState<ExerciseCategory>('strength')
  const [text, setText] = useState('')
  const [info, setInfo] = useState<LibraryExercise | null>(null)
  const results = useMemo(() => searchExercises(list, text, category), [list, text, category])

  const toolbar = (
    <>
      <View style={{ flexDirection: 'row', backgroundColor: c.surface2, borderRadius: 12, padding: 4, gap: 4 }}>
        {categories.map((cat) => {
          const active = cat.value === category
          return (
            <Pressable
              key={cat.value}
              onPress={() => setCategory(cat.value)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, paddingVertical: 8, borderRadius: 9, backgroundColor: active ? c.surface : 'transparent' }}
            >
              <Icon name={categoryIcon[cat.value]} size={16} color={active ? c.ink : c.inkSoft} />
              <T v="label" color={active ? c.ink : c.inkSoft}>
                {cat.label}
              </T>
            </Pressable>
          )
        })}
      </View>
      <Input placeholder="Search by name or muscle" value={text} onChangeText={setText} autoCorrect={false} accessibilityLabel="Search exercises" />
    </>
  )

  return (
    <Sheet title="Add exercise" visible={visible} onClose={onClose} toolbar={toolbar} noScroll>
      {error ? (
        <T v="muted" style={{ padding: 16 }}>
          The exercise list did not load. Check your connection and try again.
        </T>
      ) : list.length === 0 ? (
        <T v="muted" style={{ padding: 16 }}>
          Loading exercises…
        </T>
      ) : (
        <FlatList
          data={results}
          keyExtractor={(x) => x.id}
          keyboardShouldPersistTaps="handled"
          initialNumToRender={15}
          ListEmptyComponent={<T v="muted" style={{ padding: 16 }}>{`No exercise matches “${text}”.`}</T>}
          renderItem={({ item: x }) => (
            <Row style={{ paddingLeft: 16, paddingRight: 8, borderBottomWidth: 1, borderBottomColor: c.line }}>
              <Pressable onPress={() => onPick(x)} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 }} accessibilityRole="button" accessibilityLabel={`Add ${x.name}`}>
                <ExerciseThumb exercise={x} />
                <View style={{ flex: 1 }}>
                  <T v="strong" numberOfLines={1}>
                    {x.name}
                  </T>
                  <T v="small" numberOfLines={1}>
                    {capitalize(x.primary.join(', '))}
                    {x.equipment && x.equipment !== 'body only' && x.equipment !== 'other' ? ` (${x.equipment})` : ''}
                  </T>
                </View>
              </Pressable>
              <IconButton name="information-circle-outline" label={`How to do ${x.name}`} onPress={() => setInfo(x)} />
            </Row>
          )}
        />
      )}
      <ExerciseDetailSheet
        exercise={info}
        onClose={() => setInfo(null)}
        onAdd={(x) => {
          setInfo(null)
          onPick(x)
        }}
      />
    </Sheet>
  )
}
