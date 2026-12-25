import glob,os,base64,io,sys
from PIL import Image,ImageDraw
fs=sorted(glob.glob('probe-out/*.png'),)
W,H=640,360; im=Image.new('RGB',(W*2,H*((len(fs)+1)//2))); d=ImageDraw.Draw(im)
for i,f in enumerate(fs):
    a=Image.open(f).convert('RGB'); a.thumbnail((W,H)); x,y=(i%2)*W,(i//2)*H; im.paste(a,(x,y)); d.text((x+4,y+4),os.path.basename(f),fill=(255,255,0))
b=io.BytesIO(); im.save(b,'JPEG',quality=78); s=base64.b64encode(b.getvalue()).decode(); print('SHEET-BEGIN',len(fs),len(s))
for k in range(0,len(s),3000): print('SHT:'+s[k:k+3000])
print('SHEET-END')
