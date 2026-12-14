export type GuideCategory =
  | 'Cereal & Breakfast'
  | 'Chips & Snacks'
  | 'Drinks'
  | 'Meat & Protein'
  | 'Dairy & Eggs'
  | 'Pantry & Frozen'

export type GuideStore =
  | 'Food Lion'
  | 'Dollar General'
  | 'Dollar Tree'
  | 'Walmart'
  | 'Kroger'
  | 'Harris Teeter'
  | 'Earth Fare'

export interface StoreOffer {
  store: GuideStore
  /** Exact product name or brand label */
  product: string
  /** Sticker price in USD */
  price: number
  /** Package size label (e.g. "12 oz", "2 L", "12 pk") */
  size: string
  /** Numeric size in oz (or count for eggs/packs) for apples-to-apples unit math */
  oz?: number
  /** Unit label when not oz (e.g. "ea", "can", "egg") */
  unit?: string
  /** True for store/generic brands (Food Lion, Clover Valley, Great Value, Kroger, etc.) */
  storeBrand?: boolean
  note?: string
}

export interface GuideItem {
  id: string
  name: string
  category: GuideCategory
  /** Strict phrases that must all match as whole words to merge a user's receipt item */
  match: string[]
  /** Words that disqualify a receipt item from matching this card */
  exclude?: string[]
  offers: StoreOffer[]
}

export const GUIDE_CATEGORIES: GuideCategory[] = [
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
 * Typical US shelf prices across local grocery, dollar, and specialty stores.
 * Includes both Name Brand and Store Brand entries so you can see the exact gap
 * (e.g. $5.99 Froot Loops vs $1.49 Food Lion Fruit Whirls) plus per-oz math.
 */
export const PRICE_GUIDE: GuideItem[] = [
  // ---- Cereal & Breakfast ----
  {
    id: 'fruit-cereal',
    name: 'Froot Loops / Fruit Rings Cereal',
    category: 'Cereal & Breakfast',
    match: ['froot loops', 'fruit loops', 'fruit rings', 'fruit whirls'],
    offers: [
      { store: 'Dollar Tree', product: 'Malt-O-Meal / Generic Tootie Fruities bag', price: 1.25, size: '7 oz', oz: 7, storeBrand: true },
      { store: 'Food Lion', product: 'Food Lion Fruit Whirls', price: 1.49, size: '12.2 oz', oz: 12.2, storeBrand: true, note: 'Store brand steal' },
      { store: 'Walmart', product: 'Great Value Fruit Spins', price: 1.98, size: '12.2 oz', oz: 12.2, storeBrand: true },
      { store: 'Dollar General', product: 'Clover Valley Fruit Circles', price: 2.25, size: '12.2 oz', oz: 12.2, storeBrand: true },
      { store: 'Kroger', product: 'Kroger Fruit Rings', price: 2.29, size: '12.2 oz', oz: 12.2, storeBrand: true },
      { store: 'Walmart', product: 'Kellogg’s Froot Loops', price: 4.98, size: '10.1 oz', oz: 10.1 },
      { store: 'Dollar General', product: 'Kellogg’s Froot Loops', price: 5.25, size: '10.1 oz', oz: 10.1 },
      { store: 'Food Lion', product: 'Kellogg’s Froot Loops', price: 5.99, size: '10.1 oz', oz: 10.1 },
      { store: 'Harris Teeter', product: 'Kellogg’s Froot Loops', price: 6.29, size: '10.1 oz', oz: 10.1 },
      { store: 'Earth Fare', product: 'Cascadian Farm Organic Fruitful O’s', price: 6.99, size: '10.2 oz', oz: 10.2 },
    ],
  },
  {
    id: 'cheerios-oats-cereal',
    name: 'Honey Nut Cheerios / Toasted Oats',
    category: 'Cereal & Breakfast',
    match: ['cheerios', 'toasted oats', 'honey nut'],
    offers: [
      { store: 'Food Lion', product: 'Food Lion Honey Nut Tasteeos', price: 1.79, size: '12.2 oz', oz: 12.2, storeBrand: true },
      { store: 'Walmart', product: 'Great Value Honey Nut O’s', price: 1.98, size: '12.2 oz', oz: 12.2, storeBrand: true },
      { store: 'Dollar General', product: 'Clover Valley Honey Nut O’s', price: 2.35, size: '12.2 oz', oz: 12.2, storeBrand: true },
      { store: 'Kroger', product: 'Kroger Honey Nut Toasted Oats', price: 2.49, size: '12.2 oz', oz: 12.2, storeBrand: true },
      { store: 'Dollar General', product: 'General Mills Honey Nut Cheerios', price: 4.95, size: '10.8 oz', oz: 10.8 },
      { store: 'Food Lion', product: 'General Mills Honey Nut Cheerios', price: 5.49, size: '10.8 oz', oz: 10.8 },
      { store: 'Harris Teeter', product: 'General Mills Honey Nut Cheerios', price: 5.79, size: '10.8 oz', oz: 10.8 },
      { store: 'Earth Fare', product: 'Nature’s Path Organic Honey O’s', price: 6.49, size: '10.6 oz', oz: 10.6 },
    ],
  },
  {
    id: 'rolled-oats',
    name: 'Old-Fashioned Rolled Oats',
    category: 'Cereal & Breakfast',
    match: ['rolled oats', 'oatmeal', 'quaker oats'],
    offers: [
      { store: 'Dollar Tree', product: 'Old-Fashioned Oats canister', price: 1.25, size: '18 oz', oz: 18, storeBrand: true },
      { store: 'Walmart', product: 'Great Value Old Fashioned Oats', price: 2.48, size: '42 oz', oz: 42, storeBrand: true },
      { store: 'Food Lion', product: 'Food Lion Old Fashioned Oats', price: 2.79, size: '42 oz', oz: 42, storeBrand: true },
      { store: 'Dollar General', product: 'Clover Valley Old Fashioned Oats', price: 2.95, size: '42 oz', oz: 42, storeBrand: true },
      { store: 'Kroger', product: 'Kroger Old Fashioned Oats', price: 3.19, size: '42 oz', oz: 42, storeBrand: true },
      { store: 'Food Lion', product: 'Quaker Old Fashioned Oats', price: 5.49, size: '42 oz', oz: 42 },
      { store: 'Earth Fare', product: 'Bob’s Red Mill Organic Rolled Oats', price: 6.99, size: '32 oz', oz: 32 },
    ],
  },

  // ---- Chips & Snacks ----
  {
    id: 'potato-chips',
    name: 'Classic Potato Chips',
    category: 'Chips & Snacks',
    match: ['potato chips', 'lays', 'lay’s'],
    offers: [
      { store: 'Dollar Tree', product: 'Brim’s / Wise Potato Chips', price: 1.25, size: '3.5 oz', oz: 3.5, storeBrand: true, note: 'Smaller bag' },
      { store: 'Food Lion', product: 'Food Lion Classic Potato Chips', price: 1.99, size: '8 oz', oz: 8, storeBrand: true },
      { store: 'Walmart', product: 'Great Value Classic Potato Chips', price: 1.98, size: '8 oz', oz: 8, storeBrand: true },
      { store: 'Dollar General', product: 'Clover Valley Potato Chips', price: 2.25, size: '8 oz', oz: 8, storeBrand: true },
      { store: 'Kroger', product: 'Kroger Classic Potato Chips', price: 2.49, size: '8 oz', oz: 8, storeBrand: true },
      { store: 'Walmart', product: 'Lay’s Classic Potato Chips', price: 3.98, size: '8 oz', oz: 8 },
      { store: 'Dollar General', product: 'Lay’s Classic Potato Chips', price: 4.50, size: '8 oz', oz: 8 },
      { store: 'Food Lion', product: 'Lay’s Classic Potato Chips', price: 4.79, size: '8 oz', oz: 8 },
      { store: 'Harris Teeter', product: 'Lay’s Classic Potato Chips', price: 4.99, size: '8 oz', oz: 8 },
      { store: 'Earth Fare', product: 'Kettle Brand / Late July Organic Chips', price: 5.49, size: '7.5 oz', oz: 7.5 },
    ],
  },
  {
    id: 'tortilla-chips',
    name: 'Doritos / Nacho Tortilla Chips',
    category: 'Chips & Snacks',
    match: ['doritos', 'tortilla chips', 'nacho cheese'],
    offers: [
      { store: 'Dollar Tree', product: 'Brim’s / Generic Tortilla Chips', price: 1.25, size: '5 oz', oz: 5, storeBrand: true },
      { store: 'Walmart', product: 'Great Value Nacho Tortilla Chips', price: 1.98, size: '9.75 oz', oz: 9.75, storeBrand: true },
      { store: 'Food Lion', product: 'Food Lion Nacho Tortilla Chips', price: 2.19, size: '9.75 oz', oz: 9.75, storeBrand: true },
      { store: 'Dollar General', product: 'Clover Valley Nacho Tortilla Chips', price: 2.50, size: '9.75 oz', oz: 9.75, storeBrand: true },
      { store: 'Walmart', product: 'Doritos Nacho Cheese', price: 4.98, size: '9.25 oz', oz: 9.25 },
      { store: 'Dollar General', product: 'Doritos Nacho Cheese', price: 5.50, size: '9.25 oz', oz: 9.25, note: 'Often 2 for $7 on weekend deals' },
      { store: 'Food Lion', product: 'Doritos Nacho Cheese', price: 5.79, size: '9.25 oz', oz: 9.25 },
      { store: 'Harris Teeter', product: 'Doritos Nacho Cheese', price: 5.99, size: '9.25 oz', oz: 9.25 },
      { store: 'Earth Fare', product: 'Siete / Late July Organic Tortilla Chips', price: 5.99, size: '5.5 oz', oz: 5.5 },
    ],
  },
  {
    id: 'sandwich-cookies',
    name: 'Oreos / Chocolate Sandwich Cookies',
    category: 'Chips & Snacks',
    match: ['oreo', 'sandwich cookies'],
    offers: [
      { store: 'Dollar Tree', product: 'Duplex / Chocolate Creme Cookies', price: 1.25, size: '10 oz', oz: 10, storeBrand: true },
      { store: 'Walmart', product: 'Great Value Twist & Shout Cookies', price: 2.24, size: '14.3 oz', oz: 14.3, storeBrand: true },
      { store: 'Food Lion', product: 'Food Lion Chocolate Sandwich Cookies', price: 2.49, size: '14.3 oz', oz: 14.3, storeBrand: true },
      { store: 'Dollar General', product: 'Clover Valley Fudge / Creme Cookies', price: 2.50, size: '14.3 oz', oz: 14.3, storeBrand: true },
      { store: 'Walmart', product: 'Nabisco Oreos (Regular)', price: 4.28, size: '13.29 oz', oz: 13.29 },
      { store: 'Dollar General', product: 'Nabisco Oreos (Regular)', price: 4.65, size: '13.29 oz', oz: 13.29 },
      { store: 'Food Lion', product: 'Nabisco Oreos (Regular)', price: 4.99, size: '13.29 oz', oz: 13.29 },
      { store: 'Earth Fare', product: 'Newman-O’s Organic Creme Cookies', price: 5.99, size: '13 oz', oz: 13 },
    ],
  },
  {
    id: 'cheese-crackers',
    name: 'Cheez-Its / Baked Cheese Crackers',
    category: 'Chips & Snacks',
    match: ['cheez-it', 'cheese crackers', 'cheddar crackers'],
    offers: [
      { store: 'Dollar Tree', product: 'Cheese Crackers box', price: 1.25, size: '4.5 oz', oz: 4.5, storeBrand: true },
      { store: 'Walmart', product: 'Great Value Cheese Dippers / Squares', price: 2.18, size: '12.4 oz', oz: 12.4, storeBrand: true },
      { store: 'Food Lion', product: 'Food Lion Baked Cheese Crackers', price: 2.39, size: '12.4 oz', oz: 12.4, storeBrand: true },
      { store: 'Dollar General', product: 'Clover Valley Baked Cheese Crackers', price: 2.50, size: '12.4 oz', oz: 12.4, storeBrand: true },
      { store: 'Walmart', product: 'Cheez-It Original', price: 3.98, size: '12.4 oz', oz: 12.4 },
      { store: 'Dollar General', product: 'Cheez-It Original', price: 4.35, size: '12.4 oz', oz: 12.4 },
      { store: 'Food Lion', product: 'Cheez-It Original', price: 4.79, size: '12.4 oz', oz: 12.4 },
      { store: 'Earth Fare', product: 'Annie’s Organic Cheddar Squares', price: 5.49, size: '7.5 oz', oz: 7.5 },
    ],
  },
  {
    id: 'peanuts',
    name: 'Roasted Peanuts',
    category: 'Chips & Snacks',
    match: ['peanuts', 'planters'],
    offers: [
      { store: 'Dollar Tree', product: 'Roasted Peanuts bag', price: 1.25, size: '6 oz', oz: 6, storeBrand: true },
      { store: 'Walmart', product: 'Great Value Dry Roasted Peanuts', price: 2.24, size: '16 oz', oz: 16, storeBrand: true },
      { store: 'Food Lion', product: 'Food Lion Dry Roasted Peanuts', price: 2.49, size: '16 oz', oz: 16, storeBrand: true },
      { store: 'Dollar General', product: 'Clover Valley Dry Roasted Peanuts', price: 2.65, size: '16 oz', oz: 16, storeBrand: true },
      { store: 'Food Lion', product: 'Planters Dry Roasted Peanuts', price: 4.29, size: '16 oz', oz: 16 },
      { store: 'Earth Fare', product: 'Organic Roasted Peanuts', price: 5.99, size: '12 oz', oz: 12 },
    ],
  },

  // ---- Drinks ----
  {
    id: 'soda-2l',
    name: '2-Liter Soda (Coke / Pepsi / Store)',
    category: 'Drinks',
    match: ['2 liter', '2l soda', 'cola 2l', 'pepsi 2l', 'coke 2l'],
    exclude: ['baking'],
    offers: [
      { store: 'Walmart', product: 'Sam’s Cola / Twist Up (2L)', price: 1.18, size: '67.6 oz', oz: 67.6, storeBrand: true },
      { store: 'Food Lion', product: 'Food Lion Cola / Citrus (2L)', price: 1.25, size: '67.6 oz', oz: 67.6, storeBrand: true },
      { store: 'Dollar General', product: 'Clover Valley Cola (2L)', price: 1.25, size: '67.6 oz', oz: 67.6, storeBrand: true },
      { store: 'Dollar Tree', product: 'Shasta / Stars & Stripes (2L / 1.25L)', price: 1.25, size: '42.2 oz', oz: 42.2 },
      { store: 'Kroger', product: 'Big K Soda (2L)', price: 1.39, size: '67.6 oz', oz: 67.6, storeBrand: true },
      { store: 'Walmart', product: 'Coca-Cola / Pepsi (2L)', price: 2.48, size: '67.6 oz', oz: 67.6 },
      { store: 'Dollar General', product: 'Coca-Cola / Pepsi (2L)', price: 2.75, size: '67.6 oz', oz: 67.6 },
      { store: 'Food Lion', product: 'Coca-Cola / Pepsi (2L)', price: 2.99, size: '67.6 oz', oz: 67.6 },
      { store: 'Harris Teeter', product: 'Coca-Cola / Pepsi (2L)', price: 3.29, size: '67.6 oz', oz: 67.6 },
    ],
  },
  {
    id: 'soda-12pk',
    name: '12-Pack Canned Soda',
    category: 'Drinks',
    match: ['12 pack', '12pk', '12-pack', 'cans soda'],
    offers: [
      { store: 'Walmart', product: 'Sam’s Cola 12-Pack', price: 4.12, size: '12 cans', oz: 12, unit: 'can', storeBrand: true },
      { store: 'Food Lion', product: 'Food Lion Soda 12-Pack', price: 4.29, size: '12 cans', oz: 12, unit: 'can', storeBrand: true },
      { store: 'Kroger', product: 'Big K Soda 12-Pack', price: 4.49, size: '12 cans', oz: 12, unit: 'can', storeBrand: true },
      { store: 'Dollar General', product: 'Clover Valley Soda 12-Pack', price: 4.50, size: '12 cans', oz: 12, unit: 'can', storeBrand: true },
      { store: 'Walmart', product: 'Coca-Cola / Pepsi 12-Pack', price: 7.48, size: '12 cans', oz: 12, unit: 'can' },
      { store: 'Dollar General', product: 'Coca-Cola / Pepsi 12-Pack', price: 7.95, size: '12 cans', oz: 12, unit: 'can', note: 'Often 3 for $15 on sale' },
      { store: 'Food Lion', product: 'Coca-Cola / Pepsi 12-Pack', price: 8.99, size: '12 cans', oz: 12, unit: 'can' },
      { store: 'Harris Teeter', product: 'Coca-Cola / Pepsi 12-Pack', price: 9.99, size: '12 cans', oz: 12, unit: 'can' },
      { store: 'Earth Fare', product: 'Zevia / Olipop 6–8 Pack', price: 8.99, size: '6 cans', oz: 6, unit: 'can' },
    ],
  },
  {
    id: 'energy-drink',
    name: 'Energy Drink (16 oz Can)',
    category: 'Drinks',
    match: ['monster', 'red bull', 'celsius', 'energy drink', 'ghost', 'alani', 'rip it'],
    offers: [
      { store: 'Dollar Tree', product: 'Rip It / 3D / Monster (select 16 oz)', price: 1.25, size: '16 oz', oz: 16, note: 'Huge steal when Monster/3D is in stock' },
      { store: 'Walmart', product: 'Monster Energy / Celsius', price: 2.28, size: '16 oz', oz: 16 },
      { store: 'Dollar General', product: 'Monster Energy (16 oz)', price: 2.65, size: '16 oz', oz: 16 },
      { store: 'Food Lion', product: 'Monster Energy (16 oz)', price: 2.79, size: '16 oz', oz: 16 },
      { store: 'Kroger', product: 'Monster Energy (16 oz)', price: 2.79, size: '16 oz', oz: 16 },
      { store: 'Harris Teeter', product: 'Monster / Celsius', price: 2.99, size: '16 oz', oz: 16 },
      { store: 'Earth Fare', product: 'Guayakí Yerba Mate / Clean Energy', price: 3.49, size: '15.5 oz', oz: 15.5 },
    ],
  },
  {
    id: 'sports-drink',
    name: 'Gatorade / Powerade (28 oz)',
    category: 'Drinks',
    match: ['gatorade', 'powerade', 'sports drink'],
    offers: [
      { store: 'Dollar Tree', product: 'Powerade / Gatorade (20–28 oz)', price: 1.25, size: '28 oz', oz: 28 },
      { store: 'Walmart', product: 'Powerade / Gatorade (28 oz)', price: 1.38, size: '28 oz', oz: 28 },
      { store: 'Food Lion', product: 'Gatorade (28 oz)', price: 1.50, size: '28 oz', oz: 28 },
      { store: 'Dollar General', product: 'Gatorade (28 oz)', price: 1.65, size: '28 oz', oz: 28 },
      { store: 'Harris Teeter', product: 'Gatorade (28 oz)', price: 1.99, size: '28 oz', oz: 28 },
      { store: 'Earth Fare', product: 'BodyArmor / Organic Electrolyte', price: 2.79, size: '16 oz', oz: 16 },
    ],
  },
  {
    id: 'bottled-water',
    name: 'Bottled Water (24-Pack)',
    category: 'Drinks',
    match: ['bottled water', 'water 24', 'spring water'],
    offers: [
      { store: 'Food Lion', product: 'Food Lion Purified Water 24-pk', price: 3.49, size: '24 btls', oz: 24, unit: 'btl', storeBrand: true },
      { store: 'Walmart', product: 'Great Value Purified Water 24-pk', price: 3.64, size: '24 btls', oz: 24, unit: 'btl', storeBrand: true },
      { store: 'Kroger', product: 'Kroger Purified Water 24-pk', price: 3.99, size: '24 btls', oz: 24, unit: 'btl', storeBrand: true },
      { store: 'Dollar General', product: 'Clover Valley Water 24-pk', price: 4.25, size: '24 btls', oz: 24, unit: 'btl', storeBrand: true },
      { store: 'Harris Teeter', product: 'Harris Teeter Water 24-pk', price: 4.49, size: '24 btls', oz: 24, unit: 'btl', storeBrand: true },
    ],
  },
  {
    id: 'orange-juice',
    name: 'Orange Juice (52 oz Carafe)',
    category: 'Drinks',
    match: ['orange juice', 'tropicana', 'simply orange'],
    offers: [
      { store: 'Dollar Tree', product: 'Orange Juice carton', price: 1.25, size: '32 oz', oz: 32, storeBrand: true },
      { store: 'Walmart', product: 'Great Value 100% Orange Juice', price: 3.18, size: '52 oz', oz: 52, storeBrand: true },
      { store: 'Food Lion', product: 'Food Lion 100% Orange Juice', price: 3.49, size: '52 oz', oz: 52, storeBrand: true },
      { store: 'Dollar General', product: 'Clover Valley / Tropicana OJ', price: 3.75, size: '52 oz', oz: 52 },
      { store: 'Kroger', product: 'Simply Orange / Tropicana', price: 4.49, size: '52 oz', oz: 52 },
      { store: 'Harris Teeter', product: 'Simply Orange', price: 4.99, size: '52 oz', oz: 52 },
      { store: 'Earth Fare', product: 'Uncle Matt’s Organic Orange Juice', price: 7.49, size: '52 oz', oz: 52 },
    ],
  },

  // ---- Meat & Protein ----
  {
    id: 'chicken-breast',
    name: 'Boneless Skinless Chicken Breast (per lb)',
    category: 'Meat & Protein',
    match: ['chicken breast'],
    offers: [
      { store: 'Food Lion', product: 'Food Lion Value Pack Chicken Breast', price: 2.79, size: '16 oz', oz: 16, storeBrand: true },
      { store: 'Walmart', product: 'Great Value Fresh Chicken Breast', price: 2.97, size: '16 oz', oz: 16, storeBrand: true },
      { store: 'Kroger', product: 'Heritage Farm Chicken Breast', price: 2.99, size: '16 oz', oz: 16, storeBrand: true },
      { store: 'Harris Teeter', product: 'Harris Teeter Fresh Chicken Breast', price: 3.99, size: '16 oz', oz: 16, storeBrand: true },
      { store: 'Dollar General', product: 'Frozen Chicken Breast bag (1.5 lb eq.)', price: 4.50, size: '16 oz', oz: 16, note: 'Limited freezer stock' },
      { store: 'Earth Fare', product: 'Organic Air-Chilled Chicken Breast', price: 8.99, size: '16 oz', oz: 16 },
    ],
  },
  {
    id: 'ground-beef-85',
    name: 'Ground Beef 85/15 (per lb)',
    category: 'Meat & Protein',
    match: ['ground beef', 'beef 85', '85/15'],
    offers: [
      { store: 'Food Lion', product: 'Food Lion 85/15 Ground Round', price: 5.49, size: '16 oz', oz: 16, storeBrand: true },
      { store: 'Walmart', product: '85/15 Ground Beef Roll', price: 5.64, size: '16 oz', oz: 16, storeBrand: true },
      { store: 'Kroger', product: 'Kroger 85/15 Ground Beef', price: 5.99, size: '16 oz', oz: 16, storeBrand: true },
      { store: 'Dollar General', product: 'Frozen 80/20 Ground Beef Chub', price: 5.75, size: '16 oz', oz: 16 },
      { store: 'Harris Teeter', product: 'Harris Teeter 85/15 Ground Beef', price: 6.99, size: '16 oz', oz: 16 },
      { store: 'Earth Fare', product: 'Grass-Fed Organic Ground Beef 85/15', price: 9.99, size: '16 oz', oz: 16 },
    ],
  },
  {
    id: 'canned-tuna',
    name: 'Canned Chunk Light Tuna (5 oz)',
    category: 'Meat & Protein',
    match: ['tuna', 'starkist'],
    offers: [
      { store: 'Walmart', product: 'Great Value Chunk Light Tuna', price: 0.96, size: '5 oz', oz: 5, storeBrand: true },
      { store: 'Food Lion', product: 'Food Lion Chunk Light Tuna', price: 0.99, size: '5 oz', oz: 5, storeBrand: true },
      { store: 'Dollar General', product: 'Clover Valley Chunk Light Tuna', price: 1.00, size: '5 oz', oz: 5, storeBrand: true },
      { store: 'Kroger', product: 'Kroger Chunk Light Tuna', price: 1.09, size: '5 oz', oz: 5, storeBrand: true },
      { store: 'Dollar Tree', product: 'StarKist Chunk Light Tuna', price: 1.25, size: '5 oz', oz: 5 },
      { store: 'Harris Teeter', product: 'StarKist Chunk Light Tuna', price: 1.49, size: '5 oz', oz: 5 },
      { store: 'Earth Fare', product: 'Wild Planet Skipjack Tuna', price: 3.99, size: '5 oz', oz: 5 },
    ],
  },

  // ---- Dairy & Eggs ----
  {
    id: 'eggs-dozen',
    name: 'Large Eggs (12 Count)',
    category: 'Dairy & Eggs',
    match: ['dozen eggs', 'large eggs', 'eggs 12'],
    exclude: ['white', 'noodle', 'hard-boiled', 'hard boiled', 'roll', 'bite', 'sandwich'],
    offers: [
      { store: 'Walmart', product: 'Great Value Large Eggs (12 ct)', price: 2.98, size: '12 eggs', oz: 12, unit: 'egg', storeBrand: true },
      { store: 'Food Lion', product: 'Food Lion Large Eggs (12 ct)', price: 3.19, size: '12 eggs', oz: 12, unit: 'egg', storeBrand: true },
      { store: 'Kroger', product: 'Kroger Large Eggs (12 ct)', price: 3.29, size: '12 eggs', oz: 12, unit: 'egg', storeBrand: true },
      { store: 'Dollar General', product: 'Clover Valley Large Eggs (12 ct)', price: 3.35, size: '12 eggs', oz: 12, unit: 'egg', storeBrand: true },
      { store: 'Harris Teeter', product: 'Harris Teeter Large Eggs (12 ct)', price: 3.69, size: '12 eggs', oz: 12, unit: 'egg', storeBrand: true },
      { store: 'Earth Fare', product: 'Vital Farms Pasture-Raised Eggs (12 ct)', price: 7.49, size: '12 eggs', oz: 12, unit: 'egg' },
    ],
  },
  {
    id: 'milk-gallon',
    name: 'Milk (1 Gallon)',
    category: 'Dairy & Eggs',
    match: ['gallon milk', '2% milk', 'whole milk', 'skim milk', '1% milk'],
    exclude: ['chocolate', 'almond', 'oat', 'coconut', 'evaporated', 'condensed'],
    offers: [
      { store: 'Walmart', product: 'Great Value Milk (1 gal)', price: 2.98, size: '128 oz', oz: 128, storeBrand: true },
      { store: 'Food Lion', product: 'Food Lion Milk (1 gal)', price: 3.19, size: '128 oz', oz: 128, storeBrand: true },
      { store: 'Kroger', product: 'Kroger Milk (1 gal)', price: 3.19, size: '128 oz', oz: 128, storeBrand: true },
      { store: 'Dollar General', product: 'Clover Valley Milk (1 gal)', price: 3.65, size: '128 oz', oz: 128, storeBrand: true },
      { store: 'Harris Teeter', product: 'Harris Teeter Milk (1 gal)', price: 3.79, size: '128 oz', oz: 128, storeBrand: true },
      { store: 'Earth Fare', product: 'Organic Valley Milk (1 gal)', price: 7.99, size: '128 oz', oz: 128 },
    ],
  },
  {
    id: 'shredded-cheddar',
    name: 'Shredded Cheddar Cheese (8 oz)',
    category: 'Dairy & Eggs',
    match: ['shredded cheddar', 'shredded cheese'],
    exclude: ['cracker', 'soup', 'broccoli', 'chips'],
    offers: [
      { store: 'Walmart', product: 'Great Value Shredded Cheddar', price: 2.22, size: '8 oz', oz: 8, storeBrand: true },
      { store: 'Food Lion', product: 'Food Lion Shredded Cheddar', price: 2.29, size: '8 oz', oz: 8, storeBrand: true },
      { store: 'Kroger', product: 'Kroger Shredded Cheddar', price: 2.49, size: '8 oz', oz: 8, storeBrand: true },
      { store: 'Dollar General', product: 'Clover Valley Shredded Cheddar', price: 2.50, size: '8 oz', oz: 8, storeBrand: true },
      { store: 'Dollar Tree', product: 'Shredded Cheddar (Plus cooler)', price: 3.00, size: '8 oz', oz: 8 },
      { store: 'Food Lion', product: 'Kraft / Sargento Shredded Cheddar', price: 4.19, size: '8 oz', oz: 8 },
      { store: 'Earth Fare', product: 'Organic Valley Shredded Cheddar', price: 5.99, size: '6 oz', oz: 6 },
    ],
  },
  {
    id: 'ice-cream',
    name: 'Ice Cream (48 oz Tub)',
    category: 'Dairy & Eggs',
    match: ['ice cream', 'breyers', 'blue bunny', 'ben & jerry'],
    offers: [
      { store: 'Dollar Tree', product: 'Pint Ice Cream (Plus freezer)', price: 1.25, size: '16 oz', oz: 16, storeBrand: true, note: 'Smaller pint size' },
      { store: 'Walmart', product: 'Great Value Ice Cream (48 oz)', price: 2.97, size: '48 oz', oz: 48, storeBrand: true },
      { store: 'Food Lion', product: 'Food Lion Ice Cream (48 oz)', price: 3.19, size: '48 oz', oz: 48, storeBrand: true },
      { store: 'Kroger', product: 'Kroger Deluxe Ice Cream (48 oz)', price: 3.29, size: '48 oz', oz: 48, storeBrand: true },
      { store: 'Dollar General', product: 'Clover Valley Ice Cream (48 oz)', price: 3.50, size: '48 oz', oz: 48, storeBrand: true },
      { store: 'Food Lion', product: 'Breyers / Edy’s Ice Cream (48 oz)', price: 5.49, size: '48 oz', oz: 48 },
      { store: 'Harris Teeter', product: 'Breyers / Blue Bunny (48 oz)', price: 5.99, size: '48 oz', oz: 48 },
      { store: 'Earth Fare', product: 'Alden’s Organic Ice Cream (48 oz)', price: 8.99, size: '48 oz', oz: 48 },
    ],
  },
  {
    id: 'sour-cream',
    name: 'Sour Cream (16 oz Tub)',
    category: 'Dairy & Eggs',
    match: ['sour cream', 'daisy sour cream'],
    offers: [
      { store: 'Walmart', product: 'Great Value Sour Cream', price: 1.97, size: '16 oz', oz: 16, storeBrand: true },
      { store: 'Food Lion', product: 'Food Lion Sour Cream', price: 1.99, size: '16 oz', oz: 16, storeBrand: true },
      { store: 'Kroger', product: 'Kroger Sour Cream', price: 2.19, size: '16 oz', oz: 16, storeBrand: true },
      { store: 'Dollar General', product: 'Clover Valley Sour Cream', price: 2.25, size: '16 oz', oz: 16, storeBrand: true },
      { store: 'Food Lion', product: 'Daisy Sour Cream', price: 2.99, size: '16 oz', oz: 16 },
      { store: 'Harris Teeter', product: 'Daisy Sour Cream', price: 3.29, size: '16 oz', oz: 16 },
      { store: 'Earth Fare', product: 'Organic Valley Sour Cream', price: 4.99, size: '16 oz', oz: 16 },
    ],
  },
  {
    id: 'cream-cheese',
    name: 'Cream Cheese (8 oz Block)',
    category: 'Dairy & Eggs',
    match: ['cream cheese', 'philadelphia cream cheese'],
    offers: [
      { store: 'Walmart', product: 'Great Value Cream Cheese', price: 1.48, size: '8 oz', oz: 8, storeBrand: true },
      { store: 'Food Lion', product: 'Food Lion Cream Cheese', price: 1.59, size: '8 oz', oz: 8, storeBrand: true },
      { store: 'Kroger', product: 'Kroger Cream Cheese', price: 1.79, size: '8 oz', oz: 8, storeBrand: true },
      { store: 'Dollar General', product: 'Clover Valley Cream Cheese', price: 1.85, size: '8 oz', oz: 8, storeBrand: true },
      { store: 'Food Lion', product: 'Philadelphia Cream Cheese', price: 3.49, size: '8 oz', oz: 8 },
      { store: 'Harris Teeter', product: 'Philadelphia Cream Cheese', price: 3.99, size: '8 oz', oz: 8 },
      { store: 'Earth Fare', product: 'Organic Valley Cream Cheese', price: 4.99, size: '8 oz', oz: 8 },
    ],
  },
  {
    id: 'greek-yogurt',
    name: 'Greek Yogurt (32 oz Tub)',
    category: 'Dairy & Eggs',
    match: ['greek yogurt', 'chobani', 'oikos', 'fage'],
    offers: [
      { store: 'Walmart', product: 'Great Value Plain Greek Yogurt', price: 3.54, size: '32 oz', oz: 32, storeBrand: true },
      { store: 'Food Lion', product: 'Food Lion Plain Greek Yogurt', price: 3.79, size: '32 oz', oz: 32, storeBrand: true },
      { store: 'Kroger', product: 'Kroger Plain Greek Yogurt', price: 3.99, size: '32 oz', oz: 32, storeBrand: true },
      { store: 'Food Lion', product: 'Chobani / Oikos Greek Yogurt', price: 5.99, size: '32 oz', oz: 32 },
      { store: 'Harris Teeter', product: 'Fage Total Greek Yogurt', price: 6.99, size: '32 oz', oz: 32 },
      { store: 'Earth Fare', product: 'Stonyfield Organic Greek Yogurt', price: 7.99, size: '32 oz', oz: 32 },
    ],
  },
  {
    id: 'butter-sticks',
    name: 'Butter (1 lb / 4 Sticks)',
    category: 'Dairy & Eggs',
    match: ['salted butter', 'unsalted butter', 'sweet cream butter', 'land o lakes'],
    exclude: ['peanut', 'almond', 'apple', 'cookie'],
    offers: [
      { store: 'Walmart', product: 'Great Value Salted Butter', price: 3.98, size: '16 oz', oz: 16, storeBrand: true },
      { store: 'Food Lion', product: 'Food Lion Salted Butter', price: 4.19, size: '16 oz', oz: 16, storeBrand: true },
      { store: 'Kroger', product: 'Kroger Salted Butter', price: 4.29, size: '16 oz', oz: 16, storeBrand: true },
      { store: 'Dollar General', product: 'Clover Valley Butter', price: 4.50, size: '16 oz', oz: 16, storeBrand: true },
      { store: 'Food Lion', product: 'Land O Lakes Butter', price: 5.99, size: '16 oz', oz: 16 },
      { store: 'Earth Fare', product: 'Kerrygold / Organic Grass-Fed Butter', price: 7.49, size: '16 oz', oz: 16 },
    ],
  },

  // ---- Pantry & Frozen ----
  {
    id: 'white-bread',
    name: 'Sandwich Bread (20 oz Loaf)',
    category: 'Pantry & Frozen',
    match: ['white bread', 'wheat bread', 'sandwich bread', 'wonder bread'],
    offers: [
      { store: 'Dollar Tree', product: 'White / Wheat Sandwich Bread', price: 1.25, size: '20 oz', oz: 20, storeBrand: true },
      { store: 'Food Lion', product: 'Food Lion White Bread', price: 1.39, size: '20 oz', oz: 20, storeBrand: true },
      { store: 'Walmart', product: 'Great Value White Bread', price: 1.42, size: '20 oz', oz: 20, storeBrand: true },
      { store: 'Dollar General', product: 'Clover Valley White Bread', price: 1.50, size: '20 oz', oz: 20, storeBrand: true },
      { store: 'Kroger', product: 'Kroger White Bread', price: 1.59, size: '20 oz', oz: 20, storeBrand: true },
      { store: 'Food Lion', product: 'Nature’s Own / Sara Lee Bread', price: 3.99, size: '20 oz', oz: 20 },
      { store: 'Earth Fare', product: 'Dave’s Killer Bread Organic', price: 6.49, size: '21 oz', oz: 21 },
    ],
  },
  {
    id: 'mac-and-cheese',
    name: 'Boxed Mac & Cheese',
    category: 'Pantry & Frozen',
    match: ['mac and cheese', 'mac & cheese', 'kraft mac'],
    offers: [
      { store: 'Walmart', product: 'Great Value Mac & Cheese', price: 0.58, size: '7.25 oz', oz: 7.25, storeBrand: true },
      { store: 'Food Lion', product: 'Food Lion Mac & Cheese', price: 0.65, size: '7.25 oz', oz: 7.25, storeBrand: true },
      { store: 'Kroger', product: 'Kroger Mac & Cheese', price: 0.69, size: '7.25 oz', oz: 7.25, storeBrand: true },
      { store: 'Dollar General', product: 'Clover Valley Mac & Cheese', price: 0.75, size: '7.25 oz', oz: 7.25, storeBrand: true },
      { store: 'Dollar Tree', product: 'Kraft Original Mac & Cheese', price: 1.25, size: '7.25 oz', oz: 7.25 },
      { store: 'Food Lion', product: 'Kraft Original Mac & Cheese', price: 1.49, size: '7.25 oz', oz: 7.25 },
      { store: 'Earth Fare', product: 'Annie’s Organic Shells & Cheddar', price: 3.49, size: '6 oz', oz: 6 },
    ],
  },
  {
    id: 'peanut-butter',
    name: 'Peanut Butter (16 oz Jar)',
    category: 'Pantry & Frozen',
    match: ['peanut butter', 'jif peanut', 'skippy peanut'],
    exclude: ['cup', 'cookie', 'cracker', 'bar', 'cereal'],
    offers: [
      { store: 'Dollar Tree', product: 'Peanut Butter jar', price: 1.25, size: '12 oz', oz: 12, storeBrand: true },
      { store: 'Walmart', product: 'Great Value Peanut Butter', price: 1.84, size: '16 oz', oz: 16, storeBrand: true },
      { store: 'Food Lion', product: 'Food Lion Peanut Butter', price: 1.99, size: '16 oz', oz: 16, storeBrand: true },
      { store: 'Dollar General', product: 'Clover Valley Peanut Butter', price: 2.00, size: '16 oz', oz: 16, storeBrand: true },
      { store: 'Food Lion', product: 'Jif Peanut Butter', price: 3.49, size: '16 oz', oz: 16 },
      { store: 'Earth Fare', product: 'Santa Cruz Organic Peanut Butter', price: 6.49, size: '16 oz', oz: 16 },
    ],
  },
  {
    id: 'frozen-pizza',
    name: 'Frozen Pepperoni Pizza (Full Size)',
    category: 'Pantry & Frozen',
    match: ['frozen pizza', 'pepperoni pizza', 'red baron', 'tombstone', 'digiorno'],
    offers: [
      { store: 'Walmart', product: 'Great Value / Jack’s Pepperoni Pizza', price: 3.98, size: '14.3 oz', oz: 14.3, storeBrand: true },
      { store: 'Food Lion', product: 'Tombstone Original Pepperoni', price: 4.99, size: '18.5 oz', oz: 18.5 },
      { store: 'Dollar General', product: 'Tombstone / Red Baron Pepperoni', price: 5.25, size: '18.5 oz', oz: 18.5 },
      { store: 'Kroger', product: 'Red Baron Classic Pepperoni', price: 5.49, size: '20.6 oz', oz: 20.6 },
      { store: 'Food Lion', product: 'Red Baron Brick Oven Pepperoni', price: 6.99, size: '17.9 oz', oz: 17.9 },
      { store: 'Harris Teeter', product: 'DiGiorno Rising Crust Pepperoni', price: 7.99, size: '27.5 oz', oz: 27.5 },
      { store: 'Earth Fare', product: 'Newman’s Own / Organic Uncured Pizza', price: 9.49, size: '15 oz', oz: 15 },
    ],
  },
  {
    id: 'pasta-marinara',
    name: 'Pasta Sauce / Marinara (24 oz Jar)',
    category: 'Pantry & Frozen',
    match: ['marinara', 'pasta sauce', 'prego', 'ragu', 'rao'],
    offers: [
      { store: 'Dollar Tree', product: 'Traditional Pasta Sauce (24 oz)', price: 1.25, size: '24 oz', oz: 24, storeBrand: true },
      { store: 'Walmart', product: 'Great Value Traditional Pasta Sauce', price: 1.67, size: '24 oz', oz: 24, storeBrand: true },
      { store: 'Food Lion', product: 'Food Lion Traditional Pasta Sauce', price: 1.79, size: '24 oz', oz: 24, storeBrand: true },
      { store: 'Dollar General', product: 'Clover Valley Pasta Sauce', price: 1.85, size: '24 oz', oz: 24, storeBrand: true },
      { store: 'Food Lion', product: 'Prego Traditional Marinara', price: 2.99, size: '24 oz', oz: 24 },
      { store: 'Harris Teeter', product: 'Rao’s Homemade Marinara', price: 8.49, size: '24 oz', oz: 24 },
      { store: 'Earth Fare', product: 'Organic Marinara / Rao’s', price: 8.99, size: '24 oz', oz: 24 },
    ],
  },
]
