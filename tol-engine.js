/* tol-engine.js – limits and fits: ISO 286 fits (the deviations from fits-engine.js), ANSI B4.1 preferred fits, the design of an
   ISO fit for a wanted clearance or interference, ISO 2768-1 general tolerances. Deviations in µm (ISO) and thousandths of an
   inch (ANSI); sizes in mm and inches. */
(function () {
    'use strict';
    var F = window.SHAFTFITS, D = window.TOL_DATA;
    if (!F || !D) { return; }
    var ANSI_MAX = 19.69, ISO_MAX = 3150;
    /* a fit from its two zones: limits, the maximum and minimum clearance (negative is interference), its kind */
    function fit(h, s) {
        if (!h || !s) { return null; }
        var Cmax = h[0] - s[1], Cmin = h[1] - s[0];
        return { ES: h[0], EI: h[1], es: s[0], ei: s[1], Th: h[0] - h[1], Ts: s[0] - s[1], Cmax: Cmax, Cmin: Cmin, mean: (Cmax + Cmin) / 2, kind: Cmin >= 0 ? 'clearance' : Cmax <= 0 ? 'interference' : 'transition' };
    }
    function isoFit(size, H, hit, S, sit) { return fit(F.isoHole(size, H, hit), F.isoShaft(size, S, sit)); }
    function itGrade(size, it) { var r = F.TABLES.isoIT; for (var i = 1; i < r.length; i++) { if (size <= r[i][0]) { var x = r[i][it + 2]; return typeof x === 'number' ? x : NaN; } } return NaN; }
    /* ── ANSI B4.1 ── */
    function ansiTol(size, grade) { var r = D.ansiGrade; for (var i = 0; i < r.length; i++) { if (size <= r[i][0]) { var x = r[i][grade - 3]; return typeof x === 'number' ? x : NaN; } } return NaN; }
    function ansiCol(sym, it) {
        var s = sym.toUpperCase();
        var m = { C: 1, H: 10, JS: 11, K: 12, P: 15, R: 16, S: 17, T: 18, U: 19, X: 20 };
        if (m[s] !== undefined) { return m[s]; }
        if (s === 'D') { return it < 9 ? 2 : 3; } if (s === 'E') { return it < 9 ? 4 : 5; } if (s === 'F') { return it < 8 ? 6 : 7; } if (s === 'G') { return it < 6 ? 8 : 9; } if (s === 'N') { return it < 6 ? 13 : 14; }
        if (s === 'SHAFT') { return { 1: 21, 2: 23, 3: 25, 4: 27, 5: 22, 6: 24, 7: 26, 8: 28 }[it] || 10; }
        return 10;
    }
    /* [fit, over, to, hole upper, shaft upper, shaft lower] from the printed ANSI B4.1 tables, each consistent with its printed limits of clearance or interference */
    var ANSI_EXC = [['RC 1', 0, 0.12, 0.2, -0.1, -0.25], ['RC 2', 0, 0.12, 0.25, -0.1, -0.3], ['LC 1', 0, 0.12, 0.25, 0, -0.2],
        ['LT 1', 0, 0.12, 0.4, 0.12, -0.12], ['LT 1', 1.97, 3.15, 1.2, 0.3, -0.3], ['LT 1', 3.15, 4.73, 1.4, 0.4, -0.4],
        ['LT 2', 12.41, 15.75, 3.5, 1.0, -1.0], ['LT 2', 15.75, 19.69, 4.0, 1.2, -1.2],
        ['LN 1', 0, 0.12, 0.25, 0.45, 0.25], ['LN 1', 0.40, 0.71, 0.4, 0.8, 0.4], ['LN 1', 0.71, 1.19, 0.5, 1.0, 0.5], ['LN 1', 1.19, 1.97, 0.6, 1.1, 0.6]];
    function ansiDev(size, sym, it) { var r = D.ansiDev; for (var i = 0; i < r.length; i++) { if (size <= r[i][0]) { return r[i][ansiCol(sym, it)]; } } return null; }
    function ansiOK(size, name) { var n = name.replace(/S$/, '').trim(); if (!(size > 0) || size > ANSI_MAX) { return false; } if (n === 'FN 3' && size <= 0.95) { return false; } if ((n === 'LT 3' || n === 'LT 4') && size <= 0.24) { return false; } return true; }
    /* one of the preferred fits by its row in the list; system 'H' hole basis or 'S' shaft basis */
    function ansiFit(size, k, system) {
        var row = D.ansiPref.H[k]; if (!row || !ansiOK(size, row[0])) { return null; }
        var hit = row[3], sym = row[4], sit = row[5], HU = ansiTol(size, hit), dev = ansiDev(size, sym, sit), st = ansiTol(size, sit), SU, SL, s = sym.toUpperCase();
        if (s === 'SHAFT') { SU = dev; SL = ansiDev(size, sym, sit + 4); }
        else if (s === 'JS') { SU = st / 2; SL = -SU; }
        else if (s === 'H') { SU = 0; SL = -st; }
        else if ('CDEFG'.indexOf(s) >= 0) { SU = dev; SL = SU - st; }
        else { SL = dev; SU = SL + st; }
        /* where the printed ANSI B4.1 table differs from the build from grades and deviations, the printed limits hold */
        var ex = ANSI_EXC.filter(function (q) { return q[0] === row[0] && size > q[1] && size <= q[2]; })[0];
        if (ex) { HU = ex[3]; SU = ex[4]; SL = ex[5]; }
        if (![HU, SU, SL].every(function (x) { return typeof x === 'number' && isFinite(x); })) { return null; }
        var HL = 0;
        if (system === 'S') { SL -= SU; HU -= SU; HL -= SU; SU = 0; }
        var f = fit([HU, HL], [SU, SL]);
        f.name = system === 'S' ? D.ansiPref.S[k][0] : row[0]; f.zones = system === 'S' ? D.ansiPref.S[k].slice(1, 3) : row.slice(1, 3);
        return f;
    }
    /* ── Fit design: every hole basis (H) or shaft basis (h) pair of general-use zones, the hole of the same grade as the shaft or up
       to two coarser, ranked by how far its largest and least
       clearance lie from those wanted (clearance positive, interference negative) ── */
    function design(size, system, cmin, cmax, kind, n) {
        var out = [], T = F.TABLES, holes = T.isoHoleList, shafts = T.isoShaftList, g, i, j;
        function add(H, hit, S, sit) {
            var f = isoFit(size, H, hit, S, sit); if (!f) { return; }
            if (kind && f.kind !== kind) { return; }
            f.H = H; f.hit = hit; f.S = S; f.sit = sit; f.score = Math.abs(f.Cmax - cmax) + Math.abs(f.Cmin - cmin); out.push(f);
        }
        if (system === 'H') { for (g = 5; g <= 12; g++) { for (i = 0; i < shafts.length; i++) { for (j = shafts[i][1]; j <= shafts[i][2]; j++) { if (j <= g && g - j <= 2) { add('H', g, shafts[i][0], j); } } } } }
        else { for (g = 4; g <= 12; g++) { for (i = 0; i < holes.length; i++) { for (j = holes[i][1]; j <= holes[i][2]; j++) { if (j >= g && j - g <= 2) { add(holes[i][0], j, 'h', g); } } } } }
        out.sort(function (a, b) { return a.score - b.score; });
        return out.slice(0, n || 15);
    }
    /* the preferred fits of a system and kind: [H letter, grade, s letter, grade, starred] */
    function isoList(system, kind) { return D.iso[(system === 'H' ? 'H' : 'S') + (kind === 'clearance' ? 'C' : kind === 'transition' ? 'T' : 'I')] || []; }
    /* ── ISO 2768-1 ── */
    function g2768(cls, size) {
        var G = D.g2768, i, lin = NaN, edge = NaN;
        if (size >= 0.5) { for (i = 0; i < G.linTo.length; i++) { if (size <= G.linTo[i]) { lin = G.lin[cls][i]; break; } } }
        if (size >= 0.5) { edge = size <= 3 ? G.edge[cls][0] : size <= 6 ? G.edge[cls][1] : G.edge[cls][2]; }
        return { lin: lin === null ? NaN : lin, edge: edge };
    }
    function ang2768(cls, L) { var G = D.g2768; for (var i = 0; i < 4; i++) { if (L <= G.angTo[i]) { return G.ang[cls][i]; } } return G.ang[cls][4]; }
    window.TOL = { fit: fit, isoFit: isoFit, itGrade: itGrade, ansiTol: ansiTol, ansiFit: ansiFit, ansiOK: ansiOK, design: design, isoList: isoList, g2768: g2768, ang2768: ang2768, ISO_MAX: ISO_MAX, ANSI_MAX: ANSI_MAX, D: D, F: F };
})();
