/** Drops a bottle into the bottom cart in one continuous throw: it lifts
 *  off keeping its tilt, arcs over, then gravity pulls it down into the
 *  cart, tipping forward as it lands. The cart squashes under the weight
 *  and the count badge pops.
 *
 *  Smoothness rules: the flying clone is a small pre-rendered canvas, the
 *  motion is one sampled physics curve (no segmented easings, no hang),
 *  and only transform and opacity animate. No filters, no shadows. */
export function flyToCart(source: HTMLImageElement | null, accent = "#ff9b45") {
  const target = document.querySelector<HTMLElement>("[data-cart-target]");
  if (!target) return;
  const land = () => {
    target.animate(
      [
        { transform: "scale(1, 1)" },
        { transform: "scale(1.14, .82)", offset: .3 },
        { transform: "scale(.94, 1.08)", offset: .56 },
        { transform: "scale(1.03, .98)", offset: .8 },
        { transform: "scale(1, 1)" },
      ],
      { duration: 480, easing: "ease-out" },
    );
    const badge = target.querySelector<HTMLElement>(".pulse-bottom-cart-count");
    if (badge) {
      badge.animate(
        [
          { transform: "scale(.3)" },
          { transform: "scale(1.4)", offset: .55 },
          { transform: "scale(1)" },
        ],
        { duration: 400, easing: "cubic-bezier(.2,1.4,.36,1)" },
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
  const cx = from.left + from.width / 2;
  const cy = from.top + from.height / 2;
  const dx = to.left + to.width / 2 - cx;
  const dy = to.top + to.height / 2 - cy;

  // Small pre-rendered clone. Painting a 722px image with a drop shadow
  // every frame is what made the old fall lag on low end laptops.
  const ghostW = 300;
  const ghostH = Math.round(ghostW * (from.height / from.width));
  const ghost = document.createElement("canvas");
  ghost.width = ghostW;
  ghost.height = ghostH;
  const ctx = ghost.getContext("2d");
  if (ctx && source.complete && source.naturalWidth > 0) {
    ctx.drawImage(source, 0, 0, ghostW, ghostH);
  }
  ghost.className = "pulse-fly-ghost";
  Object.assign(ghost.style, {
    position: "fixed",
    left: `${cx - ghostW / 2}px`,
    top: `${cy - ghostH / 2}px`,
    width: `${ghostW}px`,
    height: `${ghostH}px`,
    zIndex: "80",
    pointerEvents: "none",
    transformOrigin: "50% 58%",
    willChange: "transform, opacity",
    contain: "strict",
  });
  document.body.appendChild(ghost);
  // The scene holds still for the throw so the fall gets the frame budget.
  document.body.classList.add("pulse-flying");

  // One continuous throw, sampled densely so there are no easing seams.
  // x travels with a gentle ease, y is a real arc: up fast, weightless
  // for an instant at the top, then accelerating down under gravity.
  // The bottle keeps most of its 25 degree tilt through the arc and
  // only tips forward in the last stretch of the fall.
  const startScale = from.width / ghostW;
  const endScale = 46 / ghostW;
  const lift = Math.min(210, Math.max(120, Math.abs(dx) * .28));
  const steps = 28;
  const frames: Keyframe[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = dx * (t * t * (3 - 2 * t) * .35 + t * .65);
    const arc = Math.sin(Math.PI * Math.pow(t, .82));
    const y = dy * Math.pow(t, 2.35) - lift * arc * (1 - t * .25);
    const scale = startScale * Math.pow(endScale / startScale, Math.pow(t, 1.25));
    const tip = Math.max(0, (t - .62) / .38);
    const rotate = 25 - 7 * Math.sin(Math.PI * Math.min(t * 1.15, 1)) - 33 * tip * tip;
    frames.push({
      transform: `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${scale.toFixed(3)}) rotate(${rotate.toFixed(1)}deg)`,
      opacity: t > .94 ? String(1 - (t - .94) / .06) : "1",
      offset: t,
    });
  }
  ghost
    .animate(frames, { duration: lite ? 780 : 900, easing: "linear", fill: "forwards" })
    .finished.then(() => {
      ghost.remove();
      document.body.classList.remove("pulse-flying");
      land();
      if (lite) return;
      const rect = target.getBoundingClientRect();
      const splash = document.createElement("span");
      Object.assign(splash.style, {
        position: "fixed",
        left: `${rect.left + rect.width / 2}px`,
        top: `${rect.top + 6}px`,
        width: "12px",
        height: "12px",
        borderRadius: "50%",
        pointerEvents: "none",
        zIndex: "100",
        background: `radial-gradient(circle, #fff3d9 0 18%, ${accent} 42%, transparent 72%)`,
        willChange: "transform, opacity",
      });
      document.body.appendChild(splash);
      splash
        .animate(
          [
            { transform: "translate(-50%,-50%) scale(.15)", opacity: 1 },
            { transform: "translate(-50%,-50%) scale(4.2)", opacity: 0 },
          ],
          { duration: 440, easing: "cubic-bezier(.16,1,.3,1)" },
        )
        .finished.then(() => splash.remove());
    })
    .catch(() => { ghost.remove(); document.body.classList.remove("pulse-flying"); });
}
