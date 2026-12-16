"""Extend the factory floor, preserving the original Tidehall work areas and node names."""
from pathlib import Path
foundry=Path(__file__).resolve().with_name('foundry.py')
exec(compile(foundry.read_text(encoding="utf-8"),str(foundry),"exec"))

# The upper lane joins the two machines. In front, a steel dance floor
# with a flat inlaid turntable keeps the operator's circle free of leads.
F=-.64
rnd=random.Random(582)
begin('Deck')
flat(0,-.483,-.237,19.22,4.553,.674,0x0d1523,B,.05)
flat(0,-1.052,7.842,19.24,11.877,.573,0x0b1621,B,.04)
# Return at the edge of the maintenance trench, below the near railing.
box(0,-1.823,13.513,19.538,2.117,.352,0x0b141f,B,.056)
for n,y,origin,d in [(3,0,-2.433,1.457),(5,F,1.934,1.517),(3,F,9.519,1.4)]:
    for j in range(n):
        for i in range(-7,7):
            x=(i+.5)*1.366;z=origin+(j+.5)*d
            flat(x,y-.07,z,1.358,d-.008,.129,rnd.choice([0x3f515d,0x3e5160,0x40525c,0x455362]),E,.022)
            if (i+j)%3 and abs(x)>2.7:
                for s in [-1,1]:
                    for t in [-1,1]:
                        xx=x+s*.603;zz=z+t*(d/2-.078)
                        pad(xx,y-.002,zz,.023,.009,blk,B,7)
                        pad(xx,y-.001,zz,.015,.011,tin,M,6)
            if abs(x)>4.125 and rnd.random()<.54:
                for k in range(6):flat(x-.416+k*.041,y,z+.542,.022,.122,.003,blk,B,0)
for s in [-1,1]:
    # Solid riser and a recessed warm safety strip. Interruptions at corridor landings.
    for l,r in [(1.483,4.835),(6.098,9.64)]:
        x=(l+r)/2*s;w=r-l
        box(x,-.361,1.879,w,.661,.167,dark,M)
        for j in range(3):
            a=s*(l+(r-l)*(j+.5)/3)
            box(a,-.314,1.986,w/3-.013,.529,.125,gray,E,.022)
            box(a,-.236,2.053,w/3-.159,.211,.023,blk,B)
            if j==2:slot(a,-.244,2.069,.572,.156)
            else:box(a,-.219,2.068,w/3-.216,.022,.011,peel,br)
        box(x,-.052,2.031,w,.109,.12,0x644333,M)
        box(x,-.047,2.1,w,.029,.03,tin,M)
    # Radial drainage channels and a long footing for the low consoles.
    for x in [3.81,7.27]:
        flat(x*s,F+.003,5.756,.249,5.336,.013,blk,B)
        for k in range(46):
            flat(x*s,F+.008,3.126+k*.116,.196,.073,.016,gray,M,.003,.31)
        for u in [-1,1]:flat(s*(x+.138*u),F+.009,5.756,.026,5.336,.029,tin,M)
    flat(s*6.66,F+.023,7.339,4.59,.094,.028,0x976233,E)
    flat(s*6.66,F+.012,7.57,4.59,.22,.043,jet,B)
    for k in range(19):flat(s*(4.44+k*.242),F+.043,7.57,.097,.219,.015,0x835533,E,.005,.34)
    # Recessed main bus under the archive and proofing benches. The slate floor
    # follows the old plate spacing up to the expansion joint at z=9.519.
    flat(s*6.53,F+.007,9.514,4.722,.165,.016,jet,B,.013)
    flat(s*6.53,F+.019,9.498,4.708,.054,.014,tin,M,.004)
    flat(s*6.53,F+.019,9.552,4.708,.013,.014,0x96673f,E,.003)
    for x in [3.81,7.27]:
        flat(x*s,F+.003,10.815,.249,4.78,.013,blk,B)
        for k in range(39):
            if k in [8,9]:continue
            flat(x*s,F+.008,8.48+k*.116,.196,.073,.016,gray,M,.003,.31)
        for u in [-1,1]:flat(s*(x+.138*u),F+.009,10.815,.026,4.78,.029,tin,M)
    # Bronze registration tabs lead to the central floor from each new post.
    for j in range(4):
        flat(s*(3.52-j*.147),F+.003,10.443,.073,.221,.015,0x8c653f,E,.006,-s*.355)
    for x in [4.23,7.59]:
        flat(x*s,F+.003,12.14,.582,.221,.019,blk,B,.039)
        flat(x*s,F+.016,12.14,.482,.082,.022,0x9a6a4d,br)
        flat(x*s,F+.024,12.14,.334,.028,.019,0,'Soft',.008)
    # Dark service access, below the leading rail.
    flat(s*5.647,F+.003,11.927,1.512,.784,.019,blk,B,.059)
    flat(s*5.647,F+.015,11.927,1.389,.641,.021,gray,M,.049)
    for n in range(8):
        flat(s*5.647,F+.03,11.686+n*.067,.863,.032,.016,jet,B,0)
    for j in [-1,1]:
        for k in [-1,1]:
            pad(s*(5.647+j*.549),F+.033,11.927+k*.207,.038,.019,tin,M,6)
for x,w in [(0,2.946),(-5.472,1.298),(5.472,1.298)]:
    for j in range(4):
        h=-.16*j;z=2.055+j*.268
        flat(x,h-.116,z,w,.314,.204,blk,B)
        flat(x,h-.024,z,w,.299,.052,0x364554,E)
        for k in range(3):flat(x,h+.002,z-.093+k*.046,w-.251,.023,.011,blk,B,0)
        flat(x,h+.003,z+.112,w-.046,.043,.013,0x72583e,M,0)
        for s in [-1,1]:
            box(x+s*(w*.5-.135),h-.059,z+.155,.149,.032,.025,0,'Soft')
            flat(x+s*(w*.5-.068),h,z,.091,.249,.019,steel,M)
    for s in [-1,1]:
        a=x+s*(w*.5+.027)
        rod((a,-.023,1.955),(a,-.605,3.037),.054,tin,M,6)
# Turntable: twenty hand-cut annular panels and a broken ring of machine yellow.
cx=.059;cz=5.201
for i in range(20):
    a=pi*.1*i
    ring(cx,F+.002,cz,3.107,1.977,.016,rnd.choice([0x364555,0x384756,0x394857,0x384553]),E,8,True,a+.0014,pi*.1-.0028)
    ring(cx,F+.014,cz,3.063,.078,.012,0x815e3e if i%5 else 0xc48137,E,8,True,a+.017,pi*.1-.034)
    u=cos(a);v=-sin(a)
    for r in [1.587,2.899]:
        pad(cx+r*u,F+.015,cz+r*v,.034,.016,jet,B,8)
        pad(cx+r*u,F+.021,cz+r*v,.026,.008,tin,M,6)
    if i%5==0:
        for j in range(5):
            angle=a+.034*(j-2)
            flat(cx+3.173*cos(angle),F+.005,cz-3.173*sin(angle),.096,.059,.013,copper if j!=2 else milk,E,.004,angle)
for r,w,c,m in [(3.126,.031,jet,B),(2.924,.027,tin,M),(1.524,.083,blk,B),(1.556,.029,copper,br)]:
    ring(cx,F+.013,cz,r,w,.017,c,m,96,True)
end()
begin('EntryRail')
for s in [-1,1]:
    # Foreground gallery rail stays outside the hero circle.
    for j in range(5):
        a=s*(3.52+1.436*j)
        flat(a,F+.02,13.009,.201,.247,.067,blk,M)
        rod((a,F,13.009),(a,F+.787,13.009),.045,tin)
        for y in [.16,.67,.769]:pad(a,F+y,13.009,.076,.074,copper if j==0 else gray,M,10)
        if j<4:cord([(a,F+.669,13.019),(a+s*.39,F+.527,13.024),(a+s*.978,F+.481,13.02),(a+s*1.436,F+.616,13.019)],.021,jet)
    for h in [.303,.778]:
        rung((s*3.48,F+h,13.009),(s*9.39,F+h,13.009),.05)
    box(s*3.859,F+.775,13.052,.161,.112,.088,ox,E)
    box(s*3.689,F+.775,13.052,.096,.112,.088,gold,E)
end()
begin('Industry')
# Solid city-facing bulkheads and gallery. Deep projections frame, never cross, the central pane.
for s in [-1,1]:
    box(s*6.759,2.861,-2.473,5.812,6.192,.357,0x162333,M)
    box(s*9.693,2.512,5.052,.469,7.273,16.731,blk,E)
    for j in range(12):
        z=-1.944+j*1.287
        box(s*9.376,2.54,z,.214,6.276,1.235,0x243849,E)
        box(s*9.244,2.54,z-.617,.382,6.393,.156,0x172734,M)
        for y in [.4,2.05,4.331]:
            box(s*9.101,y,z-.612,.422,.31,.236,gray,E)
            box(s*8.884,y,z-.61,.052,.095,.123,steel,M)
    # Stiffener and carefully grouped pipe risers.
    for x,z in [(3.942,-1.636),(8.996,1.375),(9.011,6.89),(9.011,12.038)]:
        box(s*x,2.91,z,.326,6.23,.43,0x162332,M,.04)
        for h in [.261,1.32,3.32,4.397,5.41]:
            box(s*x,h,z,.406,.237,.545,gray,M,.03)
            box(s*x,h,z+.268,.264,.129,.071,blue,E)
            stud(s*x,h,z+.311,.032)
        slot(s*x,2.253,z+.219,.18,.651)
    # New wall extension has low cable runs and a counterweighted vertical
    # service mast. Keep the beam line behind both forward-facing stations.
    for j,c in enumerate([blue,gray,copper]):
        x=s*(8.712+.086*j)
        cord([(x,-.422,8.766),(x,.506,8.931),(x,.782,9.275),(x,.812,10.063),(x,.773,10.918),(x,1.14,11.52),(x,3.8,11.729)],.041,c,M)
        for h in [1.681,2.833]:
            pad(x,h,11.66 if h<2 else 11.743,.056,.127,tin,M,8)
    for y in [1.368,3.615]:
        flat(s*8.93,y,11.581,.523,.227,.098,gray,M)
    # Mezzanine maintenance walkway, conduit and ladder.
    box(s*6.687,4.73,-1.067,5.114,.176,2.436,dark,M)
    box(s*6.687,4.643,.173,5.164,.266,.252,blue,E)
    for y in [4.53,4.761]:box(s*6.687,y,.319,5.247,.044,.118,steel,M)
    for k in range(6):
        x=s*(4.351+k*.938)
        rod((x,4.855,.09),(x,5.66,.09),.032,tin)
        rod((x,4.5,-.211),(x,3.877,-.883),.082,gray)
        box(x,4.65,.313,.423,.127,.046,blk,B)
    for h in [5.218,5.607]:rod((s*4.299,h,.09),(s*9.31,h,.09),.038,tin)
    for j in range(4):
        x=s*(8.992-.129*j)
        cord([(x,-.393,2.3),(x,1.126,2.307),(x,2.572,1.97),(x,3.746,1.211),(x-s*.5,4.155,.162),(s*5.943,4.422,-.386)],.065,[teal,copper,dark,steel][j],M)
        cord([(x,4.734,-.271),(x,4.112,2.073),(x,4.224,4.371),(x,4.736,5.235),(x,5.386,8.739)],.082,[teal,steel,copper,blk][j],M)
        x=s*(4.401-.129*j)
        cord([(x,.124,-1.518),(x,3.824,-1.518),(x,4.575,-1.427),(x-s*.464,5.086,-1.317),(s*2.514,5.355,-1.269)],.044,[teal,blk,copper,dark][j],M)
    cord([(s*4.286,4.681,.215),(s*6.316,4.095,.774),(s*7.856,4.253,.513),(s*9.018,5.06,.332)],.031,jet)
    cord([(s*4.72,4.715,.199),(s*6.893,4.169,.467),(s*8.171,4.623,.377)],.017,ox)
    lamp(s*7.273,4.471,.168,1.853,'Soft' if s>0 else 'Tubelight')
    # Triplex marine glazing; brass surrounds, inboard gasket and a deep sill.
    for i,c in enumerate([blue,jet,tin]):
        x=s*(3.891-i*.102);z=-1.973+i*.036
        cord([(x,.356,z),(x,.882,z),(x,4.052,z),(x-.098*s,4.51,z),(x-.437*s,4.917,z),(x-.981*s,5.051-i*.112,z),(s*.706,5.051-i*.112,z),(-s*.41,5.051-i*.112,z)],.121-i*.037,c,M)
    for x in [3.417]:
        rod((s*x,.182,-2.02),(s*x,4.61,-2.02),.033,gray,M,8)
    # Cable tray above desks, grouped cable loops with bronze collars.
    for j in range(5):
        x=s*(8.182-.174*j);z=5.302
        cord([(x,-.137,z),(x,1.831,z),(x,3.611,z-.423),(x-s*.741,4.525,z-1.42),(x-s*2.14,5.598,z-3.592)],.043,[blk,tin,teal,jet,copper][j],M)
        for h in [.15,1.113,1.697]:pad(x,h,z,.062,.107,tin,M,10)
    # Forward brace is on a removable roof panel above the near bays.
    for z in [1.71]:
        box(s*6.863,5.691,z,5.831,.317,.22,dark,M)
        box(s*6.863,5.558,z,5.911,.061,.358,tin,M)
box(0,5.917,-.305,19.677,.347,4.605,blk,M)
box(0,6.347,1.946,19.718,.681,.348,0x101923,B,.037)
box(0,5.507,-2.481,8.03,1.311,.332,0x162333,M)
box(0,.162,-2.097,7.863,.437,.441,blue,M,.06)
box(0,.382,-1.974,7.921,.091,.504,tin,M,.032)
box(0,.306,-1.827,7.808,.059,.101,blk,B)
for x in [-3.124,-2.296,2.296,3.124]:
    slot(x,.157,-1.869,.615,.141)
for k in range(3):
    cord([(-8.812,5.543-.153*k,1.18),(-4.366,5.206-.095*k,-.05),(-1.11,5.263-k*.119,-.988),(4.132,5.381-k*.112,-.022),(6.61,5.276-k*.083,1.341),(8.65,5.207-k*.095,1.687)],.041,[teal,copper,blk][k],M)
end()
save('Gallery')
