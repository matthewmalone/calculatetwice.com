/* lifting.js – lifting: a plate lug with its pin after ASME BTH-1, the pull in the slings of a load from the points, the centre of gravity and the hook, and the length of the slings.
   mm, N, MPa. */
(function () {
    'use strict';
    var PI = Math.PI, E1 = 1 + 1e-9;
    function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
    function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
    function len(a) { return Math.sqrt(dot(a, a)); }
    function mul(a, k) { return [a[0] * k, a[1] * k, a[2] * k]; }
    function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
    function unit(a) { return mul(a, 1 / len(a)); }
    function solve3(A, b) { var d = dot(A[0], cross(A[1], A[2])); if (Math.abs(d) < 1e-9) { return null; } return [dot(b, cross(A[1], A[2])) / d, dot(b, cross(A[2], A[0])) / d, dot(b, cross(A[0], A[1])) / d]; }      /* A: three columns */

    /* ── How a load hangs from one or two points ── It turns freely about the point, or about the line of the two points, until its centre of gravity is as low as it can get.
       off: distance of the centre of gravity beside the point or the line, down: how far it lies below, ang: the angle the load turns from the level position, axis: the line of two points,
       up: the direction in the load that ends upright. free: the centre of gravity lies at the point or on the line, so that no position is preferred ── */
    function hang(p, c) {
        var z = [0, 0, 1], e = p.length > 1 ? unit(sub(p[1], p[0])) : null, g = sub(c, p[0]), r = { axis: e }, w = z; if (e) { g = sub(g, mul(e, dot(g, e))); w = sub(z, mul(e, dot(z, e))); if (len(w) < 1e-6) { return null; } w = unit(w); }
        r.rho = len(g); r.down = -dot(g, w); r.off = len(sub(g, mul(w, dot(g, w)))); r.free = r.rho < 0.5; r.up = r.free ? w : mul(g, -1 / r.rho); r.ang = r.free ? 0 : Math.atan2(r.off, r.down); return r;
    }

    /* ── Sling loads ── p: points [x, y, z], c: centre of gravity, h: hook, W: weight. The load hangs with its centre of gravity below the hook, so the weight acts along the line from the hook
       to the centre of gravity. All slings meet in the hook, so three equations of force are all there is. up: the upright direction in the load as it hangs, hook: the hook in the axes of the load ── */
    function slings(p, c, h, W, fl) {
        var n = p.length, r = { n: n }, g = sub(h, c), F, u, i, j, k, q; if (n > 2 && h[2] <= c[2] + 1e-6) { return { err: 'The hook must be above the centre of gravity.' }; }
        r.hook = h; r.L = p.map(function (x) { return len(sub(h, x)); }); if (n > 1 && r.L.some(function (x) { return x < 1; })) { return { err: 'A lifting point lies at the hook.' }; }
        if (n === 1) {
            /* one sling hangs upright from the hook, whatever the position that was entered. Its length is the height of the hook above the point */
            q = hang(p, c); r.hang = q; r.up = q.up; r.L = [h[2] - p[0][2]]; r.hook = [0, 1, 2].map(function (a) { return p[0][a] + q.up[a] * r.L[0]; }); r.turn = q.ang; r.T = [W]; r.hor = [0]; r.ver = [W]; r.ang = [PI / 2]; r.kind = 'one'; r.slack = [false]; r.neg = false; r.tilt = q.ang; r.wide = 0; return r;
        }
        if (n === 2) {
            /* two slings: the hook, the centre of gravity and the line of the two points end in one upright plane. The hook keeps its distance from the points */
            q = hang(p, c); if (!q) { return { err: 'The two lifting points lie above each other.' }; } var e = q.axis, hv = sub(h, p[0]), sh = dot(hv, e), hn = len(sub(hv, mul(e, sh))); if (hn < 1) { return { err: 'Both slings run along one line.' }; }
            r.hang = q; r.turn = q.ang; r.hook = [0, 1, 2].map(function (a) { return p[0][a] + e[a] * sh + q.up[a] * hn; }); g = sub(r.hook, c); if (len(g) < 1) { return { err: 'The hook lies at the centre of gravity.' }; }
        }
        r.up = unit(g); u = p.map(function (x) { return unit(sub(r.hook, x)); }); r.u = u; r.tilt = Math.atan2(Math.hypot(r.up[0], r.up[1]), r.up[2]); F = mul(r.up, W); r.ang = u.map(function (x) { return Math.asin(Math.max(-1, Math.min(1, dot(x, r.up)))); }); if (r.ang.some(function (a) { return a <= 0.0175; })) { return { err: 'The hook is not high enough above every lifting point.' }; }
        var fx = fl || r.L;
        if (n === 2) { var a = dot(u[0], u[1]), b0 = dot(F, u[0]), b1 = dot(F, u[1]), s1 = 1 - a * a; if (s1 < 1e-12) { return { err: 'Both slings run along one line.' }; } r.T = [(b0 - a * b1) / s1, (b1 - a * b0) / s1]; r.kind = 'two'; }
        else if (n === 3) { r.T = solve3(u, F); if (!r.T) { return { err: 'The three slings lie in one plane, so they cannot hold the load against tipping.' }; } r.kind = 'three'; }
        else {
            r.kind = 'many'; r.T = share(u, F, fx); if (r.T === null) { return { err: 'The slings lie in one plane, so they cannot hold the load against tipping.' }; } if (!r.T) { return { err: 'The centre of gravity does not lie between the slings, so the load tips over.', badge: 'Load tips over' }; }
            /* every set of three slings that can carry the load alone, with the others slack. This covers two slings as well, when the weight lies between them */
            var worst = u.map(function () { return 0; }), sets = []; for (i = 0; i < n; i++) { for (j = i + 1; j < n; j++) { for (k = j + 1; k < n; k++) { var s = solve3([u[i], u[j], u[k]], F); if (s && s.every(function (x) { return x > -1e-6 * W; })) { sets.push([[i, j, k], s]); [i, j, k].forEach(function (z, y) { worst[z] = Math.max(worst[z], s[y]); }); } } } }
            r.sets = sets; r.worst = worst;
        }
        r.slack = r.T.map(function (t) { return t < 1e-6 * W; }); r.neg = r.T.some(function (t) { return t < -1e-6 * W; });
        r.wide = 0; for (i = 0; i < n; i++) { for (j = i + 1; j < n; j++) { if (r.kind === 'many' || (!r.slack[i] && !r.slack[j])) { var ag = Math.acos(Math.max(-1, Math.min(1, dot(u[i], u[j])))); if (ag > r.wide) { r.wide = ag; r.pair = [i, j]; } } } }          /* the largest angle between two slings that pull */
        r.ver = r.T.map(function (t, i) { return t * Math.sin(r.ang[i]); }); r.hor = r.T.map(function (t, i) { return t * Math.cos(r.ang[i]); }); return r;
    }
    /* elastic slings on a stiff load: the share follows the stiffness 1 ÷ f of each sling, and a sling never pushes. The load moves by d. The right set of taut slings is the one in which every taut sling
       pulls and every slack one gets shorter, u · d ≤ 0. Every set is tried, as taking slings out one after the other can leave out one that has to come back. null: slings in one plane, false: no set holds the load */
    function share(u, F, f) {
        var n = u.length, m, i, a, b, any = false, W = len(F), order = []; for (m = 1; m < 1 << n; m++) { var c = 0; for (i = 0; i < n; i++) { c += m >> i & 1; } if (c > 2) { order.push([c, m]); } } order.sort(function (x, y) { return y[0] - x[0]; });
        for (var o = 0; o < order.length; o++) {
            m = order[o][1]; var K = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; for (i = 0; i < n; i++) { if (m >> i & 1) { for (a = 0; a < 3; a++) { for (b = 0; b < 3; b++) { K[a][b] += u[i][a] * u[i][b] / f[i]; } } } }
            var s = Math.max(K[0][0], K[1][1], K[2][2]); K = K.map(function (r) { return r.map(function (x) { return x / s; }); }); var d = solve3(K, F); if (!d) { continue; } any = true;
            var T = u.map(function (q, i) { return dot(q, d) / f[i] / s; }); if (T.every(function (t, i) { return m >> i & 1 ? t >= -1e-9 * W : t <= 1e-9 * W; })) { return T.map(function (t, i) { return m >> i & 1 ? Math.max(0, t) : 0; }); }
        }
        return any ? false : null;
    }
    /* the share of the weight on each lifting point as if the slings were upright: only for a check of the arrangement. inside: the centre of gravity lies between the points in plan */
    function hull(p, c) {
        var a = p.map(function (q) { return [q[0], q[1]]; }).sort(function (x, y) { return x[0] - y[0] || x[1] - y[1]; }), s = [], b, i, z = function (o, x, y) { return (x[0] - o[0]) * (y[1] - o[1]) - (x[1] - o[1]) * (y[0] - o[0]); };
        a.forEach(function (q) { while (s.length > 1 && z(s[s.length - 2], s[s.length - 1], q) <= 0) { s.pop(); } s.push(q); }); b = s.length + 1; for (i = a.length - 2; i >= 0; i--) { while (s.length >= b && z(s[s.length - 2], s[s.length - 1], a[i]) <= 0) { s.pop(); } s.push(a[i]); } s.pop();
        var d = Infinity; s.forEach(function (q, i) { var n = s[(i + 1) % s.length], L = Math.hypot(n[0] - q[0], n[1] - q[1]); if (L > 1e-9) { d = Math.min(d, z(q, n, c) / L); } });
        /* points at one place or on one line in plan have no area between them, so nothing lies inside */
        var A = 0; s.forEach(function (q, i) { var n = s[(i + 1) % s.length]; A += q[0] * n[1] - n[0] * q[1]; }); return { s: s, in: s.length > 2 && A > 2 ? d : -Infinity, flat: !(s.length > 2 && A > 2) };
    }

    /* ── Sling lengths ── the hook above the centre of gravity at the height that keeps every sling at the angle a (radians from the horizontal) or more, or at a given height H above the
       highest lifting point. box: { x0, x1, y0, y1, z0, z1 } of the load, hw: length of the fittings in each leg, step: the lengths that can be bought ── */
    function lengths(o) {
        var r = {}, top = Math.max.apply(null, o.p.map(function (q) { return q[2]; })), z; r.d = o.p.map(function (q) { return Math.hypot(q[0] - o.c[0], q[1] - o.c[1]); });
        z = o.by === 'H' ? top + o.H : Math.max.apply(null, o.p.map(function (q, i) { return q[2] + r.d[i] * Math.tan(o.a); }));
        if (o.by === 'L') { /* the longest sling that is at hand sets the height. With standard lengths it is the longest multiple of the step up to this limit */ r.Lm = o.step > 0 ? Math.floor((o.Lmax + 1e-6) / o.step) * o.step : o.Lmax; if (!(r.Lm > 0)) { return { err: 'No multiple of the step is as short as the longest sling.' }; } z = Math.min.apply(null, o.p.map(function (q, i) { var l = r.Lm + o.hw, s = l * l - r.d[i] * r.d[i]; return s > 0 ? q[2] + Math.sqrt(s) : -Infinity; })); if (!(z > top)) { return { err: 'Slings of this length do not reach from the lifting points to a hook above the load.' }; } }
        if (!(z > top + 1e-6)) { return { err: 'The hook would lie at the level of the lifting points. Enter a larger angle or height.' }; }
        r.h = [o.c[0], o.c[1], z]; r.legs = o.p.map(function (q, i) {
            var dz = z - q[2], L = Math.hypot(dz, r.d[i]), l = { L: L, sling: L - o.hw, ang: Math.atan2(dz, r.d[i]), d: r.d[i], dz: dz }; l.buy = o.step > 0 ? Math.ceil((l.sling - 1e-6) / o.step) * o.step : l.sling; l.cut = l.buy - l.sling; l.full = q[2] + Math.sqrt(Math.max(0, Math.pow(l.buy + o.hw, 2) - r.d[i] * r.d[i]));          /* cut: how much a rounded sling has to be shortened, full: the hook when it is not */
            /* where the sling passes the level of the top of the load: clearance outside its edges, negative when the sling meets the load */
            if (o.box) { var b = o.box; if (q[2] >= b.z1 - 1e-6) { l.clear = null; } else { var t = (b.z1 - q[2]) / dz; if (t >= 1) { l.clear = null; } else { var x = q[0] + (o.c[0] - q[0]) * t, y = q[1] + (o.c[1] - q[1]) * t, dx = Math.max(b.x0 - x, x - b.x1), dy = Math.max(b.y0 - y, y - b.y1); l.clear = Math.max(dx, dy); } } } return l;
        });
        r.full = Math.max.apply(null, r.legs.map(function (l) { return l.full; })); r.top = top; r.H = z - top; r.head = z - (o.box ? o.box.z1 : top); r.lift = z - (o.box ? o.box.z0 : Math.min.apply(null, o.p.map(function (q) { return q[2]; }))); r.min = Math.min.apply(null, r.legs.map(function (l) { return l.ang; })); return r;
    }

    /* ── Lifting lug ── o: F, th (angle of the pull from the axis of the lug, in its plane), be (sideways angle), shape 'round' | 'square', R (radius at the hole), w (width at the hole), e (hole centre to the top),
       t, Dh, Dp, h (base to hole centre), Lb (width at the base), Fy, Fu, cheeks: tc, Rc, Cweld, Fyc and Fuc (their strengths at their own thickness); Nd, turn (pin rotates under load), pin: own { Fy, g (gap), tj (jaw) } or null, base: 'full' | 'fillet', wb, Exx ── */
    function lug(o) {
        var r = { m: [] }, a = o.shape === 'round' ? o.R - o.Dh / 2 : o.e - o.Dh / 2, be = o.shape === 'round' ? o.R - o.Dh / 2 : (o.w - o.Dh) / 2, k = 1.2 * o.Nd, two = o.tc > 0 ? 2 * o.tc : 0; if (o.shape === 'square' && Math.abs(o.th) > 0.05) { a = be = Math.min(a, be); }          /* an angled pull points to a corner or a side: the smaller edge distance holds for every direction */
        if (a <= 0 || be <= 0) { return { err: 'The hole leaves no material at the edge of the lug.' }; }
        if (o.Dh / 2 + (o.base === 'fillet' ? o.wb : 0) >= o.h - 1e-9) { return { err: 'low' }; }                       /* the hole, and the pin in it, stay clear of the base and of its fillet weld */
        r.a = a; r.be = be; r.Cr = o.Dp / o.Dh > 0.9 ? 1 : 1 - 0.275 * Math.sqrt(Math.max(0, 1 - Math.pow(o.Dp / o.Dh, 2))); r.phi = 55 * o.Dp / o.Dh * PI / 180;
        var Fyc = o.Fyc || o.Fy, Fuc = o.Fuc || o.Fu;                     /* the steel of the cheek plates has the strength of their thickness, not that of the lug plate */
        function eff(b, t, Fy, Fu) { return Math.min(b, 4 * t, b * 0.6 * Fu / Fy * Math.sqrt(o.Dh / b)); }
        /* net section, splitting above the hole and shear on two planes, each for the plate and for the two cheeks. bz: loss of the round edge along a shear plane */
        function part(b, aa, t, Ro, Fy, Fu) { var s = o.Dp / 2 * Math.sin(r.phi), z = Ro ? Ro - Math.sqrt(Math.max(0, Ro * Ro - s * s)) : 0, av = 2 * Math.max(0, aa + o.Dp / 2 * (1 - Math.cos(r.phi)) - z) * t; return { bf: eff(b, t, Fy, Fu), T: r.Cr * Fu / k * 2 * t * eff(b, t, Fy, Fu), B: r.Cr * Fu / k * (1.13 * aa + 0.92 * b / (1 + b / o.Dh)) * t, V: 0.7 * Fu / k * av, av: av }; }
        var p = part(be, a, o.t, o.shape === 'round' ? o.R : 0, o.Fy, o.Fu), c = two ? part(o.Rc - o.Dh / 2, o.Rc - o.Dh / 2, two / 2, o.Rc, Fyc, Fuc) : null; if (two) {
            /* the weld runs all around the cheek plate, so the plate behind it has to reach past the weld on every side and at the base */
            if (o.Rc <= o.Dh / 2) { return { err: 'The cheek plates must be larger than the hole.' }; } if (o.Rc + o.wc > Math.min(a, be) + o.Dh / 2 + 1e-9) { return { err: 'rim' }; } if (o.Rc + o.wc + (o.base === 'fillet' ? o.wb : 0) > o.h + 1e-9) { return { err: 'foot' }; }
        }
        r.p = p; r.c = c; r.tt = o.t + two; r.weak = {};
        /* the pin loads the plate and each cheek plate by its thickness, so each has to carry its own share. The load that the first of them allows is the limit, not the sum */
        [['T', 'net'], ['B', 'split'], ['V', 'shear']].forEach(function (k) { var a1 = p[k[0]] * r.tt / o.t, a2 = c ? c[k[0]] * r.tt / o.tc : Infinity; r[k[0]] = Math.min(a1, a2); r.weak[k[1]] = a2 < a1; }); r.Fyb = Math.min(o.Fy, two ? Fyc : Infinity, o.pin ? o.pin.Fy : Infinity); r.weak.bear = two > 0 && Fyc < o.Fy && r.Fyb === Fyc; r.Fp = (o.turn ? 0.63 : 1.25) * r.Fyb / o.Nd;          /* the pressure is the same on every plate, so the softest of the plates and the pin sets it */ r.Pp = r.Fp * o.Dp * r.tt;
        r.m.push(['net', r.T], ['split', r.B], ['shear', r.V], ['bear', r.Pp]);
        if (two) { r.Fc = o.F * o.tc / r.tt; r.wc = 0.6 * o.Exx / k * 0.7071 * o.wc * PI * o.Rc; r.m.push(['cheek', r.wc * r.tt / o.tc]); }
        /* the base: pull, shear and bending in both directions, as the largest equivalent stress at a corner */
        var F = o.F, N = F * Math.cos(o.th) * Math.cos(o.be), H = F * Math.sin(o.th) * Math.cos(o.be), Q = F * Math.sin(o.be), A = o.Lb * o.t, W1 = o.t * o.Lb * o.Lb / 6, W2 = o.Lb * o.t * o.t / 6; r.N = N; r.H = H; r.Q = Q;
        r.s = [N / A, H * o.h / W1, Q * o.h / W2, H / A, Q / A]; r.sn = r.s[0] + r.s[1] + r.s[2]; r.tau = Math.hypot(r.s[3], r.s[4]); r.v = Math.sqrt(r.sn * r.sn + 3 * r.tau * r.tau); r.Fb = o.Fy / o.Nd; r.m.push(['base', r.Fb / r.v * F]);
        if (o.base === 'fillet') { var th = 0.7071 * o.wb, Aw = 2 * o.Lb * th, z1 = 2 * th * o.Lb * o.Lb / 6, z2 = o.Lb * th * (o.t + th); r.w = Math.sqrt(Math.pow(N / Aw + H * o.h / z1 + Q * o.h / z2, 2) + Math.pow(Math.hypot(H, Q) / Aw, 2)); r.Fw = 0.6 * o.Exx / k; r.m.push(['weld', r.Fw / r.w * F]); }
        if (o.pin) { var q = o.pin, A2 = PI / 4 * o.Dp * o.Dp, Z = PI / 32 * Math.pow(o.Dp, 3); r.ps = F / 2 / A2; r.pv = q.Fy / (Math.sqrt(3) * o.Nd); r.pm = F * (r.tt / 8 + q.g / 2 + q.tj / 4); r.pb = r.pm / Z; r.pf = 1.25 * q.Fy / o.Nd; r.m.push(['pinv', r.pv / r.ps * F], ['pinb', r.pf / r.pb * F]); }
        r.m = r.m.map(function (x) { return { id: x[0], P: x[1], u: F / x[1] }; }); r.top = r.m.reduce(function (x, y) { return y.P < x.P ? y : x; }); r.P = r.top.P; r.ok = F <= r.P * E1; return r;
    }
    /* the share used of the plate alone, without its pin and the welds of the cheek plates */
    function plateUse(r) { return r.err ? 9 : Math.max.apply(null, r.m.filter(function (m) { return m.id !== 'pinv' && m.id !== 'pinb' && m.id !== 'cheek'; }).map(function (m) { return m.u; })); }
    /* the same when the strength of the steel falls with the thickness. bands: [largest thickness, yield, tensile strength] in order. The first band that holds its own thickness counts */
    function lugB(o, bands) { var i, t, q, from = 0; for (i = 0; i < bands.length; i++) { q = Object.assign({}, o, { Fy: bands[i][1], Fu: bands[i][2] }); t = lugT(q); if (t !== null) { t = Math.max(t, from ? from * (1 + 1e-9) : 0); if (t <= bands[i][0]) { return t; } } from = bands[i][0]; } return null; }
    /* the thickness of the plate at which the lug just carries the load, the rest unchanged */
    function lugT(o) { var c = function (t) { var q = {}; Object.keys(o).forEach(function (k) { q[k] = o[k]; }); q.t = t; var r = lug(q); return plateUse(r); }, a = 0.1, b = 1, i, m; while (c(b) > 1 && b < 1000) { a = b; b *= 1.5; } if (b >= 1000) { return null; } for (i = 0; i < 50; i++) { m = (a + b) / 2; if (c(m) > 1) { a = m; } else { b = m; } } return b; }
    window.LIFTING = { hang: hang, slings: slings, share: share, hull: hull, lengths: lengths, lug: lug, lugT: lugT, lugB: lugB, plateUse: plateUse };
})();
