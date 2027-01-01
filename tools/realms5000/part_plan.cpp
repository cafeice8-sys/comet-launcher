// ---------- ผังโลก 4096
void flat(int cx,int cz,int r,int bl,float y,int pt);void road(int,int,int,int,int);
struct Tw{int x,z,y,R,st;};static vector<Tw> TW;static vector<u8> Sty;
static const int SCOL[NZ]={0,1,2,3,4,5,0,0,5,6,4,3,6,3,0,5,4};
static int nh=0;
static bool clearA(int x0,int z0,int x1,int z1,float mx){float lo=1e9,hi=-1e9;for(int z=z0;z<=z1;z++)for(int x=x0;x<=x1;x++){if(!inW(x,z))return false;size_t k=gi(x,z);if(occ[k]||Pt[k]||Dk[k]||Oc[k])return false;lo=min(lo,Hm[k]);hi=max(hi,Hm[k]);}return lo>=SEA+1&&hi-lo<mx;}
static void res(int cx,int cz,float r,u8 p){for(int z=-(int)r;z<=r;z++)for(int x=-(int)r;x<=r;x++)if(hypotf(x,z)<=r&&inW(cx+x,cz+z)){size_t k=gi(cx+x,cz+z);occ[k]=1;Pt[k]=p;Dk[k]=0;Oc[k]=0;}}
static void soft(int cx,int cz,float r){for(int z=-(int)r;z<=r;z++)for(int x=-(int)r;x<=r;x++)if(hypotf(x,z)<=r&&inW(cx+x,cz+z))occ[gi(cx+x,cz+z)]=1;}
static void sty(int cx,int cz,float r,int st){for(int z=-(int)r;z<=r;z++)for(int x=-(int)r;x<=r;x++)if(hypotf(x,z)<=r&&inW(cx+x,cz+z))Sty[gi(cx+x,cz+z)]=st+1;}
static int GX[NZ+NX+NC],GZ[NZ+NX+NC],GH[NZ+NX+NC]; // จุดถึงของซุ้มวาร์ป
static void arrive(int i,int x,int z,int st){int y=(int)roundf(avgH(x,z,8));if(y<SEA+2)y=SEA+2;flat(x,z,11,10,y,-1);disk(x,z,11,P_PLAZA,true);sty(x,z,12,st);TW.push_back({x,z,y,11,st});GX[i]=x;GZ[i]=z+4;GH[i]=y+1;add(x-8,z-12,x+8,z+4,[=]{gate(x,z-4,y,2,0,73,TPZ,"Highkeep","กลับเมืองหลวง",CS[st]);});for(int s=-1;s<=1;s+=2)add(x+s*8-1,z+5,x+s*8+1,z+9,[=]{lamp(x+s*8,z+7,y,CS[st]);});}
// เมือง: wall 0 ไม่มีกำแพง 1 กำแพง ; big ใช้หอคอยและผังใหญ่
static void city(int cx,int cz,int ty,int R,int st,int wall,int fl,u32 sd,int mid){TW.push_back({cx,cz,ty,R,st});sty(cx,cz,R+10,st);
  disk(cx,cz,R+5,P_YARD,false);int ns=R>80?8:4;for(int q=0;q<ns;q++)street(cx,cz,q*2*PI/ns,8,(q&1)&&ns==8?R-6:R+6,(q&1)&&ns==8?2:3,P_STREET);for(float r=34;r<R-10;r+=25)ringst(cx,cz,r,2.2f,P_STREET);int pr=R>80?24:R>50?17:11;disk(cx,cz,pr,P_PLAZA,true);
  if(wall){for(int z=-R-8;z<=R+8;z++)for(int x=-R-8;x<=R+8;x++){float d=hypotf(x,z);if(d>R-7&&d<=R+6&&inW(cx+x,cz+z))occ[gi(cx+x,cz+z)]=1;}int H=R>100?14:R>70?11:8;add(cx-R-3,cz-R-3,cx+R+3,cz+R+3,[=]{ringwall(cx,cz,ty,R,H,4,CS[st],4,9,0);});
    for(int q=0;q<4;q++)for(int s=-1;s<=1;s+=2){float a=q*PI/2+s*10.f/R;int x=cx+roundf(sinf(a)*(R-1)),z=cz+roundf(-cosf(a)*(R-1));add(x-9,z-9,x+9,z+9,[=]{rtower(x,z,ty,R>80?5:4,H+11,CS[st],R>80?16:11);});}
    int m=R>80?8:4;for(int q=0;q<m;q++){float a=q*2*PI/m+PI/m;int x=cx+roundf(sinf(a)*(R-2)),z=cz+roundf(-cosf(a)*(R-2));add(x-9,z-9,x+9,z+9,[=]{rtower(x,z,ty,5,H+(q%2?9:4),CS[st],14);});}}
  add(cx-26,cz-26,cx+26,cz+26,[=]{if(mid==1)fountain(cx,cz,ty,CS[st],R>80?12:7);else if(mid==2)statue(cx,cz,ty,1.1f,PI,0);else if(mid==3)well(cx,cz,ty);else if(mid==4)tree(T_CHERRY,cx,ty+1,cz,sd);else if(mid==5)obelisk(cx,cz,ty,26,CS[st]);});
  if(mid)for(int s=0;s<(R>80?8:4);s++){float a=s*2*PI/(R>80?8:4)+PI/8;int x=cx+roundf(sinf(a)*(pr-2)),z=cz+roundf(cosf(a)*(pr-2));add(x-2,z-2,x+2,z+2,[=]{lamp(x,z,ty,CS[st]);});}(void)sd;(void)fl;}
static void fillCity(int cx,int cz,int ty,int R,int st,int fl,u32 sd,int towers){Rng q(sd);int n=0;for(int t=0;t<3000&&n<towers;t++){float a=q.f()*2*PI,r=20+q.f()*(R-34);int x=cx+sinf(a)*r,z=cz-cosf(a)*r;int R2=q.i(3,5);if(!freeR(x-R2-3,z-R2-3,x+R2+3,z+R2+3))continue;take(x-R2-3,z-R2-3,x+R2+3,z+R2+3);int h=R2*6+q.i(2,12);if(st==9)add(x-13,z-13,x+13,z+13,[=]{rtower(x,z,ty,R2,h-8,CS[st],R2*3);});else add(x-R2-5,z-R2-5,x+R2+5,z+R2+5,[=]{rtower(x,z,ty,R2,h,CS[st],R2*3+3);});n++;}
  nh+=fillHouses(cx,cz,ty,R-7,st,R*R*2,sd+1,fl,R>80);deco(cx,cz,ty,R-7,st,(int)(R*R*1.1f),sd+2);}
static int lvl(int x,int z,int r){return max((int)roundf(avgH(x,z,r)),SEA+4);}
static void hamlet(int x,int z,int R,int st,int wall,u32 sd,int mid,int tw=0){int y=lvl(x,z,R);flat(x,z,R+5,22,y,-1);city(x,z,y,R,st,wall,2,sd,mid);fillCity(x,z,y,R,st,2,sd,tw);}
static void trees(int cx,int cz,int r0,int r1,int n,int kind,u32 sd){Rng q(sd);for(int t=0,k=0;t<n*30&&k<n;t++){float a=q.f()*2*PI,r=r0+q.f()*(r1-r0);int x=cx+cosf(a)*r,z=cz+sinf(a)*r;if(!clearA(x-4,z-4,x+4,z+4,7))continue;take(x-4,z-4,x+4,z+4);int y=GY(x,z);u32 s=q.nx();add(x-13,z-13,x+13,z+13,[=]{tree(kind,x,y+1,z,s);});k++;}}
static vector<array<int,3>> RD_; // ปลายถนน
static void plan(){occ.assign((size_t)N*N,0);Sty.assign((size_t)N*N,0);
  // ===== 0 ราชธานี: เมืองล่าง + สะพานโค้ง + เมืองผา 3 ชั้น
  static CStyle CH=CS[0];{city(0,128,72,126,0,1,3,11,0);
    disk(0,128,56,P_PLAZA,true);add(-24,104,24,152,[=]{fountain(0,128,72,CS[0],13);statue(0,128,73,.85f,PI,0);});
    for(int i=1;i<NZ;i++){float a=(i-.5f)*2*PI/16;int gx=roundf(sinf(a)*47),gz=128+roundf(-cosf(a)*47);int f=fabsf(sinf(a))>fabsf(cosf(a))?(sinf(a)>0?3:1):(cosf(a)<0?0:2);add(gx-7,gz-7,gx+7,gz+7,[=]{gate(gx,gz,72,f,GX[i],GH[i],GZ[i],Z[i].en,Z[i].th,CS[SM[i]]);});}
    for(int i=0;i<16;i++){float a=i*2*PI/16;int x=roundf(sinf(a)*33),z=128+roundf(-cosf(a)*33);if(i%4)add(x-2,z-2,x+2,z+2,[=]{lamp(x,z,72,CS[0]);});}
    for(int j=0;j<NX;j++){int sx=j<4?84:-84,q=j%4;int gx=sx+(q&1?12:-12),gz=128+(q<2?-19:19);if(j%4==0){res(sx,128,27,P_PLAZA);add(sx-3,125,sx+3,131,[=]{obelisk(sx,128,72,12,CS[0]);});}add(gx-7,gz-7,gx+7,gz+7,[=]{gate(gx,gz,72,q<2?2:0,GX[NZ+j],GH[NZ+j],GZ[NZ+j],SAT[j].en,SAT[j].th,CS[j==0?15:j==1?18:j==2?17:j==3?19:j==4?9:j==5?20:11]);});}
    fillCity(0,128,72,126,0,3,21,7);
    // ชั้น 1
    auto tier=[&](int cz,int y,int R,int H){for(int z=-R-14;z<=R+14;z++)for(int x=-R-14;x<=R+14;x++){float d=hypotf(x,z);if(d<=R+12){size_t k=gi(x,cz+z);if(d<=R+3)Pt[k]=P_YARD;occ[k]=d>R-8;}}sty(0,cz,R+8,0);add(-R-4,cz-R-4,R+4,cz+R+4,[=]{ringwall(0,cz,y,R,H,4,CS[0],2,11,PI);});};
    tier(-300,102,196,12);tier(-318,124,120,11);tier(-330,148,70,9);
    ringst(0,-300,170,2.6f,P_STREET);ringst(0,-300,144,2.4f,P_STREET);for(int i=0;i<16;i++)street(0,-300,i*PI/8,134,186,2,P_STREET);street(0,-300,PI,128,200,7,P_STREET);disk(0,-133,24,P_PLAZA,true);ringst(0,-318,97,2.6f,P_STREET);street(0,-318,PI,76,122,6,P_STREET);disk(0,-218,13,P_PLAZA,true);
    TW.push_back({0,-133,102,24,0});TW.push_back({0,-218,124,13,0});TW.push_back({0,-330,148,70,0});for(int z=-70;z<=70;z++)for(int x=-70;x<=70;x++)if(hypotf(x,z)<66){size_t k=gi(x,-330+z);Pt[k]=P_PLAZA;occ[k]=1;}
    for(int k=0;k<8;k++){for(int s=-1;s<=1;s+=2){float a=PI-s*(k+.5f)*.30f-.0f;if(fabsf(a-PI)<.2f)a=PI-s*.2f;int x=roundf(sinf(a)*195),z=-300+roundf(-cosf(a)*195);add(x-11,z-11,x+11,z+11,[=]{rtower(x,z,102,6,k%2?24:32,CS[0],19);});}}
    for(int k=0;k<6;k++)for(int s=-1;s<=1;s+=2){float a=PI-s*(k*.5f+.22f);int x=roundf(sinf(a)*119),z=-318+roundf(-cosf(a)*119);add(x-10,z-10,x+10,z+10,[=]{rtower(x,z,124,5,k%2?22:30,CS[0],17);});}
    for(int k=0;k<5;k++)for(int s=-1;s<=1;s+=2){float a=PI-s*(k*.62f+.26f);int x=roundf(sinf(a)*69),z=-330+roundf(-cosf(a)*69);add(x-9,z-9,x+9,z+9,[=]{rtower(x,z,148,4,20+k%2*8,CS[0],15);});}
    add(-62,-392,62,-268,[=]{castle(0,-330,149,2,CS[0],77,"ปราสาทไฮคีป Highkeep");});
    add(-26,-160,26,-106,[=]{fountain(0,-133,102,CS[0],9);});
    for(int s=-1;s<=1;s+=2){int x=s*98,z=-212;disk(x,z,0,0,false);(void)z;}
    add(-14,-112,14,16,[=]{viaduct(0,6,72,0,-104,102,6);});add(-12,-206,12,-150,[=]{viaduct(0,-152,102,0,-204,124,5);});add(-12,-272,12,-224,[=]{viaduct(0,-226,124,0,-268,148,5);});
    for(int z=-272;z<=16;z++)for(int x=-10;x<=10;x++)if((z>-108&&z<8)||(z<-150&&z>-206)||z<-224)occ[gi(x,z)]=1;
    trees(0,-318,78,112,18,T_CHERRY,43);nh+=fillHouses(0,-318,124,111,0,22000,41,3,true);deco(0,-318,124,111,0,9000,42);soft(0,-318,126);
    nh+=fillHouses(0,-300,102,187,0,40000,31,3,true);deco(0,-300,102,187,0,16000,32);
    }
  // ===== 1 ดาบน้ำแข็ง
  {int y=lvl(0,-1300,90);res(0,-1300,128,P_NONE);frostBlade(0,-1300,y);hamlet(-215,-1130,52,1,1,101,1,2);arrive(1,-30,-1140,1);RD_.push_back({1,-30,-1126});}
  // ===== 2 หุบเขาใบไม้แดง: เมืองเจดีย์ + น้ำตก
  {int x=820,z=-1120;int y=lvl(x,z,60);flat(x,z,100,40,y,-1);city(x,z,y,94,9,0,3,201,4);auto pg=[&](int a,int b,int t){res(x+a,z+b,22,P_YARD);add(x+a-26,z+b-26,x+a+26,z+b+26,[=]{pagoda(x+a,z+b,y,t);});};pg(0,-62,7);pg(-60,34,4);pg(62,30,5);fillCity(x,z,y,94,9,3,205,0);
    for(int k=0;k<9;k++){int zz=z+100+k*7;add(x-8,zz-3,x+8,zz+3,[=]{torii(x,zz,GY(x,zz),0,4);});}
    int wx=1040,wz=-1330;int by=lvl(wx,wz+60,24);flat(wx,wz+48,44,30,by,-1);res(wx,wz,66,P_NONE);soft(wx,wz+52,34);waterfallCliff(wx,wz);int py=lvl(960,-1235,16)+2;flat(960,-1235,20,16,py,-1);res(960,-1235,22,P_YARD);add(934,-1261,986,-1209,[=]{pagoda(960,-1235,py,5);});arrive(2,790,-985,9);RD_.push_back({2,790,-970});
    int zy=lvl(620,-1300,20);flat(620,-1300,24,18,zy,-1);res(620,-1300,24,P_YARD);add(594,-1326,646,-1274,[=]{pagoda(620,-1300,zy,6);});}
  // ===== 3 ทะเลสาบซากุระ
  {int y=GY(760,-470);res(760,-470,58,P_NONE);greatCherry(760,-470,y);for(int s=0;s<2;s++){int zz=s?-470+62:-470-62;(void)zz;}add(752,-416,768,-310,[=]{for(int z=-412;z<=-314;z++)for(int x=-5;x<=5;x++){float t=(z+412)/98.f;int yy=66+(int)roundf(8*sinf(t*PI));bool e=abs(x)==5;S(760+x,yy,z,e?BL("red_concrete"):((z&3)==0?BL("stripped_dark_oak_wood[axis=x]"):BL("dark_oak_planks")));S(760+x,yy-1,z,e?BL("red_concrete"):0);if(e){S(760+x,yy+1,z,BL("dark_oak_fence"));if((z+412)%12==0){S(760+x,yy+1,z,BL("red_concrete"));S(760+x,yy+2,z,BL("red_concrete"));S(760+x,yy+3,z,BL("reddensstonelantern:small_stone_lantern_light"));for(int k=2;yy-k>44;k++)S(760+x,yy-k,z,BL("red_concrete"));}}for(int k=1;k<7;k++)if(!e)S(760+x,yy+k,z,0);}});
    for(int k=0;k<4;k++){int zz=-304+k*9;add(748,zz-3,772,zz+3,[=]{torii(760,zz,GY(760,zz),0,4);});}
    hamlet(545,-395,48,9,0,301,4);hamlet(930,-640,44,9,0,311,1);arrive(3,760,-262,9);RD_.push_back({3,760,-247});}
  // ===== 4 ขุนเขามังกรฟ้า
  {for(int z=-150;z<=150;z++)for(int x=-150;x<=150;x++){float d=hypotf(x,z);if(d<150){float&h=Hm[gi(1420+x,-430+z)];h=lerp(min(h,71.f+ns(x/20.f,z/20.f,5)*2),h,ss(105,150,d));}}res(1420,-430,112,P_NONE);karstDragon(1420,-430);hamlet(1215,-590,46,9,0,401,4);int py=lvl(1420,-255,22);flat(1420,-255,26,20,py,-1);res(1420,-255,26,P_YARD);add(1392,-283,1448,-227,[=]{pagoda(1420,-255,py,5);});arrive(4,1300,-300,9);RD_.push_back({4,1300,-285});}
  // ===== 5 ผาแดง: สะพานโครงไม้
  {hamlet(1330,560,56,10,1,501,1,2);int zb=360;float hl=0,hr=0;for(int k=0;k<40;k++){hl=max(hl,HM(1480-150+k,zb));hr=max(hr,HM(1480+110+k,zb));}int y=(int)cl(min(hl,hr),104,128);int x0=1480,x1=1480;while(x0>1250&&HM(x0,zb)<y-.6f)x0--;while(x1<1720&&HM(x1,zb)<y-.6f)x1++;fprintf(stderr,"trestle %d..%d y%d\n",x0,x1,y);flat(x0-10,zb,13,14,y,-1);flat(x1+10,zb,13,14,y,-1);int a=x0-6,b=x1+6;for(int x=a-6;x<=b+6;x++)for(int z=zb-7;z<=zb+7;z++)occ[gi(x,z)]=1;add(a-6,zb-8,b+6,zb+8,[=]{trestle(a,zb,b,zb,y);});arrive(5,1290,430,10);RD_.push_back({5,1290,445});}
  // ===== 6 ทะเลทรายหัวกะโหลก
  {int y=lvl(1150,1180,70);flat(1150,1184,84,30,y,-1);res(1150,1184,80,P_KEEP);skullTemple(1150,1180,y);dragonSkull(1420,1010,GY(1420,1010),2.2f,1.7f);soft(1420,1010,70);
    {int x=850,z=1290;int yy=lvl(x,z,70);flat(x,z,86,26,yy,-1);city(x,z,yy,80,4,1,2,601,1);int X=x-42,ZZ=z-36;res(X,ZZ,20,P_YARD);add(X-34,ZZ-34,X+34,ZZ+34,[=]{dome(X,ZZ,yy,10,CS[4],"gold_block","cut_sandstone",4);});fillCity(x,z,yy,80,4,2,602,4);}
    int py=lvl(1420,1370,50);flat(1420,1370,54,24,py,-1);res(1420,1370,54,P_KEEP);add(1372,1322,1468,1418,[=]{pyramid(1420,1370,py,40);});arrive(6,1150,1310,4);RD_.push_back({6,1150,1325});}
  // ===== 7 ทุ่งกระดูก
  {int y=GY(880,520);flat(880,520,62,30,y,-1);res(880,520,62,P_NONE);dragonSkull(880,520,y,.6f,3.1f);soft(840,440,80);hamlet(1030,650,42,11,0,701,3);arrive(7,790,650,4);RD_.push_back({7,790,665});}
  // ===== 8 ทุ่งทอง + เมืองท่า + เทวี
  {int hx=310,hz=1300;while(hz<1950&&HM(hx,hz+70)>SEA-1)hz++;hz=min(hz,1700);int y=66;flat(hx,hz-30,104,34,y,-1);for(int zz=hz+60;zz<hz+270;zz++)for(int e=-190;e<=190;e++)if(inW(hx+e,zz)){float w=165+ns(zz/40.f,3,5)*22-(zz-hz-60)*.12f;float dp=min((float)(zz-hz-72)+ns((hx+e)/22.f,zz/22.f,6)*7,w-fabsf(e));if(dp<-6)continue;float&h=Hm[gi(hx+e,zz)];h=min(h,dp<0?SEA+2.5f:max(47.f,SEA-.6f-dp*.75f));}city(hx,hz-30,y,98,8==8?14:0,0,3,801,1);fprintf(stderr,"harbour %d %d\n",hx,hz);
    for(int k=0;k<5;k++){int x=hx-72+k*36,z0=hz+68;add(x-6,z0-2,x+6,z0+46,[=]{pier(x,z0,2,42,SEA+2,0);});if(k%2==0&&k<4)add(x+18-26,z0+8,x+18+26,z0+60,[=]{ship(x+18,z0+36,SEA+1,0,k*7+3);});}
    fillCity(hx,hz-30,y,98,14,3,805,3);
    int ax=-190,az=1300;while(az<1950&&HM(ax,az+60)>SEA+1)az++;az-=20;flat(ax,az,40,60,84,-1);res(ax,az,40,P_KEEP);soft(ax,az,95);angelStatue(ax,az,85,PI*0+0.f,1.15f);fprintf(stderr,"angel %d %d\n",ax,az);
    int lx=hx+150,lz=hz-10;while(lz<1950&&HM(lx,lz)>SEA+2)lz++;lz-=12;int ly=lvl(lx,lz,8);flat(lx,lz,10,8,ly,-1);res(lx,lz,11,P_KEEP);add(lx-10,lz-10,lx+10,lz+10,[=]{lighthouse(lx,lz,ly);});
    hamlet(-290,1010,46,0,0,811,3);hamlet(240,1010,48,16,0,821,1);hamlet(560,1180,46,0,0,831,3);hamlet(-330,1260,42,16,0,841,3);arrive(8,hx-20,hz-160,14);RD_.push_back({8,hx-20,hz-145});}
  // ===== 9 พงไพรเทวาลัย
  {int x=-780,z=1180;int y=lvl(x,z,70);flat(x,z,80,30,y,-1);res(x,z,78,P_KEEP);add(x-74,z-74,x+74,z+74,[=]{ziggurat(x,z,y,11);});for(int k=0;k<4;k++){int X=x+(k&1?88:-88),ZZ=z+(k&2?88:-88);int g=lvl(X,ZZ,6);res(X,ZZ,9,P_KEEP);add(X-9,ZZ-9,X+9,ZZ+9,[=]{obelisk(X,ZZ,g,26,CS[3]);});}
    res(Z[9].lx,Z[9].lz,168,P_NONE);{int a=Z[9].lx,b=Z[9].lz,yy=Z[9].ly;add(a-166,b-166,a+166,b+166,[=]{sinkhole(a,b,yy);});}hamlet(-450,1310,46,11,0,901,3);hamlet(-1010,1330,42,11,0,911,3);arrive(9,-780,1330,3);RD_.push_back({9,-780,1345});}
  // ===== 10 ผากระซิบ
  {Rng q(1010);int n=0;vector<array<int,2>> v;for(int t=0;t<4000&&n<13;t++){int x=-1450+q.i(-190,190),z=740+q.i(-240,240);if(HM(x,z)<SEA+4||hypotf(x+960,z-640)<230||hypotf(x+1300,z-610)<74||hypotf(x+1280,z-860)<96)continue;bool ok=true;for(auto&o:v)if(hypotf(o[0]-x,o[1]-z)<86)ok=false;if(!ok)continue;v.push_back({x,z});int y=GY(x,z);int nl=n<5?q.i(17,21):q.i(8,14);float r=n<5?33:q.i(17,25);u32 s=q.nx();soft(x,z,r*1.2f);int m=r*1.9f+6;add(x-m,z-m,x+m,z+m,[=]{whisperTower(x,z,y,nl,r,s);});n++;}v.clear();for(int t=0,m2=0;t<4000&&m2<10;t++){int x=-1960+q.i(-190,190),z=1010+q.i(-190,200);if(HM(x,z)<SEA+4||RR(x,z)>2230)continue;bool ok=true;for(auto&o:v)if(hypotf(o[0]-x,o[1]-z)<84)ok=false;if(!ok)continue;v.push_back({x,z});int y=GY(x,z);int nl=m2<4?q.i(17,22):q.i(8,14);float r=m2<4?34:q.i(17,25);u32 s=q.nx();soft(x,z,r*1.2f);int m=r*1.9f+6;add(x-m,z-m,x+m,z+m,[=]{whisperTower(x,z,y,nl,r,s);});m2++;}hamlet(-1280,860,44,16,0,1001,3);arrive(10,-1300,610,16);RD_.push_back({10,-1300,625});}
  // ===== 11 แดนเถ้าถ่าน
  {for(int z=-120;z<=120;z++)for(int x=-120;x<=120;x++){float d=hypotf(x,z);float&h=Hm[gi(-1400+x,-130+z)];if(d<120)h=lerp(74+ns(x/14.f,z/14.f,3)*2,h,ss(70,120,d));}res(-1400,-130,84,P_NONE);titan(-1400,-130,74,2.2f);
    {int y=lvl(-1190,-240,12);res(-1190,-240,34,P_NONE);redSpire(-1190,-240,y);}{int y=lvl(-1210,110,40);flat(-1210,110,62,24,y,-1);res(-1210,110,64,P_NONE);hellCages(-1210,110,y);}
    {int x=-1480,z=-350;int y=lvl(x,z,40);flat(x,z,56,24,y,-1);res(x,z,56,P_KEEP);add(x-58,z-58,x+58,z+58,[=]{forge(x,z,y,CS[2]);});}hamlet(-1060,-60,48,2,1,1101,5,2);arrive(11,-1130,-140,2);RD_.push_back({11,-1130,-125});}
  // ===== 12 ป่ามืดเรเวนโฮลด์
  {int x=-820,z=-900;int y=lvl(x,z,120);flat(x,z,150,46,y,-1);city(x,z,y,142,10,1,3,1201,2);res(x,z-72,0,0);for(int b=-62;b<=54;b++)for(int a=-37;a<=37;a++){size_t k=gi(x+a,z-72+b);occ[k]=1;Pt[k]=P_PLAZA;}cathedral(x,z-72,y);fillCity(x,z,y,142,10,3,1205,6);{int X=-560,ZZ=-1130;int yy=lvl(X,ZZ,50);flat(X,ZZ,60,30,yy,-1);res(X,ZZ,58,P_KEEP);add(X-62,ZZ-62,X+62,ZZ+62,[=]{castle(X,ZZ,yy+1,2,CS[5],1207,"ปราสาทเรเวน Raven Keep");});}arrive(12,-820,-715,5);RD_.push_back({12,-820,-700});}
  // ===== 13 ขอบเหวอเวจี
  {res(-1540,-1130,120,P_NONE);abyssDragon(-1540,-1130,lvl(-1540,-1130,60));Rng q(1300);vector<array<int,2>> v;for(int t=0,n=0;t<3000&&n<12;t++){float a=q.f()*2*PI,r=130+q.f()*190;int x=-1500+cosf(a)*r,z=-1130+sinf(a)*r*1.1f;if(!inW(x,z)||HM(x,z)<SEA+6||Zn[gi(x,z)]!=13)continue;bool ok=clearA(x-12,z-12,x+12,z+12,16);for(auto&o:v)if(hypotf(o[0]-x,o[1]-z)<62)ok=false;if(!ok)continue;v.push_back({x,z});soft(x,z,14);int y=GY(x,z)-2,h=q.i(44,96);u32 s=q.nx();add(x-17,z-17,x+17,z+17,[=]{purpurSpire(x,z,y,h,s);});n++;}arrive(13,-1330,-1080,8);RD_.push_back({13,-1330,-1065});}
  // ===== 14 สวนภูต
  {int x=-520,z=400;int y=lvl(x,z,40);flat(x,z,50,34,y,-1);res(x,z,46,P_KEEP);fairyTemple(x,z,y);Rng q(1400);for(int k=0,n=0;k<400&&n<7;k++){float a=q.f()*2*PI,r=80+q.f()*120;int X=x+cosf(a)*r,ZZ=z+sinf(a)*r;if(!clearA(X-12,ZZ-12,X+12,ZZ+12,9))continue;int yy=lvl(X,ZZ,8);flat(X,ZZ,10,8,yy,-1);soft(X,ZZ,13);add(X-12,ZZ-12,X+12,ZZ+12,[=]{gazebo(X,ZZ,yy);});n++;}
    hamlet(-650,520,42,12,0,1401,4);arrive(14,-520,490,12);RD_.push_back({14,-520,505});for(int k=0;k<9;k++){float a=q.f()*2*PI,r=60+q.f()*170;int X=x+cosf(a)*r,ZZ=z+sinf(a)*r;int yy=118+q.i(0,70);float R=q.i(9,17);int p=k%5;int m=R+5;add(X-m,ZZ-m,X+m,ZZ+m,[=]{balloon(X,ZZ,yy,R,p,false);});}}
  // ===== 15 เกาะดาบม่วง
  {res(1690,-1560,92,P_NONE);violetBlade(1690,-1560,GY(1690,-1560));int gx=1622,gz=-1488;if(HM(gx,gz)<SEA+3)flat(gx,gz,14,12,67,-1);arrive(15,gx,gz,8);}
  // ===== 16 เนินดาบศักดิ์สิทธิ์
  {res(330,610,130,P_NONE);holyBlade(330,610);hamlet(500,760,44,16,0,1601,1);arrive(16,330,765,0);RD_.push_back({16,330,780});}
  // ลานประลองโบราณ
  {int x=-590,z=-330;int y=lvl(x,z,120);flat(x,z,142,44,y,-1);res(x,z,144,P_NONE);add(x-170,z-170,x+170,z+170,[=]{ancientArena(x,z,y);});}
#include "newlands.inc"
#include "clips.inc"
  for(auto&t:TW)(void)t;fprintf(stderr,"houses %d\n",nh);}
static void lineRoad(int ax,int az,int bx,int bz,int hw){road(ax,az,bx,bz,hw);}
static void roads(){const int gW[2]={-134,128},gE[2]={134,128},gS[2]={0,262};
  auto P=[&](int i){for(auto&r:RD_)if(r[0]==i)return r;return array<int,3>{0,0,262};};auto R=[&](int a,int b,int hw){auto p=P(a),q=P(b);lineRoad(p[1],p[2],q[1],q[2],hw);};auto C=[&](const int*g,int i,int hw){auto p=P(i);lineRoad(g[0],g[1],p[1],p[2],hw);};
  C(gS,16,4);C(gS,8,4);C(gW,14,4);C(gW,12,4);C(gE,3,4);C(gE,7,4);
  R(3,2,3);R(3,4,3);R(7,5,3);R(7,6,3);R(2,1,3);R(12,1,3);R(12,13,3);R(12,11,3);R(14,11,3);R(14,9,3);R(9,10,3);R(8,9,3);R(8,6,3);R(5,4,3);R(10,14,3);R(16,8,3);R(16,7,3);R(5,6,3);
  R(17,5,3);R(17,7,3);R(18,9,3);R(18,8,3);R(19,12,3);R(19,1,3);R(20,1,3);R(20,2,3);R(21,2,3);R(21,20,3);R(22,6,3);R(23,11,3);R(23,10,3);
  {const int q=NZ+NX;R(q,14,3);R(q+1,18,3);R(q+1,10,3);R(q+3,20,3);R(q+3,1,3);R(q+4,22,3);R(q+5,4,3);R(q+6,4,3);R(q+6,q+5,3);R(q+7,9,3);R(q+8,1,3);R(q+9,19,3);R(q+10,20,3);R(q+10,21,3);}
  // ต่อถนนเข้าหมู่บ้าน
  for(size_t i=0;i<TW.size();i++){auto&t=TW[i];if(t.R<40||t.y==102||t.y==124||t.y==148||t.x==0||(t.y>90&&(t.R==66||t.R==46||t.R==150||t.R==142||t.R==132||t.R==104||t.R==100||t.R==88)))continue;int b=-1,bx=0,bz=0;float bd=1e9;for(int z=-500;z<=500;z+=6)for(int x=-500;x<=500;x+=6){int X=t.x+x,ZZ=t.z+z;if(inW(X,ZZ)&&Pt[gi(X,ZZ)]==P_ROAD){float d=hypotf(x,z);if(d<bd){bd=d;bx=X;bz=ZZ;b=1;}}}if(b<0)continue;float a=atan2f(bx-t.x,-(bz-t.z));int q=(int)roundf(a/(PI/2));float qa=q*PI/2;lineRoad(t.x+roundf(sinf(qa)*(t.R+8)),t.z+roundf(-cosf(qa)*(t.R+8)),bx,bz,2);}
}
// ไร่นา กระท่อม ซากปรัก คริสตัล เกาะลอย บอลลูน เรือ
static void plan2(){Rng q(55);const char*cr[4]={"wheat[age=7]","carrots[age=7]","wheat[age=7]","wheat[age=5]"};int nf=0,nw=0,nr=0,nc=0,ns=0,nk=0,ni=0,nb=0;
  auto field=[&](int x,int z){int w=q.i(9,17),d=q.i(7,14);if(!clearA(x-w-1,z-d-1,x+w+1,z+d+1,4.f))return;float s=0;int n=0;for(int b=-d;b<=d;b++)for(int e=-w;e<=w;e++){s+=HM(x+e,z+b);n++;}int y=(int)(s/n);int c=q.i(0,3);for(int b=-d;b<=d;b++)for(int e=-w;e<=w;e++){size_t k=gi(x+e,z+b);Hm[k]=y+.5f;Pt[k]=P_FIELD;occ[k]=1;}string crop=cr[c];nf++;
    add(x-w,z-d,x+w,z+d,[=]{for(int b=-d;b<=d;b++)for(int e=-w;e<=w;e++){bool ed=abs(b)==d||abs(e)==w;S(x+e,y,z+b,ed?BL("grass_block"):(e%7==0?BL("water[level=0]"):BL("farmland[moisture=7]")));if(ed){if(!(b==d&&abs(e)<2))S(x+e,y+1,z+b,BL("oak_fence"));if(abs(b)==d&&abs(e)==w)S(x+e,y+2,z+b,BL("lantern[hanging=false]"));}else if(e%7!=0)S(x+e,y+1,z+b,B(crop));}});};
  auto fields=[&](int x,int z,int r0,int r1,int n){for(int t=0;t<n;t++){float a=q.f()*2*PI,r=r0+q.f()*(r1-r0);field(x+sinf(a)*r,z+cosf(a)*r);}};auto mill=[&](int x,int z,int r0,int r1,int n){int m=0;for(int t=0;t<400&&m<n;t++){float a=q.f()*2*PI,r=r0+q.f()*(r1-r0);int X=x+sinf(a)*r,ZZ=z+cosf(a)*r;if(!clearA(X-9,ZZ-9,X+9,ZZ+9,5))continue;take(X-9,ZZ-9,X+9,ZZ+9);int y=GY(X,ZZ),rr=q.i(0,3);add(X-15,ZZ-15,X+15,ZZ+15,[=]{windmill(X,ZZ,y,rr);});m++;nw++;}};
  mill(60,1080,100,330,9);mill(-820,-900,165,230,2);for(auto&t:TW){int zn=Zn[gi(t.x,t.z)];if(zn==8&&t.R>30){mill(t.x,t.z,t.R+14,t.R+60,1);fields(t.x,t.z,t.R+16,t.R+110,130);}else if((zn==0||zn==16||zn==12||zn==14||zn==7)&&t.R>30&&t.y<100)fields(t.x,t.z,t.R+16,t.R+80,zn==0?60:34);}
  fields(60,1080,0,400,700);
  vector<int> rc;for(int z=-2420;z<2420;z+=5)for(int x=-2420;x<2420;x+=5)if(Pt[gi(x,z)]==P_ROAD)rc.push_back(gi(x,z));fprintf(stderr,"road cells %zu\n",rc.size());
  for(int t=0;t<260000&&nc<175;t++){int k=rc[q.nx()%rc.size()];int f=q.i(0,3);int x=k%N-OFF+DX[f]*q.i(11,26),z=k/N-OFF+DZ[f]*q.i(11,26);if(!inW(x,z)||!clearA(x-9,z-9,x+9,z+9,4.5f))continue;int zn=Zn[gi(x,z)];if(zn==13||zn==15)continue;int y=GY(x,z);take(x-9,z-9,x+9,z+9);for(int b=-9;b<=9;b++)for(int e=-9;e<=9;e++)Hm[gi(x+e,z+b)]=lerp(y+.5f,HM(x+e,z+b),ss(7,9.5f,max(abs(e),abs(b))));addHouse(x,z,y,(f+2)&3,q.i(3,4)*2+1,q.i(8,11),q.i(1,2),zn==12?10:SM[zn],q.nx());nc++;}nh+=nc;
  for(int t=0;t<500000&&nr<100;t++){int x=q.i(-2260,2260),z=q.i(-2260,2260);if(!clearA(x-12,z-12,x+12,z+12,9))continue;take(x-12,z-12,x+12,z+12);int zn=Zn[gi(x,z)];u32 s=q.nx();int k=q.i(0,5);int y=GY(x,z);if(k<3)add(x-13,z-13,x+13,z+13,[=]{ruins(x,z,s,CS[SM[zn]]);});else if(k==3)add(x-34,z-34,x+34,z+34,[=]{statue(x,z,y,.9f,(s&7)*.8f,s>>4&1);});else if(k==4)add(x-9,z-9,x+9,z+9,[=]{rtower(x,z,y,5,24+s%14,CS[SM[zn]],15);});else add(x-9,z-9,x+9,z+9,[=]{obelisk(x,z,y,20+s%14,CS[SM[zn]]);});nr++;}
  // คริสตัลหลากสีตามดินแดน
  static const vector<int> CP[NZ]={{0,3},{8,0},{5,4},{9,6},{1,2},{4,10},{3,4},{3,5},{3,2},{2,1},{1,2,8},{5,7,4},{6,0},{6,7,9},{9,2,1,6},{6,9},{3,4}};
  for(int t=0;t<600000&&nk<320;t++){int x=q.i(-2360,2360),z=q.i(-2360,2360);if(!inW(x,z))continue;int zn=Zn[gi(x,z)];if((zn==0||zn==8)&&q.f()<.85f)continue;bool big=nk<96;float s=big?q.i(13,25):q.i(4,11);int r=s*.35f+3;if(!clearA(x-r,z-r,x+r,z+r,big?12:8))continue;take(x-r,z-r,x+r,z+r);int p=CP[zn][q.nx()%CP[zn].size()];int y=GY(x,z);u32 sd=q.nx();int m=s*1.2f+4;add(x-m,z-m,x+m,z+m,[=]{crystal(x,z,y,s,p,sd);});nk++;
    if(big)for(int e=0;e<3;e++){int X=x+q.i(-16,16),ZZ=z+q.i(-16,16);if(!clearA(X-3,ZZ-3,X+3,ZZ+3,8))continue;take(X-2,ZZ-2,X+2,ZZ+2);float s2=q.i(4,8);int y2=GY(X,ZZ);u32 sd2=q.nx();add(X-14,ZZ-14,X+14,ZZ+14,[=]{crystal(X,ZZ,y2,s2,p,sd2);});}}
  // เกาะลอยฟ้า + น้ำตก กระจายหลวมๆ
  vector<array<float,3>> is;for(int t=0;t<300000&&ni<50;t++){int x=q.i(-2160,2160),z=q.i(-2160,2160);float R=ni<17?q.i(28,42):q.i(12,24);if(hypotf(x,z+100)<430+R)continue;int yy=q.i(168,236);int zn=Zn[gi(x,z)];if(zn==1||zn==11||zn==15)continue;float mh=0;for(int k=0;k<9;k++)mh=max(mh,HM(x+(k%3-1)*R*.8f,z+(k/3-1)*R*.8f));if(mh+R*.9f+30>yy)continue;static const int LM[][3]={{0,-1300,200},{820,-1120,170},{1040,-1330,130},{760,-470,190},{1420,-430,210},{1150,1180,250},{880,520,150},{-190,1610,230},{310,1580,210},{-780,1180,140},{-960,640,220},{-1400,-130,190},{-820,-900,210},{-1540,-1130,230},{-520,400,260},{330,610,220},{-590,-330,200},{-1450,740,330},{-560,-1130,110},{1690,-1560,250},{2010,190,230},{-1290,1730,240},{-930,-1850,240},{470,-1960,220},{1130,-1840,150},{1940,1880,190},{-2030,320,220},{-1960,1010,300},{60,2085,270},{-1760,1500,170},{-1940,-1440,330},{-130,-1930,170},{1600,1906,130},{1930,-960,230},{1560,-800,130},{-330,1540,130},{-240,-1600,120},{-1500,-1960,120},{820,-2000,120},{-830,1580,210}};bool ok=true;for(auto&l:LM)if(hypotf(l[0]-x,l[1]-z)<l[2]+R)ok=false;for(auto&o:is)if(hypotf(o[0]-x,o[1]-z)<(o[2]+R)*1.6f+60)ok=false;if(!ok)continue;is.push_back({(float)x,(float)z,R});u32 s=q.nx();int m=R*1.45f+9;int ty=R>=28?q.i(0,3):5;int st=SM[zn];add(x-m,z-m,x+m,z+m,[=]{island(x,yy,z,R,R*.95f,ty<=1?2:1,s,st);});
    if(ty==0)add(x-24,z-24,x+24,z+24,[=]{pagoda(x,z,yy,yy>225?3:5);});else if(ty==1){int r2=R*.5f;add(x-r2-2,z-r2-2,x+r2+2,z+r2+2,[=]{skytemple(x,z,yy,r2,CS[st]);});}else if(ty==2)add(x-14,z-14,x+14,z+14,[=]{rtower(x,z,yy,7,max(18,min(48,296-yy-34)),CS[st],24);});else if(ty==3){float cs=min(26.f,(312.f-yy)*.8f);int p=CP[zn][0];add(x-34,z-34,x+34,z+34,[=]{crystal(x,z,yy,cs,p,s);});}ni++;}
  for(int t=0;t<14000&&nb<24;t++){int x=q.i(-2100,2100),z=q.i(-2100,2100);int zn=Zn[gi(x,z)];if(!(zn==0||zn==8||zn==16||zn==14||zn==7)||hypotf(x,z)<200||hypotf(x,z+300)<240)continue;int yy=q.i(130,205);float R=q.i(10,18);bool ok=true;for(auto&o:is)if(hypotf(o[0]-x,o[1]-z)<o[2]+R+30)ok=false;if(hypotf(x-330,z-610)<130||hypotf(x+520,z-400)<230||hypotf(x+190,z-1610)<170||hypotf(x+1290,z-1730)<190||hypotf(x+1940,z+1440)<330||hypotf(x+830,z-1580)<200||hypotf(x+130,z+1930)<140||hypotf(x-60,z-2085)<280)ok=false;if(!ok||HM(x,z)+40>yy)continue;int p=nb%5;int m=R+5;is.push_back({(float)x,(float)z,R+60});add(x-m,z-m,x+m,z+m,[=]{balloon(x,z,yy,R,p,false);});nb++;}
  for(int t=0;t<200000&&ns<60;t++){int x=q.i(-2460,2460),z=q.i(-2460,2460);bool ok=RR(x,z)<2470;for(int k=0;k<49&&ok;k++){int X=x+(k%7-3)*8,ZZ=z+(k/7-3)*8;if(!inW(X,ZZ)||HM(X,ZZ)>54||Dk[gi(X,ZZ)]||occ[gi(X,ZZ)]||hypotf(X,ZZ)<900)ok=false;}if(!ok)continue;take(x-24,z-24,x+24,z+24);u32 s=q.nx();int r4=q.i(0,3);add(x-30,z-30,x+30,z+30,[=]{ship(x,z,SEA+1,r4,s);});ns++;}
  fprintf(stderr,"fields %d mills %d ruins %d cottages %d crystals %d islands %d balloons %d ships %d | houses %d structs %zu\n",nf,nw,nr,nc,nk,ni,nb,ns,nh,SL.size());}
static const char* BIO[]={"plains","snowy_slopes","wooded_badlands","cherry_grove","sparse_jungle","savanna","desert","dark_forest","ocean","deep_ocean","beach","jungle","old_growth_birch_forest","basalt_deltas","end_highlands","flower_forest","snowy_taiga","river","frozen_peaks","sunflower_plains"};
static void biomes(){static const int Q[NZ]={0,1,2,3,4,2,6,5,19,11,12,13,7,14,15,3,19};
  #pragma omp parallel for
  for(int z=-OFF;z<OFF;z++)for(int x=-OFF;x<OFF;x++){size_t k=gi(x,z);float h=Hm[k];int zn=Zn[k],b=Q[zn];float r=RR(x,z);if(h<44&&r>1500)b=9;else if(h<SEA-1&&zn!=9)b=r>1500?8:zn==1?16:17;else if(h<SEA+2.2f&&r>1650&&zn!=11&&zn!=13)b=10;else if(zn==1)b=h>165?18:h>92?1:16;Bi[k]=b;}}
static u16 pave(int st,float r){st=bst(st);switch(st){case 0:return r<.40f?BL("stone_bricks"):r<.66f?BL("polished_andesite"):r<.9f?BL("polished_diorite"):BL("calcite");case 1:return r<.5f?BL("cobbled_deepslate"):r<.8f?BL("polished_deepslate"):BL("snow_block");case 2:return r<.5f?BL("polished_blackstone_bricks"):r<.85f?BL("blackstone"):BL("cracked_polished_blackstone_bricks");case 4:return r<.5f?BL("smooth_sandstone"):r<.8f?BL("cut_sandstone"):BL("sandstone");case 5:case 10:return r<.4f?BL("cobbled_deepslate"):r<.75f?BL("deepslate_tiles"):BL("polished_andesite");case 8:return r<.5f?BL("end_stone_bricks"):r<.85f?BL("purpur_block"):BL("polished_blackstone_bricks");case 9:return r<.45f?BL("polished_andesite"):r<.8f?BL("stone_bricks"):BL("gravel");case 3:case 11:return r<.35f?BL("mossy_stone_bricks"):r<.6f?BL("packed_mud"):r<.8f?BL("dirt_path"):BL("mossy_cobblestone");case 12:return r<.5f?BL("polished_diorite"):r<.85f?BL("smooth_quartz"):BL("pink_concrete");case 14:return r<.45f?BL("polished_andesite"):r<.9f?BL("stone_bricks"):BL("andesite");default:return r<.3f?BL("cobblestone"):r<.6f?BL("dirt_path"):r<.8f?BL("stone_bricks"):BL("gravel");}}
static const u16 plant(int zn,u16 top,float q,float r1,float fl,int h){auto bop=[](const char*n){return B(string("biomesoplenty:")+n);};bool g=BT[top].name=="minecraft:grass_block"||BT[top].name=="minecraft:moss_block"||BT[top].name=="minecraft:podzol";float w=max(0.f,fl+.2f);(void)h;
  if(!g){if(zn==6&&q<.012f)return BL("dead_bush");if(zn==5&&q<.02f)return BL("dead_bush");if(zn==13&&q<.02f)return r1<.4f?BL("chorus_flower[age=5]"):r1<.7f?BL("amethyst_cluster[facing=up]"):BL("end_rod[facing=up]");if(zn==11&&q<.02f)return r1<.6f?0:BL("crimson_roots")*0;return 0;}
  switch(zn){case 0:if(q<.22f)return BL("grass");if(q<.22f+w*.12f)return r1<.3f?bop("wildflower"):r1<.5f?BL("poppy"):r1<.7f?BL("cornflower"):r1<.85f?BL("oxeye_daisy"):BL("azure_bluet");break;
   case 2:if(q<.13f)return BL("orange_carpet")*0+BL("grass");if(q<.13f+w*.22f)return r1<.5f?BL("red_carpet"):r1<.8f?BL("orange_carpet"):bop("orange_cosmos");break;
   case 3:if(q<.14f)return BL("grass");if(q<.14f+w*.40f)return r1<.55f?BL("pink_petals[flower_amount=4]"):r1<.8f?BL("pink_petals[flower_amount=2]"):r1<.9f?BL("pink_tulip"):bop("pink_daffodil");break;
   case 4:if(q<.2f)return BL("grass");if(q<.30f)return BL("fern");if(q<.32f)return BL("azalea");if(q<.32f+w*.04f)return BL("blue_orchid");break;
   case 5:if(q<.08f)return BL("grass");if(q<.09f)return BL("dead_bush");break;
   case 7:if(q<.42f)return BL("grass");break;
   case 8:if(q<.24f)return BL("grass");if(q<.24f+w*.14f)return r1<.35f?BL("dandelion"):r1<.6f?BL("poppy"):r1<.8f?bop("wildflower"):BL("cornflower");break;
   case 9:if(q<.3f)return BL("fern");if(q<.45f)return BL("grass");if(q<.48f)return BL("azalea");if(q<.5f)return bop("pink_hibiscus");break;
   case 10:if(q<.3f)return BL("grass");if(q<.38f)return BL("fern");if(q<.38f+w*.05f)return r1<.5f?BL("lily_of_the_valley"):BL("azure_bluet");break;
   case 12:if(q<.12f)return BL("grass");if(q<.24f)return BL("fern");if(q<.25f)return r1<.5f?BL("red_mushroom"):BL("brown_mushroom");if(q<.255f)return bop("violet");break;
   case 14:if(q<.16f)return BL("grass");if(q<.16f+w*.42f)return r1<.22f?BL("allium"):r1<.4f?bop("lavender"):r1<.55f?BL("pink_tulip"):r1<.7f?bop("pink_hibiscus"):r1<.85f?bop("glowflower"):BL("oxeye_daisy");break;
   case 15:if(q<.14f)return BL("grass");if(q<.14f+w*.4f)return r1<.6f?BL("allium"):BL("pink_petals[flower_amount=4]");break;
   case 16:if(q<.3f)return BL("grass");if(q<.3f+w*.2f)return r1<.4f?BL("dandelion"):r1<.7f?bop("orange_cosmos"):BL("oxeye_daisy");break;}return 0;}
static void columns(){
  const u16 stn=BL("stone"),dsl=BL("deepslate[axis=y]"),wat=BL("water[level=0]"),lav=BL("lava[level=0]"),grs=BL("grass_block"),drt=BL("dirt"),snd=BL("sand"),sst=BL("sandstone"),rsd=BL("red_sand"),grv=BL("gravel"),cly=BL("clay"),snb=BL("snow_block"),pik=BL("packed_ice"),cal=BL("calcite"),tuf=BL("tuff"),bas=BL("basalt[axis=y]"),sba=BL("smooth_basalt"),bls=BL("blackstone"),mag=BL("magma_block"),pod=BL("podzol"),crd=BL("coarse_dirt"),mos=BL("moss_block"),ands=BL("andesite"),dio=BL("diorite"),gns=BL("grass_block[snowy=true]"),ice=BL("ice"),mcb=BL("mossy_cobblestone"),es=BL("end_stone"),obs=BL("obsidian"),cob=BL("cobblestone");
  const u16 TC[9]={BL("terracotta"),BL("orange_terracotta"),BL("orange_terracotta"),BL("yellow_terracotta"),BL("terracotta"),BL("red_terracotta"),BL("orange_terracotta"),BL("white_terracotta"),BL("brown_terracotta")};
  for(int z=RZ0;z<RZ0+RD;z++)for(int x=RX0;x<RX0+RW;x++){if(!inW(x,z))continue;
    float rr=RR(x,z);float edge=EDGE+ns(x/210.f,z/210.f,707)*24+ns(x/14.f,z/14.f,708)*5;if(edge>2556)edge=2556;if(rr>edge)continue;float ein=edge-rr;
    float spk=powf(max(0.f,fbm(x/34.f,z/34.f,4,711)*1.9f),1.5f);float btf=17+16*powf(rr/EDGE,14)+fbm(x/120.f,z/120.f,3,712)*7-spk*20;int bot=max(-6,(int)floorf(btf));
    bool spill=ns(x/150.f,z/150.f,715)>.10f;if(ein<7&&!spill)Hm[gi(x,z)]=max(Hm[gi(x,z)],SEA-5+(7-ein)*1.1f+ns(x/5.f,z/5.f,716)*3);else if(ein<7)Hm[gi(x,z)]=max(Hm[gi(x,z)],SEA-1.5f);
    size_t k=gi(x,z);int h=min(300,(int)floorf(Hm[k]));int zn=Zn[k];u8 p=Pt[k];float sl2=max(fabsf(HM(x+3,z)-HM(x-3,z)),fabsf(HM(x,z+3)-HM(x,z-3)))/6;float r1=hf(x,z,1),r2=hf(x,z,2);float pn=fbm(x/38.f,z/38.f,4,61)*1.7f;bool steep=sl2>1.15f+pn*.25f;u16 top=grs,fil=drt,rock=stn;int fd=3+(r1<.5f);int dsY=(int)(ns(x/40.f,z/40.f,5)*4);bool hole=zn>=0&&hypotf(x-Z[9].lx,z-Z[9].lz)<153;
    switch(zn){
     case 0:rock=pn>.3f?ands:stn;if(steep){top=fil=rock;fd=1;if(r2<.10f)top=mcb;}else if(pn>.7f)top=pod;break;
     case 1:rock=pn>.1f?stn:ands;if(steep){top=fil=h>150?(r1<.3f?pik:stn):rock;if(r2<.25f)top=snb;}else{top=h>86||pn>-.2f?snb:gns;fil=h>86?snb:drt;}break;
     case 2:rock=pn>.3f?tuf:pn>-.2f?stn:ands;top=steep?rock:(pn>.45f?pod:pn<-.5f?crd:grs);fil=steep?rock:drt;break;
     case 3:top=steep?stn:grs;fil=steep?stn:drt;if(!steep&&fbm(x/30.f,z/30.f,3,62)>.42f)top=mos;break;
     case 4:{float v=ns(x/9.f,z/9.f,63);rock=v>.3f?dio:v>-.35f?stn:ands;top=steep?(r2<.22f?mcb:r2<.34f?mos:rock):(pn>.3f?mos:grs);fil=steep?rock:drt;}break;
     case 5:rock=stn;fil=0;fd=70;top=steep?0:(pn>.05f&&h>78?grs:pn<-.45f?crd:rsd);if(h<72&&!steep)top=pn>0?rsd:TC[1];break;
     case 6:rock=sst;top=snd;fil=snd;fd=4;if(steep)top=fil=sst;break;
     case 7:top=steep?ands:pn<-.35f?crd:pn>.75f?rsd:grs;fil=steep?stn:drt;break;
     case 8:top=steep?stn:grs;break;
     case 9:rock=pn>0?stn:mcb;top=steep?(r2<.4f?mos:rock):(pn>.2f?mos:pn<-.35f?pod:grs);fil=steep?rock:drt;break;
     case 10:{int ly=((h*3+(int)(ns(x/12.f,z/12.f,3)*4))%7+7)%7;rock=ly<2?ands:ly<5?cal:dio;top=steep?rock:pn>.4f?mos:grs;fil=steep?rock:drt;fd=steep?1:3;}break;
     case 11:{rock=pn>.1f?bas:bls;float lv=fabsf(ns(x/24.f,z/24.f,88));top=lv<.035f&&!steep?mag:pn>.3f?bas:pn>-.05f?BL("cobbled_deepslate"):(r1<.5f?bls:sba);fil=rock;if(h>140)top=r1<.12f?mag:bls;}break;
     case 12:rock=pn>.1f?dsl:stn;top=steep?(r2<.25f?mcb:rock):pn>.12f?pod:pn<-.55f?crd:grs;fil=steep?rock:drt;break;
     case 13:{float v=fabsf(ns(x/22.f,z/22.f,88));rock=pn>.1f?es:obs;top=steep?(pn+r2*.3f>.15f?obs:r2<.03f?BL("crying_obsidian"):BL("end_stone_bricks")):v<.04f?BL("!purpur_block"):v<.07f?BL("amethyst_block"):pn>.55f?obs:es;fil=steep?rock:es;fd=steep?2:5;}break;
     case 14:rock=pn>0?stn:mcb;top=steep?rock:pn>.05f?mos:grs;break;
     case 15:rock=pn>0?stn:ands;top=steep?rock:pn>.35f?mos:grs;break;
     default:rock=stn;top=steep?stn:pn>.55f?crd:grs;}
    if(hole){top=grs;fil=drt;rock=stn;}
    bool wet=h<SEA&&!hole;
    if(wet){top=zn==11?bls:zn==13?es:(pn>.35f?cly:pn<-.3f?grv:snd);fil=zn==11?bls:zn==13?es:snd;fd=4;}
    else if(h<=SEA+1&&!hole&&zn!=11&&zn!=1&&zn!=14&&zn!=13&&p==0&&(rr>1650||pn>.0f)){top=snd;fil=snd;fd=4;}
    // ธารลาวา
    bool lv=false;if(zn==11&&p==0&&!occ[k]&&h>SEA+1){float n=fabsf(ns(x/85.f,z/85.f,188)+ns(x/20.f,z/20.f,189)*.12f);if(n<.055f&&sl2<.55f){lv=true;for(int f=0;f<4;f++)if(GY(x+DX[f],z+DZ[f])<h)lv=false;}}
    float vd=hypotf(x+1600,z-90)+ns(x/14.f,z/14.f,77)*0;bool crater=zn==11&&vd<34&&h<172;
    bot=min(bot,h-5);u16 band=0;for(int y=bot;y<=h;y++){u16 b;if(zn==5&&!wet&&y>h-fd&&y>58&&fil!=snd){band=TC[(((y+(int)(ns(x/50.f,z/50.f,9)*2.5f))%27+27)%27)/3];b=y==h?(top?top:band):(y==h-1&&top?(top==grs?drt:top):band);}else if(y==h)b=top?top:TC[1];else if(y<=bot+1&&bot<4&&r2<.10f)b=r1<.4f?BL("amethyst_block"):cal;else if(y>h-fd)b=fil?fil:TC[1];else{b=y>dsY+30?rock:stn;if(zn==10&&b!=stn){int ly=((y*3+(int)(ns(x/12.f,z/12.f,3)*4))%7+7)%7;b=ly<2?ands:ly<5?cal:dio;}}S(x,y,z,b);}
    if(spk>.75f&&r1<.05f)for(int y=1;y<4+r2*9;y++)S(x,bot-y,z,y>10?BL("sea_lantern"):cal);
    if(spill&&ein<2.2f&&Hm[gi(x,z)]<SEA){for(int y=YMIN;y<=SEA;y++)S(x,y,z,y==SEA?wat:BL("water[level=8]"));continue;}
    if(wet){for(int y=h+1;y<=SEA;y++)S(x,y,z,wat);if(zn==1&&p==0&&ns(x/30.f,z/30.f,68)>-.15f)S(x,SEA,z,ice);}
    if(lv){S(x,h,z,lav);S(x,h-1,z,mag);}if(crater)for(int y=h+1;y<=172;y++)S(x,y,z,lav);
    int st=Sty[k]?Sty[k]-1:SM[zn];const Tw*tw=0;if(p==P_PLAZA){float bd=1e9;for(auto&t:TW){float d=hypotf(x-t.x,z-t.z);if(d<t.R+70&&d<bd&&abs(t.y-h)<4){bd=d;tw=&t;}}}
    if(p==P_STREET)S(x,h,z,pave(st,r1));
    else if(p==P_PLAZA){float ox=tw?tw->x:0,oz=tw?tw->z:128;float d=hypotf(x-ox,z-oz);int q=(int)(d+.5f);float a=atan2f(z-oz,x-ox);bool ray=fabsf(fmodf(a/(PI/8)+32.5f,1.f)-.5f)<.07f;u16 b;if(st==3)b=q%8==0?BL("chiseled_stone_bricks"):pave(3,r1*.5f);else if(q%12==0)b=B(CS[st].trim);else if(ray)b=B(CS[st].roofB);else b=(q%12<6)?B(CS[st].floor):B(CS[st].wall2);S(x,h,z,b);}
    else if(p==P_ROAD){u16 q;if(zn==6)q=r1<.5f?BL("smooth_sandstone"):r1<.8f?sst:BL("cut_sandstone");else if(zn==11)q=r1<.6f?BL("polished_blackstone_bricks"):r1<.9f?BL("cobbled_deepslate"):BL("cracked_polished_blackstone_bricks");else if(zn==13)q=r1<.6f?BL("end_stone_bricks"):BL("!purpur_block");else if(zn==1)q=r1<.6f?BL("cobbled_deepslate"):r1<.8f?grv:pik;else if(zn==2||zn==3)q=r1<.35f?BL("polished_andesite"):r1<.6f?BL("stone_bricks"):r1<.8f?grv:BL("dirt_path");else if(zn==9||zn==14)q=r1<.35f?BL("mossy_stone_bricks"):r1<.6f?mcb:r1<.8f?BL("dirt_path"):mos;else if(zn==5||zn==7)q=r1<.5f?BL("packed_mud"):r1<.75f?crd:BL("dirt_path");else q=r1<.3f?BL("dirt_path"):r1<.5f?grv:r1<.68f?cob:r1<.8f?crd:r1<.92f?ands:BL("stone_bricks");S(x,h,z,q);}
    else if(p==P_YARD&&h>=SEA){u16 q=top;if(zn==11)q=pn>0?tuf:bls;else if(zn==5)q=pn>.1f?grs:BL("packed_mud");else if(h>=100&&zn==0)q=r1<.5f?grs:grs;if(steep&&zn!=1&&zn!=6)q=grs;S(x,h,z,q);}
    if(Dk[k]&&Oc[k]>=1&&Oc[k]<=4){int d=Dk[k];int o=Oc[k];u16 br=zn==6?BL("cut_sandstone"):zn==11?BL("polished_blackstone_bricks"):zn==5?BL("dark_oak_planks"):zn==13?BL("purpur_block"):BL("stone_bricks");for(int y=d;y<d+5&&y>h;y++)S(x,y,z,0);S(x,d,z,o<=2?br:(r1<.6f?br:zn==5?BL("spruce_planks"):BL("polished_andesite")));S(x,d-1,z,br);if(o<=2){S(x,d+1,z,zn==6?BL("sandstone_wall"):zn==11?BL("polished_blackstone_brick_wall"):zn==5?BL("dark_oak_fence"):BL("stone_brick_wall"));if(o==2)S(x,d+2,z,BL("lantern[hanging=false]"));}if(o==2||o==4)for(int y=d-2;y>=h-2&&y>YMIN+3&&y>d-60;y--)S(x,y,z,br);}
    else if(Dk[k]==0&&p==0&&!occ[k]&&!wet&&!lv&&!crater&&Oc[k]==0&&!hole){float fl=ns(x/18.f,z/18.f,91);u16 g=0;if(zn==1){if(!steep&&r2<.5f)g=B("snow[layers="+to_string(1+(int)(r1*3))+"]");}else if(!steep&&top!=snd)g=plant(zn,top,r2,r1,fl,h);else if(zn==6&&r2<.012f)g=BL("dead_bush");if(g)S(x,h+1,z,g);}
    else if((p==P_YARD||(p==0&&occ[k]))&&!Dk[k]&&!wet&&!hole&&!lv&&zn!=6&&zn!=11&&zn!=1&&zn!=13&&r2<.24f)S(x,h+1,z,r2<.17f?BL("grass"):r1<.25f?BL("poppy"):r1<.5f?BL("cornflower"):r1<.75f?BL("oxeye_daisy"):BL("allium"));
    if(Oc[k]==9&&h>=SEA){if(zn==2||zn==3||zn==4){S(x,h+1,z,BL("stone_bricks"));S(x,h+2,z,BL("reddensstonelantern:small_stone_lantern_light"));}else{S(x,h+1,z,BL("cobblestone_wall"));S(x,h+2,z,BL("spruce_fence"));S(x,h+3,z,BL("spruce_fence"));S(x,h+4,z,BL("chiseled_stone_bricks"));for(int f=0;f<4;f++)SA(x+DX[f],h+4,z+DZ[f],B(string("spruce_trapdoor[open=true,facing=")+FN[f]+"]"));S(x,h+5,z,BL("lantern"));}}
    if((zn==14||zn==9||zn==3)&&wet&&h>SEA-5&&p==0&&r1<.10f)S(x,SEA+1,z,BL("lily_pad"));if(wet&&zn!=1&&zn!=11&&zn!=13&&h<SEA-2&&h>SEA-14&&r1<.12f)S(x,h+1,z,BL("seagrass"));
  }
}
enum{X_MAPLE=100,X_FIR,X_ACACIA,X_WILLOW};
static void vegetation(){const int C=5;int z0=(int)floorf((RZ0-16)/(float)C),z1=(RZ0+RD+16)/C,x0=(int)floorf((RX0-16)/(float)C),x1=(RX0+RW+16)/C;
  for(int gz=z0;gz<=z1;gz++)for(int gx=x0;gx<=x1;gx++){u32 s=h2(gx,gz,4321);int x=gx*C+(s%C),z=gz*C+((s>>8)%C);if(!inW(x-3,z-3)||!inW(x+3,z+3))continue;size_t k=gi(x,z);float h=Hm[k];if(h<SEA+1||RR(x,z)>2522)continue;int zn=Zn[k];float p=hf(gx,gz,5);float f=fbm(x/95.f,z/95.f,3,601);float sl=max(fabsf(HM(x+2,z)-HM(x-2,z)),fabsf(HM(x,z+2)-HM(x,z-2)))/4;int kd=-1,sp=2;float c=hf(gx,gz,6);
    switch(zn){case 0:if(p<.012f+max(0.f,f)*.42f)kd=c<.6f?T_OAK:c<.82f?T_BIRCH:c<.93f?T_BUSH:T_BOULDER;break;
     case 1:if(h<140&&p<.05f+max(0.f,f+.25f)*.4f)kd=c<.45f?X_FIR:c<.9f?T_SPRUCE:c<.95f?T_ICE:T_BOULDER;else if(p<.012f)kd=T_ICE;break;
     case 2:if(p<(hypotf(x-1130,z+1840)<380?.30f:.10f)+max(0.f,f+.25f)*.36f)kd=c<.90f?X_MAPLE:c<.95f?T_BOULDER:T_PINE;break;
     case 3:if(p<.05f+max(0.f,f+.2f)*.30f)kd=c<.92f?T_CHERRY:c<.96f?T_BOULDER:T_BUSH;break;
     case 4:if(p<.10f+max(0.f,f+.2f)*.25f)kd=c<.3f?T_JUNGLE:c<.55f?T_PINE:c<.75f?T_OAK:c<.9f?T_BUSH:T_BOULDER;break;
     case 5:if(p<.03f+max(0.f,f)*.10f)kd=c<.35f?T_DEAD:c<.55f?X_ACACIA:c<.75f?T_BUSH:c<.88f?T_CACTUS:T_BOULDER;break;
     case 6:if(p<.018f)kd=c<.72f?T_CACTUS:c<.86f?T_DEAD:T_BOULDER;else if(h<SEA+4&&p<.12f)kd=T_PALM;break;
     case 7:if(p<.045f+max(0.f,f)*.10f)kd=c<.66f?X_ACACIA:c<.8f?T_BUSH:c<.9f?T_DEAD:T_BOULDER;break;
     case 8:if(p<.012f+max(0.f,f)*.16f)kd=h<SEA+4?T_PALM:c<.55f?T_OAK:c<.8f?T_BIRCH:T_BUSH;break;
     case 9:if(p<.16f+max(0.f,f+.3f)*.25f)kd=c<.13f?T_GIANT:c<.55f?T_JUNGLE:c<.72f?X_WILLOW:c<.9f?T_PALM:T_BUSH;break;
     case 10:if(p<.05f+max(0.f,f+.1f)*.24f)kd=c<.66f?X_FIR:c<.86f?T_PINE:c<.95f?T_BOULDER:T_BUSH;break;
     case 11:if(p<.05f)kd=c<.4f?T_DEAD:c<.85f?T_BASALT:T_BOULDER;break;
     case 12:if(p<.18f+max(0.f,f+.3f)*.36f)kd=c<.34f?X_FIR:c<.72f?T_DARK:c<.88f?T_SPRUCE:c<.95f?T_DEAD:T_MUSHR;break;
     case 13:if(p<.02f)kd=c<.4f?T_CRYSTAL:c<.7f?T_DEAD:T_BASALT;break;
     case 14:if(p<.05f+max(0.f,f+.1f)*.25f)kd=c<.35f?T_CHERRY:c<.55f?X_WILLOW:c<.7f?T_MUSHB:c<.8f?T_MUSHR:c<.92f?T_BUSH:T_CRYSTAL;break;
     case 15:if(p<.14f)kd=c<.8f?T_CHERRY:T_BOULDER;break;
     case 16:if(p<.015f+max(0.f,f)*.16f)kd=c<.45f?T_OAK:c<.8f?T_BIRCH:T_BUSH;break;}
    if(kd<0)continue;if(sl>1.5f&&kd!=T_BOULDER&&kd!=T_ICE&&kd!=T_CRYSTAL&&!(kd==T_PINE&&sl<2.4f))continue;if(kd==T_GIANT||kd==T_DARK||kd==T_JUNGLE||kd==X_WILLOW)sp=4;if(kd==T_BASALT)sp=5;if(kd==T_CHERRY||kd==X_FIR||kd==X_MAPLE)sp=3;bool ok=true;for(int b=-sp;b<=sp&&ok;b++)for(int e=-sp;e<=sp;e++){int X=x+e,ZZ=z+b;if(!inW(X,ZZ))continue;size_t q=gi(X,ZZ);if(occ[q]||Pt[q]||Dk[q]||Oc[q]){ok=false;break;}}if(!ok)continue;
    int y=GY(x,z);if(zn==11&&inR(x,z)&&G(x,y,z)==BL("lava[level=0]"))continue;if(kd==T_CACTUS){if(inR(x,z)){const string&n=BT[G(x,y,z)].name;if(n!="minecraft:sand"&&n!="minecraft:red_sand")continue;}tree(kd,x,y,z,s);}
    else if(kd==X_MAPLE)maple(x,y+1,z,s,hypotf(x-1130,z+1840)<380?((s>>5)%9<7?0:(s>>5)%9==7?1:2):fbm(x/70.f,z/70.f,3,801)>.34f?((s>>5)%5?2:1):(s>>5)%5<4?0:1);else if(kd==X_FIR)bigfir(x,y+1,z,s,(zn==12?16:zn==10?14:11)+(s>>6)%(zn==1?8:16));else if(kd==X_ACACIA)acacia(x,y+1,z,s);else if(kd==X_WILLOW)willow(x,y+1,z,s);
    else tree(kd,x,y+(kd==T_BOULDER||kd==T_BASALT||kd==T_ICE||kd==T_CRYSTAL?0:1),z,s);}}
