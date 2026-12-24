#!/usr/bin/env python3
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
fn('load','''scoreboard objectives add dh_t dummy
scoreboard objectives add dh_lv dummy "เลเวล"
scoreboard objectives add dh_exp dummy
scoreboard objectives add dh_need dummy
scoreboard objectives add dh_z dummy
scoreboard objectives add dh_zp dummy
scoreboard objectives add dh_b dummy
scoreboard objectives add dh_main dummy
scoreboard objectives add dh_q dummy
scoreboard objectives add dh_qn dummy
scoreboard objectives add dh_class dummy
scoreboard objectives add dh_kit dummy
scoreboard objectives add dh_hud dummy
scoreboard objectives add dh_kill dummy "มอนที่ปราบ"
scoreboard objectives add dh_death deathCount
scoreboard objectives add dh_act trigger
scoreboard objectives add dh_aoe dummy''')
for i in range(1,N+1):fn('load',f'scoreboard objectives add dh_c{i} dummy',f'bossbar add daohang:b{i} '+J({'text':'☠ '+Z[i-1][8][1],'color':Z[i-1][5],'bold':True}),f'bossbar set daohang:b{i} color red',f'bossbar set daohang:b{i} style notched_10',f'execute unless score #b{i} dh_b matches 0.. run scoreboard players set #b{i} dh_b 0',f'execute unless score #c{i} dh_b matches 0.. run scoreboard players set #c{i} dh_b 0')
for n in (4,5,2,12,40,16):fn('load',f'scoreboard players set #{n} dh_t {n}') if n!=16 else None
fn('load','scoreboard players set #hundred dh_t 100','scoreboard players set #mul dh_t 1103515245','execute unless score #seed dh_t matches ..2147483647 run scoreboard players set #seed dh_t 271828','execute unless score #tk dh_t matches 0.. run scoreboard players set #tk dh_t 0','execute unless score #sec dh_t matches 0.. run scoreboard players set #sec dh_t 0')
fn('tick','scoreboard players add #tk dh_t 1','execute if score #tk dh_t matches 20.. run function daohang:second','execute as @a[scores={dh_act=1..}] at @s run function daohang:act','execute as @e[type=minecraft:marker,tag=dh_aoe] at @s run function daohang:boss/aoe')
fn('rand','# #r = 0..99','scoreboard players operation #seed dh_t *= #mul dh_t','scoreboard players add #seed dh_t 12345','scoreboard players operation #r dh_t = #seed dh_t','scoreboard players operation #r dh_t /= #div dh_t','scoreboard players operation #r dh_t %= #hundred dh_t')
fn('load','scoreboard players set #div dh_t 65536','scoreboard objectives modify dh_act displayname "DAOHANG"')
fn('second','scoreboard players set #tk dh_t 0','scoreboard players add #sec dh_t 1','execute if score #sec dh_t matches 60.. run scoreboard players set #sec dh_t 0',
 'tag @a remove dh_in',OW+f'run tag @a[{BOX}] add dh_in','execute as @e[type=minecraft:player,scores={dh_death=1..}] run function daohang:player/respawn',
 'execute as @a[tag=dh_in] at @s run function daohang:player/second',
 'scoreboard players operation #m3 dh_t = #sec dh_t','scoreboard players set #three dh_t 3','scoreboard players operation #m3 dh_t %= #three dh_t',
 'execute store result score #mobs dh_t if entity @e[tag=dh_mob]',
 'execute if score #m3 dh_t matches 0 as @a[tag=dh_in,tag=!dh_safe,gamemode=!creative,gamemode=!spectator] at @s run function daohang:mob/try',
 'execute if score #m3 dh_t matches 1 as @a[tag=dh_in,tag=dh_safe] at @s run function daohang:safe/clean',
 'execute if score #m3 dh_t matches 2 if entity @a[tag=dh_in] in minecraft:overworld run function daohang:npc/check')
for i in range(1,N+1):fn('second',f'execute if score #c{i} dh_b matches 1.. run scoreboard players remove #c{i} dh_b 1')
fn('second','execute if entity @a[tag=dh_in] in minecraft:overworld run function daohang:boss/second')
# ---------- ผู้เล่น
fn('player/init','scoreboard players set @s dh_lv 1','scoreboard players set @s dh_exp 0','scoreboard players set @s dh_main 1','scoreboard players set @s dh_q 0','scoreboard players set @s dh_qn 0','scoreboard players set @s dh_class 0','scoreboard players set @s dh_hud 1','scoreboard players set @s dh_z -1','scoreboard players set @s dh_kill 0','function daohang:stats/apply','function daohang:ui/welcome')
fn('player/respawn','scoreboard players set @s dh_death 0','execute if score @s dh_lv matches 1.. run function daohang:stats/apply')
fn('player/second','execute unless score @s dh_lv matches 1.. run function daohang:player/init','scoreboard players enable @s dh_act','function daohang:zone/find','execute if score @s dh_hud matches 1 run function daohang:hud/show')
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
def ent(i,th,en,lv,c):fn('zone/enter',f'execute if score @s dh_z matches {i} run title @s subtitle '+J([t(en,'gray'),t('  ◆  ','dark_gray'),t(lv,'yellow')]),f'execute if score @s dh_z matches {i} run title @s title '+J(t('❖ '+th+' ❖',c,True)))
ent(0,'ทะเลแห่งเรล์ม','Realm Sea','เดินทางระวังตัว','blue');ent(14,'มหานครออเรเลีย','Aurelia','เขตปลอดภัย','gold')
for k,z in enumerate(Z):ent(k+1,z[2],z[1],f'มอนสเตอร์ Lv.{z[3]}–{z[4]}',z[5])
fn('zone/enter','playsound minecraft:block.amethyst_block.chime master @s ~ ~ ~ 1 0.8')
# HUD
fn('hud/show','scoreboard players operation @s dh_need = @s dh_lv','scoreboard players operation @s dh_need *= #12 dh_t','scoreboard players operation @s dh_need += #40 dh_t')
base=[t('Lv.','gold',True),sc('@s','dh_lv','gold'),t('  EXP ','aqua'),sc('@s','dh_exp','aqua'),t('/','gray'),sc('@s','dh_need','gray')]
fn('hud/show','execute if score @s dh_qn matches 1.. run title @s actionbar '+J(['']+base+[t('   ⚔ ล่าอีก ','yellow'),sc('@s','dh_qn','yellow'),t(' ตัว','yellow')]),'execute unless score @s dh_qn matches 1.. if entity @s[tag=dh_safe] run title @s actionbar '+J(['']+base+[t('   ✚ เขตปลอดภัย','green')]),'execute unless score @s dh_qn matches 1.. unless entity @s[tag=dh_safe] run title @s actionbar '+J(['']+base))
# เลเวล
fn('player/gain','# #e = EXP, #zl = เลเวลสูงสุดของเขต','scoreboard players operation #lim dh_t = #zl dh_t','scoreboard players add #lim dh_t 12','execute if score @s dh_lv > #lim dh_t run scoreboard players operation #e dh_t /= #4 dh_t','execute if score @s dh_lv matches ..99 run scoreboard players operation @s dh_exp += #e dh_t','function daohang:player/check')
fn('player/check','scoreboard players operation @s dh_need = @s dh_lv','scoreboard players operation @s dh_need *= #12 dh_t','scoreboard players operation @s dh_need += #40 dh_t','execute if score @s dh_lv matches ..99 if score @s dh_exp >= @s dh_need run function daohang:player/levelup')
fn('player/levelup','scoreboard players operation @s dh_exp -= @s dh_need','scoreboard players add @s dh_lv 1','execute if score @s dh_lv matches 100.. run scoreboard players set @s dh_exp 0','function daohang:stats/apply','effect give @s minecraft:regeneration 5 2 true','title @s times 5 35 15','title @s subtitle '+J([t('เลเวล ','yellow'),sc('@s','dh_lv','gold')]),'title @s title '+J(t('✦ LEVEL UP ✦','gold',True)),'execute at @s run playsound minecraft:entity.player.levelup player @a[distance=..16] ~ ~ ~ 1 1','execute at @s run particle minecraft:totem_of_undying ~ ~1 ~ 0.5 0.9 0.5 0.35 50','function daohang:player/check')
fn('player/share','scoreboard players operation #e dh_t = #s dh_t','function daohang:player/gain')
U=lambda n:f'da0{n:05x}-0000-4000-8000-0000000000{n:02x}'
at=lambda a,n,name,v,op:[f'attribute @s minecraft:generic.{a} modifier remove {U(n)}']+([f'attribute @s minecraft:generic.{a} modifier add {U(n)} "{name}" {v} {op}'] if v else [])
for k in range(21):
    fn('stats/apply',f'execute if score @s dh_lv matches {k*5}..{k*5+4} run function daohang:stats/t{k}');fn(f'stats/t{k}',*at('max_health',1,'daohang level',2*k,'add'),*at('attack_damage',2,'daohang level',round(.075*k,3),'multiply_base'))
CL=[('นักดาบ','Blade Master','โจมตี +10%','iron_longsword','aqua',dict(attack_damage=(.10,'multiply_base'))),('เบอร์เซิร์กเกอร์','Berserker','โจมตี +18% พลังชีวิต −4','iron_greatsword','red',dict(attack_damage=(.18,'multiply_base'),max_health=(-4,'add'))),('นักหอก','Lancer','โจมตี +6% วิ่งเร็ว +5%','iron_spear','blue',dict(attack_damage=(.06,'multiply_base'),movement_speed=(.05,'multiply_base'))),('นักฆ่าเงา','Shadow','วิ่งเร็ว +12% โจมตี +4%','iron_dagger','dark_purple',dict(movement_speed=(.12,'multiply_base'),attack_damage=(.04,'multiply_base'))),('ผู้พิทักษ์','Guardian','พลังชีวิต +8 เกราะ +4 ไม่กระเด็นง่าย','iron_sword','gold',dict(max_health=(8,'add'),armor=(4,'add'),knockback_resistance=(.3,'add')))]
AT=['max_health','attack_damage','movement_speed','armor','knockback_resistance']
fn('stats/apply','execute if score @s dh_class matches 1.. run function daohang:stats/class')
for i,c in enumerate(CL,1):
    fn('stats/class',f'execute if score @s dh_class matches {i} run function daohang:stats/c{i}')
    for q,a in enumerate(AT):v=c[5].get(a,(0,''));fn(f'stats/c{i}',*at(a,16+q,'daohang class',v[0],v[1]))
    kit='minecraft:iron_sword' if i==5 else 'epicfight:'+c[3]
    fn(f'class/set{i}',f'scoreboard players set @s dh_class {i}','function daohang:stats/apply','execute unless score @s dh_kit matches 1.. run function daohang:class/kit'+str(i),tell('@s',t('✦ อาชีพของคุณ: ','gray'),t(c[0],c[4],True),t(f' ({c[1]}) ','gray'),t(c[2],'green')),'playsound minecraft:item.armor.equip_netherite player @s ~ ~ ~ 1 1')
    fn(f'class/kit{i}','scoreboard players set @s dh_kit 1',f'give @s {kit}{{display:{{Name:{nm("อาวุธฝึกหัดของ"+c[0],c[4])}}},Enchantments:[{{id:"minecraft:unbreaking",lvl:3s}}]}} 1',*( [f'give @s minecraft:shield 1'] if i==5 else []),'give @s minecraft:iron_chestplate 1','give @s minecraft:iron_boots 1','give @s minecraft:cooked_beef 16')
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
hp=lambda l:round(16+l*2.2);dm=lambda l:round(2.5+l*.16,1);ex=lambda l:round(10+l*1.3)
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
        lo,hi=[(0,34),(35,64),(65,93)][q];fn(f'mob/z{i}',f'execute if score #r dh_t matches {lo}..{hi} run '+mob(m[0],f'Lv.{lv[q]} {m[1]}',m[2],m[3],lv[q],['dh_mob','dh_new',f'dh_k{i}'],hp(lv[q]),dm(lv[q]),'white',f',DeathLootTable:"daohang:mob/z{i}"'))
    m=z[7][0];l=z[4]+2;fn(f'mob/z{i}',f'execute if score #r dh_t matches 94.. run '+mob(m[0],f'★ Lv.{l} {m[1]}ชั้นยอด',m[2],m[3],l,['dh_mob','dh_new',f'dh_e{i}'],hp(l)*3,round(dm(l)*1.3,1),'gold',f',Glowing:1b,DeathLootTable:"daohang:mob/e{i}"'))
    c=1+i//4;L(f'mob/z{i}',it('gold_nugget',c,c+2,COIN),it('cooked_beef',1,2,ch=.08),it('experience_bottle',1,1,ch=.05))
    L(f'mob/e{i}',it('gold_nugget',8+2*i,14+3*i,COIN),it('amethyst_shard',1,1,CRY,ch=.2),it('golden_apple',1,1,ch=.4))
    for kind,e in (('k',ex(lv[1])),('e',ex(l)*5)):
        js(f'data/daohang/advancements/{kind}{i}.json',{'criteria':{'k':{'trigger':'minecraft:player_killed_entity','conditions':{'entity':{'nbt':'{Tags:["dh_%s%d"]}'%(kind,i)}}}},'rewards':{'function':f'daohang:kill/{kind}{i}'}})
        fn(f'kill/{kind}{i}',f'advancement revoke @s only daohang:{kind}{i}',f'scoreboard players set #e dh_t {e}',f'scoreboard players set #zl dh_t {z[4]}',f'scoreboard players set #k dh_t {i}','function daohang:kill/any')
fn('kill/any','scoreboard players operation #s dh_t = #e dh_t','scoreboard players operation #s dh_t *= #2 dh_t','scoreboard players operation #s dh_t /= #5 dh_t','scoreboard players add @s dh_kill 1','execute if score @s dh_qn matches 1.. if score @s dh_q = #k dh_t run function daohang:quest/count','tag @s add dh_kme','function daohang:player/gain','execute at @s as @a[tag=dh_in,tag=!dh_kme,distance=..24,gamemode=!spectator] run function daohang:player/share','tag @s remove dh_kme')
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
# ---------- เควสต์ล่า
fn('quest/count','scoreboard players remove @s dh_qn 1','execute if score @s dh_qn matches ..0 run function daohang:quest/done')
fn('quest/done','scoreboard players set @s dh_qn 0','title @s times 5 40 15','title @s subtitle '+J(t('รับรางวัลแล้ว คุยกับหัวหน้ากิลด์เพื่อรับงานใหม่','gray')),'title @s title '+J(t('⚔ ล่าสำเร็จ!','green',True)),'playsound minecraft:ui.toast.challenge_complete master @s ~ ~ ~ 0.8 1.2')
for k,z in enumerate(Z):
    i=k+1;e=ex((z[3]+z[4])//2)*7;co=12+i*5
    fn('quest/done',f'execute if score @s dh_q matches {i} run function daohang:quest/r{i}');fn(f'quest/r{i}',f'give @s minecraft:gold_nugget{COIN} {co}',tell('@s',t('⚔ ภารกิจล่าสำเร็จ ','green',True),t(f'+{e} EXP  +{co} เหรียญเรล์ม','yellow'),t('  '),t('[รับงานเขตนี้อีก]','aqua',True,f'/trigger dh_act set {20+i}',t('ล่ามอน 12 ตัว'))),f'scoreboard players set #zl dh_t {z[4]}',f'scoreboard players set #e dh_t {e}','function daohang:player/gain')
    fn(f'quest/take{i}',f'scoreboard players set @s dh_q {i}','scoreboard players set @s dh_qn 12',tell('@s',t('⚔ รับภารกิจ: ','yellow',True),t(f'ปราบมอนสเตอร์ใน{z[2]} 12 ตัว ',z[5]),t(f'(Lv.{z[3]}–{z[4]})','gray')),'playsound minecraft:item.book.page_turn master @s ~ ~ ~ 1 1')
# ---------- UI
line='tellraw @s '+J(t('━━━━━━━━━━━━━━━━━━━━━━','dark_aqua'));btn=lambda s,a,c,h:t(f'[{s}]',c,True,f'/trigger dh_act set {a}',t(h))
menu=['',btn('เนื้อเรื่องหลัก',1,'gold','ดูเป้าหมายถัดไป'),t(' '),btn('ภารกิจล่า',2,'yellow','รับงานล่ามอนตามเลเวล'),t(' '),btn('อาชีพ',3,'aqua','เลือกหรือเปลี่ยนอาชีพ'),t('\n'),btn('สถานะ',5,'green','เลเวลและความคืบหน้า'),t(' '),btn('ตั้งจุดเกิด',4,'light_purple','เกิดที่มหานครเมื่อตาย (กดตอนอยู่ในมหานคร)'),t(' '),btn('เปิด/ปิดแถบ EXP',6,'gray','แถบเหนือช่องของ')]
fn('ui/menu',line,'tellraw @s '+J(menu),line)
fn('ui/welcome',line,tell('@s',t('ยินดีต้อนรับสู่ ','white'),t('DAOHANG Realms','gold',True)),tell('@s',t('พิชิตบอส 12 ดินแดน แล้วขึ้นวิมานเจ็ดชั้นไปล้มผู้ครองวิมาน','gray')),tell('@s',t('เริ่มจากเลือกอาชีพ แล้วเดินผ่านซุ้มวาร์ปไป ','gray'),t('อาณาจักรนภา (Lv.1–10)','aqua')),'tellraw @s '+J(menu),line)
fn('ui/class',line,tell('@s',t('เลือกอาชีพ ','gold',True),t('(เปลี่ยนได้ตลอด ชุดเริ่มต้นได้ครั้งเดียว)','gray')))
for i,c in enumerate(CL,1):fn('ui/class',tell('@s',btn(c[0],10+i,c[4],'กดเพื่อเลือก'),t(' '+c[2],'gray')))
fn('ui/class',line)
fn('ui/hunt',line,tell('@s',t('ภารกิจล่า 12 ตัว ','yellow',True),t('เลือกเขตที่ใกล้เลเวลคุณ','gray')))
for a in range(0,N,2):fn('ui/hunt',tell('@s',*[x for k in range(a,min(a+2,N)) for x in (btn(f'Lv.{Z[k][3]} {Z[k][2]}',21+k,Z[k][5],f'มอน Lv.{Z[k][3]}–{Z[k][4]}'),t(' '))]))
fn('ui/hunt',line)
fn('ui/main',line,tell('@s',t('เนื้อเรื่องหลัก ','gold',True),t('บทที่ ','gray'),sc('@s','dh_main','gold'),t('/13','gray')))
for k,z in enumerate(Z):
    way='เข้าซุ้มวาร์ป '+z[1]+' ที่ลานมหานคร แล้วขึ้น'+('บันไดวนกลางวิมานไปชั้นบนสุด' if k==12 else 'หอบอสไปชั้นบนสุด');g=G[k]
    fn('ui/main',f'execute if score @s dh_main matches {k+1} run '+tell('@s',t('ปราบ ','white'),t(z[8][1],z[5],True),t(f' Lv.{z[4]+3}\n','yellow'),t(way,'gray'),t(f"\nพิกัด {g['bc'][0]} {g['bc'][2]}",'dark_gray')))
fn('ui/main','execute if score @s dh_main matches 14.. run '+tell('@s',t('คุณคือผู้พิชิต DAOHANG Realms แล้ว ท้าบอสซ้ำเพื่อเก็บผลึกได้','gold')),line)
fn('ui/status',line,tell('@s',t('Lv.','gold',True),sc('@s','dh_lv','gold'),t('   EXP ','aqua'),sc('@s','dh_exp','aqua'),t('/','gray'),sc('@s','dh_need','gray'),t('   ปราบแล้ว ','red'),sc('@s','dh_kill','red'),t(' ตัว','red')),*[f'execute if score @s dh_class matches {i} run '+tell('@s',t('อาชีพ ','gray'),t(c[0],c[4],True),t('  '+c[2],'green')) for i,c in enumerate(CL,1)],line)
fn('act','scoreboard players operation #a dh_t = @s dh_act','scoreboard players set @s dh_act 0','execute if entity @s[tag=dh_in] run function daohang:act_run','execute unless entity @s[tag=dh_in] run '+tell('@s',t('ใช้ได้เฉพาะตอนอยู่ในแมพ DAOHANG Realms','red')))
A=lambda n,c:fn('act_run',f'execute if score #a dh_t matches {n} run {c}')
A(1,'function daohang:ui/main');A(2,'function daohang:ui/hunt');A(3,'function daohang:ui/class');A(4,'function daohang:ui/bind');A(5,'function daohang:ui/status');A(6,'function daohang:ui/hud');A(9,'function daohang:ui/menu')
for i in range(1,6):A(10+i,f'function daohang:class/set{i}')
for i in range(1,N+1):A(20+i,f'function daohang:quest/take{i}')
fn('ui/bind','execute if score @s dh_z matches 14 in minecraft:overworld run spawnpoint @s -8704 67 -1900','execute if score @s dh_z matches 14 run '+tell('@s',t('ตั้งจุดเกิดที่มหานครออเรเลียแล้ว','light_purple')),'execute unless score @s dh_z matches 14 run '+tell('@s',t('ต้องอยู่ในมหานครออเรเลียก่อน','red')))
fn('ui/hud','scoreboard players add @s dh_hud 1','execute if score @s dh_hud matches 2.. run scoreboard players set @s dh_hud 0')
# ---------- NPC
EC=lambda n:'{id:"minecraft:gold_nugget",Count:%db,tag:%s}'%(n,COIN);CR=lambda n:'{id:"minecraft:amethyst_shard",Count:%db,tag:%s}'%(n,CRY)
def item(id,n=1,name=None,c='white',en=(),tag=''):
    p=[]
    if name:p.append('display:{Name:%s}'%nm(name,c))
    if en:p.append('Enchantments:['+','.join('{id:"minecraft:%s",lvl:%ds}'%e for e in en)+']')
    if tag:p.append(tag)
    return '{id:"%s",Count:%db%s}'%(id if ':' in id else 'minecraft:'+id,n,',tag:{'+','.join(p)+'}' if p else '')
def tr(cost,sell,b=None):
    if isinstance(cost,int):
        a=EC(min(cost,64));b=EC(cost-64) if cost>64 else b
    else:a=cost
    return '{maxUses:9999999,uses:0,xp:0,rewardExp:0b,priceMultiplier:0f,specialPrice:0,demand:0,buy:%s,%ssell:%s}'%(a,'buyB:'+b+',' if b else '',sell)
P=lambda e,n,c,co,cnt=1,k='potion':tr(co,item(k,cnt,n,c,tag='Potion:"minecraft:%s"'%e))
gear=[]
for nmn,mat,en,co,c in (('นักผจญภัย','iron',(('protection',1),('unbreaking',2)),10,'white'),('อัศวิน','diamond',(('protection',1),('unbreaking',2)),34,'aqua'),('เรล์ม','netherite',(('protection',2),('unbreaking',3)),84,'gold')):
    for p,w,x in (('helmet','หมวก',0),('chestplate','เกราะ',6),('leggings','สนับขา',4),('boots','รองเท้า',0)):gear.append(tr(co+x,item(f'{mat}_{p}',1,w+nmn,c,en)))
weap=[]
for mat,nmn,sh,co,c in (('iron','นักผจญภัย',1,10,'white'),('diamond','อัศวิน',2,36,'aqua'),('netherite','เรล์ม',3,90,'gold')):
    for w,th in (('longsword','ดาบยาว'),('greatsword','ดาบใหญ่'),('spear','หอก'),('dagger','มีดสั้น'),('tachi','ทาจิ')):weap.append(tr(co,item(f'epicfight:{mat}_{w}',1,th+nmn,c,(('sharpness',sh),('unbreaking',3)))))
weap.append(tr(4,item('arrow',16)));weap.append(tr(14,item('bow',1,'ธนูพราน','green',(('power',2),('unbreaking',3)))))
leg=[tr(CR(3),item('epicfight:netherite_'+w,1,'✦ '+n,'light_purple',(('sharpness',6),('unbreaking',5),('looting',3))),EC(40)) for w,n in (('longsword','ดาบรุ่งอรุณ'),('greatsword','ดาบผ่าสวรรค์'),('spear','หอกมังกรฟ้า'),('dagger','เขี้ยวรัตติกาล'),('tachi','ทาจิซากุระโลหิต'))]+[tr(CR(3),item('bow',1,'✦ ธนูดาราจักร','light_purple',(('power',6),('infinity',1),('unbreaking',5))),EC(40)),tr(CR(4),item('elytra',1,'✦ ปีกแห่งวิมาน','light_purple',(('unbreaking',5),('mending',1))),EC(60)),tr(CR(1),item('enchanted_golden_apple',1),EC(20)),tr(CR(1),item('totem_of_undying',1),EC(30))]
food=[tr(1,item('bread',4)),tr(2,item('cooked_beef',4)),tr(2,item('baked_potato',6)),tr(5,item('golden_carrot',6)),tr(8,item('golden_apple',1)),tr(1,item('torch',16)),tr(3,item('ender_pearl',2)),tr(6,item('saddle',1))]
pot=[P('healing','ยาฟื้นพลัง','red',3),P('strong_healing','ยาฟื้นพลังเข้มข้น','red',6),P('regeneration','ยาฟื้นฟูต่อเนื่อง','light_purple',6),P('strength','ยาพลังโจมตี','gold',8),P('swiftness','ยาวิ่งเร็ว','aqua',5),P('fire_resistance','ยากันไฟ','gold',6),P('night_vision','ยามองกลางคืน','blue',4),P('water_breathing','ยาหายใจใต้น้ำ','dark_aqua',4),P('strong_healing','ยาฟื้นพลังหมู่','red',9,1,'splash_potion')]
NPC=[('guild','หัวหน้ากิลด์ อาเรีย','คลิกเพื่อรับเควสต์','cleric','plains',(-8704,67,-1915),None),('trainer','ครูฝึก เรเวน','คลิกเพื่อเลือกอาชีพ','weaponsmith','snow',(-8699,67,-1915),None),('smith','ช่างตีเหล็ก กราฟ','อาวุธ','toolsmith','plains',(-8708,67,-1915),weap),('armor','ช่างเกราะ ฮิลด้า','ชุดเกราะ','armorer','taiga',(-8718,67,-1918),gear),('potion','นักปรุงยา ลูเมีย','ยา','cleric','swamp',(-8691,67,-1917),pot),('food','พ่อค้า โทบี้','เสบียง','butcher','savanna',(-8722,67,-1919),food),('legend','ช่างตำนาน โอริออน','แลกผลึกบอส','mason','desert',(-8684,67,-1921),leg)]
for k,z in enumerate(Z[:-1]):
    g=G[k];NPC.append((f'z{k+1}','ผู้คุมดินแดน '+z[2],'คลิกเพื่อรับงานล่า','librarian','plains',(g['tx']-6,g['ty']+1,g['tz']+14),None))
for n,name,sub,prof,ty,(x,y,z),rec in NPC:
    pos=f'positioned {x}.5 {y} {z}.5'
    fn('npc/check',f'execute {pos} if entity @a[distance=..32] if loaded ~ ~ ~ run function daohang:npc/{n}/check')
    fn(f'npc/{n}/check',f'execute store result score #n dh_t if entity @e[type=minecraft:villager,tag=dh_npc_{n}]','execute if score #n dh_t matches 0 run scoreboard players add #w_'+n+' dh_t 1','execute if score #n dh_t matches 1.. run scoreboard players set #w_'+n+' dh_t 0',f'execute if score #w_{n} dh_t matches 2.. run function daohang:npc/{n}/spawn',f'execute if score #n dh_t matches 2.. run function daohang:npc/{n}/dedupe')
    fn(f'npc/{n}/dedupe',f'execute as @e[type=minecraft:villager,tag=dh_npc_{n},limit=1,sort=furthest] at @s run function daohang:vanish')
    fn(f'npc/{n}/spawn',f'scoreboard players set #w_{n} dh_t 0','summon minecraft:villager ~ ~ ~ {Tags:["dh_npc","dh_npc_%s"],NoAI:1b,Invulnerable:1b,Silent:1b,PersistenceRequired:1b,Rotation:[0f,0f],CustomNameVisible:1b,CustomName:%s,VillagerData:{profession:"minecraft:%s",level:5,type:"minecraft:%s"},Xp:0,Offers:{Recipes:[%s]}}'%(n,"'"+J([{'text':name,'color':'yellow','bold':True},{'text':'  '+sub,'color':'gray','bold':False}])+"'",prof,ty,','.join(rec or [])))
    if rec is None:
        js(f'data/daohang/advancements/talk_{n}.json',{'criteria':{'t':{'trigger':'minecraft:player_interacted_with_entity','conditions':{'item':{},'entity':{'nbt':'{Tags:["dh_npc_%s"]}'%n}}}},'rewards':{'function':f'daohang:talk/{n}'}})
        fn(f'talk/{n}',f'advancement revoke @s only daohang:talk_{n}','playsound minecraft:entity.villager.yes neutral @s ~ ~ ~ 0.8 1')
fn('npc/reset','# ใช้เมื่ออยากล้าง NPC แล้วให้เกิดใหม่','execute as @e[type=minecraft:villager,tag=dh_npc] at @s run function daohang:vanish')
fn('talk/guild',tell('@s',t('อาเรีย: ','yellow',True),t('ยินดีต้อนรับนักผจญภัย วันนี้จะรับงานอะไรดี?')),'function daohang:ui/menu');fn('talk/trainer',tell('@s',t('เรเวน: ','yellow',True),t('แสดงให้ข้าเห็นว่าเจ้าจะเดินเส้นทางไหน')),'function daohang:ui/class')
for k,z in enumerate(Z[:-1]):fn(f'talk/z{k+1}',tell('@s',t('ผู้คุมดินแดน: ','yellow',True),t(f'{z[2]}มีมอนสเตอร์ Lv.{z[3]}–{z[4]} ออกอาละวาด ช่วยเราหน่อย ')),tell('@s',btn('รับงานล่า 12 ตัว',21+k,'yellow','รับภารกิจ'),t(' '),t(f'บอสของที่นี่: {z[8][1]} (Lv.{z[4]+3}) อยู่ชั้นบนสุดของหอบอส','red')))
# ---------- บอส
for k,z in enumerate(Z):
    i=k+1;g=G[k];b=z[8];l=z[4]+3;H=min(1000,round(180+l*8.2));bx,by,bz=g['boss'];cx,cy,cz=g['bc'];R=g['br']
    fn('boss/second',f'execute if score #b{i} dh_b matches 0 if score #c{i} dh_b matches ..0 positioned {cx} {cy} {cz} if entity @a[distance=..{R},gamemode=!creative,gamemode=!spectator] run function daohang:boss/{i}/start',f'execute if score #b{i} dh_b matches 1 positioned {cx} {cy} {cz} run function daohang:boss/{i}/fight')
    fn(f'boss/{i}/start',f'scoreboard players set #b{i} dh_b 1',f'scoreboard players set #i{i} dh_b 0',f'scoreboard players set #p{i} dh_b 1',f'scoreboard players set #s{i} dh_b 0',f'execute as @e[tag=dh_boss{i}] at @s run function daohang:vanish',f'execute positioned {bx}.5 {by} {bz}.5 run '+mob(b[0],f'☠ Lv.{l} {b[1]}',b[2],b[3],l,['dh_boss',f'dh_boss{i}'],H,round(dm(l)*1.25,1),z[5],',PersistenceRequired:1b,DeathLootTable:"minecraft:empty"',True,1),
      f'execute as @e[tag=dh_boss{i},limit=1] run function daohang:boss/scale',f'execute store result score #n dh_t if entity @a[distance=..{R+4},gamemode=!spectator]',
      *[f'execute if score #n dh_t matches {a} run effect give @e[tag=dh_boss{i}] minecraft:resistance infinite {v} true' for a,v in (('3..5',0),('6..9',1),('10..',2))],
      f'bossbar set daohang:b{i} max {H}',f'bossbar set daohang:b{i} value {H}',f'title @a[distance=..{R+4}] times 10 50 20',f'title @a[distance=..{R+4}] subtitle '+J(t(f'Lv.{l}  หลบวงแดงให้ทัน!','red')),f'title @a[distance=..{R+4}] title '+J(t('☠ '+b[1],z[5],True)),f'playsound minecraft:entity.wither.spawn hostile @a[distance=..{R+10}] ~ ~ ~ 0.7 0.9',tell('@a[tag=dh_in]',t('☠ มีผู้ท้าทาย ','red'),t(b[1],z[5],True),t(f' แห่ง{z[2]}','gray')))
    fn(f'boss/{i}/fight',f'tag @a[tag=dh_f{i}] remove dh_f{i}',f'tag @a[distance=..{R+8},gamemode=!spectator] add dh_f{i}',f'bossbar set daohang:b{i} players @a[tag=dh_f{i}]',f'execute store result score #h dh_t run data get entity @e[tag=dh_boss{i},limit=1] Health',f'execute if entity @e[tag=dh_boss{i}] store result bossbar daohang:b{i} value run scoreboard players get #h dh_t',
      f'execute if entity @a[tag=dh_f{i}] if entity @e[tag=dh_boss{i}] run scoreboard players set #i{i} dh_b 0',f'execute unless entity @a[tag=dh_f{i}] run scoreboard players add #i{i} dh_b 1',f'execute unless entity @e[tag=dh_boss{i}] run scoreboard players add #i{i} dh_b 1',f'execute if score #i{i} dh_b matches 20.. run function daohang:boss/{i}/reset',
      f'execute as @e[tag=dh_boss{i}] unless entity @s[distance=..{R+3}] run tp @s {bx}.5 {by} {bz}.5',f'execute if score #p{i} dh_b matches 1 if score #h dh_t matches 1..{H//2} run function daohang:boss/{i}/rage',
      f'scoreboard players add #s{i} dh_b 1',f'execute if score #s{i} dh_b matches 5.. if entity @a[tag=dh_f{i}] as @e[tag=dh_boss{i},limit=1] at @s run function daohang:boss/{i}/skill')
    fn(f'boss/{i}/reset',f'scoreboard players set #b{i} dh_b 0',f'scoreboard players set #c{i} dh_b 15',f'execute as @e[tag=dh_boss{i}] at @s run function daohang:vanish',f'bossbar set daohang:b{i} players',f'tag @a remove dh_f{i}')
    fn(f'boss/{i}/rage',f'scoreboard players set #p{i} dh_b 2',f'effect give @e[tag=dh_boss{i}] minecraft:speed infinite 0 true',f'effect give @e[tag=dh_boss{i}] minecraft:strength infinite 0 true',f'execute as @e[tag=dh_boss{i}] at @s run particle minecraft:explosion_emitter ~ ~1 ~',f'title @a[tag=dh_f{i}] times 5 30 10',f'title @a[tag=dh_f{i}] subtitle '+J(t(b[1]+' โกรธแล้ว','red')),f'title @a[tag=dh_f{i}] title '+J(t('⚠ PHASE 2','dark_red',True)),f'playsound minecraft:entity.ender_dragon.growl hostile @a[tag=dh_f{i}] ~ ~ ~ 0.7 1')
    d=round(4+l*.12,1);fn(f'boss/{i}/skill',f'scoreboard players set #s{i} dh_b 0',f'execute if score #p{i} dh_b matches 2 run scoreboard players set #s{i} dh_b 2','function daohang:rand',f'execute if score #r dh_t matches 0..44 at @a[tag=dh_f{i},limit=5,sort=random] run summon minecraft:marker ~ ~ ~ {{Tags:["dh_aoe","dh_ad{i}"]}}',f'execute if score #r dh_t matches 45..69 run summon minecraft:marker ~ ~ ~ {{Tags:["dh_aoe","dh_big","dh_ad{i}"]}}',f'execute if score #r dh_t matches 70..84 run function daohang:boss/{i}/minion',f'execute if score #r dh_t matches 85.. at @a[tag=dh_f{i},limit=1,sort=furthest] run function daohang:boss/{i}/dash')
    m=z[7][0];fn(f'boss/{i}/minion',f'execute store result score #n dh_t if entity @e[tag=dh_min{i}]',*[f'execute if score #n dh_t matches ..5 positioned ~{q} ~ ~ run '+mob(m[0],f'Lv.{z[3]} บริวาร{m[1]}',m[2],m[3],z[3],[f'dh_min{i}','dh_minion'],hp(z[3])//2,dm(z[3]),'gray',',DeathLootTable:"minecraft:empty"') for q in (2,-2)],'playsound minecraft:entity.evoker.prepare_summon hostile @a[distance=..30] ~ ~ ~ 1 1')
    fn(f'boss/{i}/dash',f'execute positioned ^ ^ ^-2 if block ~ ~ ~ #daohang:open if block ~ ~1 ~ #daohang:open run tp @e[tag=dh_boss{i},limit=1] ~ ~ ~',f'particle minecraft:portal ~ ~1 ~ 0.6 1 0.6 0.4 80','playsound minecraft:entity.enderman.teleport hostile @a[distance=..30] ~ ~ ~ 1 0.7',f'summon minecraft:marker ~ ~ ~ {{Tags:["dh_aoe","dh_ad{i}"]}}')
    fn('boss/hit',f'execute if entity @s[tag=dh_ad{i},tag=!dh_big] as @a[distance=..3.6,gamemode=!creative,gamemode=!spectator] run damage @s {d} minecraft:magic',f'execute if entity @s[tag=dh_ad{i},tag=dh_big] as @a[distance=..7,gamemode=!creative,gamemode=!spectator] run damage @s {round(d*1.35,1)} minecraft:magic')
    js(f'data/daohang/advancements/boss{i}.json',{'criteria':{'k':{'trigger':'minecraft:player_killed_entity','conditions':{'entity':{'nbt':'{Tags:["dh_boss%d"]}'%i}}}},'rewards':{'function':f'daohang:boss/{i}/dead'}})
    fn(f'boss/{i}/dead',f'advancement revoke @s only daohang:boss{i}',f'tag @s add dh_f{i}',f'scoreboard players set #b{i} dh_b 0',f'scoreboard players set #c{i} dh_b 240',f'bossbar set daohang:b{i} players',f'execute as @e[tag=dh_min{i}] at @s run function daohang:vanish','tellraw @a '+J(['',t('★ ','gold'),{'selector':'@s','color':'yellow'},t(' และทีมปราบ ','white'),t(b[1],z[5],True),t(f' แห่ง{z[2]}สำเร็จ!','white')]),f'execute as @a[tag=dh_f{i}] at @s run function daohang:boss/{i}/reward',f'tag @a remove dh_f{i}')
    e=ex(l)*14;co=30+i*8;fn(f'boss/{i}/reward','title @s times 5 60 20','title @s subtitle '+J(t(f'+{e} EXP  +{co} เหรียญเรล์ม','yellow')),'title @s title '+J(t('★ BOSS CLEAR ★','gold',True)),'playsound minecraft:ui.toast.challenge_complete master @s ~ ~ ~ 1 1','summon minecraft:firework_rocket ~ ~1 ~ {LifeTime:14,FireworksItem:{id:"minecraft:firework_rocket",Count:1b,tag:{Fireworks:{Explosions:[{Type:1b,Colors:[I;16766720,16777215]}]}}}}',f'loot give @s loot daohang:boss/{i}',f'scoreboard players set @s dh_c{i} 1',f'scoreboard players set #zl dh_t {z[4]}',f'scoreboard players set #e dh_t {e}','function daohang:player/gain','function daohang:main/advance')
    L(f'boss/{i}',it('gold_nugget',co,co,COIN),it('amethyst_shard',1,1 if i<7 else 2,CRY),it('golden_apple',1,3),it('experience_bottle',4,10),it('enchanted_golden_apple',1,1,ch=.05*(1+i/4)))
    fn('main/advance',f'execute if score @s dh_main matches {i} if score @s dh_c{i} matches 1.. run function daohang:main/done{i}')
    nx=Z[k+1] if k+1<N else None;fn(f'main/done{i}',f'scoreboard players set @s dh_main {i+1}',f'give @s minecraft:gold_nugget{COIN} {20+i*4}',*( [tell('@s',t('✦ จบบทที่ '+str(i)+' ','gold',True),t('เป้าหมายต่อไป: ','gray'),t(nx[8][1],nx[5],True),t(f' ({nx[2]} Lv.{nx[3]}–{nx[4]})','gray'))] if nx else ['title @s times 10 100 30','title @s subtitle '+J(t('ผู้พิชิต DAOHANG Realms','yellow')),'title @s title '+J(t('✦ CONGRATULATIONS ✦','gold',True)),'tellraw @a '+J(['',t('✦ ','gold'),{'selector':'@s','color':'yellow','bold':True},t(' พิชิตครบ 13 บท กลายเป็นผู้พิชิต DAOHANG Realms!','gold')])]))
fn('boss/scale','# ต้องมีมอด Pehkui (ถ้าไม่มี ฟังก์ชันนี้จะไม่โหลดเฉย ๆ)','scale set pehkui:base 1.6 @s')
js('data/daohang/tags/blocks/open.json',{'values':['minecraft:air','minecraft:cave_air','#minecraft:wool_carpets','minecraft:light']})
fn('boss/aoe','scoreboard players add @s dh_aoe 1');import math
for big,R,n in ((0,3.4,20),(1,6.8,36)):
    f=f'boss/ring{big}';fn('boss/aoe',f'execute if entity @s[tag={"" if big else "!"}dh_big] if predicate daohang:even run function daohang:{f}')
    for a in range(n):fn(f,f'particle minecraft:dust 1 0.1 0.05 1.4 ~{R*math.cos(a*2*math.pi/n):.2f} ~0.15 ~{R*math.sin(a*2*math.pi/n):.2f} 0 0 0 0 1 force')
js('data/daohang/predicates/even.json',{'condition':'minecraft:random_chance','chance':.5})
fn('boss/aoe','execute if score @s dh_aoe matches 1 run playsound minecraft:block.note_block.bell hostile @a[distance=..16] ~ ~ ~ 1 0.6','execute if score @s dh_aoe matches 34.. run function daohang:boss/boom')
fn('boss/boom','particle minecraft:explosion ~ ~0.5 ~ 1.2 0.2 1.2 0 8 force','particle minecraft:flame ~ ~0.3 ~ 1.4 0.3 1.4 0.05 40 force','playsound minecraft:entity.generic.explode hostile @a[distance=..24] ~ ~ ~ 0.7 1.2','function daohang:boss/hit','kill @s')
fn('uninstall','# ถอดระบบ: คืนค่าพลังผู้เล่นที่ออนไลน์ ลบมอน NPC และข้อมูล','execute as @e[tag=dh_mob] at @s run function daohang:vanish','execute as @e[tag=dh_boss] at @s run function daohang:vanish','function daohang:npc/reset',*[f'execute as @a run attribute @s minecraft:generic.{a} modifier remove {U(n)}' for a,n in [('max_health',1),('attack_damage',2)]+[(a,16+q) for q,a in enumerate(AT)]],*[f'bossbar remove daohang:b{i}' for i in range(1,N+1)],'datapack disable "file/daohang_mmo"')
fn('admin/level10','# ทดสอบ: เพิ่ม 10 เลเวลให้คนสั่ง','scoreboard players add @s dh_lv 10','execute if score @s dh_lv matches 101.. run scoreboard players set @s dh_lv 100','function daohang:stats/apply')
for n,l in F.items():
    p=f'{NS}/functions/{n}.mcfunction';os.makedirs(os.path.dirname(p),exist_ok=True);open(p,'w',encoding='utf8').write('\n'.join(x for x in l if x)+'\n')
js('pack.mcmeta',{'pack':{'pack_format':15,'description':'DAOHANG Realms MMORPG'}});js('data/minecraft/tags/functions/load.json',{'values':['daohang:load']});js('data/minecraft/tags/functions/tick.json',{'values':['daohang:tick']})
print(len(F),'functions',sum(len(x) for x in F.values()),'lines');json.dump([x[:2]+(x[5],) for x in NPC],open('/home/claude/mmo/npc.json','w'))
