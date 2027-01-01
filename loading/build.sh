set -e
cd /home/claude/trainmod; V=${1:?version}; unset JAVA_TOOL_OPTIONS _JAVA_OPTIONS
L="/mnt/user-data/uploads/Comet Launcher/minecraft/libraries"; CP=$(find "$L" -name "*.jar" | tr '\n' ':'):$(cat /tmp/cp.txt)
O=out-$V-$(date +%s); mkdir -p $O; mkdir -p $O/th/daohang/comet; cp -r /home/claude/loadmod/cls/META-INF $O/
javac --release 17 -encoding UTF-8 -proc:none -cp "$CP" -d $O src/th/daohang/comet/*.java
cp res/* $O/th/daohang/comet/
python3 - $O <<'P'
import re,sys
for n in ('world.vsh','world.fsh','sky.vsh','sky.fsh','man.vsh','man.fsh','water.vsh','water.fsh','final.fsh'):
    s=open(f'res/{n}',encoding='utf-8').read();s='\n'.join(re.sub(r'\s*//.*','',l) for l in s.split('\n'));s.encode('ascii');open(f'{sys.argv[1]}/th/daohang/comet/{n}','w').write(s)
P
sed -i "s/^Implementation-Version:.*/Implementation-Version: $V/" mf.txt
jar cfm daohangloading-$V.jar mf.txt -C $O .; unzip -l daohangloading-$V.jar
