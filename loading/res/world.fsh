#version 150 core
in vec3 w;in vec4 pc;flat in int lay;uniform sampler2D A0,A1,A2,AM;uniform float mir,time;uniform vec3 tint;uniform vec3 eye;out vec4 o;
vec3 enc(vec3 c){return sqrt(c/(1.+c));}
void main(){
  if(mir>.5&&w.z<.165)discard;
  vec2 u=pc.xy/pc.w*.5+.5;vec3 c;
  if(mir>.5)c=texture(AM,vec2(u.x,u.y)).rgb;else{u.y=1.-u.y;c=lay==0?texture(A0,u).rgb:lay==1?texture(A1,u).rgb:texture(A2,u).rgb;}
  c=c*c*2.5;
  // แสงน้ำสะท้อนขึ้นผนังช่วงล่าง
  float k=smoothstep(1.3,.17,w.z);float s=sin(w.x*9.+time*1.1+sin(w.z*11.-time*.9)*1.3)*sin(w.x*5.3-w.z*8.+time*.8);c*=1.+k*.20*smoothstep(.35,1.,s);
  o=vec4(enc(c*tint),1.);
}
