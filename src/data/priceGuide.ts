export type GuideCategory =
  | 'Cereal & Breakfast'
  | 'Chips & Snacks'
  | 'Drinks'
  | 'Meat & Protein'
  | 'Dairy & Eggs'
  | 'Pantry & Frozen'
  | 'My Receipts'

export type GuideStore =
  | 'Food Lion'
  | 'Dollar General'
  | 'Dollar Tree'
  | 'Walmart'
  | 'Kroger'
  | 'Harris Teeter'
  | 'Earth Fare'

export interface StoreListing {
  /** Shared key ONLY for the exact same product (or direct store-brand equivalent of the exact same item) across stores */
  groupKey: string
  /** Display title for the product */
  title: string
  category: Exclude<GuideCategory, 'My Receipts'>
  store: GuideStore
  /** Exact shelf product name at that store */
  product: string
  price: number
  size: string
  oz?: number
  unit?: string
  storeBrand?: boolean
}

export const GUIDE_CATEGORIES: Exclude<GuideCategory, 'My Receipts'>[] = [
  'Cereal & Breakfast',
  'Chips & Snacks',
  'Drinks',
  'Meat & Protein',
  'Dairy & Eggs',
  'Pantry & Frozen',
]

export const GUIDE_STORES: GuideStore[] = [
  'Food Lion',
  'Dollar General',
  'Dollar Tree',
  'Walmart',
  'Kroger',
  'Harris Teeter',
  'Earth Fare',
]

/**
 * Specific per-product shelf prices across local stores.
 * Only exact same products (or direct store-brand equivalents) share a `groupKey` —
 * different brands/flavors stay their own separate items.
 */
export const PRICE_LISTINGS: StoreListing[] = [
  // ---- Cereal & Breakfast ----
  { groupKey: 'kelloggs-froot-loops', title: 'Kellogg’s Froot Loops', category: 'Cereal & Breakfast', store: 'Walmart', product: 'Kellogg’s Froot Loops', price: 4.98, size: '10.1 oz', oz: 10.1 },
  { groupKey: 'kelloggs-froot-loops', title: 'Kellogg’s Froot Loops', category: 'Cereal & Breakfast', store: 'Dollar General', product: 'Kellogg’s Froot Loops', price: 5.25, size: '10.1 oz', oz: 10.1 },
  { groupKey: 'kelloggs-froot-loops', title: 'Kellogg’s Froot Loops', category: 'Cereal & Breakfast', store: 'Food Lion', product: 'Kellogg’s Froot Loops', price: 5.99, size: '10.1 oz', oz: 10.1 },
  { groupKey: 'kelloggs-froot-loops', title: 'Kellogg’s Froot Loops', category: 'Cereal & Breakfast', store: 'Harris Teeter', product: 'Kellogg’s Froot Loops', price: 6.29, size: '10.1 oz', oz: 10.1 },

  { groupKey: 'sb-fruit-rings', title: 'Store Brand Fruit Rings Cereal', category: 'Cereal & Breakfast', store: 'Food Lion', product: 'Food Lion Fruit Whirls', price: 1.49, size: '12.2 oz', oz: 12.2, storeBrand: true },
  { groupKey: 'sb-fruit-rings', title: 'Store Brand Fruit Rings Cereal', category: 'Cereal & Breakfast', store: 'Walmart', product: 'Great Value Fruit Spins', price: 1.98, size: '12.2 oz', oz: 12.2, storeBrand: true },
  { groupKey: 'sb-fruit-rings', title: 'Store Brand Fruit Rings Cereal', category: 'Cereal & Breakfast', store: 'Dollar General', product: 'Clover Valley Fruit Circles', price: 2.25, size: '12.2 oz', oz: 12.2, storeBrand: true },
  { groupKey: 'sb-fruit-rings', title: 'Store Brand Fruit Rings Cereal', category: 'Cereal & Breakfast', store: 'Kroger', product: 'Kroger Fruit Rings', price: 2.29, size: '12.2 oz', oz: 12.2, storeBrand: true },

  { groupKey: 'honey-nut-cheerios', title: 'General Mills Honey Nut Cheerios', category: 'Cereal & Breakfast', store: 'Dollar General', product: 'Honey Nut Cheerios', price: 4.95, size: '10.8 oz', oz: 10.8 },
  { groupKey: 'honey-nut-cheerios', title: 'General Mills Honey Nut Cheerios', category: 'Cereal & Breakfast', store: 'Food Lion', product: 'Honey Nut Cheerios', price: 5.49, size: '10.8 oz', oz: 10.8 },
  { groupKey: 'honey-nut-cheerios', title: 'General Mills Honey Nut Cheerios', category: 'Cereal & Breakfast', store: 'Harris Teeter', product: 'Honey Nut Cheerios', price: 5.79, size: '10.8 oz', oz: 10.8 },

  { groupKey: 'sb-honey-nut-os', title: 'Store Brand Honey Nut O’s Cereal', category: 'Cereal & Breakfast', store: 'Food Lion', product: 'Food Lion Honey Nut Tasteeos', price: 1.79, size: '12.2 oz', oz: 12.2, storeBrand: true },
  { groupKey: 'sb-honey-nut-os', title: 'Store Brand Honey Nut O’s Cereal', category: 'Cereal & Breakfast', store: 'Walmart', product: 'Great Value Honey Nut O’s', price: 1.98, size: '12.2 oz', oz: 12.2, storeBrand: true },
  { groupKey: 'sb-honey-nut-os', title: 'Store Brand Honey Nut O’s Cereal', category: 'Cereal & Breakfast', store: 'Dollar General', product: 'Clover Valley Honey Nut O’s', price: 2.35, size: '12.2 oz', oz: 12.2, storeBrand: true },

  { groupKey: 'cascadian-fruitful-os', title: 'Cascadian Farm Organic Fruitful O’s', category: 'Cereal & Breakfast', store: 'Earth Fare', product: 'Cascadian Farm Organic Fruitful O’s', price: 6.99, size: '10.2 oz', oz: 10.2 },

  // ---- Chips & Snacks ----
  { groupKey: 'lays-classic', title: 'Lay’s Classic Potato Chips', category: 'Chips & Snacks', store: 'Walmart', product: 'Lay’s Classic Potato Chips', price: 3.98, size: '8 oz', oz: 8 },
  { groupKey: 'lays-classic', title: 'Lay’s Classic Potato Chips', category: 'Chips & Snacks', store: 'Dollar General', product: 'Lay’s Classic Potato Chips', price: 4.50, size: '8 oz', oz: 8 },
  { groupKey: 'lays-classic', title: 'Lay’s Classic Potato Chips', category: 'Chips & Snacks', store: 'Food Lion', product: 'Lay’s Classic Potato Chips', price: 4.79, size: '8 oz', oz: 8 },
  { groupKey: 'lays-classic', title: 'Lay’s Classic Potato Chips', category: 'Chips & Snacks', store: 'Harris Teeter', product: 'Lay’s Classic Potato Chips', price: 4.99, size: '8 oz', oz: 8 },

  { groupKey: 'sb-potato-chips', title: 'Store Brand Classic Potato Chips', category: 'Chips & Snacks', store: 'Walmart', product: 'Great Value Classic Potato Chips', price: 1.98, size: '8 oz', oz: 8, storeBrand: true },
  { groupKey: 'sb-potato-chips', title: 'Store Brand Classic Potato Chips', category: 'Chips & Snacks', store: 'Food Lion', product: 'Food Lion Classic Potato Chips', price: 1.99, size: '8 oz', oz: 8, storeBrand: true },
  { groupKey: 'sb-potato-chips', title: 'Store Brand Classic Potato Chips', category: 'Chips & Snacks', store: 'Dollar General', product: 'Clover Valley Potato Chips', price: 2.25, size: '8 oz', oz: 8, storeBrand: true },
  { groupKey: 'sb-potato-chips', title: 'Store Brand Classic Potato Chips', category: 'Chips & Snacks', store: 'Kroger', product: 'Kroger Classic Potato Chips', price: 2.49, size: '8 oz', oz: 8, storeBrand: true },

  { groupKey: 'doritos-nacho', title: 'Doritos Nacho Cheese', category: 'Chips & Snacks', store: 'Walmart', product: 'Doritos Nacho Cheese', price: 4.98, size: '9.25 oz', oz: 9.25 },
  { groupKey: 'doritos-nacho', title: 'Doritos Nacho Cheese', category: 'Chips & Snacks', store: 'Dollar General', product: 'Doritos Nacho Cheese', price: 5.50, size: '9.25 oz', oz: 9.25 },
  { groupKey: 'doritos-nacho', title: 'Doritos Nacho Cheese', category: 'Chips & Snacks', store: 'Food Lion', product: 'Doritos Nacho Cheese', price: 5.79, size: '9.25 oz', oz: 9.25 },
  { groupKey: 'doritos-nacho', title: 'Doritos Nacho Cheese', category: 'Chips & Snacks', store: 'Harris Teeter', product: 'Doritos Nacho Cheese', price: 5.99, size: '9.25 oz', oz: 9.25 },

  { groupKey: 'sb-nacho-tortilla', title: 'Store Brand Nacho Tortilla Chips', category: 'Chips & Snacks', store: 'Walmart', product: 'Great Value Nacho Tortilla Chips', price: 1.98, size: '9.75 oz', oz: 9.75, storeBrand: true },
  { groupKey: 'sb-nacho-tortilla', title: 'Store Brand Nacho Tortilla Chips', category: 'Chips & Snacks', store: 'Food Lion', product: 'Food Lion Nacho Tortilla Chips', price: 2.19, size: '9.75 oz', oz: 9.75, storeBrand: true },
  { groupKey: 'sb-nacho-tortilla', title: 'Store Brand Nacho Tortilla Chips', category: 'Chips & Snacks', store: 'Dollar General', product: 'Clover Valley Nacho Tortilla Chips', price: 2.50, size: '9.75 oz', oz: 9.75, storeBrand: true },

  { groupKey: 'nabisco-oreos', title: 'Nabisco Oreos (Regular)', category: 'Chips & Snacks', store: 'Walmart', product: 'Nabisco Oreos', price: 4.28, size: '13.29 oz', oz: 13.29 },
  { groupKey: 'nabisco-oreos', title: 'Nabisco Oreos (Regular)', category: 'Chips & Snacks', store: 'Dollar General', product: 'Nabisco Oreos', price: 4.65, size: '13.29 oz', oz: 13.29 },
  { groupKey: 'nabisco-oreos', title: 'Nabisco Oreos (Regular)', category: 'Chips & Snacks', store: 'Food Lion', product: 'Nabisco Oreos', price: 4.99, size: '13.29 oz', oz: 13.29 },

  { groupKey: 'cheez-it-orig', title: 'Cheez-It Original Crackers', category: 'Chips & Snacks', store: 'Walmart', product: 'Cheez-It Original', price: 3.98, size: '12.4 oz', oz: 12.4 },
  { groupKey: 'cheez-it-orig', title: 'Cheez-It Original Crackers', category: 'Chips & Snacks', store: 'Dollar General', product: 'Cheez-It Original', price: 4.35, size: '12.4 oz', oz: 12.4 },
  { groupKey: 'cheez-it-orig', title: 'Cheez-It Original Crackers', category: 'Chips & Snacks', store: 'Food Lion', product: 'Cheez-It Original', price: 4.79, size: '12.4 oz', oz: 12.4 },

  { groupKey: 'siete-tortilla', title: 'Siete Grain-Free Tortilla Chips', category: 'Chips & Snacks', store: 'Earth Fare', product: 'Siete Tortilla Chips', price: 5.99, size: '5.5 oz', oz: 5.5 },

  // ---- Drinks ----
  { groupKey: 'coke-2l', title: 'Coca-Cola / Pepsi (2-Liter)', category: 'Drinks', store: 'Walmart', product: 'Coca-Cola / Pepsi (2L)', price: 2.48, size: '67.6 oz', oz: 67.6 },
  { groupKey: 'coke-2l', title: 'Coca-Cola / Pepsi (2-Liter)', category: 'Drinks', store: 'Dollar General', product: 'Coca-Cola / Pepsi (2L)', price: 2.75, size: '67.6 oz', oz: 67.6 },
  { groupKey: 'coke-2l', title: 'Coca-Cola / Pepsi (2-Liter)', category: 'Drinks', store: 'Food Lion', product: 'Coca-Cola / Pepsi (2L)', price: 2.99, size: '67.6 oz', oz: 67.6 },
  { groupKey: 'coke-2l', title: 'Coca-Cola / Pepsi (2-Liter)', category: 'Drinks', store: 'Harris Teeter', product: 'Coca-Cola / Pepsi (2L)', price: 3.29, size: '67.6 oz', oz: 67.6 },

  { groupKey: 'sb-soda-2l', title: 'Store Brand 2-Liter Soda', category: 'Drinks', store: 'Walmart', product: 'Sam’s Cola (2L)', price: 1.18, size: '67.6 oz', oz: 67.6, storeBrand: true },
  { groupKey: 'sb-soda-2l', title: 'Store Brand 2-Liter Soda', category: 'Drinks', store: 'Food Lion', product: 'Food Lion Cola (2L)', price: 1.25, size: '67.6 oz', oz: 67.6, storeBrand: true },
  { groupKey: 'sb-soda-2l', title: 'Store Brand 2-Liter Soda', category: 'Drinks', store: 'Dollar General', product: 'Clover Valley Cola (2L)', price: 1.25, size: '67.6 oz', oz: 67.6, storeBrand: true },
  { groupKey: 'sb-soda-2l', title: 'Store Brand 2-Liter Soda', category: 'Drinks', store: 'Kroger', product: 'Big K Soda (2L)', price: 1.39, size: '67.6 oz', oz: 67.6, storeBrand: true },

  { groupKey: 'coke-12pk', title: 'Coca-Cola / Pepsi (12-Pack Cans)', category: 'Drinks', store: 'Walmart', product: 'Coca-Cola / Pepsi 12-Pack', price: 7.48, size: '12 cans', oz: 12, unit: 'can' },
  { groupKey: 'coke-12pk', title: 'Coca-Cola / Pepsi (12-Pack Cans)', category: 'Drinks', store: 'Dollar General', product: 'Coca-Cola / Pepsi 12-Pack', price: 7.95, size: '12 cans', oz: 12, unit: 'can' },
  { groupKey: 'coke-12pk', title: 'Coca-Cola / Pepsi (12-Pack Cans)', category: 'Drinks', store: 'Food Lion', product: 'Coca-Cola / Pepsi 12-Pack', price: 8.99, size: '12 cans', oz: 12, unit: 'can' },
  { groupKey: 'coke-12pk', title: 'Coca-Cola / Pepsi (12-Pack Cans)', category: 'Drinks', store: 'Harris Teeter', product: 'Coca-Cola / Pepsi 12-Pack', price: 9.99, size: '12 cans', oz: 12, unit: 'can' },

  { groupKey: 'monster-16', title: 'Monster Energy (16 oz Can)', category: 'Drinks', store: 'Dollar Tree', product: 'Monster Energy (select flavors)', price: 1.25, size: '16 oz', oz: 16 },
  { groupKey: 'monster-16', title: 'Monster Energy (16 oz Can)', category: 'Drinks', store: 'Walmart', product: 'Monster Energy (16 oz)', price: 2.28, size: '16 oz', oz: 16 },
  { groupKey: 'monster-16', title: 'Monster Energy (16 oz Can)', category: 'Drinks', store: 'Dollar General', product: 'Monster Energy (16 oz)', price: 2.65, size: '16 oz', oz: 16 },
  { groupKey: 'monster-16', title: 'Monster Energy (16 oz Can)', category: 'Drinks', store: 'Food Lion', product: 'Monster Energy (16 oz)', price: 2.79, size: '16 oz', oz: 16 },
  { groupKey: 'monster-16', title: 'Monster Energy (16 oz Can)', category: 'Drinks', store: 'Harris Teeter', product: 'Monster Energy (16 oz)', price: 2.99, size: '16 oz', oz: 16 },

  { groupKey: 'gatorade-28', title: 'Gatorade Thirst Quencher (28 oz)', category: 'Drinks', store: 'Dollar Tree', product: 'Gatorade (28 oz)', price: 1.25, size: '28 oz', oz: 28 },
  { groupKey: 'gatorade-28', title: 'Gatorade Thirst Quencher (28 oz)', category: 'Drinks', store: 'Walmart', product: 'Gatorade (28 oz)', price: 1.38, size: '28 oz', oz: 28 },
  { groupKey: 'gatorade-28', title: 'Gatorade Thirst Quencher (28 oz)', category: 'Drinks', store: 'Food Lion', product: 'Gatorade (28 oz)', price: 1.50, size: '28 oz', oz: 28 },
  { groupKey: 'gatorade-28', title: 'Gatorade Thirst Quencher (28 oz)', category: 'Drinks', store: 'Dollar General', product: 'Gatorade (28 oz)', price: 1.65, size: '28 oz', oz: 28 },
  { groupKey: 'gatorade-28', title: 'Gatorade Thirst Quencher (28 oz)', category: 'Drinks', store: 'Harris Teeter', product: 'Gatorade (28 oz)', price: 1.99, size: '28 oz', oz: 28 },

  // ---- Dairy & Eggs (each ice cream / cream brand is its OWN exact product!) ----
  { groupKey: 'tillamook-cookies-cream', title: 'Tillamook Cookies & Cream Ice Cream', category: 'Dairy & Eggs', store: 'Walmart', product: 'Tillamook Cookies & Cream Ice Cream', price: 4.97, size: '48 oz', oz: 48 },
  { groupKey: 'tillamook-cookies-cream', title: 'Tillamook Cookies & Cream Ice Cream', category: 'Dairy & Eggs', store: 'Food Lion', product: 'Tillamook Cookies & Cream Ice Cream', price: 6.49, size: '48 oz', oz: 48 },
  { groupKey: 'tillamook-cookies-cream', title: 'Tillamook Cookies & Cream Ice Cream', category: 'Dairy & Eggs', store: 'Harris Teeter', product: 'Tillamook Cookies & Cream Ice Cream', price: 6.99, size: '48 oz', oz: 48 },

  { groupKey: 'halo-top-pint', title: 'Halo Top Light Ice Cream (Pint)', category: 'Dairy & Eggs', store: 'Walmart', product: 'Halo Top Light Ice Cream', price: 4.48, size: '16 oz', oz: 16 },
  { groupKey: 'halo-top-pint', title: 'Halo Top Light Ice Cream (Pint)', category: 'Dairy & Eggs', store: 'Food Lion', product: 'Halo Top Light Ice Cream', price: 4.99, size: '16 oz', oz: 16 },
  { groupKey: 'halo-top-pint', title: 'Halo Top Light Ice Cream (Pint)', category: 'Dairy & Eggs', store: 'Earth Fare', product: 'Halo Top Light Ice Cream', price: 5.99, size: '16 oz', oz: 16 },

  { groupKey: 'sb-ice-cream-48', title: 'Store Brand Ice Cream (48 oz Tub)', category: 'Dairy & Eggs', store: 'Walmart', product: 'Great Value Ice Cream', price: 2.97, size: '48 oz', oz: 48, storeBrand: true },
  { groupKey: 'sb-ice-cream-48', title: 'Store Brand Ice Cream (48 oz Tub)', category: 'Dairy & Eggs', store: 'Food Lion', product: 'Food Lion Ice Cream', price: 3.19, size: '48 oz', oz: 48, storeBrand: true },
  { groupKey: 'sb-ice-cream-48', title: 'Store Brand Ice Cream (48 oz Tub)', category: 'Dairy & Eggs', store: 'Kroger', product: 'Kroger Deluxe Ice Cream', price: 3.29, size: '48 oz', oz: 48, storeBrand: true },
  { groupKey: 'sb-ice-cream-48', title: 'Store Brand Ice Cream (48 oz Tub)', category: 'Dairy & Eggs', store: 'Dollar General', product: 'Clover Valley Ice Cream', price: 3.50, size: '48 oz', oz: 48, storeBrand: true },

  { groupKey: 'aldens-organic-ice-cream', title: 'Alden’s Organic Ice Cream (48 oz)', category: 'Dairy & Eggs', store: 'Earth Fare', product: 'Alden’s Organic Ice Cream', price: 8.99, size: '48 oz', oz: 48 },

  { groupKey: 'daisy-sour-cream', title: 'Daisy Sour Cream (16 oz)', category: 'Dairy & Eggs', store: 'Walmart', product: 'Daisy Sour Cream', price: 2.68, size: '16 oz', oz: 16 },
  { groupKey: 'daisy-sour-cream', title: 'Daisy Sour Cream (16 oz)', category: 'Dairy & Eggs', store: 'Food Lion', product: 'Daisy Sour Cream', price: 2.99, size: '16 oz', oz: 16 },
  { groupKey: 'daisy-sour-cream', title: 'Daisy Sour Cream (16 oz)', category: 'Dairy & Eggs', store: 'Harris Teeter', product: 'Daisy Sour Cream', price: 3.29, size: '16 oz', oz: 16 },

  { groupKey: 'philly-cream-cheese', title: 'Philadelphia Cream Cheese (8 oz)', category: 'Dairy & Eggs', store: 'Walmart', product: 'Philadelphia Cream Cheese', price: 2.98, size: '8 oz', oz: 8 },
  { groupKey: 'philly-cream-cheese', title: 'Philadelphia Cream Cheese (8 oz)', category: 'Dairy & Eggs', store: 'Food Lion', product: 'Philadelphia Cream Cheese', price: 3.49, size: '8 oz', oz: 8 },
  { groupKey: 'philly-cream-cheese', title: 'Philadelphia Cream Cheese (8 oz)', category: 'Dairy & Eggs', store: 'Harris Teeter', product: 'Philadelphia Cream Cheese', price: 3.99, size: '8 oz', oz: 8 },

  { groupKey: 'sb-eggs-12', title: 'Store Brand Large Eggs (12 ct)', category: 'Dairy & Eggs', store: 'Walmart', product: 'Great Value Large Eggs', price: 2.98, size: '12 eggs', oz: 12, unit: 'egg', storeBrand: true },
  { groupKey: 'sb-eggs-12', title: 'Store Brand Large Eggs (12 ct)', category: 'Dairy & Eggs', store: 'Food Lion', product: 'Food Lion Large Eggs', price: 3.19, size: '12 eggs', oz: 12, unit: 'egg', storeBrand: true },
  { groupKey: 'sb-eggs-12', title: 'Store Brand Large Eggs (12 ct)', category: 'Dairy & Eggs', store: 'Kroger', product: 'Kroger Large Eggs', price: 3.29, size: '12 eggs', oz: 12, unit: 'egg', storeBrand: true },
  { groupKey: 'sb-eggs-12', title: 'Store Brand Large Eggs (12 ct)', category: 'Dairy & Eggs', store: 'Dollar General', product: 'Clover Valley Large Eggs', price: 3.35, size: '12 eggs', oz: 12, unit: 'egg', storeBrand: true },
  { groupKey: 'sb-eggs-12', title: 'Store Brand Large Eggs (12 ct)', category: 'Dairy & Eggs', store: 'Harris Teeter', product: 'Harris Teeter Large Eggs', price: 3.69, size: '12 eggs', oz: 12, unit: 'egg', storeBrand: true },

  { groupKey: 'vital-farms-eggs', title: 'Vital Farms Pasture-Raised Eggs (12 ct)', category: 'Dairy & Eggs', store: 'Earth Fare', product: 'Vital Farms Pasture-Raised Eggs', price: 7.49, size: '12 eggs', oz: 12, unit: 'egg' },

  { groupKey: 'sb-milk-gal', title: 'Store Brand Milk (1 Gallon)', category: 'Dairy & Eggs', store: 'Walmart', product: 'Great Value Milk (1 gal)', price: 2.98, size: '128 oz', oz: 128, storeBrand: true },
  { groupKey: 'sb-milk-gal', title: 'Store Brand Milk (1 Gallon)', category: 'Dairy & Eggs', store: 'Food Lion', product: 'Food Lion Milk (1 gal)', price: 3.19, size: '128 oz', oz: 128, storeBrand: true },
  { groupKey: 'sb-milk-gal', title: 'Store Brand Milk (1 Gallon)', category: 'Dairy & Eggs', store: 'Kroger', product: 'Kroger Milk (1 gal)', price: 3.19, size: '128 oz', oz: 128, storeBrand: true },
  { groupKey: 'sb-milk-gal', title: 'Store Brand Milk (1 Gallon)', category: 'Dairy & Eggs', store: 'Dollar General', product: 'Clover Valley Milk (1 gal)', price: 3.65, size: '128 oz', oz: 128, storeBrand: true },
  { groupKey: 'sb-milk-gal', title: 'Store Brand Milk (1 Gallon)', category: 'Dairy & Eggs', store: 'Harris Teeter', product: 'Harris Teeter Milk (1 gal)', price: 3.79, size: '128 oz', oz: 128, storeBrand: true },

  { groupKey: 'organic-valley-milk', title: 'Organic Valley Milk (1 Gallon)', category: 'Dairy & Eggs', store: 'Earth Fare', product: 'Organic Valley Milk (1 gal)', price: 7.99, size: '128 oz', oz: 128 },

  // ---- Meat & Protein ----
  { groupKey: 'chicken-breast-lb', title: 'Boneless Skinless Chicken Breast (per lb)', category: 'Meat & Protein', store: 'Food Lion', product: 'Food Lion Chicken Breast', price: 2.79, size: '16 oz', oz: 16, storeBrand: true },
  { groupKey: 'chicken-breast-lb', title: 'Boneless Skinless Chicken Breast (per lb)', category: 'Meat & Protein', store: 'Walmart', product: 'Great Value Chicken Breast', price: 2.97, size: '16 oz', oz: 16, storeBrand: true },
  { groupKey: 'chicken-breast-lb', title: 'Boneless Skinless Chicken Breast (per lb)', category: 'Meat & Protein', store: 'Kroger', product: 'Heritage Farm Chicken Breast', price: 2.99, size: '16 oz', oz: 16, storeBrand: true },
  { groupKey: 'chicken-breast-lb', title: 'Boneless Skinless Chicken Breast (per lb)', category: 'Meat & Protein', store: 'Harris Teeter', product: 'Harris Teeter Chicken Breast', price: 3.99, size: '16 oz', oz: 16, storeBrand: true },

  { groupKey: 'ef-organic-chicken', title: 'Organic Air-Chilled Chicken Breast (per lb)', category: 'Meat & Protein', store: 'Earth Fare', product: 'Organic Air-Chilled Chicken Breast', price: 8.99, size: '16 oz', oz: 16 },

  { groupKey: 'ground-beef-85', title: 'Ground Beef 85/15 (per lb)', category: 'Meat & Protein', store: 'Food Lion', product: 'Food Lion 85/15 Ground Round', price: 5.49, size: '16 oz', oz: 16, storeBrand: true },
  { groupKey: 'ground-beef-85', title: 'Ground Beef 85/15 (per lb)', category: 'Meat & Protein', store: 'Walmart', product: '85/15 Ground Beef', price: 5.64, size: '16 oz', oz: 16, storeBrand: true },
  { groupKey: 'ground-beef-85', title: 'Ground Beef 85/15 (per lb)', category: 'Meat & Protein', store: 'Kroger', product: 'Kroger 85/15 Ground Beef', price: 5.99, size: '16 oz', oz: 16, storeBrand: true },
  { groupKey: 'ground-beef-85', title: 'Ground Beef 85/15 (per lb)', category: 'Meat & Protein', store: 'Harris Teeter', product: 'Harris Teeter 85/15 Ground Beef', price: 6.99, size: '16 oz', oz: 16 },

  { groupKey: 'starkist-tuna', title: 'StarKist Chunk Light Tuna (5 oz)', category: 'Meat & Protein', store: 'Dollar Tree', product: 'StarKist Chunk Light Tuna', price: 1.25, size: '5 oz', oz: 5 },
  { groupKey: 'starkist-tuna', title: 'StarKist Chunk Light Tuna (5 oz)', category: 'Meat & Protein', store: 'Walmart', product: 'StarKist Chunk Light Tuna', price: 1.28, size: '5 oz', oz: 5 },
  { groupKey: 'starkist-tuna', title: 'StarKist Chunk Light Tuna (5 oz)', category: 'Meat & Protein', store: 'Food Lion', product: 'StarKist Chunk Light Tuna', price: 1.39, size: '5 oz', oz: 5 },
  { groupKey: 'starkist-tuna', title: 'StarKist Chunk Light Tuna (5 oz)', category: 'Meat & Protein', store: 'Harris Teeter', product: 'StarKist Chunk Light Tuna', price: 1.49, size: '5 oz', oz: 5 },

  // ---- Pantry & Frozen ----
  { groupKey: 'jif-peanut-butter', title: 'Jif Peanut Butter (16 oz)', category: 'Pantry & Frozen', store: 'Walmart', product: 'Jif Peanut Butter', price: 3.12, size: '16 oz', oz: 16 },
  { groupKey: 'jif-peanut-butter', title: 'Jif Peanut Butter (16 oz)', category: 'Pantry & Frozen', store: 'Dollar General', product: 'Jif Peanut Butter', price: 3.35, size: '16 oz', oz: 16 },
  { groupKey: 'jif-peanut-butter', title: 'Jif Peanut Butter (16 oz)', category: 'Pantry & Frozen', store: 'Food Lion', product: 'Jif Peanut Butter', price: 3.49, size: '16 oz', oz: 16 },

  { groupKey: 'sb-peanut-butter', title: 'Store Brand Peanut Butter (16 oz)', category: 'Pantry & Frozen', store: 'Walmart', product: 'Great Value Peanut Butter', price: 1.84, size: '16 oz', oz: 16, storeBrand: true },
  { groupKey: 'sb-peanut-butter', title: 'Store Brand Peanut Butter (16 oz)', category: 'Pantry & Frozen', store: 'Food Lion', product: 'Food Lion Peanut Butter', price: 1.99, size: '16 oz', oz: 16, storeBrand: true },
  { groupKey: 'sb-peanut-butter', title: 'Store Brand Peanut Butter (16 oz)', category: 'Pantry & Frozen', store: 'Dollar General', product: 'Clover Valley Peanut Butter', price: 2.00, size: '16 oz', oz: 16, storeBrand: true },

  { groupKey: 'kraft-mac-cheese', title: 'Kraft Original Mac & Cheese', category: 'Pantry & Frozen', store: 'Dollar Tree', product: 'Kraft Mac & Cheese', price: 1.25, size: '7.25 oz', oz: 7.25 },
  { groupKey: 'kraft-mac-cheese', title: 'Kraft Original Mac & Cheese', category: 'Pantry & Frozen', store: 'Walmart', product: 'Kraft Mac & Cheese', price: 1.28, size: '7.25 oz', oz: 7.25 },
  { groupKey: 'kraft-mac-cheese', title: 'Kraft Original Mac & Cheese', category: 'Pantry & Frozen', store: 'Food Lion', product: 'Kraft Mac & Cheese', price: 1.49, size: '7.25 oz', oz: 7.25 },

  { groupKey: 'red-baron-pizza', title: 'Red Baron Pepperoni Pizza', category: 'Pantry & Frozen', store: 'Walmart', product: 'Red Baron Classic Pepperoni', price: 4.98, size: '20.6 oz', oz: 20.6 },
  { groupKey: 'red-baron-pizza', title: 'Red Baron Pepperoni Pizza', category: 'Pantry & Frozen', store: 'Dollar General', product: 'Red Baron Classic Pepperoni', price: 5.25, size: '20.6 oz', oz: 20.6 },
  { groupKey: 'red-baron-pizza', title: 'Red Baron Pepperoni Pizza', category: 'Pantry & Frozen', store: 'Kroger', product: 'Red Baron Classic Pepperoni', price: 5.49, size: '20.6 oz', oz: 20.6 },
  { groupKey: 'red-baron-pizza', title: 'Red Baron Pepperoni Pizza', category: 'Pantry & Frozen', store: 'Food Lion', product: 'Red Baron Brick Oven Pepperoni', price: 6.99, size: '17.9 oz', oz: 17.9 },

  { groupKey: 'raos-marinara', title: 'Rao’s Homemade Marinara (24 oz)', category: 'Pantry & Frozen', store: 'Walmart', product: 'Rao’s Marinara', price: 6.88, size: '24 oz', oz: 24 },
  { groupKey: 'raos-marinara', title: 'Rao’s Homemade Marinara (24 oz)', category: 'Pantry & Frozen', store: 'Food Lion', product: 'Rao’s Marinara', price: 7.99, size: '24 oz', oz: 24 },
  { groupKey: 'raos-marinara', title: 'Rao’s Homemade Marinara (24 oz)', category: 'Pantry & Frozen', store: 'Harris Teeter', product: 'Rao’s Marinara', price: 8.49, size: '24 oz', oz: 24 },
  { groupKey: 'raos-marinara', title: 'Rao’s Homemade Marinara (24 oz)', category: 'Pantry & Frozen', store: 'Earth Fare', product: 'Rao’s Marinara', price: 8.99, size: '24 oz', oz: 24 },
]
