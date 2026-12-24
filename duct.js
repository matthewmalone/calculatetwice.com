/* duct.js – air flow in round, rectangular and flat oval ducts: the size of the section, friction by Darcy and Colebrook, fittings, and the size
   for a velocity or a friction rate, with the drawing of the section. SI units: m, m³/s, Pa, kg/m³. Shared code: section-draw.js. */
(function () {
    'use strict';
    var PI = Math.PI, D = window.SECDRAW;
    /* air at a temperature (°C) and pressure (Pa): density and viscosity (Sutherland) */
    function air(t, p) { var T = t + 273.15; return { rho: p / (287.05 * T), p: p, c: Math.sqrt(1.4 * 287.05 * T), mu: 1.458e-6 * Math.pow(T, 1.5) / (T + 110.4) }; }
    function pAlt(z) { return 101325 * Math.pow(1 - 2.25577e-5 * z, 5.2559); }
    /* f Re of laminar flow on the hydraulic diameter: 64 in a circle, in a rectangle from 56.9 for a square to 96 for a wide slit (Shah and London). There is no value for a flat oval, which takes that of the circle */
    function lam(k, a, b) { if (k !== 'b') { return 64; } var x = Math.min(a, b) / Math.max(a, b); return 96 * (1 + x * (-1.3553 + x * (1.9467 + x * (-1.7012 + x * (0.9564 - 0.2537 * x))))); }
    /* shape r (round, a the diameter), b (rectangle a × b), o (flat oval, a major, b minor): area, perimeter, hydraulic and equivalent round diameter */
    function geo(k, a, b) {
        var g = k === 'r' ? { A: PI * a * a / 4, P: PI * a } : k === 'b' ? { A: a * b, P: 2 * (a + b) } : { A: PI * b * b / 4 + b * (a - b), P: PI * b + 2 * (a - b) };
        g.Dh = 4 * g.A / g.P; g.De = k === 'r' ? a : k === 'b' ? 1.3 * Math.pow(a * b, 0.625) / Math.pow(a + b, 0.25) : 1.55 * Math.pow(g.A, 0.625) / Math.pow(g.P, 0.25); g.a = a; g.b = b; g.k = k; g.fRe = lam(k, a, b); return g;
    }
    /* the friction factor: laminar below Re 2300, Colebrook above */
    function fric(Re, rr, lm) { var x, i, y; if (Re < 2300) { return (lm || 64) / Re; } x = -1.8 * Math.log10(Math.pow(rr / 3.7, 1.11) + 6.9 / Re); for (i = 0; i < 30; i++) { y = -2 * Math.log10(rr / 3.7 + 2.51 * x / Re); if (Math.abs(y - x) < 1e-13) { x = y; break; } x = y; } return 1 / (x * x); }
    function flow(g, Q, fl, eps) { var r = { v: Q / g.A }; r.Re = fl.rho * r.v * g.Dh / fl.mu; r.f = fric(r.Re, eps / g.Dh, g.fRe); r.M = fl.c ? r.v / fl.c : 0; r.pv = fl.rho * r.v * r.v / 2; r.R = r.f / g.Dh * r.pv; return r; }
    /* the size that gives y for the falling function f, between lo and hi */
    function size(f, y, lo, hi) { var i, m; if (f(lo) < y) { return lo; } if (f(hi) > y) { return NaN; } for (i = 0; i < 90; i++) { m = Math.sqrt(lo * hi); if (f(m) > y) { lo = m; } else { hi = m; } } return hi; }
    /* the free dimension for a velocity or friction rate. k shape, b the fixed side (rectangle height, oval minor axis) or null with the aspect ratio ar */
    function find(o) {
        function gg(x) { return o.k === 'r' ? geo('r', x) : o.b ? geo(o.k, x, o.b) : geo(o.k, x * o.ar, x); }
        function val(x) { var r = flow(gg(x), o.Q, o.air, o.eps); return o.by === 'vel' ? r.v : r.R; }
        var x = size(val, o.y, o.k === 'o' && o.b ? o.b : 0.005, 100); return isFinite(x) ? gg(x) : null;
    }
    var STD = { r: { si: [63, 80, 100, 125, 150, 160, 200, 250, 300, 315, 355, 400, 450, 500, 560, 630, 710, 800, 900, 1000, 1120, 1250, 1400, 1600, 1800, 2000], imp: [3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32, 34, 36, 40, 44, 48, 54, 60, 66, 72, 80].map(function (x) { return x * 25.4; }) },
        b: { si: [100, 150, 200, 250, 300, 400, 500, 600, 800, 1000, 1200, 1400, 1600, 1800, 2000, 2200, 2400], imp: [4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32, 36, 40, 44, 48, 54, 60, 66, 72, 84, 96].map(function (x) { return x * 25.4; }) } };
    /* the next standard size up, mm. Beyond the list steps of 50 mm or 2 in */
    function next(k, x, u) { var L = STD[k === 'r' ? 'r' : 'b'][u], h = L.filter(function (s) { return s >= x - 1e-6; })[0], st = u === 'imp' ? 50.8 : 50; return h || Math.ceil(x / st - 1e-9) * st; }
    /* loss coefficients for the velocity pressure in the duct. The elbow of five pieces has its value by the diameter, mm */
    var E5 = [[75, 0.51], [150, 0.28], [230, 0.21], [300, 0.18], [380, 0.16], [450, 0.15], [530, 0.14], [600, 0.13], [690, 0.12]];
    function five(d) { var i; if (d <= E5[0][0]) { return E5[0][1]; } for (i = 1; i < E5.length; i++) { if (d <= E5[i][0]) { return E5[i - 1][1] + (E5[i][1] - E5[i - 1][1]) * (d - E5[i - 1][0]) / (E5[i][0] - E5[i - 1][0]); } } return E5[E5.length - 1][1]; }
    var FIT = [['own', 'User-defined coefficient', 0], ['e15', 'Round elbow 90°, radius 1.5 D, five pieces', 0.24], ['e3', 'Round elbow 90°, radius 1.5 D, three pieces', 0.34], ['es', 'Round elbow 90°, radius 1.5 D, pressed', 0.15], ['es1', 'Round elbow 90°, radius 1 D, pressed', 0.22], ['e45', 'Round elbow 45°, radius 1.5 D, pressed', 0.09], ['em', 'Mitred elbow 90° without vanes', 1.2], ['m45', 'Mitred elbow 45°', 0.34], ['ev', 'Mitred elbow 90° with turning vanes', 0.33], ['er', 'Rectangular elbow 90°, radius 1.5 W', 0.17], ['er1', 'Rectangular elbow 90°, radius 1 W', 0.21], ['ts', 'Tee, straight through, velocity halved after it', 0.1], ['tb', 'Tee 90°, into the branch at equal velocity', 1], ['yb', 'Branch at 45°, at 0.8 of the main velocity', 0.45], ['da', 'Butterfly damper, open', 0.19], ['fd', 'Fire damper, open, blades out of the air stream', 0.2], ['en', 'Plain opening in a wall into the duct', 0.5], ['eb', 'Bell mouth into the duct, radius 0.2 D or more', 0.03], ['ex', 'Free outlet', 1]];

    /* the section with its sizes. V: k, a, b (m), W, lab {a, b, v} */
    function section(V) {
        var P = new D.Pen(), M = 150, s = V.k === 'r' ? M : Math.max(V.a, V.b), a = V.k === 'r' ? M : V.a / s * 210, b = V.k === 'r' ? M : V.b / s * 210, i, q, t = 3.5;
        if (V.k === 'r') { P.circle(0, 0, M / 2 + t, 'sd-hub'); P.circle(0, 0, M / 2, 'or-hole'); P.circle(0, 0, M / 2, 'du-air'); }
        else if (V.k === 'b') { P.box(-a / 2 - t, -b / 2 - t, a / 2 + t, b / 2 + t, 'sd-hub'); P.box(-a / 2, -b / 2, a / 2, b / 2, 'or-hole'); P.box(-a / 2, -b / 2, a / 2, b / 2, 'du-air'); }
        else { [[t, 'sd-hub'], [0, 'or-hole'], [0, 'du-air']].forEach(function (z) { var r = b / 2 + z[0], c = (a - b) / 2; q = []; for (i = 0; i <= 24; i++) { var u = -PI / 2 + PI * i / 24; q.push([c + r * Math.cos(u), r * Math.sin(u)]); } for (i = 0; i <= 24; i++) { u = PI / 2 + PI * i / 24; q.push([-c + r * Math.cos(u), r * Math.sin(u)]); } P.poly(q, z[1]); }); }
        P.line(-a / 2 - 12, 0, a / 2 + 12, 0, 'wd-axis'); P.line(0, -b / 2 - 12, 0, b / 2 + 12, 'wd-axis');
        P.dimH(-a / 2, a / 2, V.k === 'b' ? [b / 2, b / 2] : [0, 0], b / 2 + 34, V.lab.a); if (V.k !== 'r') { P.dimV(a / 2 + 30, -b / 2, b / 2, V.k === 'b' ? [a / 2, a / 2] : [(a - b) / 2, (a - b) / 2], V.lab.b); }
        return P.svg('The duct section', V.W);
    }
    window.DUCT = { five: five, air: air, pAlt: pAlt, geo: geo, fric: fric, flow: flow, find: find, next: next, STD: STD, FIT: FIT, section: section };
})();
