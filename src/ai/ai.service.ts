import {
  BadGatewayException,
  BadRequestException,
  Injectable,
  ServiceUnavailableException,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

type ParsedFood = {
  name: string;
  nameHe?: string;
  grams: number;
  caloriesPer100g: number;
  proteinPer100g: number;
};

const SYSTEM_PROMPT = `You turn a description or photo of food into a food log.
List each distinct food or drink as a separate item with:
- name: short English name of the food (no amounts)
- nameHe: the Hebrew name when the user wrote in Hebrew, otherwise omit
- grams: your best estimate of the eaten amount in grams (ml for drinks)
- caloriesPer100g and proteinPer100g: typical values per 100 g for that food as prepared
Use the user's stated amounts when given (convert cups, spoons, slices, units to grams).
When the photo or text is ambiguous, pick the most typical portion. Do not invent foods that aren't there.
Always answer by calling the report_foods tool.`;

const TOOL = {
  name: "report_foods",
  description: "Report the foods identified in the meal.",
  input_schema: {
    type: "object",
    properties: {
      items: {
        type: "array",
        items: {
          type: "object",
          properties: {
            name: { type: "string" },
            nameHe: { type: "string" },
            grams: { type: "number" },
            caloriesPer100g: { type: "number" },
            proteinPer100g: { type: "number" },
          },
          required: ["name", "grams", "caloriesPer100g", "proteinPer100g"],
        },
      },
    },
    required: ["items"],
  },
};

@Injectable()
export class AiService {
  constructor(private prisma: PrismaService) {}

  private get apiKey() {
    return process.env.ANTHROPIC_API_KEY || "";
  }

  status() {
    return { enabled: !!this.apiKey };
  }

  async parseMeal(body: any) {
    if (!this.apiKey) {
      throw new ServiceUnavailableException(
        "AI logging is not set up. Add ANTHROPIC_API_KEY to the server environment.",
      );
    }

    const text = String(body?.text || "").trim().slice(0, 2000);
    const image = String(body?.image || "");
    if (!text && !image) {
      throw new BadRequestException("Describe the meal or attach a photo");
    }

    const content: any[] = [];
    if (image) {
      const match = image.match(/^data:(image\/(?:jpeg|png|webp|gif));base64,(.+)$/);
      if (!match) throw new BadRequestException("Unsupported image format");
      if (match[2].length > 6_000_000) {
        throw new BadRequestException("Photo is too large");
      }
      content.push({
        type: "image",
        source: { type: "base64", media_type: match[1], data: match[2] },
      });
    }
    content.push({
      type: "text",
      text: text || "Log the food in this photo.",
    });

    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": this.apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: process.env.ANTHROPIC_MODEL || "claude-haiku-5-5",
        max_tokens: 1024,
        system: SYSTEM_PROMPT,
        tools: [TOOL],
        tool_choice: { type: "tool", name: TOOL.name },
        messages: [{ role: "user", content }],
      }),
    });

    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      console.error("AI parse failed", response.status, detail.slice(0, 500));
      throw new BadGatewayException("The AI service couldn't read this meal. Try again.");
    }

    const data: any = await response.json();
    const toolUse = (data?.content || []).find((block: any) => block.type === "tool_use");
    const rawItems: any[] = toolUse?.input?.items || [];

    const items: ParsedFood[] = rawItems
      .map((item) => ({
        name: String(item?.name || "").trim(),
        nameHe: item?.nameHe ? String(item.nameHe).trim() : undefined,
        grams: Math.max(0, Math.round(Number(item?.grams) || 0)),
        caloriesPer100g: Math.max(0, Number(item?.caloriesPer100g) || 0),
        proteinPer100g: Math.max(0, Number(item?.proteinPer100g) || 0),
      }))
      .filter((item) => item.name && item.grams > 0)
      .slice(0, 20);

    // Prefer foods already in the database so logs stay consistent.
    const withMatches = await Promise.all(
      items.map(async (item) => {
        const match = await this.prisma.ingredient.findFirst({
          where: {
            OR: [
              { name: { equals: item.name, mode: "insensitive" } },
              ...(item.nameHe ? [{ nameHe: item.nameHe }] : []),
            ],
          },
        });
        return {
          ...item,
          match: match
            ? {
                id: match.id,
                name: match.name,
                nameHe: match.nameHe,
                caloriesPer100g: match.caloriesPer100g,
                proteinPer100g: match.proteinPer100g,
              }
            : null,
        };
      }),
    );

    return { items: withMatches };
  }
}
