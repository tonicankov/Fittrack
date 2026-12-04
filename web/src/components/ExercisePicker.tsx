import { useEffect, useMemo, useState } from 'react'
import { categories, capitalize, imageUrl, loadExercises, searchExercises, type ExerciseCategory, type LibraryExercise } from '../lib/exercises'
import ExerciseDetail from './ExerciseDetail'
import { BarbellIcon, InfoIcon, PullUpIcon, RunIcon, SearchIcon } from './Icons'
import Sheet from './Sheet'

export function CategoryIcon({ category, size = 22 }: { category: ExerciseCategory; size?: number }) {
  if (category === 'cardio') return <RunIcon size={size} />
  if (category === 'calisthenics') return <PullUpIcon size={size} />
  return <BarbellIcon size={size} />
}

/** The exercise's photo as a small round icon, or its category icon when it has no photo. */
export function ExerciseThumb({ exercise }: { exercise: LibraryExercise | undefined }) {
  if (exercise?.images[0]) {
    return (
      <span className="thumb" data-category={exercise.category}>
        <img src={imageUrl(exercise.images[0])} alt="" loading="lazy" />
      </span>
    )
  }
  return (
    <span className="thumb" data-category={exercise?.category ?? 'strength'}>
      <CategoryIcon category={exercise?.category ?? 'strength'} />
    </span>
  )
}

/** The library as a map from id, for looking up exercises of saved workouts. */
export function useExerciseLibrary() {
  const [list, setList] = useState<LibraryExercise[]>([])
  const [error, setError] = useState<unknown>(null)
  useEffect(() => {
    let cancelled = false
    loadExercises()
      .then((l) => !cancelled && setList(l))
      .catch((e) => !cancelled && setError(e))
    return () => {
      cancelled = true
    }
  }, [])
  const byId = useMemo(() => new Map(list.map((x) => [x.id, x])), [list])
  return { list, byId, error }
}

interface Props {
  open: boolean
  onClose: () => void
  onPick: (exercise: LibraryExercise) => void
}

export default function ExercisePicker({ open, onClose, onPick }: Props) {
  const { list, error } = useExerciseLibrary()
  const [category, setCategory] = useState<ExerciseCategory>('strength')
  const [text, setText] = useState('')
  const [info, setInfo] = useState<LibraryExercise | null>(null)

  const results = useMemo(() => searchExercises(list, text, category), [list, text, category])

  const toolbar = (
    <>
      <div className="segmented segmented-icons" role="group" aria-label="Category">
        {categories.map((c) => (
          <button key={c.value} type="button" aria-pressed={category === c.value} onClick={() => setCategory(c.value)}>
            <CategoryIcon category={c.value} size={18} />
            {c.label}
          </button>
        ))}
      </div>
      <label className="search">
        <SearchIcon size={18} />
        <input
          type="search"
          placeholder="Search by name or muscle"
          aria-label="Search exercises"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </label>
    </>
  )

  return (
    <>
      <Sheet title="Add exercise" open={open} onClose={onClose} toolbar={toolbar}>
        {error ? <p className="muted">The exercise list did not load. Check your connection and try again.</p> : null}
        {!error && list.length === 0 && <p className="muted">Loading exercises…</p>}
        {list.length > 0 && results.length === 0 && <p className="muted">No exercise matches “{text}”.</p>}
        <ul className="picker-list">
          {results.map((x) => (
            <li key={x.id}>
              <button type="button" className="picker-item" onClick={() => onPick(x)}>
                <ExerciseThumb exercise={x} />
                <span className="picker-text">
                  <span className="picker-name">{x.name}</span>
                  <span className="picker-meta">
                    {capitalize(x.primary.join(', '))}
                    {x.equipment && x.equipment !== 'body only' && x.equipment !== 'other' ? ` (${x.equipment})` : ''}
                  </span>
                </span>
              </button>
              <button type="button" className="icon-btn" aria-label={`How to do ${x.name}`} onClick={() => setInfo(x)}>
                <InfoIcon />
              </button>
            </li>
          ))}
        </ul>
      </Sheet>
      <Sheet title={info?.name ?? ''} open={info !== null} onClose={() => setInfo(null)}>
        {info && (
          <>
            <ExerciseDetail exercise={info} />
            <div className="sheet-actions">
              <button
                type="button"
                className="btn"
                onClick={() => {
                  onPick(info)
                  setInfo(null)
                }}
              >
                Add {info.name}
              </button>
            </div>
          </>
        )}
      </Sheet>
    </>
  )
}
