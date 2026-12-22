/** Кадърът от сценария за даден екран: място, обектив и изместване */
import * as THREE from "three";
import type { V3 } from "./layouts";
import { CAMERA, CAMERA_PORTRAIT, cameraAt } from "./timeline";

/** Поставя камерата и връща точката, която тя гледа */
export function frameAt(cam: THREE.PerspectiveCamera, u: number, W: number, H: number, portrait: boolean, move?: (pos: V3, look: V3, fov: number) => V3): V3 {
  const k = cameraAt(u, portrait ? CAMERA_PORTRAIT : CAMERA), aspect = W / H;
  cam.position.set(...(move ? move(k.pos, k.look, k.fov) : k.pos));
  /* при по-тесен прозорец ъгълът се отваря, за да не се реже изделието */
  const fit = portrait ? Math.max(1, 0.462 / aspect) : Math.max(1, 1.55 / aspect);
  cam.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(k.fov / 2)) * fit)); cam.aspect = aspect;
  /* на нисък телефон текстът заема по-голяма част от екрана: изделието се вдига */
  const lift = portrait ? Math.min(Math.max((770 - H) / H, 0) * 0.42, 0.09) : 0;
  cam.setViewOffset(W, H, -k.shift[0] * W, (lift - k.shift[1]) * H, W, H); cam.lookAt(...k.look); cam.updateMatrixWorld();
  return k.look;
}
