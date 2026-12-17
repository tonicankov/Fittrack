import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { formatNumber, macroSplit, searchFoods, type SavedFood } from '../lib/shared'
import { fonts, useTheme } from '../lib/theme'
import Sheet from './Sheet'
import { Badge, Chip, Empty, IconButton, Input, Row, T } from './ui'

const grams = (g: number | null) => (g == null ? '–' : formatNumber(g, 0))

/** The macros as small labels; with `bar`, also a bar of where the calories come from. */
export function FoodPreview({ food, bar = false }: { food: Pick<SavedFood, 'proteinG' | 'carbsG' | 'fatG'>; bar?: boolean }) {
  const c = useTheme()
  const split = macroSplit(food)
  return (
    <View style={{ gap: 6 }}>
      <Row gap={6} style={{ flexWrap: 'wrap' }}>
        <Chip color={c.protein}>{grams(food.proteinG)} g protein</Chip>
        <Chip color={c.carbs}>{grams(food.carbsG)} g carbs</Chip>
        <Chip color={c.fat}>{grams(food.fatG)} g fat</Chip>
      </Row>
      {bar && split && (
        <View style={{ flexDirection: 'row', height: 6, borderRadius: 3, overflow: 'hidden', gap: 2 }}>
          <View style={{ flex: split.protein, backgroundColor: c.protein }} />
          <View style={{ flex: split.carbs, backgroundColor: c.carbs }} />
          <View style={{ flex: split.fat, backgroundColor: c.fat }} />
        </View>
      )}
    </View>
  )
}

interface Props {
  visible: boolean
  foods: SavedFood[]
  onClose: () => void
  onPick: (food: SavedFood) => void
  onForget: (food: SavedFood) => void
}

/** Every saved food, searchable. Picking one fills in the meal form. */
export default function FoodLibrary({ visible, foods, onClose, onPick, onForget }: Props) {
  const c = useTheme()
  const [text, setText] = useState('')
  const shown = searchFoods(foods, text)
  return (
    <Sheet
      title={`My foods (${foods.length})`}
      visible={visible}
      onClose={onClose}
      toolbar={foods.length > 0 ? <Input value={text} onChangeText={setText} placeholder="Search my foods" autoCorrect={false} /> : undefined}
    >
      {foods.length === 0 ? (
        <Empty>
          <Badge name="book" color={c.food} />
          <T v="muted" style={{ textAlign: 'center' }}>
            No saved foods yet. Turn on “Save to my foods” when you add a meal and it shows up here.
          </T>
        </Empty>
      ) : shown.length === 0 ? (
        <T v="muted">No saved food matches “{text}”.</T>
      ) : (
        shown.map((f) => (
          <Row key={f.id} gap={12} style={{ padding: 12, borderRadius: 14, backgroundColor: c.fill }}>
            <Badge name="nutrition" color={c.food} />
            <Pressable
              style={{ flex: 1, gap: 6 }}
              accessibilityRole="button"
              accessibilityLabel={`Use ${f.name}`}
              onPress={() => {
                onPick(f)
                onClose()
              }}
            >
              <Row style={{ justifyContent: 'space-between' }}>
                <T v="strong" numberOfLines={1} style={{ flex: 1 }}>
                  {f.name}
                </T>
                <T style={{ fontFamily: fonts.semibold }} color={c.inkSoft}>
                  {f.calories} kcal
                </T>
              </Row>
              <FoodPreview food={f} />
            </Pressable>
            <IconButton name="trash-outline" label={`Remove ${f.name} from my foods`} size={20} onPress={() => onForget(f)} />
          </Row>
        ))
      )}
    </Sheet>
  )
}
