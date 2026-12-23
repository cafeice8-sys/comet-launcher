import glob,os,base64,io,sys
from PIL import Image,ImageDraw
fs=sorted(glob.glob('probe-out/*.png'),key=lambda f:(f.split('_')[0],-int(f.rsplit('_',1)[1][:-4])))
W,H=400,225; im=Image.new('RGB',(W*4,H*((len(fs)+3)//4))); d=ImageDraw.Draw(im)
for i,f in enumerate(fs):
    a=Image.open(f).convert('RGB'); a.thumbnail((W,H)); x,y=(i%4)*W,(i//4)*H; im.paste(a,(x,y)); d.text((x+4,y+4),os.path.basename(f),fill=(255,255,0))
b=io.BytesIO(); im.save(b,'JPEG',quality=62); s=base64.b64encode(b.getvalue()).decode(); print('SHEET-BEGIN',len(fs),len(s))
for k in range(0,len(s),3000): print('SHT:'+s[k:k+3000])
print('SHEET-END')
