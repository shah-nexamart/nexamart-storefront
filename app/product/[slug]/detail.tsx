"use client";
import { useState, useEffect } from "react";
import { Product, api, dollars } from "../../api";
import { useShop } from "../../shop";
import { Cards } from "../../catalog";
export default function Detail({ item }: { item: Product }) {
  const { add, session, notify } = useShop();
  const [more, setMore] = useState<Product[]>([]),
    [summary, setSummary] = useState("");
  useEffect(() => {
    api<string[]>("ai/recommendations?product_id=" + item.id)
      .then(async (ids) => {
        if (ids.length)
          setMore(
            (await api<{ items: Product[] }>("products?ids=" + ids.join(",")))
              .items,
          );
      })
      .catch(() => setMore([]));
  }, [item.id]);
  return (
    <>
      <section className="detail">
        <div className="photo">
          {item.product_images[0] ? (
            <img src={item.product_images[0].image_url} alt={item.name} />
          ) : (
            item.categories?.name
          )}
        </div>
        <div>
          <a href="/">← Back to shop</a>
          <p>{item.vendors.store_name}</p>
          <h1>{item.name}</h1>
          <h2>{dollars(item.price)}</h2>
          <p>{item.description}</p>
          <p>{item.stock_quantity} available</p>
          <button
            className="primary"
            disabled={!item.stock_quantity}
            onClick={() => add(item)}
          >
            Add to bag
          </button>
        </div>
      </section>
      <h2>Buyer reviews</h2>
      {item.reviews?.length ? (
        <>
          <button
            onClick={() =>
              api<{ summary: string }>("ai/summary?product_id=" + item.id)
                .then((r) => setSummary(r.summary))
                .catch((e) => notify(e.message))
            }
          >
            Summarize reviews
          </button>
          <p>{summary}</p>
          {item.reviews.map((r, i) => (
            <p key={i}>
              <strong>{r.rating}/5</strong> · {r.comment}
            </p>
          ))}
        </>
      ) : (
        <p>No reviews yet.</p>
      )}
      {session?.user.role === "buyer" && (
        <form
          className="row"
          onSubmit={async (e) => {
            e.preventDefault();
            const form = new FormData(e.currentTarget);
            try {
              await api("reviews", session.accessToken, {
                product_id: item.id,
                rating: Number(form.get("rating")),
                comment: form.get("comment"),
              });
              location.reload();
            } catch (error) {
              notify((error as Error).message);
            }
          }}
        >
          <input
            name="comment"
            placeholder="Review a delivered purchase"
            required
          />
          <select name="rating" aria-label="Rating">
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
          <button>Post review</button>
        </form>
      )}
      {!!more.length && (
        <>
          <h2>More to discover</h2>
          <Cards items={more} />
        </>
      )}
    </>
  );
}
