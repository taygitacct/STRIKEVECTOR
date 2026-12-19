#version 300 es
precision highp float;

in vec2 vTextureCoord;
out vec4 finalColor;

uniform sampler2D uTexture;
uniform vec2 uTexelSize;    // 1.0 / giResolution
uniform vec2 uAspect;       // vec2(width / height, 1.0)
uniform float uStepSize;
uniform float uPackedMode;  // 0.0 = rgba16float native, 1.0 = rgba8unorm 16-bit packed fallback

vec2 pack16(float v) {
    float scaled = floor(clamp(v, 0.0, 1.0) * 65534.0 + 1.0);
    float hi = floor(scaled / 256.0);
    float lo = scaled - hi * 256.0;
    return vec2(hi / 255.0, lo / 255.0);
}

float unpack16(vec2 p) {
    float scaled = floor(p.x * 255.0 + 0.5) * 256.0 + floor(p.y * 255.0 + 0.5);
    if (scaled < 0.5) return -1.0;
    return (scaled - 1.0) / 65534.0;
}

vec2 readSeedUV(vec4 s) {
    if (uPackedMode > 0.5) {
        float x = unpack16(s.rg);
        float y = unpack16(s.ba);
        if (x < 0.0 || y < 0.0) return vec2(-1.0);
        return vec2(x, y);
    }
    return s.xy;
}

void main() {
    vec2 bestUV = vec2(-1.0);
    float bestDistSq = 1e12;

    for (int y = -1; y <= 1; y++) {
        for (int x = -1; x <= 1; x++) {
            vec2 sampleUV = vTextureCoord + vec2(float(x), float(y)) * uStepSize * uTexelSize;
            if (sampleUV.x < 0.0 || sampleUV.x > 1.0 || sampleUV.y < 0.0 || sampleUV.y > 1.0) {
                continue;
            }

            vec2 seedUV = readSeedUV(texture(uTexture, sampleUV));
            if (seedUV.x >= 0.0 && seedUV.y >= 0.0) {
                vec2 diff = (vTextureCoord - seedUV) * uAspect;
                float distSq = dot(diff, diff);
                if (distSq < bestDistSq) {
                    bestDistSq = distSq;
                    bestUV = seedUV;
                }
            }
        }
    }

    if (uPackedMode > 0.5) {
        if (bestUV.x < 0.0) {
            finalColor = vec4(0.0, 0.0, 0.0, 0.0);
        } else {
            finalColor = vec4(pack16(bestUV.x), pack16(bestUV.y));
        }
    } else {
        finalColor = vec4(bestUV, 0.0, 1.0);
    }
}
