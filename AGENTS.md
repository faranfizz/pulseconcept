# PULSE notes

- Flavour data lives in src/lib/flavors.ts. The showcase, cart and WHY PULSE
  page all read from it.
- The home showcase is one full screen stage. Flavours change on scroll,
  swipe and arrow keys, with ingredient pieces scattering between scenes.
- The cart is local. CartProvider keeps items in localStorage and the panel
  slides in over the page. Checkout is concept only.
- WHY PULSE is one pinned continuous flavour scroll with the bottle dive
  zoom. Lite mode keeps the same pinned scroll, just cheaper to render.
- Flavour headlines and copy are final. Do not rewrite them.
