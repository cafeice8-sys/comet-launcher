import sys
from PIL import Image,ImageDraw
L=sys.argv[2:];c=3;W=Image.new('RGB',(c*640,((len(L)+c-1)//c)*360))
for k,n in enumerate(L):
    W.paste(Image.open(f'prev_{n}.ppm').convert('RGB').resize((636,357)),(k%c*640,k//c*360));ImageDraw.Draw(W).text((k%c*640+6,k//c*360+4),n,fill=(255,0,0))
W.save(sys.argv[1],quality=88)
