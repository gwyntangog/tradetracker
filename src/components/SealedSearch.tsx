"use client";

import { useEffect, useState } from "react";
import { CardFace } from "@/components/CardFace";
import type { SealedProduct, SealedSearchResult } from "@/lib/tcgapi";

export function SealedSearch({
  label,
  onPick,
}: {
  label: string;
  onPick: (product: SealedProduct) => void;
}) {
  const [query, setQuery] = useState("");
  const [products, setProducts] = useState<SealedProduct[]>([]);
  const [status, setStatus] = useState("");

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setProducts([]);
      setStatus("");
      return;
    }

    const handle = window.setTimeout(async () => {
      setStatus("Searching...");
      try {
        const response = await fetch(
          `/api/sealed/search?q=${encodeURIComponent(trimmed)}`,
        );
        if (!response.ok) {
          setProducts([]);
          setStatus("Could not search sealed products.");
          return;
        }
        const data = (await response.json()) as SealedSearchResult;
        setProducts(data.products);
        if (data.error) {
          setStatus(data.error);
        } else if (data.products.length === 0) {
          setStatus("No sealed products found.");
        } else if (data.total > data.products.length) {
          setStatus(
            `Showing ${data.products.length} of ${data.total} sealed products. Add a set name to narrow the search.`,
          );
        } else {
          setStatus("");
        }
      } catch {
        setProducts([]);
        setStatus("Could not search sealed products.");
      }
    }, 400);

    return () => window.clearTimeout(handle);
  }, [query]);

  return (
    <div className="stack">
      <div className="field">
        <label htmlFor={`sealed-${label}`}>{label}</label>
        <input
          id={`sealed-${label}`}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="ETB, booster box, tin, collection..."
        />
      </div>
      {status ? <p className="muted">{status}</p> : null}
      {products.length > 0 ? (
        <ul className="card-grid">
          {products.map((product) => (
            <li key={product.id}>
              <button
                className="card-pick"
                type="button"
                onClick={() => {
                  onPick(product);
                  setQuery("");
                  setProducts([]);
                }}
              >
                <CardFace name={product.name} image={product.image} product />
                <span>{product.name}</span>
                {product.set ? <span className="muted">{product.set}</span> : null}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
