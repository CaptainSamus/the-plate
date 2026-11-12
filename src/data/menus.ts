import type { Chain } from '../types'

/**
 * Built-in restaurant nutrition data.
 *
 * Numbers are approximate, compiled from each chain's published nutrition
 * guides. Menus and recipes change, so treat these as close estimates and check
 * the restaurant's own nutrition calculator when precision matters.
 * "Build" items are suggested orders whose totals were added up from the
 * individual ingredients listed in the note.
 */
export const MENU_DATA_NOTE =
  'Approximate values from each chain’s published nutrition info. Menus change, so check the restaurant’s own calculator when it matters.'

export const CHAINS: Chain[] = [
  {
    id: 'chipotle',
    name: 'Chipotle',
    category: 'Bowls & Salads',
    items: [
      { name: 'Double Chicken Salad', calories: 435, protein: 65, carbs: 14, fat: 14, note: 'Supergreens, double chicken, fajita veggies, fresh tomato salsa, green salsa' },
      { name: 'Double Steak Salad', calories: 375, protein: 44, carbs: 18, fat: 12, note: 'Supergreens, double steak, fajita veggies, both salsas' },
      { name: 'Lean Chicken Bowl', calories: 465, protein: 43, carbs: 52, fat: 11, note: 'Chicken, half white rice, black beans, fajita veggies, fresh salsa, lettuce' },
      { name: 'Double Chicken Bowl', calories: 645, protein: 75, carbs: 52, fat: 18, note: 'Double chicken, half white rice, black beans, fajita veggies, fresh salsa' },
      { name: 'Chicken Burrito Bowl', calories: 660, protein: 50, carbs: 68, fat: 21, note: 'Chicken, white rice, black beans, cheese, fresh salsa, lettuce' },
      { name: 'Barbacoa Salad', calories: 245, protein: 26, carbs: 18, fat: 7, note: 'Supergreens, barbacoa, fajita veggies, fresh salsa, green salsa' },
      { name: 'Chicken Burrito', calories: 1005, protein: 59, carbs: 120, fat: 30, note: 'Tortilla, chicken, white rice, black beans, cheese, salsa, lettuce' },
    ],
  },
  {
    id: 'cava',
    name: 'Cava',
    category: 'Bowls & Salads',
    items: [
      { name: 'Greens + Double Chicken', calories: 585, protein: 57, carbs: 12, fat: 33, note: 'Splendid greens, double grilled chicken, tomato + cucumber, pickled onions, tzatziki' },
      { name: 'Chicken Greens Bowl', calories: 385, protein: 32, carbs: 19, fat: 21, note: 'Splendid greens, grilled chicken, hummus, tzatziki, tomato + cucumber, pickled onions' },
      { name: 'Chicken + Half Rice Bowl', calories: 540, protein: 36, carbs: 45, fat: 23, note: 'Half greens / half saffron rice, grilled chicken, hummus, tomato + cucumber, tzatziki' },
      { name: 'Harissa Honey Chicken Bowl', calories: 680, protein: 33, carbs: 70, fat: 29, note: 'Saffron rice, harissa honey chicken, hummus, cabbage slaw, pickled onions' },
      { name: 'Falafel Greens Bowl', calories: 560, protein: 15, carbs: 45, fat: 36, note: 'Splendid greens, falafel, hummus, tomato + cucumber, tahini' },
    ],
  },
  {
    id: 'sweetgreen',
    name: 'Sweetgreen',
    category: 'Bowls & Salads',
    items: [
      { name: 'Kale Caesar', calories: 430, protein: 31, carbs: 19, fat: 26, note: 'Roasted chicken, kale, romaine, tomatoes, parmesan crisps, caesar' },
      { name: 'Chicken Pesto Parm', calories: 530, protein: 37, carbs: 37, fat: 27 },
      { name: 'Guacamole Greens', calories: 535, protein: 27, carbs: 34, fat: 33 },
      { name: 'Harvest Bowl', calories: 705, protein: 33, carbs: 64, fat: 36 },
      { name: 'Super Green Goddess', calories: 405, protein: 14, carbs: 46, fat: 19 },
    ],
  },
  {
    id: 'chickfila',
    name: 'Chick-fil-A',
    category: 'Fast Food',
    items: [
      { name: 'Grilled Nuggets (12 ct)', calories: 200, protein: 38, carbs: 2, fat: 5 },
      { name: 'Grilled Nuggets (8 ct)', calories: 130, protein: 25, carbs: 1, fat: 3 },
      { name: 'Grilled Cool Wrap', calories: 350, protein: 42, carbs: 29, fat: 13, note: 'Without dressing' },
      { name: 'Grilled Chicken Sandwich', calories: 390, protein: 28, carbs: 44, fat: 11 },
      { name: 'Egg White Grill', calories: 300, protein: 27, carbs: 31, fat: 8 },
      { name: 'Chick-fil-A Nuggets (8 ct)', calories: 250, protein: 27, carbs: 11, fat: 11 },
      { name: 'Chick-fil-A Chicken Sandwich', calories: 420, protein: 29, carbs: 41, fat: 18 },
    ],
  },
  {
    id: 'mcdonalds',
    name: "McDonald's",
    category: 'Fast Food',
    items: [
      { name: 'Egg McMuffin', calories: 310, protein: 17, carbs: 30, fat: 13 },
      { name: 'McDouble', calories: 400, protein: 22, carbs: 33, fat: 20 },
      { name: 'Double Cheeseburger', calories: 450, protein: 25, carbs: 34, fat: 24 },
      { name: 'Quarter Pounder with Cheese', calories: 520, protein: 30, carbs: 42, fat: 26 },
      { name: 'Hamburger', calories: 250, protein: 12, carbs: 31, fat: 9 },
      { name: 'Chicken McNuggets (10 pc)', calories: 410, protein: 23, carbs: 25, fat: 24 },
      { name: 'Filet-O-Fish', calories: 390, protein: 16, carbs: 39, fat: 19 },
      { name: 'Big Mac', calories: 590, protein: 25, carbs: 46, fat: 34 },
    ],
  },
  {
    id: 'wendys',
    name: "Wendy's",
    category: 'Fast Food',
    items: [
      { name: 'Large Chili', calories: 350, protein: 24, carbs: 32, fat: 13 },
      { name: 'Small Chili', calories: 240, protein: 16, carbs: 22, fat: 9 },
      { name: 'Double Stack', calories: 420, protein: 26, carbs: 26, fat: 24 },
      { name: 'Jr. Cheeseburger', calories: 290, protein: 15, carbs: 26, fat: 14 },
      { name: 'Jr. Hamburger', calories: 250, protein: 13, carbs: 25, fat: 11 },
      { name: 'Chicken Nuggets (10 pc)', calories: 420, protein: 22, carbs: 25, fat: 27 },
    ],
  },
  {
    id: 'subway',
    name: 'Subway',
    category: 'Sandwiches & Cafe',
    items: [
      { name: 'Double Chicken Protein Bowl', calories: 280, protein: 42, carbs: 10, fat: 8, note: 'Rotisserie-style chicken, all veggies, no cheese or sauce' },
      { name: 'Rotisserie Chicken 6"', calories: 300, protein: 27, carbs: 40, fat: 5, note: 'Multigrain, veggies, no cheese or sauce' },
      { name: 'Oven Roasted Turkey 6"', calories: 250, protein: 18, carbs: 40, fat: 3, note: 'Multigrain, veggies, no cheese or sauce' },
      { name: 'Oven Roasted Turkey Footlong', calories: 500, protein: 36, carbs: 80, fat: 6, note: 'Multigrain, veggies, no cheese or sauce' },
      { name: 'Veggie Delite 6"', calories: 200, protein: 8, carbs: 39, fat: 2 },
      { name: 'Tuna 6"', calories: 450, protein: 19, carbs: 38, fat: 25 },
    ],
  },
  {
    id: 'jerseymikes',
    name: "Jersey Mike's",
    category: 'Sandwiches & Cafe',
    items: [
      { name: 'Turkey & Provolone Sub in a Tub', calories: 330, protein: 27, carbs: 11, fat: 19, note: 'Regular size, as a salad' },
      { name: 'Chicken Philly Sub in a Tub', calories: 410, protein: 40, carbs: 10, fat: 23, note: 'Regular size, as a salad' },
      { name: 'Turkey & Provolone (Regular, Mike’s Way)', calories: 720, protein: 40, carbs: 70, fat: 29 },
    ],
  },
  {
    id: 'panera',
    name: 'Panera',
    category: 'Sandwiches & Cafe',
    items: [
      { name: 'Green Goddess Cobb with Chicken', calories: 530, protein: 41, carbs: 26, fat: 31, note: 'Whole salad' },
      { name: 'Asian Sesame Salad with Chicken', calories: 400, protein: 31, carbs: 24, fat: 21, note: 'Whole salad' },
      { name: 'Caesar Salad with Chicken', calories: 470, protein: 34, carbs: 14, fat: 31, note: 'Whole salad' },
      { name: 'Homestyle Chicken Noodle Soup (Bowl)', calories: 170, protein: 13, carbs: 21, fat: 4 },
      { name: 'Turkey & Cheddar Sandwich', calories: 760, protein: 44, carbs: 70, fat: 33, note: 'Whole sandwich' },
    ],
  },
  {
    id: 'starbucks',
    name: 'Starbucks',
    category: 'Coffee',
    items: [
      { name: 'Turkey Bacon, Cheddar & Egg White Sandwich', calories: 230, protein: 17, carbs: 28, fat: 5 },
      { name: 'Spinach, Feta & Egg White Wrap', calories: 290, protein: 20, carbs: 34, fat: 8 },
      { name: 'Egg White & Roasted Red Pepper Egg Bites', calories: 170, protein: 12, carbs: 11, fat: 8 },
      { name: 'Bacon & Gruyère Egg Bites', calories: 300, protein: 19, carbs: 9, fat: 20 },
      { name: 'Nonfat Caffè Latte (Grande)', calories: 130, protein: 13, carbs: 19, fat: 0 },
      { name: 'Caffè Latte, 2% (Grande)', calories: 190, protein: 13, carbs: 19, fat: 7 },
      { name: 'Impossible Breakfast Sandwich', calories: 420, protein: 22, carbs: 34, fat: 22 },
      { name: 'Rolled & Steel-Cut Oatmeal', calories: 160, protein: 5, carbs: 28, fat: 3 },
    ],
  },
  {
    id: 'dunkin',
    name: "Dunkin'",
    category: 'Coffee',
    items: [
      { name: 'Egg White & Veggie Omelet Bites', calories: 170, protein: 13, carbs: 9, fat: 9 },
      { name: 'Bacon & Cheddar Omelet Bites', calories: 280, protein: 17, carbs: 8, fat: 20 },
      { name: 'Turkey Sausage, Egg & Cheese (English Muffin)', calories: 400, protein: 25, carbs: 33, fat: 18 },
      { name: 'Egg & Cheese Wake-Up Wrap', calories: 180, protein: 7, carbs: 13, fat: 11 },
      { name: 'Avocado Toast', calories: 260, protein: 6, carbs: 33, fat: 11 },
    ],
  },
]
