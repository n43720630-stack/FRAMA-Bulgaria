/** Индустриална лампа над масата: стоманен абажур, кабел и сноп светлина. Люлее се леко, когато скролът я разклати. */
import * as THREE from "three";

export const LAMP = { ceiling: 4.6, y: 1.72 };
export function makeLamp() {
  const root = new THREE.Group(); root.position.y = LAMP.ceiling;
  const prof = [[0.032, 0.2], [0.05, 0.19], [0.06, 0.135], [0.1, 0.11], [0.175, 0.055], [0.215, 0], [0.222, -0.012]].map(([x, y]) => new THREE.Vector2(x, y));
  const drop = LAMP.y - LAMP.ceiling;
  const shade = new THREE.Mesh(new THREE.LatheGeometry(prof, 56), new THREE.MeshStandardMaterial({ color: "#1c1f22", metalness: 0.6, roughness: 0.42, side: THREE.DoubleSide }));
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, -drop - 0.2, 6), new THREE.MeshStandardMaterial({ color: "#101214", roughness: 0.8 }));
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.052, 20, 14), new THREE.MeshBasicMaterial({ color: "#fff1d6", toneMapped: false }));
  const inner = new THREE.Mesh(new THREE.CircleGeometry(0.208, 48), new THREE.MeshBasicMaterial({ color: "#ffd59b", toneMapped: false }));
  const uniforms = { uK: { value: 0 } };
  /* сноп: видим само срещу тъмното, без ръб */
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 1.5, 1.6, 64, 1, true), new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, toneMapped: false,
    vertexShader: "varying float vY; varying vec3 vN; varying vec3 vV; void main(){ vY = uv.y; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }",
    fragmentShader: "uniform float uK; varying float vY; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(abs(dot(normalize(vN), normalize(vV))), 2.2); float a = f * pow(vY, 2.4) * 0.2 * uK; gl_FragColor = vec4(vec3(1.0, 0.83, 0.6) * a, 0.0); }",
  }));
  shade.position.y = drop; cable.position.y = drop / 2 + 0.1; bulb.position.y = drop + 0.03; inner.position.y = drop - 0.001; inner.rotation.x = Math.PI / 2; beam.position.y = drop - 0.81; beam.renderOrder = 5;
  root.add(shade, cable, bulb, inner, beam);
  root.traverse((o) => { o.frustumCulled = false; });
  const swing = { x: 0, z: 0, vx: 0, vz: 0 };
  const bulbC = new THREE.Color("#fff1d6"), innerC = new THREE.Color("#ffd59b");
  return {
    root, swing,
    /** връща true, докато лампата още се люлее */
    update(dt: number, push: number, on: number) {
      swing.vx += push * 1.5; swing.vz += push * 0.5;
      for (let left = Math.min(dt, 0.1); left > 0; left -= 0.016) { const h = Math.min(left, 0.016); swing.vx += (-9 * swing.x - 1.5 * swing.vx) * h; swing.vz += (-9 * swing.z - 1.5 * swing.vz) * h; swing.x += swing.vx * h; swing.z += swing.vz * h; }
      swing.x = THREE.MathUtils.clamp(swing.x, -0.16, 0.16); swing.z = THREE.MathUtils.clamp(swing.z, -0.1, 0.1);
      root.rotation.set(swing.z, 0, swing.x);
      (bulb.material as THREE.MeshBasicMaterial).color.copy(bulbC).multiplyScalar(0.05 + 2.4 * on); (inner.material as THREE.MeshBasicMaterial).color.copy(innerC).multiplyScalar(0.02 + 1.1 * on); uniforms.uK.value = on;
      return Math.abs(swing.x) + Math.abs(swing.z) + Math.abs(swing.vx) + Math.abs(swing.vz) > 0.0025;
    },
  };
}
