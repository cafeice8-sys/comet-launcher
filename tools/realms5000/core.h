// ตัวสร้างโลก DAOHANG — แกนกลาง: บล็อก, noise, NBT, บัฟเฟอร์ region
#pragma once
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <cstdint>
#include <cmath>
#include <string>
#include <vector>
#include <map>
#include <unordered_map>
#include <functional>
#include <algorithm>
#include <queue>
#include <zlib.h>
using namespace std;
typedef uint16_t u16; typedef uint8_t u8; typedef uint32_t u32; typedef uint64_t u64;
const int N=5120, OFF=2560, YMIN=-64, YH=384, SEA=62;
const int OX=-8704,OZ=-2048; // จุดกึ่งกลางในโลกเดิม (ตรงที่ผู้เล่นยืน)
const int NZ=17, NS=21, NX=7, NC=12; // 17 ดินแดนเดิม + 4 สไตล์เมืองใหม่ + 7 ดินแดนวงนอก
const float PI=3.14159265f;
// ---------- blocks
struct BState{ string name; vector<pair<string,string>> props; bool post=false; u32 col=0; bool solid=true; };
extern vector<BState> BT; extern unordered_map<string,u16> BM;
u16 B(const string&s);
#define BL(s) ([]()->u16{static u16 v=B(s);return v;}())
static const char* FN[4]={"north","east","south","west"};
static const int DX[4]={0,1,0,-1}, DZ[4]={-1,0,1,0};
// ---------- hash / rng / noise
inline u32 hs(u32 a){a^=a>>16;a*=0x7feb352dU;a^=a>>15;a*=0x846ca68bU;a^=a>>16;return a;}
inline u32 h2(int x,int z,u32 s=0){return hs((u32)x*374761393U+(u32)z*668265263U+s*1274126177U+0x9E3779B9U);}
inline u32 h3(int x,int y,int z,u32 s=0){return hs(h2(x,z,s)+(u32)y*2246822519U);}
inline float hf(int x,int z,u32 s=0){return (h2(x,z,s)&0xFFFFFF)/16777216.f;}
inline float hf3(int x,int y,int z,u32 s=0){return (h3(x,y,z,s)&0xFFFFFF)/16777216.f;}
struct Rng{u64 s;Rng(u64 a){s=a*0x9E3779B97F4A7C15ULL+0x1234567;for(int i=0;i<3;i++)nx();}u32 nx(){s^=s<<13;s^=s>>7;s^=s<<17;return (u32)(s>>16);}float f(){return (nx()&0xFFFFFF)/16777216.f;}int i(int a,int b){return a+(int)(nx()%(u32)(b-a+1));}bool c(float p){return f()<p;}};
inline float lerp(float a,float b,float t){return a+(b-a)*t;}
inline float cl(float v,float a=0,float b=1){return v<a?a:v>b?b:v;}
inline float ss(float a,float b,float v){float t=cl((v-a)/(b-a));return t*t*(3-2*t);}
inline float g2(int ix,int iz,float fx,float fz,u32 s){u32 h=h2(ix,iz,s);float a=(h&1023)*(2*PI/1024);return cosf(a)*fx+sinf(a)*fz;}
extern float GCS[1024],GSN[1024];
inline float g2f(int ix,int iz,float fx,float fz,u32 s){u32 h=h2(ix,iz,s)&1023;return GCS[h]*fx+GSN[h]*fz;}
inline float ns(float x,float z,u32 s){int ix=(int)floorf(x),iz=(int)floorf(z);float fx=x-ix,fz=z-iz;float u=fx*fx*fx*(fx*(fx*6-15)+10),v=fz*fz*fz*(fz*(fz*6-15)+10);
 return 1.5f*lerp(lerp(g2f(ix,iz,fx,fz,s),g2f(ix+1,iz,fx-1,fz,s),u),lerp(g2f(ix,iz+1,fx,fz-1,s),g2f(ix+1,iz+1,fx-1,fz-1,s),u),v);}
inline float fbm(float x,float z,int o,u32 s){float a=1,t=0,m=0;for(int i=0;i<o;i++){t+=a*ns(x,z,s+i*17);m+=a;a*=.5f;x*=2.03f;z*=2.03f;}return t/m;}
inline float ridge(float x,float z,int o,u32 s){float a=1,t=0,m=0,p=1;for(int i=0;i<o;i++){float n=1-fabsf(ns(x,z,s+i*31));n*=n;t+=a*n*p;m+=a;p=cl(n*1.6f);a*=.5f;x*=2.05f;z*=2.05f;}return t/m;}
inline float vn3(float x,float y,float z,u32 s){int ix=floorf(x),iy=floorf(y),iz=floorf(z);float fx=x-ix,fy=y-iy,fz=z-iz;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);fz=fz*fz*(3-2*fz);
 auto H=[&](int a,int b,int c){return hf3(ix+a,iy+b,iz+c,s);};
 return 2*lerp(lerp(lerp(H(0,0,0),H(1,0,0),fx),lerp(H(0,1,0),H(1,1,0),fx),fy),lerp(lerp(H(0,0,1),H(1,0,1),fx),lerp(H(0,1,1),H(1,1,1),fx),fy),fz)-1;}
// ---------- NBT
struct NB{ string o; void b(int v){o.push_back((char)v);} void s(int v){b(v>>8);b(v);} void i(int v){b(v>>24);b(v>>16);b(v>>8);b(v);} void l(int64_t v){i((int)(v>>32));i((int)v);}
 void str(const string&t){s((int)t.size());o+=t;} void tag(int t,const string&n){b(t);str(n);}
 void I(const string&n,int v){tag(3,n);i(v);} void L(const string&n,int64_t v){tag(4,n);l(v);} void By(const string&n,int v){tag(1,n);b(v);} void Sh(const string&n,int v){tag(2,n);s(v);}
 void St(const string&n,const string&v){tag(8,n);str(v);} void C(const string&n){tag(10,n);} void E(){b(0);} void Li(const string&n,int t,int c){tag(9,n);b(t);i(c);}
 void Fl(const string&n,float v){tag(5,n);u32 u;memcpy(&u,&v,4);i((int)u);} void Db(const string&n,double v){tag(6,n);u64 u;memcpy(&u,&v,8);l((int64_t)u);} };
// ---------- region buffer
struct BE{int x,y,z;string nbt;};
extern u16* RB; extern int RX0,RZ0; extern vector<BE> RBE; extern int RW,RD; // origin and size
inline bool inR(int x,int z){return (unsigned)(x-RX0)<(unsigned)RW&&(unsigned)(z-RZ0)<(unsigned)RD;}
inline size_t ix(int x,int y,int z){return ((size_t)(y-YMIN)*RD+(z-RZ0))*RW+(x-RX0);}
inline void S(int x,int y,int z,u16 b){if(inR(x,z)&&(unsigned)(y-YMIN)<(unsigned)YH)RB[ix(x,y,z)]=b;}
inline u16 G(int x,int y,int z){if(inR(x,z)&&(unsigned)(y-YMIN)<(unsigned)YH)return RB[ix(x,y,z)];return 0;}
inline void SA(int x,int y,int z,u16 b){if(inR(x,z)&&(unsigned)(y-YMIN)<(unsigned)YH){u16&r=RB[ix(x,y,z)];if(!r)r=b;}}
void setBE(int x,int y,int z,function<void(NB&)> f);
void chest(int x,int y,int z,int face,const string&loot);
void spawner(int x,int y,int z,const string&mob);
void sign(int x,int y,int z,int rot16,const string&a,const string&b2,const string&c="",const string&d="");
void wsign(int x,int y,int z,int face,const string&a,const string&b2,const string&c="",const string&d="");
void cmdblock(int x,int y,int z,const string&cmd);void repcmd(int x,int y,int z,const string&cmd);
// ---------- global maps
extern float *Hm; extern u8 *Zn,*Bi,*Pt; extern int16_t *Dk; extern u8 *Oc;
inline int gi(int x,int z){return (z+OFF)*N+(x+OFF);}
inline bool inW(int x,int z){return (unsigned)(x+OFF)<(unsigned)N&&(unsigned)(z+OFF)<(unsigned)N;}
inline float HM(int x,int z){x=min(max(x,-OFF),OFF-1);z=min(max(z,-OFF),OFF-1);return Hm[gi(x,z)];}
inline int GY(int x,int z){return (int)floorf(HM(x,z));}
struct Str{int x0,z0,x1,z1;function<void()> f;}; extern vector<Str> SL;
inline void add(int x0,int z0,int x1,int z1,function<void()> f){SL.push_back({x0,z0,x1,z1,f});}
extern const int SM[NZ];
enum{P_NONE=0,P_STREET=1,P_PLAZA=2,P_YARD=3,P_ROAD=4,P_MOAT=5,P_LAVA=6,P_FIELD=7,P_KEEP=8};
struct Zone{const char*en;const char*th;int srf,tr;float r,ang;int tx,tz,ty,lx,lz,ly,bx,bz,by;}; extern Zone Z[NZ];
struct Sat{int x,z;float r;int zn;const char*en,*th;};extern const Sat SAT[NX+3]; // ดินแดนวงนอก
extern const int CR,LK; extern int CY; // เมืองหลวง / ขอบทะเลสาบ
inline float pw(float a,float b){return a<=1e-6f?0.f:powf(a,b);}
inline float sq(float a){return a*a;}
inline float RR(float x,float z){float a=fabsf(x),b=fabsf(z),m=max(a,b),n=min(a,b)/(m+1e-3f);n*=n;return m*powf(1+n*n*n,1/6.f);} // ขอบโลกสี่เหลี่ยมมุมมน
const float EDGE=2538; const int PZ=128,TPZ=152; // ลานวาร์ปกลางเมือง
