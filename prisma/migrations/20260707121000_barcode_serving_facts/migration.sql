-- Add serving facts fields to cached barcode products
ALTER TABLE "BarcodeProduct"
ADD COLUMN "servingSize" TEXT,
ADD COLUMN "caloriesPerServing" DOUBLE PRECISION,
ADD COLUMN "proteinPerServing" DOUBLE PRECISION;
