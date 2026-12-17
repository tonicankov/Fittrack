// The web app's visual language, after Apple's own apps: grouped surfaces, true black at
// night, black and white controls, and colour kept for data, one per kind of entry and
// per macro. Inter throughout. Light by day, dark at night, in the classic colours or pink
// (picked under Me, kept on this phone).
import * as SecureStore from 'expo-secure-store'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { useColorScheme } from 'react-native'

const classicLight = {
  ink: '#000000',
  inkSoft: '#6e6e73',
  inkFaint: '#aeaeb2',
  paper: '#f2f2f7',
  surface: '#ffffff',
  surface2: '#f2f2f7',
  fill: 'rgba(120,120,128,0.12)',
  thumb: '#ffffff',
  line: '#e3e3e8',
  lineStrong: '#c7c7cc',
  /** Buttons are black and white; the tint marks links, the open tab and today. */
  primary: '#000000',
  onPrimary: '#ffffff',
  tint: '#248a3d',
  workout: '#34c759',
  food: '#ff2d55',
  body: '#32ade6',
  goal: '#ff9500',
  kcal: '#ff2d55',
  protein: '#34c759',
  carbs: '#32ade6',
  fat: '#ffcc00',
  onPlate: '#ffffff',
  danger: '#d70015',
  dangerSoft: '#ffe5e7',
  muscleFrame: '#d1d1d6',
  muscleIdle: '#e5e5ea',
  muscleSecondary: '#ffa3b5',
}

export type Palette = typeof classicLight

const classicDark: Palette = {
  ink: '#ffffff',
  inkSoft: '#98989f',
  inkFaint: '#636366',
  paper: '#000000',
  surface: '#1c1c1e',
  surface2: '#2c2c2e',
  fill: 'rgba(118,118,128,0.24)',
  thumb: '#636366',
  line: '#38383a',
  lineStrong: '#48484a',
  primary: '#ffffff',
  onPrimary: '#000000',
  tint: '#30d158',
  workout: '#30d158',
  food: '#ff375f',
  body: '#64d2ff',
  goal: '#ff9f0a',
  kcal: '#ff375f',
  protein: '#30d158',
  carbs: '#64d2ff',
  fat: '#ffd60a',
  onPlate: '#ffffff',
  danger: '#ff453a',
  dangerSoft: '#3a1512',
  muscleFrame: '#3a3a3c',
  muscleIdle: '#2c2c2e',
  muscleSecondary: '#8a2c40',
}

const pinkLight: Palette = {
  ...classicLight,
  ink: '#1d0b14',
  inkSoft: '#85606f',
  paper: '#fbf0f4',
  surface2: '#fbf0f4',
  line: '#f1dfe6',
  lineStrong: '#e3c3cf',
  primary: '#e0276b',
  onPrimary: '#ffffff',
  tint: '#d1205f',
  workout: '#e0276b',
  food: '#ff6b9a',
  kcal: '#ff2d78',
  protein: '#bf5af2',
  carbs: '#32ade6',
  fat: '#ffb340',
}

const pinkDark: Palette = {
  ...classicDark,
  inkSoft: '#b598a5',
  surface: '#1f1419',
  surface2: '#2d1d24',
  line: '#3d2a32',
  lineStrong: '#553a45',
  primary: '#ff5c93',
  onPrimary: '#000000',
  tint: '#ff6fa0',
  workout: '#ff5c93',
  food: '#ff8ab0',
  kcal: '#ff4f8b',
  protein: '#da8fff',
  carbs: '#64d2ff',
  fat: '#ffc861',
}

export type ThemeName = 'classic' | 'pink'

const palettes: Record<ThemeName, { light: Palette; dark: Palette }> = {
  classic: { light: classicLight, dark: classicDark },
  pink: { light: pinkLight, dark: pinkDark },
}

/** A theme's light colours, for the picker. */
export const themePreview = (name: ThemeName) => palettes[name].light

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

export const kindColor = (c: Palette, kind: Kind) => (kind === 'meal' ? c.food : c[kind])

export type Macro = 'kcal' | 'protein' | 'carbs' | 'fat'

export const macroColor = (c: Palette, macro: Macro) => c[macro]

export const fonts = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  display: 'Inter_700Bold',
  displayBold: 'Inter_800ExtraBold',
}
