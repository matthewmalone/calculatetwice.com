/* air-pipe.js – compressed air in a pipe: pressure lost to friction and fittings with the density falling along the pipe
   (isothermal flow), the speed at both ends, and the smallest standard pipe within a limit.
   SI units: m, Pa absolute, m³/s of free air, K. Shared code: fluid-engine.js, fluid-power-ui.js. */
(function () {
    'use strict';
    var R = 287.05, PI = Math.PI, F = window.FLUID, U = window.HUI, PN = 101325, TN = 293.15;
    /* ── Data ── steel pipes, outside diameter and wall (mm): EN 10255, medium series M, and ASME B36.10 schedule 40 (in the standard in inches).
       Fittings as a length in pipe bores, typical values: standard 90° elbows, and valves fully open */
    var PIPES = {
        en: ['Steel tube EN 10255, medium', [['DN 15', 21.3, 2.6], ['DN 20', 26.9, 2.6], ['DN 25', 33.7, 3.2], ['DN 32', 42.4, 3.2], ['DN 40', 48.3, 3.2], ['DN 50', 60.3, 3.6], ['DN 65', 76.1, 3.6], ['DN 80', 88.9, 4], ['DN 100', 114.3, 4.5], ['DN 125', 139.7, 5], ['DN 150', 165.1, 5]]],
        s40: ['Steel pipe ASME B36.10, schedule 40', [['NPS 1/2', 0.84, 0.109], ['NPS 3/4', 1.05, 0.113], ['NPS 1', 1.315, 0.133], ['NPS 1 1/4', 1.66, 0.14], ['NPS 1 1/2', 1.9, 0.145], ['NPS 2', 2.375, 0.154], ['NPS 2 1/2', 2.875, 0.203], ['NPS 3', 3.5, 0.216], ['NPS 4', 4.5, 0.237], ['NPS 5', 5.563, 0.258], ['NPS 6', 6.625, 0.28], ['NPS 8', 8.625, 0.322], ['NPS 10', 10.75, 0.365]].map(function (q) { return [q[0], q[1] * 25.4, q[2] * 25.4]; })] };
    var FIT = [['90° elbows', 30], ['Tees, through', 20], ['Tees, branch', 60], ['Ball valves', 3], ['Gate valves', 8], ['Globe valves', 340]];
    /* ── Calculation ── */
    function mu(T) { return 1.716e-5 * Math.pow(T / 273.15, 1.5) * (273.15 + 110.4) / (T + 110.4); }   /* Sutherland */
    /* o: d, Q (free air), L, n (numbers of the fittings), dpx (loss of filters and dryers), p1 (gauge), pa, T (°C), k (roughness).
       r.dead says that the flow cannot be passed: 'rough' when the roughness fills half the bore, 'low' when the pressure is used up, 'limit' at the limit of isothermal flow, where the speed is √(R T) */
    function loss(o) {
        var rg = F.rough(o.k, o.d, 'D'); if (rg === 'bad') { return { dead: 'rough' }; }
        var T = o.T + 273.15, S = PI * o.d * o.d / 4, m = o.Q * PN / (R * TN), G = m / S, Re = G * o.d / mu(T), lam = F.lambda(Re, o.k, o.d, 2300, 'D');
        var ld = o.n.reduce(function (s, x, i) { return s + x * FIT[i][1]; }, 0), Le = o.L + ld * o.d, P1 = o.p1 + o.pa - o.dpx, r = { m: m, G: G, Re: Re, lam: lam, Le: Le, ld: ld, S: S, wide: rg === 'wide' };
        if (!isFinite(lam)) { r.dead = 'rough'; return r; }
        var RT = R * T, pc = G * Math.sqrt(RT), lo = pc, hi = P1, i, x;               /* pc: the pressure at which the flow would choke */
        function f(P) { return P1 * P1 - P * P - G * G * RT * (lam * Le / o.d + 2 * Math.log(P1 / P)); }
        r.mid = Re > 2300 && Re < 4000;                                                /* between laminar and turbulent */
        r.dead = !(P1 > o.pa) ? 'low' : !(P1 > pc) || f(pc) < 0 ? 'limit' : null; if (r.dead) { return r; }
        for (i = 0; i < 70; i++) { x = (lo + hi) / 2; if (f(x) > 0) { lo = x; } else { hi = x; } }
        if (!((lo + hi) / 2 > o.pa)) { r.dead = 'low'; return r; }                  /* below the air outside: nothing left to deliver */
        r.P1 = P1; r.p1p = P1 - o.pa; r.P2 = (lo + hi) / 2; r.dpp = P1 - r.P2; r.dp = r.dpp + o.dpx; r.p2 = r.P2 - o.pa;
        r.v1 = G * RT / P1; r.v2 = G * RT / r.P2; r.q1 = m * RT / P1; r.q2 = m * RT / r.P2; r.rho1 = P1 / RT; r.rho2 = r.P2 / RT; r.ma = r.v2 / Math.sqrt(1.4 * RT);
        r.dpi = lam * Le / o.d * r.rho1 * r.v1 * r.v1 / 2;                             /* with the density at the inlet all along */
        r.at = function (u) { var a = r.P2, b = P1, j, y; for (j = 0; j < 50; j++) { y = (a + b) / 2; if (P1 * P1 - y * y - G * G * RT * (lam * Le * u / o.d + 2 * Math.log(P1 / y)) > 0) { a = y; } else { b = y; } } return (a + b) / 2 - o.pa; };
        return r;
    }
    /* every size of a list, and the first that keeps within the limits: loss dpl, speed vl and at least the pressure pe at the end */
    function sizes(o, list, dpl, vl, pe) {
        var rows = PIPES[list][1].map(function (q) { var d = (q[1] - 2 * q[2]) / 1000, r = loss(Object.assign({}, o, { d: d })); return { name: q[0], d: d, od: q[1] / 1000, w: q[2] / 1000, r: r, ok: !r.dead && !r.wide && r.dp <= dpl && r.v2 <= vl && r.p2 >= pe }; }), pick = -1;
        rows.forEach(function (q, i) { if (pick < 0 && q.ok) { pick = i; } });
        return { rows: rows, pick: pick };
    }
    /* ── Drawings ── the pipe, its flow and its length. o: W, d (bore over the largest drawn), t (labels: p1, p2, v1, v2, L, d) */
    function draw(o) {
        var W = Math.max(300, o.W || 460), H = 190, P = new U.Pen(), t = o.t, x1 = 52, x2 = W - 14, yc = 88, hb = 22 + 34 * Math.max(0, Math.min(1, o.d));
        P.rect(x1, yc - hb / 2, x2 - x1, hb, 'hy-air');
        P.rect(x1, yc - hb / 2 - 5, x2 - x1, 5, 'hy-steel'); P.rect(x1, yc + hb / 2, x2 - x1, 5, 'hy-steel');
        P.arrow(x1 + 14, yc, x1 + 52, yc, 'hy-flowp', 'hy-flowph', 9); P.arrow(x2 - 60, yc, x2 - 10, yc, 'hy-flowp', 'hy-flowph', 9);
        P.text(x1, 20, t.p1, 'wd-gtxt'); P.text(x1, 36, t.v1, 'wd-dtxt'); P.text(x2, 20, t.p2, 'wd-gtxt', 'end'); P.text(x2, 36, t.v2, 'wd-dtxt', 'end');
        P.ext(x1 - 2, yc - hb / 2, x1 - 22, yc - hb / 2); P.ext(x1 - 2, yc + hb / 2, x1 - 22, yc + hb / 2); P.dimV(x1 - 18, yc - hb / 2, yc + hb / 2, ''); P.text(x1 - 24, yc + 4, t.d, 'wd-dtxt', 'end');
        P.ext(x1, yc + hb / 2 + 7, x1, yc + 58); P.ext(x2, yc + hb / 2 + 7, x2, yc + 58); P.dimH(x1, x2, yc + 54, t.L, true);
        return U.svg(W, H, P, 'The pipe, with the air expanding and accelerating along it');
    }
    window.AIRPIPE = { PIPES: PIPES, FIT: FIT, loss: loss, sizes: sizes, draw: draw, PN: PN, TN: TN };
})();
