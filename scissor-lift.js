/* scissor-lift.js – scissor lifts of one or more stages: geometry, actuator length and force, the forces at every pin and roller, and the positions
   where the actuator loses its effect. A plane frame: loads for all frames together. Lengths in mm, forces in N, angles in radians.
   No page code here, so it can be tested alone. */
(function () {
    'use strict';
    var sin = Math.sin, cos = Math.cos, G = 9.80665;
    /* o: n stages, L arm length between its end pins, y0 height of the lower pins, yp platform top above the upper pins.
       The left pins stay on one upright line, the right ones roll. Arm A of a stage runs from its lower left to its upper right pin, arm B from the lower right to the upper left */
    function pins(o, th) {
        var w = o.L * cos(th), h = o.L * sin(th), q = { w: w, h: h, left: [], right: [], mid: [] }, i;
        for (i = 0; i <= o.n; i++) { q.left.push([0, o.y0 + i * h]); q.right.push([w, o.y0 + i * h]); if (i < o.n) { q.mid.push([w / 2, o.y0 + (i + 0.5) * h]); } }
        q.H = o.y0 + o.n * h + o.yp; return q;
    }
    /* a point fixed to a part: { on: 'base' or 'A1', 'B1', 'A2' …, u, v }. On the base u and v are x and y from the fixed lower pin.
       On an arm u is measured from its lower pin along it, and v square to it, upwards */
    function point(o, th, a) {
        if (a.on === 'base') { return [a.u, o.y0 + a.v]; }
        var k = +a.on.slice(1) - 1, c = cos(th), s = sin(th), y = o.y0 + k * o.L * s;
        return a.on.charAt(0) === 'A' ? [a.u * c - a.v * s, y + a.u * s + a.v * c] : [o.L * c - a.u * c + a.v * s, y + a.u * s + a.v * c];
    }
    function dpoint(o, th, a) {
        if (a.on === 'base') { return [0, 0]; }
        var k = +a.on.slice(1) - 1, c = cos(th), s = sin(th), y = k * o.L * c;
        return a.on.charAt(0) === 'A' ? [-a.u * s - a.v * c, y + a.u * c - a.v * s] : [-o.L * s + a.u * s + a.v * c, y + a.u * c - a.v * s];
    }
    /* the actuator between a and b: its length, and the change of the length for a turn of the arms */
    function actuator(o, th) {
        var p = point(o, th, o.a), q = point(o, th, o.b), dp = dpoint(o, th, o.a), dq = dpoint(o, th, o.b), x = q[0] - p[0], y = q[1] - p[1], l = Math.hypot(x, y);
        return { p: p, q: q, l: l, k: l > 0 ? (x * (dq[0] - dp[0]) + y * (dq[1] - dp[1])) / l : 0 };
    }
    /* the work of the weights for a turn of the arms: W on the platform and its own weight, wa the weight of the arms of one stage */
    function work(o, th) { var c = o.L * cos(th), i, s = (o.W + o.wp) * o.n * c; for (i = 0; i < o.n; i++) { s += o.wa * (i + 0.5) * c; } return s; }
    /* solve A x = b with the largest pivots. null when it has no single solution */
    function solve(A, b) {
        var n = b.length, i, j, k, M = A.map(function (r, i2) { return r.concat(b[i2]); });
        for (i = 0; i < n; i++) {
            var p = i; for (j = i + 1; j < n; j++) { if (Math.abs(M[j][i]) > Math.abs(M[p][i])) { p = j; } }
            if (Math.abs(M[p][i]) < 1e-12) { return null; }
            var t = M[i]; M[i] = M[p]; M[p] = t;
            for (j = i + 1; j < n; j++) { var f = M[j][i] / M[i][i]; if (f) { for (k = i; k <= n; k++) { M[j][k] -= f * M[i][k]; } } }
        }
        var x = new Array(n);
        for (i = n - 1; i >= 0; i--) { x[i] = M[i][n]; for (j = i + 1; j < n; j++) { x[i] -= M[i][j] * x[j]; } x[i] /= M[i][i]; }
        return x;
    }
    /* every pin force from the balance of each arm and of the platform. xw: the load on the platform from the fixed upper pin, in mm.
       Forces on the pins: base left (fixed) and right (roller), the pins between the stages, the crossings, the platform left (fixed) and right (roller), and the actuator */
    function forces(o, th) {
        var n = o.n, L = o.L, P = pins(o, th), act = actuator(o, th), N = 6 * n + 3, A = [], b = [], i, eq = [];
        for (i = 0; i < N; i++) { A.push(new Array(N).fill(0)); b.push(0); }
        /* the unknowns: joint j on the left and the right side (x and y, the rollers y only), the crossings, the actuator push */
        var col = {}, m = 0;
        function un(k) { col[k] = m++; }
        for (i = 0; i <= n; i++) { un('l' + i + 'x'); un('l' + i + 'y'); if (i > 0 && i < n) { un('r' + i + 'x'); } un('r' + i + 'y'); }
        for (i = 0; i < n; i++) { un('c' + i + 'x'); un('c' + i + 'y'); }
        un('F');
        /* parts: arm A and B of each stage and the platform, each with a point for its moments */
        var row = 0, part = {};
        for (i = 0; i < n; i++) { part['A' + (i + 1)] = [row, P.mid[i]]; row += 3; part['B' + (i + 1)] = [row, P.mid[i]]; row += 3; }
        part.top = [row, P.left[n]];
        /* the unknown k acts on the part at q with the sign s, along x, y or the direction d */
        function on(pt, k, q, d, s) { var c = col[k], r = part[pt]; if (c === undefined) { return; } A[r[0]][c] += s * d[0]; A[r[0] + 1][c] += s * d[1]; A[r[0] + 2][c] += s * ((q[0] - r[1][0]) * d[1] - (q[1] - r[1][1]) * d[0]); }
        function pin(pt, k, q, s) { on(pt, k + 'x', q, [1, 0], s); on(pt, k + 'y', q, [0, 1], s); }
        function load(pt, q, fy) { var r = part[pt]; b[r[0] + 1] -= fy; b[r[0] + 2] -= (q[0] - r[1][0]) * fy; }
        for (i = 0; i < n; i++) {
            var a = 'A' + (i + 1), bb = 'B' + (i + 1);
            pin(a, 'l' + i, P.left[i], 1); pin(bb, 'r' + i, P.right[i], 1);                         /* from the part below, upwards positive */
            pin(a, 'r' + (i + 1), P.right[i + 1], -1); pin(bb, 'l' + (i + 1), P.left[i + 1], -1);
            pin(a, 'c' + i, P.mid[i], 1); pin(bb, 'c' + i, P.mid[i], -1);
            load(a, P.mid[i], -o.wa / 2); load(bb, P.mid[i], -o.wa / 2);
        }
        pin('top', 'l' + n, P.left[n], 1); pin('top', 'r' + n, P.right[n], 1);
        load('top', [o.xw, 0], -o.W); load('top', [L / 2, 0], -o.wp);
        var d = [(act.q[0] - act.p[0]) / act.l, (act.q[1] - act.p[1]) / act.l];
        if (o.b.on !== 'base') { on(o.b.on, 'F', act.q, d, 1); }
        if (o.a.on !== 'base') { on(o.a.on, 'F', act.p, d, -1); }
        var x = solve(A, b); if (!x) { return null; }
        function v(k) { return col[k] === undefined ? 0 : x[col[k]]; }
        var r = { F: v('F'), act: act, pins: P, j: [] };
        function add(name, k, q) { r.j.push({ name: name, x: v(k + 'x'), y: v(k + 'y'), R: Math.hypot(v(k + 'x'), v(k + 'y')), q: q }); }
        add('Base, fixed pin', 'l0', P.left[0]); add('Base, roller', 'r0', P.right[0]);
        for (i = 0; i < n; i++) { add('Crossing of stage ' + (i + 1), 'c' + i, P.mid[i]); if (i < n - 1) { add('Left pin between stages ' + (i + 1) + ' and ' + (i + 2), 'l' + (i + 1), P.left[i + 1]); add('Right pin between stages ' + (i + 1) + ' and ' + (i + 2), 'r' + (i + 1), P.right[i + 1]); } }
        add('Platform, fixed pin', 'l' + n, P.left[n]); add('Platform, roller', 'r' + n, P.right[n]);
        return r;
    }
    /* the push of the actuator from the work alone */
    function push(o, th) { var a = actuator(o, th); return work(o, th) / a.k; }
    /* the real roots of a polynomial between lo and hi, from the roots of its derivative. A root where the curve only touches zero counts as well */
    function roots(p, lo, hi) {
        var q = p.slice(), i, k, out = [], big = Math.max.apply(null, p.map(Math.abs)); if (!(big > 0)) { return []; }
        while (q.length > 1 && Math.abs(q[q.length - 1]) < 1e-14 * big) { q.pop(); }
        if (q.length < 2) { return []; }
        function f(x) { var s = 0, j; for (j = q.length - 1; j >= 0; j--) { s = s * x + q[j]; } return s; }
        var cuts = [lo].concat(roots(q.slice(1).map(function (c, j) { return c * (j + 1); }), lo, hi), [hi]);
        for (i = 0; i < cuts.length; i++) {
            if (Math.abs(f(cuts[i])) < 1e-10 * big) { out.push(cuts[i]); continue; }
            if (!i || Math.abs(f(cuts[i - 1])) < 1e-10 * big || f(cuts[i - 1]) * f(cuts[i]) > 0) { continue; }
            var a = cuts[i - 1], b = cuts[i], s = f(a), m; for (k = 0; k < 80; k++) { m = (a + b) / 2; if (f(m) * s > 0) { a = m; } else { b = m; } } out.push((a + b) / 2);
        }
        return out.filter(function (x, j) { return !j || x - out[j - 1] > 1e-9; });
    }
    /* every angle from t0 to t1 where the actuator length stops changing, and where its rate of change has an extreme. The squared length is a + b cos θ + c sin θ + d cos 2θ + e sin 2θ,
       so with t = tan(θ/2) its derivative is a polynomial of the fourth degree */
    function dead(o, t0, t1) {
        var b = 0, c = 0, d = 0, e = 0, k, q, PI = Math.PI;
        for (k = 0; k < 8; k++) { var t = k * PI / 4, l = actuator(o, t).l; l *= l / 4; b += l * cos(t); c += l * sin(t); d += l * cos(2 * t); e += l * sin(2 * t); }
        q = [c + 2 * e, -2 * b - 8 * d, -12 * e, -2 * b + 8 * d, -c + 2 * e];
        var lo = Math.tan(t0 / 2), hi = Math.tan(t1 / 2), an = function (x) { return 2 * Math.atan(x); };
        return { zero: roots(q, lo, hi).map(an), peak: roots(q.slice(1).map(function (v, j) { return v * (j + 1); }), lo, hi).map(an) };
    }
    /* the travel from t0 to t1 in N steps: the length and force of the actuator, the largest force at each pin, the smallest force at each roller, upwards positive,
       and the angles where the length stops changing */
    function travel(o, t0, t1, N) {
        var D = dead(o, t0, t1), out = { pts: [], F: 0, Ft: t0, l: [Infinity, -Infinity], j: null, dead: D.zero, roll: null }, th = [], i, G2 = (Math.sqrt(5) - 1) / 2;
        for (i = 0; i <= N; i++) { th.push(t0 + (t1 - t0) * i / N); }
        th = th.concat(D.zero, D.peak).sort(function (p, q) { return p - q; });
        th.forEach(function (t) { var a = actuator(o, t); out.l = [Math.min(out.l[0], a.l), Math.max(out.l[1], a.l)]; out.pts.push({ th: t, H: o.y0 + o.n * o.L * sin(t) + o.yp, l: a.l, k: a.k, F: work(o, t) / a.k }); });
        if (out.dead.length) { return out; }
        /* the largest f in the travel, refined between the points next to it */
        function peak(f, x) {
            var y = x.map(f), m = 0, k; y.forEach(function (v, j) { if (v > y[m]) { m = j; } });
            var a = x[Math.max(0, m - 1)], b = x[Math.min(x.length - 1, m + 1)], p = b - G2 * (b - a), q = a + G2 * (b - a), fp = f(p), fq = f(q);
            for (k = 0; k < 30; k++) { if (fp >= fq) { b = q; q = p; fq = fp; p = b - G2 * (b - a); fp = f(p); } else { a = p; p = q; fp = fq; q = a + G2 * (b - a); fq = f(q); } }
            return Math.max(fp, fq) > y[m] ? fp >= fq ? p : q : x[m];
        }
        out.Ft = peak(function (t) { return Math.abs(push(o, t)); }, th); out.F = push(o, out.Ft);
        var c = [], few = []; for (i = 0; i <= 60; i++) { few.push(t0 + (t1 - t0) * i / 60); } few = few.concat(D.peak).sort(function (p, q) { return p - q; });
        few = few.filter(function (t) { return forces(o, t); }); if (!few.length) { return out; }
        function at(t, k) { var q = forces(o, t); return q ? q.j[k] : null; }
        c = few.map(function (t) { return forces(o, t).j; });
        out.j = c[0].map(function (p, k) { var m = 0; c.forEach(function (q, j) { if (q[k].R > c[m][k].R) { m = j; } }); var t = peak(function (x) { var q = at(x, k); return q ? q.R : -1; }, few.slice(Math.max(0, m - 1), m + 2)), q = at(t, k); return { name: p.name, R: q.R, x: q.x, y: q.y, th: t }; });
        out.roll = [1, c[0].length - 1].map(function (k) { var m = 0; c.forEach(function (q, j) { if (q[k].y < c[m][k].y) { m = j; } }); var t = peak(function (x) { var q = at(x, k); return q ? -q.y : -Infinity; }, few.slice(Math.max(0, m - 1), m + 2)); return { name: c[0][k].name, y: at(t, k).y, th: t }; });
        return out;
    }
    window.SCISSOR = { G: G, pins: pins, point: point, actuator: actuator, work: work, forces: forces, push: push, dead: dead, travel: travel };
})();
