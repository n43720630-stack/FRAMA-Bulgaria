"use client";
import { useImperativeHandle, useMemo, useRef, type Ref } from "react";
import * as THREE from "three";
import { smooth } from "@/lib/scroll";
import { STAIR } from "./layouts";
import { share } from "./shared";
import { START } from "./timing";
import { landsAt } from "./timeline";

export type BoardsHandle = { update: (u: number) => void };
type Board = { pos: [number, number, number]; size: [number, number, number]; on: number; off: number; grow: 0 | 2 };

/** Единствените части извън 40-те профила: плот, две седалки и дванадесет стъпала */
const BOARDS: Board[] = [
  { pos: [0, 0.759, 0], size: [1.66, 0.036, 0.84], on: START.table + 0.72, off: START.fence, grow: 0 },
  { pos: [-0.36, 0.474, -0.72], size: [0.45, 0.022, 0.45], on: START.table + 0.95, off: START.fence, grow: 0 },
  { pos: [0.38, 0.474, -0.8], size: [0.45, 0.022, 0.45], on: START.table + 1.0, off: START.fence, grow: 0 },
  ...Array.from({ length: STAIR.steps }, (_, i): Board => ({
    pos: [STAIR.x0 + (i + 0.5) * STAIR.run, (i + 1) * STAIR.rise - 0.003, 0], size: [0.29, 0.04, STAIR.width - 0.06],
    on: landsAt(4, 0.1 + (i / (STAIR.steps - 1)) * 0.5) - 0.06, off: START.sign, grow: 2,
  })),
];

export function Boards({ ref }: { ref: Ref<BoardsHandle> }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const material = useMemo(() => {
    /* светъл ясен, сдържан цвят: топлината остава за дъгата и шева */
    const m = new THREE.MeshStandardMaterial({ color: "#b3a48f", roughness: 0.62, metalness: 0, envMapIntensity: 0.8 });
    m.onBeforeCompile = (s) => {
      share(s, "uMirror", "uInk");
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vB; varying float vId; varying float vBy;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvec3 S = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); vB = position * S; vId = float(gl_InstanceID);\nif (S.z > S.x) vB = vB.zyx;\nvBy = (instanceMatrix * vec4(position, 1.0)).y;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
        varying vec3 vB; varying float vId; varying float vBy; uniform float uMirror; uniform float uInk;
        float h2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y); }`)
        .replace("#include <dithering_fragment>", "#include <dithering_fragment>\n  if (uMirror > 0.5) gl_FragColor.rgb *= exp(-max(vBy, 0.0) * 1.15);")
        .replace("#include <color_fragment>", `#include <color_fragment>
        /* дъски по 14 см и влакна по дължината */
        float row = floor((vB.z + 0.42) / 0.14), id = row + vId * 7.0;
        vec2 g = vec2(vB.x * 2.2 + id * 3.7, vB.z * 46.0 + vB.y * 30.0);
        float fib = n2(g + n2(g * 0.35) * 2.0) * 0.6 + n2(g * vec2(3.0, 5.0)) * 0.4;
        diffuseColor.rgb *= 0.80 + 0.26 * fib + 0.12 * (h2(vec2(id, 3.1)) - 0.5);
        float gap = abs(fract((vB.z + 0.42) / 0.14) - 0.5) * 2.0;
        diffuseColor.rgb *= 1.0 - 0.35 * smoothstep(0.965, 1.0, gap);`);
    };
    return m;
  }, []);

  useImperativeHandle(ref, () => {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3();
    return {
      update(u) {
        const im = mesh.current;
        if (!im) return;
        let any = false;
        BOARDS.forEach((b, i) => {
          const a = smooth(b.on, b.on + (b.grow ? 0.16 : 0.3), u) * (1 - smooth(b.off, b.off + 0.22, u));
          any ||= a > 0;
          s.set(...b.size);
          if (b.grow) s.z = Math.max(1e-4, s.z * a); else s.multiplyScalar(Math.max(1e-4, 0.35 + 0.65 * a)).setY(Math.max(1e-4, b.size[1] * Math.min(1, a * 4)));
          if (a === 0) s.setScalar(1e-5);
          im.setMatrixAt(i, m.compose(p.set(b.pos[0], b.pos[1] + (1 - a) * (b.grow ? 0.05 : 0.55), b.pos[2]), q, s));
        });
        im.visible = any;
        im.instanceMatrix.needsUpdate = true;
      },
    };
  }, []);

  return <instancedMesh ref={mesh} args={[undefined, material, BOARDS.length]} castShadow receiveShadow frustumCulled={false} visible={false}><boxGeometry /></instancedMesh>;
}
