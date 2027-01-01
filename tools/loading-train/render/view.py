import sys,numpy as np,OpenEXR
from PIL import Image
def rd(f):
    with OpenEXR.File(f) as e:
        c=e.channels();return (c['RGBA'].pixels if 'RGBA' in c else np.stack([c[k].pixels for k in 'RGBA'],-1)).astype('f4')
if __name__=='__main__':
    a=rd(sys.argv[1]);c=a[...,:3]*float(sys.argv[3] if len(sys.argv)>3 else 1);c=c+(1-a[...,3:])*np.array([.75,.9,1.])*2
    c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);Image.fromarray((np.clip(c,0,1)**(1/2.2)*255).astype('u1')).save(sys.argv[2])
