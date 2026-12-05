import { useFocusEffect } from 'expo-router'
import { useCallback, useState } from 'react'
import { Alert, Pressable, Switch, View } from 'react-native'
import { api, fieldError, query } from '../../lib/api'
import { addDays, formatDate, formatNumber, noonOf, parseNumber, toDateString, today, type DailyTotals, type Meal, type MealType, type SavedFood } from '../../lib/shared'
import { useTheme } from '../../lib/theme'
import { useAsync } from '../../lib/useAsync'
import { useTargets } from '../../lib/useTargets'
import DateField from '../DateField'
import TargetMeter from '../TargetMeter'
import { Button, Card, digitsOnly, Empty, EntryCard, ErrorBox, Field, Icon, IconButton, Input, Notice, Row, Segmented, T } from '../ui'

const mealTypes: MealType[] = ['Breakfast', 'Lunch', 'Dinner', 'Snack']

function guessType(date = new Date()): MealType {
  const hour = date.getHours()
  if (hour < 11) return 'Breakfast'
  if (hour < 15) return 'Lunch'
  if (hour >= 17 && hour < 22) return 'Dinner'
  return 'Snack'
}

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
  const c = useTheme()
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

  function forget(food: SavedFood) {
    Alert.alert(`Remove "${food.name}"?`, 'It is removed from your saved foods. Meals you logged with it stay.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.delete(`/api/foods/${food.id}`)
            onFoodsChange()
          } catch (err) {
            setError(err)
          }
        },
      },
    ])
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
    <Card kind="meal">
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
      <Segmented value={form.type} onChange={(type) => setForm({ ...form, type })} options={mealTypes.map((t) => ({ value: t, label: t }))} />
      <Row gap={8}>
        {box('calories', 'Calories', 'kcal')}
        {box('proteinG', 'Protein', 'g')}
      </Row>
      <Row gap={8}>
        {box('carbsG', 'Carbs', 'g')}
        {box('fatG', 'Fat', 'g')}
      </Row>
      <Row style={{ justifyContent: 'space-between' }}>
        <T v="strong">Save to my foods</T>
        <Switch value={saveFood} onValueChange={setSaveFood} trackColor={{ true: c.green, false: c.lineStrong }} thumbColor={c.surface} />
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

  // Weight, steps or workouts may have changed on another screen
  const reloadTargets = targets.reload
  useFocusEffect(
    useCallback(() => {
      void reloadTargets()
    }, [reloadTargets]),
  )

  const done = () => {
    setEditing(null)
    void reload()
  }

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
          <TargetMeter targets={dayTargets} calories={totals?.calories ?? 0} proteinG={totals?.proteinG ?? 0} />
          <Row gap={20}>
            <T v="muted">
              <T v="num">{formatNumber(totals?.carbsG ?? 0, 0)}</T> g carbs
            </T>
            <T v="muted">
              <T v="num">{formatNumber(totals?.fatG ?? 0, 0)}</T> g fat
            </T>
          </Row>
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
      {editing === 'new' ? <MealForm day={day} foods={foods.data ?? []} onFoodsChange={() => void foods.reload()} onDone={done} /> : <Button title="Add food" icon="add" large onPress={() => setEditing('new')} />}

      {!loading && data?.meals.length === 0 && editing !== 'new' && <Empty>{`Nothing logged for ${day === today() ? 'today' : formatDate(day)}.`}</Empty>}

      {mealTypes.map((type) => {
        const meals = data?.meals.filter((m) => m.type === type) ?? []
        if (meals.length === 0) return null
        return (
          <View key={type} style={{ gap: 8, marginTop: 8 }}>
            <Row style={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
              <T v="h3">{type}</T>
              <T v="muted">{meals.reduce((n, m) => n + m.calories, 0)} kcal</T>
            </Row>
            {meals.map((meal) =>
              editing !== 'new' && editing?.id === meal.id ? (
                <MealForm key={meal.id} meal={meal} day={day} foods={foods.data ?? []} onFoodsChange={() => void foods.reload()} onDone={done} />
              ) : (
                <EntryCard key={meal.id} kind="meal" onPress={() => setEditing(meal)}>
                  <Row style={{ justifyContent: 'space-between' }}>
                    <T v="strong" numberOfLines={1} style={{ flex: 1 }}>
                      {meal.name}
                    </T>
                    <T v="muted">
                      {meal.calories} kcal{meal.proteinG != null ? `, ${formatNumber(meal.proteinG)} g protein` : ''}
                    </T>
                  </Row>
                </EntryCard>
              ),
            )}
          </View>
        )
      })}
    </View>
  )
}
