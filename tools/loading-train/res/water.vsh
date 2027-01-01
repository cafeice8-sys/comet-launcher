#version 150 core
uniform mat4 VP;out vec3 w;out vec4 sc;
void main(){vec2 p=vec2(float(gl_VertexID&1),float((gl_VertexID>>1)&1));w=vec3(mix(-9.,9.,p.x),mix(-4.6,1.5,p.y),.17);sc=gl_Position=VP*vec4(w,1.);}
