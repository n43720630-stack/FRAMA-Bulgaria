"use client";
import { useMemo, useRef, useImperativeHandle, type Ref } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { COUNT } from "./layouts";
import { profileAt, type Pose } from "./timeline";
import { steelMaps } from "./textures";
import { HEAT_GLSL, NOISE_GLSL, SEAM_GLSL, share } from "./shared";

export type ProfilesHandle = {
  update: (u: number) => void; material: THREE.MeshStandardMaterial; heat: Float32Array;
  /** краят на профил i след последния update: 0 = ляв, 1 = десен */
  end: (i: number, side: number) => readonly [number, number, number];
  /** праща промените в heat към видеокартата */
  push: () => void;
};

/**
 * Един материал за всички профили:
 * 1) ръбът остава със същия радиус при всякаква дължина,
 * 2) четката върви по дължината на профила,
 * 3) краищата светят и изстиват според топлината на заварката,
 * 4) в света „хартия“ същите профили са чертеж с туш: ръбове, осева линия и щрих по сенчестите стени.
 */
/** Двете заварени точки пред камерата и топлината им; споделят се с WeldBead */
export const joints = { uJ: { value: [new THREE.Vector3(), new THREE.Vector3()] }, uJH: { value: [0, 0] } };

function steelMaterial() {
  const m = new THREE.MeshStandardMaterial({ color: "#a9b0b6", metalness: 0.86, roughness: 0.4 });
  m.onBeforeCompile = (s) => {
    share(s, "uInk", "uPaper", "uPen", "uLine", "uMist", "uSeam", "uPx", "uMirror");
    s.uniforms.uJ = joints.uJ; s.uniforms.uJH = joints.uJH;
    s.uniforms.uSteel = steelMaps.uSteel; s.uniforms.uSteelOn = steelMaps.uSteelOn; s.uniforms.uRaw = steelMaps.uRaw; s.uniforms.uHeat = steelMaps.uHeat;
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float aHeat; varying vec3 vP; varying vec3 vS; varying float vHeat; varying vec3 vW; varying vec3 vN; varying vec3 vWN; varying vec2 vOff;")
      .replace(
        "#include <beginnormal_vertex>",
        `vec3 S = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
         vec3 objectNormal = normal * S;`,
      )
      .replace(
        "#include <begin_vertex>",
        `float rad = min(S.y, S.z) * 0.075;
         vP = sign(position) * (S * 0.5 - rad) + normal * rad; vS = S; vHeat = aHeat; vN = normal; vWN = mat3(instanceMatrix) * (normal / S);
         vOff = fract(vec2(float(gl_InstanceID) * 0.6180, float(gl_InstanceID) * 0.3819)); /* всеки профил взима друго място от текстурата */
         vec3 transformed = vP / S; vW = (instanceMatrix * vec4(transformed, 1.0)).xyz;`,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
         varying vec3 vP; varying vec3 vS; varying float vHeat; varying vec3 vW; uniform vec3 uJ[2]; uniform float uJH[2];
         varying vec3 vN; varying vec3 vWN; varying vec2 vOff; uniform sampler2D uSteel; uniform float uSteelOn; uniform float uRaw; uniform sampler2D uHeat;
         float seg(vec3 p, vec3 a, vec3 b){ vec3 d = b - a; return distance(p, a + d * clamp(dot(p - a, d) / dot(d, d), 0.0, 1.0)); }
         uniform float uInk; uniform vec3 uPaper; uniform vec3 uPen; uniform float uLine; uniform float uMist; uniform float uMirror;
         ${SEAM_GLSL}
         ${NOISE_GLSL}
         ${HEAT_GLSL}
         float weldT(){ float d = max(vS.x * 0.5 - abs(vP.x), 0.0); float t = vHeat * exp(-d * 11.0);
           if (uJH[0] + uJH[1] > 0.001) for (int i = 0; i < 2; i++) {
             /* разстояние до самия шев (лице + горна страна), не до точка */
             float w = min(seg(vW, uJ[i], uJ[i] - vec3(0.0, 0.05, 0.0)), seg(vW, uJ[i], uJ[i] - vec3(0.0, 0.0, 0.05)));
             t = max(t, uJH[i] * exp(-max(w - 0.005, 0.0) * 78.0)); }
           return max(t, seamHeat()); }
         /* туш: линия по ръбовете с еднаква дебелина на екрана, осева линия и щрих по стените в сянка */
         vec3 drawn(){ vec3 e = (vS * 0.5 - abs(vP)) / max(fwidth(vP), vec3(1e-5)), n = abs(vN);
           float near = n.x > 0.6 ? min(e.y, e.z) : n.y > 0.6 ? min(e.x, e.z) : min(e.x, e.y);
           float w = uLine * uPx, ink = 1.0 - smoothstep(w - 0.6, w + 0.6, near);
           vec3 wn = normalize(vWN); float shade = 1.0 - smoothstep(-0.1, 0.55, dot(wn, normalize(vec3(-0.45, 0.8, 0.55))));
           float h = (vP.x + vP.y + vP.z) / 0.017, hw = fwidth(h), hatch = 1.0 - smoothstep(0.5 * hw, 1.5 * hw, abs(fract(h) - 0.5));
           ink = max(ink, hatch * shade * 0.42 * (1.0 - smoothstep(0.35, 0.8, hw)));
           return mix(uPaper, uPen, ink * (1.0 - uMist)); }`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
         float grain = 0.5, mottle = 0.5;
         /* докато текстурата се тегли, четката се смята */
         if (uSteelOn < 0.5 && uMirror < 0.5) {
           vec2 q = vec2(vP.x * 9.0, (vP.y + vP.z * 1.31) * 1500.0);
           grain = mix(0.5, vn(q) * 0.6 + vn(q * vec2(2.7, 2.1)) * 0.4, 1.0 - smoothstep(0.35, 1.2, fwidth(q.y))); mottle = vn(vP.xz * 14.0 + vP.y * 9.0);
         }
         /* истинската текстура: по една проба за хоризонталните и вертикалните стени */
         vec2 wn = pow(abs(vN.yz), vec2(6.0)) + 1e-3; wn /= wn.x + wn.y;
         vec2 kt = vec2(3.2, 6.4);
         vec2 tx = texture2D(uSteel, vec2(vP.x, vP.z) * kt + vOff).rg * wn.x + texture2D(uSteel, vec2(vP.x, vP.y) * kt + vOff.yx).rg * wn.y;
         grain = mix(grain, mix(tx.r, 0.5, uRaw * 0.7), uSteelOn * 0.85);
         mottle = mix(mottle, tx.g, uSteelOn);
         diffuseColor.rgb *= 0.9 + 0.2 * grain + 0.08 * (mottle - 0.5);
         float raw = uRaw * uSteelOn;
         diffuseColor.rgb *= mix(vec3(1.0), vec3(0.60, 0.66, 0.73) * (0.80 + 0.40 * tx.g), raw);
         float wt = weldT();
         /* до 0.55 металът само е сменил цвета си (окис), нагоре вече свети */
         vec3 tint = texture2D(uHeat, vec2(clamp(wt / 0.55, 0.01, 0.985), (vP.x + vP.y + vP.z) * 5.0 + vOff.x)).rgb;
         diffuseColor.rgb *= tint * tint * 2.0;
         float hot = smoothstep(0.52, 0.74, wt);
         diffuseColor.rgb = mix(diffuseColor.rgb, heatRamp(wt), hot);`,
      )
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = clamp(roughness + (grain - 0.5) * 0.34 + (mottle - 0.5) * mix(0.1, 0.5, raw) + raw * 0.1, 0.12, 1.0);")
      .replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\n  if (uInk > 0.5) { gl_FragColor = vec4(drawn(), 1.0); return; }")
      .replace("#include <dithering_fragment>", "#include <dithering_fragment>\n  if (uMirror > 0.5) gl_FragColor.rgb *= exp(-max(vW.y, 0.0) * 1.15);")
      .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += heatRamp(wt) * smoothstep(0.54, 1.0, wt) * 2.0;");
  };
  return m;
}

export function Profiles({ ref }: { ref: Ref<ProfilesHandle> }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const { geometry, material, heat } = useMemo(() => {
    const geometry = new RoundedBoxGeometry(1, 1, 1, 2, 0.02);
    const heat = new THREE.InstancedBufferAttribute(new Float32Array(COUNT), 1).setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute("aHeat", heat);
    return { geometry, material: steelMaterial(), heat };
  }, []);

  useImperativeHandle(ref, () => {
    const pose: Pose = { pos: new THREE.Vector3(), quat: new THREE.Quaternion(), len: 1, s: 0.05, heat: 0 };
    const m = new THREE.Matrix4(), scale = new THREE.Vector3();
    return {
      material, heat: heat.array as Float32Array,
      update(u) {
        const im = mesh.current;
        if (!im) return;
        for (let i = 0; i < COUNT; i++) {
          profileAt(i, u, pose);
          im.setMatrixAt(i, m.compose(pose.pos, pose.quat, scale.set(pose.len, pose.s, pose.s)));
          heat.array[i] = pose.heat;
        }
        im.instanceMatrix.needsUpdate = true;
      },
      end(i, side) { const e = mesh.current!.instanceMatrix.array, o = i * 16, k = side ? 0.5 : -0.5; return [e[o + 12] + e[o] * k, e[o + 13] + e[o + 1] * k, e[o + 14] + e[o + 2] * k]; },
      push() { heat.needsUpdate = true; },
    };
  }, [heat, material]);

  return <instancedMesh ref={mesh} args={[geometry, material, COUNT]} castShadow receiveShadow frustumCulled={false} />;
}
