/** Сияние около нагорещените краища: вместо скъп филтър върху целия екран, по една мека точка на всяка заварка. */
import * as THREE from "three";

export function makeHalos(n: number) {
  const p = new Float32Array(n * 4), g = new THREE.InstancedBufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const attr = new THREE.InstancedBufferAttribute(p, 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute("aP", attr); g.instanceCount = 0;
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: "attribute vec4 aP; varying vec2 vQ; varying float vT; void main(){ vQ = position.xy; vT = aP.w; vec4 mv = viewMatrix * vec4(aP.xyz, 1.0); mv.xy += position.xy * (0.05 + 0.34 * aP.w); gl_Position = projectionMatrix * mv; }",
    fragmentShader: "varying vec2 vQ; varying float vT; void main(){ float r = length(vQ); if (r > 1.0) discard; float a = (pow(1.0 - r, 3.0) * 0.55 + pow(1.0 - r, 9.0) * 0.8) * vT; gl_FragColor = vec4(mix(vec3(1.0, 0.38, 0.08), vec3(1.0, 0.86, 0.66), smoothstep(0.35, 1.0, vT)) * a, 0.0); }",
  });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 7;
  let k = 0;
  return {
    mesh, begin() { k = 0; },
    add(x: number, y: number, z: number, t: number) { if (k < n && t > 0.02) { p.set([x, y, z, t], k * 4); k++; } },
    end() { g.instanceCount = k; mesh.visible = k > 0; attr.needsUpdate = true; },
  };
}
