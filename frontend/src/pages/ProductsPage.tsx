import { useEffect, useState } from "react";
import { productsApi } from "../api";

export default function ProductsPage() {
  const [search, setSearch] = useState("");
  const [results, setResults] = useState<any[]>([]);
  const [barcode, setBarcode] = useState("");
  const [manual, setManual] = useState({
    name: "",
    barcode: "",
    caloriesPer100g: 0,
    proteinPer100g: 0,
  });
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetchProducts("");
  }, []);

  const fetchProducts = async (query: string) => {
    const data = await productsApi.listProducts(query || "");
    setResults(data || []);
  };

  const handleSearch = async (event: React.FormEvent) => {
    event.preventDefault();
    await fetchProducts(search);
  };

  const handleScan = async (event: React.FormEvent) => {
    event.preventDefault();
    setMessage("");
    try {
      const product = await productsApi.scanBarcode(barcode);
      setResults([product]);
      setMessage("Barcode lookup completed");
    } catch (err: any) {
      setMessage(err.message || "Barcode not found");
    }
  };

  const handleManualSave = async (event: React.FormEvent) => {
    event.preventDefault();
    setMessage("");
    try {
      await productsApi.createProduct(manual);
      setManual({
        name: "",
        barcode: "",
        caloriesPer100g: 0,
        proteinPer100g: 0,
      });
      setMessage("Product saved successfully");
      fetchProducts(search);
    } catch (err: any) {
      setMessage(err.message || "Could not save product");
    }
  };

  return (
    <div className="page-shell">
      <div className="page-header">
        <div>
          <h1>Products</h1>
          <p>
            Search stored products, scan by barcode, or add a product manually.
          </p>
        </div>
      </div>

      <section className="card">
        <form className="grid-col-3" onSubmit={handleSearch}>
          <label>
            Search products
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Product name"
            />
          </label>
          <button className="button" type="submit">
            Search
          </button>
        </form>

        <form className="grid-col-3" onSubmit={handleScan}>
          <label>
            Scan barcode
            <input
              value={barcode}
              onChange={(e) => setBarcode(e.target.value)}
              placeholder="Barcode"
            />
          </label>
          <button className="button button-secondary" type="submit">
            Lookup
          </button>
        </form>

        {message ? <div className="form-note">{message}</div> : null}
      </section>

      <section className="card">
        <h2>Manual product entry</h2>
        <form className="grid-col-4" onSubmit={handleManualSave}>
          <label>
            Product name
            <input
              value={manual.name}
              onChange={(e) => setManual({ ...manual, name: e.target.value })}
              required
            />
          </label>
          <label>
            Barcode
            <input
              value={manual.barcode}
              onChange={(e) =>
                setManual({ ...manual, barcode: e.target.value })
              }
            />
          </label>
          <label>
            Calories / 100g
            <input
              type="number"
              value={manual.caloriesPer100g}
              onChange={(e) =>
                setManual({
                  ...manual,
                  caloriesPer100g: Number(e.target.value),
                })
              }
              required
            />
          </label>
          <label>
            Protein / 100g
            <input
              type="number"
              value={manual.proteinPer100g}
              onChange={(e) =>
                setManual({ ...manual, proteinPer100g: Number(e.target.value) })
              }
              required
            />
          </label>
          <div>
            <button className="button" type="submit">
              Save product
            </button>
          </div>
        </form>
      </section>

      <section className="card">
        <h2>Products</h2>
        <div className="table-wrapper">
          <table className="table-list">
            <thead>
              <tr>
                <th>Name</th>
                <th>Barcode</th>
                <th>Calories/100g</th>
                <th>Protein/100g</th>
              </tr>
            </thead>
            <tbody>
              {results.map((product) => (
                <tr key={product.id}>
                  <td>{product.name}</td>
                  <td>{product.barcode || "-"}</td>
                  <td>{product.caloriesPer100g}</td>
                  <td>{product.proteinPer100g}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
