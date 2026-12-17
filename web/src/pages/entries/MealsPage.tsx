import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { api, query } from '../../api/client'
import type { DailyTotals, Meal, MealType, SavedFood } from '../../api/types'
import FoodLibrary, { FoodPreview } from '../../components/FoodLibrary'
import { Empty, ErrorAlert, Field, fieldError } from '../../components/Form'
import { BookIcon, ChevronLeftIcon, ChevronRightIcon, CloseIcon, PlusIcon, UtensilsIcon } from '../../components/Icons'
import TargetMeter, { nothingEaten } from '../../components/TargetMeter'
import { addDays, formatDate, formatNumber, noonOf, parseNumber, toDateString, today } from '../../lib/format'
import { searchFoods } from '../../lib/foods'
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

/** How many saved foods show as quick picks under the name; the rest are in My foods. */
const QUICK_PICKS = 6

const grams = (g: number | null) => (g == null ? '' : String(g))

interface MealFormProps {
  meal?: Meal
  /** A saved food to start from, picked in My foods. */
  food?: SavedFood
  day: string
  foods: SavedFood[]
  onFoodsChange: () => void
  onDone: () => void
}

function MealForm({ meal, food, day, foods, onFoodsChange, onDone }: MealFormProps) {
  const start = meal ?? food
  const [form, setForm] = useState({
    name: start?.name ?? '',
    type: meal?.type ?? guessType(),
    calories: start ? String(start.calories) : '',
    proteinG: grams(start?.proteinG ?? null),
    carbsG: grams(start?.carbsG ?? null),
    fatG: grams(start?.fatG ?? null),
  })
  const [saveFood, setSaveFood] = useState(!meal)
  const [libraryOpen, setLibraryOpen] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)
  const matches = meal ? [] : searchFoods(foods, form.name)
  const suggestions = matches.slice(0, QUICK_PICKS)

  function pick(food: SavedFood) {
    setForm({
      ...form,
      name: food.name,
      calories: String(food.calories),
      proteinG: grams(food.proteinG),
      carbsG: grams(food.carbsG),
      fatG: grams(food.fatG),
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
      {!meal && foods.length > 0 && (
        <button type="button" className="btn btn-secondary btn-small food-more" onClick={() => setLibraryOpen(true)}>
          <BookIcon size={16} /> All my foods ({foods.length})
        </button>
      )}
      <FoodLibrary open={libraryOpen} foods={foods} onClose={() => setLibraryOpen(false)} onPick={pick} onForget={forget} />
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
      <FoodPreview
        bar
        food={{ calories: parseNumber(form.calories) ?? 0, proteinG: parseNumber(form.proteinG), carbsG: parseNumber(form.carbsG), fatG: parseNumber(form.fatG) }}
      />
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
  const [startFood, setStartFood] = useState<SavedFood | undefined>()
  const [libraryOpen, setLibraryOpen] = useState(false)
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
    setStartFood(undefined)
    void reload()
  }

  async function forget(food: SavedFood) {
    if (!confirm(`Remove "${food.name}" from your saved foods?`)) return
    await api.delete(`/api/foods/${food.id}`)
    void foods.reload()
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
        <MealForm key={startFood?.id ?? 'new'} food={startFood} day={day} foods={foods.data ?? []} onFoodsChange={() => void foods.reload()} onDone={done} />
      ) : (
        <div className="food-toolbar">
          <button className="btn btn-large" onClick={() => setEditing('new')}>
            <PlusIcon size={20} /> Add food
          </button>
          <button className="btn btn-secondary btn-large" onClick={() => setLibraryOpen(true)}>
            <BookIcon size={20} /> My foods
          </button>
        </div>
      )}
      <FoodLibrary
        open={libraryOpen}
        foods={foods.data ?? []}
        onClose={() => setLibraryOpen(false)}
        onPick={(f) => {
          setStartFood(f)
          setEditing('new')
        }}
        onForget={(f) => void forget(f)}
      />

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
                    <button type="button" className="entry entry-button meal-entry" data-kind="meal" onClick={() => setEditing(meal)}>
                      <span className="badge-icon">
                        <UtensilsIcon size={18} />
                      </span>
                      <span className="meal-entry-text">
                        <span className="entry-title">{meal.name}</span>
                        <FoodPreview food={meal} />
                      </span>
                      <span className="food-item-kcal">{meal.calories} kcal</span>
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
