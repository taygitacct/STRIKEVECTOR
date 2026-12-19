#version 300 es
precision highp float;

in vec2 vTextureCoord;
out vec4 finalColor;

uniform sampler2D uTexture; // emissiveOccluderRT
uniform float uPackedMode;  // 0.0 = rgba16float native, 1.0 = rgba8unorm 16-bit packed fallback

vec2 pack16(float v) {
    float scaled = floor(clamp(v, 0.0, 1.0) * 65534.0 + 1.0);
    float hi = floor(scaled / 256.0);
    float lo = scaled - hi * 256.0;
    return vec2(hi / 255.0, lo / 255.0);
}

void main() {
    vec4 scene = texture(uTexture, vTextureCoord);
    float maxRgb = max(scene.r, max(scene.g, scene.b));

    // Seed both opaque solid occluders (alpha > 0.5) and glowing emitters (even translucent accents)
    bool isOccluder = scene.a > 0.5;
    bool isEmitter = maxRgb > 0.05 && scene.a > 0.12;

    if (isOccluder || isEmitter) {
        if (uPackedMode > 0.5) {
            finalColor = vec4(pack16(vTextureCoord.x), pack16(vTextureCoord.y));
        } else {
            finalColor = vec4(vTextureCoord, 0.0, 1.0);
        }
    } else {
        if (uPackedMode > 0.5) {
            finalColor = vec4(0.0, 0.0, 0.0, 0.0);
        } else {
            finalColor = vec4(-1.0, -1.0, 0.0, 1.0);
        }
    }
}
