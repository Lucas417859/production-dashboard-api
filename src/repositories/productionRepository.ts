import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { pool } from "../db/pool";
import type { ProductionInput, Shift } from "../domain/production";
import { indicatorsFor } from "../domain/production";

export interface ProductionRecord extends ProductionInput {
  id: number;
  goodQuantity: number; attainmentPercent: number;
  efficiencyPercent: number; scrapRatePercent: number;
  createdAt: string; updatedAt: string;
}

interface ProductionRow extends RowDataPacket {
  id: number; production_date: Date | string; shift: Shift;
  line_name: string; product_name: string;
  target_quantity: number; produced_quantity: number; scrap_quantity: number;
  created_at: Date; updated_at: Date;
}

const COLUMNS =
  "id, production_date, shift, line_name, product_name, target_quantity, " +
  "produced_quantity, scrap_quantity, created_at, updated_at";

function formatDate(value: Date | string): string {
  if (typeof value === "string") return value.slice(0, 10);
  const d = new Date(value);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function toRecord(row: ProductionRow): ProductionRecord {
  const base: ProductionInput = {
    productionDate: formatDate(row.production_date),
    shift: row.shift, lineName: row.line_name, productName: row.product_name,
    targetQuantity: row.target_quantity,
    producedQuantity: row.produced_quantity,
    scrapQuantity: row.scrap_quantity,
  };
  return {
    id: row.id, ...base, ...indicatorsFor(base),
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
  };
}

export async function insertRecord(input: ProductionInput): Promise<ProductionRecord> {
  const [result] = await pool.execute<ResultSetHeader>(
    `INSERT INTO production_records
       (production_date, shift, line_name, product_name,
        target_quantity, produced_quantity, scrap_quantity)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [input.productionDate, input.shift, input.lineName, input.productName,
     input.targetQuantity, input.producedQuantity, input.scrapQuantity],
  );
  const record = await findRecordById(result.insertId);
  if (!record) throw new Error("Registro recém-criado não encontrado.");
  return record;
}

export interface ProductionFilters {
  from?: string; to?: string; line?: string; shift?: Shift;
}

function buildWhere(filters: ProductionFilters) {
  const where: string[] = [];
  const values: (string | number)[] = [];
  if (filters.from) { where.push("production_date >= ?"); values.push(filters.from); }
  if (filters.to) { where.push("production_date <= ?"); values.push(filters.to); }
  if (filters.line) { where.push("line_name = ?"); values.push(filters.line); }
  if (filters.shift) { where.push("shift = ?"); values.push(filters.shift); }
  return { where, values };
}

export async function listRecords(
  filters: ProductionFilters,
): Promise<ProductionRecord[]> {
  const { where, values } = buildWhere(filters);
  const sql =
    `SELECT ${COLUMNS} FROM production_records` +
    (where.length ? ` WHERE ${where.join(" AND ")}` : "") +
    " ORDER BY production_date DESC, line_name, shift";
  const [rows] = await pool.execute<ProductionRow[]>(sql, values);
  return rows.map(toRecord);
}

export async function findRecordById(id: number): Promise<ProductionRecord | null> {
  const [rows] = await pool.execute<ProductionRow[]>(
    `SELECT ${COLUMNS} FROM production_records WHERE id = ?`, [id],
  );
  return rows[0] ? toRecord(rows[0]) : null;
}

interface TotalsRow extends RowDataPacket {
  label: string | null; records: number;
  target_quantity: number; produced_quantity: number; scrap_quantity: number;
}

async function groupedTotals(
  groupColumn: "line_name" | "shift" | null, filters: ProductionFilters,
): Promise<TotalsRow[]> {
  const { where, values } = buildWhere(filters);
  const selectLabel = groupColumn ? `${groupColumn} AS label` : "NULL AS label";
  const groupBy = groupColumn ? ` GROUP BY ${groupColumn} ORDER BY ${groupColumn}` : "";
  const sql =
    `SELECT ${selectLabel}, COUNT(*) AS records,
       COALESCE(SUM(target_quantity), 0) AS target_quantity,
       COALESCE(SUM(produced_quantity), 0) AS produced_quantity,
       COALESCE(SUM(scrap_quantity), 0) AS scrap_quantity
     FROM production_records` +
    (where.length ? ` WHERE ${where.join(" AND ")}` : "") +
    groupBy;
  const [rows] = await pool.execute<TotalsRow[]>(sql, values);
  return rows;
}

export function summaryTotals(filters: ProductionFilters) {
  return groupedTotals(null, filters);
}

export function totalsByLine(filters: ProductionFilters) {
  return groupedTotals("line_name", filters);
}

export function totalsByShift(filters: ProductionFilters) {
  return groupedTotals("shift", filters);
}
