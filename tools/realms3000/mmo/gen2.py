#!/usr/bin/env python3
# รุ่น 2: ไม่มี NPC ไม่มีเลเวล/EXP เหลือมอนตามเขต บอส ชื่อเขต และเขตปลอดภัย
# สร้าง datapack "daohang" : ระบบ MMORPG สำหรับแมพ DAOHANG Realms (วานิลลา 1.20.1 ทำงานฝั่งเซิร์ฟเวอร์)
import json,os,sys
OUT=sys.argv[1];NS=OUT+'/data/daohang';CX,CZ=-8704,-2048
F={};J=lambda o:json.dumps(o,ensure_ascii=False,separators=(',',':'))
def fn(n,*ls):F.setdefault(n,[]).extend(x for l in ls for x in l.strip('\n').split('\n'))
def js(p,o):
    p=f'{OUT}/{p}';os.makedirs(os.path.dirname(p),exist_ok=True);open(p,'w',encoding='utf8').write(json.dumps(o,ensure_ascii=False,indent=1))
def t(s,c=None,b=False,cmd=None,hov=None):
    o={'text':s}
    if c:o['color']=c
    if b:o['bold']=True
    if cmd:o['clickEvent']={'action':'run_command','value':cmd}
    if hov:o['hoverEvent']={'action':'show_text','contents':hov}
    return o
sc=lambda n,o,c='white':{'score':{'name':n,'objective':o},'color':c}
tell=lambda who,*p:f'tellraw {who} '+J(['']+list(p))
nm=lambda s,c,b=False:"'"+J({'text':s,'color':c,'italic':False,**({'bold':True} if b else {})})+"'"
# ---------- โซน: gen_id เดิม, ชื่อ, เลเวล, สี, มอน 3 แบบ, อีลีท, บอส
# มอน = (ชนิด, ชื่อ, มือ, สีเกราะ, เกราะหัว, NBT เพิ่ม)
Z=[ # gid en th lo hi colour R mobs boss
 (6,'Aetheria','อาณาจักรนภา',1,10,'aqua',345,[('zombie','โจรพเนจร','wooden_sword',0x6b8e5a),('skeleton','พรานเถื่อน','bow',0x8a6a4a),('husk','หุ่นฟางต้องสาป','wooden_hoe',0xd8c070)],('vindicator','กัปตันโจรลม วาร์กัส','iron_axe',0x4fd0c8)),
 (3,'Sylvaris','อาณาจักรพฤกษา',9,18,'green',345,[('zombie','ทหารเถาวัลย์','stone_sword',0x2f7a2f),('spider','แมงมุมพิษไพร',None,None),('skeleton','พรานเงาไม้','bow',0x3d5f2a)],('husk','ผู้พิทักษ์รากโบราณ เอลด์วูด','iron_axe',0x1f5a1f)),
 (4,'Solhara','อาณาจักรสุริยะ',17,26,'gold',345,[('husk','ทหารสุสานทราย','golden_sword',0xe0b040),('skeleton','พลธนูฟาโรห์','bow',0xf0d070),('husk','มัมมี่ผู้ภักดี','stone_axe',0xe8dcb0)],('husk','ฟาโรห์สุริยะ อาเมนรา','golden_sword',0xffc020)),
 (10,'Karndur','อาณาจักรทองแดง',25,34,'#d9825b',345,[('zombie','คนเหมืองคลั่ง','iron_pickaxe',0xb0603a),('vindicator','ช่างตีเหล็กเถื่อน','iron_axe',None),('skeleton','การ์ดทองแดง','bow',0xc8784a)],('vindicator','จอมช่างเตาหลอม โบรกัน','iron_axe',0xc05020)),
 (9,'Hanamori','เกาะซากุระ',33,42,'light_purple',300,[('zombie','โรนินไร้นาย','iron_sword',0xf0a0c0),('skeleton','พรานจันทรา','bow',0xe080b0),('stray','วิญญาณซากุระ','bow',0xffd0e0)],('wither_skeleton','ซามูไรอเวจี เค็นริว','iron_sword',0xd03060)),
 (1,'Glacielle','อาณาจักรเหมันต์',41,50,'#a8dcff',345,[('stray','พรานหิมะ','bow',0xc0e8ff),('zombie','อัศวินน้ำแข็ง','iron_sword',0x90c8f0),('skeleton','ผีหนาว','bow',0xe8f6ff)],('stray','ราชินีเหมันต์ เฟรเซีย','bow',0x70c0ff)),
 (7,'Marisole','หมู่เกาะวารี',49,58,'dark_aqua',300,[('drowned','โจรสลัดจมน้ำ','iron_sword',0x207090),('drowned','นักล่าใต้สมุทร','trident',0x30a0a0),('skeleton','พลธนูปะการัง','bow',0xf08070)],('drowned','จอมสลัดคลื่นดำ เนเรอุส','trident',0x104060)),
 (11,'Ixalune','เกาะพงไพรโบราณ',57,66,'dark_green',300,[('husk','นักรบวิหาร','golden_axe',0x809020),('cave_spider','แมงมุมสุสาน',None,None),('skeleton','ผู้เฝ้าวิหาร','bow',0xa08030)],('vindicator','เทพอสรพิษ อิชตาล','golden_axe',0x40a020)),
 (5,'Tempestra','อาณาจักรพายุ',65,74,'blue',345,[('zombie','อัศวินสายฟ้า','diamond_sword',0x3050d0),('skeleton','พลธนูพายุ','bow',0x5070f0),('vindicator','นักรบอสนี','diamond_axe',None)],('vindicator','ราชันอสนี โวลทาร์','diamond_axe',0x2040ff)),
 (16,'Highcrown','เกาะยอดมงกุฎ',73,82,'yellow',300,[('zombie','อัศวินมงกุฎ','diamond_sword',0xd8d8e0),('skeleton','องครักษ์ธนู','bow',0xf0e0a0),('vindicator','เพชฌฆาตหลวง','diamond_axe',None)],('wither_skeleton','กษัตริย์ไร้หัวใจ อัลดริก','diamond_sword',0xffd700)),
 (8,'Noctelle','เกาะรัตติกาล',81,90,'dark_purple',300,[('wither_skeleton','อัศวินรัตติกาล','diamond_sword',0x401060),('stray','นักล่าเงา','bow',0x301050),('zombie','ผู้หลงใหลเงามืด','diamond_axe',0x602090)],('wither_skeleton','จอมมารรัตติกาล น็อกเทิร์น','netherite_sword',0x5010a0)),
 (2,'Pyraxis','เกาะเพลิง',89,97,'red',360,[('wither_skeleton','อัศวินเถ้าถ่าน','netherite_sword',0x601010),('blaze','วิญญาณเพลิง',None,None),('husk','ทาสลาวา','netherite_axe',0xa03010)],('wither_skeleton','จอมเพลิง อิกนารอค','netherite_axe',0xff4010)),
 (99,'Skyhold','วิมานเจ็ดชั้น',95,100,'white',170,[('wither_skeleton','เทวองครักษ์','netherite_sword',0xffffff),('stray','พลธนูสวรรค์','bow',0xf0f0ff),('vindicator','ผู้พิพากษาวิมาน','netherite_axe',None)],('wither_skeleton','ผู้ครองวิมาน เซราฟิม','netherite_sword',0xffffff)),
]
ZC={int(l.split()[0]):list(map(int,l.split()[2:])) for l in open('/home/claude/wg3/zones.txt')}
SH=(-7504,150,-2263);N=len(Z)
def geo(k):
    g=Z[k][0]
    if g==99:return dict(tx=SH[0],ty=150,tz=SH[2],safe=0,boss=(SH[0]+12,271,SH[2]),bc=(SH[0],272,SH[2]),br=27)
    r,tx,ty,tz,lx,ly,lz,bx,by,bz=ZC[g];return dict(tx=tx,ty=ty,tz=tz,safe=r+14,boss=(bx+5,by+113,bz),bc=(bx,by+114,bz),br=14,bx=bx,bz=bz)
G=[geo(k) for k in range(N)]
OW='execute in minecraft:overworld '
BOX='x=-10240,y=-64,z=-3584,dx=3071,dy=420,dz=3071'
# ---------- load / tick
fn('load','scoreboard objectives add dh_t dummy','scoreboard objectives add dh_z dummy','scoreboard objectives add dh_zp dummy','scoreboard objectives add dh_b dummy','scoreboard objectives add dh_aoe dummy',*['scoreboard objectives remove '+o for o in 'dh_lv dh_exp dh_need dh_main dh_q dh_qn dh_class dh_kit dh_hud dh_kill dh_death dh_act'.split()+[f'dh_c{i}' for i in range(1,N+1)]])
for i in range(1,N+1):fn('load',f'bossbar add daohang:b{i} '+J({'text':'☠ '+Z[i-1][8][1],'color':Z[i-1][5],'bold':True}),f'bossbar set daohang:b{i} color red',f'bossbar set daohang:b{i} style notched_10',f'execute unless score #b{i} dh_b matches 0.. run scoreboard players set #b{i} dh_b 0',f'execute unless score #c{i} dh_b matches 0.. run scoreboard players set #c{i} dh_b 0')
for n in (4,5,2,12,40,16):fn('load',f'scoreboard players set #{n} dh_t {n}') if n!=16 else None
fn('load','scoreboard players set #hundred dh_t 100','scoreboard players set #mul dh_t 1103515245','execute unless score #seed dh_t matches ..2147483647 run scoreboard players set #seed dh_t 271828','execute unless score #tk dh_t matches 0.. run scoreboard players set #tk dh_t 0','execute unless score #sec dh_t matches 0.. run scoreboard players set #sec dh_t 0')
fn('tick','scoreboard players add #tk dh_t 1','execute if score #tk dh_t matches 20.. run function daohang:second','execute as @e[type=minecraft:marker,tag=dh_aoe] at @s run function daohang:boss/aoe')
fn('rand','# #r = 0..99','scoreboard players operation #seed dh_t *= #mul dh_t','scoreboard players add #seed dh_t 12345','scoreboard players operation #r dh_t = #seed dh_t','scoreboard players operation #r dh_t /= #div dh_t','scoreboard players operation #r dh_t %= #hundred dh_t')
fn('load','scoreboard players set #div dh_t 65536')
fn('second','scoreboard players set #tk dh_t 0','scoreboard players add #sec dh_t 1','execute if score #sec dh_t matches 60.. run scoreboard players set #sec dh_t 0',
 'tag @a remove dh_in',OW+f'run tag @a[{BOX}] add dh_in','execute as @a[tag=!dh_clean2] run function daohang:clean/player',
 'execute as @a[tag=dh_in] at @s run function daohang:player/second',
 'scoreboard players operation #m3 dh_t = #sec dh_t','scoreboard players set #three dh_t 3','scoreboard players operation #m3 dh_t %= #three dh_t',
 'execute store result score #mobs dh_t if entity @e[tag=dh_mob]',
 'execute if score #m3 dh_t matches 0 as @a[tag=dh_in,tag=!dh_safe,gamemode=!creative,gamemode=!spectator] at @s run function daohang:mob/try',
 'execute if score #m3 dh_t matches 1 as @a[tag=dh_in,tag=dh_safe] at @s run function daohang:safe/clean',
 'execute if score #m3 dh_t matches 2 as @e[type=minecraft:villager,tag=dh_npc] at @s run function daohang:vanish')
for i in range(1,N+1):fn('second',f'execute if score #c{i} dh_b matches 1.. run scoreboard players remove #c{i} dh_b 1')
fn('second','execute if entity @a[tag=dh_in] in minecraft:overworld run function daohang:boss/second')
# ---------- ผู้เล่น
fn('player/second','function daohang:zone/find')
# โซน
fn('zone/find','scoreboard players operation @s dh_zp = @s dh_z','scoreboard players operation #z dh_t = @s dh_z',f'execute positioned {CX} ~ {CZ} unless entity @s[distance=..1060] run scoreboard players set #z dh_t 0')
o=sorted(range(N),key=lambda k:(Z[k][0] in(2,7,8,9,11,16),Z[k][0]==99))
for k in o:
    g=G[k]
    if Z[k][0]==99:fn('zone/find',f'execute if entity @s[x={SH[0]-175},y=128,z={SH[2]-175},dx=350,dy=200,dz=350] run scoreboard players set #z dh_t {k+1}')
    else:fn('zone/find',f"execute positioned {g['tx']} ~ {g['tz']} if entity @s[distance=..{Z[k][6]}] run scoreboard players set #z dh_t {k+1}")
fn('zone/find',f'execute positioned {CX} ~ {CZ} if entity @s[distance=..388] run scoreboard players set #z dh_t 14','execute if score #z dh_t matches ..-1 run scoreboard players set #z dh_t 0','scoreboard players operation @s dh_z = #z dh_t','tag @s remove dh_safe','execute if score @s dh_z matches 14 run tag @s add dh_safe')
for k in range(N):
    if G[k]['safe']:fn('zone/find',f"execute if score @s dh_z matches {k+1} positioned {G[k]['tx']} ~ {G[k]['tz']} if entity @s[distance=..{G[k]['safe']}] run tag @s add dh_safe")
fn('zone/find','execute unless score @s dh_z = @s dh_zp run function daohang:zone/enter')
fn('zone/enter','title @s times 10 50 20')
def ent(i,th,en,lv,c):fn('zone/enter',f'execute if score @s dh_z matches {i} run title @s subtitle '+J([t(en,'gray')]+([t('  ◆  ','dark_gray'),t(lv,'yellow')] if lv else [])),f'execute if score @s dh_z matches {i} run title @s title '+J(t('❖ '+th+' ❖',c,True)))
ent(0,'ทะเลแห่งเรล์ม','Realm Sea','เดินทางระวังตัว','blue');ent(14,'มหานครออเรเลีย','Aurelia','เขตปลอดภัย','gold')
for k,z in enumerate(Z):ent(k+1,z[2],z[1],'',z[5])
fn('zone/enter','playsound minecraft:block.amethyst_block.chime master @s ~ ~ ~ 1 0.8')
U=lambda n:f'da0{n:05x}-0000-4000-8000-0000000000{n:02x}'
at=lambda a,n,name,v,op:[f'attribute @s minecraft:generic.{a} modifier remove {U(n)}']+([f'attribute @s minecraft:generic.{a} modifier add {U(n)} "{name}" {v} {op}'] if v else [])
AT=['max_health','attack_damage','movement_speed','armor','knockback_resistance']
fn('clean/player','# คืนค่าพลังที่เคยได้จากเลเวลและอาชีพ ทำครั้งเดียวต่อคน',*[f'attribute @s minecraft:generic.{a} modifier remove {U(n)}' for a,n in [('max_health',1),('attack_damage',2)]+[(a,16+q) for q,a in enumerate(AT)]],'title @s actionbar ""','tag @s add dh_clean2')
# ---------- ไอเทม
COIN='{dhcoin:1b,display:{Name:'+nm('เหรียญเรล์ม','gold')+",Lore:['"+J({'text':'เงินตราของ DAOHANG Realms','color':'gray','italic':False})+"']}}"
CRY='{dhcrystal:1b,Enchantments:[{}],display:{Name:'+nm('ผลึกบอส','light_purple',True)+",Lore:['"+J({'text':'แลกอาวุธตำนานกับช่างตำนานที่มหานคร','color':'gray','italic':False})+"']}}"
def it(id,lo,hi,tag=None,w=None,ch=None):
    e={'type':'minecraft:item','name':'minecraft:'+id,'functions':[{'function':'minecraft:set_count','count':{'min':lo,'max':hi}}]}
    if tag:e['functions'].append({'function':'minecraft:set_nbt','tag':tag})
    p={'rolls':1,'entries':[e]}
    if ch:p['conditions']=[{'condition':'minecraft:random_chance','chance':ch}]
    return p
L=lambda n,*p:js(f'data/daohang/loot_tables/{n}.json',{'type':'minecraft:generic','pools':list(p)})
# ---------- มอนสเตอร์
hp=lambda l:round(16+l*1.0);dm=lambda l:round(2.5+l*.075,1)
def mob(ty,name,hand,col,lv,tags,H,D,c,extra='',boss=False,vis=1):
    en='' if not hand else ('{id:"minecraft:%s",Count:1b,tag:{Unbreakable:1b%s}}'%(hand,',Enchantments:[{id:"minecraft:power",lvl:%ds}]'%max(1,lv//16) if hand=='bow' else ''))
    ar=lambda p,m='leather':'{id:"minecraft:%s_%s",Count:1b,tag:{Unbreakable:1b,display:{color:%d}}}'%(m,p,col)
    armor=f"ArmorItems:[{ar('boots')},{ar('leggings')},{ar('chestplate')},{ar('helmet')}],ArmorDropChances:[0f,0f,0f,0f]," if col is not None else ''
    return f'summon minecraft:{ty} ~ ~ ~ {{Tags:[{",".join(chr(34)+x+chr(34) for x in tags)}],CustomName:{nm(name,c,boss)},CustomNameVisible:{vis}b,{armor}HandItems:[{en or "{}"},{{}}],HandDropChances:[0f,0f],Attributes:[{{Name:"generic.max_health",Base:{H}d}},{{Name:"generic.attack_damage",Base:{D}d}},{{Name:"generic.follow_range",Base:{40 if boss else 22}d}}{",{Name:"+chr(34)+"generic.knockback_resistance"+chr(34)+",Base:0.9d}" if boss else ""}],Health:{H}f,CanPickUpLoot:0b{",IsBaby:0b" if ty in("zombie","husk","drowned") else ""}{extra}}}'
fn('mob/try','execute store result score #n dh_t if entity @e[tag=dh_mob,distance=..40]','execute if score #n dh_t matches ..6 if score #mobs dh_t matches ..280 run function daohang:mob/spawn')
fn('mob/spawn','function daohang:rand','tag @s add dh_me','execute store result score #y dh_t run data get entity @s Pos[1]')
for k,z in enumerate(Z):
    i=k+1;g=G[k];gate=f"positioned {g['bx']} ~ {g['bz']} unless entity @s[distance=..30] at @s " if 'bx' in g else ''
    fn('mob/spawn',f'execute if score @s dh_z matches {i} {gate}run function daohang:mob/z{i}')
    lv=[z[3],(z[3]+z[4])//2,z[4]]
    for q,m in enumerate(z[7]):
        lo,hi=[(0,34),(35,64),(65,93)][q];fn(f'mob/z{i}',f'execute if score #r dh_t matches {lo}..{hi} run '+mob(m[0],m[1],m[2],m[3],lv[q],['dh_mob','dh_new',f'dh_k{i}'],hp(lv[q]),dm(lv[q]),'white',f',DeathLootTable:"daohang:mob/z{i}"'))
    m=z[7][0];l=z[4]+2;fn(f'mob/z{i}',f'execute if score #r dh_t matches 94.. run '+mob(m[0],f'★ {m[1]}ชั้นยอด',m[2],m[3],l,['dh_mob','dh_new',f'dh_e{i}'],hp(l)*3,round(dm(l)*1.3,1),'gold',f',Glowing:1b,DeathLootTable:"daohang:mob/e{i}"'))
    L(f'mob/z{i}',it('cooked_beef',1,2,ch=.10),it('experience_bottle',1,1,ch=.05));L(f'mob/e{i}',it('golden_apple',1,1,ch=.4),it('experience_bottle',1,3))
for y in range(48,308,12):fn('mob/spawn',f'execute if score #y dh_t matches {y}..{y+11} positioned ~ ~ ~ run spreadplayers ~ ~ 0 26 under {y+20} false @e[tag=dh_new,limit=1]')
fn('mob/spawn','execute as @e[tag=dh_new] at @s run function daohang:mob/verify','tag @s remove dh_me')
fn('mob/verify','tag @s remove dh_new','execute if entity @a[distance=..8] run tag @s add dh_bad','execute if block ~ ~ ~ minecraft:water run tag @s add dh_bad','execute if block ~ ~-1 ~ #minecraft:leaves run tag @s add dh_bad',f'execute positioned {CX} ~ {CZ} if entity @s[distance=..386] run tag @s add dh_bad')
for g in G:
    if g['safe']:fn('mob/verify',f"execute positioned {g['tx']} ~ {g['tz']} if entity @s[distance=..{g['safe']+4}] run tag @s add dh_bad")
fn('mob/verify','execute if entity @s[tag=dh_bad] run function daohang:vanish')
fn('vanish','data remove entity @s CustomName','data merge entity @s {DeathLootTable:"minecraft:empty"}','tp @s ~ -400 ~','kill @s')
js('data/daohang/tags/entity_types/hostile.json',{'values':['minecraft:'+x for x in 'zombie zombie_villager husk drowned skeleton stray wither_skeleton spider cave_spider creeper witch enderman slime phantom vindicator pillager evoker vex ravager blaze'.split()]})
fn('safe/clean','execute as @e[type=#daohang:hostile,tag=!dh_boss,distance=..48] at @s run function daohang:safe/one')
fn('safe/one','tag @s remove dh_bad',f'execute positioned {CX} ~ {CZ} if entity @s[distance=..300] run tag @s add dh_bad')
for g in G:
    if g['safe']:fn('safe/one',f"execute positioned {g['tx']} ~ {g['tz']} if entity @s[distance=..{g['safe']-6}] run tag @s add dh_bad")
fn('safe/one','# มอนที่ผู้เล่นตั้งชื่อเองไม่ถูกลบ','execute if entity @s[tag=!dh_mob] if data entity @s CustomName run tag @s remove dh_bad','execute if entity @s[tag=dh_bad] run function daohang:vanish')
# ---------- บอส
for k,z in enumerate(Z):
    i=k+1;g=G[k];b=z[8];l=z[4]+3;H=min(1000,round(160+l*4.6));bx,by,bz=g['boss'];cx,cy,cz=g['bc'];R=g['br']
    fn('boss/second',f'execute if score #b{i} dh_b matches 0 if score #c{i} dh_b matches ..0 positioned {cx} {cy} {cz} if entity @a[distance=..{R},gamemode=!creative,gamemode=!spectator] run function daohang:boss/{i}/start',f'execute if score #b{i} dh_b matches 1 positioned {cx} {cy} {cz} run function daohang:boss/{i}/fight')
    fn(f'boss/{i}/start',f'scoreboard players set #b{i} dh_b 1',f'scoreboard players set #i{i} dh_b 0',f'scoreboard players set #p{i} dh_b 1',f'scoreboard players set #s{i} dh_b 0',f'execute as @e[tag=dh_boss{i}] at @s run function daohang:vanish',f'execute positioned {bx}.5 {by} {bz}.5 run '+mob(b[0],'☠ '+b[1],b[2],b[3],l,['dh_boss',f'dh_boss{i}'],H,round(dm(l)*1.25,1),z[5],',PersistenceRequired:1b,DeathLootTable:"minecraft:empty"',True,1),
      f'execute as @e[tag=dh_boss{i},limit=1] run function daohang:boss/scale',f'execute store result score #n dh_t if entity @a[distance=..{R+4},gamemode=!spectator]',
      *[f'execute if score #n dh_t matches {a} run effect give @e[tag=dh_boss{i}] minecraft:resistance infinite {v} true' for a,v in (('3..5',0),('6..9',1),('10..',2))],
      f'bossbar set daohang:b{i} max {H}',f'bossbar set daohang:b{i} value {H}',f'title @a[distance=..{R+4}] times 10 50 20',f'title @a[distance=..{R+4}] subtitle '+J(t('หลบวงแดงให้ทัน!','red')),f'title @a[distance=..{R+4}] title '+J(t('☠ '+b[1],z[5],True)),f'playsound minecraft:entity.wither.spawn hostile @a[distance=..{R+10}] ~ ~ ~ 0.7 0.9',tell('@a[tag=dh_in]',t('☠ มีผู้ท้าทาย ','red'),t(b[1],z[5],True),t(f' แห่ง{z[2]}','gray')))
    fn(f'boss/{i}/fight',f'tag @a[tag=dh_f{i}] remove dh_f{i}',f'tag @a[distance=..{R+8},gamemode=!spectator] add dh_f{i}',f'bossbar set daohang:b{i} players @a[tag=dh_f{i}]',f'execute store result score #h dh_t run data get entity @e[tag=dh_boss{i},limit=1] Health',f'execute if entity @e[tag=dh_boss{i}] store result bossbar daohang:b{i} value run scoreboard players get #h dh_t',
      f'execute if entity @a[tag=dh_f{i}] if entity @e[tag=dh_boss{i}] run scoreboard players set #i{i} dh_b 0',f'execute unless entity @a[tag=dh_f{i}] run scoreboard players add #i{i} dh_b 1',f'execute unless entity @e[tag=dh_boss{i}] run scoreboard players add #i{i} dh_b 1',f'execute if score #i{i} dh_b matches 20.. run function daohang:boss/{i}/reset',
      f'execute as @e[tag=dh_boss{i}] unless entity @s[distance=..{R+3}] run tp @s {bx}.5 {by} {bz}.5',f'execute if score #p{i} dh_b matches 1 if score #h dh_t matches 1..{H//2} run function daohang:boss/{i}/rage',
      f'scoreboard players add #s{i} dh_b 1',f'execute if score #s{i} dh_b matches 5.. if entity @a[tag=dh_f{i}] as @e[tag=dh_boss{i},limit=1] at @s run function daohang:boss/{i}/skill')
    fn(f'boss/{i}/reset',f'scoreboard players set #b{i} dh_b 0',f'scoreboard players set #c{i} dh_b 15',f'execute as @e[tag=dh_boss{i}] at @s run function daohang:vanish',f'bossbar set daohang:b{i} players',f'tag @a remove dh_f{i}')
    fn(f'boss/{i}/rage',f'scoreboard players set #p{i} dh_b 2',f'effect give @e[tag=dh_boss{i}] minecraft:speed infinite 0 true',f'effect give @e[tag=dh_boss{i}] minecraft:strength infinite 0 true',f'execute as @e[tag=dh_boss{i}] at @s run particle minecraft:explosion_emitter ~ ~1 ~',f'title @a[tag=dh_f{i}] times 5 30 10',f'title @a[tag=dh_f{i}] subtitle '+J(t(b[1]+' โกรธแล้ว','red')),f'title @a[tag=dh_f{i}] title '+J(t('⚠ PHASE 2','dark_red',True)),f'playsound minecraft:entity.ender_dragon.growl hostile @a[tag=dh_f{i}] ~ ~ ~ 0.7 1')
    d=round(4+l*.07,1);fn(f'boss/{i}/skill',f'scoreboard players set #s{i} dh_b 0',f'execute if score #p{i} dh_b matches 2 run scoreboard players set #s{i} dh_b 2','function daohang:rand',f'execute if score #r dh_t matches 0..44 at @a[tag=dh_f{i},limit=5,sort=random] run summon minecraft:marker ~ ~ ~ {{Tags:["dh_aoe","dh_ad{i}"]}}',f'execute if score #r dh_t matches 45..69 run summon minecraft:marker ~ ~ ~ {{Tags:["dh_aoe","dh_big","dh_ad{i}"]}}',f'execute if score #r dh_t matches 70..84 run function daohang:boss/{i}/minion',f'execute if score #r dh_t matches 85.. at @a[tag=dh_f{i},limit=1,sort=furthest] run function daohang:boss/{i}/dash')
    m=z[7][0];fn(f'boss/{i}/minion',f'execute store result score #n dh_t if entity @e[tag=dh_min{i}]',*[f'execute if score #n dh_t matches ..5 positioned ~{q} ~ ~ run '+mob(m[0],'บริวาร'+m[1],m[2],m[3],z[3],[f'dh_min{i}','dh_minion'],hp(z[3])//2,dm(z[3]),'gray',',DeathLootTable:"minecraft:empty"') for q in (2,-2)],'playsound minecraft:entity.evoker.prepare_summon hostile @a[distance=..30] ~ ~ ~ 1 1')
    fn(f'boss/{i}/dash',f'execute positioned ^ ^ ^-2 if block ~ ~ ~ #daohang:open if block ~ ~1 ~ #daohang:open run tp @e[tag=dh_boss{i},limit=1] ~ ~ ~',f'particle minecraft:portal ~ ~1 ~ 0.6 1 0.6 0.4 80','playsound minecraft:entity.enderman.teleport hostile @a[distance=..30] ~ ~ ~ 1 0.7',f'summon minecraft:marker ~ ~ ~ {{Tags:["dh_aoe","dh_ad{i}"]}}')
    fn('boss/hit',f'execute if entity @s[tag=dh_ad{i},tag=!dh_big] as @a[distance=..3.6,gamemode=!creative,gamemode=!spectator] run damage @s {d} minecraft:magic',f'execute if entity @s[tag=dh_ad{i},tag=dh_big] as @a[distance=..7,gamemode=!creative,gamemode=!spectator] run damage @s {round(d*1.35,1)} minecraft:magic')
    js(f'data/daohang/advancements/boss{i}.json',{'criteria':{'k':{'trigger':'minecraft:player_killed_entity','conditions':{'entity':{'nbt':'{Tags:["dh_boss%d"]}'%i}}}},'rewards':{'function':f'daohang:boss/{i}/dead'}})
    fn(f'boss/{i}/dead',f'advancement revoke @s only daohang:boss{i}',f'tag @s add dh_f{i}',f'scoreboard players set #b{i} dh_b 0',f'scoreboard players set #c{i} dh_b 240',f'bossbar set daohang:b{i} players',f'execute as @e[tag=dh_min{i}] at @s run function daohang:vanish','tellraw @a '+J(['',t('★ ','gold'),{'selector':'@s','color':'yellow'},t(' และทีมปราบ ','white'),t(b[1],z[5],True),t(f' แห่ง{z[2]}สำเร็จ!','white')]),f'execute as @a[tag=dh_f{i}] at @s run function daohang:boss/{i}/reward',f'tag @a remove dh_f{i}')
    fn(f'boss/{i}/reward','title @s times 5 60 20','title @s subtitle '+J(t('ปราบ'+b[1]+'สำเร็จ','yellow')),'title @s title '+J(t('★ BOSS CLEAR ★','gold',True)),'playsound minecraft:ui.toast.challenge_complete master @s ~ ~ ~ 1 1','summon minecraft:firework_rocket ~ ~1 ~ {LifeTime:14,FireworksItem:{id:"minecraft:firework_rocket",Count:1b,tag:{Fireworks:{Explosions:[{Type:1b,Colors:[I;16766720,16777215]}]}}}}',f'loot give @s loot daohang:boss/{i}')
    W5=[('longsword','ดาบรุ่งอรุณ'),('greatsword','ดาบผ่าสวรรค์'),('spear','หอกมังกรฟ้า'),('dagger','เขี้ยวรัตติกาล'),('tachi','ทาจิซากุระโลหิต')];w,wn=W5[k%5]
    js(f'data/daohang/loot_tables/boss/{i}.json',{'type':'minecraft:generic','pools':[it('golden_apple',1,3),it('experience_bottle',4,10),it('diamond',2,3+i//3),it('enchanted_golden_apple',1,1,ch=.05*(1+i/4)),{'rolls':1,'conditions':[{'condition':'minecraft:random_chance','chance':round(.10+.02*i,2)}],'entries':[{'type':'minecraft:item','name':'epicfight:netherite_'+w,'functions':[{'function':'minecraft:set_nbt','tag':'{display:{Name:%s},Enchantments:[{id:"minecraft:sharpness",lvl:6s},{id:"minecraft:unbreaking",lvl:5s},{id:"minecraft:looting",lvl:3s}]}'%nm('✦ '+wn,'light_purple',True)}]}]}]})
fn('boss/scale','# ต้องมีมอด Pehkui (ถ้าไม่มี ฟังก์ชันนี้จะไม่โหลดเฉย ๆ)','scale set pehkui:base 1.6 @s')
js('data/daohang/tags/blocks/open.json',{'values':['minecraft:air','minecraft:cave_air','#minecraft:wool_carpets','minecraft:light']})
fn('boss/aoe','scoreboard players add @s dh_aoe 1');import math
for big,R,n in ((0,3.4,20),(1,6.8,36)):
    f=f'boss/ring{big}';fn('boss/aoe',f'execute if entity @s[tag={"" if big else "!"}dh_big] if predicate daohang:even run function daohang:{f}')
    for a in range(n):fn(f,f'particle minecraft:dust 1 0.1 0.05 1.4 ~{R*math.cos(a*2*math.pi/n):.2f} ~0.15 ~{R*math.sin(a*2*math.pi/n):.2f} 0 0 0 0 1 force')
js('data/daohang/predicates/even.json',{'condition':'minecraft:random_chance','chance':.5})
fn('boss/aoe','execute if score @s dh_aoe matches 1 run playsound minecraft:block.note_block.bell hostile @a[distance=..16] ~ ~ ~ 1 0.6','execute if score @s dh_aoe matches 34.. run function daohang:boss/boom')
fn('boss/boom','particle minecraft:explosion ~ ~0.5 ~ 1.2 0.2 1.2 0 8 force','particle minecraft:flame ~ ~0.3 ~ 1.4 0.3 1.4 0.05 40 force','playsound minecraft:entity.generic.explode hostile @a[distance=..24] ~ ~ ~ 0.7 1.2','function daohang:boss/hit','kill @s')
fn('uninstall','# ถอดระบบทั้งหมด','execute as @e[tag=dh_mob] at @s run function daohang:vanish','execute as @e[tag=dh_boss] at @s run function daohang:vanish','execute as @e[type=minecraft:villager,tag=dh_npc] at @s run function daohang:vanish',*[f'bossbar remove daohang:b{i}' for i in range(1,N+1)])
for n,l in F.items():
    p=f'{NS}/functions/{n}.mcfunction';os.makedirs(os.path.dirname(p),exist_ok=True);open(p,'w',encoding='utf8').write('\n'.join(x for x in l if x)+'\n')
js('pack.mcmeta',{'pack':{'pack_format':15,'description':'DAOHANG Realms 2.0.0'}});js('data/minecraft/tags/functions/load.json',{'values':['daohang:load']});js('data/minecraft/tags/functions/tick.json',{'values':['daohang:tick']})
print(len(F),'functions',sum(len(x) for x in F.values()),'lines')
