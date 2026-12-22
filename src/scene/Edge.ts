/** Шевът върху самия екран: той дели световете, реже картината, заварява я и я изглажда. Рисува се върху сцената в пиксели. */
import * as THREE from "three";
import { HEAT_GLSL, NOISE_GLSL } from "./shared";

/** wipe = светещ шев между два свята, cut = разрез, edge = нагорещен ръб, weld = заваряване по фугата, grind = шлифоване */
export type Kind = "wipe" | "cut" | "edge" | "weld" | "grind";
const KIND: Record<Kind, number> = { wipe: 0, cut: 1, edge: 2, weld: 3, grind: 4 };

export function makeEdge() {
  const uniforms = { uKind: { value: 0 }, uLen: { value: 1 }, uTip: { value: 0 }, uHot: { value: 0 }, uTime: { value: 0 }, uSide: { value: 1 }, uK: { value: 1 }, uBand: { value: 190 }, uFade: { value: 1 }, uLight: { value: 0 } };
  const m = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform float uKind; uniform float uLen; uniform float uTip; uniform float uHot; uniform float uTime; uniform float uSide; uniform float uK; uniform float uBand; uniform float uFade; uniform float uLight; varying vec2 vUv;
      ${NOISE_GLSL}
      ${HEAT_GLSL}
      /* люспите на шева: всяка капка ляга върху предишната */
      vec2 bead(float s, float d, float r){ float x = s + d * d / (r * 1.5), k = fract(x / 7.5), side = 1.0 - smoothstep(r - 1.0, r + 0.6, abs(d) + 0.5 * sin(s * 1.9)); 
        float dome = sqrt(max(1.0 - d * d / (r * r), 0.0)); return vec2(side, (0.42 + 0.58 * smoothstep(0.0, 0.55, k) * (1.0 - 0.55 * smoothstep(0.7, 1.0, k))) * (0.35 + 0.75 * dome)); }
      void main(){
        float s = vUv.x * uLen, d = (vUv.y - 0.5) * 2.0 * uBand, ad = abs(d), back = uTip - s; vec3 c = vec3(0.0); float a = 0.0; vec3 glow = vec3(0.0);
        float flick = 0.86 + 0.14 * vn(vec2(uTime * 19.0, 3.0));
        if (uKind < 0.5) {
          float near = exp(-abs(back) / 150.0), t = clamp(0.36 + 0.34 * uHot + 0.5 * near * (0.35 + 0.65 * uHot), 0.0, 1.0); vec2 b = bead(s, d, 6.0 * uK);
          c = heatRamp(t) * b.y * (1.0 + 0.7 * t); a = b.x;
          float g = (exp(-ad / (13.0 * uK)) * 0.75 + exp(-ad / (58.0 * uK)) * 0.30) * (0.18 + 0.82 * uHot) * (0.5 + 0.9 * near);
          glow = mix(vec3(1.0, 0.50, 0.16), vec3(1.0, 0.83, 0.58), near) * g * flick;
        } else if (uKind < 1.5) {
          float on = step(0.0, back), t = 0.45 + 0.55 * exp(-max(back, 0.0) / 210.0); float w = 1.6 * uK;
          a = on * (1.0 - smoothstep(w - 0.6, w + 0.8, ad)); c = mix(vec3(0.03), heatRamp(t) * 1.5, exp(-max(back, 0.0) / 420.0) * (0.35 + 0.65 * uHot));
          glow = heatRamp(t) * on * (exp(-ad / 7.0) * 0.6 + exp(-ad / 34.0) * 0.22) * exp(-max(back, 0.0) / 380.0) * (0.25 + 0.75 * uHot) * flick;
        } else if (uKind < 2.5) {
          float q = d * uSide, t = 0.34 + 0.34 * uHot + 0.16 * vn(vec2(s * 0.03, 1.0)); a = step(0.0, q) * exp(-q / 2.2);
          c = heatRamp(t) * 1.25; glow = heatRamp(t) * step(0.0, q) * (exp(-q / 9.0) * 0.55 + exp(-q / 46.0) * 0.2) * (0.25 + 0.75 * uHot);
        } else if (uKind < 3.5) {
          float gap = (1.0 - step(0.0, back)) * (1.0 - smoothstep(0.8, 1.9, ad)); vec2 b = bead(s, d, 6.5 * uK); float on = smoothstep(-3.0, 3.0, back) * b.x;
          float t = clamp(0.98 * exp(-max(back, 0.0) / 190.0) + 0.04, 0.0, 1.0); vec3 cold = mix(vec3(0.36, 0.39, 0.42), vec3(0.62, 0.65, 0.68), b.y);
          c = mix(cold * b.y * 1.25, heatRamp(t) * b.y * 1.6, smoothstep(0.08, 0.42, t)); a = max(on, gap * 0.75); if (on < 0.5) c = vec3(0.05);
          glow = heatRamp(max(t, 0.6)) * exp(-ad / 20.0) * smoothstep(0.25, 0.9, t) * smoothstep(-60.0, 20.0, back) * 0.7 * (0.3 + 0.7 * uHot) * flick;
        } else {
          float ahead = 1.0 - step(0.0, back); vec2 b = bead(s, d, 6.5 * uK); vec3 cold = mix(vec3(0.36, 0.39, 0.42), vec3(0.62, 0.65, 0.68), b.y) * b.y * 1.25;
          float hot = exp(-max(back, 0.0) / 130.0), line = (1.0 - ahead) * (1.0 - smoothstep(3.0, 8.0 * uK, ad)) * (0.25 + 0.75 * hot) * smoothstep(620.0, 60.0, back);
          c = mix(vec3(0.93, 0.95, 0.97) * (0.92 + 0.08 * vn(vec2(s * 0.6, d * 7.0))), cold, ahead); a = max(b.x * ahead, line * 0.85);
          glow = vec3(1.0, 0.62, 0.25) * exp(-ad / 14.0) * hot * (1.0 - ahead) * 0.5 * uHot;
        }
        /* дъгата или дискът на върха */
        if (uKind < 0.5 || uKind > 2.5 || (uKind > 0.5 && uKind < 1.5)) {
          float r = length(vec2(s - uTip, d)), arc = uKind > 3.5 || (uKind > 0.5 && uKind < 1.5) ? 0.55 : 1.0;
          vec3 white = arc > 0.9 ? vec3(0.93, 0.97, 1.0) : vec3(1.0, 0.86, 0.62);
          glow += white * uHot * flick * arc * (exp(-r / (6.0 * uK)) * 2.4 + exp(-r / (22.0 * uK)) * 0.9 + exp(-r / (70.0 * uK)) * 0.35);
        }
        /* върху светъл фон сиянието трябва да оцвети, върху тъмен само добавя светлина */
        float ga = clamp(max(glow.r, max(glow.g, glow.b)), 0.0, 1.0) * uLight;
        float edge = smoothstep(uBand, uBand * 0.72, ad);
        gl_FragColor = vec4((c * a + glow * (1.0 - a * 0.6)) , max(a, ga * 0.85)) * uFade * mix(edge, 1.0, step(0.5, a));
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m);
  mesh.frustumCulled = false; mesh.visible = false;
  return {
    mesh, uniforms,
    /** x, y, дължина в пиксели от горния ляв ъгъл; vertical = отвесен шев */
    place(kind: Kind, vertical: boolean, at: number, W: number, H: number) {
      uniforms.uKind.value = KIND[kind]; const len = vertical ? H : W, band = uniforms.uBand.value * 2; uniforms.uLen.value = len;
      mesh.scale.set(len, band, 1); mesh.rotation.z = vertical ? -Math.PI / 2 : 0; mesh.position.set(vertical ? at : W / 2, vertical ? H / 2 : H - at, 0); mesh.visible = true; mesh.updateMatrixWorld();
    },
  };
}
