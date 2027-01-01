#version 150 core
uniform mat4 VP;uniform float mir;out vec2 s;
void main(){vec2 p=vec2(float(gl_VertexID&1),float((gl_VertexID>>1)&1));s=vec2(mix(-14.,14.,p.x),mix(-3.,9.,p.y));gl_Position=VP*vec4(s.x,9.,mir>.5?.34-s.y:s.y,1.);}
