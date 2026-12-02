import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { LogsService } from "../logs/logs.service";
import { UsersService } from "../users/users.service";

const KCAL_PER_KG = 7700;
const WINDOW_DAYS = 28;
const MIN_LOGGED_DAYS = 10;
const MIN_WEIGH_IN_SPAN_DAYS = 10;

function isoDate(date: Date) {
  return date.toISOString().slice(0, 10);
}

function daysBetween(a: string, b: string) {
  return Math.round(
    (new Date(`${b}T12:00:00Z`).getTime() - new Date(`${a}T12:00:00Z`).getTime()) /
      86_400_000,
  );
}

@Injectable()
export class WeightsService {
  constructor(
    private prisma: PrismaService,
    private logsService: LogsService,
    private usersService: UsersService,
  ) {}

  list(userId: string, days = 120) {
    const from = new Date();
    from.setUTCDate(from.getUTCDate() - days);
    return this.prisma.weightEntry.findMany({
      where: { userId, date: { gte: isoDate(from) } },
      orderBy: { date: "asc" },
    });
  }

  async upsert(userId: string, body: any) {
    const date = String(body?.date || isoDate(new Date()));
    const weightKg = Number(body?.weightKg);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      throw new BadRequestException("date must be YYYY-MM-DD");
    }
    if (!Number.isFinite(weightKg) || weightKg < 25 || weightKg > 400) {
      throw new BadRequestException("weightKg must be between 25 and 400");
    }

    const entry = await this.prisma.weightEntry.upsert({
      where: { userId_date: { userId, date } },
      create: { userId, date, weightKg },
      update: { weightKg },
    });

    // Keep the profile weight (used for protein goals) in sync with the
    // most recent weigh-in.
    const latest = await this.prisma.weightEntry.findFirst({
      where: { userId },
      orderBy: { date: "desc" },
    });
    if (latest) {
      await this.prisma.user.update({
        where: { id: userId },
        data: { weightKg: latest.weightKg },
      });
    }

    await this.getInsights(userId);
    return entry;
  }

  async remove(userId: string, id: string) {
    const entry = await this.prisma.weightEntry.findUnique({ where: { id } });
    if (!entry || entry.userId !== userId) {
      throw new NotFoundException("Weight entry not found");
    }
    await this.prisma.weightEntry.delete({ where: { id } });
    await this.getInsights(userId);
    return { success: true };
  }

  /**
   * Estimates the user's real maintenance calories from the last 4 weeks:
   * average logged intake minus the energy implied by the weight trend.
   * Stores the result on the user so daily goals can use it.
   */
  async getInsights(userId: string) {
    const user = await this.usersService.getUserById(userId);
    const today = new Date();
    const start = new Date(today);
    start.setUTCDate(start.getUTCDate() - (WINDOW_DAYS - 1));
    const from = isoDate(start);
    const to = isoDate(today);

    const progress = await this.logsService.getProgressSummary(userId, from, to);
    const loggedDays = progress.days.filter((day) => day.caloriesEaten > 0);
    const averageIntake = loggedDays.length
      ? loggedDays.reduce((sum, day) => sum + day.caloriesEaten, 0) /
        loggedDays.length
      : 0;

    const weighIns = await this.prisma.weightEntry.findMany({
      where: { userId, date: { gte: from, lte: to } },
      orderBy: { date: "asc" },
    });

    // Least-squares slope of weight over time (kg per day).
    let slopeKgPerDay = 0;
    let spanDays = 0;
    if (weighIns.length >= 2) {
      spanDays = daysBetween(weighIns[0].date, weighIns[weighIns.length - 1].date);
      const xs = weighIns.map((w) => daysBetween(weighIns[0].date, w.date));
      const ys = weighIns.map((w) => w.weightKg);
      const n = xs.length;
      const meanX = xs.reduce((a, b) => a + b, 0) / n;
      const meanY = ys.reduce((a, b) => a + b, 0) / n;
      const num = xs.reduce((sum, x, i) => sum + (x - meanX) * (ys[i] - meanY), 0);
      const den = xs.reduce((sum, x) => sum + (x - meanX) ** 2, 0);
      slopeKgPerDay = den > 0 ? num / den : 0;
    }

    const ready =
      loggedDays.length >= MIN_LOGGED_DAYS &&
      weighIns.length >= 2 &&
      spanDays >= MIN_WEIGH_IN_SPAN_DAYS;

    let adaptiveTdee: number | null = null;
    if (ready) {
      const estimate = averageIntake - slopeKgPerDay * KCAL_PER_KG;
      adaptiveTdee = Math.round(Math.min(5000, Math.max(1200, estimate)));
    }

    if ((user.adaptiveTdee ?? null) !== adaptiveTdee) {
      await this.prisma.user.update({
        where: { id: userId },
        data: { adaptiveTdee },
      });
    }

    return {
      ready,
      adaptiveGoals: user.adaptiveGoals,
      adaptiveTdee,
      formulaTdee: this.usersService.formulaTdee(user, false),
      averageIntake: Math.round(averageIntake),
      weightChangeKgPerWeek: Math.round(slopeKgPerDay * 7 * 100) / 100,
      loggedDays: loggedDays.length,
      weighIns: weighIns.length,
      weighInSpanDays: spanDays,
      requirements: {
        loggedDays: MIN_LOGGED_DAYS,
        weighInSpanDays: MIN_WEIGH_IN_SPAN_DAYS,
        windowDays: WINDOW_DAYS,
      },
    };
  }
}
