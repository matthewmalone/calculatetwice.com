/* hyd-trunnion.js – a hydraulic cylinder that turns on two trunnions of a ring round its barrel: bending and shear of the pins, contact pressure in the bearings, the
   weld of the pins, and the bending, torsion and weld of the ring. SI units: m, Pa, N, N·m. Shared code: fluid-power-ui.js. */
(function () {
    'use strict';
    var PI = Math.PI, U = window.HUI, R3 = Math.sqrt(3), HELD = 0.7;
    var PINS = [12, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250, 320];                /* mm, the pin diameters of ISO 8132 and ISO 6982 */
    /* the section factor for torsion of a rectangle over long side times short side squared (Roark), at the middle of the long side */
    function twist(a, b) { var l = Math.max(a, b), s = Math.min(a, b), q = s / l; return l * s * s / (3 * (1 + 0.6095 * q + 0.8865 * q * q - 1.8023 * q * q * q + 0.91 * q * q * q * q)); }
    /* the load on a seam beside the pins over its mean: the pins spread their load along the ring, which rests on the wall t of the barrel. The form is that of a string on an elastic foundation. The factor 1.9 and
       the power 0.75 are on the safe side of finite elements for walls of 1/30 to 1/4.5 of the bore and rings up to 0.4 of the bore high */
    function seam(d, hr, Do, D) { var f = Math.min(PI, 2 * d / Do), b = Math.pow(2 * hr / (Do - D), 0.75); return 1.9 * PI / f * (1 - Math.sinh((PI - f) / b) / Math.sinh(PI / b)); }
    /* o: F (load on both pins), d (pin), wb (width of the bearing), g (gap between the ring and the bearing), D and Do (bore and outside of the barrel), hr (height of the ring), br (its width along the axis), Rp, Rr (yield strength of the pins and the ring), S, pz (allowable pressure),
       weld (f: fillet round the pin, n: none, the pin and the ring are one piece or fully welded), a1 and a2 (throats at the pins and of each seam at the barrel), Rw (weld strength) */
    function calc(o) {
        if (!(o.br >= o.d)) { return { err: 'The ring is narrower than the pins. Enter a wider ring.' }; }
        var r = { q: [], at: {} }, F = o.F; function add(id, v, lim) { var q = { id: id, v: v, lim: lim, u: v / lim, ok: v <= lim * (1 + 1e-9) }; r.q.push(q); r.at[id] = q; }
        r.arm = o.g + o.wb / 2; r.M = F / 2 * r.arm; add('sig', 32 * r.M / (PI * Math.pow(o.d, 3)), o.Rp / o.S); add('tau', 2 * F / (PI * o.d * o.d), o.Rp / R3 / o.S); add('comb', Math.sqrt(Math.pow(r.at.sig.v, 2) + 3 * Math.pow(r.at.tau.v, 2)), o.Rp / o.S); add('press', F / 2 / (o.d * o.wb), o.pz);
        if (o.weld === 'f') { var D = o.d + 2 * o.a1, Ww = PI / 32 * (Math.pow(D, 4) - Math.pow(o.d, 4)) / D, Aw = PI / 4 * (D * D - o.d * o.d); r.wb = r.M / Ww; r.wt = F / 2 / Aw; add('weld1', Math.sqrt(2 * r.wb * r.wb + 3 * r.wt * r.wt), o.Rw); }
        /* the ring takes the load of the pins to the barrel round its whole circumference: out of plane bending and torsion beside the pins, bending a quarter turn away. Statics, for an even load on the seam.
           The barrel holds the ring against turning, which leaves HELD of the torsion and of the bending a quarter turn away. */
        var Ro = o.Do / 2, rc = Ro + o.hr / 2, rp = Ro + o.hr + r.arm, W = o.hr * o.br * o.br / 6, Wt = twist(o.hr, o.br), As = o.hr * o.br;
        r.M0 = F * Ro / (2 * PI); r.T0 = HELD * F / 4 * (rp - rc); r.M1 = HELD * F / 4 * (rp - 2 * Ro / PI); r.s0 = r.M0 / W; r.t0 = r.T0 / Wt + 1.5 * F / 4 / As; r.s1 = r.M1 / W;
        add('ring', Math.max(Math.sqrt(r.s0 * r.s0 + 3 * r.t0 * r.t0), r.s1), o.Rr / o.S); r.ks = seam(o.d, o.hr, o.Do, o.D); r.sw = r.ks * Math.SQRT2 * F / (2 * PI * o.Do * o.a2); add('weld2', r.sw, o.Rw);
        r.ok = r.q.every(function (x) { return x.ok; }); r.worst = r.q.slice().sort(function (x, y) { return y.u - x.u; })[0]; return r;
    }
    /* the smallest value of one size, in steps, at which the checks ids hold, or null. A larger value never makes them worse, so the search halves the range */
    function need(o, k, ids, step, max) {
        function fits(i) { var q = Object.assign({}, o), r; q[k] = i * step; r = calc(q); return !r.err && ids.every(function (z) { return !r.at[z] || r.at[z].ok; }); }
        var lo = 1, hi = Math.floor(max / step + 1e-6), m; if (hi < lo || !fits(hi)) { return null; } if (fits(lo)) { return step; } while (hi - lo > 1) { m = Math.floor((lo + hi) / 2); if (fits(m)) { hi = m; } else { lo = m; } } return +(hi * step).toFixed(7);
    }
    /* ── Drawings ── seen along the axis: the barrel in its ring, the pins and their bearings. o: W, the sizes of calc, D, t (labels: d, wb, Do, F, span) */
    function front(o) {
        var W = Math.max(300, o.W || 500), P = new U.Pen(), t = o.t, half = o.Do / 2 + o.hr + o.g + o.wb, k = Math.min((W - 110) / 2 / half, 84 / (o.Do / 2 + o.hr)), cx = W / 2 - 14, R = (o.Do / 2 + o.hr) * k, cy = 34 + Math.max(R, 40), Ro = o.Do / 2 * k, d = o.d * k / 2, g = Math.max(1.5, o.g * k), wb = o.wb * k, Ri = o.D ? o.D / 2 * k : Ro * 0.85, x = R + g, yb = cy + R, i;
        [-1, 1].forEach(function (s) {
            var a = cx + s * x, b = cx + s * (x + wb), bh = d + Math.max(9, d * 0.6), l = Math.min(a, b); P.rect(l, cy - bh, wb, bh + R * 0.75, 'hy-port'); P.line(l - 6, cy + R * 0.75, l + wb + 6, cy + R * 0.75, 'hy-fixed'); for (i = l - 4; i < l + wb + 4; i += 7) { P.line(i + 5, cy + R * 0.75, i, cy + R * 0.75 + 6, 'hy-hatch'); }
            var x1 = cx + s * R * 0.94, x2 = cx + s * (x + wb + 4); P.rect(Math.min(x1, x2), cy - d, Math.abs(x2 - x1), 2 * d, 'hy-rod');
        });
        P.circle(cx, cy, R, 'hy-steel'); P.circle(cx, cy, Ro, 'hy-steel'); P.circle(cx, cy, Ri, 'hy-press'); P.circle(cx, cy, Ri, 'bb-bore'); P.circle(cx, cy, Ri * 0.55, 'hy-rod'); P.line(cx - x - wb - 14, cy, cx + x + wb + 14, cy, 'wd-axis'); P.line(cx, cy - R - 8, cx, cy + R + 8, 'wd-axis');
        var xr = cx + x + wb + 26; P.ext(cx + x + wb + 7, cy - d, xr + 4, cy - d); P.ext(cx + x + wb + 7, cy + d, xr + 4, cy + d); P.dimV(xr, cy - d, cy + d, t.d, 1);
        var yt = cy - d - Math.max(9, d * 0.6) - 16; P.ext(cx + x, cy - d - Math.max(9, d * 0.6) - 3, cx + x, yt - 4); P.ext(cx + x + wb, cy - d - Math.max(9, d * 0.6) - 3, cx + x + wb, yt - 4); if (wb > 62) { P.dimH(cx + x, cx + x + wb, yt, t.wb); } else { P.dimH(cx + x, cx + x + wb, yt, ''); P.text(cx + x - 1, yt - 8, t.wb, 'wd-dtxt'); }
        var y1 = yb + 22; P.ext(cx - R, cy + R * 0.2, cx - R, y1 + 4); P.ext(cx + R, cy + R * 0.2, cx + R, y1 + 4); P.dimH(cx - R, cx + R, y1, t.ring, true);
        return U.svg(W, y1 + 24, P, 'The cylinder on its trunnions, seen along its axis');
    }
    /* from the side: the ring on the barrel with the pin. o: W, Do, hr, br, d, a2, t (labels: F, br, Do) */
    function side(o) {
        var W = Math.max(280, o.W || 420), P = new U.Pen(), t = o.t, k = Math.min(120 / (o.Do + 2 * o.hr), 120 / o.br), R = o.Do / 2 * k, h = o.hr * k, b = o.br * k / 2, d = o.d * k / 2, cx = W / 2 + 14, cy = 30 + R + h, x0 = cx - Math.max(90, b + 40), x1 = cx + Math.max(80, b + 30), a = Math.max(3, o.a2 * k * 1.41);
        P.rect(x0, cy - R, x1 - x0, 2 * R, 'hy-steel'); P.rect(cx - b, cy - R - h, 2 * b, 2 * (R + h), 'hy-steel'); [-1, 1].forEach(function (s) { [-1, 1].forEach(function (z) { P.poly([[cx + s * b, cy + z * R], [cx + s * (b + a), cy + z * R], [cx + s * b, cy + z * (R + a)]], 'hy-piston'); }); });
        P.circle(cx, cy, d, 'hy-rod'); P.line(x0 - 10, cy, cx - d - 4, cy, 'wd-axis'); P.line(cx - d - 4, cy, cx + d + 4, cy, 'wd-axis'); P.line(cx, cy - R - h - 8, cx, cy + R + h + 8, 'wd-axis');
        P.arrow(x1 + 4, cy, x1 + 40, cy); P.text(x1 + 4, cy - 12, t.F, 'fl-ltxt'); P.ext(x0 - 3, cy - R, x0 - 26, cy - R); P.ext(x0 - 3, cy + R, x0 - 26, cy + R); P.dimV(x0 - 22, cy - R, cy + R, t.Do);
        var y = cy + R + h + 24; P.ext(cx - b, cy + R + h + 3, cx - b, y + 4); P.ext(cx + b, cy + R + h + 3, cx + b, y + 4); P.dimH(cx - b, cx + b, y, t.br, true);
        return U.svg(W, y + 24, P, 'The trunnion ring on the barrel, seen from the side');
    }
    window.HYDTRUN = { PINS: PINS, seam: seam, HELD: HELD, twist: twist, calc: calc, need: need, front: front, side: side };
})();
