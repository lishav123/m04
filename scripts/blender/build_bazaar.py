"""Six traditional shop-house sections, tapri, thela, fixtures and skyline.
Kit fronts occupy X -3…3, facing -Y. Shop floors start at pavement level.
"""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent))
from common import *
start()
pick=random.choice
rand=random.uniform
iron='3d3631';wood='865035';light='ffe1af';bone='eddbb3';silver='b6b1a6'
plasters=['e0a057','83b6aa','f3dcb1','cf7d5a','e9d4a8','91abb1']
frames=['844628','87452b','326361','76371f','625455','573c2b']
shutters=['6b8784','995339','77989b','4f736a','b6995c','698386']
levels=[2,1,2,1,1,2]
balconies=[True,True,False,False,True,True]
openings=[1.84,2.35,1.48,.47,2.21,1.77]
def beam(b,p,q,r,c,n=6): b.tube([p,q],r,c,n)
def sill(b,x,y,z,w,d,h,c,bevel=.02):b.box((x,y,z),(w,d,h),c,bevel)

def arch(b,x,y,z,rise,w,t,col):
    # Segmented archivolt with a returned reveal.
    rows=[]
    for j in range(15):
        a=pi*j/14
        rows.append([(x+(w/2+d)*cos(a),y+depth,z+(rise+d)*sin(a)) for d,depth in [(0,0),(t,0),(t,.21),(0,.21)]])
    b.loft(rows,col,smooth=False)
    sill(b,x,y-.02,z+rise+.036,.174,.171,.219,col,.015)

def window(b,k,x,z,w,h,arched=False,grille=False):
    wood=frames[k]
    white=color(light,.87)
    bottom=z+.21 if h>1.8 else z+.79
    z=bottom+h/2
    # Dark reveal, frame, sunken fenestration, alternating louvers.
    b.box((x,.245,z),(w+.05,.22,h+.1),'302821')
    b.box((x,.109,z),(w-.13,.094,h-.13),pick(['24363a','3a4038','252a2b','4d4737']))
    for s in (-1,1):
        b.box((x+s*(w/2-.034),.031,z),(.083,.24,h+.1),wood,.014)
        if not arched: b.box((x,.021,z+s*h/2),(w,.286,.103),wood)
        if k in [1,4]:
            b.box((x+s*(w/2+.099),-.151,z),(.254,.09,h+.01),wood)
            for j in range(10):
                b.box((x+s*(w/2+.099),-.2,bottom+.096+j*(h-.13)/10),(.196,.05,.034),color(wood,1.31))
    b.box((x,.008,z),(.047,.117,h),wood)
    for j in range(1,4):b.box((x,.009,bottom+j*h/4),(w,.08,.035),wood)
    if arched:
        b.box((x,.087,z+h/2-.03),(w,.19,.28),wood)
        arch(b,x,-.21,z+h/2-.165,.29,w,.105,white)
    if grille:
        for i in range(9):b.box((x+(i-4)*.096,-.141,z),(.022,.035,h*.96),iron)
        for a in (-1,1):b.box((x,-.157,z+a*.38*h),(w,.056,.032),iron)
    sill(b,x,-.16,bottom-.046,w+.23,.45,.118,white)
    sill(b,x,-.205,bottom+h+(.323 if arched else .114),w+.49,.59,.126,white)
    if h>1.8: b.box((x,-.021,bottom+.365),(w-.132,.082,.736),wood,.022)

def facade(k):
    b=Batch('Facade'+str(k),.316)
    plaster=plasters[k]
    white=bone if k!=2 else 'f1c585'
    h=levels[k]*3.02+3.65
    # Hollow shop assembly, thick party walls, a concrete apron and lintel.
    b.box((0,2.81,h/2),(6.018,3.074,h),'7e664e')
    b.box((0,.62,.049),(6.02,1.592,.177),'937c64',.024)
    b.box((0,.542,2.925),(6,1.386,.976),plaster)
    for s in [-1,1]:
        x=s*2.721
        b.box((x,.57,1.683),(.563,1.351,3.373),plaster,.021)
        b.box((x,-.108,.386),(.58,.13,.643),color(frames[k],.75),.02)
        b.box((x,-.126,2.395),(.64,.173,.142),white,.018)
        for y in [-.112,.076]: b.box((x-s*.28,y,1.31),(.043,.054,2.41),iron)
        # Recess occlusion painted into the return.
        b.box((s*2.416,.703,1.31),(.05,1.25,2.22),'60442d')
    sill(b,0,-.178,2.974,5.79,.151,.971,iron,.015)
    sill(b,0,-.194,3.515,6.045,.736,.134,white)
    sill(b,0,-.105,3.393,6.024,.507,.091,frames[k],0)
    # Corrugated half-open shutters.
    low=openings[k]
    colorShut=shutters[k]
    b.box((0,-.015,(2.469+low)/2),(4.837,.078,2.47-low),colorShut)
    for i in range(int((2.46-low)/.082)+1):
        z=low+.082*i
        sill(b,0,-.062,z,4.82,.032,.016,color(colorShut,rand(.5,.81)),0)
    sill(b,0,-.061,low,4.863,.117,.065,iron,.007)
    # Counter with goods, tins and several hanging garlands.
    if low>1:
        sill(b,.31,.63,.427,3.43,.58,.63,frames[k],.02)
        sill(b,.31,.615,.754,3.54,.66,.064,white,.014)
        for i in range(7):
            b.box((.31+(i-3)*.46,.329,.44),(.371,.018,.416),color(wood,rand(.53,1.14)))
        for i in range(13):
            gh=rand(.12,.37)
            x=-1.28+i*.255
            shade=pick([white,'b2391f','585536','d09127','b06c3d','637774'])
            lid=pick([iron,white,'ffbe24'])
            if k==5:
                # Turn the spines towards the viewer. Vary the cloth
                # bindings, gilding and stacks across the book counter.
                if i%4==0:
                    for j in range(3+i%2):
                        z=.811+j*.049
                        b.box((x,.523,z),(.217,.27,.048),shade)
                        b.box((x,.385,z),(.192,.017,.035),bone)
                else:
                    for j in range(3):
                        p=x+(j-1)*.078
                        height=.18+.43*gh+.024*sin(i*4+j)
                        c=[shade,'9c3024','274d51','b57124'][(2*i+j)%4]
                        b.box((p,.52,.787+height/2),(.074,.236,height),c)
                        for z in [.825,.757+height]:b.box((p,.398,z),(.061,.009,.012),'e3ba6a')
                        b.box((p,.398,.701+height),(.046,.009,.043),bone)
            elif k==1 or k==4 and i%3==1:
                # Lidded jars with paper bands and a ring at the neck.
                base=.787
                jar=gh+.039
                b.lathe((x,.533,base),Z,[(0,.087),(.021,.101),(jar-.044,.103),
                    (jar-.013,.078),(jar,.079)],shade,10)
                b.lathe((x,.533,base+jar),Z,[(0,.094),(.023,.095),(.03,.08)],lid,10)
                b.lathe((x,.533,base+.31*jar),Z,[(0,.104),(.33*jar,.104)],bone,10)
                b.box((x,.427,base+.474*jar),(.075,.011,.024),frames[k])
            elif k==0:
                if i%2:continue
                # Bamboo trays of fresh produce. The biggest one is
                # closest to the shop entrance.
                b.lathe((x,.506,.786),Z,[(0,.136),(.101,.209),(.113,.208)],'a8673c',12)
                b.lathe((x,.506,.874),Z,[(0,.213),(.026,.215)],'ebbe72',12)
                for a in range(6):
                    dx=.124*cos(TAU*a/6)
                    dy=.124*sin(TAU*a/6)
                    b.oval((x+dx,.506+dy,.911),(.068,.068,.071),['d13b22','e99614','dfb52e'][i%3],7,4)
                b.oval((x,.506,.979),(.084,.084,.074),['de311f','ffab21','ebc022'][i%3],8,5)
            else:
                b.box((x,.54,.787+gh/2),(.206,.221,gh),shade)
                b.box((x,.532,.805+gh),(.211,.222,.041),lid)
                b.box((x,.425,.772+gh*.613),(.142,.014,gh*.43),bone)
                b.box((x,.416,.772+gh*.68),(.113,.006,.026),shade)
        for s in [-1,1]:
            for j in range(4):
                x=s*(2.27-j*.114)
                hang=rand(.36,.701)
                beam(b,(x,.127,1.94-hang),(x,.127,2.43),.009,iron,4)
                for i in range(6):
                    b.box((x,.134,1.92-hang+i*.151),(.11,.048,.143),pick(['b33124','d58921','efc710','36753f','ffde6e']),rot=Matrix.Rotation(rand(-.2,.2),3,'Y'))
    # True-depth wall openings intersect a recessed upper structure.
    for level in range(levels[k]):
        base=3.58+3.02*level
        veranda=balconies[k] and level==0
        bottom=.21 if veranda else .79
        winH=2.04 if veranda else 1.414
        count=2 if k in [2,4] else 3
        winW=1.32 if count==2 else 1.002
        b.box((0,.84,base+1.44),(6.03,.956,3.156),plaster)
        b.box((0,.147,base+bottom/2),(6.02,.48,bottom),color(plaster,.79))
        lintel=bottom+winH
        b.box((0,.144,base+(lintel+3.023)/2),(6.02,.482,3.024-lintel),plaster)
        prev=-3.017
        for j in range(count):
            x=(j+.5)*6/count-3
            right=x-winW/2
            b.box(((prev+right)/2,.142,base+bottom+winH/2),(right-prev,.478,winH+.001),plaster)
            prev=x+winW/2
            window(b,k,x,base,winW,winH,k in [0,2,5],not veranda)
        b.box(((prev+3.017)/2,.142,base+bottom+winH/2),(3.017-prev,.478,winH+.001),plaster)
        for s in [-1,1]:
            x=s*2.869
            b.box((x,-.136,base+1.482),(.18,.127,2.947),color(plaster,1.23))
            for e in [.144,2.828]:sill(b,x,-.181,base+e,.275,.242,.14,white,.014)
        if veranda:
            sill(b,0,-.49,base+.035,5.77,1.058,.165,white,.019)
            sill(b,0,-.951,base+.087,5.82,.147,.111,frames[k],.013)
            for j in range(6):
                x=j-.25e1
                b.box((x,-.486,base-.128),(.106,.881,.13),white,rot=Matrix.Rotation(.285,3,'X'))
            for s in [-1,1]:
                b.box((s*2.801,-.554,base+.64),(.075,.896,.969),frames[k])
        if k in (0,2,3):
            # Layered cornice with small dentils.
            for j in range(17):
                b.box((j*.348-2.784,-.167,base+2.834),(.138,.196,.176),white)
        sill(b,0,-.151,base+2.969,6.123,.674,.164,white,.02)
        sill(b,0,-.137,base+2.863,6.03,.317,.071,color(white,.74),0)
    if k in [0,1,3,5]:
        b.box((0,.05,h+.18),(6.09,.33,.496),plaster)
        sill(b,0,.03,h+.431,6.149,.431,.079,white,.009)
        for j in range(9):
            b.box(((j-4)*.655,-.134,h+.193),(.46,.065,.267),color(plaster,.62))
    else:
        sill(b,0,-.062,h+.591,6.073,.263,.118,white,.011)
        for i in range(19):
            b.box(((i-9)*.321,-.062,h+.256),(.121,.15,.599),white)
    assert h>6, "Upper cornice must remain above the balcony"
    # Pipe fittings and rooftop tanks break the skyline.
    x=-2.68 if k%2 else 2.67
    b.tube([(x+.06,-.227,.119),(x,-.227,.423),(x,-.227,h-.27),(x,.061,h+.147)],.051,color(white,.61),7)
    for j in range(5):
        b.box((x,-.208,1.68+1.22*j),(.151,.149,.051),iron)
    if k%2:
        x=(k-3)*.67
        b.lathe((x,.95,h),Z,[(0,.652),(.092,.719),(1.32,.703),(1.477,.587),(1.541,.29),(1.649,.28)],'413c38',12)
        for z in (.303,.641,.944,1.213):
            b.lathe((x,.95,h+z),Z,[(0,.712),(.046,.722)],'302e2d',12)
    if k in (2,3,5):
        b.box((1.36,1.695,h+.724),(2.771,2.174,1.601),color(plaster,.89),.025)
        sill(b,1.36,1.7,h+1.533,2.946,2.315,.123,white)
    b.finish(.86)

for k in range(6):facade(k)
# Repeat separately instanced items with a single upload for each kit.
b=Batch('Grille',1)
for z in [0,.152,.801,.948]:
    b.box((0,0,z),(5.57,.046,.049),iron)
for i in range(39):
    x=(i-19)*.145
    b.box((x,0,.47),(.019,.031,.934),iron)
    if i%2==0:
        for s in [-1,1]:
            b.box((x,0,.485),(.23,.037,.023),color(iron,1.32),rot=Matrix.Rotation(s*.81,3,'Y'))
b.finish(.54,.37)
b=Batch('Cooler',1)
b.box((0,0,0),(.789,.564,.55),'bfb597',.036)
b.box((0,-.284,0),(.671,.017,.443),'473e32')
for i in range(12):
    b.box((0,-.313,.196-.036*i),(.677,.068,.019),'afa885',rot=Matrix.Rotation(-.31,3,'X'))
for s in [-1,1]:
    b.box((.282*s,0,-.299),(.045,.716,.056),iron)
    b.box((.282*s,.043,-.458),(.046,.67,.03),iron,rot=Matrix.Rotation(-.442,3,'X'))
b.finish(.62,.32)

b=Batch('Crate',1.35)
for s in [-1,1]:
    for j in range(3):
        for i in range(2):
            b.box((s*.321*(i==0),s*.232*(i==1),.061+.11*j),(.032 if i==0 else .681,.498 if i==0 else .029,.096),
                  pick(['906037','a77a4d','825233','b18248']))
    for k in [-1,1]:
        b.box((s*.278,k*.189,.18),(.062,.06,.36),wood)
b.box((0,0,.032),(.592,.441,.035),'6c4029')
b.finish(.83)

# Sidewalk kiosk looks toward the road. Counter, tea urns, stove, cups, biscuits.
b=Batch('Chai',1.3)
for s in [-1,1]:
    for j in [-1,1]:
        b.box((s*1.058,j*.52,1.028),(.072,.071,2.04),'653e26',.009)
        b.box((s*1.058,j*.52,.077),(.125,.124,.154),iron,.012)
b.box((0,0,.486),(2.12,.983,.735),'793c24',.023)
for i in range(14):
    b.box((i*.145-.944,-.508,.503),(.139,.044,.682),pick(['7c3120','a2441f','7c4720','a14729']))
for z in [.173,.789]: b.box((0,-.548,z),(2.115,.046,.068),'e3a031')
b.box((0,-.039,.899),(2.31,1.211,.096),wood,.027)
b.box((0,-.047,.959),(2.261,1.168,.039),silver,.011)
for i in range(5):
    x=i*.356-.736
    b.box((x,.408,1.563),(.319,.25,.441),pick(['743524','a1522b','7c5031']))
    for j in range(3):
        b.box((x+(j-1)*.095,.244,1.613),(.087,.073,.232),pick(['df8526','ca2a14','c69033','da531d']))
for z in [1.382,1.776]:b.box((0,.354,z),(2.11,.371,.068),wood)
for x in [-.821,-.5]:
    b.lathe((x,-.188,.977),Z,[(0,.126),(.041,.146),(.291,.145),(.33,.11),(.344,.123),(.376,.118)],'b47330',14)
    b.lathe((x,-.188,1.33),Z,[(0,.132),(.055,.13),(.066,.071)],'be2716',14)
    b.lathe((x,-.188,1.094),Z,[(0,.151),(.083,.151)],'e5c771',14)
b.box((.534,.012,1.037),(.827,.594,.113),iron,.025)
for x in [.312,.745]:
    b.lathe((x,.013,1.074),Z,[(0,.156),(.061,.139),(.09,.165),(.32,.174),(.344,.187),(.359,.188),(.379,.163),(.426,.049),(.454,.039)],silver,20)
    b.tube([(x-.16,.015,1.237),(x-.201,.012,1.406),(x-.12,.011,1.548),(x+.071,.012,1.57),(x+.183,.014,1.452),(x+.161,.013,1.24)],.016,iron,7)
    b.tube([(x,-.134,1.202),(x,-.23,1.281),(x,-.296,1.42)],[.068,.045,.021],silver,8)
    b.lathe((x,0,1.083),Z,[(0,.164),(.039,.161)],'f18a11',12)
for j in range(7):
    x=-.25+j*.167
    b.lathe((x,-.424,.982),Z,[(0,.04),(.113,.059),(.131,.06),(.13,.048),(.124,.048)],'bc6530',8)
    b.lathe((x,-.424,1.098),Z,[(0,.046),(.011,.048)],'482311',8)
# Shallow pitched corrugated roof
for i in range(18):
    x=(i-8.5)*.13
    b.box((x,0,2.194),(.131,1.394,.049),pick(['af3220','9c291b','bd4926']),rot=Matrix.Rotation(.102,3,'X'))
    b.box((x+.061,0,2.222),(.022,1.402,.031),'c54825',rot=Matrix.Rotation(.102,3,'X'))
b.box((0,-.617,1.982),(2.264,.088,.35),'ce6d26',.011)
b.finish(.52,.17)

# Wooden handcart with two sizes of spoked wheels, fruit pyramids and hanging scale
b=Batch('Fruit',1.37)
for s in [-1,1]:
    for j in [-1,1]:
        x=s*.693;y=j*.476
        b.lathe((x,y,.319),Y,[(-.044,.296),(-.029,.327),(.029,.327),(.044,.296),(.039,.266),(-.039,.266)],'302927',20,True)
        b.lathe((x,y,.319),Y,[(-.067,.053),(.073,.053)],silver,10)
        for u,v in circle(12):beam(b,(x,y,.319),(x+u*.287,y,.319+v*.287),.009,'906945',4)
    beam(b,(s*.693,-.565,.319),(s*.693,.564,.319),.027,iron)
    b.box((s*.693,0,.534),(.129,.098,.471),wood)
    b.box((0,.555*s,.712),(2.13,.084,.186),'298382',.012)
    b.box((s*1.008,0,.713),(.067,1.166,.176),'0f6765',.013)
b.box((0,0,.715),(2.111,1.123,.116),wood,.019)
for i in range(5):
    x=(i-2)*.391
    b.box((x,0,.819),(.368,1.058,.121),pick(['a97746','c28a52','ac6d46']))
    for j in (-1,1):b.box((x,j*.506,.883),(.366,.053,.139),'805330')
    pigment=['c7341d','eb8117','92ae33','fac331','b82d14'][i]
    def fruit(dx,dy,z,r,decorated=False):
        # Shallow dimples, irregular lobes and a darker core at the stem.
        h=r*[.91,1,.84,1.04,.96][i]
        rings=[]
        for row,(height,radius) in enumerate([(-.93,.43),(-.63,.8),(-.04,.99),(.61,.894),(.98,.52),(.83,.134)]):
            rings.append([(dx+r*radius*u,dy+r*radius*v,z+h*(height+.036*cos(5*t)))
                for t,(u,v) in enumerate(circle(9))])
        b.loft(rings,color(pigment,rand(.71,1.34)),shades=[.49,.79,.96,1,1,.62])
        if decorated:
            direction=cos(31*z+81*dy)
            tip=(dx+direction*.012,dy+.008,z+h*1.32)
            beam(b,(dx,dy,z+h*.78),tip,.0047,'59442b',4)
            leaf=V(tip)-V((0,0,.009))
            side=1 if direction>0 else -1
            b.loft([[leaf,leaf+V((.032*side,.027,.008)),leaf+V((.077*side,.011,-.009))],
                [leaf+V((0,-.004,0)),leaf+V((.034*side,-.022,.006)),leaf+V((.076*side,.005,-.009))]],
                '60812a',closed=False,cap=False)
    for j in range(3):
        for k in range(7):
            dx=x+(j-1)*.119+rand(-.009,.009)
            dy=(k-3)*.13+rand(-.009,.009)
            r=rand(.062,.074)
            fruit(dx,dy,.917+rand(0,.019),r,(j+k+i)%6==0)
            if j==1 and k%2==0:fruit(dx,dy,1.038,.074,True)
for x in [-1,1]:
    beam(b,(x,.43,.81),(x,.43,2.074),.026,wood)
beam(b,(-1,.45,2.065),(1,.45,2.065),.025,wood)
for i in range(12):
    x=(i-5.5)*.191
    col='d96b19' if i%2 else 'ffe096'
    b.box((x,-.071,2.016),(.192,1.266,.038),col,rot=Matrix.Rotation(.17,3,'X'))
    b.box((x,-.68,1.833),(.193,.027,.148),col)
    b.lathe((x,-.68,1.758),Y,[(-.012,.093),(.012,.093)],col,8)
b.finish(.71)

b=Batch('Utility',.84)
b.lathe((0,0,0),Z,[(0,.124),(.18,.127),(.21,.106),(3,.09),(6.48,.066)],'a3977e',8)
for z in (1.413,1.528,2.041,3.531,4.72,5.597,6.157):
    b.lathe((0,0,z),Z,[(0,.103),(.067,.103)],iron,8)
for z in [4.73,5.631,6.172]:
    b.box((0,0,z),(1.026,.067,.073),iron)
    for x in [-.451,-.245,.197,.446]:
        b.lathe((x,0,z),Z,[(0,.022),(.072,.022),(.081,.046),(.113,.03),(.127,.046),(.159,.031)],'c7b28f',6)
b.box((0,-.133,2.194),(.271,.196,.44),'797267',.021)
for j in range(5):b.box((0,-.237,2.068+j*.043),(.18,.018,.014),iron)
b.tube([(.067,-.082,2.432),(.172,-.083,2.811),(.177,.022,3.409),(.04,.052,4.793)],.024,iron)
b.tube([(0,0,3.59),(0,-.753,3.973),(0,-1.214,3.938)],.034,iron)
b.box((0,-1.193,3.918),(.248,.459,.116),iron,.031)
b.box((0,-1.193,3.854),(.192,.387,.052),'f5ca77',.018)
b.finish(.72,.16)

# Tower with ochre bands, projecting balconies, arched lantern and onion dome.
b=Batch('Minaret',.16)
limestone='ffecc8';ochre='d59b4a'
def band(z,r,t,col):
    b.lathe((0,0,z),Z,[(0,r-.1),(.08,r),(t-.04,r),(t,r-.06)],col,24)
def dome(z,r,mat):
    b.lathe((0,0,z),Z,[(r*h,r*w) for h,w in [(0,.777),(.091,.861),(.246,.975),(.454,1),
        (.61,.96),(.8,.84),(1.011,.601),(1.221,.294),(1.456,.067)]],mat,32)
    for u,v in circle(16):
        b.tube([(u*r*w,v*r*w,z+r*h) for h,w in [(0,.778),(.246,.976),(.454,1.01),(.61,.97),(.8,.85),(1.011,.61),(1.221,.3),(1.456,.07)]],r*.009,ochre,4)
    b.lathe((0,0,z+r*1.409),Z,[(0,.169),(.19,.244),(.31,.19),(.444,.12),(.673,.201),(.891,.099),(2.022,.032)],'cea049',12)
for j,(z,r,h) in enumerate([(0,2.56,11),(11,2.039,8.12),(19.12,1.665,6.11)]):
    b.lathe((0,0,z),Z,[(0,r),(.66,r),(h-.73,r*.92),(h,r*.92)],limestone,16)
    for u,v in circle(16):
        beam(b,(u*r,v*r,z),(u*r*.92,v*r*.92,z+h),.086,ochre,5)
    for i in (-.242,.28,.58):band(z+i,r+.112,.218,ochre)
    band(z+h-1.289,r,.211,ochre)
    band(z+h-.853,r+.261,.262,limestone)
    band(z+h-.661,r+.482,.277,ochre)
    band(z+h-.39,r+.74,.429,limestone)
    band(z+h+.839,r+.712,.137,ochre)
    for u,v in circle(32):
        beam(b,(u*(r+.61),v*(r+.61),z+h),(u*(r+.61),v*(r+.61),z+h+.948),.068,limestone,5)
for u,v in circle(8):
    beam(b,(u*1.23,v*1.23,25.23),(u*1.23,v*1.23,28.717),.223,limestone,8)
    b.tube([(1.231*cos(atan2(v,u)+j*pi/32),1.231*sin(atan2(v,u)+j*pi/32),27.61+.73*sin(j*pi/8)) for j in range(9)],.146,ochre,6)
band(28.39,1.566,.483,ochre)
band(28.87,1.677,.215,limestone)
dome(29.04,1.702,limestone)
b.finish(.68)
b=Batch('Dome',.23)
b.lathe((0,0,0),Z,[(0,4.878),(9,4.878),(12.3,4.755)],limestone,20)
for z in [9.3,10.1,12.085]:band(z,5,.307,ochre)
dome(12.31,5.808,limestone)
b.finish(.59)
export('bazaar')
