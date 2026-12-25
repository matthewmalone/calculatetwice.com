/* brakes.js – the Disc Brake and Clutch, Cone Clutch, Drum Brake and Band Brake pages: the calculation and drawings. */
/* ── Calculation ── friction brakes and clutches: the torque and heat of a stop, a start-up or a steady drive; disc,
   cone, drum (shoe) and band brakes and clutches with the pressure on the lining, the forces and the sliding speed; the
   heating in one application and over repeated ones; the kinetic energy and load torque of the driven parts; and a first
   size for the shaft.
   Units: mm, N, N·m, MPa, J, kg, kg·m², rpm, s, °C, m/s. Angles in degrees at the interface. */
(function () {
    'use strict';
    var T = {"MATS":[["Sintered bronze / steel",true,"VDI 2241","0.05–0.10",0.07,"0.12–0.14",0.13,40.0,"4.0",4.0,"1.0–2.0",1.5,"–",null,null,"brakes, clutches"],["Sintered iron / steel",true,"VDI 2241","0.07–0.10",0.08,"0.10–0.14",0.12,20.0,"4.0",4.0,"0.5–1.0",0.7,"–",null,null,"brakes, clutches"],["Paper / steel",true,"VDI 2241","0.10–0.12",0.11,"0.08–0.10",0.09,30.0,"2.0",2.0,"0.8–1.5",1.2,"–",null,null,"brakes, clutches"],["Hardened steel / hardened steel",true,"VDI 2241","0.05–0.08",0.07,"0.08–0.12",0.1,20.0,"0.5",0.5,"0.3–0.5",0.4,"–",null,null,"brakes, clutches"],["Sintered bronze / steel",false,"VDI 2241","0.15–0.30",0.22,"0.20–0.40",0.3,25.0,"2.0",2.0,"1.0–1.5",1.2,"–",null,null,"brakes, clutches"],["Organic linings / iron",false,"VDI 2241","0.30–0.40",0.35,"0.30–0.50",0.4,40.0,"1.0",1.0,"2.0–4.0",3.0,"–",null,null,"brakes, clutches"],["Nitrided steel / nitrided steel",false,"VDI 2241","0.30–0.40",0.35,"0.40–0.60",0.5,25.0,"0.5",0.5,"0.5–1.0",0.7,"–",null,null,"brakes, clutches"],["Cast iron / cast iron",true,"Shigley","0.05",0.05,"0.09",0.09,25.0,"1.00–1.75",1.75,"–",null,"320",320.0,null,"clutches"],["Cast iron / cast iron",false,"Shigley","0.15–0.20",0.17,"0.27–0.36",0.31,25.0,"1.00–1.75",1.3,"–",null,"320",320.0,null,"clutches"],["Powdered metal / cast iron",true,"Shigley","0.05–0.10",0.07,"0.10–0.20",0.14,25.0,"1.0",1.0,"–",null,"540",540.0,null,"clutches"],["Powdered metal / cast iron",false,"Shigley","0.10–0.40",0.2,"0.20–0.60",0.4,20.0,"1.0",1.0,"–",null,"540",540.0,null,"clutches"],["Powdered metal / hard steel",true,"Shigley","0.05–0.10",0.07,"0.07–0.14",0.1,40.0,"2.1",2.1,"–",null,"540",540.0,null,"clutches"],["Powdered metal / hard steel",false,"Shigley","0.10–0.30",0.15,"0.14–0.40",0.25,25.0,"2.1",2.1,"–",null,"540",540.0,null,"clutches"],["Cork / steel, cast iron",true,"Shigley","0.15–0.25",0.2,"0.15–0.25",0.2,10.0,"0.05–0.10",0.07,"–",null,"100",100.0,null,"clutches"],["Cork / steel, cast iron",false,"Shigley","0.30–0.50",0.4,"0.30–0.50",0.4,10.0,"0.05–0.10",0.07,"–",null,"100",100.0,null,"clutches"],["Leather / steel, cast iron",true,"Shigley","0.12",0.12,"0.12",0.12,10.0,"0.07–0.28",0.15,"–",null,"100",100.0,null,"clutches"],["Leather / steel, cast iron",false,"Shigley","0.30–0.50",0.4,"0.30–0.50",0.4,10.0,"0.07–0.28",0.15,"–",null,"100",100.0,null,"clutches"],["Woven lining",false,"Shigley","0.45",0.45,"0.6",0.6,38.0,"0.34–0.70",0.5,"–",null,"200–260",230.0,null,"brakes"],["Moulded lining",false,"Shigley","0.47",0.47,"0.5",0.5,25.0,"0.70",0.7,"–",null,"260",260.0,null,"brakes"],["Sintered lining",false,"Shigley","0.40–0.45",0.4,"0.6",0.6,38.0,"1.0",1.0,"–",null,"400",400.0,null,"brakes"],["Cermet",false,"Shigley","0.32",0.32,"–",null,18.0,"1.0",1.0,"–",null,"400",400.0,800.0,"brakes, clutches"],["Sintered metal",false,"Shigley","0.29–0.33",0.31,"–",null,18.0,"2.5",2.5,"–",null,"300–350",325.0,550.0,"clutches, disc brakes"],["Sintered metal",true,"Shigley","0.06–0.08",0.07,"–",null,18.0,"3.5",3.5,"–",null,"300",300.0,500.0,"clutches"],["Woven cotton",false,"Shigley","0.47",0.47,"–",null,18.0,"0.7",0.7,"–",null,"75",75.0,110.0,"industrial brakes and clutches"],["Cork",true,"Shigley","0.4",0.4,"–",null,10.0,"0.8",0.8,"–",null,"80",80.0,150.0,"clutches"],["Disc pad, road",false,"Typical","0.38",0.38,"–",null,30.0,"1.8",1.8,"–",null,"150–200",175.0,600.0,"drum, disc brakes"],["Disc pad, sintered",false,"Typical","0.46",0.46,"–",null,35.0,"2.2",2.2,"–",null,"350–650",500.0,900.0,"disc brakes"],["Disc pad, racing",false,"Typical","0.47–0.53",0.5,"–",null,40.0,"2.5",2.5,"–",null,"300–700",500.0,900.0,"disc brakes"],["Disc pad, sport",false,"Typical","0.48",0.48,"–",null,45.0,"2.5",2.5,"–",null,"480",480.0,700.0,"disc brakes"],["Disc pad, endurance racing",false,"Typical","0.6",0.6,"–",null,45.0,"2.5",2.5,"–",null,"700",700.0,900.0,"disc brakes"],["Disc pad, moulded",false,"Typical","0.24–0.38",0.32,"–",null,30.0,"8",8.0,"–",null,"350",350.0,800.0,"disc brakes"],["Drum lining, moulded",false,"Typical","0.38–0.50",0.45,"–",null,15.0,"2",2.0,"–",null,"300",300.0,500.0,"drum brakes"]],"DISC":[["Steel",7850,450,50],["Cast iron",7200,450,58],["Aluminium alloy (dural)",2700,896,230],["Titanium",4530,523,22],["Carbon–carbon",2000,1450,1.8]],"KA":[["Electric motor",1.0,1.2,1.6,2.5],["Steam turbine",1.05,1.25,1.8,2.9],["Water turbine",1.15,1.35,1.9,3.1],["Steam engine",1.25,1.6,2.0,3.3],["Combustion engine, 4 cylinders",1.3,1.7,2.0,3.4],["Combustion engine, 2 cylinders",1.7,1.9,2.4,3.6],["Combustion engine, 1 cylinder",1.85,2.1,2.8,3.8]],"APPS":["Occasional full load","Full load, shock-free","Full load, moderate shocks","Full load, strong shocks"],"DAILY":[["1 h",1.0],["4 h",1.05],["8 h",1.1],["24 h",1.15]],"CIRC":[[0.0,1.0,1.0],[0.1,0.983,1.093],[0.2,0.969,1.212],[0.3,0.957,1.367],[0.4,0.947,1.578],[0.5,0.938,1.875]],"ALPHA":[[20.0,4.5,6.0],[100.0,6.0,8.65],[150.0,6.8,10.86],[200.0,7.2,13.74],[250.0,7.3,17.18],[300.0,7.4,21.54],[350.0,7.4,26.0],[400.0,7.4,31.5]],"VENT":[[0.0,1.0],[2.5,2.08],[5.0,3.55],[7.5,4.68],[10.0,5.43],[12.5,5.88],[15.0,6.3],[20.0,6.8],[25.0,7.0]],"SHAFT":[["Structural steel",500],["Structural steel",700],["Higher-strength structural steel",850],["Higher-strength structural steel",1000],["High-strength structural steel",1200]]};
    var PI = Math.PI, RPM = PI / 30, G = 9.80665, D2R = PI / 180;

    /* ── Interpolation: straight lines between the points, carried on past both ends; and Lagrange through them all ── */
    function lin(xs, ys, x) {
        var n = xs.length, k = 0;
        if (x >= xs[n - 1]) { k = n - 2; } else if (x > xs[0]) { while (k < n - 2 && x >= xs[k + 1]) { k++; } }
        return ys[k] + (ys[k + 1] - ys[k]) * (x - xs[k]) / (xs[k + 1] - xs[k]);
    }
    function lagr(xs, ys, x) {
        var s = 0;
        for (var i = 0; i < xs.length; i++) { var p = ys[i]; for (var j = 0; j < xs.length; j++) { if (j !== i) { p *= (x - xs[j]) / (xs[i] - xs[j]); } } s += p; }
        return s;
    }
    function col(tab, j) { return tab.map(function (r) { return r[j]; }); }
    function fin(x) { return typeof x === 'number' && isFinite(x); }

    /* ── Tables ── */
    var MATS = T.MATS.map(function (m) {
        return { name: m[0].replace('Molded', 'Moulded'), wet: m[1], src: m[2], fR: m[3], f: m[4], f0R: m[5], f0: m[6], vmax: m[7], pR: m[8], pmax: m[9],
            qR: m[10], qmax: m[11], TR: m[12], Tw: m[13], To: m[14], use: m[15] };
    });
    var DISCS = T.DISC.map(function (d) { return { name: d[0], rho: d[1], c: d[2], lam: d[3] }; });

    /* Service factor: brakes from the load alone (the electric motor row); clutches from the driving machine, the load and
       the hours a day, rounded to two places */
    function kaFor(kind, mach, app, daily) {
        if (kind === 'brake') { return T.KA[0][1 + app]; }
        return T.KA[mach][1 + app] * T.DAILY[daily][1];
    }

    /* ── The duty: the torque the brake or clutch must carry and the heat it makes ──
       ML is the load torque on the shaft of the brake or clutch: above zero it resists the motion (friction, climbing,
       lifting), below zero it drives it (going downhill, lowering). */
    function duty(o) {
        var r = { kind: o.kind, KA: o.KA, err: null };
        if (o.kind === 'run') {
            r.w = o.n * RPM; r.nmax = o.n; r.Me = o.Pw * 1000 / r.w; r.Mk = r.Me * o.KA; r.Eh = 0; r.M = r.Me;
            return r;
        }
        var w1 = o.n1 * RPM, w2 = o.n2 * RPM, wmax = Math.max(w1, w2);
        r.w1 = w1; r.w2 = w2; r.nmax = Math.max(o.n1, o.n2);
        r.I = wmax > 0 ? 2 * o.Ek / (wmax * wmax) : 0;
        r.Ekin = r.I * (w1 * w1 - w2 * w2) / 2;
        if (o.kind === 'brake') {
            if (!(o.n1 > o.n2)) { r.err = 'The speed at the start must be above the speed at the end.'; return r; }
            r.t = o.t;
            r.Mb = r.I * (w1 - w2) / o.t - o.ML;
            r.Mk = r.Mb * o.KA; r.M = r.Mb;
            r.EL = -o.ML * (w1 + w2) / 2 * o.t;
            r.Eh = r.Mb * (w1 + w2) / 2 * o.t;
            r.slip0 = w1; r.slip1 = w2; r.Ekend = r.I * w2 * w2 / 2;
            if (!(r.Mb > 0)) { r.err = 'The load alone stops the parts within the time, so no brake torque is needed.'; }
        } else {
            if (!(o.n1 > o.n2)) { r.err = 'The speed of the drive must be above the speed the driven parts start from.'; return r; }
            r.Me = o.Pw * 1000 / w1; r.Mk = r.Me * o.KA; r.Mc = r.Me * o.eta; r.M = r.Mc;
            r.Mu = r.Mc - o.ML;
            if (!(r.Mu > 0)) { r.err = 'The drive torque through the clutch does not overcome the load torque, so the parts do not reach the speed.'; r.t = Infinity; r.Eh = 0; return r; }
            r.t = r.I * (w1 - w2) / r.Mu;
            r.Eh = r.Mc * (w1 - w2) * r.t / 2;
            r.EL = o.ML * (w1 + w2) / 2 * r.t;
            r.Ein = r.Mc * w1 * r.t;
            r.slip0 = w1 - w2; r.slip1 = 0;
        }
        r.P0 = r.M * r.slip0 / 1000; r.Pm = r.Eh / r.t / 1000;
        return r;
    }

    /* ── Disc brake or clutch. shape 0 annular sector pad, 1 circular pad (puck), 2 full annulus. N friction surfaces share
       the torque; the clamping force is the same on each. Ro is the outer radius (for a puck, the radius to its centre),
       H the height of the pad (for a puck, its diameter). ── */
    function disc(o) {
        var r = { N: o.N }, Mp = o.Mk * 1000 / o.N;
        if (o.shape === 1) {
            var e = o.Ro, R = o.H / 2, x = R / e;
            r.ratio = x; r.Ri = e - R; r.Rout = e + R; r.e = e; r.Rp = R;
            r.delta = lin(col(T.CIRC, 0), col(T.CIRC, 1), x); r.kp = lagr(col(T.CIRC, 0), col(T.CIRC, 2), x);
            r.Re = r.delta * e; r.S = PI * R * R * o.cF; r.S2 = 4 * PI * e * R;
            r.Ft = Mp / r.Re; r.Fn = r.Ft / o.f;
            r.pav = r.Fn / r.S; r.pmax = r.pav * r.kp;
            if (x > 0.5) { r.err = 'The pad must be at least its own diameter from the axis (R ÷ e up to 0.5).'; }
        } else {
            var Ro = o.Ro, Ri = o.Ro - o.H, al = o.shape === 2 ? 2 * PI : o.al * D2R;
            r.Ri = Ri; r.Rout = Ro; r.al = al;
            if (!(Ri > 0)) { r.err = 'The pad must be lower than the outside radius.'; return r; }
            r.Re = o.wear ? (Ro + Ri) / 2 : 2 / 3 * (Ro * Ro * Ro - Ri * Ri * Ri) / (Ro * Ro - Ri * Ri);
            r.S = 0.5 * al * (Ro * Ro - Ri * Ri) * o.cF; r.S2 = PI * (Ro * Ro - Ri * Ri);
            r.Ft = Mp / r.Re; r.Fn = r.Ft / o.f;
            r.pmax = (o.wear ? 2 * Mp / (al * o.f * Ri * (Ro * Ro - Ri * Ri)) : 3 * Mp / (al * o.f * (Ro * Ro * Ro - Ri * Ri * Ri))) / o.cF;
            r.pav = r.Fn / r.S;
        }
        r.Mp = Mp / 1000; r.v = o.w * r.Rout / 1000;
        /* pressure across the pad, from the inner to the outer edge */
        r.pAt = function (rad) { return o.wear || o.shape === 1 ? r.pmax * r.Ri / rad : r.pmax; };
        return r;
    }
    /* The disc that takes the heat: outside and inside diameter, thickness (null for the usual proportions); N' discs */
    function discBody(o) {
        var b = {};
        var pOut = o.shape === 1 ? o.Ro + o.H / 2 : o.Ro, pIn = o.shape === 1 ? o.Ro - o.H / 2 : o.Ro - o.H;      /* the edges of the pad */
        b.DoA = Math.max(Math.round(2 * (o.shape === 1 ? o.Ro + 0.6 * o.H : o.Ro + 0.1 * o.H)), Math.ceil(2 * pOut - 1e-9));
        b.Do = fin(o.Do) ? o.Do : b.DoA;
        b.DiA = Math.round(0.4 * b.Do * 10) / 10; if (pIn > 0) { b.DiA = Math.min(b.DiA, Math.floor(20 * pIn + 1e-6) / 10); }
        b.Di = fin(o.Di) ? o.Di : b.DiA;
        b.ThA = Math.max(Math.round(b.Do / 20), 1); b.Th = fin(o.Th) ? o.Th : b.ThA;
        b.Nd = Math.floor((o.N + 1) / 2);
        b.S1 = PI / 4 * (b.Do * b.Do - b.Di * b.Di) * o.N + PI * b.Do * b.Th * b.Nd;
        b.V = b.Nd * PI / 4 * (b.Do * b.Do - b.Di * b.Di) * b.Th;
        b.m = o.rho * b.V * 1e-9; b.wall = b.Th;
        b.deep = o.N > 1 ? b.Th / 2 : b.Th;                             /* the metal behind each face: half the disc with a pad on both sides */
        /* with an odd number of faces one disc has a pad on both sides and another on one side. The discs pass no heat to each other here, so the one with two faces is the
           hottest: its share of the heat E, its mass and its cooling surface. With an even number all discs are alike */
        b.hot = o.N > 1 && o.N % 2 ? { E: 2 / o.N, m: b.m / b.Nd, S1: PI / 2 * (b.Do * b.Do - b.Di * b.Di) + PI * b.Do * b.Th } : null;
        if (!(b.Di < b.Do)) { b.err = 'The bore of the disc must be smaller than its outside diameter.'; }
        else if (!(b.Th > 0) || !(b.m > 0)) { b.err = 'The disc needs a thickness.'; }
        else if (pOut > b.Do / 2 + 1e-6 || pIn < b.Di / 2 - 1e-6) { b.err = 'The disc does not reach over the whole pad. Its outside diameter must be at least twice the outside radius of the pad, and its bore at most twice the inside radius.'; }
        return b;
    }

    /* ── Cone brake or clutch: Do and Di the diameters of the cone face, beta the half angle of the cone; a segment of
       angle al or the full cone; N cones share the torque ── */
    function cone(o) {
        var r = { N: o.N }, Mp = o.Mk * 1000 / o.N, fr = o.full ? 1 : o.al / 360, b = o.be * D2R, Do = o.Do, Di = o.Di;
        if (!(Di > 0 && Di < Do)) { r.err = 'The small diameter of the cone must be above zero and below the large one.'; return r; }
        fr *= fin(o.cF) ? o.cF : 1;                                     /* the share of the face with lining on it: segments, grooves and gaps */
        r.fr = fr; r.w = (Do - Di) / 2 / Math.tan(b); r.L = (Do - Di) / 2 / Math.sin(b);
        r.De = o.wear ? (Do + Di) / 2 : 2 / 3 * (Do * Do * Do - Di * Di * Di) / (Do * Do - Di * Di);
        r.Re = r.De / 2; r.Ri = Di / 2; r.Rout = Do / 2;
        r.S = fr * PI * (Do + Di) / 2 * r.L; r.S2 = PI * (Do + Di) / 2 * r.L;
        r.Ft = Mp / r.Re; r.Fn = r.Ft * Math.sin(b) / o.f;
        r.pmax = (o.wear ? 8 * Mp * Math.sin(b) / (PI * o.f * Di * (Do * Do - Di * Di)) : 12 * Mp * Math.sin(b) / (PI * o.f * (Do * Do * Do - Di * Di * Di))) / fr;
        r.pav = r.Ft / o.f / r.S;
        r.Mp = Mp / 1000; r.v = o.w * Do / 2000;
        r.pAt = function (rad) { return o.wear ? r.pmax * r.Ri / rad : r.pmax; };
        return r;
    }
    /* Release of a cone from rest: it lets go unaided only when tan β is above the static friction. m: the lining, f: the friction in use.
       'free' above the whole range of the static friction, 'may' within it, 'sticks' at or below its nominal value, 'open' without a listed value */
    function release(be, m, f) {
        var q = m && m.f0R ? m.f0R.split('–').filter(function (x) { return x.trim() !== ''; }).map(Number).filter(fin) : [], mid = m && fin(m.f0) ? Math.max(m.f0, f) : f, r = { known: !!(m && fin(m.f0)), mid: mid, lo: Math.min(q.length ? q[0] : mid, mid), hi: Math.max(q.length > 1 ? q[1] : mid, mid) }, t = Math.tan(be * D2R);
        r.state = t <= mid * (1 + 1e-9) ? 'sticks' : t <= r.hi * (1 + 1e-9) ? 'may' : r.known ? 'free' : 'open'; return r;
    }
    function coneBody(o, r) {
        var b = {};
        b.Th1A = Math.round(Math.max(o.Do / 20, 2)); b.Th1 = fin(o.Th1) ? o.Th1 : b.Th1A;
        b.Th2A = Math.round(Math.max(o.Do / 15, 2)); b.Th2 = fin(o.Th2) ? o.Th2 : b.Th2A;
        var L = r.L || 0;
        b.S1 = L * PI * (o.Do + o.Di + 2 * b.Th1) / 2 + PI * Math.pow(o.Di / 2, 2);
        b.V = L * b.Th1 * PI * (o.Do + o.Di) / 2 + PI * Math.pow(o.Di / 2, 2) * b.Th2;
        b.S1 *= o.N; b.V *= o.N; b.m = o.rho * b.V * 1e-9; b.wall = b.deep = b.Th1;
        return b;
    }

    /* ── Drum brake or clutch with long shoes ──
       kind 'int' shoes inside the drum, 'ext' shoes outside it, both pivoted on a pin and pushed by a force across the
       drum (level, toward the drum); 'sym' outside shoes pivoted at the middle of the lining, the pivot placed so the
       friction has no moment about it.
       Positions are polar from the drum centre, the angle from straight down, rising through the right side: pin (a, al1),
       force (Rf, al2), lining from th1 to th2. The shoe on the right is drawn; the other is its mirror image.
       The pressure on a shoe is p = pa sin θ ÷ sin θa, θ from the line through the pin. */
    function shoe(o, s) {
        /* the shoe on the right at pa = 1 MPa; s = +1 drum turning anticlockwise (the angle rising), −1 clockwise */
        var R = o.D / 2, b = o.b, f = o.f, out = o.kind !== 'int' ? 1 : -1;
        var a1 = o.al1 * D2R, a2 = o.al2 * D2R, t1 = o.th1 * D2R, t2 = o.th2 * D2R;
        var Q = [o.a * Math.sin(a1), -o.a * Math.cos(a1)], PF = [o.Rf * Math.sin(a2), -o.Rf * Math.cos(a2)];
        var u1 = t1 - a1, u2 = t2 - a1, ua = u1 <= PI / 2 && u2 >= PI / 2 ? PI / 2 : u2 < PI / 2 ? u2 : u1, sa = Math.sin(ua);
        var n = 400, h = (t2 - t1) / n, Fx = 0, Fy = 0, M = 0;
        for (var k = 0; k <= n; k++) {
            var ph = t1 + k * h, wgt = (k === 0 || k === n ? 1 : k % 2 ? 4 : 2) * h / 3;
            var p = Math.sin(ph - a1) / sa, P = [R * Math.sin(ph), -R * Math.cos(ph)], ux = Math.sin(ph), uy = -Math.cos(ph), tx = Math.cos(ph), ty = Math.sin(ph);
            var dn = out * p * b * R, df = s * f * p * b * R;
            var dx = dn * ux + df * tx, dy = dn * uy + df * ty;
            Fx += wgt * dx; Fy += wgt * dy; M += wgt * ((P[0] - Q[0]) * dy - (P[1] - Q[1]) * dx);
        }
        var ex = out > 0 ? -1 : 1, cr = -(PF[1] - Q[1]) * ex, F = -M / cr;
        return { F: F, Rx: -(F * ex + Fx), Ry: -Fy, T: f * b * R * R * (Math.cos(u1) - Math.cos(u2)) / sa, sa: sa, u1: u1, u2: u2, a1: a1, c: Math.abs(cr) };
    }
    function drum(o) {
        var r = { kind: o.kind, nL: o.nL, nT: o.nT }, R = o.D / 2, Mk = o.Mk * 1000, n = o.nL + o.nT;
        r.S2 = PI * o.D * o.b; r.v = o.w * R / 1000; r.Rout = R;
        if (!(n > 0)) { r.err = 'Enter at least one shoe.'; return r; }
        if (o.nL > 0 && o.nT > 0 && o.nL !== o.nT) { r.err = 'With leading and trailing shoes together, use equal numbers of each.'; return r; }
        if (!(o.th2 > o.th1)) { r.err = 'The lining must end at a larger angle than it starts.'; return r; }
        /* all shoes run on one track of the drum */
        r.arc = n * (o.th2 - o.th1); if (r.arc > 360 + 1e-9) { r.err = 'The ' + n + ' shoes need ' + Math.round(r.arc * 10) / 10 + '° of the drum, and its track has 360°. Use fewer or shorter shoes.'; return r; }
        r.S = PI * o.D * o.b / 360 * (o.th2 - o.th1) * o.cF;
        if (o.kind === 'sym') {
            var th = (o.th2 - o.th1) / 2 * D2R;
            r.th = th; r.aBest = 4 * R * Math.sin(th) / (2 * th + Math.sin(2 * th));
            r.Mp = Mk / n; r.pa = r.Mp / (2 * o.f * o.b * R * R * Math.sin(th));
            r.pmaxL = r.pmaxT = r.pa / o.cF;
            r.Nn = r.Mp / (o.f * r.aBest); r.Rx = r.Nn; r.Ry = o.f * r.Nn; r.Rpin = Math.hypot(r.Rx, r.Ry);
            r.ML = r.MT = r.Mp / 1000; r.pmax = r.pmaxL;
            r.pAt = function (deg) { return r.pmaxL * Math.cos(deg * D2R - (o.th1 * D2R + th)); };
            return r;
        }
        if (o.kind === 'int' ? !(o.a < R && o.Rf < R) : !(o.a > R && o.Rf > R)) {
            r.err = o.kind === 'int' ? 'For shoes inside the drum, the pin and the force must lie inside the drum.' : 'For shoes outside the drum, the pin and the force must lie outside the drum.';
            return r;
        }
        /* the shoes only press: the lining has to lie within half a turn of the pin, and the force beyond the pin so that it closes the shoe */
        if (o.th1 < o.al1 - 1e-9 || o.th2 > o.al1 + 180 + 1e-9) {
            r.err = 'The lining must start beyond the pin. Where it starts at a smaller angle than the pin, the shoe would need a tensile contact force on the drum there.'; return r;
        }
        if (!(o.a * Math.cos(o.al1 * D2R) - o.Rf * Math.cos(o.al2 * D2R) > R * 1e-3)) { r.err = 'The force has no arm about the pin. Move it to a larger angle than the pin.'; return r; }
        var A = shoe(o, 1), B = shoe(o, -1), lead = A.F <= B.F ? A : B, trail = lead === A ? B : A;
        r.sLead = lead === A ? 1 : -1; r.c = lead.c;
        r.lockLead = !(lead.F > 0); r.lockTrail = !(trail.F > 0);
        if (r.lockLead && o.nL > 0) { r.err = 'The leading shoe is self-locking: friction alone applies it. Move the pin, or use a lining of lower friction.'; }
        var k = lead.F / trail.F, T1 = lead.T;
        if (o.nL > 0) { r.paL = Mk / (T1 * (o.nL + o.nT * k)); r.paT = r.paL * k; }
        else { r.paT = Mk / (T1 * o.nT); r.paL = 0; }                  /* no leading shoe fitted */
        r.F = (o.nL > 0 ? r.paL * lead.F : r.paT * trail.F);
        r.pmaxL = r.paL / o.cF; r.pmaxT = r.paT / o.cF;
        r.ML = r.paL * T1 / 1000; r.MT = r.paT * T1 / 1000;
        r.RL = [r.paL * lead.Rx, r.paL * lead.Ry]; r.RT = [r.paT * trail.Rx, r.paT * trail.Ry];
        r.RLm = Math.hypot(r.RL[0], r.RL[1]); r.RTm = Math.hypot(r.RT[0], r.RT[1]);
        r.pmax = o.nL > 0 ? r.pmaxL : r.pmaxT; r.sa = lead.sa; r.u1 = lead.u1; r.u2 = lead.u2;
        r.lead1 = lead; r.trail1 = trail;
        var a1 = o.al1 * D2R;
        r.pAt = function (deg, which) { return (which === 'T' ? r.pmaxT : r.pmaxL) * Math.sin(deg * D2R - a1) / lead.sa; };
        return r;
    }
    function drumBody(o) {
        var b = {}, R = o.D / 2;
        b.Th1A = Math.round(Math.max(o.D / 30, 2)); b.Th1 = fin(o.Th1) ? o.Th1 : b.Th1A;
        b.Th2A = Math.round(Math.max(o.D / 25, 2)); b.Th2 = fin(o.Th2) ? o.Th2 : b.Th2A;
        if (o.kind === 'int') {
            b.S1 = 2 * PI * Math.pow(R + b.Th1, 2) + (PI * o.D + PI * (o.D + 2 * b.Th1)) * (o.b + b.Th2);
            b.V = PI * Math.pow(R + b.Th1, 2) * b.Th2 + PI * (Math.pow(R + b.Th1, 2) - R * R) * o.b;
        } else {
            b.S1 = 2 * PI * R * R + (PI * o.D + PI * (o.D - 2 * b.Th1)) * (o.b + b.Th2);
            b.V = PI * R * R * b.Th2 + PI * (R * R - Math.pow(R - b.Th1, 2)) * o.b;
        }
        b.m = o.rho * b.V * 1e-9; b.wall = b.deep = b.Th1;
        if (o.kind !== 'int' && !(b.Th1 < R)) { b.err = 'The wall of the drum must be thinner than the radius of the drum.'; }
        return b;
    }

    /* ── Band brake: wrap angle al, band width b; N bands share the torque. The lever lies below the drum, pivoted at 0 and
       pushed at L; the band end from the left side of the drum meets it at xL, the end from the right side at xR (mm from
       the pivot, above zero on the side of the force): simple xL = 0, xR = a; differential xL = −a, xR = b; additive
       xL = a, xR = b. Turning clockwise as drawn, the drum drags the band over
       the top to the right, so the left-hand end holds it back and pulls tight (P1), and the right-hand end goes slack (P2). ── */
    function ends(o) { return o.design === 'diff' ? [-o.la, o.lb] : o.design === 'add' ? [o.la, o.lb] : [0, o.la]; }
    function band(o) {
        var r = { N: o.N }, al = o.al * D2R, E = Math.exp(o.f * al);
        r.E = E; r.Ft = o.Mk * 1000 / (o.D / 2) / o.N;
        r.P1 = r.Ft * E / (E - 1); r.P2 = r.Ft / (E - 1);
        r.pmax = 2 * r.P1 / (o.b * o.D); r.pmin = 2 * r.P2 / (o.b * o.D);
        var x = ends(o), TR = o.cw ? r.P2 : r.P1, TL = o.cw ? r.P1 : r.P2;
        r.xL = x[0]; r.xR = x[1]; r.F = (TR * x[1] + TL * x[0]) / o.L;
        r.S = al * o.D / 2 * o.b; r.S2 = PI * o.D * o.b; r.v = o.w * o.D / 2000; r.Rout = o.D / 2;
        r.Mp = o.Mk / o.N; r.locks = !(r.F > 0);
        if (!(Math.abs(x[0]) + Math.abs(x[1]) > 0)) { r.err = 'A band end must meet the lever away from its pivot.'; }
        r.pAt = function (deg) { return r.pmin * Math.exp(o.f * deg * D2R); };
        return r;
    }
    function bandBody(o) {
        var b = {}, R = o.D / 2;
        b.Th1A = Math.round(Math.max(o.D / 25, 2)); b.Th1 = fin(o.Th1) ? o.Th1 : b.Th1A;
        b.Th2A = Math.round(Math.max(o.D / 20, 2)); b.Th2 = fin(o.Th2) ? o.Th2 : b.Th2A;
        b.S1 = 2 * PI * R * R + (PI * o.D + PI * (o.D - 2 * b.Th1)) * (o.b + b.Th2);
        b.V = PI * R * R * b.Th2 + PI * (R * R - Math.pow(R - b.Th1, 2)) * o.b;
        b.S1 *= o.N; b.V *= o.N; b.m = o.rho * b.V * 1e-9; b.wall = b.deep = b.Th1;
        if (!(b.Th1 < R)) { b.err = 'The rim of the drum must be thinner than the radius of the drum.'; }
        return b;
    }

    /* ── Heating ──
       One application: all the heat goes into the metal part. The whole part warms by Eh ÷ (c m); its rubbing face warms
       more, by the heat flowing into the metal behind it through the swept area under a heat flux that falls in a straight
       line from q1 to q2 over the time (the exact solution for a wall of that depth with no heat leaving it on the way).
       Repeated applications: each adds Eh ÷ (c m), and between them the part cools by Newton's law with the heat transfer
       coefficient α = αR + αC fv, radiation and convection at the temperature rise, the convection raised by the air speed. */
    function alphaAt(dT, fv) { return lin(col(T.ALPHA, 0), col(T.ALPHA, 2), dT) + lin(col(T.ALPHA, 0), col(T.ALPHA, 1), dT) * fv; }
    function ventFactor(v) { return lin(col(T.VENT, 0), col(T.VENT, 1), v); }
    function flash(q1, q2, t, rho, c, lam, deep) {
        /* surface temperature rise of a wall of depth deep (m), heated on its face, no heat through its back; q in W/m², t in s.
           U is the rise for a steady flux of 1 W/m² and V its integral over the time: the thick body until the heat nears the back
           (Fo up to 0.1), then the series for the wall. The falling flux follows by adding up its steps: θ = q1 U − (q1 − q2) V ÷ t */
        var k = 2 / Math.sqrt(PI * rho * c * lam), a = lam / (rho * c);
        function UV(x) {
            var Fo = a * x / (deep * deep), s2 = 0, s4 = 0, n, e;
            if (!(Fo > 0.1)) { return [k * Math.sqrt(x), k * 2 / 3 * Math.pow(x, 1.5)]; }
            for (n = 1; n <= 12; n++) { e = Math.exp(-n * n * PI * PI * Fo); s2 += e / (n * n); s4 += e / (n * n * n * n); }
            return [deep / lam * (Fo + 1 / 3 - 2 / (PI * PI) * s2), deep * deep * deep / (lam * a) * (Fo * Fo / 2 + Fo / 3 - 1 / 45 + 2 / Math.pow(PI, 4) * s4)];
        }
        function at(x) { var w = UV(x); return q1 * w[0] - (q1 - q2) * w[1] / t; }
        /* the hottest moment: the highest of 200 steps, then narrowed in on */
        var i, best = 200, top = at(t), v, lo, hi, m1, m2;
        for (i = 1; i < 200; i++) { v = at(t * i / 200); if (v > top) { top = v; best = i; } }
        lo = t * (best - 1) / 200; hi = Math.min(t, t * (best + 1) / 200);
        for (i = 0; i < 60; i++) { m1 = lo + (hi - lo) / 3; m2 = hi - (hi - lo) / 3; if (at(m1) < at(m2)) { lo = m1; } else { hi = m2; } }
        v = (lo + hi) / 2; if (at(t) >= at(v)) { v = t; }
        return { at: at, tPeak: v, dT: at(v) };
    }
    function heat(o) {
        /* o: Eh (J), t (s), M (N·m), slip0, slip1 (rad/s), S2t swept area of all the rubbing faces of the part (mm²), St lining
           area of all the pads or shoes (mm²), m (kg), S1 cooling surface (mm²), rho, c, lam, wall (mm), deep the metal behind each face (mm), TA, vA (m/s), t1 pause (s) */
        var h = {}, hot = o.hot || { E: 1, m: o.m, S1: o.S1 };          /* hot: the part of the metal that gets the hottest, with its share of the heat */
        h.Ehot = o.Eh * hot.E; h.dT1 = h.Ehot / (o.c * hot.m);
        h.q1 = o.M * o.slip0 / (o.S2t * 1e-6); h.q2 = o.M * o.slip1 / (o.S2t * 1e-6);
        h.qm = o.Eh / (o.t * o.S2t);
        h.deep = (o.deep || o.wall) / 1000;
        var fl = flash(h.q1, h.q2, o.t, o.rho, o.c, o.lam, h.deep);
        h.dT2 = Math.max(fl.dT, h.dT1); h.tPeak = fl.tPeak; h.flashAt = fl.at;
        h.qAE = o.Eh / o.St;
        h.qA0 = o.M * o.slip0 / o.St;
        h.tb = Math.pow(o.wall / 1000, 2) / (5 * o.lam / (o.rho * o.c));
        h.fv = ventFactor(o.vA);
        function beta(dT) { return alphaAt(dT, h.fv) * hot.S1 * 1e-6 / (hot.m * o.c); }
        /* steady peak: T − TA = ΔT1 ÷ (1 − e^(−β t1)) with β at the peak; the right side falls as T rises, so bisect */
        var lo = h.dT1, hi = h.dT1 / (1 - Math.exp(-beta(h.dT1) * o.t1));
        if (!fin(hi) || hi < lo) { hi = lo * 1e3; }
        for (var i = 0; i < 200; i++) {
            var mid = (lo + hi) / 2, g = h.dT1 / (1 - Math.exp(-beta(mid) * o.t1)) - mid;
            if (g > 0) { lo = mid; } else { hi = mid; }
        }
        h.rise = (lo + hi) / 2; h.Tmax = o.TA + h.rise; h.Tmin = h.Tmax - h.dT1;
        h.alpha = alphaAt(h.rise, h.fv); h.beta = beta(h.rise);
        h.Tsurf = h.Tmin + h.dT2;
        /* the cycles one by one, from the air temperature, until the peak settles to within 0.2 % of the rise. Up to 100 cycles the curve shows each cooling, beyond them the peaks alone */
        var T0 = o.TA, time = 0, pts = [[0, o.TA]], peaks = [], tops = [[0, o.TA]], LIM = 50000, step = 1; h.settled = false;
        for (var c = 0; c < LIM; c++) {
            var Tp = T0 + h.dT1; time += o.t; if (c < 100) { pts.push([time, Tp]); } peaks.push(Tp); if (c % step === 0) { tops.push([time, Tp]); if (tops.length > 600) { tops = tops.filter(function (q, i) { return i % 2 === 0; }); step *= 2; } }
            var bb = beta(Tp - o.TA);
            if (c < 100) { for (var j = 1; j <= 12; j++) { pts.push([time + o.t1 * j / 12, o.TA + (Tp - o.TA) * Math.exp(-bb * o.t1 * j / 12)]); } }
            time += o.t1; T0 = o.TA + (Tp - o.TA) * Math.exp(-bb * o.t1);
            if (Math.abs(Tp - h.Tmax) < 0.002 * h.rise && c >= 2) { h.settled = true; break; }
        }
        h.long = peaks.length > 100; if (h.long) { tops.push([time - o.t1, peaks[peaks.length - 1]]); } h.cycles = h.long ? tops : pts; h.peaks = peaks;
        return h;
    }

    /* ── Kinetic energy of the driven parts and load torque ── */
    function rotPart(k, D, d, b, rho, n) {
        var m = k * PI * rho * b * (D * D - d * d) / 4 * 1e-9, I = k * PI * rho * b * (Math.pow(D, 4) - Math.pow(d, 4)) / 32 * 1e-15, w = n * RPM;
        return { m: m, I: I, Ek: I * w * w / 2, rg: m > 0 ? Math.sqrt(I / m) * 1000 : 0 };
    }
    function inertPart(k, I, n) { var w = n * RPM; return { I: k * I, Ek: k * I * w * w / 2 }; }
    function linePart(k, m, v) { return { m: k * m, Ek: k * m * v * v / 2 }; }
    function slope(o) {
        /* a mass on a slope (angle above zero climbing) against rolling or sliding resistance c, turned by a wheel or drum
           of diameter D at nw, the brake shaft at ne */
        var a = o.ang * D2R, r = {};
        r.Fg = o.m * G; r.Fu = r.Fg * Math.sin(a); r.Fn = r.Fg * Math.cos(a); r.Fr = o.c * Math.abs(r.Fn);
        r.Mw = (r.Fu + r.Fr) * o.D / 2000; r.i = o.ne / o.nw; r.ML = r.Mw / r.i; r.v = o.nw * RPM * o.D / 2000;
        return r;
    }

    /* ── First shaft size from the torque: an allowed shear stress that falls with the service factor, for a shaft in
       torsion only (dB) and with room for bending (dA) ── */
    function shaft(Mk, Rm, KA) {
        var tau = Math.pow(Rm, 0.8) / (5 * Math.pow(Math.max(Math.pow(KA, 0.6), 1.25), 1.7));
        return { tau: tau, dB: Math.cbrt(16 * Math.abs(Mk) * 1000 / (PI * tau)), dA: Math.cbrt(16 * 1.8 * Math.abs(Mk) * 1000 / (PI * tau)) };
    }

    /* ── Find x where fn(x) = target, fn steadily falling or rising, starting from x0 and staying within xmin to xmax ── */
    function solveFor(fn, x0, target, xmin, xmax) {
        function g(x) { var v = fn(x); return fin(v) ? v - target : NaN; }
        var ga = g(x0); if (!fin(ga)) { return null; } if (ga === 0) { return x0; }
        var g1 = g(x0 * 1.001); if (!fin(g1) || g1 === ga) { return null; }
        var up = (ga < 0) === (g1 > ga), a = x0, b = x0, gb = ga;
        for (var i = 0; i < 80; i++) {
            b = up ? a * 1.5 : a / 1.5;
            if (b > xmax) { b = xmax; } if (b < xmin) { b = xmin; }
            gb = g(b); if (!fin(gb)) { return null; }
            if (gb * ga <= 0 || b === xmax || b === xmin) { break; }
            a = b; ga = gb;
        }
        if (gb * ga > 0) { return null; }
        var lo = a, hi = b, glo = ga;
        for (var k = 0; k < 100; k++) { var m = (lo + hi) / 2, gm = g(m); if (gm * glo > 0) { lo = m; glo = gm; } else { hi = m; } }
        return (lo + hi) / 2;
    }

    window.BRAKES = { T: T, MATS: MATS, DISCS: DISCS, G: G, RPM: RPM, lin: lin, lagr: lagr, kaFor: kaFor, duty: duty,
        disc: disc, discBody: discBody, cone: cone, release: release, coneBody: coneBody, shoe: shoe, drum: drum, drumBody: drumBody, band: band, bandBody: bandBody,
        alphaAt: alphaAt, ventFactor: ventFactor, flash: flash, heat: heat, rotPart: rotPart, inertPart: inertPart, linePart: linePart, slope: slope,
        shaft: shaft, solveFor: solveFor };
})();

/* ── Drawings ── drawings for the brake and clutch pages: a disc brake in front view and in section, a cone in
   section, a drum with its shoes and a band brake with its lever, in front view. The charts use chart-draw.js.
   Shared code: calc-core.js. Angles of the drum and band follow the engine: from straight down, rising through the right. */
(function () {
    'use strict';
    var C = window.CORE, PI = Math.PI, D2R = PI / 180;
    function f(v) { v = +v; return isFinite(v) ? +v.toFixed(1) : 0; }   /* a value off the page (from inputs that make no sense) draws at nought, never as NaN */
    function esc(s) { return C.esc(String(s).replace(/-?NaN|-?Infinity/g, '–')); }   /* a label from inputs that make no sense reads as a dash */
    function Pen() { this.s = ''; }
    Pen.prototype.line = function (x1, y1, x2, y2, cls) { this.s += '<line x1="' + f(x1) + '" y1="' + f(y1) + '" x2="' + f(x2) + '" y2="' + f(y2) + '" class="' + cls + '"/>'; };
    Pen.prototype.poly = function (pts, cls, open) { this.s += '<' + (open ? 'polyline' : 'polygon') + ' points="' + pts.map(function (p) { return f(p[0]) + ',' + f(p[1]); }).join(' ') + '" class="' + cls + '"/>'; };
    Pen.prototype.path = function (d, cls, tip) { this.s += '<path d="' + d + '" class="' + cls + '"' + (tip ? ' data-tip="' + esc(tip) + '"' : '') + '/>'; };
    Pen.prototype.circle = function (x, y, r, cls, tip) { this.s += '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(Math.max(0, r)) + '" class="' + cls + '"' + (tip ? ' data-tip="' + esc(tip) + '"' : '') + '/>'; };
    Pen.prototype.text = function (x, y, t, cls, anchor) { this.s += '<text x="' + f(x) + '" y="' + f(y) + '" class="' + cls + '"' + (anchor ? ' text-anchor="' + anchor + '"' : '') + '>' + esc(t) + '</text>'; };
    Pen.prototype.head = function (x, y, ang, cls, s) { if (cls === 'bs-dimhead') { window.CORE.slash(this, x, y, ang); return; } s = s || 6; var a1 = ang + 2.7, a2 = ang - 2.7; this.poly([[x, y], [x + s * Math.cos(a1), y + s * Math.sin(a1)], [x + s * Math.cos(a2), y + s * Math.sin(a2)]], cls); };
    Pen.prototype.hdim = function (x1, x2, y, t, below) { t = window.CORE.mm(t);
        this.line(x1, y, x2, y, 'wd-dim'); this.head(x1, y, PI, 'bs-dimhead'); this.head(x2, y, 0, 'bs-dimhead');
        this.text((x1 + x2) / 2, below ? y + 16 : y - 6, t, 'wd-dtxt cd-bg', 'middle');
    };
    Pen.prototype.vdim = function (x, y1, y2, t, side, ty) { t = window.CORE.mm(t);
        this.line(x, y1, x, y2, 'wd-dim'); this.head(x, y1, -PI / 2, 'bs-dimhead'); this.head(x, y2, PI / 2, 'bs-dimhead');
        this.text(side === 'l' ? x - 5 : x + 5, ty === undefined ? (y1 + y2) / 2 + 4 : ty, t, 'wd-dtxt cd-bg', side === 'l' ? 'end' : 'start');
    };
    /* a vertical size with its figure turned to read up, just left of the line, so sizes side by side each keep their own
       figure between the lines */
    Pen.prototype.vdimUp = function (x, y1, y2, t, xFrom, yMid) { t = window.CORE.mm(t);
        if (xFrom !== undefined) { this.line(xFrom - 2, y2, x - 4, y2, 'wd-ext'); }
        this.line(x, y1, x, y2, 'wd-dim'); this.head(x, y1, y1 < y2 ? -PI / 2 : PI / 2, 'bs-dimhead'); this.head(x, y2, y1 < y2 ? PI / 2 : -PI / 2, 'bs-dimhead');
        var ym = yMid === undefined ? (y1 + y2) / 2 : yMid, w = t.length * 6.2;
        if (yMid === undefined && w + 8 > Math.abs(y2 - y1)) { ym = Math.max(y1, y2) + 4 + w / 2; }   /* longer than its line: beyond its lower end */
        this.s += '<text transform="translate(' + f(x - 4) + ' ' + f(ym) + ') rotate(-90)" text-anchor="middle" class="wd-dtxt">' + esc(t) + '</text>';
    };
    /* an arrow along a straight line from (x1, y1) to the head at (x2, y2) */
    Pen.prototype.arrow = function (x1, y1, x2, y2, cls, hs) {
        var a = Math.atan2(y2 - y1, x2 - x1); hs = hs || 8;
        this.line(x1, y1, x2 - Math.cos(a) * hs * 0.8, y2 - Math.sin(a) * hs * 0.8, cls || 'wd-load'); this.head(x2, y2, a, 'wd-loadhead', hs);
    };
    function svg(W, H, P, label) { return '<svg viewBox="0 0 ' + f(W) + ' ' + f(H) + '" width="' + f(W) + '" height="' + f(H) + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + esc(label) + '">' + P.s + '</svg>'; }

    /* screen angles: x = cx + r cos a, y = cy + r sin a */
    function pt(cx, cy, r, a) { return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; }
    function arc(cx, cy, r, a0, a1) {
        var p0 = pt(cx, cy, r, a0), p1 = pt(cx, cy, r, a1), big = Math.abs(a1 - a0) > PI ? 1 : 0, sw = a1 > a0 ? 1 : 0;
        return 'M' + f(p0[0]) + ' ' + f(p0[1]) + 'A' + f(r) + ' ' + f(r) + ' 0 ' + big + ' ' + sw + ' ' + f(p1[0]) + ' ' + f(p1[1]);
    }
    function band(cx, cy, r0, r1, a0, a1) {
        /* a ring sector between radii r0 < r1 and screen angles a0 < a1 */
        if (a1 - a0 >= 2 * PI - 1e-9) {
            return 'M' + f(cx + r1) + ' ' + f(cy) + 'A' + f(r1) + ' ' + f(r1) + ' 0 1 1 ' + f(cx - r1) + ' ' + f(cy) + 'A' + f(r1) + ' ' + f(r1) + ' 0 1 1 ' + f(cx + r1) + ' ' + f(cy) + 'Z'
                + 'M' + f(cx + r0) + ' ' + f(cy) + 'A' + f(r0) + ' ' + f(r0) + ' 0 1 0 ' + f(cx - r0) + ' ' + f(cy) + 'A' + f(r0) + ' ' + f(r0) + ' 0 1 0 ' + f(cx + r0) + ' ' + f(cy) + 'Z';
        }
        var q0 = pt(cx, cy, r1, a0), q1 = pt(cx, cy, r1, a1), q2 = pt(cx, cy, r0, a1), q3 = pt(cx, cy, r0, a0), big = a1 - a0 > PI ? 1 : 0;
        return 'M' + f(q0[0]) + ' ' + f(q0[1]) + 'A' + f(r1) + ' ' + f(r1) + ' 0 ' + big + ' 1 ' + f(q1[0]) + ' ' + f(q1[1]) + 'L' + f(q2[0]) + ' ' + f(q2[1])
            + 'A' + f(r0) + ' ' + f(r0) + ' 0 ' + big + ' 0 ' + f(q3[0]) + ' ' + f(q3[1]) + 'Z';
    }
    /* a turning arrow on radius r from screen angle a0 over span (+ clockwise on screen) */
    function turn(P, cx, cy, r, a0, span) {
        var a1 = a0 + span;
        P.path(span > 0 ? arc(cx, cy, r, a0, a1) : arc(cx, cy, r, a1, a0), 'wd-loadarc');
        var e = pt(cx, cy, r, a1), tang = a1 + (span > 0 ? PI / 2 : -PI / 2);
        P.head(e[0], e[1], tang, 'wd-loadhead', 8);
    }
    function centre(P, cx, cy, r) { P.line(cx - r, cy, cx + r, cy, 'cd-centre'); P.line(cx, cy - r, cx, cy + r, 'cd-centre'); }
    /* engine angle (from straight down, rising through the right) to a screen angle */
    function scr(deg) { return PI / 2 - deg * D2R; }

    /* ── Disc brake: the disc and pad in front view, and the stack in section through the axis ──
       o: W, H, shape (0 sector, 1 puck, 2 annulus), Ro, Ri, al (rad), e, Rp, N, Nd, Do, Di, Th, t {Ro, Ri, al, e, D, Do, Fn} */
    function disc(o) {
        var W = Math.max(300, Math.round(o.W || 520)), H = o.H || 290, P = new Pen();
        var wF = W * 0.6, cx = wF / 2 + 4, cy = H / 2 + 8, Rd = Math.max(o.Do / 2, o.shape === 1 ? o.e + o.Rp : o.Ro);
        var sc = Math.min((wF - 70) / 2, (H - 56) / 2) / Rd, X = function (r) { return r * sc; };
        /* the disc */
        P.path(band(cx, cy, X(o.Di / 2), X(o.Do / 2), 0, 2 * PI), 'bc-rotor');
        var swept = o.shape === 1 ? [o.e - o.Rp, o.e + o.Rp] : [o.Ri, o.Ro];
        P.circle(cx, cy, X(swept[0]), 'bc-swept'); P.circle(cx, cy, X(swept[1]), 'bc-swept');
        centre(P, cx, cy, X(Rd) + 10);
        /* the pad, at the top */
        var up = -PI / 2;
        if (o.shape === 1) {
            P.circle(cx, cy - X(o.e), X(o.Rp), 'bc-lining', 'Circular pad');
        } else {
            var a0 = o.shape === 2 ? 0 : up - o.al / 2, a1 = o.shape === 2 ? 2 * PI : up + o.al / 2;
            P.path(band(cx, cy, X(o.Ri), X(o.Ro), a0, a1), 'bc-lining', o.shape === 2 ? 'Full ring of lining' : 'Sector pad');
            if (o.shape === 0) {
                var ra = X(o.Ro) + 12;
                P.path(arc(cx, cy, ra, up - o.al / 2, up + o.al / 2), 'wd-dimarc');
                var e0 = pt(cx, cy, ra, up - o.al / 2), e1 = pt(cx, cy, ra, up + o.al / 2);
                P.head(e0[0], e0[1], up - o.al / 2 - PI / 2, 'bs-dimhead'); P.head(e1[0], e1[1], up + o.al / 2 + PI / 2, 'bs-dimhead');
                P.text(cx, cy - ra - 5, o.t.al, 'wd-dtxt cd-bg', 'middle');
            }
        }
        if (o.t.Di) { P.hdim(cx - X(o.Di / 2), cx + X(o.Di / 2), cy + X(o.Di / 2) * 0.4, o.t.Di); }   /* the bore, across the hole */
        turn(P, cx, cy, X(o.Do / 2) + 9, PI * 0.12, PI * 0.36);
        /* the section through the axis: discs, pads on the rubbing faces, the clamping force */
        var x0 = wF + 8, x1 = W - 8, xm = (x0 + x1) / 2, thk = Math.max(5, X(o.Th)), tl = Math.max(3, Math.min(thk * 0.55, 8)), gap = tl * 2 + 3;
        var faces = [], n = 0, total = o.Nd * thk + (o.Nd - 1) * gap, xs = xm - total / 2, Y = function (r) { return cy - X(r); }, Yb = function (r) { return cy + X(r); };
        var rs = o.Di / 2 * 0.92, xsh0 = Math.max(x0, xs - 26), xsh1 = Math.min(x1 - 34, xs + total + 26);
        P.poly([[xsh0, Y(rs)], [xsh1, Y(rs)], [xsh1, Yb(rs)], [xsh0, Yb(rs)]], 'bc-hub');
        P.line(x0, cy, x1, cy, 'wd-axis');
        for (var k = 0; k < o.Nd; k++) {
            var xa = xs + k * (thk + gap);
            P.poly([[xa, Y(o.Do / 2)], [xa + thk, Y(o.Do / 2)], [xa + thk, Y(o.Di / 2)], [xa, Y(o.Di / 2)]], 'bc-rotor');
            P.poly([[xa, Yb(o.Do / 2)], [xa + thk, Yb(o.Do / 2)], [xa + thk, Yb(o.Di / 2)], [xa, Yb(o.Di / 2)]], 'bc-rotor');
            faces.push([xa, -1], [xa + thk, 1]);
        }
        var rIn = o.shape === 1 ? o.e - o.Rp : o.Ri, rOut = o.shape === 1 ? o.e + o.Rp : o.Ro;
        faces.slice(0, o.N).forEach(function (fc, i) {
            var xa = fc[1] < 0 ? fc[0] - tl : fc[0], both = o.shape === 2;
            P.poly([[xa, Y(rOut)], [xa + tl, Y(rOut)], [xa + tl, Y(rIn)], [xa, Y(rIn)]], 'bc-lining');
            if (both) { P.poly([[xa, Yb(rOut)], [xa + tl, Yb(rOut)], [xa + tl, Yb(rIn)], [xa, Yb(rIn)]], 'bc-lining'); }
            n = i;
        });
        /* plates between two pads that face each other */
        for (var j = 1; j < o.Nd && 2 * j <= o.N - 1; j++) {
            var xp = xs + j * (thk + gap) - gap / 2 - 1.5;
            P.poly([[xp, Y(rOut + 4)], [xp + 3, Y(rOut + 4)], [xp + 3, Y(rIn - 4)], [xp, Y(rIn - 4)]], 'bc-plate');
        }
        var yF = Y((rIn + rOut) / 2), first = faces[0][0] - (o.N > 1 ? tl : 0), last = faces[Math.min(o.N, faces.length) - 1];
        var lastX = last[1] > 0 ? last[0] + tl : last[0];
        P.arrow(first - 30, yF, first - 2, yF); P.arrow(lastX + 30, yF, lastX + 2, yF);
        P.text((first + lastX) / 2, Y(o.Do / 2) - 8, o.t.Fn, 'wd-ltxt cd-bg', 'middle');
        P.vdimUp(x1 - 6, Y(o.Do / 2), Yb(o.Do / 2), o.t.Do, undefined, cy + X(o.Do / 4) + 4);
        /* the pad's radii from the axis, left of the stack, the smaller nearer (a round pad: its size, then its centre) */
        var xl = Math.min(first, xsh0) - 14, padL = first;
        if (o.shape === 1) {
            P.line(padL - 4, Y(o.e), padL + tl + 4, Y(o.e), 'wd-axis');
            P.vdimUp(xl, Y(o.e - o.Rp), Y(o.e + o.Rp), o.t.D, padL); P.line(padL - 2, Y(o.e - o.Rp), xl - 4, Y(o.e - o.Rp), 'wd-ext');
            P.vdimUp(xl - 18, cy, Y(o.e), o.t.e, padL - 4);
        } else {
            P.vdimUp(xl, cy, Y(o.Ri), o.t.Ri, padL);
            P.vdimUp(xl - 18, cy, Y(o.Ro), o.t.Ro, padL);
        }
        return svg(W, H, P, 'The disc and its pad, in front view and in section');
    }

    /* ── Cone in section through the axis. o: W, H, Do, Di, w, be (deg), Th1, Th2, t {Do, Di, w, be, Fn} ── */
    function cone(o) {
        var W = Math.max(300, Math.round(o.W || 520)), H = o.H || 290, P = new Pen();
        var rTop = o.Do / 2 + o.Th1 * 1.6, back = o.Th2 + o.Do * 0.18, len = back + o.w * 1.25 + o.Do * 0.3;
        var sc = Math.min((W - 90 - 110) / len, (H - 40) / (2 * rTop)), cy = H / 2 + 6, xC = 90 + back * sc, X = function (x) { return xC + x * sc; };
        var Y = function (r) { return cy - r * sc; }, Yb = function (r) { return cy + r * sc; }, tl = Math.max(2.5 / sc, o.Th1 * 0.35);
        var rHubA = Math.max(o.Di * 0.22, 6 / sc), rHubB = Math.max(o.Di * 0.28, 6 / sc);
        P.line(14, cy, W - 10, cy, 'wd-axis');
        [Y, Yb].forEach(function (YY) {
            /* the cup, on the left */
            P.poly([[X(-o.Th2 - o.Do * 0.18), YY(rHubA)], [X(-o.Th2), YY(rHubA)], [X(-o.Th2), YY(o.Di / 2 + o.Th1)], [X(o.w), YY(o.Do / 2 + o.Th1)], [X(o.w), YY(o.Do / 2)], [X(0), YY(o.Di / 2)], [X(0), YY(rHubA)],
                [X(-o.Th2 - o.Do * 0.18), YY(rHubA)]], 'bc-rotor');
            /* the lining on the cone */
            P.poly([[X(0), YY(o.Di / 2)], [X(o.w), YY(o.Do / 2)], [X(o.w), YY(o.Do / 2 - tl)], [X(0), YY(o.Di / 2 - tl)]], 'bc-lining');
            /* the cone, on the right */
            var xe = o.w + o.w * 0.25;
            P.poly([[X(0), YY(o.Di / 2 - tl)], [X(o.w), YY(o.Do / 2 - tl)], [X(xe), YY(o.Do / 2 - tl)], [X(xe), YY(rHubB)], [X(xe + o.Do * 0.3), YY(rHubB)], [X(xe + o.Do * 0.3), YY(0)], [X(0), YY(0)]], 'bc-shoe');
        });
        P.line(14, cy, W - 10, cy, 'wd-axis');
        /* the axial force on the cone */
        var xF = X(o.w * 1.25 + o.Do * 0.3) + 4;
        P.arrow(xF + 32, cy - 12, xF + 2, cy - 12); P.text(xF + 36, cy - 8, o.t.Fn, 'wd-ltxt cd-bg', 'start');
        /* sizes */
        P.vdim(X(-back) - 10, Y(o.Di / 2), Yb(o.Di / 2), o.t.Di, 'l', cy + o.Di / 4 * sc + 4);
        var xDo = X(o.w * 1.25 + o.Do * 0.3) + 14;              /* beyond the hub, clear of the cup */
        [Y(o.Do / 2), Yb(o.Do / 2)].forEach(function (y) { P.line(X(o.w) + 2, y, xDo + 4, y, 'wd-ext'); });
        P.vdim(xDo, Y(o.Do / 2), Yb(o.Do / 2), o.t.Do, 'r', cy + o.Do / 4 * sc + 4);
        var yw = Y(o.Do / 2 + o.Th1) - 12;
        P.line(X(0), Y(o.Di / 2 + o.Th1) - 3, X(0), yw - 5, 'wd-dim'); P.line(X(o.w), Y(o.Do / 2 + o.Th1) - 3, X(o.w), yw - 5, 'wd-dim');
        P.hdim(X(0), X(o.w), yw, o.t.w);
        /* the half angle of the cone, at the small end */
        var r = Math.min(o.w * sc * 0.6, 40), b = o.be * D2R, p0 = [X(0), Y(o.Di / 2)];
        P.line(p0[0], p0[1], p0[0] + r * 1.2, p0[1], 'ps-ref');
        P.path('M' + f(p0[0] + r) + ' ' + f(p0[1]) + 'A' + f(r) + ' ' + f(r) + ' 0 0 0 ' + f(p0[0] + r * Math.cos(b)) + ' ' + f(p0[1] - r * Math.sin(b)), 'wd-dimarc');
        P.text(p0[0] + r + 4, p0[1] - r * Math.sin(b / 2) + 4, o.t.be, 'wd-dtxt cd-bg', 'start');
        return svg(W, H, P, 'The cone and its cup, in section');
    }

    /* ── Drum with long shoes, in front view. o: W, H, kind ('int', 'ext', 'sym'), D, Th1, a, al1, Rf, al2, th1, th2, nL, nT,
       aBest, t {D, F, lead, trail, a} ── */
    function drum(o) {
        var W = Math.max(300, Math.round(o.W || 520)), H = o.H || 300, P = new Pen(), R = o.D / 2, ext = o.kind !== 'int';
        var reach = Math.max(R + o.Th1, ext ? Math.max(o.a, o.Rf, R * 1.18) : R + o.Th1, o.kind === 'sym' ? R * 1.25 : 0) * 1.08;
        var sc = Math.min((W - 60) / 2, (H - 36) / 2) / reach, cx = W / 2, cy = H / 2, X = function (r) { return r * sc; };
        /* room on the right for the name of the shoe, then the diameter with its figure */
        function offD() { return !ext ? X(R + o.Th1) + 22 : ext ? Math.max(X(reach) + 4, o.kind === 'sym' ? 0 : X(R) + Math.max(3, X(R) * 0.05) + Math.max(4, X(R) * 0.08) + 20 + o.t.lead.length * 6.6) : 0; }
        while (offD() + 6 > W / 2 && sc > 1e-6 && X(R) > 40) { sc *= 0.97; }
        /* the drum */
        if (ext) { P.path(band(cx, cy, X(R - o.Th1), X(R), 0, 2 * PI), 'bc-rotor'); P.circle(cx, cy, X(R - o.Th1), 'bc-hub'); }
        else { P.path(band(cx, cy, X(R), X(R + o.Th1), 0, 2 * PI), 'bc-rotor'); }
        centre(P, cx, cy, X(reach) * 0.96);
        var tl = Math.max(3, X(R) * 0.05), ts = Math.max(4, X(R) * 0.08);
        var shoes = [];
        if (o.kind === 'sym') { shoes = [[1, 'lead'], [-1, 'lead']]; }
        else { if (o.nL > 0) { shoes.push([1, 'lead']); } if (o.nT > 0) { shoes.push([-1, 'trail']); } }
        shoes.forEach(function (sh) {
            var m = sh[0], s0 = scr(o.th1), s1 = scr(o.th2), a0 = Math.min(s0, s1), a1 = Math.max(s0, s1);
            if (m < 0) { var b0 = PI - a1, b1 = PI - a0; a0 = b0; a1 = b1; }
            var rl0 = ext ? X(R) : X(R) - tl, rl1 = ext ? X(R) + tl : X(R), rs0 = ext ? rl1 : rl0 - ts, rs1 = ext ? rl1 + ts : rl0;
            P.path(band(cx, cy, rs0, rs1, a0, a1), 'bc-shoe', sh[1] === 'lead' ? 'Leading shoe' : 'Trailing shoe');
            P.path(band(cx, cy, rl0, rl1, a0, a1), 'bc-lining');
            var mid = pt(cx, cy, ext ? rs1 + 8 : rs0 - 8, (a0 + a1) / 2), out = (m > 0) === ext;   /* the name runs away from the shoe */
            if (o.kind !== 'sym') { P.text(mid[0], mid[1] + 4, sh[1] === 'lead' ? o.t.lead : o.t.trail, 'wd-dtxt cd-bg', out ? 'start' : 'end'); }
            if (o.kind === 'sym') {
                /* the pivot at the middle of the shoe, at the distance that gives the friction no moment */
                var pv = pt(cx, cy, X(o.aBest), (a0 + a1) / 2), sm = pt(cx, cy, rs1, (a0 + a1) / 2);
                P.line(sm[0], sm[1], pv[0], pv[1], 'bc-web'); P.circle(pv[0], pv[1], 4.5, 'bc-pin', 'Pivot');
                return;
            }
            /* pin and force point: mirrored for the shoe on the left */
            var pp = pt(cx, cy, X(o.a), scr(o.al1)), pf = pt(cx, cy, X(o.Rf), scr(o.al2));
            if (m < 0) { pp[0] = 2 * cx - pp[0]; pf[0] = 2 * cx - pf[0]; }
            var heel = pt(cx, cy, (rs0 + rs1) / 2, m > 0 ? (scr(o.th1)) : PI - scr(o.th1)), toe = pt(cx, cy, (rs0 + rs1) / 2, m > 0 ? scr(o.th2) : PI - scr(o.th2));
            P.line(heel[0], heel[1], pp[0], pp[1], 'bc-web'); P.line(toe[0], toe[1], pf[0], pf[1], 'bc-web');
            P.circle(pp[0], pp[1], 4.5, 'bc-pin', 'Pin');
            /* the force, level and toward the drum */
            var dir = (ext ? -1 : 1) * m, L = 30;
            P.arrow(pf[0] - dir * (L + 2), pf[1], pf[0] - dir * 2, pf[1]);
            if (!ext && shoes.length === 2) { if (m > 0) { P.text(cx, pf[1] + 18, o.t.F, 'wd-ltxt cd-bg', 'middle'); } }
            else { P.text(pf[0] - dir * (L + 4), pf[1] - 7, o.t.F, 'wd-ltxt cd-bg', dir > 0 ? 'end' : 'start'); }
        });
        /* the drum turns clockwise: the shoe on the right leads */
        turn(P, cx, cy, X(ext ? R - o.Th1 : R) * 0.45, -PI * 0.95, PI * 0.42);
        var xD = cx + offD();                                  /* off the drum to the right, clear of the shoes */
        [cy - X(R), cy + X(R)].forEach(function (y) { P.line(cx + 4, y, xD + 4, y, 'wd-ext'); });
        P.vdimUp(xD, cy - X(R), cy + X(R), o.t.D, undefined, cy + X(R) * 0.55);
        return svg(W, H, P, 'The drum and its shoes, in front view');
    }

    /* ── Band brake in front view, the lever below the drum. o: W, H, D, al (deg), design ('simple', 'diff', 'add'), cw, L,
       la, lb, t {D, F, P1, P2, L, a, b} ── */
    function bandBrake(o) {
        var W = Math.max(300, Math.round(o.W || 520)), H = o.H || 320, P = new Pen(), R = o.D / 2;
        /* where the band ends meet the lever (mm from the pivot, + toward the force) */
        var xL = o.design === 'diff' ? -o.la : o.design === 'add' ? o.la : 0, xR = o.design === 'simple' ? o.la : o.lb;
        var gapA = Math.max(10, Math.min(170, 360 - o.al)) / 2 * D2R, dist = R / Math.cos(gapA);
        var xc = (xL + xR) / 2, half = Math.abs(xR - xL) / 2, h = Math.sqrt(Math.max(dist * dist - half * half, (R * 1.08) * (R * 1.08)));
        var xMin = Math.min(-R, Math.min(0, xL, xR) - xc), xMax = Math.max(R, o.L - xc), sc = Math.min((W - 100 - 24) / (xMax - xMin), (H - 22 - 88) / (R + h));
        var cx = 100 - xMin * sc, cy = 22 + R * sc, X = function (x) { return cx + (x - xc) * sc; }, yl = cy + h * sc;
        /* the drum */
        P.path(band(cx, cy, R * sc * 0.82, R * sc, 0, 2 * PI), 'bc-rotor'); P.circle(cx, cy, R * sc * 0.82, 'bc-hub');
        centre(P, cx, cy, R * sc + 8);
        /* the band: from each end on the lever, the tangent to the drum on its own side, and round over the top */
        var Rb = R * sc + 2;
        function tangent(ax, side) {
            var dx = ax - cx, dy = yl - cy, d = Math.hypot(dx, dy), base = Math.atan2(dy, dx), off = Math.acos(Math.min(1, Rb / d));
            return base + side * off;
        }
        var tA = tangent(X(xL), 1), tB = tangent(X(xR), -1), pA = pt(cx, cy, Rb, tA), pB = pt(cx, cy, Rb, tB);
        var aEnd = tB < tA ? tB + 2 * PI : tB;
        P.path(arc(cx, cy, Rb, tA, aEnd), 'bc-band');
        P.line(X(xL), yl, pA[0], pA[1], 'bc-band'); P.line(X(xR), yl, pB[0], pB[1], 'bc-band');
        /* the lever, its pivot, the force */
        var lx0 = Math.min(X(0), X(xL), X(xR)) - 10, lx1 = X(o.L) + 4;
        P.poly([[lx0, yl - 4], [lx1, yl - 4], [lx1, yl + 4], [lx0, yl + 4]], 'bc-lever');
        P.circle(X(0), yl, 5, 'bc-pin', 'Pivot of the lever');
        P.poly([[X(0) - 8, yl + 14], [X(0) + 8, yl + 14], [X(0), yl + 5]], 'bc-fix');
        [X(xL), X(xR)].forEach(function (x) { P.circle(x, yl, 2.6, 'bc-pin'); });
        P.arrow(X(o.L), yl - 34, X(o.L), yl - 5); P.text(X(o.L) - 5, yl - 38, o.t.F, 'wd-ltxt cd-bg', 'end');
        /* tight and slack ends: the drum drags the band away from the tight end */
        var mA = [(X(xL) + pA[0]) / 2, (yl + pA[1]) / 2], mB = [(X(xR) + pB[0]) / 2, (yl + pB[1]) / 2];
        P.text(mA[0] - 6, mA[1], o.cw ? o.t.P1 : o.t.P2, 'wd-ltxt cd-bg', 'end'); P.text(mB[0] + 6, mB[1], o.cw ? o.t.P2 : o.t.P1, 'wd-ltxt cd-bg', 'start');
        turn(P, cx, cy, R * sc * 0.45, o.cw ? -PI * 0.95 : -PI * 0.53, o.cw ? PI * 0.42 : -PI * 0.42);
        /* sizes along the lever, a row each below it; a short one has its text beside it */
        var rowsY = [yl + 26, yl + 51, yl + 76], dims = [], k = 0;
        if (o.design === 'simple') { dims.push([X(0), X(xR), o.t.a]); }
        else if (o.design === 'diff') { dims.push([X(xL), X(0), o.t.a], [X(0), X(xR), o.t.b]); }
        else { dims.push([X(0), X(xL), o.t.a], [X(0), X(xR), o.t.b]); }
        dims.push([X(0), X(o.L), o.t.L]);
        dims.forEach(function (q, i) {
            var a = Math.min(q[0], q[1]), b = Math.max(q[0], q[1]), y = rowsY[i], t = q[2], tw = t.length * 6.6;
            P.line(a, y, b, y, 'wd-dim'); P.head(a, y, PI, 'bs-dimhead'); P.head(b, y, 0, 'bs-dimhead');
            P.line(a, yl + 5, a, y + 3, 'wd-ext'); P.line(b, yl + 5, b, y + 3, 'wd-ext');
            if (b - a > tw + 12) { P.text((a + b) / 2, y - 6, t, 'wd-dtxt cd-bg', 'middle'); return; }
            /* too short for its figure: beside it, on the side where no longer size's extension line would cross it */
            var later = dims.slice(i + 1).reduce(function (acc, d2) { return acc.concat([d2[0], d2[1]]); }, []);
            var rightOk = !later.some(function (x) { return x > b + 1 && x < b + 8 + tw; });
            if (rightOk) { P.text(b + 5, y + 4, t, 'wd-dtxt cd-bg', 'start'); } else { P.text(a - 5, y + 4, t, 'wd-dtxt cd-bg', 'end'); }
        });
        var tB2 = String(o.cw ? o.t.P2 : o.t.P1), bx1 = mB[0] + 6 + tB2.length * 6.8, xD = Math.max(cx + R * sc + 26, mB[1] - 14 < cy + R * sc ? bx1 + 12 : 0);
        [cy - R * sc, cy + R * sc].forEach(function (y) {
            var x0 = cx + R * sc * 0.45;
            if (y > mB[1] - 14 && y < mB[1] + 5) { x0 = Math.max(x0, bx1 + 4); }     /* clear of the tight or slack end's figure */
            P.line(x0, y, xD + 4, y, 'wd-ext');
        });
        P.vdim(xD, cy - R * sc, cy + R * sc, o.t.D, 'r', cy + 4);
        return svg(W, H, P, 'The band brake and its lever, in front view');
    }

    window.BCDRAW = { disc: disc, cone: cone, drum: drum, band: bandBrake };
})();
