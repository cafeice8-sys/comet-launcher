import glob,base64,io
from PIL import Image
for f in sorted(glob.glob('probe-out/*.png'))[:12]:
    b=io.BytesIO();Image.open(f).convert('RGB').save(b,'JPEG',quality=82);s=base64.b64encode(b.getvalue()).decode();print('SHEET-BEGIN',f.replace('\\','/').split('/')[-1][:-4],len(s))
    for k in range(0,len(s),3000):print('SHT:'+s[k:k+3000])
    print('SHEET-END')
