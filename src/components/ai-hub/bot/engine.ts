/**
 * The AI Hub robot, drawn on a canvas from the character art (the waving pose, its waving arm taken out) as two layers,
 * the body (holding the tablet) and the head, plus a jointed arm built from the parts sheet: an upper arm, then a hand
 * piece at the elbow, that hangs at its side and lifts to wave, give a thumbs up, pump a fist, point, show OK, a finger
 * heart or a V, or open its palm. The face and the tablet card are drawn live into masks; the head tilts on its own;
 * everything moves with the body's bob, squash and lean. All coordinates below are in the 1254×1254 artwork space.
 */

export type BotState = "hello" | "idle" | "happy" | "listen" | "think" | "speak" | "correct" | "wrong" | "hint" | "streak" | "sleepy" | "love";
export type BotTap = "head" | "body";
/** One-off moves layered over the current state; they end on their own. */
export type BotReaction = "wave" | "wink" | "look" | "nod" | "hop" | "surprised" | "dizzy" | "giggle" | "boop";

type Face = "happy" | "idle" | "wink" | "surprised" | "listen" | "think" | "speak" | "stars" | "excited" | "sad" | "focus" | "sleep" | "love" | "calm" | "giggle" | "dizzy";
type Pt = [number, number];
type Ctx = CanvasRenderingContext2D;

const M = {
  size: [1254, 1254] as Pt,
  /** The neck: the head tilts around it, and the speech bubble and effects are placed from it. */
  pivot: [630, 605] as Pt,
  visor: [405, 272, 853, 534],
  cupL: [290, 410] as Pt,
  cupR: [970, 410] as Pt,
  /** The tablet's screen: one corner, then the vectors along its top and its side. */
  tablet: { o: [880, 695] as Pt, u: [155, -25] as Pt, v: [-80, 170] as Pt },
  feet: 1184,
  /** Top of the head (the speech bubble sits above it). */
  top: 40,
  /** The floor under the feet: centre x and width. */
  floor: [590, 600] as Pt,
  /** The shoulder socket the moving arm hangs from (on the viewer's left, so the arm is drawn mirrored). */
  shoulder: [455, 735] as Pt,
};

/* ---------- the moving arm ---------- */
/** What the free arm is doing: hanging at the side, or raised with one of the hands. */
export type ArmPose = "rest" | "wave" | "thumbs" | "fist" | "point" | "ok" | "heart" | "vsign" | "palm";
const ARM_FILES = ["upper", "rest", "wave", "thumbs", "fist", "point", "ok", "heart", "vsign", "palm"] as const;
/** Parts are drawn this much bigger than in the parts sheet. */
const ARM_SCALE = 1.3;
/** The upper arm: its top sits in the shoulder; `len` px further down is the elbow. */
const UPPER = { anchor: [58, 35] as Pt, len: 93 };
/**
 * Each pose: the piece at the elbow, its forearm end (sprite px) and which way its hand points in the sprite (radians
 * clockwise from straight up), then the arm's angle at the shoulder (0 = hanging straight down, negative = lifted out
 * to the side) and the forearm's direction (clockwise from straight up).
 */
const ARM: Record<ArmPose, { file: (typeof ARM_FILES)[number]; anchor: Pt; dir: number; shoulder: number; forearm: number }> = {
  rest: { file: "rest", anchor: [58, 10], dir: Math.PI, shoulder: -0.5, forearm: Math.PI - 0.5 },
  wave: { file: "wave", anchor: [34, 185], dir: 0.33, shoulder: -1.9, forearm: 0.1 },
  thumbs: { file: "thumbs", anchor: [32, 160], dir: 0.83, shoulder: -1.3, forearm: 0.15 },
  fist: { file: "fist", anchor: [36, 142], dir: 0.45, shoulder: -2.1, forearm: -0.05 },
  point: { file: "point", anchor: [28, 160], dir: 0.67, shoulder: -1.5, forearm: 1.15 },
  ok: { file: "ok", anchor: [29, 175], dir: 0.54, shoulder: -1.4, forearm: 0.1 },
  heart: { file: "heart", anchor: [25, 153], dir: 0.54, shoulder: -1.4, forearm: 0.1 },
  vsign: { file: "vsign", anchor: [25, 182], dir: 0.57, shoulder: -1.4, forearm: 0.1 },
  palm: { file: "palm", anchor: [24, 132], dir: 0.94, shoulder: -1.25, forearm: 1.1 },
};
/** Once the arm is lifted past this shoulder angle, the raised hand replaces the hanging fist (and back). */
const HAND_SWAP = -0.95;

/**
 * The face is drawn in "face space" (the first robot's screen, where these were tuned) and then turned, scaled and
 * moved onto this robot's screen.
 */
const FACE = { origin: [249, 245] as Pt, eyeL: [379, 393] as Pt, eyeR: [615, 393] as Pt, mouth: [495, 431] as Pt, blushL: [337, 438] as Pt, blushR: [660, 438] as Pt };
const FACE_FIT = { from: [248, 148] as Pt, to: [226, 128] as Pt, angle: 0, scale: 0.94 };

const CY = "#3CE9F7";
const PK = "#FF6FDB";
const GD = "#FFC978";

const CARDS: Record<BotState, [string, string, string]> = {
  hello: ["안녕", "annyeong", CY],
  idle: ["한글", "hangeul", CY],
  happy: ["좋아요", "joayo", CY],
  listen: ["🎙", "listening", CY],
  think: ["…", "checking", "#A9BCFF"],
  speak: ["감사", "gamsa", CY],
  correct: ["정답", "correct", GD],
  wrong: ["다시", "again", PK],
  hint: ["아/어", "ending", GD],
  streak: ["7일", "streak", GD],
  sleepy: ["zzz", "", "#A9BCFF"],
  love: ["♥", "", PK],
};

const LAYERS = { body: "body", head: "head", visor: "visor-mask", screen: "screen-mask" } as const;
type Images = Record<keyof typeof LAYERS, HTMLImageElement> & { arm: Record<(typeof ARM_FILES)[number], HTMLImageElement> };

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

async function loadImages(base: string): Promise<Images> {
  const [layers, arm] = await Promise.all([
    Promise.all(Object.entries(LAYERS).map(async ([key, file]) => [key, await loadImage(`${base}/${file}.webp`)] as const)),
    Promise.all(ARM_FILES.map(async (name) => [name, await loadImage(`${base}/arm/${name}.webp`)] as const)),
  ]);
  return { ...(Object.fromEntries(layers) as Record<keyof typeof LAYERS, HTMLImageElement>), arm: Object.fromEntries(arm) as Images["arm"] };
}

/* ---------- face (drawn in visor space, in the original's neon line style) ---------- */
const VW = M.visor[2] - M.visor[0];
const VH = M.visor[3] - M.visor[1];
const inFace = (p: Pt): Pt => [p[0] - FACE.origin[0], p[1] - FACE.origin[1]];
const EL = inFace(FACE.eyeL), ER = inFace(FACE.eyeR), MO = inFace(FACE.mouth), BL = inFace(FACE.blushL), BR = inFace(FACE.blushR);

function neon(ctx: Ctx, col: string, blur = 18) {
  ctx.shadowColor = col;
  ctx.shadowBlur = blur;
  ctx.strokeStyle = col;
  ctx.fillStyle = col;
}

function drawFaceShapes(ctx: Ctx, kind: Face, t: number, blink: number, talk: number, look: { x: number; y: number }) {
  const el = EL, er = ER, mo = MO;
  const R = 60;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  neon(ctx, CY, 18);
  ctx.lineWidth = 22;
  const lx = look.x * 22, ly = look.y * 14;
  const arcUp = (e: Pt, r = R) => { ctx.beginPath(); ctx.arc(e[0], e[1] + r * 0.55, r, Math.PI * 1.16, Math.PI * 1.84); ctx.stroke(); };
  const arcDn = (e: Pt, r = R * 0.85) => { ctx.beginPath(); ctx.arc(e[0], e[1] - r * 0.45, r, Math.PI * 0.2, Math.PI * 0.8); ctx.stroke(); };
  const smile = (w = 40, dy = 0) => { ctx.beginPath(); ctx.arc(mo[0], mo[1] - w * 0.55 + dy, w, 0.22 * Math.PI, 0.78 * Math.PI); ctx.stroke(); };
  const pill = (e: Pt, h: number) => { h = Math.max(h, 6); const w = 34; ctx.beginPath(); ctx.roundRect(e[0] - w / 2 + lx, e[1] - h / 2 + ly, w, h, w / 2); ctx.fill(); };
  const ring = (e: Pt, r = 30) => { ctx.beginPath(); ctx.arc(e[0] + lx, e[1] + ly, r, 0, Math.PI * 2); ctx.stroke(); };
  const blush = (a = 1) => {
    ctx.save();
    ctx.globalAlpha *= a;
    neon(ctx, PK, 10);
    ctx.lineWidth = 6;
    for (const b of [BL, BR]) for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(b[0] - 14 + k * 14, b[1] - 8); ctx.lineTo(b[0] - 20 + k * 14, b[1] + 8); ctx.stroke(); }
    ctx.restore();
  };
  const star = (e: Pt, r: number) => {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4 - Math.PI / 2, rr = i % 2 ? r * 0.3 : r; ctx.lineTo(e[0] + Math.cos(a) * rr, e[1] + Math.sin(a) * rr); }
    ctx.closePath();
    ctx.fill();
  };
  const heart = (e: Pt, s: number) => {
    ctx.beginPath();
    ctx.moveTo(e[0], e[1] + s * 0.9);
    ctx.bezierCurveTo(e[0] - s * 1.6, e[1] - s * 0.2, e[0] - s * 0.6, e[1] - s * 1.3, e[0], e[1] - s * 0.45);
    ctx.bezierCurveTo(e[0] + s * 0.6, e[1] - s * 1.3, e[0] + s * 1.6, e[1] - s * 0.2, e[0], e[1] + s * 0.9);
    ctx.fill();
  };
  switch (kind) {
    case "happy":
      if (blink > 0.6) { arcDn(el); arcDn(er); } else { arcUp(el); arcUp(er); }
      smile(); blush(); break;
    case "idle":
      pill(el, 74 * (1 - blink)); pill(er, 74 * (1 - blink)); smile(34); blush(0.7); break;
    case "wink":
      arcUp(el); ctx.beginPath(); ctx.moveTo(er[0] - 34, er[1] - 22); ctx.lineTo(er[0] + 22, er[1]); ctx.lineTo(er[0] - 34, er[1] + 22); ctx.stroke(); smile(); blush(); break;
    case "surprised":
      ctx.lineWidth = 18; ring(el, 30); ring(er, 30); ring([mo[0] - lx, mo[1] + 8 - ly], 15); blush(0.6); break;
    case "listen":
      pill(el, 70 * (1 - blink)); pill(er, 70 * (1 - blink)); ctx.lineWidth = 12;
      for (let i = -3; i <= 3; i++) { const h = 10 + Math.abs(Math.sin(t * 9 + i * 1.3)) * 30 * (1 - Math.abs(i) / 4.2); ctx.beginPath(); ctx.moveTo(mo[0] + i * 17, mo[1] - h / 2); ctx.lineTo(mo[0] + i * 17, mo[1] + h / 2); ctx.stroke(); }
      break;
    case "think":
      ctx.lineWidth = 18; ring([el[0] + 14, el[1] - 10], 27); ring([er[0] + 14, er[1] - 10], 27); ctx.lineWidth = 16;
      ctx.beginPath(); ctx.moveTo(mo[0] - 14, mo[1] + 4); ctx.quadraticCurveTo(mo[0] + 12, mo[1] - 4, mo[0] + 30, mo[1] + 6); ctx.stroke(); break;
    case "speak": {
      pill(el, 70 * (1 - blink)); pill(er, 70 * (1 - blink));
      const o = 0.25 + talk * 0.9; ctx.beginPath(); ctx.ellipse(mo[0], mo[1] + 2, 26, 8 + o * 20, 0, 0, Math.PI * 2); ctx.fill(); blush(0.6); break;
    }
    case "stars": {
      neon(ctx, GD, 22); const p = 1 + Math.sin(t * 10) * 0.08; star(el, 46 * p); star(er, 46 * p); neon(ctx, CY, 18); smile(44, 6); blush(); break;
    }
    case "excited":
      for (const [e, s] of [[el, 1], [er, -1]] as [Pt, number][]) { ctx.beginPath(); ctx.moveTo(e[0] - 30 * s, e[1] - 30); ctx.lineTo(e[0] + 26 * s, e[1]); ctx.lineTo(e[0] - 30 * s, e[1] + 30); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(mo[0] - 30, mo[1] - 8); ctx.quadraticCurveTo(mo[0], mo[1] + 44, mo[0] + 30, mo[1] - 8); ctx.closePath(); ctx.fill();
      ctx.shadowBlur = 0; ctx.fillStyle = PK; ctx.beginPath(); ctx.ellipse(mo[0], mo[1] + 14, 13, 7, 0, 0, Math.PI * 2); ctx.fill(); blush(); break;
    case "sad": {
      for (const [e, s] of [[el, 1], [er, -1]] as [Pt, number][]) { ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(e[0] - 34 * s, e[1] - 14); ctx.lineTo(e[0] + 26 * s, e[1] - 34); ctx.stroke(); pill([e[0] - lx, e[1] + 16 - ly], 50 * (1 - blink)); }
      ctx.lineWidth = 16; ctx.beginPath(); ctx.arc(mo[0], mo[1] + 34, 26, 1.2 * Math.PI, 1.8 * Math.PI); ctx.stroke();
      ctx.shadowColor = "#7FD7FF"; ctx.fillStyle = "#7FD7FF"; const k = (t * 40) % 50; const a = ctx.globalAlpha; ctx.globalAlpha = a * (1 - k / 50);
      ctx.beginPath(); ctx.arc(el[0] + 30, el[1] + 40 + k, 8, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = a; break;
    }
    case "focus":
      for (const [e, s] of [[el, 1], [er, -1]] as [Pt, number][]) { ctx.beginPath(); ctx.moveTo(e[0] - 36 * s, e[1] - 24); ctx.lineTo(e[0] + 30 * s, e[1] - 4); ctx.stroke(); pill([e[0], e[1] + 20], 44 * (1 - blink)); }
      ctx.lineWidth = 16; smile(24, 10); break;
    case "sleep":
      arcDn([el[0], el[1] + 8], 50); arcDn([er[0], er[1] + 8], 50); ctx.lineWidth = 14; smile(26, 4); ctx.shadowBlur = 8;
      ctx.font = "700 38px sans-serif"; ctx.fillText("z", er[0] + 64, er[1] - 44 - ((t * 14) % 16));
      ctx.font = "700 26px sans-serif"; ctx.fillText("z", er[0] + 92, er[1] - 72 - ((t * 14 + 8) % 16)); break;
    case "love": {
      neon(ctx, PK, 22); const p = 1 + Math.sin(t * 7) * 0.08; heart(el, 40 * p); heart(er, 40 * p); neon(ctx, CY, 18); smile(); break;
    }
    case "calm":
      arcDn([el[0], el[1] + 6], 52); arcDn([er[0], er[1] + 6], 52); smile(36); blush(0.8); break;
    case "dizzy":
      ctx.lineWidth = 12;
      for (const [e, dir] of [[el, 1], [er, -1]] as [Pt, number][]) {
        ctx.beginPath();
        for (let a = 0; a < Math.PI * 5; a += 0.2) { const r = 4 + a * 2.6, aa = a * dir + t * 8 * dir; ctx.lineTo(e[0] + Math.cos(aa) * r, e[1] + Math.sin(aa) * r); }
        ctx.stroke();
      }
      ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(mo[0] - 28, mo[1] + 6);
      for (let i = 0; i <= 4; i++) ctx.lineTo(mo[0] - 28 + i * 14, mo[1] + 6 + (i % 2 ? -8 : 6));
      ctx.stroke(); break;
    case "giggle":
      arcUp(el); arcUp(er); ctx.beginPath(); ctx.moveTo(mo[0] - 30, mo[1] - 10); ctx.quadraticCurveTo(mo[0], mo[1] + 38, mo[0] + 30, mo[1] - 10); ctx.closePath(); ctx.fill(); blush(); break;
  }
}


/* ---------- particles (artwork space) ---------- */
type ParticleType = "confetti" | "ring" | "star" | "heart" | "q" | "bang" | "z" | "ko";
type Particle = { type: ParticleType; x: number; y: number; vx: number; vy: number; g: number; life: number; max: number; s: number; rot: number; vr: number; col: string; delay: number; side: number };
type EmitOptions = { dir?: number; spread?: number; speed?: number; jx?: number; jy?: number; g?: number; life?: number; size?: number; stagger?: number; side?: number };
const CONFETTI = ["#7C3AED", "#24E8FF", "#FF6FDB", "#FFC978", "#A9BCFF"];
const GLYPH: Record<string, [string, string]> = { star: ["✦", GD], heart: ["♥", PK], q: ["?", CY], bang: ["!", GD], z: ["Z", "#A9BCFF"], ko: ["한", "#C9B8FF"] };

export type BotEngine = { setState: (state: BotState) => void; react: (move: BotReaction) => void; busy: () => boolean; destroy: () => void };

/**
 * Starts the robot on `canvas` (sized to `stage`). `onTap` fires when the robot itself is tapped; `onReady` once the art
 * has loaded. `anchor` reports, every frame, where a speech bubble should point (the side of the head), in stage pixels.
 */
export function startBot({
  canvas,
  stage,
  base,
  onReady,
  onError,
  onTap,
  anchor,
  align = "start",
  topRoom = 0,
}: {
  canvas: HTMLCanvasElement;
  stage: HTMLElement;
  base: string;
  onReady?: () => void;
  onError?: () => void;
  onTap?: (where: BotTap) => void;
  anchor?: (x: number, y: number, scale: number) => void;
  /** "start": stands toward the reading-start side, leaving the other side for a bubble; "center": in the middle. */
  align?: "start" | "center";
  /** Pixels kept free above the head (for a bubble placed over it). */
  topRoom?: number;
}): BotEngine {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const cx = canvas.getContext("2d")!;
  let img: Images | null = null;
  let raf = 0;
  let destroyed = false;

  const vc = document.createElement("canvas");
  vc.width = VW;
  vc.height = VH;
  const vx = vc.getContext("2d")!;

  const TW = 300, TH = 360;
  const tc = document.createElement("canvas");
  tc.width = TW;
  tc.height = TH;
  const tx = tc.getContext("2d")!;
  const tl = document.createElement("canvas");
  tl.width = M.size[0];
  tl.height = M.size[1];
  const tlx = tl.getContext("2d")!;

  function drawVisor(kind: Face, t: number, blink: number, talk: number, look: { x: number; y: number }, dim: number) {
    if (!img) return;
    vx.clearRect(0, 0, VW, VH);
    vx.save();
    const g = vx.createLinearGradient(0, 0, 0, VH);
    g.addColorStop(0, "#16131F");
    g.addColorStop(0.35, "#0B0A12");
    g.addColorStop(1, "#050409");
    vx.fillStyle = g;
    vx.fillRect(0, 0, VW, VH);
    vx.globalAlpha = dim;
    vx.save();
    vx.translate(FACE_FIT.to[0], FACE_FIT.to[1]);
    vx.rotate(FACE_FIT.angle);
    vx.scale(FACE_FIT.scale, FACE_FIT.scale);
    vx.translate(-FACE_FIT.from[0], -FACE_FIT.from[1]);
    drawFaceShapes(vx, kind, t, blink, talk, look);
    vx.restore();
    vx.globalAlpha = 1;
    vx.shadowBlur = 0;
    // Glass reflections like the original: a soft top band and a small spec.
    const hg = vx.createLinearGradient(0, VH * 0.02, 0, VH * 0.32);
    hg.addColorStop(0, "rgba(255,255,255,.16)");
    hg.addColorStop(1, "rgba(255,255,255,0)");
    vx.fillStyle = hg;
    vx.beginPath();
    vx.ellipse(VW * 0.42, VH * 0.12, VW * 0.4, VH * 0.14, -0.04, 0, Math.PI * 2);
    vx.fill();
    vx.fillStyle = "rgba(255,255,255,.12)";
    vx.beginPath();
    vx.ellipse(VW * 0.86, VH * 0.2, 16, 7, -0.6, 0, Math.PI * 2);
    vx.fill();
    vx.globalCompositeOperation = "destination-in";
    vx.drawImage(img.visor, M.visor[0], M.visor[1], VW, VH, 0, 0, VW, VH);
    vx.restore();
  }

  function drawTablet(card: [string, string, string], glowK: number) {
    if (!img) return;
    const g = tx.createLinearGradient(0, 0, TW, TH);
    g.addColorStop(0, "#3A2A7A");
    g.addColorStop(1, "#140D33");
    tx.fillStyle = g;
    tx.fillRect(0, 0, TW, TH);
    tx.save();
    tx.textAlign = "center";
    tx.textBaseline = "middle";
    tx.fillStyle = card[2];
    tx.shadowColor = card[2];
    tx.shadowBlur = 24 * glowK;
    tx.font = `700 ${card[0].length > 2 ? 74 : 96}px "Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif`;
    tx.fillText(card[0], TW / 2, TH * 0.42);
    tx.shadowBlur = 0;
    tx.fillStyle = "rgba(245,243,255,.75)";
    tx.font = "600 30px sans-serif";
    tx.fillText(card[1], TW / 2, TH * 0.42 + 78);
    tx.restore();
    // Bake into artwork space with the tablet's affine, masked by its screen.
    const T = M.tablet;
    tlx.setTransform(1, 0, 0, 1, 0, 0);
    tlx.clearRect(0, 0, tl.width, tl.height);
    tlx.setTransform(T.u[0] / TW, T.u[1] / TW, T.v[0] / TH, T.v[1] / TH, T.o[0], T.o[1]);
    tlx.drawImage(tc, 0, 0);
    tlx.setTransform(1, 0, 0, 1, 0, 0);
    tlx.globalCompositeOperation = "destination-in";
    tlx.drawImage(img.screen, 0, 0);
    tlx.globalCompositeOperation = "source-over";
  }

  const parts: Particle[] = [];
  function emit(type: ParticleType, n: number, x: number, y: number, o: EmitOptions = {}) {
    if (reduce) n = Math.ceil(n / 3);
    for (let i = 0; i < n; i++) {
      const a = (o.dir ?? -Math.PI / 2) + (Math.random() - 0.5) * (o.spread ?? 2.4);
      const sp = (o.speed ?? 520) * (0.5 + Math.random() * 0.7);
      parts.push({
        type,
        x: x + (Math.random() - 0.5) * (o.jx ?? 40),
        y: y + (Math.random() - 0.5) * (o.jy ?? 20),
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        g: o.g ?? 900,
        life: 0,
        max: o.life ?? 1.6,
        s: (o.size ?? 34) * (0.7 + Math.random() * 0.6),
        rot: Math.random() * 6,
        vr: (Math.random() - 0.5) * 10,
        col: CONFETTI[i % 5],
        delay: (o.stagger || 0) * i,
        side: o.side || 0,
      });
    }
  }
  function drawParts(dt: number) {
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      if (p.delay > 0) { p.delay -= dt; continue; }
      p.life += dt;
      const k = p.life / p.max;
      if (p.type !== "ring") { p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; }
      cx.save();
      cx.globalAlpha = Math.max(0, k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1);
      cx.translate(p.x, p.y);
      if (p.type === "confetti") {
        cx.rotate(p.rot);
        cx.fillStyle = p.col;
        cx.fillRect(-p.s * 0.3, -p.s * 0.16, p.s * 0.6, p.s * 0.32);
      } else if (p.type === "ring") {
        cx.globalAlpha = 1 - k;
        cx.strokeStyle = "#B98CFF";
        cx.shadowColor = "#C9A8FF";
        cx.shadowBlur = 14;
        cx.lineWidth = 5;
        cx.beginPath();
        cx.ellipse(p.side * k * 60, 0, 40 + k * 120, (40 + k * 120) * 1.15, 0, 0, Math.PI * 2);
        cx.stroke();
      } else {
        const [glyph, col] = GLYPH[p.type];
        cx.rotate(p.type === "star" ? p.rot * 0.3 : 0);
        cx.fillStyle = col;
        cx.shadowColor = col;
        cx.shadowBlur = 14;
        cx.font = `700 ${p.s}px ${p.type === "ko" ? '"Noto Sans KR",sans-serif' : "sans-serif"}`;
        cx.textAlign = "center";
        cx.textBaseline = "middle";
        cx.fillText(glyph, 0, 0);
      }
      cx.restore();
      if (p.life >= p.max) parts.splice(i, 1);
    }
  }

  /* ---------- state machine ---------- */
  let state: BotState = "hello", stateT = 0, override: BotReaction | null = null, overrideT = 0, blink = 0, nextBlink = 2, t = 0;
  const DURATION: Record<BotReaction, number> = { wave: 3.0, wink: 1.8, look: 2.6, nod: 1.2, hop: 1.1, surprised: 1.3, dizzy: 2.6, giggle: 1.1, boop: 1.6 };

  function react(move: BotReaction) {
    override = move;
    overrideT = 0;
    const hx = M.pivot[0], hy = M.visor[1];
    if (move === "wave") emit("ko", 2, hx + 80, hy - 40, { speed: 160, g: -80, size: 52, life: 2, stagger: 0.4, spread: 1.2 });
    if (move === "surprised") emit("bang", 1, hx + 250, hy - 60, { speed: 120, g: -60, size: 70, life: 1.2, spread: 0.3 });
    if (move === "dizzy") emit("star", 7, hx, hy - 30, { speed: 260, size: 40, g: 120, life: 2, spread: 3, stagger: 0.1 });
    if (move === "hop") emit("star", 3, hx, M.feet - 30, { speed: 260, size: 30, g: 500, spread: 2 });
  }

  /** The greeting wave: the arm lifts from the side, the open hand swings a few times, then the arm goes back down. */
  function wave(T: { aL: number; hr: number; face: Face; waving: number; arm: ArmPose }, k: number, dur: number) {
    const env = Math.min(1, k / 0.5) * Math.min(1, (dur - k) / 0.4);
    T.arm = k < dur - 0.45 ? "wave" : "rest";
    T.aL = Math.sin(k * 9) * 0.22 * env;
    T.waving = env;
    T.hr = Math.sin(k * 5) * 0.035 * env;
    T.face = "happy";
  }

  function setState(k: BotState) {
    state = k;
    stateT = 0;
    override = null;
    const hx = M.pivot[0], hy = M.visor[1];
    if (k === "correct") { emit("confetti", 46, hx, hy - 60, { speed: 820, spread: 2.2, life: 2 }); emit("star", 8, hx, hy, { speed: 420, size: 44, g: 300 }); }
    if (k === "streak") { emit("confetti", 80, hx, hy - 80, { speed: 980, spread: 2.6, life: 2.4 }); emit("star", 14, hx, hy, { speed: 520, size: 52, g: 250, stagger: 0.04 }); }
    if (k === "love") emit("heart", 10, hx, hy - 20, { speed: 220, g: -60, size: 48, life: 2.2, stagger: 0.12, spread: 1.6, jx: 200 });
    if (k === "hello") emit("ko", 3, hx + 60, hy - 40, { speed: 160, g: -80, size: 56, life: 2, stagger: 0.35, spread: 1.2 });
  }

  let amb = 0;
  function ambient(dt: number) {
    amb += dt;
    if (amb < 0.55) return;
    amb = 0;
    if (state === "listen") { emit("ring", 1, M.cupL[0], M.cupL[1], { speed: 0, g: 0, life: 1.1, jx: 0, jy: 0, side: -1 }); emit("ring", 1, M.cupR[0], M.cupR[1], { speed: 0, g: 0, life: 1.1, jx: 0, jy: 0, side: 1 }); }
    if (state === "think" && Math.random() < 0.5) emit("q", 1, M.pivot[0] + 260, M.visor[1] - 90, { speed: 90, g: -40, size: 60, life: 1.8, spread: 0.4 });
    if (state === "sleepy" && Math.random() < 0.6) emit("z", 1, M.pivot[0] + 230, M.visor[1] - 70, { speed: 80, g: -40, size: 40 + Math.random() * 24, life: 2.2, spread: 0.5 });
    if (state === "hint" && Math.random() < 0.35) emit("bang", 1, M.pivot[0] - 260, M.visor[1] - 90, { speed: 90, g: -40, size: 60, life: 1.4, spread: 0.4 });
  }

  /** Standing poses only: everything stays on the feet. */
  function pose() {
    const T = { hr: 0, hx: 0, hy: 0, by: 0, sq: 1, lean: 0, aL: 0, aR: 0, lY: 0, waving: 0, arm: "rest" as ArmPose, face: "happy" as Face, look: { x: Math.sin(t * 0.37) * 0.6, y: Math.sin(t * 0.53) * 0.3 }, glow: 1, dim: 1 };
    const br = Math.sin(t * 2.2);
    T.sq = 1 + br * 0.006;
    T.hr = Math.sin(t * 0.9) * 0.02;
    T.hy = br * 1.5;
    T.aL = Math.sin(t * 2.2 + 0.6) * 0.025;
    T.aR = Math.sin(t * 2.2 + 1.2) * 0.015;
    const s = stateT;
    switch (state) {
      case "hello":
        T.face = s < 3.2 ? "happy" : "idle";
        if (s < 3.0) wave(T, s, 3.0);
        break;
      case "idle": T.face = "idle"; break;
      case "happy":
        T.face = "happy";
        if (s < 1.2) T.hr = Math.sin(s * 8) * 0.05 * (1 - s / 1.2);
        if (s < 1.6) T.by = -Math.abs(Math.sin(s * Math.PI * 2)) * 8 * (1 - s / 1.6);
        T.arm = s < 2.4 ? "ok" : "rest";
        break;
      case "listen": T.face = "listen"; T.hr = 0.07 + Math.sin(t * 1.3) * 0.015; T.aR = -0.03; T.glow = 1.6 + Math.sin(t * 8) * 0.6; break;
      case "think": T.face = "think"; T.hr = -0.08; T.hy = -4; T.aR = -0.06 + Math.sin(t * 1.2) * 0.01; T.aL = 0.05; T.look = { x: 0.6, y: -0.5 }; break;
      case "speak": T.face = "speak"; T.hr = Math.sin(t * 1.5) * 0.035; T.hy = Math.sin(t * 6) * 3; T.aR = -0.04; T.aL = Math.sin(t * 3.1) * 0.12; T.arm = "palm"; break;
      case "correct": {
        T.face = "stars";
        T.by = -(s < 1.1 ? Math.abs(Math.sin(s * Math.PI * 2.7)) * (1 - s / 1.1) : 0) * 26;
        T.hr = Math.sin(s * 7) * 0.03 * (s < 1.5 ? 1 : 0);
        const pump = s < 1.8 ? Math.max(0, Math.sin(s * Math.PI * 3.3)) : 0;
        T.aL = -0.13 * pump;
        T.lY = -14 * pump;
        T.arm = s < 2.6 ? "thumbs" : "rest";
        break;
      }
      case "wrong": T.face = "sad"; T.hr = s < 1 ? Math.sin(s * 22) * 0.08 * (1 - s) : -0.05; T.hy = 10; T.sq = 0.99; T.lean = -0.012; T.dim = 0.85; T.aL = 0.1; T.lY = 10; T.aR = 0.07; break;
      case "hint": T.face = "focus"; T.hr = 0.05 + Math.sin(t * 2) * 0.02; T.lean = 0.015; T.aR = -0.09 + Math.sin(t * 2) * 0.01; T.look = { x: 0.4, y: 0.4 }; T.aL = Math.sin(t * 2.4) * 0.05; T.arm = "point"; break;
      case "streak": {
        T.face = "excited";
        const b = s < 1.6 ? Math.abs(Math.sin(s * Math.PI * 2.5)) * (1 - s / 1.6) : 0;
        T.by = -b * 34;
        T.sq = 1 + b * 0.03;
        T.hr = Math.sin(s * 8) * 0.04 * (s < 1.6 ? 1 : 0.2);
        const pump = s < 2.2 ? Math.max(0, Math.sin(s * Math.PI * 4)) : 0;
        T.aL = -0.25 * pump;
        T.lY = -18 * pump;
        T.aR = -0.07 * pump;
        T.arm = s < 2.6 ? "fist" : "rest";
        break;
      }
      case "sleepy": T.face = "sleep"; T.hr = 0.045 + Math.sin(t * 1.1) * 0.015; T.hy = 12 + Math.sin(t * 1.1) * 4; T.sq = 1 + Math.sin(t * 1.1) * 0.012; T.dim = 0.65; T.glow = 0.5; T.aL = 0.12; T.lY = 14; T.aR = 0.08; break;
      case "love": T.face = "love"; T.hr = Math.sin(t * 3) * 0.06; T.by = -Math.abs(Math.sin(t * 3)) * 6; T.aL = Math.sin(t * 6) * 0.08; T.arm = "heart"; break;
    }
    if (override) {
      const k = overrideT, d = DURATION[override];
      const fade = 1 - k / d;
      switch (override) {
        case "giggle": T.face = "giggle"; T.hr = Math.sin(k * 26) * 0.07 * fade; T.sq = 1 - 0.035 * Math.exp(-k * 6) * Math.cos(k * 30); break;
        case "boop": T.arm = k < d - 0.3 ? "heart" : "rest"; T.face = "love"; T.sq = 1 - 0.05 * Math.exp(-k * 5) * Math.cos(k * 26); T.by = -6 * Math.exp(-k * 4); T.aL = -0.12 * Math.exp(-k * 3) * Math.abs(Math.sin(k * 12)); break;
        case "wave": wave(T, k, d); break;
        case "wink": T.arm = k < d - 0.3 ? "vsign" : "rest"; T.face = "wink"; T.hr = 0.05 * Math.sin(Math.min(1, k / 0.3) * Math.PI * 0.5) * fade; break;
        case "look": T.look = { x: Math.sin(k * 2.4) * 1.1, y: -0.2 }; T.hr = Math.sin(k * 2.4) * 0.05; T.face = "idle"; break;
        case "nod": T.hy = Math.abs(Math.sin(k * 9)) * 9 * fade; T.face = "calm"; break;
        case "hop": T.arm = k < d - 0.3 ? "fist" : "rest"; T.by = -Math.abs(Math.sin(k * Math.PI * 2)) * 26 * fade; T.sq = 1 + Math.sin(k * Math.PI * 4) * 0.02 * fade; T.face = "excited"; T.aL = -0.12 * fade; T.lY = -16 * fade; break;
        case "surprised": T.arm = k < d - 0.3 ? "palm" : "rest"; T.face = "surprised"; T.by = -20 * Math.exp(-k * 5); T.sq = 1 + 0.04 * Math.exp(-k * 6); T.aL = -0.1 * fade; T.lY = -20 * fade; T.aR = -0.06 * fade; break;
        case "dizzy": T.face = "dizzy"; T.hr = Math.sin(k * 7) * 0.065 * fade; T.lean = Math.sin(k * 3.5) * 0.02 * fade; T.hy = 4; break;
      }
    }
    T.hr = Math.max(-0.065, Math.min(0.065, T.hr));
    T.aL = Math.max(-0.45, Math.min(0.45, T.aL));
    T.aR = Math.max(-0.1, Math.min(0.1, T.aR));
    if (reduce) { T.hr *= 0.4; T.by *= 0.4; T.aL *= 0.4; T.aR *= 0.4; T.lY *= 0.4; }
    return T;
  }

  /* ---------- layout + loop ---------- */
  let W = 0, H = 0, dpr = 1, sc = 1, ox = 0, oy = 0;
  function resize() {
    const r = stage.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = r.width;
    H = r.height;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    sc = Math.min((H - 34 - topRoom) / M.feet, (W * (align === "center" ? 0.8 : 0.58)) / M.size[0]);
    const rtl = getComputedStyle(stage).direction === "rtl";
    const centre = align === "center" ? W / 2 : rtl ? W - (M.size[0] * sc) / 2 - W * 0.04 : (M.size[0] * sc) / 2 + W * 0.04;
    ox = centre - M.pivot[0] * sc;
    oy = H - M.feet * sc - 28;
  }
  const ro = new ResizeObserver(resize);
  ro.observe(stage);

  const cur = { hr: 0, hx: 0, hy: 0, sq: 1, lean: 0, glow: 1, dim: 1, aL: 0, aR: 0, lY: 0, by: 0, waving: 0, shoulder: ARM.rest.shoulder, forearm: ARM.rest.forearm };
  /** The raised hand being shown; it stays while the arm comes back down, so the hand doesn't change mid-air. */
  let raisedHand: ArmPose = "wave";
  const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));
  let last = performance.now();

  function frame(now: number) {
    if (destroyed || !img) return;
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    t += dt;
    stateT += dt;
    if (override) { overrideT += dt; if (overrideT > DURATION[override]) override = null; }
    const T = pose();
    const k = state === "correct" || state === "streak" || override ? 20 : 8;
    for (const key of ["hr", "hx", "hy", "sq", "lean", "glow", "dim", "aR"] as const) cur[key] = damp(cur[key], T[key], k, dt);
    cur.by = T.by;
    cur.aL = damp(cur.aL, T.aL, state === "correct" || state === "streak" || state === "hello" || override ? 30 : 8, dt);
    cur.lY = damp(cur.lY, T.lY, 14, dt);
    cur.waving = damp(cur.waving, T.waving, 8, dt);
    // The arm swings to its pose at a natural pace; the sway (aL) rides on top.
    const armPose = ARM[T.arm];
    if (T.arm !== "rest") raisedHand = T.arm;
    cur.shoulder = damp(cur.shoulder, armPose.shoulder + T.aL * (T.arm === "rest" ? 0.6 : 1), 6, dt);
    cur.forearm = damp(cur.forearm, armPose.forearm + (T.arm === "rest" ? T.aL * 0.6 : T.aL * 0.5), 6, dt);
    nextBlink -= dt;
    if (nextBlink < 0) { blink = Math.min(1, blink + dt * 14); if (blink >= 1) nextBlink = 2 + Math.random() * 3; }
    else blink = Math.max(0, blink - dt * 10);
    const talk = state === "speak" ? Math.abs(Math.sin(t * 11) * Math.sin(t * 3.7)) : 0;
    drawVisor(T.face, t, blink, talk, T.look, cur.dim);
    drawTablet(CARDS[state], cur.glow);

    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx.clearRect(0, 0, W, H);
    // Floor glow and contact shadow.
    const fx = ox + M.pivot[0] * sc, fy = oy + M.feet * sc;
    // Concentric glowing platform rings, pulsing gently (the reference's stage).
    const R = M.floor[1] * sc * 0.62, floorX = ox + M.floor[0] * sc;
    cx.save();
    cx.translate(floorX, fy + 4);
    cx.shadowColor = "#C084FC";
    cx.shadowBlur = 16;
    for (const [r, w, al] of [[0.42, 3, 0.95], [0.62, 2, 0.7], [0.84, 1.2, 0.4]] as const) {
      const pulse = 1 + Math.sin(t * 1.6 + r * 6) * 0.015;
      cx.strokeStyle = `rgba(233,213,255,${al})`;
      cx.lineWidth = w;
      cx.beginPath();
      cx.ellipse(0, 0, R * r * pulse, R * r * pulse * 0.22, 0, 0, Math.PI * 2);
      cx.stroke();
    }
    cx.restore();
    cx.save();
    cx.translate(floorX, fy + 4);
    cx.scale(1, 0.22);
    const rg = cx.createRadialGradient(0, 0, 0, 0, 0, R);
    rg.addColorStop(0, "rgba(0,0,0,0)");
    rg.addColorStop(0.72, "rgba(124,58,237,0)");
    rg.addColorStop(0.84, "rgba(169,188,255,.55)");
    rg.addColorStop(0.9, "rgba(124,58,237,.25)");
    rg.addColorStop(1, "rgba(0,0,0,0)");
    cx.fillStyle = rg;
    cx.beginPath();
    cx.arc(0, 0, R, 0, Math.PI * 2);
    cx.fill();
    const sh = 1 + cur.by / 120;
    const sg = cx.createRadialGradient(0, 0, 0, 0, 0, M.floor[1] * sc * 0.36 * sh);
    sg.addColorStop(0, "rgba(8,4,24,.75)");
    sg.addColorStop(1, "rgba(8,4,24,0)");
    cx.fillStyle = sg;
    cx.beginPath();
    cx.arc(0, 0, M.floor[1] * sc * 0.36 * sh, 0, Math.PI * 2);
    cx.fill();
    cx.restore();

    // Artwork space.
    cx.save();
    cx.translate(fx, fy);
    cx.rotate(cur.lean);
    cx.scale(sc * (2 - cur.sq), sc * cur.sq);
    cx.translate(-M.pivot[0], -M.feet + cur.by);
    cx.drawImage(img.body, 0, 0);
    cx.drawImage(tl, 0, 0);
    // The head, tilting around the neck, with the live face on its screen.
    cx.save();
    cx.translate(M.pivot[0], M.pivot[1] + cur.hy);
    cx.rotate(cur.hr);
    cx.translate(-M.pivot[0], -M.pivot[1]);
    cx.drawImage(img.head, 0, 0);
    cx.drawImage(vc, M.visor[0], M.visor[1]);
    // Headphone ring glow.
    cx.globalCompositeOperation = "lighter";
    for (const [c, r] of [[M.cupL, 1], [M.cupR, 0.7]] as [Pt, number][]) {
      const g = cx.createRadialGradient(c[0], c[1], 60 * r, c[0], c[1], 120 * r);
      g.addColorStop(0, "rgba(155,107,255,0)");
      g.addColorStop(0.55, `rgba(155,107,255,${0.22 * cur.glow})`);
      g.addColorStop(0.8, `rgba(255,201,120,${0.12 * cur.glow})`);
      g.addColorStop(1, "rgba(155,107,255,0)");
      cx.fillStyle = g;
      cx.beginPath();
      cx.ellipse(c[0], c[1], 120 * r, 136 * r, 0, 0, Math.PI * 2);
      cx.fill();
    }
    cx.globalCompositeOperation = "source-over";
    cx.restore();
    // The free arm, in front (mirrored, as it's on the viewer's left): upper arm from the shoulder, then the hand piece turned to the forearm's direction.
    let handAt: DOMPoint | null = null;
    {
      const base = cx.getTransform();
      const theta = cur.shoulder + Math.sin(t * 1.8) * 0.02;
      const lower = ARM[cur.shoulder < HAND_SWAP ? raisedHand : "rest"], sprite = img.arm[lower.file];
      cx.save();
      cx.translate(M.shoulder[0], M.shoulder[1]);
      cx.scale(-1, 1);
      cx.rotate(theta);
      cx.scale(ARM_SCALE, ARM_SCALE);
      cx.drawImage(img.arm.upper, -UPPER.anchor[0], -UPPER.anchor[1]);
      cx.translate(0, UPPER.len);
      cx.rotate(cur.forearm - lower.dir - theta);
      cx.drawImage(sprite, -lower.anchor[0], -lower.anchor[1]);
      // Where the hand is, in artwork space, for the wave's motion lines.
      handAt = base.inverse().transformPoint(cx.getTransform().transformPoint(new DOMPoint(sprite.width / 2 - lower.anchor[0], sprite.height / 3 - lower.anchor[1])));
      cx.restore();
    }
    // Motion lines beside the hand while it waves, like the character sheet.
    if (cur.waving > 0.05 && handAt) {
      cx.save();
      cx.globalAlpha = Math.min(1, cur.waving * 1.4);
      cx.strokeStyle = "#ffffff";
      cx.shadowColor = "#e9d5ff";
      cx.shadowBlur = 14;
      cx.lineCap = "round";
      const wx = handAt.x + 40, wy = handAt.y + 60;
      const swing = Math.sin(t * 9) * 0.12;
      for (const [r, w] of [[130, 11], [170, 11]]) {
        cx.lineWidth = w;
        cx.beginPath();
        cx.arc(wx, wy, r, Math.PI + 0.48 - swing, Math.PI + 1.22 - swing);
        cx.stroke();
      }
      cx.restore();
    }
    ambient(dt);
    drawParts(dt);
    cx.restore();

    anchor?.(ox + M.pivot[0] * sc, oy + M.top * sc, sc);
    raf = requestAnimationFrame(frame);
  }

  function onClick(e: MouseEvent) {
    const r = canvas.getBoundingClientRect();
    const x = (e.clientX - r.left - ox) / sc, y = (e.clientY - r.top - oy) / sc;
    if (x < 0 || x > M.size[0] || y < 0 || y > M.feet) return;
    overrideT = 0;
    if (y < M.pivot[1]) {
      override = "giggle";
      emit("star", 6, x, y, { speed: 420, size: 36, g: 400 });
      onTap?.("head");
    } else {
      override = "boop";
      emit("heart", 5, x, y, { speed: 240, g: -80, size: 40, life: 1.6 });
      onTap?.("body");
    }
  }
  canvas.addEventListener("click", onClick);

  loadImages(base)
    .then((images) => {
      if (destroyed) return;
      img = images;
      resize();
      setState(state);
      onReady?.();
      raf = requestAnimationFrame(frame);
    })
    .catch(() => onError?.());

  return {
    setState,
    react,
    /** Whether a one-off move is still playing. */
    busy: () => override !== null,
    destroy() {
      destroyed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.removeEventListener("click", onClick);
    },
  };
}
