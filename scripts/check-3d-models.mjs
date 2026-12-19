#!/usr/bin/env node
/**
 * Validates optional `.glb` 3D finale boss assets under `public/assets/models/`.
 *
 * Usage:
 *   node scripts/check-3d-models.mjs
 *
 * Zero external dependencies: inspects glTF 2.0 binary header, JSON chunk,
 * triangle/draw-call/material/bone budgets, disallowed external/CDN decoders,
 * animation clip names, and anchor node hints.
 */
import fs from 'node:fs';
import path from 'node:path';

const MODELS_DIR = path.resolve(process.cwd(), 'public/assets/models');

const GLTF_MAGIC = 0x46546c67; // "glTF"
const CHUNK_JSON = 0x4e4f534a; // "JSON"

const STANDARD_CLIPS = ['idle', 'windup', 'attack', 'slam', 'hitstun', 'stagger'];

const EXPECTED_MODELS = [
  {
    id: 'master_hand',
    maxTriangles: 18_000,
    maxFileSizeBytes: 2_500_000,
    anchorNodes: ['PalmRoot', 'WristCuff', 'IndexTip', 'SigilRing'],
  },
  {
    id: 'chaos_zero',
    maxTriangles: 22_000,
    maxFileSizeBytes: 3_000_000,
    anchorNodes: ['CoreBrain', 'TorsoGel', 'CrownCrest', 'AuraRing'],
  },
  {
    id: 'malakor_soul_of_cinder',
    maxTriangles: 28_000,
    maxFileSizeBytes: 3_500_000,
    anchorNodes: ['HelmCrown', 'ChestCore', 'CoiledSword', 'CapeRoot'],
  },
  {
    id: 'ds_artorias',
    maxTriangles: 24_000,
    maxFileSizeBytes: 3_000_000,
    anchorNodes: ['HelmPlume', 'ChestCuirass', 'AbyssGreatsword', 'CapeRoot'],
  },
  {
    id: 'bowser',
    maxTriangles: 24_000,
    maxFileSizeBytes: 3_000_000,
    anchorNodes: ['ShellRoot', 'HeadJaw', 'FlameCore', 'SpikedCollar'],
  },
  {
    id: 'cyberdemon',
    maxTriangles: 26_000,
    maxFileSizeBytes: 3_200_000,
    anchorNodes: ['HornCrown', 'ChestReactor', 'RocketCannon', 'CyberLeg'],
  },
  {
    id: 'adam_smasher',
    maxTriangles: 26_000,
    maxFileSizeBytes: 3_200_000,
    anchorNodes: ['OpticHead', 'BallisticTorso', 'MissilePod', 'AutocannonArm'],
  },
  {
    id: 'jjk_boss_sukuna',
    maxTriangles: 26_000,
    maxFileSizeBytes: 3_200_000,
    anchorNodes: ['CursedTorso', 'HeadMask', 'ShrineRing', 'CleaveArc'],
  },
  {
    id: 'hk_boss_hollow_knight',
    maxTriangles: 22_000,
    maxFileSizeBytes: 2_800_000,
    anchorNodes: ['CloakShell', 'VesselMask', 'InfectionCore', 'NailBlade'],
  },
  {
    id: 'sg_boss_metal_sonic',
    maxTriangles: 22_000,
    maxFileSizeBytes: 2_800_000,
    anchorNodes: ['JetCore', 'OpticVisor', 'OverdriveThruster'],
  },
  {
    id: 'db_boss_frieza',
    maxTriangles: 24_000,
    maxFileSizeBytes: 3_000_000,
    anchorNodes: ['BioArmorTorso', 'CranialDome', 'DeathBallOrb', 'TailRoot'],
  },
  {
    id: 'sg_boss_eggman',
    maxTriangles: 24_000,
    maxFileSizeBytes: 3_000_000,
    anchorNodes: ['EggMobileHull', 'EggmanPilot', 'LeftCannon', 'RightCannon'],
  },
  {
    id: 'hd_boss_hades',
    maxTriangles: 26_000,
    maxFileSizeBytes: 3_200_000,
    anchorNodes: ['SovereignTorso', 'LaurelCrown', 'BidentSpear'],
  },
  {
    id: 'kny_boss_muzan',
    maxTriangles: 26_000,
    maxFileSizeBytes: 3_200_000,
    anchorNodes: ['BloodTorso', 'PaleCrown', 'WhipCluster'],
  },
];

const LIMITS = {
  maxDrawCalls: 12,
  maxMaterials: 8,
  maxBones: 64,
};

function computeTriangles(gltf) {
  const accessors = Array.isArray(gltf.accessors) ? gltf.accessors : [];
  const meshes = Array.isArray(gltf.meshes) ? gltf.meshes : [];
  let triangles = 0;
  let primitives = 0;

  for (const mesh of meshes) {
    const prims = Array.isArray(mesh.primitives) ? mesh.primitives : [];
    for (const prim of prims) {
      primitives += 1;
      const mode = prim.mode ?? 4; // TRIANGLES
      const count =
        prim.indices != null
          ? accessors[prim.indices]?.count ?? 0
          : prim.attributes?.POSITION != null
            ? accessors[prim.attributes.POSITION]?.count ?? 0
            : 0;
      if (mode === 4) triangles += Math.floor(count / 3);
      else if (mode === 5 || mode === 6) triangles += Math.max(0, count - 2);
    }
  }
  return { triangles, primitives };
}

function validateGlb(filePath, spec) {
  const errors = [];
  const warnings = [];
  const stat = fs.statSync(filePath);
  if (stat.size > spec.maxFileSizeBytes) {
    errors.push(
      `File size ${(stat.size / 1_000_000).toFixed(2)} MB exceeds limit ${(spec.maxFileSizeBytes / 1_000_000).toFixed(2)} MB`,
    );
  }
  if (stat.size < 20) {
    return { errors: ['File too small to be a valid GLB'], warnings, info: null };
  }

  const buf = fs.readFileSync(filePath);
  const magic = buf.readUInt32LE(0);
  const version = buf.readUInt32LE(4);
  const totalLen = buf.readUInt32LE(8);
  if (magic !== GLTF_MAGIC) errors.push(`Invalid GLB magic (expected 0x46546c67, got 0x${magic.toString(16)})`);
  if (version !== 2) errors.push(`Unsupported glTF version ${version} (expected 2)`);
  if (totalLen !== buf.length) warnings.push(`Header length (${totalLen}) differs from byte size (${buf.length})`);

  const chunkLen = buf.readUInt32LE(12);
  const chunkType = buf.readUInt32LE(16);
  if (chunkType !== CHUNK_JSON || 20 + chunkLen > buf.length) {
    errors.push('Missing or truncated glTF JSON chunk');
    return { errors, warnings, info: null };
  }

  let gltf;
  try {
    gltf = JSON.parse(buf.subarray(20, 20 + chunkLen).toString('utf8'));
  } catch (err) {
    errors.push(`Failed to parse glTF JSON chunk: ${err.message}`);
    return { errors, warnings, info: null };
  }

  const { triangles, primitives } = computeTriangles(gltf);
  const materials = Array.isArray(gltf.materials) ? gltf.materials.length : 0;
  const maxJoints = Math.max(
    0,
    ...(Array.isArray(gltf.skins) ? gltf.skins.map((s) => s.joints?.length ?? 0) : [0]),
  );

  if (triangles > spec.maxTriangles) {
    errors.push(`Triangles ${triangles} exceed budget ${spec.maxTriangles}`);
  }
  if (primitives > LIMITS.maxDrawCalls) {
    warnings.push(`Primitives/draw calls ${primitives} exceed recommended max ${LIMITS.maxDrawCalls}`);
  }
  if (materials > LIMITS.maxMaterials) {
    errors.push(`Materials ${materials} exceed budget ${LIMITS.maxMaterials}`);
  }
  if (maxJoints > LIMITS.maxBones) {
    errors.push(`Skin joints ${maxJoints} exceed budget ${LIMITS.maxBones}`);
  }

  const extensionsUsed = Array.isArray(gltf.extensionsUsed) ? gltf.extensionsUsed : [];
  if (extensionsUsed.includes('KHR_draco_mesh_compression')) {
    errors.push('KHR_draco_mesh_compression is disallowed (no external Draco decoder in offline builds)');
  }
  if (extensionsUsed.includes('KHR_texture_basisu')) {
    errors.push('KHR_texture_basisu (KTX2) is disallowed (no external Basis transcoder in offline builds)');
  }
  if (extensionsUsed.includes('KHR_materials_transmission')) {
    warnings.push('KHR_materials_transmission triggers an extra render pass; prefer alphaMode BLEND');
  }

  const externalUris = [];
  for (const list of [gltf.buffers, gltf.images]) {
    if (!Array.isArray(list)) continue;
    for (const item of list) {
      if (item?.uri && !item.uri.startsWith('data:')) {
        externalUris.push(item.uri);
      }
    }
  }
  if (externalUris.length > 0) {
    errors.push(`Disallowed external URI references (embed in GLB): ${externalUris.join(', ')}`);
  }

  const clipNames = new Set(
    (Array.isArray(gltf.animations) ? gltf.animations : [])
      .map((a) => String(a.name ?? '').trim().toLowerCase())
      .filter(Boolean),
  );
  const missingClips = STANDARD_CLIPS.filter((c) => !clipNames.has(c));
  if (missingClips.length > 0) {
    warnings.push(`Missing optional clips (will fall back to idle): ${missingClips.join(', ')}`);
  }

  const nodeNames = new Set(
    (Array.isArray(gltf.nodes) ? gltf.nodes : [])
      .map((n) => String(n.name ?? '').trim())
      .filter(Boolean),
  );
  const missingAnchors = spec.anchorNodes.filter((n) => !nodeNames.has(n));
  if (missingAnchors.length > 0) {
    warnings.push(`Missing recommended anchor nodes: ${missingAnchors.join(', ')}`);
  }

  return {
    errors,
    warnings,
    info: {
      sizeKb: (stat.size / 1024).toFixed(1),
      triangles,
      primitives,
      materials,
      maxJoints,
      clips: clipNames.size,
    },
  };
}

let glbCount = 0;
let fallbackCount = 0;
let errorCount = 0;

console.log(`Checking ${EXPECTED_MODELS.length} finale 3D model slot(s) in public/assets/models/:`);
for (const spec of EXPECTED_MODELS) {
  const filePath = path.join(MODELS_DIR, `${spec.id}.glb`);
  if (!fs.existsSync(filePath)) {
    fallbackCount += 1;
    console.log(`  [PROCEDURAL] ${spec.id}.glb (using built-in Three.js procedural rig)`);
    continue;
  }

  const result = validateGlb(filePath, spec);
  if (result.errors.length > 0) {
    errorCount += 1;
    console.error(`  [INVALID]    ${spec.id}.glb`);
    for (const e of result.errors) console.error(`               ERROR: ${e}`);
    for (const w of result.warnings) console.warn(`               WARN:  ${w}`);
  } else {
    glbCount += 1;
    const i = result.info;
    console.log(
      `  [GLB OK]     ${spec.id}.glb (${i.sizeKb} KB, ${i.triangles} tris, ${i.primitives} draw calls, ${i.materials} mats, ${i.maxJoints} bones, ${i.clips} clips)`,
    );
    for (const w of result.warnings) console.warn(`               WARN:  ${w}`);
  }
}

console.log(`Summary: ${glbCount} GLB ok, ${fallbackCount} procedural fallback, ${errorCount} invalid.`);
if (errorCount > 0) process.exit(1);
