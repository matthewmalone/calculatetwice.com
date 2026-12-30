/* hyd-line.js – the pipes and hoses of a hydraulic system: the bore for an oil speed, the pressure lost to friction and fittings, and the wall of the tube for the
   pressure. SI units: m, Pa, m³/s, m²/s, kg/m³. Shared code: fluid-power-ui.js. */
(function () {
    'use strict';
    var PI = Math.PI, U = window.HUI, MM = 0.001, IN = 0.0254, CRIT = 2300;
    /* ── Data ── outside diameter and usual walls: precision steel tube in mm, with the diameters of ISO 4397, and tube in inches. Nominal bores of hoses of ISO 4397 (mm) */
    var TUBE = [[6, [1, 1.5]], [8, [1, 1.5, 2]], [10, [1, 1.5, 2]], [12, [1.5, 2, 2.5]], [15, [1.5, 2, 2.5]], [16, [2, 2.5, 3]], [18, [1.5, 2, 3]], [20, [2, 2.5, 3, 3.5]], [22, [1.5, 2, 2.5, 3]], [25, [2, 2.5, 3, 4]], [28, [2, 2.5, 3]], [30, [2.5, 3, 4, 5]], [35, [2, 3, 4, 5]], [38, [2.5, 3, 4, 5, 6]], [42, [2, 3, 4]], [50, [3, 5, 6, 8]]];
    var INCH = [[0.25, [0.035, 0.049, 0.065]], [0.375, [0.035, 0.049, 0.065, 0.083]], [0.5, [0.035, 0.049, 0.065, 0.083]], [0.625, [0.049, 0.065, 0.083, 0.095]], [0.75, [0.049, 0.065, 0.083, 0.095, 0.12]], [1, [0.065, 0.083, 0.095, 0.12, 0.134]], [1.25, [0.083, 0.095, 0.12, 0.134, 0.156]], [1.5, [0.083, 0.095, 0.12, 0.134, 0.156, 0.188]], [2, [0.095, 0.12, 0.134, 0.156, 0.188]]];
    var HOSE = [5, 6.3, 8, 10, 12.5, 16, 19, 25, 31.5, 38, 51, 63, 76];
    /* oil by ISO viscosity grade: viscosity at 40 °C and a typical one at 100 °C (mm²/s) */
    var OIL = [[15, 3.4], [22, 4.3], [32, 5.4], [46, 6.8], [68, 8.7], [100, 11.4]];
    /* the usual highest speeds (m/s): [pressure up to (Pa), speed] for pressure lines, and one value for suction and return lines */
    var FAST = [[25e5, 3], [50e5, 4], [100e5, 4.5], [150e5, 5], [210e5, 5.5], [Infinity, 6]];
    function speed(line, p) { return line === 'suction' ? 1 : line === 'return' ? 3 : FAST.filter(function (q) { return p <= q[0] * (1 + 1e-9); })[0][1]; }
    /* the viscosity (m²/s) at T (°C) between the two, by the line of ASTM D341 */
    function viscosity(i, T) { var L = Math.log10 || function (x) { return Math.log(x) / Math.LN10; }, w = function (v) { return L(L(v + 0.7)); }, l = function (t) { return L(t + 273.15); }, q = OIL[i], B = (w(q[0]) - w(q[1])) / (l(100) - l(40)); return (Math.pow(10, Math.pow(10, w(q[0]) + B * (l(40) - l(T)))) - 0.7) * 1e-6; }
    /* the friction factor: laminar below the critical Reynolds number, Colebrook and White above it */
    function friction(Re, kr) {
        if (Re < CRIT) { return 64 / Re; } var x = 5, i, y; for (i = 0; i < 60; i++) { y = -2 * Math.log(2.51 * x / Re + kr / 3.7) / Math.LN10; if (Math.abs(y - x) < 1e-13 * y) { break; } x = y; } return 1 / (x * x);
    }
    function flow(d, o, Q) { var A = PI * d * d / 4, v = (Q === undefined ? o.Q : Q) / A, Re = v * d / o.nu, f = Re > 0 ? friction(Re, o.k / d) : 0, dyn = o.rho * v * v / 2, pf = Re > 0 ? f * o.L / d * dyn : 0, pz = o.z * dyn; return { A: A, v: v, Re: Re, f: f, lam: Re < CRIT, pf: pf, pz: pz, dp: pf + pz, P: (pf + pz) * (Q === undefined ? o.Q : Q) }; }
    /* the von Mises stress at the bore of a closed tube, Lamé */
    function stress(p, d, Do) { var k = Do * Do / (d * d); return Math.sqrt(3) * p * k / (k - 1); }
    /* o: kind (tube, inch, hose), Q, vmax, nu, rho, L, z (loss coefficients of the fittings), k (roughness), p, S, Rt (yield strength of the tube), d and t (an entered bore and wall, or null for the automatic size),
       av (the pressure left to drive the flow: at the start less at the end less the weight of the oil over the rise. Without it the flow is taken as given) */
    function calc(o) {
        var av = o.av === undefined || o.av === null ? Infinity : o.av, r = { rows: [] }, tube = o.kind !== 'hose', list = o.kind === 'inch' ? INCH : TUBE, un = o.kind === 'inch' ? IN : MM;
        if (!(av > 0)) { return { err: 'The pressure at the start does not cover the pressure needed at the end and the weight of the oil over the rise, so nothing flows.', badge: 'No pressure for the flow' }; }
        function line(d, Do) { var q = flow(d, o); q.d = d; q.Do = Do; q.t = tube ? (Do - d) / 2 : null; q.sig = tube ? stress(o.p, d, Do) : null; q.sf = tube ? o.Rt / q.sig : null; q.okv = q.v <= o.vmax * (1 + 1e-9); q.okp = !tube || q.sf >= o.S * (1 - 1e-9); q.oka = q.dp <= av * (1 + 1e-9); q.ok = q.okv && q.okp && q.oka; return q; }
        r.line = line;
        if (tube) { list.forEach(function (x) { var w = x[1].map(function (t) { return line((x[0] - 2 * t) * un, x[0] * un); }), g = w.filter(function (q) { return q.okp; })[0] || w[w.length - 1]; r.rows.push(g); }); }
        else { HOSE.forEach(function (x) { r.rows.push(line(x * MM, null)); }); }
        r.next = r.rows.filter(function (q) { return q.ok; })[0] || null;
        r.dmin = Math.sqrt(4 * o.Q / (PI * o.vmax));
        if (o.d !== null) { r.now = line(o.d, tube ? o.d + 2 * o.t : null); } else { r.now = r.next; }
        if (!r.now) { return { err: 'No size in the list keeps the speed' + (tube ? ', the stress' : '') + (isFinite(av) ? ' and the pressure lost' : '') + ' within the limits. Divide the flow between lines, or enter a bore' + (tube ? ' and a wall' : '') + '.', badge: 'Beyond the list' }; }
        r.at = function (Q) { return flow(r.now.d, o, Q); };
        /* the largest flow that the pressure drives through this line */
        r.av = av; r.Qm = isFinite(av) ? 0 : null; if (isFinite(av) && av > 0) { var lo = 0, hi = o.Q, i; for (i = 0; i < 60 && r.at(hi).dp < av; i++) { lo = hi; hi *= 2; } for (i = 0; i < 100; i++) { var m = (lo + hi) / 2; if (r.at(m).dp <= av) { lo = m; } else { hi = m; } } r.Qm = lo; }
        r.tmin = null;
        if (tube) { var al = o.Rt / o.S; r.tmin = al > Math.sqrt(3) * o.p ? r.now.d / 2 * (1 / Math.sqrt(1 - Math.sqrt(3) * o.p / al) - 1) : null; }
        return r;
    }
    /* ── Drawing ── the pipe cut along its axis with the speeds across it. o: W, d, Do (or null), lam, t (labels: v, d, Do) */
    function draw(o) {
        var W = Math.max(300, o.W || 460), P = new U.Pen(), hose = o.Do === null, k = hose ? 1.45 : o.Do / o.d, R = 46, Rw = Math.min(R * k, 78), x0 = 84, x1 = W - 40, yc = 22 + Rw, i, u, n = 7, xa = x0 + (x1 - x0) * 0.24, Lm = Math.min(150, (x1 - xa) * 0.55), pts = [];
        P.rect(x0, yc - R, x1 - x0, 2 * R, 'hy-oilc'); P.rect(x0, yc - Rw, x1 - x0, Rw - R, hose ? 'hy-piston' : 'hy-steel'); P.rect(x0, yc + R, x1 - x0, Rw - R, hose ? 'hy-piston' : 'hy-steel');
        function prof(y) { return o.lam ? 1 - y * y : Math.pow(Math.max(0, 1 - Math.abs(y)), 1 / 7) * 0.62; }
        for (i = 0; i <= 40; i++) { u = -1 + i / 20; pts.push([xa + Lm * prof(u), yc + u * R]); } P.line(xa, yc - R, xa, yc + R, 'wd-dim'); P.pline(pts, 'hy-c1');
        for (i = 1; i < n + 1; i++) { u = -1 + 2 * i / (n + 1); if (Math.abs(u) > 0.02 || true) { P.arrow(xa, yc + u * R, xa + Lm * prof(u) - 1, yc + u * R, 'hy-flowp', 'hy-flowph', 6); } }
        P.text(xa + Lm + 12, yc - 6, o.t.v, 'fl-ltxt'); P.line(x0 - 8, yc, xa - 4, yc, 'wd-axis');
        P.ext(x0 - 3, yc - R, x0 - 24, yc - R); P.ext(x0 - 3, yc + R, x0 - 24, yc + R); P.dimV(x0 - 20, yc - R, yc + R, o.t.d);
        if (!hose) { P.ext(x0 - 3, yc - Rw, x0 - 48, yc - Rw); P.ext(x0 - 3, yc + Rw, x0 - 48, yc + Rw); P.dimV(x0 - 44, yc - Rw, yc + Rw, o.t.Do); }
        return U.svg(W, yc + Rw + 12, P, 'The line cut along its axis, with the speed of the oil across it');
    }
    window.HYDLINE = { speed: speed, TUBE: TUBE, INCH: INCH, HOSE: HOSE, OIL: OIL, CRIT: CRIT, viscosity: viscosity, friction: friction, stress: stress, calc: calc, draw: draw };
})();
