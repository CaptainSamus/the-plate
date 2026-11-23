import { useEffect, useState } from 'react'

export type ThemeChoice = 'system' | 'light' | 'dark'

const KEY = 'plate:theme'
const COLORS = { light: '#f6f2ea', dark: '#151412' }

export function getThemeChoice(): ThemeChoice {
  try {
    const v = localStorage.getItem(KEY)
    return v === 'light' || v === 'dark' ? v : 'system'
  } catch {
    return 'system'
  }
}

const media = () => window.matchMedia('(prefers-color-scheme: dark)')

/** The theme actually showing right now. */
export function effectiveTheme(choice: ThemeChoice = getThemeChoice()): 'light' | 'dark' {
  return choice === 'system' ? (media().matches ? 'dark' : 'light') : choice
}

/** Puts the choice on <html> (CSS reads it) and colors the phone's status bar to match. */
export function applyTheme(choice: ThemeChoice = getThemeChoice()) {
  const root = document.documentElement
  if (choice === 'system') root.removeAttribute('data-theme')
  else root.setAttribute('data-theme', choice)
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', COLORS[effectiveTheme(choice)])
}

export function setThemeChoice(choice: ThemeChoice) {
  try {
    if (choice === 'system') localStorage.removeItem(KEY)
    else localStorage.setItem(KEY, choice)
  } catch {
    /* storage blocked: still switch for this visit */
  }
  applyTheme(choice)
  window.dispatchEvent(new Event('plate:theme'))
}

/** Current choice and what's showing, kept in sync with the device setting and other screens. */
export function useTheme(): { choice: ThemeChoice; shown: 'light' | 'dark'; set: (c: ThemeChoice) => void } {
  const [choice, setChoice] = useState(getThemeChoice)
  const [shown, setShown] = useState(() => effectiveTheme())
  useEffect(() => {
    const sync = () => {
      const c = getThemeChoice()
      setChoice(c)
      setShown(effectiveTheme(c))
      applyTheme(c)
    }
    const m = media()
    m.addEventListener('change', sync)
    window.addEventListener('plate:theme', sync)
    return () => {
      m.removeEventListener('change', sync)
      window.removeEventListener('plate:theme', sync)
    }
  }, [])
  return { choice, shown, set: setThemeChoice }
}
