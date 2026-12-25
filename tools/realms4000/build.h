#pragma once
#include "core.h"
// กรอบพิกัดท้องถิ่น: a = ขวา, b = ลึกเข้าไป, หน้าบ้านหันทิศ r
struct Fr{int ox,oy,oz,r;void t(int a,int b,int&x,int&z)const{switch(r){case 0:x=ox+a;z=oz+b;break;case 1:x=ox-b;z=oz+a;break;case 2:x=ox-a;z=oz-b;break;default:x=ox+b;z=oz-a;}}
 void s(int a,int y,int b,u16 k)const{int x,z;t(a,b,x,z);S(x,oy+y,z,k);} void sa(int a,int y,int b,u16 k)const{int x,z;t(a,b,x,z);SA(x,oy+y,z,k);} int f(int l)const{return (l+r)&3;} const char*ax(bool b)const{return ((r&1)!=0)!=b?"z":"x";}};
u16 stair(const string&m,int f,bool top=false,const char*shape=nullptr);
u16 slab(const string&m,int t); // 0 bottom 1 top 2 double
u16 logb(const string&m,const char*axis);
struct Style{string found,wall,wall2,log,plank,roof,roofB,win,fence,door,floor,light;bool flat=false,snow=false,eave=false;};
extern Style ST[NZ];
struct CStyle{string wall,wall2,trim,roof,roofB,win,floor,carpet,light,pillar;string mob;};
extern CStyle CS[NZ];
void fillDown(int x,int y,int z,u16 b,int n=10);
void house(int cx,int cz,int y,int r,int w,int d,int fl,int st,u32 seed);
void rtower(int cx,int cz,int y,int r,int h,const CStyle&c,int coneH,bool crown=false);
void ringwall(int cx,int cz,int y,int R,int h,int th,const CStyle&c,int gates,int gw,float a0);
void castle(int cx,int cz,int y,int r,const CStyle&c,u32 seed,const char*name);
void bosstower(int cx,int cz,int y,const CStyle&c,int zi);
void gate(int cx,int cz,int y,int r,int tx,int ty,int tz,const char*en,const char*th,const CStyle&c);
void pagoda(int cx,int cz,int y,int tiers);
void torii(int cx,int cz,int y,int r,int w);
void pyramid(int cx,int cz,int y,int h);
void coliseum(int cx,int cz,int y,const CStyle*c=nullptr);
void worldtree(int cx,int cz,int y);
void island(int cx,int cy,int cz,float R,float D,int kind,u32 seed,int zn);
void giantsword(int cx,int cz,int y,int h,float tl,float dir,int col);
void chainlink(float x0,float y0,float z0,float x1,float y1,float z1);
void dragonbones(int cx,int cz,int y,float dir);
void skytemple(int cx,int cz,int y,int R,const CStyle&c);
void windmill(int cx,int cz,int y,int r);
void lighthouse(int cx,int cz,int y);
void ship(int cx,int cz,int y,int r,u32 seed);
void well(int cx,int cz,int y);
void stall(int cx,int cz,int y,int r,u32 seed);
void lamp(int cx,int cz,int y,const CStyle&c);
void fountain(int cx,int cz,int y,const CStyle&c,int R);
void ruins(int cx,int cz,u32 seed,const CStyle&c);
void bridgeRope(int x0,int y0,int z0,int x1,int y1,int z1);
void tree(int kind,int x,int y,int z,u32 seed);
int treeR(int kind);
enum{T_OAK,T_BIRCH,T_SPRUCE,T_CHERRY,T_DARK,T_PALM,T_JUNGLE,T_DEAD,T_MUSHR,T_MUSHB,T_CRYSTAL,T_ICE,T_CACTUS,T_BUSH,T_PINE,T_BOULDER,T_BASALT,T_GIANT};

void limb(float x0,float y0,float z0,float x1,float y1,float z1,float r0,float r1,u16 b,float sag=0);
void beaconAt(int x,int y,int z,const string&glass);
void palace(int cx,int cz,int y);
void dome(int cx,int cz,int y,int R,const CStyle&c,const string&d1,const string&d2,int minarets);
void statue(int cx,int cz,int y,float s,float dir,int kind);
void spire(int cx,int cz,int y,float r,int h,int col,bool beam);
void pylon(int cx,int cz,int y,int h,const CStyle&c);
void ziggurat(int cx,int cz,int y,int n);
void organ(int cx,int cz,int y,int r);
void maze(int cx,int cz,int y,int n,u32 seed,int kind);
void forge(int cx,int cz,int y,const CStyle&c);
void pier(int x,int z,int f,int len,int y,int sw);
void obelisk(int cx,int cz,int y,int h,const CStyle&c);
void garden(int cx,int cz,int y,int w,int d,u32 seed);
void ringarc(float cx,float cy,float cz,float R,float tx,float tz,int hw,u16 a,u16 b,u16 c,int gap);
void skyhold(int cx,int cz,int y);
