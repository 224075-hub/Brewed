// Pure game rules: no React, no Supabase, no fetch.
// Every function takes plain data and returns plain data, so it can be tested by hand.

import { CONFIG } from "./config.js";

const round2 = (n) => Math.round(n * 100) / 100; // money
const round3 = (n) => Math.round(n * 1000) / 1000; // kilograms

// ---------- Validation ----------

// decision = { price, voucherOn, voucherPct, beanType }
// voucherPct is a fraction, e.g. 0.2 for 20%.
// Returns a list of error messages (empty list = valid).
export function validateDecision(decision) {
  const errors = [];
  const { price, voucherOn, voucherPct, beanType } = decision;

  if (typeof price !== "number" || Number.isNaN(price)) {
    errors.push("Price must be a number.");
  } else if (price < CONFIG.PRICE_MIN || price > CONFIG.PRICE_MAX) {
    errors.push(
      `Price must be between RM ${CONFIG.PRICE_MIN.toFixed(2)} and RM ${CONFIG.PRICE_MAX.toFixed(2)}.`
    );
  }

  if (voucherOn) {
    if (
      typeof voucherPct !== "number" ||
      voucherPct < CONFIG.VOUCHER_MIN ||
      voucherPct > CONFIG.VOUCHER_MAX
    ) {
      errors.push(
        `Voucher must be between ${CONFIG.VOUCHER_MIN * 100}% and ${CONFIG.VOUCHER_MAX * 100}%.`
      );
    }
  }

  if (!CONFIG.BEAN_TYPES.includes(beanType)) {
    errors.push(`Bean type must be one of: ${CONFIG.BEAN_TYPES.join(", ")}.`);
  }

  return errors;
}

// ---------- Price ----------

export function getNetPrice(price, voucherOn, voucherPct) {
  const net = voucherOn ? price * (1 - voucherPct) : price;
  return round2(net);
}

// ---------- Stock ----------

// batches = rows from bean_batches: { id, bean_type, kg, cost_per_kg, created_at }
export function kgInStock(batches, beanType) {
  const total = batches
    .filter((b) => b.bean_type === beanType)
    .reduce((sum, b) => sum + Number(b.kg), 0);
  return round3(total);
}

export function maxCupsFromStock(batches, beanType) {
  return Math.floor(kgInStock(batches, beanType) * CONFIG.CUPS_PER_KG);
}

// Uses beans oldest batch first.
// Returns:
//   updated   - batches whose kg went down but are not empty: [{ id, kg }]
//   deleted   - ids of batches that are now empty
//   beanCost  - real cost of the beans used, from each batch's own cost_per_kg
//   kgUsed
export function useBeans(batches, beanType, kgNeeded) {
  const sorted = batches
    .filter((b) => b.bean_type === beanType)
    .sort((a, b) => new Date(a.created_at) - new Date(b.created_at));

  let remaining = kgNeeded;
  let beanCost = 0;
  const updated = [];
  const deleted = [];

  for (const batch of sorted) {
    if (remaining <= 0) break;
    const batchKg = Number(batch.kg);
    const take = Math.min(batchKg, remaining);

    beanCost += take * Number(batch.cost_per_kg);
    remaining = round3(remaining - take);

    const left = round3(batchKg - take);
    if (left <= 0) deleted.push(batch.id);
    else updated.push({ id: batch.id, kg: left });
  }

  return {
    updated,
    deleted,
    beanCost: round2(beanCost),
    kgUsed: round3(kgNeeded - Math.max(remaining, 0)),
  };
}

// ---------- Fallback demand ----------

// Used only when the Python API fails, so the game does not crash.
// Very simple straight line: about 550 cups at RM 3.50, fewer as price rises.
// Placeholder numbers; replace them with a line fitted to the dataset if there is time.
const FALLBACK_BEAN_FACTOR = {
  Arabica: 1.05,
  "House Blend": 1.0,
  Robusta: 0.95,
};

export function fallbackDemand(netPrice, beanType) {
  const base = 900 - 100 * netPrice;
  const factor = FALLBACK_BEAN_FACTOR[beanType] ?? 1;
  return Math.max(0, Math.round(base * factor));
}

// ---------- Next Day ----------

// state    = { cash, day }
// decision = { price, voucherOn, voucherPct, beanType }
// demand   = predicted cups (from the API or the fallback)
// batches  = the player's bean_batches rows
//
// Returns everything the Dashboard needs to save:
//   newState     -> update game_state
//   log          -> insert into daily_log
//   batchChanges -> update / delete bean_batches
//   result       -> show on the result card
export function nextDay(state, decision, demand, batches) {
  const errors = validateDecision(decision);
  if (errors.length > 0) {
    return { ok: false, errors };
  }

  const { price, voucherOn, voucherPct, beanType } = decision;
  const pct = voucherOn ? voucherPct : 0;

  const netPrice = getNetPrice(price, voucherOn, pct);
  const cleanDemand = Math.max(0, Math.round(Number(demand) || 0));
  const maxCups = maxCupsFromStock(batches, beanType);
  const sold = Math.min(cleanDemand, maxCups);

  const { updated, deleted, beanCost } = useBeans(
    batches,
    beanType,
    sold / CONFIG.CUPS_PER_KG
  );

  const revenue = round2(sold * netPrice);
  const otherCost = round2(sold * CONFIG.OTHER_COST_PER_CUP);
  const profit = round2(revenue - beanCost - otherCost);

  // Beans were paid for when the batch was bought, so only other costs leave cash now.
  const newCash = round2(state.cash + revenue - otherCost);
  const newDay = state.day + 1;

  const notes = [];
  if (maxCups === 0) notes.push(`No ${beanType} beans in stock. Buy some on the Inventory page.`);
  else if (sold < cleanDemand) notes.push(`Ran out of beans: ${cleanDemand - sold} cups of demand were lost.`);
  if (cleanDemand === 0) notes.push("No customers wanted coffee at this price.");
  if (newCash < 0) notes.push("Cash is below zero.");

  return {
    ok: true,
    newState: { cash: newCash, day: newDay },
    log: {
      day: state.day,
      price,
      voucher_pct: pct,
      bean_type: beanType,
      demand: cleanDemand,
      sold,
      revenue,
      profit,
    },
    batchChanges: { updated, deleted },
    result: {
      netPrice,
      demand: cleanDemand,
      sold,
      lostSales: cleanDemand - sold,
      revenue,
      beanCost,
      otherCost,
      profit,
      notes,
    },
  };
}

// Starting row for game_state on first login.
export function initialGameState() {
  return { cash: CONFIG.STARTING_CASH, day: CONFIG.STARTING_DAY };
}
