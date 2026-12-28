import Catalog from "./catalog";
import { gateway, Product } from "./api";
import { isBuild, snapshotCatalog } from "./snapshot";

export const revalidate = 60;
export default async function Home() {
  // Compose image builds run before the database exists: use the bundled
  // snapshot so the first HTML response already contains products. At runtime
  // a live response is preferred and falls back to the snapshot if offline.
  let initial: { items: Product[]; total: number } | null = snapshotCatalog;
  if (!isBuild()) {
    const response = await fetch(gateway + "/api/products", {
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(3000),
    }).catch(() => null);
    if (response?.ok) initial = await response.json();
  }
  return <Catalog initial={initial} />;
}
