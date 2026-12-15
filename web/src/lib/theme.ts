// The look of the app on this device: the classic colours or the pink ones.
// Kept in the browser, so each phone or laptop can have its own.

export type ThemeName = 'classic' | 'pink'

const KEY = 'fittrack.theme'

export function savedTheme(): ThemeName {
  try {
    return localStorage.getItem(KEY) === 'pink' ? 'pink' : 'classic'
  } catch {
    return 'classic'
  }
}

export function applyTheme(theme: ThemeName) {
  document.documentElement.dataset.theme = theme
  // The browser bar takes the page colour
  const paper = getComputedStyle(document.documentElement).getPropertyValue('--paper').trim()
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', paper))
}

export function setTheme(theme: ThemeName) {
  try {
    localStorage.setItem(KEY, theme)
  } catch {
    // Private mode: the choice lasts until the page closes
  }
  applyTheme(theme)
}
