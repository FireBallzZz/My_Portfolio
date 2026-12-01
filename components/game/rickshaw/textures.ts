/** Procedural canvas textures — no image downloads. The rickshaw hood and
 *  back panel borrow the language of Dhaka rickshaw art: hand-painted
 *  bands, scallops, flowers and bold primary colours. */

import * as THREE from "three";

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  return { c, ctx };
}

function toTexture(c: HTMLCanvasElement, repeat = false) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
  }
  return t;
}

function flower(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, petal: string, core: string) {
  ctx.fillStyle = petal;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.ellipse(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, r * 0.45, r * 0.28, a, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.3, 0, Math.PI * 2);
  ctx.fill();
}

/** Hood fabric: painted bands with scallops and flowers. */
export function hoodTexture() {
  const { c, ctx } = canvas(512, 256);
  const bands = ["#d7263d", "#1b998b", "#f4d35e", "#2e86de", "#d7263d"];
  const bh = 256 / bands.length;
  bands.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.fillRect(0, i * bh, 512, bh);
    // scalloped edge
    ctx.fillStyle = bands[(i + 1) % bands.length];
    for (let x = 0; x < 512; x += 24) {
      ctx.beginPath();
      ctx.arc(x + 12, (i + 1) * bh, 9, Math.PI, 0);
      ctx.fill();
    }
  });
  for (let x = 32; x < 512; x += 64) {
    flower(ctx, x, bh * 2.5, 16, "#ffffff", "#d7263d");
  }
  for (let x = 0; x < 512; x += 64) {
    flower(ctx, x, bh * 0.5, 10, "#f4d35e", "#1b1b1b");
  }
  return toTexture(c);
}

/** Back panel: a painted scene — sunset, river, boat — framed in tin trim. */
export function backPanelTexture() {
  const { c, ctx } = canvas(256, 192);
  const sky = ctx.createLinearGradient(0, 0, 0, 120);
  sky.addColorStop(0, "#ff7a59");
  sky.addColorStop(1, "#ffd166");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 256, 192);
  ctx.fillStyle = "#fff3b0";
  ctx.beginPath();
  ctx.arc(170, 92, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#1b998b";
  ctx.fillRect(0, 112, 256, 80);
  ctx.strokeStyle = "rgba(255,255,255,0.5)";
  ctx.lineWidth = 2;
  for (let y = 124; y < 190; y += 12) {
    ctx.beginPath();
    for (let x = 0; x <= 256; x += 16) ctx.lineTo(x, y + Math.sin(x * 0.2 + y) * 2);
    ctx.stroke();
  }
  // boat
  ctx.fillStyle = "#3d2c1e";
  ctx.beginPath();
  ctx.moveTo(50, 132);
  ctx.quadraticCurveTo(100, 156, 150, 132);
  ctx.lineTo(50, 132);
  ctx.fill();
  ctx.fillStyle = "#f7f7f2";
  ctx.beginPath();
  ctx.moveTo(98, 130);
  ctx.lineTo(98, 82);
  ctx.lineTo(130, 126);
  ctx.fill();
  // tin trim
  ctx.strokeStyle = "#e0e0e0";
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 246, 182);
  ctx.fillStyle = "#d7263d";
  for (let x = 14; x < 250; x += 20) {
    ctx.beginPath();
    ctx.arc(x, 5, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  return toTexture(c);
}

/** Neon sign: glowing text on a dark board. */
export function signTexture(text: string, color: string, width = 512) {
  const h = 128;
  const { c, ctx } = canvas(width, h);
  ctx.fillStyle = "#07080d";
  ctx.fillRect(0, 0, width, h);
  ctx.strokeStyle = color;
  ctx.globalAlpha = 0.6;
  ctx.lineWidth = 4;
  ctx.strokeRect(6, 6, width - 12, h - 12);
  ctx.globalAlpha = 1;
  const size = Math.min(72, (width - 48) / (text.length * 0.62));
  ctx.font = `600 ${size}px "Space Grotesk", "Nirmala UI", "Noto Sans Bengali", system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor = color;
  ctx.shadowBlur = 24;
  ctx.fillStyle = color;
  ctx.fillText(text, width / 2, h / 2 + 4);
  ctx.shadowBlur = 6;
  ctx.fillStyle = "#ffffff";
  ctx.globalAlpha = 0.85;
  ctx.fillText(text, width / 2, h / 2 + 4);
  return toTexture(c);
}

/** Facade with a mix of lit and dark windows, tiles every 4 m. */
export function windowsTexture(seed = 1) {
  const { c, ctx } = canvas(128, 128);
  let s = seed;
  const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  ctx.fillStyle = "#1a1d2a";
  ctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 2; y++) {
    for (let x = 0; x < 2; x++) {
      const r = rand();
      ctx.fillStyle = r > 0.62 ? "#ffcf7a" : r > 0.5 ? "#9fd8ff" : "#0d0f17";
      ctx.fillRect(x * 64 + 14, y * 64 + 16, 36, 30);
      if (r > 0.5) {
        ctx.fillStyle = "rgba(0,0,0,0.25)";
        ctx.fillRect(x * 64 + 31, y * 64 + 16, 2, 30);
      }
    }
  }
  return toTexture(c, true);
}

/** Soft radial light pool, used additively on the ground. */
export function glowTexture() {
  const { c, ctx } = canvas(128, 128);
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.4, "rgba(255,255,255,0.35)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return toTexture(c);
}

/** The player's back board: a painted river scene on top and, below it,
 *  hand-lettered Bangla: the rider's name and phone number, the way Dhaka
 *  rickshaw owners paint theirs. Redraws once the Bangla web font loads. */
export function riderPanelTexture(name: string, line2: string) {
  const W = 512;
  const H = 320;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d")!;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  const cssFamily =
    getComputedStyle(document.body).getPropertyValue("--font-galada").trim() || "";
  const family = `${cssFamily ? cssFamily + ", " : ""}"Nirmala UI", "Noto Sans Bengali", "Vrinda", sans-serif`;

  const draw = () => {
    // scene
    const sky = ctx.createLinearGradient(0, 0, 0, 96);
    sky.addColorStop(0, "#ff6b4a");
    sky.addColorStop(1, "#ffd166");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, 96);
    ctx.fillStyle = "#fff3b0";
    ctx.beginPath();
    ctx.arc(380, 62, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#1b998b";
    ctx.fillRect(0, 80, W, 26);
    ctx.fillStyle = "#3d2c1e";
    ctx.beginPath();
    ctx.moveTo(150, 92);
    ctx.quadraticCurveTo(210, 110, 270, 92);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#fffaf0";
    ctx.beginPath();
    ctx.moveTo(204, 90);
    ctx.lineTo(204, 48);
    ctx.lineTo(236, 86);
    ctx.closePath();
    ctx.fill();
    // flowers in the corners
    const flower = (x: number, y: number, r: number, col: string) => {
      ctx.fillStyle = col;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, r * 0.45, r * 0.28, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#f4c430";
      ctx.beginPath();
      ctx.arc(x, y, r * 0.3, 0, Math.PI * 2);
      ctx.fill();
    };
    flower(40, 44, 24, "#ff4f9a");
    flower(W - 40, 44, 24, "#ff4f9a");

    // lettering board
    ctx.fillStyle = "#d7263d";
    ctx.fillRect(0, 106, W, H - 106);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.font = `104px ${family}`;
    ctx.lineWidth = 12;
    ctx.strokeStyle = "#1c1530";
    ctx.strokeText(name, W / 2, 176);
    ctx.fillStyle = "#f4c430";
    ctx.fillText(name, W / 2, 176);
    ctx.font = `58px ${family}`;
    ctx.lineWidth = 7;
    ctx.strokeText(line2, W / 2, 268);
    ctx.fillStyle = "#fffaf0";
    ctx.fillText(line2, W / 2, 268);

    // tin trim with punched dots
    ctx.strokeStyle = "#e6e9ee";
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, W - 14, H - 14);
    ctx.fillStyle = "#1c1530";
    for (let x = 20; x < W - 10; x += 22) {
      ctx.beginPath();
      ctx.arc(x, 7, 2.5, 0, Math.PI * 2);
      ctx.arc(x, H - 7, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    tex.needsUpdate = true;
  };
  draw();
  if (cssFamily && document.fonts?.load) {
    void document.fonts.load(`104px ${cssFamily}`, name).then(draw).catch(() => undefined);
  }
  return tex;
}
