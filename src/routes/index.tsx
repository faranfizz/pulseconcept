import { createFileRoute } from "@tanstack/react-router";
import { PulseShowcase } from "@/components/PulseShowcase";

export const Route = createFileRoute("/")({
  head: () => ({
    links: [
      { rel: "preload", href: "/assets/optimized-v3/matcha-bottle.webp", as: "image", fetchPriority: "high" },
      { rel: "preload", href: "/assets/optimized-v3/mocha-bottle.webp", as: "image", fetchPriority: "low" },
      { rel: "preload", href: "/assets/optimized-v3/raspberry-bottle.webp", as: "image", fetchPriority: "low" },
      { rel: "preload", href: "/assets/optimized-v3/vanilla-bottle.webp", as: "image", fetchPriority: "low" },
      { rel: "preload", href: "/assets/optimized-v3/matcha-splash.webp", as: "image", fetchPriority: "low" },
    ],
    meta: [
      { title: "PULSE, Protein. Energy. Flavour." },
      { name: "description", content: "25g protein. 100mg caffeine. Four bold flavours. Protein and energy, without the compromise." },
      { property: "og:title", content: "PULSE, Protein. Energy. Flavour." },
      { property: "og:description", content: "25g protein. 100mg caffeine. Four flavours worth looking forward to." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <main className="min-h-dvh overflow-hidden"><PulseShowcase /></main>,
});
