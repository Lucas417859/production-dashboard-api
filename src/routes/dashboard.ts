import { Router } from "express";
import { SHIFTS } from "../domain/production";
import { asyncHandler } from "../middleware/asyncHandler";
import * as service from "../services/productionService";
import { queryEnum, queryString } from "../validation/helpers";
import type { Request } from "express";

export const dashboardRouter = Router();

function queryFrom(req: Request) {
  return {
    from: queryString(req.query.from),
    to: queryString(req.query.to),
    line: queryString(req.query.line),
    shift: queryEnum(req.query.shift, "shift", SHIFTS),
  };
}

dashboardRouter.get("/summary", asyncHandler(async (req, res) => {
  res.json(await service.summary(queryFrom(req)));
}));

dashboardRouter.get("/by-line", asyncHandler(async (req, res) => {
  res.json(await service.byLine(queryFrom(req)));
}));

dashboardRouter.get("/by-shift", asyncHandler(async (req, res) => {
  res.json(await service.byShift(queryFrom(req)));
}));
