import sys,time
from PIL import ImageGrab
import ctypes
u=ctypes.windll.user32
def win(cmd):
    def cb(h,_):
        b=ctypes.create_unicode_buffer(200);u.GetWindowTextW(h,b,200)
        if b.value.startswith('Minecraft') and u.IsWindowVisible(h):u.ShowWindow(h,cmd);print('window',cmd,b.value,flush=True)
        return True
    u.EnumWindows(ctypes.WINFUNCTYPE(ctypes.c_bool,ctypes.c_void_p,ctypes.c_void_p)(cb),0)
todo=[(20,3),(32,9),(95,3)] if sys.argv[1].endswith('b') else []
t0=time.time();e=0
while True:
    t=time.time()-t0
    if todo and t>todo[0][0]:win(todo.pop(0)[1])
    try:ImageGrab.grab().save('%s_%06.1f.jpg'%(sys.argv[1],t),quality=88)
    except Exception as x:
        e+=1
        if e<4:print('grab',x,flush=True)
    time.sleep(2)
