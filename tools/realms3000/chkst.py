# ตรวจชื่อบล็อกมอดกับทะเบียนจริง
import re,sys
R={}
for l in open('/tmp/t3/reg.txt'):
    if l.startswith('B '):
        m=re.match(r'B (\S+?)(?:\[(.*?)\])?( BE)? L(\d+)',l)
        if m:R[m[1]]=({k.split('=')[0]:k.split('=')[1] for k in (m[2] or '').split(',') if k},bool(m[3]))
bad=0;be=set();n=0
for f in sys.argv[1:]:
    for l in open(f):
        a=l.split()
        if not a or a[0].startswith('minecraft:'):continue
        n+=1
        if a[0] not in R:print('BAD',a[0]);bad+=1;continue
        if R[a[0]][1]:be.add(a[0])
        for p in a[1:]:
            if p.split('=')[0] not in R[a[0]][0]:print('BADPROP',l.strip());bad+=1
print('mod states',n,'bad',bad,'BE',be)
