-- AlterTable
ALTER TABLE "Ingredient" ADD COLUMN "nameHe" TEXT;

-- Seed common Israeli foods (approximate values per 100 g, typical recipes).
-- Existing ingredients with the same name only get their Hebrew name filled in.
INSERT INTO "Ingredient" ("id", "name", "nameHe", "caloriesPer100g", "proteinPer100g", "unitName", "gramsPerUnit", "caloriesPerUnit", "proteinPerUnit", "isCustom", "createdAt")
VALUES
  (gen_random_uuid()::text, 'Hummus (salad)', 'חומוס', 230, 7, NULL, NULL, NULL, NULL, false, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'Tahini (raw paste)', 'טחינה גולמית', 600, 17, 'tablespoon', 15, 90.0, 2.5, false, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'Tahini sauce (prepared)', 'טחינה מוכנה', 250, 7.5, 'tablespoon', 15, 37.5, 1.1, false, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'Pita', 'פיתה', 275, 9, 'pita', 90, 247.5, 8.1, false, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'Falafel', 'פלאפל', 333, 13, 'ball', 17, 56.6, 2.2, false, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'Shakshuka', 'שקשוקה', 110, 6.5, NULL, NULL, NULL, NULL, false, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'Chicken schnitzel', 'שניצל עוף', 250, 17, 'schnitzel', 120, 300.0, 20.4, false, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'Israeli salad', 'סלט ישראלי', 45, 1, NULL, NULL, NULL, NULL, false, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'Cottage cheese 5%', 'קוטג'' 5%', 95, 11, 'container', 250, 237.5, 27.5, false, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'Cottage cheese 3%', 'קוטג'' 3%', 75, 11, 'container', 250, 187.5, 27.5, false, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'White cheese 5%', 'גבינה לבנה 5%', 95, 9, 'container', 250, 237.5, 22.5, false, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'Bulgarian cheese 5%', 'גבינה בולגרית 5%', 115, 16, NULL, NULL, NULL, NULL, false, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'Yellow cheese 28%', 'גבינה צהובה 28%', 345, 26, 'slice', 20, 69.0, 5.2, false, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'Labneh 5%', 'לבנה 5%', 105, 6.5, NULL, NULL, NULL, NULL, false, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'Greek yogurt 0%', 'יוגורט יווני 0%', 59, 10, 'container', 150, 88.5, 15.0, false, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'Bamba', 'במבה', 535, 15, 'bag (25 g)', 25, 133.8, 3.8, false, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'Bissli', 'ביסלי', 490, 8, 'bag (35 g)', 35, 171.5, 2.8, false, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'Ptitim (cooked)', 'פתיתים (מבושל)', 160, 5, NULL, NULL, NULL, NULL, false, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'Cheese bourekas', 'בורקס גבינה', 320, 8, 'bourekas', 70, 224.0, 5.6, false, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'Chicken shawarma', 'שווארמה עוף', 210, 23, NULL, NULL, NULL, NULL, false, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'Majadra', 'מג''דרה', 150, 5, NULL, NULL, NULL, NULL, false, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'Halva', 'חלבה', 520, 12, NULL, NULL, NULL, NULL, false, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'Sufganiya', 'סופגנייה', 400, 6, 'sufganiya', 90, 360.0, 5.4, false, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'Challah', 'חלה', 290, 8, 'slice', 40, 116.0, 3.2, false, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'Whole wheat bread', 'לחם מלא', 247, 13, 'slice', 30, 74.1, 3.9, false, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'Chicken breast (cooked)', 'חזה עוף (מבושל)', 165, 31, NULL, NULL, NULL, NULL, false, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'Turkey breast deli slices', 'פסטרמה הודו', 105, 19, 'slice', 20, 21.0, 3.8, false, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'Tuna in water (drained)', 'טונה במים', 116, 26, 'can (drained)', 112, 129.9, 29.1, false, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'Egg', 'ביצה', 143, 12.6, 'egg', 55, 78.7, 6.9, false, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'White rice (cooked)', 'אורז לבן (מבושל)', 130, 2.7, NULL, NULL, NULL, NULL, false, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'Lentils (cooked)', 'עדשים (מבושלות)', 116, 9, NULL, NULL, NULL, NULL, false, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'Chickpeas (cooked)', 'גרגרי חומוס (מבושלים)', 164, 8.9, NULL, NULL, NULL, NULL, false, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'Sweet potato (baked)', 'בטטה (אפויה)', 90, 2, NULL, NULL, NULL, NULL, false, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'Cucumber', 'מלפפון', 15, 0.7, 'cucumber', 100, 15.0, 0.7, false, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'Tomato', 'עגבנייה', 18, 0.9, 'tomato', 120, 21.6, 1.1, false, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'Avocado', 'אבוקדו', 160, 2, NULL, NULL, NULL, NULL, false, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'Banana', 'בננה', 89, 1.1, 'banana', 120, 106.8, 1.3, false, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'Apple', 'תפוח', 52, 0.3, 'apple', 180, 93.6, 0.5, false, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'Medjool date', 'תמר מג''הול', 277, 1.8, 'date', 24, 66.5, 0.4, false, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'Rolled oats', 'שיבולת שועל', 389, 17, NULL, NULL, NULL, NULL, false, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'Olive oil', 'שמן זית', 884, 0, 'tablespoon', 13, 114.9, 0.0, false, CURRENT_TIMESTAMP)
ON CONFLICT ("name") DO UPDATE SET "nameHe" = COALESCE("Ingredient"."nameHe", EXCLUDED."nameHe");
