import { gateway, origin, Product } from "./api";
export const dynamic = "force-dynamic";
export default async function sitemap() {
  const links = [{ url: origin }];
  let page = 1;
  while (true) {
    const result = await fetch(gateway + "/api/products?page=" + page, {
      cache: "no-store",
    });
    if (!result.ok) throw new Error("Sitemap unavailable");
    const { items, total } = (await result.json()) as {
      items: Product[];
      total: number;
    };
    links.push(...items.map((p) => ({ url: origin + "/product/" + p.slug })));
    if (!items.length || links.length - 1 >= total) break;
    page++;
  }
  return links;
}
