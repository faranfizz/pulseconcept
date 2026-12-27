/** Sends a bottle into the cart, then bursts a small citrus-coloured splash at the destination. */
export function flyToCart(source: HTMLImageElement | null, accent = "#ff9b45") {
  const target = document.querySelector<HTMLElement>("[data-cart-target]");
  if (!target) return;
  if (!source || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    target.animate([{ transform: "scale(1)" }, { transform: "scale(1.16)" }, { transform: "scale(1)" }], { duration: 240 });
    return;
  }
  const from = source.getBoundingClientRect();
  const to = target.getBoundingClientRect();
  const ghost = source.cloneNode() as HTMLImageElement;
  Object.assign(ghost.style, {
    position: "fixed", left: `${from.left}px`, top: `${from.top}px`,
    width: `${from.width}px`, height: `${from.height}px`, zIndex: "80",
    pointerEvents: "none", objectFit: "contain",
  });
  document.body.appendChild(ghost);
  const dx = to.left + to.width / 2 - (from.left + from.width / 2);
  const dy = to.top + to.height / 2 - (from.top + from.height / 2);
  ghost.animate([
    { transform: "translate(0,0) scale(1) rotate(25deg)", opacity: 1 },
    { transform: `translate(${dx * .55}px,${dy * .35 - 80}px) scale(.45) rotate(8deg)`, opacity: 1, offset: .55 },
    { transform: `translate(${dx}px,${dy}px) scale(.05) rotate(-12deg)`, opacity: .15 },
  ], { duration: 700, easing: "cubic-bezier(.6,-.05,.3,1)" }).finished.then(() => {
    ghost.remove();
    const rect = target.getBoundingClientRect();
    const splash = document.createElement("span");
    Object.assign(splash.style, {
      position: "fixed", left: `${rect.left + rect.width / 2}px`, top: `${rect.top + rect.height / 2}px`,
      width: "12px", height: "12px", borderRadius: "50%", pointerEvents: "none",
      zIndex: "100", background: `radial-gradient(circle, #fff3d9 0 18%, ${accent} 42%, transparent 72%)`,
      boxShadow: `0 0 18px ${accent}`,
    });
    document.body.appendChild(splash);
    splash.animate([
      { transform: "translate(-50%,-50%) scale(.15)", opacity: 1 },
      { transform: "translate(-50%,-50%) scale(4.5)", opacity: 0 },
    ], { duration: 480, easing: "cubic-bezier(.16,1,.3,1)" }).finished.then(() => splash.remove());
    const cartIcon = target.querySelector(".pulse-cart-icon");
    if (cartIcon) cartIcon.animate([{ transform: "scale(1) rotate(0)" }, { transform: "scale(1.3) rotate(-9deg)" }, { transform: "scale(1) rotate(0)" }], { duration: 420, easing: "ease-out" });
    target.animate([{ transform: "scale(1)" }, { transform: "scale(1.16)" }, { transform: "scale(1)" }], { duration: 360 });
  });
}
