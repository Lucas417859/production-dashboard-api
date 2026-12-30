import type { NextFunction, Request, RequestHandler, Response } from "express";

// Encaminha rejeicoes de handlers async para o middleware de erro.
export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<void>,
): RequestHandler {
  return (req, res, next) => {
    fn(req, res, next).catch(next);
  };
}
