// แลนด์มาร์กตามแนวคลิปที่เจ้าของส่งมา (ออกแบบเอง)
#pragma once
#include "sculpt.h"
void cute(int cx,int cz,int y,int r,int w,int d,int fl,int pal,u32 sd);
void pierDrum(int cx,int cz,int y,int R,u32 sd);void pierTowers(int cx,int cz,int y,int R,int h,u32 sd);void archBridge(float x0,float z0,float y0,float x1,float z1,float y1,int hw);
void whaleBody(int cx,int cz,int yc);void whaleTown(int cx,int cz,int yb,int cloudY);void cloudSea(int cx,int cz,int y,int R);void airship(int cx,int cz,int y,bool ew,int pal);
struct Xm{int y0,H,N;float R0;float R(float t)const{return lerp(R0,13,powf(t,.9f));}int Y(float t)const{return y0+18+(int)(t*H);}};
void xmasTree(int cx,int cz,Xm m);void ornament(int x,int y,int z,float r,int pal);void present(int x,int z,int y,int s,int pal);void xmasStar(int cx,int cz,int y,float R);
struct Plt{int x,y,z;float r;};vector<Plt> treeCity(int cx,int cz,int y);extern const CStyle WG,GD,WR,DK,RK;
void sakCastle(int cx,int cz,int y);void gothic(int cx,int cz,int y,int r,int pal);void manor(int cx,int cz,int y,int r,int pal);void magicCircle(int cx,int cz,int y,float R);
void fruit(int kind,int cx,int cz,int y);void cliffMansion(int cx,int cz,int y,int base);void grandTreehouse(int cx,int cz,int y);
