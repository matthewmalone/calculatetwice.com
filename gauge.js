/* gauge.js – the Go and No Go Gauge Dimensions and Geometric Position Tolerance pages: the sizes of limit gauges by ISO/R 1938 (DIN 7162),
   by a share of the part tolerance or by the gaugemaker classes of ASME B89.1.5, and the position error of holes and shafts with its bonus.
   Lengths in mm, table values in µm. */
(function () {
    'use strict';
    /* ── Table of ISO/R 1938 for sizes up to 500 mm ── */
    var RG = [3, 6, 10, 18, 30, 50, 80, 120, 180, 250, 315, 400, 500];
    var IT = { 2: [1.2, 1.5, 1.5, 2, 2.5, 2.5, 3, 4, 5, 7, 8, 9, 10], 3: [2, 2.5, 2.5, 3, 4, 4, 5, 6, 8, 10, 12, 13, 15], 4: [3, 4, 4, 5, 6, 7, 8, 10, 12, 14, 16, 18, 20], 5: [4, 5, 6, 8, 9, 11, 13, 15, 18, 20, 23, 25, 27], 7: [10, 12, 15, 18, 21, 25, 30, 35, 40, 46, 52, 57, 63] };
    var Z = { 6: [1, 1.5, 1.5, 2, 2, 2.5, 2.5, 3, 4, 5, 6, 7, 8], 7: [1.5, 2, 2, 2.5, 3, 3.5, 4, 5, 6, 7, 8, 10, 11], 8: [2, 3, 3, 4, 5, 6, 7, 8, 9, 12, 14, 16, 18], 9: [5, 6, 7, 8, 9, 11, 13, 15, 18, 21, 24, 28, 32], 10: [24, 27, 32, 37], 11: [10, 12, 14, 16, 19, 22, 25, 28, 32, 40, 45, 50, 55], 12: [45, 50, 65, 70], 13: [20, 24, 28, 32, 36, 42, 48, 54, 60, 80, 90, 100, 110], 14: [100, 110, 125, 145], 15: [40, 48, 56, 64, 72, 80, 90, 100, 110, 170, 190, 210, 240], 16: [210, 240, 280, 320] };
    var Y = { 6: [1, 1, 1, 1.5, 1.5, 2, 2, 3, 3, 4, 5, 6, 7], 7: [1.5, 1.5, 1.5, 2, 3, 3, 3, 4, 4, 6, 7, 8, 9], 8: [3, 3, 3, 4, 4, 5, 5, 6, 6, 7, 9, 9, 11] }, Y6 = [5, 6, 6, 7];
    /* the safety zone for the uncertainty of measurement, above 180 mm only */
    var A = { 6: [2, 3, 4, 5], 7: [3, 4, 6, 7], 8: [4, 6, 7, 9], 9: [4, 6, 7, 9], 10: [7, 9, 11, 14], 11: [10, 15, 15, 20], 12: [15, 20, 30, 35], 13: [25, 35, 45, 55], 14: [45, 55, 70, 90], 15: [70, 90, 110, 140], 16: [110, 140, 180, 220] };
    function row(d) { for (var i = 0; i < RG.length; i++) { if (d <= RG[i] + 1e-9) { return i; } } return -1; }
    /* the distance z of the Go gauge from the limit of the part, the wear y past that limit, the safety zone a and the gauge tolerance H, in µm. it: grade of the part, 6 to 16 */
    function iso(d, it, hole) {
        var k = row(d); if (k < 0 || it < 6 || it > 16) { return null; }
        var b = k > 8, q = it <= 9 ? it : it % 2 ? it : it === 10 ? 9 : it - 1, s6 = !hole && it === 6;      /* up to 180 mm the grades 9 and 10, 11 and 12, 13 and 14, 15 and 16 share a value of z */
        return { z: s6 ? Z[7][k] : b && Z[it].length === 4 ? Z[it][k - 9] : Z[q][k], y: s6 ? (b ? Y6[k - 9] : Y[7][k]) : Y[it] ? Y[it][k] : 0, a: b ? A[it][k - 9] : 0,
            H: IT[it === 6 ? (hole ? 2 : 3) : it <= 7 ? 3 : it <= 10 ? (hole ? 3 : 4) : it <= 12 ? 5 : 7][k] };
    }
    /* ── Gaugemaker classes, total tolerance in inches, up to the size in inches ── */
    var CLS = ['XX', 'X', 'Y', 'Z', 'ZZ'], MAKER = [[0.825, 0.00002, 0.00004, 0.00007, 0.0001, 0.0002], [1.51, 0.00003, 0.00006, 0.00009, 0.00012, 0.00024], [2.51, 0.00004, 0.00008, 0.00012, 0.00016, 0.00032], [4.51, 0.00005, 0.0001, 0.00015, 0.0002, 0.0004], [6.51, 0.000065, 0.00013, 0.00019, 0.00025, 0.0005], [9.01, 0.00008, 0.00016, 0.00024, 0.00032, 0.00064], [12.01, 0.0001, 0.0002, 0.0003, 0.0004, 0.0008]];
    function maker(d, c) { var r = MAKER.filter(function (q) { return d / 25.4 <= q[0] + 1e-9; })[0]; return r ? r[1 + CLS.indexOf(c)] * 25.4 : NaN; }
    /* the widest class whose tolerance stays within a share of the part tolerance */
    function suggest(d, t) { var o = null; CLS.forEach(function (c) { if (maker(d, c) <= t * (1 + 1e-9)) { o = c; } }); return o; }

    /* ── The gauges for a part between lo and hi. s: { by 'iso' | 'pct' | 'cls', it, g, w (shares of the part tolerance), c } ── */
    function gauges(hole, lo, hi, d, s) {
        var T = hi - lo, go, no, wear, t, w, q;
        if (s.by === 'iso') {
            q = iso(d, s.it, hole); if (!q) { return null; }
            t = q.H / 1000; var c = hole ? lo + q.z / 1000 : hi - q.z / 1000, n = hole ? hi - q.a / 1000 : lo + q.a / 1000;
            go = [c - t / 2, c + t / 2]; no = [n - t / 2, n + t / 2]; wear = hole ? lo - (q.y - q.a) / 1000 : hi + (q.y - q.a) / 1000;
        } else {
            t = s.by === 'pct' ? s.g * T : maker(d, s.c); w = s.w * T; if (!(t > 0)) { return null; }
            go = hole ? [lo + w, lo + w + t] : [hi - w - t, hi - w]; no = hole ? [hi - t, hi] : [lo, lo + t]; wear = hole ? lo : hi;
        }
        return { go: go, no: no, wear: wear, t: t, T: T, q: q };
    }

    /* ── Position ── o: hole, lo, hi (limits of size), t (position tolerance), mod 'rfs' | 'mmc' | 'lmc' ── */
    function boundary(o) {
        var mm = o.hole ? o.lo : o.hi, lm = o.hole ? o.hi : o.lo, s = o.hole ? -1 : 1, T = o.hi - o.lo, r = { mmc: mm, lmc: lm };
        if (o.mod === 'lmc') { r.vc = lm - s * o.t; r.rc = mm + s * (o.t + T); } else { r.vc = mm + s * o.t; r.rc = lm - s * (o.t + (o.mod === 'mmc' ? T : 0)); }
        return r;
    }
    function position(o, f) {
        var dx = f.mx - f.x, dy = f.my - f.y, e = 2 * Math.hypot(dx, dy), b = boundary(o), size = f.d >= o.lo - 1e-9 && f.d <= o.hi + 1e-9;
        /* the bonus: how far the size has moved from the controlled material limit into its tolerance. A size outside its limits has none */
        var bonus = o.mod === 'rfs' || !size ? 0 : Math.max(0, Math.min(o.hi - o.lo, o.mod === 'mmc' ? (o.hole ? f.d - b.mmc : b.mmc - f.d) : (o.hole ? b.lmc - f.d : f.d - b.lmc)));
        return { dx: dx, dy: dy, e: e, size: size, bonus: bonus, tot: o.t + bonus, rest: o.t + bonus - e, ok: size && e <= o.t + bonus + 1e-9 };
    }
    window.GAUGE = { iso: iso, maker: maker, suggest: suggest, CLS: CLS, gauges: gauges, boundary: boundary, position: position };
})();
