import glob,os,base64,io
from PIL import Image,ImageDraw
import hashlib
for run in 'abx':
    fs=sorted(glob.glob('probe-out/%s_*.jpg'%run))
    if not fs:continue
    print('RUN',run,len(fs),Image.open(fs[0]).size)
    # ตัดภาพนิ่งๆ ก่อนหน้าต่างขึ้น แล้วเลือกกระจายให้ทั่ว
    small=[Image.open(f).convert('RGB').resize((64,48)) for f in fs];keep=[i for i in range(len(fs)) if i==0 or small[i].tobytes()!=small[i-1].tobytes()]
    N=24;pick=keep if len(keep)<=N else [keep[round(k*(len(keep)-1)/(N-1))] for k in range(N)]
    W,H=512,384;im=Image.new('RGB',(W*4,H*((len(pick)+3)//4)));d=ImageDraw.Draw(im)
    for k,i in enumerate(pick):
        a=Image.open(fs[i]).convert('RGB');a.thumbnail((W,H));x,y=(k%4)*W,(k//4)*H;im.paste(a,(x,y));d.text((x+4,y+4),os.path.basename(fs[i]),fill=(255,255,0))
    out=[('S'+run,im)]
    if run=='a':out+=[('F%d'%q,Image.open(fs[pick[len(pick)*q//5]]).convert('RGB')) for q in (1,3)]
    for nm,im in out:
        b=io.BytesIO();im.save(b,'JPEG',quality=80);s=base64.b64encode(b.getvalue()).decode();print('SHEET-BEGIN',nm,len(s))
        for k in range(0,len(s),3000):print('SHT:'+s[k:k+3000])
        print('SHEET-END')
