#version 300 es
precision highp float;

in vec2 vTextureCoord;
out vec4 finalColor;

uniform sampler2D uTexture;     // Cascade 0 packed output (dirSide = 2, 4 rays)
uniform vec2 uResolution;       // giWidth, giHeight

void main() {
    // Cascade 0 probeGrid = floor(uResolution / 2.0)
    vec2 probeGrid = max(vec2(1.0), floor(uResolution * 0.5));
    vec2 probeCenter = clamp(vTextureCoord * probeGrid - vec2(0.5), vec2(0.0), probeGrid - vec2(1.0));
    vec2 baseProbe = floor(probeCenter);

    // 2x2 soft spatial filter removes probe-grid stippling while keeping crisp contact shadows
    vec3 accum = vec3(0.0);
    float totalW = 0.0;

    for (int py = 0; py <= 1; py++) {
        for (int px = 0; px <= 1; px++) {
            vec2 pCoord = clamp(baseProbe + vec2(float(px), float(py)), vec2(0.0), probeGrid - vec2(1.0));
            vec2 diff = probeCenter - pCoord;
            float w = max(0.0, 1.0 - abs(diff.x)) * max(0.0, 1.0 - abs(diff.y));
            if (w <= 0.0001) continue;

            vec3 raySum = vec3(0.0);
            for (int dy = 0; dy < 2; dy++) {
                for (int dx = 0; dx < 2; dx++) {
                    vec2 uv = (vec2(float(dx), float(dy)) * probeGrid + pCoord + vec2(0.5)) / uResolution;
                    raySum += texture(uTexture, uv).rgb;
                }
            }
            accum += (raySum * 0.25) * w;
            totalW += w;
        }
    }

    vec3 irradiance = accum / max(totalW, 1e-4);
    finalColor = vec4(irradiance, 1.0);
}
