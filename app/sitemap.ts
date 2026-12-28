import { gateway, origin } from "./api";
import { snapshotCatalog } from "./snapshot";

export const dynamic = "force-dynamic";

type Entry = { slug: string; updated_at?: string };

// One bulk request instead of one request per 24 products (which used to trip
// the gateway's 100 req/min rate limit). Retries 429/5xx with backoff and
// falls back to the bundled snapshot when the catalog is unreachable.
async function loadSlugs(): Promise<Entry[]> {
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const response = await fetch(gateway + "/api/products/sitemap", {
        cache: "no-store",
        signal: AbortSignal.timeout(5000),
      });
      if (response.ok) {
        const data = (await response.json()) as { items?: Entry[] };
        if (Array.isArray(data.items)) return data.items;
      }
      if (response.status !== 429 && response.status < 500) break;
    } catch {
      // network/timeout: retry below
    }
    if (attempt < 3)
      await new Promise((resolve) => setTimeout(resolve, 250 * (attempt + 1)));
  }
  return snapshotCatalog.items.map((p) => ({ slug: p.slug }));
}

export default async function sitemap() {
  const entries = await loadSlugs();
  return [
    { url: origin },
    ...entries.map((p) => ({
      url: origin + "/product/" + p.slug,
      ...(p.updated_at ? { lastModified: new Date(p.updated_at) } : {}),
    })),
  ];
}
