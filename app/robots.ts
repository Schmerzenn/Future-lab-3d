import type { MetadataRoute } from "next";
import { absoluteUrl, siteConfig } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    host: siteConfig.url,
    rules: [
      {
        allow: "/",
        disallow: ["/admin", "/checkout", "/order-success", "/api"],
        userAgent: "*"
      }
    ],
    sitemap: absoluteUrl("/sitemap.xml")
  };
}
