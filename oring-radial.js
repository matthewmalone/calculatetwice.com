/* oring-radial.js – an O-ring in a groove round a piston or in the bore round a rod: the ring and groove for a size, the stretch,
   compression, groove fill and extrusion gap at the limits of every size, as fitted, cold, and hot and swollen. mm, MPa, °C.
   Shared code: oring.js for the rings and limits, section-draw.js for the drawings. */
(function () {
    'use strict';
    var R = window.ORING, D = window.SECDRAW, PI = Math.PI;
    var lim = R.lim, scale = R.scale, fit = R.fit;

    /* ── Calculation ── o: rod (false for a piston), app (stat, hyd, pneu), D (bore or rod), hole and shaft (zones), gg (grade of the
       groove diameter), dg (groove diameter or null), b (groove width or null), tb (its tolerance), back (0 to 2), ring (auto, a size
       code or own), cs (section for auto), d1, d2 (own ring), t1, t2 (its tolerances or null), alpha, in and out (expansion of the
       ring, the inner and the outer part), T0, T1, sw (swell in volume, %), sh, p, mat, both, free, gb (gap the back-up ring is rated for, or null) */
    function calc(o) {
        var r = { rod: o.rod }, hole = lim(o.D, o.hole), shaft = lim(o.D, o.shaft), auto = o.ring === 'auto', q;
        r.hole = hole; r.shaft = shaft;
        if (hole.lo - shaft.hi < -1e-9) { return { err: 'The fit chosen has no clearance, so the ' + (o.rod ? 'rod' : 'piston') + ' cannot be assembled. Choose a looser tolerance.', badge: 'No clearance' }; }
        q = auto ? { d2: +o.cs } : o.ring === 'own' ? { d1: o.d1, d2: o.d2, code: '' } : R.byCode(o.ring);
        var X = R.sect(q.d2), d2 = q.d2, range = X[o.app], mid = (range[0] + range[1]) / 2, dyn = o.app !== 'stat', smax = dyn ? 5 : 8;
        r.X = X; r.range = range; r.smax = smax; r.d2 = d2;
        function groove(dg) { return lim(dg, (o.rod ? 'H' : 'h') + o.gg); }
        /* the ring in the groove at a temperature: the limits of its compression, stretch and fill, and the widest gap */
        function state(d1, t1, dg, b, T, sw) {
            var kr = R.swollen(o.alpha, T, sw), ki = R.grow(o.in, T), ko = R.grow(o.out, T), G = groove(dg), t2 = r.t2, x = { T: T };
            var hl = scale(hole, ko), sh = scale(shaft, ki), g = scale(G, o.rod ? ko : ki), out = o.rod ? g : hl, inn = o.rod ? sh : g, seat = o.rod ? sh : g;
            var a = { n: d1 * kr, hi: (d1 + t1) * kr, lo: (d1 - t1) * kr }, c = { n: d2 * kr, hi: (d2 + t2) * kr, lo: (d2 - t2) * kr };
            /* parts free to touch on one side: the groove is deeper there by the clearance on one side and shallower across from it */
            var e1 = o.free ? Math.max(0, hl.hi - sh.lo) / 2 : 0, e0 = o.free ? Math.max(0, o.rod ? hl.hi - sh.hi : hl.lo - sh.lo) / 2 : 0;
            x.cl = hl.lo - sh.hi;                                                  /* least clearance of the parts on the diameter, below 0 when they jam */
            x.t = { n: (out.n - inn.n) / 2, hi: (out.hi - inn.lo) / 2 + e1, lo: (out.lo - inn.hi) / 2 - e0 };
            x.S = { n: (seat.n / a.n - 1) * 100, hi: (seat.hi / a.lo - 1) * 100, lo: (seat.lo / a.hi - 1) * 100 };
            x.w = { n: c.n * (1 - R.thin(x.S.n) / 100), hi: c.hi * (1 - R.thin(x.S.lo) / 100), lo: c.lo * (1 - R.thin(x.S.hi) / 100) };
            x.C = { n: (1 - x.t.n / x.w.n) * 100, hi: (1 - x.t.lo / x.w.hi) * 100, lo: (1 - x.t.hi / x.w.lo) * 100 };
            x.q = x.w.lo - x.t.hi;                                                 /* least compression in mm */
            if (b) {
                var kb = o.rod ? ko : ki, be = b - o.back * r.sb, bot = o.rod ? out : inn, rc = X.r;
                function room(oo, ii, w, dd, q) { return R.volRoom(oo, ii, w * kb) - R.corners(dd, q, o.rod); }
                x.f = { n: 100 * R.volRing(a.n, c.n) / room(out.n, inn.n, be, bot.n, (rc[0] + rc[1]) / 2), hi: 100 * R.volRing(a.hi, c.hi) / room(out.lo, inn.hi, be, o.rod ? bot.lo : bot.hi, rc[1]), lo: 100 * R.volRing(a.lo, c.lo) / room(out.hi, inn.lo, be + o.tb, o.rod ? bot.hi : bot.lo, rc[0]) };
            }
            x.g = Math.max(0, hl.hi - sh.lo) / (o.free ? 1 : 2);
            return x;
        }
        function tolOf(d1) { return o.ring === 'own' && o.t1 !== null ? o.t1 : R.tolD1(d1); }
        r.t2 = o.ring === 'own' && o.t2 !== null ? o.t2 : X.td; r.sb = X.b[1] - X.b[0];
        var sg = o.rod ? 1 : -1;
        /* the groove diameter that sets the range of compression in the middle of the range allowed */
        function best(d1) {
            var lo = 0.5 * d2, hi = 0.999 * d2, i, m, x;
            for (i = 0; i < 40; i++) { m = (lo + hi) / 2; x = state(d1, tolOf(d1), o.D + sg * 2 * m, 0, 20, 0).C; if ((x.hi + x.lo) / 2 > mid) { lo = m; } else { hi = m; } }
            return Math.round((o.D + sg * 2 * lo) * 20) / 20;
        }
        if (auto) {
            /* the standard size that suits the groove best: a piston ring stretched by some 3 %, a rod ring that fills its groove outwards */
            var all = R.ofSection(d2), near = o.rod ? o.D : o.D - 2 * d2 * (1 - mid / 100), cost = function (z) {
                var dg = o.dg === null ? best(z.d1) : o.dg, S = ((o.rod ? o.D : dg) / z.d1 - 1) * 100, I = ((z.d1 + 2 * d2) / dg - 1) * 100, m = z.d1 > 250 ? 3 : 5;
                if (!o.rod) { return S < 0 ? 100 - S : S < 2 ? 4 - 1.5 * S : S <= smax ? Math.abs(S - 3) / 2 : 10 + S; }
                return (S < 0 ? 2 - S : S <= smax ? Math.abs(S - 2.5) / 2 : 10 + S) + (I < 0 ? 100 - I : I > m ? 3 * (I - m) : 0);
            };
            if (near < all[0].d1 * 0.9 || near > all[all.length - 1].d1 * 1.12) { return { err: 'No standard size of this section suits the ' + (o.rod ? 'rod' : 'bore') + '. Choose another section or a user-defined ring.', badge: 'No size' }; }
            q = all.filter(function (z) { return z.d1 > near * 0.72 - 1 && z.d1 < near * 1.14 + 1; }).map(function (z) { return [cost(z), z]; }).reduce(function (a, z) { return z[0] < a[0] ? z : a; })[1];
        }
        r.d1 = q.d1; r.code = q.code || ''; r.t1 = tolOf(q.d1);
        r.dgA = best(q.d1); r.dg = o.dg === null ? r.dgA : o.dg; r.bA = X.b[o.back]; r.b = o.b === null ? r.bA : o.b;
        if (sg * (r.dg - o.D) <= 0) { return { err: o.rod ? 'The groove diameter must be larger than the rod.' : 'The groove diameter must be smaller than the bore.' }; }
        if (r.dg <= 0.5 * d2) { return { err: 'The ring is too thick for this bore. Choose a thinner section.', badge: 'Ring does not fit' }; }
        if (r.b - o.back * r.sb < 0.6 * d2) { return { err: 'The groove is too narrow for the ring' + (o.back ? ' and the back-up rings' : '') + '.', badge: 'Ring does not fit' }; }
        r.G = groove(r.dg);
        /* the usual width, made wider in steps of 0.1 mm where the ring would fill over 85 % of it */
        if (o.b === null) { var bw = r.bA, fw; while (bw < 1.6 * r.bA) { fw = state(r.d1, r.t1, r.dg, bw, 20, 0); if (!(fw.t.lo > 0) || fw.f.hi <= 85) { break; } bw = Math.round(bw * 10 + 1) / 10; } r.wider = bw > r.bA; r.b = r.bA = bw; }
        r.fit = state(r.d1, r.t1, r.dg, r.b, 20, 0); r.cold = state(r.d1, r.t1, r.dg, r.b, o.T0, Math.min(0, o.sw)); r.hot = state(r.d1, r.t1, r.dg, r.b, o.T1, o.sw); r.dry = state(r.d1, r.t1, r.dg, r.b, o.T1, Math.min(0, o.sw));          /* hot before the fluid swells the ring: the least compression at the highest temperature */
        if (r.fit.t.lo <= 0) { return { err: 'The groove has no remaining depth at its limits. Make it deeper.' }; }
        r.g = Math.max(r.fit.g, r.cold.g, r.hot.g); r.gA = R.gapMax(o.sh, o.p, d2, o.mat);
        r.cl = Math.min(r.cold.cl, r.hot.cl); r.jamT = r.cold.cl <= r.hot.cl ? o.T0 : o.T1;
        r.od = r.d1 + 2 * d2; r.I = (r.od / r.dg - 1) * 100; r.Imax = r.d1 > 250 ? 3 : 5;       /* the ring outside against the groove round a rod */
        r.tz = [X.z[0], X.z[1]]; r.pb = 40;                                        /* MPa, general limit of a static O-ring with back-up rings */
        /* ── Checks ── [key, 1 pass, 0 note, −1 fail] */
        var c = r.fit.C, eps = 0.05, m = R.RUBBER[o.mat];
        r.ck = { lo: c.lo >= range[0] - eps ? 1 : c.lo >= range[0] - 3 ? 0 : -1, hi: c.hi <= range[1] + eps ? 1 : c.hi <= range[1] + 3 ? 0 : -1, hh: r.hot.C.hi <= range[1] + eps ? 1 : 0,
            S: r.fit.S.n > smax + (r.d1 < 20 ? 7 : 2) ? -1 : r.fit.S.n > smax + eps ? 0 : o.rod ? 1 : r.fit.S.n < 0 ? -1 : r.fit.S.n < 2 - eps ? 0 : 1,
            I: !o.rod ? 1 : r.I < 0 ? -1 : r.I <= r.Imax + eps ? 1 : r.d1 < 20 || r.I <= r.Imax + 2 ? 0 : -1,
            f: r.fit.f.hi <= 85 + 1e-9 ? 1 : -1, fh: r.hot.f.hi <= 95 + 1e-9 ? 1 : -1, cold: r.cold.q <= 0 ? -1 : r.cold.q < 0.18 ? 0 : 1, dry: r.dry.q <= 0 ? -1 : r.dry.q < 0.18 ? 0 : 1,
            g: r.g <= r.gA + 1e-6 ? 1 : !o.back ? -1 : o.gb ? r.g <= o.gb + 1e-9 ? 1 : -1 : o.p > r.pb ? -1 : 0, side: o.back === 1 && o.both ? -1 : 1, cl: r.cl > -1e-6 ? 1 : dyn ? -1 : 0, T: m && (o.T0 < m[2] || o.T1 > m[3]) ? 0 : 1 };
        var vals = Object.keys(r.ck).map(function (k) { return r.ck[k]; });
        r.level = Math.min.apply(null, vals);
        return r;
    }

    /* ── Drawings ── */
    /* piston and bore, or rod and housing, in section. V: r, D, right (pressure from the right), both, W, lab {hole, shaft, dg, p} */
    function assembly(V) {
        var P = new D.Pen(), r = V.r, Dm = V.D, big = r.rod ? r.dg : Dm, k = 142 / big, ro = Dm / 2 * k, rg = r.dg / 2 * k, B = Math.max(5, r.b * k), gd = Math.max(4, Math.abs(ro - rg)), L = 92, x0 = (L - B) / 2, wall = 14, cl = 1.4, xe = L;
        if (r.rod) { rg = ro + gd; } else { rg = ro - gd; }
        [-1, 1].forEach(function (u) {
            if (r.rod) { P.poly([[0, u * (ro + cl)], [x0, u * (ro + cl)], [x0, u * rg], [x0 + B, u * rg], [x0 + B, u * (ro + cl)], [L, u * (ro + cl)], [L, u * (rg + wall)], [0, u * (rg + wall)]], 'sd-hub'); }
            else { P.box(-34, u * ro, L + 20, u * (ro + wall), 'sd-hub'); }
        });
        if (r.rod) { P.box(-30, -ro, L + 24, ro, 'wd-part'); xe = L + 24; }
        else { var c = ro - cl; P.poly([[0, -c], [x0, -c], [x0, -rg], [x0 + B, -rg], [x0 + B, -c], [L, -c], [L, c], [x0 + B, c], [x0 + B, rg], [x0, rg], [x0, c], [0, c]], 'wd-part'); xe = L + 20; }
        [-1, 1].forEach(function (u) { var w = Math.min(B, gd * 1.25); P.box(V.right ? x0 : x0 + B - w, u * ro, V.right ? x0 + w : x0 + B, u * rg, 'kj-key', 'The O-ring', gd / 2); });
        P.line(-40, 0, xe + 6, 0, 'wd-axis');
        var yp = r.rod ? -(rg + wall * 0.62) : -ro * 0.45;
        if (!V.right || V.both) { P.arrow(-32, yp, -3, yp); P.label(-18, yp - 7, V.lab.p, 'wd-ltxt', 'middle'); }
        if (V.right || V.both) { var xr = L + (r.rod ? 30 : 32); P.arrow(xr, yp, L + 3, yp); P.label(xr - 12, yp - 7, V.lab.p, 'wd-ltxt', 'middle'); }
        var a = r.rod ? [[ro, V.lab.shaft, xe], [ro + cl, V.lab.hole, L], [rg, V.lab.dg, x0 + B]] : [[rg, V.lab.dg, x0 + B], [ro - cl, V.lab.shaft, L], [ro, V.lab.hole, xe]];
        a.forEach(function (q, i) { P.dimV(xe + 22 + i * 37, -q[0], q[0], q[2], fit(q[1], 2 * q[0])); });
        return P.svg(r.rod ? 'The rod in its housing, in section, with the O-ring in the bore' : 'The piston in its bore, in section, with the O-ring', V.W);
    }
    /* the groove enlarged. V: r, back, right, both, W, lab {b, t, g, p} */
    function gland(V) {
        var P = new D.Pen(), r = V.r, X = V.right ? function (x) { return -x; } : function (x) { return x; }, s = r.rod ? -1 : 1;
        function Y(y) { return s * y; }
        var k = 176 / r.b, B = 176, t = r.fit.t.n * k, g = Math.max(3, Math.min(r.g * k, 0.25 * t)), yl = -(t - g), yc = -t, ln = 44, ch = 44, dp = 26, wl = 20, sb = r.sb * k, nb = V.back, xR = B + ln + (V.both ? ch : 0);
        var w = Math.min(R.squeezedWidth(PI / 4 * Math.pow(r.fit.w.n * k, 2), t), B - nb * sb), xr = B - (nb ? sb : 0), xl = xr - w;
        function poly(pts, cls, open, tip) { P.poly(pts.map(function (q) { return [X(q[0]), Y(q[1])]; }), cls, open, tip); }
        /* what the pressure reaches: the room before the part, the gap and the groove up to the ring */
        poly([[-ln - ch, yc], [xl + t / 2, yc], [xl + t / 2, 0], [0, 0], [0, yl], [-ln, yl], [-ln, dp], [-ln - ch, dp]], 'hy-press');
        poly([[-ln - ch, yc], [xR, yc], [xR, yc - wl], [-ln - ch, yc - wl]], r.rod ? 'wd-part wd-cutface' : 'sd-hub wd-cutface'); poly([[-ln - ch, yc], [xR, yc]], 'kj-edge', true);
        var cls = r.rod ? 'sd-hub wd-cutface' : 'wd-part wd-cutface', top = [[-ln, yl], [0, yl], [0, 0], [B, 0], [B, yl], [B + ln, yl]];
        poly(top.concat([[B + ln, dp], [-ln, dp]]), cls); poly([[-ln, dp]].concat(top, V.both ? [[B + ln, dp]] : []), 'kj-edge', true);
        if (!V.both) { P.brk(X(B + ln), Y(yl), X(B + ln), Y(dp)); }
        P.line(X(-ln), Y(dp), X(B + ln), Y(dp), 'sd-break'); P.line(X(-ln - ch), Y(yc - wl), X(xR), Y(yc - wl), 'sd-break');
        P.box(X(xl), 0, X(xr), Y(yc), 'kj-bore', null, t / 2);                      /* so that the tint of the pressure does not show through */
        P.box(X(xl), 0, X(xr), Y(yc), 'kj-key', 'The O-ring, pressed between the groove and the ' + (r.rod ? 'rod' : 'bore'), t / 2);
        [[B - sb, B], [0, sb]].slice(0, nb).forEach(function (q) { P.box(X(q[0]), 0, X(q[1]), Y(yc), 'kj-bore'); P.box(X(q[0]), 0, X(q[1]), Y(yc), 'or-back', 'Back-up ring'); });
        var yp = Y((yl + dp) / 2 + 6); P.arrow(X(-ln - ch + 4), yp, X(-ln - 3), yp); P.label(X(-ln - ch / 2), yp - 7, V.lab.p, 'wd-ltxt', 'middle');
        if (V.both) { P.arrow(X(xR - 4), yp, X(B + ln + 3), yp); P.label(X(xR - ch / 2), yp - 7, V.lab.p, 'wd-ltxt', 'middle'); }
        P.dimH(X(0), X(B), 0, Y(dp) + s * (s > 0 ? 28 : 14), V.lab.b);
        P.dimV(X(xR + 20), Y(0), Y(yc), [X(B), X(xR)], V.lab.t);
        P.dimV(X(-ln - ch - 14), Y(yl), Y(yc), [X(-ln), X(-ln - ch)], V.lab.g);
        return P.svg('The groove enlarged, with the O-ring pressed in it', V.W);
    }
    window.ORADIAL = { calc: calc, assembly: assembly, gland: gland };
})();
