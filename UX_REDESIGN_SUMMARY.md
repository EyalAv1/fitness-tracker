# Unified Food & Meals UX

## What Changed

I've consolidated the fragmented food logging, product search, and meal creation workflows into a single unified **FoodPage** that provides clarity and efficiency.

### Before (Fragmented)

- **LogsPage**: Could add entries but had to know product IDs
- **ProductsPage**: Could scan/search products and add them manually
- **MealsPage**: Could create meals with manual product ID entry
- User confusion: Where do I log? How do I create meals? Where's the barcode scanner?

### After (Unified)

#### 1. Single "Food & Meals" Hub (New FoodPage)

```
Workflow:
  Select Date → Find Product → Choose Action → Log
     ↓                                          ↓
  Set Workout                          [Log to today]
  Toggle                               [Add to meal]
```

**Key Features:**

- **Barcode Scan or Name Search**: Type a barcode (numeric) or product name in one search box
- **Product Selection**: Shows search results in a table; select product to show details
- **Nutrition Preview**: Once selected, shows calories/protein per 100g
- **Two-Click Actions**:
  - **"Log to today"**: Set grams, click button, instantly added to today's log
  - **"Add to meal"**: Add ingredient to meal being created
- **Quick Meals**: "Create a meal" button starts a meal template with all ingredients added via search
- **Today's Entries Table**: View/edit/delete all entries for the selected date below
- **Workout Toggle**: Mark day as workout or rest day

#### 2. Simplified "Saved Meals" Page

- Lists all previously created meals
- Shows total calories and protein per meal
- **"Add to today"** button: Instantly logs all ingredients from the meal to chosen date
- No more manual creation here—direct users to FoodPage to create meals

#### 3. Navigation

- **Old**: Dashboard → Log Food | Products | Meals | Profile
- **New**: Dashboard → Food & Meals | Profile
- Cleaner, focused navigation matching the actual workflow

---

## User Experience Flows

### Quick Log (Fastest Path)

```
1. Go to "Food & Meals"
2. Scan barcode OR type product name
3. Select product from results
4. Set grams (default 100g)
5. Click "Log to today"
6. ✓ Done (1-2 seconds for known products)
```

### Create a Meal (New)

```
1. Go to "Food & Meals"
2. Scan/search first ingredient
3. Click "Add to meal"
4. Repeat for each ingredient (stays in same page)
5. Click "Create a meal" when done
6. Name it, click "Save meal"
7. ✓ Meal saved for future use
```

### Log a Saved Meal

```
1. Go to "Saved Meals" tab
2. Select date
3. Find meal in list
4. Click "Add to today"
5. ✓ All ingredients logged instantly
```

### Edit or Delete Entry

```
1. Go to "Food & Meals", select date
2. Scroll to "Today's entries" table
3. Click "Edit" to adjust grams, or "Delete" to remove
4. ✓ Instant update
```

---

## Technical Changes

### Frontend Files

- **New**: `FoodPage.tsx` — Unified product search + quick log + meal creation
- **Updated**: `App.tsx` — Removed separate LogsPage/ProductsPage routes, added `/food` route
- **Updated**: `AppShell.tsx` — Navigation now shows "Food & Meals" instead of three separate links
- **Updated**: `MealsPage.tsx` — Now displays saved meals with quick "Add to today" action
- **Kept Intact**:
  - `DashboardPage.tsx` — Weekly/monthly goals and progress
  - `ProfilePage.tsx` — User settings
  - `AuthContext.tsx` & auth pages

### Backend

- No changes needed! All endpoints remain compatible:
  - `/logs/add-entry` — Used for quick log and meal ingredient logging
  - `/logs/dashboard` — Loads today's entries
  - `/logs/entry/:id` PATCH/DELETE — Edit/delete functionality
  - `/products?search=` — Product search
  - `/products/barcode/:barcode` — Barcode lookup
  - `/meals` POST/GET — Create and list meals

---

## Design Patterns

### Product Selection Flow

- Single input field accepts both barcode (auto-detected as numeric) and name
- Results show in table for comparison
- Selected product moves into "action zone" with grams input and dual buttons

### Meal Creation State

- Toggle state `creatingMeal` keeps the form visible while searching/adding ingredients
- Ingredients added to `mealIngredients` array without page reload
- Table shows current ingredients; can remove before saving
- Prevents accidental loss of meal data

### Error Handling

- All async operations catch and display messages
- Grams validation prevents invalid entries (must be > 0)
- Meal save requires name + at least 1 ingredient

---

## Summary

✅ **Single place to scan/search** — No more switching between ProductsPage and LogsPage  
✅ **Immediate action feedback** — "Log now" or "Add to meal" choices on product card  
✅ **Meals created inline** — Start right from product search, add ingredients, save  
✅ **Today's log visible** — Full CRUD (create/read/update/delete) on same page  
✅ **Saved meals quick-add** — Instant logging of pre-defined meals  
✅ **Cleaner navigation** — 3 pages instead of 5 (Dashboard, Food & Meals, Saved Meals, Profile, Auth)

This design eliminates the workflow confusion you described by putting all food-related actions in one cohesive, intuitive interface.
