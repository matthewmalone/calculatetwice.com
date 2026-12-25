/* stack-engine.js – tolerance analysis of linear dimensional chains: worst case and root sum of squares, design of the tolerances,
   the chain at a working temperature, the extended statistical ("six sigma") analysis with process capability, and selective
   assembly with the pairing of sorted subsets. Sizes in mm. Shared code: tol-engine.js for the ISO standard tolerances, and
   thermal-engine.js for the expansion of metals with temperature. */
(function () {
    'use strict';
    function fin(x) { return typeof x === 'number' && isFinite(x); }
    /* the normal distribution: erfc to a relative error under 1.2e-7 over the whole range, so tails in parts per million hold */
    function erfc(x) {
        var z = Math.abs(x), t = 1 / (1 + 0.5 * z);
        var r = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
        return x >= 0 ? r : 2 - r;
    }
    function ncdf(z) { return 0.5 * erfc(-z / Math.SQRT2); }
    function ntail(z) { return 0.5 * erfc(z / Math.SQRT2); }                    /* P(X > z) */
    /* yield (%) and reject (parts per million) of a normal process between LL and UL */
    function yieldOf(LL, UL, m, s) {
        if (!(s > 0)) { var ok = m >= LL - 1e-12 && m <= UL + 1e-12; return { y: ok ? 100 : 0, ppm: ok ? 0 : 1e6 }; }
        var out = ntail((UL - m) / s) + ntail((m - LL) / s);
        out = Math.min(1, out);
        return { y: 100 * (1 - out), ppm: 1e6 * out };
    }
    /* the levels of yield offered: [label, yield %, z] */
    var YIELDS = [['68.27 % (±1 σ)', 68.268948, 1], ['90 %', 90, 1.644854], ['95 %', 95, 1.959964], ['95.45 % (±2 σ)', 95.449974, 2], ['99 %', 99, 2.575829],
        ['99.73 % (±3 σ)', 99.730020, 3], ['99.9 %', 99.9, 3.290527], ['99.95 % (±3.5 σ)', 99.953474, 3.5], ['99.994 % (±4 σ)', 99.993666, 4],
        ['99.9993 % (±4.5 σ)', 99.999320, 4.5], ['99.99994 % (±5 σ)', 99.999943, 5], ['99.999996 % (±5.5 σ)', 99.9999962, 5.5], ['99.9999998 % (±6 σ)', 99.9999998, 6]];

    /* ── One part of the chain: p = { n: nominal ≥ 0, d: +1 increasing or −1 decreasing, up, lo: deviations, k: count } ── */
    function part(p) {
        var k = p.k || 1, mx = p.n + p.up, mn = p.n + p.lo, T = Math.abs(p.up - p.lo);
        return { min: Math.min(mn, mx), max: Math.max(mn, mx), mean: (mn + mx) / 2, T: T, s: T / 6, d: p.d < 0 ? -1 : 1, k: k, n: p.n };
    }
    /* the closed size Z by the worst case (WC) and by the root sum of squares (RSS) */
    function analyse(parts) {
        var Zn = 0, m = 0, T = 0, v = 0;
        parts.forEach(function (p) { var q = part(p); Zn += q.d * q.k * p.n; m += q.d * q.k * q.mean; T += q.k * q.T; v += q.k * q.s * q.s; });
        return { Zn: Zn, mean: m, T: T, min: m - T / 2, max: m + T / 2, s: Math.sqrt(v), up: m + T / 2 - Zn, lo: m - T / 2 - Zn };
    }
    /* the share of each part in the worst-case tolerance and in the variance */
    function shares(parts) {
        var a = analyse(parts), T = a.T, V = a.s * a.s;
        return parts.map(function (p) { var q = part(p); return { wc: T > 0 ? q.k * q.T / T : 0, rss: V > 0 ? q.k * q.s * q.s / V : 0 }; });
    }

    /* ── Design of the tolerances ── the ISO standard tolerance of grade g for a size (mm), and the tolerance unit for sizes */
    /* the grades end at 3150 mm: no tolerance (NaN) for a larger size */
    var IT_MAX = 3150;
    function itTol(size, g) { var T = window.TOL; if (!T || size > IT_MAX) { return NaN; } return T.itGrade(Math.max(0.001, size), g) / 1000; }
    function tolUnit(size) { var D = Math.max(1, size); return (0.45 * Math.cbrt(D) + 0.001 * D) / 1000; }
    function floorTo(x, st) { return Math.floor(x / st + 1e-9) * st; }
    function roundTo(x, st) { return Math.round(x / st) * st; }
    /* o: { LL, UL, mode 'centre' | 'size' | 'both', tol 'dec' | 'it' | 'same', step (mm, for 'dec'), cstep (mm, the step of the centring
       with standard tolerances), itMin (0 none, or grade), z (RSS) }
       parts carry .fix; the result for each method: the new deviations, the closed size, and flags */
    function design(parts, o) {
        var free = [], i;
        parts.forEach(function (p, j) { if (!p.fix) { free.push(j); } });
        var out = { free: free.length };
        if (!free.length) { out.err = 'nofree'; return out; }
        /* a free part beyond the grades cannot be given one */
        out.over = o.mode !== 'centre' && (o.tol !== 'dec' || o.itMin > 0) ? free.filter(function (j) { return parts[j].n > IT_MAX; }) : [];
        if (out.over.length) { out.err = 'over'; return out; }
        ['wc', 'rss'].forEach(function (meth) {
            var P = parts.map(function (p) { return { n: p.n, d: p.d, up: p.up, lo: p.lo, k: p.k || 1, fix: p.fix }; }), r = { flags: [] };
            var step = o.tol === 'dec' ? o.step : (o.cstep || 1e-3) / 10;
            function closed() { return analyse(P); }
            function minTol(j) { return o.itMin > 0 ? itTol(P[j].n, o.itMin) : (o.tol === 'dec' ? 2 * o.step : 1e-4); }
            /* a new tolerance about the same mean deviation, so the mean of the part stays where it was */
            function place(j, T) { var p = P[j], mid = (p.up + p.lo) / 2; p.up = roundTo(mid + T / 2, step / 2); p.lo = p.up - T; }
            /* size: share what the fixed parts leave of the wanted range among the free parts (less one step, for the rounding of the
               centring that follows) */
            if (o.mode !== 'centre') {
                var a = closed(), W = o.mode === 'both' ? o.UL - o.LL - (o.tol === 'dec' ? o.step : (o.cstep || 1e-3)) : 2 * Math.min(o.UL - a.mean, a.mean - o.LL), fixT = 0, fixV = 0, T0 = [], sumT0 = 0, sumT02 = 0;
                P.forEach(function (p) { if (p.fix) { var q = part(p); fixT += p.k * q.T; fixV += p.k * q.s * q.s; } });
                free.forEach(function (j) { var t = Math.abs(P[j].up - P[j].lo); T0.push(t); });
                if (T0.every(function (t) { return t <= 0; })) { T0 = free.map(function (j) { return tolUnit(P[j].n); }); }
                T0.forEach(function (t, q) { var k = P[free[q]].k; sumT0 += k * t; sumT02 += k * t * t; });
                var A = meth === 'wc' ? W - fixT : NaN, B = meth === 'rss' ? Math.pow(W / (2 * o.z), 2) - fixV : NaN;
                function fits(Ts) {
                    if (meth === 'wc') { var s = 0; Ts.forEach(function (t, q) { s += P[free[q]].k * t; }); return s <= A + 1e-9; }
                    var v = 0; Ts.forEach(function (t, q) { v += P[free[q]].k * t * t / 36; }); return v <= B * (1 + 1e-9);
                }
                var room = meth === 'wc' ? A > 0 : B > 0;
                if (!(W > 0)) { r.flags.push('outside'); }
                else if (!room) { r.flags.push('fixed'); }
                var Ts = [];
                if (W > 0 && room) {
                    if (o.tol === 'same') {
                        for (var g = 18; g >= Math.max(1, o.itMin || 1); g--) { Ts = free.map(function (j) { return itTol(P[j].n, g); }); if (fits(Ts)) { r.grade = g; break; } }
                        if (!r.grade) { r.grade = Math.max(1, o.itMin || 1); Ts = free.map(function (j) { return itTol(P[j].n, r.grade); }); }
                    } else {
                        var kf = meth === 'wc' ? A / sumT0 : 6 * Math.sqrt(B) / Math.sqrt(sumT02);
                        Ts = T0.map(function (t) { return t * kf; });
                        if (o.tol === 'dec') { Ts = Ts.map(function (t, q) { return Math.max(floorTo(t, 2 * o.step), minTol(free[q])); }); }
                        else {
                            var gs = [];
                            Ts = Ts.map(function (t, q) {
                                var n = P[free[q]].n, g0 = Math.max(1, o.itMin || 1), gg = g0;
                                for (var g = 18; g >= g0; g--) { if (itTol(n, g) <= t * (1 + 1e-9)) { gg = g; break; } }
                                gs.push(gg); return itTol(n, gg);
                            });
                            /* then a grade coarser for each part in turn, while the chain still closes */
                            var moved = true;
                            while (moved) {
                                moved = false;
                                for (i = 0; i < Ts.length; i++) {
                                    if (gs[i] >= 18) { continue; }
                                    var tr = Ts.slice(); tr[i] = itTol(P[free[i]].n, gs[i] + 1);
                                    if (fits(tr)) { Ts = tr; gs[i]++; moved = true; }
                                }
                            }
                            r.grades = gs;
                        }
                    }
                    Ts.forEach(function (t, q) { place(free[q], t); });
                }
            }
            /* centre: move the free parts so the mean of the closed size sits in the middle of the wanted range */
            if (o.mode !== 'size') {
                var c = closed(), dZ = (o.LL + o.UL) / 2 - c.mean, sw = 0, big = free[0];
                free.forEach(function (j) { var t = P[j].k * Math.abs(P[j].up - P[j].lo); sw += t; if (t > P[big].k * Math.abs(P[big].up - P[big].lo)) { big = j; } });
                var cst = o.tol === 'dec' ? o.step : (o.cstep || 1e-3), done = 0;
                free.forEach(function (j) {
                    var w = sw > 0 ? P[j].k * Math.abs(P[j].up - P[j].lo) / sw : 1 / free.length, sh = roundTo(dZ * w / P[j].k, cst) * P[j].d;
                    P[j].up += sh; P[j].lo += sh; done += P[j].d * P[j].k * sh;
                });
                var rest = roundTo((dZ - done) / P[big].k, cst) * P[big].d;
                P[big].up += rest; P[big].lo += rest;
            }
            P.forEach(function (p) { p.up = Math.round(p.up * 1e7) / 1e7; p.lo = Math.round(p.lo * 1e7) / 1e7; });
            r.parts = P; r.a = closed();
            if (meth === 'wc') { r.ok = r.a.min >= o.LL - 1e-9 && r.a.max <= o.UL + 1e-9; }
            else { r.y = yieldOf(o.LL, o.UL, r.a.mean, r.a.s); r.ok = r.y.ppm <= 1e6 * (1 - ncdf(o.z) + ncdf(-o.z)) * (1 + 1e-6) + 1e-9; }
            out[meth] = r;
        });
        return out;
    }

    /* ── The chain at a working temperature: each part grows by its own coefficient α (10⁻⁶/°C) from 20 °C ── */
    function atTemp(parts, t) {
        var P = parts.map(function (p) {
            var q = part(p), f = 1 + (t - 20) * p.a * 1e-6, mn = q.min * f, mx = q.max * f;
            return { n: p.n * f, d: p.d, up: mx - p.n * f, lo: mn - p.n * f, k: p.k || 1 };
        });
        return { parts: P, a: analyse(P) };
    }
    /* the mean coefficient of a group of metals from 20 °C to t, from its 20–100 °C value */
    function alphaAt(id, a100, t) { var TH = window.THERMAL; return TH && id ? TH.at20(id, a100, t) : a100; }

    /* ── Extended statistical analysis: each part with its own capability Cp and mean shift factor k ── */
    var DISTS = [['Normal, ±3 σ', 1], ['Normal, ±4.5 σ', 1.5], ['Normal, ±6 σ', 2], ['Uniform', 1 / Math.sqrt(3)], ['Triangular', Math.sqrt(6) / 3]];
    function sixSigma(parts) {
        var m = 0, v = 0, v0 = 0, sh = 0;
        var P = parts.map(function (p) {
            var q = part(p), Cpk = p.cp * (1 - p.ks), se = Cpk > 0 ? q.T / (6 * Cpk) : Infinity, s = q.T / (6 * p.cp);
            m += q.d * q.k * q.mean; v += q.k * se * se; v0 += q.k * s * s; sh += q.k * q.T * p.ks / 2;
            return { mean: q.mean, T: q.T, min: q.min, max: q.max, k: q.k, shape: p.shape || 'n', s: s, shift: q.T * p.ks / 2, Cpk: Cpk, se: se };
        });
        /* s: the drifts taken at random, through the wider σe of each dimension; sShort and shift: each dimension's own σ with
           every drift the same way, added up, for the case where all the processes drift together */
        return { parts: P, mean: m, s: Math.sqrt(v), sShort: Math.sqrt(v0), shift: sh };
    }
    /* with no spread the indices have no meaning: the size is then simply compared with the limits */
    function capability(LL, UL, m, s) { return s > 0 ? { Cp: (UL - LL) / (6 * s), Cpk: Math.min(UL - m, m - LL) / (3 * s) } : { Cp: NaN, Cpk: NaN }; }

    /* ── The distribution of a sum of independent dimensions about its mean ── items: [{ shape: 'n' normal, 'u' uniform or 't'
       triangular, s: σ, k: pieces }]. The normal ones add to one normal of σ sn. A uniform one of half width h = σ√3 stays as it is, and a
       triangular one of half width σ√6 is the sum of two uniform ones of half that. lower(x) is P(Z − mean < x): exact formulas for
       the normal alone and for one or two uniform ones, and else the Fourier series of the distribution over a period that holds it
       all, from its characteristic function Π sin(ω h) ÷ (ω h) × exp(−ω² sn² ÷ 2). ── */
    function spread(items) {
        var v = 0, vn = 0, h = [], i, j;
        items.forEach(function (q) {
            if (!(q.s > 0)) { return; }
            var k = q.k || 1; v += k * q.s * q.s;
            if (q.shape === 'u') { for (i = 0; i < k; i++) { h.push(q.s * Math.sqrt(3)); } }
            else if (q.shape === 't') { for (i = 0; i < 2 * k; i++) { h.push(q.s * Math.sqrt(1.5)); } }
            else { vn += k * q.s * q.s; }
        });
        var s = Math.sqrt(v), sn = Math.sqrt(vn), Bd, J, far, W = null, F = null, N = 0;
        h = h.filter(function (x) { return x > 1e-7 * s; }).sort(function (a, b) { return b - a; });
        J = h.length; Bd = h.reduce(function (a, x) { return a + x; }, 0); far = Bd + 9 * sn;
        function H(z) { return z * ncdf(z) + Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI); }
        function sq(x) { return x > 0 ? x * x : 0; }
        var how = !(s > 0) ? 'point' : !J ? 'normal' : !(sn > 0) && J === 1 ? 'one' : !(sn > 0) && J === 2 ? 'two' : J === 1 && h[0] > 2e4 * sn ? 'edge' : 'series';
        function series() {
            W = Math.PI / (1.02 * far); F = [0];
            for (var k = 1; k <= 1e5; k++) {
                var w = k * W, f = Math.exp(-w * w * sn * sn / 2), env = f;
                for (j = 0; j < J; j++) { var a = w * h[j]; f *= Math.sin(a) / a; env *= Math.min(1, 1 / a); }
                F.push(f); if (env < 1e-10) { break; }
            }
            N = F.length - 1;
        }
        function lower(x) {
            if (how === 'point') { return x > 1e-12 ? 1 : 0; }
            if (how === 'normal') { return ncdf(x / s); }
            if (x <= -far) { return 0; }
            if (x >= far) { return 1; }
            if (how === 'one') { return (x + h[0]) / (2 * h[0]); }
            if (how === 'edge') { return Math.min(1, Math.max(0, sn / (2 * h[0]) * (H((x + h[0]) / sn) - H((x - h[0]) / sn)))); }
            if (x > 0) { return 1 - lower(-x); }
            if (how === 'two') { return (sq(x + Bd) - sq(x + h[0] - h[1]) - sq(x - h[0] + h[1])) / (8 * h[0] * h[1]); }
            if (!F) { series(); }
            var r = 0.5 + x * W / (2 * Math.PI);
            for (var k = N; k >= 1; k--) { r += F[k] * Math.sin(k * W * x) / (Math.PI * k); }
            return Math.min(1, Math.max(0, r));
        }
        function pdf(x) {
            if (how === 'point') { return 0; }
            if (how === 'normal') { return Math.exp(-0.5 * x * x / (s * s)) / (s * Math.sqrt(2 * Math.PI)); }
            if (Math.abs(x) > far) { return 0; }
            if (how !== 'series') { var e = 1e-4 * s; return (lower(x + e) - lower(x - e)) / (2 * e); }
            if (!F) { series(); }
            var r = 0.5, n = Math.min(N, 1500);
            for (var k = 1; k <= n; k++) { r += F[k] * Math.cos(k * W * x); }
            return Math.max(0, r * W / Math.PI);
        }
        /* the distance either side of the mean that leaves the share q outside, both tails together; z: the same for a normal one */
        function half(q, z) {
            if (how === 'point') { return 0; }
            if (how === 'normal') { return z * s; }
            var a = 0, b = far, m;
            for (var n = 0; n < 60; n++) { m = (a + b) / 2; if (2 * lower(-m) > q) { a = m; } else { b = m; } if (b - a < 1e-9 * far) { break; } }
            return (a + b) / 2;
        }
        return { s: s, normal: how === 'normal', point: how === 'point', reach: J ? far : Infinity, lower: lower, pdf: pdf, half: half };
    }
    /* rejects between LL and UL of a mean m with the distribution D of spread(): yield (%), rejects (parts per million) and the
       larger tail */
    function rejects(LL, UL, m, D) {
        if (D.point) { var ok = m >= LL - 1e-12 && m <= UL + 1e-12; return { y: ok ? 100 : 0, ppm: ok ? 0 : 1e6, tail: ok ? 0 : 1 }; }
        var a = D.lower(LL - m), c = D.lower(m - UL);
        if (!D.normal) { if (a < 1e-13) { a = 0; } if (c < 1e-13) { c = 0; } }      /* rounding, where a limit sits at the end of the range */
        var out = Math.min(1, a + c);
        return { y: 100 * (1 - out), ppm: 1e6 * out, tail: Math.max(a, c) };
    }
    /* the number of σ of a normal process whose tail beyond one limit is q */
    function zOf(q) {
        if (!(q > 1e-15)) { return Infinity; }
        if (q >= 1) { return -Infinity; }
        var a = -9, b = 9; for (var i = 0; i < 60; i++) { var m = (a + b) / 2; if (ntail(m) > q) { a = m; } else { b = m; } }
        return (a + b) / 2;
    }

    /* ── Selective assembly ── each part sorted into ns subsets of equal width; a combination takes one subset of each part, and all
       k identical pieces of a part from the same subset */
    function subsets(p) { var q = part(p), ns = Math.max(1, p.ns || 1), w = q.T / ns, r = []; for (var s = 0; s < ns; s++) { r.push([q.min + s * w, q.min + (s + 1) * w]); } return r; }
    function contrib(p, lim) { var k = p.k || 1; return p.d < 0 ? [-k * lim[1], -k * lim[0]] : [k * lim[0], k * lim[1]]; }
    function comboRange(parts, pick, full) {
        var lo = 0, hi = 0;
        parts.forEach(function (p, i) { var q = part(p), c = contrib(p, full === i ? [q.min, q.max] : subsets(p)[pick[i]]); lo += c[0]; hi += c[1]; });
        return [lo, hi];
    }
    /* every combination whose closed size keeps within LL to UL (and, with o.swap ≥ 0, within LL2 to UL2 with that part unsorted) */
    function search(parts, o) {
        var n = parts.length, C = parts.map(function (p) { return subsets(p).map(function (l) { return contrib(p, l); }); });
        var full = parts.map(function (p) { var q = part(p); return contrib(p, [q.min, q.max]); });
        var remMinHi = [], remMaxLo = [], i, total = 1;
        C.forEach(function (c) { total *= c.length; });
        remMinHi[n] = 0; remMaxLo[n] = 0;
        for (i = n - 1; i >= 0; i--) {
            remMinHi[i] = remMinHi[i + 1] + Math.max.apply(null, C[i].map(function (c) { return c[0]; }));
            remMaxLo[i] = remMaxLo[i + 1] + Math.min.apply(null, C[i].map(function (c) { return c[1]; }));
        }
        var list = [], count = 0, used = C.map(function (c) { return c.map(function () { return 0; }); }), pick = [], cap = o.cap || 5000, eps = 1e-9;
        function ok2(pk) {
            if (!(o.swap >= 0)) { return true; }
            var lo = 0, hi = 0; for (var j = 0; j < n; j++) { var c = j === o.swap ? full[j] : C[j][pk[j]]; lo += c[0]; hi += c[1]; }
            return lo >= o.LL2 - eps && hi <= o.UL2 + eps;
        }
        var visits = 0, maxV = o.maxVisit || 2e6, partial = false;
        function dfs(i, lo, hi) {
            if (partial || ++visits > maxV) { partial = true; return; }
            if (lo + remMinHi[i] < o.LL - eps || hi + remMaxLo[i] > o.UL + eps) { return; }
            if (i === n) {
                if (lo >= o.LL - eps && hi <= o.UL + eps && ok2(pick)) {
                    count++; pick.forEach(function (s, j) { used[j][s]++; });
                    if (list.length < cap) { list.push({ pick: pick.slice(), lo: lo, hi: hi }); }
                }
                return;
            }
            for (var s = 0; s < C[i].length; s++) { pick[i] = s; dfs(i + 1, lo + C[i][s][0], hi + C[i][s][1]); }
            pick.length = i;
        }
        dfs(0, 0, 0);
        return { list: list, count: count, total: total, used: used, capped: count > list.length, partial: partial };
    }
    /* the share of a lot that falls in each subset when the part is made centred at ±3 σ over its tolerance */
    function lotShares(p) {
        var q = part(p), L = subsets(p), s = q.T / 6;
        if (!(s > 0)) { return L.map(function (l, i) { return i === 0 ? 1 : 0; }); }
        return L.map(function (l) { return ncdf((l[1] - q.mean) / s) - ncdf((l[0] - q.mean) / s); }).map(function (x, i, a) { var t = ncdf(3) - ncdf(-3); return x / t; });
    }
    /* ── The most products from the pieces in stock: an LP relaxation by the simplex method for the bound and a starting point,
       then whole products filled in greedily. stock[i][s] pieces of part i in subset s; combos from search(). ── */
    function simplex(A, b, c) {
        /* maximise c·x with A x ≤ b, x ≥ 0, b ≥ 0; tableau with slacks; Bland's rule */
        var m = A.length, n = c.length, T = [], i, j, basis = [];
        for (i = 0; i < m; i++) { T.push(A[i].concat(Array.from({ length: m }, function (_, k) { return k === i ? 1 : 0; }), [b[i]])); basis.push(n + i); }
        var z = c.map(function (x) { return -x; }).concat(Array(m).fill(0), [0]), it = 0;
        while (it++ < 5000) {
            var e = -1; for (j = 0; j < n + m; j++) { if (z[j] < -1e-9) { e = j; break; } }
            if (e < 0) { break; }
            var l = -1, best = Infinity;
            for (i = 0; i < m; i++) { if (T[i][e] > 1e-12) { var r = T[i][n + m] / T[i][e]; if (r < best - 1e-12 || (Math.abs(r - best) <= 1e-12 && basis[i] < basis[l])) { best = r; l = i; } } }
            if (l < 0) { return null; }
            var pv = T[l][e]; for (j = 0; j <= n + m; j++) { T[l][j] /= pv; }
            for (i = 0; i < m; i++) { if (i !== l && T[i][e] !== 0) { var f = T[i][e]; for (j = 0; j <= n + m; j++) { T[i][j] -= f * T[l][j]; } } }
            var fz = z[e]; for (j = 0; j <= n + m; j++) { z[j] -= fz * T[l][j]; }
            basis[l] = e;
        }
        var x = Array(n).fill(0); for (i = 0; i < m; i++) { if (basis[i] < n) { x[basis[i]] = T[i][n + m]; } }
        return { x: x, val: z[n + m] };
    }
    /* the same program for many combinations, each a column with one 1 in the rows it draws on: the revised simplex method keeps only the inverse of the
       basis. cols[j] the rows of the combination j. null when the optimum is not reached */
    function simplexCols(cols, b) {
        var m = b.length, n = cols.length, B = [], basis = [], x = b.slice(), i, j, k, it, flat = 0;
        for (i = 0; i < m; i++) { B.push(Array.from({ length: m }, function (_, k) { return k === i ? 1 : 0; })); basis.push(n + i); }
        for (it = 0; it < 20000; it++) {
            var y = Array(m).fill(0); for (i = 0; i < m; i++) { if (basis[i] < n) { for (k = 0; k < m; k++) { y[k] += B[i][k]; } } }
            /* the column of the largest gain, or the first one with a gain once many steps in a row bring nothing */
            var e = -1, g = 1e-9, c; for (j = 0; j < n + m; j++) { if (j < n) { c = 1; for (k = 0; k < cols[j].length; k++) { c -= y[cols[j][k]]; } } else { c = -y[j - n]; } if (c > g) { e = j; g = c; if (flat > 200) { break; } } }
            if (e < 0) { var s = Array(n).fill(0), v = 0; for (i = 0; i < m; i++) { if (basis[i] < n) { s[basis[i]] = x[i]; v += x[i]; } } return { x: s, val: v }; }
            var d = Array(m).fill(0), row = e < n ? cols[e] : [e - n], l = -1, best = Infinity; for (i = 0; i < m; i++) { for (k = 0; k < row.length; k++) { d[i] += B[i][row[k]]; } }
            for (i = 0; i < m; i++) { if (d[i] > 1e-9) { var r = x[i] / d[i]; if (r < best - 1e-9 || (r <= best + 1e-9 && l >= 0 && basis[i] < basis[l])) { best = Math.min(best, r); l = i; } } }
            if (l < 0) { return null; } flat = best > 1e-9 ? 0 : flat + 1;
            var pv = d[l]; for (k = 0; k < m; k++) { B[l][k] /= pv; } x[l] /= pv; for (i = 0; i < m; i++) { if (i !== l && d[i] !== 0) { for (k = 0; k < m; k++) { B[i][k] -= d[i] * B[l][k]; } x[i] = Math.max(0, x[i] - d[i] * x[l]); } } basis[l] = e;
        }
        return null;
    }
    function mount(parts, combos, stock) {
        var caps = parts.map(function (p, i) { return stock[i].map(function (v) { return Math.floor(Math.max(0, v) / (p.k || 1)); }); });
        var rows = [], idx = {}, nC = combos.length, ub = Infinity, x = Array(nC).fill(0), lp = null;
        parts.forEach(function (p, i) { var used = 0; caps[i].forEach(function (v, s) { if (combos.some(function (c) { return c.pick[i] === s; })) { used += v; } }); ub = Math.min(ub, used); });
        if (!nC) { return { n: 0, ub: 0, x: [], used: 0, left: caps }; }
        if (nC === caps.reduce(function (t, r) { return t * r.length; }, 1)) {
            /* every combination fits: the subsets are used up one after the other, and the part with the fewest pieces sets the number */
            var at = {}, cur = parts.map(function () { return 0; }), rest = caps.map(function (r) { return r.slice(); }), todo = ub; combos.forEach(function (c, j) { at[c.pick.join()] = j; });
            while (todo > 0) { cur.forEach(function (s, i) { while (rest[i][cur[i]] === 0) { cur[i]++; } }); var qn = cur.reduce(function (a, s, i) { return Math.min(a, rest[i][s]); }, todo); x[at[cur.join()]] += qn; cur.forEach(function (s, i) { rest[i][s] -= qn; }); todo -= qn; }
            return { n: ub, ub: ub, x: x, used: x.filter(function (v) { return v > 0; }).length, left: rest, lp: true };
        }
        if (nC > 2500) {
            var at0 = [], nr = 0; caps.forEach(function (r, i) { at0.push(nr); nr += r.length; });
            lp = simplexCols(combos.map(function (c) { return c.pick.map(function (s, i) { return at0[i] + s; }); }), [].concat.apply([], caps));
            if (lp) { ub = Math.min(ub, Math.floor(lp.val + 1e-6)); x = lp.x.map(function (v) { return Math.floor(v + 1e-6); }); }
        } else {
            parts.forEach(function (p, i) { caps[i].forEach(function (v, s) { idx[i + ':' + s] = rows.length; rows.push([i, s]); }); });
            var A = rows.map(function () { return Array(nC).fill(0); }), b = rows.map(function (r) { return caps[r[0]][r[1]]; });
            combos.forEach(function (c, j) { c.pick.forEach(function (s, i) { A[idx[i + ':' + s]][j] = 1; }); });
            lp = simplex(A, b, Array(nC).fill(1));
            if (lp) { ub = Math.min(ub, Math.floor(lp.val + 1e-6)); x = lp.x.map(function (v) { return Math.floor(v + 1e-6); }); }
        }
        var left = caps.map(function (r) { return r.slice(); });
        combos.forEach(function (c, j) { c.pick.forEach(function (s, i) { left[i][s] -= x[j]; }); });
        /* fill in: the combination that leaves the most behind in its scarcest subset, as many as it can take */
        for (var guard = 0; guard < 100000; guard++) {
            var bj = -1, bq = 0;
            combos.forEach(function (c, j) { var q = Infinity; c.pick.forEach(function (s, i) { q = Math.min(q, left[i][s]); }); if (q > bq) { bq = q; bj = j; } });
            if (bj < 0) { break; }
            var add = lp ? 1 : Math.max(1, Math.floor(bq / 2)); x[bj] += add; combos[bj].pick.forEach(function (s, i) { left[i][s] -= add; });
        }
        var tot = x.reduce(function (a, v) { return a + v; }, 0);
        return { n: tot, ub: Math.max(tot, ub), x: x, used: x.filter(function (v) { return v > 0; }).length, left: left, lp: !!lp };
    }
    window.STACK = { IT_MAX: IT_MAX, erfc: erfc, ncdf: ncdf, yieldOf: yieldOf, YIELDS: YIELDS, part: part, analyse: analyse, shares: shares, itTol: itTol, design: design,
        atTemp: atTemp, alphaAt: alphaAt, DISTS: DISTS, sixSigma: sixSigma, capability: capability, spread: spread, rejects: rejects, zOf: zOf, subsets: subsets, comboRange: comboRange, search: search,
        lotShares: lotShares, simplex: simplex, simplexCols: simplexCols, mount: mount };
})();
