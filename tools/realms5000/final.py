from PIL import Image,ImageDraw,ImageFont
import glob
fp=[f for f in glob.glob('/home/claude/fonts/**/*.ttf',recursive=True)+glob.glob('/usr/share/fonts/**/*.ttf',recursive=True)]
import sys
def pick():
    for k in ('Kanit','Prompt','Sarabun','NotoSansThai','Thai','Loma','Garuda'):
        for f in fp:
            if k.lower() in f.lower(): return f
F='/usr/share/fonts/opentype/tlwg/Loma-Bold.otf'
T=[('z1','คลิป 1  Aurelia นครเสาทองกลางทะเล'),('z2','คลิป 2  Orchardia หมู่บ้านผลไม้'),('z3','คลิป 3  Leviathan วาฬแบกเมืองเหนือทะเลเมฆ'),('z4','คลิป 4  Yuletide เมืองต้นคริสต์มาส'),('z5','คลิป 5  Nocturne มหาวิหารโกธิก'),('z6','คลิป 6  Hanamori ปราสาทซากุระสองคู'),('z8','คลิป 8  Yggdra นครต้นไม้ยักษ์'),('z7','คลิป 7  ปราสาทขาวใต้วงเวทยักษ์'),('z9','คลิป 7  Tenku คฤหาสน์บนยอดผา'),('z10','คลิป 7  Eldergrove หมู่บ้านบนต้นไม้'),('z11','คลิป 7  Winterhold ปราสาทสันเขาหิมะ'),('z12','คลิป 7  Crag Keep ปราสาทบนหินเขียว'),('z13','คลิป 7  Rosaria วิหารขาวหลังคาแดง'),('z14','ลานวาร์ปใหม่ 12 ประตู ข้างเมืองหลวง')]
w,h=960,541;n=(len(T)+1)//2
W=Image.new('RGB',(w*2+6,(h+6)*n),(12,14,22));f=ImageFont.truetype(F,30);d=ImageDraw.Draw(W,'RGBA')
for i,(k,t) in enumerate(T):
    x,y=i%2*(w+6),i//2*(h+6);W.paste(Image.open(f'prev_{k}.ppm').convert('RGB').resize((w,h)),(x,y))
    b=d.textlength(t,font=f);d.rectangle((x,y+h-50,x+b+28,y+h),fill=(8,10,20,190));d.text((x+14,y+h-47),t,font=f,fill=(255,255,255))
W.save('/home/claude/DAOHANG_5000_preview.jpg',quality=86)
L=[(60,2085),(-1760,1500),(-1940,-1440),(-130,-1930),(1600,1906),(1930,-960),(-1290,1746),(1560,-800),(-330,1540),(-240,-1600),(-1500,-1960),(820,-2000),(-830,1580)]
N=['Aurelia นครเสาทอง','Orchardia หมู่บ้านผลไม้','Leviathan วาฬลอยฟ้า','Yuletide ต้นคริสต์มาส','Nocturne วิหารโกธิก','Hanamori ปราสาทซากุระ','Eaglecrest วงเวทยักษ์','Tenku คฤหาสน์ยอดผา','Eldergrove บ้านต้นไม้','Winterhold ปราสาทหิมะ','Crag Keep ปราสาทหิน','Rosaria วิหารขาว','Yggdra นครต้นไม้']
m=Image.open('map0.ppm').convert('RGB').resize((1600,1600));W=Image.new('RGB',(1600,1900),(12,14,22));W.paste(m,(0,0));d=ImageDraw.Draw(W)
f2=ImageFont.truetype(F,26)
for i,(x,z) in enumerate(L):
    a,b=(x+2560)*1600/5120,(z+2560)*1600/5120;d.ellipse((a-24,b-24,a+24,b+24),fill=(210,30,50),outline=(255,255,255),width=3);s=str(i+1);q=d.textlength(s,font=f2);d.text((a-q/2,b-20),s,font=f2,fill=(255,255,255))
for i,t in enumerate(N): d.text((30+i%3*530,1625+i//3*52),f'{i+1}. {t}',font=f2,fill=(255,255,255))
W.save('/home/claude/DAOHANG_5000_map.jpg',quality=88)
