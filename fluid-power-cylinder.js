/* fluid-power-cylinder.js – hydraulic and pneumatic cylinders: standard bores and rods, piston areas, and the drawing of a
   cylinder cut along its axis. Lengths in m, areas in m². Shared code: fluid-power-ui.js. */
(function () {
    'use strict';
    var PI = Math.PI, U = window.HUI;
    /* ── Data ── bores and rods of ISO 3320 (mm), inch cylinders (in), and pneumatic cylinders of ISO 6432 and ISO 15552, bore and rod (mm) */
    var MM = 0.001, IN = 0.0254;
    var BORES = { iso: [8, 10, 12, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250, 320, 400, 500].map(function (x) { return x * MM; }),
        inch: [1.5, 2, 2.5, 3.25, 4, 5, 6, 7, 8, 10, 12, 14].map(function (x) { return x * IN; }) };
    var RODS = { iso: [4, 5, 6, 8, 10, 12, 14, 16, 18, 20, 22, 25, 28, 32, 36, 40, 45, 50, 56, 63, 70, 80, 90, 100, 110, 125, 140, 160, 180, 200, 220, 250, 280, 320, 360].map(function (x) { return x * MM; }),
        inch: [0.625, 1, 1.375, 1.75, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5].map(function (x) { return x * IN; }) };
    var PNEU = [[8, 4], [10, 4], [12, 6], [16, 6], [20, 8], [25, 10], [32, 12], [40, 16], [50, 20], [63, 20], [80, 25], [100, 25], [125, 32], [160, 40], [200, 40], [250, 50], [320, 63]].map(function (q) { return [q[0] * MM, q[1] * MM]; });
    /* ── Calculation ── */
    function circle(d) { return PI * d * d / 4; }
    function areas(D, d) { var Ap = circle(D), Ad = circle(d); return { Ap: Ap, Ad: Ad, Ar: Ap - Ad, phi: Ap / (Ap - Ad) }; }
    /* the first size of a list that is at least x, and above min */
    function next(list, x, min) { for (var i = 0; i < list.length; i++) { if (list[i] >= x * (1 - 1e-9) && (!min || list[i] > min)) { return list[i]; } } return null; }
    function nearest(list, x) { return list.reduce(function (a, b) { return Math.abs(b - x) < Math.abs(a - x) ? b : a; }); }

    /* ── Drawings ── the cylinder lying down, cap end on the left, cut along its axis.
       o: W, H, D, d, x (how far out the rod is, 0 to 1), press ('cap' or 'rod': the end under pressure), t (labels: D, d, s, F, p1,
       p2, q1, q2, v, m), out (which way the force or speed arrow points: 1 out, -1 in), cushion (share of the stroke, at the end the piston moves to), spring, mass */
    function draw(o) {
        var W = Math.max(300, o.W || 460), t = o.t || {}, P = new U.Pen(), H = o.H || 220;
        var x0 = t.D ? 42 : 20, cap = 14, hb = 78, yc = 104, wall = 6, tail = W < 360 ? 74 : 96;
        var L = W - x0 - tail, body = L * (W < 360 ? 0.7 : 0.62), xi = x0 + cap, xe = x0 + body - cap;        /* the inside of the barrel */
        var piston = 13, run = xe - xi - piston, x = Math.max(0, Math.min(1, o.x === undefined ? 0.6 : o.x)), xp = xi + run * x;
        var hr = Math.max(9, Math.min(hb * 0.86, hb * o.d / o.D)), y1 = yc - hb / 2, y2 = yc + hb / 2, re = x0 + body + (W - tail - x0 - body) * (0.25 + 0.75 * x);
        var capP = o.press !== 'rod';
        P.rect(xi, y1, xp - xi, hb, capP ? 'hy-press' : 'hy-ret'); P.rect(xp + piston, y1, xe - xp - piston, hb, capP ? 'hy-ret' : 'hy-press');
        /* barrel walls, cap and gland */
        P.rect(x0, y1 - wall, body, wall, 'hy-steel'); P.rect(x0, y2, body, wall, 'hy-steel');
        P.rect(x0, y1 - wall, cap, hb + 2 * wall, 'hy-steel'); P.rect(xe, y1 - wall, cap, hb + 2 * wall, 'hy-steel');
        if (o.spring) { var n = 6, sp = [], xs = xp + piston, dx = (xe - xs) / n; for (var i = 0; i <= n; i++) { sp.push([xs + i * dx, i % 2 ? y1 + 6 : y2 - 6]); } P.pline(sp, 'pn-spring'); }
        P.rect(xp + piston, yc - hr / 2, re - xp - piston, hr, 'hy-rod'); P.rect(xp, y1 + 1, piston, hb - 2, 'hy-piston');
        if (o.cushion && !capP) {                                                   /* retracting: the cushion is at the cap end */
            var cl = Math.max(10, Math.min(run * 0.3, run * o.cushion)); P.rect(xp - cl, yc - hr / 2 - 5, cl, hr + 10, 'hy-piston'); P.rect(xi, y1, cl, hb, 'hy-cush');
            if (t.sc) { P.ext(xi, y2 + wall, xi, y2 + 27); P.ext(xi + cl, y2 + wall, xi + cl, y2 + 27); P.dimH(xi, xi + cl, y2 + 22, ''); P.text(xi + cl + 5, y2 + 26, t.sc, 'wd-dtxt'); }
        } else if (o.cushion) { var cw = Math.max(10, Math.min(run * 0.3, run * o.cushion)); P.rect(xp + piston, yc - hr / 2 - 5, cw, hr + 10, 'hy-piston'); P.rect(xe - cw, y1, cw, hb, 'hy-cush'); if (t.sc) { P.ext(xe - cw, y2 + wall, xe - cw, y2 + 27); P.ext(xe, y2 + wall, xe, y2 + 27); P.dimH(xe - cw, xe, y2 + 22, ''); P.text(xe + 5, y2 + 26, t.sc, 'wd-dtxt'); } }
        /* ports, with the flow in and out */
        var pa = xi + 11, pb = xe - 11;
        [[pa, t.q1, t.p1, capP], [pb, t.q2, t.p2, !capP]].forEach(function (q, i) {
            P.rect(q[0] - 6, y1 - wall - 12, 12, 13, 'hy-port'); P.rect(q[0] - 3, y1 - wall - 12, 6, 18, q[3] ? 'hy-portp' : 'hy-portr');
            if (q[3]) { P.arrow(q[0], y1 - wall - 34, q[0], y1 - wall - 14, 'hy-flowp', 'hy-flowph', 7); } else if (!o.spring || i === 0) { P.arrow(q[0], y1 - wall - 14, q[0], y1 - wall - 34, 'hy-flowr', 'hy-flowrh', 7); }
            /* beside the arrow, to its right */
            P.text(q[0] + 10, 27, q[1], 'wd-dtxt'); P.text(q[0] + 10, q[1] ? 42 : 36, q[2], 'wd-dtxt');
        });
        if (o.mass) { var mh = Math.max(hr + 18, 40); P.rect(re, yc - mh / 2, 26, mh, 'hy-mass'); re += 26; P.text(re - 13, yc + mh / 2 + 15, t.m, 'wd-dtxt', 'middle'); }
        /* the force or speed at the rod end */
        var a0 = re + (t.d && !o.mass ? 24 : 8), a1 = Math.min(W - 6, a0 + 38);
        if (t.F) { if (o.out === -1) { P.arrow(a1, yc, a0, yc); } else { P.arrow(a0, yc, a1, yc); } P.text(Math.min(W - 4, a1 + 2), yc - (o.mass ? 30 : hr / 2 + 24), t.F, 'fl-ltxt', 'end'); }
        /* sizes: the bore on the left, the rod at its end, the stroke under the barrel */
        if (t.D) { P.ext(x0 - 2, y1, x0 - 22, y1); P.ext(x0 - 2, y2, x0 - 22, y2); P.dimV(x0 - 18, y1, y2, t.D); }
        if (t.d) { var xd = re + 12; if (!o.mass) { P.ext(re + 1, yc - hr / 2, xd + 4, yc - hr / 2); P.ext(re + 1, yc + hr / 2, xd + 4, yc + hr / 2); P.line(xd, yc - hr / 2, xd, yc + hr / 2, 'wd-dim'); P.head(xd, yc - hr / 2, -PI / 2, 'bs-dimhead', 5); P.head(xd, yc + hr / 2, PI / 2, 'bs-dimhead', 5); P.text(Math.min(W - 4, xd + 40), yc + hr / 2 + 16, t.d, 'wd-dtxt', 'end'); } }
        if (t.s) { var ys = y2 + (t.sc ? 46 : 26); P.ext(xi, y2 + wall, xi, ys + 4); P.ext(xe - piston, y2 + wall, xe - piston, ys + 4); P.dimH(xi, xe - piston, ys, t.s, true); }
        return U.svg(W, H, P, o.label || 'The cylinder cut along its axis');
    }
    window.CYL = { BORES: BORES, RODS: RODS, PNEU: PNEU, circle: circle, areas: areas, next: next, nearest: nearest, draw: draw };
})();
