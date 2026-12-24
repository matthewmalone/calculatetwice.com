/* welding.js – the Welding Heat Input, Steel Carbon Equivalent and Welding Preheat Temperature pages: arc processes with their
   thermal efficiency, the specified composition of common steels, the carbon equivalents and three methods for the preheat.
   Energies in kJ/mm, speeds in mm/min, lengths in mm, temperatures in °C, elements in per cent by mass. */
(function () {
    'use strict';
    /* ── Arc processes: number of ISO 4063, name, thermal efficiency of EN 1011-1 ── */
    var PROC = [
        ['111', 'Manual metal arc', 0.8], ['121', 'Submerged arc, solid wire', 1], ['131', 'MIG, solid wire', 0.8], ['135', 'MAG, solid wire', 0.8], ['136', 'MAG, flux cored wire', 0.8],
        ['138', 'MAG, metal cored wire', 0.8], ['114', 'Self-shielded flux cored wire', 0.8], ['141', 'TIG', 0.6], ['15', 'Plasma arc', 0.6]
    ];
    var EL = ['C', 'Si', 'Mn', 'Cu', 'Ni', 'Cr', 'Mo', 'V', 'Nb', 'Ti', 'B'];
    var NAMES = { C: 'Carbon', Si: 'Silicon', Mn: 'Manganese', Cu: 'Copper', Ni: 'Nickel', Cr: 'Chromium', Mo: 'Molybdenum', V: 'Vanadium', Nb: 'Niobium', Ti: 'Titanium', B: 'Boron' };
    /* ── Steels: id, name, group, the limits of the ladle analysis (a maximum, or [least, most]), greatest CE (IIW) of the standard, note ── */
    var STEELS = [
        ['s235jr', 'S235JR', 'EN 10025-2', { C: 0.17, Mn: 1.4, Cu: 0.55 }, 0.35, 'Up to 40 mm'],
        ['s275jr', 'S275JR', 'EN 10025-2', { C: 0.21, Mn: 1.5, Cu: 0.55 }, 0.4, 'Up to 40 mm'],
        ['s355jr', 'S355JR', 'EN 10025-2', { C: 0.24, Si: 0.55, Mn: 1.6, Cu: 0.55 }, 0.45, 'Up to 30 mm'],
        ['s355j2', 'S355J2', 'EN 10025-2', { C: 0.2, Si: 0.55, Mn: 1.6, Cu: 0.55 }, 0.45, 'Up to 30 mm'],
        ['s690ql', 'S690QL', 'EN 10025-6', { C: 0.2, Si: 0.8, Mn: 1.7, Cu: 0.5, Ni: 2, Cr: 1.5, Mo: 0.7, V: 0.12, Nb: 0.06, Ti: 0.05, B: 0.005 }, null, 'Quenched and tempered'],
        ['as250', 'Grade 250', 'AS/NZS 3678', { C: 0.22, Si: 0.55, Mn: 1.7, Cu: 0.4, Ni: 0.5, Cr: 0.25, Mo: 0.1, Ti: 0.04 }, 0.44, 'Plate'],
        ['as350', 'Grade 350', 'AS/NZS 3678', { C: 0.22, Si: 0.55, Mn: 1.7, Cu: 0.4, Ni: 0.5, Cr: 0.25, Mo: 0.35, Ti: 0.04 }, 0.48, 'Plate'],
        ['a36', 'ASTM A36 plate', 'ASTM', { C: 0.25, Si: 0.4, Mn: [0.8, 1.2] }, null, 'Over 20 mm to 40 mm'],
        ['a572', 'ASTM A572 Grade 50', 'ASTM', { C: 0.23, Si: 0.4, Mn: 1.35, V: 0.15 }, null, 'Up to 40 mm'],
        ['a516', 'ASTM A516 Grade 70', 'ASTM', { C: 0.28, Si: [0.15, 0.4], Mn: [0.85, 1.2] }, null, 'Over 12.5 mm to 50 mm'],
        ['a514h', 'ASTM A514 Grade H', 'ASTM', { C: [0.12, 0.21], Si: [0.2, 0.35], Mn: [0.95, 1.3], Ni: [0.3, 0.7], Cr: [0.4, 0.65], Mo: [0.2, 0.3], V: [0.03, 0.08], B: [0.0005, 0.005] }, null, 'Quenched and tempered'],
        ['x65m', 'API 5L X65M', 'API 5L', { C: 0.12, Si: 0.45, Mn: 1.6 }, 0.43, 'PSL 2 welded pipe, Pcm not above 0.25'],
        ['1018', 'SAE 1018', 'SAE', { C: [0.15, 0.2], Mn: [0.6, 0.9] }, null, 'Bar'],
        ['1020', 'SAE 1020', 'SAE', { C: [0.18, 0.23], Mn: [0.3, 0.6] }, null, 'Bar'],
        ['1045', 'SAE 1045', 'SAE', { C: [0.43, 0.5], Mn: [0.6, 0.9] }, null, 'Bar'],
        ['4130', 'SAE 4130', 'SAE', { C: [0.28, 0.33], Si: [0.15, 0.35], Mn: [0.4, 0.6], Cr: [0.8, 1.1], Mo: [0.15, 0.25] }, null, 'Bar'],
        ['4140', 'SAE 4140', 'SAE', { C: [0.38, 0.43], Si: [0.15, 0.35], Mn: [0.75, 1], Cr: [0.8, 1.1], Mo: [0.15, 0.25] }, null, 'Bar'],
        ['4340', 'SAE 4340', 'SAE', { C: [0.38, 0.43], Si: [0.15, 0.35], Mn: [0.6, 0.8], Ni: [1.65, 2], Cr: [0.7, 0.9], Mo: [0.2, 0.3] }, null, 'Bar'],
        ['8620', 'SAE 8620', 'SAE', { C: [0.18, 0.23], Si: [0.15, 0.35], Mn: [0.7, 0.9], Ni: [0.4, 0.7], Cr: [0.4, 0.6], Mo: [0.15, 0.25] }, null, 'Bar']
    ];
    function steel(id) { return STEELS.filter(function (s) { return s[0] === id; })[0] || null; }
    /* the greatest value of each element, or the middle of its range where the standard gives both ends */
    function fill(id, mid) { var s = steel(id), o = {}; EL.forEach(function (e) { var q = s && s[3][e]; o[e] = q === undefined || q === null ? 0 : Array.isArray(q) ? (mid ? +((q[0] + q[1]) / 2).toPrecision(4) : q[1]) : q; }); return o; }

    /* ── Heat input ── U in V, I in A, v in mm/min, k the thermal efficiency ── */
    function arc(U, I, v) { return U * I * 60 / (1000 * v); }
    function speed(U, I, k, Q) { return k * U * I * 60 / (1000 * Q); }

    /* ── Carbon equivalents ── the weight of each element in each of them ── */
    var W = {
        ce: { C: 1, Mn: 1 / 6, Cr: 1 / 5, Mo: 1 / 5, V: 1 / 5, Ni: 1 / 15, Cu: 1 / 15 },
        ces: { C: 1, Si: 1 / 6, Mn: 1 / 6, Cr: 1 / 5, Mo: 1 / 5, V: 1 / 5, Ni: 1 / 15, Cu: 1 / 15 },
        cet: { C: 1, Mn: 1 / 10, Mo: 1 / 10, Cr: 1 / 20, Cu: 1 / 20, Ni: 1 / 40 },
        pcm: { C: 1, Si: 1 / 30, Mn: 1 / 20, Cu: 1 / 20, Cr: 1 / 20, Ni: 1 / 60, Mo: 1 / 15, V: 1 / 10, B: 5 },
        cen: { C: 1, Si: 1 / 24, Mn: 1 / 6, Cu: 1 / 15, Ni: 1 / 20, Cr: 1 / 5, Mo: 1 / 5, Nb: 1 / 5, V: 1 / 5, B: 5 }
    };
    function A(c) { return 0.75 + 0.25 * Math.tanh(20 * (c - 0.12)); }
    /* the share of each element */
    function parts(m, x) { var o = {}, f = m === 'cen' ? A(x.C) : 1; EL.forEach(function (e) { o[e] = (W[m][e] || 0) * x[e] * (e === 'C' ? 1 : f); }); return o; }
    function eq(m, x) { var p = parts(m, x); return EL.reduce(function (a, e) { return a + p[e]; }, 0); }
    /* the ranges of composition for which a method is given: [element, least, most] */
    var RANGE = {
        ce: [['C', 0.05, 0.25], ['Si', 0, 0.8], ['Mn', 0, 1.7], ['Cu', 0, 1], ['Ni', 0, 2.5], ['Cr', 0, 0.9], ['Mo', 0, 0.75], ['V', 0, 0.2]],
        cet: [['C', 0.05, 0.32], ['Si', 0, 0.8], ['Mn', 0.5, 1.9], ['Cu', 0, 0.7], ['Ni', 0, 2.5], ['Cr', 0, 1.5], ['Mo', 0, 0.75], ['V', 0, 0.18], ['Nb', 0, 0.06], ['Ti', 0, 0.12], ['B', 0, 0.005]],
        pcm: [['C', 0, 0.17]]
    };
    function outside(m, x) { return (RANGE[m] || []).filter(function (r) { return x[r[0]] < r[1] - 1e-9 || x[r[0]] > r[2] + 1e-9; }); }
    /* weldability by the IIW carbon equivalent */
    var CLASS = [[0.35, 'Excellent', 'No preheat in most cases'], [0.4, 'Very good', 'Preheat for thick sections or high hydrogen'], [0.45, 'Good', 'Low hydrogen process, preheat for thick sections'], [0.5, 'Fair', 'Low hydrogen process and preheat'], [Infinity, 'Poor', 'Preheat, low hydrogen process and often heat treatment after welding']];
    function weldability(ce) { return CLASS.filter(function (c) { return ce <= c[0] + 1e-9; })[0]; }

    /* ── Preheat ── */
    /* EN 1011-2 method B: t thickness, H diffusible hydrogen in ml/100 g, Q heat input */
    function methodB(cet, t, H, Q) { return 697 * cet + 160 * Math.tanh(t / 35) + 62 * Math.pow(H, 0.35) + (53 * cet - 32) * Q - 328; }
    var RB = { cet: [0.2, 0.5], t: [10, 90], H: [1, 20], Q: [0.5, 4] };
    /* AWS D1.1, control of hydrogen: the least preheat in °C by restraint, thickness and group A to G. 20 is a minimum of 20 °C. -20 stands for "below 20",
       where a lower temperature may be suitable once it is qualified */
    var HT = {
        low: [[-20, -20, -20, -20, 60, 140, 150], [-20, -20, 20, 60, 100, 140, 150], [-20, -20, 20, 80, 110, 140, 150], [20, 20, 40, 95, 120, 140, 150], [20, 20, 40, 95, 120, 140, 150]],
        med: [[-20, -20, -20, -20, 70, 140, 160], [-20, -20, 20, 80, 115, 145, 160], [20, 20, 75, 110, 140, 150, 160], [20, 80, 110, 130, 150, 150, 160], [95, 120, 140, 150, 160, 160, 160]],
        high: [[-20, -20, 20, 40, 110, 150, 160], [-20, 20, 65, 105, 140, 160, 160], [20, 85, 115, 140, 150, 160, 160], [115, 130, 150, 150, 160, 160, 160], [115, 130, 150, 150, 160, 160, 160]]
    };
    /* the level by the measured hydrogen: H1 below 5 ml/100 g, H2 below 10, H3 for the rest */
    function hydrogen(pcm, t, H, rest) {
        var h = H < 5 ? 0 : H < 10 ? 1 : H <= 30 ? 2 : -1, p = [0.18, 0.23, 0.28, 0.33, 0.38].findIndex(function (q) { return pcm < q; }), k = t < 10 ? 0 : [20, 38, 75].findIndex(function (q) { return t <= q; }) + 1;
        if (h < 0 || p < 0) { return { T: NaN, group: '', level: h < 0 ? '' : 'H' + (h + 1) }; }
        var v = HT[rest][k === 0 && t >= 10 ? 4 : k][p + h];
        return { T: Math.abs(v), low: v < 0, group: 'ABCDEFG'.charAt(p + h), level: 'H' + (h + 1), index: 12 * pcm + Math.log10([5, 10, 30][h]) };
    }
    /* the cracking parameter of Ito and Bessyo */
    function cracking(pcm, t, H) { var p = pcm + t / 600 + H / 60; return { Pc: p, T: 1440 * p - 392 }; }

    window.WELDING = { PROC: PROC, EL: EL, NAMES: NAMES, STEELS: STEELS, steel: steel, fill: fill, arc: arc, speed: speed, W: W, A: A, parts: parts, eq: eq, RANGE: RANGE, outside: outside, weldability: weldability, methodB: methodB, RB: RB, hydrogen: hydrogen, cracking: cracking };
})();
