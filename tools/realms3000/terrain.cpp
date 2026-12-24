// ภูมิประเทศ DAOHANG Realms 10240x10240
#include <array>
#include "core.h"
const int CR=290,LK=385; int CY=66;
Zone Z[NZ]={{"Aurelia","มหานครออเรเลีย",0,290,0,0},
 {"Glacielle","อาณาจักรเหมันต์",1,86,690,0},{"Pyraxis","เกาะเพลิง",8,70,1235,262},{"Sylvaris","อาณาจักรพฤกษา",4,86,690,300},{"Solhara","อาณาจักรสุริยะ",6,86,690,60},
 {"Tempestra","อาณาจักรพายุ",9,86,690,240},{"Aetheria","อาณาจักรนภา",10,86,690,120},{"Marisole","หมู่เกาะวารี",5,74,1455,50},{"Noctelle","เกาะรัตติกาล",11,70,1235,180},
 {"Hanamori","เกาะซากุระ",3,70,1270,107},{"Karndur","อาณาจักรทองแดง",12,86,690,180},{"Ixalune","เกาะพงไพรโบราณ",7,70,1455,310},{"Rosaria","",13,0,0,0},{"Mirelle","",14,0,0,0},{"Port Serein","",5,0,0,0},{"Cantabelle","",2,0,0,0},{"Highcrown","เกาะยอดมงกุฎ",12,70,1235,0}};
static float UX[NZ],UZ[NZ],VX[NZ],VZ[NZ];
static void place(){for(int i=0;i<NZ;i++){float a=Z[i].ang*PI/180;UX[i]=sinf(a);UZ[i]=-cosf(a);VX[i]=cosf(a);VZ[i]=sinf(a);Z[i].tx=roundf(UX[i]*Z[i].r);Z[i].tz=roundf(UZ[i]*Z[i].r);if(!i)continue;if(!Z[i].tr){Z[i].tx=Z[i].tz=Z[i].lx=Z[i].lz=Z[i].bx=Z[i].bz=99999;continue;}
  auto Q=[&](float u,float v,int&x,int&z){x=roundf(Z[i].tx+UX[i]*u+VX[i]*v);z=roundf(Z[i].tz+UZ[i]*u+VZ[i]*v);};
  if(Z[i].r<1000){Q(95,215,Z[i].lx,Z[i].lz);Q(85,-205,Z[i].bx,Z[i].bz);}else{Q(i==2?-10:0,i==2?205:i==7?195:168,Z[i].lx,Z[i].lz);Q(0,i==7?-190:-160,Z[i].bx,Z[i].bz);}}}
void flat(int cx,int cz,int r,int bl,float y,int pt=-1){for(int z=cz-r-bl;z<=cz+r+bl;z++)for(int x=cx-r-bl;x<=cx+r+bl;x++){if(!inW(x,z))continue;float d=hypotf(x-cx,z-cz);if(d>r+bl)continue;float t=1-ss(r,r+bl,d);float&h=Hm[gi(x,z)];h=lerp(h,y+.5f,t);if(pt>=0&&d<=r)Pt[gi(x,z)]=pt;}}
static float avgH(int cx,int cz,int r){float s=0;int n=0;for(int z=-r;z<=r;z+=8)for(int x=-r;x<=r;x+=8)if(x*x+z*z<=r*r){s+=HM(cx+x,cz+z);n++;}return s/n;}
static void erode(int drops){
  #pragma omp parallel for schedule(static,1)
  for(int T=0;T<2;T++){Rng R(77+T);const int M=N;
  for(int k=0;k<drops/2;k++){float px=R.f()*(M-4)+2,pz=R.f()*(M-4)+2,dx=0,dz=0,v=1,w=1,sed=0;
    for(int st=0;st<56;st++){int ix=(int)px,iz=(int)pz;float u=px-ix,q=pz-iz;float*p=Hm+(size_t)iz*N+ix;float a=p[0],b=p[1],c=p[N],d=p[N+1];float gx=(b-a)*(1-q)+(d-c)*q,gz=(c-a)*(1-u)+(d-b)*u;float h=a*(1-u)*(1-q)+b*u*(1-q)+c*(1-u)*q+d*u*q;
      if(h<58)break;dx=dx*.25f-gx*.75f;dz=dz*.25f-gz*.75f;float l=sqrtf(dx*dx+dz*dz);if(l<1e-5f)break;dx/=l;dz/=l;px+=dx;pz+=dz;if(px<2||pz<2||px>M-3||pz>M-3)break;
      int jx=(int)px,jz=(int)pz;float uu=px-jx,qq=pz-jz;float*r=Hm+(size_t)jz*N+jx;float nh=r[0]*(1-uu)*(1-qq)+r[1]*uu*(1-qq)+r[N]*(1-uu)*qq+r[N+1]*uu*qq;float dh=nh-h;float cap=max(-dh,.02f)*v*w*5;
      if(sed>cap||dh>0){float dep=dh>0?min(dh,sed):(sed-cap)*.25f;sed-=dep;p[0]+=dep*(1-u)*(1-q);p[1]+=dep*u*(1-q);p[N]+=dep*(1-u)*q;p[N+1]+=dep*u*q;}
      else{float er=min((cap-sed)*.3f,-dh)*.8f;sed+=er;for(int z=-1;z<=2;z++)for(int x=-1;x<=2;x++){float W=max(0.f,2.f-hypotf(x-u,z-q));p[(long)z*N+x]-=er*W/10.2f;}}
      v=sqrtf(max(.01f,v*v-dh*3));w*=.985f;}}}
}
struct Pt2{float x,z;};
static void river(vector<Pt2> c,float w0,float w1,float bed){vector<array<float,3>> p;float LT=0;for(size_t i=0;i+1<c.size();i++)LT+=hypotf(c[i+1].x-c[i].x,c[i+1].z-c[i].z);float L0=0;for(size_t i=0;i+1<c.size();i++){float L=hypotf(c[i+1].x-c[i].x,c[i+1].z-c[i].z);int n=(int)(L/4);for(int k=0;k<n;k++){float t=(float)k/n,g=(L0+L*t)/LT;float x=lerp(c[i].x,c[i+1].x,t),z=lerp(c[i].z,c[i+1].z,t),am=130*min(1.f,min(g,1-g)*7);p.push_back({x+fbm(x/300,z/300,3,901)*am,z+fbm(x/300,z/300,3,955)*am,lerp(w0,w1,g)});}L0+=L;}
  unordered_map<int,float> D;const int Q=95;D.reserve(p.size()*300);for(size_t e=0;e<p.size();e++){auto&q=p[e];int R=q[2]+Q;for(int z=-R;z<=R;z++)for(int x=-R;x<=R;x++){int X=(int)q[0]+x,ZZ=(int)q[1]+z;if(!inW(X,ZZ))continue;float d=hypotf(X-q[0],ZZ-q[1])-q[2];if(d>Q)continue;auto it=D.find(gi(X,ZZ));if(it==D.end())D[gi(X,ZZ)]=d;else if(d<it->second)it->second=d;}}
  for(auto&k:D){float d=k.second;float t=d<0?lerp(SEA-1.f,bed,ss(0,14,-d)):(SEA-1)+pw(d,1.3f)*.40f;float&h=Hm[k.first];if(t<h)h=lerp(t,h,ss(56,Q,d));}
}
struct Road{vector<Pt2> p;};
void road(int ax,int az,int bx,int bz,int hw){const int G8=8,M=N/G8;auto id=[&](int x,int z){return z*M+x;};int sx=(ax+OFF)/G8,sz=(az+OFF)/G8,ex=(bx+OFF)/G8,ez=(bz+OFF)/G8;
  static vector<float> d;static vector<int> pr;d.assign(M*M,1e18f);pr.assign(M*M,-1);typedef pair<float,int> P;priority_queue<P,vector<P>,greater<P>> q;d[id(sx,sz)]=0;q.push({0,id(sx,sz)});
  auto H=[&](int x,int z){return Hm[(size_t)(z*G8+4)*N+x*G8+4];};
  while(!q.empty()){auto[f,c]=q.top();q.pop();int x=c%M,z=c/M;if(x==ex&&z==ez)break;if(f-hypotf(x-ex,z-ez)*G8*.8f>d[c]+1e-1f)continue;for(int dz=-1;dz<=1;dz++)for(int dx=-1;dx<=1;dx++){if(!dx&&!dz)continue;int nx=x+dx,nz=z+dz;if(nx<1||nz<1||nx>=M-1||nz>=M-1)continue;float L=hypotf(dx,dz)*G8,a=H(x,z),b=H(nx,nz);float sl=fabsf(a-b)/L;float co=L*(1+sl*sl*90+sl*4);if(b<SEA)co+=L*2.2f;if(b>150)co+=L*(b-150)*.08f;u8 pp=Pt[(size_t)(nz*G8+4)*N+nx*G8+4];if(pp==P_ROAD)co*=.45f;else if(pp!=0&&pp!=P_FIELD)co+=L*9;float nd=d[c]+co;int ni=id(nx,nz);if(nd<d[ni]){d[ni]=nd;pr[ni]=c;q.push({nd+hypotf(nx-ex,nz-ez)*G8*.8f,ni});}}}
  vector<Pt2> p;for(int c=id(ex,ez);c>=0;c=pr[c])p.push_back({(c%M)*G8+4.f-OFF,(c/M)*G8+4.f-OFF});if(p.size()<2)return;p.front()={(float)bx,(float)bz};p.back()={(float)ax,(float)az};
  for(int k=0;k<4;k++){vector<Pt2> o;o.push_back(p[0]);for(size_t i=0;i+1<p.size();i++){o.push_back({p[i].x*.75f+p[i+1].x*.25f,p[i].z*.75f+p[i+1].z*.25f});o.push_back({p[i].x*.25f+p[i+1].x*.75f,p[i].z*.25f+p[i+1].z*.75f});}o.push_back(p.back());p=o;}
  vector<Pt2> s;float acc=0;s.push_back(p[0]);for(size_t i=0;i+1<p.size();i++){float L=hypotf(p[i+1].x-p[i].x,p[i+1].z-p[i].z);acc+=L;if(acc>=1){s.push_back(p[i+1]);acc=0;}}
  int n=s.size();vector<float> h(n),g(n);for(int i=0;i<n;i++){int x=s[i].x,z=s[i].z;h[i]=max(HM(x,z),SEA+3.5f);if(inW(x,z)&&Dk[gi(x,z)])h[i]=Dk[gi(x,z)]+.5f;}
  for(int k=0;k<4;k++){for(int i=0;i<n;i++){float t=0;int c=0;for(int j=max(0,i-9);j<=min(n-1,i+9);j++){t+=h[j];c++;}g[i]=t/c;}for(int i=0;i<n;i++)h[i]=i<4||i>=n-4?h[i]:g[i];}
  vector<int> wet(n);for(int i=0;i<n;i++){int x=s[i].x,z=s[i].z;wet[i]=HM(x,z)<SEA+.2f||HM(x,z)<h[i]-5;}
  for(int k=0;k<n;k++)if(wet[k]==1)for(int j=max(0,k-4);j<=min(n-1,k+4);j++)if(!wet[j])wet[j]=2;
  unordered_map<int,pair<float,int>> best;for(int i=0;i<n;i++)for(int z=-hw-7;z<=hw+7;z++)for(int x=-hw-7;x<=hw+7;x++){int X=(int)roundf(s[i].x)+x,ZZ=(int)roundf(s[i].z)+z;if(!inW(X,ZZ))continue;float dd=hypotf(X-s[i].x,ZZ-s[i].z);if(dd>hw+7)continue;auto it=best.find(gi(X,ZZ));if(it==best.end()||dd<it->second.first)best[gi(X,ZZ)]={dd,i};}
  for(auto&e:best){float dd=e.second.first;int i=e.second.second,k=e.first;u8 pp=Pt[k];if(pp==P_PLAZA||pp==P_STREET||pp==P_KEEP||pp==P_YARD||pp==P_MOAT)continue;
    if(wet[i]==1){if(dd<=hw+.6f&&pp!=P_ROAD){Dk[k]=(int16_t)floorf(h[i]);Oc[k]=dd>hw-.4f?(i%14<2?2:1):(i%14<2&&dd>hw-1.5f?4:3);}}
    else{if(dd<=hw+.3f){Hm[k]=h[i];if(!Dk[k]){Pt[k]=P_ROAD;}}else if(!Dk[k]&&pp!=P_ROAD)Hm[k]=lerp(h[i],Hm[k],ss(hw,hw+7,dd));}}
  for(int i=10;i<n-10;i+=30){if(wet[i])continue;float tx=s[min(n-1,i+2)].x-s[i-2].x,tz=s[min(n-1,i+2)].z-s[i-2].z,l=hypotf(tx,tz);if(l<.1f)continue;int sd=(i/30)%2?1:-1;int x=(int)roundf(s[i].x-tz/l*sd*(hw+2)),z=(int)roundf(s[i].z+tx/l*sd*(hw+2));if(!inW(x,z)||Pt[gi(x,z)]||HM(x,z)<SEA)continue;Oc[gi(x,z)]=9;}
}
extern vector<Pt2> LP; vector<Pt2> LP;
void buildTerrain(){
  place();const int vx=Z[2].lx,vz=Z[2].lz;
  #pragma omp parallel for schedule(dynamic,32)
  for(int z=-OFF;z<OFF;z++)for(int x=-OFF;x<OFF;x++){size_t k=gi(x,z);
    float q1=fbm(x/420.f,z/420.f,5,11),q2=fbm(x/420.f,z/420.f,5,47);float wx=x+q1*170,wz=z+q2*170,r0=hypotf(x,z);
    float c0=fbm(x/60.f,z/60.f,4,131),b=fbm(x/170.f,z/170.f,4,101);
    float w[NZ]={0},sm=0,d[NZ],dm=1e9;
    for(int i=0;i<NZ;i++){d[i]=1e9;if(!Z[i].tr||Z[i].r>1000)continue;d[i]=i?hypotf(wx-Z[i].tx,wz-Z[i].tz):max(0.f,hypotf(wx,wz)-140);dm=min(dm,d[i]);}
    for(int i=0;i<NZ;i++){float e=(d[i]-dm)/30;w[i]=e>5?0:expf(-e);sm+=w[i];}
    float rr=hypotf(x+q1*110,z+q2*110)+fbm(x/190.f,z/190.f,6,401)*190;float cm=1-ss(958,1000,rr);
    for(int i=1;i<NZ;i++){if(!Z[i].tr||Z[i].r<1000)continue;float px=x-Z[i].tx,pz=z-Z[i].tz;float u=px*UX[i]+pz*UZ[i],v=px*VX[i]+pz*VZ[i];if(i==2)v-=70;bool co=i==7||i==11;float e=hypotf(u/(co?235:i==2?215:205),v/(co?300:i==2?325:285))*250+fbm(x/120.f,z/120.f,5,420+i)*120+c0*16;if(i==7)e+=ss(.02f,.30f,fbm(x/95.f,z/95.f,4,433))*120*ss(80,130,hypotf(px,pz));float t=1-ss(222,250,e);if(e<290&&r0>990){for(int j=0;j<NZ;j++)w[j]=0;w[i]=1;sm=1;cm=max(cm,t);}}
    for(int i=1;i<NZ;i++)if(Z[i].tr){cm=max(cm,1-ss(Z[i].tr+22,Z[i].tr+60,hypotf(x-Z[i].tx,z-Z[i].tz)+c0*14));cm=max(cm,1-ss(48,80,hypotf(x-Z[i].bx,z-Z[i].bz)+c0*14));cm=max(cm,1-ss(i==2?150:82,i==2?190:115,hypotf(x-Z[i].lx,z-Z[i].lz)+c0*14));}
    float ar=fbm(x/85.f,z/85.f,5,431);if(r0>1010)cm=max(cm,ss(.36f,.48f,ar)*(1-ss(1420,1480,RR(x,z)))*.9f);cm*=1-ss(1470,1505,RR(x,z));
    float h[NZ],H=0;for(int i=0;i<NZ;i++){w[i]/=sm;if(w[i]<.004f){w[i]=0;continue;}float td=hypotf(x-Z[i].tx,z-Z[i].tz);float ev=ss(Z[i].tr+25,Z[i].tr+230,td),t;switch(i){
      case 0:h[i]=70+b*7+c0*3;break;
      case 1:{float rd=ridge(x/250.f,z/250.f,5,201);h[i]=78+b*9+ev*(rd*rd*165-10)+c0*5;}break;
      case 2:{float dd=hypotf(x-vx,z-vz)+c0*16;h[i]=72+b*8+fabsf(c0)*7+pw(cl(1-dd/235),1.45f)*150;}break;
      case 3:h[i]=74+b*14+c0*6+ss(.16f,.24f,b)*16;break;
      case 4:{float du=fabsf(ns((x+z*.35f)/46.f+b,z/110.f,291));float me=fbm(x/170.f,z/170.f,4,301);h[i]=70+b*6+(1-du)*6+ss(.17f,.23f,me)*24+ss(.32f,.37f,me)*20+c0*2;}break;
      case 5:{float rd=ridge(x/130.f,z/130.f,4,341);t=b*.5f+.5f;h[i]=72+floorf(t*6)*6+ev*pw(rd,5)*125+c0*5;}break;
      case 6:{t=b*.5f+.5f;float kv=ns(x/46.f,z/46.f,351)*.7f+ns(x/20.f,z/20.f,352)*.3f;h[i]=74+floorf(t*5)*6+t*6+ss(.34f,.42f,kv)*ev*(64+ns(x/100.f,z/100.f,354)*40)+c0*3;}break;
      case 7:h[i]=66+b*8+c0*3;break;
      case 8:h[i]=71+b*12+c0*6+ev*pw(ridge(x/150.f,z/150.f,4,315),4)*44;break;
      case 9:{t=(fbm(x/200.f,z/200.f,4,261)*.5f+.5f);float q=t*56;h[i]=66+floorf(q/7)*7+ss(.55f,1,q/7-floorf(q/7))*7+c0*2;}break;
      case 10:{float rd=ridge(x/230.f,z/230.f,5,221);h[i]=78+b*10+ev*(rd*rd*150-8)+c0*5;}break;
      case 11:{float me=fbm(x/110.f,z/110.f,4,361);h[i]=71+b*10+ss(.12f,.20f,me)*20+ss(.3f,.38f,me)*18+c0*5;}break;
      default:{float rd=ridge(x/210.f,z/210.f,5,241);h[i]=80+b*10+ev*(rd*rd*175-6)+c0*5;}}
      H+=w[i]*h[i];}
    float fl=31+c0*5+b*7;H=lerp(fl,H,cm);Hm[k]=H;
    int bz=0;float bw=-1;for(int i=0;i<NZ;i++){if(!Z[i].tr)continue;float v=w[i];if(v>0)v+=(hf(x,z,900+i)-.5f)*.16f;if(i){float dd=min(min(hypotf(x-Z[i].tx,z-Z[i].tz)-Z[i].tr-28,hypotf(x-Z[i].lx,z-Z[i].lz)-(i==2?190:84)),hypotf(x-Z[i].bx,z-Z[i].bz)-42)+c0*18;if(dd<25)v+=1.4f*(1-ss(0,25,dd));}if(v>bw){bw=v;bz=i;}}Zn[k]=bz;}
  fprintf(stderr,"base ok\n");erode(1100000);
  for(int z=-70;z<=70;z++)for(int x=-70;x<=70;x++){int X=vx+x,ZZ=vz+z;if(!inW(X,ZZ))continue;float d=hypotf(x,z)+ns(X/18.f,ZZ/18.f,77)*6;float&h=Hm[gi(X,ZZ)];if(d<58){float rim=lerp(152,186,ss(32,56,d));h=d<32?144:min(max(h,161.f),rim);}}
  for(float A:{90.f,210.f,330.f}){float a=A*PI/180,s=sinf(a),c=-cosf(a);river({{s*330,c*330},{s*520+c*25,c*520-s*25},{s*760-c*30,c*760+s*30},{s*1060,c*1060}},11,22,52);}
  {size_t bad=0;for(size_t i=1;i<(size_t)N*N;i++){u32 u;memcpy(&u,&Hm[i],4);if((u&0x7f800000)==0x7f800000||Hm[i]>330||Hm[i]<-60){Hm[i]=Hm[i-1];bad++;}}fprintf(stderr,"fixed %zu\n",bad);}
  for(int z=-LK-110;z<=LK+110;z++)for(int x=-LK-110;x<=LK+110;x++){float d=hypotf(x,z);float&h=Hm[gi(x,z)];size_t q=gi(x,z);float dn=d+fbm(x/50.f,z/50.f,3,77)*12*ss(CR+30,LK,d);if(d<=CR+4){h=CY+.5f;Pt[q]=P_YARD;}else if(dn<LK){float t=min(dn-CR-4,LK-dn);h=min(h,60.5f-min(t*.35f,11.f));}else if(h>SEA-.5f)h=lerp(max(64.5f,min(h,CY+1.5f)),h,ss(LK+15,LK+105,d));}
  for(int i=1;i<NZ;i++){auto&q=Z[i];if(!q.tr)continue;float a=avgH(q.tx,q.tz,q.tr*.8f);q.ty=(int)cl(a,68,104);if(i==7)q.ty=65;flat(q.tx,q.tz,q.tr+6,i==7?30:52,q.ty);
    if(i==2)q.ly=0;else{int R=i==3?56:i==11?74:i==4?62:64;float l=avgH(q.lx,q.lz,50);q.ly=(int)cl(l,66,i==1||i==16?150:118);if(i==7)q.ly=65;flat(q.lx,q.lz,R,i==7?26:46,q.ly);}
    q.by=(int)cl(avgH(q.bx,q.bz,28),67,130);flat(q.bx,q.bz,32,38,q.by);}
  Rng R(5);for(int k=0;k<8;k++){float a=k*2*PI/8+R.f()*.4f;float ax=vx+sinf(a)*36,az=vz-cosf(a)*36,dx=sinf(a),dz=-cosf(a);for(int s=0;s<260;s++){int X=ax,ZZ=az;if(!inW(X,ZZ))break;float gx=HM(X+3,ZZ)-HM(X-3,ZZ),gz=HM(X,ZZ+3)-HM(X,ZZ-3);float l=hypotf(gx,gz)+.01f;float rad=hypotf(ax-vx,az-vz);if(rad>62){dx=dx*.7f-gx/l*.3f;dz=dz*.7f-gz/l*.3f;}float m=hypotf(dx,dz)+.001f;dx/=m;dz/=m;ax+=dx;az+=dz;if(HM(X,ZZ)<67||hypotf(X-Z[2].tx,ZZ-Z[2].tz)<Z[2].tr+16)break;int w=rad<58?3:2;for(int z=-w;z<=w;z++)for(int x=-w;x<=w;x++)if(x*x+z*z<=w*w+1&&inW(X+x,ZZ+z)){size_t q=gi(X+x,ZZ+z);if(Pt[q]!=P_LAVA){Pt[q]=P_LAVA;if(rad<58)Hm[q]=min(Hm[q],145.f);else Hm[q]-=1;}}}}
}
void buildRoads(){
  auto cg=[&](float a,int r,int&x,int&z){x=(int)roundf(sinf(a)*r);z=(int)roundf(-cosf(a)*r);};
  auto tg=[&](int t,int fx,int fz,int&x,int&z){int R=Z[t].tr+3;float dx=fx-Z[t].tx,dz=fz-Z[t].tz;if(fabsf(dx)>fabsf(dz)){x=Z[t].tx+(dx>0?R:-R);z=Z[t].tz;}else{x=Z[t].tx;z=Z[t].tz+(dz>0?R:-R);}};
  auto lk=[&](int i,int j,int hw){int ax,az,bx,bz;tg(i,Z[j].tx,Z[j].tz,ax,az);tg(j,Z[i].tx,Z[i].tz,bx,bz);road(ax,az,bx,bz,hw);};
  const int IN[6]={1,4,6,10,5,3};for(int k=0;k<6;k++){int i=IN[k],ax,az,bx,bz;cg(k*PI/3,LK+22,ax,az);tg(i,ax,az,bx,bz);road(ax,az,bx,bz,4);}
  for(int k=0;k<6;k++)lk(IN[k],IN[(k+1)%6],3);
  lk(1,16,3);lk(4,7,3);lk(6,9,3);lk(10,8,3);lk(5,2,3);lk(3,11,3); // สะพานข้ามทะเลไปเกาะรอบนอก
  for(int i=1;i<NZ;i++){if(!Z[i].tr)continue;int ax,az;tg(i,Z[i].bx,Z[i].bz,ax,az);road(ax,az,Z[i].bx,Z[i].bz+32,2);if(i!=2){tg(i,Z[i].lx,Z[i].lz,ax,az);road(ax,az,Z[i].lx,Z[i].lz+(i==3?50:i==7||i==9?44:66),2);}}
  fprintf(stderr,"roads ok\n");
}
