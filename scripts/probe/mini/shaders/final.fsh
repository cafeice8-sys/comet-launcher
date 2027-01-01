#version 120
uniform sampler2D colortex0;
varying vec2 uv;
void main(){gl_FragColor=vec4(texture2D(colortex0,uv).rgb*vec3(1.05,1.0,0.95),1.0);}
