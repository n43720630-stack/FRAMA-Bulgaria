/** Подът и стената като извито студио. В тъмните светове подът отразява, в светлите лови сенките. */
import * as THREE from "three";
import { HEAT_GLSL, noiseMap, SEAM_GLSL, share, U } from "./shared";

export function makeSet() {
  const R = 7, C = 4, pts = [new THREE.Vector2(0, 0), new THREE.Vector2(R * 0.5, 0), new THREE.Vector2(R, 0)];
  for (let i = 1; i <= 14; i++) { const a = (i / 14) * (Math.PI / 2); pts.push(new THREE.Vector2(R + Math.sin(a) * C, C - Math.cos(a) * C)); }
  pts.push(new THREE.Vector2(R + C, 13));
  const geometry = new THREE.LatheGeometry(pts, 72);
  const grit = { value: 1 }, room = { value: 0 }, sky = { value: 0 }, edge = { value: R }, noise = { value: noiseMap() }, soft = { value: 1 };
  const m = new THREE.MeshLambertMaterial({ color: "#3b4147", side: THREE.DoubleSide, transparent: true, dithering: true });
  m.onBeforeCompile = (s) => {
    share(s, "uRefl", "uReflM", "uReflK", "uSeam", "uPx");
    s.uniforms.uGrit = grit; s.uniforms.uRoom = room; s.uniforms.uSky = sky; s.uniforms.uEdge = edge; s.uniforms.uNoise = noise; s.uniforms.uSoft = soft;
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform mat4 uReflM; varying vec3 vSet; varying vec4 vRefl;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvec4 setW = modelMatrix * vec4(transformed, 1.0); vSet = setW.xyz; vRefl = uReflM * setW;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
        uniform sampler2D uRefl; uniform sampler2D uNoise; uniform float uReflK; uniform float uSoft; uniform float uGrit; uniform float uRoom; uniform float uEdge; uniform float uSky; varying vec3 vSet; varying vec4 vRefl;
        ${SEAM_GLSL}
        ${HEAT_GLSL}
        /* стената: вътре потъва в тъмното, навън е небе, по-светло към хоризонта */
        vec3 wallColor(vec3 albedo) {
          if (uSky < 0.5) return albedo * 0.016;
          return mix(vec3(0.62, 0.665, 0.70), vec3(0.33, 0.375, 0.415), smoothstep(-0.02, 0.42, normalize(vSet - cameraPosition).y));
        }`)
      /* над пода няма какво да се осветява: готов цвят, без сметки за лампи и сенки */
      .replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>
        float wallK = smoothstep(0.02, uSky < 0.5 ? 1.0 : 0.4, vSet.y);
        if (wallK >= 1.0) {
          gl_FragColor = vec4(wallColor(diffuse) + heatRamp(0.86) * seamHeat() * 0.10, 1.0 - uRoom * smoothstep(0.55, 0.98, length(vSet.xz) / uEdge) * smoothstep(1.0, -2.5, vSet.z));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          #include <dithering_fragment>
          return;
        }`)
      .replace("#include <color_fragment>", `#include <color_fragment>
        float flatK = 1.0 - smoothstep(0.0, 0.05, vSet.y);
        float g = texture2D(uNoise, vSet.xz * 0.17).r;
        diffuseColor.rgb *= 1.0 + uGrit * (g - 0.5) * 0.55 * flatK;`)
      /* подът взима светлина само от лампите: отразеното небе би изсветлило сенките */
      .replace("#include <lights_fragment_maps>", "")
      .replace("#include <opaque_fragment>", `
        if (uReflK > 0.0) {
          vec2 ruv = vRefl.xy / vRefl.w + (texture2D(uNoise, vSet.xz * 0.55).gb - 0.5) * 0.004;
          vec3 toEye = normalize(cameraPosition - vSet);
          float fres = pow(1.0 - clamp(toEye.y, 0.0, 1.0), 2.6);
          vec4 rc = textureLod(uRefl, ruv, uSoft + 2.2 * smoothstep(0.35, 0.75, g));
          outgoingLight += rc.rgb * uReflK * flatK * (0.1 + 0.62 * fres) * mix(1.15, 0.55, smoothstep(0.3, 0.75, g));
        }
        if (wallK > 0.0) outgoingLight = mix(outgoingLight, wallColor(diffuse), wallK);
        outgoingLight += heatRamp(0.86) * seamHeat() * 0.10;
        diffuseColor.a *= 1.0 - uRoom * smoothstep(0.55, 0.98, length(vSet.xz) / uEdge) * smoothstep(1.0, -2.5, vSet.z);
        #include <opaque_fragment>`);
  };
  const mesh = new THREE.Mesh(geometry, m);
  mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.renderOrder = 2;
  return { mesh, material: m, grit, room, sky, edge, soft, R };
}

/** Фонът зад всичко: хартия с едва видима милиметрова мрежа или снимката на работилницата във финала */
export function makeBackdrop() {
  const uniforms = { uPaper: U.uPaper, uPx: U.uPx, uMode: { value: 0 }, uPhoto: { value: null as THREE.Texture | null }, uFit: { value: new THREE.Vector2(1, 1) }, uDim: { value: 0 }, uGrid: { value: 1 } };
  const m = new THREE.ShaderMaterial({
    uniforms, depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 1.0, 1.0); }",
    fragmentShader: `uniform vec3 uPaper; uniform float uPx; uniform float uMode; uniform sampler2D uPhoto; uniform vec2 uFit; uniform float uDim; uniform float uGrid; varying vec2 vUv;
      float hh(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float lines(vec2 p, float step_, float w){ vec2 q = abs(fract(p / step_ + 0.5) - 0.5) * step_; return 1.0 - smoothstep(w * 0.5, w * 0.5 + 1.0, min(q.x, q.y)); }
      void main(){
        float n = (hh(gl_FragCoord.xy) - 0.5) / 255.0;
        if (uMode < 0.5) {
          vec2 p = gl_FragCoord.xy / uPx; float minor = lines(p, 16.0, 0.5), major = lines(p, 80.0, 0.5);
          vec3 c = uPaper; c = mix(c, uPaper * vec3(0.93, 0.95, 0.965), minor * 0.5 * uGrid); c = mix(c, uPaper * vec3(0.86, 0.895, 0.925), major * 0.6 * uGrid);
          gl_FragColor = vec4(c + n, 1.0); return;
        }
        vec3 c = texture2D(uPhoto, (vUv - 0.5) * uFit + 0.5).rgb;
        float v = smoothstep(1.05, 0.25, distance(vUv, vec2(0.5, 0.62)));
        gl_FragColor = vec4(c * uDim * (0.35 + 0.65 * v) + n * 2.0, 1.0);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m);
  mesh.frustumCulled = false; mesh.renderOrder = -10;
  return { mesh, uniforms };
}
