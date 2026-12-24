/* shaft.js – the Stepped Shaft page: the calculation and drawings. */
/* ── Calculation ── a shaft on two bearings: section properties, stress raisers, bearing loads, shear force, bending
   moment, slope and deflection in two planes, torque and twist, axial force, static and fatigue safety factor, and critical
   speed. The shaft is cut into at least 5,000 slices along its length, more where loads lie close together. Inside it works in mm, N, N·mm, MPa and kg; loads come in
   N and N·m (moments and torques), masses in kg, and the results go out in mm, N, N·m, MPa, degrees and kg.
   Planes: XZ holds the weight (gravity acts along −z), XY is square to it. A force at angle 0° acts along +z, at 90°
   along +y. */
(function () {
    'use strict';
    /* Tables, each row starting with the value it holds from (looked up as the last row at or below the value):
       q        notch sensitivity by tensile strength Rm, for the five material groups
       sizeB    size factor in bending by diameter (mm), for the five groups; sizeT the same in torsion
       surf     surface factor by Rm, for the eight finishes
       notchC, notchB, notchT   fatigue notch factor by Rm in tension, bending and torsion, for the stress raiser kinds
                1 to 9 (1 being your own, always 1), then the most that a groove may have
       hole     the share of area, second moment, section modulus and polar moment left by a cross hole, by d/D (first row)
       alfa0    the ratio α0 by the way torsion varies (row) and the way bending varies (column)
       prelim   the allowed shear stress (MPa) for a first estimate of the diameter, by material class and load */
    var T = {"q":[[100.0,0.4,0.4,0.4,0.2,0.3],[200.0,0.4,0.4,0.4,0.23,0.35],[300.0,0.4,0.4,0.4,0.26,0.4],[400.0,0.4,0.4,0.4,0.3,0.45],[500.0,0.45,0.45,0.45,0.3,0.5],[600.0,0.45,0.45,0.45,0.3,0.5],[700.0,0.45,0.45,0.45,0.3,0.5],[800.0,0.5,0.5,0.5,0.3,0.5],[900.0,0.6,0.6,0.6,0.3,0.5],[1000.0,0.7,0.7,0.7,0.3,0.5],[1100.0,0.8,0.8,0.8,0.3,0.5],[1200.0,0.9,0.9,0.9,0.3,0.5],[1300.0,0.95,0.95,0.95,0.3,0.5],[1400.0,0.95,0.95,0.95,0.3,0.5],[1500.0,0.95,0.95,0.95,0.3,0.5]],"sizeB":[[0.0,1.0,1.0,1.0,1.0,1.0],[10.0,1.0,1.0,1.0,1.0,1.0],[20.0,0.95,0.86,0.86,0.86,1.0],[30.0,0.91,0.8,0.8,0.8,1.0],[40.0,0.88,0.75,0.75,0.75,1.0],[50.0,0.84,0.71,0.71,0.71,1.0],[60.0,0.8,0.69,0.69,0.69,1.0],[70.0,0.78,0.68,0.68,0.68,1.0],[80.0,0.76,0.67,0.67,0.67,1.0],[100.0,0.73,0.64,0.64,0.64,1.0],[120.0,0.7,0.62,0.62,0.62,1.0],[150.0,0.68,0.61,0.61,0.61,1.0],[1000.0,0.6,0.54,0.54,0.54,1.0]],"sizeT":[[0.0,1.0,1.0,1.0,1.0,1.0],[10.0,1.0,1.0,1.0,1.0,1.0],[20.0,0.91,0.91,0.91,0.91,1.0],[30.0,0.86,0.86,0.86,0.86,1.0],[40.0,0.81,0.81,0.81,0.81,1.0],[50.0,0.78,0.78,0.78,0.78,1.0],[60.0,0.76,0.76,0.76,0.76,1.0],[70.0,0.74,0.74,0.74,0.74,1.0],[80.0,0.73,0.73,0.73,0.73,1.0],[100.0,0.72,0.72,0.72,0.72,1.0],[120.0,0.7,0.7,0.7,0.7,1.0],[150.0,0.68,0.68,0.68,0.68,1.0],[1000.0,0.6,0.6,0.6,0.6,1.0]],"surf":[[0.0,1.0,1.0,0.98,0.96,0.95,0.92,0.9,0.85],[100.0,1.0,0.99,0.97,0.97,0.94,0.9,0.87,0.8],[200.0,1.0,0.98,0.96,0.93,0.9,0.8,0.78,0.7],[400.0,1.0,0.96,0.92,0.88,0.83,0.75,0.68,0.58],[600.0,1.0,0.94,0.89,0.85,0.78,0.69,0.6,0.47],[800.0,1.0,0.92,0.87,0.82,0.76,0.66,0.55,0.37],[1000.0,1.0,0.92,0.86,0.79,0.73,0.63,0.48,0.28],[1200.0,1.0,0.91,0.85,0.78,0.72,0.59,0.4,0.22],[1400.0,1.0,0.91,0.85,0.78,0.71,0.57,0.35,0.2]],"notchC":[[0.0,1.0,1.0,1.0,1.6,1.6,1.4,1.3,1.05,1.1,2.0],[200.0,1.0,1.2,1.1,1.8,1.8,1.6,1.45,1.1,1.2,2.1],[300.0,1.0,1.35,1.2,1.95,1.95,1.8,1.6,1.15,1.3,2.2],[400.0,1.0,1.51,1.3,2.1,1.41,2.1,1.75,1.2,1.45,2.3],[500.0,1.0,1.64,1.38,2.25,1.43,2.4,2.0,1.3,1.78,2.4],[600.0,1.0,1.76,1.46,2.36,1.46,2.6,2.2,1.4,1.96,2.5],[700.0,1.0,1.89,1.54,2.45,1.49,2.9,2.4,1.5,2.2,2.6],[800.0,1.0,2.01,1.62,2.55,1.52,3.1,2.6,1.6,2.32,2.75],[900.0,1.0,2.14,1.64,2.67,1.55,3.5,2.8,1.8,2.47,2.83],[1000.0,1.0,2.26,1.77,2.7,1.58,3.8,3.1,1.9,2.61,3.0],[1100.0,1.0,2.38,1.86,2.75,1.59,4.1,3.4,2.1,2.75,3.1],[1200.0,1.0,2.5,1.92,2.8,1.6,4.4,3.7,2.3,2.9,3.2]],"notchB":[[0.0,1.0,1.0,1.0,1.6,1.6,1.4,1.3,1.05,1.1,2.0],[200.0,1.0,1.2,1.1,1.8,1.8,1.6,1.45,1.1,1.2,2.1],[300.0,1.0,1.35,1.2,1.95,1.95,1.8,1.6,1.15,1.3,2.2],[400.0,1.0,1.51,1.3,2.1,1.41,2.1,1.75,1.2,1.45,2.3],[500.0,1.0,1.64,1.38,2.25,1.43,2.4,2.0,1.3,1.78,2.4],[600.0,1.0,1.76,1.46,2.36,1.46,2.6,2.2,1.4,1.96,2.5],[700.0,1.0,1.89,1.54,2.45,1.49,2.9,2.4,1.5,2.2,2.6],[800.0,1.0,2.01,1.62,2.55,1.52,3.1,2.6,1.6,2.32,2.75],[900.0,1.0,2.14,1.64,2.67,1.55,3.5,2.8,1.8,2.47,2.83],[1000.0,1.0,2.26,1.77,2.7,1.58,3.8,3.1,1.9,2.61,3.0],[1100.0,1.0,2.38,1.86,2.75,1.59,4.1,3.4,2.1,2.75,3.1],[1200.0,1.0,2.5,1.92,2.8,1.6,4.4,3.7,2.3,2.9,3.2]],"notchT":[[0.0,1.0,1.0,1.0,1.1,1.1,1.0,1.0,1.0,1.0,1.5],[200.0,1.0,1.05,1.05,1.15,1.15,1.04,1.0,1.0,1.0,1.6],[300.0,1.0,1.1,1.1,1.25,1.25,1.17,1.04,1.0,1.0,1.7],[400.0,1.0,1.2,1.2,1.35,1.35,1.365,1.1375,1.0,1.0,1.8],[500.0,1.0,1.37,1.37,1.45,1.45,1.56,1.3,1.0,1.0,1.86],[600.0,1.0,1.54,1.54,1.55,1.55,1.69,1.43,1.0,1.0,1.94],[700.0,1.0,1.71,1.71,1.6,1.6,1.885,1.56,1.0,1.0,2.02],[800.0,1.0,1.88,1.88,1.65,1.65,2.015,1.69,1.04,1.0,2.1],[900.0,1.0,2.05,2.05,1.7,1.7,2.275,1.82,1.17,1.0,2.15],[1000.0,1.0,2.22,2.22,1.72,1.72,2.47,2.015,1.235,1.0,2.23],[1100.0,1.0,2.32,2.32,1.73,1.73,2.665,2.21,1.365,1.0,2.3],[1200.0,1.0,2.39,2.39,1.75,1.75,2.86,2.405,1.495,1.0,2.4]],"hole":[[0.0,0.1,0.2,0.3,0.4,0.5,0.6,0.7,0.8,0.9,1.0],[1.0,0.87,0.74,0.62,0.5,0.39,0.28,0.19,0.1,0.04,0.0],[1.0,0.83,0.66,0.51,0.37,0.25,0.15,0.08,0.03,0.006,0.0],[1.0,0.83,0.66,0.49,0.37,0.26,0.17,0.1,0.045,0.01,0.0],[1.0,0.91,0.82,0.73,0.63,0.52,0.42,0.29,0.17,0.07,0.0]],"alfa0":[[1.0,0.8,0.7],[1.15,1.0,0.85],[1.3,1.15,1.0]],"prelim":[[40.0,20.0,10.0],[56.0,28.0,14.0],[80.0,40.0,20.0]]};
    var PI = Math.PI, GRAVITY = 9.81, SLICES = 5000, OUT_STEP = 5;
    /* the stress raiser kinds by number; keyways and splines also take away some of the stiffness */
    var KINDS = [null, 'own', 'key', 'key', 'spline', 'spline', 'press', 'press', 'press', 'thread', 'spline', 'key'];
    var CUT = { key: { A: 0.97, I: 0.92, Z: 0.92, J: 0.95 }, spline: { A: 0.95, I: 0.9, Z: 0.9, J: 0.9 } };
    /* material groups: density, E and G (MPa), the range and a typical Rm, yield ÷ Rm (re, at most remax), the fully reversed
       fatigue limits ÷ Rm in tension (c), bending (cb) and torsion (ct), and the yield in bending (reb) and in shear (res) ÷
       the yield. steel: worked out to DIN 743, with its limits of 0.4, 0.5 and 0.3 and its static support factor of 1.2 in
       bending and in torsion, 1 with a hard surface (hard, with the breaking strength of that surface) */
    var S3 = Math.sqrt(3), RZ = [1, 1.6, 6.3, 12.5, 25, 100, 200, 200];      /* the average peak-to-valley height, in µm, of the eight finishes */
    var MATS = [
        { name: 'Structural steel', steel: 1, rho: 7850, E: 210000, G: 80000, rmin: 350, rmax: 700, rm: 400, re: 0.58, remax: 360, c: 0.4, cb: 0.5, ct: 0.3, reb: 1.2, res: 1.2 / S3 },
        { name: 'Quenched and tempered steel', steel: 2, rho: 7850, E: 210000, G: 80000, rmin: 500, rmax: 1300, rm: 700, re: 0.65, c: 0.4, cb: 0.5, ct: 0.3, reb: 1.2, res: 1.2 / S3 },
        { name: 'Case-hardened steel', steel: 3, hard: 2300, rho: 7850, E: 210000, G: 80000, rmin: 500, rmax: 1200, rm: 1000, re: 0.6, c: 0.4, cb: 0.5, ct: 0.3, reb: 1, res: 1 / S3 },
        { name: 'Grey cast iron', rho: 7200, E: null, G: null, rmin: 100, rmax: 350, rm: 200, re: 0.6, c: 0.25, cb: 0.42, reb: 1.3, ct: 0.4, res: 0.6 },
        { name: 'Light alloys', rho: 2800, E: 73000, G: 27400, rmin: 100, rmax: 450, rm: 300, re: 0.7, c: 0.3, cb: 0.4, reb: 1.3, ct: 0.25, res: 0.6 },
        { name: 'Nitrided steel', steel: 6, hard: 1700, rho: 7850, E: 210000, G: 80000, rmin: 800, rmax: 1000, rm: 1000, re: 0.75, c: 0.4, cb: 0.5, ct: 0.3, reb: 1, res: 1 / S3 }
    ];
    /* the steels of DIN 743-3:2012 with its corrigendum of 2014: name, tensile and yield strength of the test bar (MPa), material
       group, and 1 for a case hardening steel with chromium, nickel and molybdenum, whose core loses less strength with size */
    var STEELS = [['S235JR', 360, 235, 1], ['S275JR', 410, 275, 1], ['E295', 470, 295, 1], ['S355J0', 470, 355, 1], ['E335', 570, 335, 1], ['E360', 670, 360, 1],
        ['S275N', 370, 275, 1], ['S355N', 470, 355, 1], ['S420N', 520, 420, 1], ['S460N', 550, 460, 1],
        ['C22', 500, 340, 2], ['C25', 550, 370, 2], ['C30', 600, 400, 2], ['C35', 630, 430, 2], ['C40', 650, 460, 2], ['C45', 700, 490, 2], ['C50', 750, 520, 2], ['C60', 850, 580, 2],
        ['46Cr2', 900, 650, 2], ['41Cr4', 1000, 800, 2], ['34CrMo4', 1000, 800, 2], ['42CrMo4', 1100, 900, 2], ['50CrMo4', 1100, 900, 2], ['36CrNiMo4', 1100, 900, 2],
        ['30CrNiMo8', 1250, 1050, 2], ['34CrNiMo6', 1200, 1000, 2],
        ['C10E', 500, 310, 3], ['17Cr3', 800, 545, 3], ['16MnCr5', 1000, 695, 3], ['20MnCr5', 1200, 850, 3], ['18MoCrS4', 1100, 775, 3], ['18CrNiMo7-6', 1200, 850, 3, 1],
        ['31CrMo12', 1000, 800, 6], ['31CrMoV9', 1000, 800, 6], ['15CrMoV5-9', 900, 750, 6], ['34CrAlMo5', 800, 600, 6], ['34CrAlNi7', 850, 650, 6]];
    /* the last row of a table whose first value is at most x, and its value in column col (1 being the first) */
    function lookup(table, x, col) {
        var k = -1;
        for (var i = 0; i < table.length; i++) { if (table[i][0] <= x) { k = i; } else { break; } }
        return k < 0 ? NaN : table[k][col - 1];
    }
    /* straight-line interpolation in a table, carried on past its ends */
    function interpolate(xs, ys, x) {
        var n = xs.length, k;
        if (x <= xs[0]) { return ys[0] - (ys[1] - ys[0]) / (xs[1] - xs[0]) * (xs[0] - x); }
        for (k = 0; k < n - 1; k++) { if (x < xs[k + 1]) { return ys[k] + (ys[k + 1] - ys[k]) / (xs[k + 1] - xs[k]) * (x - xs[k]); } }
        return ys[n - 1] + (ys[n - 1] - ys[n - 2]) / (xs[n - 1] - xs[n - 2]) * (x - xs[n - 1]);
    }
    function holeShare(dD, row) { return interpolate(T.hole[0], T.hole[row], dD); }

    /* The values of a material group for a tensile strength Rm (MPa), with the yield strength Re when it is known; grey cast iron's E rises with Rm */
    function material(group, Rm, Rk) {
        var m = MATS[group - 1], E = m.E === null ? 89000 + (Rm - 100) * 200 : m.E, G = m.G === null ? E / 2.4 : m.G, Re = Rk > 0 ? Rk : Math.min(m.re * Rm, m.remax || Infinity);
        return { Rm: Rm, Re: Re, Reb: m.reb * Re, Res: m.res * Re, ReC: m.c * Rm, RebC: m.cb * Rm, ResC: m.ct * Rm, E: E, G: G, rho: m.rho };
    }

    /* ── DIN 743:2012 ── the factors of Part 2, the safety factors of Part 1 and the limited life of Part 4 */
    var lg = Math.log10, LG20 = lg(20);
    function drop(d, k, d0, dEnd, end) { return d <= d0 ? 1 : d < dEnd ? 1 - k * lg(d / d0) : end; }
    /* K1, the loss of strength with the diameter d at heat treatment, for the tensile (B) and the yield strength (S). The equation for
       quenched and tempered steel is taken with d ÷ 16 mm, as in the worked examples of Supplement 1 and as its end value of 0.67 asks */
    function sizeK1(group, nimo, d) {
        if (group === 1) { return { B: drop(d, 0.23, 100, 300, 0.89), S: drop(d, 0.26, 32, 300, 0.75) }; }
        if (group === 6) { return { B: drop(d, 0.23, 100, 300, 0.89), S: drop(d, 0.23, 100, 300, 0.89) }; }
        if (group === 3 && !nimo) { return { B: drop(d, 0.41, 16, 150, 0.6), S: drop(d, 0.41, 16, 150, 0.6) }; }
        return { B: drop(d, 0.26, 16, 300, 0.67), S: nimo ? drop(d, 0.26, 16, 300, 0.67) : drop(d, 0.34, 16, 300, 0.57) };
    }
    function sizeLg(d) { return Math.min(1, Math.max(0, lg(d / 7.5) / LG20)); }
    function sizeK2(d) { return 1 - 0.2 * sizeLg(d); }                    /* bending and torsion; 1 in tension */
    function sizeK3(d, a) { return 1 - 0.2 * lg(Math.max(1, a)) * sizeLg(d); }
    function rough(Rz, sB) { return Rz <= 1 ? 1 : Math.min(1, 1 - 0.22 * lg(Rz) * (lg(Math.min(2000, sB) / 20) - 1)); }      /* KF in tension and bending */
    function roughT(k) { return 0.575 * k + 0.425; }                       /* KF in torsion */
    /* KV of a hard surface, the lower values of Table 4 and 1 over 40 mm. beta: the notch factor when it comes from tests on soft bars, else 0 */
    function hardKV(group, d, beta) {
        if (group !== 3 && group !== 6) { return 1; }
        var a = d <= 25 ? (group === 3 ? 1.2 : 1.15) : d <= 40 ? 1.1 : 1, b = d <= 25 ? 1.5 : d <= 40 ? 1.2 : 1;
        return beta > b ? b : a;
    }
    /* The factors of a notch: a the stress concentration factor and b the fatigue notch factor in tension c, bending b and torsion t; kf
       the roughness factor when it is not that of the plain shaft; test, from tests on soft bars; ring, when it runs right round.
       o: d the shaft at the notch, D beside it, t the depth, r the radius, m the width of the groove, h a cross hole.
       v: sB and sS the strengths of the shaft, group, Rz, q the reader's own notch sensitivity, size false to leave the size out */
    function notch(kind, o, v) {
        var d = o.d, r = o.r, t = o.t, a, G, s = v.sB / 1000, b, dK;
        function soft(al, g) {                                         /* β = α ÷ n */
            if (v.q > 0) { return Math.max(1, 1 + (al - 1) * v.q); }
            return Math.max(1, al / (1 + Math.sqrt(g) * Math.pow(10, v.group === 3 || v.group === 6 ? -0.7 : -(0.33 + v.sS / 712))));
        }
        function known(al, g, ring) { return { a: al, b: { c: soft(al.c, g.c), b: soft(al.b, g.b), t: soft(al.t, g.t) }, ring: ring }; }
        if (kind === 'step' || kind === 'neck') {
            var al = function (A, B, C, z) { return t > 0 ? Math.min(6, 1 + 1 / Math.sqrt(A * r / t + 2 * B * r / d * Math.pow(1 + 2 * r / d, 2) + (C ? C * Math.pow(r / t, z) * d / o.D : 0))) : 1; };
            var phi = d / o.D > 0.67 ? 1 / (4 * Math.sqrt(t / r) + 2) : 0, st = kind === 'step', g = (st ? 2.3 : 2) * (1 + phi) / r;
            a = st ? { c: al(0.62, 3.5), b: al(0.62, 5.8, 0.2, 3), t: al(3.4, 19, 1, 2) } : { c: al(0.22, 1.37), b: al(0.2, 2.75), t: al(0.7, 10.3) };
            return known(a, { c: g, b: g, t: (st ? 1.15 : 1) / r }, true);
        }
        if (kind === 'hole') {
            var x = o.h / d, rh = o.h / 2;
            a = { c: 3 - x, b: 3 + 1.4 * x - 2.8 * Math.sqrt(x), t: 2.023 - 1.125 * Math.sqrt(x) };
            return known(a, { c: 2.3 / rh, b: 2.3 / rh + 2 / d, t: 1.15 / rh + 2 / d }, false);
        }
        function tested(bK, dBK, kf, ring, cap) {                      /* from tests on bars of dBK, turned to the diameter d with K3 */
            var out = {};
            ['c', 'b', 't'].forEach(function (k) { var y = Math.max(1, bK[k]); out[k] = v.size === false ? y : y * sizeK3(dBK, y) / sizeK3(d, y); if (cap) { out[k] = Math.min(cap[k], out[k]); } });
            return { a: out, b: out, kf: kf, test: true, ring: ring };
        }
        var cut20 = Math.min(1, rough(v.Rz, v.sB) / rough(20, v.sB)), cut20T = Math.min(1, roughT(rough(v.Rz, v.sB)) / roughT(rough(20, v.sB)));
        if (kind === 'ring') {                                         /* a groove with square corners for a retaining ring */
            var rho = Math.pow(10, -(0.514 + 0.00152 * v.sS)), rs = r + 2.9 * rho, rt = r + rho, wide = o.m / t >= 1.4 ? 1 : 1.08 * Math.pow(o.m / t, -0.2);
            return tested({ c: 0.9 * (1.27 + 1.17 * Math.sqrt(t / rs)) * wide, b: 0.9 * (1.14 + 1.08 * Math.sqrt(t / rs)) * wide, t: (1.48 + 0.45 * Math.sqrt(t / rt)) * wide }, 30, { s: cut20, t: cut20T }, true, { c: 4, b: 4, t: 2.5 });
        }
        if (kind === 'thread') {                                       /* as one V-notch of 60° */
            b = 0.923 * s + 0.985; return tested({ c: 1.09 * s + 1.074, b: b, t: 0.8 * b }, 15, { s: cut20, t: cut20T }, true);
        }
        if (kind === 'key' || kind === 'keys') { b = 3 * Math.pow(s, 0.38); dK = kind === 'keys' ? 1.15 : 1; return tested({ c: b * dK, b: b * dK, t: Math.max(0.56 * b + 0.1, interpolate(KEYT[0], KEYT[1], Math.min(1.2, Math.max(0.4, s)))) * dK }, 40, { s: 1, t: 1 }, false); }
        if (kind === 'press') { b = 2.7 * Math.pow(s, 0.43); return tested({ c: b, b: b, t: 0.65 * b }, 40, { s: 1, t: 1 }, false); }
        if (kind === 'spline' || kind === 'serration' || kind === 'involute') {
            var e = v.group === 3 ? 0 : Math.exp(0.42 * s * s) - 1, kb = kind === 'spline' ? 0.45 : kind === 'serration' ? 0.65 : 0.49;
            var out = tested({ c: 1 + kb * e, b: 1 + kb * e, t: 1 + (kind === 'involute' ? 0.75 : 1) * e }, 29, { s: 1, t: 1 }, false);
            if (v.group === 3) { out.kv = 1; }
            return out;
        }
        return { a: { c: o.c, b: o.b, t: o.t3 }, b: { c: o.c, b: o.b, t: o.t3 }, ring: false };     /* the reader's own factors */
    }
    var KEYT = [[0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1, 1.1, 1.2], [1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 1.8, 1.9, 2]];      /* a keyway in torsion, Table 1: up to 5% above the equation given with it, so the larger counts */
    /* The share used of the endurable amplitude, σa ÷ σADK. a the amplitude, m the equivalent mean stress, W the fully reversed limit and
       F the yield point of the part, sB its tensile strength, rise false when the mean stays as the load rises (load case 1), life the
       factor of a limited life */
    function used(a, m, W, F, sB, rise, life) {
        if (!(a > 1e-9)) { return 0; }
        var psi = W / (2 * sB - W), A = rise ? W / (1 + psi * m / a) : W - psi * m, Y = rise ? F / (1 + m / a) : F - m;
        A = Math.min(A * life, Y);
        return A > 0 ? a / A : 1e6;
    }
    function yieldGain(a) { return a <= 1.5 ? 1 : a <= 2 ? 1.05 : a <= 3 ? 1.1 : 1.15; }      /* γF */
    /* the breaking of a hard surface, Part 1, 5.1.2 */
    function crack(sn, sb, tt, a, R) { var x = (a.c * sn + a.b * sb) / R, y = 2 * a.t * tt / R; return 1 / Math.max(1e-6, 0.5 * (x + Math.sqrt(x * x + y * y))); }

    /* A first estimate of the diameter (mm): P kW, n rpm, load 1-3 (steady torque; with bending; changing), class 1-3 */
    function prelim(P, n, load, cls) { var tau = T.prelim[cls - 1][load - 1]; return 365 * Math.cbrt(P / n / tau); }

    /* ── The shaft's sections: each with its start S, length L, outside diameter Da to Db, bore da to db and the fillet
       radius R at its right end; the valid ones from the left (null when the first is not) ── */
    function sections(list) {
        var out = [], S = 0;
        for (var i = 0; i < list.length; i++) {
            var s = list[i] || {};
            if (!(s.L > 0 && s.Da > 0 && s.Db > 0)) { break; }
            out.push({ S: S, L: s.L, Da: s.Da, Db: s.Db, da: s.da || 0, db: s.db || 0, R: s.R || 0 });
            S += s.L;
        }
        return out.length ? out : null;
    }
    function sectionAt(secs, x) {                                      /* on a step, the section to the left */
        for (var i = 0; i < secs.length; i++) { if (x <= secs[i].S + secs[i].L) { return secs[i]; } }
        return secs[secs.length - 1];
    }
    function outsideAt(secs, x) { var s = sectionAt(secs, x); return s.Da + (s.Db - s.Da) * (x - s.S) / s.L; }
    function boreAt(secs, x) { var s = sectionAt(secs, x); return s.da + (s.db - s.da) * (x - s.S) / s.L; }

    /* ── Stress raisers: where each runs (s to e), its fatigue notch factors in tension c, bending b and torsion t, and
       what it takes from the section. With v, the strengths for DIN 743, each also has its notch, n, to that standard ── */
    function raisers(st, secs, Rm, q, v) {
        var out = [], rmin = 0.05, SPL = { 4: ['spline', 0.85], 10: ['serration', 0.9], 5: ['involute', 0.9], 9: ['thread', 0.85] };      /* the root of a spline or thread as a share of its outside, when it is not given */
        function beta(alpha) { return isFinite(alpha) ? Math.max(1, 1 + (alpha - 1) * q) : 1; }
        (st.holes || []).forEach(function (h) {                         /* a cross hole of diameter d at X */
            if (!(h.X > 0 && h.d > 0)) { return; }
            var r = h.d / outsideAt(secs, h.X);
            if (v) { out.push({ s: h.X - h.d / 2, e: h.X + h.d / 2, kind: 'hole', d: h.d, n: notch('hole', { d: outsideAt(secs, h.X), h: h.d }, v) }); return; }
            out.push({ s: h.X - h.d / 2, e: h.X + h.d / 2, kind: 'hole', d: h.d,
                c: beta(3 - r), b: beta(1.4 * r + 3 - 2.8 * Math.sqrt(r)), t: beta(2.023 - 1.125 * Math.sqrt(r)) });
        });
        var cap = [lookup(T.notchC, Rm, 11), lookup(T.notchB, Rm, 11), lookup(T.notchT, Rm, 11)];
        (st.necks || []).forEach(function (n) {                         /* a groove to diameter d at X, radius r */
            if (!(n.X > 0 && n.d > 0)) { return; }
            var D = outsideAt(secs, n.X), d = n.d, t = (D - d) / 2, r = Math.max(rmin, n.r || 0);
            function alpha(A, B) { return t > 0 ? 1 + 1 / Math.sqrt(A * r / t + 2 * B * r / d * Math.pow(1 + 2 * r / d, 2)) : NaN; }
            var w = t * (2 * r - t) < 0 ? 2 * r : Math.sqrt(t * (2 * r - t));      /* the width of the groove at the surface */
            if (n.m > 0) { w = n.m; }                                  /* a groove with square corners, m wide */
            if (v) { if (t > 0) { out.push({ s: n.X, e: n.X + w, kind: 'neck', d: d, n: notch(n.m > 0 ? 'ring' : 'neck', { D: D, d: d, t: t, r: r, m: n.m }, v) }); } return; }
            out.push({ s: n.X, e: n.X + w, kind: 'neck', d: d,
                c: Math.min(cap[0], beta(alpha(0.22, 1.37))), b: Math.min(cap[1], beta(alpha(0.2, 2.75))), t: Math.min(cap[2], beta(alpha(0.7, 10.3))) });
        });
        (st.notches || []).forEach(function (n) {                       /* keyways, splines, press fits, threads: from X over b */
            var k = n.type || 1;
            if (!(n.X > 0 && n.b > 0)) { return; }
            var own = k === 1, two = k === 11 ? 1.15 : 1;
            if (v) {
                var Do = outsideAt(secs, n.X + n.b / 2), root = SPL[k] ? (n.d > 0 && n.d <= Do ? n.d : Do * SPL[k][1]) : 0;
                out.push({ s: n.X, e: n.X + n.b, kind: KINDS[k], root: root, two: k === 11,
                    n: notch(own ? 'own' : SPL[k] ? SPL[k][0] : k === 11 ? 'keys' : KINDS[k] === 'key' ? 'key' : 'press', own ? { c: n.bc || 1, b: n.bb || 1, t3: n.bt || 1 } : { d: root || Do }, v) });
                return;
            }
            k = k === 10 ? 4 : k === 11 ? 2 : k;
            out.push({ s: n.X, e: n.X + n.b, kind: KINDS[k],
                c: own ? n.bc || 1 : two * lookup(T.notchC, Rm, k + 1), b: own ? n.bb || 1 : two * lookup(T.notchB, Rm, k + 1), t: own ? n.bt || 1 : two * lookup(T.notchT, Rm, k + 1) });
        });
        for (var i = 0; i + 1 < secs.length; i++) {                     /* the fillet at each step */
            var a = secs[i], nx = secs[i + 1], up = a.Db < nx.Da, D = up ? nx.Da : a.Db, d = up ? a.Db : nx.Da, r = Math.max(rmin, a.R), t = Math.abs(D - d) / 2;
            var alpha = function (A, B, C, z) { return t > 0 ? 1 + 1 / Math.sqrt(A * r / t + 2 * B * r / d * Math.pow(1 + 2 * r / d, 2) + C * Math.pow(r / t, z) * d / D) : NaN; };
            var xs = up ? nx.S - a.R : nx.S;
            if (v) { if (t > 0) { out.push({ s: xs, e: xs + a.R, kind: 'step', n: notch('step', { D: D, d: d, t: t, r: r }, v) }); } continue; }
            out.push({ s: xs, e: xs + a.R, kind: 'step', c: beta(alpha(0.62, 3.5, 0, 1)), b: beta(alpha(0.62, 5.8, 0.2, 3)), t: beta(alpha(3.4, 19, 1, 2)) });
        }
        return out;
    }

    /* ── The calculation ── */
    function calc(st) {
        var secs = sections(st.secs || []);
        if (!secs) { return null; }
        var last = secs[secs.length - 1], L = last.S + last.L, N = SLICES, i, k;
        /* every load, bearing, step and stress raiser must have a slice between it and the next one, so a short stretch between
           two of them is never lost: slices at most half the smallest gap, up to 200,000 of them */
        var marks = [st.R1, st.R2];
        secs.forEach(function (s) { marks.push(s.S, s.S + s.L); });
        (st.loads || []).forEach(function (l) { marks.push(l.X || 0); if (l.b > 0) { marks.push((l.X || 0) + l.b); } });
        (st.masses || []).forEach(function (m) { marks.push(m.X || 0); if (m.b > 0) { marks.push((m.X || 0) + m.b); } });
        (st.holes || []).forEach(function (h) { marks.push(h.X - h.d / 2, h.X + h.d / 2); });
        (st.necks || []).forEach(function (n) { marks.push(n.X); });
        (st.notches || []).forEach(function (n) { marks.push(n.X, n.X + n.b); });
        marks = marks.filter(function (v) { return isFinite(v) && v >= 0 && v <= L; }).sort(function (a, b) { return a - b; });
        var gap = Infinity;
        for (i = 1; i < marks.length; i++) { var g = marks[i] - marks[i - 1]; if (g > L * 1e-9 && g < gap) { gap = g; } }
        if (isFinite(gap) && 2 * L / gap > N) { N = Math.min(200000, Math.ceil(2 * L / gap) + 1); }
        var dx = L / N, outStep = Math.max(OUT_STEP, Math.round(N / 1000));
        var mat = st.mat, E = mat.E, Gm = mat.G, rho = mat.rho, Rm = mat.Rm, group = st.group;
        var q = st.q > 0 ? st.q : lookup(T.q, Rm, group + 1);
        var surf = lookup(T.surf, Rm, st.surface + 1), fl = st.flags || {}, surface = fl.surf ? surf : 1;
        /* a steel shaft goes by DIN 743: its strengths at its size, K1 from the largest diameter or that at heat treatment. A corroded
           surface is outside the standard and takes the lower of mill scale and the table */
        var din = !!MATS[group - 1].steel, hard = MATS[group - 1].hard || 0, big = 0, K1 = { B: 1, S: 1 }, rise = st.lcase !== 1, V = null, kf = 1, kfT = 1;
        secs.forEach(function (o) { big = Math.max(big, o.Da, o.Db); });
        var deff = Math.max(big, st.deff || 0), NL = st.cycles > 0 ? Math.min(1e6, Math.max(1e3, st.cycles)) : 1e6;
        if (din) {
            if (fl.size && st.basis !== 2) { K1 = sizeK1(group, st.nimo, deff); }
            var Rz = st.Rz > 0 ? st.Rz : RZ[st.surface - 1];
            if (fl.surf) { kf = rough(Rz, K1.B * Rm); if (st.surface === 8 && !(st.Rz > 0)) { kf = Math.min(kf, surf); } kfT = roughT(kf); }
            V = { sB: K1.B * Rm, sS: K1.S * mat.Re, group: group, Rz: Rz, q: st.q > 0 ? st.q : 0, size: !!fl.size };
        }
        var sB = K1.B * Rm, lifeS = din ? Math.pow(1e6 / NL, 1 / 5) : 1, lifeT = din ? Math.pow(1e6 / NL, 1 / 8) : 1;

        /* slices: section properties and the fatigue factors (notch factor ÷ surface and size factors) */
        var x = new Float64Array(N + 1), A = new Float64Array(N + 1), I = new Float64Array(N + 1), Z = new Float64Array(N + 1), Ip = new Float64Array(N + 1), Zp = new Float64Array(N + 1);
        var kc = new Float64Array(N + 1), kb = new Float64Array(N + 1), ks = new Float64Array(N + 1), kt = new Float64Array(N + 1), Do = new Float64Array(N + 1), Di = new Float64Array(N + 1);
        for (i = 0; i <= N; i++) {
            x[i] = i * dx;
            var sc = sectionAt(secs, x[i]), size = Math.max(sc.Da, sc.Db) - Math.min(sc.da, sc.db);
            Do[i] = outsideAt(secs, x[i]); Di[i] = boreAt(secs, x[i]);
            var sizeB = fl.size ? lookup(T.sizeB, size * 0.999999, group + 1) : 1, sizeT = fl.size ? lookup(T.sizeT, size * 0.999999, group + 1) : 1;
            kc[i] = 1 / surface; kb[i] = 1 / surface / sizeB; kt[i] = 1 / surface / sizeT; ks[i] = 1 / surface;
        }
        var R = fl.conc ? raisers(st, secs, Rm, q, V) : [];
        /* to DIN 743 at each slice: the notch factors β and α, the roughness factors, KV of a hard surface, the gain in yield γF, and the
           diameter dn for the nominal stress and the size factors */
        var nb = null, dn = null;
        if (din) {
            nb = {}; ['c', 'b', 't', 'ac', 'ab', 'at', 'fs', 'ft', 'vc', 'vb', 'vt', 'gc', 'gb'].forEach(function (k) { nb[k] = new Float64Array(N + 1).fill(1); });
            dn = new Float64Array(N + 1);
        }
        function span(r) {                                             /* the slices a raiser covers */
            var a = Math.max(0, Math.floor(r.s / dx)), b = Math.ceil(r.e / dx - 1e-9);
            return r.e > 0 && r.e <= L ? [a, Math.min(N, b)] : null;
        }
        R.forEach(function (r) {                                       /* a groove: the section at its root */
            var sp = span(r); if (!sp || r.kind !== 'neck') { return; }
            for (var j = sp[0]; j <= sp[1]; j++) { if (r.d > Di[j] && r.d < Do[j]) { Do[j] = r.d; } }
        });
        for (i = 0; i <= N; i++) {
            var D4 = Math.pow(Do[i], 4) - Math.pow(Di[i], 4);
            A[i] = PI / 4 * (Do[i] * Do[i] - Di[i] * Di[i]); I[i] = PI / 64 * D4; Z[i] = PI / 32 * D4 / Do[i]; Ip[i] = PI / 32 * D4; Zp[i] = PI / 16 * D4 / Do[i];
        }
        if (din) {
            for (i = 0; i <= N; i++) { dn[i] = Do[i]; nb.fs[i] = kf; nb.ft[i] = kfT; nb.vb[i] = nb.vt[i] = hardKV(group, Do[i], 0); }
        }
        var met = din ? new Uint8Array(N + 1) : null;
        R.forEach(function (r) {
            var sp = span(r); if (!sp || !din) { return; }
            var n = r.n, fs = n.kf ? (fl.surf ? n.kf.s : 1) : kf, ft = n.kf ? (fl.surf ? n.kf.t : 1) : kfT, cut = CUT[r.kind], j, x1;
            for (j = sp[0]; j <= sp[1]; j++) {
                var d = r.root > 0 ? Math.min(Do[j], r.root) : Do[j], kv = {};
                ['c', 'b', 't'].forEach(function (k) {
                    nb[k][j] *= Math.max(1, n.b[k]); nb['a' + k][j] *= Math.max(1, n.a[k]);
                    kv[k] = n.kv || hardKV(group, d, n.test ? n.b[k] : 0); nb['v' + k][j] = met[j] ? Math.min(nb['v' + k][j], kv[k]) : kv[k];
                });
                nb.fs[j] = met[j] ? Math.min(nb.fs[j], fs) : fs; nb.ft[j] = met[j] ? Math.min(nb.ft[j], ft) : ft; met[j] = 1;
                if (n.ring && !hard) { nb.gc[j] = Math.max(nb.gc[j], yieldGain(n.a.c)); nb.gb[j] = Math.max(nb.gb[j], yieldGain(n.a.b)); }
                if (r.root > 0) {                                      /* splines and threads: the stress on the root circle */
                    dn[j] = Math.min(dn[j], d); x1 = Math.pow(d, 4) - Math.pow(Di[j], 4);
                    if (x1 > 0) { A[j] = Math.min(A[j], PI / 4 * (d * d - Di[j] * Di[j])); Z[j] = Math.min(Z[j], PI / 32 * x1 / d); Zp[j] = Math.min(Zp[j], PI / 16 * x1 / d); }
                }
                if (r.kind === 'hole') {                               /* what a cross hole leaves: the equations of Figure 12 up to 0.3 of the diameter, the table beyond */
                    x1 = Math.min(1, r.d / Do[j]); var small = x1 <= 0.3;
                    A[j] *= small ? 1 - 4 / PI * x1 : holeShare(x1, 1); I[j] *= holeShare(x1, 2); Z[j] *= small ? 1 - 16 / (3 * PI) * x1 : holeShare(x1, 3);
                    Ip[j] *= holeShare(x1, 4); Zp[j] *= small ? 1 - 8 / (3 * PI) * x1 : holeShare(x1, 4);
                }
                else if (cut) { var twice = r.two ? 2 : 1; I[j] *= Math.pow(cut.I, twice); Ip[j] *= Math.pow(cut.J, twice); }      /* keyways and splines are softer. The stress at a keyway is that of the full section */
            }
        });
        R.forEach(function (r) {
            var sp = span(r); if (!sp || din) { return; }
            var cut = CUT[r.kind];
            for (var j = sp[0]; j <= sp[1]; j++) {
                kc[j] *= Math.min(Math.max(r.c, 1), 5); kb[j] *= Math.min(Math.max(r.b, 1), 5);
                kt[j] *= Math.min(Math.max(r.t, 1), 5); ks[j] *= Math.min(Math.max(r.t, 1), 5);
                if (r.kind === 'hole') { var dD = Math.min(1, r.d / Do[j]); cut = { A: holeShare(dD, 1), I: holeShare(dD, 2), Z: holeShare(dD, 3), J: holeShare(dD, 4) }; }
                if (cut) { A[j] *= cut.A; I[j] *= cut.I; Z[j] *= cut.Z; Ip[j] *= cut.J; Zp[j] *= cut.J; }
            }
        });
        /* the share of each slice's length (half at the ends) */
        function share(j) { return j === 0 || j === N ? dx / 2 : dx; }
        var mass = 0;
        for (i = 0; i <= N; i++) { mass += A[i] * share(i) * rho / 1e9; }

        /* bearings and loads; a disc's weight is spread over its width */
        var a1 = st.R1, a2 = Math.min(st.R2, L - 1e-9), loads = st.loads || [];
        var discs = (st.masses || []).map(function (m) {
            var b = m.b || 0, m0 = m.auto !== false ? PI / 4 * b * ((m.D || 0) * (m.D || 0) - (m.d || 0) * (m.d || 0)) / 1e9 * (m.rho || 0) : m.m || 0;
            return { X: m.X || 0, b: b, mass: m0 };
        });
        function rad(deg) { return (deg || 0) * PI / 180; }
        /* the loads in one plane: point forces, spread loads on the slices, point moments (N·mm) */
        function planeLoads(plane) {
            var pts = [], nodes = new Float64Array(N + 1), moments = [];
            function spread(a, b, w) {                                 /* w N/mm from a over b, onto the slices it covers */
                if (!(b > 0)) { return; }
                for (var j = Math.max(0, Math.floor((a - dx / 2) / dx)); j <= N; j++) {
                    var lo = Math.max(a, x[j] - dx / 2, 0), hi = Math.min(a + b, x[j] + dx / 2, L);
                    if (x[j] - dx / 2 > a + b) { break; }
                    if (hi > lo) { nodes[j] += w * (hi - lo); }
                }
            }
            if (plane !== 'weight' && plane !== 'discs') {
                loads.forEach(function (l) {
                    var c = plane === 'z' ? Math.cos(rad(l.Fa)) : Math.sin(rad(l.Fa));
                    if (l.F) { pts.push({ x: l.X || 0, F: l.F * c }); }
                    if (l.Q && l.b > 0) { spread(l.X || 0, l.b, l.Q * (plane === 'z' ? Math.cos(rad(l.Qa)) : Math.sin(rad(l.Qa)))); }
                    if (l.Mb) { moments.push({ x: l.X || 0, M: l.Mb * 1000 * (plane === 'z' ? Math.cos(rad(l.Ma)) : Math.sin(rad(l.Ma))) }); }
                });
            }
            if (plane === 'weight' || plane === 'discs' || (plane === 'z' && st.massWeight)) {
                discs.forEach(function (d) {
                    if (!(d.mass > 0)) { return; }
                    if (d.b > 0) { spread(d.X, d.b, -d.mass * GRAVITY / d.b); } else { pts.push({ x: d.X, F: -d.mass * GRAVITY }); }
                });
            }
            if (plane === 'weight' || (plane === 'z' && st.dead)) {
                for (var j = 0; j <= N; j++) { nodes[j] -= A[j] * share(j) * rho / 1e9 * GRAVITY; }
            }
            for (var j2 = 0; j2 <= N; j2++) { if (nodes[j2] !== 0) { pts.push({ x: x[j2], F: nodes[j2] }); } }
            return { pts: pts, moments: moments };
        }
        /* the bearing forces, then shear, moment, slope and deflection along the shaft. Shear V and moment M at x come from
           the loads to its right: V = −ΣF, M = ΣF·(a − x) − ΣM. Where a load stands on a slice they step, so each slice has the value
           just to its right (V, M) and just to its left (VL, ML): the curvature is added up between the values inside each stretch, and at
           the ends of the shaft only the value inside the shaft counts */
        var near = dx * 1e-6;
        function solve(plane) {
            var P = planeLoads(plane), sF = 0, sFa = 0, sM = 0;
            P.pts.forEach(function (p) { sF += p.F; sFa += p.F * (p.x - a1); });
            P.moments.forEach(function (m) { sM += m.M; });
            var R2 = (-sFa + sM) / (a2 - a1), R1 = -(sF + R2);
            var pts = P.pts.concat([{ x: a1, F: R1 }, { x: a2, F: R2 }]).sort(function (p, r) { return r.x - p.x; });
            var mts = P.moments.slice().sort(function (p, r) { return r.x - p.x; });
            var V = new Float64Array(N + 1), M = new Float64Array(N + 1), th = new Float64Array(N + 1), y = new Float64Array(N + 1);
            var VL = new Float64Array(N + 1), ML = new Float64Array(N + 1), j;
            function side(tol, Vs, Mm) {
                var S0 = 0, S1 = 0, Ms = 0, ip = 0, im = 0;
                for (j = N; j >= 0; j--) {
                    while (ip < pts.length && pts[ip].x > x[j] + tol) { S0 += pts[ip].F; S1 += pts[ip].F * pts[ip].x; ip++; }
                    while (im < mts.length && mts[im].x > x[j] + tol) { Ms += mts[im].M; im++; }
                    Vs[j] = -S0; Mm[j] = S1 - x[j] * S0 - Ms;
                }
            }
            side(near, V, M); side(-near, VL, ML);
            V[N] = VL[N]; M[N] = ML[N]; VL[0] = V[0]; ML[0] = M[0];
            /* slope and deflection: the curvature M ÷ EI added up by the trapezoid rule, then set to zero deflection at the bearings */
            for (j = 1; j <= N; j++) {
                th[j] = th[j - 1] + dx / 2 * (M[j - 1] / (E * I[j - 1]) + ML[j] / (E * I[j]));
                y[j] = y[j - 1] + dx / 2 * (th[j - 1] + th[j]);
            }
            function yAt(a) { var j0 = Math.min(N - 1, Math.floor(a / dx)); return y[j0] + (y[j0 + 1] - y[j0]) * (a - x[j0]) / dx; }
            var y1 = yAt(a1), tilt = (yAt(a2) - y1) / (a2 - a1);
            for (j = 0; j <= N; j++) { th[j] -= tilt; y[j] -= y1 + tilt * (x[j] - a1); }
            return { V: V, M: M, VL: VL, ML: ML, th: th, y: y, R1: R1, R2: R2 };
        }
        var Pz = solve('z'), Py = solve('y');

        /* torque and axial force (tension positive), from the loads to the left of each slice; the axial loads are held by
           the fixed bearing */
        var Tq = new Float64Array(N + 1), Nx = new Float64Array(N + 1), TqL = new Float64Array(N + 1), NxL = new Float64Array(N + 1), twist = new Float64Array(N + 1), sumFx = 0;
        loads.forEach(function (l) { sumFx += l.Fx || 0; });
        var fixedAt = st.fixed === 1 ? st.R1 : st.R2, axial = loads.map(function (l) { return { x: l.X || 0, F: l.Fx || 0 }; }).concat([{ x: fixedAt, F: -sumFx }]);
        for (i = 0; i <= N; i++) {
            var t = 0, f = 0, tL = 0, fL = 0, xR = i === N ? L - 2 * near : x[i], xL = i === 0 ? 2 * near : x[i];     /* inside the shaft at its ends */
            loads.forEach(function (l) { if (l.Mt) { if (xR > (l.X || 0) - near) { t += l.Mt * 1000; } if (xL > (l.X || 0) + near) { tL += l.Mt * 1000; } } });
            axial.forEach(function (p) { if (p.F) { if (xR > p.x - near) { f += p.F; } if (xL > p.x + near) { fL += p.F; } } });
            Tq[i] = t; Nx[i] = -f; TqL[i] = tL; NxL[i] = -fL;
            if (i > 0) { twist[i] = twist[i - 1] + dx / 2 * (Tq[i - 1] / (Gm * Ip[i - 1]) + tL / (Gm * Ip[i])); }
        }
        /* where a point load, a couple or a bearing makes a diagram step: on a slice, or between slice j and the next. The diagrams get two
           values there at the same x */
        var stepOn = {}, stepIn = {};
        loads.forEach(function (l) { if (l.F || l.Mb || l.Mt || l.Fx) { stepAt(l.X || 0); } }); discs.forEach(function (d) { if (d.mass > 0 && !(d.b > 0)) { stepAt(d.X); } }); [a1, a2].forEach(stepAt);
        function stepAt(X) {
            if (!(X > near && X < L - near)) { return; }
            var j = Math.round(X / dx); if (Math.abs(x[j] - X) <= near) { stepOn[j] = true; } else { stepIn[Math.floor(X / dx)] = X; }
        }

        /* stresses and safety factor */
        function kind(k) { return [0, 1, 0, -1][k] || 0; }               /* 1 steady, 0 repeated, −1 reversed */
        var lt = st.ltype, kB = kind(lt.B), kS = kind(lt.S), kT = kind(lt.T), kC = kind(lt.C), peak = st.maxLoad, a0 = st.alfa0, cap = st.safetyMax || 20;
        /* fatigue: each stress split into its mean and amplitude. The fully reversed limit of the part, W, is that of the material over
           the total factor K of the notch, size and surface. The equivalent mean stress lowers the amplitude it can stand, and the shares
           used of those amplitudes combine. F is the yield point of the part */
        function limits(i) {
            var o = { Kc: kc[i], Kb: kb[i], Kt: kt[i], Fc: mat.Re, Fb: mat.Reb, Ft: mat.Res }, bored = Di[i] > 0 && !st.own && !hard;
            if (din) {
                var k2 = fl.size ? sizeK2(dn[i]) : 1, fs = 1 / nb.fs[i] - 1, ft = 1 / nb.ft[i] - 1;
                o.k2 = k2; o.Kc = (nb.c[i] + fs) / nb.vc[i]; o.Kb = (nb.b[i] / k2 + fs) / nb.vb[i]; o.Kt = (nb.t[i] / k2 + ft) / nb.vt[i];
                o.Fc *= K1.S * nb.gc[i]; o.Fb *= K1.S * nb.gb[i] * (bored ? 1.1 / 1.2 : 1); o.Ft *= K1.S * (bored ? 1 / 1.2 : 1);
            }
            o.Wc = K1.B * mat.ReC / o.Kc; o.Wb = K1.B * mat.RebC / o.Kb; o.Wt = K1.B * mat.ResC / o.Kt;
            return o;
        }
        function cyc(s, kx) { return { m: s * (1 + kx) / 2, a: s * (1 - kx) / 2 }; }
        var rows = [], most = { y: 0, twist: 0, sb: 0, ss: 0, sn: 0, st: 0, sEq: 0, sfS: Infinity, sfF: Infinity, iy: 0, iS: 0, iF: 0 };
        function deg(r) { return r * 180 / PI; }
        for (i = 0; i <= N; i++) {
            if (stepOn[i]) { look(i, true, x[i]); }                       /* just left of a load on this slice, then just right of it */
            if (stepIn[i - 1] !== undefined) { look(i, true, stepIn[i - 1]); }
            look(i, false, stepOn[i] ? x[i] : null);
            if (stepIn[i] !== undefined) { look(i, false, stepIn[i]); }
        }
        function look(i, left, at) {                                   /* the stresses at slice i; at: also a row for the diagrams at this x */
            var zM = left ? Pz.ML[i] : Pz.M[i], yM = left ? Py.ML[i] : Py.M[i], zV = left ? Pz.VL[i] : Pz.V[i], yV = left ? Py.VL[i] : Py.V[i], Ti = left ? TqL[i] : Tq[i], Ni = left ? NxL[i] : Nx[i];
            var sbz = zM / Z[i], sby = yM / Z[i], ssz = zV / A[i], ssy = yV / A[i];
            var sb = Math.sqrt(sbz * sbz + sby * sby), ss = Math.sqrt(ssz * ssz + ssy * ssy), sn = Ni / A[i], stq = Ti / Zp[i];
            var sEq = Math.sqrt(Math.pow(Math.abs(sn) + sb, 2) + 3 * Math.pow(a0 * (Math.abs(stq) + ss), 2));
            var o = limits(i), nB = sb * peak.B / o.Fb, nC = Math.abs(sn) * peak.C / o.Fc, nS = ss * peak.S / o.Ft, nT = Math.abs(stq) * peak.T / o.Ft;
            var sfS = 1 / Math.max(Math.sqrt(Math.pow(nB + nC, 2) + Math.pow(nT + nS, 2)), 1e-6);
            if (hard) { sfS = Math.min(sfS, crack(Math.abs(sn) * peak.C, sb * peak.B, Math.abs(stq) * peak.T + ss * peak.S, { c: nb.ac[i], b: nb.ab[i], t: nb.at[i] }, hard)); }
            var cB = cyc(sb, kB), cC = cyc(Math.abs(sn), kC), cS = cyc(ss, kS), cT = cyc(Math.abs(stq), kT);
            var mv = Math.sqrt(Math.pow(cB.m + cC.m, 2) + 3 * Math.pow(cT.m + cS.m, 2));
            nB = used(cB.a, mv, o.Wb, o.Fb, sB, rise, lifeS); nC = used(cC.a, mv, o.Wc, o.Fc, sB, rise, lifeS); nT = used(cT.a + cS.a, mv / S3, o.Wt, o.Ft, sB, rise, lifeT);
            var sfF = 1 / Math.max(Math.sqrt(Math.pow(nB + nC, 2) + nT * nT), 1e-6);
            var yy = Math.sqrt(Pz.y[i] * Pz.y[i] + Py.y[i] * Py.y[i]);
            if (yy > most.y) { most.y = yy; most.iy = i; }
            most.twist = Math.max(most.twist, Math.abs(deg(twist[i])));
            most.sb = Math.max(most.sb, sb); most.ss = Math.max(most.ss, ss); most.sEq = Math.max(most.sEq, sEq);
            if (Math.abs(sn) > Math.abs(most.sn)) { most.sn = sn; }
            if (Math.abs(stq) > Math.abs(most.st)) { most.st = stq; }
            if (sfS < most.sfS) { most.sfS = sfS; most.iS = i; }
            if (sfF < most.sfF) { most.sfF = sfF; most.iF = i; }
            if (at !== null || i % outStep === 0 || i === N) {
                rows.push({ x: at !== null ? at : x[i],
                    xz: { V: zV, M: zM / 1000, slope: deg(Pz.th[i]), y: Pz.y[i], sb: sbz, ss: ssz },
                    xy: { V: yV, M: yM / 1000, slope: deg(Py.th[i]), y: Py.y[i], sb: sby, ss: ssy },
                    all: { V: Math.sqrt(zV * zV + yV * yV), M: Math.sqrt(zM * zM + yM * yM) / 1000,
                        slope: deg(Math.sqrt(Pz.th[i] * Pz.th[i] + Py.th[i] * Py.th[i])), y: yy, sb: sb, ss: ss },
                    T: Ti / 1000, sT: stq, twist: deg(twist[i]), N: Ni, sN: sn, sEq: sEq,
                    beta: { b: o.Kb, c: o.Kc, t: o.Kt }, A: A[i], I: I[i], Z: Z[i], Ip: Ip[i], Zp: Zp[i],
                    sfUltimate: Math.min(Rm / Math.max(sEq, 1e-7), cap), sfStatic: Math.min(sfS, cap), sfFatigue: Math.min(sfF, cap) });
            }
        }

        /* critical speed (Rayleigh): n = 946·√(|Σm·y| ÷ Σm·y²) rpm, with y the signed deflection in mm under the weights
           (946 = 30/π·√9810): the weights all act downwards, so their work is the signed sum, and a disc lifted on an overhang takes
           work away rather than adding it. A from the discs alone, B from the discs and the shaft together, C from the maximum
           deflection. Rayleigh's static shape is only an estimate, high where a disc overhangs, so the speeds checked are the
           bending modes below */
        function rayleigh(y, withShaft) {
            var s1 = 0, s2 = 0, j;
            discs.forEach(function (d) {
                j = Math.round((d.X + d.b / 2) / dx);
                if (j >= 0 && j <= N && d.mass > 0) { s1 += y[j] * d.mass; s2 += y[j] * y[j] * d.mass; }
            });
            if (withShaft) { for (j = 0; j <= N; j++) { var mj = A[j] * share(j) * rho / 1e9; s1 += y[j] * mj; s2 += y[j] * y[j] * mj; } }
            return s2 > 0 ? 946 * Math.sqrt(Math.abs(s1) / s2) : 0;
        }
        /* the bending modes: beam elements (Euler–Bernoulli) along the shaft with the section of its slices, the consistent mass
           of the shaft and the discs as masses at their centres, rigid bearings; the natural speeds are the roots of
           det(K − λM) = 0, each found by halving on the count of negative pivots of K − λM (Sturm), so none is skipped */
        function modes(count) {
            var nodes = [0, L, a1, a2], j, k;
            secs.forEach(function (s) { nodes.push(s.S, s.S + s.L); });
            discs.forEach(function (d) { if (d.mass > 0) { nodes.push(Math.min(L, Math.max(0, d.X + d.b / 2))); } });
            nodes = nodes.filter(function (v) { return isFinite(v) && v >= 0 && v <= L; }).sort(function (p, r) { return p - r; });
            var xs = [0], hmax = L / 160;
            for (j = 1; j < nodes.length; j++) {
                var g0 = xs[xs.length - 1], g1 = nodes[j];
                if (g1 - g0 <= L * 1e-9) { continue; }
                var parts = Math.max(1, Math.ceil((g1 - g0) / hmax));
                for (k = 1; k <= parts; k++) { xs.push(g0 + (g1 - g0) * k / parts); }
            }
            var nn = xs.length, n2 = 2 * nn, B = 3, Kb = [], Mb = [];
            for (j = 0; j < n2; j++) { Kb.push(new Float64Array(B + 1)); Mb.push(new Float64Array(B + 1)); }
            function add(Q, r, c, v) { if (c < r) { var t = r; r = c; c = t; } Q[r][c - r] += v; }
            for (var e = 0; e < nn - 1; e++) {
                var xa = xs[e], xb = xs[e + 1], l = xb - xa, j0 = Math.ceil(xa / dx - 1e-9), j1 = Math.floor(xb / dx + 1e-9), flex = 0, mass = 0, c = 0;
                for (j = Math.max(0, j0); j <= Math.min(N, j1); j++) { flex += 1 / (E * I[j]); mass += A[j]; c++; }
                if (!c) { j = Math.min(N, Math.max(0, Math.round((xa + xb) / 2 / dx))); flex = 1 / (E * I[j]); mass = A[j]; c = 1; }
                var EI = c / flex * 1000, mL = mass / c * rho / 1e9;                  /* N·mm² to kg·mm³/s², and kg per mm */
                var ke = [[12, 6 * l, -12, 6 * l], [6 * l, 4 * l * l, -6 * l, 2 * l * l], [-12, -6 * l, 12, -6 * l], [6 * l, 2 * l * l, -6 * l, 4 * l * l]];
                var me = [[156, 22 * l, 54, -13 * l], [22 * l, 4 * l * l, 13 * l, -3 * l * l], [54, 13 * l, 156, -22 * l], [-13 * l, -3 * l * l, -22 * l, 4 * l * l]];
                var kf = EI / (l * l * l), mf = mL * l / 420;
                for (var r = 0; r < 4; r++) { for (var q = r; q < 4; q++) { add(Kb, 2 * e + r, 2 * e + q, kf * ke[r][q]); add(Mb, 2 * e + r, 2 * e + q, mf * me[r][q]); } }
            }
            function nodeAt(xv) { var best = 0; for (var i = 1; i < nn; i++) { if (Math.abs(xs[i] - xv) < Math.abs(xs[best] - xv)) { best = i; } } return best; }
            discs.forEach(function (d) { if (d.mass > 0) { Mb[2 * nodeAt(d.X + d.b / 2)][0] += d.mass; } });
            [nodeAt(a1), nodeAt(a2)].forEach(function (i) {               /* the bearings hold the shaft from moving sideways */
                var dof = 2 * i, scale = Kb[dof][0] || 1;
                for (var q = 0; q <= B; q++) { Kb[dof][q] = 0; Mb[dof][q] = 0; if (dof - q >= 0) { Kb[dof - q][q] = 0; Mb[dof - q][q] = 0; } }
                Kb[dof][0] = scale;
            });
            var Lb = []; for (j = 0; j < n2; j++) { Lb.push(new Float64Array(B + 1)); }
            var Dg = new Float64Array(n2);
            function below(lam) {                                      /* how many natural values lie below lam */
                var neg = 0;
                for (var i = 0; i < n2; i++) {
                    var s = Kb[i][0] - lam * Mb[i][0];
                    for (var kk = 1; kk <= B && i - kk >= 0; kk++) { s -= Lb[i][kk] * Lb[i][kk] * Dg[i - kk]; }
                    if (s === 0) { s = 1e-300; }
                    Dg[i] = s; if (s < 0) { neg++; }
                    for (var jj = i + 1; jj <= Math.min(n2 - 1, i + B); jj++) {
                        var a = Kb[i][jj - i] - lam * Mb[i][jj - i];
                        for (var k2 = Math.max(0, jj - B); k2 < i; k2++) { a -= Lb[jj][jj - k2] * Lb[i][i - k2] * Dg[k2]; }
                        Lb[jj][jj - i] = a / s;
                    }
                }
                return neg;
            }
            var out = [];
            for (var m = 1; m <= count; m++) {
                var lo = out.length ? out[out.length - 1] : 0, hi = Math.max(lo * 2, 1);
                for (k = 0; k < 200 && below(hi) < m; k++) { hi *= 2; }
                if (below(hi) < m) { break; }
                for (k = 0; k < 200 && hi - lo > 1e-12 * hi; k++) { var mid = (lo + hi) / 2; if (below(mid) >= m) { hi = mid; } else { lo = mid; } }
                out.push((lo + hi) / 2);
            }
            return out.map(function (lam) { return Math.sqrt(lam) * 30 / PI; });   /* rpm */
        }
        var W = solve('weight'), ncA = discs.some(function (d) { return d.mass > 0; }) ? rayleigh(solve('discs').y, false) : 0, ncB = rayleigh(W.y, true), ymax = 0;
        for (i = 0; i <= N; i++) { ymax = Math.max(ymax, Math.abs(W.y[i])); }
        var K = st.K || 1, Km = st.Kmodes === false ? 1 : K, modal = modes(3), sumMt = 0, absMt = 0;   /* Km: the factor on the bending modes, K or 1 by choice */
        loads.forEach(function (l) { if (l.Mt) { sumMt += l.Mt; absMt += Math.abs(l.Mt); } });
        /* the factors where the fatigue safety factor is lowest */
        function weak() {
            var i = most.iF, o = limits(i);
            o.din = din; o.hard = hard; o.K1 = K1; o.deff = deff; o.sB = sB; o.d = din ? dn[i] : Do[i]; o.life = [lifeS, lifeT];
            if (din) { o.b = nb.b[i]; o.t = nb.t[i]; o.fs = nb.fs[i]; o.ft = nb.ft[i]; o.vb = nb.vb[i]; o.vt = nb.vt[i]; }
            o.psiB = o.Wb / (2 * sB - o.Wb); o.psiT = o.Wt / (2 * sB - o.Wt);
            return o;
        }
        function slopeAt(a) { var r = null; rows.forEach(function (o) { if (o.x <= a) { r = o; } }); return r ? r.all.slope : NaN; }
        return {
            prep: { q: q, surf: surf, masses: discs, raisers: R }, weak: weak(),
            rows: rows, n: secs.length, length: L,
            Rz1: Pz.R1, Rz2: Pz.R2, Ry1: Py.R1, Ry2: Py.R2, Rx1: st.fixed === 1 ? -sumFx : 0, Rx2: st.fixed === 1 ? 0 : -sumFx,
            mass: mass, ymax: most.y, xYmax: x[most.iy], twist: most.twist,
            sBend: most.sb, sTens: most.sn, sShear: most.ss, sTor: most.st, sRed: most.sEq,
            sfStatic: most.sfS, xStatic: x[most.iS], sfDynamic: most.sfF, xDynamic: x[most.iF],
            ncA: ncA * K, ncB: ncB * K, ncC: ymax > 0 ? 946 / Math.sqrt(ymax) * K : 0, angle1: slopeAt(st.R1), angle2: slopeAt(st.R2),
            modes: modal.map(function (v) { return v * Km; }), nc1: modal.length ? modal[0] * Km : 0, modesRaw: modal.slice(), Kmodes: Km,
            torqueLeft: Math.abs(sumMt) > 1e-9 * Math.max(absMt, 1e-9) ? sumMt : 0      /* N·m the torques leave unbalanced, taken at the right end */
        };
    }
    window.SHAFT = { calc: calc, material: material, prelim: prelim, MATS: MATS, STEELS: STEELS, RZ: RZ, TABLES: T,
        DIN: { sizeK1: sizeK1, sizeK2: sizeK2, sizeK3: sizeK3, rough: rough, roughT: roughT, hardKV: hardKV, notch: notch, used: used, yieldGain: yieldGain, crack: crack } };
})();

/* ── Drawings ── drawings for the Stepped Shaft page: the shaft to scale with its bearings, loads, discs and stress raisers and the
   enlarged deflected shape; and the chart of any value along the shaft. Shared code: calc-core.js. */
(function () {
    'use strict';
    var C = window.CORE;
    function f(v) { v = +v; return isFinite(v) ? +v.toFixed(1) : 0; }   /* a value off the page (from inputs that make no sense) draws at nought, never as NaN */
    function esc(s) { return C.esc(String(s).replace(/-?NaN|-?Infinity/g, '–')); }   /* a label from inputs that make no sense reads as a dash */
    function nl(v) {
        var x = C.fromSI('len', v), ax = Math.abs(x), d = C.units === 'imp' ? (ax < 10 ? 3 : 2) : (ax < 10 ? 1 : 0);
        return String(+x.toFixed(d));
    }
    function Pen() { this.s = ''; this.x0 = 1e9; this.y0 = 1e9; this.x1 = -1e9; this.y1 = -1e9; }
    Pen.prototype.ext = function (x, y) { if (x < this.x0) { this.x0 = x; } if (x > this.x1) { this.x1 = x; } if (y < this.y0) { this.y0 = y; } if (y > this.y1) { this.y1 = y; } };
    Pen.prototype.poly = function (pts, cls, closed, tip) {
        var me = this, d = pts.map(function (q, i) { me.ext(q[0], q[1]); return (i ? 'L' : 'M') + f(q[0]) + ' ' + f(q[1]); }).join('') + (closed ? 'Z' : '');
        this.s += '<path d="' + d + '" class="' + cls + '"' + (tip ? ' data-tip="' + esc(tip) + '"' : '') + '/>';
    };
    Pen.prototype.path = function (d, cls, box) { if (box) { this.ext(box[0], box[1]); this.ext(box[2], box[3]); } this.s += '<path d="' + d + '" class="' + cls + '"/>'; };
    Pen.prototype.rect = function (x, y, w, h, cls, tip) { this.poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], cls, true, tip); };
    Pen.prototype.line = function (x1, y1, x2, y2, cls) { this.ext(x1, y1); this.ext(x2, y2); this.s += '<line x1="' + f(x1) + '" y1="' + f(y1) + '" x2="' + f(x2) + '" y2="' + f(y2) + '" class="' + cls + '"/>'; };
    Pen.prototype.circle = function (x, y, r, cls, tip) { this.ext(x - r, y - r); this.ext(x + r, y + r); this.s += '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(Math.max(0, r)) + '" class="' + cls + '"' + (tip ? ' data-tip="' + esc(tip) + '"' : '') + '/>'; };
    Pen.prototype.text = function (x, y, t, cls, anchor) {
        var w = t.length * 6.4;
        this.ext(anchor === 'end' ? x - w : anchor === 'middle' ? x - w / 2 : x, y - 11); this.ext(anchor === 'end' ? x : anchor === 'middle' ? x + w / 2 : x + w, y + 3);
        this.s += '<text x="' + f(x) + '" y="' + f(y) + '" class="' + cls + '"' + (anchor ? ' text-anchor="' + anchor + '"' : '') + '>' + esc(t) + '</text>';
    };
    Pen.prototype.arrow = function (x1, y1, x2, y2, tip) {
        var a = Math.atan2(y2 - y1, x2 - x1), h = 7, w = 0.42;
        this.line(x1, y1, x2 - Math.cos(a) * 3, y2 - Math.sin(a) * 3, 'wd-load');
        this.poly([[x2, y2], [x2 - h * Math.cos(a - w), y2 - h * Math.sin(a - w)], [x2 - h * Math.cos(a + w), y2 - h * Math.sin(a + w)]], 'wd-loadhead', true, tip);
    };
    Pen.prototype.dimH = function (xa, xb, yFrom, yAt, t) { t = window.CORE.mm(t);
        var me = this, y = yAt;
        [xa, xb].forEach(function (x) { me.line(x, yFrom + (y > yFrom ? 2 : -2), x, y + (y > yFrom ? 4 : -4), 'wd-ext'); });
        this.line(xa, y, xb, y, 'wd-dim');
        [xa, xb].forEach(function (x) { me.line(x - 3.5, y + 3.5, x + 3.5, y - 3.5, 'wd-dim'); });
        this.text((xa + xb) / 2, y - 6, t, 'wd-dtxt', 'middle');
    };
    /* at the full width of its box, the drawing centred in it */
    Pen.prototype.svgFull = function (label, W) {
        var pad = 6, w = Math.max(W, this.x1 - this.x0 + 2 * pad), x = (this.x0 + this.x1) / 2 - w / 2, y = this.y0 - pad, h = this.y1 - this.y0 + 2 * pad;
        return '<svg viewBox="' + f(x) + ' ' + f(y) + ' ' + f(w) + ' ' + f(h) + '" width="' + f(w) + '" height="' + f(h) + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + esc(label) + '">' + this.s + '</svg>';
    };
    Pen.prototype.svg = function (label, maxW) {
        var pad = 6, x = this.x0 - pad, y = this.y0 - pad, w = this.x1 - this.x0 + 2 * pad, h = this.y1 - this.y0 + 2 * pad;
        return '<svg viewBox="' + f(x) + ' ' + f(y) + ' ' + f(w) + ' ' + f(h) + '" width="' + f(Math.min(w, maxW || w)) + '" height="' + f(Math.min(w, maxW || w) / w * h) + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + esc(label) + '">' + this.s + '</svg>';
    };

    /* V: secs [{S, L, Da, Db, da, db}], total, R1, R2, fix (1 left), loads [{X, F, Fa, Fx, Mt, Mb, Ma, Q, b, Qa, tip}],
       masses [{X, D, b}], raisers [{s, e, label}], defl [[x, y]] (XZ plane), fmt {force, moment, fline} */
    function shaft(V, box) {
        var W = Math.round(Math.max(300, box.clientWidth || 700)), P = new Pen();
        var L = V.total, Dmax = 0;
        V.secs.forEach(function (s) { Dmax = Math.max(Dmax, s.Da, s.Db); });
        var Dsh = Dmax, Dcap = Dsh * 1.8;                   /* discs larger than this are drawn cut short; the tip gives the size */
        V.masses.forEach(function (m) { Dmax = Math.max(Dmax, Math.min(m.D, Dcap)); });
        var x0 = W < 520 ? 22 : 45, sc = Math.min((W - 2 * x0) / L, 230 / Dsh), cy = 0;
        function X(x) { return x0 + x * sc; }
        function Y(r) { return cy - r * sc; }
        /* discs behind the shaft */
        V.masses.forEach(function (m) { if (m.D > 0 && m.b > 0) { var D = Math.min(m.D, Dcap); P.rect(X(m.X), Y(D / 2), m.b * sc, D * sc, 'sh-disc', m.tip); } });
        /* sections: the outline, and the bore dashed */
        V.secs.forEach(function (s) {
            P.poly([[X(s.S), Y(s.Da / 2)], [X(s.S + s.L), Y(s.Db / 2)], [X(s.S + s.L), Y(-s.Db / 2)], [X(s.S), Y(-s.Da / 2)]], 'wd-part', true, s.tip);
            if (s.da > 0 || s.db > 0) { [1, -1].forEach(function (k) { P.line(X(s.S), Y(k * s.da / 2), X(s.S + s.L), Y(k * s.db / 2), 'wd-hidden'); }); }
        });
        P.line(X(0) - 12, cy, X(L) + 12, cy, 'wd-axis');
        /* stress raisers */
        V.raisers.forEach(function (r) {
            var a = X(Math.max(0, r.s)), b = X(Math.min(L, r.e)), w = Math.max(3, b - a), rr = r.D / 2;
            P.rect(a, Y(rr) - 1, w, 5, 'sh-raiser', r.tip); P.rect(a, Y(-rr) - 4, w, 5, 'sh-raiser', r.tip);
        });
        /* deflected shape, enlarged */
        if (V.defl && V.defl.length) {
            var ym = Math.max.apply(null, V.defl.map(function (q) { return Math.abs(q[1]); })) || 1, amp = Math.min(22, Dmax * sc * 0.45);
            P.poly(V.defl.map(function (q) { return [X(q[0]), cy - q[1] / ym * amp]; }), 'pl-defl');
        }
        /* bearings: an equilateral triangle under each journal, its tip on the shaft; the fixed one on hatched ground,
           the floating one on rollers */
        var side = Math.max(16, Math.min(24, W / 38)), hT = side * Math.sqrt(3) / 2, ybot = -1e9;
        [[V.R1, 1], [V.R2, 2]].forEach(function (b) {
            var x = X(b[0]), fixed = V.fix === b[1], ya = Y(-V.dAt(b[0]) / 2), yg = ya + hT, gw = side * 0.75, yl;
            P.poly([[x, ya], [x - side / 2, yg], [x + side / 2, yg]], 'pl-sup', true, (b[1] === 1 ? 'Left' : 'Right') + ' bearing at x = ' + nl(b[0]) + (fixed ? ', takes the axial load' : ', floating'));
            if (fixed) {
                P.line(x - gw, yg, x + gw, yg, 'pl-ground');
                for (var i = -gw; i < gw - 1; i += 5) { P.line(x + i, yg + 4.5, x + i + 4, yg, 'pl-hatch'); }
                yl = yg + 4.5;
            } else {
                P.circle(x - side / 4, yg + 3, 3, 'pl-roller'); P.circle(x + side / 4, yg + 3, 3, 'pl-roller');
                P.line(x - gw, yg + 6, x + gw, yg + 6, 'pl-ground');
                yl = yg + 6;
            }
            P.text(x, yl + 14, b[1] === 1 ? 'R1' : 'R2', 'wd-dtxt', 'middle');
            ybot = Math.max(ybot, yl + 14);
        });
        /* loads, each drawn clear of the shaft outline on a light halo so it reads over the shaft and any disc:
           a radial force in the plane of the drawing as an arrow onto the shaft (+Z up, so it pushes from below), one
           across it as a dot (towards the reader) or a cross (away) on the axis; axial force as an arrow along the axis;
           torque as a ring round the shaft, solid in front and dashed behind, its head showing the turn; a bending moment
           as a curl above */
        var top = Y(Dmax / 2) - 6, low = -1e9, info = [];
        function halo(d, box) { P.path(d, 'sh-halo', box); }
        function arrowH(x1, y1, x2, y2, tip) { halo('M' + f(x1) + ' ' + f(y1) + 'L' + f(x2) + ' ' + f(y2)); P.arrow(x1, y1, x2, y2, tip); }
        /* the top of what is drawn at x: the shaft, or a disc on it */
        function topAt(xm) {
            var r = V.dAt(xm) / 2;
            V.masses.forEach(function (m) { if (m.D > 0 && m.b > 0 && xm >= m.X - 1e-9 && xm <= m.X + m.b + 1e-9) { r = Math.max(r, Math.min(m.D, Dcap) / 2); } });
            return r;
        }
        /* the x of every line that will run up from the shaft to the chain of positions: a load's letter keeps clear of them */
        var upX = [0, L, V.R1, V.R2].map(X);
        V.raisers.forEach(function (r) { upX.push(X(Math.max(0, r.s)), X(Math.min(L, r.e))); });
        V.loads.forEach(function (l) { upX.push(X(l.X)); if (l.Q && l.b > 0) { upX.push(X(l.X + l.b)); } });
        function tag(x, y, t, x0) {
            var w = t.length * 7 + 2, lx = x + 9, clash = function (a) { return upX.some(function (u) { return u > a - 3 && u < a + w + 3 && Math.abs(u - (x0 === undefined ? x : x0)) > 0.5; }); };
            if (clash(lx)) { var rx = 2 * (x0 === undefined ? x : x0) - x - 9 - w; if (!clash(rx)) { lx = rx; } }
            P.text(lx, y + 4, t, 'sh-gtxt');
        }
        /* each load as small symbols stacked outside the shaft, above the part it acts on, each with its letter:
           the radial force as a short arrow onto the surface (from below when it pushes up), a force across the drawing
           as a dot or a cross in a ring, the axial force as a short arrow along the axis, the torque as a small ring
           round an axis along the shaft, the bending moment as a small curl */
        V.loads.forEach(function (l) {
            var x = X(l.X), rT = topAt(l.X), yS = Y(rT), yB = Y(-rT), lab = [], hi = yS - 3;
            function slot(h) { var y = hi - h; hi = y - 5; return y; }
            if (l.Q && l.b > 0) {
                var n = Math.max(2, Math.round(l.b * sc / 10)), yq = Y(topAt(l.X + l.b / 2)) - 18;
                for (var j = 0; j <= n; j++) { var xq = X(l.X + l.b * j / n), rq = topAt(l.X + l.b * j / n); P.arrow(xq, yq, xq, Y(rq) - 2); }
                P.line(X(l.X), yq, X(l.X + l.b), yq, 'pl-ptop');
                hi = Math.min(hi, yq - 6);
                lab.push('q ' + V.fmt.fline(l.Q));
            }
            if (l.F) {
                var c = Math.cos(l.Fa * Math.PI / 180), sn = Math.sin(l.Fa * Math.PI / 180), sgn = (l.F >= 0 ? 1 : -1) * (c >= 0 ? 1 : -1);
                if (Math.abs(c) < 0.25) {
                    var yd = slot(14) + 7;
                    P.circle(x, yd, 6, 'sh-into', l.tip);
                    if ((l.F >= 0 ? 1 : -1) * (sn >= 0 ? 1 : -1) > 0) { P.circle(x, yd, 1.8, 'wd-loadhead'); }
                    else { P.line(x - 3.5, yd - 3.5, x + 3.5, yd + 3.5, 'wd-load'); P.line(x - 3.5, yd + 3.5, x + 3.5, yd - 3.5, 'wd-load'); }
                    tag(x, yd, 'F');
                }
                else if (sgn > 0) { P.arrow(x, yB + 24, x, yB + 2, l.tip); tag(x, yB + 16, 'F'); low = Math.max(low, yB + 26); }
                else { var yf = slot(22); P.arrow(x, yf, x, yS - 2, l.tip); tag(x, yf + 8, 'F'); }
                lab.push('F ' + V.fmt.force(l.F) + ' at ' + Math.round(l.Fa) + '°');
            }
            if (l.Fx) {
                var s = l.Fx > 0 ? 1 : -1, ya = slot(10) + 5;
                P.arrow(x - 11 * s, ya, x + 11 * s, ya, l.tip); P.text(x + 15, ya + 4, 'Fa', 'sh-gtxt');
                lab.push('Fa ' + V.fmt.force(l.Fx));
            }
            if (l.Mt) {
                /* the torque: a turning arrow round a short length of the shaft axis, the ring seen a little from the side.
                   θ runs from the top of the ring, 90° being its front; a positive torque turns the front down */
                var rx = 7, ry = 13, yt = slot(2 * ry + 6) + ry + 3, pos = l.Mt > 0, ta = pos ? -125 : 125, tb = pos ? 150 : -150, ring = [];
                P.line(x - 15, yt, x + 15, yt, 'sh-gaxis');
                for (var k = 0; k <= 28; k++) { var th = (ta + (tb - ta) * k / 28) * Math.PI / 180; ring.push([x + rx * Math.sin(th), yt - ry * Math.cos(th)]); }
                P.poly(ring, 'sh-torque');
                var te = ring[ring.length - 1], tp = ring[ring.length - 2], tg = Math.atan2(te[1] - tp[1], te[0] - tp[0]);
                P.poly([[te[0] + 7 * Math.cos(tg), te[1] + 7 * Math.sin(tg)], [te[0] - 1.5 * Math.cos(tg) + 4.2 * Math.sin(tg), te[1] - 1.5 * Math.sin(tg) - 4.2 * Math.cos(tg)], [te[0] - 1.5 * Math.cos(tg) - 4.2 * Math.sin(tg), te[1] - 1.5 * Math.sin(tg) + 4.2 * Math.cos(tg)]], 'sh-torquehead', true, l.tip);
                tag(x + 1, yt - 5, 'T', x);
                lab.push('T ' + V.fmt.moment(l.Mt));
            }
            if (l.Mb) {
                var rr = 7, yc = slot(2 * rr + 2) + rr + 1, cw = l.Mb > 0, a0 = cw ? 150 : 30, a3 = cw ? 390 : -210, pts = [];
                for (var m = 0; m <= 20; m++) { var aa = (a0 + (a3 - a0) * m / 20) * Math.PI / 180; pts.push([x + rr * Math.cos(aa), yc + rr * Math.sin(aa)]); }
                P.poly(pts, 'sh-torque');
                var e = pts[pts.length - 1], e0 = pts[pts.length - 2], ang = Math.atan2(e[1] - e0[1], e[0] - e0[0]);
                P.poly([[e[0] + 2.5 * Math.cos(ang), e[1] + 2.5 * Math.sin(ang)], [e[0] - 5 * Math.cos(ang - 0.5), e[1] - 5 * Math.sin(ang - 0.5)], [e[0] - 5 * Math.cos(ang + 0.5), e[1] - 5 * Math.sin(ang + 0.5)]], 'sh-torquehead', true, l.tip);
                tag(x + 1, yc, 'M');
                lab.push('M ' + V.fmt.moment(l.Mb));
            }
            info.push({ x: x, X: l.X, hi: hi + 2, yS: yS, lab: lab, b: l.Q && l.b > 0 ? l.b : 0 });
        });
        /* where things are along the shaft: a chain of positions from the left end to each bearing, load and stress raiser,
           above the shaft and its loads */
        var pos = [[0, Y(Dmax / 2)], [L, Y(Dmax / 2)]], yTop = top;
        [V.R1, V.R2].forEach(function (b) { pos.push([b, Y(V.dAt(b) / 2)]); });
        info.forEach(function (q) { yTop = Math.min(yTop, q.hi); pos.push([q.X, q.hi]); if (q.b) { pos.push([q.X + q.b, q.hi]); } });
        V.raisers.forEach(function (r) { var a = Math.max(0, r.s), b2 = Math.min(L, r.e); pos.push([a, Y(r.D / 2) - 1], [b2, Y(r.D / 2) - 1]); });
        pos.sort(function (p, q) { return p[0] - q[0]; });
        var chain = [];
        pos.forEach(function (q) { var last = chain[chain.length - 1]; if (last && Math.abs(X(q[0]) - X(last[0])) < 1) { last[1] = Math.min(last[1], q[1]); } else { chain.push([q[0], q[1]]); } });
        var yc0 = yTop - 18, ctiers = [], cdeep = 0, late = [];           /* late: figures drawn over the leaders of the loads */
        if (chain.length > 2) {
            chain.forEach(function (q) { P.line(X(q[0]), q[1] - 3, X(q[0]), yc0 - 4, 'wd-ext'); P.line(X(q[0]) - 3.5, yc0 + 3.5, X(q[0]) + 3.5, yc0 - 3.5, 'wd-dim'); });
            P.line(X(chain[0][0]), yc0, X(chain[chain.length - 1][0]), yc0, 'wd-dim');
            for (var ci = 1; ci < chain.length; ci++) {
                var tc = window.CORE.mm(nl(chain[ci][0] - chain[ci - 1][0])), wc = tc.length * 6.4 + 4, xa = X(chain[ci - 1][0]), xb = X(chain[ci][0]), xm = (xa + xb) / 2;
                if (xb - xa >= wc + 4) { P.text(xm, yc0 - 4, tc, 'wd-dtxt', 'middle'); continue; }
                var kk = 0; while (kk < ctiers.length && ctiers[kk] > xm - wc / 2) { kk++; }
                ctiers[kk] = xm + wc / 2; cdeep = Math.max(cdeep, kk + 1);
                late.push([xm, yc0 - 17 - kk * 13, tc]);
            }
        } else { yc0 = yTop + 10; }
        /* the labels above it all, each joined to its load by a leader */
        var lastLab = -1e9, yl0 = yc0 - 24 - cdeep * 13;
        info.forEach(function (q, k) {
            if (!q.lab.length) { return; }
            var one = q.lab.join(' · '), lines = one.length * 6.2 <= W * (W < 600 ? 0.5 : 0.6) ? [one] : q.lab, w = 0;
            lines.forEach(function (t) { w = Math.max(w, t.length * 6.2); });
            var lx = Math.max(q.x, lastLab + w / 2 + 8), ly = yl0 - (k % 2) * 14;
            lx = Math.max(w / 2 + 2, Math.min(W - w / 2 - 2, lx));
            P.line(q.x, ly + 4, q.x, Math.min(q.hi, q.yS) - 1, 'sh-leader');
            lines.forEach(function (t, i) { P.text(lx, ly - (lines.length - 1 - i) * 13, t, 'sh-ltxt', 'middle'); });
            lastLab = lx + w / 2;
        });
        late.forEach(function (q) { P.text(q[0], q[1], q[2], 'wd-dtxt cd-bg', 'middle'); });
        /* sizes: the length of every section in a chain, then the overall length below it */
        var yd = Math.max(ybot + 16, Y(-Dmax / 2) + 22, low + 14), bnd = [0], tiers = [];
        V.secs.forEach(function (s) { bnd.push(s.S + s.L); });
        bnd.forEach(function (xb, i) {
            var a = V.secs[i - 1], c = V.secs[i], db = Math.max(a ? a.Db : 0, c ? c.Da : 0);
            P.line(X(xb), Y(-db / 2) + 2, X(xb), yd + 4, 'wd-ext');
        });
        P.line(X(0), yd, X(L), yd, 'wd-dim');
        bnd.forEach(function (xb) { P.line(X(xb) - 3.5, yd + 3.5, X(xb) + 3.5, yd - 3.5, 'wd-dim'); });
        var deep = 0;
        V.secs.forEach(function (s) {
            var t = window.CORE.mm(nl(s.L)), w = t.length * 6.4 + 4, xa = X(s.S), xb = X(s.S + s.L), xm = (xa + xb) / 2;
            if (xb - xa >= w + 4) { P.text(xm, yd - 4, t, 'wd-dtxt', 'middle'); return; }
            /* too short to hold its figure: below the line, dropping a row while it would run into the one before */
            var k = 0;
            while (k < tiers.length && tiers[k] > xm - w / 2) { k++; }
            tiers[k] = xm + w / 2;
            P.text(xm, yd + 14 + k * 13, t, 'wd-dtxt', 'middle');
            deep = Math.max(deep, k + 1);
        });
        var yo = yd + 26 + deep * 13 + (deep ? 6 : 0);
        P.dimH(X(0), X(L), yd + 4, yo, nl(L));
        var lastX = -1e9;
        V.secs.forEach(function (s) {
            var x = X(s.S + s.L / 2), dm = Math.min(s.Da, s.Db), t = window.CORE.mm('Ø' + nl(Math.max(s.Da, s.Db)) + (s.Da !== s.Db ? ' to ' + nl(dm) : ''));
            if (s.L * sc > t.length * 6.2 + 4 && dm * sc / 2 > 14) { P.text(x, Y(dm / 4) + 4, t, 'sh-dtxt', 'middle'); }
            else if (s.L * sc > t.length * 6.2 + 2 && x - lastX > t.length * 6.4) { P.text(x, Y(Math.max(s.Da, s.Db) / 2) - 4, t, 'wd-small', 'middle'); lastX = x; }
        });
        return P.svgFull('The shaft with its bearings, loads and section lengths', W);
    }

    /* ── Chart along the shaft. o: pts [[x, v]], name, unit, xUnit, marks [[x, label]], sf, req ── */
    function nice(lo, hi, n) {
        var span = hi - lo || Math.abs(hi) || 1, raw = span / n, mag = Math.pow(10, Math.floor(Math.log10(raw))), st = [1, 2, 2.5, 5, 10].map(function (k) { return k * mag; }).filter(function (k) { return k >= raw; })[0];
        var a = Math.floor(lo / st) * st, b = Math.ceil(hi / st) * st, out = [];
        for (var v = a; v <= b + st * 1e-6; v += st) { out.push(Math.abs(v) < st * 1e-6 ? 0 : +v.toPrecision(10)); }
        out.step = st;
        return out;
    }
    function lab(v, step) {
        if (v === 0) { return '0'; }
        if (Math.abs(v) >= 1e6) { return v.toExponential(1); }
        var d = Math.max(0, -Math.floor(Math.log10(step) + 1e-9)), m = step / Math.pow(10, Math.floor(Math.log10(step) + 1e-9));
        if (Math.abs(m - 2.5) < 1e-6 && step < 10) { d += 1; }
        return C.num(v, Math.min(d, 8));
    }
    function chart(o, box) {
        var W = Math.round(Math.max(240, o.W || (box.clientWidth || 700) - 4)), H = o.H || 230, P = new Pen();
        var L = 54, R = W - 10, T = 18, B = H - 34;
        var pts = o.pts.filter(function (p) { return isFinite(p[1]); });
        var xs = o.pts.map(function (p) { return p[0]; }), xmin = Math.min.apply(null, xs), xmax = Math.max.apply(null, xs);
        var vs = pts.map(function (p) { return p[1]; }), vmin = Math.min(0, Math.min.apply(null, vs)), vmax = Math.max(0, Math.max.apply(null, vs));
        if (o.range) { vmin = Math.min(vmin, o.range[0]); vmax = Math.max(vmax, o.range[1]); }
        if (o.sf) { vmin = 0; vmax = Math.max(o.req * 1.5, Math.min(vmax, Math.max(o.req * 4, Math.min.apply(null, vs) * 4))); }
        if (vmax - vmin < 1e-12) { vmax = vmin + 1; }
        var ticks = nice(vmin, vmax, 4), y0 = ticks[0], y1 = ticks[ticks.length - 1], xn = nice(xmin, xmax, W < 420 ? 4 : 6);
        var xt = xn.filter(function (v) { return v >= xmin - 1e-9 && v <= xmax + 1e-9; });
        function X(v) { return L + (v - xmin) / (xmax - xmin || 1) * (R - L); }
        function Y(v) { return B - (Math.max(y0, Math.min(y1, v)) - y0) / (y1 - y0) * (B - T); }
        ticks.forEach(function (v) { P.line(L, Y(v), R, Y(v), v === 0 ? 'pl-zero' : 'pl-grid'); P.text(L - 5, Y(v) + 4, lab(v, ticks.step), 'pl-ctxt', 'end'); });
        xt.forEach(function (v) { P.line(X(v), B, X(v), B + 4, 'pl-grid'); P.text(X(v), B + 16, lab(v, xn.step), 'pl-ctxt', 'middle'); });
        P.line(L, T, L, B, 'pl-axis'); P.line(L, B, R, B, 'pl-axis');
        (o.marks || []).forEach(function (m) { P.line(X(m[0]), T, X(m[0]), B, 'sh-mark'); P.text(X(m[0]) + 3, T + 9, m[1], 'pl-ctxt'); });
        if (o.sf) { P.line(L, Y(o.req), R, Y(o.req), 'pl-req'); P.text(R - 2, Y(o.req) - 4, 'Required ' + C.num(o.req, 2), 'pl-ctxt', 'end'); }
        if (o.lim) { P.line(L, Y(o.lim), R, Y(o.lim), 'pl-lim'); }
        if (pts.length > 1) {
            var d = pts.map(function (p, i) { return (i ? 'L' : 'M') + f(X(p[0])) + ' ' + f(Y(p[1])); }).join('');
            P.path(d, 'pl-curve');
        }
        P.text(L, T - 6, o.name + (o.unit ? ' (' + o.unit + ')' : ''), 'pl-ctitle');
        P.text((L + R) / 2, H - 4, 'Along the shaft, x (' + o.xUnit + ')', 'pl-ctxt', 'middle');
        P.ext(0, 0); P.ext(W, H - 2);
        return P.svgFull(o.name + ' along the shaft', W);
    }
    window.SHAFTDRAW = { shaft: shaft, chart: chart };
})();
