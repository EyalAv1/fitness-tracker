-- CreateTable
CREATE TABLE "BarcodeProduct" (
    "id" TEXT NOT NULL,
    "barcode" TEXT NOT NULL,
    "brand" TEXT,
    "name" TEXT NOT NULL,
    "caloriesPer100g" DOUBLE PRECISION NOT NULL,
    "proteinPer100g" DOUBLE PRECISION NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BarcodeProduct_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Ingredient" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "caloriesPer100g" DOUBLE PRECISION NOT NULL,
    "proteinPer100g" DOUBLE PRECISION NOT NULL,
    "isCustom" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Ingredient_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "BarcodeProduct_barcode_key" ON "BarcodeProduct"("barcode");

-- CreateIndex
CREATE UNIQUE INDEX "Ingredient_name_key" ON "Ingredient"("name");

-- Copy legacy products into ingredients using the same IDs so existing references remain valid.
INSERT INTO "Ingredient" ("id", "name", "caloriesPer100g", "proteinPer100g", "isCustom", "createdAt")
SELECT "id", "name", "caloriesPer100g", "proteinPer100g", false, CURRENT_TIMESTAMP
FROM "Product"
ON CONFLICT ("id") DO NOTHING;

-- Drop old foreign keys that point to Product.
ALTER TABLE "LogEntry" DROP CONSTRAINT IF EXISTS "LogEntry_productId_fkey";
ALTER TABLE "MealIngredient" DROP CONSTRAINT IF EXISTS "MealIngredient_productId_fkey";
ALTER TABLE "Meal" DROP CONSTRAINT IF EXISTS "Meal_userId_fkey";

-- Rename legacy columns to the new structure.
ALTER TABLE "LogEntry" RENAME COLUMN "productId" TO "ingredientId";
ALTER TABLE "MealIngredient" RENAME COLUMN "productId" TO "ingredientId";

-- New columns for polymorphic log entries and timestamps.
ALTER TABLE "LogEntry" ADD COLUMN "barcodeProductId" TEXT;
ALTER TABLE "LogEntry" ADD COLUMN "mealId" TEXT;
ALTER TABLE "LogEntry" ADD COLUMN "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "Meal" ADD COLUMN "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- The renamed ingredientId on LogEntry must be optional in the new schema.
ALTER TABLE "LogEntry" ALTER COLUMN "ingredientId" DROP NOT NULL;

-- Remove meal summary columns; totals are now computed dynamically.
ALTER TABLE "Meal" DROP COLUMN IF EXISTS "caloriesPer100g";
ALTER TABLE "Meal" DROP COLUMN IF EXISTS "proteinPer100g";

-- Drop old Product table after the data has been copied.
DROP TABLE "Product";

-- Recreate relations using the new schema.
ALTER TABLE "Meal" ADD CONSTRAINT "Meal_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "MealIngredient" ADD CONSTRAINT "MealIngredient_ingredientId_fkey" FOREIGN KEY ("ingredientId") REFERENCES "Ingredient"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "LogEntry" ADD CONSTRAINT "LogEntry_ingredientId_fkey" FOREIGN KEY ("ingredientId") REFERENCES "Ingredient"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "LogEntry" ADD CONSTRAINT "LogEntry_barcodeProductId_fkey" FOREIGN KEY ("barcodeProductId") REFERENCES "BarcodeProduct"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "LogEntry" ADD CONSTRAINT "LogEntry_mealId_fkey" FOREIGN KEY ("mealId") REFERENCES "Meal"("id") ON DELETE SET NULL ON UPDATE CASCADE;
