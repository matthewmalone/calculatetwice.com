/* balancing.js – rigid rotors: the residual unbalance allowed by the ISO 21940-11 grade, the centrifugal force of an unbalance, and the
   correction weights in one or two planes from known eccentric masses, from trial runs or from influence coefficients. Its drawings too.
   Unbalance in g·mm, angles in degrees, speeds in rad/s. Shared code: section-draw.js. */
(function () {
    'use strict';
    var PI = Math.PI, D = window.SECDRAW, RAD = PI / 180;
    var GRADES = [[0.4, 'Gyroscopes, spindles of high precision'], [1, 'Grinding machine drives'], [2.5, 'Gas and steam turbines, compressors, motors above 950 rpm'], [6.3, 'Fans, pumps, gears, general machinery, motors up to 950 rpm'], [16, 'Universal joint shafts, crushers, farm machinery'], [40, 'Car wheels, wheel rims and drive shafts'], [100, 'Complete car and truck engines'], [250, 'Crankshafts, unbalanced by design, rigid mounts'], [630, 'Crankshafts, unbalanced by design, soft mounts'], [1600, 'Large marine diesel crankshafts, balanced by design'], [4000, 'Large marine diesel crankshafts, unbalanced by design']];

    /* ── Vectors as complex numbers [re, im] ── */
    function pol(a, d) { return [a * Math.cos(d * RAD), a * Math.sin(d * RAD)]; }
    function add(a, b) { return [a[0] + b[0], a[1] + b[1]]; }
    function sub(a, b) { return [a[0] - b[0], a[1] - b[1]]; }
    function mul(a, b) { return [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]]; }
    function div(a, b) { var q = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / q, (a[1] * b[0] - a[0] * b[1]) / q]; }
    function neg(a) { return [-a[0], -a[1]]; }
    function abs(a) { return Math.hypot(a[0], a[1]); }
    function ang(a) { if (abs(a) < 1e-12) { return 0; } var d = Math.atan2(a[1], a[0]) / RAD; d = d < 0 ? d + 360 : d; return d > 359.9999999 ? 0 : d; }

    /* the residual unbalance allowed, g·mm, for a rotor of m kg turning at w rad/s, and its share for each of two planes. L between the planes, c from plane 1
       to the centre of mass */
    function allowed(G, m, w, L, c) {
        var U = 1000 * G * m / w, r = { U: U, e: U / m };
        if (L > 0) { var a = (L - c) / L, out = a < 0 || a > 1, hi = out ? 1.3 : 0.7, k = function (x) { return Math.max(0.3, Math.min(hi, Math.abs(x))); }; r.p = [k(a), k(1 - a)]; r.U1 = U * r.p[0]; r.U2 = U * r.p[1]; r.out = out; r.held = Math.abs(r.p[0] - Math.abs(a)) > 1e-9 || Math.abs(r.p[1] - Math.abs(1 - a)) > 1e-9; }
        return r;
    }
    /* the unbalance, seen in one or two planes, of masses [[g, mm radius, angle, mm from plane 1], …] */
    function known(list, L) {
        var a = [0, 0], b = [0, 0]; list.forEach(function (q) { var u = pol(q[0] * q[1], q[2]); if (L > 0) { var k = q[3] / L; a = add(a, mul(u, [1 - k, 0])); b = add(b, mul(u, [k, 0])); } else { a = add(a, u); } });
        return L > 0 ? [a, b] : [a];
    }
    /* influence coefficients from trial runs. V0 the first run at each sensor, V [run for plane p][sensor], T the trial unbalance vectors. keep: the trial weight of
       plane 1 stays on for the run of plane 2 */
    function coefs(V0, V, T, keep) { return V0.map(function (v0, s) { return T.map(function (t, p) { return div(sub(V[p][s], p === 1 && keep ? V[0][s] : v0), t); }); }); }
    /* the unbalance in each plane that gives the vibrations V with the coefficients A[sensor][plane] */
    function source(A, V) {
        if (V.length === 1) { return abs(A[0][0]) > 0 ? [div(V[0], A[0][0])] : null; }
        var det = sub(mul(A[0][0], A[1][1]), mul(A[0][1], A[1][0])), big = abs(A[0][0]) * abs(A[1][1]) + abs(A[0][1]) * abs(A[1][0]); if (!(abs(det) > 1e-9 * big)) { return null; }
        var x = [div(sub(mul(A[1][1], V[0]), mul(A[0][1], V[1])), det), div(sub(mul(A[0][0], V[1]), mul(A[1][0], V[0])), det)]; return x;
    }
    /* how reliable a solution is. d: uncertainty of a reading at each sensor. cond: ratio of the singular values of the coefficients, each sensor divided by its uncertainty. dU: the uncertainty it gives the unbalance in each plane */
    function trust(A, d) {
        if (A.length === 1) { return { cond: 1, dU: [d[0] / abs(A[0][0])] }; }
        var B = A.map(function (q, s) { return q.map(function (a) { return [a[0] / d[s], a[1] / d[s]]; }); }), det = abs(sub(mul(B[0][0], B[1][1]), mul(B[0][1], B[1][0]))), p = 0, q = 0, r = [0, 0];
        B.forEach(function (b) { p += abs(b[0]) * abs(b[0]); q += abs(b[1]) * abs(b[1]); r = add(r, mul([b[0][0], -b[0][1]], b[1])); });
        var l = (p + q) / 2 + Math.hypot((p - q) / 2, abs(r));                                /* the greater eigenvalue of BᴴB. The product of the two is |det|² */
        return { cond: l / det, dU: [Math.hypot(abs(B[1][1]), abs(B[0][1])) / det, Math.hypot(abs(B[0][0]), abs(B[1][0])) / det] };
    }

    /* the uncertainty of the unbalance in each plane from that of every reading behind it, carried through the coefficients and the solution together:
       a first reading that is used twice counts with both its effects. f(Z): the unbalance vectors from the readings Z, d: the uncertainty of each. Independent readings, first order */
    function spread(f, Z, d) {
        var U0 = f(Z); if (!U0) { return null; }
        var sum = U0.map(function () { return 0; });
        Z.forEach(function (z, i) {
            if (!(d[i] > 0)) { return; }
            var h = 1e-6 * Math.max(abs(z), d[i]), Q = Z.slice(), U1; Q[i] = [z[0] + h, z[1]]; U1 = f(Q);
            sum.forEach(function (s, p) { sum[p] = U1 ? s + Math.pow(abs(sub(U1[p], U0[p])) / h * d[i], 2) : Infinity; });
        });
        return sum.map(Math.sqrt);
    }

    /* a correction of u g·mm at an angle shared by the two nearest of n places, the first at 0° */
    function split(u, d, n) { var s = 360 / n, i = Math.floor(d / s + 1e-9), a = i * s, k = Math.sin(s * RAD), u1 = u * Math.sin((a + s - d) * RAD) / k, u2 = u * Math.sin((d - a) * RAD) / k; return [[i % n + 1, a, u1], [(i + 1) % n + 1, (a + s) % 360, u2]].filter(function (q) { return q[2] > u * 1e-6; }); }
    function force(u, w) { return u * 1e-6 * w * w; }

    /* ── Drawings. Angles run against the rotation from the mark at the top ── */
    function at(r, d) { return [-r * Math.sin(d * RAD), -r * Math.cos(d * RAD)]; }
    /* the faces of the correction planes. planes [{ name, marks: [[kind, angle, text]], n }], kinds heavy, trial, fix */
    function faces(V) {
        var P = new D.Pen(), nar = V.W < 400 && V.planes.length > 1, R = nar ? 62 : 74, step = nar ? 192 : 252;      /* closer together on a phone, so that the figures stay readable */
        V.planes.forEach(function (p, i) {
            var cx = i * step, k;
            function dot(d, r) { var q = at(r, d); return [cx + q[0], q[1]]; }
            P.circle(cx, 0, R, 'wd-part'); P.circle(cx, 0, 13, 'sd-hub'); P.line(cx, -R - 8, cx, R + 6, 'wd-axis'); P.line(cx - R - 6, 0, cx + R + 6, 0, 'wd-axis'); P.line(cx, -R - 9, cx, -R + 3, 'hy-fixed');
            var near = p.marks.filter(function (m) { return m[3] && (m[1] < 24 || m[1] > 336); }), left = near.some(function (m) { return m[1] > 0 && m[1] < 24; }), zero = near.some(function (m) { return m[1] === 0; });
            if (!zero) { P.label(cx + (near.length ? left ? 5 : -5 : 0), -R - 14, '0°', null, near.length ? left ? 'start' : 'end' : 'middle'); }
            for (k = 0; k < (p.n || 0) && p.n <= 60; k++) { var h = dot(360 * k / p.n, R - 12); P.circle(h[0], h[1], 2.5, 'or-hole'); }
            P.arc(cx, 0, 30, -70, 10);
            p.marks.forEach(function (m) { var q = dot(m[1], R - 12), r = m[0] === 'trial' ? 5.5 : 7, t = dot(m[1], R + 8), s = Math.sin(m[1] * RAD); P.circle(q[0], q[1], r, m[0] === 'heavy' ? 'vi-heavy' : m[0] === 'trial' ? 'vi-trial' : 'vi-fix', m[2]); if (m[3]) { if (m[1] === 0) { P.label(cx, -R - 14, m[3], null, 'middle'); } else { P.label(t[0] + (s > 0 ? -2 : 2), t[1] + (Math.cos(m[1] * RAD) > 0 ? -1 : 8), m[3], null, s >= 0 ? 'end' : 'start'); } } });
            if (p.name) { P.label(cx, R + 32, p.name, 'pl-ctitle', 'middle'); }
        });
        return P.svg('Positions of the weights, viewed along the shaft', V.W);
    }
    /* vectors from the middle of a polar grid. groups [{ name, vecs: [[re, im, class, text, from]] }] */
    function vectors(V) {
        var P = new D.Pen(), nar = V.W < 400 && V.groups.length > 1, R = nar ? 58 : 84, step = nar ? 200 : 252;
        V.groups.forEach(function (g, i) {
            var cx = i * step, big = 1e-12, k; g.vecs.forEach(function (v) { big = Math.max(big, abs(v), v[4] ? abs(add(v, v[4])) : 0); }); var sc = R / big;
            function xy(v) { return [cx - v[1] * sc, -v[0] * sc]; }
            for (k = 1; k <= 4; k++) { P.circle(cx, 0, R * k / 4, 'vi-ring'); } P.line(cx - R - 4, 0, cx + R + 4, 0, 'wd-axis'); P.line(cx, -R - 4, cx, R + 4, 'wd-axis'); P.label(cx, -R - 9, '0°', null, 'middle'); P.label(cx - R - 7, 4, '90°', null, 'end'); P.label(cx + R + 7, 4, '270°');
            g.vecs.forEach(function (v) {
                var o = v[4] ? xy(v[4]) : [cx, 0], e = xy(v[4] ? add(v, v[4]) : v), a = Math.atan2(e[1] - o[1], e[0] - o[0]), L = Math.hypot(e[0] - o[0], e[1] - o[1]); if (L < 1) { return; } var h = Math.min(8, L);
                P.line(o[0], o[1], e[0] - h * 0.7 * Math.cos(a), e[1] - h * 0.7 * Math.sin(a), 'vi-vec ' + v[2]); P.poly([[e[0], e[1]], [e[0] - h * Math.cos(a - 0.4), e[1] - h * Math.sin(a - 0.4)], [e[0] - h * Math.cos(a + 0.4), e[1] - h * Math.sin(a + 0.4)]], 'vi-tip ' + v[2] + '-tip', false, v[3]);
            });
            P.label(cx, R + 24, g.name, 'pl-ctitle', 'middle');
        });
        return P.svg(V.label, V.W);
    }
    window.BALANCE = { trust: trust, spread: spread, GRADES: GRADES, pol: pol, add: add, sub: sub, mul: mul, div: div, neg: neg, abs: abs, ang: ang, allowed: allowed, known: known, coefs: coefs, source: source, split: split, force: force, faces: faces, vectors: vectors };
})();
