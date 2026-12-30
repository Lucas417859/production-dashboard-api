import { badRequest } from "../errors/AppError";
import {
  optInt, reqEnum, reqInt, reqString, requireBody,
} from "../validation/helpers";

export const SHIFTS = ["MORNING", "AFTERNOON", "NIGHT"] as const;
export type Shift = (typeof SHIFTS)[number];

export interface ProductionInput {
  productionDate: string; shift: Shift;
  lineName: string; productName: string;
  targetQuantity: number; producedQuantity: number; scrapQuantity: number;
}

export interface Indicators {
  goodQuantity: number;
  attainmentPercent: number; // produzido / meta
  efficiencyPercent: number; // peças boas / meta
  scrapRatePercent: number;  // refugo / produzido
}

export function validateProductionDate(value: unknown, field = "productionDate"): string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw badRequest(`O campo "${field}" deve ser uma data no formato YYYY-MM-DD.`);
  }
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    throw badRequest(`O campo "${field}" não é uma data valida.`);
  }
  return value;
}

export function validateProductionInput(body: unknown): ProductionInput {
  const data = requireBody(body);
  const input: ProductionInput = {
    productionDate: validateProductionDate(data.productionDate),
    shift: reqEnum(data, "shift", SHIFTS),
    lineName: reqString(data, "lineName", 120),
    productName: reqString(data, "productName", 160),
    targetQuantity: reqInt(data, "targetQuantity", { min: 1 }),
    producedQuantity: reqInt(data, "producedQuantity", { min: 0 }),
    scrapQuantity: optInt(data, "scrapQuantity", 0, { min: 0 }),
  };
  assertConsistent(input);
  return input;
}

export function assertConsistent(input: {
  targetQuantity: number; producedQuantity: number; scrapQuantity: number;
}): void {
  if (input.targetQuantity <= 0) {
    throw badRequest('O campo "targetQuantity" deve ser maior que zero.');
  }
  if (input.producedQuantity < 0 || input.scrapQuantity < 0) {
    throw badRequest("Produzido e refugo não podem ser negativos.");
  }
  if (input.scrapQuantity > input.producedQuantity) {
    throw badRequest(
      `Refugo (${input.scrapQuantity}) não pode ser maior que o produzido ` +
      `(${input.producedQuantity}).`,
    );
  }
}

function percent(numerator: number, denominator: number): number {
  if (denominator === 0) return 0;
  return Math.round((numerator / denominator) * 10000) / 100;
}

export function indicatorsFor(input: {
  targetQuantity: number; producedQuantity: number; scrapQuantity: number;
}): Indicators {
  const goodQuantity = input.producedQuantity - input.scrapQuantity;
  return {
    goodQuantity,
    attainmentPercent: percent(input.producedQuantity, input.targetQuantity),
    efficiencyPercent: percent(goodQuantity, input.targetQuantity),
    scrapRatePercent: percent(input.scrapQuantity, input.producedQuantity),
  };
}

export interface ProductionTotals {
  records: number;
  targetQuantity: number; producedQuantity: number;
  scrapQuantity: number; goodQuantity: number;
  attainmentPercent: number; efficiencyPercent: number; scrapRatePercent: number;
}

/**
 * Agrega somando as quantidades antes de calcular os percentuais
 * (indicador ponderado, não media simples de percentuais).
 */
export function aggregate(
  rows: { targetQuantity: number; producedQuantity: number; scrapQuantity: number }[],
): ProductionTotals {
  const target = rows.reduce((sum, r) => sum + r.targetQuantity, 0);
  const produced = rows.reduce((sum, r) => sum + r.producedQuantity, 0);
  const scrap = rows.reduce((sum, r) => sum + r.scrapQuantity, 0);
  const indicators = indicatorsFor({
    targetQuantity: target, producedQuantity: produced, scrapQuantity: scrap,
  });
  return {
    records: rows.length,
    targetQuantity: target, producedQuantity: produced, scrapQuantity: scrap,
    ...indicators,
  };
}
