import sys
from PIL import Image
L=sys.argv[2:]
n=(len(L)+1)//2
W=Image.new('RGB',(1700,481*n))
for i,k in enumerate(L): W.paste(Image.open(f'prev_{k}.ppm').convert('RGB').resize((848,478)),(i%2*851,i//2*481))
W.save(sys.argv[1],quality=88)
