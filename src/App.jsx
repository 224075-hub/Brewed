// Temporary test Dashboard: uses fake batches held in React state.
// Later: load game_state and bean_batches from Supabase, and save the results back.
import { useState } from "react";
import { CONFIG } from "./game/config.js";
import { nextDay, getNetPrice, initialGameState, kgInStock } from "./game/gameLogic.js";
import { getDemand } from "./game/demandApi.js";
import Inventory from "./pages/Inventory.jsx";
import History from "./pages/History.jsx";
import "./pages/BrewedPages.css";


const fakeBatches = [
  { id: 1, bean_type: "Arabica", kg: 4, cost_per_kg: 35, created_at: "2026-12-01" },
  { id: 2, bean_type: "House Blend", kg: 6, cost_per_kg: 25, created_at: "2026-12-01" },
  { id: 3, bean_type: "Robusta", kg: 10, cost_per_kg: 18, created_at: "2026-12-01" },
];

export default function App() {
  const [state, setState] = useState(initialGameState());
  const [batches, setBatches] = useState(fakeBatches);
  const [page, setPage] = useState("dashboard");
  const [history, setHistory] = useState([]);


  const [price, setPrice] = useState(4.5);
  const [voucherOn, setVoucherOn] = useState(false);
  const [voucherPct, setVoucherPct] = useState(0.2);
  const [beanType, setBeanType] = useState("Arabica");

  const [result, setResult] = useState(null);
  const [errors, setErrors] = useState([]);
  const [loading, setLoading] = useState(false);

  async function handleNextDay() {
    setLoading(true);
    const decision = { price, voucherOn, voucherPct, beanType };
    const netPrice = getNetPrice(price, voucherOn, voucherPct);

    // token is null for now; later pass the Supabase access token
    const { cups, source } = await getDemand(netPrice, beanType, null);
    const out = nextDay(state, decision, cups, batches);
    setLoading(false);

    if (!out.ok) {
      setErrors(out.errors);
      return;
    }
    setErrors([]);
    setState(out.newState);

    // Apply the batch changes locally (later: update/delete rows in Supabase)
    setBatches((prev) =>
      prev
        .filter((b) => !out.batchChanges.deleted.includes(b.id))
        .map((b) => {
          const u = out.batchChanges.updated.find((x) => x.id === b.id);
          return u ? { ...b, kg: u.kg } : b;
        })
    );
    setResult({ ...out.result, source });
    setHistory((previous) => [...previous, out.log]);
  }

  return (
  <>
    <nav className="brewed-nav">
      <button
        className={page === "dashboard" ? "active" : ""}
        onClick={() => setPage("dashboard")}
        disabled={loading}
      >
        Dashboard
      </button>

      <button
        className={page === "inventory" ? "active" : ""}
        onClick={() => setPage("inventory")}
        disabled={loading}
      >
        Inventory
      </button>

      <button
        className={page === "history" ? "active" : ""}
        onClick={() => setPage("history")}
        disabled={loading}
      >
        History
      </button>
    </nav>

    {page === "inventory" && (
      <Inventory
        state={state}
        setState={setState}
        batches={batches}
        setBatches={setBatches}
      />
    )}

    {page === "history" && (
      <History history={history} />
    )}

    {page === "dashboard" && (
      <div style={{
        maxWidth: 520,
        margin: "2rem auto",
        fontFamily: "sans-serif"
      }}>
      <h1>Brewed: Dashboard (test)</h1>
      <p>
        <b>Day:</b> {state.day} &nbsp; <b>Cash:</b> RM {state.cash.toFixed(2)}
      </p>

      <h3>Stock</h3>
      <ul>
        {CONFIG.BEAN_TYPES.map((t) => (
          <li key={t}>
            {t}: {kgInStock(batches, t)} kg
          </li>
        ))}
      </ul>

      <h3>Today's decisions</h3>
      <label>
        Price (RM {CONFIG.PRICE_MIN} to {CONFIG.PRICE_MAX}):{" "}
        <input
          type="number"
          step="0.1"
          value={price}
          onChange={(e) => setPrice(Number(e.target.value))}
        />
      </label>
      <br />
      <label>
        <input
          type="checkbox"
          checked={voucherOn}
          onChange={(e) => setVoucherOn(e.target.checked)}
        />{" "}
        Voucher on
      </label>
      {voucherOn && (
        <label>
          {" "}
          % off:{" "}
          <input
            type="number"
            min={CONFIG.VOUCHER_MIN * 100}
            max={CONFIG.VOUCHER_MAX * 100}
            value={Math.round(voucherPct * 100)}
            onChange={(e) => setVoucherPct(Number(e.target.value) / 100)}
          />
        </label>
      )}
      <br />
      <label>
        Bean type:{" "}
        <select value={beanType} onChange={(e) => setBeanType(e.target.value)}>
          {CONFIG.BEAN_TYPES.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </label>
      <br />
      <br />
      <button onClick={handleNextDay} disabled={loading}>
        {loading ? "Working..." : "Next Day"}
      </button>

      {errors.length > 0 && (
        <ul style={{ color: "red" }}>
          {errors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}

      {result && (
        <div style={{ border: "1px solid #ccc", padding: "1rem", marginTop: "1rem" }}>
          <h3>Yesterday's result</h3>
          <p>Net price: RM {result.netPrice.toFixed(2)}</p>
          <p>
            Demand: {result.demand} cups ({result.source === "model" ? "AI model" : "fallback formula"})
          </p>
          <p>Sold: {result.sold} cups (lost: {result.lostSales})</p>
          <p>Revenue: RM {result.revenue.toFixed(2)}</p>
          <p>Bean cost: RM {result.beanCost.toFixed(2)}</p>
          <p>Other costs: RM {result.otherCost.toFixed(2)}</p>
          <p>
            <b>Profit: RM {result.profit.toFixed(2)}</b>
          </p>
          {result.notes.map((n) => (
            <p key={n} style={{ color: "darkorange" }}>{n}</p>
          ))}
        </div>
      )}
         </div>
    )}
  </>
  );
}