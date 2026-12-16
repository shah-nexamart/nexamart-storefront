import Catalog from "./catalog";
import { gateway, Product } from "./api";

export const revalidate = 60;
export default async function Home() {
  // The first Compose build can run before the database exists.
  const response = await fetch(gateway + "/api/products", {
    next: { revalidate: 60 },
    signal: AbortSignal.timeout(3000),
  }).catch(() => null);
  const initial: { items: Product[]; total: number } | null =
    response?.ok ? await response.json() : null;
  return <Catalog initial={initial} />;
}
