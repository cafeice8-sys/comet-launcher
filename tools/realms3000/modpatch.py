import re
b=open('build.cpp',encoding='utf8').read();m=open('main.cpp',encoding='utf8').read();g=open('grand.cpp',encoding='utf8').read()
def r(s,a,c,n=1):
    assert a in s,a[:100];return s.replace(a,c,n) if n else s.replace(a,c)
# --- B(): รองรับชื่อมอด + ตารางแทนบล็อก
m=r(m,'static u32 colorOf(const string&n){','''static unordered_map<string,u32> MC;static void loadMC(){if(MC.size())return;MC["-"]=0;FILE*f=fopen("modcol.txt","r");if(!f)return;char s[200];unsigned c;while(fscanf(f,"%199s %x",s,&c)==2)MC[s]=c;fclose(f);}
static const unordered_map<string,string>& alias(){static const unordered_map<string,string> A={
 {"polished_diorite","bf_blockpack:diorite_tiles"},{"quartz_bricks","bf_blockpack:quartz_small_bricks"},{"smooth_quartz","bf_blockpack:quartz_large_bricks"},{"lapis_block","bf_blockpack:lapis_lazuli_bricks"},{"gold_block","dawnoftimebuilder:gold_plated_smooth_block"},
 {"prismarine_bricks","bf_blockpack:prismarine_small_bricks"},{"dark_prismarine","bf_blockpack:dark_prismarine_tiles"},{"polished_andesite","bf_blockpack:andesite_tiles"},{"polished_deepslate","bf_blockpack:deepslate_small_layered_bricks"},{"deepslate_bricks","bf_blockpack:deepslate_small_bricks"},
 {"purpur_block","bf_blockpack:purpur_small_bricks"},{"purple_concrete","bf_blockpack:purple_concrete_shingles"},{"blue_concrete","bf_blockpack:blue_concrete_shingles"},{"white_concrete","dawnoftimebuilder:plastered_stone"},{"red_concrete","dawnoftimebuilder:red_painted_stone"},
 {"smooth_sandstone","dawnoftimebuilder:sandstone_bricks"},{"cut_sandstone","bf_blockpack:sandstone_layered_bricks"},{"stone_bricks","dawnoftimebuilder:stone_bricks_masonry"},{"polished_blackstone_bricks","bf_blockpack:blackstone_small_bricks"},{"red_nether_bricks","bf_blockpack:red_nether_brick_tiles"},{"bricks","dawnoftimebuilder:flat_roof_tiles"}};return A;}
static u32 colorOf(const string&n){loadMC();{auto it=MC.find(n);if(it!=MC.end())return it->second;}''')
m=r(m,'u16 B(const string&s0){auto it=BM.find(s0);if(it!=BM.end())return it->second;','u16 B(const string&s0){auto it=BM.find(s0);if(it!=BM.end())return it->second;{auto a=alias().find(s0);if(a!=alias().end()){u16 v=B(a->second);BM[s0]=v;return v;}}if(s0[0]==\'!\'){u16 v;{BState t;string q=s0.substr(1);t.name="minecraft:"+q;t.col=colorOf(q);t.solid=true;t.post=false;v=BT.size();BT.push_back(t);}BM[s0]=v;return v;}')
m=r(m,'b.name="minecraft:"+s;','b.name=s.find(\':\')==string::npos?"minecraft:"+s:s;')
m=r(m,'||s=="ladder"||s=="wheat");','||s=="ladder"||s=="wheat"||s.find("planter")!=string::npos||s.find("_chair")!=string::npos||s.find("hanging_leaves")!=string::npos||s.find("persian_carpet")!=string::npos);')
g=r(g,'S(x+a,y-1,z+b,BL("gold_block"));S(x,y,z,BL("beacon"))','S(x+a,y-1,z+b,BL("!gold_block"));S(x,y,z,BL("beacon"))')
# --- สไตล์บ้าน/ปราสาท
D='dawnoftimebuilder:';W='bf_blockpack:'
i=b.index('Style ST[NZ]={');j=b.index('CStyle CS[NZ]={');k=b.index('static string stn(')
st=b[i:j];cs=b[j:k]
def row(t,n):
    L=[l for l in t.split('\n') if l.startswith(' {')];return L[n]
def setrow(t,n,new):return t.replace(row(t,n),new,1)
def ed(t,n,d):
    l=row(t,n);parts=re.findall(r'"[^"]*"|true|false',l)
    for q,v in d.items():parts[q]='"'+v+'"'
    end='},' if l.rstrip().endswith('},') else '}};';return t.replace(l,' {'+','.join(parts)+end,1)
# ST: found wall wall2 log plank roof roofB win fence door floor light
st=ed(st,0,{1:D+'plastered_stone',2:D+'wattle_and_daub',3:D+'waxed_oak_log_stripped',4:D+'waxed_oak_planks',5:D+'flat_roof_tiles',6:D+'flat_roof_tiles',10:D+'waxed_oak_planks'})
st=ed(st,1,{1:D+'spruce_boards',2:D+'white_wattle_and_daub',3:D+'weathered_oak_log_stripped',5:D+'roofing_slates',6:D+'roofing_slates',10:D+'spruce_boards'})
st=ed(st,2,{1:W+'deepslate_small_bricks',2:W+'heated_blackstone_small_bricks',5:D+'smooth_black_terracotta',6:D+'smooth_black_terracotta'})
st=ed(st,3,{1:D+'stone_bricks_masonry',2:D+'wattle_and_daub',3:D+'waxed_oak_log_stripped',4:D+'waxed_oak_planks',5:D+'green_roof_tiles',6:D+'green_roof_tiles',10:D+'waxed_oak_planks'})
st=ed(st,4,{1:D+'sandstone_bricks',2:D+'sandstone_bricks_turquoise_pattern',6:D+'sandstone_bricks'})
st=ed(st,5,{1:W+'deepslate_small_bricks',2:W+'deepslate_large_layered_bricks',3:D+'charred_spruce_log_stripped',4:D+'charred_spruce_planks',5:D+'roofing_slates',6:D+'roofing_slates',10:D+'charred_spruce_boards'})
st=ed(st,6,{1:D+'marble',2:D+'plastered_stone',5:D+'copper_roof_tiles',6:D+'copper_roof_tiles',10:D+'spruce_boards'})
st=ed(st,7,{1:D+'white_painted_stone',2:D+'white_painted_stone',3:D+'blue_painted_stone',5:D+'blue_painted_stone',6:D+'blue_painted_stone'})
st=ed(st,8,{1:D+'charred_spruce_planks',2:W+'blackstone_small_layered_bricks',3:D+'charred_spruce_log_stripped'})
st=ed(st,9,{1:W+'japanese_wall',2:D+'plastered_stone',3:D+'charred_spruce_log_stripped',4:D+'charred_spruce_planks',5:D+'gray_roof_tiles',6:D+'gray_roof_tiles',10:D+'spruce_boards',11:D+'red_paper_lantern'})
st=ed(st,10,{1:D+'slate_bricks',2:D+'white_wattle_and_daub',3:D+'weathered_oak_log_stripped',4:D+'weathered_oak_planks',5:D+'flat_roof_tiles',6:D+'flat_roof_tiles',10:D+'weathered_oak_planks'})
st=ed(st,11,{0:D+'puuc_cobbled_limestone',1:D+'puuc_limestone',2:D+'rammed_dirt',5:D+'thatch_wheat',6:D+'thatch_wheat'})
st=ed(st,16,{1:D+'limestone_bricks',2:D+'white_wattle_and_daub',3:D+'weathered_oak_log_stripped',4:D+'weathered_oak_planks',5:D+'gray_roof_tiles',6:D+'gray_roof_tiles',10:D+'weathered_oak_planks'})
# CS: wall wall2 trim roof roofB win floor carpet light pillar mob
cs=ed(cs,0,{9:W+'quartz_column'})
cs=ed(cs,1,{0:W+'packed_ice_bricks',1:W+'snow_bricks',2:W+'blue_ice_chiseled',3:D+'roofing_slates',4:D+'roofing_slates'})
cs=ed(cs,2,{1:W+'heated_blackstone_small_bricks',2:W+'heated_nether_brick_tiles',6:W+'blackstone_tiles'})
cs=ed(cs,3,{1:D+'stone_bricks_masonry',3:D+'green_roof_tiles',4:D+'green_roof_tiles',6:D+'waxed_oak_planks'})
cs=ed(cs,4,{0:D+'sandstone_bricks',1:D+'sandstone_bricks_turquoise_pattern',2:D+'moraq_mosaic_border',3:D+'ochre_roof_tiles',6:D+'moraq_mosaic_geometric'})
cs=ed(cs,5,{1:W+'deepslate_large_layered_bricks',3:D+'roofing_slates'})
cs=ed(cs,6,{0:D+'marble',1:D+'plastered_stone',3:D+'copper_roof_tiles',4:D+'copper_roof_tiles',9:W+'quartz_column'})
cs=ed(cs,7,{0:D+'white_painted_stone',2:D+'blue_painted_stone',3:D+'blue_painted_stone',4:D+'blue_painted_stone',6:W+'prismarine_sandstone_tiles',9:W+'quartz_column'})
cs=ed(cs,8,{1:W+'blackstone_large_layered_bricks',2:W+'amethyst_bricks'})
cs=ed(cs,9,{1:D+'charred_spruce_planks',3:D+'gray_roof_tiles',4:D+'gray_roof_tiles',6:D+'spruce_boards',8:D+'red_paper_lantern',9:D+'red_painted_oak_log_stripped'})
cs=ed(cs,10,{0:D+'slate_bricks',1:W+'andesite_small_bricks',2:W+'normal_copper_compressed',3:D+'flat_roof_tiles',4:D+'flat_roof_tiles'})
cs=ed(cs,11,{0:D+'puuc_limestone',1:D+'puuc_cobbled_limestone',2:D+'red_painted_puuc_limestone',3:D+'thatch_wheat',4:D+'thatch_wheat',6:D+'puuc_limestone_crossed'})
cs=ed(cs,16,{0:D+'limestone_bricks',1:D+'marble',3:D+'gray_roof_tiles',4:D+'gray_roof_tiles',9:W+'quartz_column'})
b=b[:i]+st+cs+b[k:]
b=r(b,'static string stn(const string&f){','static const char*TF[NZ]={"waxed_oak_timber_frame","weathered_oak_timber_frame",0,"waxed_oak_timber_frame",0,0,0,0,"charred_spruce_timber_frame",0,"weathered_oak_timber_frame",0,0,0,0,0,"weathered_oak_timber_frame"};\nstatic string stn(const string&f){if(f.find(\':\')!=string::npos)return f;')
b=r(b,'return m.find("_log")!=string::npos||m.find("pillar")!=string::npos','return m.find("_log")!=string::npos||m.find("quartz_column")!=string::npos||m.find("pillar")!=string::npos')
b=r(b,'static u16 L(const string&s,bool hang=false){','static u16 L(const string&s,bool hang=false){if(s.find(\':\')!=string::npos)return B(s);')
# หลังคาบ้านมหานคร
i=b.index('   if(si==0){if(q<.30f)');j=b.index('\n',b.index('else if(si==14&&q',i))
b=b[:i]+'''   const string DT="dawnoftimebuilder:";auto R2=[&](const char*a){s.roof=s.roofB=DT+a;};if(si==0){if(q<.26f)R2("copper_roof_tiles");else if(q<.48f)R2("roofing_slates");else if(q<.58f)R2("ochre_roof_tiles");}else if(si==7&&q<.3f)R2("flat_roof_tiles");else if(si==3&&q<.45f)R2("thatch_wheat");else if(si==16&&q<.4f)R2("roofing_slates");else if(si==10&&q<.3f)R2("roofing_slates");else if(si==11&&q<.4f)R2("thatch_bamboo");}'''+b[j:]
# โครงไม้ชั้นบน
b=r(b,"        if(wi){F.s(a,y0+1,b,wn);",'''        if(TF[si]&&f>0&&!co&&!mid){string t=string("dawnoftimebuilder:")+TF[si];bool nx=(eb&&(a%4==2||(w-1-a)%4==2))||(ea&&b%4==2);if(!nx){F.s(a,y0,b,B(si==8?t:t+"_crossed"));F.s(a,y0+1,b,B(t));F.s(a,y0+2,b,B(si==8?t:t+"_squared"));}}
        if(si==9&&!co&&!mid){F.s(a,y0+2,b,BL("bf_blockpack:japanese_wall_plus"));if(f>0)F.s(a,y0,b,BL("bf_blockpack:japanese_wall_cross"));}
        if(si==4&&!co&&!mid&&f==0)F.s(a,y0+2,b,BL("dawnoftimebuilder:moraq_mosaic_border"));if(si==11&&!co&&!mid)F.s(a,y0+2,b,(a+b)&1?BL("dawnoftimebuilder:puuc_limestone_decorated"):BL("dawnoftimebuilder:puuc_limestone_wave"));if(si==7&&!co&&!mid&&f==0)F.s(a,y0,b,BL("dawnoftimebuilder:blue_painted_stone"));
        if(wi){F.s(a,y0+1,b,wn);''')
# กระถางใต้หน้าต่าง + ของในบ้าน
b=r(b,'if(a!=dm&&a!=dm+1&&a!=dm-1)F.s(a,1,-1,q);}','if(a!=dm&&a!=dm+1&&a!=dm-1)F.s(a,1,-1,q);if(fl>1)for(int a=2;a<w-2;a++)if(a%4==2||(w-1-a)%4==2)F.s(a,5,-1,B("bf_blockpack:"+string(si==9||si==12?"cherry":si==3?"oak":"spruce")+"_flower_pot_box[facing="+FN[F.f(2)]+",flower_group=vanilla,flower_variant="+to_string((seed>>(a&7))%8)+"]"));}')
i=b.index('  F.s(dm,1,d/2,BL("oak_fence"));');j=b.index('\n',i)
b=b[:i]+'''  {const char*wd=si==9||si==12?"cherry":si==5||si==8?"dark_oak":si==11?"jungle":si==1||si==10||si==16?"spruce":"oak";string cd=string("candlelight:")+wd;F.s(dm,1,d/2,B(cd+"_table[facing="+FN[F.f(0)]+",type=none]"));F.s(dm,2,d/2,BL("potted_azalea_bush"));for(int q=-1;q<=1;q+=2)if(dm+q>0&&dm+q<w-1){string fc=FN[F.f(q>0?1:3)];F.s(dm+q,1,d/2,B(cd+"_chair[facing="+fc+",half=lower]"));F.s(dm+q,2,d/2,B(cd+"_chair[facing="+fc+",half=upper]"));}}'''+b[j:]
# ต้นไม้ตามเขต
b=r(b,'  switch(kd){\n','''  int zz=inW(x,z)?Zn[gi(x,z)]:0;auto LV=[&](const char*n){return B(string("biomesoplenty:")+n+"_leaves[persistent=true]");};u32 zq=(sd>>9)%10;
  switch(kd){
''')
b=r(b,'v=BL("oak_leaves[persistent=true]");int h=R.i(5,8);','v=BL("oak_leaves[persistent=true]");if(zz==10||zz==16)v=LV(zq<4?"maple":zq<7?"orange_autumn":"yellow_autumn");else if(zz==6&&zq<6)v=LV("jacaranda");else if(zz==0&&zq<3)v=LV("flowering_oak");int h=R.i(5,8);')
b=r(b,'v=BL("birch_leaves[persistent=true]");','v=BL("birch_leaves[persistent=true]");if(zz==6||zz==0)v=LV(zq<5?"rainbow_birch":"jacaranda");else if(zz==10||zz==16)v=LV("yellow_autumn");')
b=r(b,'v=BL("cherry_leaves[persistent=true]");int h=R.i(5,8);','v=BL("cherry_leaves[persistent=true]");if(zq<4)v=LV("snowblossom");int h=R.i(5,8);')
b=r(b,'v=BL("dark_oak_leaves[persistent=true]");','v=BL("dark_oak_leaves[persistent=true]");if(zz==8)v=LV("magic");else if(zz==5)v=LV("umbran");else if((zz==10||zz==16)&&zq<7)v=LV("maple");')
b=r(b,'case T_PALM:{u16 l=BL("jungle_log[axis=y]"),v=BL("jungle_leaves[persistent=true]");','case T_PALM:{u16 l=BL("biomesoplenty:palm_log[axis=y]"),v=LV("palm");')
# ดอกไม้
m=r(m,'float q=r2;u16 g=0;float fl=ns(x/18.f,z/18.f,91);','float q=r2;u16 g=0;float fl=ns(x/18.f,z/18.f,91);{int zz=Zn[k];float w=fl+.15f;bool gr=top==grs||top==mos||top==BL("podzol");if(gr&&w>0&&r2<.20f*w+.03f){const char*n=0;switch(zz){case 6:n=r1<.7f?"lavender":"blue_hydrangea[half=lower]";break;case 0:n=r1<.5f?"wildflower":r1<.75f?"rose":"violet";break;case 8:n=r1<.75f?"glowflower":"violet";break;case 9:n=r1<.6f?"pink_daffodil":"white_petals";break;case 10:n=r1<.6f?"orange_cosmos":"goldenrod[half=lower]";break;case 16:n=r1<.6f?"goldenrod[half=lower]":"rose";break;case 7:n=r1<.6f?"pink_hibiscus":"wildflower";break;case 11:n=r1<.5f?"pink_hibiscus":"orange_cosmos";break;case 3:n=r1<.5f?"clover":"violet";break;case 5:n="violet";break;}if(n&&string(n).find("half")==string::npos&&string(n).find("clover")==string::npos&&string(n).find("white_petals")==string::npos)g=B(string("biomesoplenty:")+n);}}if(!g)')
m=r(m,'add(x-2,z-2,x+2,z+2,[=]{lamp(x,z,y,CS[st]);});}}}','add(x-2,z-2,x+2,z+2,[=]{lamp(x,z,y,CS[st]);});}}\n  for(int i=0;i<tries;i++){float a=q.f()*2*PI,r=sqrtf(q.f())*R;int x=cx+sinf(a)*r,z=cz-cosf(a)*r;u32 s=q.nx();int f=-1;for(int k=0;k<4;k++)if(inW(x+DX[k]*2,z+DZ[k]*2)&&Pt[gi(x+DX[k]*2,z+DZ[k]*2)]==P_STREET)f=k;if(f<0||!freeR(x-1,z-1,x+1,z+1))continue;occ[gi(x,z)]=1;int sx=DZ[f]?1:0,sz=DX[f]?1:0;occ[gi(x+sx,z+sz)]=1;add(x-2,z-2,x+2,z+2,[=]{furn(x,z,y,f,st,s);});}}')
m=r(m,'static void deco(int cx','static void furn(int x,int z,int y,int f,int st,u32 s){string fc=FN[f&3];static const char*WD[NZ]={"birch","spruce","dark_oak","oak","acacia","dark_oak","birch","birch","dark_oak","cherry","spruce","jungle","cherry","mangrove","oak","birch","oak"};int sx=DZ[f]?1:0,sz=DX[f]?1:0;switch(s%6){case 0:case 1:S(x,y+1,z,B(string("furniture:")+WD[st]+"_bench[facing="+fc+",rest=true,type=none]"));S(x+sx,y+1,z+sz,B("dawnoftimebuilder:"+string(st==9?"red_painted_stone":"big_flower_pot")));break;case 2:S(x,y+1,z,BL("dawnoftimebuilder:marble_big_flower_pot"));S(x,y+2,z,B(st==9?"cherry_leaves[persistent=true]":"flowering_azalea_leaves[persistent=true]"));break;case 3:S(x,y+1,z,BL("grass_block"));S(x,y+2,z,B(st==8?"biomesoplenty:glowflower":st==9?"biomesoplenty:pink_daffodil":"biomesoplenty:lavender"));S(x+sx,y+1,z+sz,B("furniture:"+string(WD[st])+"_bench[facing="+fc+",rest=true,type=none]"));break;case 4:S(x,y+1,z,BL("dawnoftimebuilder:big_flower_pot"));S(x,y+2,z,BL("azalea_leaves[persistent=true]"));break;default:S(x,y+1,z,BL("barrel[facing=up]"));S(x+sx,y+1,z+sz,B("bf_blockpack:"+string((s>>4)&1?"apple_crate":"carrot_crate")));}}\nstatic void deco(int cx')
# เสาไฟ
i=b.index('void lamp(int x,int z,int y,const CStyle&c){');j=b.index('\n',i)
b=b[:i]+'''void lamp(int x,int z,int y,const CStyle&c){if(&c==&CS[9]){S(x,y+1,z,BL("stone_bricks"));S(x,y+2,z,BL("reddensstonelantern:small_stone_lantern_light"));for(int k=3;k<9;k++)S(x,y+k,z,0);return;}
  if(&c==&CS[2]||&c==&CS[8]||&c==&CS[5]||&c==&CS[1]||&c==&CS[4]||&c==&CS[11]){S(x,y+1,z,B(c.trim));S(x,y+2,z,BL("polished_blackstone_wall"));S(x,y+3,z,BL("polished_blackstone_wall"));S(x,y+4,z,BL("polished_blackstone_wall"));S(x,y+5,z,B(c.wall2));for(int f=0;f<4;f++)S(x+DX[f],y+5,z+DZ[f],L(c.light,true)),S(x+DX[f],y+6,z+DZ[f],slab("smooth_stone",0));S(x,y+6,z,B(c.trim));return;}
  const char*T[4]={"bottom","middle","middle","top"};string p=string(&c==&CS[7]||&c==&CS[6]?"furniture:plated_street_lantern":"furniture:street_lantern");for(int k=0;k<4;k++)S(x,y+1+k,z,B(p+"[bulbs=1,facing="+FN[(x+z)&1]+",lit=true,type="+T[k]+"]"));S(x,y+5,z,0);S(x,y+6,z,0);}'''+b[j:]
open('build.cpp','w',encoding='utf8').write(b);open('main.cpp','w',encoding='utf8').write(m);open('grand.cpp','w',encoding='utf8').write(g)
