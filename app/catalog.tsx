"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Plus, ShoppingBag } from "lucide-react";
import { api, dollars, Product } from "./api";
import { useShop } from "./shop";

export function Cards({ items }: { items: Product[] }) {
  const { add } = useShop();
  return (
    <div className="grid">
      {items.map((item) => (
        <article key={item.id}>
          <Link href={"/product/" + item.slug}>
            <div className="photo">
              {item.product_images[0] ? (
                <img
                  src={item.product_images[0].image_url}
                  alt={item.name}
                  loading="lazy"
                />
              ) : (
                <ShoppingBag size={44} />
              )}
            </div>
            <small>{item.vendors.store_name}</small>
            <h3>{item.name}</h3>
            <strong>{dollars(item.price)}</strong>
          </Link>
          <button
            className="plus"
            aria-label={"Add " + item.name}
            onClick={() => add(item)}
            disabled={!item.stock_quantity}
          >
            {item.stock_quantity ? <Plus /> : "Sold out"}
          </button>
        </article>
      ))}
    </div>
  );
}

export default function Catalog({
  initial,
}: {
  initial: { items: Product[]; total: number } | null;
}) {
  const [items, setItems] = useState<Product[]>(initial?.items ?? []),
    [total, setTotal] = useState(initial?.total ?? 0),
    [busy, setBusy] = useState(!initial),
    [spotlight, setSpotlight] = useState(
      initial?.items.some((p) => p.slug === "product-1") ?? true,
    ),
    [error, setError] = useState("");
  const [page, setPage] = useState(1),
    [categories, setCategories] = useState<{ slug: string; name: string }[]>(
      [],
    ),
    [category, setCategory] = useState(""),
    [sort, setSort] = useState("recent"),
    [query, setQuery] = useState("");
  useEffect(() => {
    setQuery(new URLSearchParams(location.search).get("q") || "");
    api<{ slug: string; name: string }[]>("categories")
      .then(setCategories)
      .catch(() => setCategories([]));
  }, []);
  useEffect(() => {
    let active = true;
    async function load() {
      if (!initial || page !== 1 || category || query || sort !== "recent")
        setBusy(true);
      setError("");
      const params = new URLSearchParams({ sort, page: String(page) });
      if (category) params.set("category", category);
      if (query) {
        const ids = await api<string[]>(
          "ai/search?q=" + encodeURIComponent(query),
        ).catch(() => []);
        if (ids.length) params.set("ids", ids.join(","));
        else params.set("q", query);
      }
      const data = await api<{ items: Product[]; total: number }>(
        "products?" + params,
      );
      if (active) {
        if (!category && !query && page === 1 && sort === "recent") {
          setSpotlight(data.items.some((p) => p.slug === "product-1"));
        }
        setItems(data.items);
        setTotal(data.total);
      }
    }
    load()
      .catch((e) => {
        if (active) setError(e.message);
      })
      .finally(() => {
        if (active) setBusy(false);
      });
    return () => {
      active = false;
    };
  }, [page, category, sort, query]);
  return (
    <>
      {!query && spotlight && (
        <section className="hero">
          <div>
            <span className="eyebrow">Spotlight · Audio</span>
            <h1>
              In your own
              <br />
              rhythm.
            </h1>
            <Link className="primary" href="/product/product-1">
              Shop headphones <ArrowRight size={19} />
            </Link>
          </div>
        </section>
      )}
      <section id="shop">
        <div className="row spread">
          <h2>
            {query ? "Results for “" + query + "”" : "Explore the market"}
          </h2>
          <select
            value={sort}
            aria-label="Sort listings"
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
          >
            <option value="recent">Featured</option>
            <option value="price">Price, low first</option>
            <option value="highest">Price, high first</option>
          </select>
        </div>
        <div className="row tabs">
          {[["", "All items"], ...categories.map((c) => [c.slug, c.name])].map(
            ([key, name]) => (
              <button
                key={key}
                aria-pressed={category === key}
                onClick={() => {
                  setCategory(key);
                  setPage(1);
                }}
              >
                {name}
              </button>
            ),
          )}
        </div>
        {busy ? (
          <p role="status">Loading products…</p>
        ) : error ? (
          <p role="alert">{error}</p>
        ) : !items.length ? (
          <p>
            No matching listings. <a href="/">View all products</a>
          </p>
        ) : (
          <Cards items={items} />
        )}
        {total > 24 && (
          <div className="row pages">
            <button disabled={page === 1} onClick={() => setPage(page - 1)}>
              Previous
            </button>
            {page} / {Math.ceil(total / 24)}
            <button
              disabled={page * 24 >= total}
              onClick={() => setPage(page + 1)}
            >
              Next
            </button>
          </div>
        )}
      </section>
    </>
  );
}
