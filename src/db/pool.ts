import mysql from "mysql2/promise";
import { env } from "../config/env";

// Pool único da aplicacao. Todas as consultas usam placeholders (?),
// nunca concatenacao de valores vindos do cliente no SQL.
export const pool = mysql.createPool({
  host: env.db.host,
  port: env.db.port,
  user: env.db.user,
  password: env.db.password,
  database: env.db.database,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  decimalNumbers: true,
});
