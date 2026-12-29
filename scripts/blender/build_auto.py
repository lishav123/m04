"""MP 04 TA 2847. Pressed panels, soft top, running gear and driver station."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent))
from common import *

start()
green='086047'; darkgreen='043a31'; gold='ffb509'; ochre='dc780a'
silver='d4d1bf'; black='1c2021'; vinyl='452d26'; cloth='303033'; cream='ffde88'
paint=Batch('Enamel',0.88)
steel=Batch('Chrome',1.4)
rub=Batch('Vinyl',1.5)
canvas=Batch('Canvas',1.35)
glass=Batch('Glass')
red=Batch('BrakeLens')
decal=Batch('Lettering',ao=False)
steer=Batch('Handlebar',1.7)
fork=Batch('Fork')
head=Batch('Headlight')

def panel(batch,profile,c,n=4,shades=None,cap=True):
    # z, width, back, front, corner radius
    batch.loft([[(x,y+(a+b)/2,z) for x,y in roundrect(w,b-a,r,n)] for z,w,a,b,r in profile],c,shades=shades,cap=cap)

def rail(batch,p,r,c,n=7):
    batch.tube(p,r,c,n)

def frame(batch,p,w,h,r,t,c,n=4):
    x,y,z=p
    batch.tube([(x+i,y,z+j) for i,j in roundrect(w,h,r,n)],t,c,6,loop=True)

# Unibody, step and rear deck. The back narrows above the fender line.
rub.box((0,-0.16,0.235),(1.12,1.98,0.114),'212020',0.024)
panel(paint,[(.24,.846,-1.22,.87,.15),(.28,.866,-1.26,.90,.16),(.355,.866,-1.26,.90,.16),(.37,.86,-1.22,.88,.18)],darkgreen)
paint.box((0,.235,.306),(1.248,1.02,.123),green,.028)
rub.box((0,.15,.375),(1.18,1.06,.027),black,.008)
# Leave the seat well hollow. Below the engine hatch, the pressed body
# skirts the wheels instead of spanning their hubs.
panel(paint,[(.253,1.139,-1.222,-1.056,.076),(.3,1.23,-1.285,-1.046,.10),(.48,1.292,-1.299,-1.048,.12),
    (.78,1.29,-1.285,-1.042,.119),(.92,1.275,-1.278,-1.043,.11),(.95,1.25,-1.255,-1.05,.096)],green,5,[.46,.74,.98,1,1,.74])
panel(paint,[(.908,1.289,-1.286,-1.033,.116),(.92,1.29,-1.286,-1.03,.116),(.94,1.286,-1.281,-1.03,.116),(.966,1.262,-1.264,-1.04,.108)],gold,5)
panel(rub,[(.958,1.27,-1.274,-1.04,.107),(.981,1.266,-1.271,-1.044,.105)],black,5)
for side in (-1,1):
    arch=[(-.43,.268)]+[(-.73+.306*cos(i*pi/16),.222+.306*sin(i*pi/16)) for i in range(17)]+[(-1.08,.27)]
    for (y,z),(y2,z2) in zip(arch,arch[1:]):
        # Keep the top of the wheel arch below the passenger's thigh.
        cap=.535 if (y+y2)*.5>-.639 else .92
        pts=[(side*.641,y,z),(side*.641,y2,z2),(side*.641,y2,cap),(side*.641,y,cap)]
        paint.quad(pts if side<0 else pts[::-1],green)
    paint.box((side*.608,-.878,.931),(.071,.51,.05),gold,.008)
    rub.box((side*.606,-.878,.971),(.069,.51,.025),black,.008)
    rub.box((side*.57,-.89,.757),(.029,.481,.39),vinyl,.01)
for side in (-1,1):
    x=side*.621
    steel.box((x,0.19,.27),(.045,1.07,.034),silver,.008)
    rub.box((x,0.19,.348),(.05,1.07,.041),'292c2e',.006)
    for j in range(3): rail(steel,[(x+side*(j-1)*.012,-.327,.371),(x+side*(j-1)*.012,.709,.371)],.0035,'828177',5)
    rail(steel,[(x,-.38,.283),(x+side*.066,-.30,.204),(x+side*.066,.48,.204),(x,.64,.29)],.018,silver)
    # Sculpted wheel arch and genuine mechanical pieces below.
    p=[(side*.651,-.73+.305*cos(i*pi/16),.222+.305*sin(i*pi/16)) for i in range(17)]
    rail(paint,p,.042,darkgreen,8)
    rail(steel,[(x+side*.034,y,z+.024) for x,y,z in p],.009,silver)
    rub.box((side*.544,-1.025,.191),(.195,.025,.154),black,.008)
    for j in range(3): rub.box((side*.544,-1.042,.128+j*.019),(.18,.006,.006),'423d36')
    rail(steel,[(side*.61,-.794,.565),(side*.61,-.686,.58),(side*.61,-.65,.625),(side*.61,-.65,.79),(side*.61,-.687,.83),(side*.61,-.858,.85)],.016,silver)
    rub.box((side*.61,-.766,.836),(.068,.224,.055),vinyl,.016)
    # High and low doorway bars with rolled-up privacy curtains.
    rail(steel,[(x,.157,.355),(x,.157,1.48)],.0195,silver)
    rail(steel,[(x,-.675,.945),(x,-.675,1.48)],.016,silver)
    rail(steel,[(x,.157,.72),(x-.072*side,.215,.766),(x-.072*side,.32,.766),(x,.405,.724)],.014,silver)
    rail(canvas,[(side*.60,-.681,1.455),(side*.63,.11,1.44),(side*.595,.716,1.465)],.058,cloth,12)
    for y in (-.31,.17,.59):
        canvas.lathe((side*.623,y,1.448),Y,[(-.015,.058),(0,.061),(.016,.059)],'8e7350',10)
    # Open body shell stays above the bench cushion.
    paint.box((side*.617,-.687,.698),(.063,.105,.474),green,.022)
    paint.box((side*.611,-.688,.91),(.068,.113,.034),gold,.007)
    rub.box((side*.565,-.996,1.13),(.061,.14,.38),vinyl,.02)
# Serviceable exhaust with a single soot-black tip.
rail(steel,[(.311,-.806,.213),(.311,-1.06,.161),(.347,-1.264,.154)],.028,'675951',10)
steel.lathe((.347,-1.262,.154),(0,-1,0),[(0,.031),(.05,.031),(.054,.025)],'938c7e',12)
rub.lathe((.347,-1.262,.154),(0,-1,0),[(.054,.024),(.055,.023)],'100f0e',12)
rub.tube([(-.57,-.73,.223),(.57,-.73,.223)],.056,black,10)
rub.box((0,-.845,.3),(.49,.44,.305),'31302d',.045)

# Passenger bench, driver saddle, folded upholstery piping and partition.
for y,w,d,z in [(-.648,1.11,.50,.60),(.12,.75,.39,.594)]:
    rub.box((0,y,z-.106),(w-.045,d-.05,.19),black,.04)
    rub.box((0,y,z),(w,d,.109),vinyl,.043)
    for i in range(9):
        rub.box(((i-4)*w*.106,y,z+.051),(w*.103,d*.87,.022),'664538',.009)
    rail(rub,[(-w*.465,y+d*.5,z),(w*.465,y+d*.5,z)],.006,cream)
    rear = y-d*.5
    rub.box((0,rear,z+.222),(w,.139,.391),vinyl,.036,Matrix.Rotation(-.09,3,'X'))
    for i in range(10):
        rub.box(((i-4.5)*w*.092,rear+.072,z+.23),(w*.09,.043,.301),'704736',.017,Matrix.Rotation(-.09,3,'X'))
    rail(rub,[(-w*.435,rear,z+.417),(w*.435,rear,z+.417)],.006,'d49959')
rail(steel,[(-.6,-.084,.96),(-.48,-.084,1.04),(.48,-.084,1.04),(.6,-.084,.96)],.017,silver)

# Front apron and a curved yellow cowl under the windscreen.
panel(paint,[(.41,1.03,.654,1.112,.2),(.426,1.165,.655,1.163,.224),
    (.46,1.22,.67,1.193,.238),(.72,1.25,.689,1.157,.22),
    (.83,1.254,.67,1.131,.224),(.887,1.26,.665,1.114,.222)],green,6)
panel(paint,[(.805,1.267,.665,1.151,.224),(.828,1.279,.651,1.155,.229),
    (.973,1.269,.646,1.098,.211),(1.0,1.249,.645,1.065,.21)],gold,6)
panel(steel,[(.798,1.268,.66,1.154,.225),(.81,1.268,.66,1.154,.225)],silver)
for side in (-1,1):
    x=side*.535
    steel.lathe((x,.984,.663),(.69*side,.85,0),[(0,.078),(.085,.079),(.093,.07)],silver,16)
    paint.lathe((x,.984,.663),(.69*side,.85,0),[(.087,.069),(.107,.063),(.118,.048)],'ff7908',16)
    for z in [.44,.48,.52,.56]:
        rub.box((x,1.112,z),(.077,.047,.015),black,.005)
    rail(steel,[(side*.59,.62,.25),(side*.645,.807,.228),(side*.59,1.046,.23),(side*.32,1.21,.26),(side*.21,1.21,.331)],.021,silver)
# single polished headlight and marker above the wheel
steel.lathe((0,1.133,.657),Y,[(0,.158),(.052,.162),(.095,.16),(.112,.143),(.11,.125)],silver,32)
rub.lathe((0,1.234,.657),Y,[(0,.13),(.016,.122)],black,28)
head.lathe((0,1.24,.657),Y,[(0,.119),(.026,.113),(.038,.073),(.042,.006)],'fff1bb',32)
for i in range(-4,5):
    l=sqrt(.118**2-(i*.023)**2)
    rail(steel,[(i*.023,1.262,.657-l),(i*.023,1.284,.657),(i*.023,1.262,.657+l)],.0017,'989380',4)
steel.box((0,1.153,.886),(.419,.032,.107),black,.01)
decal.label((0,1.171,.886),(-.411,0,0),(0,0,.096),(0,0,1,.23))

# Split windscreen with deep gaskets, overhead fascia and wiper arms.
def screen(u,t):
    return (u*(.592-.024*t),1.093-.255*t-.19*u*u,.995+.515*t-.019*u*u)
for start,end in [(-1,-.015),(.015,1)]:
    for i in range(10):
        l=start+(end-start)*i/10; r=start+(end-start)*(i+1)/10
        glass.quad([screen(r,0),screen(l,0),screen(l,1),screen(r,1)],'a1c9b4')
for t in (0,1):
    rail(rub,[screen(i/12,t) for i in range(-12,13)],.028,black,10)
    rail(steel,[(x,y-.02,z+.019*(1-2*t)) for x,y,z in [screen(i/12,t) for i in range(-12,13)]],.006,silver)
for u in (-1,0,1):
    rail(rub,[screen(u,0),screen(u,1)],.033 if u else .017,black)
    rail(paint if u else steel,[(x,y+.016,z) for x,y,z in [screen(u,0),screen(u,1)]],.035 if u else .011,gold if u else silver)
for side in (-1,1):
    p = [screen(u*side,t) for u,t in ((.71,-.02),(.56,.16),(.33,.22))]
    rail(rub,[(x,y+.039,z) for x,y,z in p],.006,black)
    rail(rub,[(x,y+.036,z) for x,y,z in [screen(side*.058,.285),screen(side*.376,.218),screen(side*.663,.122)]],.011,black)
    # Adjustable rear-view mirrors
    rail(steel,[(side*.579,.71,1.26),(side*.728,.671,1.341),(side*.747,.656,1.398)],.009,silver)
    rub.box((side*.75,.652,1.423),(.161,.051,.123),black,.021,Matrix.Rotation(-side*.32,3,'Z'))
    steel.box((side*.742,.626,1.423),(.143,.012,.104),'b9cace',.005,Matrix.Rotation(-side*.32,3,'Z'))
    rail(paint,[(side*.606,.658,.889),(side*.603,.71,1.128),(side*.591,.587,1.492)],.036,gold)
    rail(rub,[(side*.565,.655,.928),(side*.563,.708,1.13),(side*.55,.586,1.492)],.016,black)
# Meter recess and dashboard. The live meter and speed dial are canvas UVs in game.
rub.box((0,.747,.873),(1.132,.256,.133),'2d2b2b',.041)
rub.box((0,.76,.948),(1.095,.228,.027),'393733',.012)
for side in (-1,1):
    rub.box((side*.356,.612,.791),(.295,.069,.138),'211f1f',.018)
    for i in range(4): rail(steel,[(side*.35-.111,.576,.76+.021*i),(side*.35+.111,.576,.76+.021*i)],.0035,'585449',5)
rail(steel,[(0,.772,.401),(0,.619,.764),(0,.537,.857)],.045,'736a5d')
rub.box((.365,.679,.985),(.234,.153,.176),'151b1b',.018)
paint.box((.365,.598,.985),(.223,.021,.142),'cc9c40',.009)
rub.box((.365,.584,.996),(.206,.016,.113),'171c1d',.006)
for x in (.306,.365,.424): steel.box((x,.576,.933),(.033,.019,.014),'c39b67',.004)
# Instrument pod tilts up towards the driver.
pod=(0,.602,.923)
axis=(0,-.72,.69)
rub.lathe(pod,axis,[(-.07,.082),(0,.102),(.015,.103)],black,32)
steel.lathe(pod,axis,[(.014,.104),(.018,.106),(.024,.099)],silver,32)
rub.lathe(pod,axis,[(.022,.096),(.025,.095)],'191c1b',32)
rail(steer,[(-.255,.446,.822),(-.18,.47,.842),(-.10,.52,.855),(0,.54,.846),(.10,.52,.855),(.18,.47,.842),(.255,.446,.822)],.017,silver,10)
for side in (-1,1):
    ax=(side,-.29,0)
    grip=(side*.227,.452,.824)
    steer.lathe(grip,ax,[(-.019,.033),(0,.031),(.128,.025),(.142,.03),(.153,.026)],black,14)
    for j in range(8):
        f=j*.014
        steer.lathe(grip,ax,[(f,.029),(f+.004,.03),(f+.006,.028)],'38342f',10)
    steer.box((side*.186,.468,.846),(.084,.089,.078),'292826',.013)
    steer.box((side*.184,.421,.86),(.047,.02,.02),'c63319' if side<0 else gold,.004)
    rail(steer,[(side*.207,.501,.841),(side*.246,.54,.864),(side*.372,.502,.837)],.0075,silver)
    steer.oval((side*.372,.502,.837),(.013,.011,.012),silver,8,4)
# A small marigold string along the windshield pillar.
for i in range(16):
    x,y,z=screen(-.948,i/16)
    rub.oval((x+.019,y-.049,z),(.023,.023,.021),['da5009','ffba12','e64606','fff3bb'][i%4],7,4)

# Canvas hood. Crown is higher on the bows. Rolled seams follow its contour.
rings=[]
for j,(z,w,back,front,r) in enumerate([(1.463,1.277,-1.239,.832,.159),(1.5,1.301,-1.265,.866,.174),
    (1.56,1.292,-1.264,.854,.18),(1.627,1.244,-1.232,.811,.212),
    (1.685,1.114,-1.153,.746,.235),(1.705,.974,-1.083,.681,.255)]):
    ring=[]
    for i,(x,y) in enumerate(roundrect(w,front-back,r,6)):
        ring.append((x,y+(front+back)/2,z+.005*sin(i*2.32+j*.72)))
    rings.append(ring)
roof=canvas.loft(rings,cloth,shades=[.55,.8,1,.93,1,1],cap=False)
canvas.face(roof[-1])
# A hollow canopy lets the driver look up through the top of the windshield.
# Sewn headliner, metal hoops, brass rivets and cords.
for j in range(8):
    y=-1.231+.252*j
    bow=[(-.608,y,1.493),(-.564,y,1.579),(-.418,y,1.626),(0,y,1.638),(.418,y,1.626),(.564,y,1.579),(.608,y,1.493)]
    if j%2:
        rail(rub,bow,.012,'221b1a')
        rail(steel,[(x,y,z-.015) for x,y,z in bow],.004,'917459',5)
    else:
        rail(canvas,bow,.009,'1f1d21')
    for side in (-1,1):
        steel.oval((.582*side,y,1.529),(.013,.014,.013),'b09869',7,4)
    if j==7: continue
    canvas.loft([[(x,y+t,z+.007-.009*sin(t*pi/.252)) for x,y,z in bow] for t in (0,.124,.252)], '3c332e',closed=False,cap=False)
# Inner trim at the windscreen lip
rail(rub,[(x,y-.019,z+.008) for x,y,z in [screen(i/12,1) for i in range(-12,13)]],.014,'231f1b')
rail(canvas,[(x,y-.045,z+.034) for x,y,z in [screen(i/12,1) for i in range(-12,13)]],.016,'7a573b')
for i in (2,4): canvas.tube(rings[i],.006,'514e4a',6,loop=True)
for y in (-.87,-.28,.34):
    rail(canvas,[(-.635,y,1.565),(-.605,y,1.646),(-.516,y,1.697),(0,y,1.71),(.516,y,1.697),(.605,y,1.646),(.635,y,1.565)],.006,'474649')
panel(paint,[(1.458,1.29,-1.255,.845,.159),(1.472,1.31,-1.27,.877,.174),(1.546,1.31,-1.277,.877,.17),(1.556,1.301,-1.27,.874,.17)],gold,6,cap=False)
panel(steel,[(1.451,1.288,-1.249,.839,.166),(1.463,1.292,-1.259,.845,.166)],silver,6,cap=False)
# Back curtain with a real window opening and longitudinal fabric creases
def curtain(u,t):
    wave=.011*sin(u*34+t*3.1)+.004*sin(91*u-2*t)
    return (.591*u,-1.26+.037*u**8+.025*t+wave*sin(pi*t),.966+.512*t)
for left,right,bot,top in [(-1,1,0,.315),(-1,1,.843,1),(-1,-.601,.315,.843),(.601,1,.315,.843)]:
    canvas.loft([[curtain(left+(right-left)*i/28,bot+(top-bot)*j/5) for i in range(29)] for j in range(6)],cloth,cap=False,closed=False,shades=[.66,.87,1,.93,.9,.71])
glass.label((0,-1.24,1.265),(.737,0,0),(0,.014,.288),tint='a5a295')
frame(rub,(0,-1.254,1.263),.751,.292,.072,.023,'151618')
frame(steel,(0,-1.276,1.263),.757,.297,.073,.005,'c6b195')
frame(canvas,(0,-1.266,1.263),.812,.35,.072,.004,'9c8462')
for side in (-1,1):
    # Pleated curtain around rear corner.
    rings=[]
    for j in range(9):
        t=j/8
        pts=[]
        for i in range(27):
            a=min(1,i/6)*pi/2
            x=.502+.128*sin(a)+.012*sin(34*i/26+3*t)*sin(pi*t)
            y=-1.127-.127*cos(a)+max(0,(i-6)/20)*.475+.017*t
            pts.append((x*side,y,.972+.526*t))
        rings.append(pts if side==1 else list(reversed(pts)))
    canvas.loft(rings,cloth,cap=False,closed=False)
    rail(canvas,[(side*.634,-.655,.957),(side*.638,-.678,1.171),(side*.624,-.664,1.493)],.018,'16181b')
    for z in (1,1.45):
        rail(canvas,[(side*.639,-1.128,z),(side*.645,-.648,z)],.005,'a58a60')
    for i in range(7):
        steel.oval((side*.646,-.674-i*.073,.991),(.008,.011,.011),silver,6,4)
for i in range(13): steel.oval(((i-6)*.086,-1.271,.988),(.009,.006,.009),'a89777',6,4)
# Rear engine hatch, bumper guards and lamps
paint.box((0,-1.294,.645),(.85,.049,.459),darkgreen,.021)
paint.box((0,-1.316,.651),(.818,.022,.437),green,.01)
frame(steel,(0,-1.33,.65),.833,.445,.028,.005,'bb9754')
for j in range(5):
    for side in (-1,1):
        x=side*.19
        rub.box((x,-1.331,.626-j*.033),(.325,.018,.018),'172922',.006)
        paint.box((x,-1.343,.635-j*.033),(.323,.023,.012),'388063',.005)
for side in (-1,1):
    x=side*.495
    steel.box((x,-1.298,.667),(.137,.068,.337),silver,.021)
    rub.box((x,-1.328,.667),(.125,.057,.314),black,.017)
    for i,(h,z,mat,col) in enumerate([(.085,.76,paint,'ff7b11'),(.113,.647,red,'d7190f'),(.049,.559,paint,'f0d6ad')]):
        mat.box((x,-1.358,z),(.101,.041,h),col,.012)
        for j in (-1,0,1):
            mat.box((x,-1.38,z+j*h*.2),(.09,.006,.003),color(col,.69))
    for z in (.444,.854): steel.oval((side*.376,-1.337,z),(.008,.006,.008),silver,8,4)
    rail(steel,[(side*.532,-1.286,.188),(side*.532,-1.401,.25),(side*.532,-1.404,.445),(side*.532,-1.291,.483)],.016,silver)
    paint.box((side*.363,-1.331,.327),(.147,.016,.062),'b71912',.007)
for z in (.259,.391):
    rail(steel,[(-.632,-1.031,z),(-.656,-1.237,z),(-.596,-1.342,z),(-.47,-1.383,z),(.47,-1.383,z),(.596,-1.342,z),(.656,-1.237,z),(.632,-1.031,z)],.023,silver,10)
rub.box((0,-1.386,.329),(.482,.034,.137),black,.011)
decal.label((0,-1.405,.329),(.468,0,0),(0,0,.117),(0,0,1,.23))
decal.label((0,-1.33,.765),(.76,0,0),(0,0,.169),(0,.234,1,.472))
decal.label((0,-1.279,1.051),(.708,0,0),(0,0,.096),(0,.478,1,.624))
for side in (-1,1):
    decal.label((side*.497,-1.275,1.261),(.145,0,0),(0,0,.311),(0,.629,.195,1))
    decal.label((side*.65,-.90,1.218),(0,side*.391,0),(0,0,.303),(.203,.63,.843,1))

# Moving front fork and pressed mudguard.
rail(fork,[(0,.973,.567),(0,.957,.443)],.044,black)
for side in (-1,1):
    rail(fork,[(side*.109,.97,.22),(side*.103,.946,.407),(side*.062,.928,.541)],.022,silver)
fork.loft([[((i-4)*.031,.97+.293*cos(j*2.5/18),.223+.292*sin(j*2.5/18)-.034*((i-4)/4)**2) for i in range(9)] for j in range(19)],green,cap=False,closed=False)
for side in (-1,1):
    rail(fork,[(side*.124,.97+.293*cos(j*2.5/18),.19+.292*sin(j*2.5/18)) for j in range(19)],.009,silver)
w=Batch('Wheel',1.7,ao=False)
w.lathe((0,0,0),X,[(-.068,.13),(-.076,.163),(-.072,.197),(-.052,.217),(-.029,.223),(.029,.223),(.052,.217),(.072,.197),(.076,.163),(.068,.13)],'202020',36,True)
for side in (-1,1):
    axis=(side,0,0)
    w.lathe((0,0,0),axis,[(0,.13),(.054,.137),(.071,.133),(.074,.124),(.041,.115),(.053,.093),(.071,.075),(.077,.035)],'aaa899',28)
    w.lathe((0,0,0),axis,[(.076,.041),(.086,.035),(.09,.021)],'504d42',12)
    w.lathe((0,0,0),axis,[(.073,.174),(.078,.177),(.073,.181)],'373531',32)
    for x,y in circle(6):
        w.lathe((0,x*.094,y*.094),axis,[(.048,.017),(.06,.014)],black,8)
        w.lathe((0,x*.053,y*.053),axis,[(.071,.01),(.081,.009)],silver,6)
for i in range(32):
    t=TAU*i/32
    for side in (-1,1):
        w.box((side*.033,.22*cos(t),.22*sin(t)),(.062,.006,.012),'383733',rot=Matrix.Rotation(t,3,'X')@Matrix.Rotation(side*.32,3,'Y'))
for mat,r,m in [(paint,.324,.34),(rub,.67,.01),(steel,.23,.87),(canvas,.91,0),(steer,.46,.34),(red,.2,.21),(head,.2,.15),(fork,.35,.41),(decal,.45,.15)]:
    mat.finish(r,m)
glass.finish(.18,.22,True)
wheel=w.finish(.61,.16)
export('auto')
if os.environ.get('PROOFS')=='1':
    nt=bpy.data.materials['Lettering'].node_tree
    tex=nt.nodes.new('ShaderNodeTexImage')
    tex.image=bpy.data.images.load(str(ROOT/'public/assets/lettering.webp'))
    shader=nt.nodes.get('Principled BSDF')
    nt.links.new(tex.outputs['Color'],shader.inputs['Base Color'])
    nt.links.new(tex.outputs['Alpha'],shader.inputs['Alpha'])
    # The game attaches three instances to the Rapier wheel centres.
    for i,(x,y) in enumerate([(0,.97),(-.551,-.73),(.551,-.73)]):
        obj=wheel if i==0 else wheel.copy()
        if i: bpy.context.collection.objects.link(obj)
        obj.location=(x,y,.223)
    verify([('auto-'+str(i),(5*sin(a),-5*cos(a),2.02),(0,0,.853),None,1)
        for i,a in enumerate([.52,1.57,2.59,3.66,4.712,5.76])])
