// Laplacian-smooth the mesh inside given object-space boxes (front-facing only), keeping UV seams welded.
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dequantize } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const [,, src, out] = process.argv;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder });
const doc = await io.read(src);
await doc.transform(dequantize());
const node = doc.getRoot().listNodes().find(n => n.getMesh());
const M = node.getWorldMatrix(); // column-major 4x4
const prim = node.getMesh().listPrimitives()[0];
const pos = prim.getAttribute("POSITION"), nor = prim.getAttribute("NORMAL"), idx = prim.getIndices();
const n = pos.getCount(), P = new Float32Array(n * 3), W = new Float32Array(n * 3);
const v = [0, 0, 0];
for (let i = 0; i < n; i++) { pos.getElement(i, v); P.set(v, i * 3);
  W[i*3] = M[0]*v[0]+M[4]*v[1]+M[8]*v[2]+M[12]; W[i*3+1] = M[1]*v[0]+M[5]*v[1]+M[9]*v[2]+M[13]; W[i*3+2] = M[2]*v[0]+M[6]*v[1]+M[10]*v[2]+M[14]; }
// weld by position
const key = i => `${P[i*3].toFixed(6)},${P[i*3+1].toFixed(6)},${P[i*3+2].toFixed(6)}`;
const id = new Int32Array(n), groups = []; const map = new Map();
for (let i = 0; i < n; i++) { const k = key(i); let g = map.get(k); if (g === undefined) { g = groups.length; map.set(k, g); groups.push([]); } id[i] = g; groups[g].push(i); }
const G = groups.length, nb = Array.from({ length: G }, () => new Set());
const I = idx.getArray();
for (let t = 0; t < I.length; t += 3) { const a = id[I[t]], b = id[I[t+1]], c = id[I[t+2]]; nb[a].add(b).add(c); nb[b].add(a).add(c); nb[c].add(a).add(b); }
// world-space nominal normals to test front-facing
const boxes = [
  { x0: -0.128, x1: 0.128, y0: 0.247, y1: 0.355, zmin: 0.15, iters: 25 },     // chest lettering
  { x0: -0.044, x1: 0.046, y0: 0.346, y1: 0.415, zmin: 0.15, iters: 12 },     // badge face
  { x0: -0.192, x1: 0.2, y0: 0.578, y1: 0.8, zmin: 0.06, iters: 60 },     // visor
];
const gw = new Float32Array(G * 3); for (let g = 0; g < G; g++) { const i = groups[g][0]; gw.set(W.subarray(i*3, i*3+3), g*3); }
const sel = new Int8Array(G);
for (const [bi, b] of boxes.entries()) for (let g = 0; g < G; g++) { const x = gw[g*3], y = gw[g*3+1], z = gw[g*3+2];
  if (x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1 && z > b.zmin) sel[g] = bi + 1; }
// keep a 1-ring at the region border fixed
const inner = new Int8Array(G);
for (let g = 0; g < G; g++) if (sel[g]) { let ok = true; for (const o of nb[g]) if (sel[o] !== sel[g]) { ok = false; break; } inner[g] = ok ? sel[g] : 0; }
const gp = new Float32Array(G * 3); for (let g = 0; g < G; g++) { const i = groups[g][0]; gp.set(P.subarray(i*3, i*3+3), g*3); }
const maxIt = Math.max(...boxes.map(b => b.iters));
for (let it = 0; it < maxIt; it++) {
  const next = gp.slice();
  for (let g = 0; g < G; g++) { if (!inner[g] || it >= boxes[inner[g]-1].iters) continue;
    let sx = 0, sy = 0, sz = 0, c = 0; for (const o of nb[g]) { sx += gp[o*3]; sy += gp[o*3+1]; sz += gp[o*3+2]; c++; }
    next[g*3+2] = gp[g*3+2]*0.4 + sz/c*0.6; } // depth only, so UVs stay put
  gp.set(next);
}
let moved = 0;
for (let g = 0; g < G; g++) if (inner[g]) { moved++; for (const i of groups[g]) pos.setElement(i, [gp[g*3], gp[g*3+1], gp[g*3+2]]); }
// recompute normals for touched vertices (area-weighted, welded)
const acc = new Float32Array(G * 3);
for (let t = 0; t < I.length; t += 3) { const a = id[I[t]], b = id[I[t+1]], c = id[I[t+2]];
  if (!(inner[a] || inner[b] || inner[c] || sel[a] || sel[b] || sel[c])) continue;
  const ax = gp[a*3], ay = gp[a*3+1], az = gp[a*3+2];
  const ux = gp[b*3]-ax, uy = gp[b*3+1]-ay, uz = gp[b*3+2]-az, wx = gp[c*3]-ax, wy = gp[c*3+1]-ay, wz = gp[c*3+2]-az;
  const nx = uy*wz-uz*wy, ny = uz*wx-ux*wz, nz = ux*wy-uy*wx;
  for (const q of [a, b, c]) { acc[q*3] += nx; acc[q*3+1] += ny; acc[q*3+2] += nz; } }
for (let g = 0; g < G; g++) if (inner[g] || sel[g]) { const l = Math.hypot(acc[g*3], acc[g*3+1], acc[g*3+2]) || 1;
  for (const i of groups[g]) nor.setElement(i, [acc[g*3]/l, acc[g*3+1]/l, acc[g*3+2]/l]); }
console.log("unique verts", G, "smoothed", moved);
await io.write(out, doc);
