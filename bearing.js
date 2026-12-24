/* bearing.js – the Rolling Bearing page: the calculation. */
/* ── Calculation ── rolling bearings: loads a maker's catalogue with its sizes (bearing-<cat>.js) on demand, works out the equivalent loads with the factors of each design, the basic and modified rating life after ISO 281,
   the static safety factor, the minimum load and the friction; and a varying load and a pair of angular contact bearings.
   Units inside: N, mm, rpm, mm²/s, W. The inch catalogue is worked in its own pounds and inches and the results converted. */
(function () {
    'use strict';
    var LBF = 4.448222, IN = 25.4;
    var CATS = { skf: { n: 'SKF', d: 'Metric bearings, SKF catalogue' }, fag: { n: 'FAG and INA', d: 'Metric bearings, FAG and INA catalogue' }, metric: { n: 'Metric', d: 'Metric bearings, several manufacturers' }, inch: { n: 'Inch', d: 'Inch bearings, several manufacturers' } };
    /* ISO 281:2007 */
    var REL = [[90, 1], [95, 0.64], [96, 0.55], [97, 0.47], [98, 0.37], [99, 0.25], [99.2, 0.22], [99.4, 0.19], [99.6, 0.16], [99.8, 0.12], [99.9, 0.093], [99.92, 0.087], [99.94, 0.08], [99.95, 0.077]];
    var CLEAN = [['Very high cleanliness, as in the laboratory', 1, 1], ['High cleanliness: very fine filter, or sealed and greased for life', 0.7, 0.85], ['Normal cleanliness: fine filter', 0.55, 0.7],
        ['Slight contamination', 0.4, 0.5], ['Typical contamination: wear particles from other parts', 0.2, 0.3], ['Heavy contamination: dirty surroundings, poor seals', 0.05, 0.05], ['Very heavy contamination', 0, 0]];

    /* ── loading ── */
    var ver = (function () { var s = document.currentScript && document.currentScript.src, m = s && s.match(/[?&]v=([^&]+)/); return m ? m[1] : ''; })();
    var loaded = {}, waiting = {};
    function script(name, cb) {
        if (loaded[name]) { cb(null); return; }
        if (waiting[name]) { waiting[name].push(cb); return; }
        waiting[name] = [cb];
        var el = document.createElement('script'); el.src = name + (ver ? '?v=' + ver : ''); el.async = true;
        el.onload = function () { loaded[name] = true; var w = waiting[name]; delete waiting[name]; w.forEach(function (f) { f(null); }); };
        el.onerror = function () { var w = waiting[name]; delete waiting[name]; document.head.removeChild(el); w.forEach(function (f) { f(new Error('load')); }); };
        document.head.appendChild(el);
    }
    function load(cat, cb) { script('bearing-' + cat + '.js', cb); }
    function cat(c) { return window.RBCAT && window.RBCAT[c]; }
    function have(c) { return !!(cat(c) && cat(c).rows); }

    /* ── sizes ── */
    function design(c, id) { var R = cat(c); return R ? R.designs[String(id)] : undefined; }
    function rows(c, id) { var R = cat(c), ds = design(c, id); return R && ds && R.rows ? R.rows[ds.tab] || [] : []; }
    /* a matched pair: the sizes and ratings of two bearings side by side */
    function paired(ds, b) { if (!ds.pairf) { return b; } var o = b.slice(); for (var j = 0; j < 9; j++) { if (typeof o[j + 1] === 'number' && typeof ds.pairf[j] === 'number') { o[j + 1] = o[j + 1] * ds.pairf[j]; } } return o; }
    /* the basic values of one bearing, in N and mm */
    function basics(c, ds, b) {
        var inch = c === 'inch', kF = inch ? LBF : 1000, kL = inch ? IN : 1;
        return { name: String(b[0]), d: b[1] * kL, D: b[2] * kL, B: b[3] * kL, C: b[4] * kF, C0: b[5] * kF, Pu: typeof b[6] === 'number' && b[6] > 0 ? b[6] * kF : null,
            nr: typeof b[7] === 'number' && b[7] > 0 ? b[7] : null, nmax: typeof b[8] === 'number' && b[8] > 0 ? b[8] : null, m: typeof b[9] === 'number' && b[9] > 0 ? b[9] * (inch ? 0.45359237 : 1) : null };
    }
    /* a load factor from one of the catalogue's coefficient tables, by straight-line interpolation in its first column */
    function coefLookup(R) {
        return function (tab, x, col) {
            var t = R.coef[tab]; if (!t) { return 0; }
            if (x <= t[0][0]) { return t[0][col - 1]; }
            if (x >= t[t.length - 1][0]) { return t[t.length - 1][col - 1]; }
            for (var i = 1; i < t.length; i++) {
                if (x === t[i][0]) { return t[i][col - 1]; }
                if (x < t[i][0]) { var a = t[i - 1], b = t[i]; return a[col - 1] + (b[col - 1] - a[col - 1]) * (x - a[0]) / (b[0] - a[0]); }
            }
            return t[t.length - 1][col - 1];
        };
    }
    /* a value from one of the catalogue's tables, by row and column (from 1) */
    function cellLookup(R) { return function (ref, i, j) { var t = R.T[ref]; return t && t[i - 1] ? t[i - 1][j - 1] : 0; }; }
    /* the factors of one bearing under one load. o: Fr, Fa (N, already times the load factor), n, nu, o1, o2, pair */
    function factors(c, id, braw, o) {
        var R = cat(c), ds = design(c, id), fn = R.calcs[ds.calc], inch = c === 'inch', kF = inch ? LBF : 1, kL = inch ? IN : 1;
        var b = o.pair ? paired(ds, braw) : braw;
        var E = { Fr: o.Fr / kF, Fa: o.Fa / kF, n: o.n, nu: o.nu, o1: o.o1 || 1, o2: o.o2 || 1, pair: o.pair ? 1 : 0, id: +id, kcol: ds.kcol, kcol2: ds.kcol2, b: b,
            C: b[4] * (inch ? 1 : 1000), C0: b[5] * (inch ? 1 : 1000), nr: b[7], nmax: b[8], d: b[1], D: b[2], dm: (b[1] + b[2]) / 2,
            star: /\*$/.test(String(b[0]).trim()), kS: inch ? IN : 1, kT: inch ? 224.8089 : 1000, kX: 1, kW: 1 };
        E.ratio = E.Fr > 0 ? E.Fa / E.Fr : 9999999;
        var r = fn(E, coefLookup(R), cellLookup(R)), out = {};
        ['e', 'X', 'Y', 'X0', 'Y0'].forEach(function (k) { out[k] = +r[k] || 0; });
        ['P', 'P0', 'Fmin', 'Famax', 'Frmax'].forEach(function (k) { var v = +r[k]; out[k] = isFinite(v) ? v * kF : 0; });
        return out;
    }
    /* ── ISO 281 ── */
    function nu1(n, dm) { return n < 1000 ? 45000 * Math.pow(n, -0.83) * Math.pow(dm, -0.5) : 4500 * Math.pow(n, -0.5) * Math.pow(dm, -0.5); }
    /* aISO for the kind: 1 radial ball, 2 radial roller, 3 thrust ball, 4 thrust roller (5, self-aligning ball, as 1) */
    function aISO(kind, kappa, x) {
        if (!(x > 0) || !(kappa > 0.1)) { return 0.1; }
        if (kind === 5) { kind = 1; }
        var k = Math.min(kappa, 4), e1 = k < 0.4 ? 0.054381 : k < 1 ? 0.19087 : 0.071739, roll = kind === 2 || kind === 4;
        var k1 = roll ? 1.5859 : 2.5671, k2 = roll ? (k < 0.4 ? 1.3993 : 1.2348) : (k < 0.4 ? 2.2649 : 1.9987), k3 = kind === 3 ? 3 : kind === 4 ? 2.5 : 1;
        var e2 = roll ? 1 : 0.83, e3 = roll ? 0.4 : 1 / 3, e4 = roll ? -9.185 : -9.3;
        var y = 1 - Math.pow(k1 - k2 / Math.pow(k, e1), e2) * Math.pow(x / k3, e3);
        var a = y > 0 ? 0.1 * Math.pow(y, e4) : 50;
        return Math.max(0.1, Math.min(50, a));
    }
    function a1Of(rel) { for (var i = 0; i < REL.length; i++) { if (Math.abs(REL[i][0] - rel) < 1e-6) { return REL[i][1]; } } return 1; }
    function puEstimate(kind, C0) { return kind === 5 ? C0 / 35.5 : kind === 2 || kind === 4 ? C0 / 8.2 : C0 / 27; }
    function expo(kind) { return kind === 2 || kind === 4 ? 10 / 3 : 3; }

    /* ── one bearing in full. I: cat, type (index), id, row (index), Fr, Fa (N, before the load factor), fd, n, Lreq (h), s0req,
       nu (mm²/s), ec, rel (%), o1, o2, pair ── */
    function solve(I) {
        var R = cat(I.cat);
        if (!R) { return { err: 'The catalogue is still loading.' }; }
        var ty = R.types[I.type], ds = design(I.cat, I.id), list = rows(I.cat, I.id), braw = list[I.row];
        if (!braw) { return { err: 'Choose a bearing size.' }; }
        var bb = basics(I.cat, ds, I.pair ? paired(ds, braw) : braw), kind = ty.grp, Fr = I.Fr * I.fd, Fa = I.Fa * I.fd;
        var f = factors(I.cat, I.id, braw, { Fr: Fr, Fa: Fa, n: I.n, nu: I.nu, o1: I.o1, o2: I.o2, pair: I.pair });
        var o = { ty: ty, ds: ds, b: bb, f: f, kind: kind, Fr: Fr, Fa: Fa, p: expo(kind) };
        o.P = f.P; o.P0 = f.P0;
        o.L10 = o.P > 0 ? Math.pow(bb.C / o.P, o.p) : Infinity; o.L10h = o.P > 0 ? o.L10 * 1e6 / (60 * I.n) : Infinity;
        o.s0 = o.P0 > 0 ? bb.C0 / o.P0 : Infinity;
        o.dm = (bb.d + bb.D) / 2; o.nu1 = nu1(I.n, o.dm); o.kappa = I.nu / o.nu1;
        o.Pu = bb.Pu || puEstimate(kind, bb.C0); o.puEst = !bb.Pu;
        o.a1 = a1Of(I.rel); o.aiso = o.P > 0 ? aISO(kind, o.kappa, I.ec * o.Pu / o.P) : 50;
        o.Lnmh = o.a1 * o.aiso * o.L10h;
        o.Mf = 0.5 * ty.mu * o.P * bb.d / 1000; o.Pf = o.Mf * I.n * Math.PI / 30;
        /* the minimum load, and which load it is checked against */
        o.minKind = ds.fmin; o.Fmin = f.Fmin;
        o.minOk = ds.fmin === 1 ? Fr >= f.Fmin : ds.fmin === 2 ? Fa >= f.Fmin : ds.fmin === 3 ? o.P >= f.Fmin : ds.fmin === 4 ? o.P0 >= f.Fmin : true;
        o.showFamax = ty.famax === 1 || (ty.famax === 2 && Fr === 0); o.showFrmax = ty.frmax === 1 || (ty.frmax === 2 && Fa === 0);
        o.checks = { L: o.L10h >= I.Lreq, Lnm: o.Lnmh >= I.Lreq, s0: o.s0 >= I.s0req, min: o.minOk, n: bb.nmax ? I.n <= bb.nmax : true,
            Fa: o.showFamax ? Fa <= f.Famax + 1e-9 : true, Fr: o.showFrmax ? Fr <= f.Frmax + 1e-9 : true,
            load: !(ty.load === 1 && Fa > 0 && !o.showFamax) && !(ty.load === 2 && Fr > 0 && !o.showFrmax) };
        return o;
    }
    /* the smallest size in the list that passes; by its outside diameter, then its width */
    function smallest(I, d0, d1, useLnm) {
        var list = rows(I.cat, I.id), best = null, bestKey = Infinity;
        for (var i = 0; i < list.length; i++) {
            var b = list[i], kL = I.cat === 'inch' ? IN : 1, d = b[1] * kL;
            if (d < d0 - 1e-9 || d > d1 + 1e-9) { continue; }
            var o = solve(Object.assign({}, I, { row: i }));
            if (o.err || !o.checks.L || (useLnm && !o.checks.Lnm) || !o.checks.s0 || !o.checks.n || !o.checks.Fa || !o.checks.Fr || !o.checks.min || !o.checks.load) { continue; }
            var key = b[2] * kL * 1000 + b[3] * kL;
            if (key < bestKey) { bestKey = key; best = i; }
        }
        return best;
    }
    /* a load that changes: each part with its own loads, speed and share of the time */
    function varying(I, parts) {
        var R = cat(I.cat), ty = R.types[I.type], ds = design(I.cat, I.id), braw = rows(I.cat, I.id)[I.row];
        if (!braw) { return null; }
        var bb = basics(I.cat, ds, I.pair ? paired(ds, braw) : braw), p = expo(ty.grp), sumN = 0, sumP = 0, out = [];
        parts.forEach(function (q) {
            var f = factors(I.cat, I.id, braw, { Fr: q.Fr * I.fd, Fa: q.Fa * I.fd, n: q.n, nu: I.nu, o1: I.o1, o2: I.o2, pair: I.pair }), w = q.t * q.n;
            out.push({ P: f.P, L10h: f.P > 0 ? Math.pow(bb.C / f.P, p) * 1e6 / (60 * q.n) : Infinity });
            sumN += w; sumP += w * Math.pow(f.P, p);
        });
        var tsum = parts.reduce(function (s, q) { return s + q.t; }, 0);
        if (!(sumN > 0) || !(tsum > 0)) { return null; }
        var Pm = Math.pow(sumP / sumN, 1 / p), nm = sumN / tsum;
        return { parts: out, Pm: Pm, nm: nm, L10h: Pm > 0 ? Math.pow(bb.C / Pm, p) * 1e6 / (60 * nm) : Infinity };
    }
    /* a pair of single angular contact bearings, A and B, held face to face or back to back. Each radial load makes an axial
       force in its bearing: Fr ÷ (2 Y) on a taper roller bearing, e Fr on an angular contact ball bearing. Ka acts to load bearing A */
    function induced(I, id, row, Fr) {
        var R = cat(I.cat), ty = R.types[I.type], braw = rows(I.cat, id)[row];
        var f = factors(I.cat, id, braw, { Fr: Fr, Fa: 1e-9, n: I.n, nu: I.nu, o1: I.o1, o2: I.o2 }), fx = factors(I.cat, id, braw, { Fr: Fr, Fa: Fr * 10, n: I.n, nu: I.nu, o1: I.o1, o2: I.o2 });
        return ty.grp === 2 ? (fx.Y > 0 ? 0.5 * Fr / fx.Y : 0) : f.e * Fr;
    }
    function pair(I, P) {
        var FrA = P.FrA * I.fd, FrB = P.FrB * I.fd, Ka = P.Ka * I.fd;
        var SA = induced(I, I.id, I.row, FrA), SB = induced(I, P.idB, P.rowB, FrB), FaA, FaB;
        if (SB + Ka >= SA) { FaA = SB + Ka; FaB = SB; } else { FaA = SA; FaB = SA - Ka; }
        function one(id, row, Fr, Fa) {
            var o = solve(Object.assign({}, I, { id: id, row: row, Fr: Fr / I.fd, Fa: Fa / I.fd, pair: false }));
            return o;
        }
        return { SA: SA, SB: SB, FaA: FaA, FaB: FaB, A: one(I.id, I.row, FrA, FaA), B: one(P.idB, P.rowB, FrB, FaB) };
    }
    window.RBENG = { CATS: CATS, REL: REL, CLEAN: CLEAN, LBF: LBF, IN: IN, load: load, have: have, cat: cat, design: design, rows: rows, paired: paired, basics: basics,
        factors: factors, nu1: nu1, aISO: aISO, a1Of: a1Of, solve: solve, smallest: smallest, varying: varying, pair: pair, induced: induced };
})();
