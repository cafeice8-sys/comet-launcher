set -e
cd /home/claude/titlemod; V=${1:?version}; unset JAVA_TOOL_OPTIONS _JAVA_OPTIONS
L="/mnt/user-data/uploads/Comet Launcher/minecraft/libraries"; FX=$(ls "$L/net/minecraftforge/forge/1.20.1-47.4.29/"*.jar | tr '\n' ':'); LW=$(find "$L/org/lwjgl" -name "*.jar" | tr '\n' ':')
O=build/c-$V-$(date +%s); mkdir -p $O; javac --release 17 -encoding UTF-8 -proc:none -cp "$FX$LW$(cat /home/claude/crowd/cp.txt)" -d $O src/th/cometmc/daohangmenu/*.java 2>&1 | grep -A3 error && exit 1
cp -r build/res/. $O/; sed -i "s/^version=.*/version=\"$V\"/" $O/META-INF/mods.toml; printf "Manifest-Version: 1.0\nImplementation-Title: daohangmenu\nImplementation-Version: $V\n" > /tmp/mfm.txt; jar cfm daohangmenu-$V.jar /tmp/mfm.txt -C $O .; ls -la daohangmenu-$V.jar; grep version $O/META-INF/mods.toml
