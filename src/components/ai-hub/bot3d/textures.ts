import * as THREE from "three";

/** Brand palette from the AI Hub character sheet. */
export const BOT_COLORS = {
  shell: "#f5f3ff",
  dark: "#0e0b24",
  purple: "#7c3aed",
  purpleDeep: "#4b2b8c",
  lavender: "#a9bcff",
  cyan: "#24ebff",
  pink: "#ff6fdb",
  gold: "#ffc978",
} as const;

export type BotExpression =
  | "happy"
  | "laugh"
  | "wink"
  | "surprised"
  | "love"
  | "curious"
  | "determined"
  | "sleepy"
  | "starry"
  | "calm";

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!] as const;
}

function toTexture(c: HTMLCanvasElement, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/* ---------- face screen ---------- */

const FACE_W = 1024;
const FACE_H = 640;

function glowStroke(ctx: CanvasRenderingContext2D, color: string, width: number, draw: () => void) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.shadowColor = color;
  for (const [blur, w] of [
    [40, width * 1.6],
    [18, width],
  ] as const) {
    ctx.shadowBlur = blur;
    ctx.lineWidth = w;
    ctx.globalAlpha = blur === 40 ? 0.35 : 1;
    ctx.beginPath();
    draw();
    ctx.stroke();
  }
  ctx.restore();
}

function glowFill(ctx: CanvasRenderingContext2D, color: string, draw: () => void) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 30;
  ctx.beginPath();
  draw();
  ctx.fill();
  ctx.restore();
}

function heart(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number) {
  ctx.moveTo(cx, cy + s * 0.9);
  ctx.bezierCurveTo(cx - s * 1.4, cy, cx - s * 0.9, cy - s * 1.1, cx, cy - s * 0.35);
  ctx.bezierCurveTo(cx + s * 0.9, cy - s * 1.1, cx + s * 1.4, cy, cx, cy + s * 0.9);
}

function star(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number) {
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 - Math.PI / 2;
    const r = i % 2 === 0 ? s : s * 0.28;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

/** Draws the visor: a black rounded screen (alpha outside it) with glowing features. */
export function drawFace(ctx: CanvasRenderingContext2D, expression: BotExpression, withScreen = true) {
  const { cyan, pink, gold } = BOT_COLORS;
  ctx.clearRect(0, 0, FACE_W, FACE_H);

  // screen with a soft lower bulge, like the reference visor
  if (withScreen) {
    const g = ctx.createLinearGradient(0, 0, 0, FACE_H);
    g.addColorStop(0, "#1a1534");
    g.addColorStop(0.55, "#0b0920");
    g.addColorStop(1, "#05040f");
    ctx.fillStyle = g;
    roundRect(ctx, 6, 6, FACE_W - 12, FACE_H - 12, 250);
    ctx.fill();
  }

  const lx = 300;
  const rx = FACE_W - 300;
  const ey = 280;
  const w = 38;

  const arcUp = (cx: number, r = 110) => ctx.arc(cx, ey + 40, r, Math.PI * 1.15, Math.PI * 1.85);
  const smile = (r = 75, y = 430) => ctx.arc(FACE_W / 2, y - r, r, Math.PI * 0.2, Math.PI * 0.8);

  switch (expression) {
    case "happy":
      glowStroke(ctx, cyan, w, () => arcUp(lx));
      glowStroke(ctx, cyan, w, () => arcUp(rx));
      glowStroke(ctx, cyan, w * 0.85, () => smile());
      break;
    case "laugh":
      glowStroke(ctx, cyan, w, () => {
        ctx.moveTo(lx - 60, ey - 50);
        ctx.lineTo(lx + 50, ey);
        ctx.lineTo(lx - 60, ey + 50);
      });
      glowStroke(ctx, cyan, w, () => {
        ctx.moveTo(rx + 60, ey - 50);
        ctx.lineTo(rx - 50, ey);
        ctx.lineTo(rx + 60, ey + 50);
      });
      glowFill(ctx, cyan, () => ctx.arc(FACE_W / 2, 375, 62, 0, Math.PI));
      glowFill(ctx, pink, () => ctx.arc(FACE_W / 2, 412, 30, Math.PI, 0));
      break;
    case "wink":
      glowStroke(ctx, cyan, w, () => arcUp(lx));
      glowStroke(ctx, cyan, w, () => {
        ctx.moveTo(rx + 55, ey - 40);
        ctx.lineTo(rx - 45, ey);
        ctx.lineTo(rx + 55, ey + 40);
      });
      glowStroke(ctx, cyan, w * 0.85, () => smile());
      break;
    case "surprised":
      glowStroke(ctx, cyan, w, () => ctx.arc(lx, ey, 52, 0, Math.PI * 2));
      glowStroke(ctx, cyan, w, () => ctx.arc(rx, ey, 52, 0, Math.PI * 2));
      glowStroke(ctx, cyan, w * 0.8, () => ctx.arc(FACE_W / 2, 420, 30, 0, Math.PI * 2));
      break;
    case "love":
      glowFill(ctx, pink, () => heart(ctx, lx, ey, 70));
      glowFill(ctx, pink, () => heart(ctx, rx, ey, 70));
      glowStroke(ctx, cyan, w * 0.85, () => smile(55));
      break;
    case "curious":
      glowStroke(ctx, cyan, w, () => ctx.arc(lx, ey + 10, 44, 0, Math.PI * 2));
      glowStroke(ctx, cyan, w, () => ctx.arc(rx, ey - 10, 50, 0, Math.PI * 2));
      glowStroke(ctx, cyan, w * 0.8, () => {
        ctx.moveTo(FACE_W / 2 - 50, 410);
        ctx.quadraticCurveTo(FACE_W / 2, 380, FACE_W / 2 + 50, 405);
      });
      break;
    case "determined":
      glowStroke(ctx, cyan, w, () => {
        ctx.moveTo(lx - 75, ey - 30);
        ctx.lineTo(lx + 70, ey + 10);
        ctx.moveTo(lx - 55, ey + 40);
        ctx.quadraticCurveTo(lx, ey + 75, lx + 55, ey + 40);
      });
      glowStroke(ctx, cyan, w, () => {
        ctx.moveTo(rx + 75, ey - 30);
        ctx.lineTo(rx - 70, ey + 10);
        ctx.moveTo(rx + 55, ey + 40);
        ctx.quadraticCurveTo(rx, ey + 75, rx - 55, ey + 40);
      });
      glowStroke(ctx, cyan, w * 0.8, () => {
        ctx.moveTo(FACE_W / 2 - 45, 420);
        ctx.quadraticCurveTo(FACE_W / 2, 400, FACE_W / 2 + 45, 420);
      });
      break;
    case "sleepy":
      glowStroke(ctx, cyan, w, () => ctx.arc(lx, ey - 10, 70, Math.PI * 0.15, Math.PI * 0.85));
      glowStroke(ctx, cyan, w, () => ctx.arc(rx, ey - 10, 70, Math.PI * 0.15, Math.PI * 0.85));
      glowStroke(ctx, cyan, w * 0.8, () => smile(40, 420));
      ctx.save();
      ctx.font = "bold 90px sans-serif";
      ctx.fillStyle = cyan;
      ctx.shadowColor = cyan;
      ctx.shadowBlur = 20;
      ctx.fillText("z", rx + 90, 170);
      ctx.font = "bold 60px sans-serif";
      ctx.fillText("z", rx + 150, 110);
      ctx.restore();
      break;
    case "starry":
      glowFill(ctx, gold, () => star(ctx, lx, ey, 80));
      glowFill(ctx, gold, () => star(ctx, rx, ey, 80));
      glowStroke(ctx, cyan, w * 0.85, () => smile(50));
      break;
    case "calm":
      glowStroke(ctx, cyan, w, () => ctx.arc(lx, ey - 20, 80, Math.PI * 0.2, Math.PI * 0.8));
      glowStroke(ctx, cyan, w, () => ctx.arc(rx, ey - 20, 80, Math.PI * 0.2, Math.PI * 0.8));
      glowStroke(ctx, cyan, w * 0.8, () => smile(45, 410));
      break;
  }

  // blush marks, three short slanted strokes under each eye
  if (expression !== "determined" && expression !== "surprised") {
    for (const bx of [lx + 110, rx + 75]) {
      for (let i = 0; i < 3; i++) {
        glowStroke(ctx, pink, 9, () => {
          const x = bx - 40 + i * 20;
          ctx.moveTo(x, ey + 115);
          ctx.lineTo(x - 10, ey + 145);
        });
      }
    }
  }
}

/** Face texture; `withScreen: false` draws only the glowing features on transparency (for overlays). */
export function createFaceTexture(expression: BotExpression, withScreen = true) {
  const [c, ctx] = canvas(FACE_W, FACE_H);
  drawFace(ctx, expression, withScreen);
  const tex = toTexture(c);
  return {
    texture: tex,
    set(next: BotExpression) {
      drawFace(ctx, next, withScreen);
      tex.needsUpdate = true;
    },
  };
}

/* ---------- logos & fabric ---------- */

export function kfBadge(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  const g = ctx.createLinearGradient(x, y, x + s, y + s);
  g.addColorStop(0, "#8b5cf6");
  g.addColorStop(1, BOT_COLORS.purpleDeep);
  ctx.fillStyle = g;
  roundRect(ctx, x, y, s, s, s * 0.24);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = `italic 900 ${s * 0.52}px sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("KF", x + s / 2, y + s * 0.5);
  // lavender swoosh under the letters
  ctx.strokeStyle = "#c4b5fd";
  ctx.lineWidth = s * 0.045;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.ellipse(x + s * 0.52, y + s * 0.66, s * 0.36, s * 0.1, -0.12, 0.1 * Math.PI, 0.95 * Math.PI);
  ctx.stroke();
}

/** Chest print: KF badge + "KoreaFarsi / AI Hub". Transparent background. */
export function createChestLogoTexture() {
  const [c, ctx] = canvas(660, 384);
  kfBadge(ctx, 280, 30, 100);
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#3b2a6e";
  ctx.font = "bold 58px sans-serif";
  ctx.fillText("KoreaFarsi", 330, 220);
  ctx.fillStyle = BOT_COLORS.purple;
  ctx.font = "600 52px sans-serif";
  ctx.fillText("AI Hub", 330, 290);
  return toTexture(c);
}

/** Ear-cup face: dark disc with the KF mark and a swoosh. */
export function createEarLogoTexture() {
  const [c, ctx] = canvas(512, 512);
  const g = ctx.createRadialGradient(220, 200, 20, 256, 256, 256);
  g.addColorStop(0, "#2a2150");
  g.addColorStop(1, BOT_COLORS.dark);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
  ctx.fillStyle = "#ffffff";
  ctx.font = "italic 900 190px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("KF", 250, 245);
  ctx.strokeStyle = "#c4b5fd";
  ctx.lineWidth = 14;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.ellipse(256, 300, 170, 40, -0.12, 0.15 * Math.PI, 0.95 * Math.PI);
  ctx.stroke();
  return toTexture(c);
}

/** Purple scarf fabric with a Korean lattice motif and one light diagonal band. */
export function createScarfTexture() {
  const [c, ctx] = canvas(1024, 512);
  ctx.fillStyle = "#6a22c9";
  ctx.fillRect(0, 0, 1024, 512);

  // subtle woven noise
  for (let i = 0; i < 4000; i++) {
    ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.05})`;
    ctx.fillRect(Math.random() * 1024, Math.random() * 512, 2, 2);
  }

  // lattice blocks along the lower hem
  ctx.strokeStyle = "rgba(225,205,255,0.75)";
  ctx.lineWidth = 5;
  const cell = 46;
  for (let x = 10; x < 1024; x += cell + 8) {
    for (let row = 0; row < 3; row++) {
      const y = 512 - 30 - (row + 1) * (cell + 6);
      ctx.strokeRect(x, y, cell, cell);
      ctx.beginPath();
      if ((x / cell + row) % 2 < 1) {
        ctx.moveTo(x + cell / 2, y);
        ctx.lineTo(x + cell / 2, y + cell / 2);
        ctx.lineTo(x + cell, y + cell / 2);
      } else {
        ctx.moveTo(x, y + cell / 2);
        ctx.lineTo(x + cell / 2, y + cell / 2);
        ctx.lineTo(x + cell / 2, y + cell);
      }
      ctx.stroke();
    }
  }

  // diagonal sash
  ctx.save();
  ctx.translate(512, 160);
  ctx.rotate(-0.22);
  ctx.fillStyle = "rgba(235,220,255,0.55)";
  ctx.fillRect(-600, -14, 1200, 28);
  ctx.restore();
  return toTexture(c);
}

/** Tablet screen with a small KF mark. */
export function createTabletTexture() {
  const [c, ctx] = canvas(256, 384);
  const g = ctx.createLinearGradient(0, 0, 256, 384);
  g.addColorStop(0, "#d9d4f5");
  g.addColorStop(1, "#9d95c9");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 384);
  return toTexture(c);
}
