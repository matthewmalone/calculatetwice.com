/* hyd-head.js – how the head of a hydraulic cylinder is held in or on its barrel: a gland with a thread, a head with bolts, tie rods, or a ring in a groove. The
   thrust, the strength of each part, the preload and the fatigue. SI units: m, Pa, N, N·m. The areas of the threads come from fastening.js, the stress range
   from hyd-thread.js. Shared code: fluid-power-ui.js. */
(function () {
    'use strict';
    var PI = Math.PI, U = window.HUI, FA = window.FASTENING, HT = window.HYDTHREAD, R3 = Math.sqrt(3), TAN = Math.tan(PI / 6), TIE = 16e-6;      /* TIE: the settling at a tie rod, m: two threads, two nuts and both ends of the barrel */
    /* ── Data ── socket head bolts, coarse thread, with the hole of ISO 273, medium series (mm) */
    var BOLTS = [[6, 1, 6.6], [8, 1.25, 9], [10, 1.5, 11], [12, 1.75, 13.5], [14, 2, 15.5], [16, 2, 17.5], [18, 2.5, 20], [20, 2.5, 22], [22, 2.5, 24], [24, 3, 26], [27, 3, 30], [30, 3.5, 33], [33, 3.5, 36], [36, 4, 39]];
    /* tie rods: the threads of ISO 4395 with M8 in front (mm) */
    var TIES = [[8, 1, 0]].concat(HT.STD.filter(function (q) { return q[0] <= 125; }).map(function (q) { return [q[0], q[1], 0]; }));
    function ring(D, d) { return PI / 4 * (D * D - d * d); }
    /* the thrust: the pressure on the ring between the static seal and the rod, or the full thrust of a piston that stops against the head */
    function thrust(o) { var a = (o.pr || o.p) * ring(o.Ds, o.d), b = o.p * PI / 4 * o.D * o.D; return { W: o.stop ? Math.max(a, b) : a, a: a, b: b, by: o.stop && b > a ? 'stop' : 'seal' }; }
    /* a short projection of height h and length n that carries q for each metre at half its height: shear with bending at its foot (Pa) */
    function foot(q, h, n) { var t = q / n, s = 3 * q * h / (n * n); return Math.sqrt(3 * t * t + s * s); }
    /* the factor for the bending of the wall behind a groove or thread of depth h, whose load acts e = (h + t) / 2 inside the middle of the wall t. The end of the barrel beyond the wall resists the turn by its hoop
       stress. q: the square of its length over the mean radius and the wall. A short end leaves the wall to bend as a strip. Set from limit analysis on the safe side */
    function wall(h, t, q) { var k = 1 + h / t; return Math.max(1 + (h + t) / (2 * t), 1 / (Math.sqrt(k * k + 1 + 0.3 * q) - k)); }
    /* the largest bending moment for each metre in a flat ring from ri to ro, supported at rs, with the force W spread evenly from ra to rb: finite differences on the slope */
    function plate(ri, ro, rs, ra, rb, W) {
        var n = 400, nu = 0.3, h = (ro - ri) / n, a = [], b = [], c = [], d = [], i, r, F, x = [], Mr = 0, Mt = 0, m, k;
        for (i = 0; i <= n; i++) {
            r = ri + i * h; F = r >= rb ? W : r <= ra ? 0 : W * (r * r - ra * ra) / (rb * rb - ra * ra); if (r > rs + 1e-12) { F = 0; } else if (Math.abs(r - rs) < h / 2) { F *= 0.5 + (rs - r) / h; }
            a.push(1 / (h * h) - 1 / (2 * h * r)); b.push(-2 / (h * h) - 1 / (r * r)); c.push(1 / (h * h) + 1 / (2 * h * r)); d.push(F / (2 * PI * r));
        }
        /* no moment along the radius at either edge: the slope beyond the edge from its own balance */
        k = 2 * h * nu / ri; c[0] += a[0]; b[0] += a[0] * k; k = 2 * h * nu / ro; a[n] += c[n]; b[n] -= c[n] * k;
        for (i = 1; i <= n; i++) { m = a[i] / b[i - 1]; b[i] -= m * c[i - 1]; d[i] -= m * d[i - 1]; }
        x[n] = d[n] / b[n]; for (i = n - 1; i >= 0; i--) { x[i] = (d[i] - c[i] * x[i + 1]) / b[i]; }
        for (i = 0; i <= n; i++) { r = ri + i * h; var dx = i === 0 ? -nu * x[0] / ri : i === n ? -nu * x[n] / ro : (x[i + 1] - x[i - 1]) / (2 * h); Mr = Math.max(Mr, Math.abs(dx + nu * x[i] / r)); Mt = Math.max(Mt, Math.abs(x[i] / r + nu * dx)); }
        return Math.max(Mr, Mt);
    }
    /* the engaged threads for each metre with the wall widened by g on the radius */
    function strip(d, P, Re, Ri, g) {
        var m = FA.limits({ d: d * 1000, P: P * 1000 }), p = P * 1000, w = 2 * (g || 0) * 1000, ae = PI / p * m.D1 * Math.max(0, p / 2 + (m.d2 - m.D1 - w) / R3), ai = PI / p * m.d * Math.max(0, p / 2 + (m.d - m.D2 - w) / R3), b = FA.bend(Ri * ai / (Re * ae)); return { e: ae * Re / R3 * b.e / 1000, i: ai * Ri / R3 * b.i / 1000 };
    }
    function preload(o, t, V, face, hole) { var g = t.P / (2 * PI) + o.mu * t.d2 / (2 * Math.cos(PI / 6)), Dm = 2 / 3 * (Math.pow(face, 3) - Math.pow(hole, 3)) / (face * face - hole * hole); return { T: V * (g + o.mu * Dm / 2), tau: V * g / (PI / 12 * Math.pow(t.d0, 3)) }; }
    /* o: way (screw, bolt, tie, groove), p, pr (the highest pressure on the rod side when it is above p), D, d (rod), Ds (static seal), stop, Do (barrel), S, Rb (yield strength of the barrel), Eb, Rg and Rgm (yield and tensile strength of the gland or head), then for
       screw: dt, P, L. bolt: n, db, Pb, dh (hole), Rf (bolt), Dc (bolt circle), th (head), into (f: a flange ring, w: the wall), Df, tf, Rl (flange), aw (weld throat), Rw (weld strength), L, pre, mu, al, N, g. tie: n, dr, Pr, Rf, Er, Lr, Lt, pre, mu, al, N, g. groove: Dg, s (ring), nn (shoulder), Rr (ring) */
    function calc(o) {
        if (!(o.d < o.D) || !(o.Do > o.D)) { return { err: o.d < o.D ? 'The outside diameter of the barrel must be larger than its bore.' : 'The rod is as thick as the bore. Enter a rod smaller than the bore.' }; }
        if (!(o.Ds > o.d)) { return { err: 'The static seal must be larger than the rod.' }; }
        var r = { q: [], at: {}, w: thrust(o) }, W = r.W = r.w.W;
        function add(id, v, lim, more, ok) { var q = { id: id, v: v, lim: lim, more: !!more, ok: ok !== undefined ? ok : more ? v >= lim * (1 - 1e-9) : v <= lim * (1 + 1e-9), u: more ? (v > 0 ? lim / v : Infinity) : v / lim }; r.q.push(q); r.at[id] = q; }
        if (o.way === 'screw') {
            if (!(o.dt > o.D) || !(o.dt < o.Do)) { return { err: 'The thread must be larger than the bore and smaller than the outside of the barrel.' }; }
            if (!(o.P < (o.Do - o.dt) * 1.5)) { return { err: 'The thread is too coarse for the wall of the barrel.' }; }
            var h = 0.54127 * o.P, tn = (o.Do - o.dt) / 2; if (!(o.L >= tn * (1 - 1e-9))) { return { err: 'The thread is shorter than the wall behind it. Enter a longer thread or a thinner barrel.', badge: 'Thread too short' }; } r.A = ring(o.Do, o.dt); r.fw = wall(h, tn, o.L * o.L / ((o.Do - tn) / 2 * tn)); r.sa = W / r.A * r.fw; r.sh = W * TAN / (2 * PI * o.L * tn);
            var grow = Math.min(o.S * r.sh, o.Rb) / o.Eb * (o.dt + o.Do) / 4, s = strip(o.dt, o.P, o.Rg, o.Rb, grow); r.grow = grow; r.Fe = s.e * o.L; r.Fi = s.i * o.L; add('se', r.Fe, o.S * W, true); add('si', r.Fi, o.S * W, true);
            r.sv = Math.sqrt(r.sa * r.sa - r.sa * r.sh + r.sh * r.sh); add('wall', Math.max(r.sa, r.sh, r.sv), o.Rb / o.S);
        } else if (o.way === 'groove') {
            if (!(o.Dg > o.D) || !(o.Dg < o.Do)) { return { err: 'The groove must be deeper than the bore and stay inside the barrel.' }; }
            var hg = (o.Dg - o.D) / 2, tg = (o.Do - o.Dg) / 2; r.h = hg; r.t = tg; r.A = ring(o.Do, o.Dg); r.fw = wall(hg, tg, (tg * o.s * o.s + (tg + hg) * (Math.pow(o.s + o.nn, 2) - o.s * o.s)) / ((o.Do - tg) / 2 * tg * tg));
            add('press', W / ring(o.Dg, o.D), Math.min(o.Rb, o.Rr) / o.S); add('ring', foot(W / (PI * o.D), hg, o.s), o.Rr / o.S); add('end', foot(W / (PI * o.Dg), hg, o.nn), o.Rb / o.S); add('wall', W / r.A * r.fw, o.Rb / o.S);
        } else {
            var bolt = o.way === 'bolt', t = r.t = HT.thread(bolt ? o.db : o.dr, bolt ? o.Pb : o.Pr), n = o.n, F = r.F = W / n, V = r.V = o.pre * o.Rf * t.As, k, at, P;
            add('ten', F / t.As, o.Rf / o.S);
            if (bolt) {
                var face = 1.5 * o.db, side = o.into === 'f' ? 0.5 * o.Do : 0; r.face = face;
                if (o.into === 'f' ? !(o.Dc - o.dh > o.Do) : !(o.Dc - o.dh > o.D && o.Dc + o.dh < o.Do)) { return { err: o.into === 'f' ? 'The bolts cut into the barrel. Enter a larger bolt circle.' : 'The bolts do not fit in the wall of the barrel. Use smaller bolts, a thicker wall or a flange.' }; }
                if (o.into === 'f' && !(o.Df > o.Dc + o.dh)) { return { err: 'The bolts lie over the edge of the flange. Enter a larger flange.' }; }
                if (PI * o.Dc / n < 1.5 * o.db) { return { err: 'The heads of the bolts overlap on this bolt circle. Use fewer or smaller bolts.' }; }
                k = HT.springs({ kind: 'in', Eb: 210e9, Ei: o.Eb, Ep: o.Eh || o.Eb, ds: o.db, dh: o.dh, dw: face, dr: face, DA: Math.min(3 * o.db, PI * o.Dc / n), lk: o.th }, t); r.k = k; r.phi = k.p / (k.s + k.p); r.loss = HT.EMBED / (k.s + k.p);
            } else {
                at = ring(o.Do, o.D); r.At = at; r.kr = 1 / (o.Lr / (o.Er * t.As) + 0.8 * t.d / (o.Er * t.As)) * n; r.kt = o.Eb * at / o.Lt; r.phi = r.kr / (r.kr + r.kt);
                /* the pressure widens the barrel, which shortens it and relieves the rods */
                r.short = 2 * 0.3 * o.p * o.D * o.D / (o.Do * o.Do - o.D * o.D) * o.Lt / o.Eb; r.dP = r.short / (1 / r.kr + 1 / r.kt) / n; r.loss = TIE / (1 / r.kr + 1 / r.kt) / n;
            }
            r.V0 = V ? Math.max(0, V / o.al - r.loss) : 0; r.closed = V > 0;
            /* the least preload less the thrust, and for tie rods less the relief from the shortening. The bolts lose the thrust from their joint in full, which is on the safe side */
            r.Fk = bolt ? r.V0 - F : r.V0 - r.dP - (1 - r.phi) * F; if (V) { add('gap', r.Fk, 0, true, r.Fk >= 0); r.at.gap.u = (bolt ? F : (1 - r.phi) * F + r.dP) / Math.max(r.V0, 1e-9); r.closed = r.Fk >= 0; }
            r.Fs = V ? Math.max(bolt ? V + r.phi * F : V, V + r.phi * F - (bolt ? 0 : r.dP), F) : F; r.dF = r.closed ? Math.abs(r.phi * F - (bolt ? 0 : r.dP)) : V ? Math.max(F - r.V0, 0) : F; r.ds = r.dF / t.As;
            if (V) { P = preload(o, t, V, 1.5 * t.d, bolt ? o.dh : 1.1 * t.d); r.T = P.T; r.st = Math.sqrt(Math.pow(V / t.As, 2) + 3 * P.tau * P.tau); add('tight', r.st, 0.9 * o.Rf); r.sv = Math.sqrt(Math.pow(r.Fs / t.As, 2) + 0.75 * P.tau * P.tau); add('serv', r.sv, o.Rf); }
            r.dR = HT.range(o.N, t.d) / o.g; add('fat', r.ds, r.dR);
            if (bolt) {
                s = strip(o.db, o.Pb, o.Rf, o.into === 'f' ? o.Rl : o.Rb, 0); r.need = Math.max(o.S * F, r.Fs); r.Fe = s.e * o.L; r.Fi = s.i * o.L; add('se', r.Fe, r.need, true); add('si', r.Fi, r.need, true); r.Lmin = r.need / Math.min(s.e, s.i);
                r.ph = r.Fs / ring(face, o.dh); add('head', r.ph, o.Rgm); r.Dh = Math.max(o.Dc + 1.6 * o.db, o.into === 'f' ? o.Df : o.Do);
                r.Mh = plate(o.d / 2, r.Dh / 2, o.Dc / 2, o.d / 2, o.Ds / 2, W); add('plate', 6 * r.Mh / (o.th * o.th), o.Rg / o.S);
                if (o.into === 'f') {
                    /* the flange turned by its bolts about the middle of the wall: the plastic moment of the ring with its holes left out, and that of the wall beside it with the thrust in it. For each radian */
                    var br = (o.Df - o.Do) / 2 - o.dh, tw = (o.Do - o.D) / 2, arm = (o.Dc - (o.D + o.Do) / 2) / 2, sa = o.S * W / ring(o.Do, o.D) / o.Rb, Mt = o.Rb * tw * tw / 4 * (o.D + o.Do) / 4 * Math.max(0, 1 - sa * sa), Mr = o.Rl * Math.max(0, br) * o.tf * o.tf / 4;
                    r.Mo = W * arm / (2 * PI); r.Mc = Mt + Mr; add('flange', r.Mo, r.Mc / o.S); r.sw = Math.SQRT2 * W / (PI * o.Do * o.aw); add('weld', r.sw, o.Rw); }
                else { r.An = ring(o.Do, o.D) - n * PI / 4 * o.db * o.db; add('wall', W / r.An, o.Rb / o.S); }
            }
        }
        r.ok = r.q.every(function (x) { return x.ok; }); r.worst = r.q.slice().sort(function (x, y) { return y.u - x.u; })[0]; return r;
    }
    /* the smallest value of one size, in steps from its least, at which the checks ids hold, or every check with ids null. A larger value never makes them worse, so the search halves the range. Returns null when max does not hold either */
    function need(o, k, ids, step, min, max) {
        function fits(i) { var q = Object.assign({}, o), r; q[k] = i * step; r = calc(q); return !r.err && (ids ? ids.every(function (z) { return !r.at[z] || r.at[z].ok; }) : r.ok); }
        var lo = Math.max(1, Math.ceil(min / step - 1e-6)), hi = Math.floor(max / step + 1e-6), m; if (hi < lo || !fits(hi)) { return null; } if (fits(lo)) { return +(lo * step).toFixed(7); }
        while (hi - lo > 1) { m = Math.floor((lo + hi) / 2); if (fits(m)) { hi = m; } else { lo = m; } } return +(hi * step).toFixed(7);
    }
    /* ── Drawing ── the head end of the cylinder cut along its axis, the upper half cut open and the lower half as well, with the rod through it. o: W, way, the sizes of calc, t (labels: D, Do, d, x, y, W) */
    function draw(o) {
        var W = Math.max(300, o.W || 500), P = new U.Pen(), t = o.t, bolt = o.way === 'bolt', tie = o.way === 'tie', out = bolt && o.into === 'f' ? o.Df : tie ? o.Do * 1.32 : o.Do, k = 150 / out, yc = 40 + out * k / 2, D = o.D * k / 2, Do = Math.max(o.Do * k / 2, D + 5), d = o.d * k / 2, x0 = 84, len, xh, i;
        [-1, 1].forEach(function (z) {
            function box(xa, xb, ra, rb, c, q) { P.rect(xa, z < 0 ? yc - rb : yc + ra, xb - xa, rb - ra, c, q); }
            if (o.way === 'screw') {
                var L = Math.max(24, Math.min(o.L * k, W - 330)), xb = x0 + 150 + L, rt = Math.max(o.dt * k / 2, D + 2), hh = Math.max(2.5, 0.54 * o.P * k), n = Math.max(4, Math.min(20, Math.round(L / Math.max(5, o.P * k)))), a = [], j; len = xb; xh = xb - L;
                box(x0 + 40, xh, D, Do, 'hy-steel'); P.rect(x0 + 40, z < 0 ? yc - D : yc + d, xh - x0 - 90, D - d, 'hy-press');
                for (j = 0; j < n; j++) { a.push([xh + j * L / n, yc + z * (rt - hh)], [xh + (j + 0.5) * L / n, yc + z * rt]); } a.push([xb, yc + z * (rt - hh)]);
                P.poly([[xh, yc + z * Do]].concat([[xh, yc + z * D]]).concat(a).concat([[xb, yc + z * Do]]), 'hy-steel'); P.poly([[xh - 50, yc + z * (d + 1)], [xh - 50, yc + z * D], [xh, yc + z * D]].concat(a).concat([[xb, yc + z * (d + 1)]]), 'hy-port');
                box(xh - 34, xh - 24, D - 6, D, 'hy-piston'); box(xh - 20, xh - 10, d, d + 6, 'hy-piston'); P.rect(x0 + 40, z < 0 ? yc - D : yc + d, 30, D - d, 'hy-piston');
            } else if (o.way === 'groove') {
                var Rg = Math.min(Math.max(o.Dg * k / 2, D + 3), Do - 2), s = Math.max(6, o.s * k), nn = Math.max(5, o.nn * k), xa = x0 + 170, xe = xa + s + nn, ri = Math.max(d + 6, D - (Rg - D)); len = xe; xh = xa;
                P.poly([[x0 + 40, yc + z * D], [xa, yc + z * D], [xa, yc + z * Rg], [xa + s, yc + z * Rg], [xa + s, yc + z * D], [xe, yc + z * D], [xe, yc + z * Do], [x0 + 40, yc + z * Do]], 'hy-steel'); P.rect(x0 + 40, z < 0 ? yc - D : yc + d, 70, D - d, 'hy-press');
                P.poly([[xa - 60, yc + z * (d + 1)], [xa - 60, yc + z * D], [xa, yc + z * D], [xa, yc + z * ri], [xe, yc + z * ri], [xe, yc + z * (d + 1)]], 'hy-port'); box(xa + 0.5, xa + s - 0.5, ri, Rg, 'hy-rod', 1); box(xa - 44, xa - 34, D - 6, D, 'hy-piston'); box(xa - 24, xa - 14, d, d + 6, 'hy-piston'); P.rect(x0 + 40, z < 0 ? yc - D : yc + d, 30, D - d, 'hy-piston');
            } else if (bolt) {
                var th = Math.max(14, Math.min(o.th * k, 90)), xf = x0 + 150, rb = o.Dc * k / 2, b = o.db * k / 2, bh = 1.5 * b, Lb = Math.max(8, o.L * k), Rh = o.into === 'f' ? o.Df * k / 2 : Math.max(Do, rb + bh + 2), fl = Math.max(8, o.tf * k); len = xf + th + 2 * b; xh = xf;
                box(x0 + 40, xf, D, Do, 'hy-steel'); if (o.into === 'f') { box(xf - fl, xf, Do, Rh, 'hy-steel'); P.poly([[xf - fl, yc + z * Do], [xf - fl - 6, yc + z * Do], [xf - fl, yc + z * (Do + 6)]], 'hy-piston'); }
                P.rect(x0 + 40, z < 0 ? yc - D : yc + d, xf - x0 - 65, D - d, 'hy-press'); P.poly([[xf - 25, yc + z * (d + 1)], [xf - 25, yc + z * D], [xf, yc + z * D], [xf, yc + z * Rh], [xf + th, yc + z * Rh], [xf + th, yc + z * (d + 1)]], 'hy-port');
                box(xf - Math.min(Lb, o.into === 'f' ? fl : 90), xf + th, rb - b, rb + b, 'hy-rod'); box(xf + th, xf + th + 2 * b, rb - bh, rb + bh, 'hy-rod', 1); box(xf - 17, xf - 8, D - 6, D, 'hy-piston'); box(xf + 6, xf + 15, d, d + 6, 'hy-piston'); P.rect(x0 + 40, z < 0 ? yc - D : yc + d, 30, D - d, 'hy-piston'); P.line(xf - Math.min(Lb, fl) - 8, yc + z * rb, xf + th + 2 * b + 7, yc + z * rb, 'wd-axis');
            } else {
                var xc = x0 + 20, xr = W - 118, w1 = 34, rr = Do + Math.max(4, o.dr * k / 2) + 3, tr = Math.max(3, o.dr * k / 2), R1 = Math.min(rr + tr + 5, out * k / 2 + 4); len = xr + w1 + 16; xh = xr;
                box(xc + w1, xr, D, Do, 'hy-steel'); P.rect(xc + w1 + 56, z < 0 ? yc - D : yc + d, xr - xc - w1 - 56, D - d, 'hy-press'); if (z < 0) { P.rect(xc + w1, yc - D, 26, 2 * D, 'hy-ret'); } if (z < 0) { P.rect(xc, yc - R1, w1, 2 * R1, 'hy-port'); } box(xr, xr + w1, d + 1, R1, 'hy-port'); box(xc - 14, xr + w1 + 16, rr - tr, rr + tr, 'hy-rod', 1); box(xc - 8, xc, rr - tr - 3, rr + tr + 3, 'hy-port', 1); box(xr + w1, xr + w1 + 8, rr - tr - 3, rr + tr + 3, 'hy-port', 1); box(xr + 6, xr + 15, d, d + 6, 'hy-piston'); P.rect(xc + w1 + 26, z < 0 ? yc - D : yc + d, 30, D - d, 'hy-piston');
            }
        });
        var xs = tie ? x0 + 20 + 34 + 26 : x0 + 40, xe2 = Math.min(len + 40, W - 58); P.rect(xs, yc - d, xe2 - xs, 2 * d, 'hy-rod'); P.line(tie ? x0 : x0 + 24, yc, xe2 + 12, yc, 'wd-axis');
        /* the bore and the outside on the left, the rod on the right, the size of the joint above or below it */
        var xl = tie ? x0 + 6 : x0 + 37, x1 = tie ? 58 : x0 + 14, x2 = x1 - 26; if (!tie) { P.ext(xl, yc - D, x1 - 4, yc - D); P.ext(xl, yc + D, x1 - 4, yc + D); P.dimV(x1, yc - D, yc + D, t.D); P.ext(xl, yc - Do, x2 - 4, yc - Do); P.ext(xl, yc + Do, x2 - 4, yc + Do); P.dimV(x2, yc - Do, yc + Do, t.Do); }
        P.ext(xe2 + 3, yc - d, xe2 + 20, yc - d); P.ext(xe2 + 3, yc + d, xe2 + 20, yc + d); P.dimV(xe2 + 16, yc - d, yc + d, t.d, 1);
        var H = yc + out * k / 2 + 14, y; if (tie) { P.text((x0 + 54 + W - 118) / 2, yc - Do - Math.max(8, o.dr * k) - 14, t.x, 'wd-dtxt', 'middle'); P.dimH(x0 + 54, W - 118, H + 6, t.y, true); P.ext(x0 + 54, yc + Do + 2, x0 + 54, H + 10); P.ext(W - 118, yc + Do + 2, W - 118, H + 10); H += 30; }
        else {
            var span = o.way === 'screw' ? [xh, len] : o.way === 'groove' ? [xh, xh + Math.max(6, o.s * k)] : [xh, xh + Math.max(14, Math.min(o.th * k, 90))], yb = yc + (bolt ? Math.max(o.into === 'f' ? o.Df * k / 2 : 0, Do) : Do) + 20, edge = bolt ? yc + (o.into === 'f' ? o.Df * k / 2 : Do) : yc + Do;
            P.ext(span[0], edge + 3, span[0], yb + 4); P.ext(span[1], edge + 3, span[1], yb + 4); if (span[1] - span[0] > 50) { P.dimH(span[0], span[1], yb, t.y, true); } else { P.dimH(span[0], span[1], yb, ''); P.text((span[0] + span[1]) / 2, yb + 15, t.y, 'wd-dtxt', 'middle'); }
            var xm = o.way === 'screw' ? (xh + len) / 2 : o.way === 'groove' ? xh + Math.max(6, o.s * k) / 2 : xh + Math.max(14, Math.min(o.th * k, 90)) + o.db * k * 0.5, ym = o.way === 'screw' ? yc - Math.max(o.dt * k / 2, D + 2) : o.way === 'groove' ? yc - Math.min(Math.max(o.Dg * k / 2, D + 3), Do - 2) : yc - o.Dc * k / 2 - 0.75 * o.db * k; P.line(xm, 24, xm, ym, 'wd-dim'); P.head(xm, ym + 1, PI / 2, 'wd-dimhead', 6); P.text(xm, 18, t.x, 'wd-dtxt', 'middle'); H = yb + 24;
        }
        return U.svg(W, H, P, 'The head end of the cylinder, cut along its axis');
    }
    window.HYDHEAD = { TIE: TIE, BOLTS: BOLTS, TIES: TIES, thrust: thrust, foot: foot, wall: wall, plate: plate, strip: strip, calc: calc, need: need, draw: draw };
})();
