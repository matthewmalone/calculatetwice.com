/* tbelt-engine.js – the synchronous (timing) belt drive calculation for two pulleys, worked in SI units (mm, kW, rpm, N, kg).
   Power for the basic belt width comes from each type's power equation at the small pulley, then the length, width and
   speed ratio factors are applied. Belt forces follow the general method, and the Gates or ContiTech method where the belt
   data come from that maker. Data: tbelt-data.js. */
(function (root, factory) {
    var D = root && root.TBELT_DATA ? root.TBELT_DATA : (typeof require === 'function' ? require('./tbelt-data.js') : null);
    var api = factory(D);
    if (typeof module === 'object' && module.exports) { module.exports = api; } else { root.TBELT = api; }
})(this, function (D) {
    'use strict';
    var PI = Math.PI, LBF = 4.4482216, BY_ID = {}, TIM = { x: [2, 3, 4, 5, 6, 1000], y: [0.2, 0.4, 0.6, 0.8, 1, 1] };
    var CONTI = { x: [1, 1.49, 1.5, 1.74, 1.75, 2, 2.01, 5, 100], y: [1, 1, 1.2, 1.2, 1.4, 1.4, 1.6, 1.6, 1.6] };
    D.types.forEach(function (t) { BY_ID[t.id] = t; });

    /* Straight-line interpolation through a curve, carried on past its ends */
    function lin(x, c) {
        var xs = c.x, ys = c.y, n = xs.length, k;
        if (n === 1) { return ys[0]; }
        if (x < xs[0]) { return ys[0] - (ys[1] - ys[0]) / (xs[1] - xs[0]) * (xs[0] - x); }
        for (k = 0; k < n - 1; k++) { if (x < xs[k + 1]) { return ys[k] + (ys[k + 1] - ys[k]) / (xs[k + 1] - xs[k]) * (x - xs[k]); } }
        return ys[n - 1] + (ys[n - 1] - ys[n - 2]) / (xs[n - 1] - xs[n - 2]) * (x - xs[n - 1]);
    }
    function nearest(list, x) {                                       /* the closer of the two list values round x; a tie takes the larger */
        var lo = null, hi = null;
        list.forEach(function (v) { if (v <= x && (lo === null || v > lo)) { lo = v; } if (v > x && (hi === null || v < hi)) { hi = v; } });
        if (lo === null) { return hi; }
        if (hi === null) { return lo; }
        return Math.abs(lo - x) < Math.abs(hi - x) ? lo : hi;
    }
    function pulleyMass(Dout, Dshaft, W, thick) {
        var d1 = Dshaft + 2 * thick, d2 = Dout - 2 * thick, v;
        if (thick > W) { thick = W; }
        v = Dout * Dout / 4 * PI * W;
        if (d1 < d2) { v -= d2 * d2 / 4 * PI * (W - thick); v += d1 * d1 / 4 * PI * (W - thick); }
        v -= Math.pow(Math.min(Dshaft, Dout), 2) / 4 * PI * W;           /* the bore for the shaft. One that does not fit is a failed check */
        return v * 7250;
    }
    /* Power for the basic width at the small pulley, kW: Dp in mm, n in rpm */
    function rating(T, Dp, n) {
        var K = T.K, d = Dp / 25.4, r = n / 1000, P;
        if (T.kind === 'mxl') { P = d * (K[0] - K[1] * d * d) * n / 63025 * 0.7457; }   /* torque rating d (K0 − K1 d²) in lbf·in, times n ÷ 63,025 for hp */
        else if (T.kind === 'trap') { P = d * r * (K[0] - K[1] * Math.pow(d * r, 2)) * 0.7457; }
        else if (T.kind === 'gt' || T.kind === 'htd') {
            P = Dp * n / 72e6 * (K[0] - K[1] * Math.pow(PI * Dp * n / 6000, 2) - K[2] * Math.log10(Dp * n / 25400)) + K[3] * n / 1000;
            if (T.kind === 'gt') { P *= 0.7457; }
        } else { P = Dp * n / 72e6 * (K[0] - K[1] * (PI * Dp * n / 6000) - K[2] * Math.log10(Dp)) + K[3] * n / 1000; }
        return Math.max(0, P);
    }
    /* the usual slack side tension, % of the pull: 15% and more with the service factor. A belt cannot push, so it does not go below 15% */
    function slack(c2) { return Math.max(15, Math.min(100, 15 + (c2 - 1) * 40)); }
    function centres(L, z1, z2, p) { var a = L - p / 2 * (z1 + z2), b = p / PI * Math.abs(z2 - z1), q = a * a - 2 * b * b; return q < 0 || a <= 0 ? NaN : 0.25 * (a + Math.sqrt(q)); }
    function lengthFor(C, z1, z2, p) { return 2 * C + p / 2 * (z1 + z2) + Math.pow(p / PI * Math.abs(z2 - z1), 2) / (4 * C); }

    /* inp: type, P kW, n1 and n2 rpm, eff %, w width mm, z1, z2std, C mm, lstd, zb (belt teeth, or 0 for the nearest),
       driving 1-3, driven 1-8, hours 1-3, c2, f2 (% slack side), k1 (ContiTech) – each null for the worked-out value */
    function calc(inp) {
        var T = BY_ID[inp.type], p = T.p, R = { input: inp, type: T, checks: [] };
        var iReq = inp.n1 / inp.n2, z1 = inp.z1, z2c = Math.floor(z1 * iReq + 0.5), z2 = inp.z2std ? nearest(T.teeth, z2c) : Math.max(1, z2c);
        if (inp.z2set > 0) { z2 = Math.round(inp.z2set); iReq = z2 / z1; }             /* the reader's own driven teeth: the speed follows */
        var d1 = z1 * p / PI, d2 = z2 * p / PI, Lc = lengthFor(inp.C, z1, z2, p), zbc = Math.floor(Lc / p + 0.5);
        var zb = inp.zb > 0 ? Math.round(inp.zb) : (inp.lstd ? nearest(T.belts, zbc) : zbc), L = zb * p, C = centres(L, z1, z2, p);
        var b1 = 2 * Math.acos(Math.max(-1, Math.min(1, (d2 - d1) / (2 * C)))) * 180 / PI, b2 = 360 - b1, bs = Math.min(b1, b2);
        var n2 = inp.n1 * z1 / z2, i = z2 / z1, nFast = Math.max(inp.n1, n2), dSmall = Math.min(d1, d2), zSmall = Math.min(z1, z2);
        var c2 = inp.c2 > 0 ? inp.c2 : D.c2[(inp.driving - 1) * 8 + inp.driven - 1][inp.hours - 1], c3 = T.acc;
        var P0 = rating(T, dSmall, nFast), c7 = T.ratio ? lin(Math.max(i, 1 / i), T.ratio.curve) / (T.ratio.nref / nFast) * 0.7457 : 0;
        var c5 = T.lcoef ? lin(zb, T.lcoef) : 1, c6 = T.wcoef ? lin(inp.w, T.wcoef) : inp.w / T.w0;
        /* teeth in mesh from the wrap itself, not rounded: the usual short formula (0.5 − ΔD ÷ 6C) z reads a little high */
        var tim = zSmall * bs / 360, c1 = Math.max(0.01, lin(tim, TIM));
        var Pd = inp.P * (c2 + c3), Pcap = (P0 + c7) * c1 * c5 * c6, SF = Pd / Pcap;
        var v = PI * d1 * inp.n1 / 60000, f2 = inp.f2 > 0 ? inp.f2 : slack(c2);
        var Fu = inp.P * 1000 / v, F2 = f2 / 100 * Fu, F1 = Fu + F2, cb = Math.cos(b1 * PI / 180);
        R.z1 = z1; R.z2 = z2; R.z2calc = z1 * iReq; R.z2set = inp.z2set > 0; R.d1 = d1; R.d2 = d2; R.zb = zb; R.zbCalc = Lc / p; R.L = L; R.Lcalc = Lc; R.C = C; R.Cvalid = isFinite(C);
        R.b1 = b1; R.b2 = b2; R.bs = bs; R.n2 = n2; R.i = i; R.iReq = iReq; R.di = (i - iReq) / iReq * 100; R.dn = (iReq / i - 1) * 100; R.nFast = nFast; R.dSmall = dSmall;
        R.c1 = c1; R.c2 = c2; R.c3 = c3; R.c5 = c5; R.c6 = c6; R.c7 = c7; R.P0 = P0; R.Pd = Pd; R.Pcap = Pcap; R.SF = SF; R.tim = tim;
        R.P2 = inp.P * inp.eff / 100; R.T1 = inp.P * 9550 / inp.n1; R.T2 = R.P2 * 9550 / n2;
        R.v = v; R.f2 = f2; R.Fu = Fu; R.F2 = F2; R.F1 = F1; R.Fo = F1 - Fu / 2; R.Fr = Math.sqrt(F1 * F1 + F2 * F2 - 2 * F1 * F2 * cb);
        if (T.mi === 2) {                                             /* Gates: span tensions from the design horsepower */
            var hp = inp.P / 0.745701034 * c2, din = d1 / 25.4, t1 = 144067 * hp / din / inp.n1, t2 = 18008 * hp / din / inp.n1, V = din * inp.n1 / 3820;
            R.maker = { name: 'Gates', T1: t1 * LBF, T2: t2 * LBF, Fr: Math.sqrt(t1 * t1 + t2 * t2 - 2 * t1 * t2 * cb) * LBF, Fo: T.mcoef ? (17.4 * hp / V + lin(inp.w, T.mcoef) * V * V) * LBF : NaN };
        } else if (T.mi === 3) {                                      /* ContiTech: shaft load from a tension factor */
            var k1 = inp.k1 > 0 ? inp.k1 : [1, 1.25, 1.4][inp.driving - 1], wf = inp.P * c2 / ((P0 + c7) * c1 * c5), kt = k1 * lin(wf, CONTI);
            var Fa = kt * 1000 * inp.P * Math.sin(b1 * PI / 360) / v;
            R.maker = { name: 'ContiTech', k1: k1, wf: wf, kt: kt, Fr: Fa, Fo: Fa / 2 / Math.sin(bs * PI / 360) };
        }
        R.Do = [d1 - 2 * T.u, d2 - 2 * T.u]; R.face = inp.w + T.face;
        R.Cmin = 0.55 * (d1 + d2); R.Cmax = 2 * (d1 + d2); R.Crec = 0.8 * (d1 + d2);
        /* a first estimate of each shaft (mm) from its torque alone, at 20 MPa shear, for the pulley masses */
        R.shaft = [Math.cbrt(16 * 9549e3 * inp.P / inp.n1 / (PI * 20)), Math.cbrt(16 * 9549e3 * R.P2 / n2 / (PI * 20))];
        R.mp = [0, 1].map(function (k) { return pulleyMass(R.Do[k] / 1000, R.shaft[k] / 1000, R.face / 1000, R.face / 4000); });       /* over the teeth and the full face, the walls a quarter of the face */
        R.mb = T.q * inp.w * L / 1000; R.mass = R.mp[0] + R.mp[1] + R.mb; R.qw = T.q * inp.w;
        var zmin = Math.min.apply(null, T.teeth), zmax = Math.max.apply(null, T.teeth);
        function chk(id, label, ok, value, limit) { R.checks.push({ id: id, label: label, ok: ok, value: value, limit: limit }); }
        chk('capacity', 'Belt capacity used', SF <= 1, SF, 1);
        chk('speed', 'Belt speed', v <= T.vmax, v, T.vmax);
        chk('rpm', 'Small pulley speed', nFast <= T.nmax, nFast, T.nmax);
        chk('mesh', 'Teeth in mesh', tim >= 6 - 1e-9, tim, 6);
        chk('teeth', 'Pulley teeth', Math.min(z1, z2) >= zmin && Math.max(z1, z2) <= zmax, Math.min(z1, z2), zmin);
        chk('wrap', 'Wrap on the small pulley', bs >= 100, bs, 100);
        chk('centres', 'Centre distance', R.Cvalid && C >= R.Cmin * 0.999 && C <= R.Cmax * 1.001, C, R.Cmin);
        var fi = R.shaft[1] / R.Do[1] > R.shaft[0] / R.Do[0] ? 1 : 0; chk('bore', 'Estimated shaft inside the pulley', R.shaft[fi] < R.Do[fi], R.shaft[fi], R.Do[fi]);
        R.fails = R.checks.filter(function (c) { return !c.ok; });
        R.ok = R.fails.length === 0 && R.Cvalid;
        R.zmin = zmin; R.zmax = zmax;
        return R;
    }
    /* Every standard width and driving pulley, with the nearest standard driven pulley and belt for the centre distance
       wanted; kept when 0.1 < capacity used < 1.5 and the centres are workable */
    function design(inp) {
        var T = BY_ID[inp.type], out = [], zmin = Math.min.apply(null, T.teeth), zmax = Math.max.apply(null, T.teeth), iReq = inp.z2set > 0 ? inp.z2set / inp.z1 : inp.n1 / inp.n2;
        T.widths.forEach(function (w) {
            T.teeth.forEach(function (z1) {
                var z2 = Math.floor(z1 * iReq + 0.5);
                if (!(z2 > zmin * 0.9 && z2 < zmax * 1.1)) { return; }
                var q = {}; Object.keys(inp).forEach(function (k) { q[k] = inp[k]; });
                q.w = w; q.z1 = z1; q.z2std = true; q.lstd = true; q.zb = 0; q.z2set = 0; q.n2 = inp.n1 / iReq;
                var R = calc(q);
                if (R.Cvalid && R.SF > 0.1 && R.SF < 1.5 && 0.52 * (R.d1 + R.d2) < R.C) { out.push(R); }
            });
        });
        var best = null;
        out.forEach(function (R) { if (R.ok && (!best || R.SF > best.SF)) { best = R; } });   /* only a design that passes every check */
        return { list: out, best: best };
    }
    return { DATA: D, BY_ID: BY_ID, calc: calc, design: design, rating: rating, lin: lin, nearest: nearest };
});
