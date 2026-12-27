export type CartItem = { flavor_id: string; quantity: number };
export const cartCount = (items: CartItem[]) => items.reduce((sum, item) => sum + item.quantity, 0);
export function changeQuantity(items: CartItem[], id: string, delta: number): CartItem[] {
  const quantity = Math.max(0, Math.min(99, (items.find(item => item.flavor_id === id)?.quantity ?? 0) + delta));
  return [...items.filter(item => item.flavor_id !== id), ...(quantity ? [{ flavor_id: id, quantity }] : [])];
}
