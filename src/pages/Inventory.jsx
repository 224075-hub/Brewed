
import { useState } from "react";
import { CONFIG } from "../game/config.js";
import { kgInStock } from "../game/gameLogic.js";
import "./BrewedPages.css";

const money = (value) => Number(value).toFixed(2);
const round2 = (value) => Math.round(value * 100) / 100;

export default function Inventory({
  state,
  setState,
  batches,
  setBatches,
}) {
  const [beanType, setBeanType] = useState("Arabica");
  const [kg, setKg] = useState("");
  const [cost, setCost] = useState(
    CONFIG.BEAN_COST_PER_KG.Arabica
  );
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const totalCost = round2(Number(kg) * Number(cost));
  const totalStock = CONFIG.BEAN_TYPES.reduce(
    (sum, type) => sum + kgInStock(batches, type),
    0
  );

  function resetForm() {
    setBeanType("Arabica");
    setKg("");
    setCost(CONFIG.BEAN_COST_PER_KG.Arabica);
    setEditingId(null);
    setError("");
  }

  function handleBeanChange(e) {
    const type = e.target.value;
    setBeanType(type);
    setCost(CONFIG.BEAN_COST_PER_KG[type]);
  }

  function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSuccess("");

    const quantity = Number(kg);
    const costPerKg = Number(cost);

    if (!CONFIG.BEAN_TYPES.includes(beanType)) {
      setError("Please select a valid bean type.");
      return;
    }

    if (!Number.isFinite(quantity) || quantity <= 0) {
      setError("Quantity must be greater than 0.");
      return;
    }

    if (
      cost === "" ||
      !Number.isFinite(costPerKg) ||
      costPerKg < 0 ||
      !Number.isFinite(totalCost)
    ) {
      setError("Please enter a valid cost.");
      return;
    }

    // UPDATE
    if (editingId !== null) {
      const oldBatch = batches.find(
        (batch) => batch.id === editingId
      );

      if (!oldBatch) {
        setError("Batch not found.");
        return;
      }

      const oldCost = round2(
        Number(oldBatch.kg) * Number(oldBatch.cost_per_kg)
      );

      const difference = round2(totalCost - oldCost);

      if (difference > state.cash) {
        setError("Insufficient cash to update this batch.");
        return;
      }

      setBatches((previous) =>
        previous.map((batch) =>
          batch.id === editingId
            ? {
                ...batch,
                kg: quantity,
                cost_per_kg: costPerKg,
              }
            : batch
        )
      );

      setState((previous) => ({
        ...previous,
        cash: round2(previous.cash - difference),
      }));

      resetForm();
      setSuccess("Bean batch updated successfully.");
      return;
    }

    // CREATE
    if (totalCost > state.cash) {
      setError("Insufficient cash to purchase this stock.");
      return;
    }

    const newBatch = {
      id: crypto.randomUUID(),
      bean_type: beanType,
      kg: quantity,
      cost_per_kg: costPerKg,
      created_at: new Date().toISOString(),
    };

    setBatches((previous) => [...previous, newBatch]);

    setState((previous) => ({
      ...previous,
      cash: round2(previous.cash - totalCost),
    }));

    resetForm();
    setSuccess("Coffee beans purchased successfully.");
  }

  function handleEdit(batch) {
    setEditingId(batch.id);
    setBeanType(batch.bean_type);
    setKg(batch.kg);
    setCost(batch.cost_per_kg);
    setError("");
    setSuccess("");
  }

  // DELETE
  function handleDelete(batch) {
    const confirmed = window.confirm(
      `Remove ${batch.kg} kg of ${batch.bean_type}?\nDeleted stock will not be refunded.`
    );

    if (!confirmed) return;

    setBatches((previous) =>
      previous.filter((item) => item.id !== batch.id)
    );

    if (editingId === batch.id) resetForm();

    setError("");
    setSuccess("Bean batch deleted successfully.");
  }

  return (
    <main className="brewed-page">
      <header className="brewed-heading">
        <span className="brewed-eyebrow">
          STOCK MANAGEMENT
        </span>
        <h1>Coffee Bean Inventory</h1>
        <p>Manage your coffee supplies and stock purchases.</p>
      </header>

      <section className="brewed-stats">
        <div className="brewed-card">
          <span>Available Cash</span>
          <h2>RM {money(state.cash)}</h2>
        </div>

        <div className="brewed-card">
          <span>Total Stock</span>
          <h2>{totalStock.toFixed(2)} kg</h2>
        </div>

        <div className="brewed-card">
          <span>Potential Production</span>
          <h2>
            {Math.floor(totalStock * CONFIG.CUPS_PER_KG)} cups
          </h2>
        </div>
      </section>

      <section className="brewed-stats">
        {CONFIG.BEAN_TYPES.map((type) => (
          <div className="brewed-card" key={type}>
            <span>{type}</span>
            <h2>{kgInStock(batches, type)} kg</h2>
            <small>
              Default price: RM {CONFIG.BEAN_COST_PER_KG[type]}/kg
            </small>
          </div>
        ))}
      </section>

      <section className="brewed-panel">
        <h2>
          {editingId !== null
            ? "Edit Bean Batch"
            : "Purchase Coffee Beans"}
        </h2>

        <form onSubmit={handleSubmit}>
          <div className="brewed-form-grid">
            <label>
              Bean Type
              <select
                value={beanType}
                onChange={handleBeanChange}
                disabled={editingId !== null}
              >
                {CONFIG.BEAN_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Quantity (kg)
              <input
                type="number"
                step="0.001"
                min="0.001"
                placeholder="Enter quantity"
                value={kg}
                onChange={(e) => setKg(e.target.value)}
                required
              />
            </label>

            <label>
              Cost per kg (RM)
              <input
                type="number"
                step="0.01"
                min="0"
                value={cost}
                onChange={(e) => setCost(e.target.value)}
                required
              />
            </label>
          </div>

          <div className="brewed-total">
            <span>Total Batch Value</span>
            <strong>RM {money(totalCost)}</strong>
          </div>

          {error && (
            <p className="brewed-error" role="alert">
              {error}
            </p>
          )}

          {success && (
            <p className="brewed-success" role="status">
              {success}
            </p>
          )}

          <div className="brewed-actions">
            <button className="brewed-primary" type="submit">
              {editingId !== null
                ? "Save Changes"
                : "Purchase Stock"}
            </button>

            {editingId !== null && (
              <button
                type="button"
                className="brewed-secondary"
                onClick={resetForm}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="brewed-panel">
        <h2>Stock Inventory</h2>
        <p>View and manage your existing bean batches.</p>

        <div className="brewed-table-wrap">
          <table className="brewed-table">
            <thead>
              <tr>
                <th>Bean Type</th>
                <th>Quantity</th>
                <th>Cost / kg</th>
                <th>Stock Value</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {batches.length === 0 ? (
                <tr>
                  <td colSpan="5" className="brewed-empty">
                    No stock available. Purchase coffee beans
                    to get started.
                  </td>
                </tr>
              ) : (
                batches.map((batch) => (
                  <tr key={batch.id}>
                    <td>{batch.bean_type}</td>
                    <td>{batch.kg} kg</td>
                    <td>RM {money(batch.cost_per_kg)}</td>
                    <td>
                      RM {money(batch.kg * batch.cost_per_kg)}
                    </td>
                    <td>
                      <div className="brewed-actions">
                        <button
                          className="brewed-edit"
                          onClick={() => handleEdit(batch)}
                        >
                          Edit
                        </button>

                        <button
                          className="brewed-delete"
                          onClick={() => handleDelete(batch)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
