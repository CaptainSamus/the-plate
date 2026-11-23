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
export const OZ_NOTE = 'Weights are approximate serving weights (Food Lion: the package size). Drinks aren’t counted by weight.'

export const MENU_DATA_NOTE =
  'Nutrition is approximate, from each chain’s published nutrition info. Prices are typical US prices and vary by location; tap a price to set your local one.'

export const CHAINS: Chain[] = [
  {
    id: 'chipotle',
    name: 'Chipotle',
    category: 'Bowls & Salads',
    items: [
      { name: 'Double Chicken Salad', oz: 16, calories: 435, protein: 65, carbs: 14, fat: 14, price: 14.75, note: 'Supergreens, double chicken, fajita veggies, fresh tomato salsa, green salsa' },
      { name: 'Double Steak Salad', oz: 15, calories: 375, protein: 44, carbs: 18, fat: 12, price: 17.25, note: 'Supergreens, double steak, fajita veggies, both salsas' },
      { name: 'Lean Chicken Bowl', oz: 17, calories: 465, protein: 43, carbs: 52, fat: 11, price: 10.75, note: 'Chicken, half white rice, black beans, fajita veggies, fresh salsa, lettuce' },
      { name: 'Double Chicken Bowl', oz: 21, calories: 645, protein: 75, carbs: 52, fat: 18, price: 14.75, note: 'Double chicken, half white rice, black beans, fajita veggies, fresh salsa' },
      { name: 'Chicken Burrito Bowl', oz: 20, calories: 660, protein: 50, carbs: 68, fat: 21, price: 10.75, note: 'Chicken, white rice, black beans, cheese, fresh salsa, lettuce' },
      { name: 'Barbacoa Salad', oz: 12, calories: 245, protein: 26, carbs: 18, fat: 7, price: 12.25, note: 'Supergreens, barbacoa, fajita veggies, fresh salsa, green salsa' },
      { name: 'Chicken Burrito', oz: 23, calories: 1005, protein: 59, carbs: 120, fat: 30, price: 10.75, note: 'Tortilla, chicken, white rice, black beans, cheese, salsa, lettuce' },
    ],
  },
  {
    id: 'cava',
    name: 'Cava',
    category: 'Bowls & Salads',
    items: [
      { name: 'Greens + Double Chicken', oz: 17, calories: 585, protein: 57, carbs: 12, fat: 33, price: 16.25, note: 'Splendid greens, double grilled chicken, tomato + cucumber, pickled onions, tzatziki' },
      { name: 'Chicken Greens Bowl', oz: 14, calories: 385, protein: 32, carbs: 19, fat: 21, price: 12.45, note: 'Splendid greens, grilled chicken, hummus, tzatziki, tomato + cucumber, pickled onions' },
      { name: 'Chicken + Half Rice Bowl', oz: 16, calories: 540, protein: 36, carbs: 45, fat: 23, price: 12.45, note: 'Half greens / half saffron rice, grilled chicken, hummus, tomato + cucumber, tzatziki' },
      { name: 'Harissa Honey Chicken Bowl', oz: 18, calories: 680, protein: 33, carbs: 70, fat: 29, price: 13.45, note: 'Saffron rice, harissa honey chicken, hummus, cabbage slaw, pickled onions' },
      { name: 'Falafel Greens Bowl', oz: 14, calories: 560, protein: 15, carbs: 45, fat: 36, price: 11.95, note: 'Splendid greens, falafel, hummus, tomato + cucumber, tahini' },
    ],
  },
  {
    id: 'sweetgreen',
    name: 'Sweetgreen',
    category: 'Bowls & Salads',
    items: [
      { name: 'Kale Caesar', oz: 12, calories: 430, protein: 31, carbs: 19, fat: 26, price: 14.45, note: 'Roasted chicken, kale, romaine, tomatoes, parmesan crisps, caesar' },
      { name: 'Chicken Pesto Parm', oz: 14, calories: 530, protein: 37, carbs: 37, fat: 27, price: 15.95 },
      { name: 'Guacamole Greens', oz: 13, calories: 535, protein: 27, carbs: 34, fat: 33, price: 15.45 },
      { name: 'Harvest Bowl', oz: 17, calories: 705, protein: 33, carbs: 64, fat: 36, price: 15.95 },
      { name: 'Super Green Goddess', oz: 13, calories: 405, protein: 14, carbs: 46, fat: 19, price: 12.95 },
    ],
  },
  {
    id: 'chickfila',
    name: 'Chick-fil-A',
    category: 'Fast Food',
    items: [
      { name: 'Grilled Nuggets (12 ct)', oz: 6.5, calories: 200, protein: 38, carbs: 2, fat: 5, price: 9.15 },
      { name: 'Grilled Nuggets (8 ct)', oz: 4.3, calories: 130, protein: 25, carbs: 1, fat: 3, price: 6.25 },
      { name: 'Grilled Cool Wrap', oz: 8.5, calories: 350, protein: 42, carbs: 29, fat: 13, price: 9.39, note: 'Without dressing' },
      { name: 'Grilled Chicken Sandwich', oz: 7.3, calories: 390, protein: 28, carbs: 44, fat: 11, price: 7.59 },
      { name: 'Egg White Grill', oz: 6.5, calories: 300, protein: 27, carbs: 31, fat: 8, price: 5.49 },
      { name: 'Chick-fil-A Nuggets (8 ct)', oz: 4, calories: 250, protein: 27, carbs: 11, fat: 11, price: 5.65 },
      { name: 'Chick-fil-A Chicken Sandwich', oz: 6.5, calories: 420, protein: 29, carbs: 41, fat: 18, price: 5.49 },
    ],
  },
  {
    id: 'mcdonalds',
    name: "McDonald's",
    category: 'Fast Food',
    items: [
      { name: 'Egg McMuffin', oz: 4.8, calories: 310, protein: 17, carbs: 30, fat: 13, price: 4.79 },
      { name: 'McDouble', oz: 5.2, calories: 400, protein: 22, carbs: 33, fat: 20, price: 3.49 },
      { name: 'Double Cheeseburger', oz: 5.8, calories: 450, protein: 25, carbs: 34, fat: 24, price: 3.99 },
      { name: 'Quarter Pounder with Cheese', oz: 7, calories: 520, protein: 30, carbs: 42, fat: 26, price: 6.79 },
      { name: 'Hamburger', oz: 3.5, calories: 250, protein: 12, carbs: 31, fat: 9, price: 2.29 },
      { name: 'Chicken McNuggets (10 pc)', oz: 5.8, calories: 410, protein: 23, carbs: 25, fat: 24, price: 5.99 },
      { name: 'Filet-O-Fish', oz: 5, calories: 390, protein: 16, carbs: 39, fat: 19, price: 5.99 },
      { name: 'Big Mac', oz: 7.6, calories: 590, protein: 25, carbs: 46, fat: 34, price: 5.99 },
      { name: 'McChicken', oz: 5, calories: 400, protein: 14, carbs: 39, fat: 21, price: 2.49 },
      { name: 'Sausage McMuffin', oz: 4, calories: 400, protein: 14, carbs: 29, fat: 26, price: 2.29 },
      { name: '2 McDoubles', oz: 10.4, calories: 800, protein: 44, carbs: 66, fat: 40, price: 6.98, note: 'Two of them; often cheaper on the app' },
    ],
  },
  {
    id: 'wendys',
    name: "Wendy's",
    category: 'Fast Food',
    items: [
      { name: 'Large Chili', oz: 15, calories: 350, protein: 24, carbs: 32, fat: 13, price: 4.99 },
      { name: 'Small Chili', oz: 10, calories: 240, protein: 16, carbs: 22, fat: 9, price: 3.49 },
      { name: 'Double Stack', oz: 6, calories: 420, protein: 26, carbs: 26, fat: 24, price: 3.29 },
      { name: 'Jr. Cheeseburger', oz: 4.1, calories: 290, protein: 15, carbs: 26, fat: 14, price: 2.29 },
      { name: 'Jr. Hamburger', oz: 3.7, calories: 250, protein: 13, carbs: 25, fat: 11, price: 1.99 },
      { name: 'Chicken Nuggets (10 pc)', oz: 5.5, calories: 420, protein: 22, carbs: 25, fat: 27, price: 4.99 },
      { name: 'Crispy Chicken Sandwich', oz: 5, calories: 330, protein: 14, carbs: 35, fat: 15, price: 1.99 },
      { name: 'Biggie Bag (Jr. Bacon Cheeseburger)', oz: 10, calories: 1030, protein: 31, carbs: 103, fat: 54, price: 6.00, note: 'Jr. Bacon Cheeseburger, 4 nuggets, small fries, small drink (diet drink counted)' },
      { name: 'Baked Potato, Plain', oz: 10, calories: 270, protein: 7, carbs: 61, fat: 0, price: 2.49 },
    ],
  },
  {
    id: 'subway',
    name: 'Subway',
    category: 'Sandwiches & Cafe',
    items: [
      { name: 'Double Chicken Protein Bowl', oz: 14, calories: 280, protein: 42, carbs: 10, fat: 8, price: 11.99, note: 'Rotisserie-style chicken, all veggies, no cheese or sauce' },
      { name: 'Rotisserie Chicken 6"', oz: 8, calories: 300, protein: 27, carbs: 40, fat: 5, price: 7.99, note: 'Multigrain, veggies, no cheese or sauce' },
      { name: 'Oven Roasted Turkey 6"', oz: 7.5, calories: 250, protein: 18, carbs: 40, fat: 3, price: 6.99, note: 'Multigrain, veggies, no cheese or sauce' },
      { name: 'Oven Roasted Turkey Footlong', oz: 15, calories: 500, protein: 36, carbs: 80, fat: 6, price: 10.99, note: 'Multigrain, veggies, no cheese or sauce' },
      { name: 'Veggie Delite 6"', oz: 5.5, calories: 200, protein: 8, carbs: 39, fat: 2, price: 5.99 },
      { name: 'Turkey Footlong (deal price)', oz: 16, calories: 560, protein: 40, carbs: 86, fat: 8, price: 6.99, note: 'Footlong deal pricing varies; with cheese, no sauce' },
      { name: 'Tuna 6"', oz: 8, calories: 450, protein: 19, carbs: 38, fat: 25, price: 6.99 },
    ],
  },
  {
    id: 'jerseymikes',
    name: "Jersey Mike's",
    category: 'Sandwiches & Cafe',
    items: [
      { name: 'Turkey & Provolone Sub in a Tub', oz: 12, calories: 330, protein: 27, carbs: 11, fat: 19, price: 11.45, note: 'Regular size, as a salad' },
      { name: 'Chicken Philly Sub in a Tub', oz: 13, calories: 410, protein: 40, carbs: 10, fat: 23, price: 12.95, note: 'Regular size, as a salad' },
      { name: 'Turkey & Provolone (Regular, Mike’s Way)', oz: 11, calories: 720, protein: 40, carbs: 70, fat: 29, price: 11.45 },
    ],
  },
  {
    id: 'panera',
    name: 'Panera',
    category: 'Sandwiches & Cafe',
    items: [
      { name: 'Green Goddess Cobb with Chicken', oz: 13, calories: 530, protein: 41, carbs: 26, fat: 31, price: 13.79, note: 'Whole salad' },
      { name: 'Asian Sesame Salad with Chicken', oz: 10, calories: 400, protein: 31, carbs: 24, fat: 21, price: 12.79, note: 'Whole salad' },
      { name: 'Caesar Salad with Chicken', oz: 10, calories: 470, protein: 34, carbs: 14, fat: 31, price: 12.99, note: 'Whole salad' },
      { name: 'Homestyle Chicken Noodle Soup (Bowl)', oz: 12, calories: 170, protein: 13, carbs: 21, fat: 4, price: 7.99 },
      { name: 'Turkey & Cheddar Sandwich', oz: 11, calories: 760, protein: 44, carbs: 70, fat: 33, price: 11.99, note: 'Whole sandwich' },
    ],
  },
  {
    id: 'starbucks',
    name: 'Starbucks',
    category: 'Coffee',
    items: [
      { name: 'Turkey Bacon, Cheddar & Egg White Sandwich', oz: 4.2, calories: 230, protein: 17, carbs: 28, fat: 5, price: 5.45 },
      { name: 'Spinach, Feta & Egg White Wrap', oz: 4.5, calories: 290, protein: 20, carbs: 34, fat: 8, price: 5.25 },
      { name: 'Egg White & Roasted Red Pepper Egg Bites', oz: 4.6, calories: 170, protein: 12, carbs: 11, fat: 8, price: 5.25 },
      { name: 'Bacon & Gruyère Egg Bites', oz: 4.6, calories: 300, protein: 19, carbs: 9, fat: 20, price: 5.95 },
      { name: 'Nonfat Caffè Latte (Grande)', calories: 130, protein: 13, carbs: 19, fat: 0, price: 5.45 },
      { name: 'Caffè Latte, 2% (Grande)', calories: 190, protein: 13, carbs: 19, fat: 7, price: 5.45 },
      { name: 'Impossible Breakfast Sandwich', oz: 5.6, calories: 420, protein: 22, carbs: 34, fat: 22, price: 6.45 },
      { name: 'Rolled & Steel-Cut Oatmeal', oz: 8, calories: 160, protein: 5, carbs: 28, fat: 3, price: 4.45 },
    ],
  },
  {
    id: 'dunkin',
    name: "Dunkin'",
    category: 'Coffee',
    items: [
      { name: 'Egg White & Veggie Omelet Bites', oz: 4.1, calories: 170, protein: 13, carbs: 9, fat: 9, price: 5.29 },
      { name: 'Bacon & Cheddar Omelet Bites', oz: 4.1, calories: 280, protein: 17, carbs: 8, fat: 20, price: 5.29 },
      { name: 'Turkey Sausage, Egg & Cheese (English Muffin)', oz: 6, calories: 400, protein: 25, carbs: 33, fat: 18, price: 5.49 },
      { name: 'Egg & Cheese Wake-Up Wrap', oz: 3.6, calories: 180, protein: 7, carbs: 13, fat: 11, price: 2.79 },
      { name: 'Avocado Toast', oz: 4, calories: 260, protein: 6, carbs: 33, fat: 11, price: 3.99 },
    ],
  },
  {
    id: 'sheetz',
    name: 'Sheetz',
    category: 'Gas Station MTO',
    items: [
      { name: 'Grilled Chicken Salad', oz: 12, calories: 270, protein: 33, carbs: 11, fat: 10, price: 6.99, note: 'Build: grilled chicken, lettuce, tomato, cucumber, onion, no cheese, light dressing on the side' },
      { name: 'Double Grilled Chicken Bowl', oz: 17, calories: 480, protein: 58, carbs: 38, fat: 11, price: 8.99, note: 'Build: rice, double grilled chicken, lettuce, pico, salsa' },
      { name: 'Grilled Chicken Burrito Bowl', oz: 16, calories: 520, protein: 36, carbs: 58, fat: 15, price: 7.49, note: 'Rice, black beans, grilled chicken, pico, cheese' },
      { name: 'Grilled Chicken Wrap', oz: 10, calories: 470, protein: 34, carbs: 45, fat: 16, price: 6.49, note: 'Flour tortilla, grilled chicken, lettuce, tomato, light ranch' },
      { name: 'Turkey Sub (6")', oz: 8, calories: 360, protein: 22, carbs: 48, fat: 8, price: 5.49, note: 'Wheat roll, turkey, lettuce, tomato, mustard' },
      { name: 'Turkey Sub (12")', oz: 16, calories: 720, protein: 44, carbs: 96, fat: 16, price: 8.99, note: 'Wheat roll, double turkey, veggies, mustard' },
      { name: 'Egg White & Turkey Sausage Muffin', oz: 5.5, calories: 280, protein: 22, carbs: 28, fat: 9, price: 3.49, note: 'Build: English muffin, egg whites, turkey sausage, American cheese' },
      { name: 'Sausage, Egg & Cheese Shmuffin', oz: 5.5, calories: 450, protein: 19, carbs: 29, fat: 29, price: 2.99 },
      { name: 'Breakfast Burrito', oz: 9, calories: 560, protein: 24, carbs: 46, fat: 31, price: 4.29, note: 'Sausage, egg, cheese, potatoes' },
      { name: 'Chicken Quesadilla', oz: 10, calories: 650, protein: 42, carbs: 42, fat: 34, price: 6.29 },
      { name: 'Chicken Tenderz (3 pc)', oz: 5.5, calories: 380, protein: 27, carbs: 22, fat: 20, price: 4.99 },
      { name: 'Quarter Pound Burger', oz: 8, calories: 560, protein: 29, carbs: 37, fat: 32, price: 4.99 },
      { name: 'Personal Cheese Pizza', oz: 11, calories: 900, protein: 38, carbs: 106, fat: 36, price: 6.49, note: 'Whole personal pizza' },
      { name: 'Hot Dog', oz: 3.5, calories: 290, protein: 10, carbs: 24, fat: 17, price: 1.99 },
      { name: 'Hard-Boiled Eggs (2 pk)', oz: 3.5, calories: 140, protein: 12, carbs: 1, fat: 10, price: 1.99, note: 'Cooler grab-and-go' },
      { name: 'Grilled Chicken Protein Box', oz: 6, calories: 330, protein: 30, carbs: 18, fat: 15, price: 6.49, note: 'Cooler grab-and-go: chicken, cheese, grapes, almonds' },
    ],
  },
  {
    id: 'roots',
    name: 'Roots Natural Kitchen',
    category: 'Bowls & Salads',
    items: [
      { name: 'Greens + Double Chicken Bowl', oz: 17, calories: 470, protein: 60, carbs: 14, fat: 18, price: 14.25, note: 'Build: kale/greens, double chicken, cucumber, tomato, pickled onion, light lemon vinaigrette' },
      { name: 'Chicken Greens Bowl', oz: 14, calories: 360, protein: 34, carbs: 15, fat: 18, price: 11.75, note: 'Build: greens, chicken, roasted veggies, cucumber, light vinaigrette' },
      { name: 'Half Rice / Half Greens + Chicken', oz: 17, calories: 520, protein: 37, carbs: 46, fat: 19, price: 11.75, note: 'Build: brown rice + kale, chicken, broccoli, sweet potato, light sauce' },
      { name: 'Brown Rice + Steak Bowl', oz: 18, calories: 640, protein: 38, carbs: 62, fat: 24, price: 13.25, note: 'Build: brown rice, steak, roasted veggies, sauce' },
      { name: 'Quinoa + Chicken Bowl', oz: 17, calories: 560, protein: 39, carbs: 52, fat: 20, price: 11.75, note: 'Build: quinoa, chicken, chickpeas, cucumber, tomato, tahini' },
      { name: 'Greens + Salmon Bowl', oz: 14, calories: 480, protein: 33, carbs: 18, fat: 30, price: 14.75, note: 'Build: greens, salmon, cucumber, tomato, pickled onion, light vinaigrette' },
      { name: 'Tofu + Rice Bowl', oz: 17, calories: 540, protein: 22, carbs: 64, fat: 21, price: 10.75, note: 'Build: brown rice, tofu, broccoli, cabbage, sesame sauce' },
      { name: 'Kids Chicken + Rice', oz: 10, calories: 380, protein: 24, carbs: 44, fat: 11, price: 7.50, note: 'Smaller and cheaper; good value' },
    ],
  },
  {
    id: 'foodlion',
    name: 'Food Lion',
    category: 'Grocery Grab & Go',
    items: [
      { name: 'Turkey & Muenster Sub', match: 'Taste of Inspirations Turkey & Muenster Sub Sandwich', calories: 690, protein: 64, carbs: 55, fat: 24, price: 3.99, oz: 11, note: 'Taste of Inspirations deli sub, ready to eat' },
      { name: 'Ham & Cheese Sub', match: 'Taste of Inspirations Ham and Cheese Sub Sandwich', calories: 620, protein: 42, carbs: 56, fat: 25, price: 3.99, oz: 10.9, note: 'Taste of Inspirations deli sub' },
      { name: 'Italian Sub', match: 'Taste of Inspiration Italian Sub Sandwich', calories: 1050, protein: 50, carbs: 56, fat: 70, price: 3.99, oz: 11, note: 'Taste of Inspirations deli sub' },
      { name: 'Chicken Caesar Salad', match: 'Freshway Deli Chicken Caesar Salad', calories: 290, protein: 24, carbs: 26, fat: 10, price: 5.99, oz: 9, note: 'Freshway deli salad' },
      { name: 'Panera Chicken Caprese Bread Bowl', match: 'Panera Bread Bowls Chicken Caprese', calories: 400, protein: 32, carbs: 39, fat: 12, price: 4.99, oz: 12, note: 'Ready-made meal from the deli case' },
      { name: 'Lemon Pepper Chicken Strips (whole tub)', match: 'Prep Chef Lemon Pepper Seasoned Chicken Breast Strips', calories: 700, protein: 115, carbs: 0, fat: 25, price: 9.99, oz: 16, note: 'Prep Chef, cooked and ready; tub is 5 servings of 140 cal / 23g protein' },
      { name: 'Hard-Boiled Eggs (2 ct)', match: 'Kramer Farms Hard-Boiled Eggs - 2 ct', calories: 140, protein: 12, carbs: 1, fat: 10, price: 1.79, oz: 3.1, note: 'Kramer Farms; nutrition is typical for 2 large eggs' },
      { name: 'Core Power Elite 42g Shake', match: 'Core Power Elite Vanilla 42g High Protein Shake', calories: 230, protein: 42, carbs: 8, fat: 4, price: 6.49, note: '14 oz bottle (drinks aren’t ranked by weight)' },
      { name: 'Nissin Cup Noodles Protein', match: 'Nissin Cup Noodles 16g Protein Rich & Savory Chicken Ramen Soup', calories: 320, protein: 16, carbs: 37, fat: 12, price: 1.89, oz: 2.54, note: 'Dry weight; add hot water' },
      { name: 'Lean Cuisine Protein Kick Herb Roasted Chicken', match: 'Lean Cuisine Protein Kick Herb Roasted Chicken Frozen Meal', calories: 180, protein: 18, carbs: 16, fat: 5, price: 3.69, oz: 8, note: 'Frozen meal' },
      { name: 'Lean Cuisine Salisbury Steak & Mac', match: 'Lean Cuisine Signature Salisbury Steak w/Macaroni & Cheese Frozen Meal', calories: 260, protein: 21, carbs: 27, fat: 7, price: 3.69, oz: 9.5, note: 'Frozen meal' },
      { name: 'DEVOUR Cajun Alfredo', match: 'DEVOUR Cajun-Style Alfredo with Sausage & Chicken Frozen Meal', calories: 400, protein: 25, carbs: 38, fat: 17, price: 3.69, oz: 10, note: 'Frozen meal' },
      { name: 'Tai Pei Shrimp Fried Rice', match: 'Tai Pei Shrimp Fried Rice 11g Protein Frozen Meal', calories: 420, protein: 11, carbs: 64, fat: 12, price: 3.99, oz: 9, note: 'Frozen meal' },
      { name: 'Red Baron Pepperoni Pizza (whole)', match: 'Red Baron Brick Oven Crust Pepperoni Pizza Frozen', calories: 1320, protein: 52, carbs: 136, fat: 68, price: 6.99, oz: 17.9, note: 'Whole frozen pizza (4 servings of 330 cal)' },
      { name: 'Tombstone Pepperoni Pizza (whole)', match: 'Tombstone Original Crust Pepperoni Pizza Frozen', calories: 1360, protein: 60, carbs: 136, fat: 64, price: 4.99, oz: 18.5, note: 'Whole frozen pizza (4 servings of 340 cal)' },
      { name: 'Jimmy Dean Griddle Cake Sandwiches (4 ct)', match: 'Jimmy Dean Sausage Egg & Cheese Maple Griddle Cake Sandwiches - 4 ct', calories: 1440, protein: 52, carbs: 124, fat: 84, price: 8.59, oz: 18.8, note: 'Whole box, 4 sandwiches of 360 cal' },
    ],
  },
]
