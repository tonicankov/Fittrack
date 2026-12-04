import { useEffect, useState } from 'react'
import { capitalize, imageUrl, type LibraryExercise } from '../lib/exercises'
import BodyMap from './BodyMap'
import { CategoryIcon } from './ExercisePicker'

/** Start and end photos shown in turn, so they play as the movement. */
function Movement({ exercise }: { exercise: LibraryExercise }) {
  const [frame, setFrame] = useState(0)
  const reduceMotion = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

  useEffect(() => {
    if (exercise.images.length < 2 || reduceMotion) return
    const timer = window.setInterval(() => setFrame((f) => (f + 1) % exercise.images.length), 900)
    return () => window.clearInterval(timer)
  }, [exercise, reduceMotion])

  if (exercise.images.length === 0) {
    return (
      <div className="movement movement-empty">
        <CategoryIcon category={exercise.category} size={56} />
      </div>
    )
  }

  if (reduceMotion) {
    return (
      <div className="movement movement-pair">
        {exercise.images.map((src, i) => (
          <img key={src} src={imageUrl(src)} alt={i === 0 ? 'Start position' : 'End position'} />
        ))}
      </div>
    )
  }

  return (
    <div className="movement">
      {exercise.images.map((src, i) => (
        <img
          key={src}
          src={imageUrl(src)}
          alt={i === 0 ? `${exercise.name}, start position` : ''}
          className={i === frame ? 'is-shown' : ''}
        />
      ))}
    </div>
  )
}

export default function ExerciseDetail({ exercise }: { exercise: LibraryExercise }) {
  return (
    <div className="exercise-detail">
      <Movement exercise={exercise} />

      <div className="tag-row">
        <span className="tag" data-category={exercise.category}>
          {capitalize(exercise.category)}
        </span>
        {exercise.equipment && <span className="tag">{capitalize(exercise.equipment)}</span>}
        <span className="tag">{capitalize(exercise.level)}</span>
      </div>

      <section>
        <h3>Muscles</h3>
        <div className="muscles">
          <BodyMap primary={exercise.primary} secondary={exercise.secondary} />
          <dl className="muscle-list">
            <dt>
              <span className="swatch swatch-primary" aria-hidden="true" /> Main
            </dt>
            <dd>{exercise.primary.map(capitalize).join(', ') || '–'}</dd>
            {exercise.secondary.length > 0 && (
              <>
                <dt>
                  <span className="swatch swatch-secondary" aria-hidden="true" /> Also
                </dt>
                <dd>{exercise.secondary.map(capitalize).join(', ')}</dd>
              </>
            )}
          </dl>
        </div>
      </section>

      <section>
        <h3>How to do it</h3>
        <ol className="steps">
          {exercise.instructions.map((step, i) => (
            <li key={i}>{step}</li>
          ))}
        </ol>
      </section>
    </div>
  )
}
