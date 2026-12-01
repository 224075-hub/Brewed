// Calls the Python API (POST /predict). Falls back to a simple formula if it fails.
// Until Nia's API is ready, leave VITE_API_URL empty and the fallback is used.

import { CONFIG } from "./config.js";
import { fallbackDemand } from "./gameLogic.js";

const API_URL = import.meta.env.VITE_API_URL; // e.g. http://localhost:8000

// token = Supabase access token: (await supabase.auth.getSession()).data.session.access_token
// Returns { cups, source } where source is "model" or "fallback".
export async function getDemand(netPrice, beanType, token) {
  if (!API_URL) {
    return { cups: fallbackDemand(netPrice, beanType), source: "fallback" };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CONFIG.API_TIMEOUT_MS);

  try {
    const res = await fetch(`${API_URL}/predict`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ netPrice, beanType }),
      signal: controller.signal,
    });

    if (!res.ok) throw new Error(`API returned ${res.status}`);

    const data = await res.json();
    const cups = Number(data.predictedCups);
    if (!Number.isFinite(cups)) throw new Error("Bad predictedCups in reply");

    return { cups: Math.max(0, Math.round(cups)), source: "model" };
  } catch (err) {
    console.warn("Demand API failed, using fallback:", err.message);
    return { cups: fallbackDemand(netPrice, beanType), source: "fallback" };
  } finally {
    clearTimeout(timer);
  }
}
