#version 150 core
in vec3 w,N;in vec2 uv;in float ao;uniform sampler2D SK;uniform vec3 SH[9];uniform float mir,outer,time;uniform vec3 tint,eye;out vec4 o;
vec3 enc(vec3 c){return sqrt(c/(1.+c));}
void main(){
  if(w.z<.165)discard;
  vec4 t=texture(SK,uv);if(outer>.5&&t.a<.35)discard;
  vec3 n=normalize(N),al=pow(t.rgb,vec3(2.2));
  vec3 e=SH[0]+SH[1]*n.y+SH[2]*n.z+SH[3]*n.x+SH[4]*(n.x*n.y)+SH[5]*(n.y*n.z)+SH[6]*(3.*n.z*n.z-1.)+SH[7]*(n.x*n.z)+SH[8]*(n.x*n.x-n.y*n.y);e=max(e,0.);
  vec3 v=normalize(eye-w);float f=pow(1.-max(dot(n,v),0.),4.);
  float A=ao*ao*(3.-2.*ao)*.35+ao*.65;vec3 c=(al*.94+.018)*e*mix(vec3(.55,.75,1.),vec3(1.),A)*A+vec3(.30,.48,.75)*f*.42*A*smoothstep(.2,1.2,w.z);
  float k=smoothstep(.95,.17,w.z),s=sin(w.x*17.+time*1.3+sin(w.z*15.-time)*1.3)*sin(w.y*13.-w.z*16.+time*.9);c+=al*vec3(.25,.6,.9)*k*.55*smoothstep(.2,1.,s)*A;
  c*=mix(vec3(.55,.75,.95),vec3(1.),smoothstep(.17,.25,w.z));
  o=vec4(enc(c*tint),1.);
}
