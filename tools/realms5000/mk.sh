cat part_head.cpp part_plan.cpp part_under.cpp part_write.cpp part_main.cpp > main.cpp
sed -i '/^void flat(int cx,int cz,int r,int bl,float y,int pt=-1);void road/d' main.cpp
make -j2 gen 2>&1 | grep -E "error|undefined" | head -20
