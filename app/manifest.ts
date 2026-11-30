import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Musafir-Go — Muslim-friendly travel planner",
    short_name: "Musafir-Go",
    description:
      "Plan a Muslim-friendly trip with prayer times, mosques, Halal food, itineraries and a shared budget.",
    id: "/",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f7f1e6",
    theme_color: "#0f5b47",
    categories: ["travel", "lifestyle", "productivity"],
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      {
        name: "Today",
        short_name: "Today",
        description: "Open today’s trip plan",
        url: "/dashboard",
        icons: [{ src: "/icon-192.png", sizes: "192x192" }],
      },
      {
        name: "My Trips",
        short_name: "Trips",
        description: "Browse your trips",
        url: "/trips",
        icons: [{ src: "/icon-192.png", sizes: "192x192" }],
      },
      {
        name: "Travel Globe",
        short_name: "Globe",
        description: "Open your 3D travel globe",
        url: "/globe",
        icons: [{ src: "/icon-192.png", sizes: "192x192" }],
      },
    ],
  };
}
