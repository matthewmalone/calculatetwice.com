/* oring-axial.js – an O-ring in a groove in a flat face, under pressure from inside or outside the ring: the ring and groove for a
   diameter, the fit of the ring, its compression and the groove fill at the limits of every size, as fitted, cold, and hot and
   swollen. mm, MPa, °C. Shared code: oring.js for the rings and limits, section-draw.js for the drawings. */
(function () {
    'use strict';
    var R = window.ORING, D = window.SECDRAW, PI = Math.PI, lim = R.lim, scale = R.scale, fit = R.fit;

    /* ── Calculation ── o: ext (pressure from outside), D (outside diameter of the groove, or its inside diameter with pressure from
       outside, null to suit the ring), gg (grade of its tolerance), b, h (width and depth, null for ISO 3601-2), tb, th (their
       tolerances, upwards), gas, ring (auto, a size code or own), cs (section for auto), d1, d2, t1, t2 (own ring), alpha, am
       (expansion of the ring and of the grooved part), T0, T1, sw (swell in volume, %), sh, p, mat, gap (between the faces) */
    function calc(o) {
        var r = { ext: o.ext }, auto = o.ring === 'auto', q, X, d2;
        if (auto && o.D === null) { return { err: 'Enter the diameter of the groove, or choose an O-ring for the groove to suit.', badge: 'Check the inputs' }; }
        q = auto ? { d2: +o.cs } : o.ring === 'own' ? { d1: o.d1, d2: o.d2, code: '' } : R.byCode(o.ring);
        d2 = q.d2; X = R.sect(d2); r.X = X; r.d2 = d2; r.range = X.face;
        if (auto) {
            /* the standard size whose outside is as large as the groove, or a little larger, or with pressure from outside the one stretched by about 1 % */
            var all = R.ofSection(d2), over = function (z) { return o.ext ? (o.D / z.d1 - 1) * 100 : ((z.d1 + 2 * d2) / o.D - 1) * 100; }, cost = function (z) { var v = over(z); return v < 0 ? 5 - 4 * v : o.ext ? Math.abs(v - 1) : v; };
            q = all.reduce(function (a, z) { return cost(z) < cost(a) ? z : a; });
            if (Math.abs(over(q)) > 9) { return { err: 'No standard size of this section suits the groove. Choose another section or a user-defined ring.', badge: 'No size' }; }
        }
        r.d1 = q.d1; r.code = q.code || ''; r.od = r.d1 + 2 * d2;
        r.t1 = o.ring === 'own' && o.t1 !== null ? o.t1 : R.tolD1(r.d1); r.t2 = o.ring === 'own' && o.t2 !== null ? o.t2 : X.td;
        r.DA = Math.round((o.ext ? Math.min(r.d1 * 1.01, r.d1 + 1.52) : r.od) * 20) / 20; r.D = o.D === null ? r.DA : o.D;
        r.bA = o.gas ? X.bg : X.bl; r.b = o.b === null ? r.bA : o.b; r.hA = X.h; r.h = o.h === null ? r.hA : o.h;
        if (r.h >= d2 - r.t2) { return { err: 'The groove depth equals the ring section, so the ring is not compressed.', badge: 'No compression' }; }
        if (r.b < 0.8 * d2) { return { err: 'The groove is too narrow for the ring.', badge: 'Ring does not fit' }; }
        if (!o.ext && r.D - 2 * r.b <= 0) { return { err: 'No face remains inside the groove. Make its diameter larger.' }; }
        r.G = lim(r.D, (o.ext ? 'h' : 'H') + o.gg); r.d0 = o.ext ? r.D + 2 * r.b : r.D - 2 * r.b;       /* the diameter of the other wall */
        function state(T, sw) {
            var kr = R.swollen(o.alpha, T, sw), kf = R.grow(o.am, T), G = scale(r.G, kf), x = { T: T };
            var a = { n: r.d1 * kr, hi: (r.d1 + r.t1) * kr, lo: (r.d1 - r.t1) * kr }, c = { n: d2 * kr, hi: (d2 + r.t2) * kr, lo: (d2 - r.t2) * kr };
            x.h = { n: r.h * kf, hi: (r.h + o.th) * kf + o.gap, lo: r.h * kf };       /* the cover lifts by the gap at most */
            /* stretch of the inside diameter once the ring lies against the wall the pressure pushes it to. Negative when it is pressed smaller */
            x.S = o.ext ? { n: (G.n / a.n - 1) * 100, hi: (G.hi / a.lo - 1) * 100, lo: (G.lo / a.hi - 1) * 100 }
                : { n: ((G.n - 2 * c.n) / a.n - 1) * 100, hi: ((G.hi - 2 * c.lo) / a.lo - 1) * 100, lo: ((G.lo - 2 * c.hi) / a.hi - 1) * 100 };
            x.w = { n: c.n * (1 - R.thin(x.S.n) / 100), hi: c.hi * (1 - R.thin(x.S.lo) / 100), lo: c.lo * (1 - R.thin(x.S.hi) / 100) };
            x.C = { n: (1 - x.h.n / x.w.n) * 100, hi: (1 - x.h.lo / x.w.hi) * 100, lo: (1 - x.h.hi / x.w.lo) * 100 };
            x.q = x.w.lo - x.h.hi;
            function room(Dw, b, h, q) { var Di = o.ext ? Dw + 2 * b : Dw - 2 * b; return R.volRoom(Dw * kf, Di * kf, h * kf) - R.cornersFace((Dw + Di) / 2, q); }
            x.f = { n: 100 * R.volRing(a.n, c.n) / room(r.D, r.b, r.h, (X.r[0] + X.r[1]) / 2), hi: 100 * R.volRing(a.hi, c.hi) / room(r.G.lo, r.b, r.h, X.r[1]), lo: 100 * R.volRing(a.lo, c.lo) / room(r.G.hi, r.b + o.tb, r.h + o.th, X.r[0]) };
            return x;
        }
        /* the usual width, made wider in steps of 0.1 mm where the ring would fill over 85 % of it */
        if (o.b === null) { var b0 = r.bA; while (r.b < 1.6 * b0 && state(20, 0).f.hi > 85 && (o.ext || r.D - 2 * r.b > 0.4)) { r.b = Math.round(r.b * 10 + 1) / 10; } r.wider = r.b > b0; r.bA = r.b; r.d0 = o.ext ? r.D + 2 * r.b : r.D - 2 * r.b; }
        r.fit = state(20, 0); r.cold = state(o.T0, Math.min(0, o.sw)); r.hot = state(o.T1, o.sw); r.dry = state(o.T1, Math.min(0, o.sw));          /* hot before the fluid swells the ring */
        r.I = (r.od / r.D - 1) * 100;                                                /* outside of the ring over the groove, for pressure from inside */
        r.v = o.ext ? r.fit.S.n : r.I; r.gA = R.gapMax(o.sh, o.p, d2, o.mat);
        /* ── Checks ── [key, 1 pass, 0 note, −1 fail] */
        var c = r.fit.C, eps = 0.05, m = R.RUBBER[o.mat], g = r.range;
        r.ck = { lo: c.lo >= g[0] - eps ? 1 : c.lo >= g[0] - 3 ? 0 : -1, hi: c.hi <= g[1] + eps ? 1 : c.hi <= g[1] + 3 ? 0 : -1, hh: r.hot.C.hi <= g[1] + eps ? 1 : 0,
            v: r.v < -1 || r.v > 5 ? -1 : r.v < -0.1 || r.v > 3 + eps ? 0 : 1, f: r.fit.f.hi <= 85 + 1e-9 ? 1 : -1, fh: r.hot.f.hi <= 95 + 1e-9 ? 1 : -1,
            cold: r.cold.q <= 0 ? -1 : r.cold.q < 0.18 ? 0 : 1, dry: r.dry.q <= 0 ? -1 : r.dry.q < 0.18 ? 0 : 1, g: o.gap <= r.gA + 1e-6 ? 1 : -1, T: m && (o.T0 < m[2] || o.T1 > m[3]) ? 0 : 1 };
        r.level = Math.min.apply(null, Object.keys(r.ck).map(function (k) { return r.ck[k]; }));
        return r;
    }

    /* ── Drawings ── */
    /* the flange and cover in section. V: r, gap, W, lab {D, d0, p} */
    function assembly(V) {
        var P = new D.Pen(), r = V.r, big = Math.max(r.D, r.d0), sm = Math.min(r.D, r.d0), k = 128 / big, ro = big / 2 * k, ri = sm / 2 * k, B = ro - ri, gd = Math.max(5, r.h * k), hf = 46, hc = 17, rf = ro + 20, rb = Math.max(8, Math.min(ri - 12, ri * 0.72)), w = Math.min(B, gd * 1.3);
        if (ri - rb < 4) { rb = ri * 0.5; }
        [-1, 1].forEach(function (u) {
            P.poly([[u * rb, 0], [u * ri, 0], [u * ri, gd], [u * ro, gd], [u * ro, 0], [u * rf, 0], [u * rf, hf], [u * rb, hf]], 'wd-part');
            var xa = V.r.ext ? ri : ro - w; P.box(u * xa, 0, u * (xa + w), gd, 'kj-key', 'The O-ring', gd / 2);
        });
        P.box(-rf, -hc, rf, 0, 'sd-hub', 'The cover');
        P.line(-rb, hf, rb, hf, 'wd-ext'); P.line(0, -hc - 8, 0, hf + 8, 'wd-axis');
        if (r.ext) { P.arrow(-rf - 34, 0, -rf - 3, 0); P.arrow(rf + 34, 0, rf + 3, 0); P.label(-rf - 20, -7, V.lab.p, 'wd-ltxt', 'middle'); P.label(rf + 20, -7, V.lab.p, 'wd-ltxt', 'middle'); }
        else { var xp = Math.min(rb * 0.55, rb - 4); [-1, 1].forEach(function (u) { P.arrow(u * xp, hf + 14, u * xp, 4); }); P.label(xp + 8, hf + 16, V.lab.p, 'wd-ltxt'); }
        var a = r.ext ? [[ri, V.lab.D], [ro, V.lab.d0]] : [[ri, V.lab.d0], [ro, V.lab.D]], last = -hc - 8;
        a.forEach(function (q) { last -= typeof q[1] === 'string' ? 20 : 27; P.dimH(-q[0], q[0], -hc, last, fit(q[1], 2 * q[0])); });
        return P.svg('The flange with its groove and the cover, in section', V.W);
    }
    /* the groove enlarged, the axis on the left. V: r, gap, W, lab {b, h, g, p, axis} */
    function gland(V) {
        var P = new D.Pen(), r = V.r, X = r.ext ? function (x) { return -x; } : function (x) { return x; };
        var k = 170 / r.b, B = 170, h = r.h * k, g = V.gap > 0 ? Math.max(3, Math.min(V.gap * k, 0.3 * h)) : 0, t = h + g, ln = 44, ch = 44, dp = 26, wl = 22, xR = B + ln;
        var w = Math.min(R.squeezedWidth(PI / 4 * Math.pow(r.fit.w.n * k, 2), t), B), xl = B - w;
        function poly(pts, cls, open, tip) { P.poly(pts.map(function (q) { return [X(q[0]), q[1]]; }), cls, open, tip); }
        /* the groove bottom is at 0, the flange face at −h, the cover at −t. The pressure comes from the left here and is turned round for pressure from outside */
        poly([[-ln - ch, -t], [xl + t / 2, -t], [xl + t / 2, 0], [0, 0], [0, -h], [-ln, -h], [-ln, dp], [-ln - ch, dp]], 'hy-press');
        poly([[-ln - (r.ext ? 0 : ch), -t], [xR, -t], [xR, -t - wl], [-ln - (r.ext ? 0 : ch), -t - wl]], 'sd-hub wd-cutface'); poly([[-ln - (r.ext ? 0 : ch), -t], [xR, -t]], 'kj-edge', true);
        var top = [[-ln, -h], [0, -h], [0, 0], [B, 0], [B, -h], [xR, -h]];
        poly(top.concat([[xR, dp], [-ln, dp]]), 'wd-part wd-cutface'); poly([[-ln, dp]].concat(top), 'kj-edge', true);
        P.brk(X(xR), -h, X(xR), dp); P.line(X(-ln), dp, X(xR), dp, 'sd-break'); P.line(X(-ln - (r.ext ? 0 : ch)), -t - wl, X(xR), -t - wl, 'sd-break'); if (r.ext) { P.line(X(-ln), -t - wl, X(-ln), -t, 'kj-edge'); }
        P.box(X(xl), 0, X(B), -t, 'kj-bore', null, t / 2); P.box(X(xl), 0, X(B), -t, 'kj-key', 'The O-ring, pressed between the groove and the cover', t / 2);
        var yp = (-h + dp) / 2 + 6; P.arrow(X(-ln - ch + 4), yp, X(-ln - 3), yp); P.label(X(-ln - ch / 2), yp - 7, V.lab.p, 'wd-ltxt', 'middle');
        P.dimH(X(0), X(B), 0, dp + 28, V.lab.b); P.dimV(X(xR + 20), 0, -h, [X(B), X(xR)], V.lab.h);
        if (g) { P.dimV(X(-ln - ch - 14), -h, -t, [X(-ln), X(-ln - ch)], V.lab.g); }
        var ax = r.ext ? X(xR + 20) - 30 - D.width(V.lab.h) * 0.3 : X(-ln - ch) - (g ? 26 + D.width(V.lab.g) : 16);
        P.line(ax, -t - wl - 6, ax, dp + 6, 'wd-axis'); P.label(ax, dp + 20, V.lab.axis, null, 'middle');
        return P.svg('The groove enlarged, with the O-ring pressed in it', V.W);
    }
    window.OAXIAL = { calc: calc, assembly: assembly, gland: gland };
})();
