import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
  Request,
} from "@nestjs/common";
import { ProductsService } from "../products/products.service";
import { AuthGuard } from "../auth/auth.guard";

@Controller("foods")
export class FoodsController {
  constructor(private readonly foodsService: ProductsService) {}

  @Get()
  list(@Query("search") search?: string) {
    return this.foodsService.listProducts(search);
  }

  @Post("ingredient")
  createIngredient(@Body() body: any) {
    return this.foodsService.createIngredient(body);
  }

  @Patch("ingredient/:id")
  updateIngredient(@Param("id") id: string, @Body() body: any) {
    return this.foodsService.updateIngredient(id, body);
  }

  @Delete("ingredient/:id")
  deleteIngredient(@Param("id") id: string) {
    return this.foodsService.deleteIngredient(id);
  }

  @Post("barcode")
  createBarcodeProduct(@Body() body: any) {
    return this.foodsService.createBarcodeProduct(body);
  }

  @Get("barcode/:barcode")
  getByBarcode(@Param("barcode") barcode: string) {
    return this.foodsService.findByBarcode(barcode);
  }

  @Get("unified")
  @UseGuards(AuthGuard)
  listUnifiedFoods(
    @Request() req: any,
    @Query("search") search?: string,
    @Query("tab") tab?: string,
  ) {
    return this.foodsService.listUnifiedFoods(
      req.user.userId,
      search,
      (tab || "everything") as "everything" | "my-meals" | "whole-ingredients",
    );
  }

  @Get(":id")
  getById(@Param("id") id: string) {
    return this.foodsService.getById(id);
  }
}
