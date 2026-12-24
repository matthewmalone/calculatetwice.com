/* hyd-accumulator.js – gas-charged accumulator: the size for a volume of oil or the oil from a size, between two pressures, with
   the gas charged and discharged isothermally, adiabatically or by an exponent between. Nitrogen as a real gas or as an ideal gas.
   SI units: m³, Pa absolute inside, K, J. Shared code: fluid-power-ui.js. */
(function () {
    'use strict';
    var U = window.HUI, PA = 101325, RN = 8.31451 / 0.02801348;
    /* ── Data ── common bladder sizes: name (L, or US gallons) and the gas volume inside, typical values. The highest ratio of the top
       pressure to the precharge for each type */
    var SIZES = [[0.5, 0.5], [1, 1], [2.5, 2.4], [4, 3.7], [6, 5.9], [10, 9.2], [20, 17.8], [32, 32], [50, 48.5]], GAL = [[0.25, 0.25], [1, 0.98], [1.5, 1.47], [2.5, 2.45], [5, 4.87], [10, 9], [11, 10], [15, 13.9]];
    var TYPES = { bladder: ['Bladder', 4], diaphragm: ['Diaphragm', 8], piston: ['Piston', null] };
    /* Nitrogen, equation of state of Span and others (2000): terms n δ^d τ^t exp(−δ^l), then n δ^d τ^t exp(−a (δ − 1)² − b (τ − g)²) */
    var TC = 126.192, DC = 11183.9 * 0.02801348;
    var N2 = [[0.924803575275, 1, 0.25, 0], [-0.492448489428, 1, 0.875, 0], [0.661883336938, 2, 0.5, 0], [-1.92902649201, 2, 0.875, 0], [-0.0622469309629, 3, 0.375, 0], [0.349943957581, 3, 0.75, 0], [0.564857472498, 1, 0.5, 1], [-1.61720005987, 1, 0.75, 1],
        [-0.481395031883, 1, 2, 1], [0.421150636384, 3, 1.25, 1], [-0.0161962230825, 3, 3.5, 1], [0.172100994165, 4, 1, 1], [0.00735448924933, 6, 0.5, 1], [0.0168077305479, 6, 3, 1], [-0.00107626664179, 7, 0, 1], [-0.0137318088513, 7, 2.75, 1],
        [0.000635466899859, 8, 0.75, 1], [0.00304432279419, 8, 2.5, 1], [-0.0435762336045, 1, 4, 2], [-0.0723174889316, 2, 6, 2], [0.0389644315272, 3, 6, 2], [-0.021220136391, 4, 3, 2], [0.00408822981509, 5, 3, 2], [-5.51990017984e-05, 8, 6, 2],
        [-0.0462016716479, 4, 16, 3], [-0.00300311716011, 5, 11, 3], [0.0368825891208, 5, 15, 3], [-0.0025585684622, 8, 12, 3], [0.00896915264558, 3, 12, 4], [-0.0044151337035, 5, 7, 4], [0.00133722924858, 6, 4, 4], [0.000264832491957, 9, 16, 4]];
    var N2G = [[19.6688194015, 1, 0, 20, 325, 1.16], [-20.911560073, 1, 1, 20, 325, 1.16], [0.0167788306989, 3, 2, 15, 300, 1.13], [2627.67566274, 2, 3, 25, 275, 1.25]];
    /* ── Calculation ── */
    /* residual part of the equation: its value, and its slopes times δ and times τ */
    function resid(D, T) {
        var d = D / DC, t = TC / T, a = 0, ad = 0, at = 0;
        N2.forEach(function (q) { var x = q[3] ? Math.pow(d, q[3]) : 0, v = q[0] * Math.pow(d, q[1]) * Math.pow(t, q[2]) * Math.exp(-x); a += v; ad += v * (q[1] - q[3] * x); at += v * q[2]; });
        N2G.forEach(function (q) { var v = q[0] * Math.pow(d, q[1]) * Math.pow(t, q[2]) * Math.exp(-q[3] * (d - 1) * (d - 1) - q[4] * (t - q[5]) * (t - q[5])); a += v; ad += v * (q[1] - 2 * q[3] * d * (d - 1)); at += v * (q[2] - 2 * q[4] * t * (t - q[5])); });
        return [a, ad, at];
    }
    /* a gas: pressure, entropy and internal energy from its density (kg/m³) and temperature (K). Real nitrogen, or an ideal gas with 1.4 */
    var REAL = {
        p: function (D, T) { return D * RN * T * (1 + resid(D, T)[1]); },
        s: function (D, T) { var x = resid(D, T), e = Math.exp(-3364.011 / T), y = T / TC; return RN * (2.5 * Math.log(T) - Math.log(D) + 1.012941 * (3364.011 / T * e / (1 - e) - Math.log(1 - e)) + 3.869638e-4 * y + 3.743226e-5 * y * y - 2.6713304e-7 * y * y * y + x[2] - x[0]); },
        u: function (D, T) { var e = Math.exp(-3364.011 / T), y = T / TC; return RN * T * (2.5 + 1.012941 * 3364.011 / T * e / (1 - e) + 1.934819e-4 * y + 2.495484e-5 * y * y - 2.0034978e-7 * y * y * y + resid(D, T)[2]); } };
    var IDEAL = {
        p: function (D, T) { return D * RN * T; },
        s: function (D, T) { return RN * (2.5 * Math.log(T) - Math.log(D)); },
        u: function (D, T) { return 2.5 * RN * T; },
        dens: function (P, T) { return P / (RN * T); }, tS: function (D, s) { return Math.exp((s / RN + Math.log(D)) / 2.5); }, tP: function (D, P) { return P / (D * RN); } };
    var TLO = TC, THI = 1000;                                                     /* K: above the critical point, so that no liquid forms, and within the range of the equation */
    /* the root of a rising function between lo and hi, or the end nearer to it when it lies outside */
    function halve(f, lo, hi) { for (var i = 0; i < 52; i++) { var m = (lo + hi) / 2; if (f(m) > 0) { hi = m; } else { lo = m; } } return (lo + hi) / 2; }
    function density(G, P, T) { return G.dens ? G.dens(P, T) : halve(function (D) { return G.p(D, T) - P; }, 0, 1100); }
    function tempAtS(G, D, s) { return G.tS ? G.tS(D, s) : halve(function (T) { return G.s(D, T) - s; }, TLO, THI); }
    function tempAtP(G, D, P) { return G.tP ? G.tP(D, P) : halve(function (T) { return G.p(D, T) - P; }, TLO, THI); }
    /* the state at pressure P reached from state a: mode iso, adi or an exponent */
    function reach(G, a, P, mode, n) {
        var D, T;
        if (mode === 'iso') { return { D: density(G, P, a.T), T: a.T }; }
        if (mode === 'adi') { var s = G.s(a.D, a.T); D = halve(function (x) { return G.p(x, tempAtS(G, x, s)) - P; }, a.D * 1e-4, 1100); return { D: D, T: tempAtS(G, D, s) }; }
        D = a.D * Math.pow(P / G.p(a.D, a.T), 1 / n); T = tempAtP(G, D, P); return { D: D, T: T };
    }
    /* a state is good when it gives back its pressure and lies within the range of the equation */
    function good(G, q, P) { return isFinite(q.D) && isFinite(q.T) && Math.abs(G.p(q.D, q.T) / P - 1) < 1e-6 && (G !== REAL || (q.T > TLO * 1.0001 && q.T < THI * 0.9999)); }
    /* the smallest number of accumulators of one size of a list that hold a gas volume V (m³), unit in L */
    function pick(list, V, unit) { for (var n = 1; n <= 200; n++) { for (var i = 0; i < list.length; i++) { if (list[i][1] * unit / 1000 * n >= V * (1 - 1e-9)) { return { n: n, name: list[i][0], gas: list[i][1] * unit / 1000 }; } } } return null; }
    /* o: mode V (size for an oil volume) or dV (oil from a size); dV, V0, p1, p2 (gauge), p0 (precharge at the filling temperature, gauge,
       or null for 0.9 of the lowest absolute pressure at work), chg, dis (iso, adi or own), nc, nd (own exponents), Tf (filling temperature, °C),
       T (working temperature, °C), type, pv (rating of the vessel, gauge, or null), kmax (highest pressure ratio, or null for that of the type), res (oil that has to stay in, share of V0), gas (real or ideal) */
    function calc(o) {
        var G = o.gas === 'ideal' ? IDEAL : REAL, P1 = o.p1 + PA, P2 = o.p2 + PA, T = o.T + 273.15, Tf = o.Tf + 273.15, r = {}, res = o.res || 0;
        var OUT = { err: 'The gas temperature would be outside the range of the nitrogen data. Bring the two pressures closer together.', badge: 'Out of range' };
        if (!(P2 > P1)) { return { err: 'The maximum pressure must be above the minimum pressure.' }; }
        var D0 = o.p0 === null ? density(G, 0.9 * P1, T) : density(G, o.p0 + PA, Tf), P0 = G.p(D0, T); r.P0 = P0;
        r.p0w = P0 - PA; r.p0f = G.p(D0, Tf) - PA;                                /* precharge at the working and at the filling temperature, gauge */
        if (r.p0f < -1) { return { err: 'The calculated precharge is below atmospheric pressure. Raise the minimum oil pressure.', badge: 'No precharge' }; }
        if (!(P0 < P1)) { return { err: 'The precharge at the working temperature is ' + U.show('pbar', P0 - PA, 4) + ', as high as the minimum pressure. The accumulator would empty before it is reached. Lower the precharge.', badge: 'Precharge too high' }; }
        var a = { D: D0, T: T }, b = reach(G, a, P2, o.chg, o.nc), e = b, PE = P2;
        if (!good(G, a, P0) || !good(G, b, P2)) { return OUT; }
        /* slow discharge runs at the working temperature: gas warmed by charging cools first, shut in at its volume, and its pressure falls */
        if (o.dis === 'iso' && Math.abs(b.T - T) > 1e-6) { e = { D: b.D, T: T }; PE = G.p(e.D, T); }
        r.PE = PE; r.cool = e !== b;
        /* the charged gas shut in at its volume comes to the working temperature: a warm gas loses pressure, a cold one gains it. The highest pressure of all states counts */
        r.Peq = G.p(b.D, T); r.PM = Math.max(P2, PE, r.Peq); r.rise = r.PM > P2 * (1 + 1e-6);
        if (!(PE > P1)) { return { err: 'Fast charging warms the gas. When it cools again the pressure falls to ' + U.show('pbar', PE - PA, 4) + ', below the minimum pressure, and no oil is delivered. Raise the maximum pressure or lower the minimum pressure.', badge: 'No oil delivered' }; }
        var c = reach(G, e, P1, o.dis, o.nd), s2 = o.dis === 'adi' ? G.s(e.D, e.T) : 0;
        if (!good(G, c, P1)) { return OUT; }
        /* pressure on the way out at a density D */
        function along(D) { return o.dis === 'iso' ? G.p(D, T) : o.dis === 'adi' ? G.p(D, tempAtS(G, D, s2)) : PE * Math.pow(D / e.D, o.nd); }
        r.x2 = D0 / b.D; r.x1 = D0 / c.D; r.share = r.x1 - r.x2;                  /* gas volumes as a share of the shell */
        /* the gas cannot take up more than the shell, less the oil that has to stay in */
        if (r.x2 >= 1 - res) { return { err: 'The minimum retained oil volume exceeds the oil volume of the accumulator. Lower that share or raise the maximum pressure.', badge: 'No oil delivered' }; }
        if (r.x1 > (1 - res) * (1 + 1e-9)) {
            r.pend = along(D0 / (1 - res)) - PA;
            return { pend: r.pend, err: 'The oil is exhausted at ' + U.show('pbar', r.pend, 4) + ', before the pressure falls to ' + U.show('pbar', o.p1, 4) + (res > 0 ? ', with the minimum retained oil volume' : '') + '. Raise the minimum pressure to that value or lower the precharge.', badge: 'Oil exhausted' };
        }
        r.V0 = o.mode === 'V' ? o.dV / r.share : o.V0; r.dV = r.V0 * r.share; r.V2 = r.V0 * r.x2; r.V1 = r.V0 * r.x1;
        r.std = o.type === 'bladder' ? pick(SIZES, r.V0, 1) : null; r.gal = o.type === 'bladder' ? pick(GAL, r.V0, 3.785411784) : null;
        r.mg = D0 * r.V0;                                                         /* mass of nitrogen */
        /* work of the gas on the oil from the start of the discharge to P1, less the push of the air outside */
        r.Wg = o.dis === 'adi' ? r.mg * (G.u(e.D, e.T) - G.u(c.D, c.T)) : o.dis === 'iso' ? r.mg * (G.u(e.D, T) - G.u(c.D, T) + T * (G.s(c.D, T) - G.s(e.D, T)))
            : Math.abs(o.nd - 1) < 1e-9 ? PE * r.V2 * Math.log(PE / P1) : (PE * r.V2 - P1 * r.V1) / (o.nd - 1);
        r.W = r.Wg - PA * r.dV;
        r.k = r.PM / P0; r.kg = r.p0w > 0 ? (r.PM - PA) / r.p0w : null; r.kmax = o.kmax || TYPES[o.type][1]; r.kok = r.kmax === null || r.k <= r.kmax * (1 + 1e-9); r.pok = P0 <= 0.9001 * P1; r.top = Math.max(r.PM - PA, r.p0f); r.rok = o.pv === null || o.pv === undefined ? null : r.top <= o.pv * (1 + 1e-9);      /* the highest gauge pressure in work or at filling, against the rating of the vessel */
        r.T2 = b.T - 273.15; r.T1 = c.T - 273.15; r.D2 = b.D; r.D1 = c.D; r.z2 = P2 / (b.D * RN * b.T);
        r.nc = Math.log(P2 / P0) / Math.log(1 / r.x2); r.nd = Math.log(PE / P1) / Math.log(r.x1 / r.x2);      /* exponents that give the same volumes */
        r.at = function (v) { return along(r.mg / (r.V2 + v)) - PA; };            /* the pressure with a volume v already delivered */
        return r;
    }
    /* ── Drawings ── the accumulator at its precharge, full and discharged. o: W, x1, x2 (gas share), t (labels: three rows of two) */
    function draw(o) {
        var W = Math.max(300, o.W || 460), H = 236, P = new U.Pen(), w = Math.min(62, (W - 60) / 3 * 0.55), h = 132, y0 = 30, gap = W / 3;
        [[1, o.t[0], 'Precharged'], [o.x2, o.t[1], 'Charged'], [o.x1, o.t[2], 'Discharged']].forEach(function (q, i) {
            var cx = gap * (i + 0.5), x = cx - w / 2, yb = y0 + h, g = Math.max(0.08, Math.min(1, q[0])), yl = y0 + h * g, r = w / 2, id = 'acc' + Math.round(W) + i;
            P.add('<clipPath id="' + id + '"><rect x="' + (x) + '" y="' + y0 + '" width="' + w + '" height="' + h + '" rx="' + r + '"/></clipPath><g clip-path="url(#' + id + ')">');
            P.rect(x, y0, w, h, 'hy-oil'); P.rect(x, y0, w, yl - y0, 'hy-gasbg'); P.rect(x, y0, w, yl - y0, 'hy-gas'); if (q[0] < 1) { P.line(x, yl, x + w, yl, 'hy-bladder'); }
            P.add('</g>'); P.rect(x, y0, w, h, 'hy-shell', r); P.rect(cx - 5, y0 - 10, 10, 11, 'hy-steel'); P.rect(cx - 7, yb - 1, 14, 12, 'hy-steel');
            if (i === 1) { P.arrow(cx, yb + 30, cx, yb + 13, 'hy-flowp', 'hy-flowph', 8); } else if (i === 2) { P.arrow(cx, yb + 12, cx, yb + 30, 'hy-flowp', 'hy-flowph', 8); }
            P.text(cx, y0 - 16, q[2], 'wd-gtxt', 'middle'); P.text(cx, yb + 46, q[1][0], 'wd-dtxt', 'middle'); P.text(cx, yb + 62, q[1][1], 'wd-dtxt', 'middle');
        });
        return U.svg(W, H, P, 'The accumulator precharged, charged with oil and discharged');
    }
    window.HYDACC = { TYPES: TYPES, SIZES: SIZES, REAL: REAL, IDEAL: IDEAL, calc: calc, draw: draw, PA: PA };
})();
