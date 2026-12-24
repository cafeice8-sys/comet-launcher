#!/usr/bin/env python3
# รุ่น 3: ไม่มีมอนและไม่มีหน้าต่างชื่อเมือง เหลือแค่ตัวคอยเก็บมอนในโลกหลัก
import json,os,shutil,zipfile
OUT='out3';shutil.rmtree('/home/claude/mmo/out3',ignore_errors=True);NS=OUT+'/data/daohang'
def w(p,s):os.makedirs(os.path.dirname(p),exist_ok=True);open(p,'w',encoding='utf8').write(s)
V='zombie zombie_villager husk drowned skeleton stray wither_skeleton spider cave_spider creeper witch enderman slime magma_cube phantom vindicator pillager evoker illusioner vex ravager blaze silverfish endermite guardian elder_guardian warden zoglin'
M={'alexscaves':'gingerbread_man licowitch caramel_cube gum_worm gumbeeper caniac forsaken vesper corrodent watcher underzealot mine_guardian deep_one_mage deep_one_knight deep_one brainiac nucleeper ferrouslime boundroid magnetron teletor hullbreaker',
'defiledlands':'host shambler shambler_twisted slime_defiled scuttler the_destroyer the_mourner','neapolitan':'plantain_spider',
'born_in_chaos_v1':'decrepit_skeleton skeleton_demoman decaying_zombie baby_skeleton barrel_zombie phantom_creeper phantom_creeper_copy door_knight restless_spirit skeleton_thrasher pumpkin_spirit seared_spirit firelight diamond_termite bonescaller bone_imp bone_imp_minion supreme_bonescaller supreme_bonescaller_stage_2 dark_vortex dread_hound fallen_chaos_knight scarlet_persecutor spirit_guide spirit_guide_assistant zombie_clown mr_pumpkin sir_pumpkinhead felsteed sir_pumpkinhead_without_horse sir_the_headless pumpkinhead decaying_zombie_not_despawn door_knight_not_despawn bonescaller_not_despawn supreme_bonescaller_not_despawn skeleton_thrasher_not_despawn dread_hound_not_despawn firelight_not_despawn zombie_clown_not_despawn seared_spirit_not_despawn dire_hound_leader maggot corpse_fly bloody_gadfly zombie_fisherman swarmer zombie_bruiser senor_pumpkin lord_pumpkinhead lords_felsteed lord_pumpkinhead_withouta_horse lord_the_headless lord_pumpkinhead_head infernal_spirit zombie_lumberjack siamese_skeletons siamese_skeletonsleft siamese_skeletonsright missioner spiritof_chaos lifestealer lifestealer_true_form baby_spider mother_spider nightmare_stalker pumpkin_dunce mrs_pumpkin pumpkin_bruiser krampus krampus_henchman missionary_raider corpse_fish glutton_fish thornshell_crab',
'threateningly_mobs':'guardian_statue titan_rabbit_re re_rock_snail lich_re ore_drill armor_desert elite_zombie_warrior the_inferno dungeon_guardian terra_dragon_re mega_aphid shadow_spider flamelarva the_regalhart the_earthloong fire_lizard hypocritical_saint ferox_iceworm steelboar nature_hamony castylosaurus basalt_wyvern solscarab_maximus hydra frostbite ice_fairy_guardian beast_horsehoe_crab baby_horsehoe_crab knowledge_fairy dracoscorpius cave_hunter sandworm moon_priest skeleton_minion cannon_crab skeleton_predator nibbler devourer undead_paladin corrupted_heroicsoul forest_drake scorch_golem tall_mouse ferox_death_worm lindworm ice_brood_mother ice_weaver executioner flower_of_dragon plague_bird snow_servent tide_specter riptooth abyss_fang'}
w(NS+'/tags/entity_types/hostile.json',json.dumps({'values':['minecraft:'+x for x in V.split()]+[{'id':f'{m}:{x}','required':False} for m,l in M.items() for x in l.split()]},indent=1))
F=lambda n,*l:w(f'{NS}/functions/{n}.mcfunction','\n'.join(l)+'\n')
old='dh_t dh_z dh_zp dh_b dh_aoe dh_lv dh_exp dh_need dh_main dh_q dh_qn dh_class dh_kit dh_hud dh_kill dh_death dh_act'.split()
F('load',*[f'bossbar remove daohang:b{i}' for i in range(1,14)],*[f'scoreboard objectives remove {o}' for o in old],'scoreboard objectives add dh_v3 dummy','scoreboard players set #tk dh_v3 0','title @a clear','title @a reset')
F('tick','scoreboard players add #tk dh_v3 1','execute if score #tk dh_v3 matches 20.. run function daohang:second')
F('second','scoreboard players set #tk dh_v3 0','execute as @a[tag=!dh_clean2] run function daohang:clean/player',
 '# มอนของระบบเดิม บอส วงเตือน และ NPC ที่ค้างในพื้นที่ที่เพิ่งโหลด',*[f'execute as @e[tag={t}] at @s run function daohang:vanish' for t in ('dh_mob','dh_boss','dh_minion','dh_npc')],'kill @e[type=minecraft:marker,tag=dh_aoe]',
 '# มอนทั่วไปในโลกหลัก',"execute in minecraft:overworld as @e[type=#daohang:hostile,tag=!dh_keep,distance=0..] at @s run function daohang:sweep")
F('sweep','# ตัวที่ตั้งชื่อไว้ไม่ลบ','execute if data entity @s CustomName run tag @s add dh_keep','execute if entity @s[tag=!dh_keep] run tp @s ~ -400 ~','execute if entity @s[tag=!dh_keep] run kill @s')
shutil.copy('out2/data/daohang/functions/vanish.mcfunction',NS+'/functions/');os.makedirs(NS+'/functions/clean',exist_ok=True);shutil.copy('out2/data/daohang/functions/clean/player.mcfunction',NS+'/functions/clean/')
w(OUT+'/pack.mcmeta',json.dumps({'pack':{'pack_format':15,'description':'DAOHANG Realms 3.0.0'}}))
for n in('load','tick'):w(f'{OUT}/data/minecraft/tags/functions/{n}.json',json.dumps({'values':['daohang:'+n]}))
z=zipfile.ZipFile('daohang-realms-pack-3.0.0.zip','w',zipfile.ZIP_DEFLATED)
for d,_,fs in os.walk(OUT):
    for f in fs:p=os.path.join(d,f);z.write(p,os.path.relpath(p,OUT))
z.close()
