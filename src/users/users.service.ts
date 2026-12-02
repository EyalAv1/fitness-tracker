import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async createUser(data: any) {
    return this.prisma.user.create({ data });
  }

  async getUserById(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException("User not found");
    return user;
  }

  async getUserByEmail(email: string) {
    return this.prisma.user.findUnique({ where: { email } });
  }

  async updateUser(userId: string, data: any) {
    const update = { ...data };
    // Server-managed fields can't be set from the profile form.
    delete update.id;
    delete update.email;
    delete update.password;
    delete update.adaptiveTdee;
    if (update.workoutDays !== undefined) {
      const days = Array.isArray(update.workoutDays) ? update.workoutDays : [];
      update.workoutDays = Array.from(
        new Set(
          days
            .map((day: unknown) => Number(day))
            .filter((day: number) => Number.isInteger(day) && day >= 0 && day <= 6),
        ),
      ).sort();
    }
    return this.prisma.user.update({ where: { id: userId }, data: update });
  }

  /** Mifflin-St Jeor maintenance estimate (sedentary x1.2, +350 on workout days). */
  formulaTdee(user: any, isWorkoutDay: boolean) {
    // For anyone not MALE/FEMALE, use the midpoint of the two sex constants
    // (+5 / -161) instead of silently treating them as female.
    let bmr = 10 * user.weightKg + 6.25 * user.heightCm - 5 * user.age;
    const gender = String(user.gender || "").toUpperCase();
    if (gender === "MALE") bmr += 5;
    else if (gender === "FEMALE") bmr -= 161;
    else bmr -= 78;
    let tdee = bmr * 1.2;
    if (isWorkoutDay) tdee += 350;
    return Math.round(tdee);
  }

  async getUserDashboardSettings(userId: string, isWorkoutDay: boolean) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new Error("User not found");
    return this.goalsForUser(user, isWorkoutDay);
  }

  /** Daily goals for an already-loaded user (no DB access). */
  goalsForUser(user: any, isWorkoutDay: boolean) {
    if (!user.autoCalculate)
      return {
        calorieGoal: user.customCalorieGoal,
        proteinGoal: user.customProteinGoal,
        source: "custom" as const,
      };

    // Adaptive: the measured burn already averages training and rest days,
    // so workout days get a smaller bump on top of it.
    const useAdaptive = user.adaptiveGoals && !!user.adaptiveTdee;
    const tdee = useAdaptive
      ? Math.round((user.adaptiveTdee as number) + (isWorkoutDay ? 200 : 0))
      : this.formulaTdee(user, isWorkoutDay);

    let calorieGoal = tdee;
    let proteinGoal = Math.round(user.weightKg * 2);

    if (user.progressGoal === "GAIN_MUSCLE") {
      calorieGoal += 300;
      proteinGoal = Math.round(user.weightKg * 2.2);
    } else if (user.progressGoal === "GET_IN_SHAPE") {
      calorieGoal -= 400;
      proteinGoal = Math.round(user.weightKg * 2.0);
    } else if (user.progressGoal === "BOTH") {
      proteinGoal = Math.round(user.weightKg * 2.2);
    }
    return {
      calorieGoal,
      proteinGoal,
      source: useAdaptive ? ("adaptive" as const) : ("formula" as const),
    };
  }
}
