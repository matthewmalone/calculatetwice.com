/* flywheel.js – the Flywheel page: the calculation and drawings. */
/* ── Calculation ── flywheels: the moment of inertia a machine needs for an allowed fluctuation of speed, a ring
   flywheel sized for it, a flywheel built from rings and discs, speeding up, the gyroscopic moment, the torque of a crank
   mechanism, and the speed of the flywheel through a working cycle against a constant torque or an induction machine.
   Units: m for lengths in the formulas (the page gives mm), kg, N, N·m, J, min⁻¹, rad/s, Pa. */
(function () {
    'use strict';
    var T = {"mach":[["Diesel engine 4 stroke, 1 cylinder",63.0,"63.0"],["Diesel engine 4 stroke, 2 cylinders",25.0,"25.0"],["Diesel engine 4 stroke, 3 cylinders",15.7,"15.7"],["Diesel engine 4 stroke, 4 cylinders",3.5,"3.5"],["Diesel engine 4 stroke, 5 cylinders",6.3,"6.3"],["Diesel engine 4 stroke, 6 cylinders",2.0,"2.0"],["Diesel engine 2 stroke, 1 cylinder",25.2,"25.2"],["Diesel engine 2 stroke, 2 cylinders",12.6,"12.6"],["Diesel engine 2 stroke, 3 cylinders",5.0,"5.0"],["Diesel engine 2 stroke, 4 cylinders",2.27,"2.27"],["Diesel engine 2 stroke, 5 cylinders",0.88,"0.88"],["Diesel engine 2 stroke, 6 cylinders",0.5,"0.5"],["Petrol engine 4 stroke, 1 cylinder",22.0,"22.0"],["Petrol engine 4 stroke, 2 cylinders",9.5,"9.5"],["Petrol engine 4 stroke, 3 cylinders",5.0,"4.4-5.7"],["Petrol engine 4 stroke, 4 cylinders",1.8,"1.39-2.2"],["Petrol engine 4 stroke, 5 cylinders",0.95,"0.95"],["Petrol engine 4 stroke, 6 cylinders",0.44,"0.44"],["Petrol engine 2 stroke, 1 cylinder",18.3,"18.3"],["Petrol engine 2 stroke, 2 cylinders",3.75,"2.5-5.0"],["Petrol engine 2 stroke, 3 cylinders",1.83,"1.83"],["Petrol engine 2 stroke, 4 cylinders",0.95,"0.95"],["Single-acting compressor 2 cylinders",4.0,"3.5-4.5"],["Single-acting compressor 3 cylinders",2.0,"2.0"],["Single-acting compressor 4 cylinders",0.56,"0.44-0.69"],["Double-acting compressor 1 cylinder",4.1,"3.5-4.7"],["Double-acting compressor 2 cylinders",1.25,"1.13-1.39"]],"motors":[["3000 / 2p ... 50Hz",3000.0,2.2277777777777774],["1500 / 4p ... 50Hz",1500.0,2.338888888888889],["1000 / 6p ... 50Hz",1000.0,2.822222222222222],["750 / p8  ... 50Hz",750.0,3.111111111111111],["600 / p10 ... 50Hz",600.0,3.111111111111111],["500 / p12 ... 50Hz",500.0,3.211111111111111],["375 / p14 ... 50Hz",375.0,3.311111111111111],["300 / p16 ... 50Hz",300.0,3.311111111111111],["3600 / p2 ... 60Hz",3600.0,2.2277777777777774],["1800 / p4 ... 60Hz",1800.0,2.338888888888889],["1200 / p6 ... 60Hz",1200.0,2.822222222222222],["900 / p8  ... 60Hz",900.0,3.111111111111111],["720 / p10 ... 60Hz",720.0,3.111111111111111],["600 / p12 ... 60Hz",600.0,3.211111111111111],["450 / p14 ... 60Hz",450.0,3.311111111111111],["360 / p16 ... 60Hz",360.0,3.311111111111111]],"load":[[0.0,0.0],[10.0,-34.903606],[20.0,-62.314898],[30.0,-76.734535],[40.0,-76.018714],[50.0,-61.70739],[60.0,-38.278034],[70.0,-11.645142],[80.0,12.551722],[90.0,30.317284],[100.0,39.959354],[110.0,41.962426],[120.0,38.278034],[130.0,31.390106],[140.0,23.507638],[150.0,16.099967],[160.0,9.803822],[170.0,4.586322],[180.0,0.0],[190.0,-4.670173],[200.0,-10.162282],[210.0,-17.119171],[220.0,-25.631508],[230.0,-35.460868],[240.0,-45.057922],[250.0,-52.222543],[260.0,-54.370492],[270.0,-51.769284],[280.0,-40.077827],[290.0,-27.157977],[300.0,-11.838207],[310.0,-5.877769],[320.0,-13.710233],[330.0,-29.942639],[340.0,-40.159422],[350.0,-35.695447],[360.0,-0.0],[370.0,109.823153],[380.0,265.612995],[390.0,330.630286],[400.0,306.879657],[410.0,249.283974],[420.0,212.303169],[430.0,189.608521],[440.0,157.114498],[450.0,137.577284],[460.0,123.129873],[470.0,103.637896],[480.0,83.514334],[490.0,62.784965],[500.0,44.798649],[510.0,29.830516],[520.0,17.91122],[530.0,7.999066],[540.0,0.0],[550.0,-6.976081],[560.0,-13.406126],[570.0,-21.353894],[580.0,-29.88971],[590.0,-38.360393],[600.0,-45.817417],[610.0,-49.422243],[620.0,-45.489526],[630.0,-35.339284],[640.0,-15.290806],[650.0,10.232836],[660.0,38.278034],[670.0,61.70739],[680.0,76.018714],[690.0,76.734535],[700.0,62.314898],[710.0,34.903606],[720.0,0.0]],"gas":[[0.0,0],[10.0,0],[20.0,0],[30.0,0],[40.0,0],[50.0,0],[60.0,0],[70.0,0],[80.0,0],[90.0,0],[100.0,0],[110.0,0],[120.0,0],[130.0,0],[140.0,0],[150.0,0],[160.0,0],[170.0,0],[180.0,0],[190.0,40.0],[200.0,81.0],[210.0,142.0],[220.0,203.0],[230.0,285.0],[240.0,366.0],[250.0,447.0],[260.0,529.0],[270.0,692.0],[280.0,814.0],[290.0,1099.0],[300.0,1425.0],[310.0,2035.0],[320.0,3053.0],[330.0,4478.0],[340.0,6107.0],[350.0,8143.0],[360.0,10993.0],[370.0,16693.0],[380.0,19543.0],[390.0,17100.0],[400.0,13028.0],[410.0,9364.0],[420.0,7125.0],[430.0,5700.0],[440.0,4275.0],[450.0,3460.0],[460.0,3053.0],[470.0,2687.0],[480.0,2442.0],[490.0,2198.0],[500.0,2035.0],[510.0,1913.0],[520.0,1832.0],[530.0,1628.0],[540.0,1425.0],[550.0,1140.0],[560.0,814.0],[570.0,732.0],[580.0,610.0],[590.0,488.0],[600.0,407.0],[610.0,325.0],[620.0,203.0],[630.0,162.0],[640.0,81.0],[650.0,40.0],[660.0,0],[670.0,0],[680.0,0],[690.0,0],[700.0,0],[710.0,0],[720.0,0]],"slip":[[0.0,7.0,10.0,11.0,11.5,11.5,12.0,12.0,12.0],[1.0,6.0,6.5,6.8,7.0,7.0,7.2,7.2,7.2],[10.0,2.3,2.4,2.9,3.2,3.2,3.3,3.4,3.4],[100.0,1.0,1.3,1.5,1.6,1.6,1.7,1.8,1.8],[1000.0,0.5,0.65,1.0,1.25,1.3,1.32,1.35,1.35],[1000000.0,0.5,0.65,1.0,1.25,1.3,1.32,1.35,1.35]],"pullup":[[0.0,3.0],[1.0,2.8],[10.0,2.5],[100.0,2.0],[1000.0,1.2],[1000000.0,1.2]]};
    var PI = Math.PI, RPM = PI / 30;

    /* piecewise straight lines through points [x, y], straight on past the ends */
    function interp(pts, x) {
        var n = pts.length, k;
        if (n === 1) { return pts[0][1]; }
        if (x <= pts[0][0]) { k = 0; } else if (x >= pts[n - 1][0]) { k = n - 2; }
        else { for (k = 0; k < n - 1; k++) { if (x < pts[k + 1][0]) { break; } } }
        var a = pts[k], b = pts[k + 1];
        return b[0] === a[0] ? a[1] : a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]);
    }

    /* ── The moment of inertia needed: I = C P ÷ ((n ÷ 60)³ δ), P in kW ── */
    function required(C, P, n, delta) { return C * P / (Math.pow(n / 60, 3) * delta); }

    /* ── A plain ring of inner radius ri, width b = x h, h = ro − ri: the outer radius that gives the inertia I ── */
    function ring(o) {
        var ri = o.d / 2000, Z = 0.5 * o.rho * PI * o.x, f = function (R) { return Z * (R - ri) * (Math.pow(R, 4) - Math.pow(ri, 4)) - o.I; };
        var lo = ri, hi = ri + 0.01;
        while (f(hi) < 0 && hi < 1e4) { hi = ri + (hi - ri) * 2; }
        for (var k = 0; k < 200; k++) { var m = (lo + hi) / 2; if (f(m) > 0) { hi = m; } else { lo = m; } }
        var ro = (lo + hi) / 2, h = ro - ri, b = h * o.x;
        var out = disc({ D: ro * 2000, d: o.d, b: b * 1000, rho: o.rho, nu: o.nu, count: 1, n: o.n, r: o.d > 0 ? o.d / 2 : 1e-6 });   /* at the bore, or the centre of a solid disc */
        out.D = ro * 2000; out.b = b * 1000; out.h = h * 1000;
        /* the hoop stress at the bore of a ring, or at the centre of a solid disc, (3 + ν) ÷ 8 ρ ω² ro² */
        out.nmax = Math.sqrt(o.sAllow * 1e6 / (o.rho * (ri > 0 ? (3 + o.nu) / 8 * (ri * ri + 2 * ro * ro) - (1 + 3 * o.nu) / 8 * ri * ri : (3 + o.nu) / 8 * ro * ro))) * 60 / (2 * PI);
        return out;
    }

    /* ── A ring or disc (d = 0) of outer and inner diameter D, d and width b in mm, turning at n: mass, inertia, energy, and
       the stresses of a spinning disc at the radius r in mm ── */
    function disc(p) {
        var ro = p.D / 2000, ri = p.d / 2000, b = p.b / 1000, k = p.count || 1, w = p.n * RPM;
        var m = k * PI * p.rho * b * (ro * ro - ri * ri), I = k * 0.5 * PI * p.rho * b * (Math.pow(ro, 4) - Math.pow(ri, 4));
        var r = (p.r || 0) / 1000, st = null, sr = null;
        if (r > 0) {
            var c = p.rho * w * w * (3 + p.nu) / 8;
            if (ri > 0) {
                st = c * (ri * ri + ro * ro + ri * ri * ro * ro / (r * r) - (1 + 3 * p.nu) / (3 + p.nu) * r * r);
                sr = c * (ri * ri + ro * ro - ri * ri * ro * ro / (r * r) - r * r);
            } else {
                st = c * (ro * ro - (1 + 3 * p.nu) / (3 + p.nu) * r * r);
                sr = c * (ro * ro - r * r);
            }
        }
        return { m: m, I: I, rg: m > 0 ? Math.sqrt(I / m) * 1000 : null, Ek: 0.5 * I * w * w, st: st, sr: sr, w: w };
    }

    /* ── Speeding up from n1 to n2 under a torque T, and the gyroscopic moment when the axis turns at wv ── */
    /* a torque can only bring the speed the way it turns: the time is NaN when it works against the change */
    function speedUp(I, n1, n2, Tq) { var t = (n2 - n1) * RPM * I / Tq; return { E: 0.5 * I * (Math.pow(n2 * RPM, 2) - Math.pow(n1 * RPM, 2)), t: t >= 0 && isFinite(t) ? t : NaN }; }
    function gyro(I, n, betaDeg, wv, L) { var Tg = I * n * RPM * wv * Math.sin(betaDeg * PI / 180); return { Tg: Tg, Fg: Tg / (L / 1000) }; }

    /* ── The crank mechanism. c: mp (sliding parts, kg), m (connecting rod), L, Ls (rod length and its centre of gravity
       from the crank pin, mm), R (crank radius, mm), n, rows [[α°, gas force on the piston, N]]. The rod is split
       into a part that slides with the piston pin, m Ls ÷ L, and a part that turns with the crank pin, m (L − Ls) ÷ L ── */
    function crank(c) {
        var L = c.L / 1000, Ls = c.Ls / 1000, R = c.R / 1000, w = c.n * RPM, lam = R / L;
        var ms = c.m * Ls / L, mr = c.m * (L - Ls) / L;          /* the share at each pin keeps the rod's centre of gravity */
        var rows = c.rows.map(function (q) {
            var al = q[0] * PI / 180, Fp = q[1], be = Math.asin(Math.sin(al) * lam);
            /* the exact travel of the piston and its two derivatives by the angle, for any ratio of crank to rod */
            var sn = Math.sin(al), cs = Math.cos(al), u = Math.sqrt(L * L - R * R * sn * sn);
            var x = R * (1 - cs) + L - u;
            var v = w * (R * sn + R * R * sn * cs / u);
            var a = w * w * (R * cs + R * R * (cs * cs - sn * sn) / u + Math.pow(R, 4) * sn * sn * cs * cs / (u * u * u));
            var Fa = -(c.mp + ms) * a, F = Fp + Fa;
            /* along the rod, across the cylinder, and on the crank pin along and across the crank */
            var kt = Math.sin(al + be) / Math.cos(be), kr = Math.cos(al + be) / Math.cos(be);
            return { al: q[0], be: be * 180 / PI, x: x * 1000, v: v, a: a, Fp: Fp, Fa: Fa, F: F, Fn: F * Math.tan(be), Fo: F / Math.cos(be),
                Ft: F * kt, Fr: F * kr, Mp: R * Fp * kt, Ma: R * Fa * kt, M: R * F * kt };
        });
        return { ms: ms, mr: mr, lam: lam, w: w, Fc: mr * R * w * w, vm: 4 * R * c.n / 60, rows: rows };
    }

    /* ── An induction machine's torque against speed: rated power P (kW), synchronous and rated speed, and the pull-up
       torque k times the rated torque. Below the synchronous speed it drives, above it brakes as a generator. The curve
       is the usual one: starting at k Tr, a dip, the breakdown near 1.2 k Tr, through Tr at the rated speed to 0 at the
       synchronous speed, and the mirror image above it ── */
    function motorCurve(P, ns, nr, k, mode) {
        var Tr = P * 9550 / nr, Tz = k * Tr, n12 = nr - (ns - nr) * (k - 1), dn = n12 / 12;
        var f = [1, 0.9, 0.87, 0.88, 0.91], g = f.slice(), t;
        t = 0.91; for (var j = 0; j < 4; j++) { t *= 1.06; g.push(t); }
        g.push(1.19, 1.2, 1.15);
        var drive = mode !== 'gen', brake = mode !== 'motor', pts = [];
        for (j = 0; j < 12; j++) { pts.push([j * dn, drive ? Tz * g[j] : 0]); }
        pts.push([n12, drive ? Tz : 0], [nr, drive ? Tr : 0], [ns, 0], [2 * ns - nr, brake ? -Tr : 0], [2 * ns - n12, brake ? -Tz : 0]);
        for (j = 11; j >= 0; j--) { pts.push([2 * ns - j * dn, brake ? -Tz * g[j] : 0]); }
        return { pts: pts, Tr: Tr, Tz: Tz };
    }
    function slipFor(P, col) { return interp(T.slip.map(function (r) { return [r[0], r[1 + col]]; }), P); }
    function pullFor(P) { return interp(T.pullup, P); }

    /* ── A working cycle. a: rows [[α°, Tl]] (the load side, N·m), I (kg·m²), drive {type 'const', n (mean speed)} or
       {type 'motor', curve, i (motor speed ÷ flywheel speed), ns}. The load torque is straight between the rows. The square of the speed grows by 2 T dα ÷ I. It is followed from
       degree to degree by the fourth order method of Runge and Kutta, with a step ending where the net torque changes sign, so the results do not depend on how many rows describe
       the same lines. With a constant torque the start speed is found so that the mean of the highest and lowest speed is n. With a machine the cycle is run until it repeats itself ── */
    function lobes(da, t0, t1) {                                       /* the work above and below zero of a torque that is straight over the step */
        if (t0 * t1 >= 0) { var e = da * (t0 + t1) / 2; return e > 0 ? [e, 0] : [0, e]; }
        var f = t0 / (t0 - t1), e0 = da * f * t0 / 2, e1 = da * (1 - f) * t1 / 2;
        return [Math.max(e0, 0) + Math.max(e1, 0), Math.min(e0, 0) + Math.min(e1, 0)];
    }
    function meanLoad(rows) { var s = 0, k; for (k = 0; k < rows.length - 1; k++) { s += (rows[k + 1][0] - rows[k][0]) * (rows[k][1] + rows[k + 1][1]) / 2; } return s / (rows[rows.length - 1][0] - rows[0][0]); }
    function cycle(a) {
        var rows = a.rows.slice().sort(function (p, q) { return p[0] - q[0]; }), N = rows.length, I = a.I, k;
        var span = (rows[N - 1][0] - rows[0][0]) * PI / 180, TlMean = meanLoad(rows), motor = a.drive.type !== 'const';
        /* the curve of the machine on the flywheel: speeds in rad/s, torques in N·m, and its steepest part, which sets the steps for a small inertia */
        var cv = motor ? a.drive.curve.pts.map(function (p) { return [p[0] * RPM / a.drive.i, p[1] * a.drive.i]; }) : null, steep = 0;
        if (motor) { for (k = 1; k < cv.length; k++) { if (cv[k][0] > cv[k - 1][0]) { steep = Math.max(steep, Math.abs((cv[k][1] - cv[k - 1][1]) / (cv[k][0] - cv[k - 1][0]))); } } }
        function Tr(w) { return motor ? interp(cv, w) : -TlMean; }
        var sub = motor ? Math.max(1, Math.min(200, Math.ceil(steep / (I * a.drive.ns / a.drive.i * RPM) * PI / 180 / 0.5))) : 1;
        /* the angles of the steps: every whole degree and every row */
        var grid = []; for (k = 0; k < N - 1; k++) { var a0 = rows[k][0], a1 = rows[k + 1][0], st = [a0], g; if (a1 > a0) { for (g = Math.floor(a0 + 1 + 1e-9); g < a1 - 1e-9; g++) { st.push(g); } st.push(a1); } grid.push(st); }
        function run(w0) {
            var w = w0, ws = [w0], hi = w0, lo = w0, trace = [[rows[0][0], w0]], aHi = rows[0][0], aLo = aHi, Ep = 0, En = 0, P = Tr(w0) * w0, pLo = P, pHi = P, k, j, m;
            for (k = 0; k < N - 1; k++) {
                var g = grid[k], x0 = rows[k][0], c0 = rows[k][1], sl = rows[k + 1][0] > x0 ? (rows[k + 1][1] - c0) / (rows[k + 1][0] - x0) : 0, tl = function (x) { return c0 + sl * (x - x0); };
                /* the speed after a step of h degrees from the angle x, or 0 when the flywheel has stopped */
                var rk = function (x, w, h) {
                    var q = 2 * h * PI / 180 / I, y = w * w, f = function (x, y) { return tl(x) + Tr(Math.sqrt(Math.max(0, y))); }, k1 = f(x, y), k2 = f(x + h / 2, y + q * k1 / 2), k3 = f(x + h / 2, y + q * k2 / 2), k4 = f(x + h, y + q * k3);
                    y += q * (k1 + 2 * k2 + 2 * k3 + k4) / 6; return y > 0 ? Math.sqrt(y) : 0;
                };
                for (j = 0; j < g.length - 1; j++) {
                    var h = (g[j + 1] - g[j]) / sub;
                    for (m = 0; m < sub; m++) {
                        var x = g[j] + h * m, wn = rk(x, w, h), n0 = tl(x) + Tr(w), n1 = tl(x + h) + Tr(wn);
                        if (n0 * n1 < 0) {                                     /* the net torque turns over: the highest or lowest speed lies within the step */
                            var u = 0, v = h, z, t; for (t = 0; t < 30; t++) { z = (u + v) / 2; if ((tl(x + z) + Tr(rk(x, w, z))) * n0 > 0) { u = z; } else { v = z; } }
                            z = rk(x, w, u); if (z > hi) { hi = z; aHi = x + u; } if (z < lo) { lo = z; aLo = x + u; } trace.push([x + u, z]); P = Tr(z) * z; if (P > pHi) { pHi = P; } if (P < pLo) { pLo = P; }
                        }
                        /* the work of the machine: what the flywheel gains less what the load brings, split where its torque changes sign */
                        var da = h * PI / 180, er = I * (wn * wn - w * w) / 2 - da * (tl(x) + tl(x + h)) / 2, r0 = Tr(w), r1 = Tr(wn);
                        if (r0 * r1 < 0) { var lb = lobes(da, r0, r1), sc = (er - lb[0] - lb[1]) / 2; Ep += Math.max(0, lb[0] + sc); En += Math.min(0, lb[1] + sc); } else if (er > 0) { Ep += er; } else { En += er; }
                        w = wn; P = r1 * w; if (P > pHi) { pHi = P; } if (P < pLo) { pLo = P; }
                        if (w > hi) { hi = w; aHi = x + h; } if (w < lo) { lo = w; aLo = x + h; }
                    }
                    trace.push([g[j + 1], w]);
                }
                ws.push(w);
            }
            return { ws: ws, hi: hi, lo: lo, trace: trace, aHi: aHi, aLo: aLo, Ep: Ep, En: En, pLo: pLo, pHi: pHi };
        }
        var w0, r, i;
        if (!motor) {
            var wt = a.drive.n * RPM;
            w0 = wt;
            for (i = 0; i < 60; i++) {
                r = run(w0);
                var mean = (r.hi + r.lo) / 2;
                if (Math.abs(mean - wt) < 1e-12 * wt) { break; }
                w0 += wt - mean;
            }
        } else {
            /* the speed that repeats after one cycle: start near the synchronous speed and shoot */
            var ns = a.drive.ns / a.drive.i * RPM, gap = function (w) { return run(w).ws[N - 1] - w; };
            var x0 = ns * 0.98, x1 = ns * 1.02, f0 = gap(x0), f1 = gap(x1);
            for (i = 0; i < 80 && Math.abs(f1) > 1e-12 * ns; i++) {
                var xn = f1 === f0 ? x1 : x1 - f1 * (x1 - x0) / (f1 - f0);
                if (!(xn > 0) || !isFinite(xn)) { xn = (x0 + x1) / 2; }
                x0 = x1; f0 = f1; x1 = xn; f1 = gap(x1);
            }
            w0 = x1; r = run(w0);
        }
        var wmax = r.hi, wmin = r.lo, wm = (wmax + wmin) / 2, Epos = 0, Eneg = 0, s = 0, dE = [], cum = [0];
        for (k = 0; k < N - 1; k++) {
            var lb = lobes((rows[k + 1][0] - rows[k][0]) * PI / 180, rows[k][1], rows[k + 1][1]); Epos += lb[0]; Eneg += lb[1];
            dE.push(I * (r.ws[k + 1] * r.ws[k + 1] - r.ws[k] * r.ws[k]) / 2); s += dE[k]; cum.push(s);
        }
        var dEmax = 0.5 * I * (wmax * wmax - wmin * wmin), delta = (wmax - wmin) / wm;
        return {
            rows: rows.map(function (q, k) { var w = r.ws[k], t = Tr(w); return { al: q[0], Tl: q[1], Tr: t, Ti: q[1] + t, w: w, n: w / RPM, dn: (w - wm) / RPM, E: 0.5 * I * w * w, dE: k < N - 1 ? dE[k] : null, cum: cum[k], P: (q[1] + t) * w / 1000 }; }),
            TlMean: TlMean, TrMean: (r.Ep + r.En) / span, Pin: TlMean * wm / 1000, wmin: wmin, wmax: wmax, wm: wm, nmin: wmin / RPM, nmax: wmax / RPM, nm: wm / RPM, delta: delta,
            dE: dEmax, Em: 0.5 * I * wm * wm, Epos: Epos, Eneg: Eneg, EposR: r.Ep, EnegR: r.En, Pmin: r.pLo / 1000, Pmax: r.pHi / 1000, Ireq: function (d) { return dEmax / (d * wm * wm); }, span: span,
            steady: Math.abs(r.ws[N - 1] - r.ws[0]) <= 1e-6 * wm, trace: r.trace.map(function (q) { return [q[0], q[1] / RPM]; }), alHi: r.aHi, alLo: r.aLo
        };
    }
    /* the inertia that has to join the fixed inertia If (the rotor of the machine, seen from the flywheel) for a fluctuation δ. 0 when the machine with its rotor alone already keeps it.
       A constant torque leaves the swing of the energy the same whatever the inertia. The torque of a machine follows the speed, so the inertia is searched for */
    function inertiaFor(a, d, If) {
        If = If || 0; if (a.drive.type === 'const') { return Math.max(0, cycle(a).Ireq(d) - If); }
        var f = function (I) { var q = cycle(Object.assign({}, a, { I: I })); return q.steady && q.wmin > 0 ? q.delta : Infinity; };
        var lo = If > 0 ? If : 1e-3 * a.I, hi, k, m; if (f(lo) <= d) { return 0; }
        hi = Math.max(a.I, 2 * lo); for (k = 0; k < 60 && !(f(hi) <= d); k++) { lo = hi; hi *= 2; }
        for (k = 0; k < 45 && hi - lo > 1e-7 * hi; k++) { m = (lo + hi) / 2; if (f(m) <= d) { hi = m; } else { lo = m; } }
        return hi - If;
    }

    window.FLYWHEEL = { T: T, MACH: T.mach, MOTORS: T.motors, LOAD: T.load, GAS: T.gas, interp: interp, required: required, ring: ring, disc: disc,
        speedUp: speedUp, gyro: gyro, crank: crank, motorCurve: motorCurve, slipFor: slipFor, pullFor: pullFor, cycle: cycle, inertiaFor: inertiaFor, meanLoad: meanLoad };
})();

/* ── Drawings ── the flywheel in section, its rings and discs side by side along the shaft, for the Flywheel page.
   The charts use chart-draw.js. Shared code: calc-core.js. */
(function () {
    'use strict';
    var C = window.CORE;
    function f(v) { v = +v; return isFinite(v) ? +v.toFixed(1) : 0; }   /* a value off the page (from inputs that make no sense) draws at nought, never as NaN */
    function esc(s) { return C.esc(String(s).replace(/-?NaN|-?Infinity/g, '–')); }   /* a label from inputs that make no sense reads as a dash */
    /* o: W, H, parts [{D, d, b, count}] in mm, t {D, d, b} label texts for the largest part */
    function section(o) {
        var W = Math.max(260, Math.round(o.W || 420)), H = o.H || 300, s = '', parts = o.parts.filter(function (p) { return p.D > 0 && p.b > 0; });
        if (!parts.length) { return ''; }
        var Dm = 0, B = 0;
        parts.forEach(function (p) { Dm = Math.max(Dm, p.D); B += p.b * (p.count || 1); });
        var sc = Math.min((H - 70) / Dm, (W - 170) / Math.max(B, Dm * 0.15)), cy = H / 2 + 8, x = (W - B * sc) / 2, big = parts[0];
        parts.forEach(function (p) { if (p.D > big.D) { big = p; } });
        /* the shaft: through the smallest bore, or a stub each side of a solid disc; none in a wide ring, which sits on a hub */
        var bores = parts.filter(function (p) { return p.d > 0; }).map(function (p) { return p.d; }), dmin = bores.length ? Math.min.apply(null, bores) : 0;
        var shaftR = !bores.length || bores.length < parts.length ? Math.max(4, Math.min(dmin || Dm, Dm * 0.16) / 2 * sc) : dmin <= Dm * 0.4 ? dmin / 2 * sc : 0;
        if (shaftR > 0) { s += '<rect x="' + f(x - 34) + '" y="' + f(cy - shaftR) + '" width="' + f(B * sc + 68) + '" height="' + f(2 * shaftR) + '" class="wd-part2"/>'; }
        var bx = 0, by = 0;
        parts.forEach(function (p) {
            for (var c = 0; c < (p.count || 1); c++) {
                var w = p.b * sc, ro = p.D / 2 * sc, ri = p.d / 2 * sc;
                [-1, 1].forEach(function (sg) {
                    var y0 = cy + sg * ri, y1 = cy + sg * ro;
                    s += '<rect x="' + f(x) + '" y="' + f(Math.min(y0, y1)) + '" width="' + f(w) + '" height="' + f(Math.abs(y1 - y0)) + '" class="fw-ring"/>';
                    for (var hx = x - Math.abs(y1 - y0); hx < x + w; hx += 7) {
                        var xa = Math.max(hx, x), ya = Math.min(y0, y1) + (xa - hx), xb = Math.min(hx + Math.abs(y1 - y0), x + w), yb = Math.min(y0, y1) + (xb - hx);
                        if (xb > xa) { s += '<line x1="' + f(xa) + '" y1="' + f(ya) + '" x2="' + f(xb) + '" y2="' + f(yb) + '" class="pl-hatch"/>'; }
                    }
                });
                if (p === big && c === 0) { bx = x; by = w; }
                x += w;
            }
        });
        s += '<line x1="' + f((W - B * sc) / 2 - 46) + '" y1="' + f(cy) + '" x2="' + f((W + B * sc) / 2 + 46) + '" y2="' + f(cy) + '" class="wd-axis"/>';
        /* the largest part's diameters at the left, its width above */
        var xl = (W - B * sc) / 2 - 18, ro2 = big.D / 2 * sc, ri2 = big.d / 2 * sc;
        function vdim(xx, r, t, side) {
            s += '<line x1="' + f(xx) + '" y1="' + f(cy - r) + '" x2="' + f(xx) + '" y2="' + f(cy + r) + '" class="wd-dim"/>';
var T = { line: function (a, b, c, d, k) { s += '<line x1="' + f(a) + '" y1="' + f(b) + '" x2="' + f(c) + '" y2="' + f(d) + '" class="' + k + '"/>'; } };
            window.CORE.slash(T, xx, cy - r, 0); window.CORE.slash(T, xx, cy + r, 0);
            s += '<text x="' + f(xx + side * 5) + '" y="' + f(cy - r * 0.45) + '" class="wd-dtxt cd-bg" text-anchor="' + (side < 0 ? 'end' : 'start') + '">' + esc(t) + '</text>';
        }
        vdim(xl, ro2, o.t.D, -1);
        if (ri2 > 10) { vdim((W + B * sc) / 2 + 18, ri2, o.t.d, 1); }
        s += '<line x1="' + f(bx) + '" y1="' + f(cy - ro2 - 16) + '" x2="' + f(bx + by) + '" y2="' + f(cy - ro2 - 16) + '" class="wd-dim"/>';
        s += '<line x1="' + f(bx) + '" y1="' + f(cy - ro2 - 21) + '" x2="' + f(bx) + '" y2="' + f(cy - ro2 - 3) + '" class="wd-dim"/><line x1="' + f(bx + by) + '" y1="' + f(cy - ro2 - 21) + '" x2="' + f(bx + by) + '" y2="' + f(cy - ro2 - 3) + '" class="wd-dim"/>';
        s += '<text x="' + f(bx + by / 2) + '" y="' + f(cy - ro2 - 24) + '" class="wd-dtxt cd-bg" text-anchor="middle">' + esc(o.t.b) + '</text>';
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="The flywheel in section">' + s + '</svg>';
    }
    window.FWDRAW = { section: section };
})();
