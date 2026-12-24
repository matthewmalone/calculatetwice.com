/* hertz.js – elastic contact of curved bodies after Hertz: circular, elliptical and line contacts, the stresses below the surface and the drawings. N, mm, MPa.
   Shared code: section-draw.js. */
(function () {
    'use strict';
    var PI = Math.PI, D = window.SECDRAW;
    /* name, modulus of elasticity MPa, Poisson's ratio */
    var MAT = { steel: ['Steel', 210000, 0.3], bst: ['Bearing steel', 207000, 0.3], ss: ['Stainless steel 1.4301', 200000, 0.3], gjl: ['Grey cast iron EN-GJL-250', 110000, 0.26], gjs: ['Ductile cast iron EN-GJS-400', 169000, 0.275], al: ['Aluminium alloy', 70000, 0.3], brz: ['Tin bronze CuSn8', 115000, 0.34], ti: ['Titanium alloy Ti-6Al-4V', 114000, 0.34], sin: ['Silicon nitride', 310000, 0.27], wc: ['Tungsten carbide', 600000, 0.22], pom: ['Acetal, POM', 2900, 0.35] };
    /* complete elliptic integrals of the parameter m = e², by the arithmetic and geometric mean */
    function KE(m) { var a = 1, b = Math.sqrt(1 - m), c = Math.sqrt(m), s = c * c / 2, p = 1, t; while (Math.abs(c) > 1e-15 && p < 1e9) { t = (a + b) / 2; c = (a - b) / 2; b = Math.sqrt(a * b); a = t; p *= 2; s += p * c * c / 2; if (c === 0) { break; } } var K = PI / (2 * a); return [K, K * (1 - s)]; }
    /* incomplete ones up to the angle f, by Gauss points on short pieces */
    var GX = [0.1834346424956498, 0.5255324099163290, 0.7966664774136267, 0.9602898564975363], GW = [0.3626837833783620, 0.3137066458778873, 0.2223810344533745, 0.1012285362903763];
    function FE(f, m) { var n = 12, h = f / n / 2, F = 0, E = 0, i, j, k; for (i = 0; i < n; i++) { for (j = 0; j < 4; j++) { for (k = -1; k < 2; k += 2) { var x = h * (2 * i + 1 + k * GX[j]), r = Math.sqrt(1 - m * Math.sin(x) * Math.sin(x)); F += GW[j] * h / r; E += GW[j] * h * r; } } } return [F, E]; }
    /* the ratio of the half axes a/b for the ratio of the curvatures B/A */
    function kappa(q) { if (q < 1 + 1e-9) { return 1; } var lo = 0, hi = Math.log(1e6), i, m, k, e; for (i = 0; i < 90; i++) { m = (lo + hi) / 2; k = Math.exp(m); e = KE(1 - 1 / (k * k)); if ((k * k * e[1] - e[0]) / (e[0] - e[1]) < q) { lo = m; } else { hi = m; } } return Math.exp((lo + hi) / 2); }
    /* curvatures A and B (1/mm) of the gap from the principal radii (Infinity for flat, below zero for hollow) and the angle between the planes of R1 and R2 in degrees. Also the direction of the long axis */
    function curves(R1, R1b, R2, R2b, w) {
        var a = 1 / R1, b = 1 / R1b, c = 1 / R2, d = 1 / R2b, s = (a + b + c + d) / 2, u = (a - b) / 2, v = (c - d) / 2, t = Math.sqrt(Math.max(0, u * u + v * v + 2 * u * v * Math.cos(2 * w * PI / 180)));
        return { A: (s - t) / 2, B: (s + t) / 2, dir: Math.atan2(v * Math.sin(2 * w * PI / 180), u + v * Math.cos(2 * w * PI / 180)) / 2 * 180 / PI };
    }
    /* stresses on the axis at the depth z for the greatest pressure 1: along the long axis, the short axis and the depth. a, b half axes, or b alone for a line contact */
    function below(c, z, v) {
        var a = c.a, b = c.b, x, y, w, k, s;
        if (c.kind === 'line') { k = z / b; s = Math.sqrt(1 + k * k); w = -1 / s; y = -((1 + 2 * k * k) / s - 2 * k); x = -2 * v * (s - k); }
        else if (a / b < 1.0005) { k = z / a; w = -1 / (1 + k * k); x = y = k > 0 ? -(1 + v) * (1 - k * Math.atan(1 / k)) + 1 / (2 * (1 + k * k)) : -(1 + 2 * v) / 2; }
        else {
            var m = 1 - b * b / (a * a), T = Math.sqrt((b * b + z * z) / (a * a + z * z)), q = a * a / (b * b), g = FE(z > 0 ? Math.atan(a / z) : PI / 2, m), o = 2 * b / (m * a); k = z / a;
            w = -o * (1 - T * T) / (2 * T); x = o * (-(1 - T) / 2 + k * (g[0] - g[1]) + v * (1 - q * T + k * (q * g[1] - g[0]))); y = o * (0.5 + 1 / (2 * T) - T * q + k * (q * g[1] - g[0]) + v * (-1 + T + k * (g[0] - g[1])));
        }
        var hi = Math.max(x, y, w), lo = Math.min(x, y, w); return { x: x, y: y, z: w, tau: (hi - lo) / 2, mises: Math.sqrt(((x - y) * (x - y) + (y - w) * (y - w) + (w - x) * (w - x)) / 2) };
    }
    /* the greatest value of a stress below the surface and its depth, with a golden section after a scan */
    function peak(c, v, key) { var i, z, s, best = 0, bz = 0, u = c.b, g = 0.6180339887, lo, hi, p, q; for (i = 0; i <= 80; i++) { z = 2.5 * u * i / 80; s = below(c, z, v)[key]; if (s > best) { best = s; bz = z; } } lo = Math.max(0, bz - 2.5 * u / 80); hi = bz + 2.5 * u / 80; for (i = 0; i < 40; i++) { p = hi - g * (hi - lo); q = lo + g * (hi - lo); if (below(c, p, v)[key] > below(c, q, v)[key]) { hi = q; } else { lo = p; } } z = (lo + hi) / 2; return { z: z, s: below(c, z, v)[key] }; }
    /* o: line (true for a line contact), R1, R1b, R2, R2b, w, L, F, m1 and m2 [E, v], h1 and h2 depths for the approach of flat or hollow bodies in a line contact, or null */
    function calc(o) {
        var e1 = (1 - o.m1[1] * o.m1[1]) / o.m1[0], e2 = (1 - o.m2[1] * o.m2[1]) / o.m2[0], Es = 1 / (e1 + e2), r = { Es: Es };
        if (o.line) {
            var q = 1 / o.R1 + 1 / o.R2; if (!(q > 1e-9)) { return null; } r.kind = 'line'; r.R = 1 / q; r.b = Math.sqrt(4 * o.F * r.R / (PI * o.L * Es)); r.a = o.L / 2; r.p0 = 2 * o.F / (PI * r.b * o.L); r.pm = o.F / (2 * r.b * o.L); r.area = 2 * r.b * o.L; r.n = 2;
            /* approach: the depth on the axis down to the middle of a cylinder, or to the depth given */
            var P = o.F / o.L, dl = function (e, v, R, h) { var d = R > 0 && isFinite(R) ? R : h; return d ? P * e / PI * (2 * Math.log(2 * d / r.b) - v / (1 - v)) : null; }; r.d1 = dl(e1, o.m1[1], o.R1, o.h1); r.d2 = dl(e2, o.m2[1], o.R2, o.h2); r.delta = r.d1 === null || r.d2 === null ? null : r.d1 + r.d2;
        } else {
            var c = curves(o.R1, o.R1b, o.R2, o.R2b, o.w), k, E, m; if (!(c.A > 1e-9) || c.B / c.A > 1e8) { return null; } k = kappa(c.B / c.A); m = 1 - 1 / (k * k); E = k === 1 ? [PI / 2, PI / 2] : KE(m);
            r.kind = k < 1.0005 ? 'circle' : 'ellipse'; r.A = c.A; r.B = c.B; r.dir = c.dir; r.k = k; r.K = E[0]; r.E = E[1]; r.b = Math.cbrt(3 * o.F * E[1] / (2 * PI * k * (c.A + c.B) * Es)); r.a = k * r.b; r.p0 = 3 * o.F / (2 * PI * r.a * r.b); r.pm = r.p0 / 1.5; r.area = PI * r.a * r.b; r.delta = r.p0 / Es * r.b * E[0]; r.d1 = r.delta * e1 * Es; r.d2 = r.delta * e2 * Es; r.R = 1 / (2 * Math.sqrt(c.A * c.B)); r.n = 3;
        }
        [1, 2].forEach(function (i) { var v = o['m' + i][1], t = peak(r, v, 'tau'), s = peak(r, v, 'mises'); r['t' + i] = { z: t.z, s: t.s * r.p0 }; r['v' + i] = { z: s.z, s: s.s * r.p0 }; });
        return r;
    }
    /* ── Drawings ── two bodies touching at the middle, in one plane. V: R1, R2 (Infinity flat, below zero hollow), n1, n2 names, F, len (a side view of a line contact), W */
    function view(V) {
        var P = new D.Pen(), f = [V.R1, V.R2].map(function (r) { return isFinite(r) ? Math.abs(r) : 0; }), s = V.s || Math.min.apply(null, f.filter(function (x) { return x > 0; }).concat([1e9])), k = s < 1e9 ? 46 / s : 1, xm = 78;
        function body(R, u, cls, name) {
            var r = isFinite(R) ? Math.abs(R) * k : Infinity, i, x, q = [], w, y, n = 60, T = 62;
            if (R > 0 && r <= 70) { P.circle(0, u * r, r, cls, name); return u * r; }
            w = R < 0 ? Math.min(xm, r * 0.94) : Math.min(xm, r); for (i = 0; i <= n; i++) { x = -w + 2 * w * i / n; y = isFinite(r) ? r - Math.sqrt(Math.max(0, r * r - x * x)) : 0; q.push([x, u * (R < 0 ? -y : y)]); }
            if (R < 0 && w < xm) { q.unshift([-xm, q[0][1]]); q.push([xm, q[q.length - 1][1]]); w = xm; } y = R > 0 && isFinite(r) ? Math.max(T, r - Math.sqrt(Math.max(0, r * r - w * w)) + 14) : 44; q.push([w, u * y], [-w, u * y]); P.poly(q, cls, false, name); return u * (R > 0 && isFinite(r) ? Math.min(y, T) * 0.62 + 6 : y / 2 + 4);
        }
        var c2 = body(V.R2, 1, 'sd-hub', 'Body 2'), c1 = body(V.R1, -1, 'wd-part', 'Body 1');
        P.label(0, c1 + 4, window.CORE.mm(V.n1), null, 'middle'); P.label(0, c2 + 4, window.CORE.mm(V.n2), null, 'middle'); P.line(-9, 0, 9, 0, 'hz-patch'); if (V.F) { P.arrow(0, P.y0 - 34, 0, P.y0 - 4); P.label(9, P.y0 + 12, V.F, 'wd-ltxt'); }
        return P.svg('The two bodies in contact', V.W);
    }
    /* the contact patch. V: kind, a, b, la, lb labels, W */
    function patch(V) {
        var P = new D.Pen(), k, X, Y; if (V.kind === 'line') { X = 76; Y = Math.max(5, Math.min(22, 76 * V.b / V.a)); P.box(-X, -Y, X, Y, 'hz-area', 'Contact strip'); } else { k = 76 / V.a; X = 76; Y = Math.max(4, V.b * k); var q = [], i; for (i = 0; i < 90; i++) { q.push([X * Math.cos(2 * PI * i / 90), Y * Math.sin(2 * PI * i / 90)]); } P.poly(q, 'hz-area', false, 'Contact patch'); }
        P.line(-X - 9, 0, X + 9, 0, 'wd-axis'); P.line(0, -Y - 9, 0, Y + 9, 'wd-axis'); P.dimH(-X, X, [0, 0], Y + 32, V.la); if (V.lb) { P.dimV(X + 28, -Y, Y, 0, V.lb); }
        /* the pressure over the patch, an ellipse */
        var h = 58, y0 = -Y - 26, p = []; for (i = 0; i <= 60; i++) { var x = -Math.cos(PI * i / 60), t = V.kind === 'line' ? 1 : Math.sqrt(Math.max(0, 1 - x * x)); p.push([X * x, y0 - h * t]); } P.poly([[-X, y0]].concat(p, [[X, y0]]), 'hz-press', false, 'Pressure along the longer side'); P.label(0, y0 - h - 7, V.lp, 'wd-ltxt', 'middle');
        return P.svg('The contact patch and its pressure', V.W);
    }
    window.HERTZ = { MAT: MAT, KE: KE, FE: FE, kappa: kappa, curves: curves, below: below, peak: peak, calc: calc, view: view, patch: patch };
})();
