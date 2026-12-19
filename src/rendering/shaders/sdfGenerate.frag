#version 300 es
precision highp float;

in vec2 vTextureCoord;
out vec4 finalColor;

uniform sampler2D uTexture; // Final JFA Voronoi output
uniform vec2 uAspect;       // vec2(width / height, 1.0)
uniform float uPackedMode;  // 0.0 = rgba16float native, 1.0 = rgba8unorm 16-bit packed fallback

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
    vec2 nearestUV = readSeedUV(texture(uTexture, vTextureCoord));
    if (nearestUV.x < 0.0 || nearestUV.y < 0.0) {
        // No seed found anywhere in frame: report large safe distance
        finalColor = vec4(1.0, 0.0, 0.0, 1.0);
        return;
    }

    float dist = length((vTextureCoord - nearestUV) * uAspect);
    // .r = Euclidean distance (height-normalized), .gb = nearest seed UV (ready for GI / surface normals)
    finalColor = vec4(clamp(dist, 0.0, 1.5), nearestUV.x, nearestUV.y, 1.0);
}
