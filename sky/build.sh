set -e; cd /home/claude/aur; V=${1:?version}; unset JAVA_TOOL_OPTIONS _JAVA_OPTIONS; O=out-$V-$(date +%s); mkdir -p $O/META-INF $O/assets/daohangsky/textures/gui $O/th/daohang/sky
FX=$(ls "/mnt/user-data/uploads/Comet Launcher/minecraft/libraries/net/minecraftforge/forge/1.20.1-47.4.29/"*.jar | tr "\n" ":")
GL=$(find "/mnt/user-data/uploads/Comet Launcher/minecraft/libraries/org/lwjgl" -name "*.jar" | tr '\n' ':')
javac --release 17 -encoding UTF-8 -proc:none -cp "$FX$(cat /home/claude/crowd/cp.txt):$GL" -d $O src/th/daohang/sky/*.java
python3 - $O $V <<'P'
import re,sys,shutil;O,V=sys.argv[1:]
for n in('dome.fsh','view.fsh','lite.vsh','lite.fsh'):
    s='\n'.join(re.sub(r'\s*//.*','',l) for l in open('res/'+n,encoding='utf-8').read().split('\n'));s='\n'.join(l for l in s.split('\n') if l.strip());s.encode('ascii');open(f'{O}/th/daohang/sky/{n}','w').write(s)
shutil.copy('res/styles.txt',O+'/th/daohang/sky/')
for n in('panel0','panel1','button'):
    shutil.copy(f'res/{n}.png',O+'/assets/daohangsky/textures/gui/');open(f'{O}/assets/daohangsky/textures/gui/{n}.png.mcmeta','w').write('{"texture":{"blur":true,"clamp":true}}')
open(O+'/pack.mcmeta','w').write('{"pack":{"pack_format":15,"description":"DAOHANG STUDIO"}}')
open(O+'/META-INF/mods.toml','w',encoding='utf-8').write(f'''modLoader="javafml"
loaderVersion="[47,)"
license="All Rights Reserved"
[[mods]]
modId="daohangsky"
version="{V}"
displayName="Daohang Sky"
authors="DAOHANG STUDIO"
displayTest="IGNORE_ALL_VERSION"
description=\'\'\'ท้องฟ้าใหม่: กลางวันฟ้าใสเมฆปุย เย็นส้มม่วง กลางคืนแสงเหนือ ปรับหรือปิดได้ในหน้า Esc หรือ /sky\'\'\'
''')
open('mf.txt','w').write(f'Implementation-Title: daohangsky\nImplementation-Version: {V}\n')
P
jar cfm daohangsky-$V.jar mf.txt -C $O .; ls -la daohangsky-$V.jar
