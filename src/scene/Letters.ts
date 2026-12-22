/** Едрите думи зад изделията: в чертежа са контури, в работилницата са стоманени плочи, на слънце са бял релеф. */
import * as THREE from "three";
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";
import { LineSegments2 } from "three/examples/jsm/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/examples/jsm/lines/LineSegmentsGeometry.js";
import data from "./letters.json";
import { share } from "./shared";
import type { WordKey } from "./worlds";

type Cmd = [string, ...number[]];
const GLYPHS = data.glyphs as unknown as Record<string, Cmd[]>;
const WORDS = data.words as unknown as Record<WordKey, { text: string; w: number; g: [string, number][] }>;
export const wordWidth = (k: WordKey) => WORDS[k].w;

function shapesOf(name: string) {
  const path = new THREE.ShapePath();
  for (const [op, ...v] of GLYPHS[name]) {
    if (op === "M") path.moveTo(v[0], v[1]);
    else if (op === "L") path.lineTo(v[0], v[1]);
    else if (op === "Q") path.quadraticCurveTo(v[0], v[1], v[2], v[3]);
    else if (op === "C") path.bezierCurveTo(v[0], v[1], v[2], v[3], v[4], v[5]);
  }
  return path.toShapes();
}
const DEPTH = 0.13, BEVEL = 0.012;

/** Почти съвпадащите точки в контура объркват скосяването на ръба (личеше по „Е“, „Г“ и „М“), затова се махат */
function clean(points: THREE.Vector2[]) {
  const a = points.slice(), u = new THREE.Vector2(), v = new THREE.Vector2();
  if (a[0].distanceTo(a[a.length - 1]) < 1e-6) a.pop();
  for (let i = 0; i < a.length && a.length > 4;) {
    const n = a.length; u.subVectors(a[i], a[(i - 1 + n) % n]); v.subVectors(a[(i + 1) % n], a[i]);
    const short = u.length() < 0.006, sum = u.length() + v.length(), turn = Math.abs(u.normalize().cross(v.normalize()));
    if (short || turn < 1e-3 || (sum < 0.2 && turn < 0.05)) { a.splice(i, 1); i = Math.max(0, i - 2); } else i++;
  }
  return a;
}
const tidy = (s: THREE.Shape) => { const e = s.extractPoints(5), q = new THREE.Shape(clean(e.shape)); q.holes.push(...e.holes.map((h) => new THREE.Path(clean(h)))); return q; };

/** Плочата на една дума: височина на буквите 1, средата е в нулата */
function plate(key: WordKey) {
  const w = WORDS[key], parts: THREE.BufferGeometry[] = [];
  for (const [name, x] of w.g) {
    const g = new THREE.ExtrudeGeometry(shapesOf(name).map(tidy), { depth: DEPTH, curveSegments: 1, bevelEnabled: true, bevelThickness: BEVEL, bevelSize: BEVEL, bevelOffset: -BEVEL, bevelSegments: 2 });
    g.translate(x - w.w / 2, 0, -DEPTH / 2); parts.push(g);
  }
  const total = parts.reduce((n, g) => n + g.attributes.position.count, 0), pos = new Float32Array(total * 3), nor = new Float32Array(total * 3);
  let o = 0; for (const g of parts) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; g.dispose(); }
  const out = new THREE.BufferGeometry(); out.setAttribute("position", new THREE.BufferAttribute(pos, 3)); out.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  return out;
}
/** Контурите на думата за чертежа: лице, гръб и ръбовете между тях. d = колко напред е линията по своя контур. */
function outline(key: WordKey) {
  const w = WORDS[key], p: number[] = [], a: number[] = [], b: number[] = [], z1 = DEPTH / 2 + BEVEL, z0 = -DEPTH / 2 - BEVEL;
  for (const [name, x] of w.g) for (const s of shapesOf(name)) for (const c of [s.getPoints(7), ...s.getPointsHoles(7)]) {
    const n = c.length, len = c.map((q, i) => q.distanceTo(c[(i + 1) % n])), all = len.reduce((m, v) => m + v, 0); let d = 0;
    c.forEach((q, i) => {
      const r = c[(i + 1) % n], e = c[(i - 1 + n) % n], X = x - w.w / 2;
      if (len[i] < 1e-4) return;
      for (const z of [z1, z0]) { p.push(q.x + X, q.y, z, r.x + X, r.y, z); a.push(d / all); b.push((d + len[i]) / all); }
      const turn = Math.abs(new THREE.Vector2().subVectors(r, q).normalize().cross(new THREE.Vector2().subVectors(q, e).normalize()));
      if (turn > 0.5) { p.push(q.x + X, q.y, z1, q.x + X, q.y, z0); a.push(d / all); b.push(d / all + 0.04); }
      d += len[i];
    });
  }
  const g = new LineSegmentsGeometry(); g.setPositions(p);
  g.setAttribute("instanceDistanceStart", new THREE.InstancedBufferAttribute(new Float32Array(a), 1)); g.setAttribute("instanceDistanceEnd", new THREE.InstancedBufferAttribute(new Float32Array(b), 1));
  return g;
}

type Word = { root: THREE.Group; mesh: THREE.Mesh; material: THREE.MeshStandardMaterial };
export async function makeLetters(rest: () => Promise<void>) {
  const group = new THREE.Group(), words: Partial<Record<WordKey, Word>> = {};
  const add = (key: WordKey) => {
    const material = new THREE.MeshStandardMaterial({ color: "#7b848c", metalness: 0.5, roughness: 0.55, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
    material.onBeforeCompile = (s) => {
      share(s, "uInk", "uPaper", "uMirror");
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying float vHy;").replace("#include <project_vertex>", "#include <project_vertex>\nvHy = (modelMatrix * vec4(transformed, 1.0)).y;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uInk; uniform vec3 uPaper; uniform float uMirror; varying float vHy;")
        .replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\n  if (uMirror > 0.5 && vHy < 0.0) discard;\n  if (uInk > 0.5) { gl_FragColor = vec4(uPaper, 1.0); return; }")
        .replace("#include <dithering_fragment>", "#include <dithering_fragment>\n  if (uMirror > 0.5) gl_FragColor.rgb *= exp(-max(vHy, 0.0) * 1.15);");
    };
    const mesh = new THREE.Mesh(plate(key), material), root = new THREE.Group();
    mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; root.add(mesh); root.visible = false; group.add(root);
    return (words[key] = { root, mesh, material });
  };
  const bed = add("bed"); await rest();
  /* само думата на леглото се рисува с туш */
  const pen = new LineMaterial({ color: 0x7f8d9a, linewidth: 1.1, dashed: true, dashSize: 1, gapSize: 1, dashScale: 1 });
  pen.toneMapped = false;
  const ink = new LineSegments2(outline("bed"), pen);
  ink.frustumCulled = false; bed.root.add(ink);
  /** останалите думи: правят се, докато посетителят е още при леглото */
  const more = async (pause: () => Promise<void>) => { for (const k of Object.keys(WORDS) as WordKey[]) if (!words[k]) { await pause(); add(k); } };
  return { group, words, ink, pen, more };
}
