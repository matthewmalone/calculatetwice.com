/* cam-engine.js – plate cams: the motion laws, the motion over a turn, the shape of the cam for translating and oscillating followers, its
   pressure angle, radius of curvature and the smallest base circle. Lengths in any one unit, angles in radians.
   No page code here, so it can be tested alone. */
(function () {
    'use strict';
    var PI = Math.PI, T = 2 * PI, sin = Math.sin, cos = Math.cos;
    /* each law from 0 to 1 over z from 0 to 1: position, and the first three derivatives */
    var LAWS = {
        dwell: ['Dwell', function () { return [0, 0, 0, 0]; }],
        lin: ['Linear', function (z) { return [z, 1, 0, 0]; }],
        har: ['Harmonic', function (z) { return [(1 - cos(PI * z)) / 2, PI / 2 * sin(PI * z), PI * PI / 2 * cos(PI * z), -PI * PI * PI / 2 * sin(PI * z)]; }],
        cyc: ['Cycloidal', function (z) { return [z - sin(T * z) / T, 1 - cos(T * z), T * sin(T * z), T * T * cos(T * z)]; }],
        p5: ['Polynomial 3-4-5', function (z) { return [z * z * z * (10 - 15 * z + 6 * z * z), 30 * z * z * (1 - z) * (1 - z), 60 * z * (1 - 3 * z + 2 * z * z), 60 * (1 - 6 * z + 6 * z * z)]; }],
        p7: ['Polynomial 4-5-6-7', function (z) { return [z * z * z * z * (35 - 84 * z + 70 * z * z - 20 * z * z * z), 140 * z * z * z * Math.pow(1 - z, 3), 420 * z * z * (1 - 4 * z + 5 * z * z - 2 * z * z * z), 840 * z * (1 - 6 * z + 10 * z * z - 5 * z * z * z)]; }]
    };
    /* the segments [law, turn, lift at the end] joined into one turn. The lift starts at the end of the last */
    function motion(seg) {
        var t = 0, s = seg[seg.length - 1][2], list = seg.map(function (q) { var o = { law: q[0], a: t, b: q[1], s0: s, h: q[2] - s }; t += q[1]; s = q[2]; return o; });
        /* segment i at z from 0 to 1 of its turn */
        function on(i, z) { var q = list[i], f = LAWS[q.law][1](z); return [q.s0 + q.h * f[0], q.h * f[1] / q.b, q.h * f[2] / (q.b * q.b), q.h * f[3] / (q.b * q.b * q.b), i]; }
        function at(th) {
            th = th % T; if (th < 0) { th += T; }
            var i = 0; while (i < list.length - 1 && th >= list[i].a + list[i].b) { i++; }
            return on(i, Math.min(1, (th - list[i].a) / list[i].b));
        }
        /* points for every segment in its own turn, both ends included: at least m in a segment with a motion, and close to n over the whole turn. Each is [angle, motion, z] */
        function nodes(n, m) {
            var out = []; list.forEach(function (q, i) { var k = Math.max(q.h ? m : 1, Math.ceil(n * q.b / T)), j; for (j = 0; j <= k; j++) { out.push([q.a + q.b * j / k, on(i, j / k), j / k]); } }); return out;
        }
        /* steps of the velocity or acceleration where two segments meet: they give shock */
        var jumps = [];
        list.forEach(function (q, i) {
            var n = list[(i + 1) % list.length], e = LAWS[q.law][1](1), b = LAWS[n.law][1](0), v0 = q.h * e[1] / q.b, v1 = n.h * b[1] / n.b, a0 = q.h * e[2] / (q.b * q.b), a1 = n.h * b[2] / (n.b * n.b), k = Math.max(1e-12, Math.abs(q.h) + Math.abs(n.h));
            if (Math.abs(v1 - v0) > 1e-6 * k) { jumps.push([i, 'v']); } else if (Math.abs(a1 - a0) > 1e-6 * k) { jumps.push([i, 'a']); }
        });
        return { at: at, on: on, nodes: nodes, list: list, sum: t, jumps: jumps };
    }
    /* the cam g: type roller, flat or arm, Rb base circle, Rr roller, e offset of the follower, c centre distance and La arm length, dir 1 for a cam turning
       anticlockwise, −1 clockwise. The follower lifts along +y. For the arm the lift is an angle */
    function shape(g, mo) {
        var R0 = g.Rb + (g.type === 'flat' ? 0 : g.Rr), Y0 = g.type === 'roller' ? Math.sqrt(R0 * R0 - g.e * g.e) : 0, ps0 = g.type === 'arm' ? Math.acos((g.La * g.La + g.c * g.c - R0 * R0) / (2 * g.La * g.c)) : 0, D = g.dir;
        /* one point of the cam at the cam angle th, with the motion m there when it is known */
        function at(th, m) {
            m = m || mo.at(th); var s = m[0], s1 = m[1] * D, s2 = m[2], u, u1, u2, v;                      /* derivatives by the turn in the direction of the cam */
            function back(p) { var c = cos(D * th), n = sin(D * th); return [c * p[0] + n * p[1], -n * p[0] + c * p[1]]; }      /* from the frame to the cam */
            if (g.type === 'flat') {
                var rf = g.Rb + s + s2;
                return { m: m, pa: 0, rho: rf, rp: rf, P: back([s1, g.Rb + s]), C: null, u: [s1, g.Rb + s], con: s1 };
            }
            if (g.type === 'arm') {
                var ps = ps0 + s, a = g.La; u = [g.c - a * cos(ps), a * sin(ps)]; v = [sin(ps), cos(ps)]; u1 = [a * s1 * v[0], a * s1 * v[1]]; u2 = [a * (s2 * v[0] + s1 * s1 * cos(ps)), a * (s2 * v[1] - s1 * s1 * sin(ps))];
            } else { u = [g.e, Y0 + s]; v = [0, 1]; u1 = [0, s1]; u2 = [0, s2]; }
            /* the roller centre in the cam: its first and second derivative, turned back into the frame */
            var w = [u1[0] + u[1], u1[1] - u[0]], w1 = [u2[0] + u1[1], u2[1] - u1[0]], q = [w1[0] + w[1], w1[1] - w[0]], L = Math.hypot(w[0], w[1]), k = -(w[0] * q[1] - w[1] * q[0]) / (L * L * L);
            /* the normal from the roller centre into the cam, and its angle from the direction in which the follower moves, positive on a rise */
            var n = [w[1] / L, -w[0] / L], cs = -(n[0] * v[0] + n[1] * v[1]), sn = -(n[0] * v[1] - n[1] * v[0]);
            return { m: m, pa: -D * Math.atan2(sn, cs), k: k, rp: 1 / k, rho: 1 / k - g.Rr, P: back([u[0] + g.Rr * n[0], u[1] + g.Rr * n[1]]), C: back(u), u: u, n: n };
        }
        return { at: at, R0: R0, Y0: Y0, ps0: ps0 };
    }
    /* can the follower be placed: null, or what is wrong */
    function fits(g, mo) {
        var R0 = g.Rb + g.Rr, N = mo.nodes(180, 24), i;
        if (g.type === 'roller' && !(Math.abs(g.e) < R0)) { return 'offset'; }
        if (g.type === 'arm') {
            if (!(Math.abs(g.La - g.c) < R0 && R0 < g.La + g.c)) { return 'arm'; }
            var ps0 = Math.acos((g.La * g.La + g.c * g.c - R0 * R0) / (2 * g.La * g.c));
            for (i = 0; i < N.length; i++) { if (ps0 + N[i][1][0] >= PI || ps0 + N[i][1][0] <= 0) { return 'swing'; } }
        }
        for (i = 0; i < N.length; i++) { if (N[i][1][0] < -1e-9 && g.type !== 'arm' && R0 + N[i][1][0] <= Math.abs(g.e || 0)) { return 'low'; } }
        return null;
    }
    /* the extremes over a turn: every segment in its own turn, both ends included, and each extreme refined. N points for each segment with a motion.
       The maximum pressure angle, the smallest convex radius of the cam surface and of the pitch curve, the smallest hollow radius, and the peaks of the motion */
    function scan(g, mo, n, N) {
        var S = shape(g, mo), P = mo.nodes(n, N || 96), G = (Math.sqrt(5) - 1) / 2, r = { pa: 0, pat: 0, rho: Infinity, rhot: 0, rp: Infinity, hol: Infinity, holt: 0, max: [0, 0, 0, 0], con: [0, 0], lift: [Infinity, -Infinity], under: false }, i;
        P.forEach(function (p) { p[3] = S.at(p[0], p[1]); });
        /* the point with the largest f. The best point of each segment is refined between its neighbours */
        function peak(f) {
            var top = P[0], v = -Infinity, seg = {}, i;
            for (i = 0; i < P.length; i++) { var y = f(P[i][3]), q = P[i][1][4]; if (y > v) { v = y; top = P[i]; } if (!(q in seg) || y > seg[q][0]) { seg[q] = [y, i]; } }
            Object.keys(seg).forEach(function (s) {
                var q = mo.list[s], c = seg[s][1], a = c && P[c - 1][1][4] === +s ? P[c - 1][2] : P[c][2], b = c < P.length - 1 && P[c + 1][1][4] === +s ? P[c + 1][2] : P[c][2], j; if (!q.h || a === b || seg[s][0] < v - 0.3 * Math.abs(v)) { return; }
                function at(z) { var th = q.a + q.b * z, m = mo.on(+s, z); return [th, m, z, S.at(th, m)]; }
                var x = b - G * (b - a), y = a + G * (b - a), p = at(x), w = at(y), fp = f(p[3]), fw = f(w[3]);
                for (j = 0; j < 44; j++) { if (fp >= fw) { b = y; y = x; w = p; fw = fp; x = b - G * (b - a); p = at(x); fp = f(p[3]); } else { a = x; x = y; p = w; fp = fw; y = a + G * (b - a); w = at(y); fw = f(w[3]); } }
                if (Math.max(fp, fw) > v) { v = Math.max(fp, fw); top = fp >= fw ? p : w; }
            });
            return top;
        }
        var t = peak(function (o) { return Math.abs(o.pa); }); r.pa = t[3].pa; r.pat = t[0];
        if (g.type === 'flat') {
            t = peak(function (o) { return -o.rho; }); r.rho = t[3].rho; r.rhot = t[0]; r.rp = t[3].rp;
            r.con = [peak(function (o) { return -o.con; })[3].con, peak(function (o) { return o.con; })[3].con];
        } else {
            t = peak(function (o) { return o.k; }); if (!(t[3].k <= 0)) { r.rho = t[3].rho; r.rhot = t[0]; r.rp = t[3].rp; }
            t = peak(function (o) { return -o.k; }); if (t[3].k < 0) { r.hol = -t[3].rho; r.holt = t[0]; }
        }
        [1, 2, 3].forEach(function (k) { r.max[k] = peak(function (o) { return Math.abs(o.m[k]); })[1][k]; });
        for (i = 0; i < P.length; i++) { r.lift = [Math.min(r.lift[0], P[i][1][0]), Math.max(r.lift[1], P[i][1][0])]; }
        r.sure = isFinite(r.pa) && r.rho === r.rho; r.under = !(r.rho > 0); r.pts = P;
        return r;
    }
    /* are the pressure angle and the radius of the cam within their limits on the base circle Rb */
    function within(g, mo, pam, rmin, Rb) { var q = Object.assign({}, g, { Rb: Rb }), r; if (fits(q, mo)) { return false; } r = scan(q, mo, 120, 40); return r.sure && Math.abs(r.pa) <= pam && r.rho >= rmin; }
    /* the smallest base circle that keeps both limits, or null when none is found up to top */
    function base(g, mo, pam, rmin, top) {
        function ok(Rb) { return within(g, mo, pam, rmin, Rb); }
        var n = 140, i, a = 0, b = null, x;
        for (i = 1; i <= n; i++) { x = top * i * i / (n * n); if (ok(x)) { b = x; break; } a = x; }
        if (b === null) { return null; }
        for (i = 0; i < 44; i++) { x = (a + b) / 2; if (ok(x)) { b = x; } else { a = x; } }
        return b;
    }
    window.CAM = { LAWS: LAWS, motion: motion, shape: shape, fits: fits, scan: scan, base: base, within: within };
})();
