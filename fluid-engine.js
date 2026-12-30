/* fluid-engine.js – fluid mechanics: properties of common liquids with temperature; hydrostatic forces and a liquid in an
   accelerating or turning tank; flow out of small and large openings and the time to drain a tank; weirs (ISO 1438 and the
   classic formulas); flow through a pipe with an outlet nozzle or diffuser, and through a line of pipes of different sizes; and
   water hammer. Units: m, s, kg, N, Pa, m³/s, W; temperatures in °C; angles in degrees. */
(function () {
    'use strict';
    var D2R = Math.PI / 180;
    /* liquids: name, density at 20 °C (kg/m³), expansion (10⁻³/K), viscosity at 20 °C (Pa·s), the exponent of its fall with
       temperature, bulk modulus (GPa), then for some a table of the viscosity (mPa·s) by the temperature, or for the engine oils
       the kinematic viscosity (mm²/s) at 40 and 100 °C, read by the line of ASTM D341 */
    var MUW = [[0, 1.791], [5, 1.518], [10, 1.306], [15, 1.138], [20, 1.002], [30, 0.7972], [40, 0.6527], [50, 0.5465], [60, 0.466], [70, 0.4035], [80, 0.354], [90, 0.3142], [100, 0.2816], [110, 0.2546], [120, 0.232], [130, 0.2129], [140, 0.1966], [150, 0.1826]],
        MUS = [[0, 1.888], [5, 1.623], [10, 1.407], [15, 1.231], [20, 1.085], [30, 0.8631], [40, 0.7057], [50, 0.5911], [60, 0.5055], [70, 0.4399], [80, 0.3882], [90, 0.3462], [100, 0.311], [110, 0.281], [120, 0.256], [130, 0.235], [140, 0.217], [150, 0.2015]],
        MUG = [[0, 12070], [10, 3900], [20, 1410], [30, 612], [40, 284], [50, 142], [60, 81.3], [70, 50.6], [80, 31.9], [90, 21.3], [100, 14.8]];
    var FLUIDS = [
        ['Water', 998.2, 0.207, 1.0046e-3, 6.1, 2.192, 'w', MUW], ['Seawater', 1025, 0.207, 1.07e-3, 7.28, 2.33, 's', MUS], ['Ammonia, liquid', 610, 2.45, 0.134e-3, 3, 1.15],
        ['Benzene', 881, 1.25, 0.651e-3, 4.34, 1.47], ['Carbon tetrachloride', 1590, 1.17, 0.967e-3, 4.45, 1.32], ['Ethanol', 789, 1.09, 1.2e-3, 5.72, 1.09],
        ['Ethylene glycol', 1117, 0.57, 21.4e-3, 11.7, 3.05], ['Petrol (gasoline)', 745, 1.2, 0.53e-3, 3.68, 1.05], ['Glycerine', 1260, 0.5, 1.41, 28, 4.35, '', MUG],
        ['Kerosene', 804, 0.99, 1.92e-3, 5.56, 1.41], ['Mercury', 13550, 0.182, 1.56e-3, 1.07, 28.5], ['Methanol', 791, 1.18, 0.598e-3, 4.63, 1.03],
        ['Engine oil SAE 10W', 870, 0.74, 0.104, 15.7, 1.31, 'o', [40, 6.2]], ['Engine oil SAE 10W-30', 876, 0.74, 0.17, 14, 1.35, 'o', [68, 10.5]], ['Engine oil SAE 30', 891, 0.74, 0.29, 18.3, 1.38, 'o', [100, 11.2]],
        ['Engine oil SAE 50', 902, 0.74, 0.86, 20.2, 1.42, 'o', [220, 18.9]]];
    /* freezing point at atmospheric pressure (°C) by the place in the list: water, seawater of 35 g/kg, benzene, carbon tetrachloride, ethylene glycol, glycerine */
    var FREEZE = { 0: 0, 1: -1.9, 3: 5.5, 4: -22.9, 6: -12.9, 8: 17.8 };
    function freeze(i, T) { var t = FREEZE[i]; return t !== undefined && T < t - 1e-9 ? t : null; }
    var WATERK = [[0, 2.02], [10, 2.093], [20, 2.192], [40, 2.32], [60, 2.365], [80, 2.347], [100, 2.282], [110, 2.239], [120, 2.182], [130, 2.118], [140, 2.047], [150, 1.971]];
    function lin(t, x) { if (x <= t[0][0]) { return t[0][1]; } for (var i = 1; i < t.length; i++) { if (x <= t[i][0]) { return t[i - 1][1] + (t[i][1] - t[i - 1][1]) * (x - t[i - 1][0]) / (t[i][0] - t[i - 1][0]); } } return t[t.length - 1][1]; }
    function linCol(t, x, c) { var u = t.map(function (r) { return [r[0], r[c]]; }); return lin(u, x); }
    function walther(t, v40, v100) {
        function w(v) { return log10(log10(v + 0.7)); }
        function l(x) { return log10(x + 273.15); }
        var B = (w(v40) - w(v100)) / (l(100) - l(40)), A = w(v40) + B * l(40);
        return Math.pow(10, Math.pow(10, A - B * l(t))) - 0.7;
    }
    /* a liquid at temperature T: rho, mu, nu, K, a (speed of sound) */
    function props(i, T) {
        var f = FLUIDS[i], rho, K = f[5] * 1e9;
        if (f[6] === 'w') { rho = 1000 - 0.0178 * Math.pow(Math.abs(T - 4), 1.7); K = lin(WATERK, T) * 1e9; }
        else if (f[6] === 's') { rho = 1026.985 - 0.0178 * Math.pow(Math.abs(T - 4), 1.7); }
        else { rho = f[1] / (1 + (T - 20) * f[2] / 1000); }
        var mu = f[6] === 'o' ? walther(T, f[7][0], f[7][1]) * 1e-6 * rho : f[7] ? Math.exp(lin(f[7].map(function (q) { return [q[0], Math.log(q[1])]; }), T)) / 1000 : f[3] * Math.exp(f[4] * (293 / (T + 273) - 1));
        return { rho: rho, mu: mu, nu: mu / rho, K: K, a: Math.sqrt(K / rho) };
    }
    /* friction factor λ: A Blasius and Nikuradse (smooth), B Konakov (smooth), C Altshul, D Colebrook-White, E Churchill,
       F von Kármán fully rough, which falls back on D for a smooth pipe; laminar 64/Re below the critical number */
    var LAMBDA = [['D', 'Colebrook and White, rough pipes'], ['E', 'Churchill, all regimes'], ['C', 'Altshul, rough pipes'], ['A', 'Blasius and Nikuradse, smooth pipes'], ['B', 'Konakov, smooth pipes'], ['F', 'von Kármán, fully rough']];
    function log10(x) { return Math.log(x) / Math.LN10; }
    function lambda(Re, k, dh, ReCr, t) {
        var kr = k / dh; if (!(kr > 0)) { kr = 1e-14; }
        if (!(Re > 0)) { return 0; }
        if (Re < ReCr) { return 64 / Re; }
        if (t === 'F' && !(k > 0)) { t = 'D'; }
        var L, i;
        switch (t) {
            case 'A': L = 0.3164 / Math.pow(Re, 0.25); if (Re >= 80000) { for (i = 0; i < 20; i++) { L = 1 / Math.pow(2 * log10(Re * Math.sqrt(L)) - 0.8, 2); } } return L;
            case 'B': return Math.pow(1.8 * log10(Re) - 1.5, -2);
            case 'C': return 0.11 * Math.pow(68 / Re + kr, 0.25);
            case 'E': var a = Math.pow(2.457 * Math.log(1 / (Math.pow(7 / Re, 0.9) + 0.27 * kr)), 16), b = Math.pow(37530 / Re, 16); return 8 * Math.pow(Math.pow(8 / Re, 12) + 1 / Math.pow(a + b, 1.5), 1 / 12);
            case 'F': return 1 / Math.pow(2 * log10(3.7 / kr), 2);
            default: L = 0.11 * Math.pow(68 / Re + kr, 0.25); for (i = 0; i < 30; i++) { var L0 = L; L = 1 / Math.pow(-2 * log10(2.51 / (Re * Math.sqrt(L)) + kr / 3.7), 2); if (Math.abs(L - L0) < 1e-15 * L) { break; } }
                var x = 1 / Math.sqrt(L); return Math.abs(x + 2 * log10(2.51 * x / Re + kr / 3.7)) < 1e-9 * x ? L : NaN;      /* the equation itself, before squaring, has to hold as well */
        }
    }
    /* relative roughness: 'bad' from half the bore, where the roughness would fill the section, 'wide' above 0.05, the end of the range of the
       friction formulas, or null. The formulas for smooth pipes do not use it */
    function rough(k, d, t) { return t === 'A' || t === 'B' || !(k > 0) ? null : k >= d / 2 ? 'bad' : k > 0.05 * d * (1 + 1e-9) ? 'wide' : null; }
    var ROUGHERR = 'The roughness is at least half the bore. The friction formulas do not apply. Enter a lower roughness or a larger bore.';
    var ROUGH = [['Hydraulically smooth', 0], ['Steel, seamless', 0.06], ['Steel, welded, new', 0.07], ['Steel, welded, corroded', 0.3], ['Steel sheet, welded (air ducts)', 0.65],
        ['Steel sheet, riveted', 3], ['Brass, copper or aluminium, drawn', 0.005], ['Glass and plastics', 0.005], ['Cast iron, new', 0.2], ['Cast iron, old', 2.5],
        ['Rubber hose', 0.02], ['Plywood', 0.06], ['Ceramic', 3], ['Brickwork, rendered', 3], ['Concrete', 5]];

    /* ── hydrostatics ── */
    /* force on a plane surface. o: shape (rect, circle, triup: point at the top, tridown: point at the bottom, trap: top b, bottom b2),
       h depth of the top edge, a size down the slope (or d), b, b2, delta (angle from the vertical), dp (pressure above the surface
       less that behind the plate), rho, g */
    function plane(o) {
        var a = o.a, b = o.b, S, ytop, ycg, I;
        if (o.shape === 'circle') { S = Math.PI * a * a / 4; ycg = a / 2; I = Math.PI * Math.pow(a, 4) / 64; }
        else if (o.shape === 'triup') { S = a * b / 2; ycg = 2 * a / 3; I = b * a * a * a / 36; }
        else if (o.shape === 'tridown') { S = a * b / 2; ycg = a / 3; I = b * a * a * a / 36; }
        else if (o.shape === 'trap') { var b1 = b, b2 = o.b2; S = (b1 + b2) / 2 * a; ycg = a - a * (2 * b1 + b2) / (3 * (b1 + b2)); I = a * a * a * (b1 * b1 + 4 * b1 * b2 + b2 * b2) / (36 * (b1 + b2)); }
        else { S = a * b; ycg = a / 2; I = b * a * a * a / 12; }
        var c = Math.cos(Math.min(o.delta, 90) * D2R), horiz = o.delta >= 89.9999;
        var y0 = horiz ? null : o.h / c, yG = horiz ? null : y0 + ycg, hG = horiz ? o.h : yG * c;
        var F = (o.dp + o.rho * o.g * hG) * S, yP, hP;
        if (horiz) { yP = null; hP = o.h; }
        else {
            /* the moment about the centroid is ρ g cos δ I whatever the force; with no net force the pressures make a pure couple
               and there is no centre of pressure */
            var tiny = Math.abs(F) <= 1e-9 * (Math.abs(o.dp) + o.rho * o.g * (Math.abs(hG) + a)) * S;
            yP = tiny ? null : (o.dp * S * yG + o.rho * o.g * c * (I + S * yG * yG)) / F; hP = tiny ? null : yP * c;
        }
        return { S: S, I: I, y0: y0, yG: yG, hG: hG, F: F, yP: yP, hP: hP, horiz: horiz, ycg: ycg, MG: horiz ? 0 : o.rho * o.g * c * I };
    }
    /* a tank with a free surface accelerating along its length. o: L, h0, H (height of the tank, 0 for none given), acc, rho, g.
       hNeed: the level at the back with walls high enough. When that is over the rim the liquid spills until its high edge stands at
       the rim, and the levels, the volume left and the pressures are those after the spill */
    function accel(o) {
        var t = o.acc / o.g, al = Math.atan(t), cap = o.H > 0, h0 = cap ? Math.min(o.h0, o.H) : o.h0, dh = o.L / 2 * t, r = { alpha: al / D2R, dh: dh };
        function set(hr) { r.hRear = hr; r.hFront = Math.max(0, hr - o.L * t); r.dry = t > 0 ? Math.max(0, o.L - hr / t) : 0; }
        r.hNeed = dh <= o.h0 ? o.h0 + dh : Math.sqrt(2 * o.h0 * o.L * t);
        r.spill = cap && r.hNeed > o.H * (1 + 1e-12);
        set(r.spill ? o.H : r.hNeed);
        r.V0 = o.h0 * o.L; r.V = r.dry > 0 ? r.hRear * (o.L - r.dry) / 2 : (r.hRear + r.hFront) / 2 * o.L;      /* per metre of width */
        r.pRear = o.rho * o.g * r.hRear; r.pFront = o.rho * o.g * r.hFront;
        r.Fx = o.rho * o.g * (r.hRear * r.hRear - r.hFront * r.hFront) / 2;   /* net push on the end walls, per metre of width */
        return r;
    }
    /* a round tank turning about its axis. o: D, h0, H (0 for none given), n (rpm), r (radius for the results), rho, g. As above, hNeed
       is the level at the wall without a rim, and after a spill the surface is the same paraboloid with its edge at the rim */
    function rotate(o) {
        var R = o.D / 2, w = o.n * Math.PI / 30, up = w * w * R * R / (2 * o.g), dh = up / 2, r = { w: w, dh: dh }, z0, r0 = 0;
        /* the level at the wall hw gives the centre hw − ω² R² ÷ 2g, or a dry centre out to r0 */
        r.hNeed = dh <= o.h0 ? o.h0 + dh : w * R * Math.sqrt(o.h0 / o.g);
        r.spill = o.H > 0 && r.hNeed > o.H * (1 + 1e-12);
        r.hWall = r.spill ? o.H : r.hNeed; z0 = r.hWall - up;
        if (z0 < 0) { r0 = Math.sqrt(Math.max(0, R * R - 2 * o.g * r.hWall / (w * w))); z0 = 0; }
        r.r0 = r0; r.hCentre = z0;
        function z(x) { return r0 > 0 ? (x <= r0 ? 0 : w * w * (x * x - r0 * r0) / (2 * o.g)) : z0 + w * w * x * x / (2 * o.g); }   /* the depth at x; dry only inside r0 */
        r.z = z; r.rr = Math.min(o.r, R); r.zr = z(r.rr); r.dryHere = r0 > 0 && r.rr < r0;
        r.angle = r.dryHere ? NaN : Math.atan(w * w * r.rr / o.g) / D2R;                /* no surface where the floor is dry */
        r.V0 = Math.PI * R * R * o.h0; r.V = r0 > 0 ? Math.PI * w * w * Math.pow(R * R - r0 * r0, 2) / (4 * o.g) : Math.PI * R * R * (r.hWall - dh);
        r.pCentre = o.rho * o.g * r.hCentre; r.pWall = o.rho * o.g * r.hWall; r.pr = o.rho * o.g * r.zr;
        /* the speed at which the liquid reaches the rim: with the centre still wet ω = √(4 g (H − h0)) ÷ R; once the centre is dry
           (H > 2 h0) the volume π R² h0 = π g H² ÷ ω² gives ω = H ÷ R · √(g ÷ h0) */
        r.spillDry = o.H > 2 * o.h0;
        r.nSpill = !(o.H > o.h0) ? 0 : (r.spillDry ? o.H / R * Math.sqrt(o.g / o.h0) : Math.sqrt(4 * o.g * (o.H - o.h0)) / R) * 30 / Math.PI;
        return r;
    }

    /* ── openings ── */
    var MURE = [[1, 0.671], [100, 0.671], [300, 0.69], [5000, 0.665], [10000, 0.65], [50000, 0.617], [100000, 0.609], [200000, 0.604], [300000, 0.6], [1e6, 0.595], [1e9, 0.59]];
    var MURELN = MURE.map(function (q) { return [Math.log(q[0]), q[1]]; });
    function muRe(Re) { return lin(MURELN, Math.log(Math.max(1, Re))); }
    /* a small sharp-edged opening in the bottom or side of a tank. o: dp (pressure above the level less outside), h1, d1 (tank),
       d2 (hole), alpha (contraction), phi (velocity), h2 (level to drain to), t0 (time open), rho, g, nu, muOf (the discharge
       coefficient at a Reynolds number, in place of alpha phi: the draining then follows it as the level falls), quick (the flow
       only, not the draining) */
    function small(o) {
        var S1 = Math.PI * o.d1 * o.d1 / 4, S2 = Math.PI * o.d2 * o.d2 / 4, hp = o.dp / (o.rho * o.g), H = o.h1 + hp, r = { S1: S1, S2: S2, hp: hp };
        r.empty = !(o.h1 > 0);                                           /* no liquid above the hole: gas alone would leave */
        r.ok = H > 0 && S2 < S1 && !r.empty;
        /* energy from the level to the jet, the level falling at the actual flow ÷ S1: v = φ vt with vt² = 2 g H ÷ (1 − (μ S2 ÷ S1)²) */
        var s2g = Math.sqrt(2 * o.g), ap = function (m) { return Math.sqrt(1 - Math.pow(m * S2 / S1, 2)); };
        /* μ at the root q of the head. It depends on the Reynolds number, and that on μ through the speed of the level */
        var muAt = function (q) { if (!o.muOf) { return o.alpha * o.phi; } if (!r.ok) { return o.muOf(0); } var m = o.muOf(s2g * q * o.d2 / o.nu), k, n; for (k = 0; k < 30; k++) { n = o.muOf(s2g * q / ap(m) * o.d2 / o.nu); if (Math.abs(n - m) < 1e-12) { break; } m = n; } return m; };
        var q0H = r.ok ? Math.sqrt(H) : 0; r.mu = muAt(q0H); r.vt = r.ok ? s2g * q0H / ap(r.mu) : 0;
        r.Re = r.vt * o.d2 / o.nu; r.muRe = muRe(r.Re); r.large = r.ok && o.d2 > 0.5 * o.d1; r.v = o.phi * r.vt; r.Q = r.mu * S2 * r.vt;
        /* the flow only runs outwards: with no head at the start (or no opening that works) the level stays where it is. Otherwise
           it falls until the head is spent, at the hole or where the level balances the pressure outside, hStop, never below it */
        if (o.quick) { return r; }
        r.hStop = r.ok ? Math.min(o.h1, Math.max(0, -hp)) : o.h1;
        r.stops = r.ok && r.hStop > 0;                                   /* the flow stops with liquid still above the hole */
        if (!r.ok) {
            r.tFull = Infinity; r.t12 = o.h2 < o.h1 ? Infinity : 0; r.hT = o.h1; r.Vout = 0;
            r.level = function () { return o.h1; };
            return r;
        }
        var c = s2g / ap(r.mu);                                          /* vt = c √(h + hp), the level's own speed counted */
        if (o.muOf) {
            /* with q = √(h + hp), S1 dh = −μ S2 c q dt gives dt = −2 S1 ÷ S2 dq ÷ (μ c): summed by Simpson's rule from the start down to
               the level where the flow stops, with μ taken afresh at every step */
            var q1 = Math.sqrt(H), q0 = Math.sqrt(Math.max(0, r.hStop + hp)), N = 4000, dq = (q1 - q0) / N, f = 2 * S1 / (S2 * s2g), T = [0], im = function (q) { var m = muAt(q); return ap(m) / m; }, a = im(q1);
            for (var i = 1; i <= N; i++) { var q = q1 - i * dq, e = im(q); T.push(T[i - 1] + f * dq / 6 * (a + 4 * im(q + dq / 2) + e)); a = e; }
            r.muEnd = muAt(q0); r.tFull = T[N];
            var tAt = function (h) { var x = dq > 0 ? (q1 - Math.sqrt(Math.max(0, h + hp))) / dq : 0, j = Math.min(N - 1, Math.max(0, Math.floor(x))); return T[j] + (T[j + 1] - T[j]) * (x - j); };
            r.t12 = o.h2 < o.h1 ? (o.h2 < r.hStop ? Infinity : tAt(o.h2)) : 0;
            r.level = function (t) {
                if (t >= r.tFull) { return r.hStop; } if (!(t > 0)) { return o.h1; }
                var lo = 0, hi = N; while (hi - lo > 1) { var m = (lo + hi) >> 1; if (T[m] <= t) { lo = m; } else { hi = m; } }
                var qq = q1 - (lo + (t - T[lo]) / (T[hi] - T[lo])) * dq; return Math.min(o.h1, Math.max(r.hStop, qq * qq - hp));
            };
            r.hT = r.level(o.t0); r.Vout = Math.min(o.h1 * S1, Math.max(0, (o.h1 - r.hT) * S1));
            return r;
        }
        var k = r.mu * S2 / S1 * c;
        function tTo(h) { return Math.max(0, 2 / k * (Math.sqrt(Math.max(0, o.h1 + hp)) - Math.sqrt(Math.max(0, h + hp)))); }
        r.tFull = tTo(r.hStop); r.t12 = o.h2 < o.h1 ? (o.h2 < r.hStop ? Infinity : tTo(o.h2)) : 0;   /* below hStop the flow has stopped */
        r.level = function (t) { var q = Math.sqrt(Math.max(0, o.h1 + hp)) - k / 2 * Math.max(0, t); return Math.min(o.h1, Math.max(r.hStop, q > 0 ? q * q - hp : r.hStop)); };
        r.hT = o.t0 >= r.tFull ? r.hStop : r.level(o.t0);
        r.Vout = Math.min(o.h1 * S1, Math.max(0, (o.h1 - r.hT) * S1));
        return r;
    }
    /* a large opening in a wall: rect or circle, upright or leaning back at delta from the vertical. o: h (top edge depth), a (or d),
       b, delta, mu, g */
    function large(o) {
        var c = Math.cos(Math.min(o.delta, 89.99) * D2R), r = {};
        if (o.shape === 'circle') {
            var rr = o.a / 2, hG = o.h + rr * c, q = rr * c / hG;
            r.hG = hG; r.k = 1 - q * q / 32 - 5 * Math.pow(q, 4) / 1024; r.S = Math.PI * rr * rr;
            r.Q = o.mu * r.S * Math.sqrt(2 * o.g * hG) * r.k;
        } else {
            r.hG = o.h + o.a * c / 2; r.S = o.a * o.b;
            r.Q = 2 / 3 * o.mu * o.b * Math.sqrt(2 * o.g) * (Math.pow(o.h + o.a * c, 1.5) - Math.pow(o.h, 1.5)) / c;
        }
        r.Qsmall = o.mu * r.S * Math.sqrt(2 * o.g * r.hG);   /* treating it as a small opening at its centre */
        return r;
    }

    /* ── weirs ── */
    /* Kindsvater and Carter as ISO 1438:2017 gives them (Formulas 5 to 13): Ce = a + c h/p and the width correction kb, by b ÷ B; kh = 0.001 m.
       The 2017 edition has c = 0.083 at b/B = 1, the 1980 edition and the 1959 paper 0.075 */
    var KC = [[0, 0.587, -0.0023, 0.0024], [0.2, 0.589, -0.0018, 0.0024], [0.4, 0.591, 0.0058, 0.0027], [0.5, 0.592, 0.010, 0.0032], [0.6, 0.593, 0.018, 0.0036],
        [0.7, 0.594, 0.030, 0.0042], [0.8, 0.596, 0.045, 0.0042], [0.9, 0.598, 0.064, 0.0032], [1, 0.602, 0.083, -0.0009]];
    var WEIRM = [['iso', 'ISO 1438, Kindsvater and Carter'], ['sia', 'Swiss engineers (SIA)'], ['bazin', 'Bazin'], ['frese', 'Frese'], ['hansen', 'Hansen']];
    /* o: h, p, B, b, method, g */
    function rectWeir(o) {
        var bB = Math.min(1, o.b / o.B), hp = o.h / o.p, hh = o.h / (o.h + o.p), r = { bB: bB, hp: hp };
        if (o.method === 'iso') {
            var a = linCol(KC, bB, 1), c = linCol(KC, bB, 2), kb = linCol(KC, bB, 3);
            r.Cd = a + c * hp; r.kb = kb; r.kh = 0.001; r.be = o.b + kb; r.he = o.h + 0.001;
            r.Q = r.Cd * 2 / 3 * Math.sqrt(2 * o.g) * r.be * Math.pow(r.he, 1.5);
            r.valid = { hp: hp <= 2.5, h: o.h >= 0.03, b: o.b >= 0.15, p: o.p >= 0.1, B: o.B >= o.b, side: o.B - o.b < 1e-9 * o.B || o.B - o.b >= 0.2 - 1e-9 };   /* 9.6.4: no side contraction, or at least 0.10 m each side */
        } else {
            if (o.method === 'sia') { r.Cd = 0.615 * (1 + 1 / (1000 * o.h + 1.6)) * (1 + 0.5 * hh * hh); }
            else if (o.method === 'bazin') { r.Cd = (0.6075 + 0.0045 / o.h) * (1 + 0.55 * hh * hh); }
            else if (o.method === 'hansen') { r.Cd = 0.61706 / (1 - 0.35815 * Math.pow(o.h, 1.5)); }
            else { r.Cd = (0.5755 + 0.017 / (o.h + 0.18) - 0.075 / (o.b + 1.2)) * (1 + (0.25 * bB * bB + 0.025 + 0.0375 / (hh * hh + 0.02)) * hh * hh); }
            /* past its range a formula can give a coefficient of nothing or less, or run off where its denominator nears nothing: that
               says nothing about the flow, so there is no result, not a flow of zero */
            r.na = !(r.Cd > 0 && r.Cd < 2); if (r.na) { r.Cd = NaN; }
            r.Q = 2 / 3 * r.Cd * o.b * Math.sqrt(2 * o.g) * Math.pow(o.h, 1.5);
            r.valid = { B: o.B >= o.b, hp: hp <= 2.5, Cd: r.Cd >= 0.5 && r.Cd <= 0.9 };
        }
        return r;
    }
    /* a drowned weir: Villemonte's ratio to the free flow, with h2 the downstream level above the crest */
    function drowned(h, h2, n) { return h2 <= 0 ? 1 : h2 >= h ? 0 : Math.pow(1 - Math.pow(h2 / h, n || 1.5), 0.385); }
    /* a V-notch (ISO 1438, Kindsvater and Shen): Ce and kh by the angle */
    var VN = [[20, 0.592, 0.0028], [30, 0.586, 0.0022], [40, 0.582, 0.0018], [50, 0.579, 0.0014], [60, 0.577, 0.0012], [70, 0.576, 0.00095], [80, 0.576, 0.0009], [90, 0.578, 0.00085], [100, 0.581, 0.00085]];
    /* the 90° notch in a channel close to it (JIS B 8302): Q in m³/min = K h^2.5. Given here as the coefficient that goes with the head
       correction kh. The tests cover h 0.07 to 0.26 m, p 0.1 to 0.75 m, B 0.5 to 1.2 m and h up to B ÷ 3. A larger notch and channel take the
       coefficient of the same shape scaled down into that range, s, as ISO 1438 does by giving it by h/p and p/B alone. Past the range the
       coefficient is held at its limit. big: the notch or the channel is larger than any that was tested */
    function jisV(o, kh) {
        var big = Math.max(1, o.B / 1.2, o.p / 0.75, o.h / 0.26), s = 1 / big, e = 1e-9, h = o.h * s, p = o.p * s, B = o.B * s, q = o.h / o.B,
            h2 = Math.min(0.26, Math.max(0.07, h)), p2 = Math.min(0.75, Math.max(0.1, p)), K = 81.2 + 0.24 / h2 + (8.4 + 12 / Math.sqrt(p2)) * Math.pow(Math.min(1 / 3, q) - 0.09, 2);
        return { s: s, h: h, p: p, B: B, K: K, Ce: K / 60 / (8 / 15 * Math.sqrt(2 * 9.80665)) * Math.pow(h2 / (h2 + kh), 2.5), inB: q <= 1 / 3 + e, inS: h >= 0.07 - e && p >= 0.1 - e && B >= 0.5 - e, big: big > 1 + e };
    }
    function vWeir(o) {
        var Ce = linCol(VN, o.theta, 1), kh = linCol(VN, o.theta, 2), he = o.h + kh;
        /* 10.5.3: vertex at least 0.09 m above the floor, h/p at most 0.35 away from 90°. At 90° the constant 0.578 is for a fully contracted notch,
           h/p at most 0.4 and h/B at most 0.2. Past them the coefficient comes from jisV */
        var sq = Math.abs(o.theta - 90) < 1e-6, hp = o.h / o.p, hB = o.h / o.B, lim = sq ? 0.4 : 0.35, C0 = Ce,
            part = sq && (hp > lim + 1e-9 || hB > 0.2 + 1e-9) ? jisV(o, kh) : null; if (part) { Ce = part.Ce; }
        return { Cd: Ce, kh: kh, he: he, Q: Ce * 8 / 15 * Math.tan(o.theta / 2 * D2R) * Math.sqrt(2 * o.g) * Math.pow(he, 2.5), hp: hp, hB: hB, hpMax: lim, sq: sq, part: part, C0: C0, top: 2 * o.h * Math.tan(o.theta / 2 * D2R),
            valid: { theta: o.theta >= 20 && o.theta <= 100, h: o.h >= 0.06, p: o.p >= 0.09 - 1e-9, hp: hp <= lim + 1e-9, hB: hB <= 0.2 + 1e-9 } };
    }

    /* ── pipes ── */
    /* loss at the inlet from a tank: sharp, rounded (r ÷ d), chamfered (b ÷ d at an angle), pipe pushed in (t ÷ d, b ÷ d) */
    var ROUND = [[0, 0.5], [0.02, 0.36], [0.04, 0.28], [0.06, 0.2], [0.08, 0.14], [0.1, 0.1], [0.12, 0.08], [0.14, 0.06], [0.16, 0.05], [0.18, 0.04], [0.2, 0.025], [0.22, 0.02], [0.3, 0.018]];
    function inletZeta(kind, x) {
        if (kind === 'round') { return lin(ROUND, x); }
        if (kind === 'chamfer') { var q = Math.min(1, x / 0.1); return 0.5 - 0.3 * q; }      /* a 45° chamfer to about 0.1 d brings 0.5 down to about 0.2 */
        if (kind === 'reentrant') { return 0.8; }
        return 0.5;
    }
    /* a bend: radius R, angle phi; for the friction-free part (Weisbach's formula) */
    function bendZeta(d, R, phi) { return (0.131 + 0.16 * Math.pow(d / R, 3.5)) * phi / 90; }
    /* a change of size, from area S1 to S2 with a cone of total angle th; the loss is given for the velocity in S2 */
    function changeZeta(S1, S2, th) {
        if (Math.abs(S1 - S2) < 1e-12) { return 0; }
        var t = Math.min(180, Math.max(0.1, th)) * D2R, s = Math.sin(t / 2);
        if (S2 < S1) { var b2 = S2 / S1; return t <= Math.PI / 4 ? 0.8 * s * (1 - b2) : 0.5 * (1 - b2) * Math.sqrt(s); }   /* contraction */
        var be = S1 / S2, Kup = t <= Math.PI / 4 ? 2.6 * s * Math.pow(1 - be, 2) : Math.pow(1 - be, 2);             /* expansion, for the upstream velocity */
        return Kup * Math.pow(S2 / S1, 2);
    }
    /* a pipe from a tank with an outlet nozzle or diffuser. o: H (level above the outlet), dp, d, L, k, method, ReCr, zi, zbv,
       noz (true when there is one), d2, L2, rho, g, nu */
    /* the outlet speed that uses up the head: f(v) = (loss sum at v) v² ÷ 2g − E rises with v, with an upward jump where a pipe's
       flow turns from laminar to turbulent. Found by halving the interval, so it always ends on a speed that the friction model
       gives back; when the head falls inside the jump the flow sits at the critical Reynolds number */
    function outletSpeed(sumAt, E, g) {
        var f = function (v) { return sumAt(v) * v * v / (2 * g) - E; }, lo = 0, hi = 1, k;
        for (k = 0; k < 200 && f(hi) < 0; k++) { hi *= 2; }
        for (k = 0; k < 200; k++) { var m = (lo + hi) / 2; if (f(m) < 0) { lo = m; } else { hi = m; } if (hi - lo <= 1e-14 * hi) { break; } }
        return { v: (lo + hi) / 2, lo: lo, hi: hi };
    }
    function nozzlePipe(o) {
        var S = Math.PI * o.d * o.d / 4, d2 = o.noz ? o.d2 : o.d, S2 = Math.PI * d2 * d2 / 4, L2 = o.noz ? o.L2 : 0, Lp = o.L - L2;
        var E = o.H + o.dp / (o.rho * o.g), r = { S: S, S2: S2, E: E }, dm = Math.min(o.d, d2);
        if (rough(o.k, dm, o.method) === 'bad') { r.err = ROUGHERR; r.rough = true; return r; }
        r.wide = rough(o.k, dm, o.method) === 'wide';
        if (o.noz && !(L2 > 0 && L2 <= o.L)) { r.err = 'The cone is part of the pipe, so it cannot be longer than the whole pipe: shorten the cone or lengthen the pipe.'; r.badL2 = true; return r; }
        if (!(E > 0)) { r.err = 'The level and the pressures give no head to drive the flow: raise the level or the pressure above it.'; return r; }
        var delta = o.noz && L2 > 0 ? 2 * Math.atan(Math.abs(o.d - d2) / 2 / L2) : 0;
        var lam = 0.02, lamN = 0, zo = 0, zf = 0, cone = o.noz && L2 > 0;
        /* the cone: friction worked along it with the bore, speed and friction factor at each point, as a loss on the outlet speed
           (∫ λ ÷ d (S2 ÷ S(x))² dx), so a cone of the pipe's own bore is simply more pipe; a diffuser adds the loss of its widening
           (S2 ÷ S − 1)² sin δ, which falls to nothing as the bores come together */
        var zw = cone && d2 > o.d ? Math.pow(S2 / S - 1, 2) * Math.sin(Math.min(delta, Math.PI / 2)) : 0;
        /* the bore D runs evenly from d to d2, so dx = L2 dD ÷ (d2 − d), and Re = vo d2² ÷ (ν D). The laminar part, where D is wider
           than Dc at the critical Re, has the exact integral of λ = 64 ÷ Re. The turbulent part is summed by Simpson's rule in ln D,
           whose steps crowd towards the small end where the loss is made */
        function coneFriction(vo) {
            var A = o.d, B = d2;
            if (Math.abs(B - A) <= 1e-9 * A) { lamN = lambda(vo * d2 / o.nu, o.k, d2, o.ReCr, o.method); return lamN * L2 / d2; }
            var lo = Math.min(A, B), hi = Math.max(A, B), Dc = Math.min(hi, Math.max(lo, vo * d2 * d2 / (o.nu * o.ReCr))), c = 64 * o.nu / (vo * d2 * d2), sum = 0, lsum = 0;
            if (hi > Dc) { sum += c * Math.pow(d2, 4) * (Math.pow(Dc, -3) - Math.pow(hi, -3)) / 3; lsum += c * (hi * hi - Dc * Dc) / 2; }
            if (Dc > lo) {
                var a = Math.log(lo), n = 2 * Math.max(2, Math.ceil((Math.log(Dc) - a) / 0.1)), h = (Math.log(Dc) - a) / n;     /* steps of 0.05 at most */
                for (var i = 0; i <= n; i++) {
                    var D = Math.exp(a + i * h), w = (i === 0 || i === n ? 1 : i % 2 ? 4 : 2) * h / 3, la = lambda(Math.max(o.ReCr, vo * d2 * d2 / (D * o.nu)), o.k, D, o.ReCr, o.method);
                    sum += w * la * Math.pow(d2 / D, 4); lsum += w * la * D;
                }
            }
            lamN = lsum / (hi - lo);                                   /* the mean friction factor along the cone, for the table */
            return sum * L2 / (hi - lo);
        }
        function sumAt(v) {
            lam = lambda(v * S2 / S * o.d / o.nu, o.k, o.d, o.ReCr, o.method);
            zf = cone ? coneFriction(v) : 0; zo = zf + zw;
            return (o.zi + lam * Lp / o.d + o.zbv) * Math.pow(S2 / S, 2) + zo + 1;
        }
        var sol = outletSpeed(sumAt, E, o.g), vo = sol.v;
        sumAt(vo);
        var need = 2 * o.g * E / (vo * vo), have = (o.zi + lam * Lp / o.d + o.zbv) * Math.pow(S2 / S, 2) + zo + 1;
        if (Math.abs(have - need) > 1e-6 * need) {                     /* inside a laminar–turbulent jump: the friction that balances */
            r.transition = true;
            var pipeAtJump = !cone || Math.abs(vo * S2 / S * o.d / o.nu - o.ReCr) <= Math.abs(vo * d2 * d2 / (Math.min(o.d, d2) * o.nu) - o.ReCr);
            if (pipeAtJump && Lp > 0) { lam = Math.max(0, (need - zo - 1) / Math.pow(S2 / S, 2) - o.zi - o.zbv) * o.d / Lp; }
            else if (cone) {
                var zNew = Math.max(0, need - 1 - (o.zi + lam * Lp / o.d + o.zbv) * Math.pow(S2 / S, 2));
                if (zf > 0) { lamN *= Math.max(0, zNew - zw) / zf; } zo = zNew; zf = Math.max(0, zNew - zw);
            }
        }
        r.vo = vo; r.v1 = vo * S2 / S; r.Re = r.v1 * o.d / o.nu; r.lam = lam; r.zo = zo; r.zf = zf; r.zw = zw; r.lamN = lamN; r.Lp = Lp; r.delta = delta / D2R; r.laminar = r.Re < o.ReCr;
        r.hzPipe = (o.zi + lam * Lp / o.d + o.zbv) * r.v1 * r.v1 / (2 * o.g); r.hzNoz = zo * vo * vo / (2 * o.g); r.hz = r.hzPipe + r.hzNoz;
        r.hzIn = o.zi * r.v1 * r.v1 / (2 * o.g); r.hzFr = lam * Lp / o.d * r.v1 * r.v1 / (2 * o.g); r.hzBV = o.zbv * r.v1 * r.v1 / (2 * o.g);
        r.Q = vo * S2; r.eta = (E - r.hz) / E;
        /* a diffuser recovers pressure: the pressure at the inlet less the pressure at the outlet of a level cone, below zero for a diffuser */
        r.rec = cone ? o.rho * (vo * vo - r.v1 * r.v1) / 2 + o.rho * o.g * r.hzNoz : 0;
        r.Pp = r.Q * o.dp; r.Ph = r.Q * o.rho * o.g * o.H; r.Pin = r.Q * o.rho * o.g * E; r.Po = o.rho * r.Q * vo * vo / 2; r.Pz = r.Pin - r.Po;
        return r;
    }
    /* a line of pipes in series from a tank. o: H, dp, v0 (speed of the level), ReCr, method, parts [{L, d, rise, z (local losses),
       k, th (cone angle into this part)}], zi (inlet), rho, g, nu */
    function pipeline(o) {
        var P = o.parts, n = P.length, S = P.map(function (p) { return Math.PI * p.d * p.d / 4; }), So = S[n - 1];
        var E = o.v0 * o.v0 / (2 * o.g) + o.dp / (o.rho * o.g) + o.H, r = { E: E };
        if (P.some(function (p) { return rough(p.k, p.d, o.method) === 'bad'; })) { r.err = ROUGHERR; r.rough = true; return r; }
        r.wide = P.some(function (p) { return rough(p.k, p.d, o.method) === 'wide'; });
        if (!(E > 0)) { r.err = 'The level and the pressures give no head to drive the flow: raise the level or the pressure above it.'; return r; }
        for (var q = 0; q < n; q++) { if (Math.abs(P[q].rise) > P[q].L * (1 + 1e-9)) { r.badRise = q + 1; r.err = 'A pipe cannot rise or fall by more than its length.'; return r; } }
        /* the inlet of the first pipe above the outlet of the last, with the half height of its opening. A tank feeds the line only while its level stands above the opening */
        var zi = -P.reduce(function (s, p) { return s + p.rise; }, 0), hi = P[0].d / 2 * Math.sqrt(Math.max(0, 1 - Math.pow(P[0].rise / P[0].L, 2)));
        r.inlet = { z: zi, low: zi - hi, high: zi + hi, cover: o.H - zi - hi }; r.dry = o.H <= r.inlet.low + 1e-9; r.part = !r.dry && o.H < r.inlet.high - 1e-9;
        if (r.dry) { r.err = 'dry'; return r; }
        var zt = P.map(function (p, i) { return i === 0 ? o.zi : changeZeta(S[i - 1], S[i], p.th); });
        var lam = P.map(function () { return 0.02; });
        function sumAt(vo) {
            var sum = 1;
            for (var i = 0; i < n; i++) {
                var v = vo * So / S[i];
                lam[i] = lambda(v * P[i].d / o.nu, P[i].k, P[i].d, o.ReCr, o.method);
                sum += (zt[i] + P[i].z + lam[i] * P[i].L / P[i].d) * Math.pow(So / S[i], 2);
            }
            return sum;
        }
        var vo = outletSpeed(sumAt, E, o.g).v, have = sumAt(vo), need = 2 * o.g * E / (vo * vo);
        if (Math.abs(have - need) > 1e-6 * need) {
            /* the head falls inside a laminar–turbulent jump: the pipes at the critical Reynolds number take the friction that
               balances it, between their laminar and turbulent values */
            r.transition = true;
            var at = [], gap = Infinity;
            P.forEach(function (p, i) { gap = Math.min(gap, Math.abs(vo * So / S[i] * p.d / o.nu - o.ReCr)); });
            P.forEach(function (p, i) { if (Math.abs(vo * So / S[i] * p.d / o.nu - o.ReCr) <= gap * (1 + 1e-6) + 1e-9) { at.push(i); } });
            var wsum = 0; at.forEach(function (i) { wsum += P[i].L / P[i].d * Math.pow(So / S[i], 2); });
            var dl = wsum > 0 ? (need - have) / wsum : 0;
            at.forEach(function (i) { lam[i] = Math.max(0, lam[i] + dl); });
        }
        r.vo = vo; r.Q = vo * So;
        /* the heights of each part from the outlet back */
        var zEnd = [], zz = 0;
        for (var j = n - 1; j >= 0; j--) { zEnd[j] = zz; zz -= P[j].rise; }
        var x = 0, Eh = E, rows = [], line = [];
        for (var k = 0; k < n; k++) {
            var vk = r.Q / S[k], hv = vk * vk / (2 * o.g), z1 = zEnd[k] - P[k].rise, z2 = zEnd[k];
            var hIn = (zt[k] + P[k].z) * hv, hF = lam[k] * P[k].L / P[k].d * hv;
            line.push({ x: x, E: Eh, p: o.p2 + o.rho * o.g * (Eh - hv - z1 - 0), z: z1, pre: true });
            Eh -= hIn;
            var pS = o.p2 + o.rho * o.g * (Eh - hv - z1);
            line.push({ x: x, E: Eh, p: pS, z: z1 });
            Eh -= hF; x += P[k].L;
            var pE = o.p2 + o.rho * o.g * (Eh - hv - z2);
            line.push({ x: x, E: Eh, p: pE, z: z2 });
            rows.push({ v: vk, Re: vk * P[k].d / o.nu, lam: lam[k], zt: zt[k], hIn: hIn, hF: hF, pS: pS, pE: pE, z1: z1, z2: z2, S: S[k] });
        }
        r.rows = rows; r.line = line; r.hz = rows.reduce(function (s, q) { return s + q.hIn + q.hF; }, 0);
        r.eta = (E - r.hz) / E; r.pMin = Math.min.apply(null, line.map(function (q) { return q.p; }));
        r.Pin = r.Q * o.rho * o.g * E; r.Po = o.rho * r.Q * vo * vo / 2; r.Pz = r.Pin - r.Po; r.Pp = r.Q * o.dp; r.Ph = r.Q * o.rho * o.g * o.H; r.Pv = o.rho * r.Q * o.v0 * o.v0 / 2;
        return r;
    }
    /* the saturation pressure of water (Pa, absolute) by the IAPWS-IF97 equation, from 0 °C over the whole range of the temperature input.
       Seawater of 35 g/kg stands about 1.9 % lower. NaN for the other liquids */
    var PS = [0, 1167.0521452767, -724213.16703206, -17.073846940092, 12020.82470247, -3232555.0322333, 14.91510861353, -4823.2657361591, 405113.40542057, -0.23855557567849, 650.17534844798];
    function psatW(T) {
        var k = Math.max(0.01, T) + 273.15, x = k + PS[9] / (k - PS[10]), a = x * x + PS[1] * x + PS[2], b = PS[3] * x * x + PS[4] * x + PS[5], c = PS[6] * x * x + PS[7] * x + PS[8];
        return 1e6 * Math.pow(2 * c / (-b + Math.sqrt(b * b - 4 * a * c)), 4);
    }
    function vapour(i, T) { var k = FLUIDS[i] && FLUIDS[i][6]; return k === 'w' || k === 's' ? psatW(T) * (k === 's' ? 0.981 : 1) : NaN; }
    /* ── water hammer. o: E (pipe), nu (its Poisson's ratio), d, t, L, v1, v2, tc, K, rho, p0 (gauge pressure in the pipe before),
       pat (atmospheric pressure), pv (vapour pressure, absolute) ── */
    var PIPEMAT = [['Steel', 206, 0.3], ['Cast iron, ordinary', 60, 0.26], ['Cast iron, good grade', 120, 0.26], ['Aluminium', 70, 0.33], ['Copper', 117, 0.34], ['Ductile iron', 169, 0.28], ['Concrete', 30, 0.2], ['PVC', 3, 0.4], ['Polyethylene, HDPE', 0.9, 0.46]];
    function hammer(o) {
        var r = {}, Dout = o.d + 2 * o.t;
        r.a0 = Math.sqrt(o.K / o.rho);
        r.thin = o.t / o.d <= 0.1;
        /* an elastic wall free to stretch along its length (Lamé, as Wylie and Streeter give it): c tends to 1 for a thin wall */
        var nu = isFinite(o.nu) ? o.nu : 0.3;
        r.c = 2 * (o.t / o.d) * (1 + nu) + o.d / (o.d + o.t);
        r.a = r.a0 / Math.sqrt(1 + (o.K / o.E) * (o.d / o.t) * r.c);
        r.dv = o.v1 - o.v2;
        r.T = 2 * o.L / r.a; r.T0 = 2 * o.L / r.a0;
        r.sudden = o.tc <= r.T;
        r.dp = r.sudden ? o.rho * r.a * r.dv : 2 * o.rho * o.L * r.dv / o.tc;
        r.dpRigid = o.tc <= r.T0 ? o.rho * r.a0 * r.dv : 2 * o.rho * o.L * r.dv / o.tc;
        r.dpJ = o.rho * r.a * r.dv;
        r.p = o.p0 + r.dp;
        /* the pressures against a vacuum: before, in the first wave, and in the swing the other way when the wave comes back from the
           tank, at most as far below the pressure before as the first was above it. A liquid column holds only above its vapour
           pressure: below it the liquid parts from itself and neither the wave nor its stresses are those of a full pipe */
        var pat = o.pat >= 0 ? o.pat : 101325, pv = o.pv >= 0 ? o.pv : 0;
        r.abs0 = o.p0 + pat; r.abs = r.p + pat; r.absBack = o.p0 - Math.abs(r.dp) + pat; r.pv = pv;
        r.dry = r.abs0 < pv;                                              /* not a liquid before the change: no wave to work out */
        r.parted = r.dry || r.abs < pv; r.partsBack = !r.parted && r.absBack < pv;
        /* the stresses at the bore by Lamé (closed ends) for every wall, with the mean hoop stress p d ÷ 2t beside them */
        var ri2 = o.d * o.d / 4, ro2 = Dout * Dout / 4;
        r.sc = r.parted ? NaN : r.p * (ro2 + ri2) / (ro2 - ri2); r.sl = r.parted ? NaN : r.p * ri2 / (ro2 - ri2); r.sm = r.parted ? NaN : r.p * o.d / (2 * o.t);
        var m = o.rho * Math.PI * o.d * o.d / 4 * o.L;
        r.Ek = 0.5 * m * (o.v1 * o.v1 - o.v2 * o.v2);                   /* the kinetic energy taken out of the liquid */
        r.Ew = 0.5 * m * r.dv * r.dv;                                     /* the energy the full surge stores in the liquid and the wall */
        return r;
    }
    window.FLUID = { FLUIDS: FLUIDS, props: props, LAMBDA: LAMBDA, lambda: lambda, rough: rough, ROUGHERR: ROUGHERR, ROUGH: ROUGH, plane: plane, accel: accel, rotate: rotate, muRe: muRe, small: small, large: large,
        freeze: freeze, KC: KC, WEIRM: WEIRM, rectWeir: rectWeir, drowned: drowned, vWeir: vWeir, inletZeta: inletZeta, bendZeta: bendZeta, changeZeta: changeZeta, nozzlePipe: nozzlePipe,
        pipeline: pipeline, PIPEMAT: PIPEMAT, vapour: vapour, hammer: hammer };
})();
