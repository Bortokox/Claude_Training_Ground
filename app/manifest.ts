import type { MetadataRoute } from "next";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

// Lets phones "Add to Home Screen" with a proper name, icon and colors.
export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const { siteName, tagline, language } = await getSettings();
  return {
    name: siteName,
    short_name: siteName,
    description: tagline,
    lang: language,
    start_url: "/",
    display: "standalone",
    background_color: "#0b1020",
    theme_color: "#0d1640",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
