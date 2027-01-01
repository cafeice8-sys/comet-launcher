cd /home/claude/train; mkdir -p ex
python3 scene.py probe ex/day_probe.exr 256 >/dev/null 2>&1
for l in 1 2 0; do python3 scene.py plate ex/day_$l.exr 72 1 $l >/dev/null 2>&1; echo day $l $(date +%T); done
python3 scene.py plate ex/day_m.exr 64 .5 m >/dev/null 2>&1; echo day m $(date +%T)
