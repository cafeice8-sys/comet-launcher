#version 150 core
in vec3 w;in vec4 sc;uniform sampler2D RF,NZ;uniform float time;uniform vec3 eye,tint,deep,glint;uniform vec4 leg;out vec4 o;
vec3 enc(vec3 c){return sqrt(c/(1.+c));}vec3 dec(vec3 e){e*=e;return e/max(1.-e,.03);}
float n(vec2 p){return texture(NZ,p).r;}
float H(vec2 p){float t=time;vec2 q=p+.10*vec2(n(p*.11+t*.006),n(p*.13-t*.007));float a=n(q*vec2(.050,.092)+vec2(t*.0075,t*.0035)),b=n(q*vec2(.115,.19)-vec2(t*.009,-t*.006));return a*.74+b*.26;}
void main(){
  vec2 p=w.xy;float e=.045+.012*length(eye-w);float h0=H(p);vec2 g=vec2(H(p+vec2(e,0))-h0,H(p+vec2(0,e))-h0)/e;
  // วงน้ำรอบขา
  float rp=0.;for(int i=0;i<2;i++){vec2 d=p-(i==0?leg.xy:leg.zw);float r=length(d);float k=exp(-r*3.2)*smoothstep(.10,.2,r);g+=d/max(r,.01)*cos(r*34.-time*3.1)*k*.45;rp+=exp(-abs(r-.155-.012*sin(time*1.7+float(i)))*60.);}
  vec3 N=normalize(vec3(-g*.30,1.));vec3 V=normalize(eye-w);float dist=length(eye-w);
  vec2 u=sc.xy/sc.w*.5+.5;vec2 off=vec2(g.x*.040,g.y*.036-.006)*(3.6/dist);
  vec3 r=dec(textureLod(RF,clamp(u+off,.002,.998),.6).rgb);float lr=dot(r,vec3(.3,.5,.2));
  float F=.10+.90*pow(1.-max(dot(N,V),0.),3.2);F=clamp(F*1.35,0.,.93);
  vec3 c=mix(deep*(.55+.9*h0),r*vec3(.62,.84,1.02),F);
  // เส้นแสงบนผิวน้ำ
  float q=n(p*.19+vec2(time*.012,-time*.008)+.06*vec2(n(p*.5+time*.01),n(p*.47-time*.012)));float rd=1.-abs(q-.5)*2.;float ca=pow(smoothstep(.90,1.,rd),2.);
  float q2=n(p*.33-vec2(time*.016,time*.006)+.05*h0);float c2=pow(smoothstep(.92,1.,1.-abs(q2-.5)*2.),2.);
  float pool=exp(-pow(abs(abs(p.x)-2.0)/.85,2.)-pow((p.y+.10)/.55,2.));float fr=smoothstep(.9,-1.2,p.y);c+=glint*(ca*.085+c2*.045)*(1.-.5*fr)+glint*vec3(.55,1.,1.)*pool*(.10+ca*.75+c2*.45);
  float sp=pow(max(dot(reflect(-V,N),normalize(vec3(.10,.95,.30))),0.),220.);c+=glint*sp*1.2+glint*rp*.20;
  o=vec4(enc(c),1.);
}
