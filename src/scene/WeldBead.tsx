"use client";
import { useMemo, useRef, useImperativeHandle, type Ref } from "react";
import * as THREE from "three";
import { DEFAULT_BED } from "./layouts";
import { BED, WIPE } from "./timing";
import { heatRgb } from "@/lib/heat";
import { smooth } from "@/lib/scroll";
import { joints } from "./Profiles";

export type WeldHandle = { update: (u: number) => void };

const FACE = 17, TOP = 15, JOINT = FACE + TOP;

/** Ъгълът пред камерата: два шева между левия крак и двата предни профила, всеки по лицето и отгоре */
function path() {
  const x = -DEFAULT_BED.width / 2 + 0.0255, z = DEFAULT_BED.length / 2, h = DEFAULT_BED.height, pts: THREE.Vector3[] = [];
  const N = FACE, M = TOP;
  for (const top of [h + 0.18, h + 0.025]) {
    for (let i = 0; i < N; i++) pts.push(new THREE.Vector3(x, top - 0.05 + (i / (N - 1)) * 0.05, z + 0.0255));
    for (let i = 1; i <= M; i++) pts.push(new THREE.Vector3(x, top + 0.0005, z + 0.0255 - (i / M) * 0.05));
  }
  return pts;
}

export function WeldBead({ ref }: { ref: Ref<WeldHandle> }) {
  const mesh = useRef<THREE.InstancedMesh>(null), light = useRef<THREE.PointLight>(null);
  const pts = useMemo(path, []);
  const material = useMemo(() => {
    /* горещите капки светят със собствения си цвят, студените са обикновен метал */
    const m = new THREE.MeshStandardMaterial({ metalness: 0.75, roughness: 0.42 });
    m.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float aGlow; varying float vGlow;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvGlow = aGlow;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vGlow;").replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += diffuseColor.rgb * vGlow * 2.2;");
    };
    return m;
  }, []);
  const { geometry, glow } = useMemo(() => {
    const geometry = new THREE.SphereGeometry(1, 20, 14);
    const glow = new THREE.InstancedBufferAttribute(new Float32Array(pts.length), 1);
    geometry.setAttribute("aGlow", glow);
    return { geometry, glow };
  }, [pts]);

  useImperativeHandle(ref, () => {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), c = new THREE.Color(), cold = new THREE.Color("#7b838a");
    const [a, b] = BED.weld;
    return {
      update(u) {
        const im = mesh.current, l = light.current;
        if (!im || !l) return;
        /* шевът е за показното легло: преди конфигуратора се заглажда заедно с цвета по метала */
        const keep = 1 - smooth(WIPE.bed[1] - 0.05, WIPE.bed[1] + 0.12, u);
        im.visible = u > a - 0.05 && keep > 0;
        const tip = ((u - a) / (b - a)) * pts.length;
        for (let i = 0; i < pts.length; i++) {
          const age = tip - i, on = age > 0, t = on ? Math.max(0, 1 - age / 26) : 0, face = i % JOINT < FACE;
          s.setScalar(on ? Math.max(keep, 0.0001) : 0.0001).multiply(face ? new THREE.Vector3(0.0066, 0.0056, 0.0034) : new THREE.Vector3(0.0066, 0.0034, 0.0056));
          im.setMatrixAt(i, m.compose(pts[i], q, s));
          const [r, g, bl] = heatRgb(t);
          c.setRGB(r / 255, g / 255, bl / 255, THREE.SRGBColorSpace).lerp(cold, 1 - Math.min(1, t * 6));
          im.setColorAt(i, c);
          glow.array[i] = Math.max(0, (t - 0.45) / 0.55);
        }
        im.instanceMatrix.needsUpdate = glow.needsUpdate = true;
        if (im.instanceColor) im.instanceColor.needsUpdate = true;
        /* околният метал се нагрява с шева и пази лек цвят, след като изстине */
        for (let j = 0; j < 2; j++) {
          joints.uJ.value[j].copy(pts[j * JOINT + FACE - 1]);
          const since = tip - j * JOINT, up = Math.min(Math.max(since / 14, 0), 1), down = Math.min(Math.max((since - JOINT) / 40, 0), 1);
          joints.uJH.value[j] = keep * up * (0.74 - 0.2 * down);
        }
        const live = tip > 0 && tip < pts.length;
        l.intensity = live ? 0.5 : 0;
        if (live) l.position.copy(pts[Math.floor(tip)]).add(s.set(0.02, 0.015, 0.05));
      },
    };
  }, [pts, glow]);

  return (
    <>
      <instancedMesh ref={mesh} args={[geometry, material, pts.length]} frustumCulled={false} visible={false} />
      <pointLight ref={light} color="#ffe9c4" distance={1} decay={2} intensity={0} />
    </>
  );
}
