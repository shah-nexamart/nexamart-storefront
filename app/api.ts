export type Product = {
  id: string;
  name: string;
  price: string;
  slug: string;
  description: string;
  stock_quantity: number;
  product_images: { image_url: string }[];
  vendors: { store_name: string };
  categories?: { name: string; slug: string };
  reviews?: { rating: number; comment: string }[];
};
export type User = {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: string;
};
export type Session = { accessToken: string; user: User };
export type Item = { product_id: string; quantity: number };
export const dollars = (price: number | string) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(
    Number(price),
  );
export async function api<T>(
  path: string,
  token?: string,
  body?: unknown,
  method = body ? "POST" : "GET",
): Promise<T> {
  const response = await fetch("/api/" + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  const data = await response.json().catch(() => null);
  if (!response.ok)
    throw new Error(
      data?.message ||
        data?.error ||
        (response.status === 429
          ? "Too many attempts. Please wait a minute."
          : "Service unavailable. Try again."),
    );
  return data;
}
export const gateway = process.env.GATEWAY_URL || "http://127.0.0.1:4000";
export const origin = process.env.WEB_ORIGIN || "http://localhost:3000";
