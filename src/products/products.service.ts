import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

type FoodSummary = {
  id: string;
  kind: "ingredient" | "barcodeProduct" | "meal";
  barcode?: string | null;
  brand?: string | null;
  name: string;
  caloriesPer100g?: number;
  proteinPer100g?: number;
  unitName?: string | null;
  gramsPerUnit?: number | null;
  caloriesPerUnit?: number | null;
  proteinPerUnit?: number | null;
  isCustom?: boolean;
  createdAt?: Date;
  ingredients?: Array<{ ingredientId: string; grams: number }>;
};

@Injectable()
export class ProductsService {
  constructor(private prisma: PrismaService) {}

  private toIngredientSummary(ingredient: any): FoodSummary {
    return {
      id: ingredient.id,
      kind: "ingredient",
      name: ingredient.name,
      caloriesPer100g: ingredient.caloriesPer100g,
      proteinPer100g: ingredient.proteinPer100g,
      unitName: ingredient.unitName,
      gramsPerUnit: ingredient.gramsPerUnit,
      caloriesPerUnit: ingredient.caloriesPerUnit,
      proteinPerUnit: ingredient.proteinPerUnit,
      isCustom: ingredient.isCustom,
      createdAt: ingredient.createdAt,
    };
  }

  private toBarcodeSummary(barcodeProduct: any): FoodSummary {
    return {
      id: barcodeProduct.id,
      kind: "barcodeProduct",
      barcode: barcodeProduct.barcode,
      brand: barcodeProduct.brand,
      name: barcodeProduct.name,
      caloriesPer100g: barcodeProduct.caloriesPer100g,
      proteinPer100g: barcodeProduct.proteinPer100g,
      createdAt: barcodeProduct.createdAt,
    };
  }

  private toMealSummary(meal: any): FoodSummary {
    return {
      id: meal.id,
      kind: "meal",
      name: meal.name,
      caloriesPer100g: undefined,
      proteinPer100g: undefined,
      createdAt: meal.createdAt,
      ingredients:
        meal.ingredients?.map((mi: any) => ({
          ingredientId: mi.ingredientId,
          grams: mi.grams,
        })) || [],
    };
  }

  private async findBarcodeProductEntity(barcode: string) {
    const normalized = barcode.trim();
    if (!normalized) {
      throw new BadRequestException("Barcode is required");
    }

    const existing = await this.prisma.barcodeProduct.findUnique({
      where: { barcode: normalized },
    });
    if (existing) {
      return existing;
    }

    try {
      const response = await fetch(
        `https://world.openfoodfacts.org/api/v2/product/${normalized}.json`,
      );
      const result = await response.json();

      if (result.status === 1 && result.product) {
        const p = result.product;
        const caloriesRaw =
          p.nutriments?.["energy-kcal_100g"] ||
          p.nutriments?.["energy-kcal"] ||
          0;
        const proteinRaw =
          p.nutriments?.proteins_100g || p.nutriments?.proteins || 0;
        const caloriesPer100g = Number.parseFloat(String(caloriesRaw)) || 0;
        const proteinPer100g = Number.parseFloat(String(proteinRaw)) || 0;

        return await this.prisma.barcodeProduct.create({
          data: {
            barcode: normalized,
            brand: p.brands || p.brand || null,
            name: p.product_name || "Unknown",
            caloriesPer100g,
            proteinPer100g,
          },
        });
      }
    } catch (error) {
      console.error("Barcode API fail", error);
    }

    throw new NotFoundException("Product not found");
  }

  async createProduct(data: any) {
    return this.createIngredient(data);
  }

  private normalizeIngredientNutrition(data: any, existing?: any) {
    const unitNameRaw =
      data?.unitName !== undefined
        ? String(data?.unitName || "").trim()
        : (existing?.unitName ?? null);
    const unitName = unitNameRaw || null;

    const gramsPerUnitInput =
      data?.gramsPerUnit !== undefined
        ? Number(data?.gramsPerUnit)
        : existing?.gramsPerUnit;
    const gramsPerUnit =
      gramsPerUnitInput !== undefined && gramsPerUnitInput !== null
        ? Number(gramsPerUnitInput)
        : null;

    if (
      gramsPerUnit !== null &&
      (!Number.isFinite(gramsPerUnit) || gramsPerUnit <= 0)
    ) {
      throw new BadRequestException(
        "gramsPerUnit must be greater than zero when provided",
      );
    }

    let caloriesPer100g =
      data?.caloriesPer100g !== undefined
        ? Number(data?.caloriesPer100g)
        : Number(existing?.caloriesPer100g);
    let proteinPer100g =
      data?.proteinPer100g !== undefined
        ? Number(data?.proteinPer100g)
        : Number(existing?.proteinPer100g);
    let caloriesPerUnit =
      data?.caloriesPerUnit !== undefined
        ? Number(data?.caloriesPerUnit)
        : (existing?.caloriesPerUnit ?? null);
    let proteinPerUnit =
      data?.proteinPerUnit !== undefined
        ? Number(data?.proteinPerUnit)
        : (existing?.proteinPerUnit ?? null);

    if (
      caloriesPerUnit !== null &&
      caloriesPerUnit !== undefined &&
      (!Number.isFinite(caloriesPerUnit) || caloriesPerUnit < 0)
    ) {
      throw new BadRequestException(
        "caloriesPerUnit must be zero or greater when provided",
      );
    }

    if (
      proteinPerUnit !== null &&
      proteinPerUnit !== undefined &&
      (!Number.isFinite(proteinPerUnit) || proteinPerUnit < 0)
    ) {
      throw new BadRequestException(
        "proteinPerUnit must be zero or greater when provided",
      );
    }

    if (
      (caloriesPerUnit !== null && caloriesPerUnit !== undefined) ||
      (proteinPerUnit !== null && proteinPerUnit !== undefined)
    ) {
      if (!gramsPerUnit) {
        throw new BadRequestException(
          "gramsPerUnit is required when unit nutrition values are provided",
        );
      }
    }

    if (
      (!Number.isFinite(caloriesPer100g) || caloriesPer100g < 0) &&
      gramsPerUnit &&
      caloriesPerUnit !== null &&
      caloriesPerUnit !== undefined
    ) {
      caloriesPer100g = (Number(caloriesPerUnit) * 100) / gramsPerUnit;
    }

    if (
      (!Number.isFinite(proteinPer100g) || proteinPer100g < 0) &&
      gramsPerUnit &&
      proteinPerUnit !== null &&
      proteinPerUnit !== undefined
    ) {
      proteinPer100g = (Number(proteinPerUnit) * 100) / gramsPerUnit;
    }

    if (!Number.isFinite(caloriesPer100g) || caloriesPer100g < 0) {
      throw new BadRequestException("Calories per 100g is required");
    }

    if (!Number.isFinite(proteinPer100g) || proteinPer100g < 0) {
      throw new BadRequestException("Protein per 100g is required");
    }

    if (gramsPerUnit) {
      if (
        caloriesPerUnit === null ||
        caloriesPerUnit === undefined ||
        !Number.isFinite(Number(caloriesPerUnit))
      ) {
        caloriesPerUnit = (caloriesPer100g * gramsPerUnit) / 100;
      }
      if (
        proteinPerUnit === null ||
        proteinPerUnit === undefined ||
        !Number.isFinite(Number(proteinPerUnit))
      ) {
        proteinPerUnit = (proteinPer100g * gramsPerUnit) / 100;
      }
    } else {
      caloriesPerUnit = null;
      proteinPerUnit = null;
    }

    return {
      caloriesPer100g,
      proteinPer100g,
      unitName,
      gramsPerUnit,
      caloriesPerUnit:
        caloriesPerUnit === null ? null : Number(caloriesPerUnit),
      proteinPerUnit: proteinPerUnit === null ? null : Number(proteinPerUnit),
    };
  }

  async createIngredient(data: any) {
    const name = String(data?.name || "").trim();
    if (!name) {
      throw new BadRequestException("Name is required");
    }
    const normalized = this.normalizeIngredientNutrition(data);

    const existing = await this.prisma.ingredient.findFirst({
      where: { name: { equals: name, mode: "insensitive" } },
    });

    if (existing) {
      return this.prisma.ingredient.update({
        where: { id: existing.id },
        data: {
          name,
          caloriesPer100g: normalized.caloriesPer100g,
          proteinPer100g: normalized.proteinPer100g,
          unitName: normalized.unitName,
          gramsPerUnit: normalized.gramsPerUnit,
          caloriesPerUnit: normalized.caloriesPerUnit,
          proteinPerUnit: normalized.proteinPerUnit,
          isCustom: data?.isCustom ?? true,
        },
      });
    }

    return this.prisma.ingredient.create({
      data: {
        name,
        caloriesPer100g: normalized.caloriesPer100g,
        proteinPer100g: normalized.proteinPer100g,
        unitName: normalized.unitName,
        gramsPerUnit: normalized.gramsPerUnit,
        caloriesPerUnit: normalized.caloriesPerUnit,
        proteinPerUnit: normalized.proteinPerUnit,
        isCustom: data?.isCustom ?? true,
      },
    });
  }

  async updateIngredient(id: string, data: any) {
    const existing = await this.prisma.ingredient.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException("Ingredient not found");
    }

    const name =
      data?.name !== undefined ? String(data.name).trim() : existing.name;
    if (!name) {
      throw new BadRequestException("Name is required");
    }

    const normalized = this.normalizeIngredientNutrition(data, existing);

    const duplicate = await this.prisma.ingredient.findFirst({
      where: {
        id: { not: id },
        name: { equals: name, mode: "insensitive" },
      },
    });

    if (duplicate) {
      throw new BadRequestException("Ingredient with this name already exists");
    }

    return this.prisma.ingredient.update({
      where: { id },
      data: {
        name,
        caloriesPer100g: normalized.caloriesPer100g,
        proteinPer100g: normalized.proteinPer100g,
        unitName: normalized.unitName,
        gramsPerUnit: normalized.gramsPerUnit,
        caloriesPerUnit: normalized.caloriesPerUnit,
        proteinPerUnit: normalized.proteinPerUnit,
        isCustom: data?.isCustom ?? existing.isCustom,
      },
    });
  }

  async deleteIngredient(id: string) {
    const existing = await this.prisma.ingredient.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException("Ingredient not found");
    }

    const [mealUsageCount, logUsageCount] = await Promise.all([
      this.prisma.mealIngredient.count({ where: { ingredientId: id } }),
      this.prisma.logEntry.count({ where: { ingredientId: id } }),
    ]);

    if (mealUsageCount > 0 || logUsageCount > 0) {
      throw new BadRequestException(
        "Ingredient is in use by meals or logs and cannot be deleted",
      );
    }

    await this.prisma.ingredient.delete({ where: { id } });
    return { success: true };
  }

  async listProducts(search?: string) {
    const query = search?.trim();
    const [ingredients, barcodeProducts] = await Promise.all([
      this.prisma.ingredient.findMany({
        where: query
          ? { name: { contains: query, mode: "insensitive" } }
          : undefined,
        orderBy: { name: "asc" },
        take: 100,
      }),
      this.prisma.barcodeProduct.findMany({
        where: query
          ? {
              OR: [
                { name: { contains: query, mode: "insensitive" } },
                { barcode: { contains: query, mode: "insensitive" } },
                { brand: { contains: query, mode: "insensitive" } },
              ],
            }
          : undefined,
        orderBy: { name: "asc" },
        take: 100,
      }),
    ]);

    return [
      ...ingredients.map((ingredient) => this.toIngredientSummary(ingredient)),
      ...barcodeProducts.map((barcodeProduct) =>
        this.toBarcodeSummary(barcodeProduct),
      ),
    ].sort((left, right) => left.name.localeCompare(right.name));
  }

  async getById(id: string) {
    const ingredient = await this.prisma.ingredient.findUnique({
      where: { id },
    });
    if (ingredient) {
      return this.toIngredientSummary(ingredient);
    }

    const barcodeProduct = await this.prisma.barcodeProduct.findUnique({
      where: { id },
    });
    if (barcodeProduct) {
      return this.toBarcodeSummary(barcodeProduct);
    }

    throw new NotFoundException("Food not found");
  }

  async findByBarcode(barcode: string) {
    const barcodeProduct = await this.findBarcodeProductEntity(barcode);
    return this.toBarcodeSummary(barcodeProduct);
  }

  async getIngredientById(id: string) {
    const ingredient = await this.prisma.ingredient.findUnique({
      where: { id },
    });
    if (!ingredient) throw new NotFoundException("Ingredient not found");
    return ingredient;
  }

  async getBarcodeProductById(id: string) {
    const product = await this.prisma.barcodeProduct.findUnique({
      where: { id },
    });
    if (!product) throw new NotFoundException("Barcode product not found");
    return product;
  }

  async ensureIngredientFromBarcodeProduct(barcodeProduct: any) {
    const existing = await this.prisma.ingredient.findFirst({
      where: { name: { equals: barcodeProduct.name, mode: "insensitive" } },
    });

    if (existing) {
      return existing;
    }

    return this.prisma.ingredient.create({
      data: {
        name: barcodeProduct.name,
        caloriesPer100g: barcodeProduct.caloriesPer100g,
        proteinPer100g: barcodeProduct.proteinPer100g,
        isCustom: false,
      },
    });
  }

  async resolveFood(options: {
    foodId?: string;
    productId?: string;
    ingredientId?: string;
    barcodeProductId?: string;
    barcode?: string;
    name?: string;
    caloriesPer100g?: number;
    proteinPer100g?: number;
    unitName?: string;
    gramsPerUnit?: number;
    caloriesPerUnit?: number;
    proteinPerUnit?: number;
  }) {
    const id = options.foodId || options.productId;

    if (options.ingredientId || id) {
      const ingredient = await this.prisma.ingredient.findUnique({
        where: { id: options.ingredientId || id },
      });
      if (ingredient) return this.toIngredientSummary(ingredient);
    }

    if (id) {
      const barcodeProduct = await this.prisma.barcodeProduct.findUnique({
        where: { id },
      });
      if (barcodeProduct) return this.toBarcodeSummary(barcodeProduct);
    }

    if (options.barcodeProductId) {
      const barcodeProduct = await this.getBarcodeProductById(
        options.barcodeProductId,
      );
      return this.toBarcodeSummary(barcodeProduct);
    }

    if (options.barcode) {
      return this.findByBarcode(options.barcode);
    }

    if (options.name) {
      const normalizedName = options.name.trim();
      if (!normalizedName) {
        throw new BadRequestException("Food name is required");
      }

      const existingIngredient = await this.prisma.ingredient.findFirst({
        where: { name: { equals: normalizedName, mode: "insensitive" } },
      });

      if (existingIngredient) {
        return this.toIngredientSummary(existingIngredient);
      }

      const createdIngredient = await this.createIngredient({
        name: normalizedName,
        caloriesPer100g: options.caloriesPer100g ?? 0,
        proteinPer100g: options.proteinPer100g ?? 0,
        unitName: options.unitName,
        gramsPerUnit: options.gramsPerUnit,
        caloriesPerUnit: options.caloriesPerUnit,
        proteinPerUnit: options.proteinPerUnit,
        isCustom: true,
      });

      return this.toIngredientSummary(createdIngredient);
    }

    throw new NotFoundException(
      "Food not found. Provide a food ID, barcode, or name.",
    );
  }

  async resolveIngredient(options: {
    ingredientId?: string;
    barcodeProductId?: string;
    productId?: string;
    barcode?: string;
    name?: string;
    caloriesPer100g?: number;
    proteinPer100g?: number;
    unitName?: string;
    gramsPerUnit?: number;
    caloriesPerUnit?: number;
    proteinPerUnit?: number;
  }) {
    if (options.ingredientId || options.productId) {
      const ingredient = await this.prisma.ingredient.findUnique({
        where: { id: options.ingredientId || options.productId },
      });
      if (ingredient) return ingredient;

      const barcodeProduct = await this.prisma.barcodeProduct.findUnique({
        where: { id: options.productId! },
      });
      if (barcodeProduct) {
        return this.ensureIngredientFromBarcodeProduct(barcodeProduct);
      }
    }

    if (options.barcodeProductId) {
      const barcodeProduct = await this.getBarcodeProductById(
        options.barcodeProductId,
      );
      return this.ensureIngredientFromBarcodeProduct(barcodeProduct);
    }

    if (options.barcode) {
      const barcodeProduct = await this.findBarcodeProductEntity(
        options.barcode,
      );
      return this.ensureIngredientFromBarcodeProduct(barcodeProduct);
    }

    if (options.name) {
      const normalizedName = options.name.trim();
      if (!normalizedName) {
        throw new BadRequestException("Ingredient name is required");
      }

      const existing = await this.prisma.ingredient.findFirst({
        where: { name: { equals: normalizedName, mode: "insensitive" } },
      });
      if (existing) return existing;

      return this.prisma.ingredient.create({
        data: {
          name: normalizedName,
          ...this.normalizeIngredientNutrition({
            caloriesPer100g: options.caloriesPer100g ?? 0,
            proteinPer100g: options.proteinPer100g ?? 0,
            unitName: options.unitName,
            gramsPerUnit: options.gramsPerUnit,
            caloriesPerUnit: options.caloriesPerUnit,
            proteinPerUnit: options.proteinPerUnit,
          }),
          isCustom: true,
        },
      });
    }

    throw new NotFoundException(
      "Ingredient not found. Provide an ingredient ID, barcode, or name.",
    );
  }

  async createBarcodeProduct(data: any) {
    const barcode = String(data?.barcode || "").trim();
    if (!barcode) {
      throw new BadRequestException("Barcode is required");
    }

    const name = String(data?.name || "").trim();
    if (!name) {
      throw new BadRequestException("Name is required");
    }

    const caloriesPer100g = Number(data?.caloriesPer100g);
    const proteinPer100g = Number(data?.proteinPer100g);

    if (!Number.isFinite(caloriesPer100g) || caloriesPer100g < 0) {
      throw new BadRequestException("Calories per 100g is required");
    }

    if (!Number.isFinite(proteinPer100g) || proteinPer100g < 0) {
      throw new BadRequestException("Protein per 100g is required");
    }

    const existing = await this.prisma.barcodeProduct.findUnique({
      where: { barcode },
    });

    if (existing) {
      return this.toBarcodeSummary(existing);
    }

    const created = await this.prisma.barcodeProduct.create({
      data: {
        barcode,
        brand: data?.brand || null,
        name,
        caloriesPer100g,
        proteinPer100g,
      },
    });

    return this.toBarcodeSummary(created);
  }

  async listUnifiedFoods(
    userId: string,
    search?: string,
    tab: "everything" | "my-meals" | "whole-ingredients" = "everything",
  ) {
    const query = search?.trim();
    const results: FoodSummary[] = [];

    if (tab === "everything" || tab === "whole-ingredients") {
      const ingredients = await this.prisma.ingredient.findMany({
        where: query
          ? { name: { contains: query, mode: "insensitive" } }
          : undefined,
        orderBy: { name: "asc" },
        take: 100,
      });
      results.push(...ingredients.map((i) => this.toIngredientSummary(i)));
    }

    if (tab === "everything") {
      const barcodeProducts = await this.prisma.barcodeProduct.findMany({
        where: query
          ? {
              OR: [
                { name: { contains: query, mode: "insensitive" } },
                { barcode: { contains: query, mode: "insensitive" } },
                { brand: { contains: query, mode: "insensitive" } },
              ],
            }
          : undefined,
        orderBy: { name: "asc" },
        take: 100,
      });
      results.push(...barcodeProducts.map((b) => this.toBarcodeSummary(b)));
    }

    if (tab === "everything" || tab === "my-meals") {
      const meals = await this.prisma.meal.findMany({
        where: {
          userId,
          ...(query ? { name: { contains: query, mode: "insensitive" } } : {}),
        },
        include: { ingredients: true },
        orderBy: { name: "asc" },
        take: 100,
      });
      results.push(...meals.map((m) => this.toMealSummary(m)));
    }

    return results.sort((left, right) => left.name.localeCompare(right.name));
  }
}
