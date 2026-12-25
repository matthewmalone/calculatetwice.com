/* linear-guide.js – loads and rating life of the carriages of linear guides: a rigid table on one or more rails, with forces and masses at any
   point, the mass forces of starting and stopping, the equivalent loads and the life by ISO 14728-1 and ISO 14728-2.
   Lengths in mm, forces in N, moments in N·m. x along the rails, y across them, z away from the rails, from the centre of the carriages.
   No page code here, so it can be tested alone. */
(function () {
    'use strict';
    var G = 9.80665;
    function sum(a, f) { return a.reduce(function (p, q) { return p + f(q); }, 0); }
    /* the way gravity acts for each mounting, as a direction in x, y and z. a: the angle of the inclined mountings, degrees */
    function gravity(mount, a) {
        var c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180);
        return { flat: [0, 0, -1], over: [0, 0, 1], wall: [0, -1, 0], up: [-1, 0, 0], ramp: [-s, 0, -c], tilt: [0, -s, -c] }[mount];
    }
    /* where the carriages are: xs along each rail, ys the rails */
    function places(xs, ys) { var out = []; ys.forEach(function (y, j) { xs.forEach(function (x, i) { out.push({ x: x, y: y, i: i, j: j }); }); }); return out; }
    /* the share of each carriage in the forces [Fx, Fy, Fz, x, y, z], with the drive at (yd, zd) taking what acts along the rails.
       P radial, away from the rail positive as a lift, so a load pressing on the rail is negative Fz: here P > 0 presses. Q sideways. Mr, Mp, My moments
       that the carriages carry themselves, when the layout has no lever arm for them */
    function share(pl, forces, yd, zd) {
        var n = pl.length, xm = sum(pl, function (p) { return p.x; }) / n, ym = sum(pl, function (p) { return p.y; }) / n, X2 = sum(pl, function (p) { return Math.pow(p.x - xm, 2); }), Y2 = sum(pl, function (p) { return Math.pow(p.y - ym, 2); });
        var F = [0, 0, 0], M = [0, 0, 0];
        forces.forEach(function (q) {
            var x = q[3] - xm, y = q[4] - ym, z = q[5];
            F[0] += q[0]; F[1] += q[1]; F[2] += q[2];
            M[0] += y * q[2] - z * q[1]; M[1] += z * q[0] - x * q[2]; M[2] += x * q[1] - y * q[0];
        });
        /* the drive holds the table along the rails */
        M[1] += zd * -F[0]; M[2] -= (yd - ym) * -F[0];
        var t = 1e-9;
        return pl.map(function (p) {
            var x = p.x - xm, y = p.y - ym;
            return {
                P: -(F[2] / n + (Y2 > t ? M[0] * y / Y2 : 0) - (X2 > t ? M[1] * x / X2 : 0)),
                Q: F[1] / n + (X2 > t ? M[2] * x / X2 : 0),
                Mr: Y2 > t ? 0 : M[0] / n / 1000, Mp: X2 > t ? 0 : M[1] / n / 1000, My: X2 > t ? 0 : M[2] / n / 1000
            };
        });
    }
    /* the equivalent load of one carriage. K: { X lift factor, Y side factor, r, p, y the load that equals a moment of 1 N·m } */
    function equivalent(q, K) { return (q.P < 0 ? K.X * -q.P : q.P) + K.Y * Math.abs(q.Q) + K.r * Math.abs(q.Mr) + K.p * Math.abs(q.Mp) + K.y * Math.abs(q.My); }
    /* the parts of a double stroke: [name, length, acceleration, direction]. ls stroke mm, v m/s, a and b start and stop m/s² (0 for none) */
    function phases(ls, v, a, b) {
        var s1 = a > 0 ? v * v / (2 * a) * 1000 : 0, s3 = b > 0 ? v * v / (2 * b) * 1000 : 0, vp = v, out = [];
        if (s1 + s3 > ls) { var f = ls / (s1 + s3); s1 *= f; s3 *= f; vp = v * Math.sqrt(f); }        /* the stroke is too short for the speed */
        [1, -1].forEach(function (d) {
            var n = d > 0 ? 'Forward' : 'Return';
            if (s1 > 0) { out.push([n + ', starting', s1, d * a, d]); }
            if (ls - s1 - s3 > 1e-9 * ls) { out.push([n + ', constant speed', ls - s1 - s3, 0, d]); }
            if (s3 > 0) { out.push([n + ', stopping', s3, -d * b, d]); }
        });
        /* the shortest time for a double stroke, without a stop at the ends */
        out.time = 2 * ((s1 > 0 ? 2 * s1 : 0) + (s3 > 0 ? 2 * s3 : 0) + Math.max(0, ls - s1 - s3)) / 1000 / vp;
        out.v = vp; return out;
    }
    /* the whole run. o: xs, ys, yd, zd, mount, ang, masses [m, x, y, z], forces [Fx, Fy, Fz, x, y, z], both (the forces act on the return as well),
       ls, v, a, b, K, ball, C (for 100 km), C0, fw */
    function run(o) {
        var g = gravity(o.mount, o.ang), pl = places(o.xs, o.ys), ph = phases(o.ls, o.v, o.a, o.b), p = o.ball ? 3 : 10 / 3;
        ph = Object.assign(ph.slice(), { v: ph.v, time: ph.time });
        var cases = ph.map(function (q) {
            var f = o.masses.map(function (m) { return [m[0] * (G * g[0] - q[2]), m[0] * G * g[1], m[0] * G * g[2], m[1], m[2], m[3]]; });
            if (o.both || q[3] > 0) { f = f.concat(o.forces); }
            var s = share(pl, f, o.yd, o.zd);
            return { name: q[0], s: q[1], share: s, E: s.map(function (c) { return equivalent(c, o.K); }) };
        });
        var cars = pl.map(function (c, i) {
            var top = Math.max.apply(null, cases.map(function (k) { return k.E[i]; })), Pm = Math.pow(sum(cases, function (k) { return Math.pow(k.E[i], p) * k.s; }) / sum(cases, function (k) { return k.s; }), 1 / p);
            return { x: c.x, y: c.y, i: c.i, j: c.j, top: top, Pm: Pm, S0: top > 0 ? o.C0 / top : Infinity, L: Pm > 0 ? Math.pow(o.C / (o.fw * Pm), p) * 100 : Infinity,
                P: [Math.min.apply(null, cases.map(function (k) { return k.share[i].P; })), Math.max.apply(null, cases.map(function (k) { return k.share[i].P; }))], Q: Math.max.apply(null, cases.map(function (k) { return Math.abs(k.share[i].Q); })) };
        });
        var w = 0; cars.forEach(function (c, i) { if (c.L < cars[w].L || (c.L === cars[w].L && c.top > cars[w].top)) { w = i; } });
        return { cases: cases, cars: cars, worst: w, L: cars[w].L, S0: Math.min.apply(null, cars.map(function (c) { return c.S0; })), v: ph.v, time: ph.time, p: p };
    }
    /* a rating given for 50 km as the rating for 100 km. ISO 14728-1 rounds the factor 2^(1/p) to 1.26 for balls and 1.23 for rollers. The exact factor gives the same life on either basis */
    function k50(ball) { return Math.pow(2, ball ? 1 / 3 : 0.3); }
    function c100(C, km, ball) { return km === 50 ? C / k50(ball) : C; }
    window.GUIDE = { G: G, share: share, places: places, gravity: gravity, equivalent: equivalent, phases: phases, run: run, c100: c100, k50: k50 };
})();
