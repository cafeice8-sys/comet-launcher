# shot.sh ไฟล์ออก W H เวลา...
o=$1;W=$2;H=$3;shift 3;a="";for t in "$@";do a="$a $t";done
bash /home/claude/trainmod/sim.sh $W $H ${GM:-/tmp/gm} ${UU:-x} /tmp/f $a 2>&1 | grep -v "^init\|^gl "
python3 - $o $W $H $# <<'P'
import sys,numpy as np;from PIL import Image
o,W,H,n=sys.argv[1],*map(int,sys.argv[2:]);I=[Image.fromarray(np.fromfile(f'/tmp/f_{i}.rgb','u1').reshape(H,W,4)[...,:3]) for i in range(n)]
c=1 if n==1 else 2;r=(n+c-1)//c;s=Image.new('RGB',(W*c,H*r));[s.paste(im,((i%c)*W,(i//c)*H)) for i,im in enumerate(I)];s.save(o,quality=90)
P
