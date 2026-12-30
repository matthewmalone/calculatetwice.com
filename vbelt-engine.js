/* vbelt-engine.js – the V-belt drive calculation for two pulleys, worked in SI units (mm, kW, rpm, N, kg).
   ISO sections are rated from the power tables of ISO 4184 and DIN 7753 / DIN 2215; ANSI/RMA sections from the RMA power
   equations. The same corrections, forces and checks are applied to both. Data: vbelt-data.js. */
(function (root, factory) {
    var D = root && root.VBELT_DATA ? root.VBELT_DATA : (typeof require === 'function' ? require('./vbelt-data.js') : null);
    var api = factory(D);
    if (typeof module === 'object' && module.exports) { module.exports = api; } else { root.VBELT = api; }
})(this, function (D) {
    'use strict';
    var PI = Math.PI, HP = 0.745699872, BY_ID = {};
    D.types.forEach(function (t) { BY_ID[t.id] = t; });
    var DENSITY = 7250;                                               /* cast iron pulleys, kg/m³ */

    /* Straight-line interpolation through a curve, carried on past its ends */
    function lin(x, xs, ys) {
        var n = xs.length, k;
        if (n === 1) { return ys[0]; }
        if (x <= xs[0]) { return ys[0] + (ys[1] - ys[0]) / (xs[1] - xs[0]) * (x - xs[0]); }
        for (k = 0; k < n - 1; k++) { if (x < xs[k + 1]) { return ys[k] + (ys[k + 1] - ys[k]) / (xs[k + 1] - xs[k]) * (x - xs[k]); } }
        return ys[n - 1] + (ys[n - 1] - ys[n - 2]) / (xs[n - 1] - xs[n - 2]) * (x - xs[n - 1]);
    }
    /* A table by speed (across) and pitch diameter (down): along each row first, then down the column */
    function table(t, n, d, ds) { return lin(d, ds, t.map(function (row) { return lin(n, t.n || t.xs, row); })); }

    /* Power one belt can carry at the small pulley, kW, before the corrections */
    function basicPower(T, dSmall, nFast, ratio) {
        var P = T.power;
        if (P.kind === 'table') {
            var p1 = lin(dSmall, P.d, P.t1.map(function (row) { return lin(nFast, P.n, row); }));
            var p3 = lin(dSmall, P.d, P.t3.map(function (row) { return lin(nFast, P.n, row); }));
            return ratio < 1 ? p1 : ratio > 3 ? p3 : p1 + (p3 - p1) * (ratio - 1) / 2;
        }
        var d = dSmall / 25.4, r = nFast / 1000, c = P.c, hp;
        if (P.kind === 'narrow') { hp = d * r * (c[0] - c[1] / d - c[2] * Math.pow(d * r, 2) - c[3] * Math.log10(d * r)) + lin(ratio, P.ksr.x, P.ksr.y) * r; }
        else if (P.kind === 'classic') { hp = d * r * (c[0] - c[1] / d - c[2] * Math.pow(d * r, 2) - c[3] * Math.log10(d * r)) + c[4] * r * (1 - 1 / lin(ratio, P.ksr.x, P.ksr.y)); }
        else { hp = r * (c[0] * Math.pow(d, 0.91) / Math.pow(r, 0.09) - c[1] - c[2] * r * r * Math.pow(d, 3)); }
        return hp * HP;
    }
    function grooveAngle(T, dp) { var th = T.alpha.th, k; for (k = 0; k < th.length; k++) { if (dp < th[k]) { return T.alpha.deg[k]; } } return T.alpha.deg[th.length]; }
    function nearest(list, x) { var best = list[0], k; for (k = 1; k < list.length; k++) { if (Math.abs(list[k][1] - x) < Math.abs(best[1] - x)) { best = list[k]; } } return best; }
    function pulleyMass(Dout, Dshaft, W, thick) {                     /* m, m, m, m: a rim and a hub joined by a web, as a shell */
        var d1 = Dshaft + 2 * thick, d2 = Dout - 2 * thick, v;
        if (thick > W) { thick = W; }
        v = Dout * Dout / 4 * PI * W;
        if (d1 < d2) { v -= d2 * d2 / 4 * PI * (W - thick); v += d1 * d1 / 4 * PI * (W - thick); }
        v -= Math.pow(Math.min(Dshaft, Dout), 2) / 4 * PI * W;           /* the bore for the shaft. One that does not fit is a failed check */
        return v * DENSITY;
    }
    function lengthOf(C, d1, d2) { return 2 * C + PI * (d1 + d2) / 2 + Math.pow(d2 - d1, 2) / (4 * C); }
    function centresOf(L, d1, d2) { var a = L - PI * (d1 + d2) / 2, q = a * a - 2 * Math.pow(d2 - d1, 2); return q < 0 || a <= 0 ? NaN : 0.25 * a + 0.25 * Math.sqrt(q); }

    /* inp: type, P kW, n1 and n2 rpm, d1 mm, d2std (nearest standard driven pulley), C mm, lstd (nearest standard length),
       driving 1-2, driven 1-4, hours 1-3, slip and eff (% or null for auto), cs (or null), k (belts, or null for auto) */
    function calc(inp) {
        var k, r, need;
        if (inp.k > 0) { return drive(inp, Math.round(inp.k)); }
        /* each number of belts has its own tension, slip and efficiency. The first number that carries its own load counts */
        for (k = 1; k <= 400; k++) {
            r = drive(inp, k); need = Math.max(r.kExact[0], r.kExact[1]);
            if (!r.rated || k >= need - 1e-9) { return r; }
        }
        return drive(inp, Math.ceil(need));
    }
    /* the drive with k belts */
    function drive(inp, k) {
        var T = BY_ID[inp.type], R = { input: inp, type: T, checks: [] }, own = function (x) { return x !== null && x !== undefined; };
        var iReq = inp.n1 / inp.n2, d1 = inp.d1, slip = own(inp.slip) ? inp.slip : 1, eff = own(inp.eff) ? inp.eff : 96, pass, d2, n2, L, C, b1, b2;
        var c2 = D.c2[(inp.driving - 1) * 4 + inp.driven - 1][inp.hours - 1], cs = inp.cs > 0 ? inp.cs : 1 + (inp.driving + inp.driven) / 20;
        var v = PI * d1 * inp.n1 / 60000, q = T.q;
        for (pass = 0; pass < 60; pass++) {                            /* slip and efficiency depend on the belt tension, which depends on the wrap. The rounds go on until both stay the same */
            if (inp.d2set > 0) { d2 = inp.d2set; R.d2exact = d2; R.d2std = null; }           /* the reader's own driven pulley: the speed follows */
            else {
                d2 = d1 * iReq / (1 + slip / 100);
                R.d2exact = d2;
                if (inp.d2std) { if (pass < 8 || !R.d2std) { R.d2std = nearest(T.diams, d2); } d2 = R.d2std[1]; }     /* halfway between two sizes the choice is held after 8 rounds */
            }
            n2 = inp.n1 * d1 / d2 / (1 + slip / 100);
            if (inp.lstd) {
                R.Lcalc = lengthOf(inp.C, d1, d2); R.Lstd = nearest(T.lengths, R.Lcalc);
                L = R.Lstd[1]; C = centresOf(L, d1, d2);
            } else { C = inp.C; L = lengthOf(C, d1, d2); }
            b1 = 2 * Math.acos(Math.max(-1, Math.min(1, (d2 - d1) / (2 * C)))) * 180 / PI;
            b2 = 360 - b1;
            var small = d1 <= d2 ? 1 : 2, bs = Math.min(b1, b2), ds = Math.min(d1, d2), nFast = Math.max(inp.n1, n2), ratio = nFast / Math.min(inp.n1, n2);
            var aS = grooveAngle(T, ds), f0 = 0.35 + 0.012 * v, f = f0 / (Math.sin(aS * PI / 360) + f0 * Math.cos(aS * PI / 360)), m = Math.exp(f * bs * PI / 180);
            var P0 = basicPower(T, ds, nFast, ratio), c1a = 1.25 * (1 - Math.pow(0.2, b1 / 180)), c1b = 1.25 * (1 - Math.pow(0.2, b2 / 180));
            var c3 = T.lcoef ? lin(L, T.lcoef.x, T.lcoef.y) : 1;
            var PR1 = P0 * c1a * c3 / c2, PR2 = P0 * c1b * c3 / c2, rated = P0 > 0 && PR1 > 0 && PR2 > 0 && isFinite(PR1 + PR2);     /* outside its range the rating falls to nothing: no number of belts carries the load */
            var Fu = inp.P * 1000 / v, Fc = q * v * v * k, Fo = (m + 1) / 2 / (m - 1) * cs * Fu + Fc, Fi = Fu / 2 / Fo;
            var slipAuto = lin(Fi, D.slip.x, D.slip.s), effAuto = lin(Fi, D.slip.x, D.slip.eff), slipNew = own(inp.slip) ? inp.slip : slipAuto, effNew = own(inp.eff) ? inp.eff : effAuto, same = Math.abs(slipNew - slip) < 1e-7 && Math.abs(effNew - eff) < 1e-7;
            slip = slipNew; eff = effNew; if (same || !isFinite(slip + eff)) { break; }
        }
        var P2 = inp.P * eff / 100, k1 = rated ? inp.P / PR1 : NaN, k2 = rated ? P2 / PR2 : NaN;
        var F1 = Fo + Fu / 2, F2 = Fo - Fu / 2, Kb = Math.sin(bs * PI / 360);
        R.slip = slip; R.slipAuto = slipAuto; R.eff = eff; R.effAuto = effAuto; R.Fi = Fi;
        if (inp.d2set > 0) { iReq = inp.n1 / n2; R.d2set = true; }
        R.iReq = iReq; R.i = inp.n1 / n2; R.n2 = n2; R.d1 = d1; R.d2 = d2; R.L = L; R.C = C; R.b1 = b1; R.b2 = b2; R.bs = bs; R.small = small; R.ds = ds; R.nFast = nFast; R.ratio = ratio;
        R.v = v; R.fs = 2 * v * 1000 / L; R.f0 = f0; R.f = f; R.m = m; R.aS = aS;
        R.P0 = P0; R.rated = rated; R.beyond = T.power.kind === 'table' && (ds < T.power.d[0] - 1e-6 || ds > T.power.d[T.power.d.length - 1] + 1e-6 || nFast < T.power.n[0] || nFast > T.power.n[T.power.n.length - 1]); R.c1 = [c1a, c1b]; R.c2 = c2; R.c3 = c3; R.cs = cs; R.PR = [PR1, PR2]; R.P2 = P2; R.kExact = [k1, k2]; R.k = k;
        R.T1 = inp.P * 9550 / inp.n1; R.T2 = P2 * 9550 / n2;
        R.Fu = Fu; R.Fc = Fc; R.Fo = Fo; R.Frs = 2 * Fo * Kb; R.F1 = F1; R.F2 = F2; 
        /* running, part of both tensions only turns the mass of the belts round the pulley. The rest presses on the pulley and loads the shaft */
        var E1 = F1 - Fc, E2 = F2 - Fc; R.Fr = Math.sqrt(Math.max(0, E1 * E1 + E2 * E2 - 2 * E1 * E2 * Math.cos(bs * PI / 180)));
        R.x = T.cx * L / Kb; R.y = (T.cy * L + PI * (T.belt.h || 0) * bs / 360) / Kb;
        R.Cmin = 0.6 * (d1 + d2); R.Copt = d1 + d2; R.Cmax = 2 * (d1 + d2); R.Lmin = lengthOf(R.Cmin, d1, d2);
        var g = T.groove;
        R.alpha = [grooveAngle(T, d1), grooveAngle(T, d2)]; R.Da = [d1 + 2 * g.b, d2 + 2 * g.b]; R.width = k === 1 ? 2 * g.f : 2 * g.f + g.e * (k - 1);
        /* a first estimate of each shaft (mm) from its torque alone, at 20 MPa shear, for the pulley masses */
        R.shaft = [Math.cbrt(16 * 9549e3 * inp.P / inp.n1 / (PI * 20)), Math.cbrt(16 * 9549e3 * P2 / n2 / (PI * 20))];
        R.mp = [pulleyMass(R.Da[0] / 1000, R.shaft[0] / 1000, R.width / 1000, R.width / 5000), pulleyMass(R.Da[1] / 1000, R.shaft[1] / 1000, R.width / 1000, R.width / 5000)];
        R.mb = L * q * k / 1000; R.mass = R.mp[0] + R.mp[1] + R.mb;
        /* the checks */
        function chk(id, label, ok, value, limit) { R.checks.push({ id: id, label: label, ok: ok, value: value, limit: limit }); }
        chk('centres', 'Centre distance', isFinite(C) && C >= R.Cmin * 0.999, C, R.Cmin);
        chk('wrap', 'Wrap on the small pulley', bs >= 90, bs, 90);
        chk('dmin', 'Small pulley diameter', ds >= T.dmin * 0.999, ds, T.dmin);
        chk('speed', 'Belt speed', v <= T.vmax, v, T.vmax);
        chk('flex', 'Belt flexing', R.fs <= T.fmax, R.fs, T.fmax);
        chk('rating', 'Power rating of a belt', rated, P0, 0);
        chk('belts', 'Number of belts', rated && k <= 10 && (!(inp.k > 0) || k >= Math.max(k1, k2) - 1e-9), k, inp.k > 0 ? Math.max(k1, k2) : 10);
        chk('ratio', 'Speed ratio', R.i >= 0.1 && R.i <= 10, R.i, 10);
        var core = [R.Da[0] - 2 * g.t, R.Da[1] - 2 * g.t], fi = R.shaft[1] / core[1] > R.shaft[0] / core[0] ? 1 : 0; chk('bore', 'Estimated shaft inside the pulley', R.shaft[fi] < core[fi], R.shaft[fi], core[fi]);
        R.fails = R.checks.filter(function (c) { return !c.ok; });
        R.ok = R.fails.length === 0 && isFinite(R.mass);
        R.Cvalid = isFinite(C) && isFinite(b1);
        return R;
    }

    /* The section the tables suggest for this power and speed, in each family */
    function suggest(P, n1, fam) {
        var best = null;
        D.types.forEach(function (t) {
            if (fam && t.fam !== fam) { return; }
            var p = t.fam === 'rma' ? P / HP : P, s = Math.abs(Math.log10(t.k0) + (Math.log10(n1) - 2) * 0.86 - Math.log10(p));
            if (!best || s < best.s) { best = { t: t, s: s }; }
        });
        return best && best.t;
    }
    /* The lightest drive with this section: each standard driving pulley in turn, at the best centre distance (D1 + D2),
       stopping when the belt gets too fast or the mass has risen five times running */
    function lightest(inp, typeId) {
        var T = BY_ID[typeId || inp.type], best = null, rises = 0;
        for (var j = 0; j < T.diams.length; j++) {
            var d1 = T.diams[j][1];
            if (d1 < T.dmin * 0.999) { continue; }
            var q = JSON.parse(JSON.stringify(inp)); q.type = T.id; q.d1 = d1; q.k = null;
            if (inp.d2set > 0) { q.d2set = 0; q.n2 = inp.n1 * inp.d1 / inp.d2set; }     /* keep the ratio of the pulleys set */
            q.C = d1 + d1 * q.n1 / q.n2;
            var R = calc(q);
            if (R.v > T.vmax * 1.2) { break; }
            if (!R.Cvalid) { continue; }
            if (R.ok && (!best || R.mass < best.R.mass)) { best = { d1: d1, C: q.C, R: R }; rises = 0; }
            else if (best && ++rises > 5) { break; }
        }
        return best;
    }
    function compare(inp, fam) {
        return D.types.filter(function (t) { return !fam || t.fam === fam; }).map(function (t) { var b = lightest(inp, t.id); return { type: t, best: b }; });
    }

    return { DATA: D, BY_ID: BY_ID, calc: calc, suggest: suggest, lightest: lightest, compare: compare, basicPower: basicPower, grooveAngle: grooveAngle, lin: lin, lengthOf: lengthOf, centresOf: centresOf };
});
