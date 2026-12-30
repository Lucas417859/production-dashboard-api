import "dotenv/config";

function intFromEnv(name: string, fallback: number): number {
  const raw = process.env[name];
  if (raw === undefined || raw === "") return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error(`Variável de ambiente ${name} deve ser um inteiro positivo.`);
  }
  return value;
}

export const env = {
  port: intFromEnv("PORT", 3005),
  db: {
    host: process.env.DB_HOST ?? "127.0.0.1",
    port: intFromEnv("DB_PORT", 33065),
    user: process.env.DB_USER ?? "app_user",
    password: process.env.DB_PASSWORD ?? "app_password",
    database: process.env.DB_NAME ?? "production_dashboard",
  },
};
