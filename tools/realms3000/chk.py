import struct,zlib,os,re,math
R='out/region/'
def nbt(d):
    p=0
    def st():
        nonlocal p;n=struct.unpack_from('>H',d,p)[0];s=d[p+2:p+2+n].decode('utf8','replace');p+=2+n;return s
    def v(t):
        nonlocal p
        if t in(1,2,3,4,5,6):
            f,n={1:('>b',1),2:('>h',2),3:('>i',4),4:('>q',8),5:('>f',4),6:('>d',8)}[t];x=struct.unpack_from(f,d,p)[0];p+=n;return x
        if t==8:return st()
        if t in(7,11,12):
            n=struct.unpack_from('>i',d,p)[0];p+=4;w={7:1,11:4,12:8}[t];x=struct.unpack_from('>%d%s'%(n,{7:'b',11:'i',12:'q'}[t]),d,p);p+=n*w;return x
        if t==9:
            q=d[p];n=struct.unpack_from('>i',d,p+1)[0];p+=5;return[v(q) for _ in range(n)]
        o={}
        while True:
            q=d[p];p+=1
            if q==0:return o
            k=st();o[k]=v(q)
    p=1;st();return v(10)
C={}
def chunk(cx,cz):
    if (cx,cz) in C:return C[cx,cz]
    f=R+f'r.{cx>>5}.{cz>>5}.mca';d=open(f,'rb').read();i=(cx&31)+(cz&31)*32;o=struct.unpack_from('>I',d,i*4)[0];q=(o>>8)*4096;n=struct.unpack_from('>I',d,q)[0];C[cx,cz]=nbt(zlib.decompress(d[q+5:q+4+n]));return C[cx,cz]
def blk(x,y,z):
    c=chunk(x>>4,z>>4)
    for s in c['sections']:
        if s['Y']==y>>4:
            b=s['block_states'];pl=b['palette']
            if len(pl)==1:e=pl[0]
            else:
                n=max(4,(len(pl)-1).bit_length());i=((y&15)<<8)|((z&15)<<4)|(x&15);per=64//n;e=pl[((b['data'][i//per]&(2**64-1))>>((i%per)*n))&((1<<n)-1)]
            return e['Name'].replace('minecraft:','')
    return 'air'
RP=[];G={};sp=0;ch=0
for f in sorted(os.listdir(R)):
    d=open(R+f,'rb').read()
    for i in range(1024):
        o=struct.unpack_from('>I',d,i*4)[0]
        if not o>>8:continue
        q=(o>>8)*4096;n=struct.unpack_from('>I',d,q)[0];raw=zlib.decompress(d[q+5:q+4+n])
        if b'command_block' not in raw and b'mob_spawner' not in raw and b'chest' not in raw:continue
        for e in nbt(raw).get('block_entities',[]):
            if e['id'].endswith('command_block'):
                m=re.search(r'tp @\S+ (-?\d+) (-?\d+) (-?\d+)$',e['Command']);
                if e['auto']:RP.append((e['x'],e['y'],e['z'],e['Command'],nbt(raw)['block_ticks']));continue
                G.setdefault(tuple(map(int,m.groups())),[]).append((e['x'],e['y'],e['z']))
            sp+='spawner' in e['id'];ch+=e['id'].endswith('chest')
print('spawners',sp,'chests',ch)
L=[]
for t,ps in G.items():
    seen=[]
    for a in ps:
        if all(math.dist(a,b)>6 for b in seen):seen.append(a)
    print(t,'gates',len(seen),'below',blk(t[0],t[1]-1,t[2]),'feet',blk(*t),'head',blk(t[0],t[1]+1,t[2]))
    for a in seen:L.append((a,t,blk(a[0],a[1]+1,a[2])))
open('gates.txt','w').write('\n'.join(f'{a[0]+.5} {a[1]+1.1} {a[2]+.5} {t[0]+.5} {t[1]} {t[2]+.5}' for a,t,_ in L));print(len(L),{x[2] for x in L})

print('repeating',len(RP),all(any((t['x'],t['y'],t['z'])==r[:3] for t in r[4]) for r in RP));print(RP[0][3:],RP[-1][3:])
