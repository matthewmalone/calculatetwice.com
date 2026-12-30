/* hyd-eye.js – the rod eye of a hydraulic cylinder on its pin in a clevis: shear and bending of the pin, contact pressure, and the eye and the cheeks of the
   clevis in tension and against tearing out at the end. SI units: m, Pa, N, N·m. Shared code: fluid-power-ui.js. */
(function () {
    'use strict';
    var PI = Math.PI, U = window.HUI, R3 = Math.sqrt(3);
    /* ── Data ── rod eyes of ISO 8132 and ISO 6982 (mm, kN): pin, width of the eye, largest radius of the eye, nominal force, thread of the rod, then the width over the cheeks of the clevis of ISO 8132 */
    var STD = [[12, 12, 16, 8, 'M12 × 1.25', 28], [16, 16, 20, 12.5, 'M14 × 1.5', 36], [20, 20, 25, 20, 'M16 × 1.5', 45], [25, 25, 32, 32, 'M20 × 1.5', 56], [32, 32, 40, 50, 'M27 × 2', 70], [40, 40, 50, 80, 'M33 × 2', 90], [50, 50, 63, 125, 'M42 × 2', 110], [63, 63, 71, 200, 'M48 × 2', 140], [80, 80, 90, 320, 'M64 × 3', 170],
        [100, 100, 112, 500, 'M80 × 3', 0], [125, 125, 160, 800, 'M100 × 3', 0], [160, 160, 200, 1250, 'M125 × 4', 0], [200, 200, 250, 2000, 'M160 × 4', 0], [250, 250, 320, 3200, 'M200 × 4', 0], [320, 320, 375, 5000, 'M250 × 6', 0]];
    /* the sizes of a standard joint in m. Over 80 mm the cheeks are 0.56 of the width of the eye, as in the largest sizes of the list */
    function std(i) { var q = STD[i], a = q[5] ? (q[5] - q[1]) / 2 : Math.ceil(q[1] * 0.56); return { d: q[0] / 1000, b: q[1] / 1000, w: 2 * q[2] / 1000, e: q[2] / 1000, a: a / 1000, wc: 2 * q[2] / 1000, ec: q[2] / 1000, Fn: q[3] * 1000 }; }
    /* the peak stress at the bore of an eye over its mean tensile stress, for a close fit. x: hole over width */
    function peak(x) { return x >= 0.15 && x <= 0.75 ? 12.882 - 52.714 * x + 89.762 * x * x - 51.667 * x * x * x : null; }
    /* o: F, pull (true when the load also pulls), d (pin), dh (hole in the eye), b (width of the eye), w (width across the eye), e (centre to the end of the eye), a (one cheek), c (gap at each side), wc and ec (the cheeks),
       Rp, Re, Rc (yield strength of the pin, the eye and the clevis), S, pz (allowable contact pressure of the eye), Fn (nominal force of a standard size, or null) */
    function calc(o) {
        if (!(o.dh >= o.d * (1 - 1e-9))) { return { err: 'The hole in the eye is smaller than the pin.' }; }
        if (!(o.w > o.dh) || !(o.e > o.dh / 2)) { return { err: 'The hole leaves no material in the eye. Enter a larger eye.' }; }
        if (!(o.wc > o.d) || !(o.ec > o.d / 2)) { return { err: 'The hole leaves no material in the cheeks of the clevis. Enter larger cheeks.' }; }
        var r = { q: [] }, F = o.F; function add(id, v, lim) { r[id] = v; r.q.push({ id: id, v: v, lim: lim, u: v / lim, ok: v <= lim * (1 + 1e-9) }); }
        r.M = F * (o.b + 4 * o.c + 2 * o.a) / 8; add('tau', 2 * F / (PI * o.d * o.d), o.Rp / R3 / o.S); add('sig', 32 * r.M / (PI * Math.pow(o.d, 3)), o.Rp / o.S);
        r.both = Math.sqrt(Math.pow(r.tau * R3, 2) + r.sig * r.sig); add('comb', r.both, o.Rp / o.S);
        /* a contact is as strong as the softer of its two sides */
        add('pe', F / (o.d * o.b), Math.min(o.pz, o.Re / o.S, o.Rp / o.S)); add('pc', F / (2 * o.d * o.a), Math.min(o.Rc, o.Rp) / o.S);
        r.kt = null;
        if (o.pull) {
            add('net', F / ((o.w - o.dh) * o.b), o.Re / o.S); add('tear', F / (2 * (o.e - o.dh / 2) * o.b), o.Re / R3 / o.S); add('netc', F / (2 * (o.wc - o.d) * o.a), o.Rc / o.S); add('tearc', F / (4 * (o.ec - o.d / 2) * o.a), o.Rc / R3 / o.S);
            r.kt = peak(o.dh / o.w); r.pk = r.kt === null ? null : r.kt * r.net;
        }
        if (o.Fn) { r.q.push({ id: 'nom', v: F, lim: o.Fn, u: F / o.Fn, ok: F <= o.Fn * 1.01 }); }
        r.at = {}; r.q.forEach(function (x) { r.at[x.id] = x; }); r.ok = r.q.every(function (x) { return x.ok; }); r.u = Math.max.apply(null, r.q.filter(function (x) { return x.id !== 'nom'; }).map(function (x) { return x.u; }));
        r.worst = r.q.filter(function (x) { return x.id !== 'nom'; }).sort(function (x, y) { return y.u - x.u; })[0]; return r;
    }
    /* the smallest value of one size of the joint at which the checks ids hold with the rest unchanged, in steps, or null */
    function need(o, k, ids, step) {
        function fit(v) { var q = Object.assign({}, o); (Array.isArray(k) ? k : [k]).forEach(function (z) { q[z] = z === 'e' || z === 'ec' ? v / 2 : v; }); if (k === 'd' && o.dh <= o.d * (1 + 1e-9)) { q.dh = v; } var r = calc(q); return !r.err && ids.every(function (i) { return !r.at[i] || r.at[i].ok; }); }
        var v = Math.ceil((o[Array.isArray(k) ? k[0] : k] * 0.02) / step) * step, hi = v || step, i; for (i = 0; i < 60 && !fit(hi); i++) { hi *= 1.4; } if (!fit(hi)) { return null; }
        var lo = hi / 1.4, m; for (i = 0; i < 50; i++) { m = (lo + hi) / 2; if (fit(m)) { hi = m; } else { lo = m; } } hi = Math.ceil(hi / step - 1e-6) * step; return fit(hi) ? hi : hi + step;
    }
    /* ── Drawing ── the joint cut along its pin, and the eye from the side. o: W, the sizes of calc, t (labels: F, b, a, d, w, dh) */
    function draw(o) {
        var W = Math.max(300, o.W || 480), P = new U.Pen(), t = o.t, tot = o.b + 2 * o.c + 2 * o.a, R = o.w / 2, la = String(t.a).length * 6, lw = la + 76, lf = String(t.F).length * 7 + 12, k = Math.min(170 / tot, 130 / Math.max(o.w, o.wc), 80 / o.d, (W - lw - lf - 12) / (Math.max(o.w, o.wc) + 0.7 * o.a)), g = Math.max(o.c * k, 1.5), b = o.b * k, a = o.a * k, d = o.d * k, r = R * k, rc = o.wc / 2 * k, dh = o.dh * k, half = b / 2 + g + a, over = Math.max(7, a * 0.3);
        var cx = lw + Math.max(r, rc) + Math.max(0, W - lw - 2 * Math.max(r, rc) - 22 - a * 0.7 - lf) / 2, yc = 44 + over + half, sh = Math.min(b * 0.8, r * 1.1), xs = cx - r - 24, xb = cx + rc + 10, xe = xb + Math.max(12, a * 0.7), ex = o.e * k, ecx = o.ec * k;
        /* the clevis: two cheeks on their base, the rod eye with the end of the rod, the pin through both */
        P.poly([[cx - ecx, yc - half], [xe, yc - half], [xe, yc + half], [cx - ecx, yc + half], [cx - ecx, yc + b / 2 + g], [xb, yc + b / 2 + g], [xb, yc - b / 2 - g], [cx - ecx, yc - b / 2 - g]], 'hy-port');
        P.path('M' + (cx + ex).toFixed(1) + ' ' + (yc - b / 2).toFixed(1) + 'H' + (cx - r * 0.75).toFixed(1) + 'L' + (cx - r - 6).toFixed(1) + ' ' + (yc - sh / 2).toFixed(1) + 'H' + xs.toFixed(1) + 'q5 ' + (sh / 4).toFixed(1) + ' 0 ' + (sh / 2).toFixed(1) + 't0 ' + (sh / 2).toFixed(1) + 'H' + (cx - r - 6).toFixed(1) + 'L' + (cx - r * 0.75).toFixed(1) + ' ' + (yc + b / 2).toFixed(1) + 'H' + (cx + ex).toFixed(1) + 'Z', 'hy-steel');
        if (dh > d + 1) { P.rect(cx - dh / 2, yc - b / 2, dh, b, 'hy-piston'); }
        P.rect(cx - d / 2, yc - half - over, d, 2 * (half + over), 'hy-rod', 2); P.line(cx, yc - half - over - 8, cx, yc + half + over + 8, 'wd-axis'); P.line(xs - 6, yc, cx - d / 2 - 3, yc, 'wd-axis');
        P.arrow(xe + 2, yc, xe + 44, yc); P.text(xe + 8, yc - 12, t.F, 'fl-ltxt');
        /* the widths on the left, the pin above */
        var x1 = xs - 16, x2 = x1 - la - 14; [yc - half, yc - b / 2 - g].forEach(function (y) { P.ext(cx - ecx - 3, y, x1 - 4, y); }); P.dimV(x1, yc - half, yc - b / 2 - g); P.text(x1 - 7, yc - half + a / 2 + 4, t.a, 'wd-dtxt cd-bg', 'end');
        P.ext(cx - r * 0.75 - 3, yc + b / 2, x2 - 4, yc + b / 2); P.ext(cx - r * 0.75 - 3, yc - b / 2, x2 - 4, yc - b / 2); P.dimV(x2, yc - b / 2, yc + b / 2, t.b);
        var yt = yc - half - over - 16; P.ext(cx - d / 2, yc - half - over - 3, cx - d / 2, yt - 4); P.ext(cx + d / 2, yc - half - over - 3, cx + d / 2, yt - 4); P.dimH(cx - d / 2, cx + d / 2, yt, t.d);
        return U.svg(W, yc + half + over + 14, P, 'The rod eye in its clevis, cut along the pin');
    }
    /* the eye seen along its pin. o: W, d, dh, w, e, flat, t (labels: w, dh, e) */
    function face(o) {
        var W = Math.max(260, o.W || 400), P = new U.Pen(), t = o.t, k = Math.min(150 / o.w, 150 / (o.w / 2 + o.e)), R = o.w / 2 * k, e = o.e * k, dh = o.dh * k / 2, d = o.d * k / 2, cx = W / 2 - 8, cy = 18 + e, nk = Math.min(R * 0.62, dh * 1.15), yb = cy + R + 20;
        if (o.flat) { P.poly([[cx - R, cy - e], [cx + R, cy - e], [cx + R, cy + R * 0.6], [cx + nk, cy + R + 4], [cx + nk, yb], [cx - nk, yb], [cx - nk, cy + R + 4], [cx - R, cy + R * 0.6]], 'hy-steel'); }
        else { var h = Math.sqrt(R * R - nk * nk); P.path('M' + (cx - nk).toFixed(1) + ' ' + yb.toFixed(1) + 'V' + (cy + h).toFixed(1) + 'A' + R.toFixed(1) + ' ' + R.toFixed(1) + ' 0 1 1 ' + (cx + nk).toFixed(1) + ' ' + (cy + h).toFixed(1) + 'V' + yb.toFixed(1) + 'Z', 'hy-steel'); }
        if (dh > d + 1) { P.circle(cx, cy, dh, 'hy-piston'); } P.circle(cx, cy, d, 'hy-rod'); P.line(cx - R - 8, cy, cx + R + 8, cy, 'wd-axis'); P.line(cx, cy - e - 8, cx, yb + 6, 'wd-axis');
        var y1 = yb + 22, y2 = y1 + 28; P.ext(cx - dh, cy, cx - dh, y1 + 4); P.ext(cx + dh, cy, cx + dh, y1 + 4); P.dimH(cx - dh, cx + dh, y1, t.dh, true); P.ext(cx - R, cy, cx - R, y2 + 4); P.ext(cx + R, cy, cx + R, y2 + 4); P.dimH(cx - R, cx + R, y2, t.w, true);
        var xr = cx + R + 22; P.ext(cx + (o.flat ? R + 2 : 4), cy - e, xr + 4, cy - e); P.ext(cx + R + 10, cy, xr + 4, cy); P.dimV(xr, cy - e, cy, t.e, 1);
        return U.svg(W, y2 + 24, P, 'The rod eye seen along its pin');
    }
    window.HYDEYE = { STD: STD, std: std, peak: peak, calc: calc, need: need, draw: draw, face: face };
})();
