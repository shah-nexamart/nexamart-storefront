import type { Product } from "./api";

// Public display fixtures from seed 006. No database identifiers or selectable
// inventory are bundled. The browser enables shopping only after a live fetch.
const featured = [
  {
    slug: "product-1",
    name: "Studio wireless headphones",
    price: "89",
    description:
      "Soft over-ear cushions and a lightweight headband for long listening sessions.",
    store_slug: "rahim-electronics",
    image: "1505740420928-5e560c06d30e",
  },
  {
    slug: "product-2",
    name: "Everyday leather watch",
    price: "65",
    description:
      "A minimalist dial and a slim adjustable band designed for everyday wear.",
    store_slug: "karim-fashion",
    image: "1523275335684-37898b6baf30",
  },
  {
    slug: "product-3",
    name: "Classic court sneakers",
    price: "74",
    description:
      "Lightweight trainers with a cushioned sole and a bright red finish.",
    store_slug: "karim-fashion",
    image: "1542291026-7eec264c27ff",
  },
  {
    slug: "product-4",
    name: "Lounge chair",
    price: "165",
    description: "A compact upholstered seat for your favorite reading corner.",
    store_slug: "nasrin-home-goods",
    image: "1567538096630-e0c55bd6374c",
  },
  {
    slug: "product-5",
    name: "Instant camera",
    price: "119",
    description:
      "Frame your favorite moments and print a keepsake on the spot.",
    store_slug: "imran-gadgets",
    image: "1526170375885-4d8ecf77b99f",
  },
  {
    slug: "product-6",
    name: "Remote desk lamp",
    price: "42",
    description:
      "Focused light and an adjustable neck for a desk or bedside table.",
    store_slug: "nasrin-home-goods",
    image: "1507473885765-e6ed057f782c",
  },
  {
    slug: "product-7",
    name: "Day trip backpack",
    price: "58",
    description:
      "A compact carryall with a spacious main pocket and padded shoulder straps.",
    store_slug: "karim-fashion",
    image: "1553062407-98eeb64c6a62",
  },
  {
    slug: "product-8",
    name: "Portable speaker",
    price: "69",
    description: "Room-filling sound in a portable wireless speaker.",
    store_slug: "rahim-electronics",
    image: "1608043152269-423dbba4e7e1",
  },
  {
    slug: "product-9",
    name: "Weekend sunglasses",
    price: "36",
    description: "A lightweight frame with tinted lenses and a soft case.",
    store_slug: "fatima-boutique",
    image: "1511499767150-a48a237f0083",
  },
  {
    slug: "product-10",
    name: "Everyday smartphone",
    price: "349",
    description:
      "A bright touchscreen and a high-resolution camera for everyday use.",
    store_slug: "rahim-electronics",
    image: "1511707171634-5f897ff02aa9",
  },
  {
    slug: "product-11",
    name: "Work laptop",
    price: "759",
    description:
      "A slim notebook with a full-size keyboard and a portable design.",
    store_slug: "rahim-electronics",
    image: "1496181133206-80ce9b88a853",
  },
  {
    slug: "product-12",
    name: "Ceramic coffee mug",
    price: "18",
    description:
      "A simple glazed mug for your morning coffee or afternoon tea.",
    store_slug: "nasrin-home-goods",
    image: "1514228742587-6b1558fcca3d",
  },
];
const items: Product[] =
  process.env.DEMO_DATA === "true"
    ? featured.map(({ slug, name, price, description, store_slug, image }) => ({
        id: "preview-" + slug,
        slug,
        name,
        price,
        description,
        stock_quantity: 0,
        product_images: [
          {
            image_url:
              "https://images.unsplash.com/photo-" +
              image +
              "?auto=format&fit=crop&w=800&q=80",
          },
        ],
        vendors: {
          store_slug,
          store_name: store_slug
            .split("-")
            .map((x) => x[0].toUpperCase() + x.slice(1))
            .join(" "),
        },
      }))
    : [];

export const snapshotCatalog = { items, total: items.length, page: 1 };
export const isBuild = () =>
  process.env.NEXT_PHASE === "phase-production-build";
