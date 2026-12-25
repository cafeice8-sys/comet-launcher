import struct,os,random,zlib,gzip,subprocess,glob,sys
B=sys.argv[1];W=B+'/world'
for d in('region','entities','poi','playerdata'):os.makedirs(W+'/'+d)
fake=lambda t:b'\x0a\x00\x00\x08\x00\x01t'+struct.pack('>H',len(t))+t.encode()+b'\0'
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
old=[(x,z) for z in range(-8,0) for x in range(-21,-13)]
for x,z in old:
    for q in('region','entities'):wr(f'{W}/{q}/r.{x}.{z}.mca',{3:fake(f'{q}{x},{z}')})
edge=[(-22,-8),(-13,0),(-21,0),(-14,-9),(0,0)]
for x,z in edge:
    for q in('region','entities','poi'):wr(f'{W}/{q}/r.{x}.{z}.mca',{1:fake(f'k{q}{x},{z}')})
keep={(q,x,z):open(f'{W}/{q}/r.{x}.{z}.mca','rb').read() for x,z in edge for q in('region','entities','poi')}
def pl(x,y,z,dim='minecraft:overworld'):
    s=lambda t:struct.pack('>H',len(t))+t.encode();return gzip.compress(b'\x0a\0\0'+b'\x09'+s('Pos')+b'\x06'+struct.pack('>iddd',3,x,y,z)+b'\x08'+s('Dimension')+s(dim)+b'\x05'+s('FallDistance')+struct.pack('>f',9)+b'\0')
P={'plaza':(-8700,67,-1970),'oldfar':(-10700,90,-10),'far':(100,64,100),'neth':(-8743,60,-2098)}
for a,v in P.items():open(f'{W}/playerdata/{a}.dat','wb').write(pl(*v,'minecraft:the_nether' if a=='neth' else 'minecraft:overworld'))
b4={a:open(f'{W}/playerdata/{a}.dat','rb').read() for a in P}
L="/mnt/user-data/uploads/Comet Launcher/minecraft/libraries";cp='/home/claude/r5/cls:'+':'.join(glob.glob(L+'/**/slf4j*.jar',recursive=True))
for run in range(2):
    r=subprocess.run(['java','-Xmx1500m','-cp',cp,'th.daohang.realms4.Realms',W,'/home/claude/r5/daohang-realms-4000-4.0.0.jar'],capture_output=True,text=True);print(r.stdout[-700:],r.stderr[-1500:])
S='/home/claude/w5/region/'
print('new equal',all(rd(S+f)==rd(W+'/region/'+f) for f in os.listdir(S)),'region files',len(os.listdir(W+'/region')),'expect',64+len(edge),'ent',len(os.listdir(W+'/entities')))
print('edge same',all(open(f'{W}/{q}/r.{x}.{z}.mca','rb').read()==v for (q,x,z),v in keep.items()))
bk=B+'/world_backup_before_4000';print('backup',len(os.listdir(bk+'/region')),len(os.listdir(bk+'/entities')),os.listdir(bk+'/playerdata'),'staging gone',not os.path.exists(B+'/realms4000_staging'))
for a in P:
    q=open(f'{W}/playerdata/{a}.dat','rb').read();r=gzip.decompress(q);i=r.index(b'Pos');print(a,struct.unpack('>ddd',r[i+8:i+32]),'same' if q==b4[a] else 'moved')
