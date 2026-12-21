import * as THREE from 'three';

/**
 * Shared procedural geometry helpers for flagship 3D PBR boss rigs.
 * Zero external assets, zero per-frame allocations.
 */

/** Variable-radius tube along a CatmullRomCurve3 (horns, whips, tendrils, bone crests, tails). */
export function createTaperedTube(
  curve: THREE.CatmullRomCurve3,
  segments: number,
  radialSegments: number,
  radiusStart: number,
  radiusEnd: number,
  options: { tipPinch?: boolean; ridgeFreq?: number; ridgeAmp?: number } = {},
): THREE.BufferGeometry {
  const frames = curve.computeFrenetFrames(segments, false);
  const vertexCount = (segments + 1) * (radialSegments + 1);
  const positions = new Float32Array(vertexCount * 3);
  const uvs = new Float32Array(vertexCount * 2);
  const indices: number[] = [];

  const p = new THREE.Vector3();
  const n = new THREE.Vector3();
  const b = new THREE.Vector3();
  const ridgeFreq = options.ridgeFreq ?? 0;
  const ridgeAmp = options.ridgeAmp ?? 0;

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    curve.getPointAt(t, p);
    n.copy(frames.normals[i]);
    b.copy(frames.binormals[i]);

    const rBase = THREE.MathUtils.lerp(radiusStart, radiusEnd, Math.pow(t, 0.86));
    const ridge = ridgeFreq > 0 ? 1 + Math.sin(t * Math.PI * 2 * ridgeFreq) * ridgeAmp : 1;
    const r =
      options.tipPinch && t > 0.92
        ? rBase * ridge * Math.max(0.08, (1 - t) / 0.08)
        : rBase * ridge;

    for (let j = 0; j <= radialSegments; j++) {
      const u = j / radialSegments;
      const theta = u * Math.PI * 2;
      const cos = Math.cos(theta);
      const sin = Math.sin(theta);
      const vi = i * (radialSegments + 1) + j;
      positions[vi * 3] = p.x + r * (cos * n.x + sin * b.x);
      positions[vi * 3 + 1] = p.y + r * (cos * n.y + sin * b.y);
      positions[vi * 3 + 2] = p.z + r * (cos * n.z + sin * b.z);
      uvs[vi * 2] = u;
      uvs[vi * 2 + 1] = t;
    }
  }

  for (let i = 0; i < segments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * (radialSegments + 1) + j;
      const bIdx = a + radialSegments + 1;
      const c = bIdx + 1;
      const d = a + 1;
      indices.push(a, bIdx, d, bIdx, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Sculpted stylized skull relief (used on Hades' pauldrons, Bident crest, and Cyberdemon belt). */
export function createSkullReliefGroup(
  boneMat: THREE.Material,
  socketMat: THREE.Material,
  scale = 1,
): THREE.Group {
  const g = new THREE.Group();
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.16 * scale, 10, 9), boneMat);
  cranium.scale.set(0.95, 1.05, 0.85);
  g.add(cranium);

  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.19 * scale, 0.12 * scale, 0.16 * scale), boneMat);
  jaw.position.set(0, -0.11 * scale, 0.04 * scale);
  g.add(jaw);

  for (const s of [-1, 1] as const) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.046 * scale, 7, 6), socketMat);
    eye.scale.set(1, 1.15, 0.5);
    eye.position.set(s * 0.062 * scale, 0.01 * scale, 0.125 * scale);
    g.add(eye);
  }
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.025 * scale, 0.052 * scale, 3), socketMat);
  nose.position.set(0, -0.045 * scale, 0.135 * scale);
  g.add(nose);
  return g;
}

/** Builds a wide tattered or scalloped cloth panel via ExtrudeGeometry. */
export function createTatteredPanelGeometry(
  topWidth: number,
  bottomWidth: number,
  height: number,
  notches: number,
  depth = 0.032,
): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(-topWidth / 2, 0);
  s.lineTo(topWidth / 2, 0);
  const segW = bottomWidth / notches;
  for (let i = notches; i >= 0; i--) {
    const x = -bottomWidth / 2 + i * segW;
    const drop = i % 2 === 0 ? height : height * (0.76 + ((i * 37) % 10) * 0.012);
    s.lineTo(x, -drop);
    if (i > 0) {
      const midX = x - segW * 0.5;
      const midDrop = height * (0.86 + ((i * 19) % 10) * 0.018);
      s.quadraticCurveTo(midX, -midDrop, x - segW, -((i - 1) % 2 === 0 ? height : height * 0.8));
    }
  }
  s.closePath();
  return new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelThickness: depth * 0.25,
    bevelSize: 0.008,
    bevelSegments: 1,
  });
}
