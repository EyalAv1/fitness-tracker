/**
 * Import the Israeli Ministry of Health "Tzameret" (צמרת) nutrition database
 * into the Ingredient table.
 *
 * 1. Download the CSV from data.gov.il (search "צמרת" / "nutritional values").
 * 2. Run:  npx ts-node scripts/import-tzameret.ts path/to/tzameret.csv
 *
 * Values in Tzameret are per 100 g. Rows are upserted by English name (or the
 * Hebrew name when there is no English one); existing rows keep their values
 * and only get a Hebrew name if they don't have one yet.
 *
 * Column names differ between dataset versions. Defaults below match the
 * common export; override them with environment variables if needed:
 *   TZ_COL_HE=shmmitzrach TZ_COL_EN=english_name TZ_COL_KCAL=food_energy TZ_COL_PROTEIN=protein
 */
import { readFileSync } from "fs";
import { PrismaClient } from "@prisma/client";

const columns = {
  hebrew: process.env.TZ_COL_HE || "shmmitzrach",
  english: process.env.TZ_COL_EN || "english_name",
  kcal: process.env.TZ_COL_KCAL || "food_energy",
  protein: process.env.TZ_COL_PROTEIN || "protein",
};

/** Minimal RFC 4180 CSV parser (quoted fields, escaped quotes, CRLF). */
function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (inQuotes) {
      if (char === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        field += char;
      }
    } else if (char === '"') {
      inQuotes = true;
    } else if (char === ",") {
      row.push(field);
      field = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += char;
    }
  }
  if (field || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((cell) => cell.trim() !== ""));
}

async function main() {
  const file = process.argv[2];
  if (!file) {
    console.error("Usage: npx ts-node scripts/import-tzameret.ts <file.csv>");
    process.exit(1);
  }

  const text = readFileSync(file, "utf8").replace(/^﻿/, "");
  const [header, ...rows] = parseCsv(text);
  const index = (name: string) =>
    header.findIndex((h) => h.trim().toLowerCase() === name.toLowerCase());
  const col = {
    hebrew: index(columns.hebrew),
    english: index(columns.english),
    kcal: index(columns.kcal),
    protein: index(columns.protein),
  };
  if (col.hebrew < 0 || col.kcal < 0 || col.protein < 0) {
    console.error("Missing required columns. Header was:", header.join(", "));
    console.error("Set TZ_COL_HE / TZ_COL_KCAL / TZ_COL_PROTEIN to match.");
    process.exit(1);
  }

  const prisma = new PrismaClient();
  let created = 0;
  let updated = 0;
  let skipped = 0;

  for (const row of rows) {
    const nameHe = (row[col.hebrew] || "").trim();
    const nameEn = col.english >= 0 ? (row[col.english] || "").trim() : "";
    const kcal = Number(row[col.kcal]);
    const protein = Number(row[col.protein]);
    const name = nameEn || nameHe;
    if (!name || !Number.isFinite(kcal) || !Number.isFinite(protein)) {
      skipped++;
      continue;
    }

    const existing = await prisma.ingredient.findUnique({ where: { name } });
    if (existing) {
      if (!existing.nameHe && nameHe) {
        await prisma.ingredient.update({
          where: { id: existing.id },
          data: { nameHe },
        });
        updated++;
      }
      continue;
    }

    await prisma.ingredient.create({
      data: {
        name,
        nameHe: nameHe || null,
        caloriesPer100g: kcal,
        proteinPer100g: protein,
        isCustom: false,
      },
    });
    created++;
  }

  console.log(`Tzameret import: ${created} created, ${updated} updated, ${skipped} skipped`);
  await prisma.$disconnect();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
