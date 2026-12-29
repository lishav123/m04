"""A weighted 15-bone kurta-clad adult. Model forward is -Y (+Z in glTF).
One 1.24 m stride, exact planted-ankle intervals, three 30 Hz baked actions.
"""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent))
from common import *
from math import acos, atan, copysign
from mathutils import Quaternion
import json

start()
H,K,A = .921,.512,.108
shoulder, elbow, wrist = 1.382,1.081,.832
skin='ad6b48'; dark='79432f'; hair='271d1b'
layers={name:Batch(name,2.2,False) for name in ('Face','Hair','Kurta','Trousers','Scarf','Shoes','Details','Topi','Spectacles','Moustache','Edging')}
face,cap,shirt,pants,scarf,boots,trim,topi,specs,stache,edging = layers.values()
sides=[(-1,'R'),(1,'L')]

def sat(v):return min(1,max(0,v))
def blend(a,b,t):return {a:1-sat(t),b:sat(t)}
def sleeve(p):
    z=p[2]
    if z<elbow+.043: return blend('Forearm'+suffix,'Arm'+suffix,(z-elbow+.043)/.086)
    return {'Arm'+suffix:1}

def body(p):
    x,y,z=p
    if z<.935:
        left=sat(.5+x*9.5)
        influence=.99*sat((.932-z)/.178)
        return {'ThighL':left*influence,'ThighR':(1-left)*influence,'Hips':1-influence}
    return blend('Hips','Spine',(z-.95)/.265)

def profile(layer,rings,c,n=16,pleat=0,shades=None):
    rows=[]
    for j,(z,x,y,w,d) in enumerate(rings):
        pts=[]
        for i,(u,v) in enumerate(circle(n)):
            wave=pleat*(.64*sin(TAU*6*i/n+j*.6)+.28*cos(TAU*4*i/n-j*.29))
            pts.append((x+u*(w+wave),y+v*(d+wave),z+wave*.37))
        rows.append(pts)
    layer.loft(rows,c,shades=shades)

for s,suffix in sides:
    x=s*.092
    boots.weight={'Foot'+suffix:1}
    # Leather jutti, rounded upturned toe, contrasting welt and heel
    for z,h,col in [(.001,.023,'39251b'),(.024,.011,'93653c')]:
        boots.loft([[(x+u*(.061-.009*v),-.054+.136*v,z+t) for u,v in circle(14)] for t in [0,h]],col)
    boots.loft([[(x+u*w*(1-.11*v),cy+d*v,z+lift*(-v)) for u,v in circle(14)] for z,w,cy,d,lift in [
        (.03,.062,-.054,.136,0),(.046,.064,-.055,.135,.001),(.077,.058,-.048,.127,-.007),
        (.107,.05,-.004,.071,-.006),(.128,.044,.007,.056,0)]],'513329',shades=[.4,.96,1,.95,.47])
    boots.tube([(x+.048*u,-.102+.017*u*u,.076-.012*u*u) for u in [-1,-.5,0,.5,1]],.0035,'c68548',5)
    pants.weight=lambda p: blend('Shin'+suffix,'Thigh'+suffix,(p[2]-K+.079)/.158)
    profile(pants,[
        (.092,x,.01,.051,.057),(.104,x,.004,.063,.069),(.129,x,-.006,.062,.075),
        (.151,x,.001,.053,.062),(.173,x,.005,.062,.073),(.197,x,.004,.058,.061),
        (.25,x,.007,.059,.067),(.366,x,.01,.077,.081),(.441,x,-.002,.069,.075),
        (.484,x,.004,.071,.083),(.51,x,-.009,.073,.08),(.54,x,-.004,.071,.08),(.56,x,.002,.079,.091),
        (.63,x,0,.087,.095),(.696,x,.002,.084,.088),(.736,x,.004,.068,.068),(.764,x,0,.052,.054)],
        'fffcf5',12,.005,[.63,.83,.91,.49,.89,.67,.88,1,.83,.91,.88,.78,.95,1,.76,.61,.41])
    # Skin passes under the cuff. One continuous profile through the elbow.
    face.weight=lambda p: blend('Hand'+suffix,'Forearm'+suffix,(p[2]-wrist+.024)/.052) if p[2]<1 else sleeve(p)
    profile(face,[(.792,s*.27,-.02,.029,.021),(.831,s*.27,-.015,.028,.021),(.875,s*.268,-.014,.03,.024),
        (.925,s*.265,-.007,.035,.032),(.984,s*.261,-.004,.044,.04),(1.022,s*.259,0,.046,.042),
        (1.055,s*.257,.001,.043,.041),(1.081,s*.256,.004,.046,.045),(1.104,s*.251,.002,.044,.043),
        (1.135,s*.248,0,.047,.042),(1.215,s*.239,0,.051,.047)],skin,18,0,
        [.77,.92,1,1,.99,.95,.93,.91,.79,.66,.57])
    face.weight={'Hand'+suffix:1}
    profile(face,[(.746,s*.271,-.025,.032,.014),(.77,s*.269,-.023,.041,.02),(.797,s*.27,-.021,.037,.022),
        (.827,s*.27,-.015,.029,.021),(.843,s*.27,-.014,.026,.019)],skin,18,0,[.89,.95,1,.95,.77])
    for j in range(4):
        dx=(j-1.5)*.018
        length=[.073,.081,.075,.06][j]
        face.tube([(s*(.27+dx),-.024,.764),(s*(.27+dx*1.08),-.028,.736),
            (s*(.27+dx*1.18),-.022,.754-length*.7),(s*(.27+dx*1.24),-.017,.754-length),
            (s*(.27+dx*1.24),-.016,.749-length)],[.011,.009,.008,.007,.004],skin,9)
    face.tube([(s*.249,-.021,.803),(s*.231,-.037,.787),(s*.217,-.041,.764),
        (s*.207,-.032,.749),(s*.204,-.032,.746)],[.019,.016,.013,.01,.007],skin,10)
    # The rolled cuff rides the upper arm. Bending it across the elbow
    # collapses the rim when the passenger lifts his hand to hail the auto.
    shirt.weight={'Arm'+suffix:1}
    profile(shirt,[(1.101,s*.251,.003,.047,.05),(1.101,s*.251,.003,.063,.064),
        (1.106,s*.251,.003,.066,.067),(1.114,s*.25,.002,.066,.067),
        (1.117,s*.25,.002,.064,.065),(1.141,s*.248,0,.065,.066),
        (1.148,s*.248,0,.068,.069),(1.152,s*.248,0,.063,.063),
        (1.156,s*.248,.002,.059,.061),(1.171,s*.247,.003,.069,.073),
        (1.192,s*.244,.001,.062,.067),(1.227,s*.241,0,.069,.078),(1.279,s*.235,0,.064,.07),
        (1.354,s*.212,0,.077,.086),(1.403,s*.201,0,.072,.078),(1.435,s*.187,0,.05,.058),
        (1.448,s*.169,0,.017,.025)],'fffefa',16,.0026,
        [.35,.66,.99,1,.83,1,1,.76,.52,.96,.87,1,.91,1,1,.88,.68])
    trim.weight={'Forearm'+suffix:1}
    trim.lathe((s*.269,-.015,.86),Z,[(0,.031),(.012,.032)],'b47929' if s<0 else '693e28',12)
    if s>0: trim.oval((s*.284,-.044,.864),(.016,.008,.016),'cbb775',8,4)

# Relaxed tunic with visible folds, layered collar, stitched placket and pocket.
shirt.weight=body
profile(shirt,[(.682,0,0,.234,.154),(.694,0,0,.237,.155),(.717,0,.002,.232,.159),(.805,0,.006,.221,.148),
    (.909,0,.006,.197,.13),(.997,0,.001,.171,.119),(1.026,0,-.005,.174,.12),(1.052,0,-.003,.16,.117),
    (1.087,0,-.003,.161,.116),(1.105,0,-.002,.167,.122),(1.141,0,-.002,.166,.116),
    (1.237,0,-.004,.176,.124),(1.307,0,-.008,.193,.127),(1.37,0,.001,.217,.126),
    (1.416,0,.004,.217,.111),(1.442,0,.007,.189,.102),(1.466,0,.005,.115,.086),(1.474,0,0,.067,.069)],
    'fffcf5',24,.006,[.86,.99,.98,.92,1,.87,.99,.78,.91,1,.89,.94,.96,.85,.96,.84,.65,.51])
trim.weight=body
trim.tube([(0,-.134,1.23),(0,-.142,1.317),(0,-.13,1.376),(0,-.102,1.43),(0,-.083,1.465)],.009,'ab7542',6)
for y,z in [(-.144,1.249),(-.151,1.316),(-.135,1.381),(-.105,1.437)]:
    trim.lathe((0,y,z),(0,-1,0),[(0,.006),(.006,.006)],'f7ce74',8)
shirt.box((.102,-.115,1.284),(.083,.011,.084),'e3dccb',.004)
shirt.box((.102,-.121,1.325),(.088,.009,.015),'fffcf4',.003)
shirt.weight={'Spine':1}
profile(shirt,[(1.427,0,.002,.099,.088),(1.463,0,0,.082,.075),(1.489,0,.002,.078,.073)],'f9eacc',18)

# Cotton scarf loops behind the neck, two asymmetrical pleated tails.
edging.weight=scarf.weight=body
for s,_ in sides:
    bottom=.796 if s<0 else 1.017
    rows=[]
    for j in range(13):
        t=j/12
        z=bottom+(1.424-bottom)*t
        cx=s*(.102+.027*sin(t*4.1+.65)+.011*(1-t))
        y=-.151-.023*(1-t)**3+.009*sin(2.5*t)
        rows.append([(cx+u*.051,y+.006*sin(u*7+j*.13)+.004*cos(u*3),z+.013*u*s) for u in [-1,-.75,-.5,-.25,0,.25,.5,.75,1]])
    for y,z,cx in [(-.122,1.458,.109),(-.068,1.478,.113),(-.008,1.479,.116),(.073,1.464,.093),(.127,1.433,.074),(.151,1.388,.060),(.149,1.349,.047)]:
        rows.append([(cx*s+u*.051,y+.005*sin(6*u),z+.011*cos(8*u)) for u in [-1,-.75,-.5,-.25,0,.25,.5,.75,1]])
    scarf.loft(rows,lambda j,i,p: color('fffbf0',.6 if i in (2,6) else 1),cap=False,closed=False)
    for i in (0,8): edging.tube([row[i] for row in rows],.0023,'e8bc6e',4)
    for i,p in enumerate(rows[0]):
        scarf.tube([p,V(p)+V((.004*sin(i),.002,-.044+.012*cos(i*6.7)))],.0035,'f7eddf',5)
    for j in (0,1): edging.tube(rows[j],.003,'eeba62',4)

# Head. Cross sections shape the jaw, cheekbones, brow and cranium.
face.weight=lambda p: blend('Spine','Head',(p[2]-1.455)/.058)
profile(face,[(1.417,0,.009,.062,.059),(1.482,0,.011,.057,.056),(1.557,0,.006,.06,.062)],skin,14,0,[.42,.65,.71])
for m in (face,cap,trim,topi,specs,stache): m.weight={'Head':1}
head=[
(1.491,.026,.032,-.047),(1.502,.044,.052,-.035),(1.514,.055,.066,-.021),
(1.534,.066,.076,-.011),(1.556,.069,.083,-.003),(1.577,.076,.087,.001),
(1.599,.079,.086,.003),(1.614,.078,.087,.005),(1.628,.078,.091,.005),
(1.658,.077,.089,.008),(1.681,.072,.081,.012),(1.705,.055,.064,.014),(1.721,.029,.039,.013),(1.724,.007,.01,.013)]
rows=[]
for z,w,d,y in head:
    row=[]
    for i,(u,v) in enumerate(circle(24)):
        xx=u*w
        yy=y+v*d
        if v<0:
            yy-=.012*abs(u)*(-v)
            yy+=.006*exp(-((z-1.604)/.014)**2-((abs(xx)-.035)/.016)**2)
            yy-=.005*exp(-((z-1.576)/.013)**2-((abs(xx)-.039)/.027)**2)
        row.append((xx,yy,z))
    rows.append(row)
face.loft(rows,skin,shades=[.48,.79,.92,1,.88,.98,1,.89,.98,.96,.88,.77,.72,.59])
profile(face,[(1.553,0,-.085,.012,.008),(1.559,0,-.096,.018,.012),
    (1.567,0,-.099,.016,.016),(1.577,0,-.094,.012,.015),(1.601,0,-.083,.01,.009),
    (1.621,0,-.081,.01,.007)],skin,12,0,[.58,.77,.99,1,.84,.8])
for s,_ in sides:
    # carved ears, nostrils, almond-shaped eyes, eyelids and swept brows
    face.oval((s*.076,-.002,1.579),(.016,.021,.033),skin,10,6)
    face.oval((s*.084,-.013,1.582),(.007,.012,.019),dark,8,5)
    face.oval((s*.015,-.093,1.562),(.009,.011,.007),skin,9,4)
    face.oval((s*.01,-.105,1.559),(.005,.003,.003),'4e281e',8,4)
    cx=s*.033
    trim.oval((cx,-.078,1.599),(.018,.005,.007),'e6ccac',12,5,Matrix.Rotation(s*.34,3,'Z'))
    trim.oval((cx,-.0828,1.599),(.006,.003,.006),'2d1913',10,5)
    trim.oval((cx-.001,-.0856,1.601),(.0014,.0009,.0013),'ffebcb',6,4)
    face.tube([(s*.014,-.084,1.598),(s*.031,-.084,1.606),(s*.043,-.079,1.605),(s*.053,-.071,1.6)],.0024,'4c281f',6)
    cap.tube([(s*.012,-.089,1.619),(s*.022,-.088,1.623),(s*.043,-.081,1.622),(s*.06,-.064,1.617)],[.004,.005,.005,.002],hair,6)
    stache.tube([(s*.002,-.094,1.549),(s*.015,-.094,1.548),(s*.03,-.089,1.541),(s*.036,-.083,1.537)],[.005,.007,.005,.002],hair,6)
    cap.tube([(s*.071,-.029,1.642),(s*.073,-.026,1.607),(s*.074,-.023,1.571)],[.013,.009,.005],hair,7)
face.tube([(-.029,-.087,1.538),(-.012,-.093,1.532),(0,-.094,1.531),(.012,-.093,1.532),(.029,-.087,1.538)],[.002,.004,.004,.004,.002],'713521',6)
face.tube([(-.017,-.092,1.528),(0,-.094,1.527),(.017,-.092,1.528)],.0034,'b9654e',6)
profile(cap,[(1.524,0,.066,.04,.021),(1.558,0,.057,.067,.041),(1.627,0,.029,.082,.078),
    (1.664,0,.01,.083,.099),(1.698,-.005,.004,.081,.094),(1.728,-.011,0,.055,.069),
    (1.735,-.008,0,.032,.044)],hair,22,.004)
for j in range(8):
    t=j/7
    cap.tube([(.052,-.061+.011*t,1.673+.021*t),(.019,-.08+.02*t,1.678+.041*t),
        (-.028,-.077+.023*t,1.668+.056*t),(-.06,-.05+.014*t,1.664+.035*t),(-.076,-.013,1.643+.02*t)],
        [.009,.014,.018,.015,.006],color(hair,.84+.23*(j%3)),7)

# Optional pieces on this same skeleton. The runtime batches a chosen
# combination of them with each person's clothing.
topi.lathe((0,.004,1.636),Z,[(0,.103),(.012,.104),(.024,.102),(.09,.099),(.114,.084),(.121,.052)],'fff7de',24)
for z in [1.644,1.654,1.705,1.712]:
    topi.lathe((0,.004,z),Z,[(0,.1045),(.003,.1045)],'dcb972',24)
for j in range(20):
    a=TAU*j/20
    topi.tube([(.102*cos(a+t),.004+.102*sin(a+t),z) for t,z in [(-.151,1.681),(0,1.701),(.151,1.681),(0,1.659),(-.151,1.681)]],.0028,'bb9043',4)
for s,_ in sides:
    specs.tube([(.035*s+.027*u,-.101+.008*u*s,1.597+.021*v) for u,v in circle(16)],.0028,'413024',5,loop=True)
    specs.tube([(.062*s,-.093,1.602),(.076*s,-.081,1.607),(.083*s,-.007,1.606),(.082*s,.016,1.578)],.003,'473124',5)
specs.tube([(-.011,-.108,1.601),(0,-.11,1.603),(.011,-.108,1.601)],.003,'473124',5)

# Build the rest hierarchy. All deformations are convex combinations of
# adjacent joints. Animation angles below describe world deltas from rest.
data=bpy.data.armatures.new('PassengerRig')
rig=bpy.data.objects.new('Passenger',data)
bpy.context.collection.objects.link(rig)
bpy.context.view_layer.objects.active=rig
rig.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
def bone(name,a,b,parent=None):
    bone=data.edit_bones.new(name)
    bone.head=a; bone.tail=b
    if parent: bone.parent=data.edit_bones[parent]
bone('Hips',(0,0,H),(0,0,1.08))
bone('Spine',(0,0,1.08),(0,0,1.46),'Hips')
bone('Head',(0,0,1.46),(0,0,1.712),'Spine')
for s,suf in sides:
    x=.092*s
    bone('Thigh'+suf,(x,0,H),(x,0,K),'Hips')
    bone('Shin'+suf,(x,0,K),(x,0,A),'Thigh'+suf)
    bone('Foot'+suf,(x,0,A),(x,-.151,.063),'Shin'+suf)
    bone('Arm'+suf,(s*.195,0,shoulder),(s*.255,0,elbow),'Spine')
    bone('Forearm'+suf,(s*.255,0,elbow),(s*.27,-.015,wrist),'Arm'+suf)
    bone('Hand'+suf,(s*.27,-.015,wrist),(s*.27,-.022,.733),'Forearm'+suf)
bpy.ops.object.mode_set(mode='OBJECT')
for layer in layers.values():
    obj=layer.finish(.78 if layer!=face else .64)
    obj.parent=rig
    obj.modifiers.new('Skin','ARMATURE').object=rig
    assert all(abs(sum(w.values())-1)<.001 for w in layer.weights)
rig.animation_data_create()
def rx(a):return Quaternion(X,a)
def ry(a):return Quaternion(Y,a)
def rz(a):return Quaternion(Z,a)
def pose(act,t):
    walk=act=='Walk'
    wave=act=='Wave'
    seat=act in ('Bench','Drive')
    drive=act=='Drive'
    crouch=act in ('Duck','Climb','Pivot')
    a=t*TAU
    # Offset is zero laterally during gait so planted foot paths are straight.
    z=-.076+.039*sin(a)**2 if walk else -.017+.003*sin(a)
    if seat: z=-.191
    delta={'Hips':rx(0)}
    delta['Spine']=rx(-.06 if walk else .018*sin(a))@rz(.11*cos(a) if walk else .018*cos(a))
    delta['Head']=rx(-.026+.021*sin(a))@rz(.04*cos(a) if walk else .106*sin(a))
    if wave:
        delta['Spine']=ry(-.026-.027*sin(a))@rz(.052-.024*cos(a))
        delta['Head']=rx(.027*sin(a))@ry(.028-.044*cos(a))@rz(.061*sin(a))
    if seat:
        delta['Spine']=rx(-.06 if drive else .012)
        delta['Head']=rx(0)
    if crouch:
        delta['Spine']=rx(.613 if act=='Duck' else .426)
        delta['Head']=rx(.443)
    for s,suf in sides:
        f=(t+(0 if s==1 else .5))%1
        fwd=cos(f*TAU)
        lift=0
        y=0; pitch=0
        if walk:
            if f<=.5:
                y=-.31+1.24*f
            else:
                u=(f-.5)*2
                y=.31*cos(pi*u)+.62*u*(1-u)*(1-2*u)
                lift=.116*sin(pi*u)**2
                pitch=.24*sin(pi*u)**2*cos(pi*u)
        d=H+z-A-lift
        l1=H-K;l2=K-A
        hyp=sqrt(d*d+y*y)
        thigh=atan2(y,d)-acos(min(1,(hyp*hyp+l1*l1-l2*l2)/(2*l1*hyp)))
        shin=atan2(y,d)+acos(min(1,(hyp*hyp+l2*l2-l1*l1)/(2*l2*hyp)))
        if seat:
            thigh=-2.006; shin=-.062; pitch=0
        if crouch:
            # Right foot finds the running board first. Draw the other
            # leg in and rotate both knees forward to sit on the bench.
            thigh=-.957; shin=.957
            if act=='Pivot' or (act=='Climb' and s<0):
                thigh=-2.291; shin=.475
        delta['Thigh'+suf]=rx(thigh)
        delta['Shin'+suf]=rx(shin)
        delta['Foot'+suf]=rx(pitch)
        swing=.34*fwd if walk else .043*sin(a+s)
        upper=rx(swing+.04)@ry(-s*.014)
        lower=rx(swing-.19)@ry(s*.052)
        hand=lower@rz(s*1.03)
        if wave and s==-1:
            upper=rx(-.367)@ry(1.065+.075*sin(a))
            lower=rx(.355)@ry(3.024+.188*sin(a*2))
            hand=rx(.26)@ry(3.152+.44*sin(a*2+.27))
        if seat:
            upper=rx(-.46 if drive else -.14)
            lower=rx(-1.69 if drive else -1.12)
            hand=rx(-pi/2) if drive else rx(-1.2)@rz(.75*s)
        if crouch:
            upper=rx(-.27)@ry(.134*s)
            lower=rx(-1.32)@ry(.167*s)
            hand=rx(-1.16)@rz(.75*s)
        delta['Arm'+suf]=upper
        delta['Forearm'+suf]=lower
        delta['Hand'+suf]=hand
    result={}
    for b in rig.pose.bones:
        basis=b.bone.matrix_local.to_quaternion()
        parent=delta[b.parent.name] if b.parent else Quaternion()
        rot=basis.inverted()@parent.inverted()@delta[b.name]@basis
        if rot.dot(b.rotation_quaternion)<0: rot.negate()
        b.rotation_quaternion=rot
        if not b.parent: b.location=basis.inverted()@V((0,0,z))
        result[b.name]=list(rot)
    return result

for name,count in [('Idle',90),('Walk',30),('Wave',54)]:
    action=bpy.data.actions.new(name)
    action.use_fake_user=True
    action['loop']=True
    if name=='Walk':action['stride_m']=1.24
    rig.animation_data.action=action
    for frame in range(count+1):
        pose(name,frame/count)
        for b in rig.pose.bones:
            b.keyframe_insert('rotation_quaternion',frame=frame+1,group=b.name)
            if not b.parent:b.keyframe_insert('location',frame=frame+1,group=b.name)
rig.animation_data.action=None
# Runtime overrides use local rest-relative rotations. Capture world targets
# through the exact same rest bases as the exported armature.
poses={}
for name in ('Bench','Drive','Duck','Climb','Pivot'):
    pose(name,0)
    bpy.context.view_layer.update()
    poses[name]={}
    for b in rig.pose.bones:
        local=b.parent.matrix.inverted() @ b.matrix if b.parent else b.matrix
        q=local.to_quaternion() if b.parent else Quaternion()
        poses[name][b.name]=[round(x,7) for x in (q.x,q.y,q.z,q.w)]
(ROOT/'src/poses.json').write_text(json.dumps(poses,indent=2)+'\n')
for b in rig.pose.bones: b.matrix_basis=Matrix.Identity(4)
bpy.context.scene.frame_set(1)
export('npc_rigged',True)
for piece in ('Topi','Spectacles'): bpy.data.objects[piece].hide_render=True
for part,hue in [('Kurta','147e83'),('Scarf','ee7d22'),('Trousers','f5e1c1')]:
    nt=bpy.data.materials[part].node_tree
    tint=nt.nodes.new('ShaderNodeMixRGB')
    tint.blend_type='MULTIPLY'
    tint.inputs[0].default_value=1
    tint.inputs[2].default_value=(*color(hue),1)
    nt.links.new(next(n for n in nt.nodes if n.type=='VERTEX_COLOR').outputs[0],tint.inputs[1])
    nt.links.new(tint.outputs[0],nt.nodes.get('Principled BSDF').inputs['Base Color'])
verify([('contact',(1.27,-3.23,1.275),(0,0,.895),'Walk',1),('walk',(1.93,-2.94,1.17),(0,0,.885),'Walk',8),('wave',(-.79,-3.39,1.196),(-.18,0,.906),'Wave',10),
    ('portrait',(-.43,-1.315,1.561),(-.084,0,1.45),'Wave',11)])
