import type { SandwichPart, SandwichRole } from '../types'

/**
 * Typical sandwich packages: a store-brand price, what's in the pack, the label's serving
 * and nutrition, and how long it keeps once opened (USDA-style fridge guidance).
 * These are starting points. Swap in your own price from My Prices and check the
 * slice count on your bag, since that's what changes the math the most.
 */
export type PartPreset = Omit<SandwichPart, 'id'> & { key: string; search: string }

export const SANDWICH_PRESETS: PartPreset[] = [
  // ---- Bread ----
  { key: 'white-bread', role: 'bread', name: 'White sandwich bread', search: 'white bread', searchKroger: 'white sandwich bread', packPrice: 1.79, packUnits: 20, unit: 'slice', perSandwich: 2, servingUnits: 1, calories: 70, protein: 2, carbs: 13, fat: 1, keepsDays: 7 },
  { key: 'wheat-bread', role: 'bread', name: 'Whole wheat bread', search: 'wheat bread', searchKroger: 'wheat bread', packPrice: 2.29, packUnits: 20, unit: 'slice', perSandwich: 2, servingUnits: 1, calories: 80, protein: 4, carbs: 14, fat: 1, keepsDays: 7 },
  { key: 'thick-bread', role: 'bread', name: 'Thick-sliced premium bread', search: 'bread', searchKroger: 'texas toast bread', packPrice: 3.99, packUnits: 16, unit: 'slice', perSandwich: 2, servingUnits: 1, calories: 110, protein: 4, carbs: 20, fat: 1.5, keepsDays: 7 },
  { key: 'seed-bread', role: 'bread', name: 'Organic seeded bread', search: 'seed bread', searchKroger: 'whole grain seeded bread', packPrice: 5.99, packUnits: 16, unit: 'slice', perSandwich: 2, servingUnits: 1, calories: 120, protein: 5, carbs: 22, fat: 1.5, keepsDays: 7 },
  { key: 'light-bread', role: 'bread', name: 'Light bread (45 cal)', search: 'light bread', searchKroger: 'light bread 45 calories', packPrice: 3.49, packUnits: 18, unit: 'slice', perSandwich: 2, servingUnits: 1, calories: 45, protein: 3, carbs: 9, fat: 0.5, keepsDays: 7 },
  { key: 'sandwich-thins', role: 'bread', name: 'Sandwich thins', search: 'sandwich thins', packPrice: 3.49, packUnits: 8, unit: 'thin', perSandwich: 1, servingUnits: 1, calories: 100, protein: 5, carbs: 22, fat: 1, keepsDays: 7 },
  { key: 'sub-rolls', role: 'bread', name: 'Hoagie / sub rolls', search: 'hoagie rolls', packPrice: 2.99, packUnits: 6, unit: 'roll', perSandwich: 1, servingUnits: 1, calories: 210, protein: 7, carbs: 38, fat: 3, keepsDays: 5 },
  { key: 'tortillas', role: 'bread', name: 'Large flour tortillas', search: 'flour tortillas', searchKroger: 'large flour tortillas', packPrice: 2.99, packUnits: 8, unit: 'wrap', perSandwich: 1, servingUnits: 1, calories: 210, protein: 6, carbs: 35, fat: 5, keepsDays: 14 },
  { key: 'lowcarb-wraps', role: 'bread', name: 'Low-carb wraps', search: 'carb wraps', searchKroger: 'low carb tortilla wraps', packPrice: 3.99, packUnits: 8, unit: 'wrap', perSandwich: 1, servingUnits: 1, calories: 70, protein: 5, carbs: 19, fat: 3, keepsDays: 14 },
  { key: 'english-muffins', role: 'bread', name: 'English muffins', search: 'english muffins', packPrice: 1.99, packUnits: 6, unit: 'muffin', perSandwich: 1, servingUnits: 1, calories: 120, protein: 4, carbs: 25, fat: 1, keepsDays: 7 },

  // ---- Protein ----
  { key: 'turkey', role: 'protein', name: 'Sliced turkey breast (pack)', search: 'turkey breast', searchKroger: 'sliced turkey lunch meat', packPrice: 3.99, packUnits: 9, unit: 'oz', perSandwich: 3, servingUnits: 2, calories: 50, protein: 10, carbs: 1, fat: 0.5, keepsDays: 5 },
  { key: 'deli-turkey', role: 'protein', name: 'Deli counter turkey', search: 'deli turkey', searchKroger: 'turkey breast deli sliced', packPrice: 8.99, packUnits: 16, unit: 'oz', perSandwich: 3, servingUnits: 2, calories: 60, protein: 12, carbs: 1, fat: 1, keepsDays: 4 },
  { key: 'ham', role: 'protein', name: 'Sliced ham (pack)', search: 'ham', searchKroger: 'lunch meat ham', packPrice: 3.49, packUnits: 9, unit: 'oz', perSandwich: 3, servingUnits: 2, calories: 60, protein: 10, carbs: 2, fat: 1.5, keepsDays: 5 },
  { key: 'chicken-deli', role: 'protein', name: 'Sliced chicken breast (pack)', search: 'chicken breast', searchKroger: 'sliced chicken breast lunch meat', packPrice: 3.99, packUnits: 9, unit: 'oz', perSandwich: 3, servingUnits: 2, calories: 50, protein: 10, carbs: 1, fat: 0.5, keepsDays: 5 },
  { key: 'roast-beef', role: 'protein', name: 'Sliced roast beef (pack)', search: 'roast beef', searchKroger: 'roast beef lunch meat', packPrice: 4.49, packUnits: 7, unit: 'oz', perSandwich: 3, servingUnits: 2, calories: 70, protein: 12, carbs: 1, fat: 2, keepsDays: 5 },
  { key: 'salami', role: 'protein', name: 'Genoa salami', search: 'salami', searchKroger: 'genoa salami sliced', packPrice: 3.99, packUnits: 7, unit: 'oz', perSandwich: 1, servingUnits: 1, calories: 110, protein: 6, carbs: 0, fat: 9, keepsDays: 10 },
  { key: 'tuna', role: 'protein', name: 'Canned tuna in water', search: 'tuna', searchKroger: 'chunk light tuna in water', packPrice: 1.19, packUnits: 4, unit: 'oz drained', perSandwich: 2, servingUnits: 2, calories: 50, protein: 11, carbs: 0, fat: 0.5, keepsDays: 4 },
  { key: 'bacon', role: 'protein', name: 'Bacon', search: 'bacon', searchKroger: 'bacon', packPrice: 4.99, packUnits: 14, unit: 'slice', perSandwich: 3, servingUnits: 2, calories: 80, protein: 6, carbs: 0, fat: 6, keepsDays: 7 },
  { key: 'eggs', role: 'protein', name: 'Eggs (dozen)', search: 'eggs', searchKroger: 'large eggs dozen', packPrice: 2.99, packUnits: 12, unit: 'egg', perSandwich: 2, servingUnits: 1, calories: 70, protein: 6, carbs: 0, fat: 5, keepsDays: 35 },
  { key: 'pb', role: 'protein', name: 'Peanut butter', search: 'peanut butter', searchKroger: 'creamy peanut butter', packPrice: 2.49, packUnits: 28, unit: 'tbsp', perSandwich: 2, servingUnits: 2, calories: 190, protein: 7, carbs: 7, fat: 16, keepsDays: 90 },

  // ---- Cheese ----
  { key: 'american', role: 'cheese', name: 'American singles', search: 'american cheese', searchKroger: 'american cheese slices', packPrice: 2.49, packUnits: 16, unit: 'slice', perSandwich: 1, servingUnits: 1, calories: 60, protein: 3, carbs: 2, fat: 4.5, keepsDays: 30 },
  { key: 'provolone', role: 'cheese', name: 'Provolone slices', search: 'provolone', searchKroger: 'sliced provolone cheese', packPrice: 2.79, packUnits: 10, unit: 'slice', perSandwich: 1, servingUnits: 1, calories: 70, protein: 5, carbs: 0, fat: 5, keepsDays: 21 },
  { key: 'swiss', role: 'cheese', name: 'Swiss slices', search: 'swiss cheese', searchKroger: 'sliced swiss cheese', packPrice: 2.99, packUnits: 10, unit: 'slice', perSandwich: 1, servingUnits: 1, calories: 80, protein: 6, carbs: 0, fat: 6, keepsDays: 21 },
  { key: 'cheddar', role: 'cheese', name: 'Cheddar slices', search: 'cheddar slices', searchKroger: 'sliced cheddar cheese', packPrice: 2.79, packUnits: 10, unit: 'slice', perSandwich: 1, servingUnits: 1, calories: 80, protein: 5, carbs: 0, fat: 6.5, keepsDays: 21 },
  { key: 'light-cheese', role: 'cheese', name: 'Reduced-fat cheese slices', search: 'reduced fat cheese', searchKroger: 'reduced fat cheese slices', packPrice: 2.99, packUnits: 10, unit: 'slice', perSandwich: 1, servingUnits: 1, calories: 50, protein: 5, carbs: 0, fat: 3, keepsDays: 21 },

  // ---- Veggies ----
  { key: 'lettuce', role: 'veg', name: 'Romaine hearts (3 pack)', search: 'romaine', searchKroger: 'romaine hearts', packPrice: 2.99, packUnits: 30, unit: 'leaf', perSandwich: 2, servingUnits: 1, calories: 2, protein: 0, carbs: 0.3, fat: 0, keepsDays: 7 },
  { key: 'tomato', role: 'veg', name: 'Tomato', search: 'tomato', searchKroger: 'roma tomato', packPrice: 0.89, packUnits: 8, unit: 'slice', perSandwich: 2, servingUnits: 1, calories: 3, protein: 0.1, carbs: 0.7, fat: 0, keepsDays: 5 },
  { key: 'onion', role: 'veg', name: 'Red onion', search: 'red onion', packPrice: 1.0, packUnits: 20, unit: 'slice', perSandwich: 2, servingUnits: 1, calories: 4, protein: 0.1, carbs: 1, fat: 0, keepsDays: 14 },
  { key: 'pickles', role: 'veg', name: 'Dill pickle chips', search: 'pickle', searchKroger: 'dill pickle chips', packPrice: 2.49, packUnits: 60, unit: 'chip', perSandwich: 4, servingUnits: 1, calories: 1, protein: 0, carbs: 0.2, fat: 0, keepsDays: 90 },
  { key: 'spinach', role: 'veg', name: 'Baby spinach (5 oz)', search: 'spinach', searchKroger: 'baby spinach', packPrice: 2.49, packUnits: 10, unit: 'handful', perSandwich: 1, servingUnits: 1, calories: 7, protein: 1, carbs: 1, fat: 0, keepsDays: 5 },

  // ---- Spreads ----
  { key: 'mayo', role: 'spread', name: 'Mayo (30 oz)', search: 'mayonnaise', searchKroger: 'mayonnaise', packPrice: 3.99, packUnits: 62, unit: 'tbsp', perSandwich: 1, servingUnits: 1, calories: 90, protein: 0, carbs: 0, fat: 10, keepsDays: 60 },
  { key: 'light-mayo', role: 'spread', name: 'Light mayo (30 oz)', search: 'light mayonnaise', searchKroger: 'light mayonnaise', packPrice: 3.99, packUnits: 62, unit: 'tbsp', perSandwich: 1, servingUnits: 1, calories: 35, protein: 0, carbs: 1, fat: 3.5, keepsDays: 60 },
  { key: 'mustard', role: 'spread', name: 'Yellow mustard', search: 'mustard', searchKroger: 'yellow mustard', packPrice: 1.29, packUnits: 28, unit: 'tbsp', perSandwich: 1, servingUnits: 1, calories: 15, protein: 1, carbs: 1, fat: 1, keepsDays: 365 },
  { key: 'light-ranch', role: 'spread', name: 'Light ranch', search: 'ranch', searchKroger: 'light ranch dressing', packPrice: 2.99, packUnits: 32, unit: 'tbsp', perSandwich: 1, servingUnits: 1, calories: 35, protein: 0, carbs: 1.5, fat: 3, keepsDays: 60 },
  { key: 'hummus', role: 'spread', name: 'Hummus (10 oz)', search: 'hummus', searchKroger: 'hummus', packPrice: 3.49, packUnits: 20, unit: 'tbsp', perSandwich: 2, servingUnits: 2, calories: 70, protein: 2, carbs: 4, fat: 5, keepsDays: 7 },
  { key: 'jelly', role: 'spread', name: 'Grape jelly', search: 'jelly', searchKroger: 'grape jelly', packPrice: 2.49, packUnits: 25, unit: 'tbsp', perSandwich: 1, servingUnits: 1, calories: 50, protein: 0, carbs: 13, fat: 0, keepsDays: 180 },
]

export const ROLES: { id: SandwichRole; title: string }[] = [
  { id: 'bread', title: 'Bread' },
  { id: 'protein', title: 'Meat / protein' },
  { id: 'cheese', title: 'Cheese' },
  { id: 'veg', title: 'Veggies' },
  { id: 'spread', title: 'Spreads' },
]

/** One-tap starters. */
export const STARTERS: { name: string; keys: string[] }[] = [
  { name: 'Turkey & cheese', keys: ['wheat-bread', 'turkey', 'provolone', 'lettuce', 'light-mayo'] },
  { name: 'Ham & Swiss', keys: ['white-bread', 'ham', 'swiss', 'mustard'] },
  { name: 'Roast beef sub', keys: ['sub-rolls', 'roast-beef', 'provolone', 'lettuce', 'onion', 'light-mayo'] },
  { name: 'Chicken wrap', keys: ['lowcarb-wraps', 'chicken-deli', 'light-cheese', 'spinach', 'light-ranch'] },
  { name: 'Tuna', keys: ['wheat-bread', 'tuna', 'light-mayo', 'lettuce'] },
  { name: 'PB & J', keys: ['white-bread', 'pb', 'jelly'] },
]

/** What freezes well, for the "eat it before it turns" tip. */
export const FREEZES: Partial<Record<SandwichRole, string>> = {
  bread: 'Bread freezes for 3 months; toast slices straight from the freezer.',
  protein: 'Deli meat freezes for 1–2 months: split the pack into sandwich-size bags the day you open it.',
  cheese: 'Sliced cheese freezes fine for melting (it gets a bit crumbly cold).',
}
