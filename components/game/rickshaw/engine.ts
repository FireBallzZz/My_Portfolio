/** Rickshaw Run — Three.js engine. Framework-free: the React shell creates
 *  it, feeds it input and listens for events. Arcade physics, no physics
 *  library: the rickshaw is a circle, blocks are boxes, traffic is capsules. */

import * as THREE from "three";
import {
  BLOCK,
  GRID,
  HALF,
  ROAD,
  STOPS,
  blockCenter,
  isLandmark,
  roadAt,
  stopZone,
  type Stop,
  type StopId,
} from "./world";
import {
  backPanelTexture,
  glowTexture,
  hoodTexture,
  signTexture,
  windowsTexture,
} from "./textures";
import { sfx } from "./sound";

export type GameEvents = {
  onArrive: (id: StopId) => void;
  onTick: (s: { kmh: number; dist: number | null }) => void;
};

export type TouchInput = { left: boolean; right: boolean; up: boolean; down: boolean };

export type GameApi = {
  setTarget: (id: StopId | null) => void;
  setPaused: (paused: boolean) => void;
  setTouch: (t: Partial<TouchInput>) => void;
  ring: () => void;
  reset: () => void;
  dispose: () => void;
};

const PLAYER_R = 1.45;
const PLAYER_SCALE = 1.4;
const MAX_V = 13;
const MAX_REV = -4;
const ACCEL = 12;
const BRAKE = 22;
const DRAG = 3.2;
const TURN = 2.3;
const ARRIVE_R = 4.5;
const BG = 0x0a0b14;

type Vehicle = {
  mesh: THREE.Group;
  axis: "x" | "z";
  line: number; // fixed coordinate (road centre + lane offset)
  dir: 1 | -1;
  s: number; // position along axis
  v: number;
  cruise: number;
  half: number; // half length
  honkCd: number;
};

/* ------------------------------------------------------------------ */
/* Builders                                                            */
/* ------------------------------------------------------------------ */

const lam = (color: THREE.ColorRepresentation, extra: THREE.MeshLambertMaterialParameters = {}) =>
  new THREE.MeshLambertMaterial({ color, ...extra });
const basic = (color: THREE.ColorRepresentation, extra: THREE.MeshBasicMaterialParameters = {}) =>
  new THREE.MeshBasicMaterial({ color, ...extra });

function box(w: number, h: number, d: number, mat: THREE.Material) {
  return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
}

/** Box with UVs scaled to metres so a repeating facade tiles evenly. */
function facadeBox(w: number, h: number, d: number, mat: THREE.Material, tile = 6) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  // Box faces: +x, -x, +y, -y, +z, -z — 4 verts each.
  const dims: [number, number][] = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) {
    const [fu, fv] = dims[f];
    for (let k = 0; k < 4; k++) {
      const i = f * 4 + k;
      uv.setXY(i, (uv.getX(i) * fu) / tile, (uv.getY(i) * fv) / tile);
    }
  }
  return new THREE.Mesh(g, mat);
}

function buildRickshaw(hood: THREE.Texture, back: THREE.Texture, simple = false) {
  const g = new THREE.Group();
  const metal = lam(0x2b2f3a);
  const chrome = lam(0xc9ced6);
  const tyre = lam(0x111111);

  const wheel = () => {
    const w = new THREE.Group();
    const t = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.06, 6, 18), tyre);
    t.rotation.y = Math.PI / 2;
    w.add(t);
    if (!simple) {
      for (let i = 0; i < 4; i++) {
        const spoke = box(0.02, 0.8, 0.02, chrome);
        spoke.rotation.x = (i / 4) * Math.PI;
        w.add(spoke);
      }
    }
    return w;
  };

  const front = wheel();
  front.position.set(0, 0.45, 1.5);
  const rl = wheel();
  rl.position.set(-0.6, 0.45, -0.5);
  const rr = wheel();
  rr.position.set(0.6, 0.45, -0.5);
  g.add(front, rl, rr);

  // frame
  const beam = box(0.1, 0.1, 2.1, metal);
  beam.position.set(0, 0.7, 0.5);
  const axle = box(1.3, 0.08, 0.08, metal);
  axle.position.set(0, 0.45, -0.5);
  const fork = box(0.06, 0.8, 0.06, chrome);
  fork.position.set(0, 0.85, 1.5);
  const bars = box(0.6, 0.05, 0.05, chrome);
  bars.position.set(0, 1.25, 1.42);
  g.add(beam, axle, fork, bars);

  // passenger seat + footboard
  const board = box(1.25, 0.06, 0.9, lam(0x3a2a1e));
  board.position.set(0, 0.68, -0.2);
  const seat = box(1.15, 0.22, 0.55, lam(0xb3202f));
  seat.position.set(0, 1.0, -0.55);
  const seatBack = box(1.15, 0.55, 0.12, lam(0xb3202f));
  seatBack.position.set(0, 1.3, -0.82);
  g.add(board, seat, seatBack);

  // painted back panel
  const panel = new THREE.Mesh(
    new THREE.PlaneGeometry(1.15, 0.7),
    new THREE.MeshBasicMaterial({ map: back })
  );
  panel.position.set(0, 0.95, -0.9);
  panel.rotation.y = Math.PI;
  g.add(panel);

  // hood — half cylinder with painted fabric
  const hoodMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.66, 0.66, 0.95, 18, 1, true, -Math.PI / 2, Math.PI),
    new THREE.MeshLambertMaterial({ map: hood, side: THREE.DoubleSide })
  );
  hoodMesh.rotation.z = Math.PI / 2;
  hoodMesh.rotation.y = Math.PI / 2;
  hoodMesh.position.set(0, 1.55, -0.6);
  hoodMesh.scale.set(1, 1, 0.85);
  g.add(hoodMesh);

  // rider
  const skin = lam(0x8d5a3b);
  const shirt = lam(simple ? 0x4a6fa5 : 0xf2f2f2);
  const lungi = lam(simple ? 0x2e7d5b : 0x1f6f8b);
  const torso = box(0.38, 0.55, 0.26, shirt);
  torso.position.set(0, 1.62, 0.78);
  torso.rotation.x = 0.25;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), skin);
  head.position.set(0, 2.03, 0.88);
  const gamcha = box(0.32, 0.06, 0.3, lam(0xd7263d));
  gamcha.position.set(0, 2.15, 0.88);
  const saddle = box(0.2, 0.06, 0.3, metal);
  saddle.position.set(0, 1.3, 0.72);
  g.add(torso, head, gamcha, saddle);

  const legs: THREE.Group[] = [];
  for (const side of [-1, 1]) {
    const hip = new THREE.Group();
    hip.position.set(0.11 * side, 1.32, 0.76);
    const leg = box(0.13, 0.62, 0.14, lungi);
    leg.position.y = -0.3;
    hip.add(leg);
    g.add(hip);
    legs.push(hip);
  }

  // headlamp + light pool
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), basic(0xfff3c4));
  lamp.position.set(0, 1.15, 1.6);
  g.add(lamp);

  return { group: g, wheels: [front, rl, rr], legs };
}

function buildVehicle(kind: "cng" | "bus" | "car" | "rickshaw", hood: THREE.Texture, back: THREE.Texture) {
  const g = new THREE.Group();
  let half = 1.3;
  if (kind === "rickshaw") {
    const r = buildRickshaw(hood, back, true);
    g.add(r.group);
    half = 1.3;
  } else if (kind === "cng") {
    // Dhaka's green CNG auto-rickshaw: green body, black cage roof
    const body = box(1.4, 0.9, 2.4, lam(0x1e8f4e));
    body.position.y = 0.75;
    const roof = box(1.45, 0.08, 2.2, lam(0x111111));
    roof.position.y = 1.85;
    const cage = box(1.38, 0.9, 1.4, lam(0x16181f, { transparent: true, opacity: 0.85 }));
    cage.position.set(0, 1.4, -0.3);
    const nose = box(1.0, 0.7, 0.4, lam(0x1e8f4e));
    nose.position.set(0, 0.8, 1.35);
    const lamp = box(0.18, 0.12, 0.04, basic(0xfff3c4));
    lamp.position.set(0, 1.0, 1.56);
    g.add(body, roof, cage, nose, lamp);
    half = 1.5;
  } else if (kind === "bus") {
    const palettes = [0xc0392b, 0x2e86de, 0xf39c12, 0x8e44ad];
    const col = palettes[Math.floor(Math.random() * palettes.length)];
    const body = box(2.5, 2.6, 9, lam(col));
    body.position.y = 1.6;
    const stripe = box(2.52, 0.3, 9.02, lam(0xf4f4f4));
    stripe.position.y = 1.3;
    const glass = box(2.54, 0.7, 8.4, basic(0xffd89a));
    glass.position.y = 2.25;
    const front = box(2.2, 0.8, 0.05, basic(0x9fd8ff));
    front.position.set(0, 2.2, 4.52);
    g.add(body, stripe, glass, front);
    half = 4.6;
  } else {
    const col = Math.random() > 0.5 ? 0xf1c40f : 0xe8e8e8;
    const body = box(1.8, 0.8, 4, lam(col));
    body.position.y = 0.7;
    const cabin = box(1.6, 0.6, 2.2, lam(0x1a1d2a));
    cabin.position.set(0, 1.4, -0.2);
    const lamp = box(1.4, 0.1, 0.04, basic(0xfff3c4));
    lamp.position.set(0, 0.8, 2.02);
    g.add(body, cabin, lamp);
    half = 2.1;
  }
  return { group: g, half };
}

/* ------------------------------------------------------------------ */
/* Engine                                                              */
/* ------------------------------------------------------------------ */

export function createGame(
  container: HTMLElement,
  minimap: HTMLCanvasElement | null,
  events: GameEvents
): GameApi {
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(x: T) => (disposables.push(x), x);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.setClearColor(BG);
  renderer.domElement.style.display = "block";
  renderer.domElement.setAttribute("aria-label", "Rickshaw Run game view");
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(BG, 55, 150);
  const camera = new THREE.PerspectiveCamera(42, 1, 0.5, 400);

  scene.add(new THREE.HemisphereLight(0x8a93ff, 0x14121a, 1.4));
  const moon = new THREE.DirectionalLight(0xbfd0ff, 0.9);
  moon.position.set(-40, 80, 30);
  scene.add(moon);

  // textures
  const hoodTex = track(hoodTexture());
  const backTex = track(backPanelTexture());
  const glowTex = track(glowTexture());
  const facades = [1, 7, 13, 29].map((s) => track(windowsTexture(s)));

  /* ---------- ground, roads, markings ---------- */
  const size = HALF * 2 + 120;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(size, size), lam(0x121320));
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  const sidewalkMat = lam(0x232534);
  const curbMat = lam(0x3a3d4f);
  const inner = BLOCK - ROAD;
  for (let i = 0; i < GRID; i++) {
    for (let j = 0; j < GRID; j++) {
      const walk = box(inner, 0.25, inner, sidewalkMat);
      walk.position.set(blockCenter(i), 0.125, blockCenter(j));
      const curb = box(inner + 0.4, 0.2, inner + 0.4, curbMat);
      curb.position.copy(walk.position);
      curb.position.y = 0.1;
      scene.add(curb, walk);
    }
  }

  // dashed centre lines (instanced)
  const dashGeo = new THREE.PlaneGeometry(0.25, 2.2);
  dashGeo.rotateX(-Math.PI / 2);
  const dashes: THREE.Matrix4[] = [];
  const m4 = new THREE.Matrix4();
  for (let k = 0; k <= GRID; k++) {
    for (let t = -HALF; t <= HALF; t += 5) {
      // skip intersections
      const local = ((t + HALF) % BLOCK + BLOCK) % BLOCK;
      if (local < ROAD / 2 + 1 || local > BLOCK - ROAD / 2 - 1) continue;
      dashes.push(m4.clone().makeTranslation(roadAt(k), 0.02, t));
      const r = new THREE.Matrix4().makeRotationY(Math.PI / 2);
      dashes.push(new THREE.Matrix4().makeTranslation(t, 0.02, roadAt(k)).multiply(r));
    }
  }
  const dashMesh = new THREE.InstancedMesh(dashGeo, basic(0xe9eaf2, { transparent: true, opacity: 0.28 }), dashes.length);
  dashes.forEach((m, i) => dashMesh.setMatrixAt(i, m));
  scene.add(dashMesh);

  /* ---------- street lights (instanced poles + glow pools) ---------- */
  const lampSpots: [number, number][] = [];
  for (let i = 0; i < GRID; i++) {
    for (let j = 0; j < GRID; j++) {
      const cx = blockCenter(i);
      const cz = blockCenter(j);
      const o = inner / 2 - 0.6;
      lampSpots.push([cx - o, cz - o], [cx + o, cz + o]);
    }
  }
  const poleMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.08, 0.1, 5, 6), lam(0x3a3d4f), lampSpots.length);
  const bulbMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.22, 8, 6), basic(0xffd59a), lampSpots.length);
  const poolMat = new THREE.MeshBasicMaterial({
    map: glowTex,
    color: 0xffb860,
    transparent: true,
    opacity: 0.32,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const poolGeo = new THREE.PlaneGeometry(14, 14);
  poolGeo.rotateX(-Math.PI / 2);
  const poolMesh = new THREE.InstancedMesh(poolGeo, poolMat, lampSpots.length);
  lampSpots.forEach(([x, z], i) => {
    poleMesh.setMatrixAt(i, m4.makeTranslation(x, 2.5, z));
    bulbMesh.setMatrixAt(i, m4.makeTranslation(x, 5.05, z));
    poolMesh.setMatrixAt(i, m4.makeTranslation(x, 0.3, z));
  });
  scene.add(poleMesh, bulbMesh, poolMesh);

  /* ---------- buildings ---------- */
  let seed = 42;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const facadeMats = facades.map((t) => lam(0xffffff, { map: t }));
  const roofMat = lam(0x1b1d29);
  const shopSigns = ["BIRYANI", "MOBILE SERVIS", "TAILOR", "PHARMACY", "ঢাকা", "CYBER CAFE", "MISHTI", "SHOES", "চা", "PRINT"];
  const signColors = ["#ff5d73", "#22d3ee", "#ffd166", "#4cc38a", "#ff9f43", "#a78bfa"];

  const addSign = (text: string, color: string, w: number, x: number, y: number, z: number, rotY: number) => {
    const tex = track(signTexture(text, color, w > 6 ? 768 : 512));
    const mat = track(new THREE.MeshBasicMaterial({ map: tex }));
    const geo = track(new THREE.PlaneGeometry(w, w / (w > 6 ? 6 : 4)));
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.y = rotY;
    scene.add(m);
    return m;
  };

  for (let i = 0; i < GRID; i++) {
    for (let j = 0; j < GRID; j++) {
      if (isLandmark(i, j)) continue;
      const cx = blockCenter(i);
      const cz = blockCenter(j);
      const cell = (inner - 2) / 2;
      for (let a = 0; a < 2; a++) {
        for (let b = 0; b < 2; b++) {
          const w = cell - 1 - rand() * 3;
          const d = cell - 1 - rand() * 3;
          const h = 6 + rand() * rand() * 30;
          const x = cx + (a - 0.5) * cell;
          const z = cz + (b - 0.5) * cell;
          const bld = facadeBox(w, h, d, facadeMats[Math.floor(rand() * facadeMats.length)]);
          bld.position.set(x, h / 2 + 0.25, z);
          const roof = box(w + 0.3, 0.3, d + 0.3, roofMat);
          roof.position.set(x, h + 0.4, z);
          scene.add(bld, roof);
          // occasional shop sign facing the nearest road
          if (rand() > 0.55) {
            const text = shopSigns[Math.floor(rand() * shopSigns.length)];
            const col = signColors[Math.floor(rand() * signColors.length)];
            const faceX = a === 0 ? -1 : 1;
            if (rand() > 0.5) {
              addSign(text, col, Math.min(w - 0.5, 5), x, 3.2, z + (b === 0 ? -1 : 1) * (d / 2 + 0.05), b === 0 ? Math.PI : 0);
            } else {
              addSign(text, col, Math.min(d - 0.5, 5), x + faceX * (w / 2 + 0.05), 3.2, z, faceX * Math.PI / 2);
            }
          }
        }
      }
    }
  }

  /* ---------- landmarks + drop zones ---------- */
  const zoneMeshes = new Map<StopId, THREE.Mesh>();
  const ringGeo = track(new THREE.RingGeometry(ARRIVE_R - 0.6, ARRIVE_R, 40));
  ringGeo.rotateX(-Math.PI / 2);

  const faceRot: Record<Stop["side"], number> = { n: Math.PI, s: 0, e: Math.PI / 2, w: -Math.PI / 2 };
  const faceDir: Record<Stop["side"], [number, number]> = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] };

  for (const stop of STOPS) {
    const cx = blockCenter(stop.block[0]);
    const cz = blockCenter(stop.block[1]);
    const [fx, fz] = faceDir[stop.side];
    const color = new THREE.Color(stop.color);
    const body = lam(color.clone().multiplyScalar(0.25).add(new THREE.Color(0x1a1d2a)));
    const mat = facadeMats[0];

    const add = (m: THREE.Object3D) => (scene.add(m), m);
    /** Place something in the block's facing frame: `along` is the distance
     *  from block centre towards the road, `across` is sideways. */
    const at = (m: THREE.Object3D, along: number, across: number, y: number) => {
      m.position.set(cx + fx * along + (fz ? across : 0), y, cz + fz * along + (fx ? across : 0));
      m.rotation.y = faceRot[stop.side];
      return add(m);
    };
    /** Box whose front face sits `front` metres from block centre. */
    const front = (width: number, height: number, depth: number, frontAt: number, m: THREE.Material, y0 = 0.25, facade = true) => {
      const g = facade ? facadeBox(width, height, depth, m) : box(width, height, depth, m);
      return at(g, frontAt - depth / 2, 0, y0 + height / 2);
    };
    const sign = (text: string, w: number, frontAt: number, y: number) =>
      at(addSign(text, stop.color, w, 0, 0, 0, 0), frontAt + 0.06, 0, y);

    if (stop.id === "uap") {
      front(22, 12, 16, 6, mat);
      const portico = box(11, 0.8, 5, body);
      at(portico, 8.5, 0, 6);
      for (const o of [-4.5, -1.5, 1.5, 4.5]) at(box(0.6, 5.6, 0.6, lam(0xdedede)), 10.5, o, 3.05);
      sign("UAP · UNIVERSITY OF ASIA PACIFIC", 16, 6, 9.8);
    } else if (stop.id === "lab") {
      front(18, 10, 18, 9, mat);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(5, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), lam(0xcfd6e6));
      dome.position.set(cx, 10.25, cz);
      add(dome);
      const mast = box(0.3, 6, 0.3, lam(0x9aa3b5));
      mast.position.set(cx, 17, cz);
      add(mast);
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.4, 8, 6), basic(stop.color));
      tip.position.set(cx, 20.2, cz);
      add(tip);
      sign("RESEARCH LAB", 12, 9, 7.5);
    } else if (stop.id === "eutropia") {
      front(14, 34, 14, 7, lam(0x1c3b4a, { emissive: 0x0b2a2a }));
      for (let y = 3; y < 34; y += 3) {
        const band = box(14.1, 0.25, 14.1, basic(0x4cc38a, { transparent: true, opacity: 0.35 }));
        band.position.set(cx, y, cz);
        add(band);
      }
      sign("EUTROPIA", 12, 7, 30);
      sign("EUTROPIA", 8, 7, 4);
    } else if (stop.id === "bazaar") {
      const awnings = [0xd7263d, 0xf4d35e, 0x1b998b, 0x2e86de, 0xff7ab6, 0xff9f43];
      let n = 0;
      for (const along of [4, -5]) {
        for (const across of [-8, 0, 8]) {
          at(box(6, 2.4, 4, lam(0x3a2a1e)), along, across, 1.45);
          const awn = box(6.6, 0.25, 4.8, lam(awnings[n++ % awnings.length]));
          at(awn, along + 0.6, across, 2.9);
        }
      }
      // gate with the sign on top
      for (const o of [-7, 7]) at(box(0.4, 5.5, 0.4, lam(0x9aa3b5)), 11, o, 3);
      sign("PROJECT BAZAAR", 14, 11, 5.8);
    } else if (stop.id === "tong") {
      front(5, 3, 4, 10, lam(0x5a3d2b), 0.25, false);
      at(box(6, 0.2, 5.4, lam(0x8a8f9a)), 8.4, 0, 3.4);
      at(new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.5, 0.7, 10), lam(0xc9ced6)), 10.6, 1.4, 1.0);
      at(box(4, 0.5, 0.8, lam(0x3a2a1e)), 12, 0, 0.5);
      front(14, 14, 14, 3, facadeMats[2]);
      sign("চা · CHA", 5, 10, 4.4);
    } else {
      // GPO — long, low civic building with a clock
      front(24, 11, 16, 8, mat);
      at(new THREE.Mesh(new THREE.CircleGeometry(1.6, 24), basic(0xf7f3e3)), 8.06, 0, 9);
      sign("DHAKA GPO", 12, 8, 6.2);
    }

    // drop zone ring
    const z = stopZone(stop);
    const ring = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({ color: stop.color, transparent: true, opacity: 0.25, depthWrite: false })
    );
    ring.position.set(z.x, 0.05, z.z);
    scene.add(ring);
    zoneMeshes.set(stop.id, ring);
  }

  // target beacon — a tall soft light column
  const beacon = new THREE.Mesh(
    new THREE.CylinderGeometry(1.2, 2.2, 60, 16, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
  );
  beacon.visible = false;
  scene.add(beacon);

  /* ---------- player ---------- */
  const player = buildRickshaw(hoodTex, backTex);
  player.group.scale.setScalar(PLAYER_SCALE);
  scene.add(player.group);
  const headPool = new THREE.Mesh(
    new THREE.PlaneGeometry(6, 9),
    new THREE.MeshBasicMaterial({ map: glowTex, color: 0xfff1c9, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  headPool.rotation.x = -Math.PI / 2;
  headPool.position.set(0, 0.06, 5.5);
  player.group.add(headPool);

  // direction arrow (chevron) floating above the rickshaw
  const chevShape = new THREE.Shape();
  chevShape.moveTo(0, 1.2);
  chevShape.lineTo(0.9, -0.4);
  chevShape.lineTo(0, 0.1);
  chevShape.lineTo(-0.9, -0.4);
  chevShape.closePath();
  const chevGeo = new THREE.ShapeGeometry(chevShape);
  chevGeo.rotateX(Math.PI / 2); // tip points +z, like the rickshaw
  const arrow = new THREE.Mesh(chevGeo, basic(0xffffff, { transparent: true, opacity: 0.85, depthTest: false, side: THREE.DoubleSide }));
  arrow.renderOrder = 10;
  arrow.scale.setScalar(1.5);
  scene.add(arrow);

  const START = { x: roadAt(3), z: roadAt(3) + 6, heading: Math.PI };
  const state = {
    x: START.x,
    z: START.z,
    heading: START.heading,
    v: 0,
    pedal: 0,
    target: null as StopId | null,
    arrived: false,
    paused: false,
  };

  /* ---------- traffic ---------- */
  const vehicles: Vehicle[] = [];
  const kinds: ("cng" | "bus" | "car" | "rickshaw")[] = ["cng", "cng", "cng", "bus", "car", "rickshaw", "rickshaw", "cng", "car", "bus", "cng", "rickshaw"];
  let vk = 0;
  for (let k = 0; k <= GRID; k++) {
    for (const axis of ["x", "z"] as const) {
      if ((k + (axis === "x" ? 0 : 1)) % 2 === 1 && k !== 0 && k !== GRID) continue; // thin out
      for (const dir of [1, -1] as const) {
        const kind = kinds[vk++ % kinds.length];
        const v = buildVehicle(kind, hoodTex, backTex);
        // drive on the left, as in Bangladesh
        const lane = dir === 1 ? 3 : -3;
        const veh: Vehicle = {
          mesh: v.group,
          axis,
          line: roadAt(k) + (axis === "z" ? lane : -lane),
          dir,
          s: -HALF + rand() * HALF * 2,
          v: 0,
          cruise: kind === "bus" ? 7 : kind === "rickshaw" ? 4.5 : 8 + rand() * 3,
          half: v.half,
          honkCd: 0,
        };
        scene.add(v.group);
        vehicles.push(veh);
      }
    }
  }

  const vehPos = (veh: Vehicle) =>
    veh.axis === "z" ? { x: veh.line, z: veh.s } : { x: veh.s, z: veh.line };

  /* ---------- input ---------- */
  const keys = new Set<string>();
  const touch: TouchInput = { left: false, right: false, up: false, down: false };
  const onKeyDown = (e: KeyboardEvent) => {
    const k = e.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
    if (k === " " && !e.repeat && !state.paused) sfx.bell();
    keys.add(k);
  };
  const onKeyUp = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());
  const onBlur = () => keys.clear();
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", onBlur);

  const input = () => ({
    up: touch.up || keys.has("w") || keys.has("arrowup"),
    down: touch.down || keys.has("s") || keys.has("arrowdown"),
    left: touch.left || keys.has("a") || keys.has("arrowleft"),
    right: touch.right || keys.has("d") || keys.has("arrowright"),
  });

  /* ---------- collision ---------- */
  const blockMin = (i: number) => roadAt(i) + ROAD / 2;
  const blockMax = (i: number) => roadAt(i + 1) - ROAD / 2;
  const bound = HALF + ROAD / 2 - PLAYER_R;

  function collideBlocks() {
    const i = Math.floor((state.x + HALF) / BLOCK);
    const j = Math.floor((state.z + HALF) / BLOCK);
    let hit = false;
    for (let a = i - 1; a <= i + 1; a++) {
      for (let b = j - 1; b <= j + 1; b++) {
        if (a < 0 || b < 0 || a >= GRID || b >= GRID) continue;
        const x0 = blockMin(a), x1 = blockMax(a), z0 = blockMin(b), z1 = blockMax(b);
        const px = Math.max(x0, Math.min(state.x, x1));
        const pz = Math.max(z0, Math.min(state.z, z1));
        const dx = state.x - px;
        const dz = state.z - pz;
        const d2 = dx * dx + dz * dz;
        if (d2 < PLAYER_R * PLAYER_R) {
          const d = Math.sqrt(d2) || 0.001;
          state.x = px + (dx / d) * PLAYER_R;
          state.z = pz + (dz / d) * PLAYER_R;
          hit = true;
        }
      }
    }
    if (Math.abs(state.x) > bound || Math.abs(state.z) > bound) {
      state.x = Math.max(-bound, Math.min(bound, state.x));
      state.z = Math.max(-bound, Math.min(bound, state.z));
      hit = true;
    }
    if (hit) {
      if (Math.abs(state.v) > 5) sfx.bump();
      state.v *= 0.35;
    }
  }

  function collideVehicles() {
    for (const veh of vehicles) {
      const p = vehPos(veh);
      // closest point on the vehicle's centre segment
      let cx = p.x, cz = p.z;
      if (veh.axis === "z") cz = Math.max(p.z - veh.half + 0.7, Math.min(state.z, p.z + veh.half - 0.7));
      else cx = Math.max(p.x - veh.half + 0.7, Math.min(state.x, p.x + veh.half - 0.7));
      const dx = state.x - cx;
      const dz = state.z - cz;
      const rr = PLAYER_R + 0.9;
      const d2 = dx * dx + dz * dz;
      if (d2 < rr * rr) {
        const d = Math.sqrt(d2) || 0.001;
        state.x = cx + (dx / d) * rr;
        state.z = cz + (dz / d) * rr;
        if (Math.abs(state.v) > 4) sfx.bump();
        state.v *= -0.3;
      }
    }
  }

  /* ---------- update ---------- */
  function update(dt: number, t: number) {
    const inp = input();
    const steer = (inp.left ? 1 : 0) - (inp.right ? 1 : 0);

    if (inp.up) state.v += (state.v < 0 ? BRAKE : ACCEL) * dt;
    else if (inp.down) state.v -= (state.v > 0 ? BRAKE : ACCEL * 0.6) * dt;
    else state.v -= Math.sign(state.v) * Math.min(Math.abs(state.v), DRAG * dt);
    state.v = Math.max(MAX_REV, Math.min(MAX_V, state.v));

    const grip = Math.min(1, Math.abs(state.v) / 3);
    state.heading += steer * TURN * grip * Math.sign(state.v || 1) * dt;
    state.x += Math.sin(state.heading) * state.v * dt;
    state.z += Math.cos(state.heading) * state.v * dt;
    collideBlocks();
    collideVehicles();

    // rickshaw pose
    player.group.position.set(state.x, 0, state.z);
    player.group.rotation.y = state.heading;
    player.group.rotation.z = -steer * grip * 0.06; // lean into turns
    const spin = (state.v * dt) / 0.45;
    player.wheels.forEach((w) => (w.rotation.x += spin));
    player.wheels[0].rotation.y = steer * 0.35;
    state.pedal += state.v * dt * 1.6;
    player.legs[0].rotation.x = Math.sin(state.pedal) * 0.6;
    player.legs[1].rotation.x = -Math.sin(state.pedal) * 0.6;

    // traffic
    for (const veh of vehicles) {
      const p = vehPos(veh);
      // stop for the player if they're in front, in our lane
      const ahead = veh.axis === "z" ? (state.z - p.z) * veh.dir : (state.x - p.x) * veh.dir;
      const lateral = veh.axis === "z" ? Math.abs(state.x - p.x) : Math.abs(state.z - p.z);
      let want = veh.cruise;
      if (ahead > 0 && ahead < veh.half + 6 && lateral < 2.6) {
        want = 0;
        veh.honkCd -= dt;
        if (veh.honkCd <= 0) {
          sfx.honk(veh.half > 3 ? 180 : 420);
          veh.honkCd = 2 + Math.random() * 2;
        }
      }
      // keep distance to the vehicle ahead in the same lane
      for (const o of vehicles) {
        if (o === veh || o.axis !== veh.axis || o.line !== veh.line) continue;
        const gap = (o.s - veh.s) * veh.dir;
        if (gap > 0 && gap < veh.half + o.half + 3) want = Math.min(want, o.v * 0.8);
      }
      veh.v += Math.sign(want - veh.v) * Math.min(Math.abs(want - veh.v), 10 * dt);
      veh.s += veh.v * veh.dir * dt;
      const lim = HALF + 30;
      if (veh.s > lim) veh.s = -lim;
      if (veh.s < -lim) veh.s = lim;
      const q = vehPos(veh);
      veh.mesh.position.set(q.x, 0, q.z);
      veh.mesh.rotation.y = veh.axis === "z" ? (veh.dir === 1 ? 0 : Math.PI) : veh.dir === 1 ? Math.PI / 2 : -Math.PI / 2;
    }

    // target, beacon, arrow
    let dist: number | null = null;
    zoneMeshes.forEach((m, id) => {
      const mat = m.material as THREE.MeshBasicMaterial;
      const active = id === state.target;
      mat.opacity = active ? 0.55 + Math.sin(t * 4) * 0.2 : 0.12;
    });
    if (state.target) {
      const stop = STOPS.find((s) => s.id === state.target)!;
      const z = stopZone(stop);
      dist = Math.hypot(z.x - state.x, z.z - state.z);
      beacon.visible = true;
      beacon.position.set(z.x, 30, z.z);
      (beacon.material as THREE.MeshBasicMaterial).color.set(stop.color);
      // GPS-style chevron on the road, a few metres towards the target
      const ang = Math.atan2(z.x - state.x, z.z - state.z);
      const lead = 5 + Math.sin(t * 4) * 0.35;
      arrow.visible = dist > 10;
      arrow.position.set(state.x + Math.sin(ang) * lead, 0.35, state.z + Math.cos(ang) * lead);
      arrow.rotation.y = ang;
      (arrow.material as THREE.MeshBasicMaterial).color.set(stop.color);
      if (!state.arrived && dist < ARRIVE_R) {
        state.arrived = true;
        state.v *= 0.2;
        sfx.arrive();
        events.onArrive(stop.id);
      }
    } else {
      beacon.visible = false;
      arrow.visible = false;
    }

    // camera — fixed angle, follows with a little speed zoom
    const zoom = 1 + Math.abs(state.v) / MAX_V * 0.18;
    const tx = state.x + Math.sin(state.heading) * state.v * 0.25;
    const tz = state.z + Math.cos(state.heading) * state.v * 0.25;
    camera.position.lerp(new THREE.Vector3(tx, 26 * zoom, tz + 20 * zoom), Math.min(1, dt * 4));
    camera.lookAt(tx, 0, tz - 1);

    return dist;
  }

  /* ---------- minimap ---------- */
  const mctx = minimap?.getContext("2d") ?? null;
  function drawMinimap() {
    if (!mctx || !minimap) return;
    const W = minimap.width;
    const s = W / (HALF * 2 + ROAD);
    const tx = (x: number) => (x + HALF + ROAD / 2) * s;
    mctx.clearRect(0, 0, W, W);
    mctx.fillStyle = "#11131c";
    mctx.fillRect(0, 0, W, W);
    mctx.fillStyle = "#262a3a";
    for (let i = 0; i < GRID; i++)
      for (let j = 0; j < GRID; j++)
        mctx.fillRect(tx(blockMin(i)), tx(blockMin(j)), (BLOCK - ROAD) * s, (BLOCK - ROAD) * s);
    mctx.fillStyle = "rgba(233,234,242,0.35)";
    for (const veh of vehicles) {
      const p = vehPos(veh);
      if (Math.abs(p.x) > HALF + 6 || Math.abs(p.z) > HALF + 6) continue;
      mctx.fillRect(tx(p.x) - 1, tx(p.z) - 1, 2, 2);
    }
    for (const stop of STOPS) {
      const z = stopZone(stop);
      const active = stop.id === state.target;
      mctx.fillStyle = stop.color;
      mctx.globalAlpha = active ? 1 : 0.45;
      mctx.beginPath();
      mctx.arc(tx(z.x), tx(z.z), active ? 5 : 3, 0, Math.PI * 2);
      mctx.fill();
    }
    mctx.globalAlpha = 1;
    mctx.save();
    mctx.translate(tx(state.x), tx(state.z));
    mctx.rotate(-state.heading + Math.PI);
    mctx.fillStyle = "#ffffff";
    mctx.beginPath();
    mctx.moveTo(0, -6);
    mctx.lineTo(4.5, 5);
    mctx.lineTo(0, 2.5);
    mctx.lineTo(-4.5, 5);
    mctx.closePath();
    mctx.fill();
    mctx.restore();
  }

  /* ---------- loop ---------- */
  let last = performance.now();
  let raf = 0;
  let tickAcc = 0;
  let elapsed = 0;
  let dist: number | null = null;
  const STEP = 1 / 30;
  const frame = () => {
    raf = requestAnimationFrame(frame);
    const now = performance.now();
    // Simulate in fixed slices so slow or throttled devices keep real-time
    // speed instead of slowing down; cap the catch-up at 0.25 s.
    let remaining = Math.min((now - last) / 1000, 0.25);
    last = now;
    if (state.paused) {
      renderer.render(scene, camera);
      return;
    }
    const dt = remaining;
    while (remaining > 1e-4 && !state.paused) {
      const step = Math.min(remaining, STEP);
      elapsed += step;
      dist = update(step, elapsed);
      remaining -= step;
    }
    renderer.render(scene, camera);
    tickAcc += dt;
    if (tickAcc > 0.1) {
      tickAcc = 0;
      drawMinimap();
      events.onTick({ kmh: Math.round(Math.abs(state.v) * 3.6), dist: dist === null ? null : Math.round(dist) });
    }
  };

  const resize = () => {
    const w = container.clientWidth;
    const h = container.clientHeight;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    // pull back on narrow screens so streets stay readable
    camera.fov = w < 640 ? 55 : 42;
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(container);
  resize();

  const onVis = () => {
    if (document.hidden) {
      cancelAnimationFrame(raf);
      raf = 0;
    } else if (!raf) {
      last = performance.now();
      frame();
    }
  };
  document.addEventListener("visibilitychange", onVis);

  // initial pose + camera
  update(0, 0);
  camera.position.set(state.x, 26, state.z + 20);
  frame();

  return {
    setTarget(id) {
      state.target = id;
      state.arrived = false;
    },
    setPaused(p) {
      state.paused = p;
      if (p) keys.clear();
    },
    setTouch(t) {
      Object.assign(touch, t);
    },
    ring() {
      sfx.bell();
    },
    reset() {
      state.x = START.x;
      state.z = START.z;
      state.heading = START.heading;
      state.v = 0;
      state.arrived = false;
    },
    dispose() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        const mat = m.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
        else mat?.dispose();
      });
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
