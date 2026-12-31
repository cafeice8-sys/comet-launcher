// เครื่องปั้นรูปสามมิติเป็นบล็อก
#pragma once
#include "build.h"
#include <memory>
struct V3{float x,y,z;V3(float a=0,float b=0,float c=0):x(a),y(b),z(c){}V3 operator+(V3 o)const{return{x+o.x,y+o.y,z+o.z};}V3 operator-(V3 o)const{return{x-o.x,y-o.y,z-o.z};}V3 operator*(float s)const{return{x*s,y*s,z*s};}};
inline float dot(V3 a,V3 b){return a.x*b.x+a.y*b.y+a.z*b.z;}inline V3 cross(V3 a,V3 b){return{a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
inline float len(V3 a){return sqrtf(dot(a,a));}inline V3 nrm(V3 a){float l=len(a);return l<1e-6f?V3(0,1,0):a*(1/l);}inline V3 mix(V3 a,V3 b,float t){return a+(b-a)*t;}
inline V3 cat(const vector<V3>&p,float t){int n=p.size()-1;float f=cl(t)*n;int i=min((int)f,n-1);f-=i;V3 a=p[max(0,i-1)],b=p[i],c=p[i+1],d=p[min(n,i+2)];return (b*2+(c-a)*f+(a*2-b*5+c*4-d)*(f*f)+(b*3-a-c*3+d)*(f*f*f))*.5f;}
struct Vx{int x,y,z;u16 b;};
struct G3{int x0,y0,z0,w,h,d;vector<u16> v;static constexpr u16 NO=65535;
 G3(int cx,int cz,int r,int ya,int yb):x0(cx-r),y0(ya),z0(cz-r),w(2*r+1),h(yb-ya+1),d(2*r+1),v((size_t)w*h*d,NO){}
 bool in(int x,int y,int z)const{return (unsigned)(x-x0)<(unsigned)w&&(unsigned)(y-y0)<(unsigned)h&&(unsigned)(z-z0)<(unsigned)d;}
 u16&at(int x,int y,int z){return v[((size_t)(y-y0)*d+(z-z0))*w+(x-x0)];}
 u16 g(int x,int y,int z){return in(x,y,z)?at(x,y,z):NO;}void s(int x,int y,int z,u16 b){if(in(x,y,z))at(x,y,z)=b;}void sa(int x,int y,int z,u16 b){if(in(x,y,z)&&at(x,y,z)==NO)at(x,y,z)=b;}
 template<class F> void box(V3 a,V3 b,F f){int X0=max((int)floorf(a.x),x0),X1=min((int)ceilf(b.x),x0+w-1),Y0=max((int)floorf(a.y),y0),Y1=min((int)ceilf(b.y),y0+h-1),Z0=max((int)floorf(a.z),z0),Z1=min((int)ceilf(b.z),z0+d-1);for(int y=Y0;y<=Y1;y++)for(int z=Z0;z<=Z1;z++)for(int x=X0;x<=X1;x++)f(x,y,z);}
 // วงรี: f(x,y,z,d)->บล็อก หรือ NO
 template<class F> void ell(V3 c,V3 r,F f){box(c-r-V3(1,1,1),c+r+V3(1,1,1),[&](int x,int y,int z){float a=(x-c.x)/r.x,b=(y-c.y)/r.y,e=(z-c.z)/r.z;float q=sqrtf(a*a+b*b+e*e);if(q<=1.f){u16 k=f(x,y,z,q);if(k!=NO)at(x,y,z)=k;}});}
 void ell(V3 c,V3 r,u16 b){ell(c,r,[=](int,int,int,float){return b;});}
 // แคปซูลเรียว
 template<class F> void cap(V3 a,V3 b,float ra,float rb,F f){float R=max(ra,rb)+1;V3 lo(min(a.x,b.x)-R,min(a.y,b.y)-R,min(a.z,b.z)-R),hi(max(a.x,b.x)+R,max(a.y,b.y)+R,max(a.z,b.z)+R);V3 ab=b-a;float l2=dot(ab,ab)+1e-6f;box(lo,hi,[&](int x,int y,int z){V3 p(x,y,z);float t=cl(dot(p-a,ab)/l2);float r=lerp(ra,rb,t);float q=len(p-(a+ab*t));if(q<=r){u16 k=f(x,y,z,t,q/max(r,.01f));if(k!=NO)at(x,y,z)=k;}});}
 void cap(V3 a,V3 b,float ra,float rb,u16 k){cap(a,b,ra,rb,[=](int,int,int,float,float){return k;});}
 void line(V3 a,V3 b,u16 k){float L2=len(b-a);int n=(int)(L2*1.6f)+1;for(int i=0;i<=n;i++){V3 p=mix(a,b,(float)i/n);s((int)roundf(p.x),(int)roundf(p.y),(int)roundf(p.z),k);}}
 // ท่อตามเส้นโค้ง: rf(t) รัศมี, f(x,y,z, i(ระยะตามเส้น), มุมรอบแกน(0=บน), d) ; คืนตำแหน่ง/กรอบแต่ละจุด
 struct Fm{V3 p,t,u,r;float R,s;};
 template<class RF,class F> vector<Fm> tube(const vector<V3>&c,RF rf,F f,V3 upv=V3(0,1,0)){vector<V3> q;int n0=(c.size()-1)*24;V3 pr=cat(c,0);q.push_back(pr);float ac=0;for(int i=1;i<=n0*8;i++){V3 p=cat(c,(float)i/(n0*8));ac+=len(p-pr);pr=p;if(ac>=1){q.push_back(p);ac=0;}}int n=q.size();vector<Fm> fr(n);for(int i=0;i<n;i++){V3 t=nrm(q[min(n-1,i+2)]-q[max(0,i-2)]);V3 u=upv-t*dot(upv,t);if(len(u)<.15f)u=i?fr[i-1].u-t*dot(fr[i-1].u,t):V3(1,0,0);u=nrm(u);if(i)u=nrm(mix(fr[i-1].u-t*dot(fr[i-1].u,t),u,.12f));fr[i]={q[i],t,u,cross(t,u),rf((float)i/(n-1)),(float)i};}
  unordered_map<int,pair<float,int>> best;for(int i=0;i<n;i++){float R=fr[i].R;V3 p=fr[i].p;box(p-V3(R,R,R),p+V3(R,R,R),[&](int x,int y,int z){float e=len(V3(x,y,z)-p)/max(R,.5f);if(e>1)return;int id=((y-y0)*d+(z-z0))*w+(x-x0);auto it=best.find(id);if(it==best.end()||e<it->second.first)best[id]={e,i};});}
  for(auto&e:best){int id=e.first;int x=id%w+x0,z=(id/w)%d+z0,y=id/w/d+y0;auto&m=fr[e.second.second];V3 o=V3(x,y,z)-m.p;float a=atan2f(dot(o,m.r),dot(o,m.u));u16 k=f(x,y,z,m.s,a,e.second.first);if(k!=NO)at(x,y,z)=k;}return fr;}
 template<class F> void post(F f){for(int y=y0+h-1;y>=y0;y--)for(int z=z0;z<z0+d;z++)for(int x=x0;x<x0+w;x++){u16&b=at(x,y,z);if(b!=NO)f(x,y,z,b);}}
 void done(){auto L=make_shared<vector<Vx>>();int ax=1e9,az=1e9,bx=-1e9,bz=-1e9;for(int y=y0;y<y0+h;y++)for(int z=z0;z<z0+d;z++)for(int x=x0;x<x0+w;x++){u16 b=at(x,y,z);if(b==NO)continue;L->push_back({x,y,z,b});ax=min(ax,x);bx=max(bx,x);az=min(az,z);bz=max(bz,z);}if(L->empty())return;add(ax,az,bx,bz,[L]{for(auto&q:*L)S(q.x,q.y,q.z,q.b);});fprintf(stderr,"sculpt %d,%d voxels %zu\n",(ax+bx)/2,(az+bz)/2,L->size());}
};
inline u16 LF(const char*n){return B(string("biomesoplenty:")+n+"_leaves[persistent=true]");}
// ของประจำดินแดน
void frostBlade(int cx,int cz,int y);void violetBlade(int cx,int cz,int y);void holyBlade(int cx,int cz);void greatCherry(int cx,int cz,int y);void ancientArena(int cx,int cz,int y);void karstDragon(int cx,int cz);void titan(int cx,int cz,int y,float dir);void redSpire(int cx,int cz,int y);void angelStatue(int cx,int cz,int y,float dir,float s);
void whisperTower(int cx,int cz,int y,int n,float r,u32 sd);void skullTemple(int cx,int cz,int y);void cathedral(int cx,int cz,int y);void dragonSkull(int cx,int cz,int y,float dir,float s);void hellCages(int cx,int cz,int y);void abyssDragon(int cx,int cz,int y);void sinkhole(int cx,int cz,int y);void fairyTemple(int cx,int cz,int y);void gazebo(int cx,int cz,int y);void balloon(int cx,int cz,int y,float r,int pal,bool moored);void trestle(int x0,int z0,int x1,int z1,int y);void viaduct(int x0,int z0,int y0_,int x1,int z1,int y1_,int hw);void floatRock(int cx,int cy,int cz,float r,u32 sd,int kind);void waterfallCliff(int cx,int cz);void purpurSpire(int cx,int cz,int y,int h,u32 sd);
void crystal(int cx,int cz,int y,float s,int pal,u32 sd);void maple(int x,int y,int z,u32 sd,int col);void bigfir(int x,int y,int z,u32 sd,int h);void acacia(int x,int y,int z,u32 sd);void willow(int x,int y,int z,u32 sd);
void crystalGround(int cx,int cz,int y);void crystal2(int cx,int cz,int y);void lampTorii(int x,int z,int y,bool ew);void roundTree(int x,int y,int z,u32 sd);void sauropod(int cx,int cz,int y,float dir,float s,int pal);void trex(int cx,int cz,int y,float dir,float s);void trike(int cx,int cz,int y,float dir,float s);void ptero(int cx,int cz,int y,float dir,float s);
void flat(int cx,int cz,int r,int bl,float y,int pt=-1);float avgH(int cx,int cz,int r);
