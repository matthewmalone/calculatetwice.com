/* e-clip.js – E-clips to DIN 6799 in the groove of a shaft: the clips that fit a shaft, the axial load of the groove and of the clip,
   and the face view of the clip. mm, N, MPa, rpm. Shared code: section-draw.js, retaining-ring.js for the sections and materials. */
(function () {
    'use strict';
    var PI = Math.PI, D = window.SECDRAW;
    /* ── Data ── DIN 6799: groove diameter d2 and its lower deviation, shaft from and to, clip thickness s, opening a, groove width m and
       its upper deviation, least shoulder n, outside diameter d3 of the clip when fitted, groove load FN in kN for a yield strength of
       200 MPa on the shaft d1, clip load FR in kN against a sharp corner, chamfer g and clip load FRg in kN with it, lifting speed in rpm */
    var CLIPS = [
        [0.8, -0.04, 1, 1.4, 0.2, 0.58, 0.24, 0.04, 0.4, 2.25, 0.03, 1.2, 0.08, 0.3, 0.04, 50000], [1.2, -0.06, 1.4, 2, 0.3, 1.01, 0.34, 0.04, 0.6, 3.25, 0.04, 1.5, 0.12, 0.4, 0.06, 47000],
        [1.5, -0.06, 2, 2.5, 0.4, 1.28, 0.44, 0.04, 0.8, 4.25, 0.07, 2, 0.22, 0.6, 0.11, 43000], [1.9, -0.06, 2.5, 3, 0.5, 1.61, 0.54, 0.05, 1, 4.8, 0.1, 2.5, 0.35, 0.7, 0.17, 40000],
        [2.3, -0.06, 3, 4, 0.6, 1.94, 0.64, 0.05, 1, 6.3, 0.15, 3, 0.5, 0.9, 0.24, 38000], [3.2, -0.075, 4, 5, 0.6, 2.7, 0.64, 0.05, 1, 7.3, 0.22, 4, 0.65, 0.9, 0.32, 35000],
        [4, -0.075, 5, 7, 0.7, 3.34, 0.74, 0.05, 1.2, 9.3, 0.25, 5, 0.95, 1, 0.47, 32000], [5, -0.075, 6, 8, 0.7, 4.11, 0.74, 0.05, 1.2, 11.3, 0.9, 7, 1.15, 1, 0.6, 28000],
        [6, -0.075, 7, 9, 0.7, 5.26, 0.74, 0.05, 1.2, 12.3, 1.1, 8, 1.35, 1.1, 0.7, 25000], [7, -0.09, 8, 11, 0.9, 5.84, 0.94, 0.05, 1.5, 14.3, 1.25, 9, 1.8, 1.3, 1, 22000],
        [8, -0.09, 9, 12, 1, 6.52, 1.05, 0.08, 1.8, 16.3, 1.42, 10, 2.5, 1.5, 1.25, 20000], [9, -0.09, 10, 14, 1.1, 7.63, 1.15, 0.08, 2, 18.8, 1.6, 11, 3, 1.6, 1.5, 17000],
        [10, -0.09, 11, 15, 1.2, 8.32, 1.25, 0.08, 2, 20.4, 1.7, 12, 3.5, 1.8, 1.75, 15000], [12, -0.11, 13, 18, 1.3, 10.45, 1.35, 0.08, 2.5, 23.4, 3.1, 15, 4.7, 1.9, 2.3, 13000],
        [15, -0.11, 16, 24, 1.5, 12.61, 1.55, 0.08, 3, 29.4, 7, 20, 7.8, 2.2, 3.3, 11000], [19, -0.13, 20, 31, 1.75, 15.92, 1.8, 0.08, 3.5, 37.6, 10, 25, 11, 2.5, 3.6, 7600],
        [24, -0.13, 25, 38, 2, 21.88, 2.05, 0.08, 4, 44.6, 13, 30, 15, 3, 4, 5500], [30, -0.13, 32, 42, 2.5, 25.8, 2.55, 0.08, 4.5, 52.6, 16.5, 36, 23, 3.5, 5.3, 4200]
    ].map(function (r) { return { d2: r[0], td: r[1], lo: r[2], hi: r[3], s: r[4], a: r[5], m: r[6], tm: r[7], n: r[8], d3: r[9], FN: r[10] * 1000, dr: r[11], FR: r[12] * 1000, g: r[13], FRg: r[14] * 1000, rpm: r[15],
        ts: r[4] < 0.95 ? 0.02 : 0.03, ta: r[0] < 3.9 ? 0.04 : r[0] < 7.5 ? 0.048 : r[0] < 11 ? 0.058 : r[0] < 20 ? 0.07 : 0.084 }; });      /* tolerances of the thickness and of the opening, above and below */
    var MATS = [['Spring steel C67S or C75S', 210000, 7850], ['Stainless spring steel 1.4122', 210000, 7700], ['Stainless steel 1.4310', 185000, 7900], ['Tin bronze CuSn8', 115000, 8800]];

    /* the groove load of a clip on a shaft d1 in a material of yield strength Re: in proportion to the depth of the groove */
    function groove(c, d1, d2, Re) { return c.FN * (d1 - d2) / (c.dr - c.d2) * Re / 200; }
    /* the clip load with a chamfer or radius g on the part, never over that against a sharp corner */
    function clip(c, g, kE) { return Math.min(c.FR, g > 0 ? c.FRg * c.g / g : c.FR) * kE; }
    function fine(v, a) { var D = window.SECDRAW, d = window.CORE.units === 'imp' ? 4 : 3; while (d < 7 && a.some(function (x) { return D.len(x, d) === D.len(v, d); })) { d++; } return D.len(v, d) + ' ' + window.CORE.unit('len'); }
    function V(v) { return window.SECDRAW.len(v, window.CORE.units === 'imp' ? 4 : 3) + ' ' + window.CORE.unit('len'); }
    function fits(d1) { return CLIPS.filter(function (c) { return d1 >= c.lo - 1e-9 && d1 <= c.hi + 1e-9; }); }

    /* o: d1, i (index of the clip, null for automatic), d2, m, n (null for DIN 6799), g (0 for a sharp corner, null for DIN 6799), Re, E, rho, F, sf, rpm */
    function calc(o) {
        var L = fits(o.d1), r = {}, c;
        if (o.i === null) {
            if (!L.length) { return { err: 'DIN 6799 has no clip for this shaft. It covers shafts of 1 mm to 42 mm.', badge: 'No size' }; }
            c = L.reduce(function (a, b) { return Math.abs(b.dr - o.d1) < Math.abs(a.dr - o.d1) - 1e-9 ? b : a; });
        } else { c = CLIPS[o.i]; }
        r.c = c; r.fits = L; r.d2 = o.d2 === null ? c.d2 : o.d2; r.m = o.m === null ? c.m : o.m; r.n = o.n === null ? c.n : o.n; r.g = o.g === null ? c.g : o.g;
        if (r.d2 >= o.d1) { return { err: 'The groove must be smaller than the shaft.' }; }
        if (r.m < c.s) { return { err: 'The groove is narrower than the clip is thick.', badge: 'Clip does not fit' }; }
        /* the clip holds only while its opening is narrower than the groove. Its grip and loads apply to the groove of the standard */
        if (r.d2 <= c.a + c.ta) { return { err: 'The clip is not held in this groove. The opening of the clip can be as wide as ' + V(c.a + c.ta) + ', and the groove diameter is ' + V(r.d2) + '.', badge: 'Clip not held' }; }
        if (r.d2 > c.d2 + 1e-6 || r.d2 < c.d2 + c.td - 1e-6) { return { err: 'The groove diameter ' + fine(r.d2, [c.d2, c.d2 + c.td]) + ' is outside the ' + V(c.d2 + c.td) + ' to ' + V(c.d2) + ' of DIN 6799 for this clip, so its grip and load capacity are not verified.', badge: 'Groove not to DIN 6799' }; }
        r.t = (o.d1 - r.d2) / 2; r.play = [r.m - c.s - c.ts, r.m + c.tm - c.s + c.ts];                /* along the axis, least and most. Below 0 the thickest clip does not enter the groove */
        r.kE = o.E / 210000;
        r.FN = groove(c, o.d1, r.d2, o.Re); r.FC = clip(c, r.g, r.kE); r.FR = c.FR * r.kE;
        r.cap = Math.min(r.FN, r.FC); r.gov = r.FN <= r.FC ? 'groove' : 'clip'; r.S = o.F > 0 ? r.cap / o.F : Infinity; r.per = r.cap / o.sf;
        r.nL = c.rpm * Math.sqrt(r.kE * 7850 / o.rho);
        /* checks: 1 pass, 0 note, −1 fail */
        r.ck = { N: r.FN >= o.F * o.sf * (1 - 1e-9) ? 1 : -1, C: r.FC >= o.F * o.sf * (1 - 1e-9) ? 1 : -1, d: o.d1 >= c.lo - 1e-9 && o.d1 <= c.hi + 1e-9 ? 1 : -1, d2: 1,
            m: r.play[0] < -1e-9 ? -1 : r.m >= c.m - 1e-9 ? 1 : 0, n: r.n >= c.n - 1e-9 ? 1 : -1, v: o.rpm <= r.nL ? 1 : -1 };
        r.level = Math.min.apply(null, Object.keys(r.ck).map(function (k) { return r.ck[k]; }));
        return r;
    }

    /* the clip in its groove seen along the axis: a band of even width, a tooth at the back and two jaws. It bears on the groove with the end of the tooth
       and with the jaws, which close under the middle of the shaft to the opening a and then flare to round tips. V: c, d1, d2, W, lab {a, d3, d2} */
    function face(V) {
        var P = new D.Pen(), c = V.c, k = 84 / (c.d3 / 2), Ro = 84, Ri = c.d2 / 2 * k, r1 = V.d1 / 2 * k, h = Math.min(c.a / 2 * k, Ri * 0.95), yc = Math.sqrt(Ri * Ri - h * h), Rw = Ri + (Ro - Ri) * 0.6, pts = [];
        /* the right half, from the top round the outside, the tip, the jaw, the window and the tooth. x to the right, y down */
        function arc(r, a, b) { var n = Math.max(2, Math.ceil(Math.abs(b - a) / 0.06)); for (var j = 0; j <= n; j++) { var p = a + (b - a) * j / n; pts.push([r * Math.sin(p), r * Math.cos(p)]); } }      /* p from straight down */
        function bez(a, b, c1, d) { for (var j = 1; j <= 12; j++) { var t = j / 12, w = 1 - t; pts.push([0, 1].map(function (m) { return w * w * w * a[m] + 3 * w * w * t * b[m] + 3 * w * t * t * c1[m] + t * t * t * d[m]; })); } }
        function turn(a, b, d) { for (var j = 1; j <= 7; j++) { var t = j / 7, w = 1 - t; pts.push([0, 1].map(function (m) { return w * w * a[m] + 2 * w * t * b[m] + t * t * d[m]; })); } }
        var yt = Math.max(0.6 * Ro, yc + 0.12 * Ro), F = [h + (yt - yc) * 0.24, yt], O = [Ro * Math.sin(Math.acos(0.62)), 0.62 * Ro], f = Math.min(6, 0.3 * (Rw - Ri));
        arc(Ro, PI, Math.acos(0.62)); bez(O, [O[0] - 0.1 * Ro, O[1] + 0.125 * Ro], [F[0] + 0.03 * Ro, yt + 0.13 * Ro], F); pts.push([h, yc]);
        arc(Ri, Math.asin(h / Ri), PI / 2);                                         /* the jaw on the groove, up to the middle of the shaft */
        var A = [Rw - f, 0], pa = PI / 2 + f / Rw; pts.push(A); turn(A, [Rw, 0], [Rw * Math.sin(pa), Rw * Math.cos(pa)]);
        /* the side of the tooth, leaning outwards to its root */
        var wt = Math.max(0.3 * Ri, 5), T = [wt, -Math.sqrt(Ri * Ri - wt * wt)], v = [0.36, -0.933], m = T[0] * v[0] + T[1] * v[1], L = -m + Math.sqrt(m * m - (Ri * Ri - Rw * Rw)), B = [T[0] + v[0] * L, T[1] + v[1] * L], pb = PI - Math.atan2(B[0], -B[1]), f2 = Math.min(f * 1.4, 0.7 * L);
        arc(Rw, pa, pb - f2 / Rw); turn(pts[pts.length - 1], B, [B[0] - v[0] * f2, B[1] - v[1] * f2]); arc(Ri, PI - Math.asin(wt / Ri), PI);
        P.circle(0, 0, Ri, 'wd-part'); P.poly(pts.concat(pts.slice().reverse().map(function (q) { return [-q[0], q[1]]; })), 'rg-ring', false, 'The E-clip');
        P.circle(0, 0, r1, 'kj-disc'); P.line(-9, 0, 9, 0, 'wd-axis'); P.line(0, -9, 0, 9, 'wd-axis');
        P.dimH(-h, h, yc, Ro + 10, V.lab.a); P.dimH(-Ro, Ro, 0, -Ro - 20, V.lab.d3);
        return P.svg('The E-clip in its groove seen along the axis', V.W);
    }
    window.ECLIP = { CLIPS: CLIPS, MATS: MATS, groove: groove, clip: clip, fits: fits, calc: calc, face: face };
})();
