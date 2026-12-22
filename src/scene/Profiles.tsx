"use client";
import { useMemo, useRef, useImperativeHandle, type Ref } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { COUNT } from "./layouts";
import { profileAt, type Pose } from "./timeline";
import { HEAT } from "@/lib/heat";
import { steelMaps } from "./textures";

export type ProfilesHandle = { update: (u: number) => void };

const glslColor = (hex: string) => {
  const c = new THREE.Color(hex);
  return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`;
};

/**
 * Един материал за всички профили:
 * 1) ръбът остава със същия радиус при всякаква дължина,
 * 2) четката върви по дължината на профила,
 * 3) краищата светят и изстиват според топлината на заварката.
 */
/** Двете заварени точки пред камерата и топлината им; споделят се с WeldBead */
export const joints = { uJ: { value: [new THREE.Vector3(), new THREE.Vector3()] }, uJH: { value: [0, 0] } };

function steelMaterial() {
  const m = new THREE.MeshStandardMaterial({ color: "#a9b0b6", metalness: 0.86, roughness: 0.4, envMapIntensity: 1 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uJ = joints.uJ; s.uniforms.uJH = joints.uJH;
    s.uniforms.uSteel = steelMaps.uSteel; s.uniforms.uSteelOn = steelMaps.uSteelOn; s.uniforms.uRaw = steelMaps.uRaw; s.uniforms.uHeat = steelMaps.uHeat; s.uniforms.uPaint = steelMaps.uPaint; s.uniforms.uPaintK = steelMaps.uPaintK;
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float aHeat; varying vec3 vP; varying vec3 vS; varying float vHeat; varying vec3 vW; varying vec3 vN; varying vec2 vOff;")
      .replace(
        "#include <beginnormal_vertex>",
        `vec3 S = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
         vec3 objectNormal = normal * S;`,
      )
      .replace(
        "#include <begin_vertex>",
        `float rad = min(S.y, S.z) * 0.075;
         vP = sign(position) * (S * 0.5 - rad) + normal * rad; vS = S; vHeat = aHeat; vN = normal;
         vOff = fract(vec2(float(gl_InstanceID) * 0.6180, float(gl_InstanceID) * 0.3819)); /* всеки профил взима друго място от текстурата */
         vec3 transformed = vP / S; vW = (instanceMatrix * vec4(transformed, 1.0)).xyz;`,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
         varying vec3 vP; varying vec3 vS; varying float vHeat; varying vec3 vW; uniform vec3 uJ[2]; uniform float uJH[2];
         varying vec3 vN; varying vec2 vOff; uniform sampler2D uSteel; uniform float uSteelOn; uniform float uRaw; uniform sampler2D uHeat; uniform vec3 uPaint; uniform vec2 uPaintK;
         float seg(vec3 p, vec3 a, vec3 b){ vec3 d = b - a; return distance(p, a + d * clamp(dot(p - a, d) / dot(d, d), 0.0, 1.0)); }
         float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
         float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
           return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
         vec3 heatRamp(float t){ vec3 c = ${glslColor(HEAT[0])};
           ${HEAT.slice(1).map((h, i) => `c = mix(c, ${glslColor(h)}, smoothstep(${(i * 0.2).toFixed(2)}, ${((i + 1) * 0.2).toFixed(2)}, t));`).join("\n           ")}
           return c; }
         float weldT(){ float d = max(vS.x * 0.5 - abs(vP.x), 0.0); float t = vHeat * exp(-d * 11.0);
           for (int i = 0; i < 2; i++) {
             /* разстояние до самия шев (лице + горна страна), не до точка */
             float w = min(seg(vW, uJ[i], uJ[i] - vec3(0.0, 0.05, 0.0)), seg(vW, uJ[i], uJ[i] - vec3(0.0, 0.0, 0.05)));
             t = max(t, uJH[i] * exp(-max(w - 0.005, 0.0) * 78.0)); }
           return t; }`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
         vec2 q = vec2(vP.x * 9.0, (vP.y + vP.z * 1.31) * 1500.0);
         float keep = 1.0 - smoothstep(0.35, 1.2, fwidth(q.y));
         float grain = mix(0.5, vn(q) * 0.6 + vn(q * vec2(2.7, 2.1)) * 0.4, keep);
         float mottle = vn(vP.xz * 14.0 + vP.y * 9.0);
         /* истинската текстура: по една проба за хоризонталните и вертикалните стени */
         vec2 wn = pow(abs(vN.yz), vec2(6.0)) + 1e-3; wn /= wn.x + wn.y;
         vec2 kt = vec2(3.2, 6.4);
         vec2 tx = texture2D(uSteel, vec2(vP.x, vP.z) * kt + vOff).rg * wn.x + texture2D(uSteel, vec2(vP.x, vP.y) * kt + vOff.yx).rg * wn.y;
         grain = mix(grain, mix(tx.r, 0.5, uRaw * 0.7), uSteelOn * 0.85);
         mottle = mix(mottle, tx.g, uSteelOn);
         diffuseColor.rgb *= 0.9 + 0.2 * grain + 0.08 * (mottle - 0.5);
         /* прахова боя: равен цвят с едва видима зърнистост */
         diffuseColor.rgb = mix(diffuseColor.rgb, uPaint * (0.97 + 0.06 * vn(vP.xz * 420.0 + vP.y * 310.0)), uPaintK.x);
         float raw = uRaw * uSteelOn;
         diffuseColor.rgb *= mix(vec3(1.0), vec3(0.60, 0.66, 0.73) * (0.80 + 0.40 * tx.g), raw);
         float wt = weldT();
         /* до 0.55 металът само е сменил цвета си (окис), нагоре вече свети */
         vec3 tint = texture2D(uHeat, vec2(clamp(wt / 0.55, 0.01, 0.985), (vP.x + vP.y + vP.z) * 5.0 + vOff.x)).rgb;
         diffuseColor.rgb *= tint * tint * 2.0;
         float hot = smoothstep(0.52, 0.74, wt);
         diffuseColor.rgb = mix(diffuseColor.rgb, heatRamp(wt), hot);`,
      )
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = clamp(roughness + (grain - 0.5) * 0.34 + (mottle - 0.5) * mix(0.1, 0.5, raw) + raw * 0.1, 0.12, 1.0); roughnessFactor = mix(roughnessFactor, uPaintK.y, uPaintK.x);")
      .replace("#include <metalnessmap_fragment>", "float metalnessFactor = metalness * (1.0 - uPaintK.x);")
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
      update(u) {
        const im = mesh.current;
        if (!im) return;
        for (let i = 0; i < COUNT; i++) {
          profileAt(i, u, pose);
          im.setMatrixAt(i, m.compose(pose.pos, pose.quat, scale.set(pose.len, pose.s, pose.s)));
          heat.array[i] = pose.heat;
        }
        im.instanceMatrix.needsUpdate = true;
        heat.needsUpdate = true;
      },
    };
  }, [heat]);

  return <instancedMesh ref={mesh} args={[geometry, material, COUNT]} castShadow receiveShadow frustumCulled={false} />;
}
