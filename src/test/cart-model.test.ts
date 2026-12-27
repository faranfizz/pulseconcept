import { describe, expect, it } from 'vitest';
import { cartCount, changeQuantity } from '@/lib/cart-model';
describe('PULSE cart quantities', () => {
 it('adding one bottle increments the cart by one', () => { expect(cartCount(changeQuantity([{flavor_id:'matcha',quantity:2}], 'matcha',1))).toBe(3); });
 it('removing a flavor removes its bottles', () => { expect(changeQuantity([{flavor_id:'vanilla',quantity:2}], 'vanilla',-99)).toEqual([]); });
 it('decreasing one leaves other flavors untouched', () => { expect(changeQuantity([{flavor_id:'matcha',quantity:2},{flavor_id:'vanilla',quantity:1}], 'matcha',-1)).toEqual([{flavor_id:'vanilla',quantity:1},{flavor_id:'matcha',quantity:1}]); });
});
