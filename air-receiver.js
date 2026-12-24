/* air-receiver.js – compressed air receiver: the volume that carries a peak of demand, the volume that limits how often the
   compressor loads, and the pressure through a peak and the recovery. SI units: m³, m³/s of free air, Pa, s. Shared code: fluid-power-ui.js. */
(function () {
    'use strict';
    var U = window.HUI;
    /* ── Data ── common receiver sizes (L) */
    var SIZES = [50, 100, 200, 270, 500, 720, 900, 1000, 1500, 2000, 3000, 4000, 5000, 6000, 8000, 10000, 12000, 15000, 20000, 25000, 30000, 40000, 50000];
    var GAL = [20, 30, 60, 80, 120, 200, 240, 400, 500, 660, 1060, 1550, 2200, 2560, 3000, 3800, 5000, 8000, 10000];      /* US gallons */
    /* ── Calculation ── */
    /* o: Qc (compressor), run (true when it runs through the peak), eq (rows of number, use of each, share of the time), sim (share that may
       run at once), p1, p2 (highest and lowest pressure, gauge), t (length of the peak), f (loadings a second allowed), dps (load to unload),
       pa, T (air in the receiver, °C), Tn (free air stated at, °C), V (chosen, or null for the next size in litres) */
    function calc(o) {
        var r = {}, k = o.pa * (o.T + 273.15) / (o.Tn + 273.15);                    /* pressure a volume of free air adds, for each volume of receiver */
        if (!(o.p1 > o.p2)) { return { err: 'The highest pressure must be above the lowest one.' }; }
        r.band = Math.min(o.dps, o.p1 - o.p2); r.clash = o.dps > (o.p1 - o.p2) * (1 + 1e-9);      /* the compressor can switch only within the interval of the receiver */
        r.Qall = o.eq.reduce(function (s, q) { return s + q[0] * q[1]; }, 0); r.Qav = o.eq.reduce(function (s, q) { return s + q[0] * q[1] * q[2]; }, 0);
        r.Qpk = Math.max(r.Qall * o.sim, r.Qav); r.simu = r.Qall > 0 ? r.Qpk / r.Qall : 0; r.Qs = o.run ? o.Qc : 0; r.Qnet = Math.max(0, r.Qpk - r.Qs); if (r.Qnet < 1e-9 * o.Qc) { r.Qnet = 0; }      /* the compressor unloads at the highest pressure, so a surplus adds nothing */
        r.Vp = r.Qnet * o.t * k / (o.p1 - o.p2);
        r.x = Math.min(1, r.Qav / o.Qc); r.y = r.Qav < o.Qc ? r.x * (1 - r.x) : 0;
        r.Vc = o.Qc * r.y * k / (o.f * r.band); r.Vcm = 0.25 * o.Qc * k / (o.f * r.band);      /* at this demand, and at the worst, half the delivery */
        r.Vreq = Math.max(r.Vp, r.Vcm); r.gov = r.Vp >= r.Vcm ? 'peak' : 'cycle';
        /* the next size of each list, whatever units the page shows */
        r.std = SIZES.filter(function (x) { return x / 1000 >= r.Vreq * (1 - 1e-9); })[0] || null; r.gal = GAL.filter(function (x) { return x * 3.785411784e-3 >= r.Vreq * (1 - 1e-9); })[0] || null;
        r.V = o.V !== null ? o.V : r.std ? r.std / 1000 : Math.ceil(r.Vreq * 0.1) * 10; r.custom = o.V === null && !r.std;
        r.store = r.V * (o.p1 - o.p2) / k; r.held = r.V * (o.p1 + o.pa) / k;
        /* the peak: the pressure falls at a steady rate, and what the equipment can use ends at the lowest pressure */
        r.tmax = r.Qnet > 0 ? r.store / r.Qnet : null; r.ok = r.tmax === null || r.tmax >= o.t * (1 - 1e-9);
        r.tend = r.tmax === null ? o.t : Math.min(o.t, r.tmax); r.dp = r.Qnet * r.tend * k / r.V; r.pend = o.p1 - r.dp; r.unmet = r.Qnet * (o.t - r.tend);
        r.Qr = o.Qc - r.Qav; r.short = r.Qav > o.Qc || (r.dp > 0 && !(r.Qr > 0));
        r.trec = r.dp > 0 ? (r.Qr > 0 ? r.dp * r.V / (k * r.Qr) : null) : 0;
        r.fc = r.V > 0 ? o.Qc * r.y * k / (r.V * r.band) : 0; r.k = k;
        /* the pressure against the time through the peak and after it, until it is back or for as long as tm */
        r.hist = function (tm) {
            var a = [[0, o.p1], [r.tend, r.pend]]; if (r.tend < o.t) { a.push([o.t, r.pend]); }
            if (r.dp <= 0) { a.push([o.t + tm, o.p1]); return a; }
            if (r.trec !== null && r.trec <= tm) { a.push([o.t + r.trec, o.p1]); if (r.trec < tm) { a.push([o.t + tm, o.p1]); } } else { a.push([o.t + tm, Math.max(o.p2, r.pend + r.Qr * tm * k / r.V)]); }
            return a;
        };
        return r;
    }
    /* ── Drawings ── the receiver between the compressor and the users. o: W, t (labels: Qc, Qd, p, V, store) */
    function draw(o) {
        var W = Math.max(300, o.W || 460), H = 236, P = new U.Pen(), t = o.t, cx = W / 2, w = 84, h = 128, y0 = 34, yb = y0 + h, yi = y0 + 36, yo = y0 + 92;
        P.rect(cx - w / 2 + 8, yb - 6, 8, 24, 'hy-steel'); P.rect(cx + w / 2 - 16, yb - 6, 8, 24, 'hy-steel'); P.line(cx - w / 2 - 6, yb + 18, cx + w / 2 + 6, yb + 18, 'hy-fixed');
        P.line(cx - w / 2 - 60, yo, cx - w / 2, yo, 'hy-linea'); P.line(cx + w / 2, yi, W - 46, yi, 'hy-linea');
        P.rect(cx - w / 2, y0, w, h, 'hy-gasbg', 26); P.rect(cx - w / 2, y0, w, h, 'hy-tankair', 26);
        /* the compressor */
        var xc = Math.max(24, cx - w / 2 - 76); P.circle(xc, yo, 18, 'hy-sym'); P.line(xc + 18, yo, cx - w / 2 - 58, yo, 'hy-linea');
        /* the arrows stand clear of the pipes */
        P.arrow(xc + 24, yo - 13, cx - w / 2 - 6, yo - 13, 'hy-flowp', 'hy-flowph', 10); P.arrow(W - 40, yi, W - 6, yi, 'hy-flowp', 'hy-flowph', 10);
        P.circle(cx, y0 - 10, 9, 'hy-sym'); P.line(cx, y0 - 10, cx + 5, y0 - 15, 'hy-node'); P.text(cx + 15, y0 - 8, t.p, 'wd-dtxt');
        P.text(cx, y0 + 62, t.V, 'wd-gtxt', 'middle');
        P.text(xc - 18, yo + 36, t.Qc, 'wd-dtxt'); P.text(xc - 18, yo + 52, t.Qc2, 'wd-dtxt'); P.text(W - 4, yi - 26, t.Qd, 'wd-dtxt', 'end'); P.text(W - 4, yi - 11, t.Qd2, 'wd-dtxt', 'end');
        P.text(cx, yb + 38, t.store, 'wd-dtxt', 'middle');
        return U.svg(W, H, P, 'The receiver between the compressor and the equipment');
    }
    window.AIRTANK = { calc: calc, draw: draw, SIZES: SIZES };
})();
