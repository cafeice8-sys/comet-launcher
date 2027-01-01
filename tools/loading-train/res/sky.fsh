#version 150 core
in vec2 s;uniform sampler2D CL;uniform float time,go;uniform vec3 sky0,sky1,cloud;uniform float star;out vec4 o;
vec3 enc(vec3 c){return sqrt(c/(1.+c));}
float h(float n){return fract(sin(n*127.1)*43758.5453);}
void main(){
  float e=clamp((s.y+.2)/5.5,0.,1.);vec3 c=mix(sky0,sky1,e);
  vec2 q=vec2((s.x+go*.16)/15.,1.-clamp((s.y+.6)/6.2,0.,1.));vec3 t=texture(CL,q).rgb;float a=t.g;if(star>0.){vec2 g=s*3.1+vec2(go*.03,0.),i=floor(g);float r=h(i.x+i.y*57.);vec2 d=g-i-vec2(h(r*91.),h(r*37.))*.8-.1;c+=star*step(.62,r)*exp(-dot(d,d)*900.)*(.3+1.6*h(r*13.))*(.7+.3*sin(time*2.+r*60.));}c=mix(c,cloud*(.50+.72*t.r),a*(1.-.35*step(.001,star)));
  c+=cloud*.5*exp(-max(s.y-.2,0.)*.9);if(star>0.){float q=s.x+go*1.1,i=floor(q*1.3),y=.9+1.5*h(i)*h(i+9.);float b=step(s.y,y);c=mix(c,vec3(.010,.022,.06),b);vec2 w=vec2(fract(q*1.3)*5.,s.y*6.),k=floor(w);vec2 f=fract(w);c+=b*step(.62,h(k.x*3.1+k.y*17.+i*5.))*step(.2,f.x)*step(f.x,.8)*step(.25,f.y)*step(f.y,.75)*vec3(1.4,.95,.5)*.8;}
  // เสาไฟข้างทางวิ่งผ่าน (ใกล้กว่าเมฆ เบลอตามความเร็ว)
  float X=s.x+go*7.5,per=46.,id=floor(X/per);float x=X-(id+.5+(h(id)-.5)*.5)*per;float d=0.;float b=.16;
  d=smoothstep(.16+b,.16-b,abs(x))*step(s.y,4.9);if(h(id+7.)>.45)d=max(d,smoothstep(.75+b,.75-b,abs(x-.9*(h(id+3.)>.5?1.:-1.)))*smoothstep(.10,.04,abs(s.y-3.9-.0)));
  d=max(d,smoothstep(.34+b,.34-b,abs(x-.45))*smoothstep(1.05,.95,abs(s.y-2.6))*step(.62,h(id+11.)));
  c=mix(c,sky1*.10,d*.93);o=vec4(enc(c),1.);
}
