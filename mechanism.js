/* mechanism.js – plane mechanisms: the four bar linkage and the slider crank. Position, velocity, acceleration, transmission angle,
   toggle positions and the input torque that balances an outside load. Lengths in any one unit, angles in radians, anticlockwise positive.
   No page code here, so it can be tested alone. */
(function () {
    'use strict';
    var PI = Math.PI, T = 2 * PI, sin = Math.sin, cos = Math.cos;
    function wrap(a) { a = a % T; return a < 0 ? a + T : a; }                       /* 0 to 2π */
    function near(a) { a = wrap(a); return a > PI ? a - T : a; }                    /* −π to π */
    function ac(x) { return Math.acos(Math.max(-1, Math.min(1, x))); }

    /* ── Four bar linkage. m: a crank, b coupler, c rocker, (x2, y2) and (x4, y4) the fixed pivots, open (the coupler and rocker meet on the
       left of the line from the crank pin to the rocker pivot), p and be: the coupler point, from the crank pin at the angle be from the coupler ── */
    function link(m) {
        var d = Math.hypot(m.x4 - m.x2, m.y4 - m.y2), th1 = Math.atan2(m.y4 - m.y2, m.x4 - m.x2), L = [m.a, m.b, m.c, d], s = L.slice().sort(function (p, q) { return p - q; });
        var r = { d: d, th1: th1, fits: s[3] <= s[0] + s[1] + s[2] + 1e-12 * s[3], sum: s[0] + s[3], other: s[1] + s[2] };
        var e = r.sum - r.other, tol = 1e-9 * s[3], short = L.indexOf(s[0]);
        r.grashof = e < -tol ? 1 : e <= tol ? 0 : -1;
        r.type = r.grashof < 0 ? 'Triple rocker' : r.grashof === 0 ? 'Change point' : ['Crank rocker', 'Double rocker', 'Rocker crank', 'Double crank'][short];
        /* the turn of the input from the line of the pivots at which the coupler and the rocker come into one line */
        var lo = Math.abs(m.b - m.c) > Math.abs(m.a - d) + tol ? ac((m.a * m.a + d * d - (m.b - m.c) * (m.b - m.c)) / (2 * m.a * d)) : 0;
        var hi = m.b + m.c < m.a + d - tol ? ac((m.a * m.a + d * d - (m.b + m.c) * (m.b + m.c)) / (2 * m.a * d)) : PI;
        r.lo = lo; r.hi = hi; r.full = lo === 0 && hi === PI;
        return r;
    }
    /* the range of the input that holds the angle th: [from, to], or null when the links cannot meet there */
    function range(m, g, th) {
        var q = near(th - g.th1), w = Math.abs(q);
        if (!g.fits || w < g.lo - 1e-9 || w > g.hi + 1e-9) { return null; }
        if (g.full) { return [0, T]; }
        if (g.lo === 0) { return [g.th1 - g.hi, g.th1 + g.hi]; }
        if (g.hi === PI) { return [g.th1 + g.lo, g.th1 + T - g.lo]; }
        return q >= 0 ? [g.th1 + g.lo, g.th1 + g.hi] : [g.th1 - g.hi, g.th1 - g.lo];
    }
    /* whether the crank pin stands on the rocker pivot. The coupler and the rocker then turn about one point: with equal lengths they meet at every angle, otherwise at none */
    function same(m, th2) { return Math.hypot(m.x4 - m.x2 - m.a * cos(th2), m.y4 - m.y2 - m.a * sin(th2)) <= 1e-9 * (m.a + m.b + m.c); }
    /* everything at one input angle, w and al: speed and acceleration of the input */
    function four(m, th2, w, al) {
        var A = [m.x2 + m.a * cos(th2), m.y2 + m.a * sin(th2)], gx = m.x4 - A[0], gy = m.y4 - A[1], f = Math.hypot(gx, gy); if (same(m, th2)) { return null; }
        var cb = (m.b * m.b + f * f - m.c * m.c) / (2 * m.b * f);
        if (!(Math.abs(cb) <= 1 + 1e-9)) { return null; }
        var th3 = Math.atan2(gy, gx) + (m.open ? 1 : -1) * ac(cb), B = [A[0] + m.b * cos(th3), A[1] + m.b * sin(th3)], th4 = Math.atan2(B[1] - m.y4, B[0] - m.x4);
        var s34 = sin(th3 - th4), k3 = m.a * sin(th4 - th2) / (m.b * s34), k4 = m.a * sin(th2 - th3) / (m.c * sin(th4 - th3)), w3 = k3 * w, w4 = k4 * w;
        var a4 = m.c * sin(th4), b3 = m.b * sin(th3), D = m.c * cos(th4), E = m.b * cos(th3), den = a4 * E - b3 * D;
        var Cc = m.a * al * sin(th2) + m.a * w * w * cos(th2) + m.b * w3 * w3 * cos(th3) - m.c * w4 * w4 * cos(th4), F = m.a * al * cos(th2) - m.a * w * w * sin(th2) - m.b * w3 * w3 * sin(th3) + m.c * w4 * w4 * sin(th4);
        var mu = Math.abs(near(th3 - th4)); if (mu > PI / 2) { mu = PI - mu; }
        var al3 = (Cc * D - a4 * F) / den, al4 = (Cc * E - b3 * F) / den, tp = th3 + m.be;
        var o = { th2: th2, th3: th3, th4: th4, A: A, B: B, k3: k3, k4: k4, w3: w3, w4: w4, al3: al3, al4: al4, mu: mu };
        o.P = [A[0] + m.p * cos(tp), A[1] + m.p * sin(tp)];
        o.kP = [-m.a * sin(th2) - m.p * k3 * sin(tp), m.a * cos(th2) + m.p * k3 * cos(tp)];                       /* travel of the point for a turn of the input */
        o.vP = [o.kP[0] * w, o.kP[1] * w];
        o.aP = [-m.a * (al * sin(th2) + w * w * cos(th2)) - m.p * (al3 * sin(tp) + w3 * w3 * cos(tp)), m.a * (al * cos(th2) - w * w * sin(th2)) + m.p * (al3 * cos(tp) - w3 * w3 * sin(tp))];
        o.ma = k4 === 0 ? Infinity : 1 / Math.abs(k4);
        return o;
    }
    /* the input torque that balances T4 on the rocker and the force (Fx, Fy) at the coupler point: no work is lost */
    function torque(o, ld) { return -(ld.T4 * o.k4 + ld.Fx * o.kP[0] + ld.Fy * o.kP[1]); }
    /* the ends of the travel of the rocker, where the crank and the coupler are in line: [input angle, rocker angle, stretched or folded] */
    function dead(m, g) {
        var out = [];
        [[m.b + m.a, 1], [Math.abs(m.b - m.a), m.b >= m.a ? -1 : 1]].forEach(function (q, i) {
            var R = q[0], x = (R * R + g.d * g.d - m.c * m.c) / (2 * R * g.d);
            if (!(R > 0) || Math.abs(x) > 1 + 1e-12) { return; }
            [1, -1].forEach(function (s) {
                var be = g.th1 + s * ac(x), th2 = q[1] > 0 ? be : be + PI, o = four(m, th2, 1, 0);
                if (o && Math.abs(o.B[0] - m.x2 - R * cos(be)) + Math.abs(o.B[1] - m.y2 - R * sin(be)) < 1e-6 * (R + g.d)) { out.push([wrap(th2), o.th4, i ? 'Folded' : 'Stretched']); }
            });
        });
        return out;
    }
    /* the motion over the range of the input, n steps. The angles run on without jumps */
    function sweep(m, g, th, w, al, n) {
        var R = range(m, g, th), out = [], last = null, i;
        function on(a, b) { while (a - b > PI) { a -= T; } while (a - b < -PI) { a += T; } return a; }
        if (!R) { return out; }
        for (i = 0; i <= n; i++) {
            var e = g.full ? 0 : 1e-7 * (R[1] - R[0]), t = R[0] + e + (R[1] - R[0] - 2 * e) * i / n, o = four(m, t, w, al);
            if (!o) { continue; }
            if (last) { o.th4 = on(o.th4, last.th4); o.th3 = on(o.th3, last.th3); }
            last = o; out.push(o);
        }
        return out;
    }

    /* ── Slider crank. m: r crank, l rod, e offset of the slide line from the crank axis. The slide runs along x ── */
    function slider(m, th, w, al) {
        var sp = (m.r * sin(th) - m.e) / m.l;
        if (Math.abs(sp) > 1) { return null; }
        var ph = Math.asin(sp), c = cos(ph), k = m.r * cos(th) / (m.l * c), w3 = k * w, al3 = (m.r * cos(th) * al - m.r * sin(th) * w * w + m.l * sp * w3 * w3) / (m.l * c);
        var o = { th: th, ph: ph, w3: w3, al3: al3, x: m.r * cos(th) + m.l * c };
        o.k = -m.r * sin(th) - m.l * sp * k;                                       /* travel of the slider for a turn of the crank */
        o.v = o.k * w;
        o.a = -m.r * sin(th) * al - m.r * cos(th) * w * w - m.l * c * w3 * w3 - m.l * sp * al3;
        o.ma = o.k === 0 ? Infinity : m.r / Math.abs(o.k);
        return o;
    }
    /* the dead centres, the stroke and the ratio of the times of the two strokes */
    function strokes(m) {
        var E = m.l + m.r, I = m.l - m.r; if (!(I > Math.abs(m.e))) { return null; }
        var o = { x1: Math.sqrt(E * E - m.e * m.e), x0: Math.sqrt(I * I - m.e * m.e), t1: Math.asin(m.e / E), t0: PI + Math.asin(m.e / I) };
        o.s = o.x1 - o.x0; o.back = o.t0 - o.t1; o.q = Math.max(o.back, T - o.back) / Math.min(o.back, T - o.back);
        return o;
    }
    /* the mean of (ds/dθ)² over a turn, by Simpson's rule on steps that shrink towards 90° and 270° */
    function mean2(m) {
        function f(t) { var o = slider(m, t, 0, 0); return o ? o.k * o.k : 0; }
        function part(a, b) { var s = 0, n = 200, i, h, x0 = a, x1; for (i = 1; i <= n; i++) { x1 = a + (b - a) * Math.pow(i / n, 6); h = x1 - x0; s += h / 6 * (f(x0) + 4 * f((x0 + x1) / 2) + f(x1)); x0 = x1; } return s; }
        var q = PI / 2; return (part(q, 0) * -1 + part(q, 2 * q) - part(3 * q, 2 * q) + part(3 * q, 4 * q)) / T;
    }
    /* F on the slider, away from the crank, and the mass that moves with it */
    function crankTorque(o, F, mass) { var N = F - mass * o.a; return { S: N / cos(o.ph), side: N * Math.tan(o.ph), T: -N * o.k, N: N }; }

    window.MECH = { wrap: wrap, near: near, link: link, range: range, same: same, four: four, torque: torque, dead: dead, sweep: sweep, slider: slider, strokes: strokes, mean2: mean2, crankTorque: crankTorque };
})();
