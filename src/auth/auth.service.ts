import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import * as bcrypt from "bcryptjs";
import * as jwt from "jsonwebtoken";

@Injectable()
export class AuthService {
  constructor(private prisma: PrismaService) {}

  private getJwtSecret() {
    return process.env.JWT_SECRET || "fitness-secret";
  }

  async register(data: any) {
    const existing = await this.prisma.user.findUnique({
      where: { email: data.email },
    });
    if (existing) {
      throw new ConflictException("An account with this email already exists");
    }

    const hashedPassword = await bcrypt.hash(data.password, 10);
    const user = await this.prisma.user.create({
      data: {
        email: data.email,
        name: data.name,
        password: hashedPassword,
        progressGoal: data.progressGoal || "BOTH",
        weightKg: data.weightKg ?? 70,
        heightCm: data.heightCm ?? 170,
        age: data.age ?? 30,
        gender: data.gender ?? "unspecified",
        autoCalculate: data.autoCalculate ?? true,
        customCalorieGoal: data.customCalorieGoal,
        customProteinGoal: data.customProteinGoal,
      },
    });
    return this.stripPassword(user);
  }

  async validateUser(email: string, password: string) {
    const user = (await this.prisma.user.findUnique({
      where: { email },
    })) as any;
    if (!user || !user.password) return null;
    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return null;
    return this.stripPassword(user);
  }

  async login(email: string, password: string) {
    const user = (await this.prisma.user.findUnique({
      where: { email },
    })) as any;
    if (!user || !user.password)
      throw new UnauthorizedException("Invalid credentials");
    const valid = await bcrypt.compare(password, user.password);
    if (!valid) throw new UnauthorizedException("Invalid credentials");
    const payload = { sub: user.id, email: user.email };
    return {
      accessToken: jwt.sign(
        payload,
        this.getJwtSecret() as string,
        {
          expiresIn: process.env.JWT_EXPIRY || "1d",
        } as jwt.SignOptions,
      ),
      user: this.stripPassword(user),
    };
  }

  verifyToken(token: string) {
    try {
      return jwt.verify(token, this.getJwtSecret());
    } catch (error) {
      throw new UnauthorizedException("Invalid token");
    }
  }

  async getUserById(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new UnauthorizedException("User not found");
    return this.stripPassword(user);
  }

  private stripPassword(user: any) {
    const { password, ...safeUser } = user;
    return safeUser;
  }
}
