import * as THREE from 'three';
import { random } from 'remotion';

// A tiling, near-white paper grain with faint fibres. Multiplied into every
// toon-shaded shape so all layers read as cut paper. Deterministic (seeded),
// so every render is identical.
const SIZE = 256;

export const paperTexture = (() => {
  const data = new Uint8Array(SIZE * SIZE * 4);
  for (let i = 0; i < SIZE * SIZE; i++) {
    const v = 232 + Math.floor(random(`grain-${i}`) * 23); // 232–255
    data[i * 4] = v;
    data[i * 4 + 1] = v;
    data[i * 4 + 2] = v;
    data[i * 4 + 3] = 255;
  }
  // fibres: short darker streaks
  for (let f = 0; f < 140; f++) {
    let x = Math.floor(random(`fx-${f}`) * SIZE);
    let y = Math.floor(random(`fy-${f}`) * SIZE);
    const ang = random(`fa-${f}`) * Math.PI * 2;
    const len = 6 + Math.floor(random(`fl-${f}`) * 18);
    for (let s = 0; s < len; s++) {
      x = (x + Math.round(Math.cos(ang)) + SIZE) % SIZE;
      y = (y + Math.round(Math.sin(ang)) + SIZE) % SIZE;
      const i = (y * SIZE + x) * 4;
      data[i] = data[i + 1] = data[i + 2] = Math.max(200, data[i] - 22);
    }
  }
  const tex = new THREE.DataTexture(data, SIZE, SIZE, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(0.6, 0.6);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
})();
