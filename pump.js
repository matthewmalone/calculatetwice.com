/* pump.js – centrifugal pumps: the head a pipe system needs, suction conditions, pump curves through entered points, where a pump
   curve meets a system curve, changes of speed and impeller diameter, pumps in parallel and in series, and the drawings.
   Units are m, m³/s, Pa, W and kg/m³. Shared code: fluid-engine.js for the friction factor, fluid-power-ui.js for the pen. */
(function () {
    'use strict';
    var F = window.FLUID, G = 9.80665, PI = Math.PI;
    function fin(x) { return typeof x === 'number' && isFinite(x); }

    /* ── Fittings: name, equivalent length in bores, and the word used for one of them ── */
    var FIT = [['90° elbow', 30], ['90° long radius bend', 14], ['45° elbow', 16], ['Tee, run through', 20], ['Tee, into the branch', 60], ['Gate valve, open', 8], ['Ball valve, open', 3],
        ['Butterfly valve, open', 45], ['Globe valve, open', 340], ['Swing check valve', 100], ['Foot valve and strainer', 75]];
    /* a butterfly valve counts for less in a larger pipe */
    function bores(i, d) { return i === 7 ? d > 0.36 ? 25 : d > 0.21 ? 35 : 45 : FIT[i][1]; }
    /* friction factor of commercial steel pipe in fully rough flow, which the loss of a fitting is based on */
    function fT(d) { return 0.25 / Math.pow(Math.log(3.7 * d / 4.57e-5) / Math.LN10, 2); }
    function kFit(i, d) { return bores(i, d) * fT(d); }

    /* ── Friction factor without a step: laminar up to a Reynolds number of 2000, Colebrook and White from 4000, and between them the cubic that meets both with the
       same slope, as Dunlop does for the Moody chart ── */
    function lambda(Re, k, d) {
        if (!(Re > 0)) { return 0; } if (Re <= 2000) { return 64 / Re; }
        var f = function (x) { return F.lambda(x, k, d, 2000, 'D'); }; if (Re >= 4000) { return f(Re); }
        var t = (Re - 2000) / 2000, u = 1 - t, b = f(4000), mb = (f(4004) - b) / 4 * 2000;
        return 0.032 * (1 + 2 * t) * u * u - 0.032 * t * u * u + b * t * t * (3 - 2 * t) - mb * t * t * u;
    }

    /* ── One pipe. o: d, L, k (roughness), n (count of each fitting), K (other loss coefficients), dp (pressure loss of equipment) ── */
    function pipe(o, Q, liq) {
        var A = PI * o.d * o.d / 4, v = Q / A, hv = v * v / (2 * G), Re = v * o.d / liq.nu, lam = lambda(Re, o.k, o.d), r = { v: v, hv: hv, Re: Re, lam: lam, fit: [], hK: (o.K || 0) * hv };
        r.hf = lam * o.L / o.d * hv;
        (o.n || []).forEach(function (n, i) { if (n > 0) { r.fit.push([i, n, n * kFit(i, o.d) * hv]); } });
        r.hfit = r.fit.reduce(function (s, x) { return s + x[2]; }, 0);
        r.he = (o.dp || 0) / (liq.rho * G);
        r.h = r.hf + r.hK + r.hfit + r.he;
        r.rough = F.rough(o.k, o.d, 'D'); r.mid = Re > 2000 && Re < 4000;
        return r;
    }

    /* ── Total head. o: Q, z1, z2 (levels above the pump), p1, p2 (gauge), s and d (the two pipes), pa ── */
    function tdh(o, liq) {
        var w = liq.rho * G, s = pipe(o.s, o.Q, liq), d = pipe(o.d, o.Q, liq), r = { s: s, d: d };
        r.hz = o.z2 - o.z1; r.hp = (o.p2 - o.p1) / w; r.hv = d.hv; r.hl = s.h + d.h;
        r.H = r.hz + r.hp + r.hv + r.hl;
        r.dp = r.H * w; r.P = r.dp * o.Q;
        /* gauge pressures at the pump, at the height of its centre line */
        r.ps = o.p1 + (o.z1 - s.h - s.hv) * w;
        r.pd = r.ps + (r.H + s.hv - d.hv) * w;
        return r;
    }

    /* ── Suction. o: Q, patm, ps (gauge pressure on the liquid), pv, z (level above the pump), hf (loss, head), NPSHr, margin (head), ratio ── */
    function npsh(o, liq) {
        var w = liq.rho * G, r = {};
        r.hs = (o.patm + o.ps) / w; r.hv = o.pv / w; r.hf = o.hf;
        r.a = r.hs - r.hv + o.z - o.hf;
        r.need = Math.max(o.r + o.margin, o.r * o.ratio);
        r.zmin = r.need + o.hf - r.hs + r.hv; r.z3 = o.r + o.hf - r.hs + r.hv;
        r.m = r.a - o.r; r.k = r.a / o.r;
        return r;
    }
    /* least depth of the inlet below the liquid that keeps out air-drawing vortices, for an inlet of diameter D */
    function submerge(Q, D) { var v = Q / (PI * D * D / 4); return D * (1 + 2.3 * v / Math.sqrt(G * D)); }
    /* that depth is D + c D^−1.5, with a minimum at one diameter. For the depth y: the diameter of the minimum, the minimum, and the diameters from and to that need no more than y (null when none does) */
    function bell(Q, y) {
        var c = 2.3 * 4 * Q / (PI * Math.sqrt(G)), d = Math.pow(1.5 * c, 0.4), r = { d: d, min: submerge(Q, d), a: null, b: null }, a = d, k;
        if (r.min > y) { return r; } while (submerge(Q, a) < y) { a /= 2; }
        r.a = bis(function (x) { return submerge(Q, x) - y; }, a, d); r.b = bis(function (x) { return y - submerge(Q, x); }, d, y); return r;
    }

    /* ── A smooth curve through points that never overshoots them (piecewise cubic of Fritsch and Carlson, with the slopes of Fritsch and Butland) ── */
    function smooth(x, y) {
        var n = x.length, h = [], d = [], m = [], i;
        for (i = 0; i < n - 1; i++) { h.push(x[i + 1] - x[i]); d.push((y[i + 1] - y[i]) / h[i]); }
        function end(h0, h1, d0, d1) { var s = ((2 * h0 + h1) * d0 - h0 * d1) / (h0 + h1); return s * d0 <= 0 ? 0 : d0 * d1 <= 0 && Math.abs(s) > 3 * Math.abs(d0) ? 3 * d0 : s; }
        if (n === 2) { m = [d[0], d[0]]; }
        else {
            m[0] = end(h[0], h[1], d[0], d[1]); m[n - 1] = end(h[n - 2], h[n - 3], d[n - 2], d[n - 3]);
            for (i = 1; i < n - 1; i++) { if (d[i - 1] * d[i] <= 0) { m[i] = 0; } else { var a = 2 * h[i] + h[i - 1], b = h[i] + 2 * h[i - 1]; m[i] = (a + b) / (a / d[i - 1] + b / d[i]); } }
        }
        function s(q) {
            if (!(q >= x[0] - 1e-12 && q <= x[n - 1] + 1e-12)) { return NaN; }
            var k = 0; while (k < n - 2 && q > x[k + 1]) { k++; }
            var t = Math.max(0, Math.min(1, (q - x[k]) / h[k])), u = 1 - t;
            return y[k] * (1 + 2 * t) * u * u + h[k] * m[k] * t * u * u + y[k + 1] * t * t * (3 - 2 * t) - h[k] * m[k + 1] * t * t * u;
        }
        s.m = m; return s;
    }

    /* ── A pump curve. pts: [flow m³/h, head m, efficiency %]. Returns { err } or the curve ── */
    function curve(pts, name, zero) {
        var i, n = pts.length, nm = name || 'The pump curve', q, h, e, c;
        if (n < 3) { return { err: nm + ' needs at least three points.', badge: 'Add pump curve points' }; }
        for (i = 1; i < n; i++) { if (!(pts[i][0] > pts[i - 1][0])) { return { err: nm + ' needs a higher flow at each point than at the one before. Point ' + (i + 1) + ' does not have it.', badge: 'Check the pump curve' }; } }
        if (pts[0][0] === 0 && pts[0][2] > 0) { return { err: nm + ' needs an efficiency of 0 % at zero flow. No power reaches the liquid there, whatever the pump absorbs.', badge: 'Check the pump curve' }; }
        for (i = 1; i < n; i++) { if (pts[i][0] > 0 && !(pts[i][2] > 0)) { return { err: nm + ' needs an efficiency above zero at every point with flow. Point ' + (i + 1) + ' has none.', badge: 'Check the pump curve' }; } }
        if (pts[0][0] > 0 && !(pts[0][2] > 0)) { return { err: nm + ' needs an efficiency above zero at every point with flow. Point 1 has none.', badge: 'Check the pump curve' }; }
        if (zero && pts[0][0] > 0) { return { err: nm + ' needs its first point at zero flow, the shutoff head. It decides whether the pump delivers against the others.', badge: 'Add the shutoff head' }; }
        if (!(pts[n - 1][1] < pts[0][1])) { return { err: nm + ' needs a head that falls from its first point to its last.', badge: 'Check the pump curve' }; }
        q = pts.map(function (p) { return p[0] / 3600; }); h = pts.map(function (p) { return p[1]; }); e = pts.map(function (p) { return p[2] / 100; });
        c = { q: q, h: h, e: e, q0: q[0], q1: q[n - 1], H: smooth(q, h), E: smooth(q, e) };
        /* no efficiency is known between zero flow and the first point that has one. Where the curve leaves zero flow without a slope, the power there would have no limit, so none is given */
        var i0 = e[0] > 0 ? 0 : 1, a, b, hm = Math.max.apply(null, h), em = Math.max.apply(null, e);
        c.qe = q[i0]; c.unb = i0 === 1 && !(c.E.m[0] > 0);
        c.P = function (x, rho) { var ef = c.E(x); return ef > 0 && !(c.unb && x < c.qe * (1 - 1e-9)) ? rho * G * x * c.H(x) / ef : NaN; };
        c.at = function (k) { return c.q0 + (c.q1 - c.q0) * k; };
        /* the curve does not overshoot, so its highest head and best efficiency are entered points. Equal neighbours give a range */
        c.hm = hm; c.qm = q[h.lastIndexOf(hm)]; c.em = em; 
        /* the separate peaks of the efficiency, each with a fall of over half a percent before the next. With one peak its equal points are one range of best efficiency. With more than one the best efficiency flow is not determined */
        c.peaks = []; (function () { var up = true, m = 0, lo; for (i = 0; i < n; i++) { if (up) { if (e[i] > e[m]) { m = i; } else if (e[m] - e[i] > 0.005) { c.peaks.push(q[m]); up = false; lo = e[i]; } } else if (e[i] < lo) { lo = e[i]; } else if (e[i] - lo > 0.005) { up = true; m = i; } } if (up) { c.peaks.push(q[m]); } }());
        c.twin = c.peaks.length > 1; i = e.indexOf(em); c.qb = q[i]; if (c.twin) { while (i < n - 1 && e[i + 1] === em) { i++; } c.qb2 = q[i]; } else { c.qb2 = q[e.lastIndexOf(em)]; }
        c.rise = h.indexOf(hm) > 0 && hm > h[0] * 1.0005; c.bepEnd = e.lastIndexOf(em) === n - 1;
        /* a flow against that of best efficiency */
        c.part = function (x) { return x < c.qb ? x / c.qb : x > c.qb2 ? x / c.qb2 : 1; };
        /* the maximum shaft power from the first point with an efficiency to the last point: [power, flow] */
        c.top = function (rho) {
            var best = [0, c.q1], j, k, t = 64; a = b = c.q1; function f(x) { return c.P(x, rho) || 0; }
            for (j = i0; j < n - 1; j++) { for (k = 0; k <= t; k++) { var x = q[j] + h2(j) * k / t, y = f(x); if (y > best[0]) { best = [y, x]; a = Math.max(c.qe, x - h2(j) / t); b = Math.min(c.q1, x + h2(j) / t); } } }
            for (k = 0; k < 60; k++) { var u = a + (b - a) * 0.382, v = b - (b - a) * 0.382; if (f(u) >= f(v)) { b = v; } else { a = u; } }
            return f((a + b) / 2) > best[0] ? [f((a + b) / 2), (a + b) / 2] : best;
        };
        function h2(j) { return q[j + 1] - q[j]; }
        /* the highest flow at which the head reaches y, or stays above it (over). Nought above the highest head */
        function reach(y, over) {
            function on(v) { return over ? v > y : v >= y; }
            for (var j = n - 1; j >= 0; j--) { if (on(h[j])) { return j === n - 1 ? q[j] : bis(function (z) { return on(c.H(z)) ? 1 : -1; }, q[j], q[j + 1]); } }
            return 0;
        }
        c.hi = function (y) { return reach(y, false); }; c.lo = function (y) { return reach(y, true); };
        c.Q = function (y) { return y < h[n - 1] - 1e-12 ? NaN : c.hi(y); };
        return c;
    }
    /* root of a function that falls from a to b */
    function bis(f, a, b) { for (var i = 0; i < 90; i++) { var m = (a + b) / 2; if (f(m) > 0) { a = m; } else { b = m; } } return (a + b) / 2; }

    /* ── The system. S.sys 'pt': static head and one point, 'pipe': static head and a pipe ── */
    function system(o, liq) {
        if (o.sys === 'pt') {
            var k = (o.Hd - o.Hst) / Math.pow(o.Qd / 3600, 2);
            if (!(k >= 0)) { return { err: 'The head at the known point is below the static head. Friction only adds to the static head, so enter a head of at least the static head.', badge: 'Check the system curve' }; }
            return { H: function (q) { return o.Hst + k * q * q; }, k: k, Hst: o.Hst };
        }
        var pp = { d: o.d, L: o.L, k: o.k, K: o.K };
        if (F.rough(o.k, o.d, 'D') === 'bad') { return { err: F.ROUGHERR, badge: 'Roughness too high' }; }
        return { H: function (q) { return o.Hst + pipe(pp, q, liq).h; }, Hst: o.Hst, pipe: pp, at: function (q) { return pipe(pp, q, liq); } };
    }

    /* ── Every zero of f from a to b: [x, 1 where f falls through nought, 0 where it rises, 2 where it only touches]. cuts: the points where the pieces of f meet.
       Each piece is sampled on its own and every turning point between samples refined, so that a pair of close zeros is found as well. A step of f is no zero: it is counted in steps ── */
    function zeros(f, a, b, cuts) {
        var x = [a].concat((cuts || []).filter(function (c) { return c > a && c < b; }).sort(function (p, q) { return p - q; }), [b]), M = Math.max(64, Math.ceil(800 / (x.length - 1))), xs = [], fs, i, j, out = [], big = 0, tol, last = 0, z = -1;
        for (i = 1; i < x.length; i++) { for (j = i === 1 ? 0 : 1; j <= M; j++) { xs.push(j === M ? x[i] : x[i - 1] + (x[i] - x[i - 1]) * j / M); } }
        fs = xs.map(f); fs.forEach(function (v) { if (fin(v)) { big = Math.max(big, Math.abs(v)); } }); tol = 1e-10 * Math.max(big, 1e-9);
        out.steps = 0; out.same = false;
        function add(p, q, s) { var r = bis(function (t) { return s * f(t); }, p, q); if (Math.abs(f(r)) > 1e-5 * Math.max(big, 1e-9)) { out.steps++; } else { out.push([r, s > 0 ? 1 : 0]); } }
        for (i = 0; i < xs.length; i++) {
            var s = Math.abs(fs[i]) <= tol ? 0 : fs[i] > 0 ? 1 : -1;
            if (!s) { if (z < 0) { z = i; } else { out.same = true; } continue; }
            if (z >= 0) { out.push([xs[z], last === 0 ? s < 0 ? 1 : 0 : last === s ? 2 : last > 0 ? 1 : 0]); }
            else if (last && s !== last) { add(xs[i - 1], xs[i], last); }
            else if (last && i < xs.length - 1 && fs[i + 1] * s > 0 && Math.abs(fs[i]) <= Math.abs(fs[i - 1]) && Math.abs(fs[i]) <= Math.abs(fs[i + 1])) {
                var u = xs[i - 1], v = xs[i + 1]; for (j = 0; j < 90; j++) { var m = u + (v - u) * 0.382, n = v - (v - u) * 0.382; if (f(m) * s <= f(n) * s) { v = n; } else { u = m; } }
                var w = (u + v) / 2, fw = f(w) * s; if (fw < -tol) { add(xs[i - 1], w, s); add(w, xs[i + 1], -s); } else if (fw <= tol) { out.push([w, 2]); }
            }
            z = -1; last = s;
        }
        if (z >= 0) { out.push([xs[z], last >= 0 ? 1 : 0]); }
        return out;
    }
    /* the ranges from a to b in which f is not below nought: [from, to] */
    function ranges(f, a, b, cuts) {
        var z = zeros(f, a, b, cuts).filter(function (q) { return q[1] !== 2; }).map(function (q) { return q[0]; }), x = [a].concat(z, [b]), out = [], i;
        for (i = 1; i < x.length; i++) { if (x[i] > x[i - 1] && f((x[i] + x[i - 1]) / 2) >= 0) { if (out.length && out[out.length - 1][1] === x[i - 1]) { out[out.length - 1][1] = x[i]; } else { out.push([x[i - 1], x[i]]); } } }
        return out;
    }
    /* ── Where a pump curve H(q) from q0 to q1 with the entered flows cuts meets a system curve. Returns every meeting point, with 1 for a stable crossing.
       Only there does a smaller flow leave the pump with head to spare, and a larger one with too little, so the flow returns. Where the curves only touch (2) or the
       pump curve rises through the system curve (0) a small change of flow carries the flow away ── */
    function meet(H, sys, q0, q1, cuts) {
        var f = function (q) { return H(q) - sys.H(q); }, z = zeros(f, q0, q1, cuts);
        return { x: z.slice(), st: z.filter(function (x) { return x[1] === 1; }), touch: z.filter(function (x) { return x[1] === 2; }), step: z.steps > 0, same: z.same, start: f(q0), end: f(q1) };
    }

    /* ── Speed and diameter. rule 1: Q ∝ D and H ∝ D², 2: Q ∝ D² and H ∝ D². Factors of flow, head and power ── */
    function ratio(nr, dr, rule) { var a = rule === 2 ? 2 : 1; return { q: nr * Math.pow(dr, a), h: nr * nr * dr * dr, p: Math.pow(nr, 3) * Math.pow(dr, a + 2) }; }
    /* efficiency at another speed, for the losses that depend on the Reynolds number */
    function etaN(e, nr) { return 1 - (1 - e) * Math.pow(1 / nr, 0.1); }
    /* the speed (what 'n') or diameter (what 'd') ratio that puts the curve through a target. fix: the other ratio, held */
    function target(c, Qt, Ht, what, fix, rule) {
        /* the point at the ratio x that moves to the target */
        function src(x) { var f = what === 'n' ? ratio(x, fix, rule) : ratio(fix, x, rule); return [Qt / f.q, Ht / f.h]; }
        function g(x) { var p = src(x); return p[0] > c.q1 ? 1 : p[0] < c.q0 ? -1 : p[1] - c.H(p[0]); }         /* above nought: the curve has to rise further */
        /* searched far beyond the speeds the laws are used for, so that a target outside that range is told apart from one the curve does not reach */
        var lo = 1e-4, hi = 1e4, i, a, b, out = null, N = 6000, ga;
        a = hi; ga = g(a);
        for (i = 1; i <= N; i++) {
            b = hi * Math.pow(lo / hi, i / N); var gb = g(b);
            if (ga <= 0 && gb > 0) { var u = a, v = b; for (var k = 0; k < 80; k++) { var m = Math.sqrt(u * v); if (g(m) > 0) { v = m; } else { u = m; } } var p = src(u); if (p[0] >= c.q0 - 1e-12 && p[0] <= c.q1 * (1 + 1e-9) && Math.abs(p[1] - c.H(Math.min(c.q1, p[0]))) < 1e-6 * p[1]) { out = { x: u, q: p[0], h: p[1] }; break; } return { why: 'flow' }; }
            a = b; ga = gb;
        }
        return out && (out.x < 0.05 || out.x > 20) ? { why: 'far', x: out.x } : out || { why: 'none' };
    }

    /* ── Several pumps. cs: the curves, kind 'par' or 'ser' ── */
    function group(cs, kind, sys, rho) {
        var r = { each: [] }, i, lo, hi, h, q;
        if (kind === 'par') {
            lo = Math.max.apply(null, cs.map(function (c) { return c.H(c.q1); })); hi = Math.max.apply(null, cs.map(function (c) { return c.hm; }));
            r.flow = function (y) { return cs.reduce(function (s, c) { return s + c.Q(y); }, 0); };
            r.lo = lo; r.hi = hi;
            if (sys.H(0) >= hi) { return { err: sys.H(0) <= hi * (1 + 1e-9) ? 'touch' : 'low' }; }
            if (sys.H(r.flow(lo)) < lo - 1e-9) { cs.forEach(function (c, k) { if (c.H(c.q1) >= lo - 1e-9) { r.weak = k; } }); return { err: 'far', weak: r.weak }; }
            /* the common head: the highest one at which the system still takes no more than the pumps deliver. Each pump then has one flow, or a range where its curve is flat */
            var y0 = lo, y1 = hi, y, from, to, j, wide, S0 = 0, S1 = 0;
            if (sys.H(r.flow(hi)) >= hi) { y0 = hi; } else { for (j = 0; j < 100; j++) { y = (y0 + y1) / 2; if (sys.H(r.flow(y)) >= y) { y0 = y; } else { y1 = y; } } }
            h = y0; cs.forEach(function (c) { c.h.forEach(function (v) { if (Math.abs(v - y0) < 1e-9 * hi) { h = v; } }); });
            to = cs.map(function (c) { return c.hi(h); }); from = cs.map(function (c, k) { var x = c.lo(h); return to[k] - x > 1e-4 * c.q1 ? x : to[k]; });
            wide = cs.map(function (c, k) { return to[k] > from[k]; });
            from.forEach(function (x, k) { S0 += x; S1 += to[k]; });
            if (S1 > S0) {
                /* a range is only real where the curve is flat. On a part that rises with the flow no steady point is found */
                if (cs.some(function (c, k) { return wide[k] && [0.25, 0.5, 0.75].some(function (t) { return Math.abs(c.H(from[k] + (to[k] - from[k]) * t) - h) > 1e-9 * hi; }); })) { return { err: 'rise' }; }
                q = bis(function (x) { return h - sys.H(x); }, S0, S1); r.free = wide.filter(Boolean).length > 1;
            } else { q = S1; }
            r.H = h; r.Q = q; if (Math.abs(sys.H(q) - h) > 1e-6 * h) { return { err: 'rise' }; }
            cs.forEach(function (c, k) {
                var a = Math.max(from[k], q - S1 + to[k]), b = Math.min(to[k], q - S0 + from[k]), open = wide[k] && r.free, x = open ? (a + b) / 2 : wide[k] ? a : to[k];
                r.each.push({ q: x, part: open ? [a, b] : null, h: x > 0 ? h : c.hm, e: x > 0 && !open ? c.E(x) : NaN, P: x > 0 && !open ? c.P(x, rho) : NaN, shut: !(x > 0), start: c.H(c.q0) > h });
            });
        } else {
            var end = Math.min.apply(null, cs.map(function (c) { return c.q1; })), Hs = function (x) { return cs.reduce(function (s, c) { return s + c.H(x); }, 0); };
            r.head = Hs; r.end = end;
            var m = meet(Hs, sys, 0, end, [].concat.apply([], cs.map(function (c) { return c.q; }))), st = m.st;
            if (!st.length && m.step) { return { err: 'rise' }; }
            if (!st.length) { return m.end > 0 ? { err: 'far', weak: cs.reduce(function (b, c, k) { return c.q1 < cs[b].q1 ? k : b; }, 0) } : { err: m.touch.length ? 'touch' : 'low' }; }
            q = st[st.length - 1][0]; h = Hs(q); r.H = h; r.Q = q; r.n = m.x.length; r.more = r.n > 1 || m.same; r.go = m.start > 0; r.H0 = Hs(0);
            cs.forEach(function (c) { r.each.push({ q: q, h: c.H(q), e: c.E(q), P: c.P(q, rho), shut: false, start: true }); });
        }
        /* the power of the pumps that deliver. NaN when one of them is not known */
        r.P = r.each.reduce(function (s, x) { return s + (x.shut ? 0 : x.P); }, 0);
        r.eta = rho * G * r.Q * r.H / r.P;
        return r;
    }
    /* one pump alone on the same system */
    function alone(c, sys) { var m = meet(c.H, sys, c.q0, c.q1, c.q), s = m.st; return s.length ? { q: s[s.length - 1][0], h: c.H(s[s.length - 1][0]) } : { why: m.end > 0 ? 'far' : m.touch.length ? 'touch' : 'low' }; }

    window.PUMP = { G: G, FIT: FIT, bores: bores, fT: fT, kFit: kFit, lambda: lambda, pipe: pipe, tdh: tdh, npsh: npsh, submerge: submerge, bell: bell, smooth: smooth, curve: curve, system: system, zeros: zeros, ranges: ranges, meet: meet, ratio: ratio, etaN: etaN, target: target, group: group, alone: alone, bis: bis };
})();
