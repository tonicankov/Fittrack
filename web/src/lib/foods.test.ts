import { describe, expect, it } from 'vitest'
import type { SavedFood } from '../api/types'
import { macroSplit, searchFoods } from './foods'

const food = (name: string): SavedFood => ({ id: name, name, calories: 100, proteinG: null, carbsG: null, fatG: null, lastUsedAt: '' })

describe('searchFoods', () => {
  it('returns every food that holds all typed words', () => {
    const foods = ['Oats with banana', 'Banana', 'Greek yoghurt', 'Banana bread', 'Rice', 'Eggs', 'Toast', 'Apple'].map(food)
    expect(searchFoods(foods, '').length).toBe(8)
    expect(searchFoods(foods, 'BANANA').map((f) => f.name)).toEqual(['Oats with banana', 'Banana', 'Banana bread'])
    expect(searchFoods(foods, 'bread ban').map((f) => f.name)).toEqual(['Banana bread'])
  })
})

describe('macroSplit', () => {
  it('weighs fat at 9 kcal per gram', () => {
    expect(macroSplit({ proteinG: 10, carbsG: 10, fatG: 10 })).toEqual({ protein: 40 / 170, carbs: 40 / 170, fat: 90 / 170 })
    expect(macroSplit({ proteinG: null, carbsG: null, fatG: null })).toBeNull()
  })
})
