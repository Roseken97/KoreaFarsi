import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import {
  BOT_COLORS,
  createChestLogoTexture,
  createEarLogoTexture,
  createFaceTexture,
  createScarfTexture,
  createTabletTexture,
  type BotExpression,
} from "./textures";

export type BotPose = "idle" | "thumbsUp";

export type HubBotOptions = {
  pose?: BotPose;
  expression?: BotExpression;
};

export type HubBotHandle = {
  group: THREE.Group;
  /** Redraws the face screen in place. */
  setExpression: (e: BotExpression) => void;
  /** Named parts for animation (head bob, arm wave, ear glow). */
  parts: {
    head: THREE.Group;
    leftArm: THREE.Group;
    rightArm: THREE.Group;
    earGlow: THREE.MeshStandardMaterial;
  };
  dispose: () => void;
};

/**
 * Procedural KoreaFarsi AI Hub robot, built from primitives so it stays editable in code.
 * Units: about 2.2 tall, feet on y = 0, facing +z. Character's right side is -x.
 */
export function createHubBot({ pose = "idle", expression = "happy" }: HubBotOptions = {}): HubBotHandle {
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(x: T) => {
    disposables.push(x);
    return x;
  };

  /* ---------- materials ---------- */
  const shell = track(
    new THREE.MeshPhysicalMaterial({
      color: BOT_COLORS.shell,
      roughness: 0.32,
      clearcoat: 1,
      clearcoatRoughness: 0.12,
      sheen: 0.4,
      sheenColor: new THREE.Color("#e9ddff"),
    }),
  );
  const darkGloss = track(
    new THREE.MeshPhysicalMaterial({ color: BOT_COLORS.dark, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08 }),
  );
  const purple = track(
    new THREE.MeshPhysicalMaterial({ color: BOT_COLORS.purple, roughness: 0.3, clearcoat: 0.8 }),
  );
  const gold = track(new THREE.MeshStandardMaterial({ color: BOT_COLORS.gold, metalness: 0.85, roughness: 0.28 }));
  const earGlow = track(
    new THREE.MeshStandardMaterial({ color: "#ffd9a0", emissive: new THREE.Color("#ffb766"), emissiveIntensity: 1.6 }),
  );

  const face = createFaceTexture(expression);
  track(face.texture);
  const faceMat = track(
    new THREE.MeshPhysicalMaterial({
      map: face.texture,
      emissiveMap: face.texture,
      emissive: new THREE.Color("#ffffff"),
      emissiveIntensity: 1.25,
      roughness: 0.3,
      clearcoat: 0.5,
      clearcoatRoughness: 0.35,
      alphaTest: 0.5,
    }),
  );

  const scarfTex = track(createScarfTexture());
  scarfTex.wrapS = THREE.RepeatWrapping;
  const fabric = track(
    new THREE.MeshPhysicalMaterial({
      map: scarfTex,
      roughness: 0.85,
      sheen: 0.45,
      sheenColor: new THREE.Color("#b58cff"),
      sheenRoughness: 0.5,
      side: THREE.DoubleSide,
    }),
  );
  const fabricPlain = track(
    new THREE.MeshPhysicalMaterial({
      color: "#6a22c9",
      roughness: 0.85,
      sheen: 0.45,
      sheenColor: new THREE.Color("#b58cff"),
    }),
  );

  const chestTex = track(createChestLogoTexture());
  const chestMat = track(
    new THREE.MeshPhysicalMaterial({
      map: chestTex,
      transparent: true,
      roughness: 0.35,
      clearcoat: 1,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
  );
  const earTex = track(createEarLogoTexture());
  const earMat = track(new THREE.MeshPhysicalMaterial({ map: earTex, roughness: 0.2, clearcoat: 1 }));

  const geo = <G extends THREE.BufferGeometry>(g: G) => track(g);
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material) => {
    const o = new THREE.Mesh(g, m);
    o.castShadow = true;
    o.receiveShadow = true;
    return o;
  };

  const root = new THREE.Group();
  root.name = "KoreaFarsiHubBot";

  /* ---------- legs & hips ---------- */
  const hips = mesh(geo(new THREE.SphereGeometry(0.3, 32, 20)), darkGloss);
  hips.scale.set(1.15, 0.7, 0.95);
  hips.position.set(0, 0.36, 0);
  root.add(hips);

  const legGeo = geo(new THREE.CapsuleGeometry(0.17, 0.16, 8, 24));
  for (const side of [-1, 1]) {
    const leg = mesh(legGeo, shell);
    leg.position.set(side * 0.19, 0.2, 0.02);
    leg.rotation.z = side * 0.08;
    leg.scale.set(1, 1, 1.08);
    root.add(leg);
  }

  /* ---------- body (egg-shaped lathe) ---------- */
  const profile: [number, number][] = [
    [0.0, 0.3],
    [0.24, 0.31],
    [0.38, 0.36],
    [0.46, 0.46],
    [0.49, 0.6],
    [0.48, 0.72],
    [0.44, 0.84],
    [0.36, 0.95],
    [0.24, 1.03],
    [0.0, 1.07],
  ];
  const bodyCurve = new THREE.SplineCurve(profile.map(([r, y]) => new THREE.Vector2(r, y)));
  const bodyPts = bodyCurve.getPoints(48);
  bodyPts[0].x = 0;
  bodyPts[bodyPts.length - 1].x = 0;
  const body = mesh(geo(new THREE.LatheGeometry(bodyPts, 64)), shell);
  body.scale.z = 0.9;
  root.add(body);

  // chest print on a curved strip matching the body radius
  const chest = mesh(geo(new THREE.CylinderGeometry(0.502, 0.5, 0.3, 40, 1, true, -0.8, 1.6)), chestMat);
  chest.position.y = 0.66;
  chest.scale.z = 0.9;
  root.add(chest);

  /* ---------- arms ---------- */
  const armGeo = geo(new THREE.CapsuleGeometry(0.105, 1, 6, 20));
  const jointGeo = geo(new THREE.TorusGeometry(0.1, 0.022, 10, 28));
  const handGeo = geo(new THREE.SphereGeometry(0.14, 28, 20));
  const thumbGeo = geo(new THREE.CapsuleGeometry(0.048, 0.07, 6, 14));

  const up = new THREE.Vector3(0, 1, 0);
  /** Capsule from a to b, length taken from the points. */
  function limb(a: THREE.Vector3, b: THREE.Vector3) {
    const dir = b.clone().sub(a);
    const len = dir.length();
    const m = mesh(armGeo, shell);
    m.scale.set(1, (len - 0.1) / 1.2 + 0.0001, 1);
    m.position.copy(a).addScaledVector(dir, 0.5);
    m.quaternion.setFromUnitVectors(up, dir.normalize());
    return m;
  }
  function ring(at: THREE.Vector3, along: THREE.Vector3) {
    const m = mesh(jointGeo, darkGloss);
    m.position.copy(at);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), along.clone().normalize());
    return m;
  }
  /** Mitten hand; `thumb` points the thumb along the given direction. */
  function hand(at: THREE.Vector3, thumb: THREE.Vector3, fist = false) {
    const g = new THREE.Group();
    g.position.copy(at);
    const palm = mesh(handGeo, shell);
    palm.scale.set(fist ? 0.95 : 1, fist ? 0.95 : 1.08, fist ? 1.05 : 0.85);
    g.add(palm);
    // finger creases on the fist
    if (fist) {
      for (let i = 0; i < 3; i++) {
        const k = mesh(geo(new THREE.SphereGeometry(0.06, 16, 12)), shell);
        k.position.set(0.02, 0.06 - i * 0.055, 0.1);
        g.add(k);
      }
    }
    const t = mesh(thumbGeo, shell);
    const d = thumb.clone().normalize();
    t.position.copy(d.clone().multiplyScalar(fist ? 0.15 : 0.12));
    t.quaternion.setFromUnitVectors(up, d);
    g.add(t);
    return g;
  }

  const rightArm = new THREE.Group();
  const leftArm = new THREE.Group();
  root.add(rightArm, leftArm);

  const shoulderR = new THREE.Vector3(-0.44, 0.88, 0);
  const shoulderL = new THREE.Vector3(0.44, 0.88, 0);

  if (pose === "thumbsUp") {
    // right: bent arm, fist in front of the chest, thumb up
    const elbowR = new THREE.Vector3(-0.6, 0.66, 0.16);
    const fistR = new THREE.Vector3(-0.5, 0.86, 0.42);
    rightArm.add(limb(shoulderR, elbowR), limb(elbowR, fistR));
    rightArm.add(ring(shoulderR.clone().lerp(elbowR, 0.12), elbowR.clone().sub(shoulderR)));
    rightArm.add(ring(elbowR.clone().lerp(fistR, 0.75), fistR.clone().sub(elbowR)));
    rightArm.add(hand(fistR.clone().add(new THREE.Vector3(0, 0.04, 0.06)), new THREE.Vector3(0.1, 1, 0.1), true));

    // left: forearm forward holding a tablet
    const elbowL = new THREE.Vector3(0.6, 0.66, 0.14);
    const handL = new THREE.Vector3(0.64, 0.78, 0.4);
    leftArm.add(limb(shoulderL, elbowL), limb(elbowL, handL));
    leftArm.add(ring(shoulderL.clone().lerp(elbowL, 0.12), elbowL.clone().sub(shoulderL)));
    leftArm.add(ring(elbowL.clone().lerp(handL, 0.75), handL.clone().sub(elbowL)));
    leftArm.add(hand(handL.clone().add(new THREE.Vector3(0, 0.02, 0.06)), new THREE.Vector3(-0.6, 0.6, 0.4)));

    const tabletTex = track(createTabletTexture());
    const tablet = new THREE.Group();
    const frame = mesh(geo(new RoundedBoxGeometry(0.34, 0.5, 0.035, 4, 0.04)), track(new THREE.MeshPhysicalMaterial({ color: "#b7b3c9", metalness: 0.6, roughness: 0.3, clearcoat: 1 })));
    const screen = mesh(geo(new THREE.PlaneGeometry(0.3, 0.45)), track(new THREE.MeshPhysicalMaterial({ map: tabletTex, roughness: 0.1, clearcoat: 1, emissiveMap: tabletTex, emissive: new THREE.Color("#ffffff"), emissiveIntensity: 0.25 })));
    screen.position.z = -0.019;
    screen.rotation.y = Math.PI;
    tablet.add(frame, screen);
    tablet.position.set(0.66, 0.92, 0.5);
    tablet.rotation.set(-0.3, 0.35, -0.3);
    leftArm.add(tablet);
  } else {
    for (const [shoulder, side, group] of [
      [shoulderR, -1, rightArm],
      [shoulderL, 1, leftArm],
    ] as const) {
      const wrist = new THREE.Vector3(side * 0.58, 0.56, 0.06);
      group.add(limb(shoulder, wrist));
      group.add(ring(shoulder.clone().lerp(wrist, 0.15), wrist.clone().sub(shoulder)));
      group.add(ring(shoulder.clone().lerp(wrist, 0.85), wrist.clone().sub(shoulder)));
      group.add(hand(wrist.clone().add(new THREE.Vector3(side * 0.02, -0.1, 0.02)), new THREE.Vector3(-side * 0.7, 0.2, 0.7)));
    }
  }

  /* ---------- scarf ---------- */
  const collar = mesh(geo(new THREE.TorusGeometry(0.33, 0.11, 18, 64)), fabricPlain);
  collar.rotation.x = Math.PI / 2 + 0.12;
  collar.position.set(0, 1.0, 0.0);
  collar.scale.set(1.05, 1, 1);
  root.add(collar);

  // cape drape: an open cone around back and sides, hem patterned
  const cape = mesh(
    geo(new THREE.CylinderGeometry(0.4, 0.56, 0.5, 64, 6, true, Math.PI * 0.32, Math.PI * 1.36)),
    fabric,
  );
  cape.position.set(0, 0.78, -0.02);
  cape.scale.z = 0.92;
  // gentle waves along the hem
  const cp = cape.geometry.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < cp.count; i++) {
    const x = cp.getX(i);
    const y = cp.getY(i);
    const z = cp.getZ(i);
    const a = Math.atan2(x, z);
    const w = (0.25 - y) * 0.06 * Math.sin(a * 7);
    const s = 1 + w;
    cp.setXYZ(i, x * s, y, z * s);
  }
  cape.geometry.computeVertexNormals();
  root.add(cape);

  // maedeup knot + tassels on the character's left chest
  const knot = new THREE.Group();
  const loopGeo = geo(new THREE.TorusGeometry(0.035, 0.011, 8, 24));
  for (let i = 0; i < 4; i++) {
    const l = mesh(loopGeo, gold);
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    l.position.set(Math.cos(a) * 0.04, Math.sin(a) * 0.04, 0);
    knot.add(l);
  }
  knot.add(mesh(geo(new THREE.SphereGeometry(0.025, 12, 10)), gold));
  const cordGeo = geo(new THREE.CylinderGeometry(0.012, 0.012, 0.12, 8));
  const tasselGeo = geo(new THREE.CylinderGeometry(0.018, 0.034, 0.16, 12));
  const capGeo = geo(new THREE.SphereGeometry(0.024, 12, 10));
  for (const dx of [-0.025, 0.025]) {
    const cord = mesh(cordGeo, gold);
    cord.position.set(dx, -0.1, 0);
    const cap = mesh(capGeo, gold);
    cap.position.set(dx, -0.17, 0);
    const tassel = mesh(tasselGeo, purple);
    tassel.position.set(dx, -0.26, 0);
    knot.add(cord, cap, tassel);
  }
  knot.position.set(0.24, 0.96, 0.36);
  knot.rotation.set(-0.25, 0.45, 0);
  root.add(knot);

  /* ---------- head ---------- */
  const head = new THREE.Group();
  head.position.set(0, 1.52, 0);
  root.add(head);

  const HEAD = new THREE.Vector3(0.66, 0.56, 0.58);
  const skull = mesh(geo(new THREE.SphereGeometry(1, 64, 40)), shell);
  skull.scale.copy(HEAD);
  head.add(skull);

  // visor: a front patch of a slightly larger ellipsoid; UVs span the patch
  const visorGeo = geo(new THREE.SphereGeometry(1, 64, 40, Math.PI / 2 - 0.8, 1.6, Math.PI / 2 - 0.5, 1.12));
  const visor = mesh(visorGeo, faceMat);
  visor.scale.copy(HEAD).multiplyScalar(1.015);
  head.add(visor);

  // purple top button
  const button = mesh(geo(new RoundedBoxGeometry(0.3, 0.07, 0.2, 4, 0.03)), purple);
  button.position.set(0, 0.555, 0.08);
  button.rotation.x = 0.12;
  head.add(button);

  /* ---------- headphones ---------- */
  const band = mesh(geo(new THREE.TorusGeometry(0.67, 0.055, 16, 80, Math.PI)), shell);
  band.position.set(0, 0.02, -0.06);
  band.scale.set(1, 0.9, 1);
  head.add(band);
  const bandInner = mesh(geo(new THREE.TorusGeometry(0.617, 0.03, 12, 80, Math.PI)), darkGloss);
  bandInner.position.copy(band.position);
  bandInner.scale.copy(band.scale);
  head.add(bandInner);
  const pad = mesh(geo(new RoundedBoxGeometry(0.32, 0.05, 0.13, 3, 0.02)), purple);
  pad.position.set(0, 0.61, -0.06);
  head.add(pad);

  const cupShellGeo = geo(new THREE.CylinderGeometry(0.27, 0.25, 0.16, 48));
  const cushionGeo = geo(new THREE.TorusGeometry(0.2, 0.06, 14, 40));
  const faceGeo = geo(new THREE.CircleGeometry(0.2, 48));
  const glowGeo = geo(new THREE.TorusGeometry(0.21, 0.012, 8, 64));
  const rimGeo = geo(new THREE.TorusGeometry(0.255, 0.03, 10, 64));
  for (const side of [-1, 1]) {
    const cup = new THREE.Group();
    cup.position.set(side * 0.68, -0.02, -0.02);
    cup.rotation.z = side * -Math.PI / 2;
    const s = mesh(cupShellGeo, shell);
    cup.add(s);
    const cushion = mesh(cushionGeo, darkGloss);
    cushion.rotation.x = Math.PI / 2;
    cushion.position.y = -0.09;
    cup.add(cushion);
    const rim = mesh(rimGeo, darkGloss);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.075;
    cup.add(rim);
    const disc = mesh(faceGeo, earMat);
    disc.rotation.x = -Math.PI / 2;
    disc.rotation.z = side * Math.PI / 2;
    disc.position.y = 0.082;
    cup.add(disc);
    const glow = mesh(glowGeo, earGlow);
    glow.rotation.x = Math.PI / 2;
    glow.position.y = 0.084;
    cup.add(glow);
    head.add(cup);
  }

  root.add(head);

  return {
    group: root,
    setExpression: face.set,
    parts: { head, leftArm, rightArm, earGlow },
    dispose() {
      for (const d of disposables) d.dispose();
    },
  };
}
