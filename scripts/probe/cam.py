import sys,time
from PIL import ImageGrab
t0=time.time();e=0
while True:
    t=time.time()-t0
    try:ImageGrab.grab().save('%s_%06.1f.jpg'%(sys.argv[1],t),quality=88)
    except Exception as x:
        e+=1
        if e<4:print('grab',x,flush=True)
    time.sleep(2)
