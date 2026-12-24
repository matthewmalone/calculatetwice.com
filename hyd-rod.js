/* hyd-rod.js – buckling of a hydraulic cylinder rod in compression: Euler for a slender rod, Johnson's parabola for a short one,
   the rod taken as a strut over the whole length between the mountings. SI units: m, Pa, N. Shared code: fluid-power-ui.js. */
(function () {
    'use strict';
    var PI = Math.PI, U = window.HUI;
    /* ── Data ── mountings: name, strokes between the mountings with the rod out, end factor K, back mounting (pin, wall or trunnion),
       where it is (0 cap end, 0.5 middle, 1 head end), rod end (fixed, pin or free) */
    var MOUNTS = [
        ['pp', 'Rear clevis, rod end pivoted and guided', 2, 1, 'pin', 0, 'pin'],
        ['tf', 'Front trunnion, rod end pivoted and guided', 1, 1, 'pin', 1, 'pin'],
        ['tm', 'Middle trunnion, rod end pivoted and guided', 1.5, 1, 'pin', 0.5, 'pin'],
        ['ff', 'Front flange or feet, rod end fixed and guided', 1, 0.5, 'wall', 1, 'fixed'],
        ['fp', 'Front flange or feet, rod end pivoted and guided', 1, 0.7, 'wall', 1, 'pin'],
        ['fr', 'Front flange or feet, rod end free', 1, 2, 'wall', 1, 'free'],
        ['rf', 'Rear flange, rod end fixed and guided', 2, 0.5, 'wall', 0, 'fixed'],
        ['rp', 'Rear flange, rod end pivoted and guided', 2, 0.75, 'wall', 0, 'pin'],
        ['rr', 'Rear flange, rod end free', 2, 2, 'wall', 0, 'free']];
    /* rod materials as round bar: name, E (GPa), least yield strength (MPa) up to each diameter (mm). The last diameter is where the list ends:
       C45E of EN 10083-2, 42CrMo4 of EN 10083-3, stainless steels of EN 10088-3, solution annealed. Chrome plated bar: typical, by the grade */
    var MATS = [['Steel C45E, quenched and tempered', 210, [[16, 490], [40, 430], [100, 370]]], ['Steel C45E, normalised', 210, [[16, 340], [100, 305], [250, 275]]],
        ['Steel 42CrMo4, quenched and tempered', 210, [[16, 900], [40, 750], [100, 650], [160, 550], [250, 500]]], ['Chrome plated bar 1045, 75 ksi', 207, [[250, 517]]], ['Chrome plated bar 1045, 100 ksi', 207, [[250, 690]]],
        ['Stainless steel 1.4301', 200, [[160, 190]]], ['Duplex stainless steel 1.4462', 200, [[160, 450]]]];
    var DMAX = 5, SMAX = 1000;                                                    /* m: where the search for a rod and for a stroke ends */
    /* yield strength (Pa) of material i at a rod diameter d (m), or null past the end of its list */
    function yieldAt(i, d) { var b = MATS[i][2]; for (var k = 0; k < b.length; k++) { if (d * 1000 <= b[k][0] + 1e-6) { return b[k][1] * 1e6; } } return null; }
    /* the diameters (m) at which the strength of material i changes, the end of its list last */
    function steps(i) { return MATS[i][2].map(function (q) { return q[0] / 1000; }); }
    /* ── Calculation ── */
    function critical(d, Lk, E, Re) {
        var A = PI * d * d / 4, I = PI * Math.pow(d, 4) / 64, i = d / 4, lam = Lk / i, l1 = PI * Math.sqrt(2 * E / Re), eul = PI * PI * E * I / (Lk * Lk);
        var sl = lam >= l1;
        return { A: A, I: I, i: i, lam: lam, l1: l1, euler: sl, Fe: eul, F: sl ? eul : A * Re * (1 - Re * lam * lam / (4 * PI * PI * E)) };
    }
    /* o: d, D (bore, or null for a load given on its own), s, L0 (length beyond the strokes), L (unsupported length, or null to work it out), mount, E,
       span (true when L is the span between intermediate guides, not the distance of the mountings), Re (Pa, or a function of the diameter), steps (diameters at which Re changes, or null), F, nu, lists (rod sizes, one list for each series) */
    function calc(o) {
        var m = MOUNTS.filter(function (q) { return q[0] === o.mount; })[0], Lauto = m[2] * o.s + o.L0, L = o.L === null ? Lauto : o.L, Lk = m[3] * L;
        function re(d) { return typeof o.Re === 'function' ? o.Re(d) : o.Re; }
        function fits(d, k) { var y = re(d); return y !== null && critical(d, k, o.E, y).F >= o.nu * o.F * (1 - 1e-9); }
        if (o.D !== null && !(o.d < o.D)) { return { err: 'The rod is as thick as the bore. Enter a rod smaller than the bore.' }; }
        /* with the rod out the mountings are at least as far apart as the strokes between them */
        if (o.L !== null && !o.span && o.L < m[2] * o.s * (1 - 1e-9)) { return { err: 'The length entered is too short for this mounting. With a stroke of ' + U.show('mmd', o.s, 4) + ' the distance between the mountings is over ' + U.show('mmd', m[2] * o.s, 4) + ' with the rod extended. Select a span between guides if intermediate guides support the rod.', badge: 'Length conflicts with the mounting' }; }
        if (re(o.d) === null) { return { err: 'This rod material has no listed yield strength over ' + U.show('mmd', o.steps[o.steps.length - 1], 4) + '. Choose another material or enter user-defined values.', badge: 'No strength listed' }; }
        var r = critical(o.d, Lk, o.E, re(o.d)); r.Re = re(o.d);
        r.m = m; r.Lauto = Lauto; r.L = L; r.Lk = Lk; r.Fp = r.F / o.nu; r.sf = r.F / o.F; r.sig = o.F / r.A; r.sy = r.Re / r.sig;
        /* the smallest diameter that holds, looked for between the steps of the yield strength. None when no listed diameter does */
        var lo, hi, i, k, x, st = [1e-5].concat(o.steps || [DMAX]);
        r.dreq = null; r.dend = st[st.length - 1];
        for (k = 1; k < st.length; k++) {
            if (!fits(st[k], Lk)) { continue; }
            lo = st[k - 1] * (1 + 1e-7); hi = st[k];
            if (fits(lo, Lk)) { r.dreq = lo; break; }
            for (i = 0; i < 70; i++) { x = (lo + hi) / 2; if (fits(x, Lk)) { hi = x; } else { lo = x; } }
            r.dreq = hi; break;
        }
        /* the first rod of each series that holds and still goes into the bore */
        r.std = o.lists.map(function (a) { return a.filter(function (q) { return (o.D === null || q < o.D * (1 - 1e-9)) && fits(q, Lk); })[0] || null; });
        /* the longest stroke that still holds the safety factor, Infinity past the end of the search */
        r.smax = null;
        if (o.L === null) {
            lo = 0; hi = SMAX;
            if (!fits(o.d, m[3] * o.L0)) { r.smax = 0; }
            else if (fits(o.d, m[3] * (m[2] * SMAX + o.L0))) { r.smax = Infinity; }
            else { for (i = 0; i < 80; i++) { x = (lo + hi) / 2; if (fits(o.d, m[3] * (m[2] * x + o.L0))) { lo = x; } else { hi = x; } } r.smax = lo; }
        }
        return r;
    }
    /* ── Drawings ── the cylinder with its rod out, how it is held, and the shape it buckles to. o: W, m (a row of MOUNTS), d and D (m, D or null), t (labels: F, L, Lk, d, D) */
    function draw(o) {
        var W = Math.max(300, o.W || 460), P = new U.Pen(), t = o.t, m = o.m, pinB = m[4] === 'pin', back = m[5], end = m[6], hb = window.CYL.size(o.D || o.d / 0.6, 0, 1, 400, 26, 62, 0.08).hb, yc = 70 + hb / 2;
        var x0 = pinB && back === 0 ? 42 : 24, xF = W - (end === 'free' ? 94 : 74), bl = (xF - x0) * 0.48, xb = x0 + bl, q0 = o.D ? o.d / o.D : 0.6, xm = x0 + bl * back, re = end === 'free' ? xF : end === 'pin' ? xF - 6 : xF - 16;
        var b = window.CYL.body(P, { x0: x0, xh: xb, yc: yc, hb: hb, q: q0, k: o.tube ? o.tube.k : 1.2, x: 1, re: re, fc: 'p', fr: 'r', small: true }), Rb = b.Rb, r = b.r;
        /* the back mounting: an eye on its pin, a trunnion, or a flange on a wall */
        var xL = xm;
        function stand(x, y) { P.poly([[x, y], [x - 10, y + 17], [x + 10, y + 17]], 'hy-mass'); P.line(x - 16, y + 17, x + 16, y + 17, 'hy-fixed'); for (var h = x - 16; h < x + 13; h += 7) { P.line(h + 5, y + 17, h, y + 23, 'hy-hatch'); } }
        if (pinB) {
            if (back === 0) { xL = x0 - 16; stand(xL, yc); P.rect(xL, yc - 6, x0 - xL, 12, 'hy-steel'); P.circle(xL, yc, 8, 'hy-steel'); }
            else { if (back === 1) { xL = xm = xb - 5; } stand(xm, yc + Rb); }
            P.circle(xL, yc, 4, 'hy-pin');
        } else {
            var fx = back ? xb : x0 - 6; xL = back ? xb + 6 : x0 - 6;
            if (back) { P.rect(fx, yc - Rb - 13, 6, Rb + 13 - r, 'hy-steel'); P.rect(fx, yc + r, 6, Rb + 13 - r, 'hy-steel'); P.wall(xL, yc - Rb - 15, yc - r - 5, 1); P.wall(xL, yc + r + 5, yc + Rb + 15, 1); }
            else { P.rect(fx, yc - Rb - 13, 6, 2 * Rb + 26, 'hy-steel'); P.wall(xL, yc - Rb - 15, yc + Rb + 15, -1); }
        }
        /* the rod end and its guide */
        if (end !== 'free') {
            var rg = end === 'pin' ? Math.max(9, r + 2) : r + 6;
            [-1, 1].forEach(function (s) { var y = yc + s * (rg + 3); P.line(xF - 22, y, xF + 22, y, 'hy-fixed'); for (var x = xF - 22; x < xF + 19; x += 7) { P.line(x, y + (s < 0 ? -6 : 0), x + 6, y + (s < 0 ? 0 : 6), 'hy-hatch'); } });
            if (end === 'pin') { P.circle(xF, yc, rg, 'hy-steel'); P.circle(xF, yc, 4, 'hy-pin'); } else { P.rect(xF - 16, yc - rg, 32, 2 * rg, 'hy-steel', 2); }
        }
        P.arrow(W - 5, yc, xF + (end === 'free' ? 6 : 24), yc); P.text(W - 4, yc - 34, t.F, 'fl-ltxt', 'end');
        /* the buckled shape */
        var pts = [], n = 40, amp = Rb + 10, k, u, y, xE = xF;
        for (k = 0; k <= n; k++) {
            u = k / n;
            if (end === 'free') { y = 1 - Math.cos(PI * u / 2); }
            else if (pinB) { y = Math.sin(PI * u); }
            else if (end === 'pin') { var q = 4.4934; y = (q * (1 - Math.cos(q * u)) + Math.sin(q * u) - q * u) / 6.29; }   /* tan q = q */
            else { y = (1 - Math.cos(2 * PI * u)) / 2; }
            pts.push([xL + (xE - xL) * u, yc - amp * y]);
        }
        P.pline(pts, 'pl-defl');
        /* the bore and the rod, each with a leader from below, then the length between the mountings */
        function lead(x, y, s) { if (!s) { return; } P.line(x, yn - 13, x, y + 5, 'wd-dim'); P.head(x, y, -PI / 2, 'bs-dimhead', 6); P.text(x, yn, s, 'wd-dtxt', 'middle'); }
        var yn = yc + Rb + 42, xD = b.xi + (b.xe - b.xi) * (pinB && back === 0.5 ? 0.12 : 0.42), xd = xb + (xF - xb) * 0.5; lead(Math.max(xD, 40), yc + b.R, t.D); lead(xd, yc + r, t.d);
        var yd = yn + 26, H = yd + 44; P.ext(xL, yc + Rb + 27, xL, yd + 4); P.ext(xF, end === 'free' ? yc + r + 3 : yc + rg + 13, xF, yd + 4); P.dimH(xL, xF, yd, t.L, true);
        P.text((xL + xF) / 2, yd + 35, t.Lk, 'wd-dtxt', 'middle');
        return U.svg(W, H, P, 'The cylinder with its rod extended and the buckled shape');
    }
    window.HYDROD = { MOUNTS: MOUNTS, MATS: MATS, SMAX: SMAX, yieldAt: yieldAt, steps: steps, critical: critical, calc: calc, draw: draw };
})();
