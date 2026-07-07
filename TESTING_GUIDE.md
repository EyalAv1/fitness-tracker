# Testing the Unified Food & Meals UX

## Setup

- Backend running on `http://localhost:3000` (port 3000, PID 17053)
- Frontend dev server on `http://localhost:5173` (Vite hot reload)
- Database: Neon PostgreSQL

## Workflow Tests

### 1. Login Flow

1. Open `http://localhost:5173`
2. You'll be redirected to `/login`
3. Use test credentials:
   - Email: `test5@example.com`
   - Password: `passwd123`
4. Click "Sign in"
5. **Expected**: Redirected to `/dashboard` with user name displayed in sidebar

### 2. Quick Log Workflow (Fastest)

1. From Dashboard, click **"Food & Meals"** in sidebar
2. You should see the new unified FoodPage with:
   - Date picker (default today)
   - Workout toggle button
   - **Search box**: "Barcode (scan) or product name"
3. Type `apple` and click **Search**
4. **Expected**: Table shows search results
5. Click **Select** on any result
6. **Expected**: Product card appears showing:
   - Product name
   - Barcode (if available)
   - Calories per 100g
   - Protein per 100g
7. Adjust grams (default 100)
8. Click **"Log to today"**
9. **Expected**: Entry added, table below shows new entry, message says "Added to today's log"

### 3. Meal Creation Workflow

1. While on FoodPage, search for first ingredient (e.g., `banana`)
2. Select product
3. Click **"Add to meal"** instead of "Log to today"
4. **Expected**: Product cleared, ingredient now appears in "Create a meal" form
5. Click **"Create a meal"** button (should be visible)
6. **Expected**: Meal creation form expands showing:
   - Meal name input
   - Ingredients table (with your banana added)
   - "Remove" button per ingredient
   - "Save meal" button
7. Add another ingredient by searching again
8. Click **"Add to meal"**
9. Type meal name (e.g., "Breakfast")
10. Click **"Save meal"**
11. **Expected**: Meal created, form collapses, message confirms "Meal created"

### 4. Edit/Delete Entry

1. On FoodPage, scroll to **"Today's entries"** table
2. Find an entry
3. Click **"Edit"**
4. **Expected**: Edit form appears above table, input shows current grams
5. Change grams and click **"Save"**
6. **Expected**: Entry updated instantly
7. Click **"Delete"** on another entry
8. **Expected**: Entry removed, table refreshes

### 5. Saved Meals Tab

1. Click **"Saved Meals"** in sidebar
2. **Expected**: Shows list of meals created, "Your meals" table with:
   - Meal name
   - Number of ingredients
   - Total calories
   - Total protein
   - "Add to today" button
3. Select different date (e.g., tomorrow)
4. Click **"Add to today"** on any meal
5. **Expected**: All meal ingredients logged to that date, message confirms

### 6. Barcode Scanning (Simulated)

1. On FoodPage, in search box type: `5901234123457` (banana barcode)
2. Click **Search**
3. **Expected**: If barcode found in OpenFoodFacts, shows product; otherwise creates new product
4. Select and log normally

### 7. Navigation Verification

- Sidebar should show:
  - ✅ Dashboard
  - ✅ Food & Meals
  - ✅ Profile
  - ✅ Sign out
- Old routes (`/logs`, `/products`) should redirect to `/food`
- Clean, focused navigation

## API Endpoints Tested (via curl)

### Auth

```bash
POST /auth/login
POST /auth/register
GET /auth/me (protected)
```

### Products

```bash
GET /products?search=apple (search)
GET /products/barcode/5901234123457 (barcode lookup)
POST /products (create new)
```

### Logs

```bash
GET /logs/dashboard?date=2026-07-10
POST /logs/add-entry (quick log or meal ingredient)
PATCH /logs/entry/:id (edit)
DELETE /logs/entry/:id (delete)
POST /logs/toggle-workout
```

### Meals

```bash
GET /meals (list)
POST /meals (create)
```

## Expected Results

✅ **Search works** — Products found by name or barcode  
✅ **Quick log fast** — Scan/search → select → grams → log (2-3 clicks)  
✅ **Meals integrated** — Create inline, add ingredients from search  
✅ **Edit/delete working** — CRUD complete on log entries  
✅ **Saved meals useful** — One-click to log entire meal  
✅ **Navigation clear** — One place for all food-related work  
✅ **No page switching needed** — Everything on FoodPage or related tabs

## File Structure

```
frontend/src/
├── pages/
│   ├── FoodPage.tsx ← NEW: Unified product search + logging + meal creation
│   ├── MealsPage.tsx ← UPDATED: Now shows saved meals with quick-add
│   ├── DashboardPage.tsx (unchanged)
│   └── ProfilePage.tsx (unchanged)
├── components/
│   └── AppShell.tsx ← UPDATED: "Food & Meals" navigation
├── App.tsx ← UPDATED: Routes now /dashboard, /food, /meals, /profile
└── api.ts (unchanged, already has all needed endpoints)
```

## Cleanup (Old Files)

These can now be deleted (not imported):

- `frontend/src/pages/LogsPage.tsx` (merged into FoodPage)
- `frontend/src/pages/ProductsPage.tsx` (merged into FoodPage)

These are kept for future enhancements:

- `DashboardPage.tsx` — Weekly/monthly progress views
- `ProfilePage.tsx` — User settings and goals
