#version 300 es
precision highp float;

in vec2 vTextureCoord;
out vec4 finalColor;

uniform sampler2D uTexture; // irradianceRT

void main() {
    vec3 gi = max(texture(uTexture, vTextureCoord).rgb, vec3(0.0));
    // Gentle tone-map for crisp F5 GI irradiance inspection
    vec3 mapped = gi / (vec3(1.0) + gi * 0.55);
    mapped = pow(mapped, vec3(1.0 / 1.25));
    finalColor = vec4(mapped, 1.0);
}
