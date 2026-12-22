/* bearing.js – the Rolling Bearing page: the calculation and drawings. */
/* ── Calculation ── rolling bearings: loads a maker's catalogue with its sizes (bearing-<cat>.js) on demand, works out the equivalent loads with the factors of each design, the basic and modified rating life after ISO 281,
   the static safety factor, the minimum load and the friction; and a varying load and a pair of angular contact bearings.
   Units inside: N, mm, rpm, mm²/s, W. The inch catalogue is worked in its own pounds and inches and the results converted. */
(function () {
    'use strict';
    var LBF = 4.448222, IN = 25.4;
    var CATS = { skf: { n: 'SKF', d: 'Metric bearings, SKF catalogue' }, fag: { n: 'FAG and INA', d: 'Metric bearings, FAG and INA catalogue' }, inch: { n: 'Inch', d: 'Inch bearings, several makers' } };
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

/* ── Drawings ── a rolling bearing cut through its axis, drawn to its catalogue sizes: the rings, the balls or rollers in their
   usual proportions, seals, and the bore, outside diameter and width. Shared code: calc-core.js. */
(function () {
    'use strict';
    var C = window.CORE, PI = Math.PI;
    function f(v) { v = +v; return isFinite(v) ? +v.toFixed(1) : 0; }   /* a value off the page (from inputs that make no sense) draws at nought, never as NaN */
    function Pen() { this.s = ''; }
    Pen.prototype.add = function (t) { this.s += t; };
    Pen.prototype.line = function (x1, y1, x2, y2, cls) { this.s += '<line x1="' + f(x1) + '" y1="' + f(y1) + '" x2="' + f(x2) + '" y2="' + f(y2) + '" class="' + cls + '"/>'; };
    Pen.prototype.poly = function (pts, cls) { this.s += '<polygon points="' + pts.map(function (p) { return f(p[0]) + ',' + f(p[1]); }).join(' ') + '" class="' + cls + '"/>'; };
    Pen.prototype.path = function (d, cls) { this.s += '<path d="' + d + '" class="' + cls + '"/>'; };
    Pen.prototype.circle = function (x, y, r, cls) { this.s += '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(Math.max(0, r)) + '" class="' + cls + '"/>'; };
    Pen.prototype.text = function (x, y, t, cls, anchor) { this.s += '<text x="' + f(x) + '" y="' + f(y) + '" class="' + cls + '"' + (anchor ? ' text-anchor="' + anchor + '"' : '') + '>' + C.esc(t) + '</text>'; };
    Pen.prototype.head = function (x, y, ang, cls, s) { s = s || 6; this.poly([[x, y], [x - s * Math.cos(ang - 0.42), y - s * Math.sin(ang - 0.42)], [x - s * Math.cos(ang + 0.42), y - s * Math.sin(ang + 0.42)]], cls); };

    /* the kind of bearing from its type and design names */
    function kindOf(tn, dn) {
        var t = (tn + ' ' + (dn || '')).toLowerCase();
        if (/spherical roller thrust/.test(t)) { return 'sphthrust'; }
        if (/cylindrical roller thrust/.test(t)) { return 'cylthrust'; }
        if (/needle roller thrust/.test(t)) { return 'needlethrust'; }
        if (/thrust ball/.test(t)) { return /double direction/.test(t) ? 'ballthrust2' : 'ballthrust'; }
        if (/self-aligning ball/.test(t)) { return 'selfalign'; }
        if (/tapered roller|taper roller/.test(t)) { return 'taper'; }
        if (/toroidal/.test(t)) { return 'toroidal'; }
        if (/spherical roller/.test(t)) { return 'spherical'; }
        if (/needle/.test(t)) { return /without inner ring/.test(t) ? 'needle0' : 'needle'; }
        if (/cylindrical roller/.test(t)) { return /double row/.test(t) ? 'cyl2' : 'cyl'; }
        if (/self-aligning/.test(t)) { return 'selfalign'; }
        if (/four-point/.test(t)) { return 'fourpoint'; }
        if (/angular contact|spindle/.test(t)) { return /double row/.test(t) ? 'angular2' : 'angular'; }
        return /double row/.test(t) ? 'ball2' : 'ball';
    }
    /* a rectangle [u0, u1] × [r0, r1] cut by a line through p along e, keeping the side where (q − p) × e has the sign sg */
    function clipBox(u0, u1, r0, r1, p, e, sg) {
        var poly = [[u0, r0], [u1, r0], [u1, r1], [u0, r1]], out = [], i;
        function side(q) { return sg * ((q[0] - p[0]) * e[1] - (q[1] - p[1]) * e[0]); }
        for (i = 0; i < poly.length; i++) {
            var A = poly[i], Bq = poly[(i + 1) % poly.length], sa = side(A), sb = side(Bq);
            if (sa >= 0) { out.push(A); }
            if ((sa >= 0) !== (sb >= 0)) { var t = sa / (sa - sb); out.push([A[0] + (Bq[0] - A[0]) * t, A[1] + (Bq[1] - A[1]) * t]); }
        }
        return out;
    }
    /* points on a circle centred (cu, cr) of radius R, from angle a0 to a1 (radians, r up) */
    function arcPts(cu, cr, R, a0, a1, n) { var out = []; for (var i = 0; i <= n; i++) { var a = a0 + (a1 - a0) * i / n; out.push([cu + R * Math.cos(a), cr + R * Math.sin(a)]); } return out; }
    /* o: W, H, tn (type name), dn (design name), d, D, B, sealed, t {d, D, B} labels */
    function section(o) {
        var W = Math.max(260, Math.round(o.W || 420)), H = o.H || 300, P = new Pen(), k = kindOf(o.tn, o.dn), thrust = /thrust/.test(k);
        var d = o.d, D = o.D, B = o.B, padL = 70, padR = 22, padT = 16, padB = 40;
        var s = Math.min((W - padL - padR) / B, (H - padT - padB) / D);
        if (!(s > 0) || !isFinite(s)) { return ''; }
        var bw = B * s, x0 = padL + (W - padL - padR - bw) / 2, cy = padT + D * s / 2;
        /* one half, in bearing units: u along the axis from 0 to B, r from the axis */
        function X(u) { return x0 + u * s; }
        function half(sg) {
            function Y(r) { return cy - sg * r * s; }
            function rect(u0, u1, r0, r1, cls) { P.poly([[X(u0), Y(r0)], [X(u1), Y(r0)], [X(u1), Y(r1)], [X(u0), Y(r1)]], cls); }
            function polyU(pts, cls) { P.poly(pts.map(function (p) { return [X(p[0]), Y(p[1])]; }), cls); }
            var ri = d / 2, ro = D / 2, h = ro - ri, rm = (ri + ro) / 2;
            if (thrust) {
                /* the washers stacked along the axis: shaft washer at u = 0, housing washer at u = B */
                var gw = h * 0.05;
                if (k === 'ballthrust' || k === 'ballthrust2') {
                    var two2 = k === 'ballthrust2', Dt = Math.min(two2 ? B * 0.34 : B * 0.58, h * 0.46), gd = Dt * 0.18, Rt = Dt * 0.53;
                    var rest = B - (two2 ? 2 : 1) * (Dt - 2 * gd), tw1 = two2 ? rest * 0.3 : rest / 2, tc = two2 ? rest * 0.4 : 0;
                    var centres = two2 ? [tw1 - gd + Dt / 2, B - tw1 + gd - Dt / 2] : [tw1 - gd + Dt / 2];
                    /* a washer from u0 to u1 between radii, with a groove cut in each face that meets a ball */
                    function washer(u0, u1, r0, r1, faces) {
                        var pts = [[u0, r0], [u1, r0]];
                        if (faces.right !== undefined) { var c1 = faces.right, a1 = Math.acos(Math.min(1, (u1 - c1) / Rt)); pts.push([u1, rm - Rt * Math.sin(a1)]); pts = pts.concat(arcPts(c1, rm, Rt, PI + a1, PI - a1, 12).map(function (q) { return q; }).reverse().reverse()); pts.push([u1, rm + Rt * Math.sin(a1)]); }
                        pts.push([u1, r1], [u0, r1]);
                        if (faces.left !== undefined) { var c0 = faces.left, a0 = Math.acos(Math.min(1, (c0 - u0) / Rt)); pts.push([u0, rm + Rt * Math.sin(a0)]); pts = pts.concat(arcPts(c0, rm, Rt, a0, -a0, 12)); pts.push([u0, rm - Rt * Math.sin(a0)]); }
                        polyU(pts, 'rb-ring');
                    }
                    if (two2) {
                        washer(0, tw1, ri + gw * 2, ro, { right: centres[0] });
                        washer(B / 2 - tc / 2, B / 2 + tc / 2, ri, ro - gw * 2, { left: centres[0], right: centres[1] });
                        washer(B - tw1, B, ri + gw * 2, ro, { left: centres[1] });
                    } else {
                        washer(0, tw1, ri, ro - gw, { right: centres[0] });
                        washer(B - tw1, B, ri + gw, ro, { left: centres[0] });
                    }
                    centres.forEach(function (u) { P.circle(X(u), Y(rm), Dt / 2 * s, 'rb-roll'); });
                } else if (k === 'sphthrust') {
                    /* the rollers lean 45°, the load line through them from the housing washer (outer, at B) to the shaft
                       washer (inner, at 0); each washer is cut by the line of the roller side that it carries */
                    var Lq = h * 0.5, Dq = h * 0.24, cq = [B * 0.5, rm], nq = [Math.SQRT1_2, Math.SQRT1_2], eq = [Math.SQRT1_2, -Math.SQRT1_2];
                    function pt(t, off) { return [cq[0] + t * eq[0] + off * nq[0], cq[1] + t * eq[1] + off * nq[1]]; }
                    var hs = pt(0, Dq / 2), ss = pt(0, -Dq / 2);
                    polyU(clipBox(B * 0.3, B, rm - 0.22 * h, ro, hs, eq, -1), 'rb-ring');
                    polyU(clipBox(0, B * 0.7, ri, rm + 0.24 * h, ss, eq, 1), 'rb-ring');
                    var rp = [], bulge = Dq * 0.1, j2;
                    for (j2 = 0; j2 <= 10; j2++) { var v = -Lq / 2 + Lq * j2 / 10, w = Dq / 2 + bulge * (1 - Math.pow(2 * v / Lq, 2)) - bulge; rp.push(pt(v, w)); }
                    for (j2 = 10; j2 >= 0; j2--) { var v2 = -Lq / 2 + Lq * j2 / 10, w2 = Dq / 2 + bulge * (1 - Math.pow(2 * v2 / Lq, 2)) - bulge; rp.push(pt(v2, -w2)); }
                    polyU(rp, 'rb-roll');
                } else {
                    var tw = B * 0.3, wr = k === 'needlethrust' ? Math.min(B - 2 * tw, h * 0.18) : (B - 2 * tw);
                    rect(0, tw, ri, ro - gw, 'rb-ring'); rect(B - tw, B, ri + gw, ro, 'rb-ring');
                    rect(tw, B - tw, rm - h * 0.32, rm + h * 0.32, 'rb-roll');
                    void wr;
                }
                return;
            }
            var Dw = Math.min(h * 0.55, B * 0.62), shO = rm + Dw * 0.3, shI = rm - Dw * 0.3, two = /2$|selfalign|spherical/.test(k);
            var tl = (o.tn + ' ' + (o.dn || '')).toLowerCase(), ext = /extended inner ring/.test(tl), kb = /tapered bore/.test(tl);
            var Cw = ext ? Math.min(B, Math.max(0.9 * h, B * 0.3)) : B, uL = (B - Cw) / 2, uR = uL + Cw, Bc = B / 2;
            /* the bore of the inner ring: plain, or tapered 1:12 on the diameter */
            function bore(u) { return kb ? ri + (u / B) * B / 24 : ri; }
            if (/ball|angular|fourpoint|selfalign/.test(k)) {
                var Rg, lo, li, us, ang = /angular/.test(k);
                if (k === 'selfalign') {
                    /* two rows on a sphere centred on the axis: the outer race is that sphere, so the rings can tilt */
                    Dw = Math.min(h * 0.46, Cw * 0.44);
                    var sp = Math.max(Dw * 0.53, Math.min(rm * Math.tan(12 * PI / 180), Cw / 2 - Dw / 2 - 0.03 * Cw));
                    us = [Bc - sp, Bc + sp];
                    var Rs = Math.sqrt(rm * rm + sp * sp) + Dw * 0.52;
                    var ptsO = [[uL, ro], [uR, ro]].concat(arcPts(Bc, 0, Rs, Math.acos(Math.min(1, (uR - Bc) / Rs)), Math.acos(Math.max(-1, (uL - Bc) / Rs)), 24));
                    polyU(ptsO, 'rb-ring');
                    Rg = Dw * 0.53; li = rm - Dw * 0.3;
                    var du = Math.sqrt(Math.max(0, Rg * Rg - (rm - li) * (rm - li))), ptsI = [[0, bore(0)], [B, bore(B)], [B, li]];
                    [us[1], us[0]].forEach(function (u) { ptsI.push([u + du, li]); ptsI = ptsI.concat(arcPts(u, rm, Rg, -Math.asin((rm - li) / Rg), -PI + Math.asin((rm - li) / Rg), 14)); ptsI.push([u - du, li]); });
                    ptsI.push([0, li]); polyU(ptsI, 'rb-ring');
                } else {
                    if (two) { Dw = Math.min(h * 0.5, B * 0.42); }
                    else { Dw = Math.min(h * 0.56, Cw * 0.66); }
                    us = two ? [Bc - Math.max(Dw * 0.56, B * 0.24), Bc + Math.max(Dw * 0.56, B * 0.24)] : [Bc];
                    Rg = Dw * 0.53; lo = rm + Dw * 0.3; li = rm - Dw * 0.3;
                    /* the outer ring: lands at lo, a groove round each row; an angular contact ring is cut low on its front */
                    var dO = Math.sqrt(Math.max(0, Rg * Rg - (lo - rm) * (lo - rm))), pO = [[uL, ro], [uR, ro], [uR, lo]];
                    us.slice().reverse().forEach(function (u, j) {
                        var front = ang && (us.length === 1 || (j === 0) === false ? true : true), low = rm + Dw * 0.08;
                        var aR = Math.asin((lo - rm) / Rg), aL = PI - aR;
                        if (ang) {
                            /* high shoulder at the back (right for the first row), low on the front */
                            var backRight = us.length === 1 ? true : u > Bc, aLow = Math.asin((low - rm) / Rg);
                            if (backRight) { pO.push([u + dO, lo]); pO = pO.concat(arcPts(u, rm, Rg, aR, PI - aLow, 14)); pO.push([u - Math.sqrt(Math.max(0, Rg * Rg - (low - rm) * (low - rm))), low]); pO.push([Math.max(uL, u - Dw * 0.9), low]); }
                            else { pO.push([Math.min(uR, u + Dw * 0.9), low]); pO.push([u + Math.sqrt(Math.max(0, Rg * Rg - (low - rm) * (low - rm))), low]); pO = pO.concat(arcPts(u, rm, Rg, aLow, PI - aR, 14)); pO.push([u - dO, lo]); }
                        } else { pO.push([u + dO, lo]); pO = pO.concat(arcPts(u, rm, Rg, aR, aL, 14)); pO.push([u - dO, lo]); }
                        void front;
                    });
                    pO.push([uL, pO[pO.length - 1][1]]); polyU(pO, 'rb-ring');
                    /* the inner ring the same way below the balls, the other way round for an angular contact bearing */
                    var dI = Math.sqrt(Math.max(0, Rg * Rg - (rm - li) * (rm - li))), pI = [[0, bore(0)], [B, bore(B)], [B, li]];
                    us.slice().reverse().forEach(function (u) {
                        var aR2 = -Math.asin((rm - li) / Rg), aL2 = -PI + Math.asin((rm - li) / Rg), low2 = rm - Dw * 0.08;
                        if (ang) {
                            var backRight2 = us.length === 1 ? true : u > Bc, aLow2 = -Math.asin((rm - low2) / Rg), dl2 = Math.sqrt(Math.max(0, Rg * Rg - (rm - low2) * (rm - low2)));
                            if (backRight2) { pI.push([Math.min(B, u + Dw * 0.9), low2]); pI.push([u + dl2, low2]); pI = pI.concat(arcPts(u, rm, Rg, aLow2, aL2, 14)); pI.push([u - dI, li]); }
                            else { pI.push([u + dI, li]); pI = pI.concat(arcPts(u, rm, Rg, aR2, -PI - aLow2, 14)); pI.push([u - dl2, low2]); pI.push([Math.max(0, u - Dw * 0.9), low2]); }
                        } else { pI.push([u + dI, li]); pI = pI.concat(arcPts(u, rm, Rg, aR2, aL2, 14)); pI.push([u - dI, li]); }
                    });
                    pI.push([0, pI[pI.length - 1][1]]); polyU(pI, 'rb-ring');
                    shO = lo; shI = li;
                }
                if (k === 'fourpoint') { P.line(X(B / 2), Y(ri), X(B / 2), Y(rm - Dw * 0.5), 'rb-split'); }
                us.forEach(function (u) { P.circle(X(u), Y(rm), Dw / 2 * s, 'rb-roll'); });
                if (ang) { us.forEach(function (u) { var a = (us.length === 1 || u > Bc ? 1 : -1) * 40 * PI / 180, L = Dw * 0.9; P.line(X(u - L * Math.sin(a)), Y(rm - L * Math.cos(a)), X(u + L * Math.sin(a)), Y(rm + L * Math.cos(a)), 'rb-contact'); }); }
            } else if (k === 'taper') {
                /* the roller leans θ to the axis and tapers; the cup is cut by the line of its top, the cone by the line of its
                   bottom, and the cone carries a rib at the roller's large end */
                var th = 15 * PI / 180, Lr = B * 0.62, Ds = Math.min(h * 0.32, B * 0.3), Dl = Ds * 1.22, cu = B * 0.5, cr = rm + 0.02 * h;
                var e = [Math.cos(th), Math.sin(th)], nrm = [-Math.sin(th), Math.cos(th)];
                function at(t, off) { return [cu + t * e[0] + off * nrm[0], cr + t * e[1] + off * nrm[1]]; }
                var tS = at(-Lr / 2, Ds / 2), tL = at(Lr / 2, Dl / 2), bS = at(-Lr / 2, -Ds / 2), bL = at(Lr / 2, -Dl / 2);
                var eT = [tL[0] - tS[0], tL[1] - tS[1]], eB = [bL[0] - bS[0], bL[1] - bS[1]];
                var Ccup = Math.min(B, B * 0.82);
                polyU(clipBox(B - Ccup, B, rm - 0.1 * h, ro, tS, eT, -1), 'rb-ring');
                var cone = clipBox(0, B, ri, rm + 0.1 * h, bS, eB, 1).filter(function (q) { return q[0] <= bL[0] + 1e-9 || q[1] <= bL[1] + 1e-9; });
                polyU(clipBox(0, bL[0] + 0.02 * B, ri, rm + 0.1 * h, bS, eB, 1), 'rb-ring');
                var ribTop = at(Lr / 2, -Dl / 2 + Dl * 0.4);
                polyU([[bL[0] + 0.02 * B - 0.001, ri], [B, ri], [B, ribTop[1]], [bL[0] + 0.02 * B - 0.001, ribTop[1]]], 'rb-ring');
                void cone;
                polyU([tS, tL, bL, bS], 'rb-roll');
            } else if (k === 'spherical' || k === 'toroidal') {
                var R2 = ro - h * 0.1, st = 16, pp = [[0, ro], [B, ro]], Dr2 = Math.min(h * 0.4, B * 0.36);
                for (var j = st; j >= 0; j--) { var uu = j / st * B, dd = uu - B / 2; pp.push([uu, Math.sqrt(Math.max(0, R2 * R2 - dd * dd)) - (R2 - (rm + Dr2 * 0.5))]); }
                polyU(pp, 'rb-ring');
                rect(0, B, ri, rm - Dr2 * 0.5, 'rb-ring');
                var rows = k === 'spherical' ? [[B * 0.27, -1], [B * 0.73, 1]] : [[B / 2, 0]];
                rows.forEach(function (q) {
                    var Lr2 = k === 'spherical' ? B * 0.4 : B * 0.78, a = q[1] * 9 * PI / 180, cu = q[0], cr = rm, ex = Math.cos(a), ey = Math.sin(a), hw = Dr2 / 2, bul = Dr2 * 0.12;
                    var p = [];
                    for (var t = 0; t <= 10; t++) { var v = -Lr2 / 2 + Lr2 * t / 10, w = hw + bul * (1 - Math.pow(2 * v / Lr2, 2)); p.push([cu + v * ex - w * ey, cr + v * ey + w * ex]); }
                    for (t = 10; t >= 0; t--) { var v2 = -Lr2 / 2 + Lr2 * t / 10, w2 = hw + bul * (1 - Math.pow(2 * v2 / Lr2, 2)); p.push([cu + v2 * ex + w2 * ey, cr + v2 * ey - w2 * ex]); }
                    polyU(p, 'rb-roll');
                });
            } else {
                /* cylindrical and needle rollers between rings with ribs */
                var needle = /needle/.test(k), Dr3 = needle ? Math.min(h * 0.36, B * 0.25) : Math.min(h * 0.42, B * 0.5), rib = Dr3 * 0.35, Lr3 = needle ? B * 0.78 : (k === 'cyl2' ? B * 0.36 : B * 0.62);
                var rT = rm + Dr3 / 2, rB = rm - Dr3 / 2, e0 = (B - (k === 'cyl2' ? 2 * Lr3 + B * 0.06 : Lr3)) / 2;
                polyU([[0, ro], [B, ro], [B, rT - rib], [B - e0 * 0.7, rT - rib], [B - e0 * 0.7, rT], [e0 * 0.7, rT], [e0 * 0.7, rT - rib], [0, rT - rib]], 'rb-ring');
                if (k !== 'needle0') { rect(0, B, ri, rB, 'rb-ring'); } else { P.line(X(-B * 0.08), Y(rB), X(B * 1.08), Y(rB), 'rb-shaft'); }
                var us2 = k === 'cyl2' ? [e0, B / 2 + B * 0.03] : [e0];
                us2.forEach(function (u) { rect(u, u + Lr3, rB, rT, 'rb-roll'); });
            }
            if (o.sealed && !thrust) { [B * 0.04, B * 0.96].forEach(function (u) { P.line(X(u), Y(shI + (shO - shI) * 0.05), X(u), Y(shO), 'rb-seal'); }); }
        }
        half(1); half(-1);
        P.line(x0 - 16, cy, x0 + bw + 16, cy, 'wd-axis');
        if (o.t) {
            /* bore and outside on the left, width below */
            var xd = x0 - 16, xD = x0 - 44, yT = cy - D / 2 * s, yB = cy + D / 2 * s, yt = cy - d / 2 * s, yb = cy + d / 2 * s;
            P.line(x0 - 2, yT, xD - 4, yT, 'wd-ext'); P.line(x0 - 2, yB, xD - 4, yB, 'wd-ext');
            P.line(x0 - 2, yt, xd - 4, yt, 'wd-ext'); P.line(x0 - 2, yb, xd - 4, yb, 'wd-ext');
            P.line(xD, yT, xD, yB, 'wd-dim'); P.head(xD, yT, -PI / 2, 'bs-dimhead', 6); P.head(xD, yB, PI / 2, 'bs-dimhead', 6);
            P.line(xd, yt, xd, yb, 'wd-dim'); P.head(xd, yt, -PI / 2, 'bs-dimhead', 6); P.head(xd, yb, PI / 2, 'bs-dimhead', 6);
            P.add('<text x="' + f(xD - 4) + '" y="' + f(cy - 28) + '" class="wd-dtxt cd-bg" text-anchor="middle" transform="rotate(-90 ' + f(xD - 4) + ' ' + f(cy - 28) + ')">' + C.esc(o.t.D) + '</text>');
            P.add('<text x="' + f(xd - 4) + '" y="' + f(cy + 4) + '" class="wd-dtxt cd-bg" text-anchor="middle" transform="rotate(-90 ' + f(xd - 4) + ' ' + f(cy + 4) + ')">' + C.esc(o.t.d) + '</text>');
            var yw = yB + 20;
            P.line(x0, yB + 2, x0, yw + 4, 'wd-ext'); P.line(x0 + bw, yB + 2, x0 + bw, yw + 4, 'wd-ext');
            P.line(x0, yw, x0 + bw, yw, 'wd-dim'); P.head(x0, yw, PI, 'bs-dimhead', 6); P.head(x0 + bw, yw, 0, 'bs-dimhead', 6);
            P.text(x0 + bw / 2, yw - 4, o.t.B, 'wd-dtxt cd-bg', 'middle');
        }
        var h2 = Math.max(H, cy + D / 2 * s + padB);
        return '<svg viewBox="0 0 ' + W + ' ' + f(h2) + '" width="' + W + '" height="' + f(h2) + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + C.esc('The bearing cut through its axis') + '">' + P.s + '</svg>';
    }
    window.RBDRAW = { section: section, kindOf: kindOf };
})();
