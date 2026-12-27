/** Drops a bottle into the bottom cart: it lifts off the scene, arcs
 *  over, then falls with gravity, rotating and shrinking as it lands.
 *  The cart squashes under the weight and the count badge pops. */
export function flyToCart(source: HTMLImageElement | null, accent = "#ff9b45") {
  const target = document.querySelector<HTMLElement>("[data-cart-target]");
  if (!target) return;
  const land = () => {
    target.animate(
      [
        { transform: "scale(1, 1)" },
        { transform: "scale(1.16, .8)", offset: .32 },
        { transform: "scale(.93, 1.09)", offset: .58 },
        { transform: "scale(1.04, .97)", offset: .8 },
        { transform: "scale(1, 1)" },
      ],
      { duration: 520, easing: "ease-out" },
    );
    const badge = target.querySelector<HTMLElement>(".pulse-bottom-cart-count");
    if (badge) {
      badge.animate(
        [
          { transform: "scale(.3)" },
          { transform: "scale(1.45)", offset: .55 },
          { transform: "scale(1)" },
        ],
        { duration: 420, easing: "cubic-bezier(.2,1.4,.36,1)" },
      );
    }
  };
  if (!source || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    land();
    return;
  }
  const lite = Boolean(document.querySelector("#flavours.is-lite"));
  const from = source.getBoundingClientRect();
  const to = target.getBoundingClientRect();
  const ghost = source.cloneNode() as HTMLImageElement;
  ghost.className = "pulse-fly-ghost";
  Object.assign(ghost.style, {
    position: "fixed", left: `${from.left}px`, top: `${from.top}px`,
    width: `${from.width}px`, height: `${from.height}px`, zIndex: "80",
    pointerEvents: "none", objectFit: "contain",
    transformOrigin: "50% 62%",
    filter: "drop-shadow(0 18px 24px rgb(0 0 0 / 35%))",
  });
  document.body.appendChild(ghost);
  const dx = to.left + to.width / 2 - (from.left + from.width / 2);
  const dy = to.top + to.height / 2 - (from.top + from.height / 2);
  const apex = Math.min(-115, dy * .15 - 175);
  ghost.animate(
    [
      { transform: "translate(0, 0) scale(1) rotate(25deg)", opacity: 1, easing: "cubic-bezier(.2,.7,.3,1)" },
      // Lift off, straightening a little as it leaves the scene.
      { transform: `translate(${dx * .12}px, -34px) scale(.9) rotate(16deg)`, opacity: 1, offset: .18, easing: "cubic-bezier(.3,.6,.4,1)" },
      // Top of the arc, hanging for a beat before gravity takes it.
      { transform: `translate(${dx * .52}px, ${apex}px) scale(.48) rotate(2deg)`, opacity: 1, offset: .46, easing: "cubic-bezier(.55,0,.85,.45)" },
      // The fall: accelerating down, tipping forward as it drops in.
      { transform: `translate(${dx * .88}px, ${dy * .66}px) scale(.24) rotate(-9deg)`, opacity: 1, offset: .78, easing: "cubic-bezier(.6,0,.9,.5)" },
      { transform: `translate(${dx}px, ${dy - 10}px) scale(.13) rotate(-3deg)`, opacity: .95, offset: .93, easing: "ease-in" },
      { transform: `translate(${dx}px, ${dy + 6}px) scale(.06) rotate(0deg)`, opacity: 0 },
    ],
    { duration: lite ? 680 : 880 },
  ).finished.then(() => {
    ghost.remove();
    land();
    if (lite) return;
    const rect = target.getBoundingClientRect();
    const splash = document.createElement("span");
    Object.assign(splash.style, {
      position: "fixed", left: `${rect.left + rect.width / 2}px`, top: `${rect.top + 6}px`,
      width: "12px", height: "12px", borderRadius: "50%", pointerEvents: "none",
      zIndex: "100", background: `radial-gradient(circle, #fff3d9 0 18%, ${accent} 42%, transparent 72%)`,
      boxShadow: `0 0 18px ${accent}`,
    });
    document.body.appendChild(splash);
    splash.animate(
      [
        { transform: "translate(-50%,-50%) scale(.15)", opacity: 1 },
        { transform: "translate(-50%,-50%) scale(4.2)", opacity: 0 },
      ],
      { duration: 460, easing: "cubic-bezier(.16,1,.3,1)" },
    ).finished.then(() => splash.remove());
  });
}
