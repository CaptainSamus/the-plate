import type { BowlIngredient } from '../types'

/**
 * Bowl ingredients, Roots-style: base, protein, toppings, sauce.
 * Nutrition per portion is approximate (USDA-style values; meats by RAW weight,
 * which is how packages are labeled). Cost is a typical US grocery price for that
 * portion; when My Prices has the item (`buy`), your store's price is used instead.
 */
export const BOWL_INGREDIENTS: BowlIngredient[] = [
  // ---- Base ----
  { id: 'white-rice', short: 'Rice', step: 'base', name: 'White rice', portion: '1 cup cooked', calories: 205, protein: 4, carbs: 45, fat: 0, cost: 0.15 },
  { id: 'brown-rice', short: 'Brown Rice', step: 'base', name: 'Brown rice', portion: '1 cup cooked', calories: 218, protein: 5, carbs: 46, fat: 2, cost: 0.18 },
  { id: 'jasmine-rice', short: 'Jasmine Rice', step: 'base', name: 'Jasmine rice', portion: '1 cup cooked', calories: 205, protein: 4, carbs: 45, fat: 0, cost: 0.22 },
  { id: 'cauli-rice', short: 'Cauli Rice', step: 'base', name: 'Cauliflower rice', portion: '1 cup', calories: 25, protein: 2, carbs: 5, fat: 0, cost: 0.75, buy: { search: 'cauliflower rice', oz: 4 } },
  { id: 'romaine', short: 'Salad', step: 'base', name: 'Romaine / lettuce', portion: '2 cups', calories: 16, protein: 1, carbs: 3, fat: 0, cost: 0.5 },
  { id: 'greens', short: 'Greens', step: 'base', name: 'Spring mix greens', portion: '2 cups', calories: 15, protein: 1, carbs: 3, fat: 0, cost: 0.7 },
  { id: 'kale', short: 'Kale', step: 'base', name: 'Kale', portion: '2 cups chopped', calories: 16, protein: 1, carbs: 3, fat: 0, cost: 0.6 },
  { id: 'quinoa', short: 'Quinoa', step: 'base', name: 'Quinoa', portion: '1 cup cooked', calories: 222, protein: 8, carbs: 39, fat: 4, cost: 0.5 },
  { id: 'potatoes', short: 'Potato', step: 'base', name: 'Diced potatoes', portion: '1 cup (4.5 oz)', calories: 100, protein: 2, carbs: 22, fat: 0, cost: 0.64, buy: { search: 'diced potatoes', oz: 4.5 } },
  { id: 'zoodles', short: 'Zoodle', step: 'base', name: 'Zucchini noodles', portion: '1 cup (4 oz)', calories: 20, protein: 1, carbs: 4, fat: 0, cost: 1.16, buy: { search: 'zucchini noodles', oz: 4 } },

  // ---- Protein ----
  { id: 'chicken', short: 'Chicken', step: 'protein', name: 'Chicken breast', portion: '4 oz raw', calories: 120, protein: 26, carbs: 0, fat: 2, cost: 0.87 },
  { id: 'chicken-strips', short: 'Lemon Pepper Chicken', step: 'protein', name: 'Lemon pepper chicken strips', portion: '3 oz', calories: 140, protein: 23, carbs: 0, fat: 5, cost: 1.87, buy: { search: 'lemon pepper chicken breast strips', oz: 3 } },
  { id: 'beef-93', short: 'Beef', step: 'protein', name: 'Ground beef 93/7', portion: '4 oz raw', calories: 170, protein: 23, carbs: 0, fat: 8, cost: 1.5, buy: { search: 'ground beef', oz: 4 } },
  { id: 'beef-85', short: 'Beef', step: 'protein', name: 'Ground beef 85/15', portion: '4 oz raw', calories: 240, protein: 21, carbs: 0, fat: 17, cost: 1.35, buy: { search: 'ground beef', oz: 4 } },
  { id: 'turkey', short: 'Turkey', step: 'protein', name: 'Ground turkey 93/7', portion: '4 oz raw', calories: 170, protein: 21, carbs: 0, fat: 9, cost: 1.25, buy: { search: 'ground turkey', oz: 4 } },
  { id: 'steak', short: 'Steak', step: 'protein', name: 'Sirloin steak', portion: '4 oz raw', calories: 160, protein: 24, carbs: 0, fat: 7, cost: 2.25 },
  { id: 'salmon', short: 'Salmon', step: 'protein', name: 'Salmon', portion: '4 oz raw', calories: 230, protein: 23, carbs: 0, fat: 15, cost: 2.5 },
  { id: 'shrimp', short: 'Shrimp', step: 'protein', name: 'Shrimp', portion: '4 oz raw', calories: 96, protein: 20, carbs: 1, fat: 1, cost: 2.0 },
  { id: 'egg-whites', short: 'Egg White', step: 'protein', name: 'Liquid egg whites', portion: '5 oz (⅔ cup)', calories: 78, protein: 16, carbs: 1, fat: 0, cost: 0.78, buy: { search: 'egg whites', oz: 5 } },
  { id: 'eggs', short: 'Egg', step: 'protein', name: 'Eggs', portion: '2 large', calories: 140, protein: 12, carbs: 1, fat: 10, cost: 0.5 },
  { id: 'tofu', short: 'Tofu', step: 'protein', name: 'Firm tofu', portion: '4 oz', calories: 100, protein: 11, carbs: 2, fat: 6, cost: 0.6 },
  { id: 'rotisserie', short: 'Chicken', step: 'protein', name: 'Rotisserie chicken', portion: '4 oz', calories: 190, protein: 28, carbs: 0, fat: 8, cost: 1.4 },

  // ---- Toppings ----
  { id: 'corn', step: 'topping', name: 'Corn', portion: '½ cup', calories: 66, protein: 2, carbs: 15, fat: 1, cost: 0.25 },
  { id: 'chickpeas', step: 'topping', name: 'Chickpeas', portion: '½ cup', calories: 105, protein: 6, carbs: 17, fat: 2, cost: 0.3 },
  { id: 'black-beans', step: 'topping', name: 'Black beans', portion: '½ cup', calories: 110, protein: 7, carbs: 20, fat: 1, cost: 0.3 },
  { id: 'edamame', step: 'topping', name: 'Edamame', portion: '½ cup', calories: 95, protein: 9, carbs: 7, fat: 4, cost: 0.6 },
  { id: 'cucumber', step: 'topping', name: 'Cucumber', portion: '½ cup', calories: 8, protein: 0, carbs: 2, fat: 0, cost: 0.25 },
  { id: 'tomato', step: 'topping', name: 'Tomato', portion: '½ cup', calories: 16, protein: 1, carbs: 3, fat: 0, cost: 0.4, buy: { search: 'diced tomatoes', oz: 2.75 } },
  { id: 'red-onion', step: 'topping', name: 'Red onion', portion: '¼ cup', calories: 16, protein: 0, carbs: 4, fat: 0, cost: 0.2, buy: { search: 'diced red onions', oz: 1.4 } },
  { id: 'pickled-onion', step: 'topping', name: 'Pickled onion', portion: '2 tbsp', calories: 10, protein: 0, carbs: 2, fat: 0, cost: 0.15 },
  { id: 'peppers', step: 'topping', name: 'Bell peppers', portion: '½ cup', calories: 15, protein: 1, carbs: 3, fat: 0, cost: 0.4 },
  { id: 'broccoli', step: 'topping', name: 'Broccoli', portion: '1 cup', calories: 30, protein: 3, carbs: 6, fat: 0, cost: 0.5 },
  { id: 'mushrooms', step: 'topping', name: 'Mushrooms', portion: '½ cup', calories: 8, protein: 1, carbs: 1, fat: 0, cost: 0.25, buy: { search: 'sliced white mushrooms', oz: 1.5 } },
  { id: 'spinach', step: 'topping', name: 'Spinach', portion: '1 cup', calories: 7, protein: 1, carbs: 1, fat: 0, cost: 0.3 },
  { id: 'sweet-potato', step: 'topping', name: 'Roasted sweet potato', portion: '½ cup', calories: 90, protein: 2, carbs: 21, fat: 0, cost: 0.35 },
  { id: 'avocado', step: 'topping', name: 'Avocado', portion: '¼ avocado', calories: 80, protein: 1, carbs: 4, fat: 7, cost: 0.4 },
  { id: 'feta', step: 'topping', name: 'Feta', portion: '1 oz', calories: 75, protein: 4, carbs: 1, fat: 6, cost: 0.45 },
  { id: 'cheddar', step: 'topping', name: 'Shredded cheddar', portion: '¼ cup (1 oz)', calories: 110, protein: 7, carbs: 1, fat: 9, cost: 0.3 },
  { id: 'parmesan', step: 'topping', name: 'Parmesan', portion: '2 tbsp', calories: 40, protein: 4, carbs: 0, fat: 3, cost: 0.3, buy: { search: 'shredded parmesan cheese', oz: 0.35 } },
  { id: 'cottage', step: 'topping', name: 'Cottage cheese 2%', portion: '½ cup', calories: 90, protein: 12, carbs: 5, fat: 3, cost: 0.5, buy: { search: 'cottage cheese', oz: 4 } },
  { id: 'hummus', step: 'topping', name: 'Hummus', portion: '2 tbsp', calories: 70, protein: 2, carbs: 4, fat: 5, cost: 0.3 },
  { id: 'jalapeno', step: 'topping', name: 'Jalapeños', portion: '1 tbsp', calories: 5, protein: 0, carbs: 1, fat: 0, cost: 0.1 },

  // ---- Sauce ----
  { id: 'hot-sauce', step: 'sauce', name: 'Hot sauce', portion: '1 tsp', calories: 0, protein: 0, carbs: 0, fat: 0, cost: 0.03 },
  { id: 'salsa', step: 'sauce', name: 'Salsa', portion: '2 tbsp', calories: 10, protein: 0, carbs: 2, fat: 0, cost: 0.15 },
  { id: 'greek-yogurt', step: 'sauce', name: 'Greek yogurt sauce', portion: '2 tbsp', calories: 18, protein: 3, carbs: 1, fat: 0, cost: 0.15 },
  { id: 'tzatziki', step: 'sauce', name: 'Tzatziki', portion: '2 tbsp', calories: 30, protein: 1, carbs: 2, fat: 2, cost: 0.3 },
  { id: 'light-sour-cream', step: 'sauce', name: 'Light sour cream', portion: '2 tbsp', calories: 40, protein: 1, carbs: 2, fat: 3, cost: 0.1, buy: { search: 'light sour cream', oz: 1 } },
  { id: 'light-ranch', step: 'sauce', name: 'Light ranch', portion: '2 tbsp', calories: 70, protein: 0, carbs: 3, fat: 6, cost: 0.2 },
  { id: 'sriracha-mayo', step: 'sauce', name: 'Sriracha mayo', portion: '1 tbsp', calories: 90, protein: 0, carbs: 1, fat: 10, cost: 0.15 },
  { id: 'teriyaki', step: 'sauce', name: 'Teriyaki', portion: '1 tbsp', calories: 15, protein: 1, carbs: 3, fat: 0, cost: 0.1 },
  { id: 'bbq', step: 'sauce', name: 'BBQ sauce', portion: '2 tbsp', calories: 70, protein: 0, carbs: 17, fat: 0, cost: 0.15 },
  { id: 'buffalo', step: 'sauce', name: 'Buffalo sauce', portion: '1 tbsp', calories: 10, protein: 0, carbs: 0, fat: 1, cost: 0.1 },
  { id: 'vinaigrette', step: 'sauce', name: 'Lemon vinaigrette', portion: '2 tbsp', calories: 90, protein: 0, carbs: 2, fat: 9, cost: 0.25 },
  { id: 'tahini', step: 'sauce', name: 'Tahini', portion: '1 tbsp', calories: 90, protein: 3, carbs: 3, fat: 8, cost: 0.25 },
  { id: 'soy', step: 'sauce', name: 'Soy sauce', portion: '1 tbsp', calories: 10, protein: 1, carbs: 1, fat: 0, cost: 0.05 },
  { id: 'olive-oil', step: 'sauce', name: 'Olive oil', portion: '1 tbsp', calories: 120, protein: 0, carbs: 0, fat: 14, cost: 0.2 },
  { id: 'honey', step: 'sauce', name: 'Honey', portion: '1 tbsp', calories: 64, protein: 0, carbs: 17, fat: 0, cost: 0.15 },
]

export const STEPS: { id: BowlIngredient['step']; title: string; hint: string }[] = [
  { id: 'base', title: 'Base', hint: 'Pick one, two for half & half, or skip it.' },
  { id: 'protein', title: 'Protein', hint: 'Tap twice for a double.' },
  { id: 'topping', title: 'Toppings', hint: 'As many as you like.' },
  { id: 'sauce', title: 'Sauce', hint: 'Optional. Sauces add up fast, so watch the calories.' },
]
