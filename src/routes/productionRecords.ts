import { Router } from "express";
import { SHIFTS } from "../domain/production";
import { asyncHandler } from "../middleware/asyncHandler";
import * as service from "../services/productionService";
import { parseId, queryEnum, queryString } from "../validation/helpers";

export const productionRecordsRouter = Router();

productionRecordsRouter.post("/", asyncHandler(async (req, res) => {
  res.status(201).json(await service.createRecord(req.body));
}));

productionRecordsRouter.get("/", asyncHandler(async (req, res) => {
  res.json(await service.listRecords({
    from: queryString(req.query.from),
    to: queryString(req.query.to),
    line: queryString(req.query.line),
    shift: queryEnum(req.query.shift, "shift", SHIFTS),
  }));
}));

productionRecordsRouter.get("/:id", asyncHandler(async (req, res) => {
  res.json(await service.getRecord(parseId(req.params.id)));
}));
