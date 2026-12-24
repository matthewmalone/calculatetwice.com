/* coil-springs.js – the Compression, Extension and Torsion Spring pages: the calculation and drawings. */
/* ── Calculation ── design of cylindrical helical springs of round wire: compression, extension and torsion springs, in metric
   (mm, N, N·m, MPa, kg, J, °C) or inch units (in, lb, lb·ft, ksi, lb, ft·lb, °F), each with its own material tables
   (coil-springs-compression-data.js, coil-springs-extension-data.js or coil-springs-torsion-data.js: strength by wire diameter for cold formed springs, allowed stress
   by wire diameter for hot formed springs). The spring's working cycle, its checks for strength, fatigue, buckling, limit
   length, hooks and legs, and the search for springs that meet a wanted working cycle within its tolerances. */
(function () {
    'use strict';
    var DATA = window.SPRD_DATA;
    var PI = Math.PI;
    function fin(x) { return typeof x === 'number' && isFinite(x); }
    /* a size, stress or number of coils the design picks, to n decimal places, half away from zero; the results themselves
       are not rounded */
    function roundTo(x, n) { var m = Math.pow(10, n || 0), a = Math.abs(x) * m, r = Math.floor(a + 0.5 + 1e-9); return (x < 0 ? -r : r) / m; }
    function log10(x) { return Math.log(x) / Math.LN10; }

    /* ── Units: the factors that differ between metric and inch springs ── */
    function units(u) {
        var si = u !== 'imp';
        return { si: si, u: si ? 'si' : 'imp', S: si ? 1 : 1000, Mf: si ? 1000 : 12, Wd: si ? 2000 : 24, mass: si ? 4e9 : 4 * 1728, Tb: si ? 20 : 68,
            dSmall: si ? 0.5 : 0.02,
            tS: si ? [100, 5000, 20000] : [200, 9000, 36000], tF: si ? [100, 4000, 15000] : [200, 7000, 27000] };
    }
    /* limits of the spring's sizes */
    var LIM = {
        comp: { si: { cmin: 4, cmax: 16, Demax: 350, LDmin: 1, LDmax: 10, Lmax: 1000, tDmin: 0.3, tDmax: 0.6, tdmin: 1.5, nmin: 2 },
            imp: { cmin: 4, cmax: 16, Demax: 14, LDmin: 1, LDmax: 10, Lmax: 40, tDmin: 0.3, tDmax: 0.6, tdmin: 1.5, nmin: 2 } },
        tens: { si: { cmin: 4, cmax: 16, Demax: 350, LDmin: 1, LDmax: 15, Lmax: 1500, tDmin: 0.2, tDmax: 0.4, nmin: 3 },
            imp: { cmin: 4, cmax: 16, Demax: 14, LDmin: 1, LDmax: 15, Lmax: 60, tDmin: 0.2, tDmax: 0.4, nmin: 3 } },
        tors: { si: { cmin: 4, cmax: 16, Demax: 350, LDmax: 10, Lmax: 800, tDmin: 0.3, tDmax: 0.5, nmin: 1.5 },
            imp: { cmin: 4, cmax: 16, Demax: 14, LDmax: 10, Lmax: 30, tDmin: 0.3, tDmax: 0.5, nmin: 1.5 } }
    };
    var LIFE = [1e5, 2.5e5, 5e5, 7.5e5, 1e6, 2.5e6, 5e6, 7.5e6, 1e7];
    /* safety factor for fatigue by the kind of service (rows) and the material's suitability for fatigue (columns) */
    var SERVF = { comp: [[1.05, 1.1, 1.15, 1.2, 1.3], [1.1, 1.15, 1.2, 1.25, 1.4], [1.15, 1.2, 1.25, 1.35, 1.5]],
        tors: [[1.05, 1.1, 1.15, 1.2, 1.25], [1.1, 1.15, 1.2, 1.25, 1.35], [1.15, 1.2, 1.25, 1.35, 1.45]] };
    SERVF.tens = SERVF.comp;
    var ITER = { comp: [1e5, 5e5, 1e6, 5e6], tens: [1e5, 5e5, 1e6, 5e6], tors: [5e4, 1e5, 5e5, 1e6] };
    /* compression spring ends: end coils and ground coils */
    var ENDS = [[0, 0], [1, 1], [2, 0], [2, 1], [2, 1]];
    /* buckling: the factor of the seating, and the compression allowed (% of L0) against ν L0 ÷ D */
    var SEAT = [2, 1, 1, 0.7, 0.5, 0];
    var BUCK = [[0, 2.633, 2.7, 2.8, 3, 3.4, 3.7, 4, 4.3, 4.6, 5, 5.4, 6, 7, 8, 9, 10, 11, 12, 1000], [80, 80, 60, 50, 42, 30, 24, 20, 17, 14.5, 12, 10, 8, 6, 4.5, 3.5, 2.7, 2.2, 2, 2]];
    function buckling(r) {
        if (r < BUCK[0][1]) { return 100; }
        for (var i = 1; i < BUCK[0].length; i++) {
            var x2 = BUCK[0][i], y2 = BUCK[1][i];
            if (r === x2) { return y2; }
            if (r < x2) { var x1 = BUCK[0][i - 1], y1 = BUCK[1][i - 1], v = y1 - (y1 - y2) * (r - x1) / (x2 - x1); return Math.min(y1, Math.max(y2, v)); }
        }
        return 2;
    }
    /* extension spring ends: end coils of each kind of hook (A to P) */
    var HOOKNC = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4, 4, 8, 6, 0];

    /* the modulus at a temperature as a share of its value at 20 °C, by material group: the fall in % for each band of
       temperature (below −30 °C, then 20–100, 100–200, 200–300, 300–450, 450–600, 600–800 and above 800 °C), each given
       as the temperature rise for 1% */
    var MOD_BANDS = { 1: [36, 34, 32, 31, 15, 7, 9, 13], 2: [36, 33, 31, 30, 15, 7, 9, 13], 4: [34, 33, 33, 32, 16, 9, 10, 14], 5: [35, 32, 32, 31, 24, 17, 9, 14], 6: [34, 31, 31, 30, 24, 18, 9, 14],
            7: [35, 34, 32, 30, 15, 7, 8, 13], 8: [35, 34, 33, 31, 15, 7, 10, 13], 10: [35, 34, 33, 31, 15, 7, 10, 13], 11: [38, 26, 31, 37, 24, 9, 10, 14], 12: [38, 24, 30, 36, 26, 8, 9, 14],
            15: [30, 33, 36, 39, 22, 7, 10, 14], 17: [32, 32, 28, 24, 26, 7, 10, 14], 19: [31, 31, 30, 26, 26, 22, 18, 21], 21: [40, 48, 38, 30, 28, 22, 14, 16], 23: [45, 58, 40, 20, 24, 22, 14, 16],
            24: [45, 58, 40, 20, 24, 22, 14, 16], 26: [38, 30, 28, 29, 27, 24, 16, 18], 31: [22, 18, 14, 8, 5, 8, 10, 14], 33: [37, 32, 30, 22, 15, 6, 8, 12], 34: [37, 32, 30, 22, 15, 6, 8, 12],
            35: [32, 34, 41, 45, 35, 27, 18, 20], 37: [32, 22, 18, 17, 15, 13, 11, 15], 39: [24, 9, 6, 4, 7, 12, 14, 14], 40: [24, 13, 11, 8, 4, 8, 12, 16], 41: [36, 50, 50, 36, 16, 7, 5, 8],
            42: [28, 34, 36, 32, 28, 26, 24, 28], 46: [30, 32, 34, 32, 32, 30, 19, 22] };
    var MOD_DEFAULT = [36, 32, 26, 21, 17, 13, 10, 12];
    function modulusFactor(group, t) {
        var b = MOD_BANDS[group] || MOD_DEFAULT, edges = [20, 100, 200, 300, 450, 600, 800], drop = 0, i;
        t = Math.max(-200, Math.min(1000, t));
        if (t < -30) { drop = (t + 30) / b[0] + (-30 - 20) / b[1]; }
        else {
            for (i = 0; i < 7; i++) {
                var lo = edges[i], hi = i < 6 ? edges[i + 1] : Infinity;
                if (t > lo || i === 0) { drop += (Math.min(t, hi) - lo) / b[i + 1]; if (t <= hi) { break; } }
            }
        }
        return 1 - Math.max(-25, Math.min(95, drop)) / 100;
    }
    function modulusAt(group, U, E20, T) { return E20 * modulusFactor(group, U.si ? T : (T - 32) / 1.8); }

    /* ── Materials ── */
    function tables(u, prod) { var d = DATA[u === 'imp' ? 'imp' : 'si']; return d[prod === 2 ? 'hot' : 'cold']; }
    function standards(u, prod) { return tables(u, prod).tabs.map(function (t) { return t.std; }); }
    function materials(u, prod, std) { var t = tables(u, prod).tabs[std]; return t ? t.mats.map(function (m) { return m.n; }) : []; }
    /* a material: its values, the table's wire diameters, and its strength (allowed stress for hot formed springs) by
       diameter: each pair holds for wires up to its diameter, the last (no diameter) for anything larger */
    function material(st) {
        var P = tables(st.u, st.prod), T = P.tabs[st.std] || P.tabs[0], r = T.mats[st.mat] || T.mats[0], diam = T.diam || P.diam;
        var m = { name: r.n, dmin: r.dmin, dmax: r.dmax, cmin: r.cmin, cmax: r.cmax, R1: r.R1, R2: r.R2, R3: r.R3, E: r.E, G: r.G, rho: r.rho, Sumin: r.Sumin,
            fat: r.fat || 1, str: r.str || 1, cor: r.cor || 1, TS: r.TS, group: r.group, hot: st.prod === 2, diam: diam };
        var last = r.su.length && r.su[r.su.length - 1][0] === null ? r.su[r.su.length - 1][1] : 0;
        m.su = function (d) { for (var i = 0; i < r.su.length; i++) { if (r.su[i][0] === null || d <= r.su[i][0]) { return r.su[i][1]; } } return 0; };
        var mx = last; r.su.forEach(function (q) { if (q[1] > mx) { mx = q[1]; } }); m.suMax = mx; m.suLast = last;
        /* the standard wires for this material */
        m.wires = diam.filter(function (d) { return d >= m.dmin - 1e-9 && d <= m.dmax + 1e-9; });
        if (st.own) {
            if (st.own.mod > 0) { if (DATA.kind === 'tors') { m.E = st.own.mod; } else { m.G = st.own.mod; } }
            if (st.own.rho > 0) { m.rho = st.own.rho; }
            if (st.own.su > 0) { var s = st.own.su; m.su = function () { return s; }; m.suMax = s; m.suLast = s; m.Sumin = Math.min(m.Sumin, s); m.own = true; }
        }
        return m;
    }
    /* the strengths of the material for a wire d: R1 is the ratio of the allowed stress (shear for compression and extension
       springs, bending for torsion springs), R2 and R3 the ratios of the endurance limit (plain and shot peened; for extension
       springs R3 is the ratio of the allowed bending stress in the hooks) */
    function strength(m, U, st, d, kind) {
        var suD = m.su(d), su = !m.hot && suD < m.Sumin ? m.Sumin : suD, suSmall = m.su(U.dSmall), suFat = suSmall < m.Sumin ? su : suSmall;
        var r1 = m.hot ? 1 : m.R1, o = {};
        o.Su = m.hot ? m.Sumin : su;
        o.tA = su * r1;
        if (kind === 'tens') { o.sA = su * m.R3; }
        var rf = kind !== 'tens' && st.peened === 2 ? m.R3 : m.R2;
        o.te = (d < U.dSmall ? suFat : su) * rf;
        /* fatigue strength for a finite life: a line in log scales through 0.48 Su (0.8 Su in bending) at 10^3.5 cycles and the
           endurance limit at 10^7 */
        var k = kind === 'tors' ? 0.8 : 0.48, N = LIFE[(st.life || 9) - 1];
        o.expB = log10(k * o.Su / o.te) / -3.5; o.expC = log10(Math.pow(k * o.Su, 2) / o.te);
        o.tf = N > 7.5e6 ? o.te : Math.pow(N, o.expB) * Math.pow(10, o.expC);
        o.Sus = kind === 'tors' ? o.Su : 0.8 * o.Su;
        return o;
    }
    /* safety factor from the working conditions: service, temperature and surroundings */
    function tempFactor(T, TS, f) { return T > TS ? (TS > f[0] ? 1 + (T - TS) / f[1] + (TS - f[0]) / f[2] : 1 + (T - TS) / f[1]) : (T > f[0] ? 1 + (T - f[0]) / f[2] : 1); }
    function safetyAuto(kind, m, U, st) {
        var env = st.env || 1, mode = st.mode || 1, modeF = st.modeF || 1;
        var V = kind === 'tors' ? 1 + (mode - 1) * 0.05 + ((st.dir || 1) - 1) * 0.05 : 1.05 + (mode - 1) * 0.1;
        var s = V * tempFactor(st.T, m.TS, U.tS) * (1 + (env - 1) * (m.cor * env - 2) / 250);
        var Vf = SERVF[kind][modeF - 1][m.fat - 1] + (kind === 'tors' ? ((st.dir || 1) - 1) * 0.05 + (2 - (st.type || 1)) * 0.05 : 0);
        var f = Vf * tempFactor(st.T, m.TS, U.tF) * (1 + (env - 1) * (m.cor * (env + 5) - 5) / 200);
        return { ss: s, sf: f };
    }
    /* curvature corrections of the stress in the coils */
    function corrShear(t, c) { return t === 4 ? (c + 0.2) / (c - 1) : t === 3 ? (c + 0.5) / (c - 0.75) : t === 2 ? 1 + 0.5 / c : 1; }
    function corrShearF(t, c) { return t === 4 ? (c + 0.2) / (c - 1) : t === 3 ? 1 + 5 / (4 * c) + 7 / (8 * c * c) + 1 / (c * c * c) : t === 2 ? (c + 0.5) / (c - 0.75) : (4 * c - 1) / (4 * c - 4) + 0.615 / c; }
    function corrBend(t, c) { return t === 4 ? c / (c - 0.75) : t === 3 ? 1 + 0.87 / c + 0.642 / (c * c) : t === 2 ? (c + 0.07) / (c - 0.75) : (4 * c * c - c - 1) / (4 * c * (c - 1)); }
    /* the endurance of the working cycle: the highest stress allowed with the ratio of the minimum to the maximum stress */
    function fatigueMax(cap, tf, Su, ratio, U) { return Math.min(cap, tf / (1 - ((Su - tf) / Su) * ratio)); }
    /* the minimum standard wire that carries a load (shear) or torque (bending) at a mean diameter with the safety factor */
    function minWire(m, U, kind, F8, D, ss, corr) {
        var ws = m.wires, i, r1 = m.hot ? 1 : m.R1;
        for (i = 0; i < ws.length; i++) {
            var d = ws[i], su = m.su(d); if (!(su > 0)) { continue; }
            var allow = su * r1 / ss, s = kind === 'tors' ? 32 * U.Mf * F8 * corrBend(corr, D / d) / (PI * U.S * d * d * d) : 8 * D * F8 * corrShear(corr, D / d) / (PI * U.S * d * d * d);
            if (s <= allow) { return d; }
        }
        return null;
    }
    function nextWire(m, d) { for (var i = 0; i < m.wires.length; i++) { if (m.wires[i] >= d - 1e-9) { return m.wires[i]; } } return null; }
    function roundN(n, div) {
        n = div === 1 ? roundTo(n, 0) : div === 2 ? Math.floor(n) + roundTo(4 * (n - Math.floor(n)), 0) / 4 : div === 3 ? Math.floor(n) + roundTo(2 * (n - Math.floor(n)), 0) / 2 : div === 4 ? roundTo(n, 1) : roundTo(n, 2);
        return n < 1 ? 1 : n;
    }
    function base(kind, st) {
        var U = units(st.u), m = material(st), o = { U: U, m: m, L: LIM[kind][U.u] };
        o.Gt = modulusAt(m.group, U, kind === 'tors' ? m.E : m.G, st.T);
        var sa = safetyAuto(kind, m, U, st); o.ssAuto = sa.ss; o.sfAuto = sa.sf;
        o.ss = st.ss > 0 ? st.ss : sa.ss; o.sf = st.sf > 0 ? st.sf : sa.sf;
        o.fatigue = st.load === 2;
        return o;
    }
    function check(o, ok, key, text) { o.checks.push({ ok: !!ok, key: key, text: text }); }

    /* ═══ Compression springs. st: F1, F8, D, d, n, L0, ends 1-5 (nC, nG for 5), seat 1-6, Fx, Lx ═══ */
    function comp(st) {
        var o = base('comp', st), U = o.U, m = o.m, L = o.L, S = U.S, G = o.Gt;
        var F1 = st.F1, F8 = st.F8, D = st.D, d = st.d, n = st.n, L0 = st.L0;
        var e = ENDS[(st.ends || 4) - 1]; o.nC = st.ends === 5 && fin(st.nC) ? st.nC : e[0]; o.nG = st.ends === 5 && fin(st.nG) ? st.nG : e[1];
        o.s = strength(m, U, st, d, 'comp');
        o.c = D / d; o.De = D + d; o.Di = D - d;
        o.dmin = Math.max(m.dmin, D / L.cmax); o.dmax = Math.min(D / L.cmin, m.dmax);
        o.k = S * G * Math.pow(d, 4) / (8 * n * D * D * D);
        o.L9 = (n + o.nC + 1 - o.nG) * d; o.s9 = L0 - o.L9;
        o.tmin = Math.max(L.tDmin * D, L.tdmin * d); o.tmax = L.tDmax * D;
        o.L0min = Math.max(D * L.LDmin, n * (o.tmin - d) + o.L9); o.L0max = Math.min(L.Lmax, L.LDmax * D, n * (o.tmax - d) + o.L9);
        o.t = d + (L0 - o.L9) / n; o.a = o.t - d;
        var tau = function (F) { return 8 * F * D / (PI * S * d * d * d); };
        o.tau = tau;
        o.s1 = F1 / o.k; o.L1 = L0 - o.s1; o.t1 = tau(F1);
        o.s8 = F8 / o.k; o.L8 = L0 - o.s8; o.H = o.L1 - o.L8; o.t8 = tau(F8);
        o.F9 = o.k * o.s9; o.t9 = tau(o.F9);
        var cold = (o.fatigue ? 1.5 : 1) * n * (0.0015 * o.c * D + 0.1 * d), hot = (o.fatigue ? 0.04 : 0.02) * n * (d + D);
        o.samin = m.hot ? hot : cold; o.Lmin = o.L9 + o.samin;
        o.W8 = F8 * o.s8 / U.Wd;
        o.vk = U.si ? 1000 * (o.t9 - o.t8) / Math.sqrt(2 * G * m.rho) : 68058.798 * (o.t9 - o.t8) / Math.sqrt(2000 * G * m.rho);
        o.f = U.si ? Math.sqrt(G / (2 * m.rho)) * d * 1e6 / (2 * PI * n * D * D) : Math.sqrt(1000 * G / (2 * m.rho)) * d * 816.70558 / (2 * PI * n * D * D);
        o.l = 3.2 * D * (n + o.nC);
        o.mass = PI * d * d * m.rho * o.l / U.mass;
        o.Ks = corrShear(st.corrS || 1, o.c); o.t8C = o.t8 * o.Ks; o.safeS = o.s.tA / o.t8C;
        o.nu = SEAT[(st.seat || 6) - 1]; o.buckAllow = buckling(o.nu * L0 / D); o.buckAct = 100 * o.s8 / L0;
        o.Kf = corrShearF(st.corrF || 1, o.c); o.t1c = o.t1 * o.Kf; o.t8c = o.t8 * o.Kf;
        o.tmaxF = fatigueMax(o.s.tA, o.s.tf, o.s.Sus, o.t1c / o.t8c, U); o.safeF = o.tmaxF / o.t8c;
        o.F9allow = o.s.tA / (o.Ks * tau(1));
        if (fin(st.Fx)) { o.x = { F: st.Fx, s: st.Fx / o.k, L: L0 - st.Fx / o.k, t: tau(st.Fx) }; }
        if (fin(st.Lx)) { var fx = (L0 - st.Lx) * o.k; o.y = { L: st.Lx, s: L0 - st.Lx, F: fx, t: tau(fx) }; }
        o.cycle = [{ i: 0, F: 0, s: 0, L: L0, t: 0 }, { i: 1, F: F1, s: o.s1, L: o.L1, t: o.t1 }, { i: 8, F: F8, s: o.s8, L: o.L8, t: o.t8 }, { i: 9, F: o.F9, s: o.s9, L: o.L9, t: o.t9 }];
        o.checks = [];
        check(o, o.nG < 2, 'ends', 'Ground coils fewer than two');
        check(o, d >= o.dmin - 1e-9 && d <= o.dmax + 1e-9, 'd', 'Wire within the range for the spring index and the material');
        check(o, o.De <= L.Demax, 'De', 'Outer diameter within the largest standard size');
        check(o, o.c >= L.cmin && o.c <= L.cmax, 'c', 'Spring index between ' + L.cmin + ' and ' + L.cmax);
        check(o, n >= L.nmin, 'n', 'At least ' + L.nmin + ' active coils');
        check(o, L0 >= o.L0min - 1e-9 && L0 <= o.L0max + 1e-9, 'L0', 'Free length within the range for the pitch');
        check(o, o.a >= 0 && o.t >= o.tmin - 1e-9 && o.t <= o.tmax + 1e-9, 't', 'Pitch within the range for the diameters');
        check(o, o.L1 >= 0 && o.L8 <= o.L1, 'L1', 'Minimum load below the maximum');
        check(o, o.L8 >= o.Lmin, 'Lmin', 'Clearance between the coils at the maximum load');
        check(o, o.safeS >= o.ss, 'static', 'Safety factor in strength');
        check(o, o.buckAct <= o.buckAllow, 'buck', 'Free of buckling');
        if (o.fatigue) { check(o, o.safeF >= o.sf, 'fatigue', 'Safety factor in fatigue'); }
        o.ok = o.checks.every(function (c) { return c.ok; });
        return o;
    }
    /* helper for a compression spring from the maximum load, the stroke and the mean diameter: the minimum wire, the least
       coils (for a minimum load of nought) and a free length within the range */
    function compSuggest(st) {
        var o = base('comp', st), U = o.U, m = o.m, L = o.L, D = st.D, H = st.H, F8 = st.F8, r = {};
        r.d = minWire(m, U, 'comp', F8, D, o.ss, st.corrS || 1);
        var d = st.d, e = ENDS[(st.ends || 4) - 1], nC = st.ends === 5 && fin(st.nC) ? st.nC : e[0], nG = st.ends === 5 && fin(st.nG) ? st.nG : e[1];
        r.nmin = Math.max(1, L.nmin, U.S * o.Gt * H * Math.pow(d, 4) / (8 * F8 * D * D * D)); r.n = Math.floor(r.nmin + 1);
        var n = st.n, k = U.S * o.Gt * Math.pow(d, 4) / (8 * n * D * D * D), L9 = (n + nC + 1 - nG) * d, s8 = F8 / k, c = D / d;
        var sa = m.hot ? (o.fatigue ? 0.04 : 0.02) * n * (d + D) : (o.fatigue ? 1.5 : 1) * n * (0.0015 * c * D + 0.1 * d);
        var tmin = roundTo(Math.max(L.tDmin * D, L.tdmin * d), U.si ? 2 : 4), tmax = roundTo(L.tDmax * D, U.si ? 2 : 4);
        var lo = Math.max(D * L.LDmin, L9 + sa + s8, n * (tmin - d) + L9), hi = Math.min(L.Lmax, L.LDmax * D, n * (tmax - d) + L9);
        r.L0lo = lo; r.L0hi = hi;
        r.L0 = U.si ? (lo >= hi ? roundTo(lo + 0.005, 2) : hi - lo > 2 ? roundTo(lo + (hi - lo) / 4, 0) : roundTo((hi + lo) / 2, 1))
            : (lo >= hi ? roundTo(lo + 5e-5, 4) : hi - lo > 0.1 ? roundTo(lo + (hi - lo) / 4, 2) : roundTo((hi + lo) / 2, 3));
        return r;
    }

    /* ═══ Extension springs. st: type 1-3 (wound with initial tension on a coiling machine or a lathe, or without), hook 1-16 (nC
       for 12-15), F1, F8, D, d, n, LH, t0 (null: recommended), t (pitch, type 3), rb, rs (hook radii, null: designed), Fx, Lx ═══ */
    function hookMin(id, Di, d, n) { return [0.55 * Di, 0.8 * Di, 0.8 * Di, 0.95 * Di, 0.95 * Di, 1.05 * Di, 1.2 * Di, 1.2 * Di, 2 * d, 2 * d, 0.35 * Di, (n / 2 + 3) * d, (n / 2 + 1) * d, (n / 2 + 1) * d, (n + 1) * d, 0][id - 1]; }
    function hookMax(id, Di, d, n) { return [0.8 * Di, 1.1 * Di, 1.1 * Di, 1.05 * Di, 1.05 * Di, 1.2 * Di, 30 * d, 30 * d, 0.6 * Di, 0.6 * Di, 0.9 * Di, (n / 2 + 30) * d, (n / 2 + 30) * d, (n / 2 + 30) * d, (n + 30) * d, 0][id - 1]; }
    function hookOpt(id, Di, d, n) { var v = [0.6 * Di, Di, Di, Di, Di, 1.1 * Di, 1.5 * Di, 1.5 * Di, 0.4 * Di, 0.4 * Di, 0.5 * Di, (n * d + Di) / 2, (n * d + Di) / 2, (n * d + Di) / 2, n * d + Di / 2, 0][id - 1]; return Math.min(v, hookMax(id, Di, d, n)); }
    function hookLen(id, D, n, LH) { return [PI * D, 2 * PI * D, 2 * PI * D, 4 * PI * D, 4 * PI * D, 2 * PI * D, PI * D + 2 * LH - D, PI * D + 2 * LH - D, 2 * PI * LH, 2 * PI * LH, 2 * PI * D, 2.1 * n * D, 2.1 * n * D, 3.2 * n * D, 3.2 * n * D, 0][id - 1]; }
    function hookRadii(id, d, D, LH) {
        if (id > 10) { return { rb: 0, rs: 0 }; }
        var rb = id === 9 || id === 10 ? LH / 2 : (D - d) / 2, rs = Math.min(1.5 * d, rb);
        if (id === 3 || id === 5 || id === 10) { rs = rb; }
        return { rb: rb, rs: rs };
    }
    function pretension(type, Su, c, U) { return type === 1 ? roundTo((0.135 - 0.00625 * c) * Su, 1) : type === 2 ? roundTo((0.075 - 0.00375 * c) * Su, 1) : 0; }
    function ext(st) {
        var o = base('tens', st), U = o.U, m = o.m, L = o.L, S = U.S, G = o.Gt, type = st.type || 1, hook = st.hook || 2;
        var F1 = st.F1, F8 = st.F8, D = st.D, d = st.d, n = st.n, LH = st.LH;
        o.nC = hook >= 12 && hook <= 15 && fin(st.nC) ? st.nC : HOOKNC[hook - 1];
        o.s = strength(m, U, st, d, 'tens');
        o.c = D / d; o.De = D + d; o.Di = D - d;
        o.dmin = Math.max(m.dmin, D / L.cmax); o.dmax = Math.min(D / L.cmin, m.dmax);
        o.k = S * G * Math.pow(d, 4) / (8 * n * D * D * D);
        var tY = Math.max(D * L.tDmin, 1.03 * d), tZ = D * L.tDmax;
        o.tAuto = type === 3 ? roundTo(tZ <= tY ? tY : (tY + tZ) / 2, 1) : d;
        o.t = type === 3 ? (st.t > 0 ? st.t : o.tAuto) : d;
        o.LK = n * o.t + d;
        o.LHmin = hookMin(hook, o.Di, d, o.nC); o.LHmax = hookMax(hook, o.Di, d, o.nC);
        o.L0min = D * L.LDmin; o.L0max = Math.min(L.Lmax, L.LDmax * D);
        o.L0 = o.LK + 2 * LH; o.LH = LH;
        o.t0auto = pretension(type, o.s.Su, o.c, U);
        o.t0 = type === 3 ? 0 : (fin(st.t0) && st.t0 >= 0 ? st.t0 : o.t0auto);
        var tau = function (F) { return 8 * F * D / (PI * S * d * d * d); };
        o.tau = tau;
        o.F0 = PI * S * o.t0 * d * d * d / (8 * D);
        o.s1 = (F1 - o.F0) / o.k; o.L1 = o.L0 + o.s1; o.t1 = tau(F1);
        o.s8 = (F8 - o.F0) / o.k; o.L8 = o.L0 + o.s8; o.H = o.L8 - o.L1; o.t8 = tau(F8);
        o.Ks = corrShear(st.corrS || 1, o.c); o.t8C = o.t8 * o.Ks; o.safeS = o.s.tA / o.t8C;
        o.F9 = PI * S * o.s.tA * d * d * d / (8 * D * o.Ks); o.s9 = (o.F9 - o.F0) / o.k; o.L9 = o.L0 + o.s9;
        o.W8 = (F8 + o.F0) * o.s8 / U.Wd;
        o.f = U.si ? Math.sqrt(G / (2 * m.rho)) * d * 1e6 / (2 * PI * n * D * D) : Math.sqrt(1000 * G / (2 * m.rho)) * d * 816.70558 / (2 * PI * n * D * D);
        o.l = 3.2 * D * n + hookLen(hook, D, o.nC, LH);
        o.mass = PI * d * d * m.rho * o.l / U.mass;
        /* the hooks: bending at the hook and shear at the bend into the coils */
        o.hookCheck = hook <= 10;
        var hr = hookRadii(hook, d, D, LH); o.rbAuto = hr.rb; o.rsAuto = hr.rs;
        o.rb = st.rb > 0 ? st.rb : hr.rb; o.rs = st.rs > 0 ? st.rs : hr.rs;
        if (o.hookCheck) {
            var Db = 2 * o.rb + d, sb = (hook === 4 || hook === 5 ? 8 : 16) * F8 * Db / (PI * S * d * d * d), K = o.rb > 0 ? (o.rb + d / 2) / o.rb : 0;
            o.sHook = sb * K; o.safeH = o.s.sA / o.sHook; o.sHookOK = o.safeH >= o.ss * (1 - 1e-9);
            o.Kt = o.rs > 0 ? (o.rs + d / 2) / o.rs : 0; o.tBend = o.t8 * o.Kt; o.safeB = o.s.tA / o.tBend; o.tBendOK = o.safeB >= o.ss * (1 - 1e-9);
            /* a hook of this inner radius needs at least this height, and its bend cannot be wider than the hook or the coil */
            o.LHrb = hookMin(hook, hook === 9 || hook === 10 ? o.Di : 2 * o.rb, d, o.nC); if (hook === 9 || hook === 10) { o.LHrb = 2 * o.rb; }
            o.radOK = o.rb > 0 && o.rs > 0 && LH >= o.LHrb * (1 - 1e-6) && o.rs <= Math.max(o.rb, o.Di / 2) * (1 + 1e-9);
            o.F9 = Math.min(o.F9, F8 * o.safeH, F8 * o.safeB); o.s9 = (o.F9 - o.F0) / o.k; o.L9 = o.L0 + o.s9;
        }
        /* fatigue */
        o.Kf = corrShearF(st.corrF || 1, o.c); o.t1c = o.t1 * o.Kf; o.t8c = o.t8 * o.Kf;
        o.tmaxF = fatigueMax(o.s.tA, o.s.tf, o.s.Sus, o.t1c / o.t8c, U); o.safeF = o.tmaxF / o.t8c;
        if (fin(st.Fx)) { o.x = { F: st.Fx, s: (st.Fx - o.F0) / o.k, L: o.L0 + (st.Fx - o.F0) / o.k, t: tau(st.Fx) }; }
        if (fin(st.Lx)) { var fx = (st.Lx - o.L0) * o.k + o.F0; o.y = { L: st.Lx, s: st.Lx - o.L0, F: fx, t: tau(fx) }; }
        o.cycle = [{ i: 0, F: o.F0, s: 0, L: o.L0, t: o.t0 }, { i: 1, F: F1, s: o.s1, L: o.L1, t: o.t1 }, { i: 8, F: F8, s: o.s8, L: o.L8, t: o.t8 }, { i: 9, F: o.F9, s: o.s9, L: o.L9, t: tau(o.F9) }];
        o.checks = [];
        check(o, d >= o.dmin - 1e-9 && d <= o.dmax + 1e-9, 'd', 'Wire within the range for the spring index and the material');
        check(o, o.De <= L.Demax && o.Di > 0, 'De', 'Outer diameter within the largest standard size');
        check(o, o.c >= L.cmin && o.c <= L.cmax, 'c', 'Spring index between ' + L.cmin + ' and ' + L.cmax);
        check(o, n >= L.nmin, 'n', 'At least ' + L.nmin + ' active coils');
        check(o, LH >= o.LHmin - 1e-9 && LH <= o.LHmax + 1e-9 || hook === 16, 'LH', 'Hook height within the range for the hook');
        check(o, o.L0 >= o.L0min - 1e-9 && o.L0 <= o.L0max + 1e-9, 'L0', 'Free length within the range');
        check(o, o.t0 >= 0, 't0', 'Initial stress not negative');
        check(o, o.t >= d && (type !== 3 || (o.t >= L.tDmin * D - 1e-9 && o.t <= L.tDmax * D + 1e-9)), 't', 'Pitch within the range');
        check(o, o.L0 <= o.L1 && o.L8 > o.L1, 'L1', 'Minimum load above the initial tension and below the maximum');
        check(o, o.t1 >= o.t0, 't1', 'Stress at the minimum load above the initial stress');
        check(o, o.H > 0, 'H', 'Working stroke above zero');
        check(o, o.safeS >= o.ss, 'static', 'Safety factor in strength');
        if (o.hookCheck) {
            check(o, o.radOK, 'rad', 'Hook radii that fit the height of the hook');
            check(o, o.sHookOK, 'hook', 'Safety factor of the hook in bending');
            check(o, o.tBendOK, 'bend', 'Safety factor at the bend into the hook');
        }
        if (o.fatigue) { check(o, o.safeF >= o.sf, 'fatigue', 'Safety factor in fatigue'); }
        o.ok = o.checks.every(function (c) { return c.ok; });
        return o;
    }

    /* ═══ Torsion springs. st: type 1 close-wound, 2 with pitch; dir 1 loaded in the coiling direction, 2 against it; legs:
       arm1, arm2 1 straight tangential, 2 straight axial, 3 radial outward, 4 radial inward; fix1, fix2 1 clamped, 2 free;
       Rf, Rs (arms of the forces), M1, M8 (N·m, lb·ft), D, d, n, t, LR1, LR2 (leg lengths), r1, r2 (bend radii), Mx, ax ═══ */
    var LEGB = { 1: 97.37, 3: 48.68 };
    function legCorr(arm, fix, R, D) {
        if (fix !== 2) { return 0; }
        if (arm === 1) { return 97.37 * (4 * R * R - D * D) / R; }
        if (arm === 3) { return 48.68 * Math.pow(2 * R - D, 3) / (R * R); }
        return 0;
    }
    function tors(st) {
        var o = base('tors', st), U = o.U, m = o.m, L = o.L, S = U.S, E = o.Gt, Mf = U.Mf, type = st.type || 1, dir = st.dir || 1, sgn = dir === 1 ? 1 : -1;
        var a1 = st.arm1 || 1, a2 = st.arm2 || 1, f1 = st.fix1 || 1, f2 = st.fix2 || 1, Rf = st.Rf, Rs = a1 === 2 && a2 === 2 ? st.Rf : st.Rs;
        var M1 = st.M1, M8 = st.M8, D = st.D, d = st.d, n = st.n;
        o.Rf = Rf; o.Rs = Rs; o.E = E;
        o.s = strength(m, U, st, d, 'tors');
        o.sA = o.s.tA; o.c = D / d; o.De = D + d; o.Di = D - d;
        o.F1 = M1 * Mf / Rf; o.F8 = M8 * Mf / Rf;
        o.dmin = Math.max(m.dmin, D / L.cmax); o.dmax = Math.min(D / L.cmin, m.dmax);
        /* the diameters the arms allow */
        var dmx = function (arm, R) { return arm === 4 ? 1000 * (U.si ? 1 : 1 / 25.4) * 1e3 : arm === 2 ? 2 * R + d : 2 * R; }, dmn = function (arm, R) { return arm === 4 ? 2 * R : arm === 2 ? 2 * R - d : 0; };
        o.DeArm = Math.min(dmx(a1, Rf), dmx(a2, Rs)); o.DiArm = Math.max(dmn(a1, Rf), dmn(a2, Rs));
        var w = a1 === 1 ? 180 * Math.asin(Math.min(1, D / (2 * Rf))) / PI - 90 : 0, x = a2 === 1 ? 180 * Math.asin(Math.min(1, D / (2 * Rs))) / PI - 90 : 0;
        var d0 = 360 - 360 * (n - Math.floor(n)) + w + x; o.d0 = d0 < 0 ? d0 + 360 : d0 > 360 ? d0 - 360 : d0;
        o.t = type === 2 ? st.t : d;
        o.LK = type === 2 ? o.t * n + d : (n + 1) * d;
        o.k = S * E * Math.pow(d, 4) / (3667 * n * D);
        var c1 = legCorr(a1, f1, Rf, D), c2 = legCorr(a2, f2, Rs, D);
        /* the angle of the working leg for a torque: the coils plus the bending of free legs */
        function ang(M) { var a = Mf * M / o.k; return { a: a, ac: a + (c1 + c2) * Mf * M / (S * E * Math.pow(d, 4)) }; }
        o.ang = ang;
        var sig = function (M) { return 32 * Mf * M / (PI * S * d * d * d); };
        o.sig = sig;
        var A1 = ang(M1), A8 = ang(M8);
        o.a1 = A1.a; o.a1c = A1.ac; o.d1 = o.d0 - sgn * o.a1c; o.s1 = sig(M1);
        o.a8 = A8.a; o.a8c = A8.ac; o.d8 = o.d0 - sgn * o.a8c; o.aH = o.a8c - o.a1c; o.s8 = sig(M8);
        o.De8 = dir === 2 ? D * n / (n - o.a8 / 360) + d : o.De; o.Di8 = dir === 1 ? D * n / (n + o.a8 / 360) - d : o.Di;
        o.LK8 = type === 1 && dir === 1 ? o.LK + d * o.a8 / 360 : o.LK;
        /* the legs: minimum lengths and the bend radii */
        var lmin = function (arm, R) { return arm === 1 ? Math.sqrt(Math.max(0, R * R - D * D / 4)) : arm === 3 ? R - o.De / 2 : arm === 4 ? o.Di / 2 - R : 0; };
        o.LR1min = lmin(a1, Rf); o.LR2min = lmin(a2, Rs);
        var arm = function (id, R) {
            var rr = 2 * d, Rl = 3 * rr;
            if (id === 1) { rr = 0; Rl = Math.sqrt(Math.max(0, R * R - D * D / 4)) + 2 * d; }
            else if (id === 3) { if ((D + d) / 2 > R - rr) { rr = R - (D + d) / 2; } if (rr < d) { rr = d; } if (R - (D + d) / 2 > Rl - 2 * d) { Rl = R - (D + d) / 2 + 2 * d; } }
            else if (id === 4) { if ((D - d) / 2 < R + rr) { rr = (D - d) / 2 - R; } if (rr < d) { rr = d; } if ((D - d) / 2 - R > Rl - 2 * d) { Rl = (D - d) / 2 - R + 2 * d; } }
            return { r: rr, L: Math.floor(10 * Rl + 1) / 10 };
        };
        var A = arm(a1, Rf), B = arm(a2, Rs);
        o.LR1auto = U.si ? A.L : roundTo(A.L, 3); o.LR2auto = U.si ? B.L : roundTo(B.L, 3); o.r1auto = a1 === 1 ? 0 : A.r; o.r2auto = a2 === 1 ? 0 : B.r;
        o.LR1 = st.LR1 > 0 ? st.LR1 : o.LR1auto; o.LR2 = st.LR2 > 0 ? st.LR2 : o.LR2auto;
        o.r1 = a1 === 1 ? 0 : (st.r1 > 0 ? st.r1 : o.r1auto); o.r2 = a2 === 1 ? 0 : (st.r2 > 0 ? st.r2 : o.r2auto);
        o.Ks = corrBend(st.corr || 1, o.c); o.s8C = o.s8 * o.Ks; o.safeS = o.sA / o.s8C;
        var rmin = a1 === 1 ? o.r2 : a2 === 1 ? o.r1 : Math.min(o.r1, o.r2);
        o.cr = a1 === 1 && a2 === 1 ? o.c : 2 * rmin / d + 1;
        o.Kr = corrBend(st.corr || 1, o.cr); o.s8r = o.s8 * o.Kr; o.safeR = o.sA / o.s8r;
        o.M9 = PI * S * (o.sA / o.ss) * d * d * d / (32 * Mf * Math.max(o.Ks, o.Kr)); o.F9 = Mf * o.M9 / Rf;
        var A9 = ang(o.M9); o.a9 = A9.a; o.a9c = A9.ac; o.d9 = o.d0 - sgn * o.a9c;
        o.W8 = PI * M8 * o.a8 / 360;
        o.l = 3.2 * D * n + o.LR1 + o.LR2;
        o.mass = PI * d * d * m.rho * o.l / U.mass;
        var K = Math.max(o.Ks, o.Kr); o.K = K; o.s1c = o.s1 * K; o.s8c = o.s8 * K;
        o.smaxF = fatigueMax(o.sA, o.s.tf, o.s.Su, o.s1c / o.s8c, U); o.safeF = o.smaxF / o.s8c;
        if (fin(st.Mx)) { var Ax = ang(st.Mx); o.x = { M: st.Mx, F: st.Mx * Mf / Rf, a: Ax.a, ac: Ax.ac, dl: o.d0 - sgn * Ax.ac, s: sig(st.Mx) }; }
        if (fin(st.ax)) { var my = st.ax * S * E * Math.pow(d, 4) / (Mf * (3667 * D * n + c1 + c2)); o.y = { a: st.ax, dl: o.d0 - sgn * st.ax, M: my, F: my * Mf / Rf, s: sig(my) }; }
        o.cycle = [{ i: 0, M: 0, a: 0, ac: 0, dl: o.d0, s: 0 }, { i: 1, M: M1, a: o.a1, ac: o.a1c, dl: o.d1, s: o.s1 }, { i: 8, M: M8, a: o.a8, ac: o.a8c, dl: o.d8, s: o.s8 }, { i: 9, M: o.M9, a: o.a9, ac: o.a9c, dl: o.d9, s: sig(o.M9) }];
        o.checks = [];
        check(o, o.DiArm + 2 * d <= o.DeArm, 'arm', 'Arms of the forces fit the legs');
        check(o, d >= o.dmin - 1e-9 && d <= o.dmax + 1e-9, 'd', 'Wire within the range for the spring index and the material');
        check(o, o.De <= L.Demax && o.De <= o.DeArm + 1e-9 && o.Di > 0 && o.Di >= o.DiArm - 1e-9, 'De', 'Diameters within the largest standard size and the arms');
        check(o, o.c >= L.cmin && o.c <= L.cmax, 'c', 'Spring index between ' + L.cmin + ' and ' + L.cmax);
        check(o, n >= L.nmin, 'n', 'At least ' + L.nmin + ' active coils');
        check(o, o.LK <= L.Lmax && o.LK <= L.LDmax * D, 'LK', 'Length of the coils within the range');
        check(o, o.t >= d && (type !== 2 || (o.t >= L.tDmin * D - 1e-9 && o.t <= L.tDmax * D + 1e-9)), 't', 'Pitch within the range');
        check(o, o.LR1 >= o.LR1min - 1e-9 && o.LR2 >= o.LR2min - 1e-9, 'LR', 'Legs long enough to reach the arms');
        check(o, (a1 === 1 || (o.r1 >= d && o.r1 <= D / 2)) && (a2 === 1 || (o.r2 >= d && o.r2 <= D / 2)), 'r', 'Bend radii of the legs between d and D ÷ 2');
        check(o, o.aH >= 0, 'aH', 'Minimum torque below the maximum');
        check(o, o.safeS >= o.ss, 'static', 'Safety factor in the coils');
        check(o, o.safeR >= o.ss, 'bend', 'Safety factor at the bends of the legs');
        if (o.fatigue) { check(o, o.safeF >= o.sf, 'fatigue', 'Safety factor in fatigue'); }
        o.ok = o.checks.every(function (c) { return c.ok; });
        return o;
    }
    /* helpers for a torsion spring from the maximum torque, the stroke angle and the mean diameter */
    function torsSuggest(st) {
        var o = base('tors', st), U = o.U, m = o.m, L = o.L, r = {}, Rf = st.Rf, Rs = (st.arm1 || 1) === 2 && (st.arm2 || 1) === 2 ? st.Rf : st.Rs;
        r.d = minWire(m, U, 'tors', st.M8, st.D, o.ss, st.corr || 1);
        var X = legCorr(st.arm1 || 1, st.fix1 || 1, Rf, st.D), Y = legCorr(st.arm2 || 1, st.fix2 || 1, Rs, st.D);
        r.nmin = Math.max(1, L.nmin, ((U.S * o.Gt * st.aH * Math.pow(st.d, 4) / (U.Mf * st.M8)) - X - Y) / (3667 * st.D)); r.n = Math.floor(r.nmin + 1);
        return r;
    }

    /* ═══ The search for springs: every standard wire of the material, the loads and lengths across their tolerances and the
       mean diameters between the limits; the springs that pass are ranked by the chosen quality. ═══ */
    var COUNT = 20;
    function keep(T, row) {
        if (row.q >= T.worst()) { return; }
        T.count++;
        var i = 0; while (i < T.rows.length && T.rows[i].q <= row.q) { i++; }
        T.rows.splice(i, 0, row); if (T.rows.length > COUNT) { T.rows.length = COUNT; }
    }
    function table() { var T = { rows: [], count: 0 }; T.worst = function () { return T.rows.length < COUNT ? 1e5 : T.rows[COUNT - 1].q; }; return T; }
    function range(v, p) { p = Math.max(0, Math.min(99, p || 0)); return [v * (1 - p / 100), v * (1 + p / 100), p]; }
    /* ds: targets F8, F1, L8, H (and their tolerances F8p ...), Demax, Dimin (null: none), div 1-5, over (%), buck, len, safe (true:
       keep the safety factors), quality 1-4, iter 1-4 */
    function sizeLimits(L, over) {
        var dv = Math.max(0, Math.min(99, over || 0)) / 100, g = {};
        g.cmin = Math.max(2, (1 - dv) * L.cmin); g.cmax = (1 + dv) * L.cmax; g.Demax = (1 + dv) * L.Demax;
        g.LDmin = Math.max(0.01, (1 - dv) * (L.LDmin || 0)); g.LDmax = (1 + dv) * L.LDmax; g.Lmax = (1 + dv) * L.Lmax;
        g.tDmin = Math.max(0.001, (1 - dv) * L.tDmin); g.tDmax = (1 + dv) * L.tDmax; g.tdmin = Math.max(1, (1 - dv) * (L.tdmin || 1)); g.nmin = Math.max(1, (1 - dv) * L.nmin);
        return g;
    }
    function steps(ds, n) { var iter = n; ds.forEach(function (p) { if (p === 0) { iter--; } }); return iter; }
    function wireRange(m, lo, hi) { return m.wires.filter(function (d) { return d >= lo && d <= hi; }); }
    function compDesign(st, ds) {
        var o = base('comp', st), U = o.U, m = o.m, S = U.S, G = o.Gt, g = sizeLimits(o.L, ds.over);
        var F8r = range(ds.F8, ds.F8p), F1r = range(ds.F1, ds.F1p), L8r = range(ds.L8, ds.L8p), Hr = range(ds.H, ds.Hp);
        var Demax = ds.Demax > 0 ? ds.Demax : 1e5, Dimin = ds.Dimin > 0 ? ds.Dimin : 0;
        if (!(ds.F8 > 0) || !(ds.F1 >= 0) || ds.F1 >= ds.F8 || !(ds.L8 > 0) || !(ds.H > 0) || Dimin >= Demax) { return { err: 'input' }; }
        Demax = Math.min(Demax, g.Demax); if (Dimin >= Demax) { return { err: 'size' }; }
        var e = ENDS[(st.ends || 4) - 1], nC = st.ends === 5 && fin(st.nC) ? st.nC : e[0], nG = st.ends === 5 && fin(st.nG) ? st.nG : e[1], theta = SEAT[(st.seat || 6) - 1];
        var ss = ds.safe ? o.ss : 1, sf = ds.safe ? o.sf : 1, fat = o.fatigue, hotSa = fat ? 0.04 : 0.02, coldSa = fat ? 1.5 : 1;
        var Kmin = (F8r[0] - F1r[1]) / Hr[1];
        var dw0 = Math.max(m.dmin, Dimin / g.cmax), dw1 = Math.min(m.dmax, Demax / g.cmin);
        if (dw0 >= dw1) { return { err: 'diameter' }; }
        dw0 = Math.max(dw0, 8 * Kmin * g.nmin * Math.pow(g.cmin, 3) / (S * G));
        var sm = m.suMax * (m.hot ? 1 : m.R1); if (sm > 0) { dw0 = Math.max(dw0, Math.sqrt(8 * F8r[0] * g.cmin * ss / (PI * S * sm))); }
        var wires = wireRange(m, dw0, dw1); if (!wires.length) { return { err: 'material' }; }
        var iter = steps([ds.F8p, ds.F1p, ds.L8p, ds.Hp], 5), full = iter === 1, it = Math.pow(ITER.comp[(ds.iter || 2) - 1] / wires.length, 1 / iter);
        iter = it > 1000 ? 1000 : Math.floor(it); if (iter < 1) { iter = 1; }
        var st8 = (F8r[1] - F8r[0]) / iter || 1, st1 = (F1r[1] - F1r[0]) / iter || 1, stL = (L8r[1] - L8r[0]) / iter || 1, stH = (Hr[1] - Hr[0]) / iter || 1;
        var T = table(), statOK = false, fatOK = false, q0 = ds.quality || 4, ssAuto = o.ss, sfAuto = o.sf;
        wires.forEach(function (d) {
            var sr = strength(m, U, st, d, 'comp'), tA = sr.tA, t8A = tA / ss, Dm0 = d * g.cmin, Dm1 = d * g.cmax;
            if (Dm0 < Dimin + d) { Dm0 = Dimin + d; } if (Dm1 > Demax - d) { Dm1 = Demax - d; }
            for (var F8 = F8r[0]; F8 <= F8r[1] + 0.001; F8 += st8) {
                var Dd0 = Dm0, Dh0 = Math.min(Dm1, PI * S * t8A * d * d * d / (8 * F8));
                if (Dd0 > Dh0) { continue; }
                statOK = true;
                for (var F1 = F1r[0]; F1 <= F1r[1] + 0.001; F1 += st1) {
                    if (F1 >= F8) { continue; }
                    for (var L8 = L8r[0]; L8 <= L8r[1] + 0.001; L8 += stL) {
                        for (var h = Hr[0]; h <= Hr[1] + 0.001; h += stH) {
                            var nold = 0, L1 = L8 + h, k = (F8 - F1) / h, L0 = L1 + F1 / k, Dd = Math.max(Dd0, L0 / g.LDmax), Dh = Math.min(Dh0, L0 / g.LDmin);
                            if (L0 > g.Lmax || Dd > Dh) { continue; }
                            var Dst = (Dh - Dd) / iter;
                            for (var j = 0; j <= iter; j++) {
                                var Dm = Dd + j * Dst, n = roundN(S * G * Math.pow(d, 4) / (8 * Dm * Dm * Dm * k), ds.div || 3);
                                Dm = Math.pow(S * G * Math.pow(d, 4) / (8 * n * k), 1 / 3);
                                var t8 = 8 * F8 * Dm / (PI * S * d * d * d), t8c = t8 * corrShear(st.corrS || 1, Dm / d);
                                if (n === nold || n < g.nmin || Dm < Dd || Dm > Dh || t8c > t8A) { continue; }
                                nold = n;
                                var L9 = (n + nC + 1 - nG) * d, t = d + (L0 - L9) / n, ok = t <= Dm * g.tDmax && t >= Dm * g.tDmin && t >= d * g.tdmin && L8 > L9;
                                if (ok && ds.buck) { ok = buckling(theta * L0 / Dm) >= 100 * (L0 - L8) / L0; }
                                if (ok && ds.len) { var sa = m.hot ? hotSa * n * (d + Dm) : coldSa * n * (0.0015 * Dm * Dm / d + 0.1 * d); ok = L8 >= L9 + sa; }
                                var saff = 0;
                                if (ok && fat) {
                                    fatOK = true;
                                    var tmx = sr.tf / (1 - ((sr.Sus - sr.tf) / sr.Sus) * (F1 / F8)); if (tmx > tA) { tmx = tA; }
                                    saff = tmx / (t8 * corrShearF(st.corrF || 1, Dm / d)); ok = saff >= sf;
                                }
                                if (!ok) { continue; }
                                var safs = tA / t8c, mass = 3.2 * Dm * (n + nC) * PI * d * d / 4 * m.rho / (U.si ? 1e9 : 1728), q = 0.001;
                                var dev = Math.abs(1 - F8 / ds.F8) + Math.abs(1 - F1 / (ds.F1 || 1e-9)) * (ds.F1 > 0 ? 1 : 0) + Math.abs(1 - L8 / ds.L8) + Math.abs(1 - L1 / (ds.L8 + ds.H));
                                if (q0 === 1) { q += full ? Math.abs(1 - ssAuto / safs) : dev; }
                                else if (q0 === 2) { q += mass; }
                                else if (q0 === 3) { q += fat ? Math.abs(1 - sfAuto / saff) : Math.abs(1 - ssAuto / safs); }
                                else { q += dev + Math.abs(1 - ssAuto / safs) + mass / (U.si ? 2 : 4); }
                                keep(T, { D: Dm, De: Dm + d, Di: Dm - d, d: d, n: n, L0: L0, L1: L1, L8: L8, F1: F1, F8: F8, t8: t8, safs: safs, saff: saff, mass: mass, q: q });
                            }
                        }
                    }
                }
            }
        });
        return finish(T, { statOK: statOK, fatOK: fatOK, fat: fat, q0: q0, full: full, sort: ds.sort });
    }
    function finish(T, f) {
        if (!T.rows.length) { return { err: !f.statOK ? 'material' : f.fatOK && f.fat ? 'fatigue' : f.hook ? 'hook' : 'none' }; }
        if (f.q0 === 1 && f.full) { T.rows.forEach(function (r) { r.q = 0; }); }
        if (f.q0 === 2) { var mx = 0; T.rows.forEach(function (r) { mx = Math.max(mx, r.mass); }); T.rows.forEach(function (r) { r.q = r.mass / mx; }); }
        sortRows(T.rows, f.sort || 5, f.fat);
        return { rows: T.rows, count: T.count };
    }
    function sortRows(rows, by, fat) {
        var key = by === 1 ? 'D' : by === 2 ? 'd' : by === 3 ? 'mass' : by === 4 ? (fat ? 'saff' : 'safs') : 'q';
        rows.sort(function (a, b) { return a[key] - b[key]; });
        return rows;
    }
    /* extension springs: the hook is kept to the chosen kind, or the fitting kind is picked from the hook height */
    function designHook(d, Di, LH) {
        if (LH < 0.8 * Di) { return LH <= 0.55 * Di ? (LH > 2 * d ? 9 : 0) : 1; }
        if (LH > 1.1 * Di) { return LH >= 1.2 * Di ? (LH < 100 * d ? 7 : 0) : 6; }
        return 2;
    }
    function hookFits(id, d, Di, n, LH) {
        if (LH < hookMin(id, Di, d, n)) { return false; }
        var mx = hookMax(id, Di, d, n);
        if (LH > mx) { return [7, 8, 12, 13, 14, 15].indexOf(id) >= 0 && LH <= 5 * mx; }
        return true;
    }
    function extDesign(st, ds) {
        var o = base('tens', st), U = o.U, m = o.m, S = U.S, G = o.Gt, g = sizeLimits(o.L, ds.over), type = st.type || 1, hookSel = st.hook || 2;
        var nC = hookSel >= 12 && hookSel <= 15 && fin(st.nC) ? st.nC : HOOKNC[hookSel - 1];
        var F8r = range(ds.F8, ds.F8p), F1r = range(ds.F1, ds.F1p), L8r = range(ds.L8, ds.L8p), Hr = range(ds.H, ds.Hp);
        var Demax = ds.Demax > 0 ? ds.Demax : 1e5, Dimin = ds.Dimin > 0 ? ds.Dimin : 0;
        if (!(ds.F8 > 0) || !(ds.F1 >= 0) || ds.F1 >= ds.F8 || !(ds.L8 > 0) || !(ds.H > 0) || Dimin >= Demax) { return { err: 'input' }; }
        Demax = Math.min(Demax, g.Demax); if (Dimin >= Demax) { return { err: 'size' }; }
        var ss = ds.safe ? o.ss : 1, Kmin = (F8r[0] - F1r[1]) / Hr[1];
        var dw0 = Math.max(m.dmin, Dimin / g.cmax), dw1 = Math.min(m.dmax, Demax / g.cmin);
        if (dw0 >= dw1) { return { err: 'diameter' }; }
        dw0 = Math.max(dw0, 8 * Kmin * g.nmin * Math.pow(g.cmin, 3) / (S * G));
        var sm = m.suMax * (m.hot ? 1 : m.R1); if (sm > 0) { dw0 = Math.max(dw0, Math.sqrt(8 * F8r[0] * g.cmin * ss / (PI * S * sm))); }
        var wires = wireRange(m, dw0, dw1); if (!wires.length) { return { err: 'material' }; }
        var iter = steps([ds.F8p, ds.F1p, ds.L8p, ds.Hp], 5), full = iter === 1, it = Math.pow(ITER.tens[(ds.iter || 2) - 1] / wires.length, 1 / iter);
        iter = it > 1000 ? 1000 : Math.floor(it); if (iter < 1) { iter = 1; }
        var st8 = (F8r[1] - F8r[0]) / iter || 1, st1 = (F1r[1] - F1r[0]) / iter || 1, stL = (L8r[1] - L8r[0]) / iter || 1, stH = (Hr[1] - Hr[0]) / iter || 1;
        var T = table(), statOK = false, q0 = ds.quality || 4, ssAuto = o.ss;
        wires.forEach(function (d) {
            var sr = strength(m, U, st, d, 'tens'), tA = sr.tA, t8A = tA / ss, tB = sr.sA, Dm0 = d * g.cmin, Dm1 = d * g.cmax, Su = sr.Su;
            if (Dm0 < Dimin + d) { Dm0 = Dimin + d; } if (Dm1 > Demax - d) { Dm1 = Demax - d; }
            for (var F8 = F8r[0]; F8 <= F8r[1] + 0.001; F8 += st8) {
                var Dd = Dm0, Dh = Math.min(Dm1, PI * S * t8A * d * d * d / (8 * F8));
                if (Dd > Dh) { continue; }
                statOK = true;
                for (var F1 = F1r[0]; F1 <= F1r[1] + 0.001; F1 += st1) {
                    if (F1 >= F8) { continue; }
                    for (var L8 = L8r[0]; L8 <= L8r[1] + 0.001; L8 += stL) {
                        for (var h = Hr[0]; h <= Hr[1] + 0.001; h += stH) {
                            if (L8 <= h) { continue; }
                            var nold = 0, L1 = L8 - h, k = (F8 - F1) / h, Dst = (Dh - Dd) / iter;
                            for (var j = 0; j <= iter; j++) {
                                var Dm = Dd + j * Dst, n = roundN(S * G * Math.pow(d, 4) / (8 * Dm * Dm * Dm * k), ds.div || 3);
                                Dm = Math.pow(S * G * Math.pow(d, 4) / (8 * n * k), 1 / 3);
                                var t8 = 8 * F8 * Dm / (PI * S * d * d * d), t8c = t8 * corrShear(st.corrS || 1, Dm / d);
                                var t0 = pretension(type, Su, Dm / d, U), F0 = PI * S * t0 * d * d * d / (8 * Dm), L0 = L1 - (F1 - F0) / k;
                                if (n === nold || n < g.nmin || Dm < Dd || Dm > Dh || t8c > t8A || F0 > F1 || L0 >= g.Lmax || Dm < L0 / g.LDmax || Dm > L0 / g.LDmin) { continue; }
                                nold = n;
                                var Di = Dm - d, t, LK, LH, id, ok;
                                if (type === 3) {
                                    var tmin = Math.max(Dm * g.tDmin, 1.03 * d), tmax = Dm * g.tDmax; t = Math.max(tmin, roundTo(Dm * (g.tDmin + g.tDmax) / 2, 0));
                                    if (ds.keepHook) {
                                        id = hookSel;
                                        var lmin = hookMin(id, Di, d, nC), lmax = hookMax(id, Di, d, nC), lopt = hookOpt(id, Di, d, nC), tO = (L0 - 2 * lopt - d) / n;
                                        ok = true;
                                        if (tmin < tO && tmax > tO) { t = tO; }
                                        else {
                                            LK = n * t + d; LH = (L0 - LK) / 2;
                                            if (LH < lmin) { var ti = (L0 - 2 * lmin - d) / n; if (ti < tmin) { ok = false; } else { t = ti; } }
                                            else if (LH > lmax) { var tx = (L0 - 2 * lmax - d) / n; if (tx > tmax && !([7, 8, 12, 13, 14, 15].indexOf(id) >= 0 && LH <= 6 * lmax)) { ok = false; } else { t = tx; } }
                                        }
                                        LK = n * t + d; LH = (L0 - LK) / 2;
                                    } else { LK = n * t + d; LH = (L0 - LK) / 2; id = designHook(d, Di, LH); ok = id > 0; }
                                } else {
                                    t = d; LK = n * t + d; LH = (L0 - LK) / 2;
                                    if (ds.keepHook) { id = hookSel; ok = hookFits(id, d, Di, nC, LH); } else { id = designHook(d, Di, LH); ok = id > 0; }
                                }
                                if (ok && ds.hookCheck && id < 11) {
                                    var hr = hookRadii(id, d, Dm, LH);
                                    var sb = (id === 4 || id === 5 ? 8 : 16) * F8 * (2 * hr.rb + d) / (PI * S * d * d * d) * (hr.rb + d / 2) / hr.rb; ok = sb <= tB / ss;
                                    if (ok) { ok = t8 * (hr.rs + d / 2) / hr.rs <= tA / ss; }
                                }
                                if (!ok) { continue; }
                                var safs = tA / t8c, ncU = id >= 12 && id <= 15 ? (id === hookSel ? nC : HOOKNC[id - 1]) : 0;
                                var mass = (3.2 * Dm * n + hookLen(id, Dm, ncU, LH)) * PI * d * d / 4 * m.rho / (U.si ? 1e9 : 1728), q = 0.001;
                                var dev = Math.abs(1 - F8 / ds.F8) + (ds.F1 > 0 ? Math.abs(1 - F1 / ds.F1) : 0) + Math.abs(1 - L8 / ds.L8) + Math.abs(1 - L1 / (ds.L8 - ds.H));
                                if (q0 === 1) { q += full ? Math.abs(1 - ssAuto / safs) : dev; }
                                else if (q0 === 2) { q += mass; }
                                else if (q0 === 3) { q += Math.abs(1 - ssAuto / safs); }
                                else { q += dev + Math.abs(1 - ssAuto / safs) + mass / (U.si ? 2 : 4); }
                                keep(T, { D: Dm, De: Dm + d, Di: Di, d: d, n: n, L0: L0, L1: L1, L8: L8, F1: F1, F8: F8, t8: t8, safs: safs, saff: 0, hook: id, mass: mass, q: q, t0: t0, t: t, LH: LH });
                            }
                        }
                    }
                }
            }
        });
        return finish(T, { statOK: statOK, fatOK: false, fat: false, q0: q0, full: full, sort: ds.sort, hook: ds.keepHook });
    }
    /* torsion springs: the torques, the angle of the stroke (or of the maximum torque) and the arms across their tolerances */
    function torsDesign(st, ds) {
        var o = base('tors', st), U = o.U, m = o.m, S = U.S, E = o.Gt, Mf = U.Mf, g = sizeLimits(o.L, ds.over), type = st.type || 1, mount = st.dir || 1;
        var a1 = st.arm1 || 1, a2 = st.arm2 || 1, fix1 = (st.fix1 || 1) === 1, fix2 = (st.fix2 || 1) === 1;
        var R1s = ds.Rf, R1o = fix1 ? ds.Rfp || 0 : 0, R2s = ds.Rs, R2o = fix2 ? ds.Rsp || 0 : 0;
        if (a1 === 2 && a2 === 2) { R2s = R1s; R2o = R1o; }
        var R1 = range(R1s, R1o), R2 = range(R2s, R2o), M8r = range(ds.M8, ds.M8p), M1r = range(ds.M1, ds.M1p), A8r = range(ds.a8, ds.a8p), AHr = range(ds.aH, ds.aHp), by8 = ds.by === 2;
        var Demax = ds.Demax > 0 ? ds.Demax : 1e5, Dimin = ds.Dimin > 0 ? ds.Dimin : 0, LKmax = ds.LKmax > 0 ? ds.LKmax : 1e4;
        LKmax = Math.min(LKmax, g.Lmax);
        if (!(ds.M8 > 0) || !(ds.M1 >= 0) || ds.M1 >= ds.M8 || !(by8 ? ds.a8 > 0 : ds.aH > 0) || Dimin >= Demax || !(R1s > 0) || !(R2s > 0)) { return { err: 'input' }; }
        if (by8) { AHr[1] = A8r[1] * (1 - M1r[0] / M8r[1]); }
        var mnD = function (arm, lo) { return arm === 2 ? 2 * lo - m.dmax : arm === 4 ? 2 * lo : 0; }, mxD = function (arm, hi) { return arm === 2 ? 2 * hi + m.dmax : arm === 1 || arm === 3 ? 2 * hi : g.Demax; };
        Dimin = Math.max(Dimin, mnD(a1, R1[0]), mnD(a2, R2[0])); Demax = Math.min(Demax, mxD(a1, R1[1]), mxD(a2, R2[1]));
        if (Dimin >= Demax) { return { err: 'arm' }; }
        Demax = Math.min(Demax, g.Demax); if (Dimin >= Demax) { return { err: 'size' }; }
        var ss = ds.safe ? o.ss : 1, sf = ds.safe ? o.sf : 1, fat = o.fatigue, Kmin = Math.max(0, Mf * (M8r[0] - M1r[1]) / AHr[1]);
        var dw0 = Math.max(m.dmin, Dimin / g.cmax), dw1 = Math.min(m.dmax, Demax / g.cmin);
        if (dw0 >= dw1) { return { err: 'diameter' }; }
        dw0 = Math.max(dw0, Math.pow(3667 * Kmin * g.nmin * g.cmin / (S * E), 1 / 3));
        var sm = m.suMax * (m.hot ? 1 : m.R1); if (sm > 0) { dw0 = Math.max(dw0, Math.pow(32 * Mf * M8r[0] * ss / (PI * S * sm), 1 / 3)); }
        var wires = wireRange(m, dw0, dw1); if (!wires.length) { return { err: 'material' }; }
        var iter = 4; if (!ds.M8p) { iter--; } if (!ds.M1p) { iter--; }
        var Ar = by8 ? A8r : AHr; if (!(by8 ? ds.a8p : ds.aHp)) { iter--; }
        var full = iter === 1 && !R1o && !R2o, it = Math.pow(ITER.tors[(ds.iter || 2) - 1] / wires.length, 1 / Math.max(1, iter));
        iter = it > 1000 ? 1000 : Math.floor(it); if (iter < 1) { iter = 1; }
        var stM8 = (M8r[1] - M8r[0]) / iter || 1, stM1 = (M1r[1] - M1r[0]) / iter || 1, stA = (Ar[1] - Ar[0]) / iter || 1;
        var c1 = function (R, Dm) { return fix1 ? 0 : legCorr(a1, 2, R, Dm); }, c2 = function (R, Dm) { return fix2 ? 0 : legCorr(a2, 2, R, Dm); };
        function coils(a, M, d, Dm) { return (a * S * E * Math.pow(d, 4) / (Mf * M) - c1(R1s, Dm) - c2(R2s, Dm)) / (3667 * Dm); }
        function angle(n, M, d, Dm) { return (n * 3667 * Dm + c1(R1s, Dm) + c2(R2s, Dm)) * Mf * M / (S * E * Math.pow(d, 4)); }
        function diam(a, M, n, d, Dm) { var X = a * S * E * Math.pow(d, 4) / (Mf * M), Dn = Dm; for (var i = 0; i < 5; i++) { Dn = (X - c1(R1s, Dm) - c2(R2s, Dm)) / (3667 * n); if (Math.abs(Dn - Dm) > 0.01) { Dm = Dn; } else { break; } } return Dn; }
        var T = table(), statOK = false, fatOK = false, q0 = ds.quality || 4, ssAuto = o.ss, sfAuto = o.sf;
        wires.forEach(function (d) {
            var sr = strength(m, U, st, d, 'tors'), sA = sr.tA, s8A = sA / ss, Dm0 = d * g.cmin, Dm1 = d * g.cmax;
            if (Dm0 < Dimin + d) { Dm0 = Dimin + d; } if (Dm1 > Demax - d) { Dm1 = Demax - d; }
            if (a1 === 2) { Dm0 = Math.max(Dm0, 2 * R1[0]); Dm1 = Math.min(Dm1, 2 * R1[1]); } else if (a2 === 2) { Dm0 = Math.max(Dm0, 2 * R2[0]); Dm1 = Math.min(Dm1, 2 * R2[1]); }
            for (var M8 = M8r[0]; M8 <= M8r[1] + 0.001; M8 += stM8) {
                if (Math.pow(32 * Mf * M8 / (PI * S * s8A), 1 / 3) > d || Dm0 > Dm1) { continue; }
                statOK = true;
                for (var M1 = M1r[0]; M1 <= M1r[1] + 0.001; M1 += stM1) {
                    if (M1 >= M8) { continue; }
                    for (var Al = Ar[0]; Al <= Ar[1] + 0.001; Al += stA) {
                        var nold = 0, A8b = by8 ? Al : Al * M8 / (M8 - M1), Dst = (Dm1 - Dm0) / iter;
                        for (var j = 0; j <= iter; j++) {
                            var A8 = A8b, Dm = Dm0 + j * Dst, n = roundN(coils(A8, M8, d, Dm), ds.div || 4), A1, AH, Al8;
                            Dm = A8 * S * E * Math.pow(d, 4) / (Mf * 3667 * M8 * n);
                            A1 = A8 - (by8 ? A8 * (M8 - M1) / M8 : Al); AH = A8 - A1; Al8 = A8;
                            if (!fix1 || !fix2) { Dm = diam(A8, M8, n, d, Dm); A1 = angle(n, M1, d, Dm); A8 = angle(n, M8, d, Dm); AH = A8 - A1; Al8 = Mf * 3667 * M8 * n * Dm / (S * E * Math.pow(d, 4)); }
                            var corr = corrBend(st.corr || 1, Dm / d), s8 = 32 * Mf * M8 / (PI * S * d * d * d), s8c = s8 * corr;
                            if (n === nold || n < g.nmin || Dm < Dm0 || Dm > Dm1 || s8c > s8A) { continue; }
                            nold = n;
                            var t, LK, ok;
                            if (type === 1) { t = d; LK = (n + 1) * d; if (mount === 1) { LK += Al8 * d / 360; } ok = LKmax >= 1.05 * LK && LK <= Dm * g.LDmax; }
                            else {
                                var tmax = Math.min((Dm * g.LDmax - d) / n, (LKmax - d) / n, Dm * g.tDmax), tmin = Math.max(roundTo(d * 1.05, 2), Dm * g.tDmin);
                                if (tmin <= tmax) { t = Math.min(tmax, Math.max(tmin, roundTo((g.tDmax + g.tDmin) * Dm / 2, 2))); LK = n * t + d; ok = true; } else { ok = false; }
                            }
                            if (ok && mount === 2) { ok = Dm / (1 - Al8 / (360 * n)) + d <= Demax; }
                            if (ok && mount === 1) { ok = Dm / (1 + Al8 / (360 * n)) - d >= Dimin; }
                            var r1, r2, A, B;
                            if (ok) {
                                var fitR = function (arm, Rsv, Rr, o2) { if (arm === 2) { return Dm / 2; } var r = Rsv; if (arm === 4) { r = Math.max(Rr[0], Math.min(r, (Dm - 2 * d) / 2)); } else { r = Math.min(Rr[1], Math.max(r, (Dm + 2 * d) / 2)); } return o2 ? r : Rsv; };
                                r1 = fitR(a1, R1s, R1, R1o); r2 = fitR(a2, R2s, R2, R2o);
                                var arm = function (id, R) {
                                    var rr = 2 * d, Rl = 3 * rr;
                                    if (id === 1) { rr = 0; Rl = Math.sqrt(Math.max(0, R * R - Dm * Dm / 4)) + 2 * d; }
                                    else if (id === 3) { if ((Dm + d) / 2 > R - rr) { rr = R - (Dm + d) / 2; } if (rr < d) { rr = d; } if (R - (Dm + d) / 2 > Rl - 2 * d) { Rl = R - (Dm + d) / 2 + 2 * d; } }
                                    else if (id === 4) { if ((Dm - d) / 2 < R + rr) { rr = (Dm - d) / 2 - R; } if (rr < d) { rr = d; } if ((Dm - d) / 2 - R > Rl - 2 * d) { Rl = (Dm - d) / 2 - R + 2 * d; } }
                                    return { r: rr, L: Math.floor(10 * Rl + 1) / 10 };
                                };
                                A = arm(a1, r1); B = arm(a2, r2);
                            }
                            if (ok && ds.armCheck) {
                                var rb = A.r > 0 ? (B.r > 0 && A.r > B.r ? B.r : A.r) : B.r;
                                if (rb > 0) { var kb = corrBend(st.corr || 1, 2 * rb / d + 1); if (kb > corr) { s8c = s8 * kb; } ok = s8c <= s8A; }
                            }
                            var saff = 0;
                            if (ok && fat) {
                                fatOK = true;
                                var smx = sr.tf / (1 - ((sr.Su - sr.tf) / sr.Su) * (M1 / M8)); if (smx > sA) { smx = sA; }
                                saff = smx / s8c; ok = saff >= sf;
                            }
                            if (!ok) { continue; }
                            var safs = sA / s8c, mass = (3.2 * Dm * n + A.L + B.L) * PI * d * d / 4 * m.rho / (U.si ? 1e9 : 1728), q = 0.001;
                            var w0 = a1 === 1 ? 180 * Math.asin(Math.min(1, Dm / (2 * r1))) / PI - 90 : 0, x0 = a2 === 1 ? 180 * Math.asin(Math.min(1, Dm / (2 * r2))) / PI - 90 : 0;
                            var d0 = 360 - 360 * (n - Math.floor(n)) + w0 + x0; d0 = d0 < 0 ? d0 + 360 : d0 > 360 ? d0 - 360 : d0;
                            if (q0 === 2) { q += mass; }
                            else if (q0 === 3) { q += fat ? Math.abs(1 - sfAuto / saff) : Math.abs(1 - ssAuto / safs); }
                            else {
                                q += Math.abs(1 - M8 / ds.M8) + (ds.M1 > 0 ? Math.abs(1 - M1 / ds.M1) : 0) + (by8 ? Math.abs(1 - A8 / ds.a8) : Math.abs(1 - AH / ds.aH)) + Math.abs(1 - r1 / R1s) + Math.abs(1 - r2 / R2s);
                                if (q0 > 1 || full) { q += Math.abs(1 - ssAuto / safs) + mass / (U.si ? 2 : 4); }
                            }
                            keep(T, { D: Dm, De: Dm + d, Di: Dm - d, d: d, n: n, d0: d0, a1: A1, a8: A8, Rf: r1, Rs: r2, M1: M1, M8: M8, s8: s8, safs: safs, saff: saff, mass: mass, q: q, t: t, r1: A.r, r2: B.r, LR1: A.L, LR2: B.L });
                        }
                    }
                }
            }
        });
        return finish(T, { statOK: statOK, fatOK: fatOK, fat: fat, q0: q0, full: full, sort: ds.sort });
    }

    window.SPRD = { units: units, LIM: LIM, LIFE: LIFE, standards: standards, materials: materials, material: material, strength: strength, nextWire: nextWire, minWire: minWire,
        comp: comp, compSuggest: compSuggest, compDesign: compDesign, ext: ext, extDesign: extDesign, tors: tors, torsSuggest: torsSuggest, torsDesign: torsDesign,
        sortRows: sortRows, hookRadii: hookRadii, HOOKNC: HOOKNC, buckling: buckling, PI: PI };
})();

/* ── Drawings ── drawings for the spring design pages: a compression spring at its free, working and solid lengths, an extension
   spring with its hooks at rest and stretched, and a torsion spring along its axis with its legs at each torque and from the
   side; each to scale, with the main sizes. Shared code: calc-core.js. */
(function () {
    'use strict';
    var C = window.CORE, PI = Math.PI;
    function f(v) { v = +v; return isFinite(v) ? +v.toFixed(1) : 0; }   /* a value off the page (from inputs that make no sense) draws at nought, never as NaN */
    function esc(s) { return C.esc(String(s).replace(/-?NaN|-?Infinity/g, '–')); }   /* a label from inputs that make no sense reads as a dash */
    function Pen() { this.s = ''; this.x0 = 1e9; this.y0 = 1e9; this.x1 = -1e9; this.y1 = -1e9; }
    Pen.prototype.ext = function (x, y) { if (x < this.x0) { this.x0 = x; } if (x > this.x1) { this.x1 = x; } if (y < this.y0) { this.y0 = y; } if (y > this.y1) { this.y1 = y; } };
    Pen.prototype.d = function (pts, closed) { var me = this; return pts.map(function (q, i) { me.ext(q[0], q[1]); return (i ? 'L' : 'M') + f(q[0]) + ' ' + f(q[1]); }).join('') + (closed ? 'Z' : ''); };
    Pen.prototype.poly = function (pts, cls, closed, style) { this.s += '<path d="' + this.d(pts, closed) + '" class="' + cls + '"' + (style ? ' style="' + style + '"' : '') + '/>'; };
    Pen.prototype.line = function (x1, y1, x2, y2, cls, style) { this.ext(x1, y1); this.ext(x2, y2); this.s += '<line x1="' + f(x1) + '" y1="' + f(y1) + '" x2="' + f(x2) + '" y2="' + f(y2) + '" class="' + cls + '"' + (style ? ' style="' + style + '"' : '') + '/>'; };
    Pen.prototype.circle = function (x, y, r, cls) { this.ext(x - r, y - r); this.ext(x + r, y + r); this.s += '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(Math.max(0.3, r)) + '" class="' + cls + '"/>'; };
    Pen.prototype.rect = function (x, y, w, h, cls) { this.poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], cls, true); };
    Pen.prototype.text = function (x, y, t, cls, anchor) {
        var w = t.length * 6.9;
        this.ext(anchor === 'end' ? x - w : anchor === 'middle' ? x - w / 2 : x, y - 11); this.ext(anchor === 'end' ? x : anchor === 'middle' ? x + w / 2 : x + w, y + 3);
        this.s += '<text x="' + f(x) + '" y="' + f(y) + '" class="' + cls + '"' + (anchor ? ' text-anchor="' + anchor + '"' : '') + '>' + esc(t) + '</text>';
    };
    /* the figures of sizes go over every line, on a ground of their own, so that no extension line runs through them */
    Pen.prototype.figure = function () { var k = this.s; this.s = ''; this.text.apply(this, arguments); this.top = (this.top || '') + this.s.replace(/class="(wd-dtxt|wd-dev)"/g, 'class="$1 cd-bg"'); this.s = k; };
    Pen.prototype.dimH = function (xa, xb, yFrom, y, t) {
        var me = this, dn = y > yFrom;
        [xa, xb].forEach(function (x) { me.line(x, yFrom + (dn ? 2 : -2), x, y + (dn ? 4 : -4), 'wd-ext'); });
        this.line(xa, y, xb, y, 'wd-dim'); [xa, xb].forEach(function (x) { me.line(x - 3, y + 3, x + 3, y - 3, 'wd-dim'); });
        if (t) { this.figure((xa + xb) / 2, dn ? y + 16 : y - 6, t, 'wd-dtxt', 'middle'); }
    };
    Pen.prototype.dimV = function (x, ya, yb, xFrom, t, left) {
        var me = this, rt = x > xFrom;
        [ya, yb].forEach(function (y) { me.line(xFrom + (rt ? 2 : -2), y, x + (rt ? 4 : -4), y, 'wd-ext'); });
        this.line(x, ya, x, yb, 'wd-dim'); [ya, yb].forEach(function (y) { me.line(x - 3, y + 3, x + 3, y - 3, 'wd-dim'); });
        if (t) { this.figure(left ? x - 6 : x + 6, (ya + yb) / 2 + 4, t, 'wd-dtxt', left ? 'end' : 'start'); }
    };
    Pen.prototype.svg = function (label, maxW) {
        var pad = 6, x = this.x0 - pad, y = this.y0 - pad, w = this.x1 - this.x0 + 2 * pad, h = this.y1 - this.y0 + 2 * pad, W = Math.min(w, maxW || w);
        return '<svg viewBox="' + f(x) + ' ' + f(y) + ' ' + f(w) + ' ' + f(h) + '" width="' + f(W) + '" height="' + f(W / w * h) + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + esc(label) + '">' + this.s + (this.top || '') + '</svg>';
    };

    /* ── A coil seen from the side: the wire centres at each half turn; the half turns in front drawn solid ── */
    function coils(P, pts, w) {
        var back = '', front = '', i;
        for (i = 0; i + 1 < pts.length; i++) {
            var a = pts[i], b = pts[i + 1], seg = 'M' + f(a[0]) + ' ' + f(a[1]) + 'L' + f(b[0]) + ' ' + f(b[1]);
            P.ext(a[0], a[1]); P.ext(b[0], b[1]);
            if (i % 2 === 0) { front += seg; } else { back += seg; }
        }
        P.s += '<path d="' + back + '" class="sg-wire-back" style="stroke-width:' + f(Math.max(1, w)) + 'px"/>';
        P.s += '<path d="' + front + '" class="sg-wire" style="stroke-width:' + f(Math.max(1.2, w)) + 'px"/>';
        pts.forEach(function (q) { P.circle(q[0], q[1], w / 2, 'sg-sec'); });
    }
    /* half-turn centres from y = 0 up: the end coils closed (pitch d) at each end, the active coils spread over the rest */
    function helix(x0, nAct, nEnd, d, L, D, sc) {
        var endH = Math.max(0, Math.min(20, Math.round(nEnd))), act = Math.max(1, Math.min(400, Math.round(2 * nAct))), half = act + 2 * endH, pts = [], y = d / 2, i;
        var pAct = Math.max(d, (L - d - 2 * endH * d / 2) / (act / 2));
        for (i = 0; i <= half; i++) {
            pts.push([x0 + (i % 2 === 0 ? -1 : 1) * D / 2 * sc, -y * sc]);
            y += i < endH || i >= half - endH ? d / 2 : pAct / 2;
        }
        var top = -pts[pts.length - 1][1] / sc, k = (L - d) / Math.max(1e-9, top - d / 2);
        return pts.map(function (q, j) { return [q[0], j === 0 ? q[1] : -(d / 2 + (-q[1] / sc - d / 2) * k) * sc]; });
    }

    /* ── Compression spring at L0, L1, L8 and at the solid length L9, side by side to one scale ── */
    function compression(o, S, F) {
        var P = new Pen(), D = S.D, d = S.d, L0 = o.L0 || S.L0, cols = F.narrow ? 2 : 4, sc = Math.min((F.narrow ? 200 : 250) / L0, (F.narrow ? 110 : 90) / (D + d)), gap = Math.max((D + d) * sc + 56, F.narrow ? 0 : 230), rowH = L0 * sc + 112;
        var states = [['L0', L0, 'Free'], ['L1', o.L1, 'Minimum load'], ['L8', o.L8, 'Maximum load'], ['L9', o.L9, 'Solid']];
        var ground = o.nG > 0, ends = o.nC / 2;
        states.forEach(function (q, i) {
            var x0 = (i % cols) * gap, y0 = Math.floor(i / cols) * rowH, L = Math.max(o.L9, q[1]), pts = helix(x0, S.n, ends, d, L, D, sc).map(function (p) { return [p[0], p[1] + y0]; });
            P.rect(x0 - (D + d) / 2 * sc - 6, y0, (D + d) * sc + 12, 4, 'sg-plate');
            P.rect(x0 - (D + d) / 2 * sc - 6, y0 - L * sc - 4, (D + d) * sc + 12, 4, 'sg-plate');
            coils(P, pts, d * sc);
            if (ground) { P.line(x0 - (D + d) / 2 * sc, y0 - d * sc / 2, x0 + (D + d) / 2 * sc, y0 - d * sc / 2, 'wd-ext'); }
            P.line(x0, y0 + 10, x0, y0 - L * sc - 6, 'wd-axis');
            P.text(x0, y0 - L0 * sc - 24, q[2], 'wd-dtxt', 'middle');
            P.text(x0, y0 - L * sc - 9, q[0] + ' ' + F.len(q[1]), 'wd-dtxt', 'middle');
        });
        P.dimH(-D / 2 * sc, D / 2 * sc, 6, 24, 'D ' + F.len(D));
        P.text(-(D + d) / 2 * sc - 10, -L0 * sc / 2, 'd ' + F.len(d), 'wd-dtxt', 'end');
        return P.svg('The compression spring free, at the minimum and maximum loads, and solid', 900);
    }

    /* ── Extension spring with its hooks: free, at F1 and at F8 ── */
    var HOOKSHAPE = ['half', 'full', 'side', 'twist', 'twistside', 'inside', 'raised', 'raisedside', 'small', 'smallside', 'incl', 'swivel', 'bolt', 'screw', 'shackle', 'none'];
    function hook(P, x0, yEnd, up, kind, LH, D, d, sc, cls) {
        var s = up ? -1 : 1, R = Math.max(d, Math.min(LH, D) / 2), w = Math.max(1.2, d * sc), st = 'stroke-width:' + f(w) + 'px;fill:none';
        function loop(r, yc, open) { var a, pts = []; for (a = 0; a <= 48; a++) { var t = PI / 2 + (open || 2 * PI) * a / 48; pts.push([x0 + r * sc * Math.cos(t), yc + s * r * sc * Math.sin(t) * -1]); } P.poly(pts, cls, false, st); }
        if (kind === 'none') { return; }
        if (kind === 'side' || kind === 'twistside' || kind === 'raisedside' || kind === 'smallside') {
            P.line(x0 - R * sc, yEnd, x0, yEnd, cls, 'stroke-width:' + f(w) + 'px');
            P.line(x0, yEnd, x0, yEnd + s * LH * sc, cls, 'stroke-width:' + f(w) + 'px'); return;
        }
        if (kind === 'swivel' || kind === 'bolt' || kind === 'screw' || kind === 'shackle') {
            var hc = Math.max(d, LH * 0.45);
            P.poly([[x0 - D / 2 * sc, yEnd], [x0 - D / 5 * sc, yEnd + s * hc * sc], [x0 + D / 5 * sc, yEnd + s * hc * sc], [x0 + D / 2 * sc, yEnd]], cls, false, st);
            if (kind === 'bolt' || kind === 'screw') { P.rect(x0 - d * sc, Math.min(yEnd + s * hc * sc, yEnd + s * LH * sc), 2 * d * sc, Math.abs(LH - hc) * sc, 'sg-plate'); }
            else { var rr = Math.max(d, (LH - hc) / 2); loop(rr, yEnd + s * (hc + rr) * sc); }
            return;
        }
        if (kind === 'raised') { P.line(x0, yEnd, x0, yEnd + s * (LH - 2 * R) * sc, cls, 'stroke-width:' + f(w) + 'px'); loop(R, yEnd + s * (LH - R) * sc); return; }
        if (kind === 'small') { var r2 = Math.max(d, LH / 2); loop(r2, yEnd + s * r2 * sc); return; }
        if (kind === 'half') { loop(Math.min(R, LH), yEnd + s * 0, PI); return; }
        loop(Math.max(d, LH / 2), yEnd + s * (LH / 2) * sc);
    }
    function extension(o, S, F) {
        var P = new Pen(), D = S.D, d = S.d, L0 = o.L0, Lm = Math.max(o.L8, L0), cols = F.narrow ? 2 : 3, sc = Math.min(260 / Lm, (F.narrow ? 100 : 85) / (D + d)), gap = Math.max((D + d) * sc + 60, F.narrow ? 0 : 310), rowH = Lm * sc + 118, kind = HOOKSHAPE[(S.hook || 2) - 1];
        [['L0', L0, 'Free'], ['L1', o.L1, 'Minimum load'], ['L8', o.L8, 'Maximum load']].forEach(function (q, i) {
            var x0 = (i % cols) * gap, y0 = Math.floor(i / cols) * rowH, LH = o.LH, LK = q[1] - 2 * LH, n = S.n, LKd = Math.max(d * (n + 1), LK);
            var pts = helix(x0, n, 0, d, LKd, D, sc).map(function (p) { return [p[0], p[1] - LH * sc + y0]; });
            hook(P, x0, y0 - LH * sc, false, kind, LH, D, d, sc, 'sg-wire');
            hook(P, x0, y0 - (LH + LKd) * sc, true, kind, LH, D, d, sc, 'sg-wire');
            coils(P, pts, d * sc);
            P.line(x0, y0 + 10, x0, y0 - q[1] * sc - 10, 'wd-axis');
            P.text(x0, y0 - Lm * sc - 30, q[2], 'wd-dtxt', 'middle');
            P.text(x0, y0 - q[1] * sc - 12, q[0] + ' ' + F.len(q[1]), 'wd-dtxt', 'middle');
        });
        P.dimV(-(D + d) / 2 * sc - 14, 0, -o.LH * sc, -(D + d) / 2 * sc, 'LH ' + F.len(o.LH), true);
        P.dimV(-(D + d) / 2 * sc - 14, -o.LH * sc, -(o.LH + o.LK) * sc, -(D + d) / 2 * sc, 'LK ' + F.len(o.LK), true);
        P.dimH(-D / 2 * sc, D / 2 * sc, 6, 24, 'D ' + F.len(D));
        P.text(0, 54, 'd ' + F.len(d), 'wd-dtxt', 'middle');   /* the wire, under its mean diameter */
        return P.svg('The extension spring free and at the minimum and maximum loads', 900);
    }

    /* ── Torsion spring: along its axis with the legs at rest, at M1 and at M8, and from the side ── */
    function legPath(arm, R, D, ang, Lg, sc) {
        /* the working end of a leg at angle ang (radians, anticlockwise from +x), seen along the axis */
        var r = D / 2, c = Math.cos(ang), s = Math.sin(ang);
        if (arm === 1) { var tl = Math.sqrt(Math.max(0, R * R - r * r)); return [[r * c, -r * s], [r * c - tl * s, -(r * s + tl * c)]]; }
        if (arm === 3) { return [[r * c, -r * s], [Math.max(R, r + 1e-6) * c, -Math.max(R, r + 1e-6) * s]]; }
        if (arm === 4) { return [[r * c, -r * s], [R * c, -R * s]]; }
        return [[r * c, -r * s], [r * c, -r * s]];
    }
    /* ── The torsion spring seen along its axis, to scale: the body, the fixed leg held at its end, and the working leg free
       and at the two torques, each named at its end; the force on the working leg at the greater torque; the inside
       diameter across the bore, the outside one below ── */
    function torsionEnd(o, S, F) {
        var P = new Pen(), D = S.D, d = S.d, Rmax = Math.max(D / 2 + d, o.Rf, o.Rs), sc = 88 / Rmax, w = Math.max(2, Math.min(6, d * sc));
        var Ro = (D / 2 + d / 2) * sc, Ri = Math.max(1, (D / 2 - d / 2) * sc), A1 = S.arm1 || 1, A2 = S.arm2 || 1;
        P.circle(0, 0, Ro, 'sg-ring'); P.circle(0, 0, Ri, 'sg-hole');
        /* centre lines outside the bore, where the inside diameter runs across */
        P.line(-Rmax * sc - 14, 0, -Ro - 2, 0, 'wd-axis'); P.line(Ro + 2, 0, Rmax * sc + 14, 0, 'wd-axis');
        P.line(0, -Rmax * sc - 14, 0, -Ri + 4, 'wd-axis'); P.line(0, Ri - 4, 0, Rmax * sc + 14, 'wd-axis');
        function leg(arm, R, angDeg, cls) {
            var a = angDeg * PI / 180, q = legPath(arm, R, D, a, 0, sc);
            if (arm === 2) { P.circle(q[0][0] * sc, q[0][1] * sc, w / 2 + 1.5, cls === 'sg-leg' ? 'sg-sec' : 'sg-pt'); return [q[0][0] * sc, q[0][1] * sc]; }
            P.line(q[0][0] * sc, q[0][1] * sc, q[1][0] * sc, q[1][1] * sc, cls, 'stroke-width:' + f(w) + 'px' + (cls === 'sg-legfree' ? ';stroke-linecap:butt;stroke-dasharray:' + f(w * 1.4) + ' ' + f(w) : ''));
            var ex = q[1][0] - q[0][0], ey = q[1][1] - q[0][1], el = Math.hypot(ex, ey) || 1;
            return [q[1][0] * sc, q[1][1] * sc, ex / el, ey / el];
        }
        /* the fixed leg at 0°, held at its end; the working leg free (dashed), at M1 (pale) and at M8 */
        var pf = leg(A2, o.Rs, 0, 'sg-leg');
        if (A2 !== 2) { for (var g = -6; g <= 6; g += 4) { P.line(pf[0] + g, pf[1] - 2, pf[0] + g + 4, pf[1] - 7, 'pl-hatch'); } P.line(pf[0] - 8, pf[1] - 2, pf[0] + 8, pf[1] - 2, 'pl-ground'); }
        var p0 = leg(A1, o.Rf, o.d0, 'sg-legfree'), p1 = leg(A1, o.Rf, o.d1, 'sg-leg1'), p8 = leg(A1, o.Rf, o.d8, 'sg-leg8s');
        /* the force at the end of the working leg at M8, pushing it the way the spring is wound */
        var ph = Math.atan2(-p8[1], p8[0]), sg = o.d8 < o.d0 ? 1 : -1, ux = sg * Math.sin(ph), uy = sg * Math.cos(ph), L8 = 30;
        P.line(p8[0] - ux * L8, p8[1] - uy * L8, p8[0] - ux * 7, p8[1] - uy * 7, 'wd-load');
        P.poly([[p8[0] - ux * 2, p8[1] - uy * 2], [p8[0] - ux * 9 - uy * 4, p8[1] - uy * 9 + ux * 4], [p8[0] - ux * 9 + uy * 4, p8[1] - uy * 9 - ux * 4]], 'wd-loadhead', true);
        /* a name at the end of each leg, pushed outward along the leg so the names clear the ring */
        var boxes = [];
        /* each name beyond the end of its leg, along the leg; carried further out along it (with a short leader) until it
           clears the body and the other names */
        function hits(b) {
            var cx = Math.max(b[0], Math.min(0, b[1])), cy = Math.max(b[2], Math.min(0, b[3]));
            if (Math.hypot(cx, cy) < Ro + 3) { return true; }
            return boxes.some(function (q) { return b[0] < q[1] + 4 && b[1] > q[0] - 4 && b[2] < q[3] + 2 && b[3] > q[2] - 2; });
        }
        var names = [];
        function tag(p, t, cls) {
            var ux2 = p.length > 2 ? p[2] : p[0] / (Math.hypot(p[0], p[1]) || 1), uy2 = p.length > 2 ? p[3] : p[1] / (Math.hypot(p[0], p[1]) || 1);
            var tw = t.length * 6.9, right = ux2 >= -0.2, k, x, y, b;
            for (k = 0; k <= 12; k++) {
                var gx = 8 + 6 * k;
                x = p[0] + ux2 * gx; y = p[1] + uy2 * gx + (uy2 > 0.5 ? 10 : uy2 < -0.5 ? -2 : 4);
                b = right ? [x, x + tw, y - 11, y + 3] : [x - tw, x, y - 11, y + 3];
                if (!hits(b)) { break; }
            }
            if (k > 1) { P.line(p[0] + ux2 * 3, p[1] + uy2 * 3, p[0] + ux2 * (gx - 4), p[1] + uy2 * (gx - 4), 'wd-ext'); }
            boxes.push(b); names.push([x, y, t, cls + ' cd-bg', right ? 'start' : 'end']);
        }
        var ftx = p8[0] - ux * (L8 + 4), fty = p8[1] - uy * (L8 + 4) + (uy < 0 ? 12 : -2), ft = 'F8 ' + F.force(o.F8) + ' at Rf ' + F.len(o.Rf), fw = ft.length * 7.2;
        P.text(ftx, fty, ft, 'wd-ltxt', ux > 0 ? 'end' : 'start'); boxes.push(ux > 0 ? [ftx - fw, ftx, fty - 12, fty + 3] : [ftx, ftx + fw, fty - 12, fty + 3]);
        tag(pf, 'Fixed leg, Rs ' + F.len(o.Rs), 'wd-dtxt'); tag(p0, 'Free', 'wd-dtxt'); tag(p1, 'At M1', 'wd-dtxt'); tag(p8, 'At M8', 'wd-dtxt');
        names.forEach(function (q) { P.text(q[0], q[1], q[2], q[3], q[4]); });      /* over the leaders */

        /* the inside diameter across the bore, its figure above the line; the outside diameter below the body */
        P.line(-Ri, 0, Ri, 0, 'wd-dim'); [-Ri, Ri].forEach(function (x) { P.line(x - 3, 3, x + 3, -3, 'wd-dim'); });
        var ti = 'Di ' + F.len(D - d);
        if (ti.length * 6.9 + 8 <= 2 * Ri) { P.text(0, -5, ti, 'wd-dtxt', 'middle'); } else { P.line(Ri, 0, Ro + 10, 0, 'wd-dim'); P.text(Ro + 13, 4, ti, 'wd-dtxt'); }
        var yb = Math.max(Ro, Rmax * sc) + 30;
        P.dimH(-Ro, Ro, 0, yb, 'De ' + F.len(D + d));
        return P.svg('The torsion spring seen along its axis: the fixed leg, and the working leg free and at the two torques', 340);
    }
    /* ── The angles between the legs, drawn as a dial: the fixed leg at 0°, each position of the working leg a line from
       the axis at its angle, with an arc from the fixed leg, the smallest angle nearest the middle ── */
    function torsionAngles(o, S, F) {
        var P = new Pen(), R = 88, rs = 16, sgn = (S.dir || 1) === 1 ? 1 : -1;
        P.circle(0, 0, rs, 'sg-ring');
        var rows = [[o.d8, 'At M8', 'sg-leg8s', 'sg-arc8'], [o.d1, 'At M1', 'sg-leg1', 'sg-arc1'], [o.d0, 'Free', 'sg-legfree', 'sg-arcfree']];
        rows.sort(function (p, q) { return p[0] - q[0]; });
        function pt(r, deg) { var a = deg * PI / 180; return [r * Math.cos(a), -r * Math.sin(a)]; }
        P.line(rs, 0, R + 6, 0, 'sg-leg', 'stroke-width:3px');
        P.text(R + 10, 4, 'Fixed leg 0°', 'wd-dtxt');
        var tags = [[R + 10, 4]];
        rows.forEach(function (q, i) {
            var ra = 30 + i * 15, arc = [], k, n = Math.max(8, Math.min(180, Math.round(Math.abs(q[0]) / 4)));   /* a silly angle still draws quickly */
            for (k = 0; k <= n; k++) { arc.push(pt(ra, q[0] * k / n)); }
            P.poly(arc, q[3], false);
            var e = pt(R + 6, q[0]), s0 = pt(rs, q[0]);
            P.line(s0[0], s0[1], e[0], e[1], q[2], 'stroke-width:3px');
            var c = Math.cos(q[0] * PI / 180), lx = e[0] + 8 * c, ly = e[1] - 8 * Math.sin(q[0] * PI / 180) + 4;
            tags.forEach(function (t) { if (Math.abs(t[1] - ly) < 13 && Math.abs(t[0] - lx) < 100) { ly = t[1] + (ly >= t[1] ? 13 : -13); } });
            tags.push([lx, ly]);
            P.text(lx, ly, q[1] + ' ' + F.deg(q[0]), 'wd-dtxt', c >= 0 ? 'start' : 'end');
        });
        P.text(0, R + 34, 'The torque winds the working leg ' + (sgn === 1 ? 'in the winding direction' : 'in the unwinding direction'), 'wd-small', 'middle');
        P.text(0, R + 50, 'The coil diameter ' + (sgn === 1 ? 'decreases' : 'increases'), 'wd-small', 'middle');
        return P.svg('The angles between the legs, free and at the two torques', 320);
    }
    function torsionSide(o, S, F) {
        var P = new Pen(), D = S.D, d = S.d, LK = o.LK, sc = Math.min(200 / Math.max(LK, D), 120 / (D + d)), n = S.n, half = Math.max(2, Math.min(400, Math.round(2 * n))), pts = [], i, pitch = (LK - d) / Math.max(1, n);
        for (i = 0; i <= half; i++) { pts.push([(i * pitch / 2 + d / 2) * sc, (i % 2 === 0 ? -1 : 1) * D / 2 * sc]); }
        /* each turn drawn as a wire with its own outline, the back halves first and lighter, so close coils stay apart */
        var ww = Math.max(1.2, d * sc), back = '', front = '';
        for (i = 0; i + 1 < pts.length; i++) { var sg = 'M' + f(pts[i][0]) + ' ' + f(pts[i][1]) + 'L' + f(pts[i + 1][0]) + ' ' + f(pts[i + 1][1]); P.ext(pts[i][0], pts[i][1]); P.ext(pts[i + 1][0], pts[i + 1][1]); if (i % 2 === 0) { front += sg; } else { back += sg; } }
        P.s += '<path d="' + back + '" class="sg-wire-back" style="stroke-width:' + f(ww) + 'px"/>';
        P.s += '<path d="' + front + '" class="sg-wire-edge" style="stroke-width:' + f(ww) + 'px"/>';
        P.s += '<path d="' + front + '" class="sg-wire-face" style="stroke-width:' + f(Math.max(0.6, ww - 1.6)) + 'px"/>';
        var lw = 'stroke-width:' + f(ww) + 'px';
        var a = pts[0], b = pts[pts.length - 1], L1 = Math.max(o.LR1, d) * sc, L2 = Math.max(o.LR2, d) * sc;
        var e1 = [(S.arm1 || 1) === 2 ? b[0] + L1 : b[0], (S.arm1 || 1) === 2 ? b[1] : b[1] - L1 * (b[1] < 0 ? 1 : -1)];
        var e2 = [(S.arm2 || 1) === 2 ? a[0] - L2 : a[0], (S.arm2 || 1) === 2 ? a[1] : a[1] - L2 * (a[1] < 0 ? 1 : -1)];
        P.line(b[0], b[1], e1[0], e1[1], 'sg-wire', lw); P.line(a[0], a[1], e2[0], e2[1], 'sg-wire', lw);
        P.line(-12, 0, LK * sc + 12, 0, 'wd-axis');
        var yB = D / 2 * sc + d * sc;
        P.dimH(0, LK * sc, yB, yB + 22, 'LK ' + F.len(LK)); P.text(LK * sc / 2, yB + 58, 'Wire d ' + F.len(d) + ', ' + (Math.round(n * 100) / 100) + ' coils', 'wd-dtxt', 'middle');
        /* the legs' lengths, beside each leg standing up from the body */
        if ((S.arm1 || 1) !== 2 && e1[1] < b[1]) { var xr = LK * sc + 16; P.line(b[0] + ww / 2 + 2, e1[1], xr + 4, e1[1], 'wd-ext'); P.line(b[0] + ww / 2 + 2, b[1], xr + 4, b[1], 'wd-ext'); P.line(xr, e1[1], xr, b[1], 'wd-dim'); P.line(xr - 3, e1[1] + 3, xr + 3, e1[1] - 3, 'wd-dim'); P.line(xr - 3, b[1] + 3, xr + 3, b[1] - 3, 'wd-dim'); P.text(xr + 6, (e1[1] + b[1]) / 2 + 4, 'LR1 ' + F.len(o.LR1), 'wd-dtxt', 'start'); }
        if ((S.arm2 || 1) !== 2 && e2[1] < a[1]) { var xl = -16; P.line(a[0] - ww / 2 - 2, e2[1], xl - 4, e2[1], 'wd-ext'); P.line(xl, e2[1], xl, a[1], 'wd-dim'); P.line(xl - 3, e2[1] + 3, xl + 3, e2[1] - 3, 'wd-dim'); P.text(xl - 6, (e2[1] + a[1]) / 2 + 4, 'LR2 ' + F.len(o.LR2), 'wd-dtxt', 'end'); }
        return P.svg('The torsion spring from the side, with its legs and sizes', 360);
    }

    window.SPRDDRAW = { compression: compression, extension: extension, torsionEnd: torsionEnd, torsionAngles: torsionAngles, torsionSide: torsionSide };
})();
