#version 150 core
in vec4 a;uniform mat4 VP;uniform mat4 P0;uniform float mir;out vec3 w;out vec4 pc;flat out int lay;
void main(){w=a.xyz/4000.;lay=int(a.w+.5);vec3 q=vec3(w.xy,mir>.5?.34-w.z:w.z);gl_Position=VP*vec4(q,1.);pc=P0*vec4(q,1.);}
