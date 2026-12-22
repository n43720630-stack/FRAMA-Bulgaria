import * as THREE from "three";
import { asset } from "@/lib/site";

/** Равномерно сиво: така изглежда металът, докато текстурата се тегли */
const flat = (v = 128) => {
  const t = new THREE.DataTexture(new Uint8Array([v, v, v, 255]), 1, 1);
  t.needsUpdate = true;
  return t;
};

/** H3 от Higgsfield. R = шлифована стомана, G = валцован метал; heat = цветовете от нагряване. Правят се с scripts/textures.py */
export const steelMaps = { uSteel: { value: flat() as THREE.Texture }, uSteelOn: { value: 0 }, /* 1 = суров профил с окалина, 0 = шлифован */ uRaw: { value: 1 }, /* боя: цвят, гланц и дял 0..1 */ uPaint: { value: new THREE.Vector3(1, 1, 1) }, uPaintK: { value: new THREE.Vector2(0, 0.6) }, /* цветовете около шева; 180 = без цвят */ uHeat: { value: flat(180) as THREE.Texture } };

let started = false;
export function loadSteel(done: () => void, light: boolean) {
  if (started) return;
  started = true;
  new THREE.TextureLoader().load(asset(`/media/tex/steel${light ? "-s" : ""}.webp`), (t) => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = light ? 2 : 8;
    steelMaps.uSteel.value = t;
    steelMaps.uSteelOn.value = 1;
    done();
  }, undefined, () => { started = false; });
  new THREE.TextureLoader().load(asset("/media/tex/heat.webp"), (t) => {
    t.wrapT = THREE.RepeatWrapping;
    steelMaps.uHeat.value = t;
    done();
  });
}
