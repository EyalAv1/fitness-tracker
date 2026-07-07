import { Controller, Get, Post, Body, Param, Query } from "@nestjs/common";
import { ProductsService } from "./products.service";

@Controller("products")
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Post()
  create(@Body() body: any) {
    return this.productsService.createProduct(body);
  }

  @Get("barcode/:barcode")
  getByBarcode(@Param("barcode") barcode: string) {
    return this.productsService.findByBarcode(barcode);
  }

  @Get()
  list(@Query("search") search?: string) {
    return this.productsService.listProducts(search);
  }

  @Get(":id")
  getById(@Param("id") id: string) {
    return this.productsService.getById(id);
  }
}
