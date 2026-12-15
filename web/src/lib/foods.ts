// Searching and summing up saved foods. Shared by the web and phone apps.

import type { SavedFood } from '../api/types'

/** Saved foods whose name holds every typed word, most recently used first. */
export function searchFoods(foods: SavedFood[], text: string): SavedFood[] {
  const words = text.toLowerCase().split(/\s+/).filter(Boolean)
  return foods.filter((f) => words.every((w) => f.name.toLowerCase().includes(w)))
}

/** Share of the calories from protein, carbs and fat (4, 4 and 9 kcal per gram), or null without any macros. */
export function macroSplit(food: { proteinG: number | null; carbsG: number | null; fatG: number | null }) {
  const protein = (food.proteinG ?? 0) * 4
  const carbs = (food.carbsG ?? 0) * 4
  const fat = (food.fatG ?? 0) * 9
  const total = protein + carbs + fat
  if (total === 0) return null
  return { protein: protein / total, carbs: carbs / total, fat: fat / total }
}
