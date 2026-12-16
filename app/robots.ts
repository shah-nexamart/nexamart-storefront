import { origin } from "./api";
export default function robots() {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/api/", "/vendor"],
    },
    sitemap: origin + "/sitemap.xml",
  };
}
