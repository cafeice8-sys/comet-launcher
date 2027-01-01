// ภูมิประเทศ DAOHANG Realms 5120x5120 : ทวีปแฟนตาซี 24 ดินแดน
#include <array>
#include "core.h"
const int CR=290,LK=385; int CY=72;
// สไตล์บ้าน/เมืองที่ใช้ในแต่ละดินแดน
const int SM[NZ]={0,1,9,9,9,10,4,11,0,11,16,2,5,8,3,6,0};
Zone Z[NZ]={{"Highkeep","ราชธานีไฮคีป",0,420,0,0},{"Frostfall","ดินแดนดาบน้ำแข็ง",1,430,0,0},{"Akibara","หุบเขาใบไม้แดง",2,330,0,0},{"Sakurei","ทะเลสาบซากุระ",3,250,0,0},{"Ryugan","ขุนเขามังกรฟ้า",4,400,0,0},{"Redmarch","ผาแดงเรดมาร์ช",5,300,0,0},{"Sunscar","ทะเลทรายหัวกะโหลก",6,400,0,0},{"Boneplain","ทุ่งกระดูกมังกร",7,250,0,0},{"Goldenfields","ทุ่งทองโกลเดนฟิลด์",8,430,0,0},{"Verdanth","พงไพรเทวาลัย",9,400,0,0},{"Whisperwood","ผากระซิบ",10,330,0,0},{"Cinderwaste","แดนเถ้าถ่าน",11,370,0,0},{"Ravenhold","ป่ามืดเรเวนโฮลด์",12,400,0,0},{"Abyssia","ขอบเหวอเวจี",13,310,0,0},{"Faerlight","สวนภูตแฟรี่",14,230,0,0},{"Violet Isle","เกาะดาบม่วง",15,150,0,0},{"Hallowmere","เนินดาบศักดิ์สิทธิ์",16,190,0,0}};
const Sat SAT[NX+3]={{2010,190,250,16,"Prismara","ทุ่งคริสตัลสีรุ้ง"},{-1290,1730,285,8,"Eaglecrest","เมืองผาอินทรี"},{-930,-1850,290,12,"Duskmoor","เมืองหมอกหลังคาแดง"},{470,-1960,270,1,"Shirakumo","เมืองเจดีย์เขาหิมะ"},{1130,-1840,300,2,"Benihana","หุบเขาใบไม้เพลิง"},{1940,1880,260,8,"Seraphia","นครขาวริมทะเล"},{-2030,320,250,9,"Dinora","หุบเขาไดโนเสาร์"},{2010,-600,250,4,"",""},{-1960,1010,250,10,"",""},{1930,-960,225,3,"",""}};
static const int PXZ[NZ][2]={{0,0},{0,-1300},{820,-1120},{760,-470},{1420,-430},{1480,420},{1150,1180},{880,520},{60,1080},{-780,1180},{-1450,720},{-1420,-80},{-820,-900},{-1560,-1130},{-520,400},{1690,-1560},{330,610}};
void flat(int cx,int cz,int r,int bl,float y,int pt=-1){for(int z=cz-r-bl;z<=cz+r+bl;z++)for(int x=cx-r-bl;x<=cx+r+bl;x++){if(!inW(x,z))continue;float d=hypotf(x-cx,z-cz);if(d>r+bl)continue;float t=1-ss(r,r+bl,d);float&h=Hm[gi(x,z)];h=lerp(h,y+.5f,t);if(pt>=0&&d<=r)Pt[gi(x,z)]=pt;}}
float avgH(int cx,int cz,int r){float s=0;int n=0;for(int z=-r;z<=r;z+=8)for(int x=-r;x<=r;x+=8)if(x*x+z*z<=r*r){s+=HM(cx+x,cz+z);n++;}return s/n;}
static void erode(int drops){
  #pragma omp parallel for schedule(static,1)
  for(int T=0;T<2;T++){Rng R(77+T);const int M=N;
  for(int k=0;k<drops/2;k++){float px=R.f()*(M-4)+2,pz=R.f()*(M-4)+2,dx=0,dz=0,v=1,w=1,sed=0;
    for(int st=0;st<56;st++){int ix=(int)px,iz=(int)pz;float u=px-ix,q=pz-iz;float*p=Hm+(size_t)iz*N+ix;float a=p[0],b=p[1],c=p[N],d=p[N+1];float gx=(b-a)*(1-q)+(d-c)*q,gz=(c-a)*(1-u)+(d-b)*u;float h=a*(1-u)*(1-q)+b*u*(1-q)+c*(1-u)*q+d*u*q;
      if(h<58)break;int zn=Zn[(size_t)iz*N+ix];if(zn==4||zn==5||zn==10||zn==13)break;dx=dx*.25f-gx*.75f;dz=dz*.25f-gz*.75f;float l=sqrtf(dx*dx+dz*dz);if(l<1e-5f)break;dx/=l;dz/=l;px+=dx;pz+=dz;if(px<2||pz<2||px>M-3||pz>M-3)break;
      int jx=(int)px,jz=(int)pz;float uu=px-jx,qq=pz-jz;float*r=Hm+(size_t)jz*N+jx;float nh=r[0]*(1-uu)*(1-qq)+r[1]*uu*(1-qq)+r[N]*(1-uu)*qq+r[N+1]*uu*qq;float dh=nh-h;float cap=max(-dh,.02f)*v*w*5;
      if(sed>cap||dh>0){float dep=dh>0?min(dh,sed):(sed-cap)*.25f;sed-=dep;p[0]+=dep*(1-u)*(1-q);p[1]+=dep*u*(1-q);p[N]+=dep*(1-u)*q;p[N+1]+=dep*u*q;}
      else{float er=min((cap-sed)*.3f,-dh)*.8f;sed+=er;for(int z=-1;z<=2;z++)for(int x=-1;x<=2;x++){float W=max(0.f,2.f-hypotf(x-u,z-q));p[(long)z*N+x]-=er*W/10.2f;}}
      v=sqrtf(max(.01f,v*v-dh*3));w*=.985f;}}}
}
struct Pt2{float x,z;};
static void river(vector<Pt2> c,float w0,float w1,float bed,float wob=1){vector<array<float,3>> p;float LT=0;for(size_t i=0;i+1<c.size();i++)LT+=hypotf(c[i+1].x-c[i].x,c[i+1].z-c[i].z);float L0=0;for(size_t i=0;i+1<c.size();i++){float L=hypotf(c[i+1].x-c[i].x,c[i+1].z-c[i].z);int n=(int)(L/4);for(int k=0;k<n;k++){float t=(float)k/n,g=(L0+L*t)/LT;float x=lerp(c[i].x,c[i+1].x,t),z=lerp(c[i].z,c[i+1].z,t),am=90*wob*min(1.f,min(g,1-g)*7);p.push_back({x+fbm(x/260,z/260,3,901)*am,z+fbm(x/260,z/260,3,955)*am,lerp(w0,w1,g)});}L0+=L;}
  const int Q=70;static vector<float> D;D.assign((size_t)N*N,1e9f);for(auto&q:p){int R=q[2]+Q;for(int z=-R;z<=R;z++)for(int x=-R;x<=R;x++){int X=(int)q[0]+x,ZZ=(int)q[1]+z;if(!inW(X,ZZ))continue;float d=hypotf(X-q[0],ZZ-q[1])-q[2];if(d<Q){float&e=D[gi(X,ZZ)];if(d<e)e=d;}}}
  for(size_t k=0;k<(size_t)N*N;k++){float d=D[k];if(d>=Q)continue;float t=d<0?lerp(SEA-1.f,bed,ss(0,11,-d)):(SEA-1)+pw(d,1.3f)*.45f;float&h=Hm[k];if(t<h)h=lerp(t,h,ss(34,Q,d));}
}
extern vector<Pt2> RoadPts;vector<Pt2> RoadPts;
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
// หน้าผาหินใต้เมือง: ชั้น y ในรัศมี R แล้วตกชันลงพื้น
static void mesa(int cx,int cz,float R,float y,float fall,u32 sd){int M=R+fall+30;for(int z=-M;z<=M;z++)for(int x=-M;x<=M;x++){int X=cx+x,ZZ=cz+z;if(!inW(X,ZZ))continue;float d=hypotf(x,z)+fbm(X/34.f,ZZ/34.f,4,sd)*16;float&h=Hm[gi(X,ZZ)];if(d<=R)h=y+.5f;else if(d<R+fall){float t=(d-R)/fall;float st=t+ns(X/9.f,ZZ/9.f,sd+5)*.10f;float q=lerp(y,h,pw(cl(st),.62f));if(q>h)h=q;}}}
static float karst(float x,float z){float best=0;int gx=floorf(x/78),gz=floorf(z/78);for(int b=-1;b<=1;b++)for(int a=-1;a<=1;a++){int X=gx+a,Zc=gz+b;if(hf(X,Zc,41)<.20f)continue;float cx=(X+.18f+hf(X,Zc,42)*.64f)*78,cz=(Zc+.18f+hf(X,Zc,43)*.64f)*78;float r=17+hf(X,Zc,44)*20,H=44+hf(X,Zc,45)*84;float d=hypotf(x-cx,(z-cz)*(1+.3f*(hf(X,Zc,46)-.5f)))+ns(x/11,z/11,47)*4.5f;float t=cl(1-d/(r*1.32f));best=max(best,H*min(1.f,powf(t*1.9f,.62f))*(.82f+.18f*t));}return best;}
void buildTerrain(){
  for(int i=0;i<NZ;i++){Z[i].tx=PXZ[i][0];Z[i].tz=PXZ[i][1];}
  #pragma omp parallel for schedule(dynamic,32)
  for(int z=-OFF;z<OFF;z++)for(int x=-OFF;x<OFF;x++){size_t k=gi(x,z);
    float q1=fbm(x/330.f,z/330.f,5,11),q2=fbm(x/330.f,z/330.f,5,47);float wx=x+q1*150,wz=z+q2*150;
    float c0=fbm(x/60.f,z/60.f,4,131),b=fbm(x/170.f,z/170.f,4,101);
    float w[NZ]={0},sm=0,d[NZ],dm=1e9;
    for(int i=0;i<NZ;i++){d[i]=1e9;if(i==15)continue;d[i]=hypotf(wx-Z[i].tx,wz-Z[i].tz)-Z[i].tr;dm=min(dm,d[i]);}
    float tdS[NZ];for(int i=0;i<NZ;i++)tdS[i]=1e9;for(auto&s:SAT){float e=hypotf(wx-s.x,wz-s.z)-s.r;if(e<d[s.zn])d[s.zn]=e;dm=min(dm,e);tdS[s.zn]=min(tdS[s.zn],hypotf(x-s.x,z-s.z));}
    for(int i=0;i<NZ;i++){float e=(d[i]-dm)/26;w[i]=e>5?0:expf(-e);sm+=w[i];}
    // ชายฝั่ง
    float rr=RR(x+q1*150,z+q2*150)+fbm(x/210.f,z/210.f,6,401)*230+fbm(x/560.f,z/560.f,3,403)*190;float cm=0;
    float vd=hypotf(x-1690,z+1560)+c0*18;rr+=-512+512*max((1-ss(430,650,fabsf(x-60.f)))*ss(1150,1350,(float)z),1-ss(320,460,hypotf(x-1690,z+1560)+q1*60)); // อ่าวใต้ + อ่าวเกาะดาบม่วง
    cm=1-ss(1690,1738,rr);{float t=1-ss(100,122,vd);if(vd<150&&rr>1640){cm=max(cm,t);for(int j=0;j<NZ;j++)w[j]=0;w[15]=1;sm=1;}}
    float ar=fbm(x/80.f,z/80.f,5,431);if(rr>1770)cm=max(cm,ss(.40f,.52f,ar)*(1-ss(2400,2460,RR(x,z)))*.9f*(vd<190?0:1));cm*=1-ss(2462,2502,RR(x,z));
    float H=0;for(int i=0;i<NZ;i++){w[i]/=sm;if(w[i]<.004f){w[i]=0;continue;}float td=min(tdS[i],hypotf(x-Z[i].tx,z-Z[i].tz)),t,h;switch(i){
      case 0:h=72+b*8+c0*3+ss(.1f,.5f,b)*12;break;
      case 1:{float rd=ridge(x/260.f,z/260.f,5,201);float ev=ss(150,330,td);h=82+b*10+ev*(rd*rd*178-8)+c0*5;}break;
      case 2:{float rd=ridge(x/190.f,z/190.f,5,221);t=78+b*10+ss(70,230,td)*rd*rd*140+c0*5;float q=t/9;h=(floorf(q)+ss(.5f,1,q-floorf(q)))*9*.6f+t*.4f;}break;
      case 3:h=73+b*8+c0*4+ss(150,260,td)*max(0.f,b+.2f)*30;break;
      case 4:h=69+b*5+c0*3+karst(x+c0*9,z+b*9);break;
      case 5:{float cn=fabsf(ns((x+q1*60)/150.f,(z+q2*60)/190.f,291));float t5=cl((cn-.045f)/.17f);float f=t5*3;float st=(floorf(f)+ss(.62f,1,f-floorf(f)))/3;h=68+c0*3+st*(56+b*18)+(t5>=1?ss(.0f,.4f,fbm(x/70.f,z/70.f,4,293))*24:0);}break;
      case 6:{float du=fabsf(ns((x+z*.35f)/46.f+b,z/110.f,291));h=72+b*7+(1-du)*7+c0*2;}break;
      case 7:h=74+b*8+c0*3+ss(.34f,.42f,fbm(x/70.f,z/70.f,4,317))*20;break;
      case 8:h=70+b*7+c0*2.5f;break;
      case 9:{float me=fbm(x/120.f,z/120.f,4,361);h=73+b*13+ss(.10f,.17f,me)*20+ss(.28f,.36f,me)*20+c0*5;}break;
      case 10:{t=fbm(x/115.f,z/115.f,5,371)*.62f+.5f;float f=cl(t)*7;h=68+(floorf(f)+ss(.70f,1,f-floorf(f)))*11+c0*2.2f;}break;
      case 11:{float rd=ridge(x/150.f,z/150.f,4,315);float vo=hypotf(x+1600,z-90)+c0*18;h=73+b*10+c0*5+ss(140,300,td)*rd*rd*rd*70+pw(cl(1-vo/170),1.4f)*138;}break;
      case 12:{float rd=ridge(x/220.f,z/220.f,5,331);h=76+b*13+c0*5+ss(190,360,td)*rd*rd*95;}break;
      case 13:{float cr=fabsf(ns(x/70.f+b,z/70.f,381));t=(fbm(x/130.f,z/130.f,4,383)*.6f+.5f)*4;h=80+(floorf(t)+ss(.6f,1,t-floorf(t)))*13+c0*3;if(cr<.055f)h-=(1-cr/.055f)*52*ss(.0f,.35f,1-cr/.055f)+0;}break;
      case 14:h=73+b*7+c0*3-ss(.20f,.30f,fbm(x/50.f,z/50.f,3,391))*13;break;
      case 15:h=70+c0*5+(1-ss(40,104,vd))*24;break;
      default:h=75+b*6+c0*2+(1-ss(30,165,td))*20;}
      H+=w[i]*h;}
    float fl=30+c0*5+b*7;float beach=ss(1560,1720,rr);if(cm>.02f&&beach>0&&w[10]<.4f&&w[4]<.4f&&w[13]<.4f&&w[15]<.5f)H=lerp(H,min(H,66.f+c0*2),beach);H=lerp(fl,H,cm);Hm[k]=H;
    int bz=0;float bw=-1;for(int i=0;i<NZ;i++){float v=w[i];if(v>0)v+=(hf(x,z,900+i)-.5f)*.16f;if(v>bw){bw=v;bz=i;}}Zn[k]=bz;}
  fprintf(stderr,"base ok\n");erode(2300000);
  river({{-90,-940},{-330,-640},{-400,-280},{-330,120},{-330,420},{-150,760},{-60,1200},{60,1800}},8,26,50);
  river({{700,-1010},{640,-820},{640,-560}},8,12,54,.4f);river({{700,-380},{470,-160},{430,160},{160,360},{-150,760}},10,14,53,.7f);
  river({{1320,-330},{1420,-100},{1560,160},{1480,420},{1600,640},{1930,700},{2160,740},{2380,800}},9,17,52,.8f);
  river({{1230,-1900},{1200,-1800},{1110,-1700},{1010,-1560},{880,-1480},{760,-1330},{700,-1200},{700,-1010}},6,9,62,.6f);
  river({{-760,1150},{-600,1420},{-640,1880},{-540,2060},{-420,2240}},9,16,53,.7f);river({{-1180,-500},{-1000,-560},{-600,-640},{-360,-560}},7,9,55,.7f);
  {size_t bad=0;for(size_t i=1;i<(size_t)N*N;i++){u32 u;memcpy(&u,&Hm[i],4);if((u&0x7f800000)==0x7f800000||Hm[i]>300||Hm[i]<-60){Hm[i]=Hm[i-1];bad++;}}fprintf(stderr,"fixed %zu\n",bad);}
  // เมืองหลวงบนผา 3 ชั้น + ลานล่าง
  mesa(0,-300,204,102,30,511);mesa(0,-318,128,124,14,521);mesa(0,-330,76,148,11,531);
  flat(0,128,134,44,72);
  // ทะเลสาบซากุระ: เกาะกลางน้ำ
  for(int z=-220;z<=220;z++)for(int x=-220;x<=220;x++){int X=760+x,ZZ=-470+z;float d=hypotf(x,z)+fbm(X/40.f,ZZ/40.f,3,77)*18;float&h=Hm[gi(X,ZZ)];if(d<62)h=66+(1-ss(0,62,d))*12;else if(d<150){float t=min(d-62,150-d);h=min(h,SEA-.6f-min(t*.4f,12.f));}else h=lerp(max(64.f,min(h,70.f)),h,ss(152,215,d));}
  // หลุมสวนขั้นบันได
  {const int cx=-960,cz=640;float a=avgH(cx,cz,150);int y=(int)cl(a,92,104);flat(cx,cz,162,40,y);Z[9].lx=cx;Z[9].lz=cz;Z[9].ly=y;for(int z=-152;z<=152;z++)for(int x=-152;x<=152;x++){float d=hypotf(x,z);if(d>150)continue;int r=(int)((150-d)/12);float&h=Hm[gi(cx+x,cz+z)];if(d<18)h=y-58-6+.5f;else h=y-34-min(r,10)*2.4f+.5f;if(d>=18&&d<30)h=y-58+.5f;}}
  // เมืองขั้นบันไดวงนอก: ผาอินทรี (หันเหนือ) เมืองหมอก เมืองเจดีย์หิมะ
  auto tt=[&](const Sat&s,int D,const int*R,const int*Y,int y0){flat(s.x,s.z+D*(R[0]+108),30,40,y0);for(int i=0;i<3;i++)mesa(s.x,s.z-D*8*i,R[i],Y[i],i?9:(D<0?15:24),900+s.x%97+i);};
  {const int R1[3]={150,104,66},Y1[3]={98,117,135};tt(SAT[1],-1,R1,Y1,76);const int R2[3]={142,100,66},Y2[3]={92,108,124};tt(SAT[2],1,R2,Y2,74);const int R3[3]={132,88,46},Y3[3]={102,120,138};tt(SAT[3],1,R3,Y3,82);}
  // ที่ตั้งแลนด์มาร์กตามคลิป
  for(int z=-150;z<=150;z++)for(int x=-150;x<=150;x++)if(hypotf(x,z)+ns(x/14.f,z/14.f,961)*22<116)Zn[gi(820+x,-2001+z)]=2;
  flat(-196,128,50,26,72);flat(-830,1580,152,60,65);for(int z=-150;z<=150;z++)for(int x=-150;x<=150;x++){int X=-830+x,ZZ=1580+z;float d=hypotf(x,z)+fbm(X/36.f,ZZ/36.f,3,79)*16;float&h=Hm[gi(X,ZZ)];if(d>54&&d<140)h=min(h,SEA-.6f-min(min(d-54,140-d)*.4f,9.f));}
  auto av=[&](int x,int z,int r){return roundf(max(avgH(x,z,r),68.f));};flat(-130,-1930,150,80,cl(av(-130,-1930,100),72,84));flat(1600,1906,78,34,av(1600,1906,60)+3);flat(1930,-960,202,46,cl(av(1930,-960,150),70,84));flat(1560,-800,58,24,av(1560,-800,50));flat(-330,1540,60,30,av(-330,1540,50));
  mesa(-240,-1600,66,av(-240,-1600,80)+58,70,951);mesa(-1500,-1960,62,av(-1500,-1960,80)+38,16,953);mesa(820,-2001,84,av(820,-2001,90)+20,14,957);
  flat(SAT[0].x,SAT[0].z,196,60,76);flat(SAT[5].x,SAT[5].z,132,20,90);
  // ปล่องภูเขาไฟ
  for(int z=-60;z<=60;z++)for(int x=-60;x<=60;x++){int X=-1600+x,ZZ=90+z;float d=hypotf(x,z)+ns(X/14.f,ZZ/14.f,77)*5;float&h=Hm[gi(X,ZZ)];if(d<34)h=d<26?168:min(h,186.f);}
}
