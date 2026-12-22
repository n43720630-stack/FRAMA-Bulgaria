/** Искри: издължени горещи капки, които падат, отскачат и изстиват. Една и съща система в сцената и върху екрана. */
import * as THREE from "three";

export class Sparks {
  mesh: THREE.Mesh; live = 0;
  private n: number; private p: Float32Array; private v: Float32Array; private a: Float32Array; private next = 0; private g: THREE.InstancedBufferGeometry;
  constructor(n: number, private o: { gravity: number; floor: number | null; width: number; streak: number; drag: number; flat?: boolean }) {
    this.n = n; this.p = new Float32Array(n * 3); this.v = new Float32Array(n * 3); this.a = new Float32Array(n * 2);
    const g = (this.g = new THREE.InstancedBufferGeometry());
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute("aP", new THREE.InstancedBufferAttribute(this.p, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute("aV", new THREE.InstancedBufferAttribute(this.v, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute("aA", new THREE.InstancedBufferAttribute(this.a, 2).setUsage(THREE.DynamicDrawUsage));
    g.instanceCount = n;
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: !o.flat, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation, toneMapped: false,
      uniforms: { uW: { value: o.width }, uS: { value: o.streak }, uRes: { value: new THREE.Vector2(1, 1) }, uDark: { value: 0 } },
      vertexShader: `attribute vec3 aP; attribute vec3 aV; attribute vec2 aA; uniform float uW; uniform float uS; uniform vec2 uRes; varying float vT; varying vec2 vQ;
        void main(){ vT = aA.x; vQ = vec2(position.x, position.y);
          if (aA.x <= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
          vec4 h = projectionMatrix * viewMatrix * vec4(aP, 1.0), t = projectionMatrix * viewMatrix * vec4(aP - aV * uS, 1.0);
          vec2 d = (h.xy / h.w - t.xy / t.w) * uRes; float l = length(d); d = l > 0.001 ? d / l : vec2(1.0, 0.0);
          vec4 c = mix(t, h, position.x); float w = uW * aA.y * (0.35 + 0.65 * position.x);
          c.xy += vec2(-d.y, d.x) * position.y * w / uRes * c.w; gl_Position = c; }`,
      fragmentShader: `varying float vT; varying vec2 vQ; uniform float uDark;
        void main(){ float e = 1.0 - abs(vQ.y), k = vQ.x * vQ.x * e;
          vec3 c = mix(vec3(1.0, 0.22, 0.03), vec3(1.0, 0.62, 0.2), smoothstep(0.1, 0.5, vT)); c = mix(c, vec3(1.0, 0.95, 0.82), smoothstep(0.45, 0.95, vT));
          float a = k * min(1.0, vT * 2.5); gl_FragColor = vec4(c * a * 1.35, a * uDark); }`,
    });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6;
  }
  get uniforms() { return (this.mesh.material as THREE.ShaderMaterial).uniforms; }
  /** x, y, z и посока; power = скорост, spread = разпръскване */
  emit(x: number, y: number, z: number, dx: number, dy: number, dz: number, power: number, spread: number, life = 1) {
    const i = this.next; this.next = (i + 1) % this.n;
    const r = () => (Math.random() - 0.5) * 2 * spread, k = power * (0.3 + Math.random() ** 2 * 0.9);
    this.p[i * 3] = x; this.p[i * 3 + 1] = y; this.p[i * 3 + 2] = z;
    this.v[i * 3] = (dx + r()) * k; this.v[i * 3 + 1] = (dy + r()) * k; this.v[i * 3 + 2] = this.o.flat ? 0 : (dz + r()) * k;
    this.a[i * 2] = 0.75 + Math.random() * 0.25; this.a[i * 2 + 1] = (0.5 + Math.random() * 0.8) * life; this.live = Math.max(this.live, 1);
  }
  update(dt: number) {
    let live = 0; const { gravity, floor, drag } = this.o, f = Math.exp(-drag * dt);
    for (let i = 0; i < this.n; i++) {
      const j = i * 3, k = i * 2;
      if (this.a[k] <= 0) continue;
      this.a[k] -= (dt / (0.55 + 0.5 * this.a[k + 1])); if (this.a[k] <= 0) { this.a[k] = 0; continue; }
      live++; this.v[j] *= f; this.v[j + 1] = this.v[j + 1] * f - gravity * dt; this.v[j + 2] *= f;
      this.p[j] += this.v[j] * dt; this.p[j + 1] += this.v[j + 1] * dt; this.p[j + 2] += this.v[j + 2] * dt;
      if (floor !== null && this.p[j + 1] < floor && this.v[j + 1] < 0) { this.p[j + 1] = floor; this.v[j + 1] *= -0.42; this.v[j] *= 0.6; this.v[j + 2] *= 0.6; }
    }
    this.live = live; this.mesh.visible = live > 0;
    if (live) for (const n of ["aP", "aV", "aA"]) this.g.attributes[n].needsUpdate = true;
  }
}
