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
    for f,c in inc[n].most_common(150):print('INC %5.1f %s'%(100*c/T,f))
    for f,c in slf[n].most_common(40):print('SELF %5.1f %s'%(100*c/T,f))
