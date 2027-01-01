#version 150 core
uniform sampler2D SC,TX,NZ;uniform vec2 res;uniform float time,fade,prog;uniform vec3 grade,lift;uniform float sat;
uniform vec4 R[9];uniform vec4 Q[9];uniform float QA[9];uniform int nq;out vec4 o;
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec3 dec(vec3 e){e*=e;return e/max(1.-e,.03);}
vec3 blur(vec2 u,float l){vec2 k=exp2(l)/res;vec3 a=vec3(0);for(int i=0;i<4;i++){vec2 d=(vec2(float(i&1),float(i>>1))-.5)*1.2;a+=dec(textureLod(SC,u+d*k,l).rgb);}vec2 e=k*1.35;a+=dec(textureLod(SC,u+vec2(e.x,0),l).rgb)+dec(textureLod(SC,u-vec2(e.x,0),l).rgb)+dec(textureLod(SC,u+vec2(0,e.y),l).rgb)+dec(textureLod(SC,u-vec2(0,e.y),l).rgb);return a*.125;}
void main(){
  vec2 F=gl_FragCoord.xy,uv=F/res,u=vec2(uv.x,1.-uv.y);float hl=log2(res.y/1080.);
  vec3 c=dec(textureLod(SC,u,0.).rgb);vec3 b3=blur(u,3.+hl),b5=blur(u,5.+hl),b6=blur(u,6.4+hl);c=c*.84+b3*.05+b5*.07+b6*.10;
  float k=1080./res.y;vec2 S=F*k;float SW=res.x*k;
  // ฝุ่นลอยในแสง
  for(int L=0;L<2;L++){float sz=L==0?150.:235.;vec2 g=S/sz+vec2(time*(L==0?.045:.026),-time*(L==0?.018:-.012))+float(L)*9.3;vec2 id=floor(g);float r=h2(id);if(r<.42){vec2 p=vec2(h2(id+3.1),h2(id+8.7))*.7+.15+.07*vec2(sin(time*.7+r*40.),cos(time*.6+r*60.));float d=length(g-id-p)*sz;float rr=1.1+2.2*h2(id+5.);c+=vec3(.75,.92,1.)*(exp(-d*d/(rr*rr))*(.25+.55*sin(time*.9+r*90.)*sin(time*.9+r*90.)))*smoothstep(930.,640.,S.y)*.9;}}
  c*=grade;c=c*(2.45*c+.05)/(c*(2.30*c+.62)+.12);c=clamp(c,0.,1.);float l=dot(c,vec3(.25,.6,.15));c=mix(vec3(l),c,sat);c=pow(max(c,0.),vec3(1./2.2));c=c*(1.-lift)+lift;
  float vg=smoothstep(1.45,.50,length((uv-vec2(.5,.46))*vec2(1.10,1.)));c*=mix(.60,1.,vg);
  c*=1.-.58*smoothstep(790.,1070.,S.y);
  float x0=96.,x1=SW-96.,ty=962.,hx=mix(x0,x1,prog);
  if(S.y>800.){
    float dy=S.y-ty;c+=vec3(.55,.85,1.)*.16*smoothstep(1.3,.2,abs(dy))*step(x0,S.x)*step(S.x,x1);
    float on=smoothstep(1.,-1.,S.x-hx)*smoothstep(-1.,1.,S.x-x0),he=exp(-abs(S.x-hx)/90.),x=S.x-x0;
    // แถบโหลด = ผิวน้ำที่ไหลตามความคืบหน้า
    float w1=sin(x*.021-time*1.9)*2.4+sin(x*.047+time*1.3)*1.5+sin(x*.011-time*.8)*2.,amp=smoothstep(0.,60.,x)*smoothstep(0.,46.,hx-S.x+6.);float sy=-7.-w1*amp-he*3.;
    float body=smoothstep(sy-1.,sy+1.,dy)*smoothstep(1.,-1.,dy);float v=clamp(dy/sy,0.,1.);c=mix(c,mix(vec3(.10,.62,1.),vec3(.55,.95,1.),v),body*on*(.30+.40*v));
    c=mix(c,vec3(.85,.985,1.),on*smoothstep(1.7,.5,abs(dy-sy))*.85);c=mix(c,vec3(.72,.95,1.),on*smoothstep(1.8,.8,abs(dy)));c+=vec3(.15,.62,1.)*on*exp(-abs(dy+3.)/15.)*.20;
    vec2 H=vec2(S.x-hx,dy+3.);float r=length(H);c+=vec3(.5,.9,1.)*(exp(-r*r/18.)*.9+exp(-r/13.)*.45);
    float ta=0.,sh=0.;vec2 ts=vec2(textureSize(TX,0));for(int i=0;i<nq;i++){vec2 q=(S-R[i].xy)/R[i].zw;if(q.x>-.08&&q.y>-.2&&q.x<1.08&&q.y<1.2){vec2 sz=Q[i].zw*ts;float tl=max(0.,log2(sz.y/(R[i].w/k)));vec2 m=min(q,1.-q)*sz;vec2 cq=clamp(q,0.,1.);float a=textureLod(TX,Q[i].xy+cq*Q[i].zw,min(tl,2.5)).r*QA[i]*smoothstep(0.,3.,min(m.x,m.y));ta=max(ta,a);vec2 m2=min(q-vec2(0.,3./R[i].w),1.-q+vec2(0.,3./R[i].w))*sz;sh=max(sh,textureLod(TX,Q[i].xy+clamp(q-vec2(0.,3./R[i].w),0.,1.)*Q[i].zw,3.).r*QA[i]*smoothstep(0.,8.,min(m2.x,m2.y)));}}
    c*=1.-.42*sh;c=mix(c,vec3(.965,.995,1.),ta);}
  c+=(h2(gl_FragCoord.xy+fract(time)*61.)-.5)*.014;o=vec4(max(c,0.)*fade,1.);
}
