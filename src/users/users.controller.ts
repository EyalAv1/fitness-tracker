import { Body, Controller, Get, Put, Req, UseGuards } from "@nestjs/common";
import { UsersService } from "./users.service";
import { AuthGuard } from "../auth/auth.guard";

@Controller("users")
@UseGuards(AuthGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get("me")
  getMe(@Req() request: any) {
    return request.user;
  }

  @Put("me")
  updateMe(@Req() request: any, @Body() body: any) {
    return this.usersService.updateUser(request.user.id, body);
  }
}
