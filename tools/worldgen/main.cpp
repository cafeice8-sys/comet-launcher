#include <array>
#include "build.h"
#include <sys/mman.h>
#include <sys/wait.h>
#include <sys/stat.h>
#include <unistd.h>
vector<BState> BT; unordered_map<string,u16> BM; float GCS[1024],GSN[1024];
u16*RB;int RX0,RZ0,RW,RD;vector<BE> RBE;vector<Str> SL,SL2;
float*Hm,*Wz[9];u8*Zn,*Bi,*Pt,*Oc;int16_t*Dk;u32*Top;
void buildTerrain();void buildRoads();
static u32 colorOf(const string&n){static vector<pair<string,u32>> K={{"grass_block",0x6fa33f},{"snow",0xf2f7fa},{"blue_ice",0x74a8f0},{"ice",0x9cc0f5},{"water",0x2f63c8},{"lava",0xff6a10},{"magma",0xb04010},{"cherry_leaves",0xf2b3cf},{"pink_petals",0xf0a0c8},{"flowering_azalea",0x9a7fa0},{"azalea",0x6a8a30},{"spruce_leaves",0x3b5f3f},{"birch_leaves",0x7fa050},{"dark_oak_leaves",0x355a1c},{"jungle_leaves",0x3f9020},{"leaves",0x4f8a2a},{"red_sand",0xbe6621},{"sandstone",0xd9cd9b},{"sand",0xdbd0a0},{"amethyst",0x8a63c8},{"purple",0x7a35b0},{"magenta",0xc050c0},{"purpur",0xa97ba9},{"dark_prismarine",0x335c4c},{"prismarine",0x63a08f},{"quartz",0xebe5dd},{"calcite",0xdfe0dc},{"diorite",0xbcbcbd},{"white",0xe4e8ea},{"red_nether",0x6a1015},{"nether_brick",0x3a1c22},{"blackstone",0x37323a},{"deepslate",0x505054},{"basalt",0x4c4c50},{"tuff",0x6c6d66},{"red_concrete",0xa02a22},{"red",0xb02e26},{"black_concrete",0x15161a},{"terracotta",0xa0603f},{"stone_bricks",0x7a7a7a},{"mossy",0x6b7a58},{"cobble",0x808080},{"andesite",0x8a8b8a},{"gravel",0x857f7d},{"stone",0x7f7f7f},{"podzol",0x6a4a22},{"coarse",0x77553b},{"rooted",0x90674c},{"farmland",0x6b4424},{"wheat",0xcdb04a},{"carrots",0x5f9a30},{"potatoes",0x68a035},{"mud",0x3c3a3d},{"moss",0x5a7030},{"dirt",0x866043},{"dark_oak",0x43301a},{"spruce",0x74562f},{"birch",0xc4b27a},{"cherry",0xe3b4ae},{"oak",0xa88654},{"mangrove",0x783632},{"crimson",0x6a344b},{"acacia",0xaa5b32},{"bamboo",0xc4af52},{"brick",0x97604f},{"gold",0xf6d040},{"glowstone",0xffd080},{"lantern",0xffd27a},{"shroomlight",0xf09a50},{"sea_",0xbfe0da},{"froglight",0xf0e0f0},{"glass",0xa8d4e8},{"gray",0x55595c},{"orange",0xe07010},{"yellow",0xf0c030},{"blue",0x3a55b0},{"green",0x5a7a20},{"grass",0x6fa33f},{"fern",0x5f9340},{"poppy",0xd03020},{"dandelion",0xf0d030},{"tulip",0xe0a0a0},{"mushroom",0xb06050},{"clay",0xa0a6b0},{"cactus",0x4f7a28},{"campfire",0xffa040},{"wool",0xe0e0e0},{"hay",0xc0a020}};
 for(auto&k:K)if(n.find(k.first)!=string::npos)return k.second;return 0x909090;}
u16 B(const string&s0){auto it=BM.find(s0);if(it!=BM.end())return it->second;BState b;string s=s0;size_t p=s.find('[');if(p!=string::npos){string q=s.substr(p+1,s.size()-p-2);s=s.substr(0,p);size_t i=0;while(i<q.size()){size_t c=q.find(',',i);if(c==string::npos)c=q.size();string kv=q.substr(i,c-i);size_t e=kv.find('=');b.props.push_back({kv.substr(0,e),kv.substr(e+1)});i=c+1;}sort(b.props.begin(),b.props.end());}
 b.name="minecraft:"+s;auto ends=[&](const char*t){size_t l=strlen(t);return s.size()>=l&&s.compare(s.size()-l,l,t)==0;};b.post=ends("_fence")||ends("glass_pane")||s=="iron_bars"||ends("_wall")||ends("_stairs");b.col=colorOf(s);b.solid=!(s=="grass"||s=="fern"||ends("tulip")||ends("_carpet")||s=="poppy"||s=="dandelion"||s=="pink_petals"||ends("_door")||s=="ladder"||s=="wheat");
 u16 id=BT.size();BT.push_back(b);BM[s0]=id;return id;}
// ---------- block entities
void setBE(int x,int y,int z,function<void(NB&)> f){if(!inR(x,z))return;for(auto&e:RBE)if(e.x==x&&e.y==y&&e.z==z){NB n;f(n);e.nbt=n.o;return;}NB n;f(n);RBE.push_back({x,y,z,n.o});}
void chest(int x,int y,int z,int f,const string&l){S(x,y,z,B(string("chest[facing=")+FN[f&3]+"]"));setBE(x,y,z,[&](NB&n){n.St("id","minecraft:chest");n.St("LootTable",l);n.L("LootTableSeed",(int64_t)h3(x,y,z,99)*7919);});}
void spawner(int x,int y,int z,const string&m){S(x,y,z,BL("spawner"));setBE(x,y,z,[&](NB&n){n.St("id","minecraft:mob_spawner");n.Sh("Delay",60);n.Sh("MinSpawnDelay",250);n.Sh("MaxSpawnDelay",800);n.Sh("SpawnCount",3);n.Sh("MaxNearbyEntities",5);n.Sh("RequiredPlayerRange",14);n.Sh("SpawnRange",4);n.C("SpawnData");n.C("entity");n.St("id","minecraft:"+m);n.E();n.E();n.Li("SpawnPotentials",10,0);});}
static void signNbt(NB&n,const string&a,const string&b,const string&c,const string&d){n.St("id","minecraft:sign");n.By("is_waxed",1);const string L[4]={a,b,c,d};for(int q=0;q<2;q++){n.C(q?"back_text":"front_text");n.By("has_glowing_text",1);n.St("color","white");n.Li("messages",8,4);for(int i=0;i<4;i++)n.str("{\"text\":\""+L[i]+"\"}");n.E();}}
void sign(int x,int y,int z,int r,const string&a,const string&b,const string&c,const string&d){S(x,y,z,B("dark_oak_sign[rotation="+to_string(r&15)+"]"));setBE(x,y,z,[&](NB&n){signNbt(n,a,b,c,d);});}
void wsign(int x,int y,int z,int f,const string&a,const string&b,const string&c,const string&d){S(x,y,z,B(string("dark_oak_wall_sign[facing=")+FN[f&3]+"]"));setBE(x,y,z,[&](NB&n){signNbt(n,a,b,c,d);});}
void cmdblock(int x,int y,int z,const string&c){S(x,y,z,BL("command_block[facing=up]"));setBE(x,y,z,[&](NB&n){n.St("id","minecraft:command_block");n.St("Command",c);n.St("CustomName","{\"text\":\"DAOHANG\"}");n.By("TrackOutput",0);n.By("auto",0);n.By("powered",0);n.By("conditionMet",0);n.By("UpdateLastExecution",1);n.I("SuccessCount",0);});}
// ---------- ผังเมือง
struct Rect{int x0,z0,x1,z1;};
static vector<u8> occ;
static bool freeR(int x0,int z0,int x1,int z1){for(int z=z0;z<=z1;z++)for(int x=x0;x<=x1;x++){if(!inW(x,z)||occ[gi(x,z)])return false;}return true;}
static void take(int x0,int z0,int x1,int z1){for(int z=z0;z<=z1;z++)for(int x=x0;x<=x1;x++)if(inW(x,z))occ[gi(x,z)]=1;}
static void addHouse(int x,int z,int y,int r,int w,int d,int fl,int st,u32 sd){int e=max(w,d)/2+4;add(x-e,z-e,x+e,z+e,[=]{house(x,z,y,r,w,d,fl,st,sd);});}
static void street(int cx,int cz,float a,int r0,int r1,int hw,u8 p){for(int i=r0;i<=r1;i++)for(int q=-hw*2;q<=hw*2;q++){int x=(int)roundf(cx+sinf(a)*i+cosf(a)*q*.5f),z=(int)roundf(cz-cosf(a)*i+sinf(a)*q*.5f);if(inW(x,z)){Pt[gi(x,z)]=p;occ[gi(x,z)]=1;}}}
static void ringst(int cx,int cz,float r,float hw,u8 p){for(int z=-(int)r-6;z<=r+6;z++)for(int x=-(int)r-6;x<=r+6;x++)if(fabsf(hypotf(x,z)-r)<=hw&&inW(cx+x,cz+z)){Pt[gi(cx+x,cz+z)]=p;occ[gi(cx+x,cz+z)]=1;}}
static void disk(int cx,int cz,float r,u8 p,bool tk){for(int z=-(int)r;z<=r;z++)for(int x=-(int)r;x<=r;x++)if(hypotf(x,z)<=r&&inW(cx+x,cz+z)){Pt[gi(cx+x,cz+z)]=p;if(tk)occ[gi(cx+x,cz+z)]=1;}}
static int towardStreet(int x,int z,int w,int d){int best=99,br=-1;for(int r=0;r<4;r++){int e=(r&1)?d/2:d/2;for(int k=e+1;k<e+14;k++){int X=x+DX[r]*k,Z2=z+DZ[r]*k;if(!inW(X,Z2))break;u8 p=Pt[gi(X,Z2)];if(p==P_STREET||p==P_PLAZA){if(k<best){best=k;br=r;}break;}}}(void)w;return br;}
static int fillHouses(int cx,int cz,int y,int R,int st,int tries,u32 sd,int maxfl,bool big){Rng q(sd);int n=0;for(int i=0;i<tries;i++){float a=q.f()*2*PI,r=sqrtf(q.f())*R;int x=cx+sinf(a)*r,z=cz-cosf(a)*r;int s=i<tries/3?0:i<tries*2/3?1:2;int w=s==0?q.i(9,13):s==1?q.i(7,10):q.i(7,8),d=s==0?q.i(11,16):s==1?q.i(8,12):q.i(7,9);if(!big&&s==0){w=min(w,11);d=min(d,13);}w|=1;int f=towardStreet(x,z,w,d);if(f<0)continue;int hx=(f&1)?d/2:w/2,hz=(f&1)?w/2:d/2;if(!freeR(x-hx-2,z-hz-2,x+hx+2,z+hz+2))continue;take(x-hx-1,z-hz-1,x+hx+1,z+hz+1);int fl=s==0?q.i(2,maxfl):q.i(1,max(1,maxfl-(s==2)));addHouse(x,z,y,f,w,d,fl,st,q.nx());
    for(int k=1;k<14;k++){int X=x+DX[f]*(d/2+k),ZZ=z+DZ[f]*(d/2+k);if(!inW(X,ZZ))break;u8&p=Pt[gi(X,ZZ)];if(p==P_STREET||p==P_PLAZA)break;p=P_STREET;occ[gi(X,ZZ)]=1;}n++;}return n;}
static void deco(int cx,int cz,int y,int R,int st,int tries,u32 sd){Rng q(sd);static const int tk[9]={T_OAK,T_SPRUCE,T_CRYSTAL,T_CHERRY,T_JUNGLE,T_PALM,T_PALM,T_DARK,T_BASALT};for(int i=0;i<tries;i++){float a=q.f()*2*PI,r=sqrtf(q.f())*R;int x=cx+sinf(a)*r,z=cz-cosf(a)*r;u32 s=q.nx();float c=q.f();if(c<.5f){if(!freeR(x-3,z-3,x+3,z+3))continue;take(x-2,z-2,x+2,z+2);int k=st==0?(s%3==0?T_CHERRY:s%3==1?T_OAK:T_BIRCH):tk[st];add(x-10,z-10,x+10,z+10,[=]{tree(k,x,y+1,z,s);});}
    else if(c<.62f){if(!freeR(x-3,z-2,x+3,z+2))continue;take(x-3,z-2,x+3,z+2);add(x-4,z-4,x+4,z+4,[=]{stall(x,z,y,(s&1)*2,s);});}else if(c<.66f){if(!freeR(x-4,z-4,x+4,z+4))continue;take(x-3,z-3,x+3,z+3);add(x-4,z-4,x+4,z+4,[=]{well(x,z,y);});}
    else{if(!freeR(x,z,x,z))continue;bool near=false;for(int f=0;f<4;f++)if(inW(x+DX[f]*2,z+DZ[f]*2)&&Pt[gi(x+DX[f]*2,z+DZ[f]*2)]==P_STREET)near=true;if(!near)continue;bool ok=true;for(int b=-9;b<=9&&ok;b++)for(int e=-9;e<=9;e++)if(inW(x+e,z+b)&&Oc[gi(x+e,z+b)]==8){ok=false;break;}if(!ok)continue;Oc[gi(x,z)]=8;occ[gi(x,z)]=1;add(x-2,z-2,x+2,z+2,[=]{lamp(x,z,y,CS[st]);});}}}
static float p_dir(u32 s){return (s%628)/100.f;}
static void plan(){
  occ.assign((size_t)N*N,0);const CStyle&C0=CS[0];
  // ---- เมืองหลัก
  int y=CY;for(int i=0;i<8;i++)street(0,0,i*PI/4,30,CR+18,i%2?3:4,P_STREET);for(float r:{62.f,104.f,146.f,188.f,226.f})ringst(0,0,r,2.6f,P_STREET);disk(0,0,46,P_PLAZA,true);
  // สะพานข้ามคู
  for(int i=0;i<8;i++){float a=i*PI/4;for(int k=CR+2;k<=CR+20;k++)for(int q=-10;q<=10;q++){int x=(int)roundf(sinf(a)*k+cosf(a)*q*.5f),z=(int)roundf(-cosf(a)*k+sinf(a)*q*.5f);Dk[gi(x,z)]=CY;Oc[gi(x,z)]=abs(q)>=9?((k%6)==0?2:1):((k%7)<2&&abs(q)>6?4:3);Pt[gi(x,z)]=P_MOAT;}}
  add(-CR-4,-CR-4,CR+4,CR+4,[=]{ringwall(0,0,y,CR,15,5,C0,8,11,0);});
  for(int i=0;i<8;i++)for(int s=-1;s<=1;s+=2){float a=i*PI/4+s*11.5f/CR;int x=roundf(sinf(a)*(CR-2)),z=roundf(-cosf(a)*(CR-2));add(x-9,z-9,x+9,z+9,[=]{rtower(x,z,y,6,28,C0,18);});}
  for(int i=0;i<8;i++){float a=i*PI/4+PI/8;int x=roundf(sinf(a)*(CR-2)),z=roundf(-cosf(a)*(CR-2));add(x-9,z-9,x+9,z+9,[=]{rtower(x,z,y,6,22,C0,15);});}
  for(int z=-CR-4;z<=CR+4;z++)for(int x=-CR-4;x<=CR+4;x++)if(hypotf(x,z)>CR-9)occ[gi(x,z)]=1;
  // ปราสาททางเหนือ
  int pz=-138;for(int z=pz-52;z<=pz+52;z++)for(int x=-52;x<=52;x++){occ[gi(x,z)]=1;Pt[gi(x,z)]=P_PLAZA;}add(-60,pz-60,60,pz+60,[=]{castle(0,pz,y+1,2,C0,1,"ปราสาทรุ่งอรุณ");});
  // หอนาฬิกา โบสถ์ และหอคอยในเมือง
  auto tw=[&](int x,int z,int r,int h,int c){take(x-r-3,z-r-3,x+r+3,z+r+3);add(x-r-4,z-r-4,x+r+4,z+r+4,[=]{rtower(x,z,y,r,h,C0,c);});};
  tw(83,30,5,46,20);tw(-83,30,5,46,20);tw(125,-52,4,34,16);tw(-125,-52,4,34,16);tw(0,166,7,54,26);tw(-166,40,4,30,14);tw(166,40,4,30,14);
  add(-14,-14,14,14,[=]{fountain(0,0,y,CS[0],11);});
  for(int i=1;i<9;i++){float a=(i-1)*PI/4+PI/8;int gx=roundf(sinf(a)*36),gz=roundf(-cosf(a)*36);int f=fabsf(sinf(a))>fabsf(cosf(a))?(gx>0?3:1):(gz>0?0:2);int j=i;add(gx-6,gz-6,gx+6,gz+6,[=]{gate(gx,gz,y,f,Z[j].tx,Z[j].ty+1,Z[j].tz+7,Z[j].en,Z[j].th,CS[j==1||j==5?j:0]);});}
  for(int i=0;i<16;i++){float a=i*PI/8+PI/16;int x=roundf(sinf(a)*22),z=roundf(-cosf(a)*22);add(x-2,z-2,x+2,z+2,[=]{lamp(x,z,y,CS[0]);});}
  add(-4,14,4,20,[=]{sign(0,y+1,17,0,"นครรุ่งอรุณ","Dawnhaven","ซุ้มวาร์ป 8 ทิศ","รอบลานนี้");});
  int nh=fillHouses(0,0,y,CR-12,0,60000,11,3,true);deco(0,0,y,CR-12,0,26000,12);
  // ---- เมืองประจำโซน
  for(int i=1;i<9;i++){int cx=Z[i].tx,cz=Z[i].tz,ty=Z[i].ty;const CStyle&c=CS[i];disk(cx,cz,95,P_YARD,false);for(int q=0;q<4;q++)street(cx,cz,q*PI/2,14,96,2,P_STREET);ringst(cx,cz,46,2.1f,P_STREET);ringst(cx,cz,76,2.1f,P_STREET);disk(cx,cz,19,P_PLAZA,true);
    for(int z=-98;z<=98;z++)for(int x=-98;x<=98;x++)if(hypotf(x,z)>86&&hypotf(x,z)<=98)occ[gi(cx+x,cz+z)]=1;
    int ii=i;add(cx-94,cz-94,cx+94,cz+94,[=]{ringwall(cx,cz,ty,90,9,3,CS[ii],4,7,0);});
    for(int q=0;q<4;q++)for(int s=-1;s<=1;s+=2){float a=q*PI/2+s*8.f/90;int x=cx+roundf(sinf(a)*89),z=cz+roundf(-cosf(a)*89);add(x-6,z-6,x+6,z+6,[=]{rtower(x,z,ty,3,14,CS[ii],9);});}
    for(int q=0;q<4;q++){float a=q*PI/2+PI/4;int x=cx+roundf(sinf(a)*88),z=cz+roundf(-cosf(a)*88);add(x-8,z-8,x+8,z+8,[=]{rtower(x,z,ty,5,18,CS[ii],12);});}
    add(cx-6,cz-6,cx+6,cz+6,[=]{gate(cx,cz,ty,2,0,CY+1,20,"Dawnhaven","กลับนครรุ่งอรุณ",CS[ii]);});
    add(cx-3,cz+8,cx+3,cz+18,[=]{sign(cx+3,ty+1,cz+12,0,Z[ii].th,Z[ii].en,"","");});
    for(int s=0;s<4;s++){int x=cx+(s&1?13:-13),z=cz+(s&2?9:-9);add(x-2,z-2,x+2,z+2,[=]{lamp(x,z,ty,CS[ii]);});}
    if(i==2||i==7||i==1){int x=cx+30,z=cz-30;take(x-9,z-9,x+9,z+9);add(x-9,z-9,x+9,z+9,[=]{rtower(x,z,ty,6,38,CS[ii],20);});}
    if(i==3){int x=cx-31,z=cz-31;take(x-18,z-18,x+18,z+18);disk(x,z,17,P_STREET,false);add(x-22,z-22,x+22,z+22,[=]{tree(T_CHERRY,x-9,ty+1,z-9,5);tree(T_CHERRY,x+9,ty+1,z+8,6);tree(T_CHERRY,x+8,ty+1,z-9,7);well(x,z,ty);});for(int q=0;q<4;q++){int xx=cx+DX[q]*102,zz=cz+DZ[q]*102;add(xx-9,zz-9,xx+9,zz+9,[=]{torii(xx,zz,GY(xx,zz),q,5);});}}
    nh+=fillHouses(cx,cz,ty,86,i,9000,100+i,i==6?2:3,false);deco(cx,cz,ty,86,i,5000,200+i);}
  // ---- สถานที่สำคัญ
  auto lc=[&](int i,const char*nm){int x=Z[i].lx,z=Z[i].lz,ly=Z[i].ly;disk(x,z,50,P_KEEP,true);add(x-60,z-60,x+60,z+60,[=]{castle(x,z,ly+2,2,CS[i],i,nm);});};
  lc(1,"ป้อมเหมันต์ Frost Citadel");lc(7,"ปราสาทสนธยา Dusk Castle");
  {int x=Z[3].lx,z=Z[3].lz,ly=Z[3].ly;disk(x,z,24,P_KEEP,true);add(x-24,z-24,x+24,z+24,[=]{pagoda(x,z,ly,7);});for(int k=0;k<4;k++){int zz=z+30+k*9;add(x-10,zz-3,x+10,zz+3,[=]{torii(x,zz,GY(x,zz),0,4);});}for(int k=0;k<6;k++){float a=k*PI/3+.5f;int xx=x+sinf(a)*48,zz=z+cosf(a)*48;add(xx-22,zz-22,xx+22,zz+22,[=]{if(k%2)pagoda(xx,zz,GY(xx,zz),2);else for(int q=0;q<4;q++)tree(T_CHERRY,xx+(q&1?6:-6),GY(xx+(q&1?6:-6),zz+(q&2?6:-6))+1,zz+(q&2?6:-6),q+k*7);});disk(xx,zz,21,P_KEEP,true);}}
  {int x=Z[4].lx,z=Z[4].lz,ly=Z[4].ly;disk(x,z,38,P_KEEP,true);add(x-165,z-165,x+165,z+165,[=]{worldtree(x,z,ly);});}
  {int x=Z[6].lx,z=Z[6].lz,ly=Z[6].ly;disk(x,z,52,P_KEEP,true);add(x-52,z-52,x+52,z+52,[=]{pyramid(x,z,ly,48);});int x2=Z[6].tx-10,z2=Z[6].tz+190;float s=0;for(int q=0;q<16;q++)s+=HM(x2+(q%4)*20-30,z2+(q/4)*20-30);int cy=max(66,(int)(s/16));for(int b=-85;b<=85;b++)for(int a=-85;a<=85;a++){float d=hypotf(a,b);if(d<85){float&h=Hm[gi(x2+a,z2+b)];h=lerp(cy+.5f,h,ss(60,85,d));if(d<60){Pt[gi(x2+a,z2+b)]=P_KEEP;Dk[gi(x2+a,z2+b)]=0;}}}take(x2-60,z2-60,x2+60,z2+60);add(x2-62,z2-62,x2+62,z2+62,[=]{coliseum(x2,z2,cy);});for(int k=0;k<2;k++){int px=x+(k?70:-66),pz2=z+(k?-34:40);int py=GY(px,pz2);take(px-26,pz2-26,px+26,pz2+26);add(px-26,pz2-26,px+26,pz2+26,[=]{pyramid(px,pz2,py-1,24);});}}
  { // ป้อมบนไหล่ภูเขาไฟ
    int x=Z[8].tx-150,z=Z[8].tz+130;float s=0;for(int q=0;q<25;q++)s+=HM(x+(q%5)*18-36,z+(q/5)*18-36);int ly=max(70,(int)(s/25));for(int b=-100;b<=100;b++)for(int a=-100;a<=100;a++){float d=max(abs(a),abs(b));if(d<100){size_t k=gi(x+a,z+b);Hm[k]=lerp(ly+.5f,Hm[k],ss(52,100,d));if(d<54){Pt[k]=P_KEEP;Dk[k]=0;occ[k]=1;}}}add(x-60,z-60,x+60,z+60,[=]{castle(x,z,ly+1,2,CS[8],8,"ป้อมเพลิง Cinder Keep");});}
  { // ท่าเรือ
    int lx=Z[5].lx,lz=Z[5].lz,ly=Z[5].ly;add(lx-10,lz-10,lx+10,lz+10,[=]{lighthouse(lx,lz,ly);});disk(lx,lz,10,P_KEEP,true);Rng q(9);int n=0;for(int t=0;t<60000&&n<12;t++){float a=q.f()*2*PI,r=110+q.f()*560;int x=Z[5].tx+cosf(a)*r,z=Z[5].tz+sinf(a)*r;bool ok=inW(x-24,z-24)&&inW(x+24,z+24);for(int k=0;k<49&&ok;k++){int X=x+(k%7-3)*7,ZZ=z+(k/7-3)*7;if(HM(X,ZZ)>58.2f||Dk[gi(X,ZZ)]||occ[gi(X,ZZ)])ok=false;}if(!ok)continue;take(x-24,z-24,x+24,z+24);u32 s=q.nx();int r4=q.i(0,3);add(x-30,z-30,x+30,z+30,[=]{ship(x,z,SEA+1,r4,s);});n++;}fprintf(stderr,"ships %d\n",n);}
  // หอบอส
  for(int i=1;i<9;i++){int x=Z[i].bx,z=Z[i].bz,by=Z[i].by,ii=i;disk(x,z,26,P_KEEP,true);add(x-27,z-27,x+27,z+27,[=]{bosstower(x,z,by,CS[ii],ii);});}
  // ---- นครลอยฟ้า
  {int cx=Z[2].lx,cz=Z[2].lz;const int cy=184;add(cx-215,cz-215,cx+215,cz+215,[=]{island(cx,cy,cz,152,100,2,777,2);});
    add(cx-160,cz-160,cx+160,cz+160,[=]{for(int z=-150;z<=150;z++)for(int x=-150;x<=150;x++){float d=hypotf(x,z);if(!inR(cx+x,cz+z))continue;bool r=fabsf(d-74)<3||fabsf(d-101)<2.2f||(d<=118&&d>64&&(abs(x)<=3||abs(z)<=3));if(r)S(cx+x,cy,cz+z,hf(x,z,4)<.5f?BL("smooth_quartz"):BL("polished_diorite"));}ringwall(cx,cz,cy,120,14,4,CS[2],4,9,0);});
    add(cx-60,cz-60,cx+60,cz+60,[=]{castle(cx,cz,cy+1,2,CS[2],2,"นครลอยฟ้า Halo Citadel");});
    for(int i=0;i<12;i++){float a=i*PI/6+PI/12;int x=cx+roundf(sinf(a)*118),z=cz+roundf(cosf(a)*118);int hh=i%3==1?46:26;add(x-10,z-10,x+10,z+10,[=]{rtower(x,z,cy,i%3==1?7:5,hh,CS[2],i%3==1?28:15);});}
    for(int q=0;q<4;q++)for(int s=-1;s<=1;s+=2){float a=q*PI/2+s*.085f;int x=cx+roundf(sinf(a)*118),z=cz+roundf(cosf(a)*118);add(x-7,z-7,x+7,z+7,[=]{rtower(x,z,cy,4,20,CS[2],12);});}
    vector<Rect> hs;Rng q(66);int n=0;for(int t=0;t<20000&&n<70;t++){float a=q.f()*2*PI,r=79+q.f()*32;int x=cx+sinf(a)*r,z=cz+cosf(a)*r;int w=q.i(3,4)*2+1,d=q.i(7,10);int f=fabsf(sinf(a))>fabsf(cosf(a))?(sinf(a)>0?3:1):(cosf(a)>0?0:2);int e=max(w,d)/2+2;bool ok=abs(x-cx)>e+4&&abs(z-cz)>e+4;for(int k=0;k<4&&ok;k++){float D=hypotf(x+(k&1?e:-e)-cx,z+(k&2?e:-e)-cz);if(D<78||D>114||fabsf(D-101)<1.f)ok=false;}for(auto&o:hs)if(x+e>=o.x0&&x-e<=o.x1&&z+e>=o.z0&&z-e<=o.z1)ok=false;if(!ok)continue;hs.push_back({x-e,z-e,x+e,z+e});addHouse(x,z,cy,f,w,d,q.i(1,3),2,q.nx());n++;}fprintf(stderr,"sky houses %d\n",n);nh+=n;
    for(int i=0;i<24;i++){float a=i*PI/12+.13f;int x=cx+roundf(sinf(a)*69.5f),z=cz+roundf(cosf(a)*69.5f);u32 s=q.nx();if(i%2)add(x-2,z-2,x+2,z+2,[=]{lamp(x,z,cy,CS[2]);});else add(x-9,z-9,x+9,z+9,[=]{tree(T_CHERRY,x,cy+1,z,s);});}
    for(int i=0;i<8;i++){float a=i*PI/4+PI/8;int x=cx+roundf(sinf(a)*133),z=cz+roundf(cosf(a)*133);u32 s=q.nx();add(x-9,z-9,x+9,z+9,[=]{tree(i&1?T_CRYSTAL:T_CHERRY,x,cy+(i&1?0:1),z,s);});}
    // วงแหวนแสงยักษ์
    add(cx-222,cz-222,cx+222,cz+222,[=]{for(int rg=0;rg<3;rg++){float R=rg==0?176:rg==1?196:214,tl=rg==0?.22f:rg==1?-.17f:.10f;int hw=rg==2?2:3;for(int i=0;i<(int)(R*2*PI*2);i++){float a=i/(R*2);float px=cosf(a)*R,pz=sinf(a)*R;float py=cy+34+rg*14+(rg==1?px:rg==0?pz:(px+pz)*.7f)*tl;int seg=((int)(a*180/PI)+rg*7)%30;if(seg>=27)continue;for(int w=-hw;w<=hw;w++){int X=cx+roundf(cosf(a)*(R+w)),ZZ=cz+roundf(sinf(a)*(R+w));S(X,py,ZZ,abs(w)==hw?BL("quartz_pillar[axis=y]"):(w==0?BL("sea_lantern"):BL("smooth_quartz")));if(abs(w)==hw)S(X,py+1,ZZ,BL("purpur_block"));if(w==0&&seg==13)for(int k=-6;k<=6;k++)S(X,py+k,ZZ,abs(k)>4?BL("gold_block"):BL("amethyst_block"));}}}});
    // โซ่ล่ามลงพื้น
    for(int i=0;i<6;i++){float a=i*PI/3+.4f;int x0=cx+sinf(a)*112,z0=cz+cosf(a)*112,x1=cx+sinf(a)*245,z1=cz+cosf(a)*245;if(HM(x1,z1)<SEA+1){x1=cx+sinf(a)*215;z1=cz+cosf(a)*215;}int gy=GY(x1,z1);take(x1-11,z1-11,x1+11,z1+11);add(min(x0,x1)-16,min(z0,z1)-16,max(x0,x1)+16,max(z0,z1)+16,[=]{chainlink(x0,cy-22,z0,x1,gy+9,z1);});}
    add(cx+4,cz+124,cx+30,cz+142,[=]{gate(cx+16,cz+131,cy,2,Z[2].tx,Z[2].ty+1,Z[2].tz+7,"Astralis","ลงไปทุ่งผลึกดารา",CS[2]);});
    int tx=Z[2].tx,tz=Z[2].tz,ty=Z[2].ty;add(tx-20,tz-20,tx+20,tz+20,[=]{gate(tx+13,tz+15,ty,0,cx,cy+1,cz+130,"Halo Citadel","นครลอยฟ้า",CS[2]);});
    // ---- หมู่เกาะลอยฟ้าทั้งแผนที่
    struct I3{int x,y,z;float r;int zn;};vector<I3> is;Rng p(31);
    auto okI=[&](int x,int z,float R,int yy){if(abs(x)>1930-R||abs(z)>1930-R||hypotf(x,z)<CR+36+R)return false;float mh=0;for(int k=0;k<9;k++)mh=max(mh,HM(x+(k%3-1)*R*.7f,z+(k/3-1)*R*.7f));if(mh+R*.72f+22>yy)return false;for(auto&o:is)if(hypotf(o.x-x,o.z-z)<(o.r+R)*1.12f+14)return false;for(int i=1;i<9;i++){if(hypotf(Z[i].tx-x,Z[i].tz-z)<100+R*1.2f)return false;if(hypotf(Z[i].bx-x,Z[i].bz-z)<34+R*1.3f)return false;float lr=i==4?150:i==2?232:i==8?110:64;if(hypotf(Z[i].lx-x,Z[i].lz-z)<lr+R*1.25f)return false;}return true;};
    // ป้อมลอยฟ้า 4 แห่ง
    const int FP[4][3]={{470,300,0},{-600,310,7},{-300,-640,1},{330,-560,3}};const char*FNm[4]={"ป้อมนภา Sky Bastion","ป้อมรัตติกาล Night Bastion","ป้อมน้ำแข็งลอย Ice Bastion","ปราสาทซากุระลอย Sakura Bastion"};
    for(int i=0;i<4;i++){int x=FP[i][0],z=FP[i][1],zn=FP[i][2];float mh=0;for(int k=0;k<25;k++)mh=max(mh,HM(x+(k%5-2)*40,z+(k/5-2)*40));int yy=max(178,min(205,(int)mh+90));is.push_back({x,yy,z,84,zn});add(x-120,z-120,x+120,z+120,[=]{island(x,yy,z,84,66,2,900+i,zn);});add(x-60,z-60,x+60,z+60,[=]{castle(x,z,yy+1,2,CS[zn],20+i,FNm[i]);});add(x+4,z+54,x+30,z+76,[=]{gate(x+17,z+62,yy,2,0,CY+1,20,"Dawnhaven","กลับนครรุ่งอรุณ",CS[zn]);});}
    for(int t=0;t<160000&&is.size()<150;t++){bool in=is.size()<66;if(is.size()>=66&&is.size()<150)in=false;float a=p.f()*2*PI,r=in?CR+70+p.f()*430:sqrtf(p.f())*1720;int x=sinf(a)*r,z=cosf(a)*r;size_t c=is.size();float R=c<22?p.i(40,58):c<60?p.i(30,42):p.i(11,28);int yy=p.i(150,250);if(!okI(x,z,R,yy))continue;int zn=Zn[gi(x,z)];is.push_back({x,yy,z,R,zn});u32 s=p.nx();int m=R*1.4f+8;if(!in){float u=p.f();R=u<.22f?p.i(38,56):u<.45f?p.i(30,38):p.i(12,28);if(!okI(x,z,R,yy))continue;}int typ=R>=38?p.i(0,4):R>=30?p.i(0,3):5;int kd=R>=30?(typ==4?0:1):0;add(x-m,z-m,x+m,z+m,[=]{island(x,yy,z,R,R*.9f,typ==0||typ==2?2:kd,s,zn);});
      if(typ==0){int n=R>=44?7:5;float rr=R*.52f;for(int k=0;k<n;k++){float an=k*2*PI/n+.3f;int hx=x+roundf(sinf(an)*rr),hz=z+roundf(cosf(an)*rr);int f=fabsf(sinf(an))>fabsf(cosf(an))?(sinf(an)>0?3:1):(cosf(an)>0?0:2);if(rr*2*PI/n<15)break;addHouse(hx,hz,yy,f,7,p.i(7,9),p.i(1,2),zn,p.nx());nh++;}add(x-6,z-6,x+6,z+6,[=]{fountain(x,z,yy,CS[zn],5);});}
      else if(typ==1){int R1=R>=44?9:7,H1=min(64,300-yy-34);H1=max(H1,18);int H2=H1;add(x-14,z-14,x+14,z+14,[=]{rtower(x,z,yy,R1,H2,CS[zn],26);});for(int k=0;k<3;k++){float an=k*2*PI/3+.5f;int hx=x+roundf(sinf(an)*(R1+9)),hz=z+roundf(cosf(an)*(R1+9));add(hx-8,hz-8,hx+8,hz+8,[=]{rtower(hx,hz,yy,4,H2/2+k*3,CS[zn],12);});}}
      else if(typ==2){int T5=yy>225?4:6;add(x-22,z-22,x+22,z+22,[=]{pagoda(x,z,yy,T5);});}
      else if(typ==3){int R2=R*.55f;add(x-R2-2,z-R2-2,x+R2+2,z+R2+2,[=]{skytemple(x,z,yy,R2,CS[zn]);});}
      else if(typ==4){add(x-16,z-16,x+16,z+16,[=]{giantsword(x,z,yy,min(78,305-yy),.03f,p_dir(s),s%4);});}
      else if(R>19&&p.c(.4f)){int rr=p.i(3,4),hh=p.i(14,28);add(x-9,z-9,x+9,z+9,[=]{rtower(x,z,yy+1,rr,hh,CS[zn],rr*3);});}}
    int nb=0;for(size_t i=1;i<is.size();i++){vector<pair<float,int>> v;for(size_t j=0;j<i;j++){float d=hypotf(is[i].x-is[j].x,is[i].z-is[j].z);if(d<260&&abs(is[i].y-is[j].y)<(d-is[i].r*.7f-is[j].r*.7f)*.62f)v.push_back({d-is[j].r,(int)j});}sort(v.begin(),v.end());for(size_t k=0;k<v.size()&&k<(is[i].r>=30?2u:1u);k++){auto A=is[i],C=is[v[k].second];float d=hypotf(C.x-A.x,C.z-A.z);float dx=(C.x-A.x)/d,dz=(C.z-A.z)/d;auto er=[](const I3&o){return o.r>=30?o.r*.80f:o.r*.72f;};int x0=A.x+dx*er(A),z0=A.z+dz*er(A),x1=C.x-dx*er(C),z1=C.z-dz*er(C);bool cr=false;for(size_t j=0;j<is.size();j++)if((int)j!=v[k].second&&j!=i){float t=cl(((is[j].x-x0)*dx+(is[j].z-z0)*dz)/d);float qx=lerp(x0,x1,t),qz=lerp(z0,z1,t);if(hypotf(is[j].x-qx,is[j].z-qz)<is[j].r+4&&abs(is[j].y-lerp(A.y,C.y,t))<is[j].r)cr=true;}if(cr)continue;add(min(x0,x1)-4,min(z0,z1)-4,max(x0,x1)+4,max(z0,z1)+4,[=]{bridgeRope(x0,A.y+1,z0,x1,C.y+1,z1);});nb++;}}
    // ซุ้มจากลานเมืองขึ้นหมู่เกาะ
    {auto A=is[0];add(20,-34,34,-20,[=]{gate(27,-27,CY,2,A.x+17,A.y+1,A.z+66,"Sky Isles","หมู่เกาะลอยฟ้า",CS[2]);});}
    // เรือเหาะ
    int na=0;for(int t=0;t<4000&&na<18;t++){auto&I=is[p.i(0,is.size()-1)];float a=p.f()*2*PI,r=I.r*1.4f+30;int x=I.x+sinf(a)*r,z=I.z+cosf(a)*r,yy=I.y+p.i(-6,14);bool ok=abs(x)<1950&&abs(z)<1950&&HM(x,z)<yy-20;for(auto&o:is)if(hypotf(o.x-x,o.z-z)<o.r*1.3f+26)ok=false;if(!ok)continue;is.push_back({x,yy,z,4,0});u32 s=p.nx();int r4=p.i(0,3);add(x-30,z-30,x+30,z+30,[=]{ship(x,z,yy,r4,s);});na++;}
    fprintf(stderr,"islands %zu bridges %d airships %d\n",is.size()-na,nb,na);
  }
  // ---- ดาบยักษ์ และโครงกระดูกมังกร
  {Rng p(88);int ns3=0;for(int t=0;t<30000&&ns3<34;t++){float a=p.f()*2*PI,r=CR+60+p.f()*1300;int x=sinf(a)*r,z=cosf(a)*r;float h=HM(x,z);if(h<SEA+2||h>130||!freeR(x-14,z-14,x+14,z+14)||hypotf(x-Z[4].lx,z-Z[4].lz)<150)continue;bool ok=true;for(int i=1;i<9;i++)if(hypotf(Z[i].tx-x,Z[i].tz-z)<125)ok=false;if(!ok)continue;take(x-12,z-12,x+12,z+12);u32 s=p.nx();int H3=p.i(38,84);float tl=(p.f()-.5f)*.36f,dr=p.f()*PI;int zn=Zn[gi(x,z)],co=zn==7?1:zn==8||zn==6?2:zn==2?3:0;add(x-60,z-60,x+60,z+60,[=]{giantsword(x,z,GY(x,z),H3,tl,dr,co);});(void)s;ns3++;}
   int dx=-1010,dz=640;int dy=(int)HM(dx,dz);take(dx-60,dz-60,dx+60,dz+60);add(dx-190,dz-190,dx+190,dz+190,[=]{dragonbones(dx,dz,dy,2.2f);});}
  fprintf(stderr,"houses %d structs %zu\n",nh,SL.size());
}
// ไร่นา กังหัน ซากปรัก (หลังลงถนนแล้ว)
static void plan2(){Rng q(55);const char*cr[4]={"wheat[age=7]","carrots[age=7]","potatoes[age=7]","wheat[age=5]"};int nf=0,nw=0,nr=0;
  auto clear=[&](int x0,int z0,int x1,int z1,float mx){float lo=1e9,hi=-1e9;for(int z=z0;z<=z1;z++)for(int x=x0;x<=x1;x++){if(!inW(x,z))return false;size_t k=gi(x,z);if(occ[k]||Pt[k]||Dk[k]||Oc[k])return false;lo=min(lo,Hm[k]);hi=max(hi,Hm[k]);}return lo>=SEA+1&&hi-lo<mx;};
  for(int t=0;t<60000&&nf<190;t++){float a=q.f()*2*PI,r=CR+36+q.f()*230;int x=sinf(a)*r,z=cosf(a)*r;int w=q.i(8,14),d=q.i(6,11);if(!clear(x-w-1,z-d-1,x+w+1,z+d+1,3.2f))continue;float s=0;int n=0;for(int b=-d;b<=d;b++)for(int e=-w;e<=w;e++){s+=HM(x+e,z+b);n++;}int y=(int)(s/n);int c=q.i(0,3);for(int b=-d;b<=d;b++)for(int e=-w;e<=w;e++){size_t k=gi(x+e,z+b);Hm[k]=y+.5f;Pt[k]=P_FIELD;occ[k]=1;}string crop=cr[c];nf++;
    add(x-w,z-d,x+w,z+d,[=]{for(int b=-d;b<=d;b++)for(int e=-w;e<=w;e++){bool ed=abs(b)==d||abs(e)==w;S(x+e,y,z+b,ed?BL("grass_block"):(e%6==0?BL("water[level=0]"):BL("farmland[moisture=7]")));if(ed){if(!(b==d&&abs(e)<2))S(x+e,y+1,z+b,BL("oak_fence"));if(abs(b)==d&&abs(e)==w)S(x+e,y+2,z+b,BL("lantern[hanging=false]"));}else if(e%6!=0)S(x+e,y+1,z+b,B(crop));}});}
  for(int t=0;t<20000&&nw<7;t++){float a=q.f()*2*PI,r=CR+50+q.f()*210;int x=sinf(a)*r,z=cosf(a)*r;if(!clear(x-8,z-8,x+8,z+8,4))continue;take(x-9,z-9,x+9,z+9);int y=GY(x,z),rr=q.i(0,3);add(x-15,z-15,x+15,z+15,[=]{windmill(x,z,y,rr);});nw++;}
  for(int t=0;t<20000&&nr<120;t++){int x=q.i(-1750,1750),z=q.i(-1750,1750);if(hypotf(x,z)<430||!clear(x-12,z-12,x+12,z+12,9))continue;take(x-12,z-12,x+12,z+12);int zn=Zn[gi(x,z)];u32 s=q.nx();add(x-13,z-13,x+13,z+13,[=]{ruins(x,z,s,CS[zn]);});nr++;}
  // บ้านไร่ริมทาง
  int nc=0;for(int t=0;t<40000&&nc<90;t++){int x=q.i(-1700,1700),z=q.i(-1700,1700);if(hypotf(x,z)<290||!clear(x-9,z-9,x+9,z+9,3.f))continue;bool nr2=false;int f=0;for(int r=0;r<4&&!nr2;r++)for(int k=9;k<34;k+=2){int X=x+DX[r]*k,ZZ=z+DZ[r]*k;if(inW(X,ZZ)&&Pt[gi(X,ZZ)]==P_ROAD){nr2=true;f=r;break;}}if(!nr2)continue;int zn=Zn[gi(x,z)];int y=GY(x,z);take(x-9,z-9,x+9,z+9);for(int b=-9;b<=9;b++)for(int e=-9;e<=9;e++)Hm[gi(x+e,z+b)]=lerp(y+.5f,HM(x+e,z+b),ss(7,9.5f,max(abs(e),abs(b))));addHouse(x,z,y,f,q.i(3,4)*2+1,q.i(8,11),q.i(1,2),zn,q.nx());nc++;}
  fprintf(stderr,"fields %d mills %d ruins %d cottages %d\n",nf,nw,nr,nc);
}
static const char* BIO[]={"plains","snowy_slopes","meadow","cherry_grove","old_growth_birch_forest","river","desert","dark_forest","stony_peaks","ocean","beach","frozen_peaks","flower_forest","badlands","deep_ocean","snowy_taiga","sparse_jungle"};
static void biomes(){for(int z=-OFF;z<OFF;z++)for(int x=-OFF;x<OFF;x++){size_t k=gi(x,z);float h=Hm[k];int zn=Zn[k];int b;float r=hypotf(x,z);if(h<48&&r>1400)b=14;else if(h<SEA-1)b=r>1500?9:(zn==1?1:zn==4?16:5);else if(h<SEA+2.2f&&r>1300)b=10;else switch(zn){case 0:b=fbm(x/160.f,z/160.f,3,71)>.12f?12:0;break;case 1:b=h>165?11:h>92?1:15;break;case 2:b=2;break;case 3:b=3;break;case 4:b=16;break;case 5:b=12;break;case 6:b=h>88?13:6;break;case 7:b=7;break;default:b=8;}Bi[k]=b;}}
// ---------- คอลัมน์ภูมิประเทศ
static void columns(){
  const u16 stn=BL("stone"),dsl=BL("deepslate[axis=y]"),bed=BL("bedrock"),wat=BL("water[level=0]"),lav=BL("lava[level=0]"),grs=BL("grass_block"),drt=BL("dirt"),snd=BL("sand"),sst=BL("sandstone"),rsd=BL("red_sand"),grv=BL("gravel"),cly=BL("clay"),snb=BL("snow_block"),pik=BL("packed_ice"),cal=BL("calcite"),tuf=BL("tuff"),bas=BL("basalt[axis=y]"),sba=BL("smooth_basalt"),bls=BL("blackstone"),mag=BL("magma_block"),pod=BL("podzol"),crd=BL("coarse_dirt"),mos=BL("moss_block"),mud=BL("mud"),ands=BL("andesite"),dio=BL("diorite"),gns=BL("grass_block[snowy=true]"),ice=BL("ice");
  const u16 TC[7]={BL("terracotta"),BL("orange_terracotta"),BL("yellow_terracotta"),BL("white_terracotta"),BL("red_terracotta"),BL("orange_terracotta"),BL("brown_terracotta")};
  const u16 st1[6]={BL("stone_bricks"),BL("polished_andesite"),BL("cobblestone"),BL("andesite"),BL("stone_bricks"),BL("mossy_stone_bricks")};
  for(int z=RZ0;z<RZ0+RD;z++)for(int x=RX0;x<RX0+RW;x++){
    if(!inW(x,z))continue;
    float rr=hypotf(x,z),an2=atan2f(z,x);float edge=2006+ns(cosf(an2)*9,sinf(an2)*9,707)*26+ns(x/14.f,z/14.f,708)*5;if(rr>edge)continue;float ein=edge-rr;
    float spk=powf(max(0.f,fbm(x/34.f,z/34.f,4,711)*1.9f),1.5f);float btf=6+30*powf(rr/2006,5)+fbm(x/120.f,z/120.f,3,712)*9-spk*22;int bot=max(-14,(int)floorf(btf));
    bool spill=ns(cosf(an2)*11,sinf(an2)*11,715)>.12f;if(ein<7&&!spill)Hm[gi(x,z)]=max(Hm[gi(x,z)],SEA-6+(7-ein)*1.1f+ns(x/5.f,z/5.f,716)*3);else if(ein<7)Hm[gi(x,z)]=max(Hm[gi(x,z)],SEA-1.5f);
    size_t k=gi(x,z);int h=min(300,(int)floorf(Hm[k]));int zn=Zn[k];u8 p=Pt[k];float sl=max(fabsf(HM(x+1,z)-HM(x-1,z)),fabsf(HM(x,z+1)-HM(x,z-1)))*.5f;float sl2=max(fabsf(HM(x+3,z)-HM(x-3,z)),fabsf(HM(x,z+3)-HM(x,z-3)))/6;float r1=hf(x,z,1),r2=hf(x,z,2);float pn=fbm(x/38.f,z/38.f,4,61)*1.7f;bool steep=sl2>1.15f+pn*.25f;u16 top,fil,rock=stn;int fd=3+(r1<.5f);
    int dsY=(int)(ns(x/40.f,z/40.f,5)*4);
    switch(zn){
     case 0:top=grs;fil=drt;break;
     case 1:rock=pn>.1f?stn:ands;if(steep){top=fil=h>150?(r1<.3f?pik:stn):rock;if(r2<.25f)top=snb;}else{top=h>86||pn>-.2f?snb:gns;fil=h>86?snb:drt;}break;
     case 2:rock=pn>.0f?cal:dio;top=steep?rock:(pn>.42f?mos:grs);fil=steep?rock:drt;if(!steep&&fbm(x/46.f,z/46.f,4,66)>.30f)top=r1<.7f?cal:dio;break;
     case 3:top=steep?stn:grs;fil=steep?stn:drt;break;
     case 4:rock=pn>0?stn:BL("mossy_cobblestone");top=steep?rock:(pn>.25f?mos:pn<-.35f?pod:grs);fil=steep?rock:drt;break;
     case 5:top=h<=SEA+1?snd:grs;fil=h<=SEA+1?snd:drt;break;
     case 6:rock=sst;if(h>84&&(steep||h>90)){top=rsd;fil=0;fd=60;}else{top=snd;fil=snd;fd=4;if(steep){top=fil=sst;}}break;
     case 7:top=steep?stn:(pn>.3f?pod:pn<-.4f?crd:grs);if(h<=SEA+1)top=mud;fil=steep?stn:drt;break;
     default:{rock=pn>.1f?bas:bls;float lv=fabsf(ns(x/24.f,z/24.f,88));top=lv<.035f&&!steep?mag:pn>.25f?bas:pn>-.1f?tuf:(r1<.5f?bls:sba);fil=rock;if(h+pn*30>178)top=r1<.12f?mag:bls;}}
    if(h<SEA&&p!=P_MOAT){top=zn==8?bls:(pn>.35f?cly:pn<-.3f?grv:snd);fil=zn==8?bls:snd;}
    else if(h<=SEA+1&&zn!=8&&zn!=7&&zn!=1&&p==0&&(hypotf(x,z)>1200||pn>.0f)){top=snd;fil=snd;}
    bot=min(bot,h-5);for(int y=bot;y<=h;y++){u16 b;if(y==h)b=top;else if(y<=bot+1&&bot<4&&r2<.10f)b=r1<.4f?BL("amethyst_block"):cal;else if(y>h-fd){if(fil)b=fil;else b=y<82?sst:TC[((y+(int)(pn*2))%14)/2%7];}else b=y>dsY+30?rock:stn;S(x,y,z,b);}
    if(spk>.75f&&r1<.05f)for(int y=1;y<4+r2*9;y++)S(x,bot-y,z,y>10?BL("sea_lantern"):cal);
    if(spill&&ein<2.2f){for(int y=YMIN;y<=SEA;y++)S(x,y,z,y==SEA?wat:BL("water[level=8]"));continue;}
    if(h<SEA){for(int y=h+1;y<=SEA;y++)S(x,y,z,wat);if(zn==1&&p==0&&h<SEA&&ns(x/30.f,z/30.f,68)>-.15f)S(x,SEA,z,ice);}
    // ปล่องลาวา
    if(zn==8||p==P_LAVA){float d=hypotf(x-Z[8].lx,z-Z[8].lz);if(d<72&&h<212)for(int y=h+1;y<=212;y++)S(x,y,z,lav);if(p==P_LAVA&&h>=62){S(x,h,z,lav);if(h<211&&d<90)for(int y=h+1;y<=min(212,h+1);y++)S(x,y,z,d<72?lav:0);}}
    // พื้นเมือง
    int st=zn;if(hypotf(x,z)<CR+30)st=0;
    if(p==P_STREET){u16 q;switch(st){case 6:q=r1<.5f?BL("smooth_sandstone"):r1<.8f?BL("cut_sandstone"):BL("sandstone");break;case 3:q=r1<.45f?BL("polished_andesite"):r1<.8f?BL("stone_bricks"):BL("gravel");break;case 1:q=r1<.5f?BL("cobbled_deepslate"):r1<.8f?BL("polished_deepslate"):BL("snow_block");break;case 8:q=r1<.5f?BL("polished_blackstone_bricks"):r1<.85f?BL("blackstone"):BL("cracked_polished_blackstone_bricks");break;case 7:q=r1<.4f?BL("cobblestone"):r1<.7f?BL("mossy_cobblestone"):BL("deepslate_bricks");break;case 2:q=r1<.5f?BL("polished_diorite"):r1<.85f?BL("smooth_quartz"):BL("calcite");break;default:q=st1[(int)(r1*5.99f)];}S(x,h,z,q);}
    else if(p==P_PLAZA){float d=0;if(st==0)d=hypotf(x,z);else d=hypotf(x-Z[zn].tx,z-Z[zn].tz);int q=(int)(d+.5f);u16 b;float a=atan2f(z-(st?Z[zn].tz:0),x-(st?Z[zn].tx:0));bool ray=fabsf(fmodf(a/(PI/8)+32.5f,1.f)-.5f)<.07f;if(st==0&&d>48)b=((x+z)&1)?BL("polished_andesite"):BL("stone_bricks");else if(q%12==0)b=B(CS[st].trim);else if(ray)b=B(CS[st].roofB);else b=(q%12<6)?B(CS[st].floor):B(CS[st].wall2);S(x,h,z,b);}
    else if(p==P_ROAD){u16 q;if(zn==6)q=r1<.5f?BL("smooth_sandstone"):r1<.8f?sst:BL("cut_sandstone");else if(zn==8)q=r1<.6f?BL("blackstone"):BL("polished_blackstone_bricks");else if(zn==1)q=r1<.6f?BL("cobbled_deepslate"):r1<.8f?grv:BL("packed_ice");else q=r1<.3f?BL("dirt_path"):r1<.5f?grv:r1<.68f?BL("cobblestone"):r1<.8f?crd:r1<.92f?BL("andesite"):BL("stone_bricks");S(x,h,z,q);}
    else if(p==P_YARD&&h>=SEA){u16 q=st==0?grs:top;if(st==8)q=pn>0?tuf:bls;S(x,h,z,q);}
    else if(p==P_MOAT){for(int y=40;y<=h;y++)S(x,y,z,y==h?grv:stn);}
    // สะพาน
    if(Dk[k]&&Oc[k]>=1&&Oc[k]<=4){int d=Dk[k];int o=Oc[k];u16 br=zn==6?BL("cut_sandstone"):zn==8?BL("polished_blackstone_bricks"):BL("stone_bricks");for(int y=d;y<d+5&&y>h;y++)S(x,y,z,0);S(x,d,z,o<=2?br:(r1<.6f?br:BL("polished_andesite")));S(x,d-1,z,br);if(o<=2){S(x,d+1,z,zn==6?BL("sandstone_wall"):zn==8?BL("polished_blackstone_brick_wall"):BL("stone_brick_wall"));if(o==2){S(x,d+2,z,BL("lantern[hanging=false]"));}}if(o==2||o==4)for(int y=d-2;y>=h-2&&y>YMIN+3;y--)S(x,y,z,br);}
    else if(Dk[k]==0&&p==0&&!occ[k]&&h>=SEA&&h+1<YMIN+YH&&Oc[k]==0){ // พืชคลุมดิน
      float q=r2;u16 g=0;float fl=ns(x/18.f,z/18.f,91);switch(zn){case 0:case 5:if(top==grs){if(q<.26f)g=BL("grass");else if(q<.265f)g=BL("fern");else if(q<.265f+max(0.f,fl)*.09f){int f=(int)(r1*6);g=f==0?BL("poppy"):f==1?BL("dandelion"):f==2?BL("azure_bluet"):f==3?BL("oxeye_daisy"):f==4?BL("cornflower"):BL("allium");}}break;
        case 1:if(!steep&&q<.5f)g=B("snow[layers="+to_string(1+(int)(r1*3))+"]");break;
        case 2:if(top==grs||top==mos){if(q<.12f)g=BL("grass");else if(q<.12f+max(0.f,fl+.2f)*.08f)g=r1<.4f?BL("allium"):r1<.7f?BL("blue_orchid"):BL("amethyst_cluster[facing=up]");}break;
        case 3:if(top==grs){if(q<.16f)g=BL("grass");else if(q<.16f+max(0.f,fl+.35f)*.3f)g=r1<.4f?BL("pink_petals[flower_amount=4]"):r1<.75f?BL("pink_petals[flower_amount=2]"):BL("pink_tulip");}break;
        case 4:if(top==grs||top==mos||top==pod){if(q<.24f)g=BL("fern");else if(q<.34f)g=BL("grass");else if(q<.35f)g=BL("azalea");else if(q<.358f)g=BL("brown_mushroom");else if(q<.366f)g=BL("lily_of_the_valley");}break;
        case 6:if(top==snd&&q<.012f)g=BL("dead_bush");break;
        case 7:if(top==grs||top==pod){if(q<.13f)g=BL("grass");else if(q<.16f)g=BL("fern");else if(q<.17f)g=BL("red_mushroom");else if(q<.18f)g=BL("wither_rose")*0;}break;
        default:if(top!=mag&&q<.006f)g=BL("fire")*0;}
      if(g)S(x,h+1,z,g);}
    else if(p==P_YARD&&!occ[k]&&st!=6&&st!=8&&st!=1&&h>=SEA){if(r2<.2f)S(x,h+1,z,BL("grass"));else if(r2<.26f){int f=(int)(r1*4);S(x,h+1,z,f==0?BL("poppy"):f==1?BL("cornflower"):f==2?BL("oxeye_daisy"):BL("allium"));}}
    if(zn==7&&h<SEA&&h>SEA-4&&p==0&&r1<.12f)S(x,SEA+1,z,BL("lily_pad"));if(zn==5&&h<SEA-2&&h>SEA-9&&r1<.12f)S(x,h+1,z,BL("seagrass"));
  }
}
// ถ้ำ + แร่
static void underground(){int M=70;struct Ore{const char*n;int lo,hi,cnt,sz;};static const Ore O[]={{"coal_ore",10,190,16,11},{"iron_ore",-20,140,13,7},{"copper_ore",-10,90,9,8},{"gold_ore",-50,30,4,7},{"redstone_ore",-60,14,6,6},{"lapis_ore",-50,50,3,6},{"diamond_ore",-60,14,4,5},{"emerald_ore",60,200,3,2}};
  auto cx0=[&](int v){return (int)floorf(v/16.f);};for(int cz=cx0(RZ0)-1;cz<=cx0(RZ0+RD-1)+1;cz++)for(int cx=cx0(RX0)-1;cx<=cx0(RX0+RW-1)+1;cx++){Rng R(h2(cx,cz,1234));for(auto&o:O){u16 a=B(o.n),b=B(string("deepslate_")+o.n);for(int i=0;i<o.cnt;i++){int x=cx*16+R.i(0,15),y=R.i(o.lo,o.hi),z=cz*16+R.i(0,15);for(int s=0;s<o.sz;s++){u16 g=G(x,y,z);if(g==BL("stone"))S(x,y,z,a);else if(g==BL("deepslate[axis=y]"))S(x,y,z,b);int d=R.i(0,5);if(d==0)x++;else if(d==1)x--;else if(d==2)y++;else if(d==3)y--;else if(d==4)z++;else z--;}}}}
  // อุโมงค์
  for(int gz=(RZ0-M*3)/96-1;gz<=(RZ0+RD+M*3)/96+1;gz++)for(int gx=(RX0-M*3)/96-1;gx<=(RX0+RW+M*3)/96+1;gx++){Rng R(h2(gx,gz,777));int n=R.i(0,2);for(int w=0;w<n;w++){float x=gx*96+R.f()*96,z=gz*96+R.f()*96,y=R.i(12,44),a=R.f()*6.28f,p=0;int L2=R.i(90,190);float rad=R.f()*1.8f+1.7f;for(int s=0;s<L2;s++){a+=(R.f()-.5f)*.35f;p=p*.9f+(R.f()-.5f)*.16f;x+=cosf(a)*1.5f;z+=sinf(a)*1.5f;y+=p*2;if(y<9)y=9;if(y>50)y=50;float q=rad*(1+.5f*sinf(s*.13f))+(s%60==30?3:0);if(x+q<RX0||x-q>RX0+RW||z+q<RZ0||z-q>RZ0+RD)continue;int I=(int)q+1;for(int c=-I;c<=I;c++)for(int b=-I;b<=I;b++)for(int e=-I;e<=I;e++)if(e*e+b*b+c*c*1.6f<=q*q){int X=x+e,Y=y+c,ZZ=z+b;if(!inW(X,ZZ)||Y>HM(X,ZZ)-9||Y>SEA-14)continue;u16 g=G(X,Y,ZZ);if(g&&g!=BL("water[level=0]")&&g!=BL("water[level=8]")&&g!=BL("lava[level=0]"))S(X,Y,ZZ,0);}}}}
}
static void vegetation(){const int C=5;int z0=(int)floorf((RZ0-16)/(float)C),z1=(RZ0+RD+16)/C,x0=(int)floorf((RX0-16)/(float)C),x1=(RX0+RW+16)/C;
  for(int gz=z0;gz<=z1;gz++)for(int gx=x0;gx<=x1;gx++){u32 s=h2(gx,gz,4321);int x=gx*C+(s%C),z=gz*C+((s>>8)%C);if(!inW(x-3,z-3)||!inW(x+3,z+3))continue;size_t k=gi(x,z);float h=Hm[k];if(h<SEA+1||hypotf(x,z)>1965)continue;int zn=Zn[k];float p=hf(gx,gz,5);float f=fbm(x/95.f,z/95.f,3,601);float sl=max(fabsf(HM(x+2,z)-HM(x-2,z)),fabsf(HM(x,z+2)-HM(x,z-2)))/4;int kd=-1,sp=2;float c=hf(gx,gz,6);
    switch(zn){case 0:if(p<.015f+max(0.f,f)*.42f)kd=c<.6f?T_OAK:c<.85f?T_BIRCH:c<.93f?T_BUSH:T_BOULDER;break;
     case 1:if(h<140&&p<.05f+max(0.f,f+.25f)*.4f)kd=c<.88f?T_SPRUCE:c<.95f?T_ICE:T_BOULDER;else if(p<.012f)kd=T_ICE;break;
     case 2:if(p<.03f+max(0.f,f)*.16f)kd=c<.62f?T_CRYSTAL:c<.8f?T_BIRCH:T_CHERRY;break;
     case 3:if(p<.05f+max(0.f,f+.2f)*.30f)kd=c<.9f?T_CHERRY:c<.95f?T_BOULDER:T_BUSH;break;
     case 4:if(p<.1f+max(0.f,f+.3f)*.2f)kd=c<.13f?T_GIANT:c<.5f?T_JUNGLE:c<.62f?T_MUSHR:c<.72f?T_MUSHB:c<.9f?T_OAK:T_BUSH;break;
     case 5:if(p<.03f+max(0.f,f)*.2f)kd=h<SEA+4||c<.3f?T_PALM:c<.7f?T_OAK:T_BUSH;break;
     case 6:if(p<.018f)kd=c<.72f?T_CACTUS:c<.86f?T_DEAD:T_BOULDER;else if(h<SEA+4&&p<.12f)kd=T_PALM;break;
     case 7:if(p<.16f+max(0.f,f+.3f)*.32f)kd=c<.74f?T_DARK:c<.86f?T_DEAD:c<.92f?T_MUSHR:c<.97f?T_MUSHB:T_BOULDER;break;
     default:if(p<.04f)kd=c<.45f?T_DEAD:c<.8f?T_BASALT:T_BOULDER;}
    if(kd<0)continue;if(sl>1.5f&&kd!=T_BOULDER&&kd!=T_ICE&&kd!=T_CRYSTAL)continue;if(kd==T_GIANT||kd==T_DARK||kd==T_JUNGLE)sp=4;if(kd==T_BASALT)sp=5;if(kd==T_CHERRY)sp=3;bool ok=true;for(int b=-sp;b<=sp&&ok;b++)for(int e=-sp;e<=sp;e++){int X=x+e,ZZ=z+b;if(!inW(X,ZZ))continue;size_t q=gi(X,ZZ);if(occ[q]||Pt[q]||Dk[q]||Oc[q]){ok=false;break;}}if(!ok)continue;
    int y=GY(x,z);if(kd==T_CACTUS){if(BT[G(x,y,z)].name!="minecraft:sand"&&inR(x,z))continue;tree(kd,x,y,z,s);}else tree(kd,x,y+(kd==T_BOULDER||kd==T_BASALT||kd==T_ICE||kd==T_CRYSTAL?0:1),z,s);}}
static void genRegion(int x0,int z0,int w,int d){RX0=x0;RZ0=z0;RW=w;RD=d;memset(RB,0,(size_t)w*d*YH*2);RBE.clear();columns();underground();vegetation();for(auto&s:SL)if(s.x1>=x0&&s.x0<x0+w&&s.z1>=z0&&s.z0<z0+d)s.f();
  for(int z=z0;z<z0+d;z++)for(int x=x0;x<x0+w;x++){if(!inW(x,z))continue;for(int y=YMIN+YH-1;y>YMIN;y--){u16 b=RB[ix(x,y,z)];if(b&&BT[b].solid){Top[gi(x,z)]=(BT[b].col<<8>>8)|((u32)((y-YMIN)>>1)<<24);break;}}}}
// ---------- เขียน chunk
static string zc(const string&d){uLongf n=compressBound(d.size());string o(n,0);compress2((Bytef*)&o[0],&n,(const Bytef*)d.data(),d.size(),7);o.resize(n);return o;}
static string chunkNbt(int cx,int cz,vector<const BE*>&bes){NB n;n.C("");n.I("DataVersion",3465);n.I("xPos",cx);n.I("zPos",cz);n.I("yPos",-4);n.St("Status","minecraft:full");n.L("LastUpdate",0);n.L("InhabitedTime",0);n.By("isLightOn",0);
  static vector<int> mp(65536,-1);vector<vector<short>> pp(24);n.Li("sections",10,24);int bx=cx*16-OX,bz=cz*16-OZ;vector<array<int,4>> extra;u16 blk[4096];
  for(int s=0;s<24;s++){n.By("Y",s-4);vector<u16> pal;bool same=true;for(int y=0;y<16;y++)for(int z=0;z<16;z++){u16*r=&RB[ix(bx,YMIN+s*16+y,bz+z)];memcpy(blk+(y*16+z)*16,r,32);}for(int i=0;i<4096;i++){u16 b=blk[i];if(b!=blk[0])same=false;if(mp[b]<0){mp[b]=pal.size();pal.push_back(b);}}
    n.C("block_states");n.Li("palette",10,pal.size());for(u16 b:pal){n.St("Name",BT[b].name);if(BT[b].props.size()){n.C("Properties");for(auto&p:BT[b].props)n.St(p.first,p.second);n.E();}n.E();}
    if(!same){int bits=4;while((1<<bits)<(int)pal.size())bits++;int per=64/bits,cnt=(4096+per-1)/per;n.tag(12,"data");n.i(cnt);for(int i=0;i<cnt;i++){u64 v=0;for(int j=0;j<per&&i*per+j<4096;j++)v|=(u64)mp[blk[i*per+j]]<<(j*bits);n.l((int64_t)v);}}n.E();
    for(int i=0;i<4096;i++){const BState&t=BT[blk[i]];if(t.post)pp[s].push_back((i&15)|((i>>8)<<4)|(((i>>4)&15)<<8));if(t.name=="minecraft:red_bed"||t.name=="minecraft:campfire"||t.name=="minecraft:furnace"||t.name=="minecraft:barrel")extra.push_back({bx+(i&15),YMIN+s*16+(i>>8),bz+((i>>4)&15),t.name=="minecraft:red_bed"?0:t.name=="minecraft:campfire"?1:t.name=="minecraft:furnace"?2:3});}
    for(u16 b:pal)mp[b]=-1;
    n.C("biomes");vector<int> bp;int bi[64];for(int i=0;i<64;i++){int x=bx+(i&3)*4+2,z=bz+((i>>2)&3)*4+2;int v=inW(x,z)?Bi[gi(x,z)]:14;int q=-1;for(size_t j=0;j<bp.size();j++)if(bp[j]==v)q=j;if(q<0){q=bp.size();bp.push_back(v);}bi[i]=q;}n.Li("palette",8,bp.size());for(int v:bp)n.str(string("minecraft:")+BIO[v]);if(bp.size()>1){int bits=1;while((1<<bits)<(int)bp.size())bits++;int per=64/bits,cnt=(64+per-1)/per;n.tag(12,"data");n.i(cnt);for(int i=0;i<cnt;i++){u64 v=0;for(int j=0;j<per&&i*per+j<64;j++)v|=(u64)bi[i*per+j]<<(j*bits);n.l((int64_t)v);}}n.E();n.E();}
  vector<const BE*> be2;for(auto*b:bes){const string&nm=BT[RB[ix(b->x,b->y,b->z)]].name;bool ok=nm.find("chest")!=string::npos||nm.find("spawner")!=string::npos||nm.find("sign")!=string::npos||nm.find("command")!=string::npos;if(ok)be2.push_back(b);}
  static const char* EX[4]={"minecraft:bed","minecraft:campfire","minecraft:furnace","minecraft:barrel"};n.Li("block_entities",10,be2.size()+extra.size());for(auto*b:be2){n.o+=b->nbt;n.I("x",b->x+OX);n.I("y",b->y);n.I("z",b->z+OZ);n.By("keepPacked",0);n.E();}for(auto&e:extra){n.St("id",EX[e[3]]);n.I("x",e[0]+OX);n.I("y",e[1]);n.I("z",e[2]+OZ);n.By("keepPacked",0);n.E();}
  n.Li("PostProcessing",9,24);for(auto&v:pp){n.b(2);n.i(v.size());for(short s:v)n.s(s);}n.Li("block_ticks",10,0);n.Li("fluid_ticks",10,0);n.C("Heightmaps");n.E();n.C("structures");n.C("References");n.E();n.C("starts");n.E();n.E();n.E();return n.o;}
static size_t writeRegion(const string&dir,int rx,int rz){vector<vector<const BE*>> bs(1024);for(auto&b:RBE)bs[((b.z-RZ0)>>4)*32+((b.x-RX0)>>4)].push_back(&b);string body;string loc(4096,0),tm(4096,0);u32 sec=2;for(int cz=0;cz<32;cz++)for(int cx=0;cx<32;cx++){int sx=(rx*32+cx)*16-OX,sz=(rz*32+cz)*16-OZ;bool any=false;for(int y=0;y<YH&&!any;y++)for(int q=0;q<16&&!any;q++){const u64*r=(const u64*)&RB[ix(sx,YMIN+y,sz+q)];if(r[0]|r[1]|r[2]|r[3])any=true;}if(!any)continue;string c=zc(chunkNbt(rx*32+cx,rz*32+cz,bs[cz*32+cx]));u32 len=c.size()+1;string e;e.push_back(len>>24);e.push_back(len>>16);e.push_back(len>>8);e.push_back(len);e.push_back(2);e+=c;u32 ns2=(e.size()+4095)/4096;e.resize(ns2*4096,0);int i=(cz*32+cx)*4;loc[i]=sec>>16;loc[i+1]=sec>>8;loc[i+2]=sec;loc[i+3]=ns2;tm[i+3]=1;sec+=ns2;body+=e;}
  string fn=dir+"/region/r."+to_string(rx)+"."+to_string(rz)+".mca";FILE*f=fopen(fn.c_str(),"wb");fwrite(loc.data(),1,4096,f);fwrite(tm.data(),1,4096,f);fwrite(body.data(),1,body.size(),f);fclose(f);return body.size();}
static void levelDat(const string&dir,const string&name){NB n;n.C("");n.C("Data");n.I("DataVersion",3465);n.I("version",19133);n.C("Version");n.I("Id",3465);n.St("Name","1.20.1");n.St("Series","main");n.By("Snapshot",0);n.E();n.St("LevelName",name);n.I("GameType",0);n.By("Difficulty",1);n.By("DifficultyLocked",0);n.By("hardcore",0);n.By("allowCommands",1);n.By("initialized",1);n.I("SpawnX",OX);n.I("SpawnY",CY+1);n.I("SpawnZ",OZ+20);n.Fl("SpawnAngle",180);n.L("Time",0);n.L("DayTime",1000);n.L("LastPlayed",1798065000000LL);n.By("raining",0);n.By("thundering",0);n.I("rainTime",120000);n.I("thunderTime",160000);n.I("clearWeatherTime",24000);n.By("WasModded",1);
  n.Db("BorderCenterX",0);n.Db("BorderCenterZ",0);n.Db("BorderSize",59999968);n.Db("BorderSafeZone",5);n.Db("BorderDamagePerBlock",.2);n.Db("BorderWarningBlocks",5);n.Db("BorderWarningTime",15);n.Db("BorderSizeLerpTarget",59999968);n.L("BorderSizeLerpTime",0);
  n.C("GameRules");n.St("doFireTick","false");n.St("randomTickSpeed","0");n.St("commandBlockOutput","false");n.St("sendCommandFeedback","true");n.St("spawnRadius","4");n.St("mobGriefing","false");n.E();n.C("DataPacks");n.Li("Enabled",8,1);n.str("vanilla");n.Li("Disabled",8,0);n.E();
  n.C("WorldGenSettings");n.L("seed",20261224);n.By("generate_features",0);n.By("bonus_chest",0);n.C("dimensions");
  n.C("minecraft:overworld");n.St("type","minecraft:overworld");n.C("generator");n.St("type","minecraft:flat");n.C("settings");n.St("biome","minecraft:the_void");n.By("features",0);n.By("lakes",0);n.Li("layers",10,1);auto ly=[&](const char*b,int h){n.St("block",string("minecraft:")+b);n.I("height",h);n.E();};ly("air",1);n.Li("structure_overrides",8,0);n.E();n.E();n.E();
  n.C("minecraft:the_nether");n.St("type","minecraft:the_nether");n.C("generator");n.St("type","minecraft:noise");n.St("settings","minecraft:nether");n.C("biome_source");n.St("type","minecraft:multi_noise");n.St("preset","minecraft:nether");n.E();n.E();n.E();
  n.C("minecraft:the_end");n.St("type","minecraft:the_end");n.C("generator");n.St("type","minecraft:noise");n.St("settings","minecraft:end");n.C("biome_source");n.St("type","minecraft:the_end");n.E();n.E();n.E();n.E();n.E();n.E();n.E();
  gzFile g=gzopen((dir+"/level.dat").c_str(),"wb9");gzwrite(g,n.o.data(),n.o.size());gzclose(g);}
#include "preview.h"
int main(int c,char**v){for(int i=0;i<1024;i++){GCS[i]=cosf(i*2*PI/1024);GSN[i]=sinf(i*2*PI/1024);}B("air");size_t NN=(size_t)N*N;auto sh=[&](size_t b){return mmap(0,b,PROT_READ|PROT_WRITE,MAP_SHARED|MAP_ANONYMOUS,-1,0);};Hm=(float*)sh(NN*4);Zn=(u8*)sh(NN);Bi=(u8*)sh(NN);Pt=(u8*)sh(NN);Oc=(u8*)sh(NN);Dk=(int16_t*)sh(NN*2);Top=(u32*)sh(NN*4);
  string mode=c>1?v[1]:"map";buildTerrain();fprintf(stderr,"terrain\n");plan();buildRoads();fprintf(stderr,"roads\n");plan2();biomes();for(int i=1;i<9;i++)fprintf(stderr,"%s town %d,%d,%d  mark %d,%d,%d  boss %d,%d,%d\n",Z[i].en,Z[i].tx,Z[i].ty,Z[i].tz,Z[i].lx,Z[i].ly,Z[i].lz,Z[i].bx,Z[i].by,Z[i].bz);
  if(mode=="cam"){cams(v[2]);return 0;}
  string dir=c>2?v[2]:"out";mkdir(dir.c_str(),0755);mkdir((dir+"/region").c_str(),0755);levelDat(dir,"DAOHANG Online");int NP=c>3?atoi(v[3]):2;vector<pid_t> ps;for(int p=0;p<NP;p++){pid_t q=fork();if(!q){RB=(u16*)malloc((size_t)512*512*YH*2);size_t tot=0;int k=0;for(int rz=(int)floorf((OZ-2048)/512.f);rz<=(int)floorf((OZ+2047)/512.f);rz++)for(int rx=(int)floorf((OX-2048)/512.f);rx<=(int)floorf((OX+2047)/512.f);rx++)if(k++%NP==p){genRegion(rx*512-OX,rz*512-OZ,512,512);if(mode=="world")tot+=writeRegion(dir,rx,rz);}fprintf(stderr,"bytes %zu states %zu\n",tot,BT.size());if(p==0||1){FILE*f=fopen((dir+"/../states"+to_string(p)+".txt").c_str(),"w");for(auto&b:BT){fprintf(f,"%s",b.name.c_str());for(auto&k:b.props)fprintf(f," %s=%s",k.first.c_str(),k.second.c_str());fprintf(f,"\n");}fclose(f);}_exit(0);}ps.push_back(q);}for(auto q:ps){int st;waitpid(q,&st,0);if(st)fprintf(stderr,"child status %d\n",st);}
  FILE*f=fopen((dir+"/../top.bin").c_str(),"wb");fwrite(Top,4,NN,f);fclose(f);}
