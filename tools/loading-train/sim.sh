cd /home/claude/trainmod; unset JAVA_TOOL_OPTIONS _JAVA_OPTIONS; JH=/usr/lib/jvm/java-21-openjdk-amd64
if [ stub/st.c -nt stub/libst.so ]; then gcc -O1 -shared -fPIC -w -I$JH/include -I$JH/include/linux stub/st.c -o stub/libst.so -lEGL -lOpenGL || gcc -O1 -shared -fPIC -w -I$JH/include -I$JH/include/linux stub/st.c -o stub/libst.so -lEGL -lGL; fi
mkdir -p /tmp/simc/th/daohang/comet; printf 'package th.daohang.comet;class CometWindow{static final class L{void debug(String a,Object b){System.out.println(a+b);if(b instanceof Throwable t)t.printStackTrace();}}static final L LOG=new L();}' > /tmp/CometWindow.java
javac -nowarn -encoding UTF-8 -d /tmp/simc stub/src/org/lwjgl/*/*.java /tmp/CometWindow.java src/th/daohang/comet/{Scene,Body,Wear}.java test/src/th/daohang/comet/Sim.java && cp res/* /tmp/simc/th/daohang/comet/
python3 - <<'P'
import re,glob
for f in glob.glob('/tmp/simc/th/daohang/comet/*.[fv]sh'):
    s=open(f,encoding='utf-8').read();s='\n'.join(re.sub(r'\s*//.*','',l) for l in s.split('\n'));s.encode('ascii');open(f,'w').write(s)
P
java -cp /tmp/simc th.daohang.comet.Sim "$@"
