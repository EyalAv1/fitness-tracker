-- AlterTable
ALTER TABLE "Ingredient" ADD COLUMN     "caloriesPerUnit" DOUBLE PRECISION,
ADD COLUMN     "gramsPerUnit" DOUBLE PRECISION,
ADD COLUMN     "proteinPerUnit" DOUBLE PRECISION,
ADD COLUMN     "unitName" TEXT;
