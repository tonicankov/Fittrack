// The web app's visual language: bumper-plate colours for each kind of entry, a colour per
// macro, Barlow for text and Barlow Condensed for numbers. Light by day, dark at night.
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

export function useTheme(): Palette & { isDark: boolean } {
  const isDark = useColorScheme() === 'dark'
  return { ...(isDark ? classicDark : classicLight), isDark }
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
