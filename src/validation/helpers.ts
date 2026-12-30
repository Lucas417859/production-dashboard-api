import { badRequest } from "../errors/AppError";

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function requireBody(value: unknown): Record<string, unknown> {
  if (!isRecord(value)) throw badRequest("O corpo da requisição deve ser um objeto JSON.");
  return value;
}

export function reqString(body: Record<string, unknown>, field: string, max = 255): string {
  const value = body[field];
  if (typeof value !== "string" || value.trim() === "") {
    throw badRequest(`O campo "${field}" é obrigatório e deve ser um texto não vazio.`);
  }
  const trimmed = value.trim();
  if (trimmed.length > max) throw badRequest(`O campo "${field}" deve ter no máximo ${max} caracteres.`);
  return trimmed;
}

export function optString(
  body: Record<string, unknown>, field: string, max = 1000,
): string | null {
  const value = body[field];
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string") throw badRequest(`O campo "${field}" deve ser um texto.`);
  const trimmed = value.trim();
  if (trimmed.length > max) throw badRequest(`O campo "${field}" deve ter no máximo ${max} caracteres.`);
  return trimmed === "" ? null : trimmed;
}

export function reqInt(
  body: Record<string, unknown>, field: string,
  options: { min?: number; max?: number } = {},
): number {
  const value = body[field];
  if (typeof value !== "number" || !Number.isInteger(value)) {
    throw badRequest(`O campo "${field}" é obrigatório e deve ser um número inteiro.`);
  }
  if (options.min !== undefined && value < options.min) {
    throw badRequest(`O campo "${field}" deve ser maior ou igual a ${options.min}.`);
  }
  if (options.max !== undefined && value > options.max) {
    throw badRequest(`O campo "${field}" deve ser menor ou igual a ${options.max}.`);
  }
  return value;
}

export function optInt(
  body: Record<string, unknown>, field: string, fallback: number,
  options: { min?: number; max?: number } = {},
): number {
  if (body[field] === undefined || body[field] === null) return fallback;
  return reqInt(body, field, options);
}

export function reqNumber(
  body: Record<string, unknown>, field: string,
  options: { min?: number; exclusiveMin?: boolean } = {},
): number {
  const value = body[field];
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw badRequest(`O campo "${field}" é obrigatório e deve ser um número.`);
  }
  if (options.min !== undefined) {
    const invalid = options.exclusiveMin ? value <= options.min : value < options.min;
    if (invalid) throw badRequest(`O campo "${field}" esta fora do intervalo permitido.`);
  }
  return value;
}

export function reqEnum<T extends string>(
  body: Record<string, unknown>, field: string, allowed: readonly T[],
): T {
  const value = body[field];
  if (typeof value !== "string" || !(allowed as readonly string[]).includes(value)) {
    throw badRequest(`O campo "${field}" deve ser um destes valores: ${allowed.join(", ")}.`);
  }
  return value as T;
}

export function optEnum<T extends string>(
  body: Record<string, unknown>, field: string, allowed: readonly T[], fallback: T,
): T {
  if (body[field] === undefined || body[field] === null) return fallback;
  return reqEnum(body, field, allowed);
}

export function parseId(raw: string, label = "id"): number {
  const value = Number(raw);
  if (!Number.isInteger(value) || value <= 0) {
    throw badRequest(`O parametro "${label}" deve ser um inteiro positivo.`);
  }
  return value;
}

export function queryString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() !== "" ? value.trim() : undefined;
}

export function queryEnum<T extends string>(
  value: unknown, field: string, allowed: readonly T[],
): T | undefined {
  const raw = queryString(value);
  if (raw === undefined) return undefined;
  if (!(allowed as readonly string[]).includes(raw)) {
    throw badRequest(`O filtro "${field}" deve ser um destes valores: ${allowed.join(", ")}.`);
  }
  return raw as T;
}
