import { useState } from 'react'
import type { SavedFood } from '../api/types'
import { formatNumber } from '../lib/format'
import { macroSplit, searchFoods } from '../lib/foods'
import { Empty } from './Form'
import { BookIcon, SearchIcon, TrashIcon, UtensilsIcon } from './Icons'
import Sheet from './Sheet'

const grams = (g: number | null) => (g == null ? '–' : formatNumber(g, 0))

/** The macros as small labels; with `bar`, also a bar of where the calories come from. */
export function FoodPreview({ food, bar = false }: { food: Pick<SavedFood, 'calories' | 'proteinG' | 'carbsG' | 'fatG'>; bar?: boolean }) {
  const split = macroSplit(food)
  return (
    <>
      <span className="chips">
        <span className="chip" data-macro="protein">
          {grams(food.proteinG)} g protein
        </span>
        <span className="chip" data-macro="carbs">
          {grams(food.carbsG)} g carbs
        </span>
        <span className="chip" data-macro="fat">
          {grams(food.fatG)} g fat
        </span>
      </span>
      {bar && split && (
        <span className="macro-split" aria-hidden="true">
          <span data-macro="protein" style={{ flex: split.protein }} />
          <span data-macro="carbs" style={{ flex: split.carbs }} />
          <span data-macro="fat" style={{ flex: split.fat }} />
        </span>
      )}
    </>
  )
}

export function FoodRow({ food, onPick, onForget }: { food: SavedFood; onPick: () => void; onForget: () => void }) {
  return (
    <li className="food-item" data-kind="meal">
      <span className="badge-icon">
        <UtensilsIcon size={18} />
      </span>
      <button type="button" className="food-item-main" onClick={onPick}>
        <span className="food-item-name">
          <span>{food.name}</span>
          <span className="food-item-kcal">{food.calories} kcal</span>
        </span>
        <FoodPreview food={food} />
      </button>
      <button type="button" className="icon-btn icon-btn-small" aria-label={`Remove ${food.name} from my foods`} onClick={onForget}>
        <TrashIcon size={18} />
      </button>
    </li>
  )
}

interface Props {
  open: boolean
  foods: SavedFood[]
  onClose: () => void
  onPick: (food: SavedFood) => void
  onForget: (food: SavedFood) => void
}

/** Every saved food, searchable. Picking one fills in the meal form. */
export default function FoodLibrary({ open, foods, onClose, onPick, onForget }: Props) {
  const [text, setText] = useState('')
  const shown = searchFoods(foods, text)
  return (
    <Sheet
      title={`My foods (${foods.length})`}
      open={open}
      onClose={onClose}
      toolbar={
        <label className="search">
          <SearchIcon size={18} />
          <input type="search" placeholder="Search my foods" aria-label="Search my foods" value={text} onChange={(e) => setText(e.target.value)} />
        </label>
      }
    >
      {foods.length === 0 ? (
        <Empty>
          <span className="badge-icon" data-kind="meal">
            <BookIcon size={20} />
          </span>
          <p>No saved foods yet. Turn on “Save to my foods” when you add a meal and it shows up here.</p>
        </Empty>
      ) : shown.length === 0 ? (
        <p className="muted">No saved food matches “{text}”.</p>
      ) : (
        <ul className="food-list">
          {shown.map((f) => (
            <FoodRow
              key={f.id}
              food={f}
              onPick={() => {
                onPick(f)
                onClose()
              }}
              onForget={() => onForget(f)}
            />
          ))}
        </ul>
      )}
    </Sheet>
  )
}
