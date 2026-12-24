/* thread.js – screw threads: ISO metric (ISO 68-1, ISO 261, ISO 965-1), unified inch (ASME B1.1), pipe (ASME B1.20.1, ASME B1.20.3,
   ISO 228-1, ISO 7-1), measurement over wires, and drills for tapping. Lengths in mm unless a name ends in In.
   For the thread, tap drill and tapping pages. */
(function () {
    'use strict';
    var IN = 25.4, PI = Math.PI, H60 = Math.sqrt(3) / 2;

    /* ── ISO metric ── nominal diameter: [coarse pitch or 0, fine pitches] ── */
    var ISO = {
        1: [0.25, 0.2], 1.1: [0.25, 0.2], 1.2: [0.25, 0.2], 1.4: [0.3, 0.2], 1.6: [0.35, 0.2], 1.8: [0.35, 0.2], 2: [0.4, 0.25], 2.2: [0.45, 0.25], 2.5: [0.45, 0.35], 3: [0.5, 0.35], 3.5: [0.6, 0.35], 4: [0.7, 0.5], 4.5: [0.75, 0.5], 5: [0.8, 0.5], 5.5: [0, 0.5],
        6: [1, 0.75], 7: [1, 0.75], 8: [1.25, 1, 0.75], 9: [1.25, 1, 0.75], 10: [1.5, 1.25, 1, 0.75], 11: [1.5, 1, 0.75], 12: [1.75, 1.5, 1.25, 1], 14: [2, 1.5, 1.25, 1], 15: [0, 1.5, 1], 16: [2, 1.5, 1], 17: [0, 1.5, 1], 18: [2.5, 2, 1.5, 1], 20: [2.5, 2, 1.5, 1], 22: [2.5, 2, 1.5, 1], 24: [3, 2, 1.5, 1], 25: [0, 2, 1.5, 1], 26: [0, 1.5], 27: [3, 2, 1.5, 1], 28: [0, 2, 1.5, 1],
        30: [3.5, 3, 2, 1.5, 1], 32: [0, 2, 1.5], 33: [3.5, 3, 2, 1.5], 35: [0, 1.5], 36: [4, 3, 2, 1.5], 38: [0, 1.5], 39: [4, 3, 2, 1.5], 40: [0, 3, 2, 1.5], 42: [4.5, 4, 3, 2, 1.5], 45: [4.5, 4, 3, 2, 1.5], 48: [5, 4, 3, 2, 1.5], 50: [0, 3, 2, 1.5], 52: [5, 4, 3, 2, 1.5], 55: [0, 4, 3, 2, 1.5], 56: [5.5, 4, 3, 2, 1.5], 58: [0, 4, 3, 2, 1.5], 60: [5.5, 4, 3, 2, 1.5], 62: [0, 4, 3, 2, 1.5], 64: [6, 4, 3, 2, 1.5], 65: [0, 4, 3, 2, 1.5], 68: [6, 4, 3, 2, 1.5],
        70: [0, 6, 4, 3, 2, 1.5], 72: [0, 6, 4, 3, 2, 1.5], 75: [0, 4, 3, 2, 1.5], 76: [0, 6, 4, 3, 2, 1.5], 80: [0, 6, 4, 3, 2, 1.5], 85: [0, 6, 4, 3, 2], 90: [0, 6, 4, 3, 2], 95: [0, 6, 4, 3, 2], 100: [0, 6, 4, 3, 2], 105: [0, 6, 4, 3, 2], 110: [0, 6, 4, 3, 2], 115: [0, 6, 4, 3, 2], 120: [0, 6, 4, 3, 2], 125: [0, 8, 6, 4, 3, 2], 130: [0, 8, 6, 4, 3, 2], 140: [0, 8, 6, 4, 3, 2], 150: [0, 8, 6, 4, 3, 2],
        160: [0, 8, 6, 4, 3], 170: [0, 8, 6, 4, 3], 180: [0, 8, 6, 4, 3], 190: [0, 8, 6, 4, 3], 200: [0, 8, 6, 4, 3], 220: [0, 8, 6, 4, 3], 250: [0, 8, 6, 4, 3], 280: [0, 8, 6, 4], 300: [0, 8, 6, 4]
    };
    var ISO_D = Object.keys(ISO).map(Number).sort(function (a, b) { return a - b; });
    /* by pitch: tolerance of grade 6 of the major diameter of the bolt and the minor diameter of the nut, deviations g, f and e, in µm */
    var BYP = {
        0.2: [56, 60, 17], 0.25: [67, 71, 18], 0.3: [75, 85, 18], 0.35: [85, 100, 19, 34], 0.4: [95, 112, 19, 34], 0.45: [100, 125, 20, 35], 0.5: [106, 140, 20, 36, 50], 0.6: [125, 160, 21, 36, 53], 0.7: [140, 180, 22, 38, 56], 0.75: [140, 190, 22, 38, 56], 0.8: [150, 200, 24, 38, 60],
        1: [180, 236, 26, 40, 60], 1.25: [212, 265, 28, 42, 63], 1.5: [236, 300, 32, 45, 67], 1.75: [265, 335, 34, 48, 71], 2: [280, 375, 38, 52, 71], 2.5: [335, 450, 42, 58, 80], 3: [375, 500, 48, 63, 85], 3.5: [425, 560, 53, 70, 90], 4: [475, 600, 60, 75, 95], 4.5: [500, 670, 63, 80, 100], 5: [530, 710, 71, 85, 106], 5.5: [560, 750, 75, 90, 112], 6: [600, 800, 80, 95, 118], 8: [710, 1000, 100, 118, 140]
    };
    /* the tolerances follow the preferred numbers R40: one step of the row between neighbours */
    var R40 = [1, 1.06, 1.12, 1.18, 1.25, 1.32, 1.4, 1.5, 1.6, 1.7, 1.8, 1.9, 2, 2.12, 2.24, 2.36, 2.5, 2.65, 2.8, 3, 3.15, 3.35, 3.55, 3.75, 4, 4.25, 4.5, 4.75, 5, 5.3, 5.6, 6, 6.3, 6.7, 7.1, 7.5, 8, 8.5, 9, 9.5];
    function pref(k) { var e = Math.floor(k / 40); return R40[k - 40 * e] * Math.pow(10, e); }
    function near(v) { var k = Math.round(40 * Math.log10(v)), best = k, i; for (i = k - 2; i <= k + 2; i++) { if (Math.abs(pref(i) - v) < Math.abs(pref(best) - v) - 1e-9) { best = i; } } return best; }
    function val(k) { return Math.round(pref(k) + 1e-9); }
    var RNG = [0.99, 1.4, 2.8, 5.6, 11.2, 22.4, 45, 90, 180, 355], G6 = { 3: -12, 4: -8, 5: -4, 6: 0, 7: 4, 8: 8, 9: 12 }, GN = { 4: -3, 5: 1, 6: 5, 7: 9, 8: 13 };
    function rng(d) { for (var i = 1; i < RNG.length; i++) { if (d <= RNG[i]) { return Math.sqrt(RNG[i - 1] * RNG[i]); } } return Math.sqrt(355 * 710); }
    function byP(P) {
        var r = BYP[P]; if (r) { return r; }
        return [val(near(180 * Math.pow(P, 2 / 3) - 3.15 / Math.sqrt(P))), val(near(P < 1 ? 433 * P - 190 * Math.pow(P, 1.22) : 230 * Math.pow(P, 0.7))), Math.round(15 + 11 * P), Math.round(30 + 11 * P), Math.round(50 + 11 * P)];
    }
    /* the grade 6 tolerance of the pitch diameter of the bolt. Three values of the printed table lie one step from the formula */
    function pd6(d, P) {
        var k = near(90 * Math.pow(P, 0.4) * Math.pow(rng(d), 0.1));
        if (P === 0.5 && d > 2.8 && d <= 5.6) { return near(75); }
        if (P === 5 && d > 45 && d <= 90) { return near(250); }
        if (P === 3 && d > 180 && d <= 355) { return near(250); }
        return k;
    }
    /* a class such as 6g, 5g6g or 6H: [grade of the pitch diameter, grade of the crest diameter, position] */
    function cls(s) { var m = /^(\d)([a-zA-Z])(?:(\d)[a-zA-Z])?$/.exec(s); return [+m[1], m[3] ? +m[3] : +m[1], m[2]]; }
    function isoTol(d, P, ce, ci) {
        var b = byP(P), t2 = pd6(d, P), e = cls(ce), i = cls(ci), at = function (v, s) { return val(near(v) + s); };
        var es = { h: 0, g: b[2], f: b[3], e: b[4] }[e[2]];
        return { es: es === undefined ? NaN : -es, EI: i[2] === 'G' ? b[2] : 0, Td2: val(t2 + G6[e[0]]), Td: at(b[0], G6[e[1]]), TD2: val(t2 + GN[i[0]]), TD1: at(b[1], G6[i[1]]) };
    }
    /* limits in mm. ext: major, pitch, minor (round root d3 and flat root d1), int: minor, pitch, major */
    function iso(d, P, ce, ci) {
        var t = isoTol(d, P, ce, ci), es = t.es / 1000, EI = t.EI / 1000, d2 = d - 0.75 * H60 * P, d1 = d - 1.25 * H60 * P, r3 = function (x) { return Math.round(x * 1000 + 1e-6) / 1000; };
        d2 = r3(d2); d1 = r3(d1);
        return {
            t: t, P: P, a: PI / 6, H: H60 * P, b: { d: d, d2: d2, d1: d1, d3: d - 17 / 12 * H60 * P, h3: 17 / 24 * H60 * P, H1: 0.625 * H60 * P },
            ext: { d: [d + es - t.Td / 1000, d + es], d2: [d2 + es - t.Td2 / 1000, d2 + es], d1: d1 + es, d3: [d2 + es - t.Td2 / 1000 - (H60 - 0.25) * P, d - 17 / 12 * H60 * P + es] },
            int: { D: d + EI, D2: [d2 + EI, d2 + EI + t.TD2 / 1000], D1: [d1 + EI, d1 + EI + t.TD1 / 1000] }
        };
    }
    var ISO_EXT = ['3h4h', '4h', '5h4h', '5h6h', '6h', '7h6h', '4g6g', '5g6g', '6g', '7g6g', '8g', '9g8g', '6f', '6e', '7e6e', '8e', '9e8e'], ISO_INT = ['4H', '5H', '6H', '7H', '8H', '5G', '6G', '7G', '8G'];
    /* tensile stress area: the constant is 0.9382 for ISO metric and 0.9743 for unified threads, whose external root is less deep */
    function area(d, P, unified) { return PI / 4 * Math.pow(d - (unified ? 0.9743 : 0.9382) * P, 2); }

    /* ── Unified inch ── [name, diameter in inches, threads per inch] ── */
    function num(k) { return +(0.06 + 0.013 * k).toFixed(4); }
    var UNC = [['1', num(1), 64], ['2', num(2), 56], ['3', num(3), 48], ['4', num(4), 40], ['5', num(5), 40], ['6', num(6), 32], ['8', num(8), 32], ['10', num(10), 24], ['12', num(12), 24], ['1/4', 0.25, 20], ['5/16', 0.3125, 18], ['3/8', 0.375, 16], ['7/16', 0.4375, 14], ['1/2', 0.5, 13], ['9/16', 0.5625, 12], ['5/8', 0.625, 11], ['3/4', 0.75, 10], ['7/8', 0.875, 9], ['1', 1, 8], ['1 1/8', 1.125, 7], ['1 1/4', 1.25, 7], ['1 3/8', 1.375, 6], ['1 1/2', 1.5, 6], ['1 3/4', 1.75, 5], ['2', 2, 4.5], ['2 1/4', 2.25, 4.5], ['2 1/2', 2.5, 4], ['2 3/4', 2.75, 4], ['3', 3, 4], ['3 1/4', 3.25, 4], ['3 1/2', 3.5, 4], ['3 3/4', 3.75, 4], ['4', 4, 4]];
    var UNF = [['0', num(0), 80], ['1', num(1), 72], ['2', num(2), 64], ['3', num(3), 56], ['4', num(4), 48], ['5', num(5), 44], ['6', num(6), 40], ['8', num(8), 36], ['10', num(10), 32], ['12', num(12), 28], ['1/4', 0.25, 28], ['5/16', 0.3125, 24], ['3/8', 0.375, 24], ['7/16', 0.4375, 20], ['1/2', 0.5, 20], ['9/16', 0.5625, 18], ['5/8', 0.625, 18], ['3/4', 0.75, 16], ['7/8', 0.875, 14], ['1', 1, 12], ['1 1/8', 1.125, 12], ['1 1/4', 1.25, 12], ['1 3/8', 1.375, 12], ['1 1/2', 1.5, 12]];
    var UNEF = [['12', num(12), 32], ['1/4', 0.25, 32], ['5/16', 0.3125, 32], ['3/8', 0.375, 32], ['7/16', 0.4375, 28], ['1/2', 0.5, 28], ['9/16', 0.5625, 24], ['5/8', 0.625, 24], ['11/16', 0.6875, 24], ['3/4', 0.75, 20], ['13/16', 0.8125, 20], ['7/8', 0.875, 20], ['15/16', 0.9375, 20], ['1', 1, 20], ['1 1/16', 1.0625, 18], ['1 1/8', 1.125, 18], ['1 3/16', 1.1875, 18], ['1 1/4', 1.25, 18], ['1 5/16', 1.3125, 18], ['1 3/8', 1.375, 18], ['1 7/16', 1.4375, 18], ['1 1/2', 1.5, 18], ['1 9/16', 1.5625, 18], ['1 5/8', 1.625, 18], ['1 11/16', 1.6875, 18]];
    function gcd(a, b) { return b ? gcd(b, a % b) : a; }
    function frac(x) { var w = Math.floor(x + 1e-9), n = Math.round((x - w) * 64), g = gcd(n, 64); return n === 0 ? String(w) : (w ? w + ' ' : '') + n / g + '/' + 64 / g; }
    /* the constant pitch series: sizes from the smallest of the series up to 4 in */
    function un(n, from) { var o = [], x; for (x = from; x <= 4 + 1e-9; x += x < 2 - 1e-9 ? 1 / 16 : 1 / 8) { o.push([frac(x), +x.toFixed(4), n]); } return o; }
    var SER = { UNC: UNC, UNF: UNF, UNEF: UNEF, '8-UN': un(8, 1), '12-UN': un(12, 0.5625), '16-UN': un(16, 0.375), '20-UN': un(20, 0.25), '28-UN': un(28, 0.25), '32-UN': un(32, 0.25), '6-UN': un(6, 1.375), '4-UN': un(4, 2.5) };
    function uname(ser, r) { return (r[1] < 0.25 - 1e-9 && !/\//.test(r[0]) ? '#' + r[0] : r[0]) + '-' + r[2] + ' ' + (/-/.test(ser) ? 'UN' : ser); }
    /* limits in inches to ASME B1.1. Le: length of engagement in inches. The allowance, the tolerances and the basic sizes are rounded to 0.0001 in first */
    function unified(D, n, ce, ci, Le) {
        var P = 1 / n, p23 = Math.pow(P, 2 / 3), t2 = 0.0015 * Math.cbrt(D) + 0.0015 * Math.sqrt(Le) + 0.015 * p23, f = { '1A': 1.5, '2A': 1, '3A': 0.75, '1B': 1.95, '2B': 1.3, '3B': 0.975 }, r4 = function (x) { return Math.round(x * 1e4 + 1e-7) / 1e4; }, re = function (x) { var v = Math.round(x * 1e10) / 1e6, k = Math.floor(v); return (v - k > 0.5 + 1e-7 || (v - k > 0.5 - 1e-7 && k % 2) ? k + 1 : k) / 1e4; };       /* re: half to even */
        t2 = Math.round(t2 * 1e6) / 1e6;
        var es = ce === '3A' ? 0 : D === 0.625 && n === 11 && Le === D ? 0.0016 : re(0.3 * t2), Td = r4((ce === '1A' ? 0.09 : 0.06) * p23), d2 = D - 0.75 * H60 * P, d1 = D - 1.25 * H60 * P, T1, a = 0.05 * p23 + 0.03 * P / D - 0.002, Td2 = re(f[ce] * t2), TD2 = re(f[ci] * t2), b2 = r4(d2);
        if (ci === '3B') { T1 = Math.min(0.394 * P, Math.max(a, n >= 13 ? 0.23 * P - 1.5 * P * P : 0.12 * P)); }
        else if (D < 0.25 - 1e-9) { T1 = Math.min(0.394 * P, Math.max(a, 0.25 * P - 0.4 * P * P)); }
        else { T1 = n >= 4 ? 0.25 * P - 0.4 * P * P : 0.15 * P; }
        var rm = ci !== '3B' && D >= 0.138 - 1e-9 ? function (x) { return Math.round(x * 1000 + 1e-7) / 1000; } : r4, m1 = rm(r4(d1)), M1;
        M1 = rm === r4 ? r4(m1 + r4(T1)) : rm(r4(d1 + T1));
        return {
            t: { es: -es, EI: 0, Td2: Td2, Td: Td, TD2: TD2, TD1: M1 - m1 }, P: P, a: PI / 6, H: H60 * P, b: { d: D, d2: d2, d1: d1, d3: D - 11 / 8 * H60 * P, h3: 11 / 16 * H60 * P, H1: 0.625 * H60 * P },
            ext: { d: [r4(D - es - Td), r4(D - es)], d2: [r4(b2 - es - Td2), r4(b2 - es)], d1: r4(d1 - es), d3: [r4(b2 - es - Td2 - (H60 - 0.25) * P), r4(D - es - 11 / 8 * H60 * P)] },
            int: { D: D, D2: [b2, r4(b2 + TD2)], D1: [m1, M1] }
        };
    }
    /* the length of engagement of the tables: the diameter, or nine pitches for extra fine and constant pitch threads */
    function unLe(ser, D, n) { return /^(UNC|UNF|4-UN|6-UN|8-UN)$/.test(ser) ? D : 9 / n; }

    /* ── Over three wires ── a: half angle of the thread, L: lead. Returns the size over the wires for a pitch diameter ── */
    function bestWire(P, a) { return P / (2 * Math.cos(a)); }
    function wireK(P, a, w, d2, L) { var t = L / (PI * d2); return w * (1 + 1 / Math.sin(a)) - P / 2 / Math.tan(a) + w / 2 * t * t * Math.cos(a) / Math.tan(a); }
    function overWires(d2, P, a, w, L) { return d2 + wireK(P, a, w, d2, L); }
    function pitchFrom(Mw, P, a, w, L) { var d2 = Mw - wireK(P, a, w, Mw, 0), i; for (i = 0; i < 6; i++) { d2 = Mw - wireK(P, a, w, d2, L); } return d2; }
    /* The same without the approximation for a small lead angle, for threads with several starts: the point where a wire touches the helical flank, by Newton's method.
       The flank is z = P/4 + (r − d2/2) tan a + L φ/2π from the middle of the groove. The wire axis lies w/2 along the normal of the flank, on the middle of the groove.
       Returns M the size over the wires, dt the diameter of contact and rc the radius of the wire axis */
    function helix(d2, P, a, w, L) {
        var h = L / 2 / PI, t = Math.tan(a), r2 = d2 / 2, v = [r2, 0, r2 + w / 2], i, j, k, d;
        function F(v) { var r = v[0], c = cos(v[1]), s = Math.sin(v[1]), m = w / 2 / Math.sqrt(1 + t * t + h * h / r / r); return [r * c + m * (t * c - h / r * s) - v[2], r * s + m * (t * s + h / r * c), P / 4 + (r - r2) * t + h * v[1] - m]; }
        for (i = 0; i < 60; i++) {
            var f = F(v), A = [[], [], []]; for (j = 0; j < 3; j++) { var q = v.slice(), e = 1e-7 * (j === 1 ? 1 : r2), g; q[j] += e; g = F(q); for (k = 0; k < 3; k++) { A[k][j] = (g[k] - f[k]) / e; } }
            d = cramer(A, f); v = v.map(function (x, n) { return x - d[n]; }); if (Math.max(Math.abs(d[0]), Math.abs(d[1]), Math.abs(d[2])) < 1e-13 * r2) { break; }
        }
        f = F(v); return Math.max(Math.abs(f[0]), Math.abs(f[1]), Math.abs(f[2])) < 1e-8 * r2 && v[0] > 0 ? { M: 2 * v[2] + w, dt: 2 * v[0], rc: v[2] } : null;
    }
    var cos = Math.cos;
    function cramer(A, b) {
        function det(M) { return M[0][0] * (M[1][1] * M[2][2] - M[1][2] * M[2][1]) - M[0][1] * (M[1][0] * M[2][2] - M[1][2] * M[2][0]) + M[0][2] * (M[1][0] * M[2][1] - M[1][1] * M[2][0]); }
        var D = det(A); return [0, 1, 2].map(function (j) { return det(A.map(function (r, i) { return r.map(function (x, k) { return k === j ? b[i] : x; }); })) / D; });
    }
    /* the wire that touches the flanks at the pitch diameter, with the lead */
    function bestHelix(d2, P, a, L) {
        var h = L / 2 / PI, t = Math.tan(a), r = d2 / 2, lo = -P / 4 / h, hi = 0, i, p;
        function f(p) { return r * Math.sin(p) + (P / 4 + h * p) * (t * Math.sin(p) + h / r * cos(p)); }
        for (i = 0; i < 80; i++) { p = (lo + hi) / 2; if (f(p) > 0) { hi = p; } else { lo = p; } }
        return 2 * (P / 4 + h * p) * Math.sqrt(1 + t * t + h * h / r / r);
    }
    /* a wire that can be used on a thread with the lead L: it touches the flanks between the root dr and the crest d, stands above the crests and stays clear of the root.
       The best wire where it does all that, otherwise the middle of the wires that do, or null */
    function seats(d2, P, a, w, L, d, dr) { var q = helix(d2, P, a, w, L); return !!q && q.dt >= dr - 1e-9 && q.dt <= d + 1e-9 && q.M > d && q.rc - w / 2 >= dr / 2 - 1e-9; }
    function wireFor(d2, P, a, L, d, dr) {
        var b = bestHelix(d2, P, a, L), ok = [], i, w; if (seats(d2, P, a, b, L, d, dr)) { return b; }
        for (i = 0; i <= 400; i++) { w = b * (0.5 + 1.5 * i / 400); if (seats(d2, P, a, w, L, d, dr)) { ok.push(w); } }
        return ok.length ? (ok[0] + ok[ok.length - 1]) / 2 : null;
    }
    /* the diameters on which a wire touches the flanks */
    function touch(d2, P, a, w) { return d2 - P / 2 / Math.tan(a) + w / Math.sin(a) - w * Math.sin(a); }

    /* ── Pipe threads ── */
    /* ASME B1.20.1: size, outside diameter and hand tight length L1 in inches, threads per inch, drill without reaming */
    var NPT = [['1/16', 0.3125, 27, 0.16, 'C', 0.242], ['1/8', 0.405, 27, 0.1615, 'Q', 0.332], ['1/4', 0.54, 18, 0.2278, '7/16', 0.4375], ['3/8', 0.675, 18, 0.24, '9/16', 0.5625], ['1/2', 0.84, 14, 0.32, '45/64', 0.703125], ['3/4', 1.05, 14, 0.339, '29/32', 0.90625], ['1', 1.315, 11.5, 0.4, '1 9/64', 1.140625], ['1 1/4', 1.66, 11.5, 0.42, '1 31/64', 1.484375], ['1 1/2', 1.9, 11.5, 0.42, '1 23/32', 1.71875], ['2', 2.375, 11.5, 0.436, '2 7/32', 2.21875], ['2 1/2', 2.875, 8, 0.682, '2 5/8', 2.625], ['3', 3.5, 8, 0.766, '3 1/4', 3.25], ['3 1/2', 4, 8, 0.821, '3 3/4', 3.75], ['4', 4.5, 8, 0.844, '4 1/4', 4.25], ['5', 5.563, 8, 0.937], ['6', 6.625, 8, 0.958], ['8', 8.625, 8, 1.063], ['10', 10.75, 8, 1.21], ['12', 12.75, 8, 1.36], ['14 OD', 14, 8, 1.562], ['16 OD', 16, 8, 1.812], ['18 OD', 18, 8, 2], ['20 OD', 20, 8, 2.125], ['24 OD', 24, 8, 2.375]];
    /* least and greatest truncation of the crest and of the root of ASME B1.20.3, in inches, by threads per inch */
    var DRY = { 27: [0.0017, 0.0035, 0.0035, 0.0052], 18: [0.0026, 0.0043, 0.0043, 0.0061], 14: [0.0026, 0.0043, 0.0043, 0.0061], 11.5: [0.0035, 0.0052, 0.0052, 0.0078], 8: [0.0052, 0.0069, 0.0069, 0.0095] };
    var REAM = { '1/16': '15/64', '1/8': '21/64', '1/4': '27/64', '3/8': '9/16', '1/2': '11/16', '3/4': '57/64', '1': '1 1/8', '1 1/4': '1 15/32', '1 1/2': '1 23/32', '2': '2 3/16' };      /* drill before a taper reamer */
    function npt(r) {
        var D = r[1], P = 1 / r[2], E0 = D - (0.05 * D + 1.1) * P, L1 = r[3], L2 = (0.8 * D + 6.8) * P, h = 0.8 * P, o = { size: r[0], n: r[2], D: D, P: P, a: PI / 6, H: H60 * P, h: h, E0: E0, L1: L1, E1: E0 + L1 / 16, L2: L2, E2: E0 + L2 / 16, L3: 3 * P, E3: E0 - 3 * P / 16, V: 3.47 * P, L4: L2 + 3.47 * P, L5: L2 - 2 * P };
        o.K0 = E0 - h; o.D1 = o.E1 + h; o.K1 = o.E1 - h; o.drill = r[4] ? [r[4], r[5]] : null; o.ream = REAM[r[0]] || null; o.dry = DRY[r[2]]; return o;
    }
    /* ISO 228-1 and ISO 7-1, in mm: size, major diameter, threads per inch, then for the taper thread: gauge length, its tolerance, useful length,
       fitting allowance, tolerance of the parallel internal thread on its diameters, drill of the taper thread, drill of the parallel thread, 0 where the tables give none */
    var BSP = [['1/16', 7.723, 28, 4, 0.9, 6.5, 2.5, 0.071, 6.4, 6.8], ['1/8', 9.728, 28, 4, 0.9, 6.5, 2.5, 0.071, 8.4, 8.8], ['1/4', 13.157, 19, 6, 1.3, 9.7, 3.7, 0.104, 11.2, 11.8], ['3/8', 16.662, 19, 6.4, 1.3, 10.1, 3.7, 0.104, 14.75, 15.25], ['1/2', 20.955, 14, 8.2, 1.8, 13.2, 5, 0.142, 18.25, 19], ['5/8', 22.911, 14, 0, 0, 0, 0, 0, 0, 21], ['3/4', 26.441, 14, 9.5, 1.8, 14.5, 5, 0.142, 23.75, 24.5], ['7/8', 30.201, 14, 0, 0, 0, 0, 0, 0, 28.25], ['1', 33.249, 11, 10.4, 2.3, 16.8, 6.4, 0.18, 30, 30.75], ['1 1/8', 37.897, 11, 0, 0, 0, 0, 0, 0, 35.3], ['1 1/4', 41.91, 11, 12.7, 2.3, 19.1, 6.4, 0.18, 38.5, 39.5], ['1 1/2', 47.803, 11, 12.7, 2.3, 19.1, 6.4, 0.18, 44.5, 45.25], ['1 3/4', 53.746, 11, 0, 0, 0, 0, 0, 0, 51], ['2', 59.614, 11, 15.9, 2.3, 23.4, 7.5, 0.18, 56, 57], ['2 1/4', 65.71, 11, 0, 0, 0, 0, 0, 0, 63.1], ['2 1/2', 75.184, 11, 17.5, 3.5, 26.7, 9.2, 0.216, 71, 72.6], ['2 3/4', 81.534, 11, 0, 0, 0, 0, 0, 0, 78.9], ['3', 87.884, 11, 20.6, 3.5, 29.8, 9.2, 0.216, 0, 85.3], ['3 1/2', 100.33, 11, 0, 0, 0, 0, 0, 0, 97.7], ['4', 113.03, 11, 25.4, 3.5, 35.8, 10.4, 0.216, 0, 110.4], ['4 1/2', 125.73, 11, 0, 0, 0, 0, 0, 0, 0], ['5', 138.43, 11, 28.6, 3.5, 40.1, 11.5, 0.216, 0, 0], ['5 1/2', 151.13, 11, 0, 0, 0, 0, 0, 0, 0], ['6', 163.83, 11, 28.6, 3.5, 40.1, 11.5, 0.216, 0, 0]];
    /* tolerances of ISO 228-1 in mm: pitch diameter (class A and internal), class B, minor diameter of the internal thread, major diameter of the external one */
    function bspTol(d, n) { return n === 28 ? [0.107, 0.214, 0.282, 0.214] : n === 19 ? [0.125, 0.25, 0.445, 0.25] : n === 14 ? [0.142, 0.284, 0.541, 0.284] : d < 60 ? [0.18, 0.36, 0.64, 0.36] : [0.217, 0.434, 0.64, 0.434]; }
    function bsp(r) {
        var P = IN / r[2], h = Math.round(0.640327 * P * 1000) / 1000, t = bspTol(r[1], r[2]);
        return { size: r[0], n: r[2], d: r[1], P: P, a: 27.5 * PI / 180, H: 0.960491 * P, h: h, r: 0.137329 * P, d2: r[1] - h, d1: r[1] - 2 * h, t: t, taper: r[3] ? { a: r[3], ta: r[4], l: r[5], g: r[6], tp: r[7], drill: r[8] } : null, drill: r[9] };
    }

    /* ── Drills ── */
    var NUMD = [0.228, 0.221, 0.213, 0.209, 0.2055, 0.204, 0.201, 0.199, 0.196, 0.1935, 0.191, 0.189, 0.185, 0.182, 0.18, 0.177, 0.173, 0.1695, 0.166, 0.161, 0.159, 0.157, 0.154, 0.152, 0.1495, 0.147, 0.144, 0.1405, 0.136, 0.1285, 0.12, 0.116, 0.113, 0.111, 0.11, 0.1065, 0.104, 0.1015, 0.0995, 0.098, 0.096, 0.0935, 0.089, 0.086, 0.082, 0.081, 0.0785, 0.076, 0.073, 0.07, 0.067, 0.0635, 0.0595, 0.055, 0.052, 0.0465, 0.043, 0.042, 0.041, 0.04, 0.039, 0.038, 0.037, 0.036, 0.035, 0.033, 0.032, 0.031, 0.0292, 0.028, 0.026, 0.025, 0.024, 0.0225, 0.021, 0.02, 0.018, 0.016, 0.0145, 0.0135];
    var LETD = [0.234, 0.238, 0.242, 0.246, 0.25, 0.257, 0.261, 0.266, 0.272, 0.277, 0.281, 0.29, 0.295, 0.302, 0.316, 0.323, 0.332, 0.339, 0.348, 0.358, 0.368, 0.377, 0.386, 0.397, 0.404, 0.413];
    /* the drills of a set: [name, diameter in mm]. m metric, i inch (fractions, numbers and letters), f fractions only */
    function drills(set) {
        var o = [], i;
        if (set === 'm') {
            for (i = 3; i < 60; i++) { o.push(i / 20); }                              /* 0.15 mm to 2.95 mm in steps of 0.05 */
            for (i = 30; i < 140; i++) { o.push(i / 10); }                            /* 3 mm to 13.9 mm in steps of 0.1 */
            for (i = 56; i < 128; i++) { o.push(i / 4); }                             /* 14 mm to 31.75 mm in steps of 0.25 */
            for (i = 64; i <= 200; i++) { o.push(i / 2); }                            /* 32 mm to 100 mm in steps of 0.5 */
            for (i = 101; i <= 320; i++) { o.push(i); }
            return o.map(function (d) { return [String(d) + ' mm', d]; });
        }
        for (i = 1; i <= 64 * 4; i++) { o.push([frac(i / 64) + ' in', i / 64 * IN]); }
        if (set === 'i') { NUMD.forEach(function (d, k) { o.push(['#' + (k + 1), d * IN]); }); LETD.forEach(function (d, k) { o.push([String.fromCharCode(65 + k), d * IN]); }); }
        o.sort(function (a, b) { return a[1] - b[1]; });
        return o.filter(function (q, k) { return !k || q[1] - o[k - 1][1] > 1e-6; });
    }
    /* the hole for a percentage of the thread height, and back. Cutting taps leave the hole, forming taps push the material in */
    function hole(d, P, pc, form) { return d - pc / 100 * P * (form ? 0.68 : 1.5 * H60); }
    /* the minor diameter that a forming tap leaves: the engagement from the formula of the forming hole, turned into the height of the thread */
    function formed(d, P, dh) { return hole(d, P, engaged(d, P, dh, true), false); }
    function engaged(d, P, dh, form) { return 100 * (d - dh) / (P * (form ? 0.68 : 1.5 * H60)); }

    window.THREAD = { IN: IN, ISO: ISO, ISO_D: ISO_D, ISO_EXT: ISO_EXT, ISO_INT: ISO_INT, iso: iso, isoTol: isoTol, cls: cls, area: area, SER: SER, uname: uname, unified: unified, unLe: unLe, frac: frac, bestWire: bestWire, overWires: overWires, pitchFrom: pitchFrom, touch: touch, helix: helix, bestHelix: bestHelix, seats: seats, wireFor: wireFor, NPT: NPT, npt: npt, BSP: BSP, bsp: bsp, drills: drills, hole: hole, engaged: engaged, formed: formed };
})();
