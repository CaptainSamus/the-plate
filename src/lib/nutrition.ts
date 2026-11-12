import type { Macros, Slot } from '../types'

export const ZERO: Macros = { calories: 0, protein: 0, carbs: 0, fat: 0 }

export function sum(list: Macros[]): Macros {
  return list.reduce(
    (a, m) => ({
      calories: a.calories + (m.calories || 0),
      protein: a.protein + (m.protein || 0),
      carbs: a.carbs + (m.carbs || 0),
      fat: a.fat + (m.fat || 0),
    }),
    ZERO,
  )
}

/** Grams of protein per 100 calories. Higher is leaner. */
export function leanScore(m: Macros): number {
  return m.calories > 0 ? (m.protein / m.calories) * 100 : 0
}

export function tier(score: number): { label: string; cls: string } {
  if (score >= 10) return { label: 'Elite', cls: 'elite' }
  if (score >= 7) return { label: 'Great', cls: 'great' }
  if (score >= 5) return { label: 'Solid', cls: 'solid' }
  return { label: 'Treat', cls: 'treat' }
}

const pad = (n: number) => String(n).padStart(2, '0')

export function toISO(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function todayISO(): string {
  return toISO(new Date())
}

export function fromISO(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function addDays(iso: string, n: number): string {
  const d = fromISO(iso)
  d.setDate(d.getDate() + n)
  return toISO(d)
}

export function fmtLongDate(iso: string): string {
  return fromISO(iso).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })
}

export function fmtShortDate(iso: string): string {
  return fromISO(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

export function dayOfYear(iso: string): number {
  const d = fromISO(iso)
  const start = new Date(d.getFullYear(), 0, 0)
  return Math.round((d.getTime() - start.getTime()) / 86400000)
}

export function defaultSlot(date = new Date()): Slot {
  const h = date.getHours()
  if (h < 11) return 'breakfast'
  if (h < 16) return 'lunch'
  if (h < 21) return 'dinner'
  return 'snack'
}

export function uid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto && window.isSecureContext) {
    return crypto.randomUUID()
  }
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 10)
}

export const round = (n: number) => Math.round(n)

/** Stable accent color for placeholder art when a meal has no photo. */
const SWATCHES = ['#E4472B', '#2F5D50', '#E8B04A', '#7A4E9C', '#1F4E79', '#C2622D', '#4F7942']
export function swatch(seed: string): string {
  let h = 0
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) | 0
  return SWATCHES[Math.abs(h) % SWATCHES.length]
}
