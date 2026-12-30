import express from "express";
import { errorHandler, notFoundHandler } from "./middleware/error";
import { productionRecordsRouter } from "./routes/productionRecords";
import { dashboardRouter } from "./routes/dashboard";

export function createApp() {
  const app = express();
  app.use(express.json());

  // Health check simples (não consulta o banco).
  app.get("/health", (_req, res) => {
    res.json({ status: "ok", service: "production-dashboard-api", timestamp: new Date().toISOString() });
  });

  app.use("/production-records", productionRecordsRouter);
  app.use("/dashboard", dashboardRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
