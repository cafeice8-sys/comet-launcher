import struct,zlib,glob,os,zipfile
from multiprocessing import Pool
S='/home/claude/wg2/out/region/'
def one(f):
    d=open(S+f,'rb').read();L=[];raw=[]
    for i in range(1024):
        o=struct.unpack('>I',d[i*4:i*4+4])[0]
        if o>>8:
            p=(o>>8)*4096;n=struct.unpack('>I',d[p:p+4])[0];r=zlib.decompress(d[p+5:p+4+n]);raw.append(r);L.append(len(r))
        else:L.append(0)
    z=struct.pack('>1024I',*L)+zlib.compress(b''.join(raw),9);open('/tmp/realms/parts/'+f.replace('.mca','.bin'),'wb').write(z);return f,len(z)
def cur(s):
    r={}
    for f in glob.glob(s+'/*.mca'):
        d=open(f,'rb').read(4096);r[os.path.basename(f)]={i for i in range(1024) if struct.unpack('>I',d[i*4:i*4+4])[0]>>8}
    return r
if __name__=='__main__':
    v1=cur('/home/claude/worldgen/srv/skycontinent');pt=cur('/tmp/merge/patch');n=0
    for l in open('/tmp/merge/patch/patch.txt'):
        a=l.split();c={int(x) for x in a[2:]};v1[a[0]]=(v1.get(a[0],set())-c)|pt.get(a[0],set())
    v1={k:v for k,v in v1.items() if v};o=struct.pack('>I',len(v1))
    for k,v in sorted(v1.items()):
        b=bytearray(128)
        for i in v:b[i>>3]|=1<<(i&7)
        o+=struct.pack('>H',len(k))+k.encode()+bytes(b);n+=len(v)
    open('/tmp/realms/res/old.bin','wb').write(o);print('old regions',len(v1),'chunks',n)
    with Pool(2) as p: r=sorted(p.imap_unordered(one,os.listdir(S)))
    print('regions',len(r),'MB',sum(x[1] for x in r)/1e6)
    k=0;sz=0;z=None
    for f,s in r:
        if z is None or sz+s>92e6:
            if z:z.close()
            k+=1;sz=0;z=zipfile.ZipFile(f'/tmp/realms/daohang-realms-data-{k}-1.0.0.jar','w',zipfile.ZIP_STORED)
            z.writestr('META-INF/MANIFEST.MF','Manifest-Version: 1.0\r\n\r\n');z.writestr('META-INF/mods.toml',f'modLoader="lowcodefml"\nloaderVersion="[1,)"\nlicense="All rights reserved"\n[[mods]]\nmodId="daohangrealmsdata{k}"\nversion="1.0.0"\ndisplayName="Daohang Realms data {k}"\ndisplayTest="IGNORE_ALL_VERSION"\n');z.writestr('pack.mcmeta',open('/tmp/realms/res/pack.mcmeta').read())
        b=f.replace('.mca','.bin');z.write('/tmp/realms/parts/'+b,'realms/'+b);sz+=s
    z.close()
