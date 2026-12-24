/* hyd-reservoir.js – hydraulic reservoir: the oil it must hold for the time the oil rests in it, the swing of its level as the
   cylinder rods run out and the oil warms, and the air above. SI units: m, m³, m³/s, °C. Shared code: fluid-power-cylinder.js, fluid-power-ui.js. */
(function () {
    'use strict';
    var CY = window.CYL, U = window.HUI;
    /* ── Data ── nominal tank sizes (L): 63 to 2000 of DIN 24339, April 2016, the others typical */
    var SIZES = [25, 40, 63, 100, 160, 250, 400, 630, 800, 1000, 1250, 1600, 2000, 2500, 3150, 4000, 5000, 6300, 8000, 10000];
    var GAL = [5, 10, 15, 20, 30, 40, 50, 60, 80, 100, 120, 150, 200, 300, 400, 500, 600, 700, 800, 900, 1000, 1500, 2000, 2500, 3000];      /* US gallons, typical */
    /* ── Calculation ── */
    /* o: Q, tr (time the oil rests, s), cyl (rows of number, bore, rod, stroke), Vs (oil in the pipes and components, without the cylinders), beta, Tc, Th,
       air (share of the gross volume of the tank), L, B (inside plan), hmin (lowest level over the floor) */
    function calc(o) {
        var r = { base: o.L * o.B }, bad = null;
        r.Vrod = 0; r.Vcyl = 0; r.Vann = 0;
        o.cyl.forEach(function (q, i) { if (!(q[1] > q[2])) { bad = i + 1; } r.Vrod += q[0] * CY.circle(q[2]) * q[3]; r.Vcyl += q[0] * CY.circle(q[1]) * q[3]; r.Vann += q[0] * (CY.circle(q[1]) - CY.circle(q[2])) * q[3]; });
        if (bad) { return { err: 'The rod of cylinder ' + bad + ' is as thick as its bore. Enter a rod smaller than the bore.' }; }
        if (!(o.Th >= o.Tc)) { return { err: 'The highest oil temperature must be at least the lowest one.' }; }
        r.Vrest = o.Q * o.tr; r.Vres = r.base * o.hmin;                           /* oil for the rest, and the reserve under the lowest level */
        r.Vlow = Math.max(r.Vrest, r.Vres); r.gov = r.Vrest >= r.Vres ? 'rest' : 'reserve';
        r.Vcold = r.Vlow + r.Vrod;                                                /* cold, rods in */
        r.Vsys = o.Vs + r.Vann;                                                   /* oil outside the tank, rods in: the rod side of each cylinder is full */
        r.dVT = o.beta * (o.Th - o.Tc) * (r.Vcold + r.Vsys);                        /* all the oil swells, and the swell ends up in the tank */
        r.Vmax = r.Vcold + r.dVT; r.Vtank = r.Vmax / (1 - o.air); r.Vair = r.Vtank - r.Vmax; r.Vuse = r.Vmax - r.Vres;
        /* the next size of each list, whatever units the page shows: r.std in litres and r.gal in US gallons */
        r.std = SIZES.filter(function (x) { return x / 1000 >= r.Vtank * (1 - 1e-9); })[0] || null; r.gal = GAL.filter(function (x) { return x * 3.785411784e-3 >= r.Vtank * (1 - 1e-9); })[0] || null;
        r.Hstd = r.std ? r.std / 1000 / r.base : null;                            /* height of that tank on the same base */
        r.hlow = r.Vlow / r.base; r.hcold = r.Vcold / r.base; r.hmax = r.Vmax / r.base; r.H = r.Vtank / r.base;
        r.dhrod = r.Vrod / r.base; r.dhT = r.dVT / r.base; r.trest = r.Vlow / o.Q; r.tmax = r.Vmax / o.Q; r.fill = r.Vcold + r.Vsys;
        return r;
    }
    /* ── Drawings ── the tank cut open. o: W, r, hmin, L, t (labels: H, low, cold, max, L, hmin, dh) */
    function draw(o) {
        var W = Math.max(300, o.W || 460), H = 268, P = new U.Pen(), r = o.r, t = o.t, x1 = 58, x2 = W - 128, y1 = 26, y2 = 216, h = y2 - y1, k = h / r.H;
        var yl = y2 - r.hlow * k, yc = y2 - r.hcold * k, ym = y2 - r.hmax * k, yr = y2 - o.hmin * k;
        P.rect(x1, ym, x2 - x1, y2 - ym, 'hy-oil'); P.rect(x1, yl, x2 - x1, y2 - yl, 'hy-oil');
        P.line(x1, ym, x2, ym, 'hy-lvl'); P.line(x1, yc, x2, yc, 'hy-lvl2'); P.line(x1, yl, x2, yl, 'hy-lvl');
        P.pline([[x1, y1], [x1, y2], [x2, y2], [x2, y1], [x1, y1]], 'fl-tank');
        /* the baffle, the return and the suction pipe */
        var xb = (x1 + x2) / 2; P.line(xb, y2, xb, Math.max(y1 + 20, yl + (y2 - yl) * 0.3), 'hy-baffle');
        P.line(x1 + 24, y1 - 16, x1 + 24, y2 - 34, 'hy-pipe'); P.head(x1 + 24, y2 - 16, PI2, 'hy-flowrh', 15); P.line(x2 - 24, y1 - 6, x2 - 24, y2 - 20, 'hy-pipe'); P.head(x2 - 24, y1 - 23, -PI2, 'hy-flowph', 15);
        /* the levels, named at the right and kept clear of each other */
        var ys = [[ym, t.max], [yc, t.cold], [yl, t.low]], last = -99;
        ys.forEach(function (q) { var y = Math.max(q[0] + 4, last + 15); last = y; P.line(x2 + 2, q[0], x2 + 10, y - 4, 'wd-ext'); P.text(x2 + 13, y, q[1], 'wd-dtxt'); });
        P.ext(x1 - 2, y1, x1 - 26, y1); P.ext(x1 - 2, y2, x1 - 26, y2); P.dimV(x1 - 22, y1, y2, t.H);
        P.ext(x1, y2 + 3, x1, y2 + 30); P.ext(x2, y2 + 3, x2, y2 + 30); P.dimH(x1, x2, y2 + 26, t.L, true);
        return U.svg(W, H, P, 'Section of the tank, with its minimum and maximum oil level');
    }
    var PI2 = Math.PI / 2;
    window.HYDTANK = { calc: calc, draw: draw, SIZES: SIZES };
})();
