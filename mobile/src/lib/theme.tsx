// The web app's visual language: bumper-plate colours for each kind of entry, a colour per
// macro, Barlow for text and Barlow Condensed for numbers. Light by day, dark at night,
// in the classic colours or pink (picked under Me, kept on this phone).
import * as SecureStore from 'expo-secure-store'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { useColorScheme } from 'react-native'

const classicLight = {
  ink: '#0f1729',
  inkSoft: '#55627a',
  paper: '#f2f4f9',
  surface: '#ffffff',
  surface2: '#eef1f7',
  line: '#e1e6ef',
  lineStrong: '#c3cbd9',
  primary: '#ff5b14',
  onPrimary: '#0f1729',
  primaryInk: '#c2410c',
  hero: ['#ff7a18', '#ff3d3d', '#e0237a'] as [string, string, string],
  onHero: '#ffffff',
  blue: '#2563eb',
  green: '#16a34a',
  yellow: '#f59e0b',
  red: '#e11d48',
  kcal: '#f97316',
  protein: '#7c3aed',
  carbs: '#0284c7',
  fat: '#eab308',
  onPlate: '#ffffff',
  danger: '#be123c',
  dangerSoft: '#ffe4e9',
  muscleFrame: '#c9d0d8',
  muscleIdle: '#dfe4ea',
  muscleSecondary: '#f5a3b5',
}

export type Palette = typeof classicLight

const classicDark: Palette = {
  ink: '#f1f4fa',
  inkSoft: '#9aa6bc',
  paper: '#0b0f17',
  surface: '#151b26',
  surface2: '#1d2534',
  line: '#263045',
  lineStrong: '#3a4660',
  primary: '#ff7a3d',
  onPrimary: '#1a0e05',
  primaryInk: '#ff9a66',
  hero: ['#ff6a1a', '#f2334f', '#c81e74'],
  onHero: '#ffffff',
  blue: '#5b8cff',
  green: '#34d399',
  yellow: '#fbbf24',
  red: '#fb7185',
  kcal: '#ff8a4c',
  protein: '#a78bfa',
  carbs: '#38bdf8',
  fat: '#facc15',
  onPlate: '#0b0f17',
  danger: '#fb7185',
  dangerSoft: '#3b1420',
  muscleFrame: '#3a4452',
  muscleIdle: '#2c3541',
  muscleSecondary: '#8a3a4f',
}

const pinkLight: Palette = {
  ink: '#3b0a24',
  inkSoft: '#8a4a6b',
  paper: '#fff0f6',
  surface: '#ffffff',
  surface2: '#ffe4f0',
  line: '#fbd3e5',
  lineStrong: '#f2a8c9',
  primary: '#d6176e',
  onPrimary: '#ffffff',
  primaryInk: '#c8126a',
  hero: ['#ff5fa2', '#e91e7a', '#a63cf0'],
  onHero: '#ffffff',
  blue: '#8b5cf6',
  green: '#db2777',
  yellow: '#f59e0b',
  red: '#e11d48',
  kcal: '#ec4899',
  protein: '#8b5cf6',
  carbs: '#06b6d4',
  fat: '#f59e0b',
  onPlate: '#ffffff',
  danger: '#be123c',
  dangerSoft: '#ffe4e9',
  muscleFrame: '#f2c2d8',
  muscleIdle: '#fbe0ec',
  muscleSecondary: '#f9a8d4',
}

const pinkDark: Palette = {
  ink: '#ffe8f3',
  inkSoft: '#d59bb9',
  paper: '#1a0b14',
  surface: '#26111e',
  surface2: '#321628',
  line: '#4a2139',
  lineStrong: '#6b3354',
  primary: '#ff5fa2',
  onPrimary: '#26111e',
  primaryInk: '#ff8cc0',
  hero: ['#ff5fa2', '#d61f73', '#8a2be2'],
  onHero: '#ffffff',
  blue: '#b794ff',
  green: '#ff7ab8',
  yellow: '#fcd34d',
  red: '#fb7185',
  kcal: '#ff7ab8',
  protein: '#b794ff',
  carbs: '#22d3ee',
  fat: '#fcd34d',
  onPlate: '#1a0b14',
  danger: '#fb7185',
  dangerSoft: '#3b1420',
  muscleFrame: '#4a2139',
  muscleIdle: '#3a1a2d',
  muscleSecondary: '#9d3b6b',
}

export type ThemeName = 'classic' | 'pink'

const palettes: Record<ThemeName, { light: Palette; dark: Palette }> = {
  classic: { light: classicLight, dark: classicDark },
  pink: { light: pinkLight, dark: pinkDark },
}

/** The gradient of a theme, for the picker. */
export const themeHero = (name: ThemeName) => palettes[name].light.hero

const KEY = 'fittrack.theme'

const ThemeContext = createContext<{ name: ThemeName; setName: (name: ThemeName) => void }>({ name: 'classic', setName: () => {} })

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [name, setName] = useState<ThemeName>('classic')

  useEffect(() => {
    SecureStore.getItemAsync(KEY)
      .then((saved) => saved === 'pink' && setName('pink'))
      .catch(() => {})
  }, [])

  const choose = (next: ThemeName) => {
    setName(next)
    void SecureStore.setItemAsync(KEY, next).catch(() => {})
  }

  return <ThemeContext.Provider value={{ name, setName: choose }}>{children}</ThemeContext.Provider>
}

/** Classic or pink, and a way to change it. */
export const useThemeChoice = () => useContext(ThemeContext)

export function useTheme(): Palette & { isDark: boolean } {
  const isDark = useColorScheme() === 'dark'
  const { name } = useContext(ThemeContext)
  return { ...(isDark ? palettes[name].dark : palettes[name].light), isDark }
}

export type Kind = 'workout' | 'meal' | 'body' | 'goal'

export const kindColor = (c: Palette, kind: Kind) =>
  kind === 'workout' ? c.blue : kind === 'meal' ? c.green : kind === 'body' ? c.yellow : c.red

export type Macro = 'kcal' | 'protein' | 'carbs' | 'fat'

export const macroColor = (c: Palette, macro: Macro) => c[macro]

export const fonts = {
  regular: 'Barlow_400Regular',
  medium: 'Barlow_500Medium',
  semibold: 'Barlow_600SemiBold',
  bold: 'Barlow_700Bold',
  display: 'BarlowCondensed_600SemiBold',
  displayBold: 'BarlowCondensed_700Bold',
}
