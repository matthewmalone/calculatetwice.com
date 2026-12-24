/* thermal-engine.js – the effect of temperature on the expansion coefficient and the modulus of elasticity of metals.
   Everything in SI: temperatures °C, expansion coefficients 10⁻⁶/°C, moduli in Pa, lengths in mm.
   The empirical model: for each material group, the rise of the mean coefficient of expansion (heating from 20 °C) over
   each 100 °C step, and the number of degrees of heating that lower the modulus by one percent in each temperature band.
   It holds from −200 °C to 1000 °C; outside a group's own range the curve is an estimate. Data: thermal-data.js. */
(function () {
    'use strict';
    var D = window.THERMAL_DATA;
    if (!D) { return; }
    var TMIN = -200, TMAX = 1000, AMIN = 0, AMAX = 100;
    function clampT(t) { return Math.max(TMIN, Math.min(TMAX, t)); }

    /* ── Expansion: tenths of 10⁻⁶/°C that the mean coefficient gains per 100 °C, from −200 °C up ── */
    var AINC = {
        1: [16, 11, 10, 9, 8, 6, 4, 2, 1, -16, -12, 8], 2: [16, 11, 10, 10, 9, 7, 4, 3, 2, -17, -13, 8],
        4: [15, 10, 9, 6, 6, 5, 5, 4, 2, -14, -1, 10], 5: [16, 11, 10, 9, 6, 4, 3, 2, 1, -15, -6, 10], 6: [15, 10, 9, 8, 6, 3, 2, 2, 1, -14, -1, 10],
        7: [16, 11, 10, 9, 7, 5, 3, 2, 2, -15, -9, 10], 8: [16, 11, 10, 9, 8, 5, 3, 2, 2, -15, -9, 10], 10: [16, 11, 10, 9, 8, 5, 3, 2, 1, -15, -6, 10],
        11: [14, 9, 8, 6, 5, 5, 4, 2, -1, -14, 3, 10], 12: [15, 10, 8, 8, 5, 3, 2, 2, 0, -13, 3, 10],
        15: [13, 9, 8, 6, 4, 2, 1, -9, -13, 6, 10, 12], 17: [15, 9, 6, 5, 4, 3, 3, 2, -1, -10, 5, 9], 19: [18, 11, 8, 5, 5, 4, 4, 4, 4, 3, 3, 2],
        21: [16, 10, 10, 9, 8, 5, 3, 3, 2, 15, 5, 3], 23: [16, 10, 10, 10, 6, 4, 3, 2, 1, 15, 5, 3], 24: [16, 11, 11, 11, 7, 5, 3, 3, 2, 15, 5, 3],
        26: [15, 9, 8, 6, 5, 4, 4, 3, 3, 15, 5, 3], 31: [26, 13, 11, 10, 9, 9, 9, 8, 8, 8, 7, 7], 33: [15, 8, 7, 5, 4, 6, 6, 5, 5, 4, 4, 3],
        34: [15, 8, 9, 11, 10, 7, 7, 6, 6, 5, 5, 4], 35: [13, 10, 8, 6, 4, 3, 2, 3, 6, 8, 10, 10], 37: [10, 5, 3, 3, 3, 2, 2, 2, 1, 1, 1, 1],
        39: [25, 15, 11, 10, 9, 9, 8, 8, 8, 7, 7, 7], 40: [25, 15, 11, 10, 9, 9, 8, 8, 8, 7, 7, 7], 41: [16, 12, 11, 10, 8, 5, 5, 4, 3, 2, 2, 2],
        42: [12, 5, 5, 5, 5, 4, 4, 5, 5, 6, 7, 7], 46: [10, 8, 8, 8, 7, 6, 6, 5, 5, 7, 8, 8]
    };
    var AINC_ELSE = [16, 10, 10, 8, 6, 4, 3, 2, 2, 1, 1, 0];
    /* mean coefficient for heating from 20 °C to t, from the 20–100 °C value a100 */
    function at20(id, a100, t) {
        if (a100 < AMIN || a100 > AMAX) { return a100; }
        var g = AINC[id] || AINC_ELSE, inc = 0, i, ti;
        if (t < 100) {
            if (t <= 20) {
                inc -= g[2] * 0.8;
                if (t <= -70) { inc -= g[1] * 0.9; inc -= g[0] * ((-70 - Math.max(t, -200)) / 100); }
                else { inc -= g[1] * ((20 - t) / 100); }
            } else { inc -= g[2] * ((100 - t) / 100); }
        } else {
            i = 3; ti = 100;
            while (i < 12 && ti < t) { ti += 100; inc += g[i]; if (ti > t) { inc -= g[i] * ((ti - t) / 100); } i++; }
        }
        return Math.max(AMIN, Math.min(AMAX, a100 + inc / 10));
    }
    /* mean coefficient for heating from t1 to t2 */
    function at(id, a100, t1, t2) {
        t1 = clampT(t1); t2 = clampT(t2);
        if (t2 === t1) { t2 = t2 + 1; }
        var a1 = at20(id, a100, t1), a2 = at20(id, a100, t2);
        return Math.max(0, (a2 * (t2 - 20) - a1 * (t1 - 20)) / (t2 - t1));
    }
    /* the 20–100 °C value from a known mean coefficient for t1 to t2: the model is a constant offset, so the inverse is direct
       (then a few steps more in case the clamps at 0 and 100 bite) */
    function a100From(id, aT, t1, t2) {
        if (!(aT > 0)) { return NaN; }
        var a = aT - (at(id, 20, t1, t2) - 20), k;
        for (k = 0; k < 20; k++) { var e = at(id, a, t1, t2) - aT; if (Math.abs(e) < 1e-10) { break; } a -= e; }
        return Math.max(AMIN, Math.min(AMAX, a));
    }

    /* ── Modulus: degrees of heating per one percent fall, in the bands below −30, −30–20 … above 800 °C ── */
    var EDEG = {
        1: [36, 34, 32, 31, 15, 7, 9, 13], 2: [36, 33, 31, 30, 15, 7, 9, 13], 4: [34, 33, 33, 32, 16, 9, 10, 14], 5: [35, 32, 32, 31, 24, 17, 9, 14],
        6: [34, 31, 31, 30, 24, 18, 9, 14], 7: [35, 34, 32, 30, 15, 7, 8, 13], 8: [35, 34, 33, 31, 15, 7, 10, 13], 10: [35, 34, 33, 31, 15, 7, 10, 13],
        11: [38, 26, 31, 37, 24, 9, 10, 14], 12: [38, 24, 30, 36, 26, 8, 9, 14], 15: [30, 33, 36, 39, 22, 7, 10, 14], 17: [32, 32, 28, 24, 26, 7, 10, 14],
        19: [31, 31, 30, 26, 26, 22, 18, 21], 21: [40, 48, 38, 30, 28, 22, 14, 16], 23: [45, 58, 40, 20, 24, 22, 14, 16], 24: [45, 58, 40, 20, 24, 22, 14, 16],
        26: [38, 30, 28, 29, 27, 24, 16, 18], 31: [22, 18, 14, 8, 5, 8, 10, 14], 33: [37, 32, 30, 22, 15, 6, 8, 12], 34: [37, 32, 30, 22, 15, 6, 8, 12],
        35: [32, 34, 41, 45, 35, 27, 18, 20], 37: [32, 22, 18, 17, 15, 13, 11, 15], 39: [24, 9, 6, 4, 7, 12, 14, 14], 40: [24, 13, 11, 8, 4, 8, 12, 16],
        41: [36, 50, 50, 36, 16, 7, 5, 8], 42: [28, 34, 36, 32, 28, 26, 24, 28], 46: [30, 32, 34, 32, 32, 30, 19, 22]
    };
    var EDEG_ELSE = [36, 32, 26, 21, 17, 13, 10, 12], EBAND = [-30, 20, 100, 200, 300, 450, 600, 800];
    /* the modulus at t as a share of the modulus at 20 °C */
    function modulusFactor(id, t) {
        t = clampT(t);
        var g = EDEG[id] || EDEG_ELSE, p = 0, k;
        if (t < EBAND[0]) { p = (t - EBAND[0]) / g[0] + (EBAND[0] - EBAND[1]) / g[1]; }
        else {
            p = (Math.min(t, EBAND[2]) - EBAND[1]) / g[1];                /* −30 to 100 °C */
            for (k = 2; k < 8; k++) {
                var lo = EBAND[k], hi = k < 7 ? EBAND[k + 1] : Infinity;
                if (t > lo) { p += (Math.min(t, hi) - lo) / g[k]; }
            }
        }
        p = Math.max(-25, Math.min(95, p));
        return 1 - p / 100;
    }
    function eAt(id, e20, t) { return e20 * modulusFactor(id, t); }
    function e20From(id, eT, t) { return eT / modulusFactor(id, t); }

    /* ── Groups ── */
    function group(list, gp) { return list[gp - 1]; }          /* gp: 1-based row, as the material lists give it */
    var AG = D.ag, EG = D.eg;
    function aGroup(gp) { var r = group(AG, gp); return r && { name: r[0], flag: r[1], id: r[2], a100: r[3], aRange: r[5], aRangeF: r[6], tmin: r[7], tmax: r[8], tlim: r[9] }; }
    function eGroup(gp) { var r = group(EG, gp); return r && { name: r[0], flag: r[1], id: r[2], e20: r[3] * 1e9, eRange: r[5], eRangeF: r[6], tmin: r[7], tmax: r[8], tlim: r[9], nu: r[10] }; }
    /* the first real group at or after a row (headers and separators point on to the next) */
    function realRow(list, gp) { while (gp <= list.length && list[gp - 1][1] !== 0) { gp++; } return Math.min(gp, list.length); }

    /* the range a group's model was built on and where its metals start to melt, by the id of the group; null for an id not listed */
    function range(id) { var r = AG.filter(function (q) { return q[2] === id && q[1] === 0; })[0]; return r ? { tmin: r[7], tmax: r[8], tlim: r[9] } : null; }
    /* how far a solid part of group id can be trusted at the temperatures ts: '' within the group's range, 'est' outside it, 'model'
       outside the model, 'melt' above the start of melting. own: its coefficient is given, so only the melting counts */
    function state(id, ts, own) {
        var g = id ? range(id) : null;
        if (g && ts.some(function (t) { return t > g.tlim; })) { return 'melt'; }
        if (own) { return ''; }
        if (ts.some(function (t) { return t < TMIN || t > TMAX; })) { return 'model'; }
        return g && ts.some(function (t) { return t < g.tmin || t > g.tmax; }) ? 'est' : '';
    }

    /* ── One part heated from tI to tE, the expansion known as aK for t1 to t2 ── */
    function expansion(I) {
        var g = aGroup(I.gp), o = { g: g };
        o.a100 = a100From(g.id, I.aK, I.t1, I.t2);
        /* the entered mean coefficient holds for the interval it was given for, so there it is used as it is. For another interval the model
           has to give the entered value back, or it says nothing about this material */
        function eq(a, b) { return Math.abs(a - b) < 1e-6; }
        o.same = (eq(I.tI, I.t1) && eq(I.tE, I.t2)) || (eq(I.tI, I.t2) && eq(I.tE, I.t1));
        o.unfit = !(Math.abs(at(g.id, o.a100, I.t1, I.t2) - I.aK) <= 1e-3 * I.aK);
        if (o.unfit) { o.a100 = NaN; }
        o.a = o.same ? I.aK : o.unfit ? NaN : at(g.id, o.a100, I.tI, I.tE);
        o.dL = I.L0 * o.a * 1e-6 * (I.tE - I.tI);                   /* mm */
        o.L = I.L0 + o.dL;
        var ts = [I.t1, I.t2, I.tI, I.tE];
        o.err = ts.some(function (t) { return t < TMIN || t > Math.min(TMAX, g.tlim); });
        o.est = ts.some(function (t) { return t < g.tmin || t > g.tmax; });
        o.melt = ts.some(function (t) { return t > g.tlim; });
        return o;
    }
    /* a chain of parts: each {grp: 1 A, 2 B, 0 left out, L (mm), gp (row in the reduced list), a100, aOwn (null for the model)}.
       A part that has no result ('model' or 'melt', from state()) leaves its group and the difference without one */
    function chain(I) {
        var out = { parts: [], A: 0, B: 0, bad: false, est: false };
        I.parts.forEach(function (p) {
            var id = p.id, tE = p.grp === 2 && I.sepB ? I.tEB : I.tEA;
            var own = p.aOwn !== null && p.aOwn !== undefined, st = state(id, [I.tI, tE], own), no = st === 'model' || st === 'melt';
            var a = no ? NaN : own ? p.aOwn : (id ? at(id, p.a100, I.tI, tE) : p.a100);
            var dL = p.L * a * 1e-6 * (tE - I.tI);
            out.parts.push({ a: a, dL: dL, tE: tE, st: st });
            if (p.grp && no) { out.bad = true; } if (p.grp && st === 'est') { out.est = true; }
            if (p.grp === 1) { out.A += dL; } else if (p.grp === 2) { out.B += dL; }
        });
        out.diff = out.A - out.B;
        return out;
    }
    /* ── A modulus known as eK at tK, wanted at tE ── */
    function modulus(I) {
        var g = eGroup(I.gp), o = { g: g };
        o.e20 = e20From(g.id, I.eK, I.tK);
        o.e = eAt(g.id, o.e20, I.tE);
        o.G = o.e / (2 * (1 + I.nu));
        var ts = [I.tK, I.tE];
        o.err = ts.some(function (t) { return t < TMIN || t > Math.min(TMAX, g.tlim); });
        o.est = ts.some(function (t) { return t < g.tmin || t > g.tmax; });
        o.melt = ts.some(function (t) { return t > g.tlim; });
        return o;
    }
    window.THERMAL = { D: D, TMIN: TMIN, TMAX: TMAX, at20: at20, at: at, a100From: a100From, modulusFactor: modulusFactor, eAt: eAt, e20From: e20From,
        range: range, state: state, aGroup: aGroup, eGroup: eGroup, realRow: realRow, expansion: expansion, chain: chain, modulus: modulus };
})();
