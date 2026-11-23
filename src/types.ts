export type Slot = 'breakfast' | 'lunch' | 'dinner' | 'snack'

export const SLOTS: Slot[] = ['breakfast', 'lunch', 'dinner', 'snack']

export interface Macros {
  calories: number
  protein: number
  carbs: number
  fat: number
}

/** Something you ate on a given day. */
export interface Meal extends Macros {
  id: string
  date: string // YYYY-MM-DD, local time
  slot: Slot
  name: string
  place?: string
  photo?: string // compressed JPEG data URL
  notes?: string
  rating?: number // 1-5
  pageId?: string // the book page this meal came from / was saved to
  createdAt: number
  updatedAt: number
}

/** A page in your book: a meal you know you like. */
export interface Page extends Macros {
  id: string
  name: string
  place?: string
  photo?: string
  notes?: string
  rating?: number
  createdAt: number
  updatedAt: number
}

/** A menu item you added yourself, for places not in the built-in list. */
export interface CustomItem extends Macros {
  id: string
  place: string
  name: string
  note?: string
  price?: number
  oz?: number
  createdAt: number
  updatedAt: number
}

export type Goals = Macros

export interface MenuItem extends Macros {
  name: string
  note?: string
  /** Typical US price in dollars (estimate). */
  price?: number
  /** Approximate weight of the food in ounces. */
  oz?: number
  /** Exact product name in your price book, so your store's current price is used. */
  match?: string
}

export interface Chain {
  id: string
  name: string
  category: string
  items: MenuItem[]
}

/** Prefill for the log / page form. */
export type Draft = Partial<Meal> & { addToBook?: boolean }

/** How many locations of a chain are near the saved zip code. */
export interface NearbyChain {
  count: number
  nearestMi: number
}

export interface SavedLocation {
  zip: string
  label: string // e.g. "Austin, TX"
  lat: number
  lon: number
  radiusMi: number
  /** Keyed by built-in chain id. Chains missing here were not found nearby. */
  nearby: Record<string, NearbyChain>
  /** Other branded restaurants nearby that have no menu data in the app yet. */
  others: { name: string; count: number; nearestMi: number }[]
  /** Chain ids that were searched for. Chains added to the app later count as "unknown", not "far". */
  checked?: string[]
  checkedAt: number
}

/** A recipe you want to make: a clipping saved from a link, a screenshot, or by hand. */
export interface Idea {
  id: string
  title: string
  url?: string
  source?: string // "Instagram", "TikTok", a site name...
  author?: string
  image?: string // compressed JPEG data URL
  summary?: string
  ingredients: string[]
  steps: string[]
  servings?: number
  /** Per-serving estimates. */
  calories?: number
  protein?: number
  carbs?: number
  fat?: number
  tags: string[]
  notes?: string
  /** What each ingredient costs, matched to `ingredients` by its text. */
  costs?: IngredientCost[]
  /** True when the link had no recipe and it still needs to be filled in. */
  incomplete?: boolean
  made: boolean
  createdAt: number
  updatedAt: number
}

/** Grocery cost of one recipe ingredient. */
export interface IngredientCost {
  /** The ingredient line this belongs to. */
  ing: string
  /** Price of the package you'd buy at the store. */
  price?: number
  /** Package description, e.g. "16 oz bag". */
  pkg?: string
  /** Share of that package one batch of the recipe uses (0-1]. */
  share: number
  /** You already have it, so it isn't on the shopping bill. */
  have?: boolean
  /** Price was guessed by the AI rather than entered by you. */
  estimated?: boolean
  /** Where the price came from, e.g. "Harris Teeter · Nov 13". */
  source?: string
}

/** A grocery price you actually paid (from a receipt, an order, or typed in). */
export interface PricePoint {
  id: string
  store: string
  name: string
  /** The line as printed on the receipt. */
  receiptText?: string
  size?: string
  /** Price of one unit after discounts. */
  price: number
  /** Shelf price before card/coupon discounts, when known. */
  regular?: number
  date: string // YYYY-MM-DD
  from: 'receipt' | 'order' | 'manual'
  createdAt: number
  /** The product's Nutrition Facts label, when we have it. */
  nutrition?: LabelNutrition
}

/** A Nutrition Facts label: one serving's numbers, and the serving in a form we can do math with. */
export interface LabelNutrition {
  /** As printed: "2 oz", "1 slice (21g)". */
  serving: string
  servingQty?: number
  /** oz, slice, tbsp, g... */
  servingUnit?: string
  servingGrams?: number
  servingsPerPack?: number
  calories: number
  protein: number
  carbs: number
  fat: number
}

export type BowlStep = 'base' | 'protein' | 'topping' | 'sauce'

/** One thing you can put in a bowl, per portion. */
export interface BowlIngredient extends Macros {
  id: string
  step: BowlStep
  name: string
  /** Short name for bowl titles, e.g. "Chicken" for "Chicken breast". */
  short?: string
  /** What one portion is, e.g. "1 cup cooked", "4 oz raw". */
  portion: string
  /** Typical grocery cost of one portion, in dollars. */
  cost: number
  /** Look this up in My Prices: the product to search for and how many ounces one portion uses. */
  buy?: { search: string; oz: number }
  /** Made by you. */
  custom?: boolean
}

export type SandwichRole = 'bread' | 'protein' | 'cheese' | 'veg' | 'spread'

/**
 * One package that goes into a sandwich: what the pack costs, how much is in it,
 * how much one sandwich uses, the label's nutrition, and how long it keeps once opened.
 */
export interface SandwichPart {
  id: string
  role: SandwichRole
  name: string
  /** What the whole package costs. */
  packPrice: number
  /** How many units are in the package (slices, oz, tbsp...). */
  packUnits: number
  /** slice, oz, tbsp, leaf, roll... */
  unit: string
  /** Units one sandwich uses. */
  perSandwich: number
  /** The label's serving, in units ("1 serving = 2 slices" → 2). Macros below are for this serving. */
  servingUnits: number
  calories: number
  protein: number
  carbs: number
  fat: number
  /** Days it stays good once opened. */
  keepsDays?: number
  /** Where the price came from, e.g. "Food Lion · Nov 13". */
  priceFrom?: string
  /** Words to look this up by in My Prices. */
  search?: string
  /** Words to search Kroger's shelf with (more specific: "sliced turkey lunch meat"). */
  searchKroger?: string
  /** The exact product you picked at each store. */
  stores?: Partial<Record<SandwichStore, StorePick>>
}

export type SandwichStore = 'foodlion' | 'kroger'

/** One store's exact product for a sandwich part. */
export interface StorePick {
  /** The product's name exactly as the store lists it. */
  name: string
  size?: string
  /** What you'd pay (sale price when there is one). */
  price: number
  regular?: number
  saleEnds?: string
  /** How many units (slices, oz...) are in this product's package. */
  units: number
  /** Store name shown, e.g. "Food Lion", "Kroger", "Harris Teeter". */
  storeName: string
  /** This product's label, so macros follow the product you pick. */
  nutrition?: LabelNutrition
  /** When the price was checked. */
  date: string
}

/** A sandwich you priced out. */
export interface Sandwich {
  id: string
  name: string
  parts: SandwichPart[]
  /** How many you make a day (for the "goes bad" math). */
  perDay: number
  createdAt: number
  updatedAt: number
}

/** A bowl you built: ingredients with how many portions of each. */
export interface Bowl {
  id: string
  name: string
  items: { ing: BowlIngredient; qty: number }[]
  createdAt: number
  updatedAt: number
}
