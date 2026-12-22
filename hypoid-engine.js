/* hypoid-engine.js – geometry of bevel and hypoid gears after ISO 23509: method 0 for pairs without offset, method 1 for hypoids
   sized from the outer wheel diameter with the pinion spiral angle given, method 2 for face hobbed hypoids sized from the mean wheel
   diameter, method 3 for face hobbed hypoids sized from the outer wheel diameter; then the cones, depths, thicknesses, blank sizes
   and the tooth forces. Sizes in mm, angles in degrees at the interface, torques in N·m, forces in N. */
(function () {
    'use strict';
    var PI = Math.PI, R = PI / 180, sin = Math.sin, cos = Math.cos, tan = Math.tan, atan = Math.atan, asin = Math.asin, acos = Math.acos, sqrt = Math.sqrt;
    function fin(x) { return typeof x === 'number' && isFinite(x); }
    /* a suggested pinion profile shift and thickness modification for a ratio */
    var XH = [[1, 0], [1.12, 0.1], [1.25, 0.19], [1.6, 0.27], [2, 0.33], [2.5, 0.38], [3, 0.4], [4, 0.43], [5, 0.44], [6, 0.45], [30, 0.48]];
    function xhmSuggest(u) {
        if (!(u >= 1)) { return 0; }
        for (var i = 1; i < XH.length; i++) { if (u <= XH[i][0]) { return XH[i - 1][1] + (XH[i][1] - XH[i - 1][1]) * (u - XH[i - 1][0]) / (XH[i][0] - XH[i - 1][0]); } }
        return XH[XH.length - 1][1];
    }
    function xsmnSuggest(u) { return !(u >= 1) ? 0 : Math.min(u < 1.125 ? (u - 1) * 0.08 : u * 0.017 - 0.002, 0.1); }
    /* the root of f nearest x0: steps out both ways until the sign changes, then bisects */
    function root(f, x0, dx, lo, hi) {
        var best = null;
        x0 = Math.min(Math.max(x0, lo), hi);
        [1, -1].forEach(function (sgn) {
            var xa = x0, fa = f(xa);
            for (var k = 1; k < 400; k++) {
                var xb = x0 + sgn * k * dx;
                if (xb < lo || xb > hi) { break; }
                var fb = f(xb);
                if (fin(fa) && fin(fb) && (fa === 0 || fa * fb < 0)) {
                    var a = xa, c = xb, fA = fa;
                    for (var j = 0; j < 200 && Math.abs(c - a) > 1e-14; j++) { var m = (a + c) / 2, fm = f(m); if (!fin(fm)) { break; } if (fA * fm <= 0) { c = m; } else { a = m; fA = fm; } }
                    var x = (a + c) / 2;
                    if (best === null || Math.abs(x - x0) < Math.abs(best - x0)) { best = x; }
                    break;
                }
                xa = xb; fa = fb;
            }
        });
        return best;
    }
    /* a pitch angle taken into 0 to 180° from the arctangent */
    function pos(d) { return d < 0 ? d + PI : d; }
    /* the limit pressure angle */
    function limAngle(d1, d2, zmp, Rm1, Rm2, bm1, bm2) { return -atan(tan(d1) * tan(d2) / cos(zmp) * ((Rm1 * sin(bm1) - Rm2 * sin(bm2)) / (Rm1 * tan(d1) + Rm2 * tan(d2)))); }
    /* pitch cones, method 0: no offset */
    function method0(I, S, u) {
        var P = {}, d1 = Math.atan2(sin(S), cos(S) + u), d2 = S - d1, bm = I.bm * R;
        P.d1 = d1; P.d2 = d2; P.bm1 = bm; P.bm2 = bm; P.Re2 = I.de2 / (2 * sin(d2)); P.Rm2 = P.Re2 - I.b2 / 2; P.Rm1 = P.Rm2; P.cbe2 = 0.5;
        P.dm1 = 2 * P.Rm1 * sin(d1); P.dm2 = 2 * P.Rm2 * sin(d2); P.zm = 0; P.zmp = 0; P.ap = 0; P.mmn = P.dm2 * cos(bm) / I.z2;
        return P;
    }
    /* method 1: the wheel offset angle η is found so that the limit curvature radius equals the curvature of the tooth line */
    function method1(I, S, u) {
        var dS = S - PI / 2, a = I.a, b2 = I.b2, de2 = I.de2, bD = I.bm * R, rc0 = I.rc0, z0 = I.z0 || 0, z2 = I.z2;
        var di2 = Math.atan2(u * cos(dS), 1.2 * (1 - u * sin(dS))), rmpt2 = (de2 - b2 * sin(di2)) / 2, ei = asin(a * sin(di2) / rmpt2);
        var K1 = tan(bD) * sin(ei) + cos(ei), rmn1 = rmpt2 * K1 / u;
        var eta0 = atan(a / (rmpt2 * (tan(di2) * cos(dS) - sin(dS)) + rmn1));
        function state(eta) {
            var q = {}, e2 = asin((a - rmn1 * sin(eta)) / rmpt2), dint1 = pos(atan(sin(eta) / (tan(e2) * cos(dS)) + tan(dS) * cos(eta)));
            var e2p = asin(sin(e2) * cos(dS) / cos(dint1)), bmint1 = atan((K1 - cos(e2p)) / sin(e2p)), dK = sin(e2p) * (tan(bD) - tan(bmint1)), drm = rmpt2 * dK / u;
            var e1 = asin(sin(e2) - drm / rmpt2 * sin(eta));
            q.d1 = pos(atan(sin(eta) / (tan(e1) * cos(dS)) + tan(dS) * cos(eta))); q.d2 = pos(atan(sin(e1) / (tan(eta) * cos(dS)) + cos(e1) * tan(dS)));
            var e1p = asin(sin(e1) * cos(dS) / cos(q.d1));
            q.bm1 = atan((K1 + dK - cos(e1p)) / sin(e1p)); q.bm2 = q.bm1 - e1p;
            q.Rm1 = (rmn1 + drm) / sin(q.d1); q.Rm2 = rmpt2 / sin(q.d2);
            var al = limAngle(q.d1, q.d2, e1p, q.Rm1, q.Rm2, q.bm1, q.bm2);
            q.rlim = (1 / cos(al)) * (tan(q.bm1) - tan(q.bm2)) / (-tan(al) * (tan(q.bm1) / (q.Rm1 * tan(q.d1)) + tan(q.bm2) / (q.Rm2 * tan(q.d2))) + 1 / (q.Rm1 * cos(q.bm1)) - 1 / (q.Rm2 * cos(q.bm2)));
            if (z0 > 0) {   /* face hobbed: the curvature of the extended epicycloid at the mean point */
                var zp = z2 / sin(q.d2), nu = asin(q.Rm2 * z0 / (rc0 * zp) * cos(q.bm2)), lam = PI / 2 - q.bm2 + nu, rp0 = sqrt(rc0 * rc0 + q.Rm2 * q.Rm2 - 2 * rc0 * q.Rm2 * cos(lam));
                var et1 = acos(q.Rm2 * cos(q.bm2) / (rp0 * zp) * (zp + z0));
                q.rb = q.Rm2 * cos(q.bm2) * (tan(q.bm2) + tan(et1) / (1 + tan(nu) * (tan(q.bm2) + tan(et1))));
            } else { q.rb = rc0; }
            q.eta = eta; q.e1p = e1p;
            return q;
        }
        /* in curvatures, which pass through nought where the limit radius jumps through infinity */
        var eta = root(function (x) { var q = state(x); return 1 / q.rlim - 1 / q.rb; }, eta0, 0.25 * R, a > 0 ? 1e-9 : -85 * R, a > 0 ? 85 * R : -1e-9);
        if (eta === null) { return null; }
        var q = state(eta);
        if (!(Math.abs(q.rlim / q.rb - 1) < 1e-6)) { return null; }
        var P = { d1: q.d1, d2: q.d2, bm1: q.bm1, bm2: q.bm2, Rm1: q.Rm1, Rm2: q.Rm2, eta: eta, it: q };
        P.cbe2 = (de2 / (2 * sin(q.d2)) - q.Rm2) / b2;
        P.dm1 = 2 * P.Rm1 * sin(P.d1); P.dm2 = 2 * P.Rm2 * sin(P.d2);
        P.zm = asin(2 * a / (P.dm2 + P.dm1 * cos(P.d2) / cos(P.d1))); P.zmp = asin(sin(P.zm) * sin(S) / cos(P.d1)); P.ap = P.Rm2 * sin(P.zmp);
        P.mmn = 2 * P.Rm2 * sin(P.d2) * cos(P.bm2) / z2; P.Re2 = P.Rm2 + P.cbe2 * b2;
        return P;
    }
    /* method 2: face hobbed, from the mean wheel diameter; the wheel pitch angle is found so that the two mean cone distances agree */
    function method2(I, S, u) {
        var a = I.a, dm2 = I.dm2, bm2 = I.bm * R, rc0 = I.rc0, z0 = I.z0 || 0, z2 = I.z2;
        var nu = asin(z0 * dm2 * cos(bm2) / (2 * z2 * rc0)), lam = PI / 2 - bm2 + nu;
        var d1a = Math.atan2(sin(S), u + cos(S)), d2a = S - d1a, zma = asin((2 * a / dm2) / (1 + cos(d2a) / (u * cos(d1a))));
        var Fa = cos(bm2) / cos(bm2 + zma), dm1a = Fa * dm2 / u, f2 = atan(u * cos(zma) / (u / tan(d2a) + (Fa - 1) * sin(S)));
        var Rma = dm2 / (2 * sin(f2)), et1 = atan((rc0 * cos(nu) - Rma * sin(bm2)) / (rc0 * sin(nu) + Rma * cos(bm2))), f3 = atan(tan(bm2 + et1) / sin(f2));
        var d1pp = atan(dm1a * sin(S) / (dm2 * cos(zma) + dm1a * cos(S) - 2 * a / tan(f3 + zma))), d2pp = S - d1pp;
        var x0 = Math.abs(atan(tan(d2pp) * cos(zma)));
        function state(x) {
            var q = {}, ep = atan(sin(zma) * cos(x) / cos(S - x)), ea = atan(2 * a / (dm2 * tan(x) + dm1a * cos(ep) * sin(bm2 + et1) / cos(S - x)));
            var zmi = asin(2 * a / dm2 - Fa * tan(ea) * sin(x) * cos(ep) / (u * cos(S - x))), zmpi = atan(tan(zmi) * sin(S) / cos(S - x));
            var F = cos(bm2) / cos(bm2 + zmpi), dm1p = F * dm2 / u, f4 = atan(sin(lam) * sin(S) / (dm2 / (2 * rc0) - cos(lam) * sin(x)));
            var d1i = atan(dm1p * sin(S) / (dm2 * cos(zmi) + dm1p * cos(S) * cos(ep) - 2 * a / tan(f4 + zmi))), d2i = S - d1i;
            q.d2 = atan(tan(d2i) * cos(zmpi));
            var f5 = atan(tan(q.d2) / cos(zmi)), epi = atan(tan(ea) * sin(f5) / cos(S - f5));
            q.eta = atan(2 * a / (dm2 * tan(q.d2) + dm1p * cos(epi) * sin(f5) / cos(S - f5)));
            q.zmq = asin(tan(q.d2) * tan(q.eta)); q.zmpq = atan(tan(q.zmq) * sin(S) / cos(S - q.d2));
            q.bm1 = bm2 + q.zmpq; q.dm1 = dm2 * cos(bm2) / (u * cos(q.bm1));
            var xi = Math.atan2(sin(S) * cos(q.zmq), cos(S)) - q.d2;
            q.d1 = pos(atan(tan(xi) * cos(q.zmpq)));
            q.Rm1 = Math.abs(q.dm1 / (2 * sin(q.d1))); q.Rm2 = Math.abs(dm2 / (2 * sin(q.d2)));
            var rp0 = sqrt(rc0 * rc0 + q.Rm2 * q.Rm2 - 2 * rc0 * q.Rm2 * cos(lam)), f6 = asin(rc0 * sin(lam) / rp0), fc = PI - q.zmpq - f6;
            q.Rmc = q.Rm2 * sin(f6) / sin(fc); q.x = x;
            return q;
        }
        var x = root(function (v) { var q = state(v); return q.Rm1 / q.Rmc - 1; }, x0, 0.25 * R, 0.5 * R, S - 0.5 * R);
        if (x === null) { return null; }
        var q = state(x);
        if (!(Math.abs(q.Rm1 / q.Rmc - 1) < 1e-6)) { return null; }
        var P = { d1: q.d1, d2: q.d2, bm1: q.bm1, bm2: bm2, Rm1: q.Rm1, Rm2: q.Rm2, eta: q.eta, it: q, cbe2: 0.5 };
        P.dm1 = 2 * P.Rm1 * sin(P.d1); P.dm2 = 2 * P.Rm2 * sin(P.d2);
        P.zm = asin(2 * a / (dm2 + P.dm1 * cos(P.d2) / cos(P.d1))); P.zmp = asin(sin(P.zm) * sin(S) / cos(P.d1)); P.ap = P.Rm2 * sin(P.zmp);
        P.mmn = 2 * P.Rm2 * sin(P.d2) * cos(bm2) / z2; P.Re2 = P.Rm2 + 0.5 * I.b2;
        return P;
    }
    /* method 3: face hobbed, from the outer wheel diameter; for a trial wheel pitch angle the hypoid dimension factor and the pinion
       pitch angle are iterated to agree, and the trial angle is then found so that the mean cone distance of the pinion from its
       pitch angle equals the one from the cutter */
    function method3(I, S, u) {
        var a = I.a, de2 = I.de2, b2 = I.b2, bm2 = I.bm * R, rc0 = I.rc0, z0 = I.z0 || 0, z2 = I.z2;
        function state(x) {
            var q = { x: x }, dm2p = de2 - b2 * sin(x), F = 1, d1p = S - x, zm, d1pp, zmp, ok = false;
            for (var k = 0; k < 300; k++) {
                zm = asin(2 * a / (dm2p * (1 + F * cos(x) / (u * cos(d1p))))); d1pp = asin(cos(zm) * sin(S) * cos(x) - cos(S) * sin(x));
                zmp = asin(sin(zm) * sin(S) / cos(d1pp));
                var Fn = cos(bm2) / cos(bm2 + zmp);
                if (!fin(Fn) || !fin(d1pp)) { return null; }
                var done = Math.abs(Fn - F) < 1e-14 && Math.abs(d1pp - d1p) < 1e-14;
                F = Fn; d1p = d1pp;
                if (done) { ok = true; break; }
            }
            if (!ok) { return null; }
            var mmn = cos(bm2) * dm2p / z2, bm1 = bm2 + zmp, dm1p = dm2p / u * F, Rm1 = dm1p / (2 * sin(d1pp)), Rm2 = dm2p / (2 * sin(x));
            var nu = asin(z0 * mmn / (2 * rc0)), th = atan(sin(x) * tan(zm));
            var A3 = rc0 * Math.pow(cos(bm2 - nu), 2), A4 = Rm2 * cos(bm2 + th) * cos(bm2), A5 = sin(zmp) * cos(th) * cos(nu), A6 = Rm2 * cos(bm2) + rc0 * sin(nu);
            var A7 = cos(bm1) * cos(bm2 + th) - sin(bm2 + th - nu) * sin(zmp) / cos(bm2 - nu);
            q.Rmi = A3 * A4 / (A5 * A6 + A3 * A7); q.Rm1 = Rm1; q.Rm2 = Rm2; q.bm1 = bm1; q.F = F; q.zm = zm; q.zmp = zmp; q.dm1p = dm1p;
            q.d1 = asin(dm1p / (2 * q.Rmi)); q.d2 = acos((sin(q.d1) * cos(zm) * sin(S) + cos(q.d1) * cos(zmp) * cos(S)) / (1 - Math.pow(sin(S) * sin(zm), 2)));
            return q;
        }
        function g(x) { var q = state(x); return q ? q.Rmi / q.Rm1 - 1 : NaN; }
        /* start from the pitch angle that the approximate hypoid dimension factor gives */
        var d1a = Math.atan2(sin(S), u + cos(S)), d2a = S - d1a, zma = asin((2 * a / (de2 - b2 * sin(d2a))) / (1 + cos(d2a) / (u * cos(d1a)))), Fa = cos(bm2) / cos(bm2 + zma);
        var x = root(g, Math.atan2(sin(S), (fin(Fa) && Fa > 0 ? Fa : 1) / u + cos(S)), 0.25 * R, 0.5 * R, S - 0.5 * R);
        if (x === null) { return null; }
        var q = state(x);
        if (!q || !(Math.abs(q.Rmi / q.Rm1 - 1) < 1e-6) || !(Math.abs(q.d2 - x) < 1e-6)) { return null; }
        var P = { d1: q.d1, d2: q.d2, bm1: q.bm1, bm2: bm2, Rm1: q.Rm1, Rm2: q.Rm2, it: q, cbe2: 0.5 };
        P.dm1 = 2 * P.Rm1 * sin(P.d1); P.dm2 = de2 - b2 * sin(P.d2);
        P.zm = asin(2 * a / (P.dm2 + P.dm1 * cos(P.d2) / cos(P.d1))); P.zmp = asin(sin(P.zm) * sin(S) / cos(P.d1)); P.ap = P.Rm2 * sin(P.zmp);
        P.mmn = 2 * P.Rm2 * sin(P.d2) * cos(bm2) / z2; P.Re2 = P.Rm2 + 0.5 * b2;
        return P;
    }
    /* the spiral angle at cone distance Rx on the wheel's crown gear: an extended epicycloid for face hobbing (a circle when z0 = 0)
       and a straight line for straight or skew teeth */
    function spiral(Rx, Rm2, bm2, rc0, z0, z2, d2, mmn) {
        if (!fin(rc0)) { return asin(Rm2 * sin(bm2) / Rx); }
        var nu = asin(z0 * mmn / (2 * rc0)), rp0 = sqrt(rc0 * rc0 + Rm2 * Rm2 - 2 * rc0 * Rm2 * sin(bm2 - nu)), rb = rp0 / (1 + z0 / z2 * sin(d2));
        var fi = acos((Rx * Rx + rp0 * rp0 - rc0 * rc0) / (2 * Rx * rp0));
        return atan((Rx - rb * cos(fi)) / (rb * sin(fi)));
    }
    /* I: method (0–3), z1, z2, sig (shaft angle), a (offset), de2 (methods 0, 1, 3), dm2 (method 2), b2, bm (method 0 the mean spiral
       angle, method 1 the pinion spiral angle wanted, methods 2 and 3 the wheel mean spiral angle), rc0 (cutter radius; not finite for
       straight or skew teeth, method 0 only), z0 (blade groups, 0 for face milling), taper (1 standard, 2 uniform depth, 3 constant
       slot width, 4 modified slot width), adD, adC (design pressure angles, drive and coast), falim, xhm1, khap, khfp, xsmn,
       jen (outer normal backlash) or jet2 (outer transverse backlash), T1 (pinion torque, N·m) */
    function hypoid(I) {
        var o = { method: I.method }, z1 = I.z1, z2 = I.z2, u = z2 / z1, S = I.sig * R, dS = S - PI / 2, a = I.method ? I.a : 0, rc0 = fin(I.rc0) && I.rc0 > 0 ? I.rc0 : Infinity, z0 = I.z0 || 0;
        var J = Object.assign({}, I, { rc0: rc0, a: a });
        o.u = u; o.a = a; o.rc0 = rc0; o.z0 = z0;
        var P = [method0, method1, method2, method3][I.method](J, S, u);
        if (!P || !fin(P.d1) || !fin(P.d2) || !fin(P.Rm1) || !fin(P.Rm2) || !fin(P.mmn) || !fin(P.zmp) || !(P.d1 > 0 && P.d2 > 0 && P.d1 < PI && P.d2 < PI && P.Rm1 > 0 && P.Rm2 > 0 && P.mmn > 0 && P.Re2 > I.b2)) { o.fail = 'cone'; return o; }
        o.P = P;
        var d1 = P.d1, d2 = P.d2, bm1 = P.bm1, bm2 = P.bm2, Rm1 = P.Rm1, Rm2 = P.Rm2, dm1 = P.dm1, dm2 = P.dm2, zm = P.zm, zmp = P.zmp, ap = P.ap, mmn = P.mmn, b2 = I.b2;
        var Re2 = P.Re2, Ri2 = Re2 - b2, de2 = 2 * Re2 * sin(d2), met2 = de2 / z2;
        o.d1 = d1; o.d2 = d2; o.bm1 = bm1; o.bm2 = bm2; o.Rm1 = Rm1; o.Rm2 = Rm2; o.dm1 = dm1; o.dm2 = dm2; o.zm = zm; o.zmp = zmp; o.ap = ap; o.mmn = mmn; o.met2 = met2;
        o.Re2 = Re2; o.Ri2 = Ri2; o.cbe2 = P.cbe2; o.eta = P.eta; o.dS = dS;
        o.mmt1 = mmn / cos(bm1); o.mmt2 = mmn / cos(bm2);
        /* pressure angles */
        o.alim = limAngle(d1, d2, zmp, Rm1, Rm2, bm1, bm2);
        o.anD = I.adD * R + I.falim * o.alim; o.anC = I.adC * R - I.falim * o.alim; o.aeD = o.anD - o.alim; o.aeC = o.anC + o.alim; o.an = (I.adD + I.adC) / 2 * R;
        /* the crossing point to the mean points and the pitch apexes along the axes */
        o.tzm2 = dm1 * sin(d2) / (2 * cos(d1)) - 0.5 * cos(zm) * tan(dS) * (dm2 + dm1 * cos(d2) / cos(d1));
        o.tzm1 = dm2 / 2 * cos(zm) * cos(dS) - o.tzm2 * sin(dS);
        o.tz1 = Rm1 * cos(d1) - o.tzm1; o.tz2 = Rm2 * cos(d2) - o.tzm2;
        /* depths at the mean point */
        o.hmw = 2 * mmn * I.khap; o.ham1 = mmn * (I.khap + I.xhm1); o.ham2 = mmn * (I.khap - I.xhm1); o.hfm1 = mmn * (I.khfp - I.xhm1); o.hfm2 = mmn * (I.khfp + I.xhm1);
        o.c = mmn * (I.khfp - I.khap); o.hm = o.ham1 + o.hfm1;
        o.cham = 0.5 * (1 - I.xhm1 / I.khap); o.kd = 2 * I.khap; o.kc = 0.5 * (I.khfp / I.khap - 1); o.kt = 2 * I.xsmn;
        /* depthwise taper: the sum of the dedendum angles and the wheel's addendum and dedendum angles */
        var Ss = atan(o.hfm1 / Rm2) + atan(o.hfm2 / Rm2), Sc = Math.abs(PI / 2 * met2 / (Re2 * tan(o.an) * cos(bm2)) * (1 - Rm2 * sin(bm2) / rc0)), St;
        o.sumS = Ss; o.sumC = Sc;
        if (I.taper === 2) { St = 0; o.ta2 = 0; } else if (I.taper === 1) { St = Ss; o.ta2 = atan(o.hfm1 / Rm2); } else { St = I.taper === 3 ? Sc : Math.min(Sc, 1.3 * Ss); o.ta2 = St * o.ham2 / o.hmw; }
        o.sumT = St; o.tf2 = St - o.ta2;
        /* face and root angles */
        o.da2 = d2 + o.ta2; o.df2 = d2 - o.tf2;
        o.fR = atan(a * tan(dS) * cos(o.df2) / (Rm2 * cos(o.tf2) - o.tz2 * cos(o.df2))); o.fo = atan(a * tan(dS) * cos(o.da2) / (Rm2 * cos(o.ta2) - o.tz2 * cos(o.da2)));
        o.zR = asin(a * cos(o.fR) * sin(o.df2) / (Rm2 * cos(o.tf2) - o.tz2 * cos(o.df2))) - o.fR; o.zo = asin(a * cos(o.fo) * sin(o.da2) / (Rm2 * cos(o.ta2) - o.tz2 * cos(o.da2))) - o.fo;
        o.da1 = asin(sin(dS) * sin(o.df2) + cos(dS) * cos(o.df2) * cos(o.zR)); o.df1 = asin(sin(dS) * sin(o.da2) + cos(dS) * cos(o.da2) * cos(o.zo));
        o.ta1 = o.da1 - d1; o.tf1 = d1 - o.df1;
        o.tzR2 = o.tz2 + (Rm2 * sin(o.tf2) - o.hfm2 * cos(o.tf2)) / sin(o.df2); o.tzF2 = o.tz2 - (Rm2 * sin(o.ta2) - o.ham2 * cos(o.ta2)) / sin(o.da2);
        o.tzR1 = (a * sin(o.zo) * cos(o.da2) - o.tzF2 * sin(o.da2) - o.c) / sin(o.df1); o.tzF1 = (a * sin(o.zR) * cos(o.df2) - o.tzR2 * sin(o.df2) - o.c) / sin(o.da1);
        /* face widths */
        o.b2 = b2; o.be2 = Re2 - Rm2; o.bi2 = Rm2 - Ri2;
        o.bp1 = sqrt(Re2 * Re2 - ap * ap) - sqrt(Ri2 * Ri2 - ap * ap); o.b1A = sqrt(Rm2 * Rm2 - ap * ap) - sqrt(Ri2 * Ri2 - ap * ap);
        if (I.method === 0) { o.be1 = o.be2; o.bi1 = o.bi2; }
        else if (I.method === 1) {
            var lp = atan(sin(zmp) * cos(d2) / (u * cos(d1) + cos(d2) * cos(zmp))), br = b2 * cos(lp) / cos(zmp - lp), dbx = o.hmw * sin(o.zR) * (1 - 1 / u);
            var gxe = P.cbe2 * br / cos(o.ta1) * cos(o.da1) + dbx - (o.hfm2 - o.c) * sin(d1), gxi = (1 - P.cbe2) * br / cos(o.ta1) * cos(o.da1) + dbx + (o.hfm2 - o.c) * sin(d1);
            o.be1 = (gxe + o.ham1 * sin(d1)) / cos(o.da1) * cos(o.ta1); o.bi1 = (gxi - o.ham1 * sin(d1)) / (cos(d1) - tan(o.ta1) * sin(d1));
        } else if (I.method === 2) { var bb = b2 * (1 + Math.pow(tan(zmp), 2)); o.be1 = 0.5 * bb; o.bi1 = bb - o.be1; }
        else { var b1 = Math.floor(o.bp1 + 3 * mmn * tan(Math.abs(zmp)) + 1); o.bx = (b1 - o.bp1) / 2; o.bi1 = o.b1A + o.bx; o.be1 = b1 - o.bi1; }
        o.b1 = o.be1 + o.bi1;
        o.Re1 = Rm1 + o.be1; o.Ri1 = Rm1 - o.bi1;
        o.de1 = 2 * o.Re1 * sin(d1); o.di1 = 2 * o.Ri1 * sin(d1); o.de2 = de2; o.di2 = 2 * Ri2 * sin(d2);
        /* spiral angles at the ends; the pinion's at the wheel cone distances of its ends, turned by the offset angle there */
        o.Re21 = sqrt(Rm2 * Rm2 + o.be1 * o.be1 + 2 * Rm2 * o.be1 * cos(zmp)); o.Ri21 = sqrt(Rm2 * Rm2 + o.bi1 * o.bi1 - 2 * Rm2 * o.bi1 * cos(zmp));
        function sp(Rx) { return spiral(Rx, Rm2, bm2, rc0, z0, z2, d2, mmn); }
        o.be2a = sp(Re2); o.bi2a = sp(Ri2); o.be21 = sp(o.Re21); o.bi21 = sp(o.Ri21);
        o.zep = asin(ap / o.Re21); o.zip = asin(ap / o.Ri21); o.be1a = o.be21 + o.zep; o.bi1a = o.bi21 + o.zip;
        if (fin(rc0)) { o.nu = asin(z0 * mmn / (2 * rc0)); o.rp0 = sqrt(rc0 * rc0 + Rm2 * Rm2 - 2 * rc0 * Rm2 * sin(bm2 - o.nu)); o.rb0 = o.rp0 / (1 + z0 / z2 * sin(d2)); }
        /* depths at the ends */
        o.hae1 = o.ham1 + o.be1 * tan(o.ta1); o.hae2 = o.ham2 + o.be2 * tan(o.ta2); o.hfe1 = o.hfm1 + o.be1 * tan(o.tf1); o.hfe2 = o.hfm2 + o.be2 * tan(o.tf2);
        o.hai1 = o.ham1 - o.bi1 * tan(o.ta1); o.hai2 = o.ham2 - o.bi2 * tan(o.ta2); o.hfi1 = o.hfm1 - o.bi1 * tan(o.tf1); o.hfi2 = o.hfm2 - o.bi2 * tan(o.tf2);
        o.he1 = o.hae1 + o.hfe1; o.he2 = o.hae2 + o.hfe2; o.hi1 = o.hai1 + o.hfi1; o.hi2 = o.hai2 + o.hfi2;
        /* tooth thickness at the mean point, with the backlash taken off both members */
        o.jet2 = fin(I.jet2) ? I.jet2 : (I.jen || 0) / (cos(o.an) * cos(o.be2a)); o.jen = o.jet2 * cos(o.an) * cos(o.be2a);
        var dj = o.jet2 * Rm2 * cos(bm2) / (4 * mmn * Re2);
        o.xsm1 = I.xsmn - dj; o.xsm2 = -I.xsmn - dj;
        o.smn1 = 0.5 * mmn * PI + 2 * mmn * (o.xsm1 + I.xhm1 * tan(o.an)); o.smn2 = 0.5 * mmn * PI + 2 * mmn * (o.xsm2 - I.xhm1 * tan(o.an));
        o.smt1 = o.smn1 / cos(bm1); o.smt2 = o.smn2 / cos(bm2);
        o.dmn1 = dm1 / ((1 - Math.pow(sin(bm1) * cos(o.an), 2)) * cos(d1)); o.dmn2 = dm2 / ((1 - Math.pow(sin(bm2) * cos(o.an), 2)) * cos(d2));
        o.smnc1 = o.dmn1 * sin(o.smn1 / o.dmn1); o.smnc2 = o.dmn2 * sin(o.smn2 / o.dmn2);
        o.hamc1 = o.ham1 + 0.5 * o.dmn1 * cos(d1) * (1 - cos(o.smn1 / o.dmn1)); o.hamc2 = o.ham2 + 0.5 * o.dmn2 * cos(d2) * (1 - cos(o.smn2 / o.dmn2));
        /* blank sizes */
        o.dae1 = o.de1 + 2 * o.hae1 * cos(d1); o.dae2 = de2 + 2 * o.hae2 * cos(d2); o.dfe1 = o.de1 - 2 * o.hfe1 * cos(d1); o.dfe2 = de2 - 2 * o.hfe2 * cos(d2);
        o.dai1 = o.di1 + 2 * o.hai1 * cos(d1); o.dai2 = o.di2 + 2 * o.hai2 * cos(d2); o.dfi1 = o.di1 - 2 * o.hfi1 * cos(d1); o.dfi2 = o.di2 - 2 * o.hfi2 * cos(d2);
        o.txo1 = o.tzm1 + o.be1 * cos(d1) - o.hae1 * sin(d1); o.txo2 = o.tzm2 + o.be2 * cos(d2) - o.hae2 * sin(d2);
        o.txi1 = o.tzm1 - o.bi1 * cos(d1) - o.hai1 * sin(d1); o.txi2 = o.tzm2 - o.bi2 * cos(d2) - o.hai2 * sin(d2);
        o.ht1 = (o.tzF1 + o.txo1) / cos(o.da1) * sin(o.ta1 + o.tf1) - (o.tzR1 - o.tzF1) * sin(o.df1);
        /* forces at the mean point, without losses: the drive side loads the pinion's concave and the wheel's convex flanks */
        if (fin(I.T1)) {
            var T2 = I.T1 * u, Ft1 = 2000 * I.T1 / dm1, Ft2 = 2000 * T2 / dm2;
            o.T2 = T2; o.Ft1 = Ft1; o.Ft2 = Ft2;
            o.FaD1 = (tan(o.anD) * sin(d1) / cos(bm1) + tan(bm1) * cos(d1)) * Ft1; o.FaD2 = (tan(o.anD) * sin(d2) / cos(bm2) - tan(bm2) * cos(d2)) * Ft2;
            o.FaC1 = (tan(o.anC) * sin(d1) / cos(bm1) - tan(bm1) * cos(d1)) * Ft1; o.FaC2 = (tan(o.anC) * sin(d2) / cos(bm2) + tan(bm2) * cos(d2)) * Ft2;
            o.FrD1 = (tan(o.anD) * cos(d1) / cos(bm1) - tan(bm1) * sin(d1)) * Ft1; o.FrD2 = (tan(o.anD) * cos(d2) / cos(bm2) + tan(bm2) * sin(d2)) * Ft2;
            o.FrC1 = (tan(o.anC) * cos(d1) / cos(bm1) + tan(bm1) * sin(d1)) * Ft1; o.FrC2 = (tan(o.anC) * cos(d2) / cos(bm2) - tan(bm2) * sin(d2)) * Ft2;
            o.FnD = Ft1 / (cos(o.anD) * cos(bm1)); o.FnC = Ft1 / (cos(o.anC) * cos(bm1));
        }
        return o;
    }
    window.HYPOID = { hypoid: hypoid, xhmSuggest: xhmSuggest, xsmnSuggest: xsmnSuggest, R: R };
})();
