import { Module } from "@nestjs/common";
import { PrismaService } from "./prisma/prisma.service";
import { UsersService } from "./users/users.service";
import { UsersController } from "./users/users.controller";
import { ProductsService } from "./products/products.service";
import { ProductsController } from "./products/products.controller";
import { FoodsController } from "./foods/foods.controller";
import { LogsService } from "./logs/logs.service";
import { LogsController } from "./logs/logs.controller";
import { MealsService } from "./meals/meals.service";
import { MealsController } from "./meals/meals.controller";
import { AuthService } from "./auth/auth.service";
import { AuthController } from "./auth/auth.controller";
import { AuthGuard } from "./auth/auth.guard";

@Module({
  controllers: [
    UsersController,
    FoodsController,
    ProductsController,
    LogsController,
    MealsController,
    AuthController,
  ],
  providers: [
    PrismaService,
    UsersService,
    ProductsService,
    LogsService,
    MealsService,
    AuthService,
    AuthGuard,
  ],
})
export class AppModule {}
