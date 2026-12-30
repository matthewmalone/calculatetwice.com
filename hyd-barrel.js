/* hyd-barrel.js – the barrel of a hydraulic cylinder: stresses by Lamé, the test and burst pressures, the growth of the bore and the gap at the piston seal.
   SI units: m, Pa. Shared code: fluid-power-ui.js. */
(function () {
    'use strict';
    var PI = Math.PI, U = window.HUI, NU = 0.3;
    /* the stresses at the radius r (m) of a tube of bore D and outside diameter Do under the inside pressure p. closed: the wall carries the thrust on the ends */
    function lame(p, D, Do, closed, r) {
        var b = D * D / 4, a = Do * Do / 4, q = r === undefined ? b : r * r, c = p * b / (a - b), h = c * (1 + a / q), s = c * (1 - a / q), z = closed ? c : 0;
        return { h: h, r: s, z: z, vm: Math.sqrt(((h - s) * (h - s) + (s - z) * (s - z) + (z - h) * (z - h)) / 2) };
    }
    /* the growth of the bore on its diameter, by Hooke's law */
    function growth(p, D, Do, E, closed) { var s = lame(p, D, Do, closed); return D / E * (s.h - NU * (s.r + s.z)); }
    /* the pressure at which the whole wall yields, and the burst pressure after Faupel */
    function collapse(D, Do, Re) { return 2 / Math.sqrt(3) * Re * Math.log(Do / D); }
    function burst(D, Do, Re, Rm) { return collapse(D, Do, Re) * (2 - Re / Rm); }
    /* o: D, t (wall), tol (share by which the wall can be thinner), p, pt (test pressure), closed, mat (function of Do: { Re, Rm, E } or null), S (safety factor on yield), Sb (burst over working pressure),
       g0 (radial gap at the seal without pressure), gmax (allowable gap, or null for no check), list (usual outside diameters for the bore, m) */
    function calc(o) {
        var r = {}, TEST = 1.05;
        function at(t) {
            var Do = o.D + 2 * t, tm = t * (1 - o.tol), Dm = o.D + 2 * tm, m = o.mat(Do), q = { t: t, Do: Do, tm: tm, Dm: Dm, m: m }; if (!m || !(t > 0)) { return null; }
            q.s = lame(o.p, o.D, Dm, o.closed); q.sf = m.Re / q.s.vm; q.st = lame(o.pt, o.D, Dm, o.closed); q.sft = m.Re / q.st.vm;
            q.py = collapse(o.D, Dm, m.Re); q.pb = burst(o.D, Dm, m.Re, m.Rm); q.fb = q.pb / o.p; q.grow = growth(o.p, o.D, Dm, m.E, o.closed); q.g = o.g0 + q.grow / 2;
            q.ok = [q.sf >= o.S * (1 - 1e-9), q.sft >= TEST * (1 - 1e-9), q.fb >= o.Sb * (1 - 1e-9), o.gmax === null || q.g <= o.gmax * (1 + 1e-9)]; q.all = q.ok.every(Boolean); return q;
        }
        r = at(o.t); if (!r) { return { err: 'This tube material has no listed strength at this outside diameter. Choose another material or enter user-defined values.', badge: 'No strength listed' }; }
        r.TEST = TEST;
        /* the thinnest wall for one check, or for all of them (k undefined). null when no wall up to twice the bore is enough */
        r.need = function (k) {
            function ok(t) { var q = at(t); return !!q && (k === undefined ? q.all : q.ok[k]); }
            var hi = 2 * o.D, lo = o.D * 1e-4, i, x, q = at(hi); while (!q && hi > lo) { hi *= 0.8; q = at(hi); }
            if (!ok(hi)) { return null; } if (ok(lo)) { return lo; }
            for (i = 0; i < 60; i++) { x = (lo + hi) / 2; if (ok(x)) { hi = x; } else { lo = x; } } return hi;
        };
        r.tmin = r.need();
        /* the next tube: a usual size, or a wall rounded up */
        r.next = null;
        if (r.tmin !== null) { var L = (o.list || []).filter(function (x) { return at((x - o.D) / 2) && at((x - o.D) / 2).all; }), st = o.step || 0.0005; r.next = L.length ? (L[0] - o.D) / 2 : Math.ceil(r.tmin / st - 1e-9) * st; r.usual = L.length > 0; if (!at(r.next) || !at(r.next).all) { r.next = null; } }
        /* the highest working pressure for the wall: the yield, burst and gap limits, with the test pressure in proportion */
        var kt = o.pt / o.p, un = lame(1, o.D, r.Dm, o.closed).vm; r.pmax = Math.min(r.m.Re / o.S / un, r.m.Re / TEST / un / kt, r.pb / o.Sb, o.gmax === null ? Infinity : Math.max(0, (o.gmax - o.g0) * 2 / growth(1, o.D, r.Dm, r.m.E, o.closed)));
        r.kg = PI / 4 * (r.Do * r.Do - o.D * o.D) * 7850;
        return r;
    }
    /* ── Drawing ── the barrel cut across, with the pressure on the bore, and its sizes. o: W, D, Do, t (labels: D, Do, t, p) */
    function draw(o) {
        var W = Math.max(280, o.W || 460), P = new U.Pen(), t = o.t, R = Math.min(96, (W - 150) / 2), k = Math.max(o.D / o.Do, 0.3), r = Math.min(R * k, R - 3), cx = 66 + R + (W - 132 - 2 * R) / 2, cy = 16 + R, i, a, n = 12;
        P.circle(cx, cy, R, 'hy-steel'); P.circle(cx, cy, r, 'bb-bore');
        for (i = 0; i < n; i++) { a = (i + 0.5) * 2 * PI / n; P.arrow(cx + (r - 26) * Math.cos(a), cy + (r - 26) * Math.sin(a), cx + (r - 2) * Math.cos(a), cy + (r - 2) * Math.sin(a), 'hy-flowp', 'hy-flowph', 7); }
        P.line(cx - R - 8, cy, cx + R + 8, cy, 'wd-axis'); P.line(cx, cy - R - 8, cx, cy - 26, 'wd-axis'); P.line(cx, cy - 4, cx, cy + R + 8, 'wd-axis');
        P.text(cx, cy - 8, t.p, 'wd-dtxt cd-bg', 'middle');
        /* the wall on the right, the bore and the outside diameter below, the longer one further out */
        var y1 = cy + R + 24, y2 = y1 + 28; P.ext(cx - r, cy, cx - r, y1 + 4); P.ext(cx + r, cy, cx + r, y1 + 4); P.dimH(cx - r, cx + r, y1, t.D, true);
        P.ext(cx - R, cy, cx - R, y2 + 12); P.ext(cx + R, cy, cx + R, y2 + 12); P.dimH(cx - R, cx + R, y2 + 8, t.Do, true);
        P.ext(cx + r, cy, cx + r, cy - R - 2); P.ext(cx + R, cy, cx + R, cy - R - 2);
        var yt = cy - R + 2; P.line(cx + r - 14, yt, cx + r - 4, yt, 'wd-dim'); P.head(cx + r, yt, 0, 'bs-dimhead', 5); P.line(cx + r, yt, cx + R + 10, yt, 'wd-dim'); P.head(cx + R, yt, PI, 'bs-dimhead', 5); P.text(cx + R + 14, yt + 4, t.t, 'wd-dtxt');
        return U.svg(W, y2 + 32, P, 'The barrel cut across, with the pressure on its bore');
    }
    window.HYDBAR = { NU: NU, lame: lame, growth: growth, collapse: collapse, burst: burst, calc: calc, draw: draw };
})();
