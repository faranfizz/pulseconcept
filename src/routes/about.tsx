import { createFileRoute, Link } from "@tanstack/react-router";
import { Fragment, useEffect, useRef, useState } from "react";
import { FLAVORS } from "@/lib/flavors";

export const Route = createFileRoute("/about")({
  head: () => ({
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "preload",
        as: "image",
        href: "/assets/optimized-v3/why-bg-matcha.webp",
        fetchPriority: "high",
      },
      {
        rel: "preload",
        as: "image",
        href: "/assets/optimized-v3/matcha-bottle.webp",
        fetchPriority: "high",
      },
      // Every flavour, not just matcha. Lazy images inside hidden
      // layers could stay unloaded until the flip, leaving blank
      // scenes on a cold first scroll. These are small WebPs and
      // this preload lives on the why page only, landing untouched.
      ...[
        "why-bg-mocha",
        "why-bg-raspberry",
        "why-bg-vanilla",
        "mocha-bottle",
        "raspberry-bottle",
        "vanilla-bottle",
      ].map((name) => ({
        rel: "preload",
        as: "image",
        href: `/assets/optimized-v3/${name}.webp`,
        fetchPriority: "low",
      })),
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,700;12..96,800&family=Instrument+Sans:wght@500&display=swap",
      },
    ],
  }),
  component: WhyPulse,
});

// Swap in the Flavour backgrounds here when they land. One path per
// flavour, calm full scene, empty centre. Null uses the colour field below.
const WHY_BACKGROUNDS: Record<string, string | null> = {
  matcha: "/assets/optimized-v3/why-bg-matcha.webp",
  pomegranate: "/assets/optimized-v3/why-bg-mocha.webp",
  "blood-orange": "/assets/optimized-v3/why-bg-raspberry.webp",
  vanilla: "/assets/optimized-v3/why-bg-vanilla.webp",
};

// Flavour transition style swap point. The scrub block below reads this
// name only; replacing the style means replacing that one block.
const WHY_TRANSITION = "bottle-dive-zoom";

const ACCENTS: Record<string, string> = {
  matcha: "#a8d95e",
  pomegranate: "#dda15e",
  "blood-orange": "#ff5c7a",
  vanilla: "#E6CE9F",
};

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (t: number) => {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
};

function MaskedLetters({ text }: { text: string }) {
  return (
    <span aria-label={text} role="text">
      {text.split("").map((ch, i) => (
        <span key={i} className="why-mask" aria-hidden="true">
          <span className="why-mask-inner" style={{ transitionDelay: `${i * 45}ms` }}>
            {ch === " " ? "\u00A0" : ch}
          </span>
        </span>
      ))}
    </span>
  );
}

function Words({ text }: { text: string }) {
  // Real space text nodes between the word spans. A trailing space
  // inside an inline-block span collapses, which left the rendered
  // line with the words stuck together.
  const words = text.split(" ");
  return (
    <>
      {words.map((w, i) => (
        <Fragment key={i}>
          <span className="why3-word" aria-hidden="true">
            {w}
          </span>
          {i < words.length - 1 ? " " : null}
        </Fragment>
      ))}
    </>
  );
}

// Mostly a calm straight line. One small heartbeat spike only at real
// beats: scroll, scroll, pulse. beatAt is the spike centre on a 0 to
// 1000 path, null keeps the segment straight. Every spike sits in the
// empty gap after its text block, never in the place where the text is.
function ecgPath(beatAt: number | null) {
  if (beatAt === null) return "M50 0 L50 1000";
  const y = beatAt;
  return (
    `M50 0 L50 ${y - 34} L43 ${y - 20} L67 ${y - 4} ` +
    `L35 ${y + 16} L50 ${y + 32} L50 1000`
  );
}

function EcgSvg({
  className,
  beatAt = null,
}: {
  className: string;
  beatAt?: number | null;
}) {
  const d = ecgPath(beatAt);
  return (
    <svg
      className={className}
      viewBox="0 0 100 1000"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path className="why3-ecg-base" d={d} />
      <path className="why3-ecg-fill" d={d} />
    </svg>
  );
}

function Spine({
  exit = false,
  beatAt = null,
}: {
  exit?: boolean;
  beatAt?: number | null;
}) {
  return (
    <div className={`why3-spine${exit ? " why3-spine-exit" : ""}`} aria-hidden="true">
      <EcgSvg className="why3-ecg" beatAt={beatAt} />
      <b className="why3-spine-dot" />
    </div>
  );
}

// Existing ingredient layer, reused faint on the empty side of a
// story beat. No new assets, lazy, decorative only.
function Ghost({ src, side }: { src: string; side: "left" | "right" }) {
  return (
    <img
      className={`why3-ghost why3-ghost-${side}`}
      src={src}
      alt=""
      aria-hidden="true"
      loading="lazy"
      decoding="async"
    />
  );
}

type WhyMode = "full" | "lite" | "stacked";

function detectMode(): WhyMode {
  if (typeof window === "undefined") return "full";
  const forceFull = new URLSearchParams(window.location.search).get("full") === "1";
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced) return "stacked";
  if (forceFull) return "full";
  if (window.matchMedia("(max-width: 760px)").matches) return "stacked";
  // Low memory or save-data laptops keep the same pinned continuous
  // flavour dive as full mode, just with lighter layers. Stacking the
  // flavours broke the continuous scroll zoom, so only reduced motion
  // and small screens stack.
  if (
    (nav.deviceMemory !== undefined && nav.deviceMemory <= 4) ||
    !!nav.connection?.saveData
  )
    return "lite";
  return "full";
}

function WhyPulse() {
  const rootRef = useRef<HTMLElement>(null);
  // Start false to match SSR, then flip after mount so the lite class
  // actually applies on small screens and low memory devices.
  const [mode, setMode] = useState<WhyMode>("full");
  const lite = mode !== "full";
  const stacked = mode === "stacked";
  useEffect(() => {
    setMode(detectMode());
  }, []);

  // Cold load fix: flavour backgrounds were lazy, so a first scroll
  // could reach the pin before matcha had even been requested. Decode
  // the first flavour during the story sections, warm the rest on idle.
  useEffect(() => {
    const warm = (src: string) => {
      const img = new Image();
      img.src = src;
      img.decode().catch(() => undefined);
    };
    const first = FLAVORS[0];
    if (WHY_BACKGROUNDS[first.id]) warm(WHY_BACKGROUNDS[first.id] as string);
    warm(first.bottleImage);

    const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
    if (nav.connection?.saveData) return;
    const rest = FLAVORS.slice(1).flatMap((f) =>
      [WHY_BACKGROUNDS[f.id], f.bottleImage].filter(Boolean) as string[],
    );
    let cancelled = false;
    let timer = 0;
    const step = (i: number) => {
      if (cancelled || i >= rest.length) return;
      warm(rest[i]);
      timer = window.setTimeout(() => step(i + 1), 120);
    };
    const idle = window.setTimeout(() => step(0), 150);
    return () => {
      cancelled = true;
      window.clearTimeout(idle);
      window.clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) e.target.classList.add("is-in");
        }),
      { threshold: 0.18 },
    );
    root.querySelectorAll(".why-reveal").forEach((s) => io.observe(s));

    const spines = Array.from(root.querySelectorAll<HTMLElement>(".why3-spine"));
    const wordBlocks = Array.from(root.querySelectorAll<HTMLElement>(".why3-words"));
    const ghosts = Array.from(root.querySelectorAll<HTMLElement>(".why3-ghost"));
    const pin = root.querySelector<HTMLElement>(".why3-pin");
    const sticky = root.querySelector<HTMLElement>(".why3-sticky");
    const layers = Array.from(root.querySelectorAll<HTMLElement>(".why3-layer"));
    const layerParts = layers.map((layer) => ({
      bg: layer.querySelector<HTMLElement>(".why3-bg"),
      bottle: layer.querySelector<HTMLElement>(".why3-bottle"),
      head: layer.querySelector<HTMLElement>(".why3-head"),
    }));
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const beat = root.querySelector<HTMLElement>(".why3-beat");

    let raf = 0;
    let liteCleared = false;
    const scrub = () => {
      const vh = window.innerHeight;
      const focusY = vh * 0.62;

      // The pulse fills each ECG segment and the glowing dot rides the
      // waveform itself as it passes the focus point. The exit segment
      // ends at the Shop the flavours button, so its dot rests there.
      spines.forEach((spine) => {
        const host = spine.parentElement;
        if (!host) return;
        const r = spine.getBoundingClientRect();
        const isExit = spine.classList.contains("why3-spine-exit");
        const raw = (focusY - r.top) / Math.max(1, r.height);
        const p = clamp01(raw);
        const fill = spine.querySelector<SVGPathElement>(".why3-ecg-fill");
        const dot = spine.querySelector<HTMLElement>(".why3-spine-dot");
        if (fill) {
          const len = fill.getTotalLength();
          fill.style.strokeDasharray = String(len);
          fill.style.strokeDashoffset = String(len * (1 - p));
          if (dot) {
            const pt = fill.getPointAtLength(len * p);
            const x = ((pt.x - 50) / 100) * r.width;
            const y = (pt.y / 1000) * r.height;
            dot.style.transform = `translate(calc(-50% + ${x.toFixed(1)}px), ${y.toFixed(1)}px)`;
            dot.style.opacity =
              p > 0.005 && (isExit || raw < 1.12)
                ? String((isExit ? 1 : clamp01((1.12 - raw) / 0.12)) * 0.8)
                : "0";
          }
        }
      });

      // Explore prompt fades as the first flavour takes over.
      const explore = root.querySelector<HTMLElement>(".why3-explore-inner");
      if (explore && pin) {
        const pinTop = pin.getBoundingClientRect().top;
        explore.style.opacity = String(clamp01(pinTop / (vh * 0.55)));
      }

      // Ingredient ghosts drift slowly opposite the text. Transform
      // and opacity only, smaller travel and fainter in lite mode.
      ghosts.forEach((ghost) => {
        const host = ghost.parentElement;
        if (!host) return;
        const r = host.getBoundingClientRect();
        const p = clamp01((vh - r.top) / Math.max(1, vh + r.height));
        const amp = reducedMotion ? 0 : lite ? 26 : 52;
        const y = (0.5 - p) * amp;
        const edge = smooth(p / 0.18) * smooth((1 - p) / 0.18);
        const max = window.innerWidth <= 760 ? 0.14 : lite ? 0.26 : 0.34;
        ghost.style.opacity = String(max * edge);
        ghost.style.transform =
          `translate3d(0, calc(-50% + ${y.toFixed(1)}px), 0) ` +
          `rotate(var(--ghost-rot, 0deg))`;
      });

      // Story lines reveal word by word as the pulse reaches them.
      wordBlocks.forEach((block) => {
        const words = Array.from(block.querySelectorAll<HTMLElement>(".why3-word"));
        const r = block.getBoundingClientRect();
        const p = lite
          ? clamp01((vh * 0.95 - r.top) / (vh * 0.55))
          : clamp01((vh * 0.88 - r.top) / (vh * 0.62));
        const fromLine = block.closest(".why3-beat-right")
          ? -1
          : block.closest(".why3-beat-left")
            ? 1
            : 0;
        words.forEach((w, i) => {
          const t = clamp01(p * (words.length + 2) - i);
          w.style.opacity = String(0.08 + 0.92 * t);
          w.style.transform =
            `translate3d(${((1 - t) * 26 * fromLine).toFixed(1)}px, ` +
            `${((1 - t) * 18).toFixed(1)}px, 0)`;
        });
      });

      if (stacked) {
        // The first paint runs in full mode before stacked detection
        // flips, and the full scrub writes opacity 0 inline on every
        // non-matcha background and bottle. Lite used to return here
        // without clearing those, so only matcha ever showed. Clear
        // them once, then reveal each stacked flavour as it arrives.
        if (!liteCleared) {
          liteCleared = true;
          layers.forEach((layer) => {
            layer.removeAttribute("style");
            layer
              .querySelectorAll<HTMLElement>(
                ".why3-bg, .why3-vignette, .why3-wash, .why3-bottle, .why3-head, .why3-letter",
              )
              .forEach((el) => el.removeAttribute("style"));
          });
        }
        // Lite zoom: the same bottle dive as full mode, scrubbed per
        // stacked section instead of in a pin. Each bottle emerges
        // small, settles, then grows toward the camera and fades as
        // its section leaves and the next flavour rises below it.
        // Transform and opacity only, reversible on scroll up.
        layers.forEach((layer, i) => {
          const r = layer.getBoundingClientRect();
          if (r.top < vh * 0.88) layer.classList.add("is-in");
          const { bg, bottle, head } = layerParts[i];
          const set = (
            el: HTMLElement | null,
            opacity: number,
            transform: string,
          ) => {
            if (!el) return;
            el.style.setProperty("opacity", String(opacity), "important");
            el.style.setProperty("transform", transform, "important");
          };
          if (reducedMotion) {
            set(bg, 1, "none");
            set(bottle, 1, "rotate(16deg)");
            set(head, 1, "none");
            return;
          }
          const p = clamp01((vh - r.top) / Math.max(1, vh + r.height));
          const emerge = smooth((p - 0.03) / 0.29);
          const dive = smooth((p - 0.48) / 0.27);
          const scale = (0.5 + 0.5 * emerge) * (1 + 1.35 * dive);
          const rotate = 4 + 12 * emerge + 12 * dive;
          const bottleOpacity =
            clamp01((p - 0.02) / 0.12) *
            (p < 0.68 ? 1 : clamp01((0.82 - p) / 0.14));
          set(
            bottle,
            bottleOpacity,
            `translate3d(0, ${((1 - emerge) * 5 + dive * 4).toFixed(2)}svh, 0) ` +
              `rotate(${rotate.toFixed(2)}deg) scale(${scale.toFixed(3)})`,
          );
          set(
            bg,
            clamp01(p / 0.14),
            `scale(${(1.1 - 0.07 * emerge + 0.05 * dive).toFixed(3)})`,
          );
          set(
            head,
            clamp01((p - 0.08) / 0.14) *
              (p < 0.55 ? 1 : clamp01((0.72 - p) / 0.17)),
            `translate3d(0, ${((1 - emerge) * 18 - dive * 24).toFixed(1)}px, 0)`,
          );
        });
        return;
      }
      if (!pin || !sticky || !layers.length) return;

      const r = pin.getBoundingClientRect();
      const total = r.height - vh;
      const p = total > 0 ? clamp01(-r.top / total) : 0;
      const rawPos = p * (layers.length - 1);
      const base = Math.min(layers.length - 2, Math.floor(rawPos));
      const frac = rawPos - base;
      // Hold each flavour, send the beat, then flip late in the segment.
      const flip = smooth((frac - 0.58) / 0.42);
      const pos = rawPos >= layers.length - 1 ? layers.length - 1 : base + flip;

      const nearest = FLAVORS[Math.round(pos)];
      sticky.style.setProperty("--why3-accent", ACCENTS[nearest.id]);

      layers.forEach((layer, i) => {
        const d = pos - i;
        const ad = Math.abs(d);
        const fade = clamp01((0.58 - ad) / 0.16);
        layer.style.opacity = "1";
        layer.style.visibility = ad > 1.02 ? "hidden" : "visible";
        // Outgoing bottle dives over the incoming scene.
        layer.style.zIndex = String(d >= 0 ? 14 : 10 - Math.round(ad * 4));

        const bg = layer.querySelector<HTMLElement>(".why3-bg");
        if (bg) {
          const drift = clamp01(1 - ad);
          bg.style.transform =
            mode === "lite"
              ? `scale(${(1.05 - 0.03 * drift).toFixed(3)}) translate3d(0, ${(d * -1.2).toFixed(2)}svh, 0)`
              : `scale(${(1.12 - 0.07 * drift).toFixed(3)}) translate3d(0, ${(d * -2.2).toFixed(2)}svh, 0)`;
          // New background is already in place behind the diving bottle.
          bg.style.opacity = String(
            d < 0 ? smooth(1 + d) : clamp01(1 - Math.max(0, d - 0.25) / 0.55),
          );
        }
        const vignette = layer.querySelector<HTMLElement>(".why3-vignette");
        if (vignette)
          vignette.style.opacity = String(
            d < 0 ? smooth(1 + d) : clamp01(1 - Math.max(0, d - 0.25) / 0.55),
          );

        const wash = layer.querySelector<HTMLElement>(".why3-wash");
        if (wash) {
          // Colour wash wipes down the screen as this flavour arrives.
          const incoming = clamp01((0.5 - Math.abs(d + 0.5)) / 0.5);
          const sweep = d < 0 ? clamp01((d + 0.55) / 0.55) : 1;
          wash.style.opacity = String(
            mode === "lite" ? 0 : d < 0 ? Math.sin(incoming * Math.PI) * 0.85 : 0,
          );
          wash.style.transform = `translate3d(0, ${(-105 + sweep * 150).toFixed(1)}%, 0)`;
        }

        const bottle = layer.querySelector<HTMLElement>(".why3-bottle");
        if (bottle) {
          if (d >= 0) {
            // Dive: grows toward camera, rotating slowly, fades at peak.
            // Scale capped at 2.7 so the bottle image stays sharp.
            const t = clamp01(d);
            const scale = 1 + 1.7 * smooth(t);
            bottle.style.opacity = String(
              d < 0.72 ? 1 : clamp01((0.97 - d) / 0.25),
            );
            bottle.style.transform =
              `translate3d(0, ${(t * 6).toFixed(2)}svh, 0) ` +
              `rotate(${(16 + 14 * t).toFixed(2)}deg) scale(${scale.toFixed(3)})`;
          } else {
            // Emerge: next bottle rises small at centre, settles on the line.
            const t = clamp01(1 + d);
            const emerge = smooth((t - 0.35) / 0.65);
            bottle.style.opacity = String(clamp01((t - 0.3) / 0.25));
            bottle.style.transform =
              `translate3d(0, ${((1 - emerge) * 5).toFixed(2)}svh, 0) ` +
              `rotate(${(4 + 12 * emerge).toFixed(2)}deg) ` +
              `scale(${(0.5 + 0.5 * emerge).toFixed(3)})`;
          }
        }

        const head = layer.querySelector<HTMLElement>(".why3-head");
        if (head) {
          head.style.opacity = String(clamp01(fade * 1.8 - 0.45));
          const side = i % 2 === 0 ? -1 : 1;
          head.style.transform = `translate3d(${(side * d * 6).toFixed(2)}vw, -50%, 0)`;
          const letters = head.querySelectorAll<HTMLElement>(".why3-letter");
          letters.forEach((letter, li) => {
            const lt = clamp01(1 - ad * 2.2 - li * 0.012);
            // Lite skips the letter flip, but must clear any rotateX
            // the pre-lite first paint wrote, or headlines stay flat.
            letter.style.transform =
              mode === "lite"
                ? "none"
                : `rotateX(${((1 - lt) * (d < 0 ? -88 : 88)).toFixed(1)}deg)`;
            letter.style.opacity = String(0.15 + 0.85 * lt);
          });
        }
      });

      if (beat) {
        // Beat travels down the line, hits the bottle, flash, flavour flips.
        let top = 52;
        let scale = 1;
        let opacity = 0.35;
        if (rawPos < layers.length - 1 && frac > 0.4) {
          const travel = smooth((frac - 0.4) / 0.2);
          top = 6 + travel * 46;
          opacity = 0.75;
          if (frac > 0.58) {
            const flash = clamp01((frac - 0.58) / 0.34);
            scale = 1 + Math.sin(flash * Math.PI) * 2.6;
            opacity = 0.75 - flash * 0.35;
          }
        }
        let beatX = 0;
        const pinPath = root.querySelector<SVGPathElement>(
          ".why3-pin-spine .why3-ecg-fill",
        );
        if (pinPath) {
          const len = pinPath.getTotalLength();
          pinPath.style.strokeDasharray = String(len);
          pinPath.style.strokeDashoffset = "0";
          const pt = pinPath.getPointAtLength(len * clamp01(top / 100));
          beatX = ((pt.x - 50) / 100) * 120;
        }
        beat.style.transform =
          `translate(calc(-50% + ${beatX.toFixed(1)}px), ${top.toFixed(2)}svh) ` +
          `scale(${scale.toFixed(2)})`;
        beat.style.opacity = String(opacity);
      }
    };

    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(scrub);
    };
    scrub();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [mode, lite, stacked]);

  return (
    <main
      ref={rootRef}
      className={`why why-v3${lite ? " is-lite" : ""}${stacked ? " is-stacked" : ""}`}
    >
      <section className="why3-hero why-reveal">
        <h1>
          <MaskedLetters text="WHY PULSE?" />
        </h1>
        <Spine beatAt={500} />
      </section>

      <section className="why3-story why3-beat-left why3-aura-matcha">
        <Spine beatAt={870} />
        <Ghost src="/assets/optimized-v3/matcha-ingredients.webp" side="right" />
        <h2 className="why3-words" aria-label="because we think protein shakes don't need to be boring">
          <Words text="because we think protein shakes don't need to be boring" />
        </h2>
      </section>

      <section className="why3-story why3-beat-right why3-aura-mocha">
        <Spine beatAt={900} />
        <Ghost src="/assets/optimized-v3/mocha-ingredients.webp" side="left" />
        <h2
          className="why3-words"
          aria-label="We created PULSE, inspired by our own frustration with boring, chalky protein shakes."
        >
          <Words text="We created PULSE, inspired by our own frustration with boring, chalky protein shakes." />
        </h2>
      </section>

      <section className="why3-story why3-beat-left why3-aura-raspberry">
        <Spine />
        <Ghost src="/assets/optimized-v3/raspberry-ingredients.webp" side="right" />
        <h2
          className="why3-words"
          aria-label="It comes with four exotic flavours to satisfy not only your muscles, but your taste buds and mood."
        >
          <Words text="It comes with four exotic flavours to satisfy not only your muscles, but your taste buds and mood." />
        </h2>
      </section>

      <section className="why3-explore why-reveal">
        <Spine beatAt={800} />
        <div className="why3-explore-inner">
          <h2 className="why3-explore-text">Explore our flavours</h2>
          <svg
            className="why3-explore-arrow"
            viewBox="0 0 24 36"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M12 2v30M4 24l8 9 8-9"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </section>

      <div className="why3-pin">
        <div className="why3-sticky" data-transition={WHY_TRANSITION}>
          {FLAVORS.map((f, i) => (
            <section
              key={f.id}
              className={`why3-layer why3-flavour-${f.id}`}
              aria-label={f.name}
            >
              {WHY_BACKGROUNDS[f.id] ? (
                <img
                  className="why3-bg why3-bg-img"
                  src={WHY_BACKGROUNDS[f.id] as string}
                  alt=""
                  loading="eager"
                  fetchPriority={i === 0 ? "high" : "low"}
                  decoding="async"
                />
              ) : (
                <div className="why3-bg" aria-hidden="true" />
              )}
              <div className="why3-vignette" aria-hidden="true" />
              <div className="why3-wash" aria-hidden="true" />
              <h3 className={`why3-head ${i % 2 === 0 ? "is-left" : "is-right"}`}>
                {f.headline.split(" ").map((word, wi) => (
                  <span key={wi} className="why3-head-word">
                    {word.split("").map((ch, ci) => (
                      <span key={ci} className="why3-letter">
                        {ch}
                      </span>
                    ))}
                  </span>
                ))}
              </h3>
              <div className="why3-bottle-float">
                <img
                  className="why3-bottle"
                  src={f.bottleImage}
                  alt={`PULSE ${f.name}`}
                  loading="eager"
                  fetchPriority={i === 0 ? "high" : "low"}
                  decoding="async"
                />
              </div>
            </section>
          ))}
          <div className="why3-pin-spine" aria-hidden="true">
            <EcgSvg className="why3-ecg why3-ecg-pin" beatAt={520} />
          </div>
          <div className="why3-beat" aria-hidden="true" />
        </div>
      </div>

      <section className="why3-packed">
        <Spine />
        <h2 className="why3-words" aria-label="Every bottle packed with">
          <Words text="Every bottle packed with" />
        </h2>
        <p className="why3-beat-line why-reveal">
          <strong>25<small>g</small></strong> PROTEIN
        </p>
        <p className="why3-beat-line why-reveal">
          <strong>100<small>mg</small></strong> CAFFEINE
        </p>
        <p className="why3-beat-line why3-beat-last why-reveal">
          and essential nutrients for recovery
        </p>
      </section>

      <section className="why3-exit">
        <Spine exit beatAt={480} />
        <div className="why3-final why-reveal">
          <Link to="/" hash="flavours" className="why3-final-shop">
            Shop the flavours
          </Link>
          <button
            type="button"
            className="why3-final-top"
            onClick={() =>
              window.scrollTo({ top: 0, behavior: lite ? "auto" : "smooth" })
            }
          >
            Back to top
          </button>
        </div>
      </section>
    </main>
  );
}
