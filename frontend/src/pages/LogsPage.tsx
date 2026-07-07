import { useEffect, useState } from "react";
import { logsApi, productsApi } from "../api";

export default function LogsPage() {
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [entries, setEntries] = useState<any[]>([]);
  const [productInput, setProductInput] = useState("");
  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const [grams, setGrams] = useState(100);
  const [isWorkoutDay, setIsWorkoutDay] = useState(false);
  const [search, setSearch] = useState("");
  const [products, setProducts] = useState<any[]>([]);
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [editingGrams, setEditingGrams] = useState(0);
  const [editingProductInput, setEditingProductInput] = useState("");
  const [editingProduct, setEditingProduct] = useState<any>(null);
  const [message, setMessage] = useState("");

  const loadDashboard = async () => {
    const dashboard = await logsApi.getDashboard(date);
    setEntries(dashboard.entries || []);
    setIsWorkoutDay(dashboard.isWorkoutDay);
  };

  useEffect(() => {
    loadDashboard();
  }, [date]);

  const addEntry = async (event: React.FormEvent) => {
    event.preventDefault();
    setMessage("");
    try {
      const payload: any = { date, grams };
      if (selectedProduct) {
        payload.productId = selectedProduct.id;
      } else if (productInput) {
        if (/^\d+$/.test(productInput)) {
          payload.barcode = productInput;
        } else {
          payload.name = productInput;
        }
      }
      await logsApi.addEntry(payload);
      setProductInput("");
      setSelectedProduct(null);
      setGrams(100);
      await loadDashboard();
      setMessage("Entry added");
    } catch (err: any) {
      setMessage(err.message || "Unable to add entry");
    }
  };

  const toggleWorkout = async () => {
    setMessage("");
    await logsApi.toggleWorkout({ date, isWorkoutDay: !isWorkoutDay });
    await loadDashboard();
  };

  const startEditing = (entry: any) => {
    setEditingEntryId(entry.id);
    setEditingGrams(entry.grams);
    setEditingProduct(entry.product);
    setEditingProductInput(entry.product.barcode || entry.product.name);
    setMessage("");
  };

  const cancelEditing = () => {
    setEditingEntryId(null);
    setEditingProduct(null);
    setEditingProductInput("");
    setEditingGrams(0);
  };

  const saveEdit = async () => {
    if (!editingEntryId) return;
    setMessage("");
    try {
      const payload: any = { grams: editingGrams };
      if (editingProduct) {
        payload.productId = editingProduct.id;
      } else if (editingProductInput) {
        if (/^\d+$/.test(editingProductInput)) {
          payload.barcode = editingProductInput;
        } else {
          payload.name = editingProductInput;
        }
      }
      await logsApi.updateEntry(editingEntryId, payload);
      cancelEditing();
      await loadDashboard();
      setMessage("Entry updated");
    } catch (err: any) {
      setMessage(err.message || "Unable to update entry");
    }
  };

  const deleteEntry = async (entryId: string) => {
    setMessage("");
    try {
      await logsApi.deleteEntry(entryId);
      await loadDashboard();
      setMessage("Entry deleted");
    } catch (err: any) {
      setMessage(err.message || "Unable to delete entry");
    }
  };

  const searchProducts = async (event: React.FormEvent) => {
    event.preventDefault();
    const results = await productsApi.listProducts(search);
    setProducts(results || []);
  };

  return (
    <div className="page-shell">
      <div className="page-header">
        <div>
          <h1>Log food</h1>
          <p>Add products to today&apos;s food log and mark workout days.</p>
        </div>
      </div>

      <section className="card">
        <label>
          Select date
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </label>
        <button
          className="button button-secondary"
          onClick={toggleWorkout}
          type="button"
        >
          Mark as {isWorkoutDay ? "rest day" : "workout day"}
        </button>
      </section>

      <section className="card">
        <h2>Add log entry</h2>
        <form className="grid-col-3" onSubmit={addEntry}>
          <label>
            Product barcode or name
            <input
              value={productInput}
              onChange={(e) => {
                setProductInput(e.target.value);
                setSelectedProduct(null);
              }}
              placeholder="Scan or paste barcode, or type a product name"
              required
            />
          </label>
          <label>
            Grams
            <input
              type="number"
              value={grams}
              onChange={(e) => setGrams(Number(e.target.value))}
              required
            />
          </label>
          <button className="button">Add entry</button>
        </form>
        {selectedProduct ? (
          <div className="form-note">
            Selected product: {selectedProduct.name} (
            {selectedProduct.barcode || "no barcode"})
          </div>
        ) : null}
        {message ? <div className="form-note">{message}</div> : null}
      </section>

      {editingEntryId ? (
        <section className="card">
          <h2>Edit log entry</h2>
          <div className="grid-col-3">
            <label>
              Product barcode or name
              <input
                value={editingProductInput}
                onChange={(e) => {
                  setEditingProductInput(e.target.value);
                  setEditingProduct(null);
                }}
                placeholder="Scan or paste barcode, or type a product name"
              />
            </label>
            <label>
              Grams
              <input
                type="number"
                value={editingGrams}
                onChange={(e) => setEditingGrams(Number(e.target.value))}
              />
            </label>
            <div className="button-group">
              <button className="button" type="button" onClick={saveEdit}>
                Save
              </button>
              <button
                className="button button-secondary"
                type="button"
                onClick={cancelEditing}
              >
                Cancel
              </button>
            </div>
          </div>
        </section>
      ) : null}

      <section className="card">
        <h2>Find a product</h2>
        <form className="grid-col-2" onSubmit={searchProducts}>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Product name"
          />
          <button className="button button-secondary" type="submit">
            Search
          </button>
        </form>
        <div className="table-wrapper">
          <table className="table-list">
            <thead>
              <tr>
                <th>Name</th>
                <th>Barcode</th>
                <th>Calories</th>
                <th>Protein</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => (
                <tr key={product.id}>
                  <td>{product.name}</td>
                  <td>{product.barcode || "-"}</td>
                  <td>{product.caloriesPer100g}</td>
                  <td>{product.proteinPer100g}</td>
                  <td>
                    <button
                      className="button button-secondary"
                      type="button"
                      onClick={() => {
                        setSelectedProduct(product);
                        setProductInput(product.barcode || product.name);
                      }}
                    >
                      Select
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card">
        <h2>Today's entries</h2>
        <div className="table-wrapper">
          <table className="table-list">
            <thead>
              <tr>
                <th>Product</th>
                <th>Grams</th>
                <th>Calories</th>
                <th>Protein</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {entries.map((entry) => (
                <tr key={entry.id}>
                  <td>{entry.product.name}</td>
                  <td>{entry.grams} g</td>
                  <td>
                    {Math.round(
                      entry.product.caloriesPer100g * (entry.grams / 100),
                    )}
                  </td>
                  <td>
                    {Math.round(
                      entry.product.proteinPer100g * (entry.grams / 100),
                    )}
                  </td>
                  <td>
                    <button
                      className="button button-secondary"
                      type="button"
                      onClick={() => startEditing(entry)}
                    >
                      Edit
                    </button>
                    <button
                      className="button button-secondary"
                      type="button"
                      onClick={() => deleteEntry(entry.id)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
