# DAOHANG STUDIO : ตู้รถไฟน้ำท่วม (หน้าโหลด) -- โมเดลและภาพแสงเงาทำเองทั้งหมด
import bpy,bmesh,math,sys,struct,numpy as np
from mathutils import Vector,Matrix
A=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else sys.argv[1:]
D=bpy.data;bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;C=S.collection
WL=.17;CAM=Vector((0,-4.9,1.52));AIM=Vector((0,.6,1.12));TAN=.291
LAY={}  # ชั้นภาพของแต่ละชิ้น
def mat(n,col,rough=.5,metal=0,emit=0,ecol=None,dots=None,coat=0):
    m=D.materials.new(n);m.use_nodes=True;nt=m.node_tree;b=nt.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value=(*col,1);b.inputs['Roughness'].default_value=rough;b.inputs['Metallic'].default_value=metal
    if coat:b.inputs['Coat Weight'].default_value=coat
    if emit:b.inputs['Emission Color'].default_value=(*(ecol or col),1);b.inputs['Emission Strength'].default_value=emit
    if dots:
        tc=nt.nodes.new('ShaderNodeTexCoord');mp=nt.nodes.new('ShaderNodeMapping');v=nt.nodes.new('ShaderNodeTexVoronoi');r=nt.nodes.new('ShaderNodeValToRGB')
        mp.inputs['Scale'].default_value=(dots[1],)*3;v.inputs['Randomness'].default_value=.25 if len(dots)<3 else dots[2]
        nt.links.new(tc.outputs['Object'],mp.inputs[0]);nt.links.new(mp.outputs[0],v.inputs['Vector']);nt.links.new(v.outputs['Distance'],r.inputs[0])
        r.color_ramp.elements[0].position=.26;r.color_ramp.elements[0].color=(*dots[0],1);r.color_ramp.elements[1].position=.36;r.color_ramp.elements[1].color=(*col,1);nt.links.new(r.outputs[0],b.inputs['Base Color'])
    return m
wall=mat('wall',(.30,.52,.82),.38,coat=.3);wall2=mat('wall2',(.20,.40,.72),.4);door=mat('door',(.62,.76,.92),.32,coat=.4);navy=mat('navy',(.012,.03,.11),.3,coat=.5);ceil=mat('ceil',(.16,.34,.68),.5)
fab=mat('fab',(.012,.030,.15),.85,dots=((.03,.085,.34),34));fab2=mat('fab2',(.018,.055,.27),.8,dots=((.04,.12,.45),34));cyan=mat('cyan',(.03,.42,.80),.22,emit=.10,ecol=(.05,.6,1),coat=.6);pole=mat('pole',(.42,.68,.92),.2,metal=.55);rail=mat('rail',(.10,.26,.58),.3,metal=.5)
vent=mat('vent',(.06,.16,.42),.45);floor=mat('floor',(.02,.07,.20),.5);board=mat('board',(.36,.58,.86),.35,coat=.5);gold=mat('gold',(.75,.55,.18),.35,metal=.5);ink=mat('ink',(.03,.12,.38),.5);white=mat('white',(.8,.9,1),.4);skinp=mat('skinp',(.20,.24,.32),.7)
def put(o,m,l):
    C.objects.link(o) if o.name not in C.objects else None
    o.data.materials.clear();o.data.materials.append(m);LAY[o.name]=l;return o
def rbox(c,s,bev,m,l,rot=(0,0,0),seg=4):
    me=D.meshes.new('b');bm=bmesh.new();bmesh.ops.create_cube(bm,size=1);bmesh.ops.scale(bm,vec=s,verts=bm.verts)
    if bev:bmesh.ops.bevel(bm,geom=bm.edges[:],offset=bev,segments=seg,profile=.5,affect='EDGES')
    for f in bm.faces:f.smooth=bev>0
    bm.to_mesh(me);bm.free();o=D.objects.new('b',me);o.location=c;o.rotation_euler=rot
    if bev:
        w=o.modifiers.new('w','WEIGHTED_NORMAL');w.keep_sharp=False
    return put(o,m,l)
def tube(pts,r,m,l,round_=.12,cyc=False):
    cu=D.curves.new('t','CURVE');cu.dimensions='3D';cu.bevel_depth=r;cu.bevel_resolution=4;cu.use_fill_caps=True;P=[Vector(p) for p in pts];Q=[]
    for i,p in enumerate(P):
        if not cyc and i in(0,len(P)-1):Q.append(p);continue
        a=P[i-1]-p;b=P[(i+1)%len(P)]-p;k=min(round_,a.length*.49,b.length*.49);a=p+a.normalized()*k;b=p+b.normalized()*k
        for j in range(9):t=j/8;Q.append(a*(1-t)**2+p*2*t*(1-t)+b*t*t)
    s=cu.splines.new('POLY');s.points.add(len(Q)-1)
    for i,q in enumerate(Q):s.points[i].co=(*q,1)
    s.use_cyclic_u=cyc;s.use_smooth=True;return put(D.objects.new('t',cu),m,l)
def rrect(x,z,w,h,r,n=8):
    o=[]
    for cx,cz,a0 in((w/2-r,h/2-r,0),(-w/2+r,h/2-r,90),(-w/2+r,-h/2+r,180),(w/2-r,-h/2+r,270)):
        for i in range(n+1):a=math.radians(a0+90*i/n);o.append((x+cx+r*math.cos(a),z+cz+r*math.sin(a)))
    return o
def plate(loops,y,t,bev,m,l,axis='y'):  # แผ่นมีรู: loops = [ขอบนอก, รู...]
    cu=D.curves.new('p','CURVE');cu.dimensions='2D';cu.fill_mode='BOTH';cu.extrude=t/2-bev;cu.bevel_depth=bev;cu.bevel_resolution=3
    for L in loops:
        s=cu.splines.new('POLY');s.points.add(len(L)-1);s.use_cyclic_u=True
        for i,(x,z) in enumerate(L):s.points[i].co=(x,z,0,1)
    o=D.objects.new('p',cu)
    if axis=='y':o.rotation_euler=(math.pi/2,0,0);o.location=(0,y,0)
    else:o.rotation_euler=(math.pi/2,0,math.pi/2);o.location=(y,0,0)
    return put(o,m,l)
W=1.30 # ผิวหน้าผนัง
WIN=(0,2.06,2.36,1.02,.17)
# ผนังกลาง + กรอบหน้าต่าง
def rect(x0,x1,z0,z1):return[(x0,z0),(x1,z0),(x1,z1),(x0,z1)]
plate([rect(-2.28,2.28,-.1,3.2),rrect(*WIN)],W+.06,.12,.008,wall,0)
def frame(x,z,w,h,r,b,m,y,t,l=0):plate([rrect(x,z,w+b*2,h+b*2,r+b),rrect(x,z,w-.02,h-.02,r-.01)],y,t,.014,m,l)
frame(*WIN,.055,navy,W-.005,.10);frame(WIN[0],WIN[1],WIN[2]+.11,WIN[3]+.11,WIN[4]+.055,.035,wall2,W-.002,.05)
plate([rrect(WIN[0],WIN[1],WIN[2]+.02,WIN[3]+.02,WIN[4]),rrect(WIN[0],WIN[1],WIN[2]-.06,WIN[3]-.06,WIN[4]-.03)],W+.16,.16,.01,navy,0)
# แผ่นบอกเส้นทาง DAOHANG LINE
F=D.fonts.load('/home/claude/train/orb.ttf')
for s in(-1,1):
    rbox((s*1.66,W-.012,2.10),(.44,.035,.44),.016,board,0);rbox((s*1.66,W-.022,2.10),(.47,.03,.47),.02,wall2,0) if 0 else None
    for dx in(-.205,.205):
        for dz in(-.205,.205):rbox((s*1.66+dx*.93,W-.034,2.10+dz*.93),(.016,.012,.016),.004,rail,0)
t=D.curves.new('tx','FONT');t.body='DAOHANG';t.font=F;t.size=.072;t.align_x='CENTER';t.extrude=.001;o=D.objects.new('tx',t);o.location=(-1.66,W-.033,2.19);o.rotation_euler=(math.pi/2,0,0);put(o,ink,0)
t=D.curves.new('tx','FONT');t.body='LINE';t.font=F;t.size=.04;t.align_x='CENTER';t.extrude=.001;o=D.objects.new('tx',t);o.location=(-1.66,W-.033,2.13);o.rotation_euler=(math.pi/2,0,0);put(o,ink,0)
tube([(-1.82,W-.032,2.04),(-1.70,W-.032,2.04),(-1.62,W-.032,1.97),(-1.50,W-.032,1.97)],.006,ink,0,.03)
for x,z in((-1.82,2.04),(-1.74,2.04),(-1.66,2.005),(-1.58,1.97),(-1.50,1.97)):rbox((x,W-.033,z),(.024,.012,.024),.005,white,0)
for i in range(5):rbox((1.66-.0,W-.032,2.22-i*.055),(.28-(i%3)*.05,.004,.014),0,ink,0)
# เสาประตู + บานประตู
for s in(-1,1):
    rbox((s*2.36,W-.03,1.5),(.17,.24,3.4),.035,wall,0);rbox((s*4.02,W-.03,1.5),(.17,.24,3.4),.035,wall,0)
    for k in range(2):
        x=s*(2.83+k*.74);plate([rect(x-.365,x+.365,-.1,2.62),rrect(x,1.72,.46,1.02,.10)],W+.10,.07,.012,door,0);frame(x,1.72,.46,1.02,.10,.035,navy if k else wall2,W+.06,.05)
        plate([rrect(x,1.72,.47,1.03,.10),rrect(x,1.72,.44,1.0,.085)],W+.16,.12,.006,navy,0)
    rbox((s*3.20,W+.055,1.25),(.035,.03,2.7),.006,navy,0);rbox((s*3.165,W+.048,1.25),(.010,.03,2.7),0,gold,0);rbox((s*3.235,W+.048,1.25),(.010,.03,2.7),0,gold,0);rbox((s*2.462,W+.05,1.25),(.012,.03,2.7),0,gold,0)
    rbox((s*3.2,W-.02,2.78),(1.55,.26,.30),.04,wall2,0);rbox((s*3.2,W-.155,2.76),(.9,.02,.13),.008,navy,0)
    rbox((s*5.2,W+.06,1.5),(2.2,.12,3.4),.01,wall,0)
# เพดาน โค้งรับผนัง ราวจับ
tube([(-7,W-.02,2.74),(7,W-.02,2.74)],.05,wall2,0);rbox((0,W-.10,2.86),(4.5,.24,.16),.06,wall,0);rbox((0,0,3.02),(13,3.2,.1),0,ceil,0)
for i in range(-9,10):rbox((i*.62,.1,2.955),(.05,2.3,.05),.01,wall2,0)
for y in(.95,.62,.30):tube([(-6.5,y,2.70),(6.5,y,2.70)],.020 if y>.4 else .027,pole,2)
for i in range(-10,11):tube([(i*.55+.2,.30,2.70),(i*.55+.2,1.22,2.72)],.013,pole,2)
# เบาะ 6 ที่
for i in range(6):
    x=(i-2.5)*.68
    rbox((x,.815,.455),(.668,.78,.17),.055,fab2,1,seg=5);rbox((x,1.165,.95),(.668,.17,.92),.06,fab,1,rot=(math.radians(-6),0,0),seg=5)
    rbox((x,1.100,.60),(.66,.10,.08),.03,navy,1)
rbox((0,1.27,1.405),(4.10,.10,.07),.02,wall2,1)
rbox((0,.84,.19),(4.10,.72,.38),.01,vent,1)
for i in range(6):
    x=(i-2.5)*.68;rbox((x,.478,.20),(.60,.02,.30),.01,vent,1)
    for k in range(6):rbox((x,.464,.315-k*.045),(.54,.022,.016),.004,rail,1,rot=(.5,0,0))
tube([(-2.06,.425,.395),(2.06,.425,.395)],.026,rail,1);tube([(-2.06,.44,.345),(2.06,.44,.345)],.012,pole,1)
# แผงกั้นหัวท้ายเบาะ
prof=[]
for (y,z,r) in((.30,-.1,.02),(.30,1.48,.24),(1.28,1.72,.10),(1.28,-.1,.02)):prof.append((y,z,r))
def rpoly(P,n=8):
    o=[]
    for i,(x,z,r) in enumerate(P):
        p=Vector((x,z));a=(Vector(P[i-1][:2])-p).normalized()*r;b=(Vector(P[(i+1)%len(P)][:2])-p).normalized()*r
        for j in range(n+1):t=j/n;q=(p+a)*(1-t)**2+p*2*t*(1-t)+(p+b)*t*t;o.append((q.x,q.y))
    return o
for s in(-1,1):
    plate([rpoly(prof)],s*2.14,.13,.035,cyan,1,axis='x');tube([(s*2.14,.262,-.1),(s*2.14,.262,1.50),(s*2.14,1.30,1.78)],.024,pole,1,.26)
    tube([(s*2.255,.55,.95),(s*2.32,.45,.95),(s*2.32,.45,1.45),(s*2.255,.55,1.45)],.016,pole,1,.05)
# เสาจับ
for x in(-.98,.98):
    tube([(x,.30,2.95),(x,.30,.47),(x+.0,.43,.395)],.030,pole,2,.10)
    rbox((x,.30,2.70),(.085,.085,.085),.03,rail,2);rbox((x,.425,.395),(.10,.09,.09),.03,pole,2);tube([(x,.30,1.02),(x,.30,1.10)],.036,rail,2)
# พื้นและผนังฝั่งตรงข้าม (กล้องไม่เห็น แต่ให้แสงสะท้อน)
hid=[rbox((0,-.6,-.05),(13,4.2,.1),0,floor,9),rbox((0,-2.75,.55),(13,.1,1.3),0,wall,9),rbox((0,-2.75,2.85),(13,.1,.5),0,wall,9),rbox((-6.6,-.6,1.5),(.1,4.2,3.2),0,wall,9),rbox((6.6,-.6,1.5),(.1,4.2,3.2),0,wall,9)]
water=mat('water',(.01,.07,.22),.08);hid.append(rbox((0,-.9,WL-.02),(13,3.4,.02),0,water,9))
# ตัวแทนตัวละคร ให้เงาตกบนเบาะ
px=1/16;prox=[rbox((0,.60,.54+.36),(.5,.25,.74),0,skinp,8,rot=(.20,0,0)),rbox((0,.48,1.47),(.5,.5,.5),0,skinp,8)]
for s in(-1,1):prox+=[rbox((s*.15,.50,.66),(.25,.30,.25),0,skinp,8),rbox((s*.17,.33,.38),(.25,.25,.56),0,skinp,8),rbox((s*.37,.42,.95),(.25,.25,.5),0,skinp,8,rot=(-.6,0,0))]
# แสง: ฟ้านอกหน้าต่าง + ฝั่งตรงข้าม + ไฟเพดาน
def light(loc,rot,sx,sy,e,col):
    l=D.lights.new('a','AREA');l.shape='RECTANGLE';l.size=sx;l.size_y=sy;l.energy=e;l.color=col;o=D.objects.new('a',l);o.location=loc;o.rotation_euler=rot;C.objects.link(o);o.visible_camera=False;return o
mode=A[0];out=A[1];smp=int(A[2]) if len(A)>2 else 64;k=float(A[3]) if len(A)>3 else 1
DAY='night' not in out
r=math.pi/2
if DAY:
    light((0,1.62,2.06),(-r,0,0),2.3,.98,62,(.80,.92,1))                # หน้าต่างกลาง หันเข้าในรถ (-y)
    for s in(-1,1):
        for q in range(2):light((s*(2.83+q*.74),1.60,1.72),(-r,0,0),.42,.96,26,(.80,.92,1))
    light((0,-2.7,1.9),(r,0,0),11,1.3,150,(.62,.82,1))                 # หน้าต่างฝั่งกล้อง
    light((0,-.6,2.90),(0,0,0),9,.5,46,(.72,.88,1))
else:
    for x in(-3.2,0,3.2):light((x,-.3,2.90),(0,0,0),1.8,.22,34,(.70,.90,1))
    light((0,1.62,2.06),(-r,0,0),2.3,.98,5,(.25,.45,1));light((0,-2.7,1.9),(r,0,0),11,1.3,16,(.25,.45,1))
S.world=D.worlds.new('w');S.world.use_nodes=True;S.world.node_tree.nodes['Background'].inputs[0].default_value=(.02,.05,.12,1)
S.render.engine='CYCLES';cy=S.cycles;cy.samples=smp;cy.use_denoising=True;cy.use_adaptive_sampling=True;cy.adaptive_threshold=.02;cy.max_bounces=8;cy.diffuse_bounces=5;cy.sample_clamp_indirect=6;cy.caustics_reflective=False;cy.caustics_refractive=False
S.render.film_transparent=True;S.render.threads_mode='AUTO';S.view_settings.view_transform='Raw';S.render.image_settings.file_format='OPEN_EXR';S.render.image_settings.color_depth='16';S.render.image_settings.color_mode='RGBA'
cam=D.objects.new('c',D.cameras.new('c'));C.objects.link(cam);S.camera=cam;cam.data.sensor_fit='HORIZONTAL'
# ภาพกว้างกว่าจอ เผื่อกล้องขยับ
PW,PH,ZF=2800,1280,1.14
def setcam(mir,scale):
    w,h=int(PW*scale),int(PH*scale);S.render.resolution_x=w;S.render.resolution_y=h;S.render.resolution_percentage=100
    p=CAM.copy();a=AIM.copy()
    if mir:p.z=2*WL-p.z;a.z=2*WL-a.z
    cam.location=p;cam.rotation_euler=(a-p).to_track_quat('-Z','Y').to_euler();cam.data.angle_x=2*math.atan(TAN*ZF*w/h)
def show(ls):
    for o in list(C.objects):
        if o.name in LAY:o.visible_camera=LAY[o.name] in ls
if mode=='plate':
    L=A[4];setcam(L=='m',k);show({'0':(0,),'1':(1,),'2':(2,),'m':(0,1,2),'all':(0,1,2,8)}[L]);S.render.filepath=out;bpy.ops.render.render(write_still=True)
elif mode=='probe':
    show((0,1,2,9));[setattr(o,'hide_render',True) for o in prox];cam.data.type='PANO';cam.data.panorama_type='EQUIRECTANGULAR' if hasattr(cam.data,'panorama_type') else None
    if hasattr(cam.data,'cycles') and hasattr(cam.data.cycles,'panorama_type'):cam.data.cycles.panorama_type='EQUIRECTANGULAR'
    for o in C.objects:
        if o.type=='LIGHT':o.visible_camera=True
    cam.location=(0,.55,1.15);cam.rotation_euler=(r,0,0);S.render.resolution_x=128;S.render.resolution_y=64;S.render.film_transparent=False;S.render.filepath=out;bpy.ops.render.render(write_still=True)
elif mode=='mesh':
    dg=bpy.context.evaluated_depsgraph_get();V=[]
    for o in C.objects:
        l=LAY.get(o.name,9)
        if l>2:continue
        e=o.evaluated_get(dg);me=e.to_mesh();me.calc_loop_triangles();M=o.matrix_world
        co=np.empty(len(me.vertices)*3,'f4');me.vertices.foreach_get('co',co);co=co.reshape(-1,3)@np.array(M.to_3x3()).T+np.array(M.translation)
        ix=np.empty(len(me.loop_triangles)*3,'i4');me.loop_triangles.foreach_get('vertices',ix);tri=co[ix.reshape(-1,3)]
        V.append(np.concatenate([tri,np.full((*tri.shape[:2],1),l,'f4')],2));e.to_mesh_clear()
    V=np.concatenate(V).astype('f4');print('tris',len(V));np.save(out,V)
