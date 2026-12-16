import { cache } from "react";
import { notFound } from "next/navigation";
import { gateway, Product } from "../../api";
import Detail from "./detail";
type Props = { params: Promise<{ slug: string }> };
const product = cache(async (slug: string): Promise<Product> => {
  const response = await fetch(
    gateway + "/api/products/" + encodeURIComponent(slug),
    { cache: "no-store" },
  );
  if (response.status === 404) notFound();
  if (!response.ok) throw new Error("Catalog unavailable");
  return response.json();
});
export async function generateMetadata({ params }: Props) {
  const p = await product((await params).slug);
  return { title: p.name, description: p.description?.slice(0, 155) };
}
export default async function Page({ params }: Props) {
  return <Detail item={await product((await params).slug)} />;
}
