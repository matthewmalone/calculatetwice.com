/* sheet-metal.js – the Sheet Metal Bend Allowance, Press Brake Tonnage and Press Brake Tooling Selection pages: the developed length
   and shape of a bent profile, the force of a bend and the choice of the die. Lengths in mm, angles in radians, forces in N,
   stresses in MPa. The bend angle is the angle through which the sheet turns. */
(function () {
    'use strict';
    var PI = Math.PI;
    /* ── One bend ── */
    /* the K factor from r ÷ t by DIN 6935: half the correction factor k */
    function kDin(q) { return Math.min(1, 0.65 + 0.5 * Math.log10(q)) / 2; }
    function bend(th, r, t, K) {
        var a = Math.tan(th / 2), o = { th: th, r: r, K: K, ba: th * (r + K * t), os: (r + t) * a, is: r * a, rn: r + K * t };
        o.bd = 2 * o.os - o.ba; return o;
    }
    /* ── A profile ── o: t, K (a value or 'din'), mode 'apex' | 'din' | 'tan', legs [L0 … Ln], bends [{ th, r, dir 1 up or −1 down }] ── */
    function profile(o) {
        var t = o.t, n = o.bends.length, B = [], S = [], i, x = 0;
        for (i = 0; i < n; i++) {
            var q = o.bends[i], b = bend(q.th, q.r, t, o.K === 'din' ? kDin(q.r / t) : o.K);
            b.dir = q.dir; b.sb = o.mode === 'tan' ? 0 : o.mode === 'din' && q.th > PI / 2 + 1e-9 ? q.r + t : b.os; b.cut = 2 * b.sb - b.ba; B.push(b);
        }
        for (i = 0; i <= n; i++) { S.push(o.legs[i] - (i ? B[i - 1].sb : 0) - (i < n ? B[i].sb : 0)); }
        for (i = 0; i <= n; i++) { x += S[i]; if (i < n) { B[i].x0 = x; B[i].x = x + B[i].ba / 2; x += B[i].ba; B[i].x1 = x; } }
        return { t: t, B: B, S: S, flat: x, legs: o.legs, sum: o.legs.reduce(function (a, b) { return a + b; }, 0) };
    }
    /* the formed shape. Gives the segments, each with the points of its lower and upper face, and the line of each leg */
    function form(P) {
        var x = 0, y = 0, g = 0, out = [], legs = [], n = P.B.length, t = P.t, i, j;
        for (i = 0; i <= n; i++) {
            var u = [Math.cos(g), Math.sin(g)], m = [-u[1], u[0]], a = [x, y], b = [x + u[0] * P.S[i], y + u[1] * P.S[i]];
            out.push({ kind: 'leg', i: i, lo: [a, b], hi: [[a[0] + m[0] * t, a[1] + m[1] * t], [b[0] + m[0] * t, b[1] + m[1] * t]] });
            legs.push({ a: a, b: b, u: u, m: m, s0: i ? P.B[i - 1].sb : 0, s1: i < n ? P.B[i].sb : 0 });
            x = b[0]; y = b[1]; if (i === n) { break; }
            var q = P.B[i], up = q.dir > 0, c = up ? [x + m[0] * (t + q.r), y + m[1] * (t + q.r)] : [x - m[0] * q.r, y - m[1] * q.r], lo = [], hi = [], k = Math.max(3, Math.ceil(q.th / 0.09));
            for (j = 0; j <= k; j++) {
                var h = g + q.dir * q.th * j / k, v = [-Math.sin(h), Math.cos(h)], rl = up ? -(q.r + t) : q.r, ru = up ? -q.r : q.r + t;
                lo.push([c[0] + v[0] * rl, c[1] + v[1] * rl]); hi.push([c[0] + v[0] * ru, c[1] + v[1] * ru]);
            }
            out.push({ kind: 'bend', i: i, lo: lo, hi: hi, c: c, g0: g, dir: q.dir, th: q.th, r: q.r });
            g += q.dir * q.th; x = lo[k][0]; y = lo[k][1];
        }
        return { seg: out, legs: legs };
    }
    /* true when two parts of the profile that do not follow each other overlap. Edges that only meet are allowed */
    function crosses(F, t) {
        var Q = [], i, j;
        F.seg.forEach(function (s, k) { for (var q = 1; q < s.lo.length; q++) { if (Math.hypot(s.lo[q][0] - s.lo[q - 1][0], s.lo[q][1] - s.lo[q - 1][1]) + Math.hypot(s.hi[q][0] - s.hi[q - 1][0], s.hi[q][1] - s.hi[q - 1][1]) > 1e-9) { Q.push({ p: [s.lo[q - 1], s.lo[q], s.hi[q], s.hi[q - 1]], k: k }); } } });
        /* two convex shapes are apart when a line along one of their sides separates them */
        function apart(a, b) {
            for (var i = 0; i < 4; i++) {
                var p = a[i], q = a[(i + 1) % 4], nx = q[1] - p[1], ny = p[0] - q[0], l = Math.hypot(nx, ny); if (l < 1e-9) { continue; }
                var s = function (c) { return c.map(function (v) { return (v[0] * nx + v[1] * ny) / l; }); }, A = s(a), B = s(b), e = 1e-4 * t;
                if (Math.max.apply(null, A) <= Math.min.apply(null, B) + e || Math.max.apply(null, B) <= Math.min.apply(null, A) + e) { return true; }
            }
            return false;
        }
        for (i = 0; i < Q.length; i++) { for (j = i + 1; j < Q.length; j++) { if (Q[j].k - Q[i].k > 1 && !apart(Q[i].p, Q[j].p) && !apart(Q[j].p, Q[i].p)) { return true; } } }
        return false;
    }

    /* ── Force ── N for each mm of bend. c: 'din' | 'k133' | 'k142' ── */
    var COEF = { k133: 1.33, k142: 1.42 };
    function coef(c, t, V) { return c === 'din' ? 1 + 4 * t / V : COEF[c]; }
    function air(Rm, t, V, c) { return coef(c, t, V) * Rm * t * t / V; }
    /* wiping: rp and rd the radii of the punch and the die */
    function wipe(Rm, t, rp, rd) { return 0.33 * Rm * t * t / (rp + rd + t); }

    /* ── Materials ── id, name, tensile strength, inside radius ÷ die opening in air bending, least inside radius ÷ t,
       die opening ÷ t [least, usual, most], springback at 90° in degrees ── */
    var MAT = [
        ['mild', 'Mild steel, e.g. S235', 450, 0.16, 1, [6, 8, 12], 1],
        ['s355', 'Structural steel, e.g. S355', 550, 0.16, 1.5, [6, 8, 12], 2],
        ['s700', 'High strength steel, e.g. S700', 850, 0.16, 1.5, [10, 12, 14], 6],
        ['w400', 'Wear plate, 400 HBW', 1250, 0.16, 3, [12, 14, 16], 12],
        ['w500', 'Wear plate, 500 HBW', 1650, 0.16, 4, [14, 14, 18], 14],
        ['ss', 'Stainless steel, e.g. 304', 586, 0.21, 1.5, [8, 10, 12], 3],
        ['al5', 'Aluminium 5052-H32', 228, 0.14, 1, [6, 8, 12], 2],
        ['al6', 'Aluminium 6061-T6', 310, 0.15, 3, [8, 10, 12], 3]
    ];
    function mat(id) { return MAT.filter(function (m) { return m[0] === id; })[0] || null; }
    /* the usual die opening ÷ thickness, larger for plate above 10 mm */
    function ratio(m, t) { return t > 10 ? Math.max(10, m[5][1]) : m[5][1]; }
    var DIES = [4, 6, 8, 10, 12, 16, 20, 24, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250, 320, 400];
    var ANGLES = [30, 45, 60, 75, 78, 80, 84, 86, 88];

    /* ── Air bending in a V die ── b: the included angle of the bend, V the opening, rp the radius of the punch, q inside radius ÷ V ── */
    /* the least flange: the slant distance from the middle of the die to its shoulder, and a further 7 % of the opening */
    function flange(V, b) { return V * (0.5 / Math.sin(b / 2) + 0.07); }
    function radius(V, q, rp) { return Math.max(q * V, rp || 0); }
    /* half the width of the curved part of the outside of the bend. Up to half the opening the straight parts rest on the shoulders */
    function half(b, r, t) { return (r + t) * Math.sin((PI - b) / 2); }
    /* how far the outside of the bend stands below the top of the die, for sharp shoulders */
    function depth(V, b, r, t) { var a = (PI - b) / 2; return V / 2 * Math.tan(a) - (r + t) * (1 / Math.cos(a) - 1); }
    /* the die of the standard row nearest to an opening, within limits when one lies there */
    function nearest(V, lo, hi) {
        var a = DIES.filter(function (d) { return d >= lo - 1e-9 && d <= hi + 1e-9; }); if (!a.length) { a = DIES; }
        return a.reduce(function (p, d) { return Math.abs(Math.log(d / V)) < Math.abs(Math.log(p / V)) - 1e-12 ? d : p; });
    }
    function dieAngle(b) { var d = b * 180 / PI + 1e-9, a = ANGLES.filter(function (x) { return x <= d; }); return a.length ? a[a.length - 1] : null; }

    /* the narrowest die for air bending, as openings per thickness. In a narrower one the sheet does not enter the die */
    var VMIN = 2.5;
    window.SHEET = { VMIN: VMIN, kDin: kDin, bend: bend, profile: profile, form: form, crosses: crosses, coef: coef, air: air, wipe: wipe, MAT: MAT, mat: mat, ratio: ratio, DIES: DIES, flange: flange, radius: radius, depth: depth, half: half, nearest: nearest, dieAngle: dieAngle };
})();
