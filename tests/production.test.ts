import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  aggregate, indicatorsFor, validateProductionInput,
} from "../src/domain/production";
import { AppError } from "../src/errors/AppError";

const base = {
  productionDate: "2026-01-10", shift: "MORNING",
  lineName: "Linha 1 (ficticio)", productName: "Produto de exemplo",
  targetQuantity: 1000, producedQuantity: 980, scrapQuantity: 20,
};

describe("indicatorsFor", () => {
  it("calcula pecas boas, atingimento, eficiencia e refugo", () => {
    const indicators = indicatorsFor(base);
    assert.equal(indicators.goodQuantity, 960);
    assert.equal(indicators.attainmentPercent, 98);
    assert.equal(indicators.efficiencyPercent, 96);
    assert.equal(indicators.scrapRatePercent, 2.04);
  });
  it("produzir acima da meta passa de 100% de atingimento", () => {
    const indicators = indicatorsFor({
      targetQuantity: 100, producedQuantity: 110, scrapQuantity: 10,
    });
    assert.equal(indicators.attainmentPercent, 110);
    assert.equal(indicators.efficiencyPercent, 100);
  });
  it("sem producao, taxa de refugo e zero (sem divisao por zero)", () => {
    const indicators = indicatorsFor({
      targetQuantity: 100, producedQuantity: 0, scrapQuantity: 0,
    });
    assert.equal(indicators.scrapRatePercent, 0);
    assert.equal(indicators.efficiencyPercent, 0);
  });
});

describe("aggregate (ponderado)", () => {
  it("soma quantidades antes de calcular percentuais", () => {
    const totals = aggregate([
      { targetQuantity: 1000, producedQuantity: 1000, scrapQuantity: 0 },
      { targetQuantity: 100, producedQuantity: 50, scrapQuantity: 25 },
    ]);
    assert.equal(totals.records, 2);
    assert.equal(totals.goodQuantity, 1025);
    // Ponderado: 1025/1100 = 93.18 (media simples de 100 e 25 seria 62.5).
    assert.equal(totals.efficiencyPercent, 93.18);
    assert.equal(totals.scrapRatePercent, 2.38);
  });
  it("periodo sem registros retorna zeros", () => {
    const totals = aggregate([]);
    assert.equal(totals.records, 0);
    assert.equal(totals.efficiencyPercent, 0);
  });
});

describe("validacao do registro", () => {
  it("aceita registro valido e refugo omitido assume zero", () => {
    const { scrapQuantity: _ignored, ...withoutScrap } = base;
    assert.equal(validateProductionInput(withoutScrap).scrapQuantity, 0);
  });
  it("recusa refugo maior que o produzido", () => {
    assert.throws(
      () => validateProductionInput({ ...base, producedQuantity: 10, scrapQuantity: 11 }),
      AppError,
    );
  });
  it("recusa meta zero, quantidades negativas e fracionarias", () => {
    assert.throws(() => validateProductionInput({ ...base, targetQuantity: 0 }), AppError);
    assert.throws(() => validateProductionInput({ ...base, scrapQuantity: -1 }), AppError);
    assert.throws(
      () => validateProductionInput({ ...base, producedQuantity: 10.5 }), AppError,
    );
  });
  it("recusa turno e data invalidos", () => {
    assert.throws(() => validateProductionInput({ ...base, shift: "MADRUGADA" }), AppError);
    assert.throws(
      () => validateProductionInput({ ...base, productionDate: "10/01/2026" }), AppError,
    );
    assert.throws(
      () => validateProductionInput({ ...base, productionDate: "2026-02-30" }), AppError,
    );
  });
});
