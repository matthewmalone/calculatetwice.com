/* fatigue.js – endurance limit with its factors, criteria for steady and alternating stress, S-N curves, mean stress corrections and Miner's sum. MPa, mm, °C, cycles. Shared code: section-draw.js for the drawing of the stress over time. */
(function () {
    'use strict';
    var KPSI = 6.894757;
    /* name, yield strength, tensile strength, family */
    var MAT = { s235: ['Structural steel S235', 235, 360, 'st'], s355: ['Structural steel S355', 355, 470, 'st'], c45n: ['Carbon steel C45, normalised', 305, 580, 'st'], c45q: ['Carbon steel C45, quenched and tempered', 430, 650, 'st'], cr42: ['Alloy steel 42CrMo4, quenched and tempered', 750, 1000, 'st'], cr34: ['Alloy steel 34CrNiMo6, quenched and tempered', 900, 1100, 'st'], a304: ['Stainless steel 1.4301', 190, 500, 'st'], gjs: ['Ductile cast iron EN-GJS-400-15', 250, 400, 'ir'], al60: ['Aluminium alloy EN AW-6082 T6', 260, 310, 'al'] };
    /* measured curves: name, yield, tensile, fatigue strength coefficient and exponent, Walker exponent, family. Unnotched bars, no mean stress */
    var SN = { m1015: ['Carbon steel AISI 1015, normalised', 228, 415, 1020, -0.138, 'st'], mstr: ['Structural steel, hot rolled, yield 322 MPa', 322, 557, 1089, -0.115, 'st'], mqt: ['Weldable steel, quenched and tempered, yield 683 MPa', 683, 758, 938, -0.0648, 'st'], m1045: ['Carbon steel AISI 1045, normalised', 382, 621, 948, -0.092, 'st'], m4340: ['Alloy steel AISI 4340, yield 1103 MPa', 1103, 1172, 1758, -0.0977, 'st'], h4340: ['Alloy steel AISI 4340, 409 HB', 1371, 1468, 1879, -0.0859, 'st'], m4142: ['Alloy steel AISI 4142, 450 HB', 1584, 1757, 1937, -0.0762, 'st'], m2024: ['Aluminium alloy 2024-T4', 303, 476, 900, -0.102, 'al', 0.52], n2024: ['Aluminium alloy 2024-T351', 379, 469, 927, -0.113, 'al', 0.56], m7075: ['Aluminium alloy 7075-T6', 469, 578, 1466, -0.143, 'al', 0.45], mti: ['Titanium alloy Ti-6Al-4V, yield 1185 MPa', 1185, 1233, 2030, -0.104, 'ti', 0.45] };
    /* endurance limit of the polished test bar and the cycles it is given for */
    function bar(Su, f) { return f === 'al' ? { S: Su < 330 ? 0.4 * Su : 130, N: 5e8 } : f === 'ir' ? { S: Su < 400 ? 0.4 * Su : 160, N: 1e6 } : { S: Su <= 1400 ? 0.5 * Su : 700, N: 1e6 }; }
    var FIN = { ground: [1.58, -0.085], mach: [4.51, -0.265], hot: [57.7, -0.718], forge: [272, -0.995] };
    function surface(k, Su) { return FIN[k] ? Math.min(1, FIN[k][0] * Math.pow(Su, FIN[k][1])) : 1; }
    /* effective diameter and size factor */
    function size(d) { return d <= 2.79 ? 1 : d <= 51 ? 1.24 * Math.pow(d, -0.107) : 1.51 * Math.pow(d, -0.157); }
    function temp(T) { var F = Math.max(70, T * 1.8 + 32); return 0.975 + 0.432e-3 * F - 0.115e-5 * F * F + 0.104e-8 * F * F * F - 0.595e-12 * F * F * F * F; }
    var REL = { 50: 0, 90: 1.288, 95: 1.645, 99: 2.326, 99.9: 3.091, 99.99: 3.719, 99.999: 4.265, 99.9999: 4.753 };
    function rel(p) { return 1 - 0.08 * (REL[p] || 0); }
    /* notch factor after Neuber for steel: Kt, notch radius mm, tensile strength MPa */
    function neuber(Kt, r, Su, tor) { var s = Math.max(50, Math.min(250, Su / KPSI)), a = tor ? 0.190 - 2.51e-3 * s + 1.35e-5 * s * s - 2.67e-8 * s * s * s : 0.246 - 3.08e-3 * s + 1.51e-5 * s * s - 2.67e-8 * s * s * s; a = Math.max(0, a) * Math.sqrt(25.4); return { a: a * a, q: 1 / (1 + a / Math.sqrt(r)), Kf: 1 + (Kt - 1) / (1 + a / Math.sqrt(r)) }; }
    /* ── Criteria ── the amplitude allowed at the mean stress m. Se endurance limit, Su and Sy strengths of the kind of stress */
    var CRIT = { mg: 'Modified Goodman', go: 'Goodman', ge: 'Gerber', so: 'Soderberg', el: 'ASME elliptic' };
    function allow(k, m, Se, Su, Sy) {
        if (k === 'y') { return Math.max(0, Sy - Math.abs(m)); } if (k === 'mg') { return Math.min(allow('go', m, Se, Su, Sy), allow('y', m, Se, Su, Sy)); }
        if (m <= 0) { return Se; } return Math.max(0, k === 'go' ? Se * (1 - m / Su) : k === 'ge' ? Se * (1 - m * m / (Su * Su)) : k === 'so' ? Se * (1 - m / Sy) : Se * Math.sqrt(Math.max(0, 1 - m * m / (Sy * Sy))));
    }
    /* safety factor. path: p both parts grow, a the amplitude grows, m the mean stress grows */
    function factor(k, a, m, Se, Su, Sy, path) {
        if (k === 'mg') { return Math.min(factor('go', a, m, Se, Su, Sy, path), factor('y', a, m, Se, Su, Sy, path)); }
        /* the part that stays fixed is checked first. When it reaches the limit alone the factor is 0, whatever the other part, and only then can a part of 0 grow without limit */
        if (path === 'a') { var A = allow(k, m, Se, Su, Sy); return A <= 0 ? 0 : a > 0 ? A / a : Infinity; }
        if (path === 'm') { if (k === 'y') { return a >= Sy ? 0 : m === 0 ? Infinity : (Sy - a) / Math.abs(m); } if (a > Se) { return 0; } return m <= 0 ? Infinity : (k === 'go' ? Su * (1 - a / Se) : k === 'ge' ? Su * Math.sqrt(1 - a / Se) : k === 'so' ? Sy * (1 - a / Se) : Sy * Math.sqrt(1 - a * a / (Se * Se))) / m; }
        if (k === 'y') { return Sy / (a + Math.abs(m)); } if (m <= 0) { return a > 0 ? Se / a : Infinity; }
        if (k === 'go') { return 1 / (a / Se + m / Su); } if (k === 'so') { return 1 / (a / Se + m / Sy); } if (k === 'el') { return 1 / Math.sqrt(a * a / (Se * Se) + m * m / (Sy * Sy)); }
        return 2 / (a / Se + Math.hypot(a / Se, 2 * m / Su));                                  /* Gerber, written without a difference of nearly equal numbers */
    }
    /* ── S-N curves ── a list of straight pieces in the logarithms: points [N, S] and what follows after the last one: 0 endless life, a slope k (S^k N constant), or null for the slope of the last piece.
       before the first point the first slope goes on */
    function share(Su) { var s = Su / KPSI; return s < 70 ? 0.9 : 1.06 - 2.8e-3 * Math.min(200, s) + 6.9e-6 * Math.pow(Math.min(200, s), 2); }
    function slope(a, b) { return Math.log(b[0] / a[0]) / Math.log(a[1] / b[1]); }
    function curve(o) {
        if (o.ty === 'ec3') { var D = o.cat / o.gam * Math.pow(0.4, 1 / 3), L = D * Math.pow(0.05, 0.2); return { pts: [[2e6, o.cat / o.gam], [5e6, D]].concat(o.vary ? [[1e8, L]] : []), after: 0, limit: o.vary ? L : D, k: 3, range: true, D: D, L: L }; }
        if (o.ty === 'bas') { var p = [[1e3, o.sf * Math.pow(2e3, o.b)], [1e6, o.sf * Math.pow(2e6, o.b)]]; if (o.Se) { var l = Math.min(290, Math.log10(o.Se / o.sf) / o.b - Math.log10(2)), n = Math.pow(10, l), n0 = Math.min(1e3, n / 10);          /* the knee, from the logarithm: a very low limit may lie past any number */
            return { pts: [[n0, o.sf * Math.pow(2 * n0, o.b)], [n, l < 290 ? o.Se : o.sf * Math.pow(10, o.b * (l + Math.log10(2)))]], after: o.vary === 'h' ? 'h' : o.vary === 'e' ? null : 0, limit: o.vary ? 0 : o.Se, k: -1 / o.b, knee: n, Sk: o.Se }; } return { pts: p, after: null, limit: 0, k: -1 / o.b }; }
        /* two points, the second one at the knee */
        var k = slope(o.p1, o.p2); return { pts: [o.p1, o.p2], after: o.vary === 'h' ? 'h' : o.vary === 'e' || o.open ? null : 0, limit: o.vary || o.open ? 0 : o.p2[1], k: k, knee: o.p2[0] };
    }
    /* cycles to failure at the amplitude (or range) S */
    /* a life past 10³⁰⁰ is held there: it is a very long life, not the endless one under an endurance limit */
    function past(N0, q, k) { var l = Math.log10(N0) + k * Math.log10(q); return l > 300 ? 1e300 : N0 * Math.pow(q, k); }
    function life(c, S) {
        var p = c.pts, n = p.length, i, k; if (!(S > 0) || S <= c.limit * (1 + 1e-12)) { return Infinity; } for (i = 1; i < n; i++) { k = slope(p[i - 1], p[i]); if (S >= p[i][1]) { return past(p[i][0], p[i][1] / S, k); } }
        k = slope(p[n - 2], p[n - 1]); if (c.after === 'h') { k = 2 * k - 1; } return past(p[n - 1][0], p[n - 1][1] / S, k);
    }
    /* the same in the logarithm of the life, with no ceiling, and the way back */
    function lifeLog(c, S) {
        var p = c.pts, n = p.length, i, k; if (!(S > 0) || S <= c.limit * (1 + 1e-12)) { return Infinity; }
        for (i = 1; i < n; i++) { k = slope(p[i - 1], p[i]); if (S >= p[i][1]) { return Math.log10(p[i][0]) + k * Math.log10(p[i][1] / S); } }
        k = slope(p[n - 2], p[n - 1]); return Math.log10(p[n - 1][0]) + (c.after === 'h' ? 2 * k - 1 : k) * Math.log10(p[n - 1][1] / S);
    }
    function strengthLog(c, L) { var p = c.pts, q = p[p.length - 1], k; if (L <= Math.log10(q[0])) { return strength(c, Math.pow(10, L)); } if (c.after === 0) { return q[1]; } k = slope(p[p.length - 2], q); return q[1] * Math.pow(10, (Math.log10(q[0]) - L) / (c.after === 'h' ? 2 * k - 1 : k)); }
    /* the amplitude for a life of N cycles */
    function strength(c, N) { var p = c.pts, n = p.length, i, k; for (i = 1; i < n; i++) { k = slope(p[i - 1], p[i]); if (N <= p[i][0] || (i === n - 1 && c.after === null)) { return p[i][1] * Math.pow(p[i][0] / N, 1 / k); } } k = slope(p[n - 2], p[n - 1]); return c.after === 'h' ? p[n - 1][1] * Math.pow(p[n - 1][0] / N, 1 / (2 * k - 1)) : p[n - 1][1]; }
    /* the fully reversed amplitude that does the same harm as the amplitude a with the mean stress m. q: Su, Sy, sf, gam */
    var MEAN = { n: 'None', go: 'Goodman', ge: 'Gerber', so: 'Soderberg', mo: 'Morrow', sw: 'Smith, Watson and Topper', wa: 'Walker' };
    function reversed(k, a, m, q) {
        var s = a + m, d; if (k === 'n' || a <= 0) { return a; } if (k === 'sw') { return s > 0 ? Math.sqrt(s * a) : 0; } if (k === 'wa') { return s > 0 ? Math.pow(s, 1 - q.gam) * Math.pow(a, q.gam) : 0; } if (k === 'mo') { d = 1 - m / q.sf; return d > 0 ? a / d : Infinity; }
        if (m <= 0) { return a; } d = k === 'go' ? 1 - m / q.Su : k === 'ge' ? 1 - Math.pow(m / q.Su, 2) : 1 - m / q.Sy; return d > 0 ? a / d : Infinity;
    }
    /* whether a correction can give a life: those that use the greatest stress need it to be tensile */
    function suits(k, a, m) { return !(k === 'sw' || k === 'wa') || a + m > 0; }
    function walker(Su, f) { return f === 'st' ? Math.max(0.3, Math.min(0.8, 0.8818 - 2.0e-4 * Su)) : f === 'al' ? 0.5 : 0.45; }
    /* names of round numbers on a logarithmic axis */
    function pow10(v) { var e = Math.round(Math.log10(v)); return Math.abs(v / Math.pow(10, e) - 1) < 1e-6 ? '10' + String(e).split('').map(function (c) { return '⁰¹²³⁴⁵⁶⁷⁸⁹'.charAt(+c) || '⁻'; }).join('') : ''; }
    /* the stress over time. V: max, min, lab(v), W */
    function wave(V) {
        var D = window.SECDRAW, P = new D.Pen(), hi = Math.max(0, V.max), lo = Math.min(0, V.min), k = 150 / (hi - lo || 1), L = 230, m = (V.max + V.min) / 2, a = (V.max - V.min) / 2, q = [], i, X = L + 20, y = function (v) { return -v * k; };
        for (i = 0; i <= 150; i++) { q.push([L * i / 150, y(m + a * Math.sin(2 * Math.PI * 2.5 * i / 150))]); }
        P.line(0, y(hi) - 14, 0, y(lo) + 8, 'pl-axis'); P.line(0, 0, L + 3, 0, 'pl-axis'); P.line(0, y(m), L, y(m), 'mc-ray0'); P.poly(q, 'fa-wave', true); P.label(-6, y(hi) - 14, V.name, null, 'end'); P.label(4, lo < 0 ? 14 : 15, '');
        var N = [[V.max, V.nm[0]], [m, V.nm[1]], [V.min, V.nm[2]]].map(function (n) { return { y: y(n[0]), h: y(n[0]), t: n[1] + ' ' + V.lab(n[0]) }; }); if (a * k < 15) { N[0].h = N[1].h - 15; N[2].h = N[1].h + 15; }
        N.forEach(function (n) { P.line(L + 3, n.y, X, n.y, 'wd-ext'); P.line(X, n.y, X + 10, n.h, 'wd-ext'); P.label(X + 14, n.h + 4, n.t); });
        if (a * k > 9) { P.dimV(-22, y(V.max), y(m), 0, V.nm[3] + ' ' + V.lab(a)); }
        return P.svg('The stress over time', V.W);
    }
    window.FATIGUE = { lifeLog: lifeLog, strengthLog: strengthLog, wave: wave, MAT: MAT, SN: SN, bar: bar, FIN: FIN, surface: surface, size: size, temp: temp, REL: REL, rel: rel, neuber: neuber, CRIT: CRIT, allow: allow, factor: factor, share: share, slope: slope, curve: curve, life: life, strength: strength, MEAN: MEAN, reversed: reversed, suits: suits, walker: walker, pow10: pow10 };
})();
