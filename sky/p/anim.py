# จำลองตัวจริง: วาดโดมเป็นคีย์ แล้วแสดงทุกเฟรมแบบในเกม -> วิดีโอ + ตรวจความต่อเนื่อง
import sys,math,base64,io,subprocess,os,numpy as np;sys.path.insert(0,'/home/claude/aur/p')
import t2
from t2 import *
JS2=JS.replace("([V,F,G,N,w,h,U1,U2])=>{","([V,F,G,N,w,h,keys,views])=>{")
i=JS2.index("const tx=g.createTexture()");JS2=JS2[:i]+'''const fb=g.createFramebuffer();const T=keys.map(u=>{const tx=g.createTexture();g.bindTexture(3553,tx);g.texImage2D(3553,0,32856,N,N,0,6408,5121,null);for(const[k,v]of[[10241,9729],[10240,9729],[10242,33071],[10243,33071]])g.texParameteri(3553,k,v);g.bindFramebuffer(36160,fb);g.framebufferTexture2D(36160,36064,3553,tx,0);g.viewport(0,0,N,N);set(A,u);g.drawArrays(4,0,3);return tx});
g.bindFramebuffer(36160,null);g.viewport(0,0,w,h);return views.map(([a,b,u])=>{set(B,u);g.activeTexture(33984);g.bindTexture(3553,T[a]);g.activeTexture(33985);g.bindTexture(3553,T[b]);g.uniform1i(g.getUniformLocation(B,'A'),0);g.uniform1i(g.getUniformLocation(B,'B'),1);g.drawArrays(4,0,3);return c.toDataURL('image/jpeg',.9)})}'''
def run(name,tod,style,cam,secs=10,fps=30,cyc=4.,N=832,w=854,h=480,seed=.3,foot=(.05,.07,.1)):
    st=ST[style];F=lambda s:[float(x) for x in s.split()];sun,W=weights(tod);cov=.50+.02*W[1]-.34*W[2]
    def U(T):
        u={'T':T,'STEPS':80.,'SEED':(T*.618)%1,'SUN':list(sun),'W':list(W),'K':[cov,46.,seed,1.3]}
        for i,k in enumerate(('C0','C1','C2','HZ')):u[k]=F(st[2+i])
        for i,k in enumerate(('P0','P1','P2')):u[k]=F(st[6+i])
        return u
    nk=int(secs/cyc)+3;keys=[100+cyc*(k-.0) for k in range(nk)];views=[]   # คีย์ k ถูกโชว์เต็มตอน t=k*cyc
    P=np.array(persp(70,w/h));yaw,pit=cam;cy,sy,cp,sp=math.cos(yaw),math.sin(yaw),math.cos(pit),math.sin(pit);f=np.array([sy*cp,sp,-cy*cp]);r=np.array([cy,0,sy]);u=np.cross(r,f);M=np.eye(4);M[0,:3]=r;M[1,:3]=u;M[2,:3]=-f;VP=P@M;s=VP@np.array([*sun,0.]);on=1. if s[3]>.05 else 0.
    for n in range(int(secs*fps)):
        t=100+n/fps;k=int((t-100)/cyc);views.append([k,k+1,{'INV':list(np.linalg.inv(VP).T.flatten()),'MIXT':((t-100)%cyc)/cyc,'DA':t-keys[k],'DB':t-keys[k+1],'WAVE':float(W[2]),'ASP':w/h,'ALPHA':1.,'ADD':0.,'T':t,'SUN':list(sun),'MOON':[-x for x in sun],'FOOT':list(foot),'W':list(W),'SXY':[float(s[0]/s[3]),float(s[1]/s[3])] if on else [0.,0.],'SON':on,'MPH':0.}])
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path='/opt/pw-browsers/chromium',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);g=b.new_page();out=[]
        for q in range(0,len(views),60):out+=g.evaluate(JS2,[V,fs,vs,N,w,h,[U(T) for T in keys],views[q:q+60]])
        b.close()
    d=f'/tmp/an_{name}';os.makedirs(d,exist_ok=True)
    for n,o in enumerate(out):open(f'{d}/{n:04d}.jpg','wb').write(base64.b64decode(o.split(',')[1]))
    subprocess.run(['ffmpeg','-y','-loglevel','error','-framerate',str(fps),'-i',d+'/%04d.jpg','-c:v','libx264','-pix_fmt','yuv420p','-crf','19',f'/tmp/{name}.mp4'])
    I=[np.asarray(Image.open(f'{d}/{n:04d}.jpg').convert('L')).astype(float) for n in range(len(out))];D=[np.abs(a-b)[:330].mean() for a,b in zip(I,I[1:])];print(name,'ต่างกันต่อเฟรม เฉลี่ย %.2f สูงสุด %.2f ต่ำสุด %.2f'%(np.mean(D),max(D),min(D)))
if __name__=='__main__':
    E,We=math.pi/2,-math.pi/2
    run('sky_day',.10,0,(0.3,.42),foot=(.45,.72,.96));run('sky_eve',.245,0,(We,.34),foot=(.95,.44,.22));run('sky_night',.5,1,(0.,.42),foot=(.01,.12,.3));run('sky_night4',.5,3,(2.1,.42),foot=(.2,.17,.45))
