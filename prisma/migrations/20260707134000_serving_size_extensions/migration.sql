-- Add serving-name and serving-weight fields to support serving-based logging
ALTER TABLE "BarcodeProduct"
ADD COLUMN "servingName" TEXT,
ADD COLUMN "servingWeightGrams" DOUBLE PRECISION;

ALTER TABLE "Ingredient"
ADD COLUMN "servingName" TEXT,
ADD COLUMN "servingWeightGrams" DOUBLE PRECISION;
