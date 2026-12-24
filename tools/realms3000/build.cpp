#include "build.h"
Style ST[NZ]={
 {"smooth_quartz","white_concrete","quartz_bricks","stripped_birch_log","birch_planks","dark_prismarine","dark_prismarine","light_blue_stained_glass_pane","birch_fence","birch_door","birch_planks","lantern"},
 {"cobbled_deepslate","spruce_planks","snow_block","spruce_log","spruce_planks","prismarine_brick","prismarine_bricks","light_blue_stained_glass_pane","spruce_fence","spruce_door","spruce_planks","lantern",false,true},
 {"polished_blackstone_bricks","deepslate_bricks","blackstone","polished_basalt","crimson_planks","red_nether_brick","red_nether_bricks","red_stained_glass_pane","nether_brick_fence","crimson_door","crimson_planks","lantern"},
 {"mossy_cobblestone","stripped_oak_wood","moss_block","oak_log","oak_planks","mangrove","mangrove_planks","green_stained_glass_pane","oak_fence","oak_door","oak_planks","lantern"},
 {"smooth_sandstone","sandstone","cut_sandstone","chiseled_sandstone","acacia_planks","smooth_sandstone","smooth_sandstone","orange_stained_glass_pane","acacia_fence","acacia_door","acacia_planks","lantern",true},
 {"deepslate_bricks","deepslate_tiles","polished_deepslate","dark_oak_log","dark_oak_planks","deepslate_tile","deepslate_tiles","light_blue_stained_glass_pane","dark_oak_fence","dark_oak_door","dark_oak_planks","soul_lantern"},
 {"polished_diorite","smooth_quartz","calcite","quartz_pillar","birch_planks","waxed_oxidized_cut_copper","waxed_oxidized_cut_copper","white_stained_glass_pane","birch_fence","birch_door","birch_planks","lantern"},
 {"prismarine_bricks","white_concrete","light_blue_terracotta","stripped_warped_stem","warped_planks","prismarine_brick","prismarine_bricks","cyan_stained_glass_pane","warped_fence","warped_door","birch_planks","lantern"},
 {"cobbled_deepslate","dark_oak_planks","purple_terracotta","dark_oak_log","dark_oak_planks","purpur","purpur_block","purple_stained_glass_pane","dark_oak_fence","dark_oak_door","dark_oak_planks","soul_lantern"},
 {"polished_andesite","white_concrete","bamboo_mosaic","dark_oak_log","cherry_planks","dark_prismarine","dark_prismarine","white_stained_glass_pane","dark_oak_fence","cherry_door","bamboo_planks","lantern",false,false,true},
 {"polished_andesite","stone_bricks","andesite","stripped_spruce_log","spruce_planks","waxed_cut_copper","waxed_cut_copper","orange_stained_glass_pane","spruce_fence","spruce_door","spruce_planks","lantern"},
 {"mossy_cobblestone","bamboo_planks","mossy_stone_bricks","jungle_log","jungle_planks","bamboo","bamboo_planks","lime_stained_glass_pane","jungle_fence","jungle_door","jungle_planks","lantern"},
 {"smooth_quartz","white_concrete","pink_terracotta","stripped_cherry_log","cherry_planks","cherry","cherry_planks","pink_stained_glass_pane","cherry_fence","cherry_door","cherry_planks","lantern"},
 {"mud_bricks","mangrove_planks","packed_mud","mangrove_log","mangrove_planks","mud_brick","mud_bricks","green_stained_glass_pane","mangrove_fence","mangrove_door","mangrove_planks","lantern"},
 {"stone_bricks","white_terracotta","light_blue_terracotta","stripped_oak_log","oak_planks","brick","bricks","light_blue_stained_glass_pane","oak_fence","oak_door","oak_planks","lantern"},
 {"polished_diorite","smooth_quartz","calcite","quartz_pillar","birch_planks","purpur","purpur_block","magenta_stained_glass_pane","birch_fence","birch_door","birch_planks","soul_lantern"},
 {"stone_bricks","white_terracotta","calcite","stripped_spruce_log","spruce_planks","deepslate_tile","deepslate_tiles","yellow_stained_glass_pane","spruce_fence","spruce_door","oak_planks","lantern"}};
CStyle CS[NZ]={
 {"smooth_quartz","quartz_bricks","gold_block","dark_prismarine","lapis_block","light_blue_stained_glass_pane","polished_diorite","blue_carpet","lantern","quartz_pillar","zombie"},
 {"packed_ice","snow_block","blue_ice","prismarine_brick","prismarine_bricks","light_blue_stained_glass_pane","polished_diorite","light_blue_carpet","soul_lantern","quartz_pillar","stray"},
 {"polished_blackstone_bricks","blackstone","gilded_blackstone","red_nether_brick","red_nether_bricks","red_stained_glass_pane","polished_basalt[axis=y]","red_carpet","lantern","polished_basalt","blaze"},
 {"mossy_stone_bricks","stone_bricks","moss_block","mangrove","mangrove_planks","lime_stained_glass_pane","oak_planks","green_carpet","lantern","oak_log","spider"},
 {"smooth_sandstone","cut_sandstone","chiseled_sandstone","smooth_red_sandstone","gold_block","orange_stained_glass_pane","cut_sandstone","orange_carpet","lantern","cut_red_sandstone","husk"},
 {"deepslate_bricks","polished_deepslate","lapis_block","deepslate_tile","blue_concrete","light_blue_stained_glass_pane","polished_deepslate","blue_carpet","soul_lantern","polished_basalt","wither_skeleton"},
 {"smooth_quartz","calcite","gold_block","waxed_oxidized_cut_copper","waxed_oxidized_cut_copper","white_stained_glass_pane","polished_diorite","white_carpet","lantern","quartz_pillar","skeleton"},
 {"smooth_quartz","prismarine_bricks","dark_prismarine","prismarine_brick","prismarine_bricks","cyan_stained_glass_pane","dark_prismarine","cyan_carpet","soul_lantern","quartz_pillar","drowned"},
 {"deepslate_tiles","polished_blackstone","amethyst_block","purpur","purple_concrete","magenta_stained_glass_pane","polished_deepslate","purple_carpet","soul_lantern","purpur_pillar","wither_skeleton"},
 {"white_concrete","dark_oak_planks","red_concrete","dark_prismarine","dark_prismarine","white_stained_glass_pane","cherry_planks","red_carpet","lantern","stripped_cherry_log","pillager"},
 {"stone_bricks","polished_andesite","waxed_cut_copper","waxed_cut_copper","waxed_cut_copper","orange_stained_glass_pane","polished_andesite","orange_carpet","lantern","polished_basalt","zombie"},
 {"mossy_stone_bricks","mossy_cobblestone","gold_block","bamboo","bamboo_mosaic","lime_stained_glass_pane","jungle_planks","lime_carpet","lantern","jungle_log","spider"},
 {"white_concrete","pink_concrete","gold_block","cherry","pink_terracotta","pink_stained_glass_pane","cherry_planks","pink_carpet","lantern","stripped_cherry_log","pillager"},
 {"mud_bricks","packed_mud","mangrove_planks","mud_brick","mangrove_planks","green_stained_glass_pane","mangrove_planks","green_carpet","lantern","mangrove_log","witch"},
 {"stone_bricks","smooth_quartz","chiseled_stone_bricks","brick","bricks","light_blue_stained_glass_pane","polished_andesite","light_blue_carpet","lantern","quartz_pillar","drowned"},
 {"smooth_quartz","quartz_bricks","amethyst_block","purpur","purpur_block","magenta_stained_glass_pane","polished_diorite","purple_carpet","soul_lantern","quartz_pillar","skeleton"},
 {"stone_bricks","calcite","gold_block","deepslate_tile","deepslate_tiles","yellow_stained_glass_pane","polished_andesite","yellow_carpet","lantern","quartz_pillar","skeleton"}};
static string stn(const string&f){size_t l=f.size();if(l>6&&(f.substr(l-6)=="bricks"||f.substr(l-5)=="tiles"))return f.substr(0,l-1);return f;}
u16 stair(const string&m,int f,bool top,const char*sh){string s=m+"_stairs[facing="+FN[f&3]+",half="+(top?"top":"bottom");if(sh)s+=string(",shape=")+sh;return B(s+"]");}
u16 slab(const string&m,int t){return B(m+"_slab[type="+(t==0?"bottom":t==1?"top":"double")+"]");}
u16 logb(const string&m,const char*a){return B(m+"[axis="+a+"]");}
static bool isLog(const string&m){return m.find("_log")!=string::npos||m.find("pillar")!=string::npos||m.find("basalt")!=string::npos;}
static u16 post(const string&m){return isLog(m)&&m.find('[')==string::npos?logb(m,"y"):B(m);}
static u16 beam(const string&m,const char*a){return isLog(m)&&m.find('[')==string::npos?logb(m,a):B(m);}
void fillDown(int x,int y,int z,u16 b,int n){for(int i=0;i<n;i++)S(x,y-i,z,b);}
static u16 L(const string&s,bool hang=false){return B(s+(hang?"[hanging=true]":"[hanging=false]"));}
void house(int cx,int cz,int y,int r,int w,int d,int fl,int si,u32 seed){
  Style s=ST[si];Rng R(seed);{float q=hf(cx,cz,808);auto RF=[&](const char*a,const char*b){s.roof=a;s.roofB=b;};
   if(si==0){if(q<.30f)RF("waxed_oxidized_cut_copper","waxed_oxidized_cut_copper");else if(q<.52f)RF("brick","bricks");else if(q<.66f)RF("purpur","purpur_block");}
   else if(si==14&&q<.35f)RF("dark_prismarine","dark_prismarine");else if(si==7&&q<.35f)RF("dark_prismarine","dark_prismarine");else if(si==3&&q<.4f)RF("dark_oak","dark_oak_planks");else if(si==12&&q<.35f)RF("purpur","purpur_block");else if(si==16&&q<.4f)RF("dark_oak","dark_oak_planks");else if(si==1&&q<.5f)RF("dark_oak","dark_oak_planks");}
  Fr F{cx,y,cz,r};{int x,z;F.t(-(w/2),-(d/2),x,z);F.ox=x;F.oz=z;}
  u16 fo=B(s.found),wa=B(R.c(.35f)?s.wall2:s.wall),wb=B(s.wall),po=post(s.log),pl=B(s.plank),fr=B(s.floor),wn=B(s.win),air=0;const int H=4;
  u16 bx=beam(s.log,F.ax(false)),bz=beam(s.log,F.ax(true));
  for(int b=-1;b<=d;b++)for(int a=-1;a<=w;a++){for(int k=0;k<14;k++)F.s(a,1+k,b,air);}
  for(int b=0;b<d;b++)for(int a=0;a<w;a++){for(int k=0;k<6;k++)F.s(a,-k,b,fo);F.s(a,0,b,fr);}
  int top=0;
  for(int f=0;f<fl;f++){int y0=f*H+1;for(int b=0;b<d;b++)for(int a=0;a<w;a++){bool ea=a==0||a==w-1,eb=b==0||b==d-1;if(ea||eb){bool co=ea&&eb;bool mid=(eb&&w>=9&&(a==w/2-2||a==w/2+2)&&f>0)||(ea&&b%4==0);
        for(int k=0;k<3;k++)F.s(a,y0+k,b,co||mid?po:(f==0?wb:wa));
        F.s(a,y0+3,b,co?po:(eb?bx:bz));
        if(f==0&&!co)F.s(a,y0,b,fo);
        bool wi=!co&&!mid&&((eb&&(a%4==2||(w-1-a)%4==2)&&a>1&&a<w-2)||(ea&&(b%4==2)));
        if(wi){F.s(a,y0+1,b,wn);if(f>0||R.c(.4f))F.s(a,y0+2,b,wn);}
      }else{F.s(a,y0+3,b,pl);}}
    top=y0+3;
    if(f+1<fl){ // บันได
      F.s(1,y0+3,d-2,B(string("ladder[facing=")+FN[F.f(0)]+"]"));for(int k=0;k<3;k++)F.s(1,y0+k,d-2,B(string("ladder[facing=")+FN[F.f(0)]+"]"));}
    F.s(w/2,y0+2,d/2,L(s.light,true));}
  // ประตู
  int dm=w/2;F.s(dm,1,0,B(s.door+"[half=lower,facing="+FN[F.f(2)]+"]"));F.s(dm,2,0,B(s.door+"[half=upper,facing="+FN[F.f(2)]+"]"));F.s(dm,3,0,wb);F.s(dm-1,1,0,wb);F.s(dm+1,1,0,wb);if(w>=7){F.s(dm-1,2,0,wb);F.s(dm+1,2,0,wb);}
  F.s(dm,0,-1,stair(stn(s.found),F.f(2)));
  F.s(dm+1,3,-1,L(s.light,false));F.s(dm+1,2,-1,B(string("oak_trapdoor[half=top,open=false,facing=")+FN[F.f(0)]+"]"));
  // กล่องดอกไม้ใต้หน้าต่าง
  if(!s.flat&&R.c(.6f)){const char*fl2[4]={"flowering_azalea_leaves[persistent=true]","azalea_leaves[persistent=true]","oak_leaves[persistent=true]","cherry_leaves[persistent=true]"};u16 q=B(fl2[si==9||si==12?3:R.i(0,2)]);for(int a=2;a<w-2;a++)if(a!=dm&&a!=dm+1&&a!=dm-1)F.s(a,1,-1,q);}
  // ข้างใน
  F.s(w-2,1,d-2,B(string("red_bed[part=head,facing=")+FN[F.f(2)]+"]"));F.s(w-2,1,d-3,B(string("red_bed[part=foot,facing=")+FN[F.f(2)]+"]"));
  F.s(w-2,1,1,BL("crafting_table"));F.s(1,1,1,B(string("furnace[facing=")+FN[F.f(2)]+"]"));F.s(1,1,2,BL("bookshelf"));F.s(1,2,2,BL("bookshelf"));{int x,z;F.t(w-3,d-2,x,z);if(w>=8)chest(x,y+1,z,F.f(0),"minecraft:chests/village/village_plains_house");}
  F.s(dm,1,d/2,BL("oak_fence"));F.s(dm,2,d/2,B(CS[si].carpet));F.s(dm+1,1,d/2,stair("oak",F.f(3)));F.s(dm-1,1,d/2,stair("oak",F.f(1)));
  // หลังคา
  if(s.flat){for(int b=0;b<d;b++)for(int a=0;a<w;a++){F.s(a,top,b,B(s.roofB));bool e=a==0||b==0||a==w-1||b==d-1;if(e&&(a+b)%2==0)F.s(a,top+1,b,B(s.wall2));else if(e)F.s(a,top+1,b,slab("smooth_sandstone",0));}
    if(R.c(.5f)){for(int b=2;b<d-2;b+=1)for(int a=2;a<w-2;a++)F.s(a,top+4,b,B((a+b)%2?"orange_wool":"white_wool"));for(int q=0;q<4;q++)for(int k=1;k<4;k++)F.s(q&1?w-3:2,top+k,q&2?d-3:2,BL("acacia_fence"));}
    if(R.c(.3f)){int c0=w/2,c1=d/2;for(int b=-2;b<=2;b++)for(int a=-2;a<=2;a++)for(int k=0;k<3;k++)if(a*a+b*b+k*k*1.6f<=6.5f)F.s(c0+a,top+1+k,c1+b,B("smooth_sandstone"));}
    return;}
  bool alongB=w<=d;int span=alongB?w:d,len=alongB?d:w;int half=(span+1)/2;u16 rb=B(s.roofB);u16 trim=B(s.plank);
  for(int i=0;i<=half;i++){int yy=top+i;for(int l=-1;l<=len;l++){int p=-1+i,q=span-i;if(p>q)break;auto P=[&](int e,int yq,u16 k){if(alongB)F.s(e,yq,l,k);else F.s(l,yq,e,k);};
      if(p==q){P(p,yy,rb);if(yy>0)P(p,yy+1,slab(s.roof,0));}
      else{P(p,yy,stair(s.roof,F.f(alongB?1:2)));P(q,yy,stair(s.roof,F.f(alongB?3:0)));
        if(l==-1||l==len){P(p+1,yy,p+1<q?(i%3==2?trim:stair(s.roof,F.f(alongB?3:0),true)):rb);if(q-1>p+1)P(q-1,yy,i%3==2?trim:stair(s.roof,F.f(alongB?1:2),true));}
        if(l==0||l==len-1)for(int e=p+1;e<q;e++){bool wi=(e==span/2)&&(i==2||i==3)&&span>6;P(e,yy,wi?wn:(e==span/2||(i==1))?beam(s.log,"y"):wa);}
        else if(l>0&&l<len-1)for(int e=p+1;e<q;e++)P(e,yy,i==0?pl:air);
        if(p+1==q&&i>0){P(p,yy+1,slab(s.roof,0));P(q,yy+1,slab(s.roof,0));}
        if(s.snow&&l>=0&&l<len&&R.c(.55f)){}
      }}}
  if(s.eave){for(int q=0;q<4;q++){int a=q&1?w:-1,b=q&2?d:-1;F.s(a,top+1,b,B("dark_oak_fence"));F.s(a,top,b,stair(s.roof,F.f(q&2?0:2),false));}}
  if(s.snow)for(int b=-1;b<=d;b++)for(int a=-1;a<=w;a++){int x,z;F.t(a,b,x,z);if(!inR(x,z))continue;for(int k=top+half+3;k>top-2;k--){u16 g=G(x,y+k,z);if(g){const string&n=BT[g].name;if(n.find("_planks")!=string::npos||n.find("slab")!=string::npos){}else break;if(n.find("_planks")!=string::npos)S(x,y+k+1,z,BL("snow[layers=2]"));break;}}}
  // ปล่องไฟ
  if(R.c(.65f)){int a=w-2,b=d-1;for(int k=1;k<top+half+2;k++)F.s(a,k,b,k%5==0?BL("cracked_stone_bricks"):B(si==2?"nether_bricks":si==0||si==14?"bricks":"cobblestone"));F.s(a,top+half+2,b,BL("campfire[lit=true]"));}
}
static float ang(float x,float z){float a=atan2f(x,-z);return a<0?a+2*PI:a;}
void rtower(int cx,int cz,int y,int r,int h,const CStyle&c,int coneH,bool crown){
  u16 w=B(c.wall),w2=B(c.wall2),t=B(c.trim),win=B(c.win),fl=B(c.floor),rb=B(c.roofB),lt=L(c.light,true);u16 cr=BL("cracked_stone_bricks"),mo=BL("mossy_stone_bricks");bool sb=c.wall=="stone_bricks";
  for(int z=-r-2;z<=r+2;z++)for(int x=-r-2;x<=r+2;x++){int X=cx+x,ZZ=cz+z;if(!inR(X,ZZ))continue;float d=hypotf(x,z);float a=ang(x,z);
    if(d<=r+.4f){bool sh=d>r-1.0f;bool but=sh&&fmodf(a/(PI/4)+.12f,1.f)<.24f&&r>=5;
      for(int k=-8;k<=0;k++)S(X,y+k,ZZ,w);
      for(int k=1;k<=h;k++){u16 b=0;if(sh){b=but?w2:w;if(sb&&!but){float q=hf3(X,y+k,ZZ,5);if(q<.07f)b=cr;else if(q<.14f&&k<h/2)b=mo;}if(k%12==0)b=t;bool slit=!but&&fmodf(a/(PI/4)+.5f+(r<5?.5f:0),1.f)>.42f&&fmodf(a/(PI/4)+.5f+(r<5?.5f:0),1.f)<.58f+(r<7?.12f:0);if(slit&&(k%12>=5&&k%12<=8)&&k<h-2)b=win;}
        else{if(k%12==0&&!(x==0&&z==-(r-1)))b=fl;if(k%12==11&&x==0&&z==0)b=lt;if(x==0&&z==-(r-1)&&k<h)b=B("ladder[facing=south]");}S(X,y+k,ZZ,b);}}
    if(d<=r+1.4f){ // หัวหอ
      if(d>r-.2f){S(X,y+h,ZZ,d>r+.4f&&((int)(a*(r+1)+.01f))%3==0?B(c.light=="soul_lantern"?"sea_lantern":"ochre_froglight[axis=y]"):t);S(X,y+h-1,ZZ,d>r+.4f?B(c.wall):w);}
      S(X,y+h+1,ZZ,d>r+.2f?w:fl);if(x==0&&z==-(r-1)){S(X,y+h+1,ZZ,B("ladder[facing=south]"));}
      if(d>r+.2f){S(X,y+h+2,ZZ,w2);if(coneH==0||crown){bool m=((int)(a*(r+1)/2.f))%2==0;if(m)S(X,y+h+3,ZZ,w);}else{bool m=fmodf(a/(PI/4)+.15f,1.f)<.3f;for(int k=3;k<=5;k++)S(X,y+h+k,ZZ,m?w:(k==3?slab("smooth_stone",0):0));}}}
    if(coneH>0){int b0=y+h+6;for(int k=0;k<=coneH;k++){float q=1-(float)k/coneH;float rr=(r+2.2f)*powf(q,1.18f)+(k==0?.4f:0);if(d<=rr&&(d>rr-1.6f||k==0||q<.2f))S(X,b0+k,ZZ,k==0&&d>r+1.f?rb:rb);}if(x==0&&z==0){for(int k=1;k<=3;k++)S(X,b0+coneH+k,ZZ,k<3?BL("gold_block"):BL("lightning_rod[facing=up]"));}}
  }
}
void ringwall(int cx,int cz,int y,int R,int h,int th,const CStyle&c,int gates,int gw,float a0){
  u16 w=B(c.wall),w2=B(c.wall2),t=B(c.trim),fl=B(c.floor);u16 cr=BL("cracked_stone_bricks"),mo=BL("mossy_stone_bricks");bool sb=c.wall=="stone_bricks";
  for(int z=-R-2;z<=R+2;z++)for(int x=-R-2;x<=R+2;x++){int X=cx+x,ZZ=cz+z;if(!inR(X,ZZ))continue;float d=hypotf(x,z);if(d<R-th-1.5f||d>R+1.6f)continue;float a=ang(x,z);
    float ga=1e9;for(int i=0;i<gates;i++){float q=a0+i*2*PI/gates;float lat=fabsf(x*cosf(q)+z*sinf(q));float fw=x*sinf(q)-z*cosf(q);if(fw>0)ga=min(ga,lat);}
    bool op=ga<=gw/2.f;
    if(d>=R-th&&d<=R+.5f){for(int k=-10;k<=h;k++){u16 b=w;if(k>0&&k<=h-3&&op){float ar=gw/2.f;int ah=(int)(h-6+sqrtf(max(0.f,ar*ar-ga*ga)));if(k<=min(h-3,ah))b=0;}
        if(b){if(d>R-.6f&&((int)(a*R/7))%2==0&&k<h-1&&!op)b=w2==BL("smooth_quartz")?t:w2;if(k==h-1||k==1)b=(k==h-1&&((int)(a*R))%7==0&&(d>R-.6f||d<R-th+.6f))?B(c.light=="soul_lantern"?"sea_lantern":"ochre_froglight[axis=y]"):t;if(sb){float q=hf3(X,y+k,ZZ,5);if(b==w&&q<.06f)b=cr;else if(b==w&&q<.14f&&k<h/2)b=mo;}if(k==h)b=fl;}
        S(X,y+k,ZZ,b);}
      
      bool m=((int)(a*R/2.2f))%2==0;if(d>R-.6f){S(X,y+h+1,ZZ,w);if(m)S(X,y+h+2,ZZ,w);}else if(d<R-th+.7f)S(X,y+h+1,ZZ,B(sb?"stone_brick_wall":"cobblestone_wall"));
      else if(((int)(a*R))%22==0&&fabsf(d-(R-th/2.f))<.6f)S(X,y+h+1,ZZ,L(c.light,false));}
    else if(d>R+.5f){if(((int)(a*R/7))%2==0&&!op)for(int k=-10;k<h-4;k++)S(X,y+k,ZZ,w);} }
}
static void box(int x0,int y0,int z0,int x1,int y1,int z1,u16 b){for(int y=y0;y<=y1;y++)for(int z=max(z0,RZ0);z<=min(z1,RZ0+RD-1);z++)for(int x=max(x0,RX0);x<=min(x1,RX0+RW-1);x++)S(x,y,z,b);}
// อาคารโถงใหญ่ มีเสาค้ำ หน้าต่างสูง หลังคาจั่วชัน (แกนยาวตาม b)
static void hall(const Fr&F,int a0,int b0,int w,int d,int h,const CStyle&c,bool carpet){
  u16 wl=B(c.wall),w2=B(c.wall2),t=B(c.trim),wn=B(c.win),fl=B(c.floor),rb=B(c.roofB);
  for(int b=0;b<d;b++)for(int a=0;a<w;a++){for(int k=-6;k<=0;k++)F.s(a0+a,k,b0+b,k==0?fl:wl);bool ea=a==0||a==w-1,eb=b==0||b==d-1;for(int k=1;k<=h;k++){u16 q=0;if(ea||eb){q=wl;int p=eb?a:b;int L2=eb?w:d;bool pil=p%6==0||p==L2-1;if(pil)q=w2;else if(p%6>=2&&p%6<=4&&k>=4&&k<=h-4+(p%6==3?1:0))q=wn;if(k%10==0||k==h)q=t;}F.s(a0+a,k,b0+b,q);}}
  for(int b=0;b<d;b+=6)for(int s2=0;s2<2;s2++){int a=s2?w:-1;for(int k=-6;k<=h-3;k++)F.s(a0+a,k,b0+b,w2);F.s(a0+a,h-2,b0+b,stair(c.roof,F.f(s2?3:1)));for(int k=-6;k<=h/2;k++)F.s(a0+(s2?w+1:-2),k,b0+b,wl);}
  if(w>=15)for(int b=5;b<d-3;b+=6)for(int s2=0;s2<2;s2++)for(int k=1;k<h;k++)F.s(a0+(s2?w-5:4),k,b0+b,post(c.pillar));
  for(int b=3;b<d-2;b+=6){for(int k=0;k<3;k++)F.s(a0+w/2,h-k,b0+b,BL("chain[axis=y]"));F.s(a0+w/2,h-3,b0+b,L(c.light,true));}
  if(carpet)for(int b=0;b<d-3;b++)for(int a=-1;a<=1;a++)F.s(a0+w/2+a,1,b0+b,B(c.carpet));
  int half=(w+1)/2;for(int i=0;i<=half;i++)for(int st=0;st<2;st++){int y=h+1+i*2+st-1+0;for(int b=-1;b<=d;b++){int p=-1+i,q=w-i;if(p>q)break;F.s(a0+p,y,b0+b,rb);F.s(a0+q,y,b0+b,rb);if(b==0||b==d-1)for(int e=p+1;e<q;e++)F.s(a0+e,y,b0+b,(abs(e-w/2)+abs(i-3)<=2)?wn:wl);}}
  for(int b=-1;b<=d;b+=4)F.s(a0+w/2,h+half*2+3,b0+b,BL("gold_block"));
}
void castle(int cx,int cz,int y,int r,const CStyle&c,u32 seed,const char*nm){
  Fr F{cx,y,cz,r};u16 w=B(c.wall),w2=B(c.wall2),t=B(c.trim),fl=B(c.floor);const int Q=44;
  auto T=[&](int a,int b,int rr,int h,int cone){int x,z;F.t(a,b,x,z);if(x+rr+3<RX0||x-rr-3>=RX0+RW||z+rr+3<RZ0||z-rr-3>=RZ0+RD)return;rtower(x,z,y,rr,h,c,cone);};
  for(int b=-Q-4;b<=Q+4;b++)for(int a=-Q-4;a<=Q+4;a++){int x,z;F.t(a,b,x,z);if(!inR(x,z))continue;for(int k=-12;k<=0;k++)S(x,y+k,z,k==0?(abs(a)<=3&&b<0?fl:((a+b)&7)==0?t:w):w);for(int k=1;k<40;k++)S(x,y+k,z,0);
    int m=max(abs(a),abs(b));if(m>=Q-2&&m<=Q){bool g=b<0&&abs(a)<=3&&abs(b)>=Q-2;for(int k=1;k<=12;k++){u16 q=k==11?t:w;if((a+b+200)%6==0&&m==Q)q=w2;if(k==11&&(a+b+200)%6==3)q=B(c.light=="soul_lantern"?"sea_lantern":"ochre_froglight[axis=y]");if(g&&k<=8-abs(a)/2)q=0;S(x,y+k,z,q);}if(m==Q){S(x,y+13,z,w);if((a+b+200)%2==0)S(x,y+14,z,w);}else if(m==Q-2&&(a+b+200)%9==0)S(x,y+13,z,L(c.light,false));}
    if(m<Q-3&&b<-14&&abs(a)>5){float n=hf(x,z,31);if(abs(a)%12==0&&b%8==0){S(x,y+1,z,B("stone_brick_wall"));S(x,y+2,z,L(c.light,false));}else if(abs(abs(a)-22)<13&&abs(b+28)<9){bool e=abs(abs(a)-22)==12||abs(b+28)==8;S(x,y,z,BL("grass_block"));if(e)S(x,y+1,z,BL("azalea_leaves[persistent=true]"));else if(n<.25f)S(x,y+1,z,n<.1f?BL("blue_orchid"):n<.17f?BL("white_tulip"):BL("allium"));}}}
  for(int s=-1;s<=1;s+=2){T(s*22,-28,2,1,0);}
  // โถงหลัก + ปีก
  hall(F,-10,-10,21,42,26,c,true);hall(F,-32,2,19,22,17,c,false);hall(F,14,2,19,22,17,c,false);
  {int tot=min(seed<100?236:150,313-y),cn=(int)(tot*.29f),rr=min(15,max(9,tot/14));T(-15,32,6,(int)(tot*.48f),24);T(15,32,6,(int)(tot*.48f),24);T(0,20,rr,tot-cn-9,cn);T(-13,-10,5,(int)(tot*.36f),19);T(13,-10,5,(int)(tot*.36f),19);
   if(tot>200){for(int q=0;q<8;q++){float an=q*PI/4+PI/8;int aa=(int)roundf(sinf(an)*(rr+4)),bb=20+(int)roundf(cosf(an)*(rr+4));if(abs(aa)<Q-6&&bb<Q-4)T(aa,bb,3,(int)(tot*.40f)+(q&1)*14,14);}}}T(-33,13,4,30,14);T(33,13,4,30,14);
  T(-Q+1,-Q+1,6,24,14);T(Q-1,-Q+1,6,24,14);T(-Q+1,Q-1,6,24,14);T(Q-1,Q-1,6,24,14);T(-8,-Q+1,4,20,11);T(8,-Q+1,4,20,11);T(-Q+1,0,4,18,10);T(Q-1,0,4,18,10);
  // ช่องประตูโถง
  for(int k=1;k<=7;k++)for(int a=-2;a<=2;a++)for(int b=-13;b<=-9;b++)if(k<=7-abs(a))F.s(a,k,b,0);for(int b=-13;b<=-9;b++)for(int a=-2;a<=2;a++)F.s(a,0,b,fl);
  // บัลลังก์ในโถง
  for(int b=6;b<=10;b++)for(int a=-4;a<=4;a++)F.s(a,1,b,t);for(int b=8;b<=10;b++)for(int a=-3;a<=3;a++)F.s(a,2,b,t);F.s(0,3,9,stair("quartz",F.f(2)));F.s(0,4,10,B("gold_block"));F.s(0,3,10,B("gold_block"));F.s(0,5,10,B("gold_block"));F.s(-1,3,9,B("gold_block"));F.s(1,3,9,B("gold_block"));{int x,z;F.t(-3,10,x,z);chest(x,y+3,z,F.f(0),"minecraft:chests/end_city_treasure");F.t(3,10,x,z);chest(x,y+3,z,F.f(0),"minecraft:chests/stronghold_corridor");}
  {int x,z;F.t(6,-Q-5,x,z);S(x,y,z,w);sign(x,y+1,z,F.f(0)*4+8,nm,"");}(void)seed;
}
void bosstower(int cx,int cz,int y,const CStyle&c,int zi){
  const int R=18,FH=16,NF=7;u16 w=B(c.wall),w2=B(c.wall2),t=B(c.trim),fl=B(c.floor),wn=B(c.win);u16 cr=B(c.wall=="stone_bricks"?"cracked_stone_bricks":c.wall);
  int H=FH*NF;
  for(int z=-R-7;z<=R+7;z++)for(int x=-R-7;x<=R+7;x++){int X=cx+x,ZZ=cz+z;if(!inR(X,ZZ))continue;float d=hypotf(x,z),a=ang(x,z);
    if(d<=R+6.5f){for(int k=-14;k<=0;k++)S(X,y+k,ZZ,k==0&&d>R+5.4f?t:w);for(int k=1;k<30;k++)S(X,y+k,ZZ,0);if(d>R+5.4f&&fmodf(a/(PI/8),1.f)<.12f){for(int k=1;k<=4;k++)S(X,y+k,ZZ,w2);S(X,y+5,ZZ,L(c.light,false));}}
    float bu=fmodf(a/(PI/4)+.5f,1.f);bool but=fabsf(bu-.5f)<.10f;float rr=R+(but?0:0);
    for(int k=1;k<=H+18;k++){float sh=k>H?-1.f:(k<10?1.5f*(1-k/10.f):0);float ro=rr+sh+(k%FH==0&&k<=H?1.f:0);if(but&&k<H-4)ro+=2.4f-(k*2.4f/(H-4))*.6f;
      if(d<=ro+.3f){bool shell=d>R-2.2f+(k>H?-1:0);u16 b=0;if(shell){b=but?w2:w;if(k%FH==0)b=t;int q=k%FH;if(!but&&q>=6&&q<=11&&fabsf(bu-.0f)<.07f+0.f)b=wn;if(!but&&q>=6&&q<=11&&bu>.93f)b=wn;if(b==w&&hf3(X,k,ZZ,8)<.08f)b=cr;}
        else if(k<=H){int f=(k-1)/FH,q=(k-1)%FH+1;float tt=a/(2*PI);bool ring=d>=R-6.f; // ทางลาดวน
          if(q==FH){b=fl;if(ring&&tt>.72f&&f<NF)b=0;if(((int)d)%6==0&&b)b=t;}
          if(ring&&f<NF){int hh=(int)floorf(tt*FH*2)+1;int full=hh/2;if(q<=full&&q>full-2)b=w2;else if((hh&1)&&q==full+1)b=slab(c.wall=="packed_ice"?"prismarine_brick":c.roof,0);if(q==FH&&tt>.97f)b=fl;}
          if(!ring&&d>R-7.2f&&d<R-6.0f&&q<=2&&q>0&&fmodf(a/(PI/12),1.f)<.3f&&tt>.12f&&tt<.96f)b=B("iron_bars");}
        S(X,y+k,ZZ,b);}
      else if(k>=30&&d<=R+7)continue;}
    // ยอดหอบอส
    int T=y+H+18;if(d<=R+1.3f){S(X,T+1,ZZ,d>R-3?t:B(c.roofB));if(d>R-.5f){bool m=((int)(a*R/3))%2==0;for(int k=2;k<=(m?6:3);k++)S(X,T+k,ZZ,w);}}
    {int ch=34;for(int k=0;k<=ch;k++){float q=(R-4)*powf(1-(float)k/ch,1.3f);if(d<=q&&d>q-1.8f)S(X,T+2+k,ZZ,k%7==6?t:B(c.roofB));}if(x==0&&z==0){for(int k=0;k<4;k++)S(X,T+ch+k,ZZ,BL("gold_block"));S(X,T+ch+4,ZZ,BL("end_rod[facing=up]"));}}
    // เสาแสงในห้องบอส
    if(d>9.4f&&d<10.7f&&fmodf(a/(PI/4)+.5f,1.f)>.42f&&fmodf(a/(PI/4)+.5f,1.f)<.58f)for(int k=1;k<18;k++)S(X,y+H+k,ZZ,k%6==5?BL("sea_lantern"):post(c.pillar));
    if(d<3.4f)S(X,y+H+1,ZZ,t);if(d<1.2f)S(X,y+H+2,ZZ,BL("gold_block"));
  }
  // ประตูทางเข้า (ใต้ = +z)
  for(int z=R-8;z<=R+5;z++)for(int x=-3;x<=3;x++){for(int k=1;k<=(z<R-2?5:7);k++)if(k<=8-abs(x))S(cx+x,y+k,cz+z,0);S(cx+x,y,cz+z,B(c.floor));}
  for(int f=0;f<NF;f++){int yy=y+f*FH;for(int i=0;i<3;i++){float a=i*2*PI/3+f;int X=cx+(int)roundf(sinf(a)*7),ZZ=cz+(int)roundf(cosf(a)*7);if(f>0||i>0){spawner(X,yy+1,ZZ,i==0?c.mob:i==1?"zombie":"skeleton");S(X,yy+2,ZZ,BL("cobweb"));}}
    chest(cx+4,yy+1,cz,3,f<2?"minecraft:chests/simple_dungeon":f<5?"minecraft:chests/stronghold_crossing":"minecraft:chests/ancient_city");S(cx,yy+FH-1,cz,L(c.light,true));for(int i=0;i<4;i++)S(cx+DX[i]*5,yy+FH-1,cz+DZ[i]*5,L(c.light,true));S(cx-3,yy+1,cz-3,L(c.light,false));S(cx+3,yy+1,cz+3,L(c.light,false));}
  chest(cx-1,y+H+2,cz+2,2,"minecraft:chests/end_city_treasure");chest(cx+1,y+H+2,cz+2,2,"minecraft:chests/ancient_city");
  S(cx+5,y+1,cz+R+3,0);sign(cx+5,y+1,cz+R+4,0,string("หอบอส ")+Z[zi].th,string(Z[zi].en)+" Tower","7 ชั้น + ห้องบอส");
}
void gate(int cx,int cz,int y,int r,int tx,int ty,int tz,const char*en,const char*th,const CStyle&c){ // ซุ้มวาร์ป: เหยียบแผ่นแล้ววาร์ป
  Fr F{cx,y,cz,r};u16 q=B(c.wall2),t=B(c.trim);for(int b=-3;b<=2;b++)for(int a=-4;a<=4;a++){for(int k=0;k<4;k++)F.s(a,-k,b,k==0&&(abs(a)==4||b==2||b==-3)?t:q);for(int k=1;k<11;k++)F.s(a,k,b,0);}
  for(int a=-4;a<=4;a++)for(int k=1;k<=10;k++){float d=hypotf(a,k-5.f);if(d>3.2f&&d<=4.6f){F.s(a,k,1,((a+k)&3)==0?BL("sea_lantern"):q);F.s(a,k,2,t);}else if(d<=3.2f)F.s(a,k,1,(a*a+k)%3==0?BL("light_blue_stained_glass_pane"):BL("cyan_stained_glass_pane"));}
  for(int a=-1;a<=1;a++)for(int b=-1;b<=0;b++){int x,z;F.t(a,b,x,z);char s[200];snprintf(s,200,"tp @p[distance=..2] %d %d %d",tx+OX,ty,tz+OZ);cmdblock(x,y,z,s);S(x,y-1,z,q);S(x,y+1,z,BL("heavy_weighted_pressure_plate"));}
  {int ax,az,bx,bz,rx,rz;F.t(-1,-1,ax,az);F.t(1,0,bx,bz);F.t(0,0,rx,rz);if(ax>bx)swap(ax,bx);if(az>bz)swap(az,bz);char s[240];snprintf(s,240,"tp @a[x=%d,y=%d,z=%d,dx=%d,dy=1,dz=%d] %d %d %d",ax+OX,y+1,az+OZ,bx-ax,bz-az,tx+OX,ty,tz+OZ);repcmd(rx,y-1,rz,s);} // ตัวทำงานตลอดเวลา: วาร์ปได้แม้มีมอนยืนทับแผ่น
  for(int s=-1;s<=1;s+=2){F.s(s*4,1,-3,q);F.s(s*4,2,-3,q);F.s(s*4,3,-3,L("soul_lantern"));}
  int x,z;F.t(3,-3,x,z);S(x,y+1,z,0);sign(x,y+1,z,F.f(0)*4+8,th,en,"เหยียบแผ่นเพื่อวาร์ป");
}
void lamp(int x,int z,int y,const CStyle&c){S(x,y+1,z,B(c.trim));S(x,y+2,z,BL("polished_blackstone_wall"));S(x,y+3,z,BL("polished_blackstone_wall"));S(x,y+4,z,BL("polished_blackstone_wall"));S(x,y+5,z,B(c.wall2));for(int f=0;f<4;f++)S(x+DX[f],y+5,z+DZ[f],L(c.light,true)),S(x+DX[f],y+6,z+DZ[f],slab("smooth_stone",0));S(x,y+6,z,B(c.trim));}
void fountain(int cx,int cz,int y,const CStyle&c,int R){u16 q=B(c.wall2),t=B(c.trim),wa=BL("water[level=0]"),wf=BL("water[level=8]");for(int z=-R;z<=R;z++)for(int x=-R;x<=R;x++){float d=hypotf(x,z);if(d>R+.3f)continue;S(cx+x,y,cz+z,q);S(cx+x,y+1,cz+z,d>R-.8f?q:wa);if(d>R-.8f&&((x+z)&3)==0)S(cx+x,y+2,cz+z,L(c.light));if(d<R*.45f){S(cx+x,y+2,cz+z,q);S(cx+x,y+3,cz+z,q);S(cx+x,y+4,cz+z,d>R*.45f-1?t:wa);}if(d<1.2f)for(int k=4;k<9;k++)S(cx+x,y+k,cz+z,q);}
  for(int f=0;f<4;f++){int rr=(int)(R*.45f)+1;for(int k=2;k<=4;k++)S(cx+DX[f]*rr,y+k,cz+DZ[f]*rr,wf);S(cx+DX[f]*(rr-1),y+4,cz+DZ[f]*(rr-1),wa);}S(cx,y+9,cz,BL("sea_lantern"));S(cx,y+10,cz,t);S(cx,y+11,cz,BL("end_rod[facing=up]"));}
void well(int cx,int cz,int y){for(int z=-2;z<=2;z++)for(int x=-2;x<=2;x++){int m=max(abs(x),abs(z));for(int k=-5;k<=1;k++)S(cx+x,y+k,cz+z,m==2?(k==1?BL("cobblestone_wall"):BL("cobblestone")):k<=0?BL("water[level=0]"):0);if(m==2)S(cx+x,y,cz+z,BL("stone_bricks"));if(abs(x)==2&&abs(z)==2)for(int k=1;k<=4;k++)S(cx+x,y+k,cz+z,BL("spruce_fence"));S(cx+x,y+5,cz+z,slab("spruce",0));if(m<=1)S(cx+x,y+5,cz+z,BL("spruce_planks"));}S(cx,y+6,cz,slab("spruce",0));S(cx,y+4,cz,L("lantern",true));}
void stall(int cx,int cz,int y,int r,u32 seed){Fr F{cx,y,cz,r};const char*W[6]={"red_wool","blue_wool","yellow_wool","green_wool","purple_wool","orange_wool"};u16 w=B(W[seed%6]),v=BL("white_wool");const char*G2[6]={"melon","pumpkin","hay_block","barrel[facing=up]","composter","cartography_table"};for(int a=-2;a<=2;a++)for(int b=-1;b<=1;b++){F.s(a,4+(b==0),b,(a&1)?w:v);if(abs(a)==2&&b)for(int k=1;k<4;k++)F.s(a,k,b,BL("oak_fence"));}
  for(int a=-1;a<=1;a++){F.s(a,1,-1,B(string("barrel[facing=up]")));F.s(a,2,-1,a==0?BL("lantern[hanging=false]"):slab("oak",0));F.s(a,1,1,B(G2[(seed/7+a+1)%6]));}}
void windmill(int cx,int cz,int y,int r){Fr F{cx,y,cz,r};for(int k=-6;k<=20;k++){float R=5.6f-max(k,0)*.11f;for(int b=-7;b<=7;b++)for(int a=-7;a<=7;a++){float d=hypotf(a,b);if(d<=R){bool sh=d>R-1.1f;F.s(a,k,b,k<=0?BL("cobblestone"):sh?(k<5?BL("stone_bricks"):k%6==0?BL("stripped_spruce_log[axis=y]"):BL("white_terracotta")):(k%6==0?BL("spruce_planks"):0));}}}
  for(int k=0;k<=8;k++)for(int b=-7;b<=7;b++)for(int a=-7;a<=7;a++){float d=hypotf(a,b),R=5.f*(1-k/8.f)+.6f;if(d<=R)F.s(a,21+k,b,BL("dark_oak_planks"));}
  F.s(0,1,-5,0);F.s(0,2,-5,0);F.s(0,1,-6,0);F.s(0,2,-6,0);for(int b=-7;b<=-3;b++)F.s(0,17,b,BL("stripped_dark_oak_log[axis=y]"));
  for(int q=0;q<4;q++){float an=q*PI/2+.4f;for(int l=1;l<=13;l++)for(int s=0;s<=3;s++){float a=cosf(an)*l-sinf(an)*s,k=sinf(an)*l+cosf(an)*s;F.s((int)roundf(a),17+(int)roundf(k),-7,s==0?BL("spruce_planks"):l>2?BL("white_wool"):0);}}F.s(0,17,-8,BL("gold_block"));}
void pagoda(int cx,int cz,int y,int tiers){u16 wh=BL("white_concrete"),rd=BL("red_concrete"),dk=BL("dark_oak_planks"),rf=BL("dark_prismarine");int yy=y;
  for(int z=-20;z<=20;z++)for(int x=-20;x<=20;x++){int m=max(abs(x),abs(z));for(int k=-12;k<=2;k++)if(m<=20-max(k,0))S(cx+x,y+k,cz+z,k==2?BL("polished_andesite"):BL("stone_bricks"));}
  for(int i=0;i<6;i++)for(int x=-3;x<=3;x++)if(i<3)S(cx+x,y+i,cz+21-i,stair("stone_brick",0));yy+=2;
  for(int t=0;t<tiers;t++){int R=13-t*(tiers>5?1.5f:2);R=max(R,4);int h=t==0?8:6;for(int z=-R-6;z<=R+6;z++)for(int x=-R-6;x<=R+6;x++){int m=max(abs(x),abs(z)),n=min(abs(x),abs(z));if(m<=R)for(int k=1;k<=h;k++){u16 b=0;if(m==R){bool p=n%4==0||n==R;b=p?rd:(k>=3&&k<=h-2?((n%4==2)?BL("white_stained_glass_pane"):wh):wh);if(k==h)b=dk;}else if(k==h)b=(x==R-2&&z==R-2)?0:BL("cherry_planks");if(x==R-2&&z==R-2&&(t+1<tiers||k<h))b=B("ladder[facing=west]");if(x==R-1&&z==R-2&&m!=R)b=rd;S(cx+x,yy+k,cz+z,b);}
      // ชายคาโค้งงอน
      if(m<=R+4&&m>=R-2){int o=m-(R-2);float up=n>R-3?(n-(R-3))*.38f:0;int ky=yy+h+4-o*.75f+(o>=4?up*(o-3)*.5f:0);S(cx+x,ky,cz+z,rf);S(cx+x,ky+1,cz+z,slab("dark_prismarine",0));if(m==R+4&&n==R+4){S(cx+x,ky+2,cz+z,BL("gold_block"));S(cx+x,ky-1,cz+z,L("lantern",true));}if(m==R+4&&n==0)S(cx+x,ky-1,cz+z,L("lantern",true));}
      else if(m<R-2&&m>R-4)S(cx+x,yy+h+4,cz+z,rf);}
    if(t==0)for(int x=-2;x<=2;x++)for(int k=1;k<=4;k++)S(cx+x,yy+k,cz+R,0);S(cx,yy+h-1,cz,L("lantern",true));yy+=h+(t+1<tiers?1:0);}
  for(int k=0;k<8;k++){int R=6-k;for(int z=-R;z<=R;z++)for(int x=-R;x<=R;x++)if(R>=0)S(cx+x,yy+4+k,cz+z,rf);}for(int k=0;k<14;k++)S(cx,yy+10+k,cz,k%3==2?BL("gold_block"):BL("red_concrete"));chest(cx,y+3,cz-6,2,"minecraft:chests/jungle_temple");}
void torii(int cx,int cz,int y,int r,int w){Fr F{cx,y,cz,r};int h=w+3;u16 rd=BL("red_concrete"),bk=BL("black_concrete");for(int s=-1;s<=1;s+=2)for(int k=-5;k<=h;k++){F.s(s*w,k,0,k<2?bk:rd);if(k<3){F.s(s*w,k,1,k<2?bk:rd);F.s(s*w,k,-1,k<2?bk:rd);}}for(int a=-w-2;a<=w+2;a++){F.s(a,h-2,0,rd);}for(int a=-w-3;a<=w+3;a++){int u=abs(a)>w+1?1:0;F.s(a,h+1+u,0,rd);F.s(a,h+2+u,0,bk);F.s(a,h+2+u,1,slab("polished_blackstone",0));F.s(a,h+2+u,-1,slab("polished_blackstone",0));}F.s(0,h-1,0,BL("gold_block"));F.s(0,h,0,rd);}
void pyramid(int cx,int cz,int y,int h){u16 a=BL("smooth_sandstone"),b=BL("cut_sandstone"),g=BL("gold_block"),rs=BL("cut_red_sandstone");for(int k=-8;k<=h;k++){int R=h-max(k,0);for(int z=-R;z<=R;z++)for(int x=-R;x<=R;x++){int X=cx+x,ZZ=cz+z;if(!inR(X,ZZ))continue;int m=max(abs(x),abs(z));u16 q=0;bool sh=m>R-4||k<=0;if(sh)q=k>=h-5?g:(m==R&&k%2==0&&k>0)?a:(k%9==8?rs:b);
      bool ch=abs(x)<=11&&abs(z)<=11&&k>=1&&k<=14;if(!sh&&!ch)q=k%2?BL("sandstone"):a;if(ch){q=0;if(max(abs(x),abs(z))==11)q=(k%5==0)?rs:a;if(k==14)q=a;if(abs(x)==7&&abs(z)==7)q=BL("chiseled_sandstone");}
      bool tn=abs(x)<=2&&z>=10&&k>=1&&k<=5;if(tn)q=0;if(tn&&k==5&&z%7==0&&x==0)q=L("lantern",true);S(X,y+k,ZZ,q);}}
  for(int z=-3;z<=3;z++)for(int x=-5;x<=5;x++)S(cx+x,y+1,cz+z,rs);for(int x=-2;x<=2;x++)S(cx+x,y+2,cz,g);chest(cx,y+3,cz,2,"minecraft:chests/desert_pyramid");chest(cx-9,y+1,cz-9,1,"minecraft:chests/desert_pyramid");chest(cx+9,y+1,cz-9,3,"minecraft:chests/desert_pyramid");spawner(cx+9,y+1,cz+9,"husk");spawner(cx-9,y+1,cz+9,"husk");for(int i=0;i<4;i++)S(cx+(i&1?6:-6),y+13,cz+(i&2?6:-6),L("lantern",true));}
void coliseum(int cx,int cz,int y,const CStyle*c){u16 a=c?B(c->wall):BL("smooth_sandstone"),b=c?B(c->wall2):BL("sandstone"),t=c?B(c->trim):BL("cut_red_sandstone");for(int z=-60;z<=60;z++)for(int x=-60;x<=60;x++){int X=cx+x,ZZ=cz+z;if(!inR(X,ZZ))continue;float d=hypotf(x*.92f,z*1.05f);if(d>57)continue;float an=ang(x,z);for(int k=-10;k<=0;k++)S(X,y+k,ZZ,d<32?BL("sand"):a);bool ent=(abs(x)<=3||abs(z)<=3);
    if(d>=32){float top=d<52?4+(d-32)*.85f:26;for(int k=1;k<=(int)top;k++){u16 q=d<52?(k>=(int)top?((int)d%2?a:t):b):a;if(d>=52){float u=fmodf(an/(PI/18),1.f);int fk=(k-1)%9;bool ar=u>.25f&&u<.75f&&fk>=1&&fk<=5+(fabsf(u-.5f)<.12f?1:0);if(ar)q=d>53.2f?0:b;if(k%9==0)q=t;}if(d<54&&k<=5&&ent)q=0;if(d>=52&&k<=6&&ent)q=0;S(X,y+k,ZZ,q);}if(d>=55.5f&&((int)(an*57/2.5f))%2==0)S(X,y+27,ZZ,a);if(d>=52&&d<53&&((int)(an*40))%10==0)S(X,y+27,ZZ,BL("lantern[hanging=false]"));}
    else if(d<6)S(X,y,ZZ,t);else if(d>30.5f)S(X,y,ZZ,t);}
  for(int i=0;i<8;i++){float q=i*PI/4+.39f;int X=cx+sinf(q)*31,ZZ=cz+cosf(q)*29;for(int k=1;k<=4;k++)S(X,y+k,ZZ,a);S(X,y+5,ZZ,BL("campfire[lit=true]"));}}
static void blob(float cx,float cy,float cz,float rx,float ry,u16 a,u16 b,u16 c,u32 sd,bool vines){int x0=max((int)(cx-rx-1),RX0),x1=min((int)(cx+rx+1),RX0+RW-1),z0=max((int)(cz-rx-1),RZ0),z1=min((int)(cz+rx+1),RZ0+RD-1);for(int z=z0;z<=z1;z++)for(int x=x0;x<=x1;x++){int low=9999;for(int y=(int)(cy-ry);y<=(int)(cy+ry);y++){float d=(x-cx)*(x-cx)/(rx*rx)+(z-cz)*(z-cz)/(rx*rx)+(y-cy)*(y-cy)/(ry*ry);d+=vn3(x/5.f,y/5.f,z/5.f,sd)*.33f;if(d>1||d<.42f)continue;float q=hf3(x,y,z,sd);if(q<.06f)continue;SA(x,y,z,q<.72f?a:q<.97f?b:c);low=min(low,y);}if(vines&&low<9999&&hf(x,z,sd)<.045f){int l=2+(int)(hf(x,z,sd+1)*9);for(int k=1;k<=l;k++)SA(x,low-k,z,k==l?BL("cave_vines[berries=true,age=25]"):(k%3==0?BL("cave_vines_plant[berries=true]"):BL("cave_vines_plant[berries=false]")));}}}
void limb(float x0,float y0,float z0,float x1,float y1,float z1,float r0,float r1,u16 b,float sag){float L2=sqrtf((x1-x0)*(x1-x0)+(y1-y0)*(y1-y0)+(z1-z0)*(z1-z0));int n=(int)(L2*1.3f)+1;for(int i=0;i<=n;i++){float t=(float)i/n;float x=lerp(x0,x1,t),y=lerp(y0,y1,t)+sag*sinf(t*PI),z=lerp(z0,z1,t),r=lerp(r0,r1,t);if(x+r<RX0-1||x-r>RX0+RW||z+r<RZ0-1||z-r>RZ0+RD)continue;int R=(int)ceilf(r);for(int c=-R;c<=R;c++)for(int e=-R;e<=R;e++)for(int f=-R;f<=R;f++)if(c*c+e*e+f*f<=r*r+.3f)S((int)roundf(x)+c,(int)roundf(y)+e,(int)roundf(z)+f,b);}}
void worldtree(int cx,int cz,int y){u16 wd=BL("oak_wood[axis=y]"),dw=BL("dark_oak_wood[axis=y]"),l1=BL("azalea_leaves[persistent=true]"),l2=BL("flowering_azalea_leaves[persistent=true]"),l3=BL("shroomlight");Rng R(4242);const int H=196;
  struct Br{float x,y,z;};vector<array<float,8>> lb;vector<array<float,5>> bl;
  for(int i=0;i<17;i++){float a=i*2.399f,h=y+80+i*6.6f,len=56+R.f()*36-(i*1.5f);float sx=cx+sinf(a)*5,sz=cz+cosf(a)*5,ex=cx+sinf(a)*len,ez=cz+cosf(a)*len,ey=h+10+R.f()*18;lb.push_back({sx,h,sz,ex,ey,ez,6.4f-i*.2f,1.8f});bl.push_back({ex,ey+3,ez,25+R.f()*9,12+R.f()*4});float mx=lerp(sx,ex,.6f),mz=lerp(sz,ez,.6f);float a2=a+(R.c(.5f)?.8f:-.8f);float ex2=mx+sinf(a2)*32,ez2=mz+cosf(a2)*32;lb.push_back({mx,lerp(h,ey,.6f),mz,ex2,ey+4,ez2,2.2f,1.f});bl.push_back({ex2,ey+6,ez2,20+R.f()*7,10+R.f()*3});}
  bl.push_back({(float)cx,(float)y+H+2,(float)cz,46,22});bl.push_back({(float)cx+10,(float)y+H-16,(float)cz-8,44,16});
  u32 k=9;for(auto&b:bl)blob(b[0],b[1],b[2],b[3],b[4],l1,l2,l3,k++,true);
  for(auto&b:lb)limb(b[0],b[1],b[2],b[3],b[4],b[5],b[6],b[7],wd,3);
  for(int i=0;i<11;i++){float a=i*2*PI/11+R.f()*.3f,len=44+R.f()*30;float mx=cx+sinf(a)*len*.45f,mz=cz+cosf(a)*len*.45f,ex=cx+sinf(a+.25f)*len,ez=cz+cosf(a+.25f)*len;limb(cx+sinf(a)*9,y+30,cz+cosf(a)*9,mx,y+12,mz,7.5f,5.5f,dw,2);limb(mx,y+12,mz,ex,y-6,ez,5.5f,2.f,dw,7);}
  for(int z=-30;z<=30;z++)for(int x=-30;x<=30;x++){int X=cx+x,ZZ=cz+z;if(!inR(X,ZZ))continue;float d=hypotf(x,z),a=ang(x,z);for(int e=-12;e<=H;e++){float t=cl((float)e/H);float r=20*powf(1-t*.80f,1.15f)+3.5f+(e<18?(18-e)*.16f:0);r+=sinf(a*7+e*.05f)*1.2f+sinf(a*3-e*.03f)*1.1f;if(d>r)continue;u16 b=d>r-2.2f?((((int)(a*20+e*.2f))%5==0)?dw:wd):BL("stripped_oak_wood[axis=y]");if(e>=1&&e<=60&&d<r-3){b=0;if(e%12==0)b=BL("oak_planks");float tt=a/(2*PI);if(d>r-6.2f){int hh=(int)(tt*24)+1;int q=(e-1)%12+1;if(q==hh/2||q==hh/2-1)b=BL("oak_planks");if(q==hh/2+1&&(hh&1))b=slab("oak",0);if(e%12==0&&tt>.72f&&tt<.985f)b=0;}if(e%12==10&&x==0&&z==0)b=L("lantern",true);if(e%12==11&&x==0&&z==0)b=BL("chain[axis=y]");}
      if(d>r-3.2f&&e>4&&e<62&&e%12>=4&&e%12<=6&&fmodf(a/(PI/3),1.f)<.22f)b=BL("lime_stained_glass");S(X,y+e,ZZ,b);}}
  for(int z=11;z<=34;z++)for(int x=-3;x<=3;x++)for(int k=1;k<=7;k++)if(k<=8-abs(x))S(cx+x,y+k,cz+z,0);
  for(int f=1;f<=5;f++){int yy=y+f*12;for(int i=0;i<5;i++){float a=i*2*PI/5+f;int X=cx+sinf(a)*25,ZZ=cz+cosf(a)*25;for(int z=-4;z<=4;z++)for(int x=-4;x<=4;x++)if(x*x+z*z<=18){S(X+x,yy,ZZ+z,BL("oak_planks"));if(x*x+z*z>13)S(X+x,yy+1,ZZ+z,BL("oak_fence"));}S(X,yy+1,ZZ,L("lantern"));}}
  chest(cx,y+61,cz,2,"minecraft:chests/end_city_treasure");sign(cx+5,y+1,cz+35,0,"พฤกษาแห่งโลก","The Elder Tree","ปีนข้างในได้ 5 ชั้น");}
void island(int cx,int cy,int cz,float R,float D,int kind,u32 sd,int zn){static const int IM[NZ]={0,1,8,4,6,7,0,5,2,3,0,4,3,4,5,2,0};zn=IM[zn];int r=(int)(R*1.35f)+4;static const char*M[9][5]={{"calcite","diorite","sea_lantern","grass_block","dirt"},{"packed_ice","blue_ice","light_blue_stained_glass","snow_block","snow_block"},{"stone","calcite","amethyst_block","grass_block","dirt"},{"stone","andesite","pearlescent_froglight","grass_block","dirt"},{"mossy_cobblestone","stone","shroomlight","moss_block","rooted_dirt"},{"prismarine","dark_prismarine","sea_lantern","grass_block","dirt"},{"sandstone","red_sandstone","gold_block","red_sand","orange_terracotta"},{"deepslate[axis=y]","blackstone","crying_obsidian","podzol","coarse_dirt"},{"blackstone","basalt[axis=y]","magma_block","tuff","blackstone"}};u16 st=B(M[zn][0]),cal=B(M[zn][1]),am=B(M[zn][2]),gr=B(M[zn][3]),dt=B(M[zn][4]);bool lush=zn!=1&&zn!=6&&zn!=8;vector<array<int,3>> tr;Rng Q(sd);int nt=kind==0?(int)(R*R/90):kind==1?(int)(R*R/260):0;
  for(int z=-r;z<=r;z++)for(int x=-r;x<=r;x++){int X=cx+x,ZZ=cz+z;if(!inR(X,ZZ))continue;float a=atan2f(z,x);float rr=R*(1+.22f*ns(cosf(a)*1.6f+sd%97,sinf(a)*1.6f,sd)+.07f*ns(X/6.f,ZZ/6.f,sd));float d=hypotf(x,z);if(d>rr)continue;float t=1-d/rr;int top=cy+(kind==2?0:(int)(ns(X/19.f,ZZ/19.f,sd+2)*3*min(1.f,t*4)));if(R>=30)top=cy;float dep=D*powf(t,.72f)*(1+.35f*ns(X/9.f,ZZ/9.f,sd+3))+2;dep+=max(0.f,vn3(X/4.f,0,ZZ/4.f,sd+4))*D*.22f*t;for(int k=0;k<=(int)dep;k++){u16 b=k==0?gr:k<4?dt:(hf3(X,k,ZZ,sd)<.12f?cal:st);if(k>dep-3&&k>4&&hf(X,ZZ,sd+5)<(zn==2?.35f:.045f))b=am;S(X,top-k,ZZ,b);}if(hf(X,ZZ,sd+6)<(zn==2?.05f:.09f)){int l=4+hf(X,ZZ,sd+7)*7;for(int k=1;k<l;k++)S(X,top-(int)dep-k,ZZ,zn==2||k==l-1&&hf(X,ZZ,sd+9)<.25f?am:cal);}if(kind<2&&t>.05f&&lush){float q=hf(X,ZZ,sd+8);if(q<.22f)S(X,top+1,ZZ,q<.16f?BL("grass"):q<.19f?BL("allium"):BL("azure_bluet"));}}
  auto topY=[&](int X,int ZZ){int x=X-cx,z=ZZ-cz;float a=atan2f(z,x);float rr=R*(1+.22f*ns(cosf(a)*1.6f+sd%97,sinf(a)*1.6f,sd)+.07f*ns(X/6.f,ZZ/6.f,sd));float t=1-hypotf(x,z)/rr;if(R>=30)return cy;return cy+(int)(ns(X/19.f,ZZ/19.f,sd+2)*3*min(1.f,max(t,0.f)*4));};
  for(int i=0;i<nt;i++){float a=Q.f()*2*PI,q=sqrtf(Q.f())*R*.68f;int X=cx+cosf(a)*q,ZZ=cz+sinf(a)*q;{static const int K[9][3]={{T_CHERRY,T_OAK,T_BIRCH},{T_SPRUCE,T_ICE,T_SPRUCE},{T_CHERRY,T_CRYSTAL,T_BIRCH},{T_CHERRY,T_CHERRY,T_BUSH},{T_JUNGLE,T_MUSHR,T_OAK},{T_PALM,T_OAK,T_BUSH},{T_DEAD,T_BOULDER,T_PALM},{T_DARK,T_MUSHB,T_DEAD},{T_BASALT,T_DEAD,T_BASALT}};int kk=K[zn][Q.i(0,2)];tree(kk,X,topY(X,ZZ)+(kk==T_CRYSTAL||kk==T_ICE||kk==T_BASALT||kk==T_BOULDER?0:1),ZZ,Q.nx());}}
  u16 wa0=zn==8?BL("lava[level=0]"):BL("water[level=0]"),wa8=zn==8?BL("lava[level=8]"):BL("water[level=8]");if(zn!=1)for(int nf=0;nf<(R>70?5:R>=30?2:1);nf++){float a=Q.f()*2*PI;int wd=max(1,(int)(R/22));for(int w5=-wd;w5<=wd;w5++)for(int i=(int)(R*(R>=30?.82f:.4f));i<=R*1.35f+3;i++){int X=cx+roundf(cosf(a)*i-sinf(a)*w5),ZZ=cz+roundf(sinf(a)*i+cosf(a)*w5);int ty=topY(X,ZZ);if(G(X,ty,ZZ))S(X,ty,ZZ,wa0),S(X,ty-1,ZZ,st),S(X,ty+1,ZZ,0);else if(inR(X,ZZ)){for(int k=ty-0;k>HM(X,ZZ)&&k>50;k--)SA(X,k,ZZ,wa8);break;}}}
}
void bridgeRope(int x0,int y0,int z0,int x1,int y1,int z1){float L2=hypotf(x1-x0,z1-z0);if(L2<2)return;float px=-(z1-z0)/L2,pz=(x1-x0)/L2;int n=(int)(L2*2);for(int i=0;i<=n;i++){float t=(float)i/n;float x=lerp(x0,x1,t),z=lerp(z0,z1,t),y=lerp(y0,y1,t)-sinf(t*PI)*L2*.05f;int yi=(int)floorf(y*2);bool hf2=yi&1;for(float s=-2;s<=2;s+=.5f){int X=roundf(x+px*s),ZZ=roundf(z+pz*s);S(X,yi/2,ZZ,hf2?BL("smooth_quartz"):slab("smooth_quartz",0));if(fabsf(s)>=2){S(X,yi/2+1,ZZ,BL("diorite_wall"));if(((int)(t*L2))%9==0)S(X,yi/2+2,ZZ,BL("soul_lantern[hanging=false]"));}}}}
void lighthouse(int cx,int cz,int y){for(int k=-14;k<=44;k++){float R=7.2f-max(k,0)*.075f;for(int z=-9;z<=9;z++)for(int x=-9;x<=9;x++){float d=hypotf(x,z);if(d>R)continue;bool sh=d>R-1.3f||k<=0;u16 b=0;if(sh)b=k<=0?BL("stone_bricks"):(((k/6)&1)?BL("red_concrete"):BL("white_concrete"));else if(k%11==0)b=BL("birch_planks");if(x==0&&z==-3&&k>0)b=B("ladder[facing=south]");if(x==0&&z==-4&&k>0&&!sh)b=BL("white_concrete");if(sh&&k%11==5&&(x==0||z==0)&&k>3)b=BL("glass_pane");S(cx+x,y+k,cz+z,b);}}
  for(int k=1;k<=4;k++)for(int x=-1;x<=1;x++)for(int z=5;z<9;z++)S(cx+x,y+k,cz+z,0);for(int z=-6;z<=6;z++)for(int x=-6;x<=6;x++){float d=hypotf(x,z);if(d<=6.2f){S(cx+x,y+45,cz+z,BL("dark_prismarine"));if(d>5.2f)S(cx+x,y+46,cz+z,BL("birch_fence"));if(d<=3.4f)for(int k=46;k<=50;k++)S(cx+x,y+k,cz+z,d>2.4f?BL("yellow_stained_glass"):BL("sea_lantern"));for(int k=0;k<6;k++)if(d<=4.6f-k*.85f)S(cx+x,y+51+k,cz+z,BL("red_concrete"));}}}
void ship(int cx,int cz,int y,int r,u32 sd){Fr F{cx,y,cz,r};u16 h=BL("dark_oak_planks"),h2b=BL("spruce_planks"),dk=BL("oak_planks");const char*W[3]={"white_wool","light_blue_wool","red_wool"};u16 sl=B(W[sd%3]);for(int b=-20;b<=20;b++){float t=b/20.f;float w=6.4f*sqrtf(max(0.f,1-powf(fabsf(t),b<0?2.2f:4.f)));for(int k=-4;k<=4+(b>12?3:b<-15?2:0);k++){float ww=w*(k<0?cl(.45f+(k+4)*.18f):1);for(int a=-7;a<=7;a++){if(fabsf(a)>ww+.2f)continue;bool sh=fabsf(a)>ww-1.f||k==-4||abs(b)>=19;u16 q=sh?(k==3?h2b:h):0;if(k==2&&!sh)q=dk;if(k<2&&!sh)q=0;if(b>12&&k==5&&!sh)q=dk;F.s(a,k,b,q);}}}
  for(int m=0;m<2;m++){int b=m?7:-7;int H=m?24:28;for(int k=2;k<=H;k++)F.s(0,k,b,BL("stripped_spruce_log[axis=y]"));for(int s=0;s<2;s++){int k0=7+s*10,ht=8-s*2;for(int a=-8+s*2;a<=8-s*2;a++)for(int k=0;k<ht;k++){int bul=(int)(2.4f*sinf((float)k/ht*PI)*(1-a*a/90.f));F.s(a,k0+k,b-1-bul,sl);}for(int a=-9+s*2;a<=9-s*2;a++)F.s(a,k0+ht,b,logb("stripped_spruce_log",F.ax(false)));}F.s(0,H+1,b,BL("lantern[hanging=false]"));}
  for(int i=0;i<7;i++)F.s(0,5+i/2,-20-i,BL("spruce_planks"));F.s(4,5,16,L("lantern"));F.s(-4,5,16,L("lantern"));{int x,z;F.t(0,15,x,z);chest(x,y+6,z,F.f(0),"minecraft:chests/shipwreck_treasure");}}
void ruins(int cx,int cz,u32 sd,const CStyle&c){Rng R(sd);u16 w=B(c.wall),t=B(c.trim);int n=R.i(5,9),rr=R.i(6,11);int y=GY(cx,cz);for(int z=-rr;z<=rr;z++)for(int x=-rr;x<=rr;x++)if(x*x+z*z<=rr*rr&&hf(cx+x,cz+z,sd)<.55f){int g=GY(cx+x,cz+z);S(cx+x,g,cz+z,hf(cx+x,cz+z,3)<.5f?w:BL("mossy_cobblestone"));}
  for(int i=0;i<n;i++){float a=i*2*PI/n;int x=cx+cosf(a)*rr,z=cz+sinf(a)*rr,h=R.i(2,9),g=GY(x,z);for(int k=0;k<=h;k++)S(x,g+k,z,k==h&&h>6?t:post(c.pillar));if(h>6){S(x+1,g+h,z,w);S(x-1,g+h,z,w);}}for(int k=0;k<3;k++)S(cx,y+k,cz,t);S(cx,y+3,cz,L(c.light));chest(cx+1,y+1,cz,1,"minecraft:chests/simple_dungeon");if(R.c(.5f))spawner(cx-2,y+1,cz,c.mob);}
int treeR(int k){switch(k){case T_GIANT:return 13;case T_JUNGLE:return 9;case T_CHERRY:return 8;case T_DARK:return 7;case T_MUSHR:case T_MUSHB:return 6;case T_BASALT:case T_BOULDER:return 6;default:return 6;}}
void tree(int kd,int x,int y,int z,u32 sd){Rng R(sd);int r=treeR(kd)+1;if(x+r<RX0||x-r>=RX0+RW||z+r<RZ0||z-r>=RZ0+RD)return;
  auto ball=[&](float cx,float cy,float cz,float rx,float ry,u16 a,float hole=.12f){for(int j=-(int)ry-1;j<=(int)ry+1;j++)for(int b=-(int)rx-1;b<=(int)rx+1;b++)for(int e=-(int)rx-1;e<=(int)rx+1;e++){float d=(e*e+b*b)/(rx*rx)+j*j/(ry*ry);if(d>1.05f)continue;if(d>.62f&&hf3(x+e,(int)cy+j,z+b,sd)<hole*3.f*(d-.55f)*2)continue;SA((int)roundf(cx)+e,(int)roundf(cy)+j,(int)roundf(cz)+b,a);}};
  auto trunk=[&](int h,u16 l){for(int k=0;k<=h;k++)S(x,y+k,z,l);};
  switch(kd){
  case T_OAK:{u16 l=BL("oak_log[axis=y]"),v=BL("oak_leaves[persistent=true]");int h=R.i(5,8);float rr=2.6f+R.f()*1.3f;ball(x,y+h,z,rr,rr*.8f,v);ball(x+R.i(-2,2),y+h-1,z+R.i(-2,2),rr*.75f,rr*.6f,v);trunk(h,l);break;}
  case T_BIRCH:{u16 l=BL("birch_log[axis=y]"),v=BL("birch_leaves[persistent=true]");int h=R.i(7,11);ball(x,y+h-1,z,2.4f,3.4f,v);trunk(h,l);break;}
  case T_SPRUCE:case T_PINE:{u16 l=BL("spruce_log[axis=y]"),v=BL("spruce_leaves[persistent=true]");int h=R.i(10,19);float br=2.6f+h*.12f;for(int k=3;k<=h+1;k++){float t=1-(float)(k-3)/(h-2);float q=br*t*(k%3==0?1.f:k%3==1?.72f:.45f)+.4f;for(int b=-5;b<=5;b++)for(int a=-5;a<=5;a++)if(a*a+b*b<=q*q+.2f){SA(x+a,y+k,z+b,v);if(kd==T_SPRUCE&&k%3==0&&hf3(x+a,k,z+b,sd)<.7f)SA(x+a,y+k+1,z+b,BL("snow[layers=1]"));}}trunk(h,l);S(x,y+h+2,z,v);break;}
  case T_CHERRY:{u16 l=BL("cherry_log[axis=y]"),v=BL("cherry_leaves[persistent=true]");int h=R.i(5,8);int n=R.i(2,3);trunk(h-1,l);for(int i=0;i<n;i++){float a=i*2*PI/n+R.f();float q=2.5f+R.f()*1.5f;for(int s=0;s<=5;s++){float t=s/5.f;S((int)roundf(x+cosf(a)*q*t),y+h-2+(int)roundf(t*3),(int)roundf(z+sinf(a)*q*t),l);}ball(x+cosf(a)*q,y+h+2,z+sinf(a)*q,3.6f,2.1f,v,.1f);}ball(x,y+h+3,z,3.6f,2.2f,v,.1f);for(int i=0;i<14;i++){int a=R.i(-5,5),b=R.i(-5,5);if(!inR(x+a,z+b)||!inW(x+a,z+b))continue;int g=GY(x+a,z+b);if(abs(g-y)<4&&G(x+a,g+1,z+b)==0&&BT[G(x+a,g,z+b)].name=="minecraft:grass_block")S(x+a,g+1,z+b,BL("pink_petals[flower_amount=4]"));}break;}
  case T_DARK:{u16 l=BL("dark_oak_log[axis=y]"),v=BL("dark_oak_leaves[persistent=true]");int h=R.i(6,9);ball(x+.5f,y+h,z+.5f,5.2f,2.4f,v,.07f);ball(x,y+h+2,z,3.4f,1.8f,v);for(int k=-1;k<=h;k++)for(int q=0;q<4;q++)S(x+(q&1),y+k,z+(q>>1),l);break;}
  case T_PALM:{u16 l=BL("jungle_log[axis=y]"),v=BL("jungle_leaves[persistent=true]");int h=R.i(6,10);float dx=(R.f()-.5f)*4,dz=(R.f()-.5f)*4;int X=x,Zz=z;for(int k=0;k<=h;k++){float t=(float)k/h;X=x+(int)roundf(dx*t*t);Zz=z+(int)roundf(dz*t*t);S(X,y+k,Zz,l);}for(int i=0;i<8;i++){float a=i*PI/4;for(int s=1;s<=5;s++)SA((int)roundf(X+cosf(a)*s),y+h+1-(s>3?s-3:0),(int)roundf(Zz+sinf(a)*s),v);}SA(X,y+h+1,Zz,v);break;}
  case T_JUNGLE:{u16 l=BL("jungle_log[axis=y]"),v=BL("jungle_leaves[persistent=true]");int h=R.i(14,22);for(int i=0;i<3;i++){float a=R.f()*6.3f;ball(x+cosf(a)*3,y+h-2-i*3,z+sinf(a)*3,3.4f,2.f,v);}ball(x,y+h+1,z,5.f,2.6f,v);for(int k=-1;k<=h;k++)for(int q=0;q<4;q++)S(x+(q&1),y+k,z+(q>>1),l);break;}
  case T_GIANT:{u16 l=BL("oak_wood[axis=y]"),v=BL("azalea_leaves[persistent=true]"),v2=BL("oak_leaves[persistent=true]");int h=R.i(22,34);for(int i=0;i<4;i++){float a=i*1.57f+R.f();ball(x+cosf(a)*5,y+h-1-i*2,z+sinf(a)*5,5.5f,3.4f,i&1?v:v2);}ball(x,y+h+3,z,7,4.4f,v2);for(int k=-2;k<=h;k++){float q=2.6f-k*.04f+(k<4?(4-k)*.4f:0);for(int b=-4;b<=4;b++)for(int a=-4;a<=4;a++)if(a*a+b*b<=q*q)S(x+a,y+k,z+b,l);}break;}
  case T_DEAD:{u16 l=BL("dark_oak_log[axis=y]");int h=R.i(5,10);trunk(h,l);for(int i=0;i<4;i++){int k=R.i(3,h),f=R.i(0,3),n=R.i(1,3);for(int s=1;s<=n;s++)S(x+DX[f]*s,y+k+(s>1),z+DZ[f]*s,B(f&1?"dark_oak_log[axis=x]":"dark_oak_log[axis=z]"));}break;}
  case T_MUSHR:case T_MUSHB:{u16 c=kd==T_MUSHR?BL("red_mushroom_block"):BL("brown_mushroom_block"),s=BL("mushroom_stem");int h=R.i(6,12);float q=kd==T_MUSHR?4.2f:5.2f;for(int k=0;k<=3;k++)for(int b=-6;b<=6;b++)for(int a=-6;a<=6;a++){float d=hypotf(a,b),rr=kd==T_MUSHR?q*sqrtf(1-k*k/16.f):(k==0?q:0);if(d<=rr&&(k==0?d>rr-1.6f||kd==T_MUSHB:d>rr-1.7f||k==3))SA(x+a,y+h+k-(kd==T_MUSHR?1:0),z+b,hf3(a,k,b,sd)<.14f&&kd==T_MUSHR?BL("white_concrete"):c);}for(int k=0;k<=h+(kd==T_MUSHR?1:-1);k++)S(x,y+k,z,s);S(x+1,y+h-2,z,BL("shroomlight"));break;}
  case T_CRYSTAL:case T_ICE:{const char*M[4]={"amethyst_block","purple_stained_glass","magenta_stained_glass","pearlescent_froglight"};const char*I[4]={"packed_ice","blue_ice","light_blue_stained_glass","ice"};int n=R.i(2,5);for(int i=0;i<n;i++){float a=R.f()*6.3f,t=i==0?.1f:.35f+R.f()*.3f;int h=i==0?R.i(8,17):R.i(4,9);u16 m=B(kd==T_CRYSTAL?M[R.i(0,3)==3?3:R.i(0,2)]:I[R.i(0,2)]);for(int k=-2;k<=h;k++){float q=(i==0?1.9f:1.2f)*(1-(float)k/h)+.35f;for(int b=-2;b<=2;b++)for(int e=-2;e<=2;e++)if(e*e+b*b<=q*q)S((int)roundf(x+cosf(a)*k*t)+e,y+k,(int)roundf(z+sinf(a)*k*t)+b,m);}}break;}
  case T_CACTUS:{int h=R.i(2,4);for(int k=1;k<=h;k++)S(x,y+k,z,BL("cactus"));break;}
  case T_BUSH:{u16 v=R.c(.5f)?BL("oak_leaves[persistent=true]"):BL("azalea_leaves[persistent=true]");ball(x,y+1,z,1.7f,1.2f,v);break;}
  case T_BOULDER:{const char*M[4]={"stone","andesite","mossy_cobblestone","cobblestone"};float q=1.5f+R.f()*2.5f;for(int j=-4;j<=4;j++)for(int b=-5;b<=5;b++)for(int a=-5;a<=5;a++){float d=sqrtf(a*a+b*b+j*j*1.7f)+vn3((x+a)/2.f,(y+j)/2.f,(z+b)/2.f,sd)*.9f;if(d<q)S(x+a,y+j,z+b,B(M[h3(x+a,y+j,z+b,sd)%4]));}break;}
  case T_BASALT:{int n=R.i(4,9);for(int i=0;i<n;i++){int a=R.i(-3,3),b=R.i(-3,3),h=R.i(3,15-2*(abs(a)+abs(b))>3?15-2*(abs(a)+abs(b)):4);for(int k=-3;k<=h;k++)S(x+a,y+k,z+b,k==h&&R.c(.25f)?BL("magma_block"):BL("basalt[axis=y]"));}break;}
  }}

void giantsword(int cx,int cz,int y,int h,float tl,float dir,int col){ // ดาบยักษ์ปักพื้น
  static const char*E[4][3]={{"light_blue_stained_glass","sea_lantern","iron_block"},{"purple_stained_glass","pearlescent_froglight","polished_blackstone"},{"orange_stained_glass","shroomlight","polished_deepslate"},{"cyan_stained_glass","sea_lantern","smooth_quartz"}};u16 eg=B(E[col][0]),co=B(E[col][1]),bl=B(E[col][2]),go=BL("gold_block"),gp=BL("dark_oak_wood[axis=y]");
  float ax=sinf(dir),az=cosf(dir);int bh=(int)(h*.72f);float bw=h*.062f+1.5f;
  auto P=[&](float s,float k,float t,u16 q){float X=cx+ax*s+(k*tl)*az+az*t,Z2=cz+az*s-(k*tl)*ax-ax*t;S((int)roundf(X),(int)roundf(y+k),(int)roundf(Z2),q);};
  for(float k=-14;k<=h+8;k+=.5f){if(k<=bh){float w=bw*(k<8?cl(.35f+(k+14)*.03f):1.f);for(float s=-w;s<=w;s+=.5f){float e=fabsf(s)/w;float th=(1-e)*2.2f+.4f;for(float t=-th;t<=th;t+=.5f)P(s,k,t,e>.78f?eg:e<.16f?co:bl);}}
    else if(k<=bh+4){float w=bw*3.4f;for(float s=-w;s<=w;s+=.5f){float up=powf(fabsf(s)/w,2)*5;for(float t=-1.6f;t<=1.6f;t+=.5f)P(s,k+up,t,fabsf(s)<2?co:go);}}
    else if(k<=h){for(float s=-1.6f;s<=1.6f;s+=.5f)for(float t=-1.6f;t<=1.6f;t+=.5f)if(s*s+t*t<3)P(s,k,t,((int)k%5)==0?go:gp);}
    else{float q=4-fabsf(k-h-4);for(float s=-q;s<=q;s+=.5f)for(float t=-q;t<=q;t+=.5f)if(s*s+t*t<=q*q)P(s,k,t,q>2.6f&&fabsf(s)<1.5f?co:go);}}
  for(int z=-9;z<=9;z++)for(int x=-9;x<=9;x++){float d=hypotf(x,z)+ns((cx+x)/3.f,(cz+z)/3.f,3)*2;if(d<8.5f&&inR(cx+x,cz+z)){int g=GY(cx+x,cz+z);for(int k=0;k<(int)((8.5f-d)*.6f);k++)SA(cx+x,g+1+k,cz+z,hf3(x,k,z,4)<.5f?BL("cobblestone"):BL("stone"));}}}
void chainlink(float x0,float y0,float z0,float x1,float y1,float z1){ // โซ่ยักษ์
  float L2=sqrtf((x1-x0)*(x1-x0)+(y1-y0)*(y1-y0)+(z1-z0)*(z1-z0));float dx=(x1-x0)/L2,dy=(y1-y0)/L2,dz=(z1-z0)/L2;float hx=-dz,hz=dx,hl=hypotf(hx,hz)+1e-5f;hx/=hl;hz/=hl;float vx=dy*hz,vy=dz*hx-dx*hz,vz=-dy*hx;u16 a=BL("polished_deepslate"),b=BL("gold_block");int n=(int)(L2/13);
  for(int i=0;i<=n;i++){float c=i*13.f;float mx=x0+dx*c,my=y0+dy*c,mz=z0+dz*c;if(mx<RX0-14||mx>RX0+RW+14||mz<RZ0-14||mz>RZ0+RD+14)continue;bool o=i&1;for(int q=0;q<90;q++){float an=q*2*PI/90;float u=cosf(an)*9.5f,w=sinf(an)*5.5f;float X=mx+dx*u+(o?hx:vx)*w,Y=my+dy*u+(o?0:vy)*w,Z2=mz+dz*u+(o?hz:vz)*w;for(int e=-1;e<=1;e++)for(int f=-1;f<=1;f++)for(int g=-1;g<=1;g++)if(abs(e)+abs(f)+abs(g)<=2)S((int)roundf(X)+e,(int)roundf(Y)+f,(int)roundf(Z2)+g,i%4==0?b:a);}}
  for(int z=-10;z<=10;z++)for(int x=-10;x<=10;x++)for(int k=-8;k<=7;k++)if(max(abs(x),abs(z))<=10-max(k,0)/2)S((int)x1+x,(int)y1+k,(int)z1+z,k==7||max(abs(x),abs(z))==10?a:BL("stone_bricks"));}
void dragonbones(int cx,int cz,int y,float dir){u16 bo=BL("bone_block[axis=y]"),dk=BL("smooth_quartz");float ax=sinf(dir),az=cosf(dir);auto W=[&](float s,float t,float&X,float&Z2){X=cx+ax*s+az*t;Z2=cz+az*s-ax*t;};float px=0,pz=0,py=0;
  for(int i=0;i<=34;i++){float s=-100+i*6.f,t=sinf(i*.28f)*16,h=y+3+26*expf(-powf((i-18)/8.5f,2))+(i>27?(i-27)*4.f:0);float X,Z2;W(s,t,X,Z2);float r=1.2f+2.4f*expf(-powf((i-19)/9.f,2));if(i)limb(px,py,pz,X,h,Z2,r,r,bo);limb(X,h,Z2,X,h+4+r,Z2,1.2f,.6f,bo);
    if(i>=10&&i<=26){float w=8+17*expf(-powf((i-18)/6.f,2));for(int sd=-1;sd<=1;sd+=2){float qx=X,qy=h,qz=Z2;for(int k=1;k<=7;k++){float a=k/7.f*2.5f;float o=sinf(a)*w*sd,v=h-(1-cosf(a))*(h-y+3)*.56f;float nx=X+az*o,nz=Z2-ax*o;limb(qx,qy,qz,nx,v,nz,1.5f,1.2f,bo);qx=nx;qy=v;qz=nz;}}}px=X;py=h;pz=Z2;}
  for(int sd=-1;sd<=1;sd+=2)for(int f=0;f<4;f++){float X,Z2,ex,ez,mx,mz;W(12,0,X,Z2);W(12+f*-14,sd*44.f,mx,mz);W(-4-f*24.f,sd*(92.f-f*12),ex,ez);limb(X,y+26,Z2,mx,y+44-f*4,mz,2.2f,1.7f,bo,4);limb(mx,y+44-f*4,mz,ex,y+2,ez,1.7f,.9f,bo,8);}
  for(int e=-9;e<=9;e++)for(int f=-7;f<=7;f++)for(int g=-14;g<=14;g++){float w=9-max(0,g)*.36f,hh=7-max(0,g)*.27f;float d=(e*e)/(w*w)+(f*f)/(hh*hh)+(g*g)/(15.f*15);if(d>1||d<.55f)continue;if(f<-1&&f>-4&&g>-2)continue;if(abs(e)>=4&&abs(e)<=7&&f>=0&&f<=3&&g>=-3&&g<=2)continue;float X=px+ax*(g+10)+az*e,Z2=pz+az*(g+10)-ax*e;S((int)roundf(X),(int)(py+f),(int)roundf(Z2),dk);}
  for(int sd=-1;sd<=1;sd+=2)limb(px+az*5*sd,py+5,pz-ax*5*sd,px-ax*20+az*13*sd,py+19,pz-az*20-ax*13*sd,2,.6f,dk,3);}
void skytemple(int cx,int cz,int y,int R,const CStyle&c){u16 q=B(c.wall2),t=B(c.trim);for(int z=-R;z<=R;z++)for(int x=-R;x<=R;x++){float d=hypotf(x,z);if(d<=R){S(cx+x,y,cz+z,d>R-1?t:q);if(d<=R-3)S(cx+x,y+1,cz+z,d>R-4?q:((x+z)&1)?q:B(c.floor));if(d>R-6.6f&&d<=R-3){S(cx+x,y+18,cz+z,t);S(cx+x,y+19,cz+z,q);}}}int n=12;for(int i=0;i<n;i++){float a=i*2*PI/n;int x=cx+roundf(sinf(a)*(R-5)),z=cz+roundf(cosf(a)*(R-5));for(int k=2;k<18;k++)for(int e=0;e<2;e++)for(int f=0;f<2;f++)S(x+e,y+k,z+f,k==2||k==17?t:q);S(x,y+20,z,BL("lantern[hanging=false]"));}
  for(int k=0;k<22;k++){float r=k<5?k*.7f+.6f:3.8f-(k-5)*.22f;for(int e=-4;e<=4;e++)for(int f=-4;f<=4;f++)if(e*e+f*f<=r*r)S(cx+e,y+4+k,cz+f,k%5==2?BL("sea_lantern"):BL("light_blue_stained_glass"));}chest(cx,y+2,cz+3,2,"minecraft:chests/stronghold_library");}
