/**
 * Reads the text of a store's "past purchases" page that the user copied
 * (Ctrl+A, Ctrl+C) and pasted into My Prices. Parsed right here in the browser:
 * no AI call, no cost. Prices are the store's current prices for things you buy.
 */

export interface ListedItem {
  name: string
  price: number
  regular?: number
  size?: string
  aisle?: string
}

/** Aisles that aren't food: skipped entirely so soap and paper towels never land in your prices. */
const NON_FOOD = /^(laundry|paper|cleaning|home|office|health|beauty|personal care|baby|pet|pharmacy|household|general merchandise|tobacco|kitchen)/i

const KNOWN_AISLES = /^(produce|meat|seafood|deli|dairy|beverages|bread|frozen|rice|baking|condiments|soups|breakfast|snacks|candy|adult beverages|international|natural|organic|laundry|home|health|beauty|personal care|baby|pet|pharmacy|household|floral|seasonal)/i

const money = (s: string) => {
  const m = s.match(/^\$(\d+(?:\.\d+)?)$/)
  return m ? parseFloat(m[1]) : undefined
}

export function looksLikeFoodLionList(text: string): boolean {
  return /food lion/i.test(text) && /\|\s*\$\d+(?:\.\d+)?\s*\/(?:oz|lb|ea|doz|ct)/i.test(text) && (text.match(/\$\d/g)?.length ?? 0) > 5
}

/**
 * Food Lion product tiles copy as (labels and prices may share a line):
 *   [Name 16 OZ PKG]   image label
 *   Name
 *   $3.49              or  Sale Price$4.99 / Original Price$5.99
 *   Name
 *   16 OZ PKG | $0.20 /OZ
 * grouped under aisle headings ("Produce", "Meat", ... "Health & Beauty").
 */
export function parseFoodLionList(text: string): ListedItem[] {
  const lines = text.split(/\r?\n/).map((s) => s.trim()).filter(Boolean)
  // The full list starts after "Sort by ... Aisle"; above it is a "Get it again" carousel of repeats.
  const sortBy = lines.findIndex((l) => /^sort by$/i.test(l))
  const aisleAt = sortBy >= 0 ? lines.findIndex((l, i) => i > sortBy && i < sortBy + 8 && /^aisle$/i.test(l)) : -1
  const start = aisleAt >= 0 ? aisleAt + 1 : 0

  const items: ListedItem[] = []
  const seen = new Set<string>()
  let aisle = ''
  for (let i = start; i < lines.length; i++) {
    const name = lines[i]
    if (KNOWN_AISLES.test(name) && !/\$|\d/.test(name) && !lines.slice(i + 1, i + 6).includes(name)) {
      aisle = name
      continue
    }
    if (/^\$|^(sale price|original price|save\b|show more|back to top)/i.test(name) || name.length < 3) continue
    let j = -1
    for (let k = i + 1; k <= i + 5 && k < lines.length; k++) if (lines[k] === name) { j = k; break }
    if (j < 0) continue

    const mid = lines.slice(i + 1, j)
    const join = mid.join('\n')
    const sale = join.match(/sale price\s*\n?\s*\$(\d+(?:\.\d+)?)/i)
    const orig = join.match(/original price\s*\n?\s*\$(\d+(?:\.\d+)?)/i)
    let price = sale ? parseFloat(sale[1]) : mid.map(money).find((x) => x !== undefined)
    const regular = sale && orig ? parseFloat(orig[1]) : undefined
    if (!price && orig) price = parseFloat(orig[1])

    const after = lines[j + 1] ?? ''
    let size: string | undefined
    if (after.includes('|')) size = after.split('|')[0].trim().toLowerCase()
    else if (/\/\s*(lb|oz|ea)\b/i.test(after)) size = 'per ' + after.split('/')[1].trim().toLowerCase()

    if (price && !seen.has(name) && !NON_FOOD.test(aisle)) {
      seen.add(name)
      items.push({ name, price, regular: regular && regular > price ? regular : undefined, size, aisle: aisle || undefined })
    }
    i = j + (after.includes('|') || size ? 1 : 0)
  }
  return items
}
