import {
  aggregate, validateProductionDate, validateProductionInput,
} from "../domain/production";
import { conflict, notFound } from "../errors/AppError";
import * as repo from "../repositories/productionRepository";

function isDuplicateEntry(err: unknown): boolean {
  return typeof err === "object" && err !== null &&
    (err as { code?: string }).code === "ER_DUP_ENTRY";
}

export async function createRecord(body: unknown) {
  const input = validateProductionInput(body);
  try {
    return await repo.insertRecord(input);
  } catch (err) {
    if (isDuplicateEntry(err)) {
      throw conflict(
        "Já existe registro para essa data, turno, linha e produto.",
      );
    }
    throw err;
  }
}

export interface ProductionQuery {
  from?: string; to?: string; line?: string;
  shift?: repo.ProductionFilters["shift"];
}

function toFilters(query: ProductionQuery): repo.ProductionFilters {
  return {
    from: query.from ? validateProductionDate(query.from, "from") : undefined,
    to: query.to ? validateProductionDate(query.to, "to") : undefined,
    line: query.line,
    shift: query.shift,
  };
}

export function listRecords(query: ProductionQuery) {
  return repo.listRecords(toFilters(query));
}

export async function getRecord(id: number) {
  const record = await repo.findRecordById(id);
  if (!record) throw notFound(`Registro de produção ${id} não encontrado.`);
  return record;
}

function totalsToAggregate(rows: Awaited<ReturnType<typeof repo.summaryTotals>>) {
  // aggregate() soma as quantidades e so entao calcula os percentuais.
  // Como o SQL já somou por grupo, passamos uma "linha" com os totais e
  // corrigimos a contagem de registros.
  return rows.map((row) => {
    const totals = aggregate([{
      targetQuantity: Number(row.target_quantity),
      producedQuantity: Number(row.produced_quantity),
      scrapQuantity: Number(row.scrap_quantity),
    }]);
    return { label: row.label, ...totals, records: Number(row.records) };
  });
}

export async function summary(query: ProductionQuery) {
  const rows = await repo.summaryTotals(toFilters(query));
  const [result] = totalsToAggregate(rows);
  const { label: _label, ...totals } = result;
  return totals;
}

export async function byLine(query: ProductionQuery) {
  const rows = await repo.totalsByLine(toFilters(query));
  return totalsToAggregate(rows).map(({ label, ...totals }) => ({
    lineName: label, ...totals,
  }));
}

export async function byShift(query: ProductionQuery) {
  const rows = await repo.totalsByShift(toFilters(query));
  return totalsToAggregate(rows).map(({ label, ...totals }) => ({
    shift: label, ...totals,
  }));
}
