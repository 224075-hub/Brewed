// All game assumptions in one place (plan section 5).
// These are placeholders until the team confirms them.
// List every value here in the report.

export const CONFIG = {
  CUPS_PER_KG: 50,

  // Default cost per kg, used to prefill the Inventory form.
  // The real cost of each batch is stored in bean_batches.cost_per_kg.
  BEAN_COST_PER_KG: {
    Arabica: 35,
    "House Blend": 25,
    Robusta: 18,
  },

  OTHER_COST_PER_CUP: 1.8, // milk, cup, labour, rent
  STARTING_CASH: 1000,
  STARTING_DAY: 1,

  PRICE_MIN: 2.1,
  PRICE_MAX: 7.3,

  VOUCHER_MIN: 0.1, // 10%
  VOUCHER_MAX: 0.4, // 40%

  // Must match the API contract and the database check constraint.
  BEAN_TYPES: ["Arabica", "House Blend", "Robusta"],

  // Python API
  API_TIMEOUT_MS: 8000,
};
