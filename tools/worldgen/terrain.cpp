// ภูมิประเทศ แม่น้ำ การกัดเซาะ ลานเมือง และถนน
#include "core.h"
const int CR=250; int CY=71;
Zone Z[9]={{"center","Dawnhaven","นครรุ่งอรุณ"},{"snow","Frostspire","ยอดเหมันต์"},{"crystal","Astralis","ทุ่งผลึกดารา"},{"sakura","Hanakaze","หมู่บ้านลมซากุระ"},{"elder","Eldergrove","พงไพรต้นไม้โบราณ"},{"lake","Mirrormere","ท่าเรือทะเลสาบกระจก"},{"desert","Sunscar","ทะเลทรายรอยสุริยะ"},{"dark","Duskmoor","ป่าสนธยา"},{"volcano","Cindermaw","ปากเพลิง"}};
static float wrapA(float a){while(a>PI)a-=2*PI;while(a<-PI)a+=2*PI;return a;}
static void place(){
  for(int i=1;i<9;i++){float a=(i-1)*PI/4;auto P=[&](float r,float da,int&x,int&z){x=(int)roundf(sinf(a+da)*r);z=(int)roundf(-cosf(a+da)*r);};
    P(930,0,Z[i].tx,Z[i].tz);P(1330,-.17f,Z[i].lx,Z[i].lz);P(1420,.20f,Z[i].bx,Z[i].bz);}
}
void flat(int cx,int cz,int r,int bl,float y,int pt=-1){for(int z=cz-r-bl;z<=cz+r+bl;z++)for(int x=cx-r-bl;x<=cx+r+bl;x++){if(!inW(x,z))continue;float d=hypotf(x-cx,z-cz);if(d>r+bl)continue;float t=1-ss(r,r+bl,d);float&h=Hm[gi(x,z)];h=lerp(h,y+.5f,t);if(pt>=0&&d<=r)Pt[gi(x,z)]=pt;}}
static float avgH(int cx,int cz,int r){float s=0;int n=0;for(int z=-r;z<=r;z+=8)for(int x=-r;x<=r;x+=8)if(x*x+z*z<=r*r){s+=HM(cx+x,cz+z);n++;}return s/n;}
static void erode(int drops){ // หยดน้ำกัดเซาะ
  Rng R(77);const int M=N;
  for(int k=0;k<drops;k++){float px=R.f()*(M-4)+2,pz=R.f()*(M-4)+2,dx=0,dz=0,v=1,w=1,sed=0;
    for(int st=0;st<56;st++){int ix=(int)px,iz=(int)pz;float u=px-ix,q=pz-iz;float*p=Hm+(size_t)iz*N+ix;float a=p[0],b=p[1],c=p[N],d=p[N+1];float gx=(b-a)*(1-q)+(d-c)*q,gz=(c-a)*(1-u)+(d-b)*u;float h=a*(1-u)*(1-q)+b*u*(1-q)+c*(1-u)*q+d*u*q;
      if(h<58)break;dx=dx*.25f-gx*.75f;dz=dz*.25f-gz*.75f;float l=sqrtf(dx*dx+dz*dz);if(l<1e-5f)break;dx/=l;dz/=l;px+=dx;pz+=dz;if(px<2||pz<2||px>M-3||pz>M-3)break;
      int jx=(int)px,jz=(int)pz;float uu=px-jx,qq=pz-jz;float*r=Hm+(size_t)jz*N+jx;float nh=r[0]*(1-uu)*(1-qq)+r[1]*uu*(1-qq)+r[N]*(1-uu)*qq+r[N+1]*uu*qq;float dh=nh-h;float cap=max(-dh,.02f)*v*w*5;
      if(sed>cap||dh>0){float dep=dh>0?min(dh,sed):(sed-cap)*.25f;sed-=dep;p[0]+=dep*(1-u)*(1-q);p[1]+=dep*u*(1-q);p[N]+=dep*(1-u)*q;p[N+1]+=dep*u*q;}
      else{float er=min((cap-sed)*.3f,-dh)*.8f;sed+=er;for(int z=-1;z<=2;z++)for(int x=-1;x<=2;x++){float W=max(0.f,2.f-hypotf(x-u,z-q));p[(long)z*N+x]-=er*W/10.2f;}}
      v=sqrtf(max(.01f,v*v-dh*3));w*=.985f;}}
}
struct Pt2{float x,z;};
static void river(vector<Pt2> c,float wd,float bed){vector<Pt2> p;for(size_t i=0;i+1<c.size();i++){float L=hypotf(c[i+1].x-c[i].x,c[i+1].z-c[i].z);int n=(int)(L/3);for(int k=0;k<n;k++){float t=(float)k/n;float x=lerp(c[i].x,c[i+1].x,t),z=lerp(c[i].z,c[i+1].z,t);p.push_back({x+fbm(x/170,z/170,3,901)*85,z+fbm(x/170,z/170,3,955)*85});}}
  vector<float> D((size_t)N*N,1e9f);for(auto&q:p)for(int z=-70;z<=70;z++)for(int x=-70;x<=70;x++){int X=(int)q.x+x,ZZ=(int)q.z+z;if(!inW(X,ZZ))continue;float d=hypotf(X-q.x,ZZ-q.z);float&r=D[gi(X,ZZ)];if(d<r)r=d;}
  for(size_t i=0;i<(size_t)N*N;i++)if(D[i]<70){float d=D[i];float t=bed+ (d<wd?ss(0,wd,d)*(SEA-1-bed):(SEA-1)+powf(d-wd,1.35f)*.42f);if(t<Hm[i])Hm[i]=lerp(t,Hm[i],ss(46,70,d));}
}
// ---------- ถนน
struct Road{vector<Pt2> p;}; 
static void road(int ax,int az,int bx,int bz,int hw){const int G8=8,M=N/G8;auto id=[&](int x,int z){return z*M+x;};int sx=(ax+OFF)/G8,sz=(az+OFF)/G8,ex=(bx+OFF)/G8,ez=(bz+OFF)/G8;
  vector<float> d(M*M,1e18f);vector<int> pr(M*M,-1);typedef pair<float,int> P;priority_queue<P,vector<P>,greater<P>> q;d[id(sx,sz)]=0;q.push({0,id(sx,sz)});
  auto H=[&](int x,int z){return Hm[(size_t)(z*G8+4)*N+x*G8+4];};
  while(!q.empty()){auto[f,c]=q.top();q.pop();int x=c%M,z=c/M;if(x==ex&&z==ez)break;if(f-hypotf(x-ex,z-ez)*G8>d[c]+1e-2f)continue;for(int dz=-1;dz<=1;dz++)for(int dx=-1;dx<=1;dx++){if(!dx&&!dz)continue;int nx=x+dx,nz=z+dz;if(nx<1||nz<1||nx>=M-1||nz>=M-1)continue;float L=hypotf(dx,dz)*G8,a=H(x,z),b=H(nx,nz);float sl=fabsf(a-b)/L;float co=L*(1+sl*sl*90+sl*4);if(b<SEA)co+=L*2.2f;u8 pp=Pt[(size_t)(nz*G8+4)*N+nx*G8+4];if(pp==P_ROAD)co*=.45f;else if(pp!=0&&pp!=P_FIELD)co+=L*9;float nd=d[c]+co;int ni=id(nx,nz);if(nd<d[ni]){d[ni]=nd;pr[ni]=c;q.push({nd+hypotf(nx-ex,nz-ez)*G8,ni});}}}
  vector<Pt2> p;for(int c=id(ex,ez);c>=0;c=pr[c])p.push_back({(c%M)*G8+4.f-OFF,(c/M)*G8+4.f-OFF});if(p.size()<2)return;p.front()={(float)bx,(float)bz};p.back()={(float)ax,(float)az};
  for(int k=0;k<4;k++){vector<Pt2> o;o.push_back(p[0]);for(size_t i=0;i+1<p.size();i++){o.push_back({p[i].x*.75f+p[i+1].x*.25f,p[i].z*.75f+p[i+1].z*.25f});o.push_back({p[i].x*.25f+p[i+1].x*.75f,p[i].z*.25f+p[i+1].z*.75f});}o.push_back(p.back());p=o;}
  vector<Pt2> s;float acc=0;s.push_back(p[0]);for(size_t i=0;i+1<p.size();i++){float L=hypotf(p[i+1].x-p[i].x,p[i+1].z-p[i].z);acc+=L;if(acc>=1){s.push_back(p[i+1]);acc=0;}}
  int n=s.size();vector<float> h(n),g(n);for(int i=0;i<n;i++){int x=s[i].x,z=s[i].z;h[i]=max(HM(x,z),SEA+3.5f);if(inW(x,z)&&Dk[gi(x,z)])h[i]=Dk[gi(x,z)]+.5f;}
  for(int k=0;k<4;k++){for(int i=0;i<n;i++){float t=0;int c=0;for(int j=max(0,i-9);j<=min(n-1,i+9);j++){t+=h[j];c++;}g[i]=t/c;}for(int i=0;i<n;i++)h[i]=i<4||i>=n-4?h[i]:g[i];}
  vector<int> wet(n);for(int i=0;i<n;i++){int x=s[i].x,z=s[i].z;wet[i]=HM(x,z)<SEA+.2f||HM(x,z)<h[i]-5;}
  for(int k=0;k<n;k++)if(wet[k])for(int j=max(0,k-4);j<=min(n-1,k+4);j++)if(!wet[j])wet[j]=2;
  // ปรับพื้นดินรอบถนนก่อน แล้วค่อยลงสะพาน
  unordered_map<int,pair<float,int>> best;for(int i=0;i<n;i++)for(int z=-hw-7;z<=hw+7;z++)for(int x=-hw-7;x<=hw+7;x++){int X=(int)roundf(s[i].x)+x,ZZ=(int)roundf(s[i].z)+z;if(!inW(X,ZZ))continue;float dd=hypotf(X-s[i].x,ZZ-s[i].z);if(dd>hw+7)continue;auto it=best.find(gi(X,ZZ));if(it==best.end()||dd<it->second.first)best[gi(X,ZZ)]={dd,i};}
  for(auto&e:best){float dd=e.second.first;int i=e.second.second,k=e.first;u8 pp=Pt[k];if(pp==P_PLAZA||pp==P_STREET||pp==P_KEEP||pp==P_YARD)continue;
    if(wet[i]==1){if(dd<=hw+.6f&&pp!=P_ROAD){Dk[k]=(int16_t)floorf(h[i]);Oc[k]=dd>hw-.4f?(i%14<2?2:1):(i%14<2&&dd>hw-1.5f?4:3);}}
    else{if(dd<=hw+.3f){Hm[k]=h[i];if(!Dk[k]){Pt[k]=P_ROAD;}}else if(!Dk[k]&&pp!=P_ROAD)Hm[k]=lerp(h[i],Hm[k],ss(hw,hw+7,dd));}}
  // เสาไฟ
  for(int i=10;i<n-10;i+=26){if(wet[i])continue;float tx=s[min(n-1,i+2)].x-s[i-2].x,tz=s[min(n-1,i+2)].z-s[i-2].z,l=hypotf(tx,tz);if(l<.1f)continue;int sd=(i/26)%2?1:-1;int x=(int)roundf(s[i].x-tz/l*sd*(hw+2)),z=(int)roundf(s[i].z+tx/l*sd*(hw+2));if(!inW(x,z)||Pt[gi(x,z)]||HM(x,z)<SEA)continue;Oc[gi(x,z)]=9;
    add(x-1,z-1,x+1,z+1,[=]{int y=GY(x,z);S(x,y+1,z,BL("cobblestone_wall"));S(x,y+2,z,BL("spruce_fence"));S(x,y+3,z,BL("spruce_fence"));S(x,y+4,z,BL("chiseled_stone_bricks"));for(int f=0;f<4;f++)SA(x+DX[f],y+4,z+DZ[f],B(string("spruce_trapdoor[open=true,facing=")+FN[f]+"]"));S(x,y+5,z,BL("lantern"));});}
}
void buildTerrain(){
  place();size_t NN=(size_t)N*N;
  float CX[9]={0},CZ[9]={0};for(int i=1;i<9;i++){CX[i]=(Z[i].lx+Z[i].tx)*.5f;CZ[i]=(Z[i].lz+Z[i].tz)*.5f;}
  int vx=Z[8].lx,vz=Z[8].lz;
  for(int z=-OFF;z<OFF;z++)for(int x=-OFF;x<OFF;x++){
    float wx=x+fbm(x/430.f,z/430.f,5,11)*330,wzz=z+fbm(x/430.f,z/430.f,5,47)*330;float r=hypotf(wx,wzz),an=atan2f(wx,-wzz);
    float w[9];float in=ss(430,640,r);w[0]=1-in;float sm=0;for(int i=1;i<9;i++){float d=fabsf(wrapA(an-(i-1)*PI/4))/(PI/4);w[i]=1-ss(.36f,.66f,d);sm+=w[i];}for(int i=1;i<9;i++)w[i]=w[i]/max(sm,.001f)*in;
    float b=fbm(x/260.f,z/260.f,4,101),c=fbm(x/90.f,z/90.f,4,131);float h[9];
    h[0]=71+b*9+c*4;
    if(w[1]>0){float rd=ridge(x/420.f,z/420.f,6,201);float ev=ss(620,1100,hypotf(x,z));h[1]=78+b*10+ev*(rd*rd*235-18)+c*5;}
    if(w[2]>0){float t=fbm(x/200.f,z/200.f,4,231)*.5f+.5f;h[2]=74+floorf(t*5)*8*.7f+t*14+c*4;}
    if(w[3]>0){float t=(fbm(x/330.f,z/330.f,4,261)*.5f+.5f);float q=t*62;float st=floorf(q/7)*7+ss(.55f,1,q/7-floorf(q/7))*7;h[3]=66+st+c*2.5f;}
    if(w[4]>0)h[4]=72+b*13+c*6+fabsf(ns(x/60.f,z/60.f,271))*3;
    if(w[5]>0){float t=fbm(x/210.f,z/210.f,4,281);h[5]=61.5f+t*17+c*2;}
    if(w[6]>0){float du=fabsf(ns((x+z*.35f)/58.f+b,z/150.f,291));float me=fbm(x/240.f,z/240.f,4,301);float m=ss(.13f,.21f,me)*26+ss(.30f,.36f,me)*22;h[6]=70+b*7+(1-du)*7+m+c*2;}
    if(w[7]>0)h[7]=69+b*13+c*7-ss(.86f,.97f,1-fabsf(ns(x/300.f,z/300.f,311)))*13;
    if(w[8]>0){float d=hypotf(x-vx,z-vz)+c*22;float co=powf(cl(1-d/560),1.75f)*215;h[8]=72+b*9+fabsf(c)*10+ridge(x/120.f,z/120.f,4,321)*9+co;}
    float H=0;for(int i=0;i<9;i++)if(w[i]>0)H+=w[i]*h[i];
    float rc=hypotf(x,z)+fbm(x/420.f,z/420.f,5,401)*330;float cm=1-ss(1640,1900,rc);float ed=max(abs(x),abs(z));cm*=1-ss(1900,2010,ed);
    H=lerp(38+c*5+b*5,H,cm);
    size_t k=gi(x,z);Hm[k]=H;for(int i=1;i<9;i++){float d=min(min(hypotf(x-Z[i].tx,z-Z[i].tz)-125,hypotf(x-Z[i].lx,z-Z[i].lz)-110),hypotf(x-Z[i].bx,z-Z[i].bz)-60)+c*30;if(d<40)w[i]+=1.4f*(1-ss(0,40,d));}if(hypotf(x,z)<400)w[0]+=1.4f*(1-ss(330,400,hypotf(x,z)+c*30));int bz=0;float bw=-1;for(int i=0;i<9;i++){float q=w[i]+(hf(x,z,900+i)-.5f)*.16f*(w[i]>0.02f);if(q>bw){bw=q;bz=i;}}Zn[k]=bz;}
  fprintf(stderr,"base ok\n");
  erode(2600000);
  // ปล่องภูเขาไฟ
  for(int z=-110;z<=110;z++)for(int x=-110;x<=110;x++){int X=vx+x,ZZ=vz+z;float d=hypotf(x,z)+ns(X/22.f,ZZ/22.f,77)*7;float&h=Hm[gi(X,ZZ)];if(d<78){float rim=lerp(200,250,ss(44,74,d));h=d<44?192:min(max(h,212.f),rim);}}
  river({{-180,-1000},{-330,-560},{-370,-150},{-380,180},{-190,520},{40,760},{120,1150}},11,54);
  river({{1010,-330},{640,-120},{420,60},{390,330},{210,560},{40,760}},9,55);
  // เกลี่ยพื้นรอบเมือง
  flat(0,0,CR+34,170,CY);
  for(int i=1;i<9;i++){Z[0].ty=CY;float a=avgH(Z[i].tx,Z[i].tz,70);if(i==1)a=min(a,112.f);Z[i].ty=(int)cl(a,i==5?66:68,120);flat(Z[i].tx,Z[i].tz,96,80,Z[i].ty);
    if(i==8){Z[8].ly=0;}else{int R=i==4?60:i==2?30:72;float l=avgH(Z[i].lx,Z[i].lz,60);Z[i].ly=(int)cl(l,i==5?65:68,i==1?165:125);if(i!=2)flat(Z[i].lx,Z[i].lz,R,i==1?70:60,Z[i].ly);}
    float bh=avgH(Z[i].bx,Z[i].bz,30);Z[i].by=(int)cl(bh,67,138);flat(Z[i].bx,Z[i].bz,34,46,Z[i].by);}
  // ลาวาไหลลงภูเขา
  Rng R(5);for(int k=0;k<9;k++){float a=k*2*PI/9+R.f()*.4f;float px=vx+sinf(a)*50,pz=vz-cosf(a)*50,dx=sinf(a),dz=-cosf(a);for(int s=0;s<430;s++){int X=px,ZZ=pz;if(!inW(X,ZZ))break;float gx=HM(X+3,ZZ)-HM(X-3,ZZ),gz=HM(X,ZZ+3)-HM(X,ZZ-3);float l=hypotf(gx,gz)+.01f;float rad=hypotf(px-vx,pz-vz);if(rad>85){dx=dx*.7f-gx/l*.3f;dz=dz*.7f-gz/l*.3f;}float m=hypotf(dx,dz)+.001f;dx/=m;dz/=m;px+=dx;pz+=dz;if(HM(X,ZZ)<67||rad>470)break;int w=rad<80?3:2;for(int z=-w;z<=w;z++)for(int x=-w;x<=w;x++)if(x*x+z*z<=w*w+1&&inW(X+x,ZZ+z)){size_t q=gi(X+x,ZZ+z);if(Pt[q]!=P_LAVA){Pt[q]=P_LAVA;if(rad<80)Hm[q]=min(Hm[q],193.f);else Hm[q]-=1;}}}}
  // คูเมือง
  for(int z=-300;z<=300;z++)for(int x=-300;x<=300;x++){float d=hypotf(x,z);size_t q=gi(x,z);if(d<=CR+4)Pt[q]=P_YARD;else if(d<=CR+18){Pt[q]=P_MOAT;Hm[q]=56.5f;}}
}
void buildRoads(){
  auto cg=[&](int i,int r,int&x,int&z){float a=(i-1)*PI/4;x=(int)roundf(sinf(a)*r);z=(int)roundf(-cosf(a)*r);};
  auto tg=[&](int t,int fx,int fz,int R,int&x,int&z){float dx=fx-Z[t].tx,dz=fz-Z[t].tz;if(fabsf(dx)>fabsf(dz)){x=Z[t].tx+(dx>0?R:-R);z=Z[t].tz;}else{x=Z[t].tx;z=Z[t].tz+(dz>0?R:-R);}};
  for(int i=1;i<9;i++){int ax,az,bx,bz;cg(i,CR+22,ax,az);tg(i,ax,az,92,bx,bz);road(ax,az,bx,bz,3);}
  for(int i=1;i<9;i++){int j=i%8+1;int ax,az,bx,bz;tg(i,Z[j].tx,Z[j].tz,92,ax,az);tg(j,Z[i].tx,Z[i].tz,92,bx,bz);road(ax,az,bx,bz,2);}
  for(int i=1;i<9;i++){int ax,az;tg(i,Z[i].bx,Z[i].bz,92,ax,az);float dx=ax-Z[i].bx,dz=az-Z[i].bz;road(ax,az,Z[i].bx,Z[i].bz+30,2);(void)dx;(void)dz;
    if(i!=8&&i!=2){tg(i,Z[i].lx,Z[i].lz,92,ax,az);road(ax,az,Z[i].lx,Z[i].lz+(i==4?50:66),2);}}
}
