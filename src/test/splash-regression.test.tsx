import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { change, flyToCart } = vi.hoisted(() => ({
  change: vi.fn(async () => true),
  flyToCart: vi.fn(),
}));

vi.mock("@/components/CartProvider", () => ({
  useCart: () => ({ loading: false, busy: false, change }),
}));
vi.mock("@/lib/fly-to-cart", () => ({ flyToCart }));
vi.mock("sonner", () => ({ toast: { success: vi.fn() } }));

import { PulseShowcase } from "@/components/PulseShowcase";

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

beforeEach(() => {
  vi.stubGlobal("Image", class {
    complete = true;
    naturalWidth = 1;
    onload?: () => void;
    onerror?: () => void;
    src = "";
    decode = () => Promise.resolve();
  });
});

describe("PulseShowcase", () => {
  it("opens on matcha with its bottle", () => {
    const { container } = render(<PulseShowcase />);
    expect(container.querySelector("#flavours")?.getAttribute("data-flavor")).toBe("matcha");
    expect(screen.getByRole("img", { name: "PULSE Matcha Pistachio" })).toBeInTheDocument();
  });

  it("switches flavours and sends the active bottle to the cart", async () => {
    const { container } = render(<PulseShowcase />);
    fireEvent.click(screen.getByRole("button", { name: "Next flavour" }));
    await waitFor(
      () => expect(container.querySelector("#flavours")?.getAttribute("data-flavor")).toBe("pomegranate"),
      { timeout: 2000 },
    );
    expect(screen.getByRole("img", { name: "PULSE Mocha Hazelnut" })).toBeInTheDocument();
    const addButton = screen.getByRole("button", { name: "Add to cart" });
    await waitFor(() => expect(addButton).toBeEnabled(), { timeout: 2000 });
    fireEvent.click(addButton);
    await waitFor(() => expect(change).toHaveBeenCalledWith("pomegranate", 1));
    expect(flyToCart).toHaveBeenCalledTimes(1);
  });

  it("keeps the bottle image matched to every selected flavour", async () => {
    const { container } = render(<PulseShowcase />);
    const expected = [
      ["matcha", "/assets/optimized-v3/matcha-bottle.webp"],
      ["pomegranate", "/assets/optimized-v3/mocha-bottle.webp"],
      ["blood-orange", "/assets/optimized-v3/raspberry-bottle.webp"],
      ["vanilla", "/assets/optimized-v3/vanilla-bottle.webp"],
    ] as const;
    for (let index = 0; index < expected.length; index += 1) {
      const [id, src] = expected[index];
      expect(container.querySelector("#flavours")?.getAttribute("data-flavor")).toBe(id);
      await waitFor(
        () => expect(container.querySelector(".pulse-cinema-bottle img")?.getAttribute("src")).toBe(src),
        { timeout: 3000 },
      );
      if (index < expected.length - 1) {
        fireEvent.click(screen.getByRole("button", { name: "Next flavour" }));
        await waitFor(
          () => expect(container.querySelector("#flavours")?.getAttribute("data-flavor")).toBe(expected[index + 1][0]),
          { timeout: 2000 },
        );
        await waitFor(() => expect(screen.getByRole("button", { name: "Add to cart" })).toBeEnabled(), { timeout: 2000 });
      }
    }
  });
});
