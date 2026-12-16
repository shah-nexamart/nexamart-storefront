# NexaMart storefront and admin

Start the [complete stack](https://github.com/shah-nexamart/nexamart-services) for local development. The buyer storefront is at /, product details at /product/[slug], and the React admin dashboard at /admin. The seller link opens the Laravel portal. Demo listings reference photos hosted by Unsplash.

For a standalone frontend run `npm ci` followed by `npm run dev`. Set GATEWAY_URL before building or starting the dev server if the gateway is outside localhost:4000. Set WEB_ORIGIN for sitemap links. The home page can prerender with catalog data when the gateway is reachable at build time. It revalidates every minute and requests live listings in the browser. Product detail pages fetch current prices and inventory on each request.

## Verification

Use `npm run build` to type-check and build. With a disposable seeded stack running, set DEMO_DATA=true, run `npx playwright install chromium` and `npx playwright test`. Set BROWSER_CHANNEL=chrome to use installed Chrome. Tests place and cancel a demo order and submit and remove a test listing.
