export type Flavor = {
  id: string;
  name: string;
  accentColor: string;
  glowColor: string;
  protein: number;
  caffeine: number;
  sugar: number;
  calories: number;
  price: number;
  bottleImage: string;
  // All four approved bottle PNGs use the same display box and shared transform.
  bottleScaleX: number;
  bottleScaleY: number;
  bottleOffsetY: number;
  headline: string;
  description: string;
  ingredientImage: string;
  splashImage: string;
  notes: string[];
};

export const FLAVORS: Flavor[] = [
  {
    id: "matcha",
    price: 5.49,
    name: "Matcha Pistachio",
    headline: "MATCHA PISTACHIO",
    description: "Earthy matcha meets smooth, roasted pistachio.",
    accentColor: "var(--matcha-accent)",
    glowColor: "var(--matcha-glow)",
    protein: 25, caffeine: 100, sugar: 0, calories: 140,
    bottleImage: "/assets/optimized-v3/matcha-bottle.webp", bottleScaleX: 1, bottleScaleY: 1, bottleOffsetY: 0,
    ingredientImage: "/assets/optimized-v3/matcha-ingredients.webp",
    splashImage: "/assets/optimized-v3/matcha-splash.webp",
    notes: ["Matcha", "Pistachio"],
  },
  {
    id: "pomegranate",
    price: 4.99,
    name: "Mocha Hazelnut",
    headline: "MOCHA HAZELNUT",
    description: "Roasted hazelnut, espresso and a dark chocolate finish.",
    accentColor: "var(--ruby-accent)",
    glowColor: "var(--ruby-glow)",
    protein: 25, caffeine: 100, sugar: 0, calories: 130,
    bottleImage: "/assets/optimized-v3/mocha-bottle.webp", bottleScaleX: 1, bottleScaleY: 1, bottleOffsetY: 0,
    ingredientImage: "/assets/optimized-v3/mocha-ingredients.webp",
    splashImage: "/assets/optimized-v3/mocha-splash.webp",
    notes: ["Espresso", "Roasted hazelnut"],
  },
  {
    id: "blood-orange",
    price: 4.99,
    name: "Raspberry & Dark Chocolate",
    headline: "RASPBERRY & DARK CHOCOLATE",
    description: "Ripe raspberries meet deep, bittersweet dark chocolate.",
    accentColor: "var(--orange-accent)",
    glowColor: "var(--orange-glow)",
    protein: 25, caffeine: 100, sugar: 0, calories: 135,
    bottleImage: "/assets/optimized-v3/raspberry-bottle.webp", bottleScaleX: 1, bottleScaleY: 1, bottleOffsetY: 0,
    ingredientImage: "/assets/optimized-v3/raspberry-ingredients.webp",
    splashImage: "/assets/optimized-v3/raspberry-splash.webp",
    notes: ["Raspberry", "Dark chocolate"],
  },
  {
    id: "vanilla",
    price: 4.79,
    name: "Madagascar Vanilla",
    headline: "MADAGASCAR VANILLA",
    description: "Real Madagascar vanilla with a soft, creamy finish.",
    accentColor: "var(--vanilla-accent)",
    glowColor: "var(--vanilla-glow)",
    protein: 25, caffeine: 100, sugar: 0, calories: 145,
    bottleImage: "/assets/optimized-v3/vanilla-bottle.webp", bottleScaleX: 1, bottleScaleY: 1, bottleOffsetY: 0,
    ingredientImage: "/assets/optimized-v3/vanilla-ingredients.webp",
    splashImage: "/assets/optimized-v3/vanilla-splash.webp",
    notes: ["Madagascar vanilla", "Cream"],
  },
];
