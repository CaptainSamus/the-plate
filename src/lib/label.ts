import type { LabelNutrition } from '../types'

/** "2 ounce", "2 oz.", "1 slice (21g)", "1/2 cup", "3 slices (56g)" -> amount + unit (+ grams when printed). */
export function parseServing(text: string): Pick<LabelNutrition, 'servingQty' | 'servingUnit' | 'servingGrams'> {
  const t = text.toLowerCase().trim()
  const frac = t.match(/^(\d+)\s*\/\s*(\d+)/)
  const mixed = t.match(/^(\d+)\s+(\d+)\s*\/\s*(\d+)/)
  const qty = mixed ? +mixed[1] + +mixed[2] / +mixed[3] : frac ? +frac[1] / +frac[2] : parseFloat(t)
  const word = t.replace(/^[\d\s./]+/, '').match(/^[a-z]+/)?.[0] ?? ''
  const unit = /^(oz|ounce)/.test(word) ? 'oz' : /^slice/.test(word) ? 'slice' : /^(tbsp|tablespoon)/.test(word) ? 'tbsp'
    : /^(tsp|teaspoon)/.test(word) ? 'tsp' : /^(g|gram)/.test(word) ? 'g' : /^(lb|pound)/.test(word) ? 'lb' : word.replace(/s$/, '') || undefined
  const g = t.match(/(\d+(?:\.\d+)?)\s*g\b/)
  return {
    servingQty: Number.isFinite(qty) ? qty : undefined,
    servingUnit: unit,
    servingGrams: unit === 'g' && Number.isFinite(qty) ? qty : g ? parseFloat(g[1]) : undefined,
  }
}

export function makeLabel(serving: string, spc: string | number | undefined, m: { calories?: number; protein?: number; carbs?: number; fat?: number }): LabelNutrition | undefined {
  if (m.calories === undefined || !serving) return undefined
  const n = typeof spc === 'number' ? spc : parseFloat(String(spc ?? '').replace(/[^\d.]/g, ''))
  return {
    serving, ...parseServing(serving), servingsPerPack: Number.isFinite(n) && n > 0 ? n : undefined,
    calories: m.calories ?? 0, protein: m.protein ?? 0, carbs: m.carbs ?? 0, fat: m.fat ?? 0,
  }
}

const sing = (u: string) => u.toLowerCase().replace(/(es|s)$/, '').replace(/^ounce$/, 'oz')

/** How many of the part's units ("oz", "slice"...) one label serving is, when we can tell. */
export function servingIn(n: LabelNutrition, unit: string): number | undefined {
  const u = sing(unit)
  if (!n.servingQty) return undefined
  if (/oz/.test(u)) {
    if (n.servingUnit === 'oz') return n.servingQty
    if (n.servingUnit === 'lb') return n.servingQty * 16
    if (n.servingGrams) return n.servingGrams / 28.35
    return undefined
  }
  if (n.servingUnit && sing(n.servingUnit) === u) return n.servingQty
  return undefined
}

/** Units in the whole package by the label (servings per container × serving). */
export function packFromLabel(n: LabelNutrition, unit: string): number | undefined {
  const s = servingIn(n, unit)
  return s && n.servingsPerPack ? Math.round(s * n.servingsPerPack * 10) / 10 : undefined
}
