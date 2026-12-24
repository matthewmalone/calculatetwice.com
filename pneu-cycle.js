/* pneu-cycle.js – stroke of a pneumatic cylinder step by step in time: air through the valve and tubing by ISO 6358, the pressure in
   both chambers, and the piston under pressure, load, weight and friction. SI units: m, Pa absolute, kg, s, K. Conductance C in
   m³/(s·Pa) of air at 20 °C and 100 kPa. Shared code: fluid-power-cylinder.js. */
(function () {
    'use strict';
    var CY = window.CYL, R = 287.05, G = 9.80665, T0 = 293.15, RHO0 = 1.185, P0 = 1e5, NL = 1.2929 / 1.185;      /* NL: litres at 20 °C and 1 bar in a normal litre, 0 °C and 1.013 bar */
    /* ── Calculation ── */
    /* share of the choked flow that passes at a pressure ratio r */
    function psi(r, b) { return r <= b ? 1 : r >= 1 ? 0 : Math.sqrt(Math.max(0, 1 - Math.pow((r - b) / (1 - b), 2))); }
    /* a valve from its rating: C in dm³/(s·bar), Kv (m³/h), Cv (US gal/min) or the nominal flow from 6 to 5 bar gauge, Qn in normal
       litres a minute or Qa in litres at 20 °C and 1 bar (ANR) */
    function valve(kind, x, b) {
        var w = 60 * 7.01325 * psi(6.01325 / 7.01325, b), C = kind === 'C' ? x : (kind === 'Kv' ? 1078 * x * NL : kind === 'Cv' ? 1078 * 0.865 * x * NL : kind === 'Qn' ? x * NL : x) / w;
        return { C: C * 1e-8, b: b };
    }
    /* a plastic tube of bore d and length L */
    function tube(d, L) { var C = 0.029 * d * d / Math.sqrt(L / Math.pow(d, 1.25) + 510); return { C: C, b: 474 * C / (d * d) }; }
    /* a push-in fitting or a port of bore d: it passes 0.8 of its area, and 1 mm² of effective area is 0.2 dm³/(s·bar) */
    function fitting(d) { return { C: 0.2e-8 * 0.8 * CY.circle(d) * 1e6, b: 0.3 }; }
    /* parts one after the other. The same mass of air passes each of them, so for a flow g (as a conductance, over the supply pressure) the
       pressure behind each part follows from the pressure before it. The line chokes at the largest g that every part can still pass. Its curve of flow
       against the pressure ratio is worked out part by part and kept as a table, not forced onto a single ellipse */
    function chain(parts) {
        function behind(g) {                                                       /* pressure behind the last part over the supply pressure, or null */
            var s = 1; for (var i = 0; i < parts.length; i++) { var y = g / (parts[i].C * s); if (y > 1 + 1e-12) { return null; } s *= parts[i].b + (1 - parts[i].b) * Math.sqrt(Math.max(0, 1 - y * y)); }
            return s;
        }
        var lo = 0, hi = Math.min.apply(null, parts.map(function (q) { return q.C; })), k, m, N = 256, rr = [], cc = [];
        if (behind(hi) === null) { for (k = 0; k < 60; k++) { m = (lo + hi) / 2; if (behind(m) === null) { hi = m; } else { lo = m; } } hi = lo; }
        var bc = behind(hi);
        if (parts.length > 1) { for (k = 0; k <= N; k++) { var th = Math.PI / 2 * k / N; rr.push(behind(hi * Math.sin(th))); cc.push(Math.cos(th)); } }
        return { C: hi, b: bc, psi: parts.length < 2 ? null : function (r) {
            if (r <= bc) { return 1; } if (r >= 1) { return 0; }
            var i = 0, j = N; while (j - i > 1) { var q = (i + j) >> 1; if (rr[q] > r) { i = q; } else { j = q; } }
            var c = cc[i] + (cc[j] - cc[i]) * (r - rr[i]) / (rr[j] - rr[i] || 1); return Math.sqrt(Math.max(0, 1 - c * c));
        } };
    }
    function flow(c, pu, pd, T) { return pd > pu ? -flow(c, pd, pu, T) : c.C * RHO0 * pu * Math.sqrt(T0 / T) * (c.psi ? c.psi(pd / pu) : psi(pd / pu, c.b)); }
    /* one stroke. o: A1, A2 (piston areas on the filling and the emptying side), Ad (rod area, on the emptying side when extending), ext,
       s, m, FL (load against the motion), Fg (weight along the motion), Ff, ps, pa, T, n (exponent of the gas), V1, V2 (volumes at the ends), sup and exh
       (conductances) */
    function stroke(o) {
        var RT = R * o.T, y = [0, 0, o.pa, o.ps], t = 0, h = 1e-5, out = [[0, 0, 0, o.pa, o.ps]], tol = 2e-5, tMax = 600, most = 200000, steps = 0, t0 = null, vm = 0, last = 0, mass = 0, done = false, hang = false, m1 = o.pa, m2 = o.ps;                 /* m1, m2: the highest pressure of each chamber over the stroke */
        var Fatm = o.ext ? -o.pa * o.Ad : o.pa * o.Ad;                             /* the air outside on the rod */
        function net(p1, p2) { return p1 * o.A1 - p2 * o.A2 + Fatm - o.FL + o.Fg; }
        var rest = net(o.ps, o.pa) - o.Ff;                                         /* force left once both chambers have settled. None left: it can never go on from a standstill */
        function deriv(z) {
            var x = z[0], v = z[1], p1 = Math.max(z[2], 1), p2 = Math.max(z[3], 1), F = net(p1, p2), a;
            if (v > 1e-6) { a = (F - o.Ff) / o.m; } else if (v < -1e-6) { a = (F + o.Ff) / o.m; } else { a = Math.abs(F) <= o.Ff ? 0 : (F - (F > 0 ? 1 : -1) * o.Ff) / o.m; }
            if (x <= 0 && v <= 0 && a < 0) { a = 0; v = 0; }
            var q1 = flow(o.sup, o.ps, p1, o.T), q2 = flow(o.exh, p2, o.pa, o.T);
            return [v, a, o.n * (RT * q1 - p1 * o.A1 * v) / (o.V1 + o.A1 * Math.max(0, x)), o.n * (p2 * o.A2 * v - RT * q2) / (o.V2 + o.A2 * Math.max(0, o.s - x)), q1];
        }
        function add(z, k, c) { return [z[0] + c * k[0], z[1] + c * k[1], z[2] + c * k[2], z[3] + c * k[3]]; }
        var k1 = deriv(y);
        while (t < tMax && steps < most) {
            steps++;
            var k2 = deriv(add(y, k1, h / 2)), k3 = deriv(add(y, k2, 0.75 * h));
            var z = [0, 1, 2, 3].map(function (i) { return y[i] + h * (2 * k1[i] + 3 * k2[i] + 4 * k3[i]) / 9; }), k4 = deriv(z);
            var e = [0, 1, 2, 3].map(function (i) { return h * Math.abs(-5 * k1[i] / 72 + k2[i] / 12 + k3[i] / 9 - k4[i] / 8); });
            var err = Math.max(e[0] / (tol * o.s), e[1] / (tol * 1), e[2] / (tol * o.ps), e[3] / (tol * o.ps), 1e-9);
            if (err > 1 && h > 1e-8) { h *= Math.max(0.2, 0.9 * Math.pow(err, -1 / 3)); continue; }
            /* the piston comes to rest when friction holds it: no swinging about zero speed */
            if (y[1] * z[1] < 0 && Math.abs(net(z[2], z[3])) <= o.Ff) { z[1] = 0; }
            if (z[0] <= 0) { z[0] = 0; z[1] = Math.max(0, z[1]); }
            /* past the end of the stroke: the step again, shorter, until it lands on the end */
            if (z[0] > o.s * (1 + 1e-8) && h > 1e-9) { h *= Math.max(0.05, Math.min(0.999999, (o.s - y[0]) / (z[0] - y[0]))); continue; }
            if (t0 === null && z[1] > 0) { t0 = t; }                             /* it breaks away */
            t += h; mass += h * (k1[4] + k4[4]) / 2; y = z; done = z[0] >= o.s * (1 - 1e-8); if (done) { y[0] = o.s; } else { k1 = deriv(y); }
            vm = Math.max(vm, y[1]); m1 = Math.max(m1, y[2]); m2 = Math.max(m2, y[3]);
            if (done || t - last > 0) { out.push([t, y[0], y[1], y[2], y[3]]); last = t; }
            if (done) { break; }
            /* both chambers have settled, the piston does not move and the settled force cannot move it either */
            if (y[1] === 0 && rest <= 0 && (y[0] <= 0 ? net(y[2], y[3]) : Math.abs(net(y[2], y[3]))) <= o.Ff && Math.abs(y[2] - o.ps) < 0.005 * o.ps && Math.abs(y[3] - o.pa) < 0.01 * o.pa) { hang = true; break; }
            h = Math.min(0.05, h * Math.min(3, 0.9 * Math.pow(err, -1 / 3)));
        }
        /* points enough for a curve, the first and last always kept */
        var k = Math.ceil(out.length / 400), pts = out.filter(function (p, i) { return i % k === 0 || i === out.length - 1; });
        return { done: done, hang: hang, lim: done || hang ? null : steps >= most ? 'steps' : 'time', rest: rest, t: t, t0: t0, v: y[1], vm: vm, vav: o.s / t, x: y[0], p1: y[2], p2: y[3], m1: m1, m2: m2, pts: pts, m: mass, steps: steps };
    }
    /* both strokes, each from a standstill with its chambers settled: the filled one at the supply pressure and the other at that of the air outside. o: D, d, s, m, F1, F2 (loads against extending and retracting), ang, Ff, p (gauge), pa, T (°C), n, v0 (dead volume as
       a share of the stroke volume), valve { C, b }, dt, Lt, nf, df (fittings and ports on each line, and their bore), Cr (exhaust flow control or null), tv (valve response) */
    function cycle(o) {
        if (!(o.D > o.d)) { return { err: 'The rod is as thick as the bore. Enter a rod smaller than the bore.' }; }
        var a = CY.areas(o.D, o.d), T = o.T + 273.15, tb = tube(o.dt, o.Lt), Vt = CY.circle(o.dt) * o.Lt, line = [o.valve], ft = fitting(o.df || o.dt), nf = Math.round(o.nf || 0), k;
        for (k = 0; k < nf; k++) { line.push(ft); if (k === Math.ceil(nf / 2) - 1 && o.Lt > 0) { line.push(tb); } }
        if (!nf && o.Lt > 0) { line.push(tb); }
        var sup = chain(line), ex = line.slice().reverse(); if (o.Cr !== null) { ex.unshift({ C: o.Cr * 1e-8, b: 0.3 }); }
        var exh = chain(ex), Vp = o.v0 * a.Ap * o.s + Vt, Vr = o.v0 * a.Ar * o.s + Vt, W = o.m * G * Math.sin(o.ang * Math.PI / 180), ps = o.p + o.pa;
        var q = { s: o.s, m: o.m, Ff: o.Ff, ps: ps, pa: o.pa, T: T, n: o.n, sup: sup, exh: exh, Ad: a.Ad };
        var e = stroke(Object.assign({ A1: a.Ap, A2: a.Ar, ext: true, FL: o.F1, Fg: -W, V1: Vp, V2: Vr }, q)), b = stroke(Object.assign({ A1: a.Ar, A2: a.Ap, ext: false, FL: o.F2, Fg: W, V1: Vr, V2: Vp }, q));
        /* the highest pressure of either chamber in both strokes, gauge */
        var pk = [[e.m1, 'Cap end, extending'], [e.m2, 'Rod end, extending'], [b.m1, 'Rod end, retracting'], [b.m2, 'Cap end, retracting']].reduce(function (x, y) { return y[0] > x[0] * (1 + 1e-9) ? y : x; }); pk = pk[0] - o.pa > 1.005 * o.p ? [pk[0] - o.pa, pk[1]] : [o.p, 'Supply'];
        return { pk: pk, a: a, e: e, b: b, sup: sup, exh: exh, tube: tb, fit: ft, nf: nf, Vt: Vt, W: W, tc: e.t + b.t + 2 * o.tv,
            vb: [exh.C * RHO0 * R * T0 * Math.sqrt(T / T0) / a.Ar, exh.C * RHO0 * R * T0 * Math.sqrt(T / T0) / a.Ap],       /* speed at which the choked exhaust alone holds the piston */
            /* free air to fill each end once to the supply pressure, less what the empty end still held. Nothing when a stroke does not end */
            air: !(e.done && b.done) ? null : ((Vp + a.Ap * o.s + Vr + a.Ar * o.s) * ps - (Vp + Vr) * o.pa) / P0 * T0 / T };
    }
    window.PNEUCYC = { psi: psi, valve: valve, tube: tube, fitting: fitting, chain: chain, flow: flow, stroke: stroke, cycle: cycle, P0: P0 };
})();
