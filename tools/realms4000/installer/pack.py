import struct,zlib,glob,os,zipfile
from multiprocessing import Pool
S='/home/claude/w5/region/'
def one(f):
    d=open(S+f,'rb').read();L=[];raw=[]
    for i in range(1024):
        o=struct.unpack('>I',d[i*4:i*4+4])[0]
        if o>>8:
            p=(o>>8)*4096;n=struct.unpack('>I',d[p:p+4])[0];r=zlib.decompress(d[p+5:p+4+n]);raw.append(r);L.append(len(r))
        else:L.append(0)
    z=struct.pack('>1024I',*L)+zlib.compress(b''.join(raw),9);open('/home/claude/r5/parts/'+f.replace('.mca','.bin'),'wb').write(z);return f,len(z)
def cur(s):
    r={}
    for f in glob.glob(s+'/*.mca'):
        d=open(f,'rb').read(4096);r[os.path.basename(f)]={i for i in range(1024) if struct.unpack('>I',d[i*4:i*4+4])[0]>>8}
    return r
if __name__=='__main__':
    with Pool(2) as p: r=sorted(p.imap_unordered(one,os.listdir(S)))
    print('regions',len(r),'MB',sum(x[1] for x in r)/1e6)
