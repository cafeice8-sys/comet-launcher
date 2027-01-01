import subprocess,os,re,collections,datetime,sys
if not os.path.exists('rec.jfr'):sys.exit()
P=[l for l in open('probe-out/phases.txt',errors='ignore')];ph=[]
for l in P:
    m=re.search(r'PROBE (\d+) PHASE-(BEGIN|END) (\S+)',l)
    if m:ph.append((int(m[1])/1000,m[2],m[3]))
R=[(ph[i][0],ph[i+1][0],ph[i][2]) for i in range(0,len(ph)-1,2)];print(R)
pr=subprocess.Popen([os.path.join(os.environ['JAVA_HOME'],'bin','jfr'),'print','--events','jdk.ExecutionSample,jdk.NativeMethodSample','--stack-depth','90','rec.jfr'],stdout=subprocess.PIPE,text=True,encoding='utf8',errors='ignore')
subprocess.run([os.path.join(os.environ['JAVA_HOME'],'bin','jfr'),'summary','rec.jfr'])
threads=collections.Counter()
inc=collections.defaultdict(collections.Counter);slf=collections.defaultdict(collections.Counter);tot=collections.Counter();t=None;st=[];ins=False;th=''
off=-datetime.datetime.now().astimezone().utcoffset().total_seconds();day=datetime.datetime.now()
def flush():
    if t is None or not re.search('Render thread|"main"',th) or not st:return
    for a,b,n in R:
        if a<=t<=b:
            tot[n]+=1;slf[n][st[0]]+=1
            for f in set(st):inc[n][f]+=1
for l in pr.stdout:
    s=l.strip()
    if s.startswith('startTime'):
        m=re.search(r'(\d+):(\d+):(\d+)\.(\d+)(?: \((\d{4})-(\d\d)-(\d\d)\))?',s);d=datetime.datetime(int(m[5]),int(m[6]),int(m[7]),int(m[1]),int(m[2]),int(m[3]),int(m[4])*1000) if m[5] else day.replace(hour=int(m[1]),minute=int(m[2]),second=int(m[3]));t=d.timestamp();st=[];th=''
    elif s.startswith('sampledThread'):th=s;threads[s[:70]]+=1
    elif s.startswith('stackTrace'):ins=True
    elif s==']':ins=False
    elif s=='}':flush();t=None
    elif ins and 'line:' in s:st.append(re.sub(r'\(.*','',s))
print(threads.most_common(8))
for a,b,n in R:
    T=tot[n] or 1;print('=== PHASE',n,'samples',tot[n])
    for f,c in inc[n].most_common(70):print('INC %5.1f %s'%(100*c/T,f))
    for f,c in slf[n].most_common(20):print('SELF %5.1f %s'%(100*c/T,f))

J=os.path.join(os.environ['JAVA_HOME'],'bin','jfr')
def scan(ev,pick,title,weight=False):
    c=collections.Counter();c2=collections.Counter();th='';st=[];ins=False;w=1;tt=0
    for l in subprocess.Popen([J,'print','--events',ev,'--stack-depth','40','rec.jfr'],stdout=subprocess.PIPE,text=True,encoding='utf8',errors='ignore').stdout:
        s=l.strip()
        if s.startswith('jdk.'):th='';st=[];w=1
        elif 'hread = ' in s:th=s
        elif s.startswith('weight = '):
            m=re.match(r'weight = ([\d.]+) (\w+)',s);w=float(m[1])*{'bytes':1e-6,'kB':1e-3,'MB':1,'GB':1e3}[m[2]] if m else 1
        elif s.startswith('stackTrace'):ins=True
        elif s==']':ins=False
        elif s=='}':
            if st and re.search(pick,th):
                tt+=w if weight else 1;c[st[0]]+=w if weight else 1
                for f in set(st):c2[f]+=w if weight else 1
        elif ins and 'line:' in s:st.append(re.sub(r'\(.*','',s))
    print('=== '+title,round(tt));T=tt or 1
    for f,n in c2.most_common(75):print('INC %5.1f %s'%(100*n/T,f))
    for f,n in c.most_common(25):print('SELF %5.1f %s'%(100*n/T,f))
scan('jdk.ExecutionSample','Server thread','SERVER THREAD')
scan('jdk.ObjectAllocationSample','Render thread|"main"','ALLOC RENDER MB',True)
