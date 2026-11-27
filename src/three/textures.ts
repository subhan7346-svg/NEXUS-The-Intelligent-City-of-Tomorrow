import * as THREE from 'three';

export interface ProceduralTextureSet {
  facadeMap: THREE.CanvasTexture;
  facadeEmissiveMap: THREE.CanvasTexture;
  roadMap: THREE.CanvasTexture;
  groundMap: THREE.CanvasTexture;
  solarMap: THREE.CanvasTexture;
  helipadMap: THREE.CanvasTexture;
  dispose: () => void;
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  isColor: boolean,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  // 1. Building Glass Facade Albedo + Emissive
  const fCanvas = document.createElement('canvas');
  fCanvas.width = 256;
  fCanvas.height = 512;
  const fCtx = fCanvas.getContext('2d')!;

  const eCanvas = document.createElement('canvas');
  eCanvas.width = 256;
  eCanvas.height = 512;
  const eCtx = eCanvas.getContext('2d')!;

  fCtx.fillStyle = '#0f1b2e';
  fCtx.fillRect(0, 0, 256, 512);
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, 256, 512);

  const cols = 8;
  const rows = 24;
  const cw = 256 / cols;
  const rh = 512 / rows;

  // Deterministic pseudo-random helper
  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c * cw + 3;
      const y = r * rh + 3;
      const w = cw - 6;
      const h = rh - 5;

      const lit = rand();
      fCtx.fillStyle = lit > 0.4 ? '#1e3554' : '#13243b';
      fCtx.fillRect(x, y, w, h);

      if (lit > 0.52) {
        const isCyan = rand() > 0.62;
        eCtx.fillStyle = isCyan ? '#22d3ee' : '#fbbf24';
        eCtx.globalAlpha = 0.35 + rand() * 0.55;
        eCtx.fillRect(x, y, w, h);
        eCtx.globalAlpha = 1.0;
      }
    }
    // Floor slab divider line
    fCtx.fillStyle = '#09111f';
    fCtx.fillRect(0, r * rh, 256, 2);
  }

  // 2. Road Asphalt Texture
  const rCanvas = document.createElement('canvas');
  rCanvas.width = 256;
  rCanvas.height = 256;
  const rCtx = rCanvas.getContext('2d')!;
  rCtx.fillStyle = '#111827';
  rCtx.fillRect(0, 0, 256, 256);

  // Subtle asphalt grain
  for (let i = 0; i < 650; i++) {
    rCtx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.12)';
    rCtx.fillRect(rand() * 256, rand() * 256, 2, 2);
  }
  // Edge smart-lane cyan trim
  rCtx.fillStyle = '#0ea5e9';
  rCtx.fillRect(8, 0, 4, 256);
  rCtx.fillRect(244, 0, 4, 256);
  // Center dashed divider
  rCtx.fillStyle = '#e2e8f0';
  for (let y = 8; y < 256; y += 36) {
    rCtx.fillRect(126, y, 4, 18);
  }

  // 3. Ground Urban Grid Texture
  const gCanvas = document.createElement('canvas');
  gCanvas.width = 512;
  gCanvas.height = 512;
  const gCtx = gCanvas.getContext('2d')!;
  gCtx.fillStyle = '#070c17';
  gCtx.fillRect(0, 0, 512, 512);
  gCtx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
  gCtx.lineWidth = 1;
  for (let i = 0; i <= 512; i += 32) {
    gCtx.beginPath();
    gCtx.moveTo(i, 0);
    gCtx.lineTo(i, 512);
    gCtx.stroke();
    gCtx.beginPath();
    gCtx.moveTo(0, i);
    gCtx.lineTo(512, i);
    gCtx.stroke();
  }

  // 4. Solar Panel Grid Texture
  const sCanvas = document.createElement('canvas');
  sCanvas.width = 256;
  sCanvas.height = 256;
  const sCtx = sCanvas.getContext('2d')!;
  sCtx.fillStyle = '#0c1f44';
  sCtx.fillRect(0, 0, 256, 256);
  sCtx.strokeStyle = '#38bdf8';
  sCtx.lineWidth = 2;
  for (let i = 0; i <= 256; i += 32) {
    sCtx.beginPath();
    sCtx.moveTo(i, 0);
    sCtx.lineTo(i, 256);
    sCtx.stroke();
    sCtx.beginPath();
    sCtx.moveTo(0, i);
    sCtx.lineTo(256, i);
    sCtx.stroke();
  }

  // 5. Helipad Texture
  const hCanvas = document.createElement('canvas');
  hCanvas.width = 256;
  hCanvas.height = 256;
  const hCtx = hCanvas.getContext('2d')!;
  hCtx.fillStyle = '#1e293b';
  hCtx.fillRect(0, 0, 256, 256);
  hCtx.strokeStyle = '#22d3ee';
  hCtx.lineWidth = 10;
  hCtx.beginPath();
  hCtx.arc(128, 128, 92, 0, Math.PI * 2);
  hCtx.stroke();
  hCtx.fillStyle = '#f8fafc';
  hCtx.fillRect(88, 72, 18, 112);
  hCtx.fillRect(150, 72, 18, 112);
  hCtx.fillRect(88, 118, 80, 18);

  const facadeMap = finalizeTexture(fCanvas, maxAnisotropy, true, 1, 2);
  const facadeEmissiveMap = finalizeTexture(eCanvas, maxAnisotropy, true, 1, 2);
  const roadMap = finalizeTexture(rCanvas, maxAnisotropy, true, 1, 12);
  const groundMap = finalizeTexture(gCanvas, maxAnisotropy, true, 16, 16);
  const solarMap = finalizeTexture(sCanvas, maxAnisotropy, true, 2, 2);
  const helipadMap = finalizeTexture(hCanvas, maxAnisotropy, true, 1, 1);

  return {
    facadeMap,
    facadeEmissiveMap,
    roadMap,
    groundMap,
    solarMap,
    helipadMap,
    dispose: () => {
      facadeMap.dispose();
      facadeEmissiveMap.dispose();
      roadMap.dispose();
      groundMap.dispose();
      solarMap.dispose();
      helipadMap.dispose();
    },
  };
}
