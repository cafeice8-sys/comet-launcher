import sys,json;sys.path.insert(0,'/home/claude/aur/p')
import t2 as t,base64,io
from playwright.sync_api import sync_playwright
b64=lambda im:(lambda b:(im.save(b,'PNG'),base64.b64encode(b.getvalue()).decode())[1])(io.BytesIO())
V=[(2.1,.42),(2.1,.42),(0.,.40),(0.,.42),(2.1,.42),(2.1,.42)]
I=t.shots([{'t':.5,'style':i,'cov':.05,'cams':[((2.1,2.1,0.,0.,2.1,2.1)[i],.40)]} for i in range(6)],w=624,h=400)
F='/home/claude/comet-repo/src/renderer/fonts/'
R={'day':(560,32,294,72),'aurora':(874,32,294,72)}
for i in range(7):R[f's{i}']=(32+i*163,136,158,176)
for i in range(4):R[f'q{i}']=(32+i*150,392,142,60)
for i in range(3):R[f'g{i}']=(696+i*150,392,148,60)
R['ok']=(984,486,184,56)
names=['เปลี่ยนเองทุกคืน']+[l[1] for l in t.ST]
def html(on):
    h=f'''<style>@font-face{{font-family:P;font-weight:400;src:url(file://{F}prompt-thai-400-normal.woff2);unicode-range:U+0E01-0E5B,U+200C-200D,U+25CC}}@font-face{{font-family:P;font-weight:400;src:url(file://{F}prompt-latin-400-normal.woff2);unicode-range:U+0000-00FF}}@font-face{{font-family:P;font-weight:600;src:url(file://{F}prompt-thai-600-normal.woff2);unicode-range:U+0E01-0E5B}}@font-face{{font-family:P;font-weight:600;src:url(file://{F}prompt-latin-600-normal.woff2);unicode-range:U+0000-00FF}}@font-face{{font-family:P;font-weight:800;src:url(file://{F}prompt-thai-800-normal.woff2);unicode-range:U+0E01-0E5B}}
*{{box-sizing:border-box;margin:0}}body{{width:1200px;height:566px;font-family:P;color:#f2f6fc;background:transparent}}.p{{position:absolute;inset:0;border-radius:18px;background:rgba(5,9,20,.93);border:2px solid rgba(214,230,255,.22)}}.a{{position:absolute}}h1{{font-weight:800;font-size:42px;line-height:1.15}}.s{{font-size:20px;color:#b9c6db}}h2{{font-size:21px;font-weight:600}}
.c{{border-radius:10px;overflow:hidden;background:#0d162c;border:3px solid {'#8fd3ff' if on else 'rgba(214,230,255,.18)'}}}.c .i{{height:118px;background-size:cover;background-position:center}}.c b{{display:block;padding:9px 4px 0;text-align:center;font-size:17px;font-weight:600;color:{'#fff' if on else '#c3cfe2'}}}{'.c{background:#12305a}' if on else ''}
.b{{display:flex;flex-direction:column;align-items:center;justify-content:center;border-radius:10px;font-size:19px;font-weight:600;line-height:1.2;background:{'#8fd3ff' if on else '#16213b'};color:{'#06101f' if on else '#dbe5f5'}}}
.tg{{display:flex;align-items:center;gap:14px;padding:0 14px;border-radius:10px;background:{'#12305a' if on else '#16213b'}}}.tg b{{font-size:20px;font-weight:600;line-height:1.25}}.tg small{{display:block;font-size:16px;font-weight:400;color:{'#8ff0b8' if on else '#a3b1c9'}}}.sw{{position:relative;flex:none;width:66px;height:38px;border-radius:99px;background:{'#35d07f' if on else '#46536f'}}}.sw i{{position:absolute;top:4px;{'right' if on else 'left'}:4px;width:30px;height:30px;border-radius:50%;background:#fff}}
.ok{{display:flex;align-items:center;justify-content:center;border-radius:10px;background:#fff;color:#060b18;font-weight:600;font-size:22px}}</style><div class=p></div>'''
    P=lambda k:'left:%dpx;top:%dpx;width:%dpx;height:%dpx'%R[k]
    h+='<div class=a style="left:32px;top:24px"><h1>ท้องฟ้า</h1><div class=s>ปรับเฉพาะเครื่องคุณ</div></div>'
    for k,n in(('day','ฟ้ากลางวัน'),('aurora','แสงเหนือกลางคืน')):h+=f'<div class="a tg" style="{P(k)}"><span class="sw"><i></i></span><b>{n}<small>{"เปิดอยู่" if on else "ปิดอยู่"}</small></b></div>'
    for i in range(7):
        bg=f'url(data:image/png;base64,{b64(I[i-1].resize((312,200)))})' if i else 'none'
        inner=f'<div class=i style="background-image:{bg}"></div>' if i else '<div class=i style="display:flex">'+''.join(f'<div style="flex:1;background-size:auto 118px;background-position:center;background-image:url(data:image/png;base64,{b64(x.resize((312,200)).crop((130,0,182,200)))})"></div>' for x in I)+'</div>'
        h+=f'<div class="a c" style="{P(f"s{i}")}">{inner}<b>{names[i]}</b></div>'
    h+='<h2 class=a style="left:32px;top:344px">กินเครื่อง</h2><h2 class=a style="left:696px;top:344px">ความสว่าง</h2>'
    for i,x in enumerate(['ตามเครื่อง','น้อยสุด','ปกติ','สวยสุด']):h+=f'<div class="a b" style="{P(f"q{i}")}">{x}</div>'
    for i,x in enumerate(['นวลๆ','ปกติ','สว่างจัด']):h+=f'<div class="a b" style="{P(f"g{i}")}">{x}</div>'
    h+='<div class="a s" style="left:32px;top:498px">ปิดทั้งสองอัน จะกลับเป็นฟ้าเดิมของเกม · เปิดหน้านี้: กด Esc หรือพิมพ์ /sky</div>'
    h+=f'<div class="a ok" style="{P("ok")}">เสร็จ</div>';return h
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/opt/pw-browsers/chromium');g=b.new_page(viewport={'width':1200,'height':566})
    for on in(0,1):
        open('/tmp/aui.html','w',encoding='utf-8').write('<meta charset=utf-8>'+html(on));g.goto('file:///tmp/aui.html');g.evaluate('document.fonts.ready');g.wait_for_timeout(400);g.screenshot(path=f'/home/claude/aur/res/panel{on}.png',omit_background=True)
    g.set_viewport_size({'width':210,'height':56});bg=b64(I[1].resize((210,134)))
    open('/tmp/aui.html','w',encoding='utf-8').write(f'''<meta charset=utf-8><style>@font-face{{font-family:P;src:url(file://{F}prompt-thai-600-normal.woff2)}}body{{margin:0}}div{{box-sizing:border-box;width:210px;height:56px;border-radius:10px;border:2px solid rgba(214,230,255,.5);background:linear-gradient(90deg,rgba(4,9,20,.85),rgba(4,9,20,.35)),url(data:image/png;base64,{bg}) center 30%;color:#fff;font:22px/50px P;padding-left:20px}}</style><div>ท้องฟ้า</div>''')
    g.goto('file:///tmp/aui.html');g.wait_for_timeout(300);g.screenshot(path='/home/claude/aur/res/button.png',omit_background=True);b.close()
json.dump(R,open('/home/claude/aur/p/rects.json','w'))
