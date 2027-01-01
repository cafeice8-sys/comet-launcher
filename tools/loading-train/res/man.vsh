#version 150 core
in vec3 a;in vec3 n;in vec3 t;uniform mat4 VP;uniform float mir;out vec3 w,N;out vec2 uv;out float ao;
void main(){w=a;N=n;uv=t.xy;ao=t.z;gl_Position=VP*vec4(a.xy,mir>.5?.34-a.z:a.z,1.);}
