/* chain-engine.js – the roller chain drive calculation. Everything is worked in SI units: kW, rpm, mm, N, m/s, MPa, kg.
   Method: rated power from the ANSI/ACA power equations (link plate and bush/roller limits), design power corrected by
   factors K1 to K7 (ISO 10823 style), breaking safety factor, joint pressure, maximum speed and ISO 606 sprocket proportions.
   Tables are interpolated in straight lines between points, and carried on in a straight line past the ends. */
(function (root, factory) {
    var data = root && root.CHAIN_DATA ? root.CHAIN_DATA : (typeof require === 'function' ? require('./chain-data.js') : null);
    var api = factory(data);
    if (typeof module === 'object' && module.exports) { module.exports = api; } else { root.CHAIN = api; }
})(this, function (D) {
    'use strict';
    var PI = Math.PI, HP = 0.7457;

    /* ── Chains as objects ── */
    var CHAINS = D.chains.map(function (r, i) {
        var o = { i: i };
        D.fields.forEach(function (f, k) { o[f] = r[k]; });
        return o;
    });
    var TYPES = D.types;
    /* Blank entries in the dynamic safety factor table (sprocket speeds past the usual range for a pitch) take the nearest
       filled value to their left in the same row, so a large chain at high speed is not given a minimum safety factor near zero */
    var SAFE_D = { x: D.tables.safeD.x, y: D.tables.safeD.y, v: D.tables.safeD.v.map(function (row) {
        var last = row[0];
        return row.map(function (v) { if (v > 0) { last = v; return v; } return last; });
    }) };
    function typeOf(id) { for (var i = 0; i < TYPES.length; i++) { if (TYPES[i].id === id) { return TYPES[i]; } } return TYPES[0]; }
    function chainsOf(id) { return CHAINS.filter(function (c) { return c.t === id; }); }
    function findChain(id, no) {
        var list = chainsOf(id);
        for (var i = 0; i < list.length; i++) { if (list[i].no === no) { return list[i]; } }
        return null;
    }

    /* ── Interpolation: a straight line between neighbouring points; past the ends, the end segment carried on ── */
    function lin(xs, ys, x) {
        var n = xs.length, k = 0;
        if (n < 2) { return ys[0]; }
        while (k < n - 2 && x >= xs[k + 1]) { k++; }
        return ys[k] + (x - xs[k]) * (ys[k + 1] - ys[k]) / (xs[k + 1] - xs[k]);
    }
    function lin2(t, x, y) {                                       /* along each row at x, then down the column at y */
        var col = t.v.map(function (row) { return lin(t.x, row, x); });
        return lin(t.y, col, y);
    }
    function curve(s) { var a = s.split(';').map(Number); return [a.filter(function (v, i) { return i % 2 === 0; }), a.filter(function (v, i) { return i % 2 === 1; })]; }
    var CURVES = {
        K1: curve('1;2.5;7;2.3;9;2;11;1.7;13;1.45;15;1.3;17;1.1;19;1;21;0.9;23;0.85;25;0.75;30;0.7;100;0.6'),   /* teeth on the small sprocket */
        K2: curve('1;1.25;2;1.1;3;1;5;0.9;7;0.85;12;0.8;100;0.75'),                                            /* speed ratio */
        K4: curve('20;1.2;40;1;60;0.9;80;0.85;160;0.7;1000;0.7'),                                              /* centre distance in pitches */
        K5: curve('1;1;2;1.5;3;2.5;4;5'),                                                                      /* lubrication quality */
        K6: curve('0;1;90;1;170;1.1;260;1.2;500;1.5'),                                                         /* temperature, °C */
        K7: curve('1;1;2;1.1;3;1.2'),                                                                          /* running up to 8, 16 or 24 hours a day */
        z1v: curve('1;13;20;25'),                                                                              /* teeth for chain speed, m/s */
        bfS: curve('1;0.93;2;0.91;3;0.88;4;0.85;10;0.85'),                                                    /* tooth width / inner width, pitch under 12.7 mm */
        bfL: curve('1;0.95;2;0.93;3;0.93;4;0.9;10;0.9')                                                       /* pitch 12.7 mm and over */
    };
    /* a whole number of teeth near x, half away from zero */
    function rnd(x) { return x < 0 ? -Math.round(-x) : Math.round(x); }
    /* a first estimate of a shaft diameter (mm) from its torque alone, at 20 MPa shear: d = ∛(16·T ÷ (π·τ)), T = 9550·P ÷ n
       N·m, P in kW, the same torque as T1 and T2 */
    function shaftEstimate(P, n) { return Math.cbrt(16 * 9550e3 * P / n / (PI * 20)); }
    function oddUp(x) { var o = Math.ceil(x); return o % 2 === 0 ? o + 1 : o; }   /* the next odd whole number */

    /* Sprocket mass: a rim and a hub joined by a web of a quarter of the width (all in metres, kg/m³) */
    function sprocketMass(Dout, Dshaft, W, t, rho) {
        var d1 = Dshaft + 2 * t, d2 = Dout - 2 * t, vol = Dout * Dout / 4 * PI * W;
        if (d1 < d2) { vol -= (d2 * d2 - d1 * d1) / 4 * PI * (W - t); }
        vol -= Math.pow(Math.min(Dshaft, Dout), 2) / 4 * PI * W;           /* the bore for the shaft. One that does not fit is a failed check */
        return vol * rho;
    }

    /* Lubrication by chain speed and teeth: 0 drip or grease, 1 oil bath, 2 pressure feed, 3 oil mist */
    var LUBE = [['Oil drip', 'Grease by hand'], ['Oil bath with splash ring', 'Oil drip'], ['Oil pressure feed', 'Oil bath with splash ring'], ['Oil mist', 'Oil pressure feed']];
    /* Oil grade by chain size and ambient temperature (-10 to 0, 0 to 40, 40 to 50, 50 to 60 °C) */
    var OIL = [['SAE 10', 'SAE 20', 'SAE 30', 'SAE 40'], ['SAE 20', 'SAE 30', 'SAE 40', 'SAE 50'], ['SAE 20', 'SAE 30', 'SAE 40', 'SAE 50'], ['SAE 30', 'SAE 40', 'SAE 50', 'SAE 60']];

    /* Correction factors used under each method: ISO 10823 uses K2 to K6, ASME B29.1M the service factor K3 only.
       K1 is left at 1 in both, because the rating equations already allow for the teeth. */
    var AUTO = { iso: [false, true, true, true, true, true, false], asme: [false, false, true, false, false, false, false] };

    var DEFAULTS = {
        P: 29.828, n1: 970, n2: 390, z1: 21, z2: 0, C: 1020.57, teethOdd: true, linksEven: true, X: 0,
        type: 'A', chain: '80 - 2', driving: 1, driven: 1, lub: 0, temp: 20, life: 15000, hours: 0, method: 'iso',
        K: [null, null, null, null, null, null, null], rho: 7800
    };

    function calc(inp, chainOverride) {
        var I = {}, k;
        for (k in DEFAULTS) { I[k] = DEFAULTS[k]; }
        for (k in inp) { if (inp[k] !== undefined) { I[k] = inp[k]; } }
        var T = typeOf(I.type), ch = chainOverride || findChain(T.id, I.chain) || chainsOf(T.id)[0];
        var R = { input: I, type: T, chain: ch };
        var p = ch.p, pin = p / 25.4, z1 = I.z1, n1 = I.n1, P = I.P;

        /* ── Speeds, teeth and ratio ── */
        if (I.z2 > 0) {                                              /* the reader's own driven teeth: the speed follows */
            R.z2set = true; R.z2 = Math.round(I.z2); R.z2calc = R.z2; R.iReq = R.z2 / z1;
        } else {
            R.iReq = n1 / I.n2;
            R.z2calc = z1 * R.iReq;
            var zf = Math.floor(R.z2calc);
            R.z2 = I.teethOdd ? (zf % 2 ? zf : zf + 1) : Math.floor(R.z2calc + 0.5);
        }
        var z2 = R.z2;
        R.i = z2 / z1;
        R.n2 = n1 / R.i;
        R.P2 = P * T.eff / 100;
        R.T1 = P * 9550 / n1;
        R.T2 = R.P2 * 9550 / R.n2;
        R.zs = Math.min(z1, z2);
        R.ns = Math.max(n1, R.n2);

        /* ── Geometry ── */
        R.Dp1 = p / Math.sin(PI / z1);
        R.Dp2 = p / Math.sin(PI / z2);
        R.Crec = 40 * p;
        R.Cmin = (R.Dp1 + R.Dp2) * 0.7;
        R.Cmax = 160 * p;
        var dz = (z2 - z1) / (2 * PI);
        R.Xcalc = 2 * I.C / p + (z1 + z2) / 2 + dz * dz * p / I.C;
        R.Xprop = I.linksEven ? 2 * Math.floor(R.Xcalc / 2 + 0.5) : Math.floor(R.Xcalc + 0.5);
        R.X = I.X > 0 && !chainOverride ? Math.round(I.X) : R.Xprop;
        var A = R.X - (z1 + z2) / 2, disc = A * A - 8 * dz * dz;
        R.Cvalid = disc >= 0 && A > 0;
        R.Cact = R.Cvalid ? p / 4 * (A + Math.sqrt(disc)) : NaN;
        R.L = R.X * p;
        R.Cp = (R.Cvalid ? R.Cact : I.C) / p;                    /* centres in pitches; the wanted distance when the links cannot reach */
        /* the chain's mean speed (z·p·n); as each link seats it swings between the top speed on the pitch circle and that
           times cos(180° ÷ z) */
        R.v = z1 * p * n1 / 60000;
        R.vHigh = PI * R.Dp1 * n1 / 60000;
        R.vLow = R.vHigh * Math.cos(PI / z1);

        /* ── Correction factors and design power ── */
        var auto = AUTO[I.method] || AUTO.iso, iUp = R.i < 1 ? 1 / R.i : R.i;
        R.Kprop = [
            lin(CURVES.K1[0], CURVES.K1[1], R.zs),
            lin(CURVES.K2[0], CURVES.K2[1], iUp),
            D.serviceFactor[I.driven][I.driving],
            lin(CURVES.K4[0], CURVES.K4[1], R.Cp),
            lin(CURVES.K5[0], CURVES.K5[1], I.lub + 1),
            lin(CURVES.K6[0], CURVES.K6[1], I.temp),
            lin(CURVES.K7[0], CURVES.K7[1], I.hours + 1)
        ];
        R.Kauto = auto.slice();
        R.Kauto[6] = true;                                       /* the daily running factor follows the hours chosen */
        R.K = R.Kprop.map(function (kp, j) {
            var o = I.K && I.K[j];
            return o !== null && o !== undefined && isFinite(o) && o > 0 ? o : (R.Kauto[j] ? kp : 1);
        });
        R.Kover = R.K.map(function (x, j) { var o = I.K && I.K[j]; return o !== null && o !== undefined && isFinite(o) && o > 0; });
        R.Pd = P * R.K.reduce(function (a, b) { return a * b; }, 1);

        /* ── Rated power: the lower of the link plate and the bush (roller) limits, times the strand factor ── */
        var pe = pin / T.pdiv, e = T.ex;
        R.Plink = ch.a * Math.pow(R.zs, e[0]) * Math.pow(R.ns, e[1]) * Math.pow(pe, e[2] - e[3] * pe) * HP;
        R.Pbush = 1000 * ch.kr * Math.pow(R.zs / R.ns, e[4]) * Math.pow(pe, e[5]) * Math.pow(15000 / I.life, e[6]) * HP;
        R.msf = lin(T.msf[0], T.msf[1], ch.n);
        R.Prated = Math.min(R.Plink, R.Pbush) * R.msf;
        R.limitBy = R.Plink <= R.Pbush ? 'link plate fatigue' : 'roller and bush impact';
        R.use = R.Pd / R.Prated;

        /* ── Forces and safety factor against breaking ── */
        R.Fu = 1000 * P / R.v;
        R.Fc = ch.q * R.v * R.v;
        R.Fr = R.Fu + R.Fc;
        R.oddF = R.X % 2 ? T.oddCoef : 1;
        R.FB = ch.FB * R.oddF;
        R.SB = R.FB / R.Fr;
        R.SBmin = lin2(D.tables.safeS, p, R.v);
        R.SD = R.FB / (R.Fr * R.K[2]);
        R.SDmin = lin2(SAFE_D, p, R.ns);

        /* ── Pressure in the chain joints ── */
        R.pj = R.Fr / ch.f;
        R.pBase = lin2(D.tables.bpress, R.zs, R.v);
        R.fric = lin2(D.tables.pfric, iUp, R.Cp) / R.K[2];
        R.pAllow = R.pBase * T.typeCoef * R.fric;
        R.SP = R.pAllow / R.pj;

        /* ── Highest speed for this chain ── */
        var FuLbf = R.Fu * 0.22481;
        R.nMax = 1000 * Math.pow(82.5 / (Math.pow(7.95, pin) * Math.pow(1.0278, z1) * Math.pow(1.323, FuLbf / 1000)), 1 / (1.59 * Math.log10(pin) + 1.873));
        R.vCoef = Math.min(T.vmax[2], T.vmax[0] + T.vmax[1] * pin);
        R.vMax = R.nMax * z1 * p / 60000 * R.vCoef;

        /* ── Running ── */
        R.lubeBounds = [1 - (R.zs - 4) * (0.72 / 44), 2.5 - (R.zs - 4) * ((2.5 - 0.62) / 44), 12.5 - (R.zs - 4) * ((12.5 - 3) / 44)];
        R.lubeIdx = R.v < R.lubeBounds[0] ? 0 : R.v < R.lubeBounds[1] ? 1 : R.v < R.lubeBounds[2] ? 2 : 3;
        R.lubeBest = LUBE[R.lubeIdx][0];
        R.lubeLeast = LUBE[R.lubeIdx][1];
        R.lubeWarn = I.lub >= 2 && R.lubeIdx >= 2;              /* poor or no lubrication where pressure feed or mist is needed */
        var sizeIdx = p <= 15.875 ? 0 : p <= 25.4 ? 1 : p <= 31.75 ? 2 : 3, tIdx = I.temp < -10 || I.temp > 60 ? -1 : I.temp < 0 ? 0 : I.temp < 40 ? 1 : I.temp < 50 ? 2 : 3;
        R.oil = tIdx < 0 ? '' : OIL[sizeIdx][tIdx];
        R.sag = 0.02 * R.Cact;
        R.vVar = (R.vHigh - R.vLow) / R.v * 100;
        var zy = 32 - 2.5 * R.i, zz = lin(CURVES.z1v[0], CURVES.z1v[1], R.v);
        R.z1rec = I.teethOdd ? oddUp((zy + zz) / 2 - 1) : rnd((zy + zz) / 2);
        R.z1min = Math.floor(9 + 0.2 * p);

        /* ── Sprockets (ISO 606 proportions, the middle of each range) ── */
        function sprocket(z, Dp) {
            var s = { z: z, Dp: Dp };
            /* ISO 606:2015, 5.5.2: tip diameter between d + p (1 − 1.6 ÷ z) − d1 and d + 1.25 p − d1; root diameter d − d1 (5.3.2.3) */
            s.DaMin = Dp + p * (1 - 1.6 / z) - ch.d3; s.DaMax = Dp + 1.25 * p - ch.d3; s.Da = (s.DaMin + s.DaMax) / 2;
            s.R1min = 0.505 * ch.d3; s.R1max = 0.505 * ch.d3 + 0.069 * Math.pow(ch.d3, 1 / 3); s.R1 = (s.R1min + s.R1max) / 2;
            s.Df = Dp - ch.d3;
            s.R2min = 0.12 * ch.d3 * (z + 2); s.R2max = 0.008 * ch.d3 * (z * z + 180); s.R2 = (s.R2min + s.R2max) / 2;
            s.aMin = 120 - 90 / z; s.aMax = 140 - 90 / z; s.a = (s.aMin + s.aMax) / 2;
            s.Dg = p / Math.tan(PI / z) - 1.04 * ch.g - 0.76;          /* ISO 606: largest hub (shroud) diameter, p cot(180° ÷ z) − 1.04 h2 − 0.76 mm */
            return s;
        }
        R.s1 = sprocket(z1, R.Dp1);
        R.s2 = sprocket(z2, R.Dp2);
        var bfc = p < 12.7 ? CURVES.bfS : CURVES.bfL;
        R.bf = lin(bfc[0], bfc[1], ch.n) * ch.b1;
        R.ba = (/^(081|083|084|41)\b/.test(String(ch.no)) ? 0.06 : 0.13) * p;   /* ISO 606:2015, 5.6.2.2: tooth side relief */
        R.rx = p;                                                  /* ISO 606: tooth side radius, nominal */
        R.chamf = 0.7 * p;

        /* ── Masses ── */
        R.shaft1 = shaftEstimate(P, n1);
        R.shaft2 = shaftEstimate(R.P2, R.n2);
        var W = ch.l2 / 1000;
        R.m1 = sprocketMass(R.s1.Df / 1000, R.shaft1 / 1000, W, W / 4, I.rho);
        R.m2 = sprocketMass(R.s2.Df / 1000, R.shaft2 / 1000, W, W / 4, I.rho);
        R.mChain = R.L / 1000 * ch.q;
        R.mass = R.m1 + R.m2 + R.mChain;

        /* ── Checks ── */
        R.checks = [
            { id: 'ratio', label: 'Speed ratio required', ok: R.iReq >= 0.1 && R.iReq <= 8, value: R.iReq, limit: [0.1, 8], kind: 'ratio' },
            { id: 'teeth', label: 'Teeth on the driven sprocket', ok: z2 >= 7 && z2 <= 120, value: z2, limit: [7, 120], kind: 'count' },
            { id: 'centres', label: 'Centre distance', ok: R.Cvalid && R.Cact >= R.Cmin, value: R.Cvalid ? R.Cact : I.C, limit: R.Cmin, kind: 'min' },   /* the centres the chain length gives */
            { id: 'speed', label: 'Chain speed', ok: R.v <= R.vMax, value: R.v, limit: R.vMax, kind: 'max' },
            { id: 'power', label: 'Design power', ok: R.Pd <= R.Prated, value: R.Pd, limit: R.Prated, kind: 'max' },
            { id: 'static', label: 'Static safety factor against breaking', ok: R.SB >= R.SBmin, value: R.SB, limit: R.SBmin, kind: 'min' },
            { id: 'dynamic', label: 'Dynamic safety factor against breaking', ok: R.SD >= R.SDmin, value: R.SD, limit: R.SDmin, kind: 'min' },
            { id: 'joint', label: 'Pressure in the joints', ok: R.SP >= 1, value: R.pj, limit: R.pAllow, kind: 'max' },
            { id: 'bore', label: 'Estimated shaft inside the sprocket', ok: R.shaft1 < R.s1.Df && R.shaft2 < R.s2.Df, value: R.shaft1 / R.s1.Df >= R.shaft2 / R.s2.Df ? R.shaft1 : R.shaft2, limit: R.shaft1 / R.s1.Df >= R.shaft2 / R.s2.Df ? R.s1.Df : R.s2.Df, kind: 'max' }
        ];
        R.fails = R.checks.filter(function (c) { return !c.ok; });
        R.ok = !R.fails.length;
        return R;
    }

    /* Every size of the chosen chain type for the same drive, with the number of links found again for each */
    function compare(inp) {
        var T = typeOf(inp.type || DEFAULTS.type);
        return chainsOf(T.id).map(function (c) { return calc(inp, c); });
    }
    function lightest(rows) {
        var best = null;
        rows.forEach(function (r) { if (r.ok && (!best || r.mass < best.mass)) { best = r; } });
        return best;
    }

    return { data: D, TYPES: TYPES, CHAINS: CHAINS, chainsOf: chainsOf, findChain: findChain, typeOf: typeOf,
        calc: calc, compare: compare, lightest: lightest, lin: lin, lin2: lin2, DEFAULTS: DEFAULTS, AUTO: AUTO, CURVES: CURVES };
});
