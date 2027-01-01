import sys,base64,io,math
from playwright.sync_api import sync_playwright
from PIL import Image
D='/home/claude/aur/';rd=lambda f:open(D+'res/'+f,encoding='utf-8').read();fs=rd('dome.fsh');vs=rd('view.fsh')
ST=[l.split('|') for l in rd('styles.txt').strip().split('\n')]
V='#version 300 es\nprecision highp float;out vec2 uv;out vec3 ray;uniform mat4 INV;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=p;gl_Position=vec4(p*2.-1.,0,1);vec4 f=INV*vec4(p*2.-1.,1.,1.),n=INV*vec4(p*2.-1.,-1.,1.);ray=f.xyz/f.w-n.xyz/n.w;}'
def smooth(a,b,x):x=max(0,min(1,(x-a)/(b-a)));return x*x*(3-2*x)
def weights(t,rain=0.):  # t = เวลาของเกม 0=เที่ยง .5=เที่ยงคืน
    y=math.cos(t*2*math.pi);sun=(-math.sin(t*2*math.pi),y,0.0)
    day=smooth(-.10,.30,y);eve=math.exp(-((y-.02)/.145)**2);night=1-smooth(-.30,-.10,y)
    return sun,(day,eve,night,rain)
def persp(fov,a,n=.05,f=900.):
    t=1/math.tan(math.radians(fov)/2);return [[t/a,0,0,0],[0,t,0,0],[0,0,(f+n)/(n-f),2*f*n/(n-f)],[0,0,-1,0]]
def inv(m):
    import numpy as np;return np.linalg.inv(np.array(m))
JS='''([V,F,G,N,w,h,U1,U2])=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('webgl2',{preserveDrawingBuffer:true});
const mk=(v,f)=>{const p=g.createProgram();for(const[s,t]of[[v,35633],[f,35632]]){const x=g.createShader(t);g.shaderSource(x,s);g.compileShader(x);if(!g.getShaderParameter(x,35713))throw new Error(g.getShaderInfoLog(x));g.attachShader(p,x)}g.linkProgram(p);return p};
const H='#version 300 es\\nprecision highp float;\\n',A=mk(V,H+F),B=mk(V,H+G),set=(P,U)=>{g.useProgram(P);for(const k in U){const l=g.getUniformLocation(P,k),v=U[k];if(!l)continue;if(typeof v==='number')g.uniform1f(l,v);else if(v.length===16)g.uniformMatrix4fv(l,false,v);else g['uniform'+v.length+'fv'](l,v)}};
const tx=g.createTexture();g.bindTexture(3553,tx);g.texImage2D(3553,0,32856,N,N,0,6408,5121,null);for(const[k,v]of[[10241,9729],[10240,9729],[10242,33071],[10243,33071]])g.texParameteri(3553,k,v);
const fb=g.createFramebuffer();g.bindFramebuffer(36160,fb);g.framebufferTexture2D(36160,36064,3553,tx,0);g.viewport(0,0,N,N);set(A,U1);g.drawArrays(4,0,3);g.bindFramebuffer(36160,null);g.viewport(0,0,w,h);
return U2.map(u=>{set(B,u);g.uniform1i(g.getUniformLocation(B,'A'),0);g.uniform1i(g.getUniformLocation(B,'B'),0);g.drawArrays(4,0,3);return c.toDataURL('image/png')})}'''
def shots(jobs,N=1024,steps=40,cst=40,w=640,h=360):
    import numpy as np;R=[]
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path='/opt/pw-browsers/chromium',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);g=b.new_page()
        for j in jobs:
            st=ST[j.get('style',0)];F=lambda s:[float(x) for x in s.split()];sun,W=weights(j['t'],j.get('rain',0.));T=j.get('T',100.)
            cov=j.get('cov',.50+.02*W[1]-.34*W[2]+.3*W[3])
            U={'T':T,'STEPS':float(steps),'SEED':.37,'SUN':list(sun),'W':list(W),'K':[cov,float(cst),j.get('seed',.3),1.3]}
            for i,k in enumerate(('C0','C1','C2','HZ')):U[k]=F(st[2+i])
            for i,k in enumerate(('P0','P1','P2')):U[k]=F(st[6+i])
            vv=[]
            for yaw,pit in j['cams']:
                P=np.array(persp(70,w/h));cy,sy,cp,sp=math.cos(yaw),math.sin(yaw),math.cos(pit),math.sin(pit)
                f=np.array([sy*cp,sp,-cy*cp]);r=np.array([cy,0,sy]);u=np.cross(r,f);M=np.eye(4);M[0,:3]=r;M[1,:3]=u;M[2,:3]=-f
                VP=P@M;s=VP@np.array([*sun,0.]);on=1. if s[3]>.05 else 0.
                vv.append({'INV':list(np.linalg.inv(VP).T.flatten()),'MIXT':0.,'DA':0.,'DB':0.,'WAVE':float(W[2]),'TAPS':float(j.get('taps',1)),'ASP':w/h,'ALPHA':1.,'ADD':0.,'T':T,'SUN':list(sun),'MOON':[-x for x in sun],'FOOT':j.get('foot',[.45,.72,.96]),'W':list(W),'SXY':[float(s[0]/s[3]),float(s[1]/s[3])] if on else [0.,0.],'SON':on,'MPH':0.})
            for d in g.evaluate(JS,[V,fs,vs,N,w,h,U,vv]):R.append(Image.open(io.BytesIO(base64.b64decode(d.split(',')[1]))).convert('RGB'))
        b.close()
    return R
def sheet(I,cols,f):
    w,h=I[0].size;M=Image.new('RGB',(w*cols,h*((len(I)+cols-1)//cols)))
    for k,i in enumerate(I):M.paste(i,(k%cols*w,k//cols*h))
    M.save(f,quality=90)
if __name__=='__main__':
    E,We=math.pi/2,-math.pi/2
    sheet(shots([{'t':.10,'cams':[(We,.75),(0,.3)]},{'t':.15,'seed':.8,'cams':[(We,.55),(E,.3)]},{'t':.235,'cams':[(We,.25),(E,.3)]},{'t':.25,'seed':.6,'cams':[(We,.3),(We,.6)]},{'t':.28,'cams':[(We,.3),(E,.3)]},{'t':.45,'style':1,'cams':[(E,.5),(0,.4)]}]),4,'/tmp/sk.jpg')
