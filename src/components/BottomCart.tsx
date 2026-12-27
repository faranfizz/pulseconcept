import { useCart } from "@/components/CartProvider";
import { CartGlyph } from "@/components/Header";

export function BottomCart() {
  const cart = useCart();
  return (
    <button
      type="button"
      aria-label={`Open shopping cart, ${cart.count} items`}
      aria-haspopup="dialog"
      aria-expanded={cart.isOpen}
      aria-controls="pulse-cart-panel"
      className="pulse-bottom-cart"
      data-cart-target
      data-has-items={cart.count > 0 || undefined}
      onClick={cart.open}
    >
      <CartGlyph className="pulse-cart-icon" />
      {cart.count > 0 && <span className="pulse-bottom-cart-count">{cart.count}</span>}
    </button>
  );
}
