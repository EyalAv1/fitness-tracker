import { Controller, Get } from "@nestjs/common";

/** Public liveness check used by the hosting platform. */
@Controller("health")
export class HealthController {
  @Get()
  check() {
    return { ok: true };
  }
}
