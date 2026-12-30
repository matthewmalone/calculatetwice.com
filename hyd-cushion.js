/* hyd-cushion.js – a hydraulic cylinder that stops its load at the end of the stroke: the energy, the pressure of the oil trapped by the cushion, the opening
   that lets it out for an even deceleration, and the speed left when the opening is fixed. SI units: m, Pa, N, kg, s. */
(function () {
    'use strict';
    var PI = Math.PI, G = 9.80665;
    function circle(d) { return PI * d * d / 4; }
    /* o: end (e extending, r retracting), D, d, ds (sleeve on the rod or spear at the cap end), L (cushion length), m, v (speed where the cushion starts), p (driving pressure), ang (angle of the motion above the level, rad),
       Ff (friction and other forces against the motion), pa (allowable pressure), amax (allowable deceleration at its peak, or null), kp (peak over mean pressure), rho, Cd */
    function calc(o) {
        var ext = o.end === 'e', r = {};
        if (!(o.D > o.d)) { return { err: 'The rod is as thick as the bore. Enter a rod smaller than the bore.' }; }
        if (!(o.ds < o.D)) { return { err: 'The cushion sleeve is as large as the bore, so it traps no oil. Enter a smaller sleeve.' }; }
        if (ext && !(o.ds > o.d)) { return { err: 'The cushion sleeve sits on the rod, so it must be larger than the rod.' }; }
        r.Ad = ext ? circle(o.D) : circle(o.D) - circle(o.d); r.Ac = circle(o.D) - circle(o.ds);
        r.Fd = o.p * r.Ad; r.Fg = o.m * G * Math.sin(o.ang); r.F = r.Fd - r.Fg - o.Ff; r.Ek = o.m * o.v * o.v / 2; r.W = r.F * o.L; r.E = r.Ek + r.W;
        r.pm = r.E / (r.Ac * o.L); r.pp = r.pm * o.kp; r.short = r.E <= 0; if (r.short) { r.pm = r.pp = 0; }
        /* a is the mean over the cushion. The peak pressure holds the load back with more force than the mean, and all of that surplus slows the load */
        r.a = o.v * o.v / (2 * o.L); r.ap = (r.pp * r.Ac - r.F) / o.m; r.t = 2 * o.L / o.v; r.V = r.Ac * o.L;
        /* what the allowable pressure leaves for the kinetic energy */
        r.left = o.pa * r.Ac / o.kp - r.F; r.ok = r.pp <= o.pa * (1 + 1e-9);
        r.aok = !(o.amax > 0) || r.ap <= o.amax * (1 + 1e-9); r.good = r.ok && r.aok;
        /* what the allowable deceleration leaves for the kinetic energy: at the peak it is kp v² ÷ (2 L) + (kp − 1) F ÷ m */
        r.amin = Math.max(0, (o.kp - 1) * r.F / o.m); r.aleft = o.amax > 0 ? o.amax - (o.kp - 1) * r.F / o.m : Infinity; r.none = !(r.left > 0) ? 'p' : !(r.aleft > 0) ? 'a' : '';
        r.Lmin = r.none ? null : Math.max(r.Ek / r.left, o.kp * o.v * o.v / 2 / r.aleft); r.vmax = r.none ? 0 : Math.sqrt(2 * o.L * Math.min(r.left / o.m, r.aleft / o.kp));
        /* the masses that this cushion stops within the allowable values, and those that reach the end. The mean force of the oil is Fd − Ff + m k ÷ L. The factor k is above
           zero when a larger mass brings more energy, and below zero when its weight against the motion takes out more than its speed brings in */
        var k = o.v * o.v / 2 - G * Math.sin(o.ang) * o.L, net = r.Fd - o.Ff, room = o.pa * r.Ac / o.kp - net, lo = [], hi = [];
        if (Math.abs(k) < 1e-12) { if (room < 0) { hi.push([0, 'p']); } if (net <= 0) { hi.push([0, 'e']); } }
        else { (k > 0 ? hi : lo).push([Math.max(0, room * o.L / k), 'p']); (k > 0 ? lo : hi).push([Math.max(0, -net * o.L / k), 'e']); }
        if (o.amax > 0) { var c = o.amax - o.kp * o.v * o.v / (2 * o.L) + (o.kp - 1) * G * Math.sin(o.ang), u = (o.kp - 1) * net; if (c > 0) { lo.push([Math.max(0, u / c), 'a']); } else if (u >= 0) { hi.push([0, 'a']); } else { hi.push([u / c, 'a']); } }
        var top = function (a, s) { return a.sort(function (p, q) { return s * (p[0] - q[0]); })[0] || null; }; r.mlo = top(lo, -1); r.mhi = top(hi, 1); if (r.mlo && !(r.mlo[0] > 0)) { r.mlo = null; }
        /* the opening at the start of an even deceleration, by the flow through an orifice */
        function opening(v, p) { return p > 0 ? r.Ac * v * Math.sqrt(o.rho / (2 * p)) / o.Cd : null; }
        r.A0 = opening(o.v, r.pm); r.gap = r.A0 === null ? null : r.A0 / (PI * o.ds); r.dq = r.A0 === null ? null : Math.sqrt(4 * r.A0 / PI);
        r.along = function (u) { var v = o.v * Math.sqrt(Math.max(0, 1 - u)), A = opening(v, r.pm); return { x: u * o.L, v: v, A: A, gap: A === null ? null : A / (PI * o.ds) }; };
        /* a fixed opening, set so that the pressure at the start is the allowable one: the oil resists with C v² */
        r.C = o.pa * r.Ac / (o.v * o.v); r.Af = opening(o.v, o.pa); r.vt2 = r.F / r.C;
        r.fixed = function (x) { return Math.sqrt(Math.max(0, r.vt2 + (o.v * o.v - r.vt2) * Math.exp(-2 * r.C * x / o.m))); };
        r.ve = r.fixed(o.L); r.Ee = o.m * r.ve * r.ve / 2;
        return r;
    }
    window.HYDCUSH = { G: G, calc: calc };
})();
