import sys,numpy as np,math
from PIL import Image
sys.path.insert(0,'/home/claude/train');from view import rd
from scipy.ndimage import distance_transform_edt as EDT, gaussian_filter as GF
X='/home/claude/train/ex/';what=sys.argv[1:] or ['mesh','probe','cloud','skin','p1','p2','p0','pm']
def enc(c):return (np.sqrt(np.clip(c/2.5,0,1))*255+.5).astype('u1')
for w in what:
    if w[0]=='p' and len(w)==2:
        a=rd(X+f'day_{w[1]}.exr');al=a[...,3];c=a[...,:3]/np.maximum(al,1e-3)[...,None];ok=al>.6;ix=EDT(~ok,return_distances=False,return_indices=True);c=c[ix[0],ix[1]]
        print(w,c.shape,'max',np.percentile(c,99.9),'mean',c[ok].mean(0));Image.fromarray(enc(c)).save(f'res/{w}.jpg',quality=90 if w!='pm' else 84,subsampling=0 if w!='pm' else 2)
    elif w=='mesh':
        V=np.load('/tmp/train.npy').reshape(-1,4);q=np.round(V*[4000,4000,4000,1]).clip(-32767,32767).astype('i2')
        q=q.reshape(-1,3,4);keep=~((np.abs(V.reshape(-1,3,4)[...,0]).min(1)>6.6));q=q[keep]
        u,inv=np.unique(q.reshape(-1,4),axis=0,return_inverse=True);f=inv.reshape(-1,3);f=f[(f[:,0]!=f[:,1])&(f[:,1]!=f[:,2])&(f[:,0]!=f[:,2])]
        open('res/mesh.bin','wb').write(np.array([len(u),f.size],'<i4').tobytes()+u.astype('<i2').tobytes()+f.astype('<i4').tobytes());print('mesh',len(u),len(f))
    elif w=='probe':
        a=rd(X+'day_probe.exr')[...,:3];H,W=a.shape[:2];a=np.minimum(a,30);y,x=np.mgrid[0:H,0:W];th=(y+.5)/H*math.pi;ph=((x+.5)/W-.5)*2*math.pi  # กลางภาพ = +y
        d=np.stack([np.sin(th)*np.sin(ph),np.sin(th)*np.cos(ph),np.cos(th)],-1);dw=np.sin(th)*(math.pi/H)*(2*math.pi/W)
        B=[lambda n:.282095+0*n[...,0],lambda n:.488603*n[...,1],lambda n:.488603*n[...,2],lambda n:.488603*n[...,0],lambda n:1.092548*n[...,0]*n[...,1],lambda n:1.092548*n[...,1]*n[...,2],lambda n:.315392*(3*n[...,2]**2-1),lambda n:1.092548*n[...,0]*n[...,2],lambda n:.546274*(n[...,0]**2-n[...,1]**2)]
        K=[.282095]+[.488603]*3+[1.092548,1.092548,.315392,1.092548,.546274];A=[math.pi]+[2*math.pi/3]*3+[math.pi/4]*5
        o=[]
        for i in range(9):
            c=(a*B[i](d)[...,None]*dw[...,None]).sum((0,1))*K[i]*A[i]/math.pi;o.append(c*np.array([1.16,1.04,.92])*1.06)
        open('res/probe.txt','w').write('\n'.join(' '.join(f'{v:.5f}' for v in c) for c in o));print('probe',np.round(o,2).tolist());Image.fromarray((np.clip(a/3,0,1)**.45*255).astype('u1')).resize((512,256)).save('/tmp/probe.png')
    elif w=='cloud':
        # เมฆก้อนต่อขอบซ้ายขวา: ความหนา + แสงจากด้านบน
        rng=np.random.default_rng(11);W,H=1536,512
        def n2(fx,fy,seed):
            r=np.random.default_rng(seed).random((fy+2,fx));yy=np.arange(H)/H*fy;xx=np.arange(W)/W*fx;i=yy.astype(int);j=xx.astype(int);f=yy-i;g=xx-j;f=f*f*(3-2*f);g=g*g*(3-2*g);f=f[:,None];g=g[None];j1=(j+1)%fx
            return (r[i][:,j]*(1-g)+r[i][:,j1]*g)*(1-f)+(r[i+1][:,j]*(1-g)+r[i+1][:,j1]*g)*f
        def puff(seed,o0=0):
            t=0;s=0;amp=1;fx=7;fy=4
            for o in range(7):
                v=n2(fx<<o,fy<<o,seed+o);v=1-np.abs(v*2-1) if o>0 else v;t=t+v*amp;s+=amp;amp*=.52
            return t/s
        yy=np.linspace(0,1,H)[:,None];F=puff(3);G=puff(40);base=.60-.34*np.clip((yy-.30)/.6,0,1)**1.1+.10*np.clip((.25-yy)/.25,0,1)
        D=np.clip((F*.72+G*.28-base)*7.5,0,1);D=D*D*(3-2*D);th=np.clip((F*.72+G*.28-base)*3.2,0,1.3)
        L=np.zeros_like(D);acc=np.zeros_like(D)
        for k in range(1,26):acc+=np.roll(np.pad(th,((k*3,0),(0,0)))[:H],-k*2,axis=1)
        L=np.exp(-acc*.085)*.75+.25;L=L+.16*(GF(th,1.2,mode=('nearest','wrap'))-GF(th,7,mode=('nearest','wrap')))
        wisp=np.clip((puff(90)-.50)*2.2,0,1)*np.clip(1-abs(yy-.28)/.3,0,1)*.35;A=1-(1-D)*(1-wisp);L=np.where(D>.02,L,1)
        im=np.stack([np.clip(L,0,1),np.clip(A,0,1),0*A],-1);Image.fromarray((im*255).astype('u1')).save('res/cloud.jpg',quality=90,subsampling=0);Image.fromarray((np.clip(np.array([.2,.6,.95])*(1-A[...,None])+A[...,None]*(.45+.6*L[...,None]),0,1)*255).astype('u1')).save('/tmp/cloud.png')
    elif w=='skin':
        # ตัวละครสำรองของ DAOHANG (ใช้เมื่อยังไม่ได้ตั้งสกิน): ฮู้ดดำแถบฟ้า
        S=np.zeros((64,64,4),'u1');r=np.random.default_rng(4)
        def R(x,y,w,h,c,j=6):S[y:y+h,x:x+w,:3]=np.clip(np.array(c)+r.integers(-j,j+1,(h,w,1)),0,255);S[y:y+h,x:x+w,3]=255
        sk=(226,188,164);hr=(34,38,54);ho=(30,33,44);cy=(64,214,255);pt=(44,50,68);sh=(232,240,248)
        R(0,8,32,8,sk);R(8,0,16,8,hr);R(16,0,8,8,sk);R(0,8,32,3,hr);R(24,8,8,7,hr);R(0,8,3,6,hr);R(21,8,3,6,hr);R(8,11,1,2,hr);R(15,11,1,1,hr);R(11,11,2,1,hr)
        for x in(9,13):R(x,12,2,2,(250,252,255),0)
        for x in(10,13):R(x,12,1,1,(30,70,150),0);R(x,13,1,1,(70,180,240),0)
        R(9,11,2,1,(40,36,50),0);R(13,11,2,1,(40,36,50),0);R(11,15,2,1,(190,120,112),0)
        R(16,16,24,16,ho);R(20,20,8,12,ho);R(23,20,2,12,(20,22,30));R(20,29,8,1,cy,0);R(32,29,8,1,cy,0);R(22,20,4,2,(18,20,28));R(25,23,2,2,cy,0);R(34,22,4,1,cy,0);R(35,23,2,3,cy,0)
        for (x,y) in((40,16),(32,48)):R(x,y,16,16,ho);R(x,y+6,16,1,cy,0);R(x,y+13,16,3,sk);R(x+8,y,4,4,sk)
        for (x,y) in((0,16),(16,48)):R(x,y,16,16,pt);R(x,y+13,16,3,sh);R(x,y+12,16,1,(22,24,34));R(x+8,y,4,4,(60,66,80));R(x,y+5,4,1,cy,0)
        Image.fromarray(S).save('res/skin.png',optimize=True);Image.fromarray(S).resize((512,512),0).save('/tmp/skin.png')
