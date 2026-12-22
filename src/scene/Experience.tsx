"use client";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import { Profiles, type ProfilesHandle } from "./Profiles";
import { WeldBead, type WeldHandle } from "./WeldBead";
import { Boards, type BoardsHandle } from "./Boards";
import { CAMERA, CAMERA_PORTRAIT, cameraAt, setAspect } from "./timeline";
import { BED, BUILD, darkAt, paintAt, photoAt, spinLimit, START } from "./timing";
import { loadSteel, steelMaps } from "./textures";
import { DIM_COUNT, drawDimensions } from "./dimensions";
import { cfg, COLORS } from "./bed-config";
import { asset } from "@/lib/site";
import { fallBackToStatic, onScroll, scroll, smooth } from "@/lib/scroll";

/** Топлото бяло от последния кадър на H1 → студената светла стомана на секцията */
const FLASH = new THREE.Color("#fffaf0"), STEEL_BG = new THREE.Color("#e6e9eb"), NIGHT = new THREE.Color("#0b0d0f");

function Director({ stage, svg, light }: { stage: React.RefObject<HTMLDivElement | null>; svg: React.RefObject<SVGSVGElement | null>; light: boolean }) {
  const { camera, size, scene, gl, invalidate, setDpr, setFrameloop } = useThree();
  const profiles = useRef<ProfilesHandle>(null), weld = useRef<WeldHandle>(null), boards = useRef<BoardsHandle>(null), sun = useRef<THREE.DirectionalLight>(null);
  const floor = useRef<THREE.ShadowMaterial>(null);
  const bg = useMemo(() => new THREE.Color(), []), pointer = useRef({ x: 0, y: 0, tx: 0, ty: 0 }), slow = useRef({ n: 0, sum: 0, done: false });

  /* рисува се само при скрол, плюс един последен кадър, щом той спре */
  useEffect(() => {
    let t: ReturnType<typeof setTimeout> | undefined;
    const off = onScroll(() => { if (!scroll.stage) return; invalidate(); clearTimeout(t); t = setTimeout(() => invalidate(2), 140); });
    return () => { off(); clearTimeout(t); };
  }, [invalidate]);
  useEffect(() => loadSteel(invalidate, light), [invalidate, light]);
  useEffect(() => {
    if (light) return;
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      pointer.current.tx = e.clientX / window.innerWidth - 0.5;
      pointer.current.ty = e.clientY / window.innerHeight - 0.5;
      if (scroll.stage) invalidate();
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, [invalidate, light]);

  /* въртене: хоризонтално плъзгане по сцената; при скрол моделът се връща към сценария */
  const spin = useRef({ yaw: 0, pitch: 0, ty: 0, tp: 0, held: false });
  useEffect(() => {
    const root = document.documentElement, s = spin.current;
    let from: { x: number; y: number; ty: number; tp: number; id: number } | null = null;
    const down = (e: PointerEvent) => {
      if (e.button || !scroll.stage || spinLimit(scroll.u) < 0.2 || (e.target as Element).closest("a,button,input,label,select,textarea,.config-panel,.top,.seam,.pause,.flow,.contact")) return;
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
  const lastU = useRef(0);

  useFrame((_, dt) => {
    const u = scroll.u, cam = camera as THREE.PerspectiveCamera, aspect = size.width / size.height, portrait = aspect < 0.85;
    setAspect(aspect);
    const k = cameraAt(u, portrait ? CAMERA_PORTRAIT : CAMERA);

    /* лек паралакс с мишката */
    const p = pointer.current, f = 1 - Math.exp(-dt * 5);
    p.x += (p.tx - p.x) * f; p.y += (p.ty - p.y) * f;
    if (Math.abs(p.tx - p.x) + Math.abs(p.ty - p.y) > 0.002) invalidate();
    const reach = Math.hypot(k.pos[0] - k.look[0], k.pos[2] - k.look[2]) * 0.05;

    const s0 = spin.current, max = spinLimit(u), moved = Math.abs(u - lastU.current); lastU.current = u;
    if (!s0.held && moved > 0) { const back = Math.exp(-moved * 5); s0.ty *= back; s0.tp *= back; }
    s0.ty = THREE.MathUtils.clamp(s0.ty, -max, max);
    const e = 1 - Math.exp(-dt * 11); s0.yaw += (s0.ty - s0.yaw) * e; s0.pitch += (s0.tp - s0.pitch) * e;
    if (Math.abs(s0.ty - s0.yaw) + Math.abs(s0.tp - s0.pitch) > 0.0015) invalidate(); else { s0.yaw = s0.ty; s0.pitch = s0.tp; }
    /* камерата обикаля около изделието */
    const ox = k.pos[0] - k.look[0], oy = k.pos[1] - k.look[1], oz = k.pos[2] - k.look[2], cs = Math.cos(s0.yaw), sn = Math.sin(s0.yaw), far0 = Math.hypot(ox, oz), el = THREE.MathUtils.clamp(Math.atan2(oy, far0) + s0.pitch, 0.04, 1.1), R0 = Math.hypot(ox, oy, oz), flat = R0 * Math.cos(el) / far0;
    const [px, py, pz] = s0.yaw || s0.pitch ? [k.look[0] + (ox * cs + oz * sn) * flat, k.look[1] + R0 * Math.sin(el), k.look[2] + (oz * cs - ox * sn) * flat] : k.pos;
    cam.position.set(px + p.x * reach, py - p.y * reach * 0.6, pz);
    /* при по-тесен прозорец ъгълът се отваря, за да не се реже изделието */
    const fit = portrait ? 1 : Math.max(1, 1.55 / aspect);
    cam.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(k.fov / 2)) * fit));
    /* завъртян телефон: панелът на конфигуратора е по-широк, леглото се отдръпва от него */
    if (!portrait && size.height < 500) { const c = smooth(START.config, START.config + 0.3, u) * (1 - smooth(START.table, START.table + 0.4, u)); k.shift[0] += 0.045 * c; cam.fov *= 1 + 0.17 * c; }
    cam.setViewOffset(size.width, size.height, -k.shift[0] * size.width, -k.shift[1] * size.height, size.width, size.height);
    cam.lookAt(k.look[0], k.look[1], k.look[2]);
    cam.updateMatrixWorld();

    /* светлината се отдръпва: профилите излизат от нея като от мъгла */
    const t = smooth(0.1, 0.95, u), fog = scene.fog as THREE.Fog;
    const dark = darkAt(u), wide = smooth(START.structure - 0.4, START.structure + 0.3, u);
    bg.copy(FLASH).lerp(STEEL_BG, t).lerp(NIGHT, dark);
    fog.color.copy(bg);
    steelMaps.uRaw.value = 1 - smooth(0.7, BED.assembled + 0.1, u);
    /* цветът от конфигуратора */
    const [c0, c1] = [cfg.prev, cfg.color].map((id) => COLORS.find((c) => c.id === id)!), q = cfg.tint, on = paintAt(u);
    const pa = c0.paint ?? c1.paint, pb = c1.paint ?? c0.paint;
    if (pa && pb) steelMaps.uPaint.value.set(pa[0] + (pb[0] - pa[0]) * q, pa[1] + (pb[1] - pa[1]) * q, pa[2] + (pb[2] - pa[2]) * q);
    steelMaps.uPaintK.value.set(on * ((c0.paint ? 1 - q : 0) + (c1.paint ? q : 0)), c0.rough + (c1.rough - c0.rough) * q);
    const open = smooth(-0.3, 0.45, u + (scroll.hero - 1) * 2.5);
    const dist = Math.hypot(k.pos[0] - k.look[0], k.pos[2] - k.look[2]);
    fog.near = 0.2 + open * Math.max(11, dist * 1.25); fog.far = 1.4 + open * Math.max(32, dist * 3.4);
    /* финал: рамките потъват в тъмното, за да се чете формата пред тях */
    const deep = smooth(START.portal + 0.35, START.portal + 1.05, u);
    fog.near += (2.9 - fog.near) * deep; fog.far += (6.4 - fog.far) * deep;
    if (stage.current) { stage.current.style.backgroundColor = `#${bg.getHexString()}`; stage.current.style.setProperty("--glow", dark.toFixed(3)); stage.current.style.setProperty("--room", smooth(START.portal + 0.15, START.portal + 0.95, u).toFixed(3)); if (u > START.stairs) stage.current.dataset.room = "1"; }
    /* когато снимката е на място, моделът под нея изчезва */
    gl.domElement.style.opacity = String(1 - smooth(0.93, 1, photoAt(u)));
    if (floor.current) floor.current.opacity = 0.26 + dark * 0.5;
    if (sun.current) {
      const l = sun.current, day = smooth(START.structure + BUILD.structure[0] + 0.8, START.structure + 2.6, u) * (1 - smooth(START.stairs, START.stairs + 0.5, u));
      l.intensity = 1.2 + 1.5 * t;
      /* над навеса слънцето минава отдясно наляво и сянката пълзи по пода */
      l.position.set(2.6 + wide * 1.4 - day * 7, 6 + wide * 1.4, 2.2 + wide * 0.8);
      const c = l.shadow.camera, half = 2.6 + wide * 2.6;
      if (Math.abs(c.right - half) > 0.01) { c.left = -half; c.right = half; c.top = half; c.bottom = -half; c.updateProjectionMatrix(); }
    }

    profiles.current?.update(u);
    weld.current?.update(u);
    boards.current?.update(u);
    if (svg.current) drawDimensions(svg.current, cam, size.width, size.height, u);

    /* ако устройството не смогва, сваляме резолюцията веднъж, без да спираме движението */
    const s = slow.current;
    if (!s.done && dt < 0.12 && u > 0.05) {
      s.n++; s.sum += dt;
      if (s.n === 45) { if (s.sum / s.n > (light ? 1 / 32 : 1 / 48)) { setDpr(1); s.done = true; } s.n = 0; s.sum = 0; }
    }
  }, -1);

  /* материалите се подготвят на заден план; рисуването започва, когато са готови, и не спира скрола */
  useEffect(() => {
    let live = true;
    const go = () => { if (live) { live = false; setFrameloop("demand"); invalidate(); } };
    gl.setClearColor(0x000000, 0);
    gl.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
    const late = setTimeout(go, 4000);
    if (gl.extensions.has("KHR_parallel_shader_compile")) gl.compileAsync(scene, camera).then(go, go); else go();
    return () => { live = false; clearTimeout(late); };
  }, [gl, scene, camera, setFrameloop, invalidate]);

  return (
    <>
      <fog attach="fog" args={["#fffaf0", 0.2, 1.4]} />
      <directionalLight ref={sun} position={[2.6, 6, 2.2]} castShadow shadow-mapSize={light ? 1024 : 2048} shadow-bias={-0.0005} shadow-normalBias={0.015} shadow-radius={light ? 3 : 5}>
        <orthographicCamera attach="shadow-camera" args={[-2.6, 2.6, 2.6, -2.6, 0.5, 18]} />
      </directionalLight>
      <Profiles ref={profiles} />
      <WeldBead ref={weld} />
      <Boards ref={boards} />
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[14, 14]} />
        <shadowMaterial ref={floor} color="#1b2228" opacity={0.26} />
      </mesh>
      {!light && <SoftContact />}
      {/* студио: едно голямо горно осветление и две тесни ивици, за да се чете ръбът на профила */}
      <Environment resolution={light ? 128 : 256} frames={1}>
        <color attach="background" args={["#8f98a0"]} />
        <Lightformer form="rect" intensity={3.2} color="#ffffff" position={[0, 5, 0]} rotation-x={Math.PI / 2} scale={[7, 3, 1]} />
        <Lightformer form="rect" intensity={5} color="#eaf2ff" position={[-5, 1.6, 1.5]} rotation-y={Math.PI / 2} scale={[0.9, 4, 1]} />
        <Lightformer form="rect" intensity={3.4} color="#ffffff" position={[5, 1.8, 2.5]} rotation-y={-Math.PI / 2} scale={[2.2, 3.4, 1]} />
        <Lightformer form="rect" intensity={1.8} color="#dfe8f2" position={[0, 1.4, 6]} rotation-y={Math.PI} scale={[6, 1.2, 1]} />
        <Lightformer form="rect" intensity={0.6} color="#3a4147" position={[0, -3, 0]} rotation-x={-Math.PI / 2} scale={[12, 12, 1]} />
      </Environment>
    </>
  );
}

/** Меки сенки при допира с пода, само на компютър и само за малките изделия. Отделен компонент, за да не се пресмята осветлението при смяната. */
function SoftContact() {
  const [near, setNear] = useState(true);
  useEffect(() => onScroll(() => setNear(scroll.u < START.pause + 1)), []);
  return near ? <ContactShadows position={[0, 0.002, 0]} scale={4.6} far={0.55} blur={1.6} opacity={0.5} resolution={384} color="#1b2228" /> : null;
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
  const stage = useRef<HTMLDivElement>(null), svg = useRef<SVGSVGElement>(null);
  const [run, setRun] = useState(0);
  const lost = useCallback(() => (run < 2 ? setRun(run + 1) : fallBackToStatic()), [run]);
  const light = useMemo(() => window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 820, []);
  return (
    <>
      <div ref={stage} className="stage stage-bg" style={{ "--room-l": `url("${asset("/media/h4/rabotilnica.webp")}")`, "--room-s": `url("${asset("/media/h4/rabotilnica-s.webp")}")` } as React.CSSProperties} />
      <div className="stage stage-canvas">
        <Canvas
          key={run}
          frameloop="never"
          shadows={{ type: THREE.PCFShadowMap }}
          dpr={[1, light ? 1.5 : 2]}
          gl={{ antialias: true, alpha: true, powerPreference: "high-performance", toneMappingExposure: 1.02 }}
          camera={{ fov: 40, near: 0.05, far: 60 }}
          onCreated={() => onReady?.()}
        >
          <ContextGuard onLost={lost} />
          <Suspense fallback={null}><Director stage={stage} svg={svg} light={light} /></Suspense>
        </Canvas>
        <svg ref={svg} className="dims" style={{ opacity: 0 }}>
          {Array.from({ length: DIM_COUNT }, (_, i) => (<g key={i}><path /><text dy="0.34em" /></g>))}
        </svg>
      </div>
    </>
  );
}
