import { Body, Controller, Get, Post, UseGuards } from "@nestjs/common";
import { AuthGuard } from "../auth/auth.guard";
import { AiService } from "./ai.service";

@Controller("ai")
@UseGuards(AuthGuard)
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Get("status")
  status() {
    return this.aiService.status();
  }

  @Post("parse-meal")
  parseMeal(@Body() body: any) {
    return this.aiService.parseMeal(body);
  }
}
