import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from "@nestjs/common";
import { MealsService } from "./meals.service";
import { AuthGuard } from "../auth/auth.guard";

@Controller("meals")
@UseGuards(AuthGuard)
export class MealsController {
  constructor(private readonly mealsService: MealsService) {}

  @Post()
  createMeal(@Req() request: any, @Body() body: any) {
    return this.mealsService.createMeal(request.user.id, body);
  }

  @Patch(":id")
  updateMeal(@Req() request: any, @Param("id") id: string, @Body() body: any) {
    return this.mealsService.updateMeal(request.user.id, id, body);
  }

  @Delete(":id")
  deleteMeal(@Req() request: any, @Param("id") id: string) {
    return this.mealsService.deleteMeal(request.user.id, id);
  }

  @Get()
  getMeals(@Req() request: any) {
    return this.mealsService.getMealsByUser(request.user.id);
  }

  @Get(":id")
  getMeal(@Req() request: any, @Param("id") id: string) {
    return this.mealsService.getMealById(request.user.id, id);
  }
}
