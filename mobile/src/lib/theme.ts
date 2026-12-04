// The web app's visual language: bumper-plate colours for each kind of entry,
// Barlow for text and Barlow Condensed for numbers. Light by day, dark at night.
import { useColorScheme } from 'react-native'

const light = {
  ink: '#161b24',
  inkSoft: '#566174',
  paper: '#eef1f4',
  surface: '#ffffff',
  surface2: '#f5f7f9',
  line: '#dde2e8',
  lineStrong: '#bcc5cf',
  blue: '#2459d6',
  green: '#1c8d50',
  yellow: '#e2a612',
  red: '#d6392a',
  onPlate: '#ffffff',
  danger: '#b4231a',
  dangerSoft: '#fdeceb',
  muscleFrame: '#c9d0d8',
  muscleIdle: '#dfe4ea',
  muscleSecondary: '#f0a79f',
}

export type Palette = typeof light

const dark: Palette = {
  ink: '#eceff3',
  inkSoft: '#9ba5b3',
  paper: '#11151b',
  surface: '#1a2028',
  surface2: '#222a34',
  line: '#2b3440',
  lineStrong: '#3d4856',
  blue: '#6b95ff',
  green: '#3dc47c',
  yellow: '#f2c14e',
  red: '#ff6c5c',
  onPlate: '#10141a',
  danger: '#ff7b6e',
  dangerSoft: '#3a1d1b',
  muscleFrame: '#3a4452',
  muscleIdle: '#2c3541',
  muscleSecondary: '#8a463f',
}

export function useTheme(): Palette & { isDark: boolean } {
  const isDark = useColorScheme() === 'dark'
  return { ...(isDark ? dark : light), isDark }
}

export type Kind = 'workout' | 'meal' | 'body' | 'goal'

export const kindColor = (c: Palette, kind: Kind) =>
  kind === 'workout' ? c.blue : kind === 'meal' ? c.green : kind === 'body' ? c.yellow : c.red

export const fonts = {
  regular: 'Barlow_400Regular',
  medium: 'Barlow_500Medium',
  semibold: 'Barlow_600SemiBold',
  bold: 'Barlow_700Bold',
  display: 'BarlowCondensed_600SemiBold',
  displayBold: 'BarlowCondensed_700Bold',
}
