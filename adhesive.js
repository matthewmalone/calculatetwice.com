/* adhesive.js – adhesive joints: shear along the overlap after Volkersen, bending and peel of a single lap after Goland and Reissner, peel of a double lap, butt joints and
   round joints. Lengths in mm, forces in N, stresses and moduli in MPa. */
(function () {
    'use strict';
    var PI = Math.PI;
    function coth(x) { return x > 300 ? 1 : 1 / Math.tanh(x); }
    /* ── Shear lag ── two parts of the axial stiffness for each unit of width a1 = E1 t1 and a2 = E2 t2, joined by an adhesive of the stiffness Ga ÷ η. q: load for each unit of width.
       w² = Ga ÷ η (1 ÷ a1 + 1 ÷ a2). The load leaves part 1 at x = 0, where part 1 is fully loaded, and is all in part 2 at x = L ── */
    function lag(q, L, a1, a2, k) {
        var w = Math.sqrt(k * (1 / a1 + 1 / a2)), r1 = 1 / a1 / (1 / a1 + 1 / a2), r2 = 1 - r1, wl = w * L, s = Math.sinh(Math.min(wl, 600));
        function at(x) { if (wl > 600) { return q * w * (r1 * Math.exp(-w * x) + r2 * Math.exp(-w * (L - x))); } return q * w * (r1 * Math.cosh(w * (L - x)) + r2 * Math.cosh(w * x)) / s; }
        return { w: w, wl: wl, at: at, a: at(0), b: at(L), max: Math.max(at(0), at(L)), mean: q / L };
    }
    /* ── Single lap ── Goland and Reissner bending factor k for the thinner part, half overlap c */
    function kfac(P, t, E, nu, c) { var s = P / t, u = c / t * Math.sqrt(3 * (1 - nu * nu) / 2 * s / E); var k = 1 / (1 + 2 * Math.SQRT2 * Math.tanh(u)); return { k: k, u: u, M: k * P * t / 2, V: k * P * Math.sqrt(3 * (1 - nu * nu) * s / E) }; }
    /* the peel stress at the end of an overlap: two plates of the bending stiffness D1, D2 on the adhesive as a spring bed Ea ÷ η. M: moment and V: shear force at the loaded end, for each unit of width.
       The two ends act apart when the overlap is long against the wave length; otherwise the whole beam is solved */
    function peel(M, V, D1, D2, kb, L) {
        var b = Math.pow(kb * (1 / D1 + 1 / D2) / 4, 0.25), bl = b * L, r = { b: b, bl: bl };
        /* relative deflection y of the plates, y'''' + 4 b⁴ y = 0. Part 1 is loaded at x = 0 and part 2 at x = L, so the picture is the same from both ends */
        var B = [M / D1, V / D1, M / D2, -V / D2];
        function f(x) { var c = Math.cos(b * x), s = Math.sin(b * x), e = Math.exp(-b * x), g = Math.exp(-b * (L - x)), c2 = Math.cos(b * (L - x)), s2 = Math.sin(b * (L - x)); return [[e * c, e * s, g * c2, g * s2], [-2 * b * b * -e * s, -2 * b * b * e * c, -2 * b * b * -g * s2, -2 * b * b * g * c2], [2 * b * b * b * e * (c - s), 2 * b * b * b * e * (c + s), -2 * b * b * b * g * (c2 - s2), -2 * b * b * b * g * (c2 + s2)]]; }
        var A0 = f(0), A1 = f(L), A = [A0[1].slice(), A0[2].slice(), A1[1].slice(), A1[2].slice()], x = gauss(A, B.slice()); if (!x) { return { max: NaN, at: function () { return NaN; } }; }
        r.at = function (z) { var g = f(z)[0]; return kb * (g[0] * x[0] + g[1] * x[1] + g[2] * x[2] + g[3] * x[3]); };
        var m = -Infinity, i; for (i = 0; i <= 400; i++) { m = Math.max(m, r.at(L * i / 400)); } r.max = m; return r;
    }
    function gauss(A, b) { var n = b.length, i, j, k, p, t; for (k = 0; k < n; k++) { p = k; for (i = k + 1; i < n; i++) { if (Math.abs(A[i][k]) > Math.abs(A[p][k])) { p = i; } } t = A[k]; A[k] = A[p]; A[p] = t; t = b[k]; b[k] = b[p]; b[p] = t; if (Math.abs(A[k][k]) < 1e-300) { return null; } for (i = k + 1; i < n; i++) { t = A[i][k] / A[k][k]; for (j = k; j < n; j++) { A[i][j] -= t * A[k][j]; } b[i] -= t * b[k]; } } for (k = n - 1; k >= 0; k--) { for (j = k + 1; j < n; j++) { b[k] -= A[k][j] * b[j]; } b[k] /= A[k][k]; } return b; }

    /* o: ty 'single' | 'double' | 'butt' | 'round', F, b, L, t1, E1, t2, E2, nu, eta, Ga, Ea, ta, sa (strength in shear and in tension), sf, M (moment on a butt joint), d, Tq (torque), di (bore of the inner part), do2 (outside of the sleeve) */
    function calc(o) {
        var r = { ty: o.ty }, k = o.Ga / o.eta, ke = (o.Ea || 0) / o.eta, S = function (L) { return stress(o, L, k, ke); }, i, a, b, m;
        r = S(o.L); if (r.err) { return r; } r.ok = r.use * o.sf <= 1 + 1e-9; r.sf = r.use > 0 ? 1 / r.use : Infinity;
        if (o.ty === 'butt') { r.area = o.b * o.L; r.need = r.area * r.use * o.sf; r.cap = 1 / (r.use * o.sf); return r; }
        r.need = r.Fm / (o.ta / o.sf);                                                               /* area for the mean stress alone */
        var lin = o.crit === 'mean' || o.ty !== 'single';                                             /* the stress then grows in proportion to the load */
        /* the overlap that is needed. The mean stress falls in proportion to the overlap. For the maximum stresses the overlap lies between one that fails and one that holds; none exists once a longer overlap no longer lowers them */
        r.Lmin = null; if (o.crit === 'mean') { r.Lmin = o.L * r.use * o.sf; }
        else { a = o.L; b = o.L; for (i = 0; i < 80 && S(a).use * o.sf <= 1; i++) { a /= 2; } for (i = 0; i < 60 && S(b).use * o.sf > 1; i++) { b *= 1.5; } if (S(b).use * o.sf <= 1) { for (i = 0; i < 80; i++) { m = (a + b) / 2; if (S(m).use * o.sf > 1) { a = m; } else { b = m; } } r.Lmin = b; } }
        /* the load at which the joint just keeps its margin. The bending of a single lap changes with the load, so its maximum stress is searched between a load that holds and one that fails */
        if (lin) { r.cap = 1 / (r.use * o.sf); return r; }
        var g = function (x) { var q = {}; Object.keys(o).forEach(function (n) { q[n] = o[n]; }); q.F = o.F * x; q.Tq = (o.Tq || 0) * x; return stress(q, o.L, k, ke).use * o.sf; }; m = 1 / (r.use * o.sf); a = m; b = m;
        for (i = 0; i < 200 && g(a) > 1; i++) { a /= 2; } for (i = 0; i < 200 && g(b) <= 1; i++) { b *= 2; } if (g(a) > 1 || g(b) <= 1) { r.cap = null; return r; } for (i = 0; i < 80; i++) { m = (a + b) / 2; if (g(m) > 1) { b = m; } else { a = m; } } r.cap = a;
        return r;
    }
    function stress(o, L, k, ke) {
        var r = {}, D = function (E, t) { return E * t * t * t / 12; };
        if (o.ty === 'butt') { r.st = o.F / (o.b * L); r.sb = 6 * o.M / (o.b * L * L); r.p = r.st + r.sb; r.max = 0; r.mean = 0; r.use = (o.crit === 'mean' ? r.st + r.sb : r.p) / o.sa; r.up = r.use; r.ut = 0; r.Fm = o.F; return r; }
        if (o.ty === 'round') {
            /* a shaft in a sleeve with the bore db, which leaves room for the adhesive: the pull and the torque each with their own shear lag. The shear stress is that on the shaft, the smaller of the two faces */
            var db = o.d + 2 * o.eta, A1 = PI / 4 * (o.d * o.d - o.di * o.di), A2 = PI / 4 * (o.do2 * o.do2 - db * db), J1 = PI / 32 * (Math.pow(o.d, 4) - Math.pow(o.di, 4)), J2 = PI / 32 * (Math.pow(o.do2, 4) - Math.pow(db, 4)), c = PI * o.d;
            var x = lag(o.F / c, L, o.E1 * A1 / c, o.E2 * A2 / c, k), G = function (E) { return E / 2 / (1 + o.nu); }, R = o.d / 2, z = lag(o.Tq / (c * R), L, G(o.E1) * J1 / (c * R * R), G(o.E2) * J2 / (c * R * R), k);
            r.x = x; r.z = z; r.mean = Math.hypot(x.mean, z.mean); r.at = function (s) { return Math.hypot(x.at(s), z.at(s)); }; r.max = Math.max(r.at(0), r.at(L)); r.w = Math.max(x.w, z.w); r.p = 0; r.ut = (o.crit === 'mean' ? r.mean : r.max) / o.ta; r.up = 0; r.use = r.ut; r.Fm = r.mean * c * L; r.area = c * L; return r;
        }
        var q = o.F / o.b;
        if (o.ty === 'double') {
            /* half of the inner plate with one outer plate, for symmetry */
            r.x = lag(q / 2, L, o.E1 * o.t1 / 2, o.E2 * o.t2, k); r.at = r.x.at; r.max = r.x.max; r.mean = q / 2 / L; r.w = r.x.w;
            /* peel at the end of the outer plate, where the inner plate is fully loaded */
            r.p = r.x.a * Math.pow(3 * (o.Ea || 0) * (1 - o.nu * o.nu) * o.t2 / (o.E2 * o.eta), 0.25); r.Fm = o.F / 2; r.area = 2 * o.b * L;
        } else {
            r.x = lag(q, L, o.E1 * o.t1, o.E2 * o.t2, k); r.mean = q / L; var lo = o.E1 * Math.pow(o.t1, 3) <= o.E2 * Math.pow(o.t2, 3), t = lo ? o.t1 : o.t2, E = lo ? o.E1 : o.E2; r.g = kfac(q, t, E, o.nu, L / 2);
            /* the bending of the plates adds to the shear at the ends: factor (1 + 3 k) ÷ 4 on the shear lag with four times its stiffness, for equal plates by Goland and Reissner */
            var B = 2 * r.x.w, bc = B * L / 2, G1 = 0.25 * (bc * (1 + 3 * r.g.k) * coth(bc) + 3 * (1 - r.g.k)), un = r.x.max / (r.x.w * q / 2 * coth(r.x.wl / 2)); r.gr = r.mean * G1; r.max = Math.max(r.x.max, r.gr * un); r.un = un; r.w = r.x.w;
            r.at = function (s) { var c0 = Math.cosh(Math.min(500, B * Math.abs(s - L / 2))), s0 = Math.sinh(Math.min(500, bc)), u = bc > 500 ? Math.exp(-(bc - B * Math.abs(s - L / 2))) : c0 / s0; return Math.max(r.x.at(s) * (r.x.max > r.gr * un ? 1 : 0), r.mean * 0.25 * (bc * (1 + 3 * r.g.k) * u + 3 * (1 - r.g.k)) * (un > 1 + 1e-9 ? r.x.at(s) / (r.x.w * q / 2 * (r.x.wl > 600 ? Math.exp(-r.x.w * Math.min(s, L - s)) : Math.cosh(r.x.w * (s - L / 2)) / Math.sinh(r.x.wl / 2))) : 1)); };
            r.pe = peel(r.g.M, r.g.V, D(o.E1, o.t1), D(o.E2, o.t2), ke, L); r.p = r.pe.max; r.Fm = o.F; r.area = o.b * L; r.sb = 6 * r.g.M / (t * t) + q / t; r.thin = lo ? 1 : 2;
        }
        /* crit 'mean': the strength comes from a lap shear test, which gives a mean stress. 'peak': the strength of the adhesive itself against the highest stresses */
        r.ut = (o.crit === 'mean' ? r.mean : r.max) / o.ta; r.up = r.p / o.sa; r.use = o.crit === 'mean' ? r.ut : Math.max(r.ut, r.up); return r;
    }
    window.ADHESIVE = { lag: lag, kfac: kfac, peel: peel, stress: stress, calc: calc };
})();
