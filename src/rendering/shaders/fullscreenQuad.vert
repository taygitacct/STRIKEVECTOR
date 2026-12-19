#version 300 es
precision highp float;

in vec2 aPosition;
in vec2 aUV;
out vec2 vTextureCoord;

void main() {
    vTextureCoord = aUV;
    gl_Position = vec4(aPosition, 0.0, 1.0);
}
