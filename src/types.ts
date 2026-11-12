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
  createdAt: number
  updatedAt: number
}

export type Goals = Macros

export interface MenuItem extends Macros {
  name: string
  note?: string
}

export interface Chain {
  id: string
  name: string
  category: string
  items: MenuItem[]
}

/** Prefill for the log / page form. */
export type Draft = Partial<Meal> & { addToBook?: boolean }
