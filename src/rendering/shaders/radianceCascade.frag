#version 300 es
precision highp float;

in vec2 vTextureCoord;
out vec4 finalColor;

uniform sampler2D uSceneEmitter;   // Half-res emissiveOccluderRT (alpha=1 solid or emitter, rgb=emission)
uniform sampler2D uDistanceField;  // Half-res isotropic Euclidean SDF (.r = height-normalized dist)
uniform sampler2D uUpperCascade;   // Cascade c + 1 (packed directional probes)

uniform vec2 uResolution;          // giWidth, giHeight
uniform vec2 uAspect;              // vec2(giWidth / giHeight, 1.0)
uniform float uCascadeIndex;       // 0 .. uCascadeCount - 1
uniform float uCascadeCount;
uniform float uEmissiveBoost;      // HDR gain for bright bounce lighting

const float PI = 3.14159265359;
const int MAX_STEPS = 20;

// Geometric 4x interval progression matching height-normalized SDF distances
vec2 getInterval(float idx) {
    float baseLen = 0.028;
    float tMin = (idx < 0.5) ? 0.0 : baseLen * (pow(4.0, idx) - 1.0) / 3.0;
    float tMax = baseLen * (pow(4.0, idx + 1.0) - 1.0) / 3.0;
    // Tiny overlap prevents hairline seams at cascade boundaries
    return vec2(max(0.0, tMin - 0.002), tMax + 0.003);
}

vec4 raymarch(vec2 origin, vec2 dir, vec2 interval) {
    float t = interval.x;
    for (int i = 0; i < MAX_STEPS; i++) {
        if (t >= interval.y) break;
        vec2 pos = origin + (dir * t) / uAspect;
        if (pos.x < 0.0 || pos.x > 1.0 || pos.y < 0.0 || pos.y > 1.0) {
            return vec4(0.0, 0.0, 0.0, 0.0);
        }

        float dist = texture(uDistanceField, pos).r;
        if (dist <= 0.0035) {
            vec4 hit = texture(uSceneEmitter, pos);
            // Solid occluders have rgb ~ 0 (block upper light); emitters radiate rgb * boost
            return vec4(hit.rgb * uEmissiveBoost, 0.0);
        }
        t += max(dist, 0.0035);
    }
    // Escaped interval cleanly — allow merging from upper cascade
    return vec4(0.0, 0.0, 0.0, 1.0);
}

// Fetch averaged 4-ray angular cone from one probe inside upper cascade (c + 1)
vec3 fetchUpperProbe(vec2 upperProbeCoord, float upperDirSide, vec2 upperProbeGrid, float baseUpperDir) {
    vec2 clampedProbe = clamp(upperProbeCoord, vec2(0.0), upperProbeGrid - vec2(1.0));
    vec3 sum = vec3(0.0);
    for (int k = 0; k < 4; k++) {
        float dirIdx = baseUpperDir + float(k);
        float dx = mod(dirIdx, upperDirSide);
        float dy = floor(dirIdx / upperDirSide);
        vec2 texel = vec2(dx, dy) * upperProbeGrid + clampedProbe + vec2(0.5);
        vec2 uv = texel / uResolution;
        sum += texture(uUpperCascade, uv).rgb;
    }
    return sum * 0.25;
}

void main() {
    float dirSide = exp2(uCascadeIndex + 1.0);         // 2, 4, 8, 16, 32
    float rayCount = dirSide * dirSide;                // 4, 16, 64, 256, 1024
    vec2 probeGrid = max(vec2(1.0), floor(uResolution / dirSide));

    vec2 cell = floor(vTextureCoord * uResolution);
    vec2 dirCoord = floor(cell / probeGrid);
    vec2 probeCoord = cell - dirCoord * probeGrid;

    // Out-of-bounds packing padding pixels stay dark & non-leaking
    if (dirCoord.x >= dirSide || dirCoord.y >= dirSide) {
        finalColor = vec4(0.0, 0.0, 0.0, 0.0);
        return;
    }

    float dirIndex = dirCoord.y * dirSide + dirCoord.x;
    vec2 probeUV = (probeCoord + 0.5) / probeGrid;
    float angle = ((dirIndex + 0.5) / rayCount) * (2.0 * PI);
    vec2 dir = vec2(cos(angle), sin(angle));

    vec2 interval = getInterval(uCascadeIndex);
    vec4 rad = raymarch(probeUV, dir, interval);

    // Yaazarai Bilinear-Fix merge with SDF midpoint visibility gate to prevent thin-wall leaks
    if (rad.a > 0.0 && uCascadeIndex < uCascadeCount - 1.0) {
        float upperDirSide = dirSide * 2.0;
        vec2 upperProbeGrid = max(vec2(1.0), floor(uResolution / upperDirSide));
        float baseUpperDir = dirIndex * 4.0;

        vec2 upperPos = probeUV * upperProbeGrid - vec2(0.5);
        vec2 baseCoord = floor(upperPos);
        vec2 f = clamp(upperPos - baseCoord, vec2(0.0), vec2(1.0));

        float w00 = (1.0 - f.x) * (1.0 - f.y);
        float w10 = f.x * (1.0 - f.y);
        float w01 = (1.0 - f.x) * f.y;
        float w11 = f.x * f.y;

        vec2 c00 = baseCoord;
        vec2 c10 = baseCoord + vec2(1.0, 0.0);
        vec2 c01 = baseCoord + vec2(0.0, 1.0);
        vec2 c11 = baseCoord + vec2(1.0, 1.0);

        // Quick 4-tap midpoint SDF visibility weighting blocks bilinear bleeding across platforms
        float v00 = smoothstep(0.0, 0.012, texture(uDistanceField, mix(probeUV, (clamp(c00, vec2(0.0), upperProbeGrid - 1.0) + 0.5) / upperProbeGrid, 0.5)).r);
        float v10 = smoothstep(0.0, 0.012, texture(uDistanceField, mix(probeUV, (clamp(c10, vec2(0.0), upperProbeGrid - 1.0) + 0.5) / upperProbeGrid, 0.5)).r);
        float v01 = smoothstep(0.0, 0.012, texture(uDistanceField, mix(probeUV, (clamp(c01, vec2(0.0), upperProbeGrid - 1.0) + 0.5) / upperProbeGrid, 0.5)).r);
        float v11 = smoothstep(0.0, 0.012, texture(uDistanceField, mix(probeUV, (clamp(c11, vec2(0.0), upperProbeGrid - 1.0) + 0.5) / upperProbeGrid, 0.5)).r);

        float ww00 = w00 * (0.2 + 0.8 * v00);
        float ww10 = w10 * (0.2 + 0.8 * v10);
        float ww01 = w01 * (0.2 + 0.8 * v01);
        float ww11 = w11 * (0.2 + 0.8 * v11);
        float wSum = max(ww00 + ww10 + ww01 + ww11, 1e-4);

        vec3 upperRad =
            fetchUpperProbe(c00, upperDirSide, upperProbeGrid, baseUpperDir) * ww00 +
            fetchUpperProbe(c10, upperDirSide, upperProbeGrid, baseUpperDir) * ww10 +
            fetchUpperProbe(c01, upperDirSide, upperProbeGrid, baseUpperDir) * ww01 +
            fetchUpperProbe(c11, upperDirSide, upperProbeGrid, baseUpperDir) * ww11;

        rad.rgb += (upperRad / wSum) * rad.a;
    }

    finalColor = vec4(rad.rgb, rad.a);
}
