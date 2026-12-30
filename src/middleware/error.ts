import type { NextFunction, Request, Response } from "express";
import { AppError } from "../errors/AppError";

export function notFoundHandler(_req: Request, res: Response): void {
  res.status(404).json({
    error: { code: "NOT_FOUND", message: "Rota não encontrada." },
  });
}

// Formato único de erro da API: { error: { code, message } }
export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof AppError) {
    res.status(err.status).json({ error: { code: err.code, message: err.message } });
    return;
  }
  if (err instanceof SyntaxError) {
    res.status(400).json({
      error: { code: "VALIDATION_ERROR", message: "JSON inválido no corpo da requisição." },
    });
    return;
  }
  // Erros inesperados (ex.: banco indisponivel) não expoem detalhes internos.
  console.error(err);
  res.status(500).json({
    error: { code: "INTERNAL_ERROR", message: "Erro interno do servidor." },
  });
}
