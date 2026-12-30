/* hyd-freq.js – the stiffness of the oil in a hydraulic cylinder with its valve closed, the natural frequency of the load on it, and the values that follow for a
   servo axis. SI units: m, Pa, N, kg, s. Shared code: fluid-power-ui.js, hyd-barrel.js, fluid-power-cylinder.js. */
(function () {
    'use strict';
    var PI = Math.PI, U = window.HUI, HB = window.HYDBAR, P0 = 101325, KAPPA = 1.4;
    /* the bulk modulus (Pa) of oil with free air: a (share of the volume at atmospheric pressure), p (gauge pressure). The air is compressed without exchange of heat */
    function bulk(K, a, p) { var P = p + P0, va = a * Math.pow(P0 / P, 1 / KAPPA), vo = (1 - a) * (1 - p / K); return (va + vo) / (va / (KAPPA * P) + (1 - a) / K); }
    /* o: D, d, type (single, through, plunger), s, Do (barrel) and Eb, K (oil), air, p (mean pressure), m, E (rod), L0 (rod between the piston and the load. The piston and the load move together, so this length and its stiffness stay the same over the stroke. It is at least the stroke), km (stiffness of the mounting and the load, or null),
       la, da and lb, db (length and bore of the lines at the cap and the rod side), rho, z (damping ratio), F (a load for the deflection) */
    function calc(o) {
        var Ab = PI / 4 * o.D * o.D, Ar = PI / 4 * o.d * o.d, r = {}, plunger = o.type === 'plunger';
        if (!plunger && !(o.d < o.D)) { return { err: 'The rod is as thick as the bore. Enter a rod smaller than the bore.' }; }
        if (!(o.L0 >= o.s * (1 - 1e-9))) { return { err: 'The rod between the piston and the load must be at least as long as the stroke, or the load would meet the cylinder. Enter its whole length, from the piston to the load.' }; }
        r.A1 = plunger ? Ar : o.type === 'through' ? Ab - Ar : Ab; r.A2 = plunger ? 0 : Ab - Ar; r.K = bulk(o.K, o.air, o.p);
        /* the wall gives way as well: the growth of the bore, over the section of each chamber */
        var g = o.Do ? HB.growth(1, o.D, o.Do, o.Eb, true) / o.D : 0; r.K1 = 1 / (1 / r.K + 2 * g * Ab / r.A1); r.K2 = r.A2 ? 1 / (1 / r.K + 2 * g * Ab / r.A2) : 0;
        var a1 = PI / 4 * o.da * o.da, a2 = PI / 4 * o.db * o.db; r.V01 = a1 * o.la; r.V02 = r.A2 ? a2 * o.lb : 0;
        if (!(r.V01 > 0)) { return { err: 'Enter a length of the line, or the length that holds the oil between the valve and the cylinder.' }; }
        /* the oil in a line closed at the valve moves in proportion to the distance from it, so a third of it counts. Only the oil that the line itself compresses flows into it: its share of the whole compression */
        function moved(A, a, L, V, Vl, Kc) { var u = Vl / r.K / (Vl / r.K + V / Kc); return o.rho * L * A * A / a / 3 * u * u; }
        r.at = function (x) {
            var q = { x: x }; q.V1 = r.A1 * x + r.V01; q.V2 = r.A2 ? r.A2 * (o.s - x) + r.V02 : 0; q.k1 = r.A1 * r.A1 / (r.A1 * x / r.K1 + r.V01 / r.K); q.k2 = r.A2 ? r.A2 * r.A2 / (r.A2 * (o.s - x) / r.K2 + r.V02 / r.K) : 0; q.kh = q.k1 + q.k2;
            q.kr = o.E * Ar / o.L0; q.k = 1 / (1 / q.kh + 1 / q.kr + (o.km ? 1 / o.km : 0)); q.mo = moved(r.A1, a1, o.la, r.A1 * x, r.V01, r.K1) + (r.A2 ? moved(r.A2, a2, o.lb, r.A2 * (o.s - x), r.V02, r.K2) : 0); q.m = o.m + q.mo; q.w = Math.sqrt(q.k / q.m); q.f = q.w / (2 * PI); return q;
        };
        /* the least of a value over the stroke: the best of a row of places, then a search around it. The oil in the lines adds mass that changes with the position, so the
           frequency and the stiffness are not lowest at the same place */
        function least(key) {
            var i, n = 200, b = 0, lo, hi, m1, m2, gr = (Math.sqrt(5) - 1) / 2; for (i = 1; i <= n; i++) { if (r.at(o.s * i / n)[key] < r.at(o.s * b / n)[key]) { b = i; } }
            lo = o.s * Math.max(0, b - 1) / n; hi = o.s * Math.min(n, b + 1) / n; for (i = 0; i < 60; i++) { m1 = hi - gr * (hi - lo); m2 = lo + gr * (hi - lo); if (r.at(m1)[key] < r.at(m2)[key]) { hi = m2; } else { lo = m1; } }
            return [0, o.s * b / n, o.s, (lo + hi) / 2].map(r.at).sort(function (p, q) { return p[key] - q[key]; })[0];
        }
        r.min = least('w'); r.soft = least('k');
        r.T = 1 / r.min.f; r.Kv = 2 * o.z * r.min.w; r.def = o.F / r.soft.k; r.wd = r.min.w * Math.sqrt(Math.max(0, 1 - o.z * o.z)); return r;
    }
    /* ── Drawing ── the cylinder with its valve closed, the oil on each side as a spring, and the mass. o: W, D, d, s, x (0 to 1), type, tube, t (labels: k1, k2, m, x, D) */
    function draw(o) {
        var W = Math.max(300, o.W || 480), P = new U.Pen(), C = window.CYL, t = o.t, mw = 40, xl = t.D ? (o.type === 'through' ? 70 : 48) : 16, room = W - xl - mw - 14, z = C.size(o.D, o.s, o.x, room, 56, 96, 0.08), x0 = xl + (room - z.all) / 2, xh = x0 + z.len, re = xh + z.out, k = o.tube ? Math.min(o.tube.k, 1.6) : 1.2, yc = 52 + z.hb / 2 * k, through = o.type === 'through', pl = o.type === 'plunger';
        var tl = through ? 22 : 0, b = C.body(P, { x0: x0, xh: xh, yc: yc, hb: z.hb, q: o.d / o.D, k: k, x: o.x, re: re, plain: pl, tail: tl, fc: 'p', fr: 'r', small: true }), mh = Math.max(2 * b.r + 20, 54), i;
        function spring(xa, xb, y, h) { var n = Math.max(3, Math.min(9, Math.round((xb - xa) / 8))), a = [[xa, y]], j; if (xb - xa < 10) { return; } for (j = 0; j < n; j++) { a.push([xa + (j + 0.5) * (xb - xa) / n, y + (j % 2 ? h : -h)]); } a.push([xb, y]); P.pline(a, 'pn-spring'); }
        var ya = (b.R + b.r) / 2, h = Math.min(9, Math.max(3, (b.R - b.r) / 2 - 3)); if (through) { spring(b.xi, b.xp, yc - ya, h); spring(b.xi, b.xp, yc + ya, h); } else { spring(b.xi, b.xp, yc, Math.min(12, b.R * 0.4)); } if (!pl) { spring(b.xp + b.pw, b.xe, yc - ya, h); spring(b.xp + b.pw, b.xe, yc + ya, h); }
        P.rect(re, yc - mh / 2, mw, mh, 'hy-mass', 2); P.text(re + mw / 2, yc + mh / 2 + 16, t.m, 'wd-dtxt', 'middle'); P.arrow(re + mw / 2 - 2, yc - mh / 2 - 12, re + mw / 2 - 19, yc - mh / 2 - 12, 'hy-flowp', 'hy-flowph', 6); P.arrow(re + mw / 2 + 2, yc - mh / 2 - 12, re + mw / 2 + 19, yc - mh / 2 - 12, 'hy-flowp', 'hy-flowph', 6);
        /* the stiffness of each side above it. Both go on two lines when they would meet */
        var c1 = (b.xi + b.xp) / 2, c2 = (b.xp + b.pw + b.xe) / 2, wide = (String(t.k1).length + String(t.k2).length) * 3.3 + 14 > c2 - c1, yt = yc - b.out - 10; P.text(Math.max(c1, 4 + String(t.k1).length * 3.3), yt - (wide && !pl ? 15 : 0), t.k1, 'wd-dtxt', 'middle'); if (!pl) { P.text(c2, yt, t.k2, 'wd-dtxt', 'middle'); }
        if (t.D) { P.ext(x0 - tl - 3, yc - b.R, x0 - tl - 26, yc - b.R); P.ext(x0 - tl - 3, yc + b.R, x0 - tl - 26, yc + b.R); P.dimV(x0 - tl - 22, yc - b.R, yc + b.R, t.D); }
        var y1 = yc + b.out + 18; P.ext(b.xi, yc + b.out + 3, b.xi, y1 + 4); P.ext(b.xp, yc + b.out + 3, b.xp, y1 + 4); P.dimH(b.xi, b.xp, y1, b.xp - b.xi > 60 ? t.x : '', true); if (b.xp - b.xi <= 60) { P.text(Math.max((b.xi + b.xp) / 2, x0), y1 + 16, t.x, 'wd-dtxt', 'middle'); }
        return U.svg(W, Math.max(y1 + 24, yc + mh / 2 + 24), P, 'The cylinder with its valve closed, the oil on each side as a spring, and the moving mass');
    }
    window.HYDFREQ = { bulk: bulk, calc: calc, draw: draw };
})();
