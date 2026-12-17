import { root } from "./site";
export default function robots() {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/studio"] },
    sitemap: root + "/sitemap.xml",
  };
}
