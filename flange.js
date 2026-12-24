/* flange.js – pipe flanges: the dimensions of a standard flange with its mass, and the design of a bolted flange with a gasket inside the bolts after
   ASME VIII Division 1, Appendix 2, with its shape factors worked out from the shell and plate equations. mm, N, MPa, kg. Shared code: flange-data.js. */
(function () {
    'use strict';
    var PI = Math.PI, F = window.FLANGEDATA, E = 1 - 1e-9;

    /* ── Standard flanges ── */
    var STD = {
        asme: { n: 'ASME B16.5', cls: [['150', 'Class 150'], ['300', 'Class 300'], ['600', 'Class 600'], ['900', 'Class 900'], ['1500', 'Class 1500'], ['2500', 'Class 2500']], types: ['wn', 'so', 'bl'] },
        en: { n: 'EN 1092-1', cls: [['6', 'PN 6'], ['10', 'PN 10'], ['16', 'PN 16'], ['25', 'PN 25'], ['40', 'PN 40'], ['63', 'PN 63'], ['100', 'PN 100']], types: ['wn', 'pl', 'bl'] },
        as: { n: 'AS 2129 and AS 4087', cls: [['D', 'Table D'], ['E', 'Table E'], ['F', 'Table F'], ['H', 'Table H'], ['16', 'PN 16, AS 4087'], ['21', 'PN 21, AS 4087'], ['35', 'PN 35, AS 4087']], types: ['pl', 'bl'] }
    };
    var TYPE = { wn: 'Welding neck', so: 'Slip-on with hub', pl: 'Plate', bl: 'Blind' };
    /* the pressure in MPa a class carries when cold: ASME for carbon steel of group 1.1 up to 38 °C, the others by their name */
    var RATE = { asme: { 150: 1.96, 300: 5.11, 600: 10.21, 900: 15.32, 1500: 25.53, 2500: 42.55 }, en: { 6: 0.6, 10: 1, 16: 1.6, 25: 2.5, 40: 4, 63: 6.3, 100: 10 }, as: { D: 0.7, E: 1.4, F: 2.1, H: 3.5, 16: 1.6, 21: 2.1, 35: 3.5 } };
    function rows(std, cls) { return F[{ asme: 'ASME', en: 'EN', as: 'AS' }[std]][cls] || []; }
    /* the sizes that a standard lists in a class for a type: [id, name] */
    function sizes(std, cls, type) {
        return rows(std, cls).filter(function (r) { return std === 'asme' ? type !== 'so' || r[9] !== null : std === 'en' ? type === 'wn' || r[type === 'pl' ? 11 : 12] !== null : true; })
            .map(function (r) { return std === 'asme' ? [String(r[1]), 'NPS ' + r[0] + ' (DN ' + r[1] + ')'] : [String(r[0]), 'DN ' + r[0]]; });
    }
    /* thread of an inch bolt from its hole, 1/8 in smaller */
    function inch(x) { var w = Math.floor(x + 1e-9), n = Math.round((x - w) * 16), d = 16; while (n && n % 2 === 0) { n /= 2; d /= 2; } return (w ? w + (n ? ' ' : '') : '') + (n ? n + '/' + d : ''); }
    /* one flange. wall: the wall of the pipe for the bore of a welding neck flange, or null for the usual one */
    function get(std, cls, dn, type, wall) {
        var r = rows(std, cls).filter(function (q) { return String(std === 'asme' ? q[1] : q[0]) === String(dn); })[0], o, p;
        if (!r) { return null; }
        if (std === 'asme') {
            p = F.PIPE[r[0]]; var IN = function (x) { return Math.round(x * 254000) / 10000; }; o = { name: 'NPS ' + r[0], dn: r[1], D: IN(r[2]), t: IN(r[3]), K: IN(r[4]), n: r[5], hole: IN(r[6]), bolt: inch(r[6] - 0.125) + ' in', bd: IN(r[6] - 0.125), hub: IN(r[7]), H: IN(r[type === 'so' ? 9 : 8]), od: IN(p[0]), w: IN(p[1]), rf: IN(p[2]), f: IN(+cls <= 300 ? 0.0625 : 0.25), bs: IN(p[3]) };
        } else if (std === 'en') {
            p = F.PIPE_EN[r[0]]; o = { name: 'DN ' + r[0], dn: r[0], D: r[1], K: r[2], n: r[3], hole: F.HOLE[r[4]], bolt: 'M' + r[4], bd: r[4], t: type === 'pl' ? r[11] : type === 'bl' ? r[12] : r[5], H: r[6], hub: r[7], rf: r[8], f: r[9], w: r[10], od: p[0], bs: p[1] };
            o.t = type === 'pl' ? o.t : o.t - o.f;                                                  /* EN gives the thickness with the raised face. t is without it, as in ASME */
            if (type === 'pl') { o.f = 0; } o.H -= o.f;
        } else {
            p = F.PIPE_AS[r[0]]; o = { name: 'DN ' + r[0], dn: r[0], D: r[1], K: r[2], n: r[3], hole: r[4], bolt: 'M' + { 14: 12, 18: 16, 22: 20, 26: 24, 30: 27, 33: 30, 36: 33 }[r[4]], bd: { 14: 12, 18: 16, 22: 20, 26: 24, 30: 27, 33: 30, 36: 33 }[r[4]], t: r[5], f: 0, od: p[0], bs: p[1] };
        }
        o.type = type; o.std = std; o.cls = cls; o.inc = std === 'en';                            /* inc: thickness and height are measured from the raised face */
        o.bore = type === 'bl' ? 0 : type === 'wn' ? o.od - 2 * (wall === null || wall === undefined ? o.w : wall) : o.bs;
        o.wall = type === 'wn' ? (o.od - o.bore) / 2 : null;
        if (type === 'bl' || type === 'pl') { o.H = o.t; o.hub = null; }
        var q = PI / 4, V = q * (o.D * o.D - o.bore * o.bore) * o.t - o.n * q * o.hole * o.hole * o.t, h = o.H - o.t, e;
        if (o.f) { V += q * (o.rf * o.rf - o.bore * o.bore) * o.f; }
        if (type === 'wn') { e = Math.min(0.3 * h, Math.max(6, 0.04 * o.od)); o.he = e; V += PI / 12 * (o.hub * o.hub + o.hub * o.od + o.od * o.od) * (h - e) + q * o.od * o.od * e - q * o.bore * o.bore * h; }     /* a cone and a short straight end at the weld */
        if (type === 'so') { V += q * (o.hub * o.hub - o.bore * o.bore) * h; }
        o.T = o.t + (o.inc ? o.f : 0); o.Y = o.H + (o.inc ? o.f : 0); o.V = V; o.gap = PI * o.K / o.n; o.rate = RATE[std][cls];
        return o;
    }

    /* ── Shape factors of Appendix 2 for an integral flange: F, V and f from the bending of a tapered hub that runs into a long cylinder. γ = thickness ÷ g0 falls in a
       straight line from g1/g0 at the ring to 1 at the end of the hub, s = length ÷ √(B g0), Poisson ratio 0.3 ── */
    function hub(h, g1, g0, B) {
        var h0 = Math.sqrt(B * g0), S = Math.max(1e-6, h / h0), a = g1 / g0, n = Math.max(40, Math.ceil(S * 200)), ds = S / n, b = 1.8178367, i, j, k;
        if (a <= 1 + 1e-9 || h <= 0) { return { F: 0.908920, V: 0.550103, f: 1, h0: h0 }; }
        function gm(s) { return a - (a - 1) * Math.min(1, s / S); }
        /* y: deflection, slope, moment γ³w″, shear (γ³w″)′ */
        function d(s, y) { var g = gm(s); return [y[1], y[2] / (g * g * g), y[3], -43.68 * g * y[0]]; }
        function add(y, u, c) { return y.map(function (v, q) { return v + u[q] * c; }); }
        var end = [[0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]].map(function (y) {
            for (i = 0; i < n; i++) { var s = i * ds, k1 = d(s, y), k2 = d(s + ds / 2, add(y, k1, ds / 2)), k3 = d(s + ds / 2, add(y, k2, ds / 2)), k4 = d(s + ds, add(y, k3, ds)); y = y.map(function (v, q) { return v + ds / 6 * (k1[q] + 2 * k2[q] + 2 * k3[q] + k4[q]); }); }
            return y;
        });
        /* the end of the hub meets a long cylinder: two conditions on the slope and the shear at the ring, for a moment of 1 there */
        var A = end.map(function (y) { return [y[2] + 2 * b * y[1] + 2 * b * b * y[0], y[3] - 2 * b * b * y[1] - 4 * b * b * b * y[0]]; });
        k = A[0][0] * A[2][1] - A[2][0] * A[0][1]; i = (-A[1][0] * A[2][1] + A[2][0] * A[1][1]) / k; j = (-A[0][0] * A[1][1] + A[1][0] * A[0][1]) / k;
        var m0 = end[1][2] + i * end[0][2] + j * end[2][2];
        return { F: Math.abs(j) / 2, V: 2 * Math.abs(i), f: Math.max(1, Math.abs(m0) * a * a), h0: h0 };
    }
    /* factors of the ring by K = outside ÷ inside diameter */
    function ring(K) {
        var k2 = K * K, l = Math.log(K) / Math.LN10;
        return { K: K, T: (k2 * (1 + 8.55246 * l) - 1) / ((1.0472 + 1.9448 * k2) * (K - 1)), U: (k2 * (1 + 8.55246 * l) - 1) / (1.36136 * (k2 - 1) * (K - 1)), Y: (0.66845 + 5.7169 * k2 * l / (k2 - 1)) / (K - 1), Z: (k2 + 1) / (k2 - 1) };
    }
    /* the stresses in a flange of thickness t under a moment M. o: type 'int' | 'loose', A, B, g0, g1, h, E, x (shape factors), S (allowable stress) */
    function stress(o, t, M, Sf, E) {
        var r = ring(o.A / o.B), q = {};
        if (o.type === 'loose') {
            q.SH = 0; q.SR = 0; q.ST = r.Y * M / (t * t * o.B); q.J = 109.4 * M / (E * t * t * t * Math.log(r.K) * 0.2);
        } else {
            var x = o.x, e = x.F / x.h0, d = r.U / x.V * x.h0 * o.g0 * o.g0, L = (t * e + 1) / r.T + t * t * t / d;
            q.e = e; q.d = d; q.L = L; q.SH = x.f * M / (L * o.g1 * o.g1 * o.B); q.SR = (1.33 * t * e + 1) * M / (L * t * t * o.B); q.ST = r.Y * M / (t * t * o.B) - r.Z * q.SR;
            q.J = 52.14 * x.V * M / (L * E * o.g0 * o.g0 * 0.3 * x.h0);
        }
        q.C = (q.SH + Math.max(q.SR, q.ST)) / 2;
        /* share used of each limit */
        q.u = { SH: q.SH / (1.5 * Sf), SR: q.SR / Sf, ST: q.ST / Sf, C: q.C / Sf, J: q.J };
        q.max = Math.max(q.u.SH, q.u.SR, q.u.ST, q.u.C, q.u.J); q.by = Object.keys(q.u).filter(function (k) { return q.u[k] === q.max; })[0];
        return q;
    }
    /* o: type, A, B, C, t, g0, g1, h, P, FA, ME (N·mm), Sfo, Sfa (allowable stress hot and cold), Eo, Ea, Gi, Go, m, y, n, d (bolt), Ar (root area of a bolt), Sb, Sa */
    function loads(o, P) {
        var r = {}, wide;
        r.N = (o.Go - o.Gi) / 2; r.b0 = r.N / 2; wide = r.b0 > 6.35; r.b = wide ? 2.52 * Math.sqrt(r.b0) : r.b0; r.G = wide ? o.Go - 2 * r.b : (o.Go + o.Gi) / 2;
        r.Pe = 4 * o.FA / (PI * r.G * r.G) + 16 * o.ME / (PI * r.G * r.G * r.G); r.Pt = P + r.Pe;                       /* axial force and moment of the pipe as an equivalent pressure */
        r.H = PI / 4 * r.G * r.G * r.Pt; r.Hp = 2 * PI * r.b * r.G * o.m * P; r.W1 = r.H + r.Hp; r.W2 = PI * r.b * r.G * o.y;
        r.Am1 = r.W1 / o.Sb; r.Am2 = r.W2 / o.Sa; r.Am = Math.max(r.Am1, r.Am2); r.Ab = o.n * o.Ar; r.W = (r.Am + r.Ab) * o.Sa / 2;
        r.HD = PI / 4 * o.B * o.B * r.Pt; r.HT = r.H - r.HD; r.HG = r.W1 - r.H; r.hG = (o.C - r.G) / 2;
        if (o.type === 'loose') { r.hD = (o.C - o.B) / 2; r.hT = (r.hD + r.hG) / 2; } else { r.R = (o.C - o.B) / 2 - o.g1; r.hD = r.R + o.g1 / 2; r.hT = (r.R + o.g1 + r.hG) / 2; }
        r.pitch = PI * o.C / o.n; r.chord = o.C * Math.sin(PI / o.n);
        r.M1 = r.HD * r.hD + r.HT * r.hT + r.HG * r.hG; r.M2 = r.W * r.hG;
        return r;
    }
    function run(o, P, t) {
        var r = loads(o, P); r.lim = 2 * o.d + t; r.kb = Math.max(1, Math.sqrt(r.pitch / r.lim));                      /* wide bolt spacing raises the moment */
        r.Mo = r.M1 * r.kb; r.Ms = r.M2 * r.kb; r.o = stress(o, t, r.Mo, o.Sfo, o.Eo); r.a = stress(o, t, r.Ms, o.Sfa, o.Ea); r.use = Math.max(r.o.max, r.a.max); return r;
    }
    function calc(o) {
        if (!(o.A > o.C && o.C > o.Go && o.Go > o.Gi)) { return { err: 'The diameters must grow from the gasket to the bolt circle and the outside of the flange.' }; }
        if (o.hole && o.C * Math.sin(PI / o.n) <= o.hole) { return { err: 'overlap', chord: o.C * Math.sin(PI / o.n), most: Math.floor(PI / Math.asin(Math.min(1, o.hole / o.C)) - 1e-9) }; }
        if (o.Gi < o.B - 1e-6) { return { err: 'The inside diameter of the gasket must be at least the bore of the flange.' }; }
        o.x = o.type === 'loose' ? null : hub(o.h, o.g1, o.g0, o.B);
        var r = run(o, o.P, o.t), i, a, b, m; r.x = o.x; r.k = ring(o.A / o.B);
        /* thickness at which the highest share just reaches 1 */
        a = 0.5; b = 1; while (run(o, o.P, b).use > 1 && b < 1e5) { a = b; b *= 1.6; }
        for (i = 0; i < 60; i++) { m = (a + b) / 2; if (run(o, o.P, m).use > 1) { a = m; } else { b = m; } } r.ts = b;
        /* the thickness that lets the bolts stand this far apart: pitch up to 2 d + 6 t ÷ (m + 0.5) */
        r.tp = Math.max(0, (r.pitch - 2 * o.d) * (o.m + 0.5) / 6); r.tr = Math.max(r.ts, r.tp); r.far = 2 * o.d + 6 * o.t / (o.m + 0.5); r.gap = r.pitch <= r.far / E;
        r.fits = function (t) { return run(o, o.P, t).use <= 1 / E && r.pitch <= (2 * o.d + 6 * t / (o.m + 0.5)) / E; };
        /* pressure at which the flange or the bolts reach their limit */
        function ok(P) { var q = run(o, P, o.t); return q.o.max <= 1 && q.a.max <= 1 && q.Ab >= q.Am; }
        if (!ok(0)) { r.Pmax = 0; } else { a = 0; b = Math.max(1, o.P); while (ok(b) && b < 1e4) { a = b; b *= 2; } for (i = 0; i < 60; i++) { m = (a + b) / 2; if (ok(m)) { a = m; } else { b = m; } } r.Pmax = a; }
        r.bolts = r.Ab >= r.Am * E; r.close = r.pitch / o.d; r.ok = r.bolts && r.use <= 1 / E; r.half = o.hole ? (o.C - o.hole) / 2 >= o.Go / 2 - 1e-6 : true;
        return r;
    }
    window.FLANGE = { STD: STD, TYPE: TYPE, sizes: sizes, rows: rows, get: get, hub: hub, ring: ring, stress: stress, loads: loads, run: run, calc: calc };
})();
