import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from "@nestjs/common";
import { LogsService } from "./logs.service";
import { AuthGuard } from "../auth/auth.guard";

@Controller("logs")
@UseGuards(AuthGuard)
export class LogsController {
  constructor(private readonly logsService: LogsService) {}

  @Get("dashboard")
  getDashboard(@Req() request: any, @Query("date") date: string) {
    return this.logsService.getDailyDashboard(request.user.id, date);
  }

  @Get("progress")
  getProgress(
    @Req() request: any,
    @Query("startDate") startDate: string,
    @Query("endDate") endDate: string,
  ) {
    return this.logsService.getProgressSummary(
      request.user.id,
      startDate,
      endDate,
    );
  }

  @Get("recent-foods")
  getRecentFoods(@Req() request: any, @Query("limit") limit?: string) {
    return this.logsService.getRecentFoods(request.user.id, Number(limit) || 12);
  }

  @Post("copy")
  copyEntries(@Req() request: any, @Body() body: any) {
    return this.logsService.copyEntries(request.user.id, body);
  }

  @Post("toggle-workout")
  toggleWorkout(@Req() request: any, @Body() body: any) {
    return this.logsService.toggleWorkoutDay(
      request.user.id,
      body.date,
      body.isWorkoutDay,
    );
  }

  @Post("add-entry")
  addEntry(@Req() request: any, @Body() body: any) {
    return this.logsService.addFoodToLog(request.user.id, body);
  }

  @Patch("entry/:entryId")
  updateEntry(
    @Req() request: any,
    @Param("entryId") entryId: string,
    @Body() body: any,
  ) {
    return this.logsService.updateLogEntry(request.user.id, entryId, body);
  }

  @Delete("entry/:entryId")
  deleteEntry(@Req() request: any, @Param("entryId") entryId: string) {
    return this.logsService.deleteLogEntry(request.user.id, entryId);
  }
}
