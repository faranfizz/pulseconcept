import { Link } from "@tanstack/react-router";
import { useCart } from "@/components/CartProvider";
import { PulseLogo } from "@/components/PulseLogo";

export function CartGlyph({ className = "", variant = "solid" }: { className?: string; variant?: "solid" | "glass" }) {
  const glass = variant === "glass";
  return (
    <svg className={className} viewBox="0 0 64 56" fill="none" aria-hidden="true" focusable="false">
      {glass && (
        <defs>
          <linearGradient id="pulse-cart-mark-glass" x1="6" y1="2" x2="56" y2="52" gradientUnits="userSpaceOnUse">
            <stop stopColor="#fffaf2" stopOpacity=".94" />
            <stop offset=".45" stopColor="#fff3df" stopOpacity=".68" />
            <stop offset="1" stopColor="#ffe9c4" stopOpacity=".84" />
          </linearGradient>
          <clipPath id="pulse-cart-mark-clip">
            <path d="M3 5.5A2.5 2.5 0 0 1 5.5 3H12l2.6 7H55a4 4 0 0 1 3.9 4.8l-3.1 15.7A6 6 0 0 1 50 35.5H22.4a6 6 0 0 1-5.9-4.7L12.7 10H5.5A2.5 2.5 0 0 1 3 7.5v-2Z" />
          </clipPath>
        </defs>
      )}
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M3 5.5A2.5 2.5 0 0 1 5.5 3H12l2.6 7H55a4 4 0 0 1 3.9 4.8l-3.1 15.7A6 6 0 0 1 50 35.5H22.4a6 6 0 0 1-5.9-4.7L12.7 10H5.5A2.5 2.5 0 0 1 3 7.5v-2Zm31.2 9.2h4.6v4.6h4.6v4.6h-4.6v4.6h-4.6v-4.6h-4.6v-4.6h4.6v-4.6Z"
        fill={glass ? "url(#pulse-cart-mark-glass)" : "currentColor"}
        stroke={glass ? "rgba(255,250,242,.9)" : "none"}
        strokeWidth={glass ? 1.1 : 0}
        strokeLinejoin="round"
      />
      {glass && <path d="M14.6 10h40.4l-1.1 5.2-35.6 3.4L14.6 10Z" fill="rgba(255,255,255,.5)" clipPath="url(#pulse-cart-mark-clip)" />}
      <path d="M19 33.5h5.5l1.2 5h26.8a2.8 2.8 0 0 1 0 5.6H20.2a4.5 4.5 0 0 1-4.4-5.6l1.7-5H19Z" fill={glass ? "url(#pulse-cart-mark-glass)" : "currentColor"} stroke={glass ? "rgba(255,250,242,.85)" : "none"} strokeWidth={glass ? 1 : 0} />
      <circle cx="24" cy="50" r="3.6" fill={glass ? "url(#pulse-cart-mark-glass)" : "currentColor"} stroke={glass ? "rgba(255,250,242,.85)" : "none"} strokeWidth={glass ? 1 : 0} />
      <circle cx="48" cy="50" r="3.6" fill={glass ? "url(#pulse-cart-mark-glass)" : "currentColor"} stroke={glass ? "rgba(255,250,242,.85)" : "none"} strokeWidth={glass ? 1 : 0} />
    </svg>
  );
}

export function Header() {
  const cart = useCart();
  return (
    <header className="pulse-header">
      <Link to="/" aria-label="PULSE home" className="pulse-wordmark"><PulseLogo className="pulse-wordmark-logo" /></Link>
      <nav aria-label="Main navigation" className="pulse-nav">
        <Link to="/about" className="pulse-nav-link">Why PULSE</Link>
        <Link to="/" hash="flavours" className="pulse-nav-link">Shop</Link>
        <button
          type="button"
          aria-label={`Open shopping cart, ${cart.count} items`}
          aria-haspopup="dialog"
          aria-expanded={cart.isOpen}
          aria-controls="pulse-cart-panel"
          className="pulse-bag"
          data-cart-target
          onClick={cart.open}
        >
          <CartGlyph className="pulse-cart-icon" />
          {cart.count > 0 && <span className="pulse-cart-count">{cart.count}</span>}
        </button>
      </nav>
    </header>
  );
}
