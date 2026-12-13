import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { api, query } from '../../api/client'
import type { DailyTotals, Meal, MealType, SavedFood } from '../../api/types'
import { Empty, ErrorAlert, Field, fieldError } from '../../components/Form'
import { ChevronLeftIcon, ChevronRightIcon, CloseIcon, PlusIcon } from '../../components/Icons'
import TargetMeter, { nothingEaten } from '../../components/TargetMeter'
import { addDays, formatDate, formatNumber, noonOf, parseNumber, toDateString, today } from '../../lib/format'
import { useAsync } from '../../lib/useAsync'
import { useTargets } from '../../lib/useTargets'

const mealTypes: MealType[] = ['Breakfast', 'Lunch', 'Dinner', 'Snack']

/** A sensible meal type for the current time of day. */
function guessType(date = new Date()): MealType {
  const hour = date.getHours()
  if (hour < 11) return 'Breakfast'
  if (hour < 15) return 'Lunch'
  if (hour >= 17 && hour < 22) return 'Dinner'
  return 'Snack'
}

const numeric = (value: string) => value.replace(/[^\d.,]/g, '')

/** Saved foods that match what is typed, most recently used first; the recent ones when nothing is typed. */
function matchingFoods(foods: SavedFood[], text: string): SavedFood[] {
  const words = text.toLowerCase().split(/\s+/).filter(Boolean)
  return foods.filter((f) => words.every((w) => f.name.toLowerCase().includes(w))).slice(0, 6)
}

interface MealFormProps {
  meal?: Meal
  day: string
  foods: SavedFood[]
  onFoodsChange: () => void
  onDone: () => void
}

function MealForm({ meal, day, foods, onFoodsChange, onDone }: MealFormProps) {
  const [form, setForm] = useState({
    name: meal?.name ?? '',
    type: meal?.type ?? guessType(),
    calories: meal ? String(meal.calories) : '',
    proteinG: meal?.proteinG == null ? '' : String(meal.proteinG),
    carbsG: meal?.carbsG == null ? '' : String(meal.carbsG),
    fatG: meal?.fatG == null ? '' : String(meal.fatG),
  })
  const [saveFood, setSaveFood] = useState(!meal)
  const [error, setError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)
  const suggestions = meal ? [] : matchingFoods(foods, form.name)

  function pick(food: SavedFood) {
    setForm({
      ...form,
      name: food.name,
      calories: String(food.calories),
      proteinG: food.proteinG == null ? '' : String(food.proteinG),
      carbsG: food.carbsG == null ? '' : String(food.carbsG),
      fatG: food.fatG == null ? '' : String(food.fatG),
    })
  }

  async function forget(food: SavedFood) {
    if (!confirm(`Remove "${food.name}" from your saved foods?`)) return
    try {
      await api.delete(`/api/foods/${food.id}`)
      onFoodsChange()
    } catch (err) {
      setError(err)
    }
  }

  const set = (key: keyof typeof form, clean: (v: string) => string = (v) => v) => (e: { target: { value: string } }) =>
    setForm({ ...form, [key]: clean(e.target.value) })

  async function submit(event: FormEvent) {
    event.preventDefault()
    // Only the day matters; keep the original moment when the day did not change
    const eatenAt = meal && toDateString(new Date(meal.eatenAt)) === day ? meal.eatenAt : noonOf(day)
    const body = {
      name: form.name,
      type: form.type,
      eatenAt,
      calories: parseNumber(form.calories),
      proteinG: parseNumber(form.proteinG),
      carbsG: parseNumber(form.carbsG),
      fatG: parseNumber(form.fatG),
    }
    setBusy(true)
    setError(null)
    try {
      if (meal) await api.put<Meal>(`/api/meals/${meal.id}`, body)
      else await api.post<Meal>('/api/meals', body)
      if (saveFood) {
        const { name, calories, proteinG, carbsG, fatG } = body
        await api.post<SavedFood>('/api/foods', { name, calories, proteinG, carbsG, fatG })
        onFoodsChange()
      }
      onDone()
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }

  async function remove() {
    if (!meal || !confirm(`Delete "${meal.name}"?`)) return
    try {
      await api.delete(`/api/meals/${meal.id}`)
      onDone()
    } catch (err) {
      setError(err)
    }
  }

  return (
    <form className="card form" onSubmit={submit} data-kind="meal">
      <ErrorAlert error={error} />
      <Field label="What you ate" error={fieldError(error, 'name')}>
        {(p) => <input {...p} required maxLength={100} placeholder="Oats with banana" autoComplete="off" value={form.name} onChange={set('name')} />}
      </Field>
      {suggestions.length > 0 && (
        <div className="food-suggestions" role="group" aria-label="Your saved foods">
          {suggestions.map((f) => (
            <span key={f.id} className="food-chip">
              <button type="button" className="food-pick" onClick={() => pick(f)}>
                <strong>{f.name}</strong>
                <span>{f.calories} kcal</span>
              </button>
              <button type="button" className="food-forget" aria-label={`Remove ${f.name} from saved foods`} onClick={() => forget(f)}>
                <CloseIcon size={12} />
              </button>
            </span>
          ))}
        </div>
      )}
      <div className="segmented" role="group" aria-label="Meal">
        {mealTypes.map((t) => (
          <button key={t} type="button" aria-pressed={form.type === t} onClick={() => setForm({ ...form, type: t })}>
            {t}
          </button>
        ))}
      </div>
      <div className="form-row form-row-4">
        <Field label="Calories" error={fieldError(error, 'calories')}>
          {(p) => <input {...p} inputMode="numeric" required placeholder="kcal" value={form.calories} onChange={set('calories', (v) => v.replace(/\D/g, ''))} />}
        </Field>
        <Field label="Protein" error={fieldError(error, 'proteinG')}>
          {(p) => <input {...p} inputMode="decimal" placeholder="g" value={form.proteinG} onChange={set('proteinG', numeric)} />}
        </Field>
        <Field label="Carbs" error={fieldError(error, 'carbsG')}>
          {(p) => <input {...p} inputMode="decimal" placeholder="g" value={form.carbsG} onChange={set('carbsG', numeric)} />}
        </Field>
        <Field label="Fat" error={fieldError(error, 'fatG')}>
          {(p) => <input {...p} inputMode="decimal" placeholder="g" value={form.fatG} onChange={set('fatG', numeric)} />}
        </Field>
      </div>
      <label className="switch">
        <input type="checkbox" checked={saveFood} onChange={(e) => setSaveFood(e.target.checked)} />
        <span>Save to my foods</span>
      </label>
      <div className="actions">
        <button className="btn" type="submit" disabled={busy}>
          {busy ? 'Saving…' : meal ? 'Save changes' : 'Save meal'}
        </button>
        <button className="btn btn-secondary" type="button" onClick={onDone}>
          Cancel
        </button>
        {meal && (
          <button className="btn btn-danger btn-push" type="button" onClick={remove}>
            Delete
          </button>
        )}
      </div>
    </form>
  )
}

export default function MealsPage() {
  const [day, setDay] = useState(today())
  const [editing, setEditing] = useState<Meal | 'new' | null>(null)
  const targets = useTargets(day, day)
  const foods = useAsync(() => api.get<SavedFood[]>('/api/foods'), [])
  const { data, reload, loading, error } = useAsync(async () => {
    const [meals, totals] = await Promise.all([
      api.get<Meal[]>(`/api/meals${query({ date: day })}`),
      api.get<DailyTotals[]>(`/api/meals/daily-totals${query({ from: day, to: day })}`),
    ])
    return { meals, totals: totals[0] ?? null }
  }, [day])

  const done = () => {
    setEditing(null)
    void reload()
  }

  const totals = data?.totals
  const dayTargets = targets.data?.targetsOn(day) ?? null

  return (
    <>
      <div className="day-switch">
        <button className="icon-btn" onClick={() => setDay(addDays(day, -1))} aria-label="Previous day">
          <ChevronLeftIcon />
        </button>
        <label className="day-label">
          <span>{day === today() ? 'Today' : formatDate(day)}</span>
          <input type="date" aria-label="Day" value={day} max={today()} onChange={(e) => e.target.value && setDay(e.target.value)} />
        </label>
        <button className="icon-btn" onClick={() => setDay(addDays(day, 1))} disabled={day >= today()} aria-label="Next day">
          <ChevronRightIcon />
        </button>
      </div>

      {dayTargets ? (
        <section className="card">
          <TargetMeter targets={dayTargets} eaten={totals ?? nothingEaten} />
        </section>
      ) : (
        targets.data && (
          <p className="hint-card">
            {targets.data.missing.length > 0 ? (
              <>
                Add your {targets.data.missing.join(', ')} in <Link to="/settings">Me</Link> to get daily targets.
              </>
            ) : (
              <>
                <Link to="/log/body">Log your weight</Link> to get daily targets.
              </>
            )}
          </p>
        )
      )}

      {!dayTargets && totals && (
        <div className="macros">
          <span>
            <strong>{formatNumber(totals.calories, 0)}</strong> kcal
          </span>
          <span>
            <strong>{formatNumber(totals.proteinG, 0)}</strong> g protein
          </span>
          <span>
            <strong>{formatNumber(totals.carbsG, 0)}</strong> g carbs
          </span>
          <span>
            <strong>{formatNumber(totals.fatG, 0)}</strong> g fat
          </span>
        </div>
      )}

      <ErrorAlert error={error} />
      {editing === 'new' ? (
        <MealForm day={day} foods={foods.data ?? []} onFoodsChange={() => void foods.reload()} onDone={done} />
      ) : (
        <button className="btn btn-block btn-large" onClick={() => setEditing('new')}>
          <PlusIcon size={20} /> Add food
        </button>
      )}

      {!loading && data?.meals.length === 0 && editing !== 'new' && (
        <Empty>
          <p>Nothing logged for {day === today() ? 'today' : formatDate(day)}.</p>
        </Empty>
      )}

      {mealTypes.map((type) => {
        const meals = data?.meals.filter((m) => m.type === type) ?? []
        if (meals.length === 0) return null
        return (
          <section key={type} className="meal-group">
            <h3>
              {type}
              <span className="muted">{meals.reduce((n, m) => n + m.calories, 0)} kcal</span>
            </h3>
            <ul className="entries">
              {meals.map((meal) =>
                editing !== 'new' && editing?.id === meal.id ? (
                  <li key={meal.id}>
                    <MealForm meal={meal} day={day} foods={foods.data ?? []} onFoodsChange={() => void foods.reload()} onDone={done} />
                  </li>
                ) : (
                  <li key={meal.id}>
                    <button type="button" className="entry entry-button" data-kind="meal" onClick={() => setEditing(meal)}>
                      <span className="entry-title">{meal.name}</span>
                      <span className="entry-meta">
                        {meal.calories} kcal{meal.proteinG != null && `, ${formatNumber(meal.proteinG)} g protein`}
                      </span>
                    </button>
                  </li>
                ),
              )}
            </ul>
          </section>
        )
      })}
    </>
  )
}
