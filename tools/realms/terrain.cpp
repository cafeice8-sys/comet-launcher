// ภูมิประเทศ DAOHANG Realms 10240x10240
#include <array>
#include "core.h"
const int CR=430,LK=600; int CY=66;
Zone Z[NZ]={{"Aurelia","มหานครออเรเลีย",0,430,0,0},
 {"Glacielle","อาณาจักรเหมันต์",1,170,2150,0},{"Pyraxis","อาณาจักรเพลิง",8,170,2150,45},{"Sylvaris","อาณาจักรพฤกษา",4,170,2150,90},{"Solhara","อาณาจักรสุริยะ",6,170,2150,135},
 {"Tempestra","อาณาจักรพายุ",9,170,2150,180},{"Aetheria","อาณาจักรนภา",10,170,2150,225},{"Marisole","อาณาจักรวารี",5,190,2150,270},{"Noctelle","อาณาจักรรัตติกาล",11,170,2150,315},
 {"Hanamori","หุบเขาซากุระ",3,130,3700,22.5f},{"Karndur","นครทองแดง",12,130,3650,67.5f},{"Ixalune","พงไพรโบราณ",7,130,3700,112.5f},{"Rosaria","ดินแดนกุหลาบ",13,130,3700,157.5f},
 {"Mirelle","ปากน้ำพันสาย",14,120,3560,202.5f},{"Port Serein","ท่าเรือจันทร์เสี้ยว",5,140,3750,247.5f},{"Cantabelle","หุบเขาคีตา",2,130,3700,292.5f},{"Highcrown","ยอดมงกุฎ",12,120,3500,337.5f}};
struct Isle{float x,z,r;int zn;}; static const Isle CI[]={{4230,-4230,330,2},{4230,4230,360,14},{-4230,4230,350,8},{-4230,-4230,330,1},{4560,1500,150,14},{4600,-900,170,9},{-900,4680,150,13},{2300,4650,160,12},{-4600,-2600,170,15},{-4650,2700,190,14},{1100,-4640,170,1},{-2500,-4600,160,16}};
static void place(){for(int i=0;i<NZ;i++){float a=Z[i].ang*PI/180;auto P=[&](float r,float da,int&x,int&z){x=(int)roundf(sinf(a+da)*r);z=(int)roundf(-cosf(a+da)*r);};P(Z[i].r,0,Z[i].tx,Z[i].tz);if(!i)continue;if(i<9){P(2660,-.175f,Z[i].lx,Z[i].lz);P(2560,.17f,Z[i].bx,Z[i].bz);}else{P(3300,-.125f,Z[i].lx,Z[i].lz);P(3330,.12f,Z[i].bx,Z[i].bz);}}
  Z[16].lx=Z[16].tx-420;Z[16].lz=Z[16].tz-330;Z[14].lx=-3330;Z[14].lz=1010;}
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
  place();const int vx=Z[2].lx,vz=Z[2].lz,px=Z[16].lx,pz=Z[16].lz;
  #pragma omp parallel for schedule(dynamic,32)
  for(int z=-OFF;z<OFF;z++)for(int x=-OFF;x<OFF;x++){size_t k=gi(x,z);
    float q1=fbm(x/900.f,z/900.f,5,11),q2=fbm(x/900.f,z/900.f,5,47);float wx=x+q1*560,wz=z+q2*560;
    float d[NZ],dm=1e9;for(int i=0;i<NZ;i++){d[i]=hypotf(wx-Z[i].tx,wz-Z[i].tz)-(i==0?160:i<9?40:0);dm=min(dm,d[i]);}
    float c0=fbm(x/90.f,z/90.f,4,131),b=fbm(x/330.f,z/330.f,4,101);
    float w[NZ],sm=0;for(int i=0;i<NZ;i++){float e=(d[i]-dm)/85;w[i]=e>5?0:expf(-e);sm+=w[i];}
    float cm; { // แผ่นดิน
      float r=hypotf(x+q1*300,z+q2*300)+fbm(x/520.f,z/520.f,6,401)*620;cm=1-ss(4240,4440,r);
      float bay=hypotf((x+3950)*1.f,(z-330)*1.02f)+fbm(x/260.f,z/260.f,4,409)*120;cm=min(cm,ss(960,1090,bay));
      float b2=hypotf(x-4250,(z-420)*1.2f)+fbm(x/260.f,z/260.f,4,410)*230;cm=min(cm,ss(520,700,b2));
      float b3=hypotf((x-250)*1.1f,z-4500)+fbm(x/260.f,z/260.f,4,411)*260;cm=min(cm,ss(560,760,b3));
      for(int i=9;i<NZ;i++)if(i!=14)cm=max(cm,1-ss(Z[i].tr+130,Z[i].tr+330,hypotf(x-Z[i].tx,z-Z[i].tz)+c0*60));else cm=max(cm,1-ss(Z[i].tr+20,Z[i].tr+60,hypotf(x-Z[i].tx,z-Z[i].tz)));
      for(auto&c:CI){float dd=hypotf(x-c.x,z-c.z)+fbm(x/130.f,z/130.f,4,420)*c.r*.75f;float t=1-ss(c.r*.72f,c.r,dd);if(t>cm){cm=t;if(dd<c.r*1.1f&&t>.02f){for(int i=0;i<NZ;i++)w[i]=0;w[c.zn]=1;sm=1;}}}
      float ar=fbm(x/210.f,z/210.f,5,431);float rr=hypotf(x,z);if(rr>4300)cm=max(cm,ss(.34f,.47f,ar)*(1-ss(4700,4960,RR(x,z)))*.9f);
      cm*=1-ss(4800,4990,RR(x,z));}
    float h[NZ];float H=0;for(int i=0;i<NZ;i++){w[i]/=sm;if(w[i]<.004f){w[i]=0;continue;}float td=hypotf(x-Z[i].tx,z-Z[i].tz);float ev=ss(300,900,td);float t;switch(i){
      case 0:h[i]=71+b*9+c0*3.5f;break;
      case 1:{float rd=ridge(x/520.f,z/520.f,6,201);h[i]=80+b*10+ev*(rd*rd*225-16)+c0*5;}break;
      case 2:{float dd=hypotf(x-vx,z-vz)+c0*26;float co=pw(cl(1-dd/760),1.7f)*225;h[i]=74+b*12+fabsf(c0)*10+ridge(x/150.f,z/150.f,4,321)*11+co;}break;
      case 3:h[i]=76+b*18+c0*7+ss(.18f,.26f,b)*20;break;
      case 4:{float du=fabsf(ns((x+z*.35f)/62.f+b,z/160.f,291));float me=fbm(x/330.f,z/330.f,4,301);h[i]=71+b*7+(1-du)*8+ss(.16f,.22f,me)*28+ss(.32f,.37f,me)*24+c0*2;}break;
      case 5:{float rd=ridge(x/260.f,z/260.f,5,341);t=b*.5f+.5f;h[i]=74+floorf(t*6)*7+ev*pw(rd,5)*170+c0*6;}break;
      case 6:{t=b*.5f+.5f;float kv=ns(x/70.f,z/70.f,351)*.7f+ns(x/28.f,z/28.f,352)*.3f;float ka=ss(-.1f,.25f,fbm(x/420.f,z/420.f,3,353));h[i]=76+floorf(t*5)*7+t*8+ss(.34f,.42f,kv)*ka*ev*(78+ns(x/200.f,z/200.f,354)*46)+c0*4;}break;
      case 7:h[i]=60.6f+b*15+c0*3.f;break;
      case 8:h[i]=73+b*17+c0*8-ss(.88f,.97f,1-fabsf(ns(x/330.f,z/330.f,311)))*13+ev*pw(ridge(x/310.f,z/310.f,4,315),4)*60;break;
      case 9:{t=(fbm(x/420.f,z/420.f,4,261)*.5f+.5f);float q=t*74;h[i]=66+floorf(q/7)*7+ss(.55f,1,q/7-floorf(q/7))*7+c0*2.5f;}break;
      case 10:{float rd=ridge(x/600.f,z/600.f,6,221);h[i]=82+b*14+ev*(rd*rd*205-10)+c0*6;}break;
      case 11:{float me=fbm(x/190.f,z/190.f,4,361);h[i]=72+b*14+ss(.12f,.20f,me)*24+ss(.3f,.38f,me)*22+c0*6;}break;
      case 12:h[i]=72+b*16+c0*3;break;
      case 13:{float ch=fabsf(ns(x/130.f+b,z/130.f,371));float c2=fabsf(ns(x/60.f,z/60.f+b,372));h[i]=64.2f+b*5+c0*1.5f-(1-ss(.05f,.16f,ch))*8-(1-ss(.03f,.12f,c2))*4;}break;
      case 14:h[i]=69+b*11+c0*4;break;
      case 15:{t=b*.5f+.5f;h[i]=74+floorf(t*5)*6+t*14+c0*4;}break;
      default:{float rd=ridge(x/640.f,z/640.f,6,241);float pk=pw(cl(1-(hypotf(x-px,z-pz)-70)/560),1.35f);h[i]=max(84+b*14+ev*(rd*rd*190-8)+c0*6,84+pk*128+ridge(x/90.f,z/90.f,4,242)*24*cl(pk*3));}}
      H+=w[i]*h[i];}
    float fl=30+c0*6+b*9+ss(.1f,.4f,fbm(x/160.f,z/160.f,3,440))*9;H=lerp(fl,H,cm);
    for(auto l:{array<float,3>{-1150,-1230,250},array<float,3>{1450,-1500,210},array<float,3>{1250,900,190},array<float,3>{-1500,1300,170}}){float dd=hypotf(x-l[0],z-l[1])+c0*70;H=lerp(47,H,ss(l[2]*.55f,l[2]*1.25f,dd));}
    Hm[k]=H;int bz=0;float bw=-1;for(int i=0;i<NZ;i++){float v=w[i];if(v>0)v+=(hf(x,z,900+i)-.5f)*.16f;float dd=hypotf(x-Z[i].tx,z-Z[i].tz)-Z[i].tr-50+c0*30;if(dd<40)v+=1.4f*(1-ss(0,40,dd));if(i){dd=hypotf(x-Z[i].lx,z-Z[i].lz)-(i==2||i==16?420:130)+c0*30;if(dd<40)v+=1.4f*(1-ss(0,40,dd));dd=hypotf(x-Z[i].bx,z-Z[i].bz)-60+c0*30;if(dd<40)v+=1.4f*(1-ss(0,40,dd));}if(v>bw){bw=v;bz=i;}}Zn[k]=bz;}
  fprintf(stderr,"base ok\n");
  erode(9000000);fprintf(stderr,"erode ok\n");
  for(int z=-130;z<=130;z++)for(int x=-130;x<=130;x++){int X=vx+x,ZZ=vz+z;float d=hypotf(x,z)+ns(X/26.f,ZZ/26.f,77)*8;float&h=Hm[gi(X,ZZ)];if(d<100){float rim=lerp(206,262,ss(56,96,d));h=d<56?198:min(max(h,220.f),rim);}}
  river({{260,-2560},{380,-1750},{150,-1050},{0,-470}},9,22,54);
  river({{0,470},{170,1100},{-260,1700},{-640,2350},{-1120,2960},{-1250,3150}},22,36,51);
  for(int i=0;i<6;i++){float a=(180+6+i*8.5f)*PI/180;river({{-1250,3150},{sinf(a)*3560.f-(i==2?170:i==3?-190:0),-cosf(a)*3560.f},{sinf(a)*4150.f,-cosf(a)*4150.f},{sinf(a)*4560.f,-cosf(a)*4560.f}},20,30,52);}
  river({{-470,0},{-1250,170},{-1800,40}},22,26,52);river({{-2450,30},{-2850,230},{-3150,260}},26,40,50);
  river({{3200,-1250},{2500,-760},{1500,-300},{470,0}},9,24,53);river({{340,340},{880,980},{1280,1850},{1080,2850},{900,3700},{700,4100}},18,34,51);
  {size_t bad=0;for(size_t i=1;i<(size_t)N*N;i++){u32 u;memcpy(&u,&Hm[i],4);if((u&0x7f800000)==0x7f800000||Hm[i]>330||Hm[i]<-60){Hm[i]=Hm[i-1];bad++;}}fprintf(stderr,"fixed %zu\n",bad);}
  // เมืองหลวงกลางทะเลสาบ
  for(int z=-LK-190;z<=LK+190;z++)for(int x=-LK-190;x<=LK+190;x++){float d=hypotf(x,z);float&h=Hm[gi(x,z)];size_t q=gi(x,z);float dn=d+fbm(x/70.f,z/70.f,3,77)*16*ss(CR+40,LK,d);if(d<=CR+4){h=CY+.5f;Pt[q]=P_YARD;}else if(dn<LK){float t=min(dn-CR-4,LK-dn);h=min(h,60.5f-min(t*.35f,11.f));}else if(h>SEA-.5f)h=lerp(max(64.5f,min(h,CY+1.5f)),h,ss(LK+20,LK+185,d));}
  for(int i=1;i<NZ;i++){auto&q=Z[i];float a=avgH(q.tx,q.tz,q.tr*.8f);q.ty=(int)cl(a,68,i==16?132:i==1||i==10?108:112);if(i==7)q.ty=65;if(i==14)q.ty=66;if(i==13)q.ty=66;flat(q.tx,q.tz,q.tr+8,i==14?34:100,q.ty);
    if(i==2)q.ly=0;else if(i==6)q.ly=(int)avgH(q.lx,q.lz,60);else{int R=i==3?62:i==16?84:78;float l=avgH(q.lx,q.lz,60);q.ly=(int)cl(l,66,i==16?205:i==1?170:128);if(i==7)q.ly=65;flat(q.lx,q.lz,R,i==16?46:70,q.ly);}
    q.by=(int)cl(avgH(q.bx,q.bz,30),67,140);flat(q.bx,q.bz,34,50,q.by);}
  // ธารลาวา
  Rng R(5);for(int k=0;k<11;k++){float a=k*2*PI/11+R.f()*.4f;float ax=vx+sinf(a)*64,az=vz-cosf(a)*64,dx=sinf(a),dz=-cosf(a);for(int s=0;s<620;s++){int X=ax,ZZ=az;if(!inW(X,ZZ))break;float gx=HM(X+3,ZZ)-HM(X-3,ZZ),gz=HM(X,ZZ+3)-HM(X,ZZ-3);float l=hypotf(gx,gz)+.01f;float rad=hypotf(ax-vx,az-vz);if(rad>105){dx=dx*.7f-gx/l*.3f;dz=dz*.7f-gz/l*.3f;}float m=hypotf(dx,dz)+.001f;dx/=m;dz/=m;ax+=dx;az+=dz;if(HM(X,ZZ)<67||rad>640)break;int w=rad<100?4:3;for(int z=-w;z<=w;z++)for(int x=-w;x<=w;x++)if(x*x+z*z<=w*w+1&&inW(X+x,ZZ+z)){size_t q=gi(X+x,ZZ+z);if(Pt[q]!=P_LAVA){Pt[q]=P_LAVA;if(rad<100)Hm[q]=min(Hm[q],199.f);else Hm[q]-=1;}}}}
}
void buildRoads(){
  auto cg=[&](float a,int r,int&x,int&z){x=(int)roundf(sinf(a)*r);z=(int)roundf(-cosf(a)*r);};
  auto tg=[&](int t,int fx,int fz,int&x,int&z){int R=Z[t].tr+3;float dx=fx-Z[t].tx,dz=fz-Z[t].tz;if(fabsf(dx)>fabsf(dz)){x=Z[t].tx+(dx>0?R:-R);z=Z[t].tz;}else{x=Z[t].tx;z=Z[t].tz+(dz>0?R:-R);}};
  auto lk=[&](int i,int j,int hw){int ax,az,bx,bz;tg(i,Z[j].tx,Z[j].tz,ax,az);tg(j,Z[i].tx,Z[i].tz,bx,bz);road(ax,az,bx,bz,hw);};
  for(int i=1;i<9;i++){int ax,az,bx,bz;cg((i-1)*PI/4,LK+30,ax,az);tg(i,ax,az,bx,bz);road(ax,az,bx,bz,4);}
  for(int i=1;i<9;i++)lk(i,i%8+1,3);
  for(int i=1;i<9;i++){lk(i,8+i,3);lk(i%8+1,8+i,3);}
  for(int i=9;i<NZ;i++){int j=i==16?9:i+1;if(i==14)continue;lk(i,j,2);}
  for(int i=1;i<NZ;i++){int ax,az;tg(i,Z[i].bx,Z[i].bz,ax,az);road(ax,az,Z[i].bx,Z[i].bz+32,2);if(i!=2&&i!=6&&i!=7){tg(i,Z[i].lx,Z[i].lz,ax,az);road(ax,az,Z[i].lx,Z[i].lz+(i==3?52:i==16?86:72),2);}fprintf(stderr,"r%d ",i);}
  fprintf(stderr,"roads ok\n");
}
