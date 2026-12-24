/* fracture.js – stress intensity of cracks in plates and at holes, critical crack size and fatigue crack growth. MPa, mm, MPa√m, mm a cycle. Shared code: section-draw.js for the drawings. */
(function () {
    'use strict';
    var PI = Math.PI, D = window.SECDRAW, HALF = PI / 2;
    /* name, fracture toughness MPa√m, yield strength MPa */
    var TOUGH = { s1144: ['Steel AISI 1144', 66, 540], s470: ['Cr-Mo-V steel ASTM A470-8', 60, 620], s517: ['Steel ASTM A517-F', 187, 760], s4130: ['Alloy steel AISI 4130, yield 1090 MPa', 110, 1090], s4340: ['Alloy steel AISI 4340, yield 860 MPa', 99, 860], m4340: ['Alloy steel AISI 4340, yield 1255 MPa', 130, 1255], h4340: ['Alloy steel AISI 4340, yield 1440 MPa', 61, 1440], k4340: ['Alloy steel AISI 4340, yield 1620 MPa', 44, 1620], s300: ['Steel 300-M, tempered at 650 °C', 152, 1070], h300: ['Steel 300-M, tempered at 300 °C', 65, 1740], m18a: ['Maraging steel 18 % Ni, air melted', 123, 1310], m18v: ['Maraging steel 18 % Ni, vacuum melted', 176, 1290], s52100: ['Bearing steel AISI 52100', 14, 2070], a2014: ['Aluminium alloy 2014-T651', 24, 415], a2024: ['Aluminium alloy 2024, yield 455 MPa', 26, 455], b2024: ['Aluminium alloy 2024-T351', 34, 325], a2219: ['Aluminium alloy 2219-T851', 36, 350], a7075: ['Aluminium alloy 7075-T651', 29, 505], a7475: ['Aluminium alloy 7475-T7351', 52, 435], ti: ['Titanium alloy Ti-6Al-4V, annealed', 66, 925], tih: ['Titanium alloy Ti-6Al-4V, yield 1035 MPa', 55, 1035] };
    function sec(x) { return x < HALF ? 1 / Math.cos(x) : Infinity; }
    /* ── Newman and Raju ── one point of an elliptical crack front: kind s surface crack, c corner crack of a plate, h corner crack at a hole. a depth, c half length, t thickness, b half width (whole width for c),
       r hole radius, n cracks at the hole, f angle of the ellipse from the surface. Gives the factors on S √(πa) for tension and for bending */
    function nr(k, a, c, t, b, f, r, n) {
        var q = a / c, p = c / a, x = a / t, sf = Math.sin(f), cf = Math.cos(f), low = q <= 1, Q = low ? 1 + 1.464 * Math.pow(q, 1.65) : 1 + 1.464 * Math.pow(p, 1.65), fp = Math.pow(low ? q * q * cf * cf + sf * sf : p * p * sf * sf + cf * cf, 0.25), M1, M2, M3, g = 1, fw, l, H = 1;
        if (k === 'c') {
            M1 = low ? 1.08 - 0.03 * q : Math.sqrt(p) * (1.08 - 0.03 * p); M2 = low ? -0.44 + 1.06 / (0.3 + q) : 0.375 * p * p; M3 = low ? -0.5 + 0.25 * q + 14.8 * Math.pow(1 - q, 15) : -0.25 * p * p; l = low ? x : c / t;
            g = (1 + (0.08 + 0.4 * l * l) * Math.pow(1 - sf, 3)) * (1 + (0.08 + 0.15 * l * l) * Math.pow(1 - cf, 3)); l = c / b * Math.sqrt(x); fw = 1 - 0.2 * l + 9.4 * l * l - 19.4 * l * l * l + 27.1 * l * l * l * l;
        } else {
            M1 = low ? 1.13 - 0.09 * q : Math.sqrt(p) * (1 + 0.04 * p); M2 = low ? -0.54 + 0.89 / (0.2 + q) : 0.2 * Math.pow(p, 4); M3 = low ? 0.5 - 1 / (0.65 + q) + 14 * Math.pow(1 - q, 24) : -0.11 * Math.pow(p, 4); g = 1 + (0.1 + 0.35 * (low ? 1 : p) * x * x) * (1 - sf) * (1 - sf);
            if (k === 's') {
                fw = Math.sqrt(sec(PI * c / (2 * b) * Math.sqrt(x)));
                var h1 = low ? 1 - 0.34 * x - 0.11 * q * x : 1 - (0.04 + 0.41 * p) * x + (0.55 - 1.93 * Math.pow(p, 0.75) + 1.38 * Math.pow(p, 1.5)) * x * x, h2 = low ? 1 + (-1.22 - 0.12 * q) * x + (0.55 - 1.05 * Math.pow(q, 0.75) + 0.47 * Math.pow(q, 1.5)) * x * x : 1 + (-2.11 + 0.77 * p) * x + (0.55 - 0.72 * Math.pow(p, 0.75) + 0.14 * Math.pow(p, 1.5)) * x * x; H = h1 + (h2 - h1) * Math.pow(sf, 0.2 + (low ? q : p) + 0.6 * x);
            } else {
                l = 1 / (1 + c / r * Math.cos(0.85 * f)); g *= (1 + 0.358 * l + 1.425 * l * l - 1.578 * l * l * l + 2.156 * l * l * l * l) / (1 + 0.13 * l * l); g *= (low ? 1 + 0.04 * q : 1.13 - 0.09 * p) * (1 + 0.1 * (1 - cf) * (1 - cf)) * (0.85 + 0.15 * Math.pow(x, 0.25)); if (low) { g *= 1 - 0.7 * (1 - x) * (q - 0.2) * (1 - q); }
                fw = Math.sqrt(sec(PI * r / (2 * b)) * sec(PI * (2 * r + n * c) / (4 * (b - c) + 2 * n * c) * Math.sqrt(x))); if (n === 1) { g *= Math.sqrt((4 / PI + a * c / (2 * t * r)) / (4 / PI + a * c / (t * r))); }
            }
        }
        var F = (M1 + M2 * x * x + M3 * x * x * x * x) * g * fp * fw / Math.sqrt(Q); return [F, F * H];
    }
    /* the ranges of these equations in NASA TM 85793, with b the half width: a surface crack c ÷ b below 0.5, a corner crack c ÷ W below 0.5, corner cracks at a hole (r + c) ÷ b below 0.5 and r ÷ t from 0.5 to 2. a ÷ c from 0.2 to 2 for all */
    var QR = [0.2, 2];
    function wide(k, o) { return k === 's' ? 0.25 * o.W : k === 'c' ? 0.5 * o.W : o.W / 4 - o.D / 2; }
    function holeOk(o) { var x = o.D / 2 / o.t; return x >= 0.5 - 1e-9 && x <= 2 + 1e-9 && o.W > 2 * o.D; }
    /* ── The geometries ── lim(o) the crack size where the formula ends, Y(a, o) factors for tension and bending on S √(πa), net(a, o) mean and bending stress of the section left for 1 MPa of each.
       o: W width, t thickness, D hole, q = a ÷ c of a part-through crack */
    function edge(x) { var s = Math.sin(HALF * x), T = Math.sqrt(Math.tan(HALF * x) / (HALF * x)); return { T: T, s: s, c: Math.cos(HALF * x) }; }
    function part(x) { return [1 / (1 - x), 1 / ((1 - x) * (1 - x))]; }
    var GEO = {
        cc: { name: 'Centre crack', two: true, lim: function (o) { return 0.95 * o.W / 2; }, Y: function (a, o) { var x = 2 * a / o.W, y = (1 - 0.025 * x * x + 0.06 * x * x * x * x) * Math.sqrt(sec(HALF * x)); return [y, 0]; }, net: function (a, o) { return part(2 * a / o.W); } },
        se: { name: 'Edge crack', bend: true, lim: function (o) { return 0.95 * o.W; }, Y: function (a, o) { var x = a / o.W, e = edge(x); return [e.T * (0.752 + 2.02 * x + 0.37 * Math.pow(1 - e.s, 3)) / e.c, Math.max(e.T * (0.923 + 0.199 * Math.pow(1 - e.s, 4)) / e.c, 1.122 + x * (-1.4 + x * (7.33 + x * (-13.08 + 14 * x))))]; }, net: function (a, o) { return part(a / o.W); } },
        de: { name: 'Two edge cracks', two: true, lim: function (o) { return 0.95 * o.W / 2; }, Y: function (a, o) { var x = 2 * a / o.W; return [(1 + 0.122 * Math.pow(Math.cos(HALF * x), 4)) * edge(x).T, 0]; }, net: function (a, o) { return part(2 * a / o.W); } },
        h1: { name: 'Crack at one side of a hole', hole: true, n: 1, lim: function (o) { return 0.95 * (o.W - o.D) / 2; } }, h2: { name: 'Cracks at both sides of a hole', hole: true, n: 2, lim: function (o) { return 0.95 * (o.W - o.D) / 2; } },
        sf: { name: 'Surface crack', bend: true, ell: 's', lim: function (o) { return Math.min(0.99 * o.t, 0.25 * o.W * o.q); }, net: function (a, o) { var c = a / o.q, x = a / o.t / (1 + o.t / c); return part(Math.min(0.999, x)); } },
        co: { name: 'Corner crack', ell: 'c', lim: function (o) { return Math.min(0.99 * o.t, 0.5 * o.W * o.q); }, net: function (a, o) { return part(PI / 4 * a * a / o.q / (o.W * o.t)); } },
        k1: { name: 'Corner crack at one side of a hole', hole: true, ell: 'h', n: 1 }, k2: { name: 'Corner cracks at both sides of a hole', hole: true, ell: 'h', n: 2 },
        own: { name: 'User-defined geometry factor', lim: function () { return 1e12; }, Y: function (a, o) { return [o.Y, o.Y]; }, net: function () { return [1, 1]; } }
    };
    ['h1', 'h2'].forEach(function (k) {
        var g = GEO[k]; g.Y = function (a, o) { var r = o.D / 2, s = a / (r + a), F = g.n === 2 ? 0.5 * (3 - s) * (1 + 1.243 * Math.pow(1 - s, 3)) : (1 + 0.2 * (1 - s) + 0.3 * Math.pow(1 - s, 6)) * (2.243 - 2.64 * s + 1.352 * s * s - 0.248 * s * s * s); return [F * Math.sqrt(sec(PI * r / o.W) * sec(PI * (2 * r + g.n * a) / (4 * (o.W / 2 - a) + 2 * g.n * a))), 0]; };
        g.net = function (a, o) { return part((o.D + g.n * a) / o.W); };
    });
    ['k1', 'k2'].forEach(function (k) { var g = GEO[k]; g.lim = function (o) { return Math.min(0.99 * o.t, (o.W / 4 - o.D / 2) * o.q); }; g.net = function (a, o) { return part((o.D * o.t + g.n * PI / 4 * a * a / o.q) / (o.W * o.t)); }; });
    /* factors at both ends of a part-through crack: a at the deepest point, c at the surface, and the largest over the front */
    function front(g, a, c, o) { var b = g.ell === 'c' ? o.W : o.W / 2, r = o.D / 2, f = function (p) { return nr(g.ell, a, c, o.t, b, p, r, g.n); }; return { a: f(HALF), c: f(0), at: f }; }
    /* stress intensity in MPa√m. Sm tension, Sb bending at the surface */
    function K(id, a, o, Sm, Sb) {
        var g = GEO[id], u = Math.sqrt(PI * a / 1000), y, i, f, best, k, r = {}; if (!g.ell) { y = g.Y(a, o); r.K = (y[0] * Sm + (g.bend || id === 'own' ? y[1] * Sb : 0)) * u; r.Y = y; r.f = null; return r; }
        f = front(g, a, a / o.q, o); k = function (q) { return (q[0] * Sm + (g.bend ? q[1] * Sb : 0)) * u; }; r.Ka = k(f.a); r.Kc = k(f.c); best = [r.Ka, 90, f.a]; for (i = 0; i <= 18; i++) { y = f.at(HALF * i / 18); if (k(y) > best[0]) { best = [k(y), 5 * i, y]; } } r.K = best[0]; r.f = best[1]; r.Y = best[2]; return r;
    }
    /* mean stress of the section that is left, with bending taken plastically */
    function net(id, a, o, Sm, Sb) { var g = GEO[id], p = g.net(a, o), m = p[0] * Sm, b = (g.bend ? Sb : 0) * p[1]; return Math.abs(b) / 3 + Math.sqrt(b * b / 9 + m * m); }
    /* the crack size where K reaches Kt, or null. The front keeps its shape */
    function size(id, o, Sm, Sb, Kt) {
        var hi = GEO[id].lim(o), lo = 1e-6 * hi, i, m, p = lo, n = 160, Kl = K(id, lo, o, Sm, Sb).K;
        /* with a constant factor, and for a crack so small that the factor no longer changes, K grows with the root of the size */
        if (Kl > 0 && (id === 'own' || Kl >= Kt)) { m = lo * Math.pow(Kt / Kl, 2); return id === 'own' || m <= hi ? m : null; }
        for (i = 1; i <= n; i++) { m = hi * Math.pow(1e-6, 1 - i / n); if (K(id, m, o, Sm, Sb).K >= Kt) { lo = p; hi = m; for (i = 0; i < 60; i++) { m = (lo + hi) / 2; if (K(id, m, o, Sm, Sb).K >= Kt) { hi = m; } else { lo = m; } } return hi; } p = m; } return null;
    }
    /* the crack size where the section left reaches the stress s, or null. 0 when the stress reaches it without a crack */
    function yieldAt(id, o, Sm, Sb, s) { var hi = GEO[id].lim(o), lo = 0, i, m; if (net(id, 1e-9 * hi, o, Sm, Sb) >= s) { return 0; } if (id === 'own' || !(net(id, hi, o, Sm, Sb) > s)) { return null; } for (i = 0; i < 60; i++) { m = (lo + hi) / 2; if (net(id, m, o, Sm, Sb) > s) { hi = m; } else { lo = m; } } return hi; }
    /* ── Growth ── laws in mm a cycle and MPa√m. p Paris, w Walker, f Forman, b two stages for R below and from 0.5 */
    var N2M = Math.sqrt(1000);                                                          /* N/mm^1.5 for 1 MPa√m */
    var LAW = { fp: ['Ferritic and pearlitic steel', 'p', 6.89e-9, 3], ma: ['Martensitic steel', 'p', 1.36e-7, 2.25], au: ['Austenitic stainless steel', 'p', 5.61e-9, 3.25], bs: ['Steel in air, BS 7910 simplified law', 'p', 5.21e-13 * Math.pow(N2M, 3), 3], b2: ['Steel in air, BS 7910 two-stage law', 'b'], ws: ['Structural steel, yield 363 MPa', 'w', 3.28e-9, 3.13, 0.928, 0.22], wq: ['Weldable steel, quenched and tempered, yield 778 MPa', 'w', 8.01e-11, 4.24, 0.719], wa: ['Alloy steel AISI 4340, yield 1255 MPa', 'w', 5.11e-10, 3.24, 0.42], wp: ['Precipitation hardening steel 17-4 PH, yield 1059 MPa', 'w', 3.29e-8, 2.44, 0.79], w2: ['Aluminium alloy 2024-T3', 'w', 1.42e-8, 3.59, 0.68], w7: ['Aluminium alloy 7075-T6', 'w', 2.71e-8, 3.7, 0.641], fp4: ['Precipitation hardening steel 17-4 PH, yield 1145 MPa', 'f', 1.40e-6, 2.65, 132], fni: ['Nickel alloy 718, yield 1172 MPa', 'f', 4.29e-6, 2.79, 132], f2: ['Aluminium alloy 2024-T3', 'f', 2.31e-6, 3.38, 110], f7: ['Aluminium alloy 7075-T6', 'f', 5.29e-6, 3.21, 78.7] };
    /* L: { ty, C, m, g and gn (Walker, R from 0 and below), Kc (Forman) }. dK range, R stress ratio, half: true leaves the compression out */
    function rate(L, dK, R, th, half) {
        if (R < 0 && (half || L.ty === 'w')) { dK = dK / (1 - R) * (L.ty === 'w' ? Math.pow(1 - R, L.gn || 0) : 1); R = 0; } if (!(dK > (th || 0)) || !(dK > 0)) { return 0; }
        if (L.ty === 'p') { return L.C * Math.pow(dK, L.m); } if (L.ty === 'w') { return L.C * Math.pow(dK / Math.pow(1 - R, 1 - L.g), L.m); }
        if (L.ty === 'f') { var d = (1 - R) * L.Kc - dK; return d > 0 ? L.C * Math.pow(dK, L.m) / d : Infinity; }
        var x = dK * N2M; return R >= 0.5 ? (x < 144 ? 2.10e-17 * Math.pow(x, 5.1) : 1.29e-12 * Math.pow(x, 2.88)) : x < 315 ? 4.37e-26 * Math.pow(x, 8.16) : 6.77e-13 * Math.pow(x, 2.88);
    }
    /* o: id, g (sizes), a0, q (a ÷ c), Sm, Sb greatest stresses, R, L law, th, half, KIC, Sy, af or null. Gives the points [N, a, c, dK, rate] and the reason for the end */
    function grow(o) {
        var g = GEO[o.id], e = !!g.ell, a = o.a0, c = e ? a / o.q : a, N = 0, P = [], why = '', n = 0, z = { W: o.g.W, t: o.g.t, D: o.g.D, Y: o.g.Y, q: o.q }, cl = e ? wide(g.ell, z) : Infinity;
        function k(a, c) { var u = Math.sqrt(PI * a / 1000), f; if (!e) { f = K(o.id, a, z, o.Sm, o.Sb); return [f.K, f.K, f.K]; } f = front(g, a, c, z); var v = function (q) { return (q[0] * o.Sm + (g.bend ? q[1] * o.Sb : 0)) * u; }, A = v(f.a), B = v(f.c), i, m = Math.max(A, B); for (i = 1; i < 6; i++) { m = Math.max(m, v(f.at(HALF * i / 6))); } return [A, B, m]; }
        function v(a, c) { var q = k(a, c); return [rate(o.L, Math.max(0, q[0]) * (1 - o.R), o.R, o.th, o.half), e ? rate(o.L, Math.max(0, q[1]) * (1 - o.R), o.R, o.th, o.half) : 0, q]; }
        /* what ends the growth at the sizes a and c: fracture, yield of the section left, the last size, the back of the plate, the shape range or the end of the equations */
        function ends(a, c) {
            z.q = a / c; if (!(k(a, c)[2] < o.KIC)) { return 'K'; } if (o.Sy && net(o.id, a, z, o.Sm, o.Sb) >= o.Sy) { return 'Y'; } if (o.af !== null && a >= o.af * (1 - 1e-9)) { return 'a'; }
            return e && a >= 0.985 * z.t ? 't' : e && (a / c > QR[1] * (1 + 1e-9) || a / c < QR[0] * (1 - 1e-9)) ? 's' : (e ? c >= cl * 0.999 : a >= g.lim(z) * 0.999) ? 'g' : '';
        }
        /* one step of h cycles by the fourth order method of Runge and Kutta: the sizes after it, or null where the growth is unbounded */
        function step(s, h) {
            var m1 = v(a + h / 2 * s[0], c + h / 2 * s[1]), m2 = v(a + h / 2 * m1[0], c + h / 2 * m1[1]), m3 = v(a + h * m2[0], c + h * m2[1]), da = h / 6 * (s[0] + 2 * m1[0] + 2 * m2[0] + m3[0]), dc = e ? h / 6 * (s[1] + 2 * m1[1] + 2 * m2[1] + m3[1]) : da;
            return isFinite(da) && isFinite(dc) ? [a + da, c + dc] : null;
        }
        for (n = 0; n < 6000; n++) {
            var s = v(a, c), Km = s[2][2]; z.q = a / c; P.push([N, a, c, Km * (1 - o.R), Math.max(s[0], s[1]), Km]); if (why) { break; }
            why = ends(a, c); if (why) { break; } if (!isFinite(s[0]) || !isFinite(s[1])) { why = 'K'; break; } if (!(s[0] > 0) && !(s[1] > 0)) { why = 'h'; break; }
            var h = 0.006 * Math.min(s[0] > 0 ? a / s[0] : Infinity, s[1] > 0 ? c / s[1] : Infinity), q = step(s, h);
            /* a limit reached within the step: the step is halved down to the first of them */
            if (!q || ends(q[0], q[1])) {
                var lo = 0, hi = h, i, md, x; for (i = 0; i < 60; i++) { md = (lo + hi) / 2; x = step(s, md); if (!x || ends(x[0], x[1])) { hi = md; q = x; } else { lo = md; } }
                why = q ? ends(q[0], q[1]) : 'K'; h = hi; if (!q) { q = step(s, lo) || [a, c]; h = lo; }
            }
            N += h; a = q[0]; c = q[1];
        }
        return { N: why === 'h' ? Infinity : N, P: P, why: why || 'g', a: a, c: c };
    }
    /* ── Drawings ── the plate from the front with its load, and for a part-through crack the section through the crack. V: id, a, c, W, t, D, bend, lab { a, c, W, t, D, S }, Wd */
    function plate(V) {
        var P = new D.Pen(), g = GEO[V.id], e = g.ell, big = V.W, need = g.hole ? V.D + 4 * (e ? V.c : V.a) : 2.6 * (e ? 2 * V.c : 2 * V.a), cut = big > 1.05 * need && need < 0.62 * big, w = 150, half = w / 2, full = cut ? Math.max(need, 0.0001) : big, k = w / full, h = 86, i, x0 = -half, x1 = half, c = (e ? V.c : V.a) * k, r = g.hole ? V.D / 2 * k : 0, mid = V.id === 'cc' || g.hole || e === 's' || V.id === 'own', wide = cut ? half + 12 : half;
        if (!mid) { x1 = cut ? half + 12 : half; } else { x0 = -wide; x1 = wide; }
        P.poly([[x0, -h], [x1, -h], [x1, h], [x0, h]], 'wd-part', false, 'Plate'); if (cut) { if (mid) { P.brk(x0, -h, x0, h); } P.brk(x1, -h, x1, h); }
        [-1, 1].forEach(function (u) { for (i = -2; i <= 2; i++) { var x = (x0 + x1) / 2 + i * (x1 - x0) / 5.2, l = V.bend === 'b' ? 20 * Math.abs(i) / 2 : 20, s = V.bend === 'b' && i > 0 ? -1 : 1; if (l < 4) { continue; } if (s > 0) { P.arrow(x, u * (h + 4), x, u * (h + 4 + l)); } else { P.arrow(x, u * (h + 4 + l), x, u * (h + 4)); } } });
        P.label((x0 + x1) / 2, -h - 32, V.lab.S, 'wd-ltxt', 'middle'); if (r) { P.circle(0, 0, r, 'kj-bore'); }
        function crack(a, b) { P.poly([[a, -1.6], [b, 0], [a, 1.6]], 'fr-crack'); }
        var yd = h + 58; if (V.id === 'cc' || V.id === 'own') { crack(0, -c); crack(0, c); P.dimH(-c, c, [0, 0], 34, V.lab.a, 'r'); } else if (e === 's') { crack(0, -c); crack(0, c); } else if (V.id === 'se' || e === 'c') { crack(x0, x0 + c); if (!e) { P.dimH(x0, x0 + c, [0, 0], 34, V.lab.a, 'r'); } } else if (V.id === 'de') { crack(x0, x0 + c); crack(x1, x1 - c); P.dimH(x0, x0 + c, [0, 0], 34, V.lab.a, 'r'); } else { crack(r - 0.5, r + c); if (g.n === 2) { crack(-r + 0.5, -r - c); } if (!e) { P.dimH(r, r + c, [0, 0], Math.max(34, r + 16), V.lab.a, 'r'); } P.dimH(-r, r, [0, 0], -Math.max(34, r + 16), V.lab.D, 'r'); }
        if (V.id !== 'own') { P.dimH(x0, x1, [h, h], yd, V.lab.W); }
        return P.svg('The cracked plate with its load', V.Wd);
    }
    function section(V) {
        var P = new D.Pen(), g = GEO[V.id], e = g.ell, k = Math.min(74 / V.t, 74 / V.c), t = V.t * k, a = V.a * k, c = V.c * k, r = g.hole ? Math.max(12, Math.min(46, V.D / 2 * k)) : 0, x1 = e === 's' ? c + 46 : r + c + 40, x0 = e === 's' ? -x1 : e === 'c' ? 0 : g.n === 2 ? -x1 : -r - 40, q = [], i;
        P.box(x0, 0, x1, -t, 'wd-part', 'Section through the crack'); if (e !== 'c') { P.brk(x0, 0, x0, -t); } P.brk(x1, 0, x1, -t); if (r) { P.box(-r, 0, r, -t, 'or-hole'); }
        function quarter(s, o) { var p = [[o, 0]]; for (i = 0; i <= 30; i++) { p.push([o + s * c * Math.cos(HALF * i / 30), -a * Math.sin(HALF * i / 30)]); } P.poly(p, 'fr-front', false, 'Crack'); }
        if (e === 's') { for (i = 0; i <= 60; i++) { q.push([c * Math.cos(PI * i / 60), -a * Math.sin(PI * i / 60)]); } P.poly(q, 'fr-front', false, 'Crack'); P.dimH(-c, c, [0, 0], 26, V.lab.c, 'r'); P.dimV(x1 + 16, 0, -a, [x1, 0], V.lab.a); }
        else { quarter(1, r); if (g.n === 2) { quarter(-1, -r); } P.dimH(r, r + c, [0, 0], 26, V.lab.c, 'r'); P.dimV(x1 + 16, 0, -a, [x1, r], V.lab.a); }
        P.dimV(x1 + (a >= D.width(V.lab.a) + 6 ? 46 : 34 + D.width(V.lab.a)), 0, -t, x1, V.lab.t); return P.svg('The section through the crack', V.Wd);
    }
    window.FRACTURE = { yieldAt: yieldAt, holeOk: holeOk, TOUGH: TOUGH, GEO: GEO, LAW: LAW, N2M: N2M, nr: nr, K: K, front: front, net: net, size: size, rate: rate, grow: grow, plate: plate, section: section };
})();
