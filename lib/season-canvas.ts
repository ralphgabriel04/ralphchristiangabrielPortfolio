import type { SeasonId } from "@/lib/seasons";

/** Seasonal layer of the hero dot grid. Shapes stay small and faint because the
 *  hero copy sits on top of them. */

export type SeasonColors = { ink: string; acc: string; c2: string; c3: string };
export type SeasonLayer = (ctx: CanvasRenderingContext2D, now: number, colors: SeasonColors) => void;

/** Box of the hero copy, in canvas pixels. */
export type Copy = { left: number; top: number; right: number; bottom: number } | null;

/** 0.35 over the copy, back to 1 within 40px around it: small text stays easy to read. */
function quiet(copy: Copy, x: number, y: number) {
  if (!copy) return 1;
  const away = Math.max(copy.left - x, x - copy.right, copy.top - y, y - copy.bottom, 0);
  return 0.35 + 0.65 * Math.min(1, away / 40);
}

const TAU = Math.PI * 2;
const rand = (a: number, b: number) => a + Math.random() * (b - a);

type Drifter = { x: number; y: number; s: number; v: number; ph: number; k: number };

/** Particles that cross the hero vertically and re-enter on the other side. */
function drift(
  w: number,
  h: number,
  copy: Copy,
  area: number,
  max: number,
  size: [number, number],
  speed: [number, number],
  alpha: number,
  paint: (ctx: CanvasRenderingContext2D, p: Drifter, x: number, now: number, colors: SeasonColors) => void,
): SeasonLayer {
  const items: Drifter[] = Array.from({ length: Math.min(max, Math.round((w * h) / area)) }, (_, k) => ({
    x: Math.random() * w,
    y: Math.random() * h,
    s: rand(...size),
    v: rand(...speed),
    ph: Math.random() * TAU,
    k,
  }));
  let last = 0;
  return (ctx, now, colors) => {
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    for (const p of items) {
      p.y += p.v * dt;
      if (p.v > 0 && p.y > h + 14) p.y = -14;
      if (p.v < 0 && p.y < -14) p.y = h + 14;
      const x = p.x + Math.sin(now / 2400 + p.ph) * 14;
      ctx.globalAlpha = alpha * quiet(copy, x, p.y);
      paint(ctx, p, x, now, colors);
    }
  };
}

function snow(w: number, h: number, copy: Copy): SeasonLayer {
  return drift(w, h, copy, 11000, 80, [1.2, 6], [10, 28], 0.34, (ctx, p, x, now, { ink, acc }) => {
    const flake = p.s > 3.4;
    if (!flake) {
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.arc(x, p.y, p.s * 0.6, 0, TAU);
      ctx.fill();
      return;
    }
    ctx.strokeStyle = p.k % 6 === 0 ? acc : ink;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = p.ph + now / 9000 + (i * TAU) / 6;
      const cx = Math.cos(a);
      const cy = Math.sin(a);
      ctx.moveTo(x, p.y);
      ctx.lineTo(x + cx * p.s, p.y + cy * p.s);
      // Two short barbs per arm: what makes it read as a snowflake, not an asterisk.
      for (const d of [-0.9, 0.9]) {
        const bx = x + cx * p.s * 0.55;
        const by = p.y + cy * p.s * 0.55;
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + Math.cos(a + d) * p.s * 0.35, by + Math.sin(a + d) * p.s * 0.35);
      }
    }
    ctx.stroke();
  });
}

function heart(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.9);
  ctx.bezierCurveTo(x - s * 1.5, y - s * 0.1, x - s * 0.75, y - s * 1.1, x, y - s * 0.35);
  ctx.bezierCurveTo(x + s * 0.75, y - s * 1.1, x + s * 1.5, y - s * 0.1, x, y + s * 0.9);
}

function hearts(w: number, h: number, copy: Copy): SeasonLayer {
  return drift(w, h, copy, 20000, 44, [3.5, 8], [-20, -8], 0.42, (ctx, p, x, now, { acc, c2 }) => {
    const beat = 1 + 0.12 * Math.max(0, Math.sin(now / 420 + p.ph));
    heart(ctx, x, p.y, p.s * beat);
    if (p.k % 3 === 0) {
      ctx.fillStyle = c2;
      ctx.fill();
    } else {
      ctx.strokeStyle = acc;
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }
  });
}

function confetti(w: number, h: number, copy: Copy): SeasonLayer {
  return drift(w, h, copy, 12000, 72, [3, 5.4], [12, 30], 0.62, (ctx, p, x, now, { acc, c2, c3 }) => {
    ctx.fillStyle = ctx.strokeStyle = [acc, c2, c3][p.k % 3]!;
    if (p.k % 4 === 0) {
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(x, p.y, p.s * 0.7, 0, TAU);
      ctx.stroke();
      return;
    }
    ctx.save();
    ctx.translate(x, p.y);
    ctx.rotate(p.ph + now / 2600);
    // Flattening the strip over time reads as paper turning in the air.
    ctx.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(now / 900 + p.ph)));
    ctx.fillRect(-p.s, -p.s * 0.4, p.s * 2, p.s * 0.8);
    ctx.restore();
  });
}

/** Slow bursts of dots over the grid. One every 1.5 s, fading over 4 s: no flashing. */
function fireworks(w: number, h: number, gap: number, copy: Copy): SeasonLayer {
  const LIFE = 4000;
  let bursts: { x: number; y: number; r: number; at: number; k: number }[] = [];
  let next = 0;
  let k = 0;
  return (ctx, now, { acc, c2, c3 }) => {
    if (now >= next) {
      next = now + 1500;
      const snap = (v: number) => Math.round(v / gap) * gap + gap / 2;
      let x = 0;
      let y = 0;
      // Prefer the open space around the copy; on phones the copy fills the hero and any spot will do.
      for (let tries = 0; tries < 12; tries++) {
        x = snap(rand(0.03, 0.97) * w);
        y = snap(rand(0.08, 0.85) * h);
        if (quiet(copy, x, y) > 0.9) break;
      }
      bursts.push({ x, y, r: rand(80, 150), at: now, k: k++ });
    }
    bursts = bursts.filter((b) => now - b.at < LIFE);
    for (const b of bursts) {
      const p = (now - b.at) / LIFE;
      const out = 1 - Math.pow(1 - p, 3);
      ctx.fillStyle = [acc, acc, c2, c3][b.k % 4]!;
      for (let ring = 1; ring <= 3; ring++) {
        const n = 6 + ring * 5;
        const d = b.r * out * (ring / 3);
        const alpha = Math.min(1, p * 8) * Math.sqrt(1 - p) * (0.3 + ring * 0.15);
        for (let i = 0; i < n; i++) {
          const a = (i * TAU) / n + ring * 0.3;
          const x = b.x + Math.cos(a) * d;
          const y = b.y + Math.sin(a) * d + p * p * 22;
          ctx.globalAlpha = alpha * quiet(copy, x, y);
          ctx.beginPath();
          ctx.arc(x, y, 0.8 + ring * 0.4, 0, TAU);
          ctx.fill();
        }
      }
    }
  };
}

/** The grid becomes cloth: nested lozenges stitched along the dots, lit by a slow travelling wave. */
function weave(w: number, h: number, gap: number, copy: Copy): SeasonLayer {
  const cols = Math.ceil(w / gap);
  const rows = Math.ceil(h / gap);
  const l = 5;
  return (ctx, now, { acc, c2, c3 }) => {
    const byRing: Record<number, string> = { 0: c3, 2: c2, 5: acc, 8: c3, 10: c2 };
    ctx.lineWidth = 1.8;
    ctx.lineCap = "round";
    for (let i = 0; i < cols; i++) {
      for (let j = 0; j < rows; j++) {
        // Ring around the centre of a 10-cell lozenge: 0 is the centre, 10 the corner.
        const dx = (i % 10) - 5;
        const dy = (j % 10) - 5;
        const color = byRing[Math.abs(dx) + Math.abs(dy)];
        if (!color) continue;
        const x = gap / 2 + i * gap;
        const y = gap / 2 + j * gap;
        const wave = 0.5 + 0.5 * Math.sin(now / 1500 - (i + j) * 0.32);
        ctx.globalAlpha = (0.16 + 0.34 * wave * wave) * quiet(copy, x, y);
        ctx.strokeStyle = ctx.fillStyle = color;
        ctx.beginPath();
        if (dx === 0 || dy === 0 || dx === -5 || dy === -5) {
          // Tips and centres: a small filled lozenge.
          ctx.moveTo(x, y - 3.4);
          ctx.lineTo(x + 3.4, y);
          ctx.lineTo(x, y + 3.4);
          ctx.lineTo(x - 3.4, y);
          ctx.fill();
        } else {
          const slope = dx * dy > 0 ? -1 : 1;
          ctx.moveTo(x - l, y - l * slope);
          ctx.lineTo(x + l, y + l * slope);
          ctx.stroke();
        }
      }
    }
    ctx.lineCap = "butt";
  };
}

export function createSeasonLayer(id: SeasonId, w: number, h: number, gap: number, copy: Copy): SeasonLayer {
  switch (id) {
    case "noel":
      return snow(w, h, copy);
    case "nouvel-an":
      return fireworks(w, h, gap, copy);
    case "saint-valentin":
      return hearts(w, h, copy);
    case "histoire-noire":
      return weave(w, h, gap, copy);
    case "anniversaire":
      return confetti(w, h, copy);
  }
}
