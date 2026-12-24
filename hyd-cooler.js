/* hyd-cooler.js – heat made in a hydraulic system by its pump, motors, valves, relief valve and pipes, the heat the tank gives
   off, and the cooling still needed. SI units: Pa, m³/s, W, °C, s. Shared code: fluid-power-ui.js. */
(function () {
    'use strict';
    var U = window.HUI;
    /* ── Calculation ── */
    /* o: pump (pp, Qp, ep), motors (pm, Qm, em), valves (pv, Qv), relief (pr, Qr), pipes (pl, Ql), duty (share of the time on load),
       tc (cycle, s), Pi (loss off load), A, k, Ta, T (highest oil temperature), V (oil volume), rho, c */
    function calc(o) {
        var r = {};
        r.parts = [['Pump', o.pp * o.Qp * (1 / o.ep - 1)], ['Motors and cylinders', o.pm * o.Qm * (1 - o.em)], ['Valves', o.pv * o.Qv], ['Relief valve', o.pr * o.Qr], ['Pipes and hoses', o.pl * o.Ql]];
        r.Pon = r.parts.reduce(function (s, q) { return s + q[1]; }, 0);
        r.Pav = r.Pon * o.duty + o.Pi * (1 - o.duty); r.Pin = o.pp * o.Qp / o.ep;
        r.kA = o.k * o.A; r.Pt = r.kA * (o.T - o.Ta);
        if (!(o.T > o.Ta)) { return { err: 'The oil temperature must be above the air temperature for heat transfer. Raise the oil temperature.' }; }
        r.C = o.V * o.rho * o.c; var dTm = o.T - o.Ta, t1 = o.duty * o.tc, t2 = (1 - o.duty) * o.tc;
        /* the cycle once it repeats itself, one stretch on load and one off load, with K the heat given off for each degree over the air: the
           temperatures over the air at the end of each stretch */
        r.cyc = function (K) {
            if (!(K > 0)) { return r.Pav > 0 ? [Infinity, Infinity] : [0, 0]; }
            var e1 = -Math.expm1(-K * t1 / r.C), e2 = -Math.expm1(-K * t2 / r.C), e = -Math.expm1(-K * o.tc / r.C);
            return [(r.Pon * e1 + (1 - e1) * o.Pi * e2) / (K * e), (o.Pi * e2 + (1 - e2) * r.Pon * e1) / (K * e)];
        };
        r.top = function (K) { var q = r.cyc(K); return Math.max(q[0], q[1]); };
        /* the least K that keeps the highest point of the cycle at the temperature wanted. The heat of either stretch without a break is always enough */
        var lo = r.kA, hi = Math.max(r.kA, Math.max(r.Pon, o.Pi) / dTm), i, m;
        if (r.top(r.kA) <= dTm * (1 + 1e-12)) { hi = r.kA; } else { for (i = 0; i < 80; i++) { m = (lo + hi) / 2; if (r.top(m) > dTm) { lo = m; } else { hi = m; } } }
        r.Pc = Math.max(0, (hi - r.kA) * dTm); r.Pcm = Math.max(0, r.Pav - r.Pt); r.Pcc = Math.max(0, r.Pon - r.Pt);      /* cooler for the highest point of this duty, for its average heat, and for load without a break */
        r.Phyd = o.pp * o.Qp; r.Pout = o.pm * o.Qm + o.pv * o.Qv + o.pr * o.Qr + o.pl * o.Ql; r.gap = r.Phyd - r.Pout;      /* power the pump gives the oil, less what the parts take */
        r.kc = r.Pc / (o.T - o.Ta); r.kcc = r.Pcc / (o.T - o.Ta);                 /* a degree between the oil and the air */
        r.tau = r.kA > 0 ? r.C / r.kA : Infinity;
        r.Tinf = r.Pav > 0 ? (r.kA > 0 ? o.Ta + r.Pav / r.kA : Infinity) : o.Ta;
        r.at = function (P, kA, t) { return kA > 0 ? o.Ta + P / kA * (1 - Math.exp(-t * kA / r.C)) : o.Ta + P * t / r.C; };
        function reach(P) { return r.kA > 0 ? (o.Ta + P / r.kA > o.T ? -r.tau * Math.log(1 - (o.T - o.Ta) * r.kA / P) : null) : P > 0 ? (o.T - o.Ta) * r.C / P : null; }
        r.tr = reach(r.Pav); r.trc = reach(r.Pon);                                 /* time from cold to that temperature with no cooler, at the average heat and under continuous load */
        /* the first crossing with no cooler, from cold, through the load and idle intervals in turn. The temperature at the start of cycle n follows from a linear
           recurrence that rises with n, so the cycle with the crossing is found by bisection */
        function within(P, x, t) {                                                 /* time to dTm within an interval of length t that starts at x over the air, or null */
            var s; if (x >= dTm) { return 0; }
            if (r.kA > 0) { if (!(P / r.kA > dTm)) { return null; } s = r.tau * Math.log((P / r.kA - x) / (P / r.kA - dTm)); } else { if (!(P > 0)) { return null; } s = (dTm - x) * r.C / P; }
            return s <= t * (1 + 1e-12) ? s : null;
        }
        function run(P, x, t) { return r.kA > 0 ? P / r.kA + (x - P / r.kA) * Math.exp(-t * r.kA / r.C) : x + P * t / r.C; }
        r.first = function (on) {
            var q = on ? [[r.Pon, t1], [o.Pi, t2]] : [[o.Pi, t2], [r.Pon, t1]], a = Math.exp(-o.tc * r.kA / r.C), b = run(q[1][0], run(q[0][0], 0, q[0][1]), q[1][1]);
            function at(n) { return r.kA > 0 ? b * -Math.expm1(-n * o.tc * r.kA / r.C) / (1 - a) : b * n; }
            function hit(n) { var x = at(n), t = within(q[0][0], x, q[0][1]); if (t !== null) { return n * o.tc + t; } t = within(q[1][0], run(q[0][0], x, q[0][1]), q[1][1]); return t === null ? null : n * o.tc + q[0][1] + t; }
            var lo = 0, hi = 1, m; if (hit(0) !== null) { return hit(0); }
            while (hit(hi) === null) { hi *= 2; if (hi > 1e12) { return null; } }
            while (hi - lo > 1) { m = Math.floor((lo + hi) / 2); if (hit(m) === null) { lo = m; } else { hi = m; } }
            return hit(hi);
        };
        r.t1 = r.first(true); r.t2 = r.first(false);
        r.rate = r.Pav / r.C;                                                      /* warming from cold, °C a second */
        r.kAc = r.kA + r.kc;                                                       /* with the cooler, in proportion to the difference to the air */
        r.Qt = r.kAc > 0 ? r.Pav * r.kA / r.kAc : 0; r.Qc = r.kAc > 0 ? r.Pav * r.kc / r.kAc : 0;      /* average heat given off by each, in proportion to the conductance */
        var z = r.cyc(r.kAc); r.dT = isFinite(z[0]) ? Math.abs(z[0] - z[1]) : 0; r.Tmax = o.Ta + Math.max(z[0], z[1]);      /* swing within a cycle, and its highest point */
        return r;
    }
    /* ── Drawings ── where the heat comes from and where it goes. o: W, rows (name, share of the largest, text, cls) */
    function bars(o) {
        var W = Math.max(300, o.W || 460), rh = 25, H = 28 + o.rows.length * rh + 6, P = new U.Pen(), lx = W < 400 ? 132 : 150, rx = 74, w = W - lx - rx;
        P.text(4, 14, o.title, 'pl-ctitle');
        o.rows.forEach(function (q, i) { var y = 26 + i * rh; P.text(lx - 8, y + 13, q[0], 'wd-dtxt', 'end'); P.rect(lx, y, Math.max(1.5, w * q[1]), 17, q[3] || 'hy-heat'); P.text(lx + Math.max(1.5, w * q[1]) + 6, y + 13, q[2], 'wd-dtxt'); });
        P.line(lx, 22, lx, H - 4, 'pl-axis');
        return U.svg(W, H, P, o.title);
    }
    window.HYDCOOL = { calc: calc, bars: bars };
})();
