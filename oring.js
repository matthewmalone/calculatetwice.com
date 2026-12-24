/* oring.js – O-rings and their grooves, shared by the radial and axial groove pages: the ISO 3601-1 sizes and tolerances, the
   ranges and groove sizes of ISO 3601-2:2025, elastomers and metals, the ring as it is stretched, warmed and swollen, the gap it can
   bridge under pressure, and the drawing of its range of compression. mm, MPa, °C. Shared code: section-draw.js,
   fits-engine.js for the ISO 286 limits. */
(function () {
    'use strict';
    var PI = Math.PI;
    /* ── Data ── inside diameters d1 of ISO 3601-1 by section d2: the first size code, then the sizes in turn */
    var SERIES = [
        { d2: 1.78, code: 4, d1: [
            1.78, 2.57, 2.9, 3.68, 4.47, 5.28, 6.07, 7.65, 9.25, 10.82, 12.42, 14, 15.6, 17.17, 18.77, 20.35, 21.95, 23.52, 25.12, 26.7, 28.3, 29.87,
            31.47, 33.05, 34.65, 37.82, 41, 44.17, 47.35, 50.52, 53.7, 56.87, 60.05, 63.22, 66.4, 69.57, 72.75, 75.92, 82.27, 88.62, 94.97, 101.32,
            107.67, 114.02, 120.37, 126.72, 133.07] },
        { d2: 2.62, code: 102, d1: [
            1.24, 2.06, 2.84, 3.63, 4.42, 5.23, 6.02, 7.59, 9.19, 10.77, 12.37, 13.94, 15.54, 17.12, 18.72, 20.29, 21.89, 23.47, 25.07, 26.64, 28.24,
            29.82, 31.42, 32.99, 34.59, 36.17, 37.77, 39.34, 40.94, 42.52, 44.12, 45.69, 47.29, 48.9, 50.47, 52.07, 53.64, 55.25, 56.82, 58.42,
            59.99, 61.6, 63.17, 64.77, 66.34, 67.95, 69.52, 71.12, 72.69, 75.87, 82.22, 88.57, 94.92, 101.27, 107.62, 113.97, 120.32, 126.67, 133.02,
            139.37, 145.72, 152.07, 158.42, 164.77, 171.12, 177.47, 183.82, 190.17, 196.52, 202.87, 209.22, 215.57, 221.92, 228.27, 234.62, 240.97,
            247.32] },
        { d2: 3.53, code: 201, d1: [
            4.34, 5.94, 7.52, 9.12, 10.69, 12.29, 13.87, 15.47, 17.04, 18.64, 20.22, 21.82, 23.39, 24.99, 26.57, 28.17, 29.74, 31.34, 32.92, 34.52,
            36.09, 37.69, 40.87, 44.04, 47.22, 50.39, 53.57, 56.74, 59.92, 63.09, 66.27, 69.44, 72.62, 75.79, 78.97, 82.14, 85.32, 88.49, 91.67,
            94.84, 98.02, 101.19, 104.37, 107.54, 110.72, 113.89, 117.07, 120.24, 123.42, 126.59, 129.77, 132.94, 136.12, 139.29, 142.47, 145.64,
            148.82, 151.99, 158.34, 164.69, 171.04, 177.39, 183.74, 190.09, 196.44, 202.79, 209.14, 215.49, 221.84, 228.19, 234.54, 240.89, 247.24,
            253.59, 266.29, 278.99, 291.69, 304.39, 329.79, 355.19, 380.59, 405.26, 430.66, 456.06] },
        { d2: 5.33, code: 309, d1: [
            10.46, 12.07, 13.64, 15.24, 16.81, 18.42, 19.99, 21.59, 23.16, 24.77, 26.34, 27.94, 29.51, 31.12, 32.69, 34.29, 37.47, 40.64, 43.82,
            46.99, 50.17, 53.34, 56.52, 59.69, 62.87, 66.04, 69.22, 72.39, 75.57, 78.74, 81.92, 85.09, 88.27, 91.44, 94.62, 97.79, 100.97, 104.14,
            107.32, 110.49, 113.67, 116.84, 120.02, 123.19, 126.37, 129.54, 132.72, 135.89, 139.07, 142.24, 145.42, 148.59, 151.77, 158.12, 164.47,
            170.82, 177.17, 183.52, 189.87, 196.22, 202.57, 208.92, 215.27, 221.62, 227.97, 234.32, 240.67, 247.02, 253.37, 266.07, 278.77, 291.47,
            304.17, 329.57, 354.97, 380.37, 405.26, 430.66, 456.06, 481.46, 506.86, 532.26, 557.66, 582.68, 608.08, 633.48, 658.88] },
        { d2: 6.99, code: 425, d1: [
            113.67, 116.84, 120.02, 123.19, 126.37, 129.54, 132.72, 135.89, 139.07, 142.24, 145.42, 148.59, 151.77, 158.12, 164.47, 170.82, 177.17,
            183.52, 189.87, 196.22, 202.57, 215.27, 227.97, 240.67, 253.37, 266.07, 278.77, 291.47, 304.17, 316.87, 329.57, 342.27, 354.97, 367.67,
            380.37, 393.07, 405.26, 417.96, 430.66, 443.36, 456.06, 468.76, 481.46, 494.16, 506.86, 532.26, 557.66, 582.68, 608.08, 633.48, 658.88] }
    ];
    /* by section: d2, its tolerance (class B), compression ranges in % (static, reciprocating in oil, reciprocating in air, and face seal, the same as static),
       radial groove widths without and with one and two back-up rings, face groove depth and widths for liquids and for gas or vacuum,
       corner radius in the groove bottom, length of the 15° and 20° lead-in */
    var SECT = [
        { d2: 1.78, td: 0.08, stat: [14, 35], hyd: [13, 27], pneu: [10, 24], face: [14, 35], b: [2.8, 4.2, 5.6], h: 1.3, bl: 3.2, bg: 2.9, r: [0.2, 0.4], z: [1.1, 0.9] },
        { d2: 2.62, td: 0.09, stat: [13, 30], hyd: [12, 24], pneu: [8, 22], face: [13, 30], b: [3.8, 5.2, 6.6], h: 2, bl: 4, bg: 3.6, r: [0.2, 0.4], z: [1.5, 1.1] },
        { d2: 3.53, td: 0.1, stat: [13, 30], hyd: [11, 22], pneu: [7, 20], face: [13, 30], b: [5, 6.4, 7.8], h: 2.7, bl: 5.3, bg: 4.8, r: [0.4, 0.8], z: [1.8, 1.4] },
        { d2: 5.33, td: 0.13, stat: [12, 28], hyd: [11, 20], pneu: [7, 18], face: [12, 28], b: [7.2, 9, 10.9], h: 4.2, bl: 7.6, bg: 7, r: [0.4, 0.8], z: [2.7, 2.1] },
        { d2: 6.99, td: 0.15, stat: [10, 25], hyd: [9, 19], pneu: [6, 17], face: [10, 25], b: [9.5, 12.3, 15.1], h: 5.7, bl: 9, bg: 8.5, r: [0.8, 1.2], z: [3.6, 2.8] }
    ];
    /* elastomers: name, linear expansion (10⁻⁶/°C), usual range of temperature (°C), share of the gap allowed */
    var RUBBER = { nbr: ['Nitrile, NBR', 230, -30, 100, 1], hnbr: ['Hydrogenated nitrile, HNBR', 230, -30, 150, 1], fkm: ['Fluorocarbon, FKM', 160, -20, 200, 1], epdm: ['Ethylene propylene, EPDM', 180, -45, 150, 1], vmq: ['Silicone, VMQ', 220, -55, 200, 0.5], cr: ['Chloroprene, CR', 215, -40, 100, 1], ffkm: ['Perfluoroelastomer, FFKM', 320, -15, 300, 1] };
    var METAL = { steel: ['Steel', 11.5], ss: ['Stainless steel, austenitic', 16], iron: ['Cast iron', 10.5], al: ['Aluminium alloy', 23], br: ['Bronze or brass', 18] };
    /* the widest radial gap (mm) at a pressure up to p (MPa), for sections up to 2, 3, 5 and 7 mm and over, at 70 and 90 Shore A */
    var GAPS = { 70: [[3.5, 0.08, 0.09, 0.1, 0.13, 0.15], [7, 0.05, 0.07, 0.08, 0.09, 0.1], [10.5, 0.03, 0.04, 0.05, 0.07, 0.08]],
        90: [[3.5, 0.13, 0.15, 0.2, 0.23, 0.25], [7, 0.1, 0.13, 0.15, 0.18, 0.2], [10.5, 0.07, 0.09, 0.1, 0.13, 0.15], [14, 0.05, 0.07, 0.08, 0.09, 0.1], [17.5, 0.04, 0.05, 0.07, 0.08, 0.09], [21, 0.03, 0.04, 0.05, 0.07, 0.08], [35, 0.02, 0.03, 0.03, 0.04, 0.04]] };
    function gapAt(sh, p, d2) { var c = d2 <= 2 ? 1 : d2 <= 3 ? 2 : d2 <= 5 ? 3 : d2 <= 7 ? 4 : 5, r = GAPS[sh].filter(function (q) { return p <= q[0] * (1 + 1e-9); })[0]; return r ? r[c] : 0; }
    /* the gap a ring can bridge without being pushed into it, 0 when no gap is safe */
    function gapMax(sh, p, d2, mat) { var a = gapAt(70, p, d2), b = gapAt(90, p, d2), k = RUBBER[mat] ? RUBBER[mat][4] : 1; return k * (+sh === 70 ? a : +sh === 90 ? b : a > 0 ? (a + b) / 2 : 0); }

    /* the values for a section between two of the list are found on a straight line, and beyond it by the nearest one */
    function sect(d2) {
        var i = 0, a, b, k; while (i < SECT.length - 2 && d2 > SECT[i + 1].d2) { i++; }
        a = SECT[i]; b = SECT[i + 1]; k = (d2 - a.d2) / (b.d2 - a.d2);
        function mix(x, y, scale) { if (Array.isArray(x)) { return x.map(function (v, j) { return mix(v, y[j], scale); }); } if (scale && (k < 0 || k > 1)) { return (k < 0 ? x * d2 / a.d2 : y * d2 / b.d2); } var c = Math.max(0, Math.min(1, k)); return x + (y - x) * c; }
        function near(x) { return Array.isArray(x) ? x.map(near) : Math.round(x * 20) / 20; }
        if (Math.abs(k) < 1e-9) { return a; } if (Math.abs(k - 1) < 1e-9) { return b; }
        return { d2: d2, td: Math.round(mix(a.td, b.td) * 100) / 100, stat: mix(a.stat, b.stat).map(Math.round), hyd: mix(a.hyd, b.hyd).map(Math.round), pneu: mix(a.pneu, b.pneu).map(Math.round), face: mix(a.face, b.face).map(Math.round), b: near(mix(a.b, b.b, 1)), h: near(mix(a.h, b.h, 1)), bl: near(mix(a.bl, b.bl, 1)), bg: near(mix(a.bg, b.bg, 1)), r: near(mix(a.r, b.r)), z: near(mix(a.z, b.z, 1)), own: true };
    }
    /* the section advised for a bore or a rod */
    function advised(d, rod) { return SECT[(rod ? [8, 18, 38, 112] : [12, 24, 46, 124]).filter(function (x) { return d > x; }).length].d2; }
    /* tolerance of the inside diameter, class B of ISO 3601-1 */
    function tolD1(d1) { return Math.round((0.009 * Math.pow(d1, 0.95) + 0.11) * 100) / 100; }
    function pad(n) { return ('00' + n).slice(-3); }
    var LIST = []; SERIES.forEach(function (s) { s.d1.forEach(function (d, i) { LIST.push({ code: pad(s.code + i), d1: d, d2: s.d2 }); }); });
    function byCode(c) { return LIST.filter(function (x) { return x.code === String(c); })[0] || null; }
    function ofSection(d2) { return LIST.filter(function (x) { return x.d2 === d2; }); }

    /* ── Limits ── */
    /* limits of a size in a zone such as H8 or f7: { n, hi, lo, z [upper, lower] } */
    function lim(n, zone) {
        var m = /^([A-Za-z]+)(\d+)$/.exec(zone), hole = m[1] === m[1].toUpperCase(), z = hole ? window.SHAFTFITS.isoHole(n, m[1], +m[2]) : window.SHAFTFITS.isoShaft(n, m[1], +m[2]);
        z = z ? [z[0] / 1000, z[1] / 1000] : [0, 0];
        return { n: n, hi: n + z[0], lo: n + z[1], z: z, zone: zone };
    }
    function scale(L, k) { return { n: L.n * k, hi: L.hi * k, lo: L.lo * k }; }

    /* ── The ring ── */
    /* how much a stretch S (%) thins the section, in %: the equations of ISO 3601-2 */
    function thin(S) { return S <= 0 ? 0 : S <= 3 ? 0.01 + 1.06 * S - 0.1 * S * S : 0.56 + 0.59 * Math.min(S, 25) - 0.0046 * Math.min(S, 25) * Math.min(S, 25); }
    /* growth of a length with temperature from 20 °C, and with a swell in volume (%) for the ring */
    function grow(alpha, T) { return 1 + alpha * 1e-6 * (T - 20); }
    function swollen(alpha, T, sw) { return grow(alpha, T) * Math.cbrt(1 + (sw || 0) / 100); }
    /* volumes of the ring and of a ring-shaped room between two diameters */
    function volRing(d1, d2) { return PI * PI / 4 * d2 * d2 * (d1 + d2); }
    function volRoom(da, db, w) { return PI / 4 * Math.abs(da * da - db * db) * w; }
    /* what the two rounded corners r take off the room: in a groove with its bottom at the diameter d, on a piston or in the bore round a rod, and in a face groove of mean diameter dm */
    function corners(d, r, rod) { return 2 * PI * (r * r * d * (1 - PI / 4) + (rod ? -1 : 1) * r * r * r * (5 / 3 - PI / 2)); }
    function cornersFace(dm, r) { return PI * dm * r * r * (2 - PI / 2); }

    /* ── Drawing ── */
    var D = window.SECDRAW, C = window.CORE;
    /* the deviations are left to the results where the size is too small for them */
    function fit(L, h) { return typeof L === 'string' || D.width(L) + 6 <= h ? L : L.t; }
    /* the ring as made, cut through its axis: the two sections, and behind them the far half of the ring, whose sides run from the middle
       of one section to the middle of the other. V: r, W, lab {d1, d2, od}, face (a view along the axis beside it) */
    function loose(V) {
        var P = new D.Pen(), r = V.r, k = 142 / (r.d1 + 2 * r.d2), a = Math.max(4, r.d2 / 2 * k), y = r.d1 / 2 * k + a, x = a;
        if (V.face) {
            var c = -a - 40 - (y + a);
            P.circle(c, 0, y + a, 'or-body', 'The O-ring along its axis'); P.circle(c, 0, y - a, 'or-hole');
            P.line(c - y - a - 8, 0, c + y + a + 8, 0, 'wd-axis'); P.line(c, -y - a - 8, c, y + a + 8, 'wd-axis');
        }
        P.box(-a, -y, a, y, 'or-far', 'The far half of the ring'); P.line(-a, -y, -a, y, 'or-edge'); P.line(a, -y, a, y, 'or-edge'); [-1, 1].forEach(function (u) { P.circle(0, u * y, a, 'kj-key', 'Section of the O-ring'); });
        P.line(-a - 8, 0, x + 8, 0, 'wd-axis');
        P.dimV(x + 22, -(y - a), y - a, [0, 0], fit(V.lab.d1, 2 * (y - a)));
        if (V.lab.od) { P.dimV(x + 56 + (2 * (y - a) >= D.width(V.lab.d1) + 6 ? 0 : D.width(V.lab.d1)), -(y + a), y + a, [0, 0], V.lab.od); }
        P.dimH(-a, a, y, y + a + 20, V.lab.d2, 'r');
        return P.svg('The O-ring as made, in section' + (V.face ? ' and along its axis' : ''), V.W);
    }
    /* the section of a ring pressed to a height h (px) with its area kept, between x and x + its width: round ends, flat where it bears */
    function squeezedWidth(A, h) { return h > 0 ? (A - PI * h * h / 4) / h + h : 0; }
    /* bars of the least to the greatest value in % for the three states. o: W, rows [[name, low, high, nominal]], lo, hi (marks, null for none),
       name, marks [text low, text high], tip */
    function bars(o) {
        var P = new D.Pen(), L = 92, W = Math.max(280, o.W) - 14, hi = Math.max(o.hi || 0, (o.last || 0) * 1.06, Math.max.apply(null, o.rows.map(function (r) { return r[2]; }))), lo = Math.min(0, Math.min.apply(null, o.rows.map(function (r) { return r[1]; }))), st = [5, 10, 20, 50, 100, 200, 500, 1000, 5000].filter(function (s) { return (hi - lo) / s <= (W - L) / 38 && (hi - lo <= 30 || s >= 10) && (hi - lo <= 60 || s >= 20); })[0] || 10000;
        var x0 = Math.floor(lo / st) * st, x1 = Math.ceil(hi * 1.04 / st) * st, k = (W - L) / (x1 - x0), H = o.rows.length * 30, v;
        function X(q) { return L + (q - x0) * k; }
        var near = o.lo !== null && o.lo !== undefined && o.hi !== null && o.hi !== undefined && X(o.hi) - X(o.lo) < 44;
        P.label(L, -26, o.name, 'wd-gtxt');
        for (v = x0; v <= x1 + 1e-9; v += st) { P.line(X(v), 0, X(v), H, 'or-grid'); P.label(X(v), H + 16, String(v), 'wd-dtxt', 'middle'); }
        /* the limits belong to the ring as fitted, the first row */
        if (o.lo !== null && o.lo !== undefined) { P.box(X(o.lo), 0, X(o.hi), 30, 'or-band'); P.line(X(o.lo), -4, X(o.lo), 30, 'fr-req'); P.label(X(o.lo), -9, C.num(o.lo, 0) + ' %', 'fr-reqtxt', near ? 'end' : 'middle'); }
        if (o.hi !== null && o.hi !== undefined) { P.line(X(o.hi), -4, X(o.hi), 30, 'fr-max'); P.label(X(o.hi), -9, C.num(o.hi, 0) + ' %', 'fr-maxtxt', near ? 'start' : 'middle'); }
        o.rows.forEach(function (r, i) {
            var y = i * 30 + 6;
            P.label(L - 10, y + 13, r[0], 'wd-dtxt', 'end');
            P.box(X(r[1]), y, Math.max(X(r[2]), X(r[1]) + 2), y + 18, 'or-range', r[0] + ': ' + C.num(r[1], 1) + ' % to ' + C.num(r[2], 1) + ' %, nominal ' + C.num(r[3], 1) + ' %', 2);
            P.line(X(r[3]), y, X(r[3]), y + 18, 'or-nom');
        });
        if (o.last) { var ql = o.rows.length - 1, xl = Math.max(X(o.last), X(o.rows[ql][2])) + 5; P.line(X(o.last), H - 30, X(o.last), H, 'fr-max'); P.label(xl, H - 11, C.num(o.last, 0) + ' %', 'fr-maxtxt', 'start'); }
        P.line(L, H, X(x1), H, 'or-axis');
        return P.svg(o.label, o.W);
    }
    /* options for the list of sizes, by section */
    function sizeOptions() {
        return SERIES.map(function (s) { return '<optgroup label="Section d2 ' + s.d2 + ' mm">' + ofSection(s.d2).map(function (x) { return '<option value="' + x.code + '">' + x.code + ' – ' + x.d1 + ' × ' + x.d2 + ' mm</option>'; }).join('') + '</optgroup>'; }).join('');
    }
    window.ORING = { SERIES: SERIES, SECT: SECT, LIST: LIST, RUBBER: RUBBER, METAL: METAL, sect: sect, advised: advised, tolD1: tolD1, byCode: byCode, ofSection: ofSection, gapMax: gapMax, thin: thin, grow: grow, swollen: swollen,
        volRing: volRing, volRoom: volRoom, corners: corners, cornersFace: cornersFace, squeezedWidth: squeezedWidth, lim: lim, scale: scale, fit: fit, loose: loose, bars: bars, sizeOptions: sizeOptions };
})();
