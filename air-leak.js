/* air-leak.js – air lost through a leak, choked or not, and the power, energy and money it costs.
   SI units: m, Pa absolute, K, kg/s, W, s. Shared code: fluid-power-ui.js. */
(function () {
    'use strict';
    var R = 287.05, K = 1.4, U = window.HUI, PN = 101325, TN = 293.15;
    /* ── Calculation ── */
    /* mass flow through an area S at pressure P1 to P2 */
    function mass(Cd, S, P1, P2, T) {
        var rc = Math.pow(2 / (K + 1), K / (K - 1)), r = Math.max(P2 / P1, rc);
        return Cd * S * P1 * Math.sqrt(2 * K / ((K - 1) * R * T) * (Math.pow(r, 2 / K) - Math.pow(r, (K + 1) / K)));
    }
    /* power to compress a mass flow m from pa and the intake temperature Ti to P, in stages with cooling between, at an overall efficiency */
    function comp(m, pa, Ti, P, eta, st) { return st * K / (K - 1) * m * R * Ti * (Math.pow(P / pa, (K - 1) / (K * st)) - 1) / eta; }
    /* o: d, n (number of such leaks), p (gauge), pa, T (°C), Cd, q (measured flow of free air, or null), how (spec or eta), w (W for each
       m³/s), eta, st, Ti (intake of the compressor, °C), hours (a year), price (a kWh), fix (share repaired), pr (reduced pressure, gauge) */
    function calc(o) {
        var P1 = o.p + o.pa, T = o.T + 273.15, S = Math.PI * o.d * o.d / 4, rho = PN / (R * TN), r = { S: S, rc: Math.pow(2 / (K + 1), K / (K - 1)) };
        function cost(q, P) { var W = o.how === 'spec' ? q * o.w : comp(q * rho, o.pa, o.Ti + 273.15, P, o.eta, o.st), E = W * o.hours * 3600 / 3.6e6; return { q: q, W: W, E: E, c: E * o.price }; }
        r.pch = o.pa / r.rc - o.pa;                                                /* gauge pressure from which the hole chokes */
        r.choked = o.pa / P1 <= r.rc; r.m1 = mass(o.Cd, S, P1, o.pa, T); r.q1 = r.m1 / rho;
        r.q = o.q === null ? r.q1 * o.n : o.q; r.m = r.q * rho;
        r.deq = Math.sqrt(4 / Math.PI * r.m / mass(o.Cd, 1, P1, o.pa, T));               /* one hole that would lose as much */
        var c = cost(r.q, P1); r.W = c.W; r.E = c.E; r.c = c.c; r.vol = r.q * o.hours * 3600; r.w = r.W / r.q; r.save = r.c * o.fix; r.Es = r.E * o.fix;
        /* the same holes at a lower pressure */
        r.low = null; if (o.pr < o.p) { var P3 = o.pr + o.pa, f = mass(1, 1, P3, o.pa, T) / mass(1, 1, P1, o.pa, T); r.low = cost(r.q * f, P3); r.low.f = f; }
        r.hole = function (d) { return cost(mass(o.Cd, Math.PI * d * d / 4, P1, o.pa, T) / rho, P1); };
        r.jet = Math.sqrt(2 * K / (K - 1) * R * T * (1 - Math.pow(Math.max(o.pa / P1, r.rc), (K - 1) / K)));   /* speed in the hole */
        return r;
    }
    /* ── Drawings ── the pipe with its leak. o: W, t (labels: p, d, q, c) */
    function draw(o) {
        var W = Math.max(300, o.W || 460), H = 220, P = new U.Pen(), t = o.t, yc = 164, hb = 48, cx = W * (W < 380 ? 0.34 : 0.42), g = 5, i;
        P.rect(10, yc - hb / 2, W - 20, hb, 'hy-tankair'); P.rect(10, yc - hb / 2 - 6, cx - g - 10, 6, 'hy-steel'); P.rect(cx + g, yc - hb / 2 - 6, W - 10 - cx - g, 6, 'hy-steel'); P.rect(10, yc + hb / 2, W - 20, 6, 'hy-steel');
        P.poly([[cx - g, yc - hb / 2], [cx + g, yc - hb / 2], [cx + 30, 52], [cx - 30, 52]], 'hy-jet');
        for (i = -1; i <= 1; i++) { P.arrow(cx + i * 3, yc - hb / 2 - 12, cx + i * 17, 62, 'hy-flowp', 'hy-flowph', 7); }
        P.arrow(22, yc, 58, yc, 'hy-flowp', 'hy-flowph', 9); P.arrow(W - 60, yc, W - 24, yc, 'hy-flowp', 'hy-flowph', 9);
        P.text(cx + 40, yc + 5, t.p, 'wd-gtxt');
        P.text(cx + 40, 60, t.q, 'fl-ltxt'); P.text(cx + 40, 77, t.v, 'wd-dtxt'); P.text(cx + 40, 93, t.v2, 'wd-dtxt'); P.line(cx + g + 1, yc - hb / 2 - 3, cx + 40, yc - hb / 2 - 26, 'pb-lead'); P.text(cx + 43, yc - hb / 2 - 26, t.d, 'wd-dtxt');
        return U.svg(W, H, P, 'The pipe with air escaping from the leak');
    }
    window.AIRLEAK = { calc: calc, mass: mass, comp: comp, draw: draw, PN: PN, TN: TN };
})();
