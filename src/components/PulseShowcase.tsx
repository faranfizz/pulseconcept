import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { FLAVORS } from "@/lib/flavors";
import { Button } from "@/components/ui/button";
import { useCart } from "@/components/CartProvider";
import { flyToCart } from "@/lib/fly-to-cart";
import ingredientPieces from "@/lib/ingredient-pieces.json";

// Option A liquid morph: one overlapped ~800ms timeline, transform/opacity
// only (no blur/filter animation), exit and entrance run together so there
// is never an empty frame. The next flavour is fully decoded before the
// transition starts, so nothing loads mid-animation.
const EASE = [0.22, 1, 0.36, 1] as const;
// Bottle settle: slight overshoot past centre, then damped back (no bounce).
const BOTTLE_EASE = [0.22, 1.18, 0.36, 1] as const;
const DURATION = 0.8;
const wrap = (i: number) => (i + FLAVORS.length) % FLAVORS.length;
const imagePreloads = new Map<string, Promise<void>>();

function preloadImage(src: string, priority: "high" | "low" = "low") {
  const cached = imagePreloads.get(src);
  if (cached) return cached;
  const image = new Image();
  image.decoding = "async";
  image.fetchPriority = priority;
  const ready = new Promise<void>(resolve => {
    const finish = () => {
      if (image.complete && image.naturalWidth > 0 && typeof image.decode === "function") {
        void image.decode().catch(() => undefined).then(() => resolve());
      } else resolve();
    };
    image.onload = finish;
    image.onerror = () => resolve();
    image.src = src;
    if (image.complete) finish();
  });
  imagePreloads.set(src, ready);
  return ready;
}

// Bottles are tiny (35-39KB) and the hero: always highest priority,
// never queued behind pieces/splash decode.
function preloadBottle(index: number, priority: "high" | "low" = "low") {
  return preloadImage(FLAVORS[index].bottleImage, priority);
}
let liteMode = false;
function preloadFlavorLayers(index: number) {
  const item = FLAVORS[index];
  const pieces = ingredientPieces[item.id as keyof typeof ingredientPieces].pieces
    .filter(piece => !liteMode || piece.kind !== "piece")
    .map(piece => preloadImage(liteMode && piece.kind === "base" ? liteBaseSrc(item.id) : piece.src, "low"));
  return Promise.all([...pieces, preloadImage(item.splashImage, "low")]);
}
function liteBaseSrc(flavorId: string) {
  return `/assets/optimized-v3/pieces/${flavorId}-base-lite.webp`;
}
function preloadFlavor(index: number) {
  return Promise.all([preloadBottle(index), preloadFlavorLayers(index)]);
}

type IdleWindow = Window & {
  requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
  cancelIdleCallback?: (handle: number) => void;
};

function scheduleIdle(callback: () => void) {
  const w = window as IdleWindow;
  if (w.requestIdleCallback) {
    const handle = w.requestIdleCallback(callback, { timeout: 700 });
    return () => w.cancelIdleCallback?.(handle);
  }
  const handle = window.setTimeout(callback, 900);
  return () => window.clearTimeout(handle);
}


// Separated ingredient pieces from one sprite sheet per flavour.
// Float is CSS transform-only; scatter/settle is framer transform/opacity.
// No blur, drop-shadow or backdrop-filter anywhere on pieces.
function IngredientPieces({ flavorId, direction, reduced, lite }: { flavorId: string; direction: number; reduced: boolean; lite: boolean }) {
  const data = ingredientPieces[flavorId as keyof typeof ingredientPieces];
  if (!data) return null;
  return (
    <div
      className="pulse-ingredient-pieces relative w-full"
      style={{ aspectRatio: `${data.canvasW} / ${data.canvasH}` }}
    >
      {data.pieces.filter(piece => !lite || piece.kind !== "piece").map((piece, i) => {
        const isBase = piece.kind === "base";
        const amp = isBase ? 0.25 : 1;
        return (
          <motion.div
            key={i}
            className="pulse-ingredient-piece absolute"
            style={{
              left: `${(piece.x / data.canvasW) * 100}%`,
              top: `${(piece.y / data.canvasH) * 100}%`,
              width: `${(piece.w / data.canvasW) * 100}%`,
              height: `${(piece.h / data.canvasH) * 100}%`,
            }}
            initial={reduced ? false : {
              opacity: 0,
              x: piece.cx * 120 + direction * 46,
              y: piece.cy * 84,
              rotate: piece.cx * 10,
            }}
            animate={{ opacity: 1, x: 0, y: 0, rotate: 0 }}
            exit={{
              opacity: 0,
              x: piece.cx * 130 - direction * 52,
              y: piece.cy * 92 - 10,
              rotate: piece.cx * -12,
              transition: { duration: reduced ? 0 : 0.62, delay: reduced ? 0 : i * 0.012, ease: EASE },
            }}
            transition={{ duration: reduced ? 0 : 0.72, delay: reduced ? 0 : 0.04 + i * 0.018, ease: EASE }}
          >
            <img
              src={lite && piece.kind === "base" ? liteBaseSrc(flavorId) : piece.src}
              alt=""
              draggable={false}
              decoding="async"
              className="pulse-ingredient-float block h-full w-full"
              style={{
                animationDuration: `${5.6 + (i % 5) * 0.95}s`,
                animationDelay: `${-i * 0.83}s`,
                ["--fx" as string]: `${(((i * 37) % 9) - 4) * amp}px`,
                ["--fy" as string]: `${-(4 + (i % 4) * 2.2) * amp}px`,
                ["--fr" as string]: `${((i % 5) - 2) * 0.55 * amp}deg`,
              }}
            />
          </motion.div>
        );
      })}
    </div>
  );
}

export function PulseShowcase() {
  const [active, setActive] = useState(0);
  const [direction, setDirection] = useState(1);
  const [readyFlavors, setReadyFlavors] = useState<ReadonlySet<string>>(new Set());
  const [tabHidden, setTabHidden] = useState(false);
  // Adaptive lite tier for low-end hardware (e.g. 4GB RAM laptops):
  // fewer merged pieces, no grain/aura/backdrop, no piece float or
  // magnetic tilt. Full look stays on capable devices.
  const [lite, setLite] = useState(false);
  useEffect(() => {
    const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
    const enable = () => { liteMode = true; setLite(true); };
    if ((nav.deviceMemory !== undefined && nav.deviceMemory <= 4) || nav.connection?.saveData) { enable(); return; }
    // Measured fallback: sample frame times; downgrade if struggling.
    let frames = 0; let slow = 0; let last = performance.now(); let raf = 0;
    const sample = (now: number) => {
      if (now - last > 34) slow++;
      last = now; frames++;
      if (frames < 90) raf = requestAnimationFrame(sample);
      else if (slow > 18) enable();
    };
    const start = window.setTimeout(() => { last = performance.now(); raf = requestAnimationFrame(sample); }, 1200);
    return () => { window.clearTimeout(start); cancelAnimationFrame(raf); };
  }, []);
  useEffect(() => {
    const onVis = () => setTabHidden(document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);
  const cart = useCart();
  const reduced = useReducedMotion();
  const sectionRef = useRef<HTMLElement | null>(null);
  const lockRef = useRef(false);
  const activeRef = useRef(0);
  const swipeAtRef = useRef(0);
  const tiltRef = useRef<HTMLDivElement | null>(null);
  const tiltState = useRef({ tx: 0, ty: 0, cx: 0, cy: 0, raf: 0, leaving: false });

  // Magnetic tilt: spring-lerped toward cursor, slow return on leave.
  // Transform written directly to the tilt wrapper (no React re-render).
  const runTilt = useCallback(() => {
    const st = tiltState.current;
    if (st.raf) return;
    const step = () => {
      const k = st.leaving ? 0.045 : 0.085;
      st.cx += (st.tx - st.cx) * k;
      st.cy += (st.ty - st.cy) * k;
      const el = tiltRef.current;
      if (el) el.style.transform = `rotateX(${st.cy.toFixed(3)}deg) rotateY(${st.cx.toFixed(3)}deg)`;
      if (Math.abs(st.tx - st.cx) > 0.01 || Math.abs(st.ty - st.cy) > 0.01) {
        st.raf = requestAnimationFrame(step);
      } else {
        st.raf = 0;
        if (el && st.tx === 0 && st.ty === 0) el.style.transform = "";
      }
    };
    st.raf = requestAnimationFrame(step);
  }, []);

  const onScenePointerMove = useCallback((e: React.PointerEvent) => {
    if (reduced || liteMode || e.pointerType === "touch") return;
    const section = sectionRef.current;
    if (!section) return;
    const rect = section.getBoundingClientRect();
    const nx = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width - 0.5) * 2));
    const ny = Math.max(-1, Math.min(1, ((e.clientY - rect.top) / rect.height - 0.5) * 2));
    const st = tiltState.current;
    st.leaving = false;
    st.tx = nx * 5;
    st.ty = -ny * 3.5;
    section.style.setProperty("--sheen-x", `${((nx + 1) / 2) * 100}%`);
    section.style.setProperty("--sheen-y", `${((ny + 1) / 2) * 100}%`);
    runTilt();
  }, [reduced, runTilt]);

  const onScenePointerLeave = useCallback(() => {
    const st = tiltState.current;
    st.leaving = true;
    st.tx = 0;
    st.ty = 0;
    runTilt();
  }, [runTilt]);

  useEffect(() => () => cancelAnimationFrame(tiltState.current.raf), []);

  // First paint: only the first flavour (matcha), decoded before its
  // ingredient layer reveals. Neighbours warm one at a time on idle.
  useEffect(() => {
    let cancelled = false;
    let cancelIdle: (() => void) | undefined;
    // All four bottles first (small, hero), layers after.
    void Promise.all(FLAVORS.map((_, i) => preloadBottle(i, i === 0 ? "high" : "low")));
    void preloadFlavor(0).then(() => {
      if (cancelled) return;
      setReadyFlavors(prev => prev.has(FLAVORS[0].id) ? prev : new Set([...prev, FLAVORS[0].id]));
      const warmOrder = [1, FLAVORS.length - 1, 2].filter(
        (i, pos, arr) => i > 0 && i < FLAVORS.length && arr.indexOf(i) === pos,
      );
      const warmNext = async (pos: number): Promise<void> => {
        if (cancelled || pos >= warmOrder.length) return;
        await preloadFlavorLayers(warmOrder[pos]);
        if (cancelled) return;
        setReadyFlavors(prev => prev.has(FLAVORS[warmOrder[pos]].id) ? prev : new Set([...prev, FLAVORS[warmOrder[pos]].id]));
        cancelIdle = scheduleIdle(() => { void warmNext(pos + 1); });
      };
      cancelIdle = scheduleIdle(() => { void warmNext(0); });
    });
    return () => { cancelled = true; cancelIdle?.(); };
  }, []);

  const go = useCallback(async (dir: number, to?: number) => {
    if (lockRef.current) return;
    const current = activeRef.current;
    const next = to === undefined ? wrap(current + dir) : wrap(to);
    if (next === current) return;
    const travel = to === undefined ? dir : (next > current ? 1 : -1);
    lockRef.current = true;
    // Only the bottle gates the morph; pieces/splash warm in background
    // and fade in staggered, so a slow layer never delays the bottle.
    void preloadFlavorLayers(next).then(() =>
      setReadyFlavors(prev => prev.has(FLAVORS[next].id) ? prev : new Set([...prev, FLAVORS[next].id])));
    await preloadBottle(next, "high");
    setDirection(travel);
    activeRef.current = next;
    sectionRef.current?.classList.add("is-transitioning");
    setActive(next);
    window.setTimeout(() => { lockRef.current = false; sectionRef.current?.classList.remove("is-transitioning"); }, reduced ? 0 : DURATION * 1000);
  }, [reduced]);

  // Keyboard
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && (e.target.matches("input, textarea, select") || e.target.isContentEditable)) return;
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        void go(e.key === "ArrowRight" ? 1 : -1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  // Mouse wheel / trackpad: one deliberate scroll = one flavour.
  // Momentum tail is swallowed by a cooldown that wheel events extend.
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    let accum = 0;
    let lastAt = 0;
    let cooldownUntil = 0;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const now = performance.now();
      if (now < cooldownUntil || lockRef.current) {
        // Extend the quiet window while momentum keeps firing (capped).
        cooldownUntil = Math.min(Math.max(cooldownUntil, now + 140), now + 1100);
        accum = 0;
        lastAt = now;
        return;
      }
      if (now - lastAt > 160) accum = 0;
      lastAt = now;
      accum += e.deltaY;
      if (Math.abs(accum) >= 48) {
        const dir = accum > 0 ? 1 : -1;
        accum = 0;
        cooldownUntil = now + (reduced ? 350 : DURATION * 1000 + 300);
        void go(dir);
      }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [go, reduced]);

  // Touch swipe (horizontal or vertical), tap on bottle still adds to cart.
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    let startX = 0;
    let startY = 0;
    const onStart = (e: TouchEvent) => {
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
    };
    const onEnd = (e: TouchEvent) => {
      const dx = e.changedTouches[0].clientX - startX;
      const dy = e.changedTouches[0].clientY - startY;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 48) return;
      swipeAtRef.current = performance.now();
      const dir = Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? 1 : -1) : (dy < 0 ? 1 : -1);
      void go(dir);
    };
    el.addEventListener("touchstart", onStart, { passive: true });
    el.addEventListener("touchend", onEnd, { passive: true });
    return () => {
      el.removeEventListener("touchstart", onStart);
      el.removeEventListener("touchend", onEnd);
    };
  }, [go]);

  const flavor = FLAVORS[active];
  if (!flavor) return null;
  const add = async () => {
    if (performance.now() - swipeAtRef.current < 400) return;
    if (cart.loading || cart.busy) return;
    const bottleImg = sectionRef.current?.querySelector<HTMLImageElement>(".bottle-image") ?? null;
    // Flight starts on the click itself. Cart state settles while the
    // bottle is in the air, and the toast waits until it has landed,
    // so nothing competes with the fall for frames.
    flyToCart(bottleImg, flavor.accentColor);
    // Cart state and toast land with the bottle, not during the fall.
    window.setTimeout(() => {
      void cart.change(flavor.id, 1).then((ok) => {
        if (ok) toast.success(`${flavor.name} added to your cart`);
      });
    }, 800);
  };

  const t = (delay: number, duration: number) => ({
    duration: reduced ? 0 : duration,
    delay: reduced ? 0 : delay,
    ease: EASE,
  });

  return (
    <section
      ref={sectionRef}
      onPointerMove={onScenePointerMove}
      onPointerLeave={onScenePointerLeave}
      id="flavours"
      data-flavor={flavor.id}
      className={`pulse-stage pulse-cinema relative h-dvh w-full overflow-hidden font-sans text-white select-none${tabHidden ? " is-tab-hidden" : ""}${lite ? " is-lite" : ""}`}
    >
      {/* Glow: stacked gradients crossfading */}
      <AnimatePresence initial={false} custom={direction}>
        <motion.div
          key={flavor.id + "-bg"}
          className="pulse-cinema-bg-layer pointer-events-none absolute inset-0"
          style={{ background: `radial-gradient(ellipse at 50% 45%, ${flavor.glowColor} 0%, #100807 72%)` }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={t(0, 0.7)}
        />
      </AnimatePresence>
      <div className="pulse-cinema-vignette pointer-events-none absolute inset-0" />
      <AnimatePresence initial={false} custom={direction}>
        <motion.div
          key={flavor.id + "-aura"}
          className="pulse-cinema-aura-layer pointer-events-none absolute inset-0"
          style={{ background: `radial-gradient(ellipse at 50% 54%, ${flavor.glowColor} 0%, transparent 62%)` }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.38 }}
          exit={{ opacity: 0 }}
          transition={t(0, 0.7)}
        />
      </AnimatePresence>
      <div className="pulse-cinema-grain pointer-events-none absolute inset-0" />

      <div className="pulse-cinema-scene absolute inset-0">
        {/* Splash morph */}
        <div className="pulse-cinema-splash absolute inset-0 pointer-events-none" aria-hidden="true">
          <AnimatePresence initial={false} custom={direction}>
            <motion.div
              key={flavor.id + "-splash"}
              className="pulse-cinema-splash-layer absolute inset-0"
              initial={reduced ? false : lite ? { opacity: 0 } : { opacity: 0, scale: 0.94, x: direction * 36 }}
              animate={{ opacity: 1, scale: 1, x: 0 }}
              exit={lite ? { opacity: 0 } : { opacity: 0, scale: 1.07, x: direction * -36 }}
              transition={t(0, 0.75)}
            >
              <img src={flavor.splashImage} alt="" draggable={false} decoding="async" fetchPriority="low" />
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Ingredients drift */}
        <div className="pulse-cinema-ingredient-particles pointer-events-none absolute inset-0 z-[2] flex items-center justify-center" aria-hidden="true">
          <div className="relative h-[min(63.6vw,50.7vh)] w-[min(63.6vw,50.7vh)] max-w-[798px] sm:h-[min(63.6vw,55.1vh)] sm:w-[min(63.6vw,55.1vh)]">
            <AnimatePresence initial={false} custom={direction}>
              {readyFlavors.has(flavor.id) && (
                <motion.div
                  key={flavor.id + "-ingredients"}
                  className="absolute inset-0 flex items-center justify-center"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, transition: t(0.45, 0.3) }}
                  transition={t(0, 0.25)}
                >
                  <IngredientPieces flavorId={flavor.id} direction={direction} reduced={!!reduced} lite={lite} />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Headline slide (text/font untouched, wrapper moves) */}
        <div className="pulse-cinema-heading pointer-events-none absolute">
          <AnimatePresence initial={false} custom={direction} mode="popLayout">
            <motion.h1
              key={flavor.id + "-headline"}
              aria-label={flavor.headline}
              style={{ color: flavor.id === "vanilla" ? "#E6CE9F" : flavor.accentColor }}
              initial={reduced ? false : { opacity: 0, x: direction * 72 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: direction * -72, transition: t(0, 0.45) }}
              transition={t(0.12, 0.62)}
            >
              {flavor.headline}
            </motion.h1>
          </AnimatePresence>
        </div>

        {/* Info last */}
        <AnimatePresence initial={false} custom={direction}>
          <motion.aside
            key={flavor.id + "-info"}
            className="pulse-cinema-info absolute"
            style={{ color: flavor.accentColor }}
            initial={reduced ? false : { opacity: 0, x: direction * 36, y: 10 }}
            animate={{ opacity: 1, x: 0, y: 0 }}
            exit={{ opacity: 0, x: direction * -36, y: -6, transition: t(0, 0.3) }}
            transition={t(0.38, 0.42)}
          >
            <div className="pulse-cinema-info-description-stack">
              <p className="pulse-cinema-info-description" style={{ color: flavor.accentColor }}>{flavor.description}</p>
            </div>
            <span className="pulse-cinema-info-divider" aria-hidden="true" />
            <div className="pulse-cinema-info-macros" style={{ color: flavor.accentColor }}>
              <div><strong>{flavor.protein}<small>g</small></strong><span>PROTEIN</span></div>
              <div><strong>{flavor.caffeine}<small>mg</small></strong><span>CAFFEINE</span></div>
              <div><strong>{flavor.calories}</strong><span>KCAL</span></div>
            </div>
          </motion.aside>
        </AnimatePresence>

        {/* Bottle travels, settles at exactly 25deg (inner wrapper) */}
        <div className="pulse-cinema-product pointer-events-none absolute inset-0">
          <button
            type="button"
            aria-label="Add to cart"
            aria-busy={cart.busy}
            disabled={cart.loading || cart.busy}
            onClick={add}
            className="pulse-cinema-bottle absolute pointer-events-auto"
          >
            <div
              className="pulse-cinema-bottle-shadow pointer-events-none absolute bottom-[7%] left-1/2 z-0 h-[6%] w-[44%] -translate-x-1/2 rounded-[50%]"
              aria-hidden="true"
            />
            <AnimatePresence initial={false} custom={direction}>
              <motion.div
                key={flavor.id + "-bottle"}
                className="pulse-cinema-bottle-art absolute inset-0 z-[1]"
                initial={reduced ? false : { opacity: 0, x: direction * 170, y: 26, rotate: direction * -7, scale: 0.96 }}
                animate={{ opacity: 1, x: 0, y: 0, rotate: 0, scale: 1 }}
                exit={{ opacity: 0, x: direction * -170, y: -14, rotate: direction * 7, scale: 0.96 }}
                transition={{ duration: reduced ? 0 : 0.74, delay: reduced ? 0 : 0.06, ease: BOTTLE_EASE }}
              >
                <div ref={tiltRef} className="pulse-bottle-tilt absolute inset-0">
                  <div className="pulse-bottle-float absolute inset-0">
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="relative w-[min(34vw,500px)] aspect-[3/4] max-w-full" style={{
                        transform: `translateY(${flavor.bottleOffsetY}%) scaleX(${flavor.bottleScaleX}) scaleY(${flavor.bottleScaleY}) rotate(25deg)`,
                        transformOrigin: "50% 50%",
                      }}>
                        <img src={flavor.bottleImage} alt={`PULSE ${flavor.name}`}
                          width={768} height={1024} draggable={false} decoding="async" loading="eager" fetchPriority="high"
                          className="bottle-image h-full w-full object-contain"
                        />
                        <div className="pulse-bottle-sheen pointer-events-none absolute inset-0" aria-hidden="true"
                          style={{
                            WebkitMaskImage: "url(" + flavor.bottleImage + ")",
                            maskImage: "url(" + flavor.bottleImage + ")",
                            WebkitMaskSize: "100% 100%", maskSize: "100% 100%",
                            WebkitMaskRepeat: "no-repeat", maskRepeat: "no-repeat",
                          }} />
                        <span className="pulse-bottle-add-circle" aria-hidden="true">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" focusable="false">
                            <g transform="translate(-1.7 1.9) scale(0.9)">
                              <circle cx="8" cy="21" r="1" />
                              <circle cx="19" cy="21" r="1" />
                              <path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12" />
                            </g>
                            <path d="M19.3 1.8v4.8M16.9 4.2h4.8" strokeWidth="2.1" />
                          </svg>
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </button>
          <AnimatePresence initial={false}>
            <motion.div
              key={flavor.id + "-light"}
              className="pulse-cinema-bottle-light"
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.3 }}
              exit={{ opacity: 0 }}
              transition={t(0, 0.7)}
              style={{ background: `radial-gradient(ellipse, ${flavor.accentColor}, transparent 68%)` }}
            />
          </AnimatePresence>
        </div>
      </div>

      {/* Bottom nav: minimal pulse/ECG line, no pill, no counter */}
      <motion.div
        initial={reduced ? false : { opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.55, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        className="pulse-cinema-bottom absolute inset-x-0 bottom-0 z-30 flex flex-col items-center"
      >
        <nav className="pulse-ecg-nav" aria-label="Flavours">
          <Button variant="ghost" size="icon" aria-label="Previous flavour" onClick={() => void go(-1)} className="pulse-ecg-arrow">
            <ChevronLeft className="size-4" />
          </Button>
          <div className="pulse-ecg-track">
            <svg className="pulse-ecg-svg" viewBox="0 0 280 32" fill="none" aria-hidden="true" preserveAspectRatio="none">
              {FLAVORS.map((item, i) => {
                const x = i * 70;
                const isActive = i === active;
                return (
                  <path
                    key={item.id}
                    className={isActive ? "pulse-ecg-seg is-active" : "pulse-ecg-seg"}
                    d={`M ${x} 16 L ${x + 22} 16 L ${x + 30} 16 L ${x + 36} 4 L ${x + 43} 27 L ${x + 48} 16 L ${x + 70} 16`}
                    stroke={isActive ? flavor.accentColor : "rgba(255,255,255,.28)"}
                    strokeWidth={isActive ? 2.4 : 1.4}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    style={{ color: flavor.accentColor }}
                  />
                );
              })}
            </svg>
            <div className="pulse-ecg-buttons">
              {FLAVORS.map((item, i) => (
                <button
                  key={item.id}
                  type="button"
                  aria-label={`Show ${item.name}`}
                  aria-current={i === active ? "true" : undefined}
                  onClick={() => void go(i > active ? 1 : -1, i)}
                />
              ))}
            </div>
          </div>
          <Button variant="ghost" size="icon" aria-label="Next flavour" onClick={() => void go(1)} className="pulse-ecg-arrow">
            <ChevronRight className="size-4" />
          </Button>
        </nav>
      </motion.div>
    </section>
  );
}
