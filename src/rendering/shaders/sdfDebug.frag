#version 300 es
precision highp float;

in vec2 vTextureCoord;
out vec4 finalColor;

uniform sampler2D uTexture; // sdfRT (.r = Euclidean distance)

void main() {
    float dist = texture(uTexture, vTextureCoord).r;

    // Deep navy near geometry fading cleanly into luminous slate-teal far field
    float t = clamp(dist * 2.2, 0.0, 1.0);
    vec3 nearCol = vec3(0.05, 0.14, 0.24);
    vec3 midCol  = vec3(0.11, 0.42, 0.58);
    vec3 farCol  = vec3(0.76, 0.90, 0.96);
    vec3 color = t < 0.45
        ? mix(nearCol, midCol, t / 0.45)
        : mix(midCol, farCol, (t - 0.45) / 0.55);

    // Crisp anti-aliased iso-distance contour rings to verify smooth Euclidean circles
    float ringSpacing = 0.04;
    float wave = abs(fract(dist / ringSpacing + 0.5) - 0.5) * ringSpacing;
    float fw = max(fwidth(dist), 0.0008);
    float contour = 1.0 - smoothstep(fw * 0.4, fw * 1.8, wave);
    color = mix(color, vec3(0.04, 0.07, 0.12), contour * 0.45);

    // Sharp glowing white-cyan zero-contour rim on occluders & emitters
    float edgeMask = 1.0 - smoothstep(0.001, 0.0045, dist);
    color = mix(color, vec3(0.85, 0.99, 1.0), edgeMask * 0.92);

    // Solid dark interior tint right on seed pixels (dist == 0)
    float insideMask = 1.0 - smoothstep(0.0, 0.0015, dist);
    color = mix(color, vec3(0.02, 0.04, 0.08), insideMask * 0.65);

    finalColor = vec4(color, 1.0);
}
