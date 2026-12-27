import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { cartCount, changeQuantity, type CartItem } from '@/lib/cart-model';

type CartContextValue = {
  items: CartItem[];
  count: number;
  loading: boolean;
  busy: boolean;
  error: string;
  isOpen: boolean;
  open: () => void;
  close: () => void;
  change: (id: string, delta: number) => Promise<boolean>;
};
const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = 'pulse-cart-v1';
const VALID_IDS = new Set(['blood-orange', 'pomegranate', 'matcha', 'vanilla']);

function readCart(): CartItem[] {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    if (!Array.isArray(value)) return [];
    return value.filter((item): item is CartItem =>
      item && VALID_IDS.has(item.flavor_id) && Number.isInteger(item.quantity) && item.quantity > 0 && item.quantity <= 99
    );
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const open = useCallback(() => setIsOpen(true), []);
  const close = useCallback(() => setIsOpen(false), []);
  const busyRef = useRef(false);

  useEffect(() => {
    setItems(readCart());
    setHydrated(true);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (hydrated) localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items, hydrated]);

  async function change(id: string, delta: number): Promise<boolean> {
    if (loading || busyRef.current || !VALID_IDS.has(id) || !Number.isInteger(delta) || delta === 0) return false;
    busyRef.current = true;
    setBusy(true);
    try {
      setItems(current => {
        const next = changeQuantity(current, id, delta);
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch { /* storage may be unavailable */ }
        return next;
      });
      return true;
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  return (
    <CartContext.Provider value={{ items, count: cartCount(items), loading, busy, error: '', isOpen, open, close, change }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const cart = useContext(CartContext);
  if (!cart) throw new Error('CartProvider is required');
  return cart;
}
