"""Mooring-yard boots and hydraulic legs, in the local frames of the six leg bones."""

def build_morph_legs():
    # A pressed octagonal section with separate heel and toe depths. Moving
    # each edge between stations gives the boots their pitched, split nose.
    def casing(stations,colour,material=E,offset=0):
        prev=None
        for y,w,heel,toe,b in stations:
            outline=[(w,toe-b),(w,heel+b),(w-b,heel),(-w+b,heel),
                     (-w,heel+b),(-w,toe-b),(-w+b,toe),(w-b,toe)]
            row=[g.vert((x+offset,y,z)) for x,z in outline]
            if prev is None:g.face(row[::-1],colour,material,.69)
            else:
                for i in range(8):
                    g.face([prev[i-1],prev[i],row[i],row[i-1]],colour,material,
                           (1.07,.91,.86,.81,.86,.91,1.07,1)[i])
            prev=row
        g.face(prev,colour,material,1.09)

    def shaft(x,z,a,b,r,c,m=M,n=14):
        rod((x,a,z),(x,b,z),r,c,m,n)

    def bearing(sign,start,end,r):
        # Chamfered thrust washer and a narrow lip around the recessed seal.
        stations=[(start,.87),(start+.004,1),(end-.006,1),
                  (end-.003,.97),(end-.001,.92),(end,.83)]
        g.tube([(sign*u,0,0) for u,k in stations],[r*k for u,k in stations],tin,M,24)

    for sign,side in [(-1,'L'),(1,'R')]:
        x=sign*.251
        mark('Thigh'+side,(x,1.161,0))
        # Turned ball in the pelvic cup. The flat exposed journal is capped
        # from the outside so the inside of the two thighs can pass freely.
        ys=[-.127,-.119,-.099,-.064,-.033,0,.033,.064,.099,.119,.127]
        g.tube([(0,h,0) for h in ys],[sqrt(.131**2-h*h) for h in ys],slate,M,24)
        hob(0,0,0,.091,.282,ink,B,22)
        bearing(sign,.132,.150,.081)
        hob(sign*.151,0,0,.062,.015,slate,M,18)
        hob(sign*.161,0,0,.030,.011,brass,br,6)
        shaft(0,0,-.209,-.076,.092,ink,B,18)
        for j in range(3):pad(0,-.119-j*.022,0,.102,.013,slate,M,18)
        # The core remains visible below the enamel fairing.
        casing([(-.421,.074,-.068,.068,.017),(-.389,.091,-.087,.076,.023),
                (-.197,.102,-.087,.082,.021),(-.152,.081,-.062,.062,.012)],slate,M)
        for s in (-1,1):
            u=s*.097
            shaft(u,-.018,-.376,-.185,.026,tin)
            shaft(u,-.018,-.316,-.202,.034,dark)
            shaft(u,-.018,-.337,-.315,.034,brass,br)
            box(s*.105,-.403,0,.065,.187,.134,slate,M,.026)
        casing([(-.316,.105,.034,.093,.017),(-.302,.122,.026,.116,.026),
                (-.207,.135,.009,.119,.031),(-.167,.121,.010,.098,.021),
                (-.156,.104,.021,.081,.013)],petrol)
        for s in [-1,1]:stud(s*.079,-.224,.119,.009)
        flat(0,-.358,0,.211,.181,.036,tin,M,.033)
        cord([(0,-.22,-.059),(0,-.264,-.119),(0,-.337,-.133),(0,-.401,-.041)],.018,ink)
        close()

        mark('Shin'+side,(x,.671,0))
        hob(0,0,0,.099,.287,ink,B,24)
        for s in [-1,1]:
            bearing(s,.125,.151,.084)
            hob(s*.152,0,0,.068,.018,slate,M,20)
            hob(s*.162,0,0,.041,.013,brass,br,8)
            hob(s*.169,0,0,.019,.004,ink,B,8)
        # Raised leading ridge, recessed dark gasket and replaceable knee skid.
        box(0,-.005,.081,.238,.191,.102,ink,B,.058)
        casing([(-.122,.064,.074,.134,.016),(-.112,.089,.056,.158,.021),
                (-.043,.135,.036,.191,.034),(.033,.137,.036,.184,.034),
                (.091,.097,.063,.149,.023),(.101,.084,.079,.13,.017)],saffron)
        for s in [-1,1]:disc(s*.081,-.006,.189,.009,.007,ochre,E,10)
        casing([(-.429,.073,-.064,.061,.019),(-.389,.087,-.092,.077,.022),
                (-.149,.092,-.088,.082,.021),(-.077,.067,-.062,.049,.016),
                (-.021,.067,-.058,.046,.017)],dark,M)
        # A tapered splash shield leaves the service side free for the ram.
        casing([(-.407,.081,-.078,.074,.017),(-.391,.099,-.095,.099,.023),
                (-.194,.118,-.104,.126,.032),(-.147,.116,-.086,.118,.024),
                (-.133,.096,-.067,.095,.013)],petrol)
        casing([(-.382,.041,.092,.102,.004),(-.353,.062,.094,.121,.009),
                (-.201,.081,.107,.146,.015),(-.168,.064,.108,.13,.007)],spruce)
        for j in range(2):
            box(0,-.213-j*.025,.145-j*.004,.092,.010,.007,ink,B,.002)
        # Outboard cylinder, polished stanchion, two metallic gland seals.
        u=sign*.135
        shaft(u,.018,-.374,-.082,.017,steel,M,16)
        shaft(u,.018,-.353,-.231,.029,slate,M,16)
        shaft(u,.018,-.245,-.217,.034,brass,br,16)
        shaft(u,.018,-.221,-.209,.027,ink,B,14)
        for h in [-.103,-.369]:
            hob(sign*.112,h,.018,.037,.103,dark,M,16)
            hob(sign*.164,h,.018,.021,.013,tin,M,8)
        # Rubber return line and the concertina above the ankle.
        cord([(0,-.105,-.057),(0,-.143,-.138),(0,-.276,-.163),
              (0,-.375,-.146),(0,-.419,-.046)],.022,ink)
        shaft(0,0,-.489,-.382,.072,ink,B,20)
        for h in [-.401,-.428,-.455]:pad(0,h,0,.087,.015,tin if h==-.401 else dark,M,20)
        close()

        mark('Foot'+side,(x,.185,0))
        # Four transverse rubber treads share the exact ground plane.
        for z,r in [(-.129,.151),(-.026,.174),(.094,.181),(.219,.157)]:
            flat(0,-.1725,z,r*2,.087,.025,ink,B,.022)
        casing([(-.166,.177,-.168,.266,.047),(-.155,.191,-.18,.282,.052),
                (-.117,.191,-.18,.282,.052),(-.104,.174,-.17,.264,.039)],ink,B)
        casing([(-.112,.169,-.161,.253,.046),(-.099,.181,-.171,.264,.044),
                (-.061,.177,-.166,.241,.043),(-.027,.149,-.147,.116,.028)],slate,M)
        casing([(-.102,.139,-.159,.092,.042),(-.061,.158,-.176,.079,.041),
                (.012,.148,-.16,.058,.032),(.043,.112,-.121,.044,.019)],petrol)
        hob(0,0,0,.074,.319,ink,B,20)
        for s in (-1,1):
            bearing(s,.151,.172,.06)
            hob(s*.173,0,0,.041,.012,dark,M,16)
            hob(s*.182,0,0,.021,.012,brass,br,6)
            # Two independent protective caps with a deep central seam.
            casing([(-.103,.078,.073,.279,.023),(-.092,.086,.061,.29,.031),
                    (-.058,.086,.058,.282,.029),(-.034,.082,.053,.246,.024),
                    (-.004,.073,.061,.157,.021),(.004,.058,.067,.12,.012)],
                   silk,E,s*.095)
        box(0,-.003,.083,.237,.061,.059,ink,B,.018)
        box(0,.005,.112,.156,.054,.03,saffron,E,.013)
        box(0,.005,.129,.072,.014,.008,ochre,E,.002)
        box(0,-.047,-.173,.143,.029,.012,rust,E,.004)
        close()

build_morph_legs()
