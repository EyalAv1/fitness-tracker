import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { ProductsService } from "../products/products.service";

@Injectable()
export class MealsService {
  constructor(
    private prisma: PrismaService,
    private productsService: ProductsService,
  ) {}

  private toNumber(value: unknown) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  private calculateMealNutrition(meal: any) {
    const ingredients = meal?.ingredients || [];
    const totalGrams = ingredients.reduce(
      (sum: number, item: any) => sum + this.toNumber(item.grams),
      0,
    );
    const totalCalories = ingredients.reduce((sum: number, item: any) => {
      return (
        sum +
        (this.toNumber(item.grams) *
          this.toNumber(item.ingredient?.caloriesPer100g)) /
          100
      );
    }, 0);
    const totalProtein = ingredients.reduce((sum: number, item: any) => {
      return (
        sum +
        (this.toNumber(item.grams) *
          this.toNumber(item.ingredient?.proteinPer100g)) /
          100
      );
    }, 0);

    return {
      totalGrams,
      totalCalories,
      totalProtein,
      caloriesPer100g: totalGrams > 0 ? (totalCalories / totalGrams) * 100 : 0,
      proteinPer100g: totalGrams > 0 ? (totalProtein / totalGrams) * 100 : 0,
    };
  }

  private formatMeal(meal: any) {
    const nutrition = this.calculateMealNutrition(meal);
    return {
      id: meal.id,
      userId: meal.userId,
      name: meal.name,
      createdAt: meal.createdAt,
      caloriesPer100g: Math.round(nutrition.caloriesPer100g),
      proteinPer100g: Math.round(nutrition.proteinPer100g),
      totalCalories: Math.round(nutrition.totalCalories),
      totalProtein: Math.round(nutrition.totalProtein),
      totalGrams: Math.round(nutrition.totalGrams),
      ingredients: (meal.ingredients || []).map((item: any) => ({
        id: item.id,
        grams: this.toNumber(item.grams),
        ingredient: item.ingredient,
        calories: Math.round(
          (this.toNumber(item.grams) *
            this.toNumber(item.ingredient?.caloriesPer100g)) /
            100,
        ),
        protein: Math.round(
          (this.toNumber(item.grams) *
            this.toNumber(item.ingredient?.proteinPer100g)) /
            100,
        ),
      })),
    };
  }

  private async resolveIngredientReference(ingredient: any) {
    if (ingredient?.ingredientId) {
      return this.productsService.getIngredientById(ingredient.ingredientId);
    }

    if (ingredient?.productId) {
      return this.productsService.resolveIngredient({
        productId: ingredient.productId,
      });
    }

    if (ingredient?.barcodeProductId) {
      return this.productsService.resolveIngredient({
        barcodeProductId: ingredient.barcodeProductId,
      });
    }

    if (ingredient?.barcode) {
      return this.productsService.resolveIngredient({
        barcode: ingredient.barcode,
      });
    }

    if (ingredient?.name) {
      return this.productsService.resolveIngredient({
        name: ingredient.name,
        caloriesPer100g: ingredient.caloriesPer100g,
        proteinPer100g: ingredient.proteinPer100g,
      });
    }

    throw new BadRequestException("Ingredient reference is required");
  }

  private resolveIngredientGrams(input: any, ingredient: any) {
    const grams = this.toNumber(input?.grams);
    if (grams > 0) {
      return grams;
    }

    const units = this.toNumber(input?.units);
    if (units > 0) {
      const gramsPerUnit = this.toNumber(ingredient?.gramsPerUnit);
      if (!gramsPerUnit || gramsPerUnit <= 0) {
        throw new BadRequestException(
          `Ingredient ${ingredient?.name || ""} does not support unit-based amounts`,
        );
      }
      return units * gramsPerUnit;
    }

    throw new BadRequestException(
      "Each meal ingredient must provide grams or units greater than zero",
    );
  }

  async createMeal(userId: string, data: any) {
    const { name, ingredients } = data;
    if (!name) throw new BadRequestException("Name is required");

    const resolvedIngredients = Array.isArray(ingredients)
      ? await Promise.all(
          ingredients.map(async (ingredient: any) => {
            const resolved = await this.resolveIngredientReference(ingredient);
            return {
              ingredientId: resolved.id,
              grams: this.resolveIngredientGrams(ingredient, resolved),
            };
          }),
        )
      : [];

    if (!resolvedIngredients.length) {
      throw new BadRequestException("At least one ingredient is required");
    }

    return this.prisma.meal.create({
      data: {
        userId,
        name,
        ingredients: {
          create: resolvedIngredients.map((ingredient) => ({
            ingredientId: ingredient.ingredientId,
            grams: ingredient.grams,
          })),
        },
      },
      include: { ingredients: { include: { ingredient: true } } },
    });
  }

  async updateMeal(userId: string, mealId: string, data: any) {
    const existingMeal = await this.prisma.meal.findFirst({
      where: { id: mealId, userId },
      include: { ingredients: { include: { ingredient: true } } },
    });

    if (!existingMeal) {
      throw new NotFoundException("Meal not found");
    }

    const nextName =
      data?.name !== undefined ? String(data.name).trim() : existingMeal.name;
    if (!nextName) {
      throw new BadRequestException("Name is required");
    }

    let resolvedIngredients: Array<{
      ingredientId: string;
      grams: number;
    }> | null = null;
    if (Array.isArray(data?.ingredients)) {
      resolvedIngredients = await Promise.all(
        data.ingredients.map(async (ingredient: any) => {
          const resolved = await this.resolveIngredientReference(ingredient);
          return {
            ingredientId: resolved.id,
            grams: this.resolveIngredientGrams(ingredient, resolved),
          };
        }),
      );

      if (!resolvedIngredients.length) {
        throw new BadRequestException("At least one ingredient is required");
      }
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      if (resolvedIngredients) {
        await tx.mealIngredient.deleteMany({ where: { mealId } });
        await tx.mealIngredient.createMany({
          data: resolvedIngredients.map((ingredient) => ({
            mealId,
            ingredientId: ingredient.ingredientId,
            grams: ingredient.grams,
          })),
        });
      }

      return tx.meal.update({
        where: { id: mealId },
        data: { name: nextName },
        include: { ingredients: { include: { ingredient: true } } },
      });
    });

    return this.formatMeal(updated);
  }

  async deleteMeal(userId: string, mealId: string) {
    const existingMeal = await this.prisma.meal.findFirst({
      where: { id: mealId, userId },
    });
    if (!existingMeal) {
      throw new NotFoundException("Meal not found");
    }

    await this.prisma.meal.delete({ where: { id: mealId } });
    return { success: true };
  }

  async getMealsByUser(userId: string) {
    const meals = await this.prisma.meal.findMany({
      where: { userId },
      include: { ingredients: { include: { ingredient: true } } },
      orderBy: { createdAt: "desc" },
    });

    return meals.map((meal) => this.formatMeal(meal));
  }

  async getMealById(userId: string, id: string) {
    const meal = await this.prisma.meal.findFirst({
      where: { id, userId },
      include: { ingredients: { include: { ingredient: true } } },
    });
    if (!meal) throw new NotFoundException("Meal not found");
    return this.formatMeal(meal);
  }
}
