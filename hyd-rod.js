/* hyd-rod.js – buckling of a hydraulic cylinder rod in compression: Euler for a slender rod, Johnson's parabola for a short one. The cylinder is a strut of the
   rod section over the whole length between the mountings, a strut in steps with the barrel and the rod each at its own stiffness, or both. The bending
   from the weight, an initial bow, the play in the guides and an offset load is added in the deflected shape, up to the yield strength.
   SI units: m, Pa, N, rad. Shared code: fluid-power-ui.js, cyl-data.js, hyd-column.js. */
(function () {
    'use strict';
    var PI = Math.PI, U = window.HUI, CD = window.CYLDATA, HC = window.HYDCOL, G = 9.80665, RHO = 7850, OIL = 870;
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
    var MATS = CD.RODS;
    var KTH = { pinpin: 1, wallfixed: 0.5, wallpin: 0.69916, wallfree: 2 };        /* the end factors of the theory, that the column in steps has on its own */
    var DMAX = 5, SMAX = 1000;                                                    /* m: where the search for a rod and for a stroke ends */
    /* yield strength (Pa) of material i at a rod diameter d with a bore di (m), or null past the end of its list, and for a hollow bar that has no bore */
    function yieldAt(i, d, di) { var w = MATS[i][3] === 'wall', q; if (w && !(di > 0)) { return null; } q = CD.at(MATS, i, w ? (d - di) / 2 : d); return q ? q.Re : null; }
    /* the diameters (m) at which the strength of material i changes, the end of its list last */
    function steps(i, di) { var w = MATS[i][3] === 'wall'; return MATS[i][2].map(function (q) { return w ? (di || 0) + q[0] / 500 : q[0] / 1000; }); }
    /* ── Calculation ── */
    function second(d, di) { return PI * (Math.pow(d, 4) - Math.pow(di || 0, 4)) / 64; }
    function johnson(Fe, A, Re) { return Fe <= A * Re / 2 ? Fe : A * Re * (1 - A * Re / (4 * Fe)); }
    function critical(d, Lk, E, Re, di) {
        var A = PI * (d * d - (di || 0) * (di || 0)) / 4, I = second(d, di), i = Math.sqrt(I / A), lam = Lk / i, l1 = PI * Math.sqrt(2 * E / Re), eul = PI * PI * E * I / (Lk * Lk);
        return { A: A, I: I, i: i, lam: lam, l1: l1, euler: lam >= l1, Fe: eul, F: johnson(eul, A, Re) };
    }
    /* the steps of the column for a rod d, a stroke s or a given length L: the barrel from its mounting to the gland, then the rod */
    function parts(o, m, s, L) {
        if (o.share !== undefined) { return { Lb: L * o.share, Lr: L * (1 - o.share) }; }            /* the chart keeps the proportions of the cylinder */
        var front = m[4] === 'wall' && m[5] === 1, Lr = front || !o.Do ? L : Math.min(L, s + Math.min(o.x0, o.L0 === undefined ? o.x0 : Infinity));
        return { Lb: Math.max(0, L - Lr), Lr: Lr };
    }
    /* o: d, di (bore of the rod, 0 when solid), D (bore, or null for a load given on its own), Do (outside diameter of the barrel, or null), Eb and Rb (its modulus and yield strength), closed (its ends carry the pressure), p,
       s, L0 (length beyond the strokes), x0 (rod beyond the gland when retracted), L (unsupported length, or null to work it out), mount, E,
       span (true when L is the span between intermediate guides, not the distance of the mountings), Re (Pa, or a function of the diameter), steps (diameters at which Re changes, or null), F, nu,
       by (low: the lower of both ways, step: barrel and rod in steps, rod: the rod section over the whole length),
       lg (distance between the guides, between which the rod bends in the column in steps: ISO/TS 13725),
       sag (null, or { cos (cosine of the angle above the level), bow (share of the length), play (rad), e (m) }), lists (rod sizes, one list for each series), quick (true for the safety factor alone) */
    function calc(o) {
        var m = MOUNTS.filter(function (q) { return q[0] === o.mount; })[0], di = o.di || 0, Lauto = m[2] * o.s + o.L0, L = o.L === null ? Lauto : o.L, end = m[6], base = m[4], kth = KTH[base + end], design = Math.pow(kth / m[3], 2);
        var canStep = !!o.Do && !o.span, by = canStep ? o.by : 'rod', Ib = canStep ? second(o.Do, o.D) : 0, wb = canStep ? (PI / 4 * (o.Do * o.Do - o.D * o.D) * RHO + PI / 4 * o.D * o.D * OIL) * G : 0;
        function re(d) { return typeof o.Re === 'function' ? o.Re(d) : o.Re; }
        function lens(s) { return o.L === null ? m[2] * s + o.L0 : o.L; }
        /* the elastic column of one way of taking it. f: a factor on the weight */
        function segs(step, d, q, f) {
            var c = o.sag ? o.sag.cos * f : 0, wr = PI / 4 * (d * d - di * di) * RHO * G * c, k = o.sag ? o.sag.play : 0, a = [], Er = o.E * second(d, di), turn = step && o.lg ? o.lg / (3 * Er) : 0;
            if (q.Lb > 1e-9) { a.push({ L: q.Lb, EI: step ? o.Eb * Ib : Er, w: canStep ? wb * c : wr }); }
            a.push({ L: q.Lr, EI: Er, w: wr, k: k, c: turn }); return a;
        }
        function elastic(step, d, s) { var q = parts(o, m, s, lens(s)); return step && (q.Lb > 1e-9 || o.lg) ? design * HC.critical(segs(true, d, q, 0).map(function (z) { return { L: z.L, EI: z.EI, c: z.c }; }), base, end) : PI * PI * o.E * second(d, di) / Math.pow(m[3] * lens(s), 2); }
        /* the largest share of its yield strength that any section reaches with every load times f, or Infinity at the critical load */
        function reach(step, d, s, f) {
            var Le = lens(s), q = parts(o, m, s, Le), P = f * o.F, A = PI / 4 * (d * d - di * di), W = second(d, di) / (d / 2), z = segs(step, d, q, f), r = HC.bend(z, base, end, P, { e: o.sag.e, bow: o.sag.bow * Le }), u, sb;
            if (!r) { return { u: Infinity }; }
            var Mr = r.M[r.M.length - 1], Mb = z.length > 1 ? r.M[0] : 0; if (!step) { Mr = Math.max(Mr, Mb); Mb = 0; }
            u = (P / A + Mr / W) / re(d); sb = 0;
            if (step && Mb && o.Rb) {                                             /* the barrel at its outside: the working pressure, with the bending in the axial direction */
                var k2 = o.Do * o.Do - o.D * o.D, pf = o.p || 0, h = 2 * pf * o.D * o.D / k2, ax = (o.closed === false ? 0 : pf * o.D * o.D / k2) + Mb / (Ib / (o.Do / 2)); sb = Math.sqrt(h * h - h * ax + ax * ax) / o.Rb;
                ax -= 2 * Mb / (Ib / (o.Do / 2)); sb = Math.max(sb, Math.sqrt(h * h - h * ax + ax * ax) / o.Rb);
            }
            return { u: Math.max(u, sb), rod: u, barrel: sb, Mr: Mr, Mb: Mb, y: r.y, pts: r.pts };
        }
        function ways() { return by === 'low' ? [true, false] : [by === 'step']; }
        function fits(d, s) {
            var y = re(d); if (y === null || !(d > di)) { return false; }
            var A = PI / 4 * (d * d - di * di), F = o.nu * o.F * (1 - 1e-9);
            return ways().every(function (st) { return johnson(elastic(st, d, s), A, y) >= F && (!o.sag || reach(st, d, s, o.nu * (1 - 1e-9)).u <= 1); });
        }
        if (o.D !== null && !(o.d < o.D)) { return { err: 'The rod is as thick as the bore. Enter a rod smaller than the bore.' }; }
        if (!(di < o.d)) { return { err: 'The bore of the rod is as large as the rod. Enter a smaller bore.' }; }
        if (canStep && !(o.Do > o.D)) { return { err: 'The outside diameter of the barrel must be larger than its bore.' }; }
        /* with the rod out the mountings are at least as far apart as the strokes between them */
        if (o.L !== null && !o.span && o.L < m[2] * o.s * (1 - 1e-9)) { return { err: 'The length entered is too short for this mounting. With a stroke of ' + U.show('mmd', o.s, 4) + ' the distance between the mountings is over ' + U.show('mmd', m[2] * o.s, 4) + ' with the rod extended. Select a span between guides if intermediate guides support the rod.', badge: 'Length conflicts with the mounting' }; }
        if (re(o.d) === null) { return { err: o.hollowOnly && !di ? 'This steel is a hollow bar. Enter the bore of the rod, or choose another material.' : 'This rod material has no listed yield strength over ' + (o.hollowOnly ? 'a wall of ' + U.show('mmd', (o.steps[o.steps.length - 1] - di) / 2, 4) : U.show('mmd', o.steps[o.steps.length - 1], 4)) + '. Choose another material or enter user-defined values.', badge: 'No strength listed' }; }
        var Lk = m[3] * L, r = critical(o.d, Lk, o.E, re(o.d), di), q0 = parts(o, m, o.s, L); r.Re = re(o.d);
        r.Fs = canStep ? johnson(elastic(true, o.d, o.s), r.A, r.Re) : null; r.Fes = canStep ? elastic(true, o.d, o.s) : null; r.Fr = r.F; r.Fer = r.Fe;
        r.Lb = q0.Lb; r.Lr = q0.Lr; r.Ib = Ib; r.by = by; r.stepRules = by === 'step' || by === 'low' && r.Fs < r.F;
        if (r.stepRules) { r.F = r.Fs; r.Fe = r.Fes; r.euler = r.Fes <= r.A * r.Re / 2; }
        r.m = m; r.Lauto = Lauto; r.L = L; r.Lk = Lk; r.Fp = r.F / o.nu; r.sfb = r.F / o.F; r.sig = o.F / r.A; r.sy = r.Re / r.sig; r.sf = r.sfb; r.sag = null;
        /* the factor on every load at which the first section yields */
        if (o.sag) {
            ways().forEach(function (st) {
                var lo = 0, hi = r.sfb * 2.1, i, x, q; for (i = 0; i < 34; i++) { x = (lo + hi) / 2; q = reach(st, o.d, o.s, x); if (q.u <= 1) { lo = x; } else { hi = x; } }
                if (r.sag === null || lo < r.sag.sf) { q = reach(st, o.d, o.s, 1); r.sag = { sf: lo, step: st, M: q.Mr, Mb: q.Mb, y: q.y, pts: q.pts, s: q.rod * r.Re, sb: q.barrel ? q.barrel * o.Rb : 0, barrel: q.barrel > q.rod }; }
            });
            r.sf = Math.min(r.sfb, r.sag.sf);
        }
        r.Fall = r.sf >= r.sfb ? r.Fp : null;
        if (o.quick) { return r; }                                                /* the safety factor alone, for a search over many sizes */
        /* the smallest diameter that holds, looked for between the steps of the yield strength. None when no listed diameter does */
        var lo, hi, i, k, x, st = [Math.max(1e-5, di * 1.02)].concat((o.steps || [DMAX]).filter(function (z) { return z > di * 1.02; }));
        r.dreq = null; r.dend = o.steps ? o.steps[o.steps.length - 1] : DMAX;
        for (k = 1; k < st.length; k++) {
            if (!fits(st[k], o.s)) { continue; }
            lo = st[k - 1] * (1 + 1e-7); hi = st[k];
            if (fits(lo, o.s)) { r.dreq = lo; break; }
            for (i = 0; i < 40; i++) { x = (lo + hi) / 2; if (fits(x, o.s)) { hi = x; } else { lo = x; } }
            r.dreq = hi; break;
        }
        /* the first rod of each series that holds and still goes into the bore */
        r.std = o.lists.map(function (a) { return r.dreq === null ? null : a.filter(function (q) { return q >= r.dreq * (1 - 1e-6) && (o.D === null || q < o.D * (1 - 1e-9)) && fits(q, o.s); })[0] || null; });
        /* the longest stroke that still holds the safety factor, Infinity past the end of the search */
        r.smax = null;
        if (o.L === null) {
            lo = 0; hi = Math.max(o.s, 0.1);
            if (!fits(o.d, 0)) { r.smax = 0; }
            else {
                while (hi < SMAX && fits(o.d, hi)) { lo = hi; hi *= 2; }
                if (hi >= SMAX && fits(o.d, SMAX)) { r.smax = Infinity; }
                else { for (i = 0; i < 40; i++) { x = (lo + hi) / 2; if (fits(o.d, x)) { lo = x; } else { hi = x; } } r.smax = lo; }
            }
        }
        /* the load that keeps the safety factor at a length Lx (m), for the chart */
        r.allow = function (Lx) {
            var keep = [o.L, o.F], F = Infinity; o.L = Lx; o.share = r.Lb / L;
            ways().forEach(function (stp) {
                var a = johnson(elastic(stp, o.d, o.s), r.A, r.Re) / o.nu, lo2 = 0, hi2 = a, z, c;
                if (o.sag) { for (z = 0; z < 16; z++) { c = (lo2 + hi2) / 2; o.F = c; if (reach(stp, o.d, o.s, o.nu).u <= 1) { lo2 = c; } else { hi2 = c; } } a = lo2; }
                F = Math.min(F, a);
            });
            o.L = keep[0]; o.F = keep[1]; delete o.share; return F;
        };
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
        if (o.di > 0) { var rb = r * o.di / o.d; P.line(xb + 4, yc - rb, re, yc - rb, 'wd-hidden'); P.line(xb + 4, yc + rb, re, yc + rb, 'wd-hidden'); }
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
        function lead(x, y, s) { if (!s) { return; } P.line(x, yn - 13, x, y + 5, 'wd-dim'); P.head(x, y, -PI / 2, 'wd-dimhead', 6); P.text(x, yn, s, 'wd-dtxt', 'middle'); }
        var yn = yc + Rb + 42, xD = b.xi + (b.xe - b.xi) * (pinB && back === 0.5 ? 0.12 : 0.42), xd = xb + (xF - xb) * 0.5; lead(Math.max(xD, 40), yc + b.R, t.D); lead(xd, yc + r, t.d);
        var yd = yn + 26, H = yd + 24; P.ext(xL, yc + Rb + 27, xL, yd + 4); P.ext(xF, end === 'free' ? yc + r + 3 : yc + rg + 13, xF, yd + 4); P.dimH(xL, xF, yd, t.L, true);
        return U.svg(W, H, P, 'The cylinder with its rod extended and the buckled shape');
    }
    window.HYDROD = { MOUNTS: MOUNTS, MATS: MATS, SMAX: SMAX, yieldAt: yieldAt, steps: steps, critical: critical, calc: calc, draw: draw, second: second, johnson: johnson };
})();
