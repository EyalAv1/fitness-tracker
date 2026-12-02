import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { UsersService } from "../users/users.service";
import { ProductsService } from "../products/products.service";

@Injectable()
export class LogsService {
  private readonly logInclude = {
    entries: {
      include: {
        ingredient: true,
        barcodeProduct: true,
        meal: {
          include: {
            ingredients: {
              include: {
                ingredient: true,
              },
            },
          },
        },
      },
    },
  } as const;

  constructor(
    private prisma: PrismaService,
    private usersService: UsersService,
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

  private calculateDirectNutrition(food: any, grams: number) {
    const caloriesPer100g = this.toNumber(food?.caloriesPer100g);
    const proteinPer100g = this.toNumber(food?.proteinPer100g);
    const calories = caloriesPer100g * (grams / 100);
    const protein = proteinPer100g * (grams / 100);

    return {
      caloriesPer100g,
      proteinPer100g,
      calories: Math.round(calories),
      protein: Math.round(protein),
    };
  }

  private formatLogEntry(entry: any) {
    const grams = this.toNumber(entry.grams);

    if (entry.meal) {
      const mealNutrition = this.calculateMealNutrition(entry.meal);
      const calories = mealNutrition.caloriesPer100g * (grams / 100);
      const protein = mealNutrition.proteinPer100g * (grams / 100);

      return {
        id: entry.id,
        grams,
        createdAt: entry.createdAt,
        type: "meal",
        product: {
          id: entry.meal.id,
          name: entry.meal.name,
          caloriesPer100g: Math.round(mealNutrition.caloriesPer100g),
          proteinPer100g: Math.round(mealNutrition.proteinPer100g),
        },
        meal: {
          id: entry.meal.id,
          name: entry.meal.name,
          createdAt: entry.meal.createdAt,
          ingredients:
            entry.meal.ingredients?.map((item: any) => ({
              id: item.id,
              grams: this.toNumber(item.grams),
              ingredient: item.ingredient,
            })) || [],
          caloriesPer100g: Math.round(mealNutrition.caloriesPer100g),
          proteinPer100g: Math.round(mealNutrition.proteinPer100g),
          totalGrams: Math.round(mealNutrition.totalGrams),
        },
        calories: Math.round(calories),
        protein: Math.round(protein),
      };
    }

    const food = entry.ingredient || entry.barcodeProduct;
    const nutrition = this.calculateDirectNutrition(food, grams);

    return {
      id: entry.id,
      grams,
      createdAt: entry.createdAt,
      type: entry.ingredient ? "ingredient" : "barcodeProduct",
      product: food,
      calories: nutrition.calories,
      protein: nutrition.protein,
      caloriesPer100g: nutrition.caloriesPer100g,
      proteinPer100g: nutrition.proteinPer100g,
    };
  }

  private resolveUnitsToGrams(units: unknown, ingredient: any) {
    const unitsValue = this.toNumber(units);
    if (!unitsValue || unitsValue <= 0) {
      return 0;
    }

    const gramsPerUnit = this.toNumber(ingredient?.gramsPerUnit);
    if (!gramsPerUnit || gramsPerUnit <= 0) {
      throw new BadRequestException(
        "Selected ingredient does not support unit-based amounts",
      );
    }

    return unitsValue * gramsPerUnit;
  }

  /** Day of week (0 = Sunday) for a YYYY-MM-DD string, timezone-independent. */
  private weekdayOf(date: string) {
    return new Date(`${date}T12:00:00Z`).getUTCDay();
  }

  private async loadDailyLog(userId: string, date: string) {
    if (!date) date = new Date().toISOString().slice(0, 10);

    const existing = await this.prisma.dailyLog.findUnique({
      where: { userId_date: { userId, date } },
      include: this.logInclude,
    });
    if (existing) return existing;

    // New day: start it as a workout day if it's on the user's schedule.
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { workoutDays: true },
    });
    const isWorkoutDay = (user?.workoutDays || []).includes(
      this.weekdayOf(date),
    );

    return this.prisma.dailyLog.upsert({
      where: { userId_date: { userId, date } },
      create: { userId, date, isWorkoutDay },
      update: {},
      include: this.logInclude,
    });
  }

  async getDailyDashboard(userId: string, date: string) {
    const log = await this.loadDailyLog(userId, date);
    const goals = await this.usersService.getUserDashboardSettings(
      userId,
      log.isWorkoutDay,
    );

    const entries = log.entries.map((entry) => this.formatLogEntry(entry));
    const caloriesEaten = entries.reduce(
      (sum, entry) => sum + entry.calories,
      0,
    );
    const proteinEaten = entries.reduce((sum, entry) => sum + entry.protein, 0);

    return {
      date: log.date,
      isWorkoutDay: log.isWorkoutDay,
      goals,
      totals: {
        caloriesEaten: Math.round(caloriesEaten),
        proteinEaten: Math.round(proteinEaten),
      },
      entries,
    };
  }

  async toggleWorkoutDay(userId: string, date: string, isWorkout: boolean) {
    if (!date) date = new Date().toISOString().slice(0, 10);
    return this.prisma.dailyLog.upsert({
      where: { userId_date: { userId, date } },
      create: { userId, date, isWorkoutDay: isWorkout },
      update: { isWorkoutDay: isWorkout },
    });
  }

  async addFoodToLog(userId: string, payload: any) {
    let date = payload?.date;
    if (!date) date = new Date().toISOString().slice(0, 10);

    const log = await this.loadDailyLog(userId, date);

    if (payload?.mealId) {
      const meal = await this.prisma.meal.findFirst({
        where: { id: payload.mealId, userId },
        include: { ingredients: { include: { ingredient: true } } },
      });
      if (!meal) throw new NotFoundException("Meal not found");

      const defaultMealGrams = meal.ingredients.reduce(
        (sum: number, item: any) => sum + this.toNumber(item.grams),
        0,
      );
      const requestedGrams =
        payload?.grams !== undefined ? this.toNumber(payload?.grams) : 0;
      const grams = requestedGrams > 0 ? requestedGrams : defaultMealGrams;

      if (!grams || grams <= 0) {
        throw new BadRequestException("Meal has no ingredient grams to log");
      }

      return this.prisma.logEntry.create({
        data: { dailyLogId: log.id, mealId: meal.id, grams },
      });
    }

    const food = await this.productsService.resolveFood({
      foodId: payload?.foodId,
      productId: payload?.productId,
      ingredientId: payload?.ingredientId,
      barcodeProductId: payload?.barcodeProductId,
      barcode: payload?.barcode,
      name: payload?.name,
      caloriesPer100g: payload?.caloriesPer100g,
      proteinPer100g: payload?.proteinPer100g,
    });

    if (food.kind === "ingredient") {
      const ingredient = await this.productsService.getIngredientById(food.id);
      const gramsFromUnits = this.resolveUnitsToGrams(
        payload?.units,
        ingredient,
      );
      const grams =
        gramsFromUnits > 0 ? gramsFromUnits : this.toNumber(payload?.grams);
      if (!grams || grams <= 0) {
        throw new BadRequestException(
          "grams or units must be greater than zero for ingredients",
        );
      }

      return this.prisma.logEntry.create({
        data: { dailyLogId: log.id, ingredientId: food.id, grams },
      });
    }

    const grams = this.toNumber(payload?.grams);
    if (!grams || grams <= 0)
      throw new BadRequestException("grams must be greater than zero");

    return this.prisma.logEntry.create({
      data: { dailyLogId: log.id, barcodeProductId: food.id, grams },
    });
  }

  async updateLogEntry(userId: string, entryId: string, payload: any) {
    const grams = payload?.grams;
    if (grams !== undefined && this.toNumber(grams) <= 0)
      throw new BadRequestException("grams must be greater than zero");

    const entry = await this.prisma.logEntry.findUnique({
      where: { id: entryId },
      include: { dailyLog: true },
    });
    if (!entry || entry.dailyLog.userId !== userId) {
      throw new NotFoundException("Entry not found");
    }

    const data: any = {};
    if (grams !== undefined) data.grams = this.toNumber(grams);

    if (payload?.mealId) {
      const meal = await this.prisma.meal.findFirst({
        where: { id: payload.mealId, userId },
      });
      if (!meal) throw new NotFoundException("Meal not found");
      data.mealId = meal.id;
      data.ingredientId = null;
      data.barcodeProductId = null;
    } else if (
      payload?.foodId ||
      payload?.productId ||
      payload?.ingredientId ||
      payload?.barcodeProductId ||
      payload?.barcode ||
      payload?.name
    ) {
      const food = await this.productsService.resolveFood({
        foodId: payload?.foodId,
        productId: payload?.productId,
        ingredientId: payload?.ingredientId,
        barcodeProductId: payload?.barcodeProductId,
        barcode: payload?.barcode,
        name: payload?.name,
        caloriesPer100g: payload?.caloriesPer100g,
        proteinPer100g: payload?.proteinPer100g,
      });

      data.mealId = null;
      data.ingredientId = null;
      data.barcodeProductId = null;

      if (food.kind === "ingredient") {
        data.ingredientId = food.id;
        if (payload?.units !== undefined) {
          const ingredient = await this.productsService.getIngredientById(
            food.id,
          );
          const gramsFromUnits = this.resolveUnitsToGrams(
            payload?.units,
            ingredient,
          );
          if (!gramsFromUnits || gramsFromUnits <= 0) {
            throw new BadRequestException("units must be greater than zero");
          }
          data.grams = gramsFromUnits;
        }
      } else {
        data.barcodeProductId = food.id;
      }
    } else if (payload?.units !== undefined) {
      const ingredientRef = entry.ingredientId
        ? await this.productsService.getIngredientById(entry.ingredientId)
        : null;
      if (!ingredientRef) {
        throw new BadRequestException(
          "units are only supported for ingredient entries",
        );
      }
      const gramsFromUnits = this.resolveUnitsToGrams(
        payload?.units,
        ingredientRef,
      );
      if (!gramsFromUnits || gramsFromUnits <= 0) {
        throw new BadRequestException("units must be greater than zero");
      }
      data.grams = gramsFromUnits;
    }

    if (Object.keys(data).length === 0) {
      throw new BadRequestException("No fields provided to update");
    }

    return this.prisma.logEntry.update({
      where: { id: entryId },
      data,
      include: {
        ingredient: true,
        barcodeProduct: true,
        meal: {
          include: {
            ingredients: {
              include: { ingredient: true },
            },
          },
        },
      },
    });
  }

  async deleteLogEntry(userId: string, entryId: string) {
    const entry = await this.prisma.logEntry.findUnique({
      where: { id: entryId },
      include: { dailyLog: true },
    });
    if (!entry || entry.dailyLog.userId !== userId) {
      throw new NotFoundException("Entry not found");
    }
    await this.prisma.logEntry.delete({ where: { id: entryId } });
    return { success: true };
  }

  async getProgressSummary(userId: string, startDate: string, endDate: string) {
    const from = startDate || new Date().toISOString().slice(0, 10);
    const to = endDate || from;
    const logs = await this.prisma.dailyLog.findMany({
      where: {
        userId,
        date: { gte: from, lte: to },
      },
      include: this.logInclude,
      orderBy: { date: "asc" },
    });

    const days = logs.map((log) => {
      const entries = log.entries.map((entry) => this.formatLogEntry(entry));
      const caloriesEaten = entries.reduce(
        (sum, entry) => sum + entry.calories,
        0,
      );
      const proteinEaten = entries.reduce(
        (sum, entry) => sum + entry.protein,
        0,
      );
      return {
        date: log.date,
        isWorkoutDay: log.isWorkoutDay,
        caloriesEaten: Math.round(caloriesEaten),
        proteinEaten: Math.round(proteinEaten),
      };
    });

    const totalCalories = days.reduce((sum, day) => sum + day.caloriesEaten, 0);
    const totalProtein = days.reduce((sum, day) => sum + day.proteinEaten, 0);
    return {
      userId,
      range: { startDate: from, endDate: to },
      days,
      totals: {
        calories: totalCalories,
        protein: totalProtein,
        averageCalories: days.length
          ? Math.round(totalCalories / days.length)
          : 0,
        averageProtein: days.length
          ? Math.round(totalProtein / days.length)
          : 0,
      },
    };
  }
}
