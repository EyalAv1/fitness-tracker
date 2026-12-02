import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from "@nestjs/common";
import { AuthGuard } from "../auth/auth.guard";
import { WeightsService } from "./weights.service";

@Controller("weights")
@UseGuards(AuthGuard)
export class WeightsController {
  constructor(private readonly weightsService: WeightsService) {}

  @Get()
  list(@Req() request: any, @Query("days") days?: string) {
    return this.weightsService.list(request.user.id, Number(days) || 120);
  }

  @Get("insights")
  insights(@Req() request: any) {
    return this.weightsService.getInsights(request.user.id);
  }

  @Post()
  upsert(@Req() request: any, @Body() body: any) {
    return this.weightsService.upsert(request.user.id, body);
  }

  @Delete(":id")
  remove(@Req() request: any, @Param("id") id: string) {
    return this.weightsService.remove(request.user.id, id);
  }
}
