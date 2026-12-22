"use client";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Profiles, type ProfilesHandle } from "./Profiles";
import { WeldBead, type WeldHandle } from "./WeldBead";
import { Boards, type BoardsHandle } from "./Boards";
import { frameAt } from "./frame";
import { COUNT, STAIR } from "./layouts";
import { CUT, photoAt, SEAMS, span, spinLimit, START } from "./timing";
import { loadSteel, steelMaps } from "./textures";
import { DIM_COUNT, drawDimensions } from "./dimensions";
import { U } from "./shared";
import { makeBackdrop, makeSet } from "./Set";
import { makeLetters } from "./Letters";
import { makeEdge } from "./Edge";
import { makeHalos } from "./Halos";
import { LAMP, makeLamp } from "./Lamp";
import { darkStudio, makeCookies, skyStudio } from "./light";
import { Sparks } from "./Sparks";
import { placeWord } from "./words";
import { viewAt, whiteAt, type Look, type World } from "./worlds";
import { asset } from "@/lib/site";
import { fallBackToStatic, onScroll, scroll, smooth } from "@/lib/scroll";

/** Топлото бяло от последния кадър на H1 → хартията на чертежа */
const FLASH = new THREE.Color("#fffaf0"), PAPER = new THREE.Color("#e8ecef");
const ARC = new THREE.Color("#dbe8ff");
/** Вратата стои в края на площадката на стълбището */
const DOOR = { x: STAIR.x0 + STAIR.steps * STAIR.run + 0.98, y: STAIR.steps * STAIR.rise + 1.12, h: 2.2 };

/** Всичко извън 40-те профила: студио, букви, лампа, искри, шев върху екрана. Прави се на порции, за да не спира скрола на бавен телефон. */
async function build(gl: THREE.WebGLRenderer, light: boolean) {
  const rest = () => new Promise<void>((r) => { setTimeout(r, 0); });
  const set = makeSet(); await rest();
  const backdrop = makeBackdrop(), lamp = makeLamp(), halos = makeHalos(COUNT * 2 + 2), cookies = makeCookies(); await rest();
  const letters = await makeLetters(rest); await rest();
  const studios = { dark: darkStudio(gl), sky: null as THREE.Texture | null }; await rest();
  const key = new THREE.SpotLight("#ffffff", 0, 0, 0.5, 0.5, 0), hemi = new THREE.HemisphereLight("#ffffff", "#ffffff", 1), arc = new THREE.PointLight(ARC, 0, 5, 2), hand = new THREE.PointLight("#dfeaf7", 0, 6, 2);
  /* телефонът няма курсор, значи и светлина от него */
  hand.visible = !light;
  key.map = cookies.plain; key.castShadow = true; key.shadow.mapSize.setScalar(light ? 1024 : 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.012;
  const sparks = new Sparks(light ? 110 : 260, { gravity: 5.5, floor: 0.012, width: light ? 2.4 : 2.2, streak: 0.028, drag: 0.7 });
  const over = new THREE.Scene(), flat = new THREE.OrthographicCamera(0, 1, 1, 0, -10, 10), edges = [makeEdge(), makeEdge()];
  const chips = new Sparks(light ? 90 : 220, { gravity: 900, floor: null, width: 1.7, streak: 0.032, drag: 0.9, flat: true });
  const veil = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0, depthTest: false, toneMapped: false })); veil.renderOrder = -1;
  over.add(veil, edges[0].mesh, edges[1].mesh, chips.mesh);
  const refl = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
  const eye = new THREE.PerspectiveCamera(); eye.matrixAutoUpdate = eye.matrixWorldAutoUpdate = false;
  U.uRefl.value = refl.texture;
  /* вратата на върха на стълбището: открехва се и през нея влиза светлината */
  const door = new THREE.Group(), pane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false, side: THREE.DoubleSide })), glare = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uK: { value: 0 }, uHalf: { value: new THREE.Vector2(0.5, 0.5) } },
    vertexShader: "varying vec2 vQ; void main(){ vQ = position.xy * vec2(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz)); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "uniform float uK; uniform vec2 uHalf; varying vec2 vQ; void main(){ vec2 q = max(abs(vQ) - uHalf, 0.0); float d = length(q); float a = (exp(-d * 5.0) * 0.55 + exp(-d * 1.35) * 0.38) * uK * smoothstep(4.0, 2.2, d); gl_FragColor = vec4(vec3(0.86, 0.93, 1.0) * a, a * 0.35); }",
  }));
  door.position.set(DOOR.x, DOOR.y, 0); door.rotation.y = -Math.PI / 2; glare.position.z = 0.02; glare.renderOrder = 4; door.add(pane, glare); door.visible = false; pane.frustumCulled = glare.frustumCulled = false;
  return { door, pane, glare, set, backdrop, letters, lamp, halos, studios, cookies, key, hemi, arc, hand, sparks, over, flat, edges, chips, veil, refl, eye };
}

type Kit = Awaited<ReturnType<typeof build>>;

/** Пуска сцената, щом всичко е готово */
function Boot(props: { svg: React.RefObject<SVGSVGElement | null>; light: boolean }) {
  const gl = useThree((s) => s.gl), [kit, setKit] = useState<Kit | null>(null), { light } = props;
  useEffect(() => { let on = true; build(gl, light).then((k) => { if (on) setKit(k); }, fallBackToStatic); return () => { on = false; }; }, [gl, light]);
  return kit && <Director {...props} kit={kit} />;
}

function Director({ svg, light, kit }: { kit: Kit; svg: React.RefObject<SVGSVGElement | null>; light: boolean }) {
  const { camera, size, scene, gl, invalidate, setDpr, setFrameloop, viewport } = useThree();
  const profiles = useRef<ProfilesHandle>(null), weld = useRef<WeldHandle>(null), boards = useRef<BoardsHandle>(null);
  const pointer = useRef({ x: 0, y: 0, tx: 0, ty: 0, on: false }), slow = useRef({ n: 0, sum: 0, level: 0 });
  /** живот между скролванията: докато скролът върви, дъгата гори; щом спре, металът изстива */
  const live = useRef({ hot: 0, u: 0, heat: new Float32Array(COUNT), was: new Float32Array(COUNT), flash: 0, at: new THREE.Vector3(0, 0.5, 0), due: 0, wave: -1 });

  /* рисува се само при скрол, плюс един последен кадър, щом той спре */
  useEffect(() => {
    let t: ReturnType<typeof setTimeout> | undefined;
    const off = onScroll(() => { if (!scroll.stage) return; invalidate(); clearTimeout(t); t = setTimeout(() => invalidate(2), 140); });
    return () => { off(); clearTimeout(t); };
  }, [invalidate]);
  useEffect(() => loadSteel(invalidate, light), [invalidate, light]);
  useEffect(() => {
    const t = new THREE.TextureLoader().load(asset(`/media/h4/rabotilnica${light ? "-s" : ""}.webp`), (x) => { kit.backdrop.uniforms.uPhoto.value = x; invalidate(); });
    t.colorSpace = THREE.NoColorSpace;
  }, [kit, invalidate, light]);
  useEffect(() => {
    if (light) return;
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const p = pointer.current; p.tx = e.clientX / window.innerWidth - 0.5; p.ty = e.clientY / window.innerHeight - 0.5; p.on = true;
      if (scroll.stage) invalidate();
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, [invalidate, light]);
  /* бутонът за обаждане нагрява името във финала */
  useEffect(() => {
    const go = () => { live.current.wave = 0; invalidate(); };
    window.addEventListener("frama:wave", go);
    return () => window.removeEventListener("frama:wave", go);
  }, [invalidate]);

  /* въртене: хоризонтално плъзгане по сцената; при скрол моделът се връща към сценария */
  const spin = useRef({ yaw: 0, pitch: 0, ty: 0, tp: 0, held: false });
  useEffect(() => {
    const root = document.documentElement, s = spin.current;
    let from: { x: number; y: number; ty: number; tp: number; id: number } | null = null;
    const down = (e: PointerEvent) => {
      if (e.button || !scroll.stage || spinLimit(scroll.u) < 0.2 || (e.target as Element).closest("a,button,input,.top,.seam,.flow")) return;
      from = { x: e.clientX, y: e.clientY, ty: s.ty, tp: s.tp, id: e.pointerId }; s.held = true; root.toggleAttribute("data-grabbing", true);
    };
    const move = (e: PointerEvent) => {
      if (!from || e.pointerId !== from.id) return;
      const max = spinLimit(scroll.u);
      s.ty = THREE.MathUtils.clamp(from.ty - (e.clientX - from.x) * 0.0085, -max, max);
      if (e.pointerType === "mouse") s.tp = THREE.MathUtils.clamp(from.tp + (e.clientY - from.y) * 0.003, -0.12, 0.45);
      if (Math.abs(e.clientX - from.x) > 24) window.dispatchEvent(new Event("frama:spun"));
      invalidate();
    };
    const up = () => { from = null; s.held = false; root.removeAttribute("data-grabbing"); };
    const grab = () => root.toggleAttribute("data-grab", scroll.stage && spinLimit(scroll.u) > 0.3);
    const off = onScroll(grab);
    window.addEventListener("pointerdown", down); window.addEventListener("pointermove", move); window.addEventListener("pointerup", up); window.addEventListener("pointercancel", up);
    return () => { off(); up(); root.removeAttribute("data-grab"); window.removeEventListener("pointerdown", down); window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up); };
  }, [invalidate]);

  useEffect(() => { if (process.env.NODE_ENV !== "production") Object.assign(window, { frama: scroll }); }, []);

  /* --- камера: пътят от сценария, лек паралакс с мишката и завъртане с плъзгане --- */
  const aim = (u: number, dt: number, moved: number, portrait: boolean) => {
    const p = pointer.current, f = 1 - Math.exp(-dt * 5); p.x += (p.tx - p.x) * f; p.y += (p.ty - p.y) * f;
    if (Math.abs(p.tx - p.x) + Math.abs(p.ty - p.y) > 0.002) invalidate();
    const s = spin.current, max = spinLimit(u);
    if (!s.held && moved > 0) { const back = Math.exp(-moved * 5); s.ty *= back; s.tp *= back; }
    s.ty = THREE.MathUtils.clamp(s.ty, -max, max);
    const e = 1 - Math.exp(-dt * 11); s.yaw += (s.ty - s.yaw) * e; s.pitch += (s.tp - s.pitch) * e;
    if (Math.abs(s.ty - s.yaw) + Math.abs(s.tp - s.pitch) > 0.0015) invalidate(); else { s.yaw = s.ty; s.pitch = s.tp; }
    frameAt(camera as THREE.PerspectiveCamera, scroll.cam ?? u, size.width, size.height, portrait, (pos, look, fov) => {
      const ox = pos[0] - look[0], oy = pos[1] - look[1], oz = pos[2] - look[2], far = Math.hypot(ox, oz), reach = far * 0.05 * Math.min(1, fov / 30); let q = pos;
      if (s.yaw || s.pitch) {
        /* камерата обикаля около изделието */
        const cs = Math.cos(s.yaw), sn = Math.sin(s.yaw), el = THREE.MathUtils.clamp(Math.atan2(oy, far) + s.pitch, 0.04, 1.1), R0 = Math.hypot(ox, oy, oz), run = (R0 * Math.cos(el)) / far;
        q = [look[0] + (ox * cs + oz * sn) * run, look[1] + R0 * Math.sin(el), look[2] + (oz * cs - ox * sn) * run];
      }
      return [q[0] + p.x * reach, Math.max(0.06, q[1] - p.y * reach * 0.6), q[2]];
    });
  };

  /* --- един свят: слага светлината, пода, метала и думата му --- */
  const dress = (w: World, u: number, portrait: boolean): Look => {
    const L = w(u), { set, backdrop, letters, lamp, key, hemi, hand, cookies, studios } = kit, steel = profiles.current!.material, l = live.current;
    U.uInk.value = L.ink; U.uReflK.value = L.set.refl;
    set.mesh.visible = !L.ink; set.material.color.set(L.set.color); /* студиото обхваща камерата, колкото и далече да е тя */ const wide = Math.max(L.set.scale, (Math.hypot(camera.position.x, camera.position.z) + 1) / set.R); set.mesh.scale.setScalar(wide); set.edge.value = wide * set.R; set.grit.value = L.sky ? 0.1 : 1; set.room.value = L.room; set.soft.value = L.set.blur ?? 1; set.sky.value = L.sky ? 1 : 0;
    backdrop.mesh.visible = L.ink === 1 || L.room > 0; backdrop.uniforms.uMode.value = L.ink ? 0 : 1; backdrop.uniforms.uDim.value = 0.42 * smooth(START.sign + 0.1, START.sign + 1, u);
    scene.environment = (L.sky && studios.sky) || studios.dark; scene.environmentIntensity = L.env;
    hemi.color.set(L.amb.sky); hemi.groundColor.set(L.amb.ground); hemi.intensity = L.amb.i;
    key.position.set(...L.key.p); key.target.position.set(...L.key.t); key.angle = L.key.ang; key.penumbra = L.key.pen; key.color.set(L.key.color); key.intensity = L.key.i; key.map = cookies[L.key.cookie];
    key.shadow.focus = L.key.focus ?? 1; key.shadow.radius = L.key.soft; const far = key.position.length(); key.shadow.camera.near = Math.max(0.1, far * 0.12); key.shadow.bias = L.sky ? -0.0009 : -0.0004; key.shadow.normalBias = L.sky ? 0.03 : 0.012;
    lamp.root.visible = L.lamp > 0;
    if (L.lamp > 0) {
      lamp.root.position.y = LAMP.ceiling + (1 - L.lamp) * 2.4; lamp.root.updateMatrixWorld();
      if (L.key.cookie === "lamp") key.position.set(0, LAMP.y - LAMP.ceiling + 0.04, 0).applyMatrix4(lamp.root.matrixWorld), key.target.position.set(0, -LAMP.ceiling, 0).applyMatrix4(lamp.root.matrixWorld);
    }
    key.target.updateMatrixWorld();
    steel.color.set(L.steel.color); steel.metalness = L.steel.metal; steel.roughness = L.steel.rough; steelMaps.uRaw.value = L.steel.raw;
    for (const w of Object.values(letters.words)) w.root.visible = false;
    for (const q of L.word) {
      const it = letters.words[q.key]; if (!it || q.rise <= 0.001) continue;
      it.root.visible = true; placeWord(it.root, q.key, L.ink ? 1 : q.rise, u, size.width, size.height, portrait); it.material.color.set(q.color); it.material.metalness = q.metal; it.material.roughness = q.rough;
    }
    const slit = L.door ?? 0; kit.door.visible = slit > 0.001;
    if (slit > 0.001) { const w = 1.24 * slit; kit.pane.scale.set(w, DOOR.h, 1); kit.glare.scale.set(w + 8, DOOR.h + 8, 1); const g = kit.glare.material as THREE.ShaderMaterial; g.uniforms.uHalf.value.set(w / 2, DOOR.h / 2); g.uniforms.uK.value = 0.35 + 0.65 * slit; }
    letters.ink.visible = L.ink === 1; if (L.ink) letters.pen.dashOffset = 1 - Math.max(0.0001, L.word[0].rise);
    /* курсорът носи слаба светлина в тъмните сцени */
    hand.intensity = L.sky || light || !pointer.current.on ? 0 : 0.9;
    kit.arc.intensity = L.ink ? 0 : l.flash * (weld.current!.tip ? 0.32 : L.sky ? 0.5 : 3.2);
    kit.halos.mesh.visible = !L.ink && !L.sky && kit.halos.mesh.userData.on; kit.sparks.mesh.visible = !L.ink && kit.sparks.live > 0; kit.sparks.uniforms.uDark.value = L.sky ? 1 : 0;
    return L;
  };

  const v3 = useMemo(() => new THREE.Vector3(), []);
  /* --- отражението: същата сцена, гледана изпод пода --- */
  const mirror = () => {
    const { refl, eye, set, backdrop, letters } = kit, cam = camera as THREE.PerspectiveCamera, e = eye.matrixWorld.elements, c = cam.matrixWorld.elements;
    for (let i = 0; i < 4; i++) { const s = i === 0 ? -1 : 1; e[i * 4] = c[i * 4] * s; e[i * 4 + 1] = -c[i * 4 + 1] * s; e[i * 4 + 2] = c[i * 4 + 2] * s; }
    eye.matrixWorldInverse.copy(eye.matrixWorld).invert(); eye.projectionMatrix.copy(cam.projectionMatrix); eye.projectionMatrix.elements[8] *= -1; eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();
    U.uReflM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse);
    const away = [set.mesh, backdrop.mesh, letters.ink, ...kit.lamp.root.children.slice(1)], was = away.map((o) => o.visible); away.forEach((o) => { o.visible = false; });
    U.uMirror.value = 1; const seam = U.uSeam.value.w; U.uSeam.value.w = 0;
    gl.setRenderTarget(refl); gl.setClearColor(0x000000, 0); gl.clear(); gl.render(scene, eye); gl.setRenderTarget(null);
    U.uMirror.value = 0; U.uSeam.value.w = seam; away.forEach((o, i) => { o.visible = was[i]; });
  };
  const paint = (w: World, u: number, portrait: boolean, box: [number, number, number, number], dy = 0, again = false) => {
    if (!again) { const L = dress(w, u, portrait); gl.shadowMap.needsUpdate = !L.ink; if (L.set.refl > 0 && slow.current.level < 2) mirror(); else U.uReflK.value = 0; }
    const [x, y, W, H] = box; if (W <= 0 || H <= 0) return;
    gl.setScissorTest(true); gl.setScissor(x, y, W, H); gl.setViewport(0, dy, size.width, size.height); gl.render(scene, camera);
  };

  useFrame((_, rawDt) => {
    if (!profiles.current || !weld.current || !boards.current) return;
    const dt = Math.min(rawDt, 0.1), u = scroll.u, W = size.width, H = size.height, portrait = W / H < 0.85, l = live.current, moved = Math.abs(u - l.u);
    U.uPx.value = viewport.dpr; U.uTime.value += dt; U.uLine.value = portrait ? 0.95 : 1.15;

    /* енергия: расте със скрола и угасва за около секунда */
    l.hot = Math.min(1, l.hot * Math.exp(-dt * 1.5) + moved * 5); l.u = u; l.flash *= Math.exp(-dt * 9);
    let busy = l.hot > 0.03;
    /* скоростта разлюлява лампата само веднъж, иначе тя никога не би спряла */
    const push = scroll.v; scroll.v = 0;
    aim(u, dt, moved, portrait);
    boards.current.update(u); weld.current.update(u); profiles.current.update(u);
    const heat = profiles.current.heat, view = viewAt(u), dark = view.kind !== "none" && !(view.kind === "one" && view.a(u).ink);

    /* заварките: светят, докато скролът върви, и изстиват, щом спре */
    kit.halos.begin();
    if (l.wave >= 0) { l.wave += dt * 1.25; busy = true; if (l.wave > 2.2) l.wave = -1; }
    for (let i = 0; i < COUNT; i++) {
      let to = heat[i] * (0.24 + 0.76 * Math.min(1, l.hot * 1.8));
      if (l.wave >= 0 && u > START.sign) { const [x] = profiles.current.end(i, 0); to = Math.max(to, Math.exp(-((l.wave - 0.3 - Math.abs(x) * 0.62) ** 2) * 14)); }
      l.heat[i] = to > l.heat[i] ? to : Math.max(to, l.heat[i] * Math.exp(-dt * 1.7)); if (l.heat[i] - to > 0.01) busy = true;
      if (dark && heat[i] > 0.55 && l.was[i] < 0.3 && l.hot > 0.05) {
        for (const side of [0, 1]) { const [x, y, z] = profiles.current.end(i, side); const n = light ? 4 : 9; for (let k = 0; k < n; k++) kit.sparks.emit(x, y, z, 0, 0.55, 0, 2.4, 0.95); }
        const [x, y, z] = profiles.current.end(i, 1); l.at.set(x, y, z); l.flash = 1;
      }
      l.was[i] = heat[i]; heat[i] = l.heat[i];
      if (l.heat[i] > 0.4) for (const side of [0, 1]) { const [x, y, z] = profiles.current.end(i, side); kit.halos.add(x, y, z, (l.heat[i] - 0.4) * 1.1); }
    }
    /* близкият план: дъгата върви по ъгъла */
    const tip = weld.current.tip;
    if (tip) {
      const on = 0.35 + 0.65 * Math.min(1, l.hot * 2); l.at.copy(tip).add(v3.set(0.03, 0.02, 0.06)); l.flash = Math.max(l.flash, on * (0.75 + 0.25 * Math.random())); kit.halos.add(tip.x, tip.y, tip.z + 0.01, 0.2 * on);
      l.due += dt * l.hot * (light ? 90 : 200); for (; l.due > 1; l.due--) kit.sparks.emit(tip.x, tip.y, tip.z + 0.01, 0.1, 0.35, 0.5, 1.5, 0.9, 0.7);
    }
    kit.halos.end(); kit.halos.mesh.userData.on = kit.halos.mesh.visible;
    profiles.current.push(); kit.arc.position.copy(l.at);
    if (pointer.current.on) { const p = pointer.current; v3.set(p.x * 2, -p.y * 2, 0.5).unproject(camera).sub(camera.position).normalize(); const d = camera.position.length() * 0.72; kit.hand.position.copy(camera.position).addScaledVector(v3, d); kit.hand.position.y = Math.max(0.25, kit.hand.position.y); }
    kit.sparks.update(dt); kit.sparks.uniforms.uRes.value.set(W / 2, H / 2); if (kit.sparks.live) busy = true;
    if (u > START.table && u < START.fence + 1 && kit.lamp.update(dt, THREE.MathUtils.clamp(push * 0.006, -0.08, 0.08), smooth(START.table + 0.78, START.table + 1.05, u))) busy = true;

    /* хартията идва от светлината на дъгата */
    U.uMist.value = 1 - smooth(0.05, 0.75, u); U.uPaper.value.copy(FLASH).lerp(PAPER, smooth(0.15, 1.15, u)).convertLinearToSRGB(); kit.backdrop.uniforms.uGrid.value = smooth(0.7, 1.3, u);
    U.uPen.value.set("#16202a").convertLinearToSRGB();

    /* --- световете, всеки в своята част от екрана --- */
    const dpr = viewport.dpr, k = light ? 0.26 : 0.34, rw = Math.max(4, Math.round(W * dpr * k)), rh = Math.max(4, Math.round(H * dpr * k)); if (kit.refl.width !== rw || kit.refl.height !== rh) kit.refl.setSize(rw, rh);
    gl.autoClear = false; gl.shadowMap.autoUpdate = false; gl.setScissorTest(false); gl.setViewport(0, 0, W, H); gl.setClearColor(0x000000, 0); gl.clear();
    U.uSeam.value.w = 0; let cutX = -1;
    if (view.kind === "one") paint(view.a, u, portrait, [0, 0, W, H]);
    else if (view.kind === "split") {
      const at = view.dir === "up" ? view.t * H : view.t * W, glow = 0.45 + 0.55 * l.hot;
      if (view.dir === "right") { cutX = at; paint(view.a, u, portrait, [at, 0, W - at, H]); U.uSeam.value.set(0, at * dpr, -1, glow); paint(view.b, u, portrait, [0, 0, at, H]); }
      else if (view.dir === "left") { paint(view.a, u, portrait, [0, 0, W - at, H]); U.uSeam.value.set(0, (W - at) * dpr, 1, glow * 0.8); paint(view.b, u, portrait, [W - at, 0, at, H]); }
      else { paint(view.a, u, portrait, [0, at, W, H - at]); U.uSeam.value.set(1, at * dpr, -1, glow); paint(view.b, u, portrait, [0, 0, W, at]); }
      U.uSeam.value.w = 0;
    } else if (view.kind === "halves") {
      const d = view.open * H / 2; paint(view.a, u, portrait, [0, H / 2 + d, W, H / 2 - d], d); paint(view.a, u, portrait, [0, 0, W, H / 2 - d], -d, true);
    }
    gl.setScissorTest(false); gl.setViewport(0, 0, W, H);

    /* --- шевът върху екрана --- */
    const { edges, chips, flat, over, veil } = kit, [e0, e1] = edges; e0.mesh.visible = e1.mesh.visible = false;
    const fire = (x: number, y: number, dx: number, dy: number, power: number, spread: number, rate: number) => { l.due += dt * l.hot * rate; for (; l.due > 1; l.due--) chips.emit(x, H - y, 0, dx, dy, 0, power, spread); };
    for (const e of edges) { e.uniforms.uTime.value = U.uTime.value; e.uniforms.uHot.value = l.hot; e.uniforms.uK.value = portrait ? 0.8 : 1; e.uniforms.uFade.value = 1; e.uniforms.uLight.value = 0; }
    if (view.kind === "split") {
      const len = view.dir === "up" ? W : H, s = len * (0.5 - 0.46 * Math.cos(view.t * Math.PI * 3)), pos = view.dir === "right" ? view.t * W : view.dir === "left" ? (1 - view.t) * W : (1 - view.t) * H;
      e0.uniforms.uTip.value = s; e0.uniforms.uLight.value = 0.6; e0.place("wipe", view.dir !== "up", pos, W, H);
      if (view.dir === "up") fire(s, pos, 0, 0.7, 520, 0.9, light ? 90 : 210); else fire(pos, s, 0, 0.5, 520, 0.95, light ? 90 : 210);
      chips.uniforms.uDark.value = 0.75;
    } else if (u > CUT.cut[0] && u < CUT.open[0]) {
      const x = span(CUT.cut, u) * (W + 40); e0.uniforms.uTip.value = x; e0.uniforms.uLight.value = 0.8; e0.place("cut", false, H / 2, W, H); fire(x, H / 2, -0.95, 0.55, 980, 0.34, light ? 160 : 380); chips.uniforms.uDark.value = 1;
    } else if (view.kind === "halves") {
      const d = view.open * H / 2; e0.uniforms.uSide.value = 1; e0.uniforms.uLight.value = e1.uniforms.uLight.value = 0.2; e1.uniforms.uSide.value = -1; e0.uniforms.uTip.value = e1.uniforms.uTip.value = W;
      e0.uniforms.uFade.value = e1.uniforms.uFade.value = 1 - smooth(0.6, 1, view.open); e0.place("edge", false, H / 2 - d, W, H); e1.place("edge", false, H / 2 + d, W, H);
    } else if (u >= CUT.weld[0] && u < CUT.weld[1]) {
      const x = span(CUT.weld, u) * (W + 30); e0.uniforms.uTip.value = x; e0.uniforms.uLight.value = 0.8; e0.place("weld", false, H / 2, W, H); fire(x, H / 2, 0, 0.7, 560, 0.95, light ? 90 : 220); chips.uniforms.uDark.value = 1;
    } else if (u >= CUT.grind[0] && u < CUT.grind[1] + 0.12) {
      const x = span(CUT.grind, u) * (W + 700); e0.uniforms.uTip.value = x; e0.uniforms.uLight.value = 0.8; e0.place("grind", false, H / 2, W, H); if (x < W) fire(x, H / 2, 0.95, 0.4, 900, 0.3, light ? 150 : 360); chips.uniforms.uDark.value = 1;
    }
    chips.update(dt); chips.uniforms.uRes.value.set(W / 2, H / 2); if (chips.live) busy = true;
    const white = scroll.late ? 0 : whiteAt(u); (veil.material as THREE.MeshBasicMaterial).opacity = white; veil.visible = white > 0; veil.scale.set(W, H, 1); veil.position.set(W / 2, H / 2, -1);
    if (e0.mesh.visible || e1.mesh.visible || chips.live || veil.visible) { flat.right = W; flat.top = H; flat.updateProjectionMatrix(); gl.render(over, flat); }

    /* размерните линии са част от чертежа и изчезват зад шева */
    if (svg.current) { drawDimensions(svg.current, camera, W, H, u); svg.current.style.clipPath = cutX > 0 ? `inset(0 0 0 ${cutX.toFixed(1)}px)` : u >= SEAMS.bed[1] ? "inset(0 0 0 100%)" : ""; }
    gl.domElement.style.opacity = String(1 - smooth(0.93, 1, photoAt(u)));
    if (busy) invalidate();

    /* ако устройството не смогва: първо по-ниска резолюция, после без отражения */
    const s = slow.current;
    if (s.level < 2 && rawDt < 0.12 && u > 0.05) {
      s.n++; s.sum += rawDt;
      if (s.n === 45) { if (s.sum / s.n > (light ? 1 / 32 : 1 / 48)) { s.level++; if (s.level === 1) setDpr(1); } s.n = 0; s.sum = 0; }
    }
  }, 1);

  /*
   * Подготовка на заден план, на малки порции. Първо само чертежът на леглото и сцената тръгва;
   * останалото се довършва, докато посетителят гледа първия екран, за да няма запъване при преходите.
   */
  useEffect(() => {
    let on = true, started = false;
    const go = () => { if (on && !started) { started = true; setFrameloop("demand"); invalidate(); document.documentElement.dataset.ready = ""; } }, rest = () => new Promise<void>((r) => { setTimeout(r, 0); });
    gl.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
    const late = setTimeout(go, 8000), done = new Set<unknown>(), parallel = gl.extensions.has("KHR_parallel_shader_compile");
    /* компилира предмета за екрана и за отражението; където браузърът не го прави успоредно, всяка програма се довършва поотделно */
    const compile = async (o: THREE.Object3D, eye: THREE.Camera, root: THREE.Scene, mirrored: boolean) => {
      const jobs = [gl.compileAsync(o, eye, root)];
      if (mirrored) { gl.setRenderTarget(kit.refl); jobs.push(gl.compileAsync(o, eye, root)); gl.setRenderTarget(null); }
      await Promise.all(jobs); await rest();
      if (!parallel) for (const p of [...(gl.info.programs ?? [])]) if (on && !done.has(p)) { done.add(p); p.getUniforms(); await rest(); }
    };
    (async () => {
      scene.environment = kit.studios.dark;
      const steel = scene.children.filter((o) => (o as THREE.InstancedMesh).isInstancedMesh), { backdrop, letters, set, halos, sparks, lamp, door } = kit;
      for (const o of [backdrop.mesh, letters.group, steel[0]]) { if (!on) return; await compile(o, camera, scene, false); }
      go();
      /* вторият етап */
      const later: THREE.Object3D[] = [set.mesh, letters.group, ...steel, halos.mesh, sparks.mesh, lamp.root, door];
      for (const o of kit.over.children) { if (!on) return; await compile(o, kit.flat, kit.over, false); }
      for (const o of later) { if (!on) return; await compile(o, camera, scene, o !== set.mesh); }
      await letters.more(rest); if (!on) return;
      kit.studios.sky = skyStudio(gl); await rest();
      /* един невидим кадър в отражението, предмет по предмет, качва буквите и сянката на видеокартата */
      for (const o of later.slice(1)) {
        if (!on) return;
        const was = new Map<THREE.Object3D, boolean>(); scene.children.forEach((c) => { if (!(c instanceof THREE.Light)) { was.set(c, c.visible); c.visible = c === o; } }); o.traverse((c) => { if (!was.has(c)) { was.set(c, c.visible); c.visible = true; } });
        gl.shadowMap.autoUpdate = false; gl.shadowMap.needsUpdate = true; gl.setRenderTarget(kit.refl); gl.render(scene, camera); gl.setRenderTarget(null);
        was.forEach((v, c) => { c.visible = v; }); await rest();
      }
    })().catch(() => undefined).finally(go);
    return () => { on = false; clearTimeout(late); };
  }, [gl, scene, camera, kit, setFrameloop, invalidate]);

  return (
    <>
      {[kit.backdrop.mesh, kit.set.mesh, kit.letters.group, kit.lamp.root, kit.halos.mesh, kit.sparks.mesh, kit.door, kit.key, kit.key.target, kit.hemi, kit.arc, kit.hand].map((o) => <primitive key={o.uuid} object={o} />)}
      <Profiles ref={profiles} />
      <WeldBead ref={weld} />
      <Boards ref={boards} />
    </>
  );
}


/** Телефоните отнемат видеопаметта на страници във фонов режим. Сцената се пуска наново, а при повторен отказ минаваме на статична версия. */
function ContextGuard({ onLost }: { onLost: () => void }) {
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    const el = gl.domElement;
    let t: ReturnType<typeof setTimeout> | undefined;
    const retry = () => { if (!document.hidden) { document.removeEventListener("visibilitychange", retry); t = setTimeout(onLost, 250); } };
    const lost = () => { document.addEventListener("visibilitychange", retry); retry(); };
    el.addEventListener("webglcontextlost", lost);
    return () => { clearTimeout(t); el.removeEventListener("webglcontextlost", lost); document.removeEventListener("visibilitychange", retry); };
  }, [gl, onLost]);
  return null;
}

export default function Experience({ onReady }: { onReady?: () => void }) {
  const svg = useRef<SVGSVGElement>(null);
  const [run, setRun] = useState(0);
  const lost = useCallback(() => (run < 2 ? setRun(run + 1) : fallBackToStatic()), [run]);
  const light = useMemo(() => window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 820, []);
  return (
    <div className="stage stage-canvas">
      <Canvas
        key={run}
        frameloop="never"
        shadows={{ type: THREE.PCFShadowMap }}
        dpr={[1, light ? 1.5 : 2]}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance", toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 1 }}
        camera={{ fov: 40, near: 0.05, far: 90 }}
        onCreated={() => onReady?.()}
      >
        <ContextGuard onLost={lost} />
        <Suspense fallback={null}><Boot svg={svg} light={light} /></Suspense>
      </Canvas>
      <svg ref={svg} className="dims" style={{ opacity: 0 }}>
        {Array.from({ length: DIM_COUNT }, (_, i) => (<g key={i}><path /><text dy="0.34em" /></g>))}
      </svg>
    </div>
  );
}
