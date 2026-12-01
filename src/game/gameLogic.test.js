// Run with: node --test src/game/gameLogic.test.js
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  validateDecision,
  getNetPrice,
  kgInStock,
  useBeans,
  fallbackDemand,
  nextDay,
  initialGameState,
} from "./gameLogic.js";

const batches = [
  { id: 2, bean_type: "Arabica", kg: 5, cost_per_kg: 36, created_at: "2026-12-02" },
  { id: 1, bean_type: "Arabica", kg: 4, cost_per_kg: 35, created_at: "2026-12-01" },
  { id: 3, bean_type: "Robusta", kg: 10, cost_per_kg: 18, created_at: "2026-12-01" },
];

const decision = { price: 5, voucherOn: true, voucherPct: 0.2, beanType: "Arabica" };

test("net price with and without voucher", () => {
  assert.equal(getNetPrice(5, true, 0.2), 4);
  assert.equal(getNetPrice(5, false, 0.2), 5);
});

test("validation catches bad input", () => {
  assert.equal(validateDecision(decision).length, 0);
  assert.equal(validateDecision({ ...decision, price: 9 }).length, 1);
  assert.equal(validateDecision({ ...decision, voucherPct: 0.5 }).length, 1);
  assert.equal(validateDecision({ ...decision, voucherOn: false, voucherPct: 0.9 }).length, 0);
  assert.equal(validateDecision({ ...decision, beanType: "Liberica" }).length, 1);
});

test("stock totals per bean type", () => {
  assert.equal(kgInStock(batches, "Arabica"), 9);
  assert.equal(kgInStock(batches, "House Blend"), 0);
});

test("beans used oldest batch first", () => {
  const r = useBeans(batches, "Arabica", 6);
  assert.deepEqual(r.deleted, [1]); // oldest batch (4 kg) emptied first
  assert.deepEqual(r.updated, [{ id: 2, kg: 3 }]);
  assert.equal(r.beanCost, 4 * 35 + 2 * 36); // 212
});

test("normal day", () => {
  const out = nextDay({ cash: 1000, day: 1 }, decision, 300, batches);
  assert.equal(out.ok, true);
  assert.equal(out.result.sold, 300); // 9 kg = 450 cups max, so demand is met
  assert.equal(out.result.revenue, 1200); // 300 * 4.00
  assert.equal(out.result.beanCost, 212); // 300 cups = 6 kg: 4 kg @ RM35 + 2 kg @ RM36
  assert.equal(out.result.profit, 1200 - 212 - 540); // 448
  assert.equal(out.newState.day, 2);
  assert.equal(out.newState.cash, 1000 + 1200 - 540); // other cost 300 * 1.80
});

test("stock limit caps sales", () => {
  const out = nextDay({ cash: 1000, day: 1 }, decision, 600, batches);
  assert.equal(out.result.sold, 450);
  assert.equal(out.result.lostSales, 150);
  assert.deepEqual(out.batchChanges.deleted.sort(), [1, 2]);
});

test("no stock", () => {
  const out = nextDay({ cash: 1000, day: 1 }, { ...decision, beanType: "House Blend" }, 500, batches);
  assert.equal(out.result.sold, 0);
  assert.equal(out.newState.cash, 1000);
  assert.ok(out.result.notes[0].includes("No House Blend"));
});

test("zero or bad demand", () => {
  assert.equal(nextDay({ cash: 1000, day: 1 }, decision, 0, batches).result.sold, 0);
  assert.equal(nextDay({ cash: 1000, day: 1 }, decision, -50, batches).result.demand, 0);
  assert.equal(nextDay({ cash: 1000, day: 1 }, decision, NaN, batches).result.demand, 0);
});

test("invalid decision is rejected", () => {
  const out = nextDay({ cash: 1000, day: 1 }, { ...decision, price: 1 }, 300, batches);
  assert.equal(out.ok, false);
});

test("fallback demand is sensible", () => {
  assert.equal(fallbackDemand(3.5, "House Blend"), 550);
  assert.ok(fallbackDemand(7.3, "Robusta") > 0);
  assert.ok(fallbackDemand(2.0, "Arabica") > fallbackDemand(6.0, "Arabica"));
});

test("initial state", () => {
  assert.deepEqual(initialGameState(), { cash: 1000, day: 1 });
});
