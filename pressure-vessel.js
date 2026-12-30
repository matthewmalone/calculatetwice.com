/* pressure-vessel.js – shells and heads of pressure vessels, also under external pressure, after ASME VIII Division 1, with the exact stresses in the wall and the buckling pressure
   for comparison. mm, MPa, N, kg. Allowable stresses: carbon steels, and austenitic steels on the lower of their two lines, as two thirds of the yield strength at temperature. */
(function () {
    'use strict';
    var PI = Math.PI, KSI = 6.894757, E1 = 1 - 1e-9;

    /* ── Materials: id, name, family, tensile strength (ksi), then at 100, 200, 300, 400, 500, 600, 650, 700, 750, 800 °F the allowable stress and the yield strength in ksi ── */
    var TF = [100, 200, 300, 400, 500, 600, 650, 700, 750, 800];
    var MAT = [
        ['516-70', 'SA-516 Grade 70 plate', 'c', 70, [20, 20, 20, 20, 20, 19.4, 18.8, 18.1], [38, 34.8, 33.6, 32.5, 31, 29.1, 28.2, 27.2]],
        ['516-60', 'SA-516 Grade 60 plate', 'c', 60, [17.1, 17.1, 17.1, 17.1, 17.1, 16.4, 15.8, 15.3], [32, 29.3, 28.3, 27.4, 26.1, 24.5, 23.7, 22.9]],
        ['106-B', 'SA-106 Grade B seamless pipe', 'c', 60, [17.1, 17.1, 17.1, 17.1, 17.1, 17.1, 17.1, 15.6], [35, 32.1, 31, 29.9, 28.5, 26.8, 25.9, 25.1]],
        ['105', 'SA-105 forging', 'c', 70, [20, 20, 20, 20, 19.6, 18.4, 17.8, 17.2], [36, 33, 31.8, 30.8, 29.3, 27.6, 26.7, 25.8]],
        ['304', 'SA-240 Type 304 plate', 'a', 75, [20, 16.7, 15, 13.8, 12.9, 12.3, 12, 11.7, 11.5, 11.2], null],
        ['304L', 'SA-240 Type 304L plate', 'a', 70, [16.7, 14.3, 12.8, 11.7, 10.9, 10.4, 10.2, 10, 9.8, 9.7], null],
        ['316', 'SA-240 Type 316 plate', 'a', 75, [20, 17.3, 15.6, 14.3, 13.3, 12.6, 12.3, 12.1, 11.9, 11.8], null],
        ['316L', 'SA-240 Type 316L plate', 'a', 70, [16.7, 14.2, 12.7, 11.7, 10.9, 10.4, 10.2, 10, 9.8, 9.6], null]
    ];
    var TE = [70, 200, 300, 400, 500, 600, 700, 800], EM = { c: [29.4, 28.8, 28.3, 27.9, 27.3, 26.5, 25.5, 24.2], a: [28.3, 27.5, 27, 26.4, 25.9, 25.3, 24.8, 24.1] };
    /* the modulus on the external pressure charts of the material, for factor B in the elastic range */
    var CE = { c: [[300, 500, 700], [29, 27, 24.5]], a: [[100, 750], [28, 23.8]] };
    function along(X, Y, x) { var i = 1; if (x <= X[0]) { return Y[0]; } while (i < Y.length - 1 && X[i] < x) { i++; } return Y[i - 1] + (Y[i] - Y[i - 1]) * Math.min(1, (x - X[i - 1]) / (X[i] - X[i - 1])); }
    function mat(id) { return MAT.filter(function (m) { return m[0] === id; })[0] || null; }
    /* the values of a material at T in °C: S, S0 (cold), Sy, E in MPa, top: its highest temperature here */
    function at(id, T) {
        var m = mat(id), f = T * 1.8 + 32; if (!m) { return null; }
        var y = m[5] || m[4].map(function (s, i) { return i ? 1.5 * s : (m[0] === '304L' || m[0] === '316L') ? 25 : 30; }), top = (TF[m[4].length - 1] - 32) / 1.8;
        return { name: m[1], fam: m[2], S: along(TF, m[4], f) * KSI, S0: m[4][0] * KSI, Sy: along(TF, y, f) * KSI, E: along(TE, EM[m[2]], f) * KSI * 1000, Ec: along(CE[m[2]][0], CE[m[2]][1], f) * KSI * 1000, top: top, ok: T <= top + 0.5 };
    }
    /* joint efficiency of UW-12 by joint and radiography */
    var EFF = [['1', 'Butt joint welded from both sides, full radiography, 1.00', 1], ['.85', 'Butt joint welded from both sides, spot radiography, 0.85', 0.85], ['.7', 'Butt joint welded from both sides, no radiography, 0.70', 0.7], ['.9', 'Butt joint with backing strip, full radiography, 0.90', 0.9], ['.8', 'Butt joint with backing strip, spot radiography, 0.80', 0.8], ['.65', 'Butt joint with backing strip, no radiography, 0.65', 0.65], ['.6', 'Butt joint welded from one side without strip, 0.60', 0.6]];
    var PLATE = { si: [2, 2.5, 3, 4, 5, 6, 8, 10, 12, 14, 16, 18, 20, 22, 25, 28, 30, 32, 35, 38, 40, 45, 50, 55, 60, 65, 70, 75, 80, 90, 100, 110, 120, 130, 140, 150, 160, 180, 200, 220, 250, 280, 300],
        imp: [0.0625, 0.09375, 0.125, 0.1875, 0.25, 0.3125, 0.375, 0.4375, 0.5, 0.5625, 0.625, 0.6875, 0.75, 0.875, 1, 1.125, 1.25, 1.375, 1.5, 1.625, 1.75, 2, 2.25, 2.5, 2.75, 3, 3.25, 3.5, 4, 4.5, 5, 5.5, 6, 7, 8, 9, 10, 11, 12].map(function (x) { return x * 25.4; }) };
    /* the thinnest standard plate of at least t that also passes the check ok */
    function plate(t, u, ok) { return PLATE[u === 'imp' ? 'imp' : 'si'].filter(function (x) { return x >= t * E1 && (!ok || ok(x)); })[0] || Math.ceil(t / 10) * 10; }
    /* the least thickness of UG-16, without the corrosion allowance: general, and carbon steel for compressed air, steam or water */
    var LEAST = { gen: 1.5875, air: 2.38125 };
    /* the wall that is left of a nominal thickness: less the rolling or forming tolerance and the corrosion allowance. A plate within the tolerance of UG-16 counts in full */
    function left(tn, o) { return tn * (1 - (o.pc || 0) / 100) - (o.mm || 0) - o.ca; }
    /* whether a new part of the nominal thickness tn has a bore. The outside diameter D is fixed, so the bore is D − 2 tn before any corrosion */
    function open(tn, D) { return 2 * tn < D * E1; }
    function nominal(t, o) { return (t + o.ca + (o.mm || 0)) / (1 - (o.pc || 0) / 100); }
    function solve(f, P) { var a = 0, b = 1, m, i; while (f(b) < P) { a = b; b *= 2; if (b > 1e6) { return Infinity; } } for (i = 0; i < 70; i++) { m = (a + b) / 2; if (f(m) < P) { a = m; } else { b = m; } } return b; }

    /* ── Cylindrical shell ── way: 'd1' ASME VIII Division 1 UG-27 with Appendix 1-2 for thick walls, 'd2' Division 2, 'mean' EN 13445-3 and AS 1210.
       R(t): inside radius of the corroded shell for a wall t. SE for the hoop stress at the long seam, SEc for the longitudinal stress at a circumferential seam ── */
    /* Division 1 changes from UG-27 to Appendix 1-2 at a wall of R ÷ 2 or at a design pressure of 0.385 S E. For a wall of 0.47 R to 0.5 R the two limits disagree, and the
       same wall would get more pressure once more is asked of it. A wall is rated here by its own thickness, which gives the lower of the two values. The other is in alt() */
    function shellP(way, R, t, SE) {
        if (way === 'mean') { return SE * t / (R + t / 2); }
        if (way === 'd2') { return SE * Math.log((R + t) / R); }
        return t > R / 2 ? SE * Math.log((R + t) / R) : SE * t / (R + 0.6 * t);
    }
    function alt(way, R, t, SE) { var p = SE * Math.log((R + t) / R); return way === 'd1' && t <= R / 2 && p > 0.385 * SE ? p : null; }
    function shellL(way, R, t, SE) {
        if (way === 'mean') { return t < 2 * R ? 2 * SE * t / (R - t / 2) : Infinity; }
        var q = (R + t) / R;
        return way === 'd2' || t > R / 2 ? SE * (q * q - 1) : 2 * SE * t / (R - 0.4 * t);
    }
    /* o: P, ps (pressure of the liquid), D, dia 'in' | 'out', S, S0, El, Ec, ca, pc, mm, tn (or null), way, least, u */
    function shell(o) {
        var k, r = {}, Pd = o.P + (o.ps || 0), R = function (t) { return o.dia === 'out' ? o.D / 2 - t : o.D / 2 + o.ca; }, big = o.dia === 'out' ? o.D / 2 * 0.98 : Infinity;
        function one(way) {
            var h = solve(function (t) { return t >= big ? Infinity : shellP(way, R(t), t, o.S * o.El); }, Pd), l = solve(function (t) { return t >= big ? Infinity : shellL(way, R(t), t, o.S * o.Ec); }, Pd);
            return { h: h, l: l, t: Math.max(h, l, LEAST[o.least]), by: Math.max(h, l) < LEAST[o.least] ? 'least' : h >= l ? 'h' : 'l' };
        }
        r.Pd = Pd; r.all = { d1: one('d1'), d2: one('d2'), mean: one('mean') }; r.q = r.all[o.way]; r.need = nominal(r.q.t, o); 
        r.PT = function (tn) { var t = left(tn, o); return t <= 0 || t >= big || (o.dia === 'out' && tn >= o.D / 2) ? 0 : Math.min(shellP(o.way, R(t), t, o.S * o.El), shellL(o.way, R(t), t, o.S * o.Ec)) - (o.ps || 0); };
        r.std = plate(r.need, o.u, function (x) { return r.PT(x) >= o.P * E1; }); r.tn = o.tn === null ? r.std : o.tn;
        if (o.dia === 'out' && r.tn >= o.D / 2) { return { err: 'Twice the nominal thickness is as large as the outside diameter, so the new shell has no bore.', bore: true, need: Infinity }; }
        r.t = left(r.tn, o);
        if (!(r.t > 0) || r.t >= big) { return { err: 'Nothing is left of the wall after the corrosion allowance and the tolerance.', need: r.need }; }
        r.R = R(r.t); r.Ro = r.R + r.t; r.Ph = shellP(o.way, r.R, r.t, o.S * o.El); r.Pl = shellL(o.way, r.R, r.t, o.S * o.Ec); r.top = Math.min(r.Ph, r.Pl); r.mawp = r.top - (o.ps || 0);
        r.thick = r.t > r.R / 2; r.long = r.Pl < r.Ph;
        /* new and cold: the full wall and the allowable stress of the cold material */
        var tnew = r.tn * (1 - (o.pc || 0) / 100) - (o.mm || 0), Rn = o.dia === 'out' ? o.D / 2 - tnew : o.D / 2; r.map = Math.min(shellP(o.way, Rn, tnew, o.S0 * o.El), shellL(o.way, Rn, tnew, o.S0 * o.Ec));
        r.test = 1.3 * Math.max(0, r.mawp) * o.S0 / o.S;
        /* exact stresses in the corroded wall at the design pressure, closed ends */
        r.at = function (x) { var a = r.R, b = r.Ro, k = Pd * a * a / (b * b - a * a), h = k * (1 + b * b / (x * x)), rr = k * (1 - b * b / (x * x)); return { h: h, r: rr, l: k, v: Math.sqrt(3) / 2 * (h - rr) }; };
        r.i = r.at(r.R); r.o = r.at(r.Ro); r.mem = Pd * r.R / r.t; r.memm = Pd * (r.R + r.t / 2) / r.t; r.ok = r.t >= r.q.t * E1 && r.mawp >= o.P * E1; r.mass = PI * (r.tn) * ((o.dia === 'out' ? o.D - r.tn : o.D + r.tn)) * 7.85e-3;
        
        /* the pressure that Appendix 1-2 gives the same wall when the design pressure is above 0.385 S E, and whether only that value covers the design pressure */
        k = alt(o.way, r.R, r.t, o.S * o.El); r.alt = k === null ? null : Math.min(k, r.Pl) - (o.ps || 0); r.two = r.alt !== null && r.alt > r.mawp * (1 + 1e-9); r.review = r.two && !r.ok && Pd > 0.385 * o.S * o.El && r.alt >= o.P * E1 && r.t >= Math.max(r.q.l, LEAST[o.least]) * E1;
        if (!isFinite(r.map) || !isFinite(r.mawp)) { return { err: 'The formulas give no pressure for this wall.', need: r.need }; }
        return r;
    }

    /* ── Heads ── ty: 'hemi', 'ell' (a = D ÷ 2h), 'tor' (L, r), 'cone' (al in degrees, r of the knuckle or 0), 'flat' (C, W, hG) ── */
    var FLAT = [['weld', 'Plate welded to the shell, C = 0.33 m', null], ['forg', 'Head and flange forged in one piece, C = 0.17', 0.17], ['full', 'Bolted cover with full face gasket, C = 0.25', 0.25], ['bolt', 'Bolted cover with gasket inside the bolts, C = 0.30', 0.3], ['ring', 'Cover held by a ring, clips or a screwed ring, C = 0.30', 0.3], ['own', 'Entered value', null]];
    var ELL = [[1, 0.5, 0.5], [1.2, 0.37, 0.57], [1.4, 0.29, 0.65], [1.6, 0.24, 0.73], [1.8, 0.2, 0.81], [2, 0.17, 0.9], [2.2, 0.15, 0.99], [2.4, 0.13, 1.08], [2.6, 0.12, 1.18], [2.8, 0.11, 1.27], [3, 0.1, 1.36]];      /* knuckle and crown radius that stand for an ellipse, as a share of D */
    /* the pressure at which the knuckle of a thin head yields or buckles, with the margin of Appendix 1-4(f) */
    function knuckle(D, L, r, t, E, Sy) {
        var q = r / D, C1 = q <= 0.08 ? 9.31 * q - 0.086 : 0.692 * q + 0.605, C2 = q <= 0.08 ? 1.25 : 1.46 - 2.6 * q, a = D / 2 - r, b = L - r;
        if (b <= 0 || a <= 0 || a >= b) { return Infinity; }
        var be = Math.acos(a / b), ph = Math.sqrt(L * t) / r, c = ph < be ? a / Math.cos(be - ph) : a, Re = c + r, z = C2 * Re * (0.5 * Re / r - 1); if (z <= 0) { return Infinity; }
        var Pe = C1 * E * t / r * t / z, Py = Sy * t / z, x = Pe / Py; return (x <= 1 ? 0.6 * Pe : x <= 8.29 ? 0.408 * Py + 0.192 * Pe : 2 * Py) / 1.5;
    }
    /* large end of a cone without a ring: the half apex angle that needs no reinforcement, by P ÷ SE */
    var DEL = [[0.001, 11], [0.002, 15], [0.003, 18], [0.004, 21], [0.005, 23], [0.006, 25], [0.007, 27], [0.008, 28.5], [0.009, 30]];
    function delta(x) { return x <= 0.001 ? 11 * x / 0.001 : along(DEL.map(function (q) { return q[0]; }), DEL.map(function (q) { return q[1]; }), x); }
    /* the geometry of the corroded head for a wall t: D inside, and h, L, r */
    function shape(o, t) {
        if (o.ty === 'flat' && o.fix) { return { D: o.D, D0: o.D }; }          /* the diameter of a gasket reaction or a bolt circle does not change with the wall */
        var D0 = o.dia === 'out' && o.ty !== 'flat' ? o.D - 2 * (t + o.ca) : o.D, g = { D: D0 + 2 * o.ca, D0: D0 };
        if (o.ty === 'ell') { g.h = D0 / (2 * o.a) + o.ca; g.K = (2 + Math.pow(g.D / (2 * g.h), 2)) / 6; } if (o.ty === 'tor') { g.L = o.L + o.ca; g.r = o.r + o.ca; g.M = (3 + Math.sqrt(g.L / g.r)) / 4; }
        if (o.ty === 'cone') { g.c = Math.cos(o.al * PI / 180); g.r = o.r > 0 ? o.r + o.ca : 0; if (g.r) { g.Di = g.D - 2 * g.r * (1 - g.c); g.L = g.Di / (2 * g.c); g.M = (3 + Math.sqrt(Math.max(1, g.L / g.r))) / 4; } } return g;
    }
    var HEM = 0.356;                                                              /* UG-32 holds up to this share of the inside radius, Appendix 1-3 beyond it */
    function headP(o, t) {
        var g = shape(o, t), SE = o.S * o.E, R = g.D / 2, p; if (g.D <= 0) { return Infinity; }
        if (o.ty === 'hemi') { return t <= HEM * R * (1 + 1e-12) ? 2 * SE * t / (R + 0.2 * t) : 2 * SE * Math.log((R + t) / R); }
        if (o.ty === 'ell') { p = 2 * SE * t / (g.K * g.D + 0.2 * t); return Math.min(p, thin(o, g, t)); }
        if (o.ty === 'tor') { p = 2 * SE * t / (g.L * g.M + 0.2 * t); return Math.min(p, thin(o, g, t)); }
        if (o.ty === 'cone') { var Dc = g.r ? g.Di : g.D; p = 2 * SE * t * g.c / (Dc + 1.2 * t * g.c); return g.r ? Math.min(p, 2 * SE * t / (g.L * g.M + 0.2 * t)) : p; }
        /* a cover with its gasket inside the bolts. The bolt load W is entered, or follows the pressure as w for each unit of pressure */
        if (o.w) { return SE * t * t / (g.D * g.D * (o.C + 1.9 * o.w * o.hG / Math.pow(g.D, 3))); }
        return Math.max(0, SE / o.C * (t * t / (g.D * g.D) - (o.W ? 1.9 * o.W * o.hG / (SE * g.D * g.D * g.D) : 0)));
    }
    /* the rules for thin heads count below t ÷ L = 0.002 */
    function thin(o, g, t) {
        var L, r; if (o.ty === 'tor') { L = g.L; r = g.r; } else { var X = ELL.map(function (q) { return q[0]; }), a = Math.min(3, Math.max(1, g.D / (2 * g.h))); r = along(X, ELL.map(function (q) { return q[1]; }), a) * g.D; L = along(X, ELL.map(function (q) { return q[2]; }), a) * g.D; }
        return t / L < 0.002 && o.Sy && o.Em ? knuckle(g.D, L, r, t, o.Em, o.Sy) : Infinity;
    }
    /* depth, inside area and inside volume of a new head */
    function size(o, D) {
        var R = D / 2, s = {}, h, a, b, e, p;
        if (o.ty === 'hemi') { s.h = R; s.A = 2 * PI * R * R; s.V = 2 / 3 * PI * R * R * R; }
        else if (o.ty === 'ell') { h = R / o.a; s.h = h; s.V = 2 / 3 * PI * R * R * h; if (Math.abs(o.a - 1) < 1e-6) { s.A = 2 * PI * R * R; } else if (o.a > 1) { e = Math.sqrt(1 - h * h / (R * R)); s.A = PI * R * R * (1 + (1 - e * e) / e * Math.atanh(e)); } else { e = Math.sqrt(1 - R * R / (h * h)); s.A = PI * R * R * (1 + h / (R * e) * Math.asin(e)); } }
        else if (o.ty === 'tor') { a = R - o.r; b = o.L - o.r; h = o.L - Math.sqrt(Math.max(0, b * b - a * a)); p = Math.asin(Math.min(1, a / b)); s.h = h; var c = o.L * (1 - Math.cos(p)), g = PI / 2 - p; s.A = 2 * PI * o.L * c + 2 * PI * o.r * (a * g + o.r * Math.cos(p)); s.V = PI * c * c * (3 * o.L - c) / 3; var n = 200, i, y, x, dy = o.r * Math.cos(p) / n; for (i = 0; i < n; i++) { y = (i + 0.5) * dy; x = a + Math.sqrt(Math.max(0, o.r * o.r - y * y)); s.V += PI * x * x * dy; } }
        else if (o.ty === 'cone') {
            /* the knuckle turns the section through the angle a about a centre at the radius R − r, and the cone goes on from the radius b to its apex */
            var k = o.r > 0 ? o.r : 0, c0 = R - k, z; a = o.al * PI / 180; z = k * Math.sin(a); b = c0 + k * Math.cos(a); h = b / Math.tan(a); s.h = z + h;
            s.A = PI * b * b / Math.sin(a) + 2 * PI * k * (c0 * a + k * Math.sin(a)); s.V = PI * b * b * h / 3 + PI * (c0 * c0 * z + c0 * k * k * (a + Math.sin(a) * Math.cos(a)) + k * k * z - z * z * z / 3);
        }
        else { s.h = 0; s.A = PI * R * R; s.V = 0; }
        return s;
    }
    /* o: ty with its shape, P, ps, D, dia, S, S0, E, ca, pc (thinning by forming), mm, tn or null, Sy, Em, least, u */
    function head(o) {
        var r = {}, Pd = o.P + (o.ps || 0), f = function (t) { return headP(o, t); };
        r.Pd = Pd;
        /* a cover with its gasket inside the bolts: the pressure pushes on the area inside the gasket, and the gasket needs its own force. Without an entered bolt load the page takes just this sum */
        if (o.bolt) { r.H = PI / 4 * o.D * o.D * Pd; r.w = (r.H + o.Hg) / Pd; o.w = o.W === null || o.W < (r.H + o.Hg) * E1 ? r.w : 0; /* bolts too small: the cover is sized for the load that they need */ r.W = o.W === null ? r.H + o.Hg : o.W; r.Pb = o.W === null ? Infinity : o.W / r.w; r.ts = Math.sqrt(1.9 * o.Ws * o.hG / (o.S0 * o.E * o.D)); }
        /* a hemisphere has two rules that do not meet: each gives its own thickness, and the first that lies within its own range counts */
        if (o.ty === 'hemi') { r.tc = solve(function (t) { var g = shape(o, t).D / 2; return g <= 0 ? Infinity : 2 * o.S * o.E * t / (g + 0.2 * t); }, Pd); r.t2 = solve(function (t) { var g = shape(o, t).D / 2; return g <= 0 ? Infinity : 2 * o.S * o.E * Math.log((g + t) / g); }, Pd); if (r.tc > HEM * shape(o, r.tc).D / 2) { r.tc = r.t2; } } else { r.tc = solve(f, Pd); }
        r.q = Math.max(r.tc, r.ts || 0, LEAST[o.least]); r.seat = r.ts > r.tc && r.ts >= LEAST[o.least]; r.least = Math.max(r.tc, r.ts || 0) < LEAST[o.least]; r.need = nominal(r.q, o); var round = o.dia === 'out' && o.ty !== 'flat'; r.std = plate(r.need, o.u, function (x) { var t = left(x, o); return t > 0 && f(t) >= Pd * E1 && (!round || open(x, o.D)); }); r.tn = o.tn === null ? r.std : o.tn; r.t = left(r.tn, o);
        if (round && !open(r.tn, o.D)) { return { err: 'Twice the nominal thickness is as large as the outside diameter, so the new head has no bore.', bore: true, need: r.need }; }
        if (!(r.t > 0)) { return { err: 'Nothing is left of the wall after the corrosion allowance and the forming.', need: r.need }; }
        r.g = shape(o, r.t); if (r.g.D <= 0) { return { err: 'The wall is thicker than the radius.' }; }
        r.Do = o.dia === 'out' ? o.D : o.D + 2 * r.tn; r.top = f(r.t); var Pb = r.Pb === undefined ? Infinity : r.Pb; r.mawp = Math.min(r.top, Pb) - (o.ps || 0);                 /* a bolt load of zero holds no pressure. Only a head without bolts has no such limit */
         if (!isFinite(r.mawp)) { return { err: 'The formulas give no pressure for this wall.', need: r.need }; } r.held = !o.bolt || r.W >= (r.H + o.Hg) * E1; r.gap = o.ty === 'hemi' && r.t >= r.q * E1 && r.top < Pd * E1; r.ok = r.t >= r.q * E1 && r.mawp >= o.P * E1; r.test = r.held ? 1.3 * Math.max(0, r.mawp) * o.S0 / o.S : 0;
        r.kn = o.ty === 'ell' || o.ty === 'tor' ? thin(o, r.g, r.t) : Infinity; r.s = size(o, r.g.D0); r.mass = (r.s.A * r.tn + (o.ty === 'flat' ? 0 : 0)) * 7.85e-6;
        if (o.ty === 'cone') { r.del = delta(Pd / (o.S * o.E)); }
        r.PT = function (tn) { var t = left(tn, o); return t <= 0 || shape(o, t).D <= 0 || (round && !open(tn, o.D)) ? 0 : Math.min(f(t), Pb) - (o.ps || 0); }; return r;
    }

    /* ── External pressure on a cylinder ── D outside diameter, t wall, L unsupported length ── */
    /* the elastic buckling pressure of a perfect tube with hinged ends under pressure all round, the least over the number of lobes */
    function buckle(D, t, L, E, nu) {
        var R = (D - t) / 2, Z = PI * R / L, best = { P: Infinity, n: 2 }, n, e; for (n = 2; n <= 60; n++) { e = 1 / (n * n - 1 + Z * Z / 2) * (1 / Math.pow(n * n / (Z * Z) + 1, 2) + t * t / (12 * R * R * (1 - nu * nu)) * Math.pow(n * n - 1 + Z * Z, 2)); if (E * t / R * e < best.P) { best = { P: E * t / R * e, n: n }; } }
        return best;
    }
    /* factor A of the chart: the smaller of its equation for short shells and the theoretical buckling of the outside surface with a whole number of lobes, and 1.1 (t ÷ D)² for long shells,
       where the length no longer counts. Against the tabled chart this gives the same value or up to 10 % less */
    function factorA(D, t, L) {
        var q = t / D, l = L / D, s = 0.45 * Math.sqrt(q), a = 1.1 * q * q, b = l > s ? 1.3 * Math.pow(q, 1.5) / (l - s) : 0.1, R = D / 2, Z = PI * R / L, n, m = Infinity;
        for (n = 2; n <= 60; n++) { m = Math.min(m, 1 / (n * n - 1 + Z * Z / 2) * (1 / Math.pow(n * n / (Z * Z) + 1, 2) + t * t / (12 * R * R * 0.91) * Math.pow(n * n - 1 + Z * Z, 2))); }
        return Math.min(0.1, Math.max(a, Math.min(b, m)));
    }
    /* UG-28. B: the factor from the chart of the material, or null for the elastic value A E ÷ 2, which holds up to the share el of the yield strength */
    function ug28(D, t, L, E, B, Sy, S, el) {
        var r = { x: D / t }; r.Lc = Math.min(50 * D, Math.max(0.05 * D, L)); r.A = factorA(D, t, r.Lc);          /* the chart of factor A starts at L ÷ D = 0.05 and ends at 50 */
        r.Be = r.A * E / 2; r.el = r.Be <= el * Sy; r.B = B !== null && !r.el ? Math.min(B, r.Be) : r.Be; r.ok = r.el || B !== null;
        r.P = r.x >= 10 ? 4 * r.B / (3 * r.x) : Math.min((2.167 / r.x - 0.0833) * r.B, 2 * Math.min(2 * S, 0.9 * Sy) / r.x * (1 - 1 / r.x)); return r;
    }
    /* Division 2, 4.4.5 */
    function div2(D, t, L, E, Sy) {
        var r = { x: D / t }, M = L / Math.sqrt(D / 2 * t), C, F, q; r.M = M; C = M >= 2 * Math.pow(r.x, 0.94) ? 0.55 / r.x : M >= 13 ? 1.12 * Math.pow(M, -1.058) : M > 1.5 ? 0.92 / (M - 0.579) : 1; r.C = C; F = 1.6 * C * E / r.x; r.Fhe = F; q = F / Sy;
        r.Fic = q >= 2.439 ? Sy : q > 0.552 ? 0.7 * Sy * Math.pow(q, 0.4) : F; r.FS = r.Fic <= 0.55 * Sy ? 2 : r.Fic >= Sy ? 1.667 : 2.407 - 0.741 * r.Fic / Sy; r.Fha = r.Fic / r.FS; r.P = 2 * r.Fha / r.x; return r;
    }
    /* o: P, D (outside), tn, ca, pc, mm, L (tangent length), hd (depth of a head), nr (rings), Ar (factor A of the ring, or null), E, nu, Sy, S, B, el, way, rh, rt (height and thickness of a flat ring), least, u */
    function outer(o) {
        var r = {}, Ec = o.Ec || o.E; r.Ls = o.L / (o.nr + 1); r.L = r.Ls + (o.nr ? 1 : 2) * o.hd / 3;
        function Pa(t) { if (t <= 0) { return 0; } if (o.way === 'd2') { return div2(o.D, t, r.L, o.E, o.Sy).P; } var q = ug28(o.D, t, r.L, Ec, o.B, o.Sy, o.S, o.el); return q.P; }
        r.tr = Math.max(LEAST[o.least], solve(function (t) { return t >= o.D / 2.2 ? Infinity : Pa(t); }, o.P)); r.need = nominal(r.tr, o); r.std = plate(r.need, o.u, function (x) { return Pa(left(x, o)) >= o.P * E1 && open(x, o.D); }); r.tn = o.tn === null ? r.std : o.tn; r.t = left(r.tn, o);
        if (!open(r.tn, o.D)) { return { err: 'Twice the nominal thickness is as large as the outside diameter, so the new shell has no bore.', bore: true }; }
        if (!(r.t > 0)) { return { err: 'Nothing is left of the wall after the corrosion allowance and the tolerance.' }; } if (r.t >= o.D / 2.2) { return { err: 'The wall is too thick for the methods of this page.' }; }
        r.u = ug28(o.D, r.t, r.L, Ec, o.B, o.Sy, o.S, o.el); r.d2 = div2(o.D, r.t, r.L, o.E, o.Sy); r.th = buckle(o.D, r.t, r.L, o.E, o.nu); r.long = 2 * o.E / (1 - o.nu * o.nu) * Math.pow(r.t / (o.D - r.t), 3); r.yield = o.Sy * r.t / ((o.D - r.t) / 2);
        r.Pa = o.way === 'd2' ? r.d2.P : r.u.P; r.known = o.way === 'd2' || r.u.ok; r.ok = r.known && r.Pa >= o.P * E1 && r.t >= LEAST[o.least] * E1; r.sf = r.th.P / o.P;
        r.PT = function (tn) { return open(tn, o.D) ? Pa(left(tn, o)) : 0; };
        r.PL = function (L, k) { return k === 'th' ? buckle(o.D, r.t, L, o.E, o.nu).P : o.way === 'd2' ? div2(o.D, r.t, L, o.E, o.Sy).P : ug28(o.D, r.t, L, Ec, o.B, o.Sy, o.S, o.el).P; };
        /* the longest unsupported length for the design pressure */
        var a = 0.02 * o.D, b = 60 * o.D, i, m; if (r.PL(b) >= o.P) { r.Lx = Infinity; } else if (r.PL(a) < o.P) { r.Lx = 0; } else { for (i = 0; i < 60; i++) { m = Math.sqrt(a * b); if (r.PL(m) >= o.P) { a = m; } else { b = m; } } r.Lx = a; }
        if (o.nr) {
            /* stiffening ring, UG-29: a flat bar on edge. Is: the ring alone, Ic: together with the shell beside it. A ring carries half of the distance to the line of support on each side.
               The last line of support is a third of the depth of the head beyond the tangent line, which one ring has on both sides and an end ring on one */
            var g = { As: o.rh * o.rt, L: r.Ls + (o.nr > 1 ? 1 : 2) * o.hd / 6 }, w = Math.min(1.1 * Math.sqrt(o.D * r.t), g.L), Sh = w * r.t, c; g.B = 0.75 * o.P * o.D / (r.t + g.As / g.L); g.el = g.B <= o.el * o.Sy; g.w = w;
            g.Ae = 2 * g.B / Ec; g.A = g.el ? g.Ae : o.Ar ? Math.max(o.Ar, g.Ae) : NaN; g.known = g.el || !!o.Ar;          /* factor A of the ring for B: the straight part of the chart, or the value that was read from it */
            g.Is = o.D * o.D * g.L * (r.t + g.As / g.L) * g.A / 14; g.Ic = o.D * o.D * g.L * (r.t + g.As / g.L) * g.A / 10.9;
            g.I = o.rt * Math.pow(o.rh, 3) / 12; c = g.As * (r.t + o.rh) / 2 / (g.As + Sh); g.I2 = g.I + g.As * Math.pow((r.t + o.rh) / 2 - c, 2) + w * Math.pow(r.t, 3) / 12 + Sh * c * c; g.ok = g.known && (g.I >= g.Is * E1 || g.I2 >= g.Ic * E1); g.use = Math.min(g.Is / g.I, g.Ic / g.I2); g.sl = o.rh / o.rt; r.g = g;
        }
        return r;
    }

    window.VESSEL = { MAT: MAT, mat: mat, at: at, EFF: EFF, PLATE: PLATE, plate: plate, LEAST: LEAST, left: left, nominal: nominal, shell: shell, shellP: shellP, shellL: shellL, FLAT: FLAT, head: head, headP: headP, shape: shape, knuckle: knuckle, delta: delta, size: size, buckle: buckle, factorA: factorA, ug28: ug28, div2: div2, outer: outer };
})();
