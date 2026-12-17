import { useFocusEffect } from 'expo-router'
import { useCallback, useState } from 'react'
import { Alert, Pressable, Switch, View } from 'react-native'
import { api, fieldError, query } from '../../lib/api'
import { addDays, formatDate, noonOf, parseNumber, searchFoods, toDateString, today, type DailyTotals, type Meal, type MealType, type SavedFood } from '../../lib/shared'
import { fonts, useTheme } from '../../lib/theme'
import { useAsync } from '../../lib/useAsync'
import { useTargets } from '../../lib/useTargets'
import DateField from '../DateField'
import FoodLibrary, { FoodPreview } from '../FoodLibrary'
import TargetMeter, { nothingEaten } from '../TargetMeter'
import { Badge, Button, Card, digitsOnly, Empty, EntryCard, ErrorBox, Field, Icon, IconButton, Input, Notice, Row, Segmented, T } from '../ui'

const mealTypes: MealType[] = ['Breakfast', 'Lunch', 'Dinner', 'Snack']

function guessType(date = new Date()): MealType {
  const hour = date.getHours()
  if (hour < 11) return 'Breakfast'
  if (hour < 15) return 'Lunch'
  if (hour >= 17 && hour < 22) return 'Dinner'
  return 'Snack'
}

/** How many saved foods show as quick picks under the name; the rest are in My foods. */
const QUICK_PICKS = 6

const grams = (g: number | null) => (g == null ? '' : String(g))

const mealIcons = { Breakfast: 'sunny', Lunch: 'fast-food', Dinner: 'moon', Snack: 'nutrition' } as const

/** Asks before removing a saved food. */
function confirmForget(food: SavedFood, onRemove: () => Promise<void>) {
  Alert.alert(`Remove "${food.name}"?`, 'It is removed from your saved foods. Meals you logged with it stay.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Remove', style: 'destructive', onPress: () => void onRemove() },
  ])
}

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
  const c = useTheme()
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
  const suggestions = meal ? [] : searchFoods(foods, form.name).slice(0, QUICK_PICKS)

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

  function forget(food: SavedFood) {
    confirmForget(food, async () => {
      try {
        await api.delete(`/api/foods/${food.id}`)
        onFoodsChange()
      } catch (err) {
        setError(err)
      }
    })
  }

  const set = (key: keyof typeof form, decimals = true) => (text: string) => setForm({ ...form, [key]: key === 'name' ? text : digitsOnly(text, decimals) })

  async function submit() {
    const eatenAt = meal && toDateString(new Date(meal.eatenAt)) === day ? meal.eatenAt : noonOf(day)
    setBusy(true)
    setError(null)
    try {
      const body = {
        name: form.name,
        type: form.type,
        eatenAt,
        calories: parseNumber(form.calories),
        proteinG: parseNumber(form.proteinG),
        carbsG: parseNumber(form.carbsG),
        fatG: parseNumber(form.fatG),
      }
      if (meal) await api.put(`/api/meals/${meal.id}`, body)
      else await api.post('/api/meals', body)
      if (saveFood) {
        const { name, calories, proteinG, carbsG, fatG } = body
        await api.post('/api/foods', { name, calories, proteinG, carbsG, fatG })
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
    if (!meal) return
    try {
      await api.delete(`/api/meals/${meal.id}`)
      onDone()
    } catch (err) {
      setError(err)
    }
  }

  const box = (key: 'calories' | 'proteinG' | 'carbsG' | 'fatG', label: string, unit: string) => (
    <Field label={label} error={fieldError(error, key)} style={{ flex: 1 }}>
      <Input big keyboardType={key === 'calories' ? 'number-pad' : 'decimal-pad'} placeholder={unit} value={form[key]} onChangeText={set(key, key !== 'calories')} />
    </Field>
  )

  return (
    <Card>
      <ErrorBox error={error} />
      <Field label="What you ate" error={fieldError(error, 'name')}>
        <Input value={form.name} onChangeText={set('name')} placeholder="Oats with banana" maxLength={100} autoCorrect={false} />
      </Field>
      {suggestions.length > 0 && (
        <Row gap={8} style={{ flexWrap: 'wrap' }}>
          {suggestions.map((f) => (
            <View key={f.id} style={{ flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: c.lineStrong, borderRadius: 999, backgroundColor: c.surface2 }}>
              <Pressable onPress={() => pick(f)} accessibilityRole="button" accessibilityLabel={`Use ${f.name}`} style={{ paddingVertical: 7, paddingLeft: 12, paddingRight: 4, flexDirection: 'row', gap: 6 }}>
                <T v="strong" style={{ fontSize: 15 }}>
                  {f.name}
                </T>
                <T v="muted">{f.calories} kcal</T>
              </Pressable>
              <Pressable onPress={() => forget(f)} hitSlop={6} accessibilityRole="button" accessibilityLabel={`Remove ${f.name} from saved foods`} style={{ paddingHorizontal: 8, paddingVertical: 7 }}>
                <Icon name="close" size={14} color={c.inkSoft} />
              </Pressable>
            </View>
          ))}
        </Row>
      )}
      {!meal && foods.length > 0 && <Button title={`All my foods (${foods.length})`} icon="book-outline" small variant="secondary" style={{ alignSelf: 'flex-start' }} onPress={() => setLibraryOpen(true)} />}
      <FoodLibrary visible={libraryOpen} foods={foods} onClose={() => setLibraryOpen(false)} onPick={pick} onForget={forget} />
      <Segmented value={form.type} onChange={(type) => setForm({ ...form, type })} options={mealTypes.map((t) => ({ value: t, label: t }))} />
      <Row gap={8}>
        {box('calories', 'Calories', 'kcal')}
        {box('proteinG', 'Protein', 'g')}
      </Row>
      <Row gap={8}>
        {box('carbsG', 'Carbs', 'g')}
        {box('fatG', 'Fat', 'g')}
      </Row>
      <FoodPreview bar food={{ proteinG: parseNumber(form.proteinG), carbsG: parseNumber(form.carbsG), fatG: parseNumber(form.fatG) }} />
      <Row style={{ justifyContent: 'space-between' }}>
        <T v="strong">Save to my foods</T>
        <Switch value={saveFood} onValueChange={setSaveFood} trackColor={{ true: c.tint, false: c.lineStrong }} thumbColor={c.surface} />
      </Row>
      <Row>
        <Button title={meal ? 'Save changes' : 'Save'} onPress={submit} busy={busy} />
        <Button title="Cancel" variant="secondary" onPress={onDone} />
        {meal && (
          <View style={{ marginLeft: 'auto' }}>
            <Button title="Delete" variant="danger" onPress={remove} />
          </View>
        )}
      </Row>
    </Card>
  )
}

export default function FoodDay() {
  const c = useTheme()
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

  // Weight, steps or workouts may have changed on another screen
  const reloadTargets = targets.reload
  useFocusEffect(
    useCallback(() => {
      void reloadTargets()
    }, [reloadTargets]),
  )

  const done = () => {
    setEditing(null)
    setStartFood(undefined)
    void reload()
  }

  const forget = (food: SavedFood) =>
    confirmForget(food, async () => {
      await api.delete(`/api/foods/${food.id}`).catch(() => {})
      void foods.reload()
    })

  const totals = data?.totals
  const dayTargets = targets.data?.targetsOn(day) ?? null

  return (
    <View style={{ gap: 12 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <IconButton name="chevron-back" label="Previous day" onPress={() => setDay(addDays(day, -1))} />
        <DateField plain value={day} onChange={setDay} label="Day" />
        <IconButton name="chevron-forward" label="Next day" disabled={day >= today()} onPress={() => setDay(addDays(day, 1))} />
      </Row>

      {dayTargets ? (
        <Card>
          <TargetMeter targets={dayTargets} eaten={totals ?? nothingEaten} />
        </Card>
      ) : (
        targets.data && (
          <Notice>
            {targets.data.missing.length > 0
              ? `Add your ${targets.data.missing.join(', ')} under Me to get daily targets.`
              : 'Log your weight under Body to get daily targets.'}
          </Notice>
        )
      )}

      <ErrorBox error={error} />
      {editing === 'new' ? (
        <MealForm key={startFood?.id ?? 'new'} food={startFood} day={day} foods={foods.data ?? []} onFoodsChange={() => void foods.reload()} onDone={done} />
      ) : (
        <Row gap={8}>
          <Button title="Add food" icon="add" large style={{ flex: 1 }} onPress={() => setEditing('new')} />
          <Button title="My foods" icon="book-outline" large variant="secondary" onPress={() => setLibraryOpen(true)} />
        </Row>
      )}
      <FoodLibrary
        visible={libraryOpen}
        foods={foods.data ?? []}
        onClose={() => setLibraryOpen(false)}
        onPick={(f) => {
          setStartFood(f)
          setEditing('new')
        }}
        onForget={forget}
      />

      {!loading && data?.meals.length === 0 && editing !== 'new' && <Empty>{`Nothing logged for ${day === today() ? 'today' : formatDate(day)}.`}</Empty>}

      {mealTypes.map((type) => {
        const meals = data?.meals.filter((m) => m.type === type) ?? []
        if (meals.length === 0) return null
        return (
          <View key={type} style={{ gap: 8, marginTop: 8 }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Row gap={8}>
                <Badge name={mealIcons[type]} color={c.food} size={28} />
                <T v="h3">{type}</T>
              </Row>
              <T v="muted">{meals.reduce((n, m) => n + m.calories, 0)} kcal</T>
            </Row>
            {meals.map((meal) =>
              editing !== 'new' && editing?.id === meal.id ? (
                <MealForm key={meal.id} meal={meal} day={day} foods={foods.data ?? []} onFoodsChange={() => void foods.reload()} onDone={done} />
              ) : (
                <EntryCard key={meal.id} onPress={() => setEditing(meal)}>
                  <Row style={{ justifyContent: 'space-between' }}>
                    <T v="strong" numberOfLines={1} style={{ flex: 1 }}>
                      {meal.name}
                    </T>
                    <T style={{ fontFamily: fonts.semibold }} color={c.inkSoft}>
                      {meal.calories} kcal
                    </T>
                  </Row>
                  <FoodPreview food={meal} />
                </EntryCard>
              ),
            )}
          </View>
        )
      })}
    </View>
  )
}
