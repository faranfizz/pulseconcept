import { useEffect, useRef } from "react";
import { Link } from "@tanstack/react-router";
import { Minus, Plus, Trash2, X } from "lucide-react";
import { useCart } from "@/components/CartProvider";
import { CartGlyph } from "@/components/Header";
import { FLAVORS } from "@/lib/flavors";

export function CartPanel() {
  const cart = useCart();
  const closeRef = useRef<HTMLButtonElement>(null);
  const subtotal = cart.items.reduce((total, item) => {
    const flavor = FLAVORS.find((entry) => entry.id === item.flavor_id);
    return total + (flavor?.price ?? 0) * item.quantity;
  }, 0);

  useEffect(() => {
    if (!cart.isOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") cart.close();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [cart.isOpen, cart.close]);

  return (
    <div className={`pulse-cart-layer${cart.isOpen ? " is-open" : ""}`} aria-hidden={!cart.isOpen}>
      <button
        type="button"
        className="pulse-cart-backdrop"
        aria-label="Close cart"
        tabIndex={cart.isOpen ? 0 : -1}
        onClick={cart.close}
      />
      <aside
        id="pulse-cart-panel"
        className="pulse-cart-panel"
        role="dialog"
        aria-modal="true"
        aria-label="Shopping cart"
      >
        <div className="pulse-cart-panel-head">
          <div>
            <p>Your cart</p>
            <span>{cart.count === 1 ? "1 bottle" : `${cart.count} bottles`}</span>
          </div>
          <button ref={closeRef} type="button" className="pulse-cart-close" aria-label="Close cart" onClick={cart.close}>
            <X aria-hidden="true" />
          </button>
        </div>

        {cart.loading ? (
          <p className="pulse-cart-empty" role="status">Loading your cart.</p>
        ) : cart.items.length === 0 ? (
          <div className="pulse-cart-empty">
            <CartGlyph className="pulse-cart-empty-icon" />
            <h2>Nothing here yet</h2>
            <p>Your cart is empty. Pick a flavour and tap the bottle.</p>
            <Link to="/" hash="flavours" className="pulse-cart-shop" onClick={cart.close}>
              Shop flavours
            </Link>
          </div>
        ) : (
          <>
            <div className="pulse-cart-items">
              {cart.items.map((item) => {
                const flavor = FLAVORS.find((entry) => entry.id === item.flavor_id);
                if (!flavor) return null;
                return (
                  <article key={flavor.id} className="pulse-cart-item" data-flavor={flavor.id}>
                    <div className="pulse-cart-thumb">
                      <img src={flavor.bottleImage} alt="" width={768} height={1024} loading="lazy" decoding="async" />
                    </div>
                    <div className="pulse-cart-item-copy">
                      <div className="pulse-cart-item-top">
                        <h2>{flavor.name}</h2>
                        <strong>${(flavor.price * item.quantity).toFixed(2)}</strong>
                      </div>
                      <p>${flavor.price.toFixed(2)} each · {flavor.protein}g protein</p>
                      <div className="pulse-cart-item-actions">
                        <div className="pulse-cart-qty" aria-label={`${flavor.name} quantity controls`}>
                          <button type="button" aria-label={`Decrease ${flavor.name}`} disabled={cart.busy} onClick={() => void cart.change(flavor.id, -1)}>
                            <Minus aria-hidden="true" />
                          </button>
                          <span aria-label={`${flavor.name} quantity`}>{item.quantity}</span>
                          <button type="button" aria-label={`Increase ${flavor.name}`} disabled={cart.busy || item.quantity >= 99} onClick={() => void cart.change(flavor.id, 1)}>
                            <Plus aria-hidden="true" />
                          </button>
                        </div>
                        <button type="button" className="pulse-cart-remove" aria-label={`Remove ${flavor.name}`} disabled={cart.busy} onClick={() => void cart.change(flavor.id, -99)}>
                          <Trash2 aria-hidden="true" />
                          Remove
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
            <div className="pulse-cart-summary">
              <div>
                <span>Subtotal</span>
                <strong>${subtotal.toFixed(2)}</strong>
              </div>
              <p>Concept store. Checkout is not available.</p>
              <button type="button" className="pulse-cart-checkout" disabled>
                Checkout
              </button>
              <button type="button" className="pulse-cart-continue" onClick={cart.close}>
                Continue shopping
              </button>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
