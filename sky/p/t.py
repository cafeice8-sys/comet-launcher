import sys,base64,io,json
from playwright.sync_api import sync_playwright
from PIL import Image
D='/home/claude/aur/';fs=open(D+'res/dome.fsh').read()
ST=[l.split('|') for l in open(D+'res/styles.txt',encoding='utf-8').read().strip().split('\n')]
V='#version 300 es\nprecision highp float;out vec2 uv;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=p;gl_Position=vec4(p*2.-1.,0,1);}'
W='''#version 300 es
precision highp float;in vec2 uv;out vec4 o;uniform sampler2D S;uniform vec3 cam;uniform float asp;
float h1(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
void main(){vec2 q=(uv*2.-1.)*vec2(asp,1.)*.70;float cp=cos(cam.y),sp=sin(cam.y),cy=cos(cam.x),sy=sin(cam.x);vec3 d=normalize(vec3(q.x,q.y,1.));d=vec3(d.x,d.y*cp+d.z*sp,d.z*cp-d.y*sp);d=vec3(d.x*cy+d.z*sy,d.y,d.z*cy-d.x*sy);
vec3 c=mix(vec3(.012,.016,.035),vec3(.004,.005,.012),max(d.y,0.));vec3 g=floor(d*170.);float s=step(.9986,h1(g));c+=s*.6*h1(g+3.);
if(d.y>0.){float el=asin(d.y);vec2 a=normalize(d.xz)*(1.-el/1.5707963);vec2 m=a*.5+.5;float e=.9/float(textureSize(S,0).x);c+=(texture(S,m+vec2(e,e*.4)).rgb+texture(S,m+vec2(-e*.4,e)).rgb+texture(S,m+vec2(-e,-e*.4)).rgb+texture(S,m+vec2(e*.4,-e)).rgb)*.25;}else{c=vec3(.05,.06,.09)*(.5+.4*d.y);}
float hill=.05+.045*sin(atan(d.x,d.z)*5.)+.02*sin(atan(d.x,d.z)*13.);if(d.y<hill)c=vec3(.05,.065,.10)*(.7+d.y*5.);o=vec4(c,1);}'''
JS='''([fs,V,W,st,N,steps,w,h,cams,t])=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('webgl2',{preserveDrawingBuffer:true});
const mk=(v,f)=>{const p=g.createProgram();for(const[s,t]of[[v,35633],[f,35632]]){const x=g.createShader(t);g.shaderSource(x,s);g.compileShader(x);if(!g.getShaderParameter(x,35713))throw g.getShaderInfoLog(x);g.attachShader(p,x)}g.linkProgram(p);return p};
const A=mk(V,'#version 300 es\\nprecision highp float;\\n'+fs),B=mk(V,W);const tx=g.createTexture();g.bindTexture(3553,tx);g.texImage2D(3553,0,32856,N,N,0,6408,5121,null);for(const[k,v]of[[10241,9729],[10240,9729],[10242,33071],[10243,33071]])g.texParameteri(3553,k,v);
const fb=g.createFramebuffer();g.bindFramebuffer(36160,fb);g.framebufferTexture2D(36160,36064,3553,tx,0);g.viewport(0,0,N,N);g.useProgram(A);const u=(n)=>g.getUniformLocation(A,n),F=s=>s.split(' ').map(Number);
g.uniform1f(u('T'),t);g.uniform1f(u('STEPS'),steps);g.uniform1f(u('SEED'),.37);['C0','C1','C2','HZ'].forEach((n,i)=>g.uniform3fv(u(n),F(st[2+i])));['P0','P1','P2'].forEach((n,i)=>g.uniform4fv(u(n),F(st[6+i])));g.drawArrays(4,0,3);
g.bindFramebuffer(36160,null);g.viewport(0,0,w,h);g.useProgram(B);const out=[];for(const m of cams){g.uniform3f(g.getUniformLocation(B,'cam'),m[0],m[1],0);g.uniform1f(g.getUniformLocation(B,'asp'),w/h);g.drawArrays(4,0,3);out.push(c.toDataURL('image/jpeg',.9))}return out}'''
def shots(sel,N=1024,steps=40,w=800,h=450,cams=((0.,.38),),t=100.):
    R=[]
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path='/opt/pw-browsers/chromium',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);g=b.new_page()
        for i in sel:
            for d in g.evaluate(JS,[fs,V,W,ST[i],N,steps,w,h,[list(c) for c in cams],t]):R.append(Image.open(io.BytesIO(base64.b64decode(d.split(',')[1]))).convert('RGB'))
        b.close()
    return R
def sheet(I,cols,f):
    w,h=I[0].size;M=Image.new('RGB',(w*cols,h*((len(I)+cols-1)//cols)))
    for k,i in enumerate(I):M.paste(i,(k%cols*w,k//cols*h))
    M.save(f,quality=88)
if __name__=='__main__':
    sheet(shots(range(6),cams=((0.,.42),(2.1,.42)),w=640,h=360),4,'/tmp/au1.jpg')
