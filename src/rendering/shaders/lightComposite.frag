#version 300 es
precision highp float;

in vec2 vTextureCoord;
in vec2 vScreenUV;
out vec4 finalColor;

uniform sampler2D uTexture;       // World container premultiplied albedo
uniform sampler2D uIrradiance;    // Resolved Cascade-0 GI irradiance
uniform sampler2D uNormalMap;     // Full-res tangent-space normalRT (flat = 0.5, 0.5, 1.0)

uniform float uAmbientStrength;   // Base readable combat ambient (e.g., 0.72 - 0.82)
uniform float uGiStrength;        // GI bounce intensity (attenuated under Reduced Flashing)
uniform float uNormalStrength;    // Subtle 2.5D bevel relief (0.0 - 0.6)
uniform float uUseNormals;        // 1.0 if normalRT active, else 0.0

void main() {
    vec4 albedo = texture(uTexture, vTextureCoord);
    if (albedo.a <= 0.001) {
        finalColor = vec4(0.0);
        return;
    }

    vec2 screenUV = clamp(vScreenUV, vec2(0.0), vec2(1.0));
    vec3 gi = max(texture(uIrradiance, screenUV).rgb, vec3(0.0));

    float normalFactor = 1.0;
    if (uUseNormals > 0.5) {
        vec3 n = texture(uNormalMap, screenUV).xyz * 2.0 - 1.0;
        float nLen = length(n);
        if (nLen > 0.1) {
            n /= nLen;
            vec3 keyDir = normalize(vec3(-0.35, -0.58, 0.74));
            float ndl = max(dot(n, keyDir), 0.0);
            float shaded = mix(0.74, 1.26, ndl);
            normalFactor = mix(1.0, shaded, uNormalStrength);
        }
    }

    // Un-premultiply RGB so GI tinting stays clean on anti-aliased silhouettes
    vec3 baseRgb = albedo.rgb / albedo.a;

    // Gentle filmic shoulder prevents blown-out whites while preserving vivid neon bounce
    vec3 softGi = gi / (vec3(1.0) + gi * 0.45);
    vec3 lit = baseRgb * (uAmbientStrength * normalFactor + softGi * uGiStrength * normalFactor)
             + softGi * uGiStrength * 0.18;

    finalColor = vec4(clamp(lit, 0.0, 1.45) * albedo.a, albedo.a);
}
