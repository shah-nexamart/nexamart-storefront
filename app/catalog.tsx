"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Plus, ShoppingBag } from "lucide-react";
import { api, dollars, Product } from "./api";
import { useShop } from "./shop";

const spotlightImage =
  "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop";
function imageWidths(url: string, widths: number[]) {
  if (!url.startsWith("https://images.unsplash.com/photo-")) return undefined;
  return widths
    .map((width) => {
      const src = new URL(url);
      src.searchParams.set("w", String(width));
      src.searchParams.set("q", "75");
      return src.href + " " + width + "w";
    })
    .join(", ");
}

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
                  srcSet={imageWidths(
                    item.product_images[0].image_url,
                    [240, 400, 640, 800],
                  )}
                  sizes="(max-width: 680px) 44vw, (max-width: 1000px) 30vw, 310px"
                  width={400}
                  height={400}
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
            aria-label={
              (item.stock_quantity ? "Add " : "Sold out · ") + item.name
            }
            onClick={() => add(item)}
            disabled={!item.stock_quantity}
          >
            {item.stock_quantity ? (
              <Plus />
            ) : item.id.startsWith("preview-") ? (
              "…"
            ) : (
              "Sold out"
            )}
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
          <img
            alt=""
            src={spotlightImage + "&w=1200&q=75"}
            width={1200}
            height={800}
            srcSet={imageWidths(spotlightImage, [480, 768, 1200, 1600])}
            sizes="(max-width: 680px) 65vw, (max-width: 1400px) 70vw, 920px"
            fetchPriority="high"
          />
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
