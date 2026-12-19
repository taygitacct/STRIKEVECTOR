import * as THREE from 'three';

export interface ProceduralPbrSet {
  map?: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  emissiveMap?: THREE.CanvasTexture;
}

function makeSeededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

function configureTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  repeatX = 1,
  repeatY = 1,
  anisotropy = 4,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a simple tangent-space normal map from a grayscale height buffer
 * stored in the red channel of `heightCanvas`.
 */
function heightToNormalCanvas(heightCanvas: HTMLCanvasElement, strength = 1.6): HTMLCanvasElement {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const srcCtx = heightCanvas.getContext('2d');
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const outCtx = out.getContext('2d');
  if (!srcCtx || !outCtx) return out;

  const src = srcCtx.getImageData(0, 0, w, h).data;
  const dst = outCtx.createImageData(w, h);
  const d = dst.data;

  const sample = (x: number, y: number) => {
    const cx = (x + w) % w;
    const cy = (y + h) % h;
    return src[(cy * w + cx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (sample(x + 1, y) - sample(x - 1, y)) * strength;
      const dy = (sample(x, y + 1) - sample(x, y - 1)) * strength;
      const dz = 1;
      const invLen = 1 / Math.hypot(dx, dy, dz);
      const idx = (y * w + x) * 4;
      d[idx] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
      d[idx + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255);
      d[idx + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
      d[idx + 3] = 255;
    }
  }
  outCtx.putImageData(dst, 0, 0);
  return out;
}

/**
 * Forged brushed obsidian / steel armor texture set with anisotropic streaks,
 * subtle micro-pitting, and optional glowing seam veins.
 */
export function createBrushedArmorTextures(
  size = 256,
  options: {
    baseHex?: string;
    streakAlpha?: number;
    repeatX?: number;
    repeatY?: number;
    seed?: number;
    moltenVeins?: boolean;
    veinHex?: string;
  } = {},
): ProceduralPbrSet {
  const rng = makeSeededRng(options.seed ?? 1337);
  const repeatX = options.repeatX ?? 2;
  const repeatY = options.repeatY ?? 3;

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;
  rCtx.fillStyle = '#787878';
  rCtx.fillRect(0, 0, size, size);

  // Anisotropic brushed metal lines
  for (let i = 0; i < size * 2.5; i++) {
    const y = rng() * size;
    const h = 0.8 + rng() * 2.1;
    const bright = rng() > 0.5;
    rCtx.fillStyle = bright
      ? `rgba(215,215,215,${(options.streakAlpha ?? 0.14) * rng()})`
      : `rgba(38,38,38,${(options.streakAlpha ?? 0.16) * rng()})`;
    rCtx.fillRect(0, y, size, h);
  }
  // Micro battle scratches
  rCtx.strokeStyle = 'rgba(235,235,235,0.22)';
  rCtx.lineWidth = 1;
  for (let i = 0; i < 18; i++) {
    const x0 = rng() * size;
    const y0 = rng() * size;
    const len = 14 + rng() * 38;
    const ang = (rng() - 0.5) * 1.1;
    rCtx.beginPath();
    rCtx.moveTo(x0, y0);
    rCtx.lineTo(x0 + Math.cos(ang) * len, y0 + Math.sin(ang) * len);
    rCtx.stroke();
  }

  let mapTex: THREE.CanvasTexture | undefined;
  let emissiveTex: THREE.CanvasTexture | undefined;
  if (options.baseHex) {
    const cCanvas = document.createElement('canvas');
    cCanvas.width = size;
    cCanvas.height = size;
    const cCtx = cCanvas.getContext('2d')!;
    cCtx.fillStyle = options.baseHex;
    cCtx.fillRect(0, 0, size, size);
    // Subtle dark panel seams
    cCtx.strokeStyle = 'rgba(0,0,0,0.26)';
    cCtx.lineWidth = 2;
    cCtx.strokeRect(1, 1, size - 2, size - 2);
    cCtx.beginPath();
    cCtx.moveTo(0, size * 0.5);
    cCtx.lineTo(size, size * 0.5);
    cCtx.stroke();
    // Highlight wear near panel borders
    cCtx.strokeStyle = 'rgba(255,255,255,0.1)';
    cCtx.lineWidth = 1;
    cCtx.strokeRect(4, 4, size - 8, size - 8);
    // Overlay subtle roughness shading for patina
    cCtx.globalAlpha = 0.22;
    cCtx.drawImage(rCanvas, 0, 0);
    cCtx.globalAlpha = 1;
    mapTex = configureTexture(cCanvas, true, repeatX, repeatY);
  }

  if (options.moltenVeins) {
    const eCanvas = document.createElement('canvas');
    eCanvas.width = size;
    eCanvas.height = size;
    const eCtx = eCanvas.getContext('2d')!;
    eCtx.fillStyle = '#000000';
    eCtx.fillRect(0, 0, size, size);
    eCtx.strokeStyle = options.veinHex ?? '#ff7b1c';
    eCtx.lineCap = 'round';
    for (let i = 0; i < 10; i++) {
      let px = rng() * size;
      let py = rng() * size;
      eCtx.lineWidth = 1.2 + rng() * 2.2;
      rCtx.strokeStyle = '#303030';
      rCtx.lineWidth = eCtx.lineWidth + 0.8;
      eCtx.beginPath();
      rCtx.beginPath();
      eCtx.moveTo(px, py);
      rCtx.moveTo(px, py);
      for (let s = 0; s < 5; s++) {
        px += (rng() - 0.5) * 48;
        py += (rng() - 0.5) * 48;
        eCtx.lineTo(px, py);
        rCtx.lineTo(px, py);
      }
      eCtx.stroke();
      rCtx.stroke();
    }
    emissiveTex = configureTexture(eCanvas, true, repeatX, repeatY);
  }

  const normalCanvas = heightToNormalCanvas(rCanvas, 1.5);
  return {
    map: mapTex,
    roughnessMap: configureTexture(rCanvas, false, repeatX, repeatY),
    normalMap: configureTexture(normalCanvas, false, repeatX, repeatY),
    emissiveMap: emissiveTex,
  };
}

/**
 * Stitched ivory glove cloth weave texture set for Master Hand.
 */
export function createGloveWeaveTextures(size = 256): ProceduralPbrSet {
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const cCtx = cCanvas.getContext('2d')!;
  cCtx.fillStyle = '#f2f4fa';
  cCtx.fillRect(0, 0, size, size);

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;
  rCtx.fillStyle = '#727272';
  rCtx.fillRect(0, 0, size, size);

  const step = 8;
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      const parity = ((x + y) / step) % 2 === 0;
      cCtx.fillStyle = parity ? 'rgba(220,226,242,0.45)' : 'rgba(255,255,255,0.42)';
      cCtx.fillRect(x, y, step, step - 1);
      rCtx.fillStyle = parity ? '#868686' : '#646464';
      rCtx.fillRect(x, y, step, step - 1);
    }
  }
  const nCanvas = heightToNormalCanvas(rCanvas, 1.1);
  return {
    map: configureTexture(cCanvas, true, 3, 3),
    roughnessMap: configureTexture(rCanvas, false, 3, 3),
    normalMap: configureTexture(nCanvas, false, 3, 3),
  };
}

/**
 * Liquid caustic ripple normal + roughness maps for Chaos Zero.
 */
export function createCausticRippleTextures(size = 256): ProceduralPbrSet {
  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;
  const img = rCtx.createImageData(size, size);
  const d = img.data;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x / size) * Math.PI * 2;
      const v = (y / size) * Math.PI * 2;
      const w1 = Math.sin(u * 3 + Math.cos(v * 2) * 1.4);
      const w2 = Math.cos(v * 4 - Math.sin(u * 3) * 1.2);
      const w3 = Math.sin((u + v) * 2);
      const h = Math.max(0, Math.min(1, 0.5 + (w1 + w2 + w3) * 0.165));
      const val = Math.round(h * 255);
      const idx = (y * size + x) * 4;
      d[idx] = val;
      d[idx + 1] = val;
      d[idx + 2] = val;
      d[idx + 3] = 255;
    }
  }
  rCtx.putImageData(img, 0, 0);
  const nCanvas = heightToNormalCanvas(rCanvas, 2.2);
  return {
    roughnessMap: configureTexture(rCanvas, false, 2, 2),
    normalMap: configureTexture(nCanvas, false, 2, 2),
  };
}

/**
 * Hexagonal armored turtle-carapace / dragon scale texture set for Bowser.
 */
export function createHexScaleTextures(
  size = 256,
  fillHex = '#14532d',
  ridgeHex = '#4ade80',
): ProceduralPbrSet {
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const cCtx = cCanvas.getContext('2d')!;
  cCtx.fillStyle = fillHex;
  cCtx.fillRect(0, 0, size, size);

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;
  rCtx.fillStyle = '#a0a0a0';
  rCtx.fillRect(0, 0, size, size);

  const radius = 26;
  const dx = radius * 1.5;
  const dy = radius * Math.sqrt(3);

  const drawHex = (ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) => {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const ang = (Math.PI / 3) * i;
      const px = cx + Math.cos(ang) * r;
      const py = cy + Math.sin(ang) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  };

  for (let row = -1; row < size / dy + 2; row++) {
    for (let col = -1; col < size / dx + 2; col++) {
      const cx = col * dx;
      const cy = row * dy + (col % 2 === 0 ? 0 : dy * 0.5);
      drawHex(cCtx, cx, cy, radius - 2.5);
      cCtx.fillStyle = fillHex;
      cCtx.fill();
      cCtx.lineWidth = 3;
      cCtx.strokeStyle = 'rgba(0,0,0,0.45)';
      cCtx.stroke();

      drawHex(cCtx, cx, cy, radius - 6.5);
      cCtx.lineWidth = 1.6;
      cCtx.strokeStyle = ridgeHex;
      cCtx.globalAlpha = 0.28;
      cCtx.stroke();
      cCtx.globalAlpha = 1;

      drawHex(rCtx, cx, cy, radius - 3);
      rCtx.fillStyle = '#525252';
      rCtx.fill();
      rCtx.lineWidth = 4;
      rCtx.strokeStyle = '#d8d8d8';
      rCtx.stroke();
    }
  }
  const nCanvas = heightToNormalCanvas(rCanvas, 2.4);
  return {
    map: configureTexture(cCanvas, true, 1.5, 1.5),
    roughnessMap: configureTexture(rCanvas, false, 1.5, 1.5),
    normalMap: configureTexture(nCanvas, false, 1.5, 1.5),
  };
}

/**
 * Soft radial ground contact shadow plane so grounded 3D bosses sit firmly in the scene.
 */
export function createContactShadowMesh(radius = 1.15, opacity = 0.48): THREE.Mesh {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.08, size / 2, size / 2, size * 0.48);
  grad.addColorStop(0, `rgba(0, 0, 0, ${opacity})`);
  grad.addColorStop(0.55, `rgba(0, 0, 0, ${opacity * 0.45})`);
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.015;
  mesh.renderOrder = 0;
  return mesh;
}

export interface OrbitalParticleHalo {
  points: THREE.Points;
  update: (dt: number, elapsed: number, rageFactor: number) => void;
}

/**
 * Lightweight zero-GC `THREE.Points` halo for floating embers, aqua droplets,
 * abyssal wisps, or tactical sparks orbiting each 3D boss.
 */
export function createOrbitalParticleHalo(options: {
  count?: number;
  colorHex: number;
  radius: number;
  height: number;
  size?: number;
  riseSpeed?: number;
  seed?: number;
}): OrbitalParticleHalo {
  const count = options.count ?? 42;
  const rng = makeSeededRng(options.seed ?? 9001);
  const positions = new Float32Array(count * 3);
  const baseAngles = new Float32Array(count);
  const baseRadii = new Float32Array(count);
  const speeds = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const angle = rng() * Math.PI * 2;
    const r = options.radius * (0.55 + rng() * 0.72);
    const y = rng() * options.height;
    baseAngles[i] = angle;
    baseRadii[i] = r;
    speeds[i] = 0.45 + rng() * 0.9;
    positions[i * 3] = Math.cos(angle) * r;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = Math.sin(angle) * r;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const spriteCanvas = document.createElement('canvas');
  spriteCanvas.width = 32;
  spriteCanvas.height = 32;
  const sCtx = spriteCanvas.getContext('2d')!;
  const grad = sCtx.createRadialGradient(16, 16, 1, 16, 16, 15);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.45, 'rgba(255,255,255,0.65)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  sCtx.fillStyle = grad;
  sCtx.fillRect(0, 0, 32, 32);
  const spriteTex = new THREE.CanvasTexture(spriteCanvas);
  spriteTex.colorSpace = THREE.SRGBColorSpace;
  spriteTex.needsUpdate = true;

  const mat = new THREE.PointsMaterial({
    color: options.colorHex,
    map: spriteTex,
    size: options.size ?? 0.14,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true,
  });

  const points = new THREE.Points(geo, mat);
  points.renderOrder = 3;
  const riseSpeed = options.riseSpeed ?? 0.42;

  return {
    points,
    update(dt, elapsed, rageFactor) {
      const posAttr = geo.attributes.position as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const spdMult = 1 + rageFactor * 1.15;
      for (let i = 0; i < count; i++) {
        const i3 = i * 3;
        baseAngles[i] += dt * speeds[i] * spdMult * 0.65;
        const wobble = Math.sin(elapsed * 2.2 + i) * 0.08;
        const r = baseRadii[i] + wobble;
        let y = arr[i3 + 1] + dt * riseSpeed * speeds[i] * spdMult;
        if (y > options.height) {
          y = 0.05;
        }
        arr[i3] = Math.cos(baseAngles[i]) * r;
        arr[i3 + 1] = y;
        arr[i3 + 2] = Math.sin(baseAngles[i]) * r;
      }
      posAttr.needsUpdate = true;
      mat.opacity = Math.min(1, 0.72 + rageFactor * 0.25);
    },
  };
}
