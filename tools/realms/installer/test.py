import struct,os,shutil,random,zlib,gzip,subprocess,glob,sys,io
W='/tmp/rw/world';shutil.rmtree('/tmp/rw',ignore_errors=True);os.makedirs(W+'/region');os.makedirs(W+'/entities');os.makedirs(W+'/playerdata');BK='/tmp/rw/world_backup_before_sky_continent/region';os.makedirs(BK)
def rd(f):
    d=open(f,'rb').read();r={}
    for i in range(1024):
        o=struct.unpack('>I',d[i*4:i*4+4])[0]
        if o>>8:p=(o>>8)*4096;n=struct.unpack('>I',d[p:p+4])[0];r[i]=zlib.decompress(d[p+5:p+4+n])
    return r
def wr(f,c):
    h=bytearray(8192);b=b'';s=2
    for i,v in c.items():
        z=zlib.compress(v,1);e=struct.pack('>IB',len(z)+1,2)+z;n=(len(e)+4095)//4096;e=e.ljust(n*4096,b'\0');h[i*4:i*4+4]=struct.pack('>I',s<<8|n);s+=n;b+=e
    open(f,'wb').write(bytes(h)+b)
random.seed(3);d=open('res/old.bin','rb').read();n=struct.unpack('>I',d[:4])[0];p=4;bits={}
for _ in range(n):
    l=struct.unpack('>H',d[p:p+2])[0];k=d[p+2:p+2+l].decode();b=d[p+2+l:p+130+l];p+=130+l;bits[k]={i for i in range(1024) if b[i>>3]>>(i&7)&1}
exp={};ks=list(bits)[:14]
fake=lambda t:b'\x0a\x00\x00\x08\x00\x01t'+struct.pack('>H',len(t))+t.encode()+b'\0'
for k in ks:
    cur={i:fake(f'cur{k}{i}') for i in range(1024) if i in bits[k] or random.random()<.5};org={i:fake(f'org{k}{i}') for i in range(1024) if random.random()<.4};wr(W+'/region/'+k,cur);wr(BK+'/'+k,org)
    exp[k]={i:(org[i] if i in bits[k] else cur[i]) for i in range(1024) if (i in org if i in bits[k] else i in cur)}
wr(W+'/region/r.-18.-5.mca',{5:fake('him')});wr(W+'/entities/r.-18.-5.mca',{5:fake('e')});wr(W+'/entities/'+ks[0],{i:fake('m') for i in range(1024)});wr(W+'/region/r.9.9.mca',{1:fake('far')})
open(W+'/daohang_sky_continent.txt','w').write('x');open(W+'/level.dat','w').write('x')
def pl(x,y,z,dim='minecraft:overworld'):
    s=lambda t:struct.pack('>H',len(t))+t.encode();return gzip.compress(b'\x0a\0\0'+b'\x09'+s('Pos')+b'\x06'+struct.pack('>iddd',3,x,y,z)+b'\x08'+s('Dimension')+s(dim)+b'\x05'+s('FallDistance')+struct.pack('>f',9)+b'\0')
P={'him':(-8743.5,76,-2098.4),'old':(-832,72,-5324),'far':(100,64,100),'neth':(-8743,60,-2098)}
for a,v in P.items():open(f'{W}/playerdata/{a}.dat','wb').write(pl(*v,'minecraft:the_nether' if a=='neth' else 'minecraft:overworld'))
b4={a:open(f'{W}/playerdata/{a}.dat','rb').read() for a in P}
L="/mnt/user-data/uploads/Comet Launcher/minecraft/libraries";cp='cls:'+':'.join(glob.glob(L+'/**/slf4j*.jar',recursive=True))
for run in range(2):print(subprocess.run(['java','-Xmx1500m','-cp',cp,'th.daohang.realms.Realms',W,'/tmp/realms','res/old.bin'],capture_output=True,text=True).stdout[-900:])
bad=0
for k in ks:
    if rd(W+'/region/'+k)!=exp[k]:bad+=1
print('old regions wrong',bad,'of',len(ks));print('far untouched',rd(W+'/region/r.9.9.mca')=={1:fake('far')},'staging gone',not os.path.exists('/tmp/rw/realms_staging'))
e=rd(W+'/entities/'+ks[0]);print('entities cleared',set(e)==set(range(1024))-bits[ks[0]],'new-area entities removed',not os.path.exists(W+'/entities/r.-18.-5.mca'),'backup',os.listdir('/tmp/rw/world_backup_before_realms'),rd('/tmp/rw/world_backup_before_realms/region/r.-18.-5.mca')=={5:fake('him')})
for a in P:
    q=open(f'{W}/playerdata/{a}.dat','rb').read();r=gzip.decompress(q);i=r.index(b'Pos');print(a,struct.unpack('>ddd',r[i+8:i+32]),'same' if q==b4[a] else 'moved')
S='/home/claude/wg2/out/region/';f=random.sample(os.listdir(S),25);print('new regions equal',all(rd(S+x)==rd(W+'/region/'+x) for x in f),len(glob.glob(W+'/region/*')))
