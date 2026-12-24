/* gear-engine.js – cylindrical involute gears: the geometry of an external pair of spur or helical gears (ISO 21771 terms), and the
   load capacity by ISO 6336:2019 method B, pitting (part 2) and tooth bending (part 3), with the factors of part 1; tolerances of
   ISO 1328-1:2013. Sizes in mm, forces in N, stresses in MPa, angles in degrees at the interface. */
(function () {
    'use strict';
    var PI = Math.PI, R = PI / 180;
    function fin(x) { return typeof x === 'number' && isFinite(x); }
    function inv(a) { return Math.tan(a) - a; }                               /* a in radians */
    function invInv(v) {                                                    /* the angle whose involute is v */
        if (!(v > 0)) { return 0; }
        var a = Math.pow(3 * v, 1 / 3);
        for (var i = 0; i < 40; i++) { var t = Math.tan(a), f = t - a - v, df = t * t; a -= f / df; if (Math.abs(f) < 1e-15) { break; } }
        return a;
    }
    /* the working normal pressure angle: the working transverse angle αwt seen square to the teeth at the working helix angle,
       tan βw = tan β cos αt ÷ cos αwt (radians) */
    function wna(awt, at, b) { return Math.atan(Math.tan(awt) * Math.cos(Math.atan(Math.tan(b) * Math.cos(at) / Math.cos(awt)))); }
    /* ── Accuracy grades of ISO 1328 (3 … 12): flank Ra for mn ≤ 5 and > 5 mm, highest speed spur and helical (m/s), the factor K1 of
       ISO 6336-1 method C, spur and helical, and a mean coefficient of friction for the efficiency ── */
    var GRADE = { 3: [0.05, 0.1, 80, 100, 2.1, 1.9, 0.03], 4: [0.1, 0.2, 60, 80, 3.9, 3.5, 0.035], 5: [0.2, 0.4, 35, 50, 7.5, 6.7, 0.04], 6: [0.4, 0.8, 15, 30, 14.9, 13.3, 0.05],
        7: [0.8, 1.6, 8, 12, 26.8, 23.9, 0.06], 8: [1.6, 1.6, 5, 8, 39.1, 34.8, 0.07], 9: [1.6, 3.2, 3, 5, 52.8, 47, 0.08], 10: [3.2, 6.3, 3, 3, 76.6, 68.2, 0.09],
        11: [6.3, 12.5, 3, 3, 102.6, 91.4, 0.1], 12: [12.5, 25, 3, 3, 146.3, 130.3, 0.11] };
    /* ── Materials by Table 1 of ISO 6336-5:2016: [name, class, hardness scale, A(σHlim), B(σHlim), A(σFlim), B(σFlim) for ML, MQ, ME as [[A,B,C,D],…],
       hardness range [min, max] of ML in contact, density, E (GPa), ν, NHlim, qH, ZNmax, NFlim, qF, YNmax, usual hardness, Rp0.2 / Rm] ──
       class: St (normalized), V (through-hardened), GG (grey cast iron), Eh (case-hardened), IF (flame or induction hardened),
       NT (nitrided), NV (nitrocarburized); it sets the running-in, the relative notch sensitivity and the roughness factor. */
    var MAT = [
        ['Normalised low-carbon wrought steel', 'St', 'HB', [[1, 190, 0.455, 69], [1, 190, 0.455, 69], [1.52, 250, 0.386, 147]], [110, 210], 7870, 206, 0.3, 5e7, 13, 1.6, 3e6, 6, 2.5, 160, 0.55],
        ['Normalised cast steel', 'St', 'HB', [[0.986, 131, 0.313, 62], [0.986, 131, 0.313, 62], [1.143, 237, 0.254, 137]], [140, 210], 7870, 202, 0.3, 5e7, 13, 1.6, 3e6, 6, 2.5, 175, 0.55],
        ['Black malleable cast iron, pearlitic', 'V', 'HB', [[1.371, 143, 0.345, 77], [1.371, 143, 0.345, 77], [1.333, 267, 0.403, 128]], [135, 250], 7250, 173, 0.3, 5e7, 13, 1.6, 3e6, 6, 2.5, 193, 0.6],
        ['Nodular cast iron, pearlitic or bainitic', 'V', 'HB', [[1.434, 211, 0.35, 119], [1.434, 211, 0.35, 119], [1.5, 250, 0.38, 134]], [175, 300], 7250, 173, 0.2, 5e7, 13, 1.6, 3e6, 6, 2.5, 238, 0.6],
        ['Grey cast iron', 'GG', 'HB', [[1.033, 132, 0.256, 8], [1.033, 132, 0.256, 8], [1.465, 122, 0.2, 53]], [150, 240], 7250, 120, 0.25, 2e6, 11, 1.3, 3e6, 16.6, 1.6, 195, 0.6],
        ['Through-hardened carbon steel', 'V', 'HV', [[0.963, 283, 0.25, 108], [0.925, 360, 0.24, 163], [0.838, 432, 0.283, 202]], [135, 210], 7870, 206, 0.3, 5e7, 13, 1.6, 3e6, 6, 2.5, 173, 0.75],
        ['Through-hardened alloy steel', 'V', 'HV', [[1.313, 188, 0.423, 104], [1.313, 373, 0.425, 187], [2.213, 260, 0.358, 231]], [200, 360], 7870, 206, 0.3, 5e7, 13, 1.6, 3e6, 6, 2.5, 280, 0.8],
        ['Through-hardened carbon cast steel', 'V', 'HV', [[0.831, 300, 0.224, 117], [0.831, 300, 0.224, 117], [0.951, 345, 0.286, 167]], [130, 215], 7870, 206, 0.3, 5e7, 13, 1.6, 3e6, 6, 2.5, 173, 0.6],
        ['Through-hardened alloy cast steel', 'V', 'HV', [[1.276, 298, 0.364, 161], [1.276, 298, 0.364, 161], [1.35, 356, 0.356, 186]], [200, 360], 7870, 206, 0.3, 5e7, 13, 1.6, 3e6, 6, 2.5, 280, 0.7],
        ['Case-hardened wrought steel', 'Eh', 'HV', [[0, 1300, 0, 312], [0, 1500, 0, 425], [0, 1650, 0, 525]], [600, 800], 7870, 206, 0.3, 5e7, 13, 1.6, 3e6, 8.7, 2.5, 700, 0.75],
        ['Flame or induction hardened steel', 'IF', 'HV', [[0.74, 602, 0.305, 76], [0.541, 882, 0.138, 290], [0.505, 1013, 0.271, 237]], [485, 615], 7870, 206, 0.3, 5e7, 13, 1.6, 3e6, 8.7, 2.5, 550, 0.75],
        ['Nitrided nitriding steel', 'NT', 'HV', [[0, 1125, 0, 270], [0, 1250, 0, 420], [0, 1450, 0, 468]], [650, 900], 7870, 206, 0.3, 2e6, 11, 1.3, 3e6, 16.6, 1.6, 775, 0.8],
        ['Nitrided through-hardening steel', 'NT', 'HV', [[0, 788, 0, 258], [0, 998, 0, 363], [0, 1217, 0, 432]], [450, 650], 7870, 206, 0.3, 2e6, 11, 1.3, 3e6, 16.6, 1.6, 550, 0.8],
        ['Nitrocarburised through-hardening steel', 'NV', 'HV', [[0, 650, 0, 224], [1.167, 425, 0.653, 94], [1.167, 425, 0.653, 94]], [300, 650], 7870, 206, 0.3, 2e6, 31, 1.1, 3e6, 85, 1.1, 475, 0.8]];
    /* hardness ranges of the other lines where they differ, by material and quality, F for bending */
    var RANGE = { '2.2': [175, 250], '3.2': [200, 300], '4.2': [175, 275], '6.2': [200, 390], '9.1': [660, 800], '9.2': [660, 800], '10.1': [500, 615], '10.2': [500, 615], '5.0F': [115, 215], '5.1F': [115, 215], '5.2F': [115, 215] };
    /* lines that go level from a hardness on: [hardness, σHlim or null, σFlim] */
    var LEVEL = { '10.1': [570, null, 369], '13.1': [450, 950, 388], '13.2': [450, 950, 388] };
    function range(i, q) { return RANGE[i + '.' + (q === undefined ? 1 : q)] || MAT[i][4]; }
    /* the properties of a listed material at a hardness and quality grade (0 ML, 1 MQ, 2 ME); hardness outside the range of the
       standard's line is held at its end */
    function material(i, H, q) {
        var g = q === undefined ? 1 : q, m = MAT[i], w = range(i, g), wF = RANGE[i + '.' + g + 'F'] || w, v = LEVEL[i + '.' + g], h = Math.max(w[0], Math.min(w[1], H)), hF = Math.max(wF[0], Math.min(wF[1], H)), L = m[3][g], HV = m[2] === 'HB' ? H / 0.95 : H;
        var Rm = HV <= 175 ? 3.55 * HV * 0.95 : 3.38 * HV;                        /* tensile strength estimated from the hardness */
        if (m[1] === 'Eh' || m[1] === 'IF' || m[1] === 'NT' || m[1] === 'NV') { Rm = 3.38 * Math.min(HV, 350); }
        var top = v && H >= v[0], sH = top && v[1] !== null ? v[1] : L[0] * h + L[1], sF = top ? v[2] : L[2] * hF + L[3];
        return { name: m[0], cls: m[1], scale: m[2], HV: HV, H: H, held: h !== H, sHlim: sH, sFlim: sF, rho: m[5], E: m[6], nu: m[7],
            NHlim: m[8], qH: m[9], ZNmax: m[10], NFlim: m[11], qF: m[12], YNmax: m[13], Rm: Rm, Rp: Rm * m[15], YST: 2, gts: i === 2 };
    }
    function surfHard(c) { return c === 'Eh' || c === 'IF' || c === 'NT' || c === 'NV'; }

    /* ── Geometry of a pair. I: z1, z2, mn, an, beta (deg), b1, b2, x1, x2, jn (normal backlash, taken up in the centre distance),
       ha0 (tool addendum, forms the dedendum), hf0 (tool dedendum, forms the addendum), ra0 (tool tip radius), all in modules;
       ca (head clearance in modules, null for the minimum that keeps the full addendum but not under 0.1); int (true: the gear is an
       internal ring, z2 given as a count, worked with the signs of ISO 21771: z2, d2, a and u negative; x2 positive makes the
       ring teeth thicker). Ring diameters come out negative. ── */
    function geom(I) {
        var g = {}, z1 = I.z1, z2 = I.int ? -Math.abs(I.z2) : I.z2, mn = I.mn, an = I.an * R, b = I.beta * R, x1 = I.x1, x2 = I.x2;
        g.int = !!I.int; g.z2s = z2;
        g.mt = mn / Math.cos(b); g.at = Math.atan(Math.tan(an) / Math.cos(b)); g.p = PI * mn; g.pt = g.p / Math.cos(b); g.pbt = g.pt * Math.cos(g.at);
        g.pbn = PI * mn * Math.cos(an);
        g.bb = Math.asin(Math.sin(b) * Math.cos(an));
        g.u = z2 / z1; g.a = (z1 + z2) * g.mt / 2; g.sx = x1 + x2; g.av = g.a + g.sx * mn;
        g.awt = invInv(inv(g.at) + 2 * Math.tan(an) * g.sx / (z1 + z2));
        g.awn = wna(g.awt, g.at, b);
        g.daw = (I.jn || 0) / (2 * Math.sin(g.awn));
        g.aw0 = g.a * Math.cos(g.at) / Math.cos(g.awt); g.aw = g.aw0 + g.daw;
        /* the gears run at the spread centre distance, so the working pressure angle, the working pitch circles and the path of
           contact follow it (cos αwt = a cos αt ÷ aw); with no backlash nothing changes */
        g.awt0 = g.awt;
        if (g.daw) {
            g.awt = Math.acos(Math.min(1, g.a * Math.cos(g.at) / g.aw));
            g.awn = wna(g.awt, g.at, b);
        }
        g.d1 = z1 * g.mt; g.d2 = z2 * g.mt; g.db1 = g.d1 * Math.cos(g.at); g.db2 = g.d2 * Math.cos(g.at);
        g.dw1 = g.d1 * Math.cos(g.at) / Math.cos(g.awt); g.dw2 = g.d2 * Math.cos(g.at) / Math.cos(g.awt);
        g.hf1 = mn * (I.ha0 - x1); g.hf2 = mn * (I.ha0 - x2);
        g.df1 = g.d1 - 2 * g.hf1; g.df2 = g.d2 - 2 * g.hf2;
        var full1 = g.df1 + 2 * (I.ha0 + I.hf0) * mn, full2 = g.df2 + 2 * (I.ha0 + I.hf0) * mn;
        g.camin1 = Math.max(0.1, (g.aw - full1 / 2 - g.df2 / 2) / mn); g.camin2 = Math.max(0.1, (g.aw - full2 / 2 - g.df1 / 2) / mn);
        g.ca1 = fin(I.ca1) ? I.ca1 : g.camin1; g.ca2 = fin(I.ca2) ? I.ca2 : g.camin2;
        g.da1 = 2 * (g.aw - g.df2 / 2 - g.ca1 * mn); g.da2 = 2 * (g.aw - g.df1 / 2 - g.ca2 * mn);
        g.ha1 = (g.da1 - g.d1) / 2; g.ha2 = (g.da2 - g.d2) / 2; g.h1 = g.ha1 + g.hf1; g.h2 = g.ha2 + g.hf2;
        g.k1 = (full1 - g.da1) / (2 * mn); g.k2 = (full2 - g.da2) / (2 * mn);       /* tip shortening, modules */
        g.aat1 = Math.acos(g.db1 / g.da1); g.aat2 = Math.acos(g.db2 / g.da2);
        /* tooth thickness: at the reference circle, at the tip, and the unit tip thickness */
        /* xs1, xs2: a change of the normal tooth thickness in modules (bevel gears) */
        g.st1 = g.pt / 2 + 2 * x1 * mn * Math.tan(g.at) + (I.xs1 || 0) * mn / Math.cos(b); g.st2 = g.pt / 2 + 2 * x2 * mn * Math.tan(g.at) + (I.xs2 || 0) * mn / Math.cos(b);
        g.sn1 = g.st1 * Math.cos(b); g.sn2 = g.st2 * Math.cos(b);
        g.sat1 = g.da1 * (g.st1 / g.d1 + inv(g.at) - inv(g.aat1)); g.sat2 = g.da2 * (g.st2 / g.d2 + inv(g.at) - inv(g.aat2));
        var ba1 = Math.atan(g.da1 / g.d1 * Math.tan(b)), ba2 = Math.atan(g.da2 / g.d2 * Math.tan(b));
        g.san1 = g.sat1 * Math.cos(ba1); g.san2 = g.sat2 * Math.cos(ba2);
        g.sa1 = g.sat1 / mn; g.sa2 = g.sat2 / mn;
        /* contact ratios */
        g.bw = Math.min(I.b1, I.b2);
        g.ea = (z1 * (Math.tan(g.aat1) - Math.tan(g.awt)) + z2 * (Math.tan(g.aat2) - Math.tan(g.awt))) / (2 * PI);
        /* the parts of the path of contact from the pitch point to each tip, in base pitches */
        g.e1 = z1 * (Math.tan(g.aat1) - Math.tan(g.awt)) / (2 * PI); g.e2 = z2 * (Math.tan(g.aat2) - Math.tan(g.awt)) / (2 * PI);
        g.eb = g.bw * Math.sin(b) / (PI * mn); g.eg = g.ea + g.eb; g.ean = g.ea / Math.pow(Math.cos(g.bb), 2);
        /* virtual numbers of teeth; the minimum profile shift without undercut (tool tip radius allowed for) */
        g.zn1 = z1 / (Math.cos(b) * Math.pow(Math.cos(g.bb), 2)); g.zn2 = z2 / (Math.cos(b) * Math.pow(Math.cos(g.bb), 2));
        var hst = I.ha0 - I.ra0 * (1 - Math.sin(an));
        g.xu1 = hst - z1 * Math.pow(Math.sin(g.at), 2) / (2 * Math.cos(b)); g.xu2 = g.int ? NaN : hst - z2 * Math.pow(Math.sin(g.at), 2) / (2 * Math.cos(b));
        /* specific sliding at the ends of the path of contact (A: start, at the pinion root; E: end, at the pinion tip); gA, gE: how far
           A lies beyond the base tangent point of the pinion and E beyond that of the gear (negative: the tips reach below the other
           base circle and the teeth interfere) */
        var L = 2 * g.aw * Math.sin(g.awt), r1 = Math.sqrt(g.da1 * g.da1 - g.db1 * g.db1), r2 = Math.sqrt(g.da2 * g.da2 - g.db2 * g.db2);
        if (!g.int) {
            g.zA1 = 1 - z1 / z2 * r2 / (L - r2); g.zE2 = 1 - z2 / z1 * r1 / (L - r1);
            g.zE1 = 1 - z1 / z2 * (L - r1) / r1; g.zA2 = 1 - z2 / z1 * (L - r2) / r2;
            g.gA = (L - r2) / 2; g.gE = (L - r1) / 2;
        } else {
            /* along the line of action from the ring's base tangent point: the pinion's at e, the ring tip at sA, the pinion tip at sE */
            var e = Math.abs(L) / 2, sA = r2 / 2, sE = e + r1 / 2, zr = z1 / Math.abs(z2);
            g.zA1 = 1 - zr * sA / (sA - e); g.zA2 = 1 - (sA - e) / (zr * sA); g.zE1 = 1 - zr * sE / (sE - e); g.zE2 = 1 - (sE - e) / (zr * sE);
            g.gA = sA - e; g.gE = Infinity;
            /* tip (trochoid) interference as the pinion leaves the mesh: the margin must not be negative (transverse plane) */
            var A = Math.abs(g.aw), ra1 = g.da1 / 2, ra2 = Math.abs(g.da2) / 2, c1 = (ra2 * ra2 - ra1 * ra1 - A * A) / (2 * A * ra1), c2 = (A * A + ra2 * ra2 - ra1 * ra1) / (2 * A * ra2);
            g.trochoid = c1 > 1 || c2 > 1 ? Infinity : (Math.acos(Math.max(-1, c1)) + inv(g.aat1) - inv(g.awt)) * zr + inv(g.awt) - inv(g.aat2) - Math.acos(Math.max(-1, c2));
        }
        /* span measurement over k teeth, and the dimension over two balls */
        function span(z, x) {
            var k = Math.floor(z * I.an / (180 * Math.cos(b) * Math.pow(Math.cos(g.bb), 2)) + 0.5 + 0.8);
            k = Math.max(1, Math.min(k, z - 1));
            return { k: k, W: mn * Math.cos(an) * (PI * (k - 0.5) + z * inv(g.at)) + 2 * x * mn * Math.sin(an) };
        }
        function balls(z, x, db, dp) {
            var aM = invInv(inv(g.at) + (2 * x * Math.tan(an) + dp / (mn * Math.cos(an)) - PI / 2) / z), dM = db / Math.cos(aM);
            return { dp: dp, M: z % 2 === 0 ? dM + dp : dM * Math.cos(PI / (2 * z)) + dp };
        }
        g.W1 = span(z1, x1); g.W2 = g.int ? { k: NaN, W: NaN } : span(z2, x2);       /* no span measurement inside a ring */
        var dp = I.dp || 1.75 * mn;
        g.M1 = balls(z1, x1, g.db1, dp); g.M2 = balls(z2, x2, g.db2, dp);
        return g;
    }

    /* ── Gear bodies: rim with the teeth, a web of a share of the face width, a hub and the bore; mass (kg), moment of inertia (kg m²) ── */
    function body(da, df, b, rho, B, h) {
        var Ds = Math.max(0, B.Ds || 0), Dh = Math.max(0, B.Dh || 0), sR = Math.max(Math.min((df - df * (B.di || 0)) / 2, (df - Ds) / 2), h * 0.5);
        var Do = (da + df) / 2, Di = df - 2 * sR, bs = b * (B.web === undefined ? 1 : B.web), Dh2 = Math.max(Math.min(Dh, Di), Ds), parts = [[Do, Di, b], [Di, Dh2, bs], [Dh2, Ds, b]];
        var m = 0, J = 0;
        parts.forEach(function (p) { if (p[0] > p[1]) { var mm = rho * PI * (p[2] / 1000) * (Math.pow(p[0] / 2000, 2) - Math.pow(p[1] / 2000, 2)); m += mm; J += 0.5 * rho * PI * (p[2] / 1000) * (Math.pow(p[0] / 2000, 4) - Math.pow(p[1] / 2000, 4)); } });
        return { m: m, J: J, sR: sR, bs: bs };
    }

    /* why a body cannot be rated, or '': the bore reaches the root, or the rim is thinner than half the tooth height, the limit of ISO 6336-3 */
    function thin(name, df, h, Ds, di, L) {
        var ds = fin(Ds) ? Math.max(0, Ds) : 0, s = Math.min((df - df * (di || 0)) / 2, (df - ds) / 2);
        if (!fin(s) || !fin(h)) { return ''; }
        if (ds >= df) { return 'The ' + L(ds) + ' shaft reaches the root circle of the ' + name + ', ' + L(df) + ' in diameter, so no rim is left under the teeth. Use a smaller shaft.'; }
        return s < 0.5 * h ? 'The rim under the teeth of the ' + name + ' is ' + L(s) + ' thick, less than half the tooth height of ' + L(h) + '. ISO 6336-3 does not cover a rim this thin. Use a smaller shaft or a thicker rim.' : '';
    }
    /* a ring gear: the rim from the middle of the teeth out to the outside diameter Do (all sizes as positive numbers) */
    function ring(da, df, b, rho, Do) {
        var Dm = (da + df) / 2, m = rho * PI / 4 * (b / 1000) * (Math.pow(Do / 1000, 2) - Math.pow(Dm / 1000, 2)), J = rho * PI / 32 * (b / 1000) * (Math.pow(Do / 1000, 4) - Math.pow(Dm / 1000, 4));
        return { m: Math.max(m, 0), J: Math.max(J, 0), sR: (Do - df) / 2, bs: 0, Do: Do };
    }

    /* ── Viscosity of the oil at 50 °C usually recommended (mm²/s), by the pitch line speed and the larger σHlim ── */
    var VISC = { v: [1, 5, 20, 50], s: [400, 800, 1200], t: [[100, 50, 30, 25], [250, 100, 50, 30], [500, 200, 80, 50]] };
    function lin(xs, ys, x) { var i = 0; while (i < xs.length - 2 && x > xs[i + 1]) { i++; } return ys[i] + (ys[i + 1] - ys[i]) * (x - xs[i]) / (xs[i + 1] - xs[i]); }
    function visc50(v, sH) { var col = VISC.t.map(function (r) { return lin(VISC.v, r, v); }); return Math.max(1, lin(VISC.s, col, sH)); }

    /* ── ISO 1328-1:2013 tolerances (µm) for a gear: grade Q, reference diameter d, module, face width, teeth ── */
    function r1328(x) { return x < 5 ? Math.round(x * 10) / 10 : x > 10 ? Math.round(x) : Math.round(x * 2) / 2; }
    function iso1328(Q, d, mn, b, z, kk) {
        var f = Math.pow(Math.SQRT2, Q - 5), k = kk > 0 ? kk : Math.max(Math.round(z / 8), 2);
        var o = { fp: (0.001 * d + 0.4 * mn + 5) * f, Fp: (0.002 * d + 0.55 * Math.sqrt(d) + 0.7 * mn + 12) * f, fHa: (0.4 * mn + 0.001 * d + 4) * f, ffa: (0.55 * mn + 5) * f,
            fHb: (0.05 * Math.sqrt(d) + 0.35 * Math.sqrt(b) + 4) * f, ffb: (0.07 * Math.sqrt(d) + 0.45 * Math.sqrt(b) + 4) * f, k: k };
        o.Fa = Math.hypot(o.fHa, o.ffa); o.Fb = Math.hypot(o.fHb, o.ffb);
        o.Fpk = Math.min(o.fp + (4 * k / z) * (0.001 * d + 0.55 * Math.sqrt(d) + 0.3 * mn + 7) * f, o.Fp);   /* a sector never more than the whole gear */ o.Fr = 0.9 * o.Fp; o.fis = (0.375 * mn + 5) * f; o.Fis = o.Fp + o.fis; o.fu = Math.SQRT2 * o.fp;
        return o;
    }


    /* ── ISO 1328-1:1995 deviations and ISO 1328-2:1995 radial composite deviations (µm): the size taken as the geometric mean of its
       interval in the standard; and ISO 1328-2:2020 radial composite tolerances of class R ── */
    function gmean(x, b) { if (x <= b[0] || x > b[b.length - 1]) { return x; } for (var i = 1; i < b.length; i++) { if (x <= b[i]) { return Math.sqrt(b[i - 1] * b[i]); } } return x; }
    var IM = [0.5, 2, 3.5, 6, 10, 16, 25, 40, 70], ID = [5, 20, 50, 125, 280, 560, 1000, 1600, 2500, 4000, 6000, 8000, 10000], IB = [4, 10, 20, 40, 80, 160, 250, 400, 650, 1000], IMR = [0.2, 0.5, 0.8, 1, 1.5, 2.5, 4, 6, 10];
    function iso1328old(Q, d, mn, b, eg, k) {
        var m = gmean(mn, IM), D = gmean(d, ID), B = gmean(b, IB), f = Math.pow(2, 0.5 * (Q - 5)), o = {};
        o.fpt = (0.3 * (m + 0.4 * Math.sqrt(D)) + 4) * f;
        o.Fp = (0.3 * m + 1.25 * Math.sqrt(D) + 7) * f;
        o.Fpk = Math.min(o.fpt + 1.6 * Math.sqrt((k - 1) * m) * f, o.Fp);
        o.Fa = (3.2 * Math.sqrt(m) + 0.22 * Math.sqrt(D) + 0.7) * f; o.ffa = (2.5 * Math.sqrt(m) + 0.17 * Math.sqrt(D) + 0.5) * f; o.fHa = (2 * Math.sqrt(m) + 0.14 * Math.sqrt(D) + 0.5) * f;
        o.Fb = (0.1 * Math.sqrt(D) + 0.63 * Math.sqrt(B) + 4.2) * f; o.ffb = (0.07 * Math.sqrt(D) + 0.45 * Math.sqrt(B) + 3) * f; o.fHb = o.ffb;
        var K = eg < 4 ? 0.2 * (eg + 4) / eg : 0.4;
        o.fi = K * (9 + 0.3 * m + 3.2 * Math.sqrt(m) + 0.34 * Math.sqrt(D)) * f; o.Fi = o.Fp + o.fi;
        o.Fr = (0.24 * m + Math.sqrt(D) + 5.6) * f;
        var mr = gmean(mn, IMR), Dr = gmean(d, ID.slice(0, 7));
        o.fii = (2.96 * mr + 0.01 * Math.sqrt(Dr) + 0.8) * f; o.Fii = (3.2 * mr + 1.01 * Math.sqrt(Dr) + 6.4) * f;
        o.radialOK = !(Q < 4 || d < 5 || d > 1000 || mn < 0.2 || mn > 10);
        return o;
    }
    function iso1328radial(Rc, z, mn, beta, zk) {
        var zc = Math.min(Math.abs(z), 200), mt = mn / Math.cos(beta * R), Rx = 5 * (1 - Math.pow(1.12, (1 - zc) / 1.12)), base = 0.08 * zc * mt + 64;
        var Fid = base * Math.pow(2, (Rc - 44) / 4), fid = base * Math.pow(2, (Rc - Rx - 44) / 4), zr = Math.abs(zk / z);
        var Fidk = Math.min(Fid * ((1 - 1.5 * (zk - 1) / Math.abs(z)) * Math.pow(2, -Rx / 4) + 1.5 * (zk - 1) / Math.abs(z)), Fid);
        return { fid: fid, Fid: zr > 2 / 3 ? Fid : Fidk, Fidk: Fidk, Rx: Rx, zc: zc };
    }

    /* ── Load capacity, ISO 6336:2019 method B. L: P (kW), n1 (rpm), KA, KAS (one-off overload), Lh (h), SHmin, SFmin, grade (ISO 1328),
       m1, m2 (materials), blank1, blank2 (bodies), khb (null for method C, or a value), mount (pinion position, K′ table row),
       helix (helix modification row), dsh (pinion shaft for method C), nu50 (null for the usual),
       Ra1, Ra2 (flank), RaF1, RaF2 (root), YA, ZNinf, YNinf, KVmax, KHbmax, ZW (true: work hardening of a softer gear), tg, rg
       (grinding notch), KHalpha tip relief: prof (true for profile modification) ── */
    var KPRIME = [0.48, -0.48, 1.33, -0.36, -0.6, 0.8, -0.8, 1.33, -0.6, -1.0];          /* constant K′ of the pinion position, A–E with and without stiffening */
    var LSPAN = [1.4, 1.4, 1.6, 2.2, 2.2, 1.4, 1.4, 1.6, 2.2, 2.2], SOFF = [0, 0, 0.6, 0.6, 0.6, 0, 0, 0.6, 0.6, 0.6];
    var HELIX = [[1, 1], [1, 0.5], [0.5, 0.5], [0.1, 1], [0.1, 1], [0.7, 0.7]];       /* B1, B2 for: none, crowning (fma), crowning (fma+fsh), helix correction, both, end relief */
    function rate(I, g, L) {
        var o = { g: g }, m1 = L.m1, m2 = L.m2, an = I.an * R, b = I.beta * R, mn = I.mn, Q = L.grade, GR = GRADE[Q], z2 = g.z2s === undefined ? I.z2 : g.z2s, ext = !g.int;
        /* loads */
        /* a bevel pair is rated on its virtual cylindrical gears: L.dF the mean diameter the torque acts at, L.ureal the real ratio */
        var dF = L.dF || g.d1, ur = L.ureal || g.u;
        o.T1 = L.P * 30000 / (PI * L.n1); o.Ft = 2000 * o.T1 / dF; o.v = dF * L.n1 * PI / 60000; o.n2 = L.n1 / ur; o.T2 = o.T1 * ur;
        /* Ft at the reference circle is the nominal force of the rating. The forces on the shafts act along the line of action at
           the working pitch circle: Ftw = 2000 T1 ÷ dw1, the radial part Ftw tan αwt, the axial part Ftw tan βb ÷ cos αwt and the
           normal force Ftw ÷ (cos αwt cos βb), so Ftw × dw1 ÷ 2000 gives the torque back. A bevel pair, rated on its virtual
           gears, keeps its own forces at the mean diameter */
        o.Ftw = L.dF ? o.Ft : 2000 * o.T1 / Math.abs(g.dw1);
        o.Fr = o.Ftw * Math.tan(g.awt); o.Fa = o.Ftw * Math.tan(g.bb) / Math.cos(g.awt); o.Fn = o.Ftw / (Math.cos(g.awt) * Math.cos(g.bb));
        o.vmax = GR[b === 0 ? 2 : 3];
        var KA = L.KA, Kg = 1, wt = o.Ft * KA * Kg / g.bw, wt100 = Math.max(wt, 100);
        /* accuracy: single pitch and profile form tolerances, helix tolerances of ISO 1328-1:2013 */
        o.t1 = iso1328(Q, g.d1, mn, I.b1, I.z1); o.t2 = L.rack ? iso1328(Q, g.d1, mn, I.b2, I.z1) : iso1328(Q, Math.abs(g.d2), mn, I.b2, Math.abs(z2));   /* a rack takes the tolerances of its pinion */
        var fpb = Math.max(o.t1.fp, o.t2.fp), ffa = Math.max(o.t1.ffa, o.t2.ffa);
        /* running-in allowances, by the class of each material */
        function yRun(m, f) { var c = m.cls, F = o.v <= 5 ? f : o.v <= 10 ? Math.min(f, 80) : Math.min(f, 40); return surfHard(c) ? 0.075 * Math.min(f, 40) : c === 'GG' ? 0.275 * F : 160 / m.sHlim * F; }
        o.yp = (yRun(m1, fpb) + yRun(m2, fpb)) / 2; o.yf = (yRun(m1, ffa) + yRun(m2, ffa)) / 2;      /* yp (= yα) with the pitch, yf with the profile form */
        /* mesh stiffness */
        var q = 0.04723 + 0.15551 / g.zn1 + (ext ? 0.25791 / g.zn2 : 0) - 0.00635 * I.x1 - 0.11654 * I.x1 / g.zn1 - 0.00193 * I.x2 - (ext ? 0.24188 * I.x2 / g.zn2 : 0) + 0.00529 * I.x1 * I.x1 + 0.00182 * I.x2 * I.x2;   /* a ring counts as zn2 = ∞ */
        o.cth = 1 / q; o.CM = 0.8;
        var B1 = L.blank1 || {}, B2 = L.blank2 || {};
        o.body1 = body(g.da1, g.df1, I.b1, m1.rho, B1, g.h1);
        o.body2 = ext ? body(g.da2, g.df2, I.b2, m2.rho, B2, g.h2) : ring(Math.abs(g.da2), Math.abs(g.df2), I.b2, m2.rho, fin(B2.Do) && B2.Do > Math.abs(g.df2) ? B2.Do : Math.abs(g.df2) + 4 * g.h2);
        var bsb = ext ? Math.max(0.2, Math.min(1.2, o.body2.bs / I.b2)) : 0.2, sR2 = ext ? Math.max((g.df2 - g.df2 * (B2.di || 0)) / 2, mn) : Math.max(o.body2.sR, 0);   /* a ring has no web */
        o.CR = 1 + Math.log(bsb) / (5 * Math.exp(sR2 / (5 * mn)));
        o.CB = (1 + 0.5 * (1.2 - (I.ha0 + (!ext && fin(I.ha02) ? I.ha02 : I.ha0)) / 2)) * (1 - 0.02 * (20 - I.an));     /* the dedendum of the basic rack, whatever the profile shift */
        var Eeq = 2 * m1.E * m2.E / (m1.E + m2.E);
        o.CL = o.Ft * KA / g.bw < 100 ? Math.pow(o.Ft * KA / g.bw / 100, 0.25) : 1;              /* lightly loaded mesh: less stiff */
        o.cp = o.cth * o.CM * o.CR * o.CB * (Eeq / 206) * o.CL * Math.cos(b);
        o.cga = o.cp * (0.75 * g.ea + 0.25); o.cgb = 0.85 * o.cga;
        /* dynamic factor, method B: the resonance speed from the reduced mass */
        var J1 = o.body1.J * 1e6 / I.b1, J2 = o.body2.J * 1e6 / I.b2, ms1 = J1 / Math.pow(g.db1 / 2, 2), ms2 = J2 / Math.pow(g.db2 / 2, 2);
        o.mred = fin(L.mred) ? L.mred : L.rack ? ms1 : ms1 * ms2 / (ms1 + ms2); o.nE1 = 30000 / (PI * (L.z1res || I.z1)) * Math.sqrt(o.cga / o.mred); o.N = L.n1 / o.nE1;
        o.NS = o.Ft * KA / g.bw < 100 ? 0.5 + 0.35 * Math.sqrt(o.Ft * KA / (100 * g.bw)) : 0.85;
        var eg = g.eg, Cv1 = 0.32, Cv2 = eg <= 2 ? 0.34 : 0.57 / (eg - 0.3), Cv3 = eg <= 2 ? 0.23 : 0.096 / (eg - 1.56), Cv4 = eg <= 2 ? 0.9 : (0.57 - 0.05 * eg) / (eg - 1.44), Cv5 = 0.47, Cv6 = eg <= 2 ? 0.47 : 0.12 / (eg - 1.74);
        var Cv7 = eg <= 1.5 ? 0.75 : eg <= 2.5 ? 0.125 * Math.sin(PI * (eg - 2)) + 0.875 : 1;
        var Ca = ((1 / 18) * Math.pow(m1.sHlim / 97 - 18.45, 2) + 1.5 + (1 / 18) * Math.pow(m2.sHlim / 97 - 18.45, 2) + 1.5) / 2;
        o.Bp = o.cp * (fpb - o.yp) / wt100; o.Bf = o.cp * (ffa - o.yf) / wt100; o.Bk = Q < 6 ? Math.abs(1 - o.cp * Ca / wt100) : 1;
        var Ksub = Cv1 * o.Bp + Cv2 * o.Bf + Cv3 * o.Bk, Kres = Cv1 * o.Bp + Cv2 * o.Bf + Cv4 * o.Bk + 1, Ksup = Cv5 * o.Bp + Cv6 * o.Bf + Cv7, Kmid = Kres;   /* KV at N = 1.15, the end of the main resonance range */
        o.KVzone = o.N <= o.NS ? 'subcritical' : o.N < 1.15 ? 'resonance' : o.N < 1.5 ? 'intermediate' : 'supercritical';
        o.KV = Math.min(o.N <= o.NS ? o.N * Ksub + 1 : o.N < 1.15 ? Kres : o.N < 1.5 ? Ksup + (Kmid - Ksup) / 0.35 * (1.5 - o.N) : Ksup, L.KVmax || 2);
        if (fin(L.KV)) { o.KV = L.KV; o.KVzone = 'given'; }
        /* face load factor, method C: the equivalent misalignment from the pinion shaft deflection and the mesh misalignment */
        o.Fm = o.Ft * KA * Kg * o.KV;
        var row = L.mount === undefined ? 6 : L.mount, lsp = L.l || Math.max(I.b1, I.b2) * LSPAN[row], s = fin(L.s) ? L.s : Math.max(I.b1, I.b2) * SOFF[row];
        var smin = shaftMin(L.P, L.n1, m1.Rm, KA), dsh = L.dsh || Math.max(1, smin > g.df1 - mn ? g.df1 - mn : (g.df1 - mn + smin) / 2);
        o.dsMin1 = smin; o.dsMin2 = ext && !L.rack ? shaftMin(L.P, o.n2, m2.Rm, KA) : NaN;
        o.lsp = lsp; o.soff = s; o.dsh = dsh;
        o.fsh = o.Fm / I.b1 * 0.023 * (Math.abs(1 + KPRIME[row] * lsp * s / (g.d1 * g.d1) * Math.pow(g.d1 / dsh, 4) - 0.3) + 0.3) * Math.pow(I.b1 / g.d1, 2);
        o.fma = Math.hypot(o.t1.ffb, o.t2.ffb);
        var HB = HELIX[L.helix === undefined ? 1 : L.helix];
        o.Fbx = Math.max(1.33 * HB[0] * o.fsh + HB[1] * o.fma, Math.max(0.005 * o.Fm / I.b1, 0.5 * o.t1.ffb));
        function yb(m) { var c = m.cls, F = o.Fbx; return surfHard(c) ? Math.min(0.15 * F, 6) : c === 'GG' ? (o.v <= 5 ? 0.55 * F : o.v <= 10 ? Math.min(0.55 * F, 45) : Math.min(0.55 * F, 22)) : (o.v <= 5 ? 320 / m.sHlim * F : o.v <= 10 ? Math.min(320 / m.sHlim * F, 25600 / m.sHlim) : Math.min(320 / m.sHlim * F, 12800 / m.sHlim)); }
        o.yb = Math.max((yb(m1) + yb(m2)) / 2, 0); o.Fby = Math.abs(o.Fbx - o.yb);
        var Fb = Math.max(o.Fm / g.bw, 100), FF = o.Fby * o.cgb / (2 * Fb);
        o.KHbC = FF < 1 ? 1 + FF : Math.sqrt(2 * o.Fby * o.cgb / Fb);
        o.KHb = Math.min(fin(L.khb) ? L.khb : o.KHbC, L.KHbmax || 3);
        var bh = Math.max(Math.min(I.b1 / g.h1, I.b2 / g.h2), 3), NF = bh * bh / (1 + bh + bh * bh);
        o.KFb = fin(L.kfb) ? L.kfb : Math.pow(o.KHb, NF);
        /* transverse load factors */
        o.Ze = g.eb < 1 ? Math.sqrt((4 - g.ea) / 3 * (1 - g.eb) + g.eb / g.ea) : Math.sqrt(1 / g.ea);
        var FtH = Math.max(o.Ft * KA * Kg * o.KV * o.KHb / g.bw, 100), fa = L.prof ? 0.5 : 1, term = o.cga * (fpb * fa - o.yp) / FtH;
        var KHa = eg <= 2 ? eg / 2 * (0.9 + 0.4 * term) : 0.9 + 0.4 * Math.sqrt(2 * (eg - 1) / eg) * term;
        o.KHa = Math.max(1, Math.min(KHa, eg / (g.ea * o.Ze * o.Ze))); o.KFa = Math.max(1, Math.min(KHa, eg / (0.25 * g.ea + 0.75)));
        o.KH = KA * Kg * o.KV * o.KHb * o.KHa; o.KF = KA * Kg * o.KV * o.KFb * o.KFa;
        /* ── pitting ── */
        o.ZE = Math.sqrt(1 / (PI * ((1 - m1.nu * m1.nu) / (m1.E * 1000) + (1 - m2.nu * m2.nu) / (m2.E * 1000))));
        o.ZH = Math.sqrt(2 * Math.cos(g.bb) / (Math.pow(Math.cos(g.at), 2) * Math.tan(g.awt)));
        o.Zb = 1 / Math.sqrt(Math.cos(b));
        var M1 = Math.tan(g.awt) / Math.sqrt((Math.sqrt(Math.pow(g.da1 / g.db1, 2) - 1) - 2 * PI / I.z1) * (Math.sqrt(Math.pow(g.da2 / g.db2, 2) - 1) - (g.ea - 1) * 2 * PI / z2));
        var M2 = Math.tan(g.awt) / Math.sqrt((Math.sqrt(Math.pow(g.da2 / g.db2, 2) - 1) - 2 * PI / z2) * (Math.sqrt(Math.pow(g.da1 / g.db1, 2) - 1) - (g.ea - 1) * 2 * PI / I.z1));
        o.ZB = Math.max(g.eb >= 1 ? 1 : M1 - g.eb * (M1 - 1), 1); o.ZD = ext ? Math.max(g.eb >= 1 ? 1 : M2 - g.eb * (M2 - 1), 1) : 1;
        o.NL1 = fin(L.NL1) ? L.NL1 : 60 * L.Lh * L.n1; o.NL2 = fin(L.NL2) ? L.NL2 : 60 * L.Lh * Math.abs(o.n2);   /* a ring turns the other way: n2 and T2 come out negative */
        /* life factors: mx up to Ns cycles, 1 at Nlim and inf at 10^10, on straight lines of the log scales. below: how far a life lies on the way from Nlim (0) down to Ns (1) */
        function below(N, Nlim, Ns) { return N < Nlim ? Math.min(1, Math.log(Nlim / N) / Math.log(Nlim / Ns)) : 0; }
        function life(N, Nlim, Ns, mx, inf) { if (N < Nlim) { return Math.pow(mx, below(N, Nlim, Ns)); } var e = Math.log(Nlim / 1e10) / Math.log(inf); return Math.max(Math.pow(Nlim / N, 1 / e), inf); }
        o.ZNT1 = life(o.NL1, m1.NHlim, 1e5, m1.ZNmax, L.ZNinf); o.ZNT2 = life(o.NL2, m2.NHlim, 1e5, m2.ZNmax, L.ZNinf);
        var sHmin = Math.min(m1.sHlim, m2.sHlim), CZL = sHmin < 850 ? 0.83 : sHmin > 1200 ? 0.91 : sHmin / 4375 + 0.6357;
        o.nu50rec = visc50(o.v, Math.max(m1.sHlim, m2.sHlim)); o.nu50 = fin(L.nu50) ? L.nu50 : o.nu50rec;
        o.ZL = (CZL + 4 * (1 - CZL) / Math.pow(1.2 + 80 / Math.min(300, o.nu50), 2));
        var CZV = CZL + 0.02; o.ZV = CZV + 2 * (1 - CZV) / Math.sqrt(0.8 + 32 / o.v);
        var Ra1 = fin(L.Ra1) ? L.Ra1 : GR[mn <= 5 ? 0 : 1], Ra2 = fin(L.Ra2) ? L.Ra2 : GR[mn <= 5 ? 0 : 1], rho1 = 0.5 * g.db1 * Math.tan(g.awt), rho2 = 0.5 * g.db2 * Math.tan(g.awt), rred = rho1 * rho2 / (rho1 + rho2);
        o.Ra1 = Ra1; o.Ra2 = Ra2; o.rred = rred;
        var Rz10 = (6 * Ra1 + 6 * Ra2) / 2 * Math.pow(10 / rred, 1 / 3), CZR = sHmin < 850 ? 0.15 : sHmin > 1200 ? 0.08 : 0.32 - 0.0002 * sHmin;
        o.ZR = Math.pow(3 / Rz10, CZR);
        /* the film factors count in full from the knee of the life curve on and fade to 1 at the static end */
        o.ZF1 = Math.pow(o.ZL * o.ZV * o.ZR, 1 - below(o.NL1, m1.NHlim, 1e5)); o.ZF2 = Math.pow(o.ZL * o.ZV * o.ZR, 1 - below(o.NL2, m2.NHlim, 1e5));
        /* work hardening of a through-hardened gear run against a much harder, surface-hardened one */
        o.ZW1 = 1; o.ZW2 = 1;
        if (L.ZW) {
            var zw = function (soft, hard, RzSoft, RzHard) {
                if (!surfHard(hard.cls) || surfHard(soft.cls) || soft.cls === 'GG') { return 1; }
                var HB = Math.max(130, Math.min(470, soft.HV * 0.95)), nu40 = 134 * o.nu50 / 80;
                var RzH = Math.max(3, Math.min(16, RzHard * Math.pow(10 / rred, 0.33) * Math.pow(RzHard / RzSoft, 0.66) / Math.pow(nu40 * o.v / 1500, 0.33)));
                return (1.2 - (HB - 130) / 1700) * Math.pow(3 / RzH, 0.15);
            };
            o.ZW2 = zw(m2, m1, 6 * Ra2, 6 * Ra1); o.ZW1 = zw(m1, m2, 6 * Ra1, 6 * Ra2);
        }
        o.ZX = 1;
        o.ZK = L.ZK || 1;                                                                   /* bevel gear factor */
        o.sH0 = o.ZK * o.ZH * o.ZE * o.Ze * o.Zb * Math.sqrt(o.Ft / (g.bw * g.d1) * (g.u + 1) / g.u);
        var kH = Math.sqrt(KA * Kg * o.KV * o.KHb * o.KHa);
        o.sH1 = o.ZB * o.sH0 * kH; o.sH2 = o.ZD * o.sH0 * kH;
        o.sHG1 = m1.sHlim * o.ZNT1 * o.ZF1 * o.ZW1 * o.ZX; o.sHG2 = m2.sHlim * o.ZNT2 * o.ZF2 * o.ZW2 * o.ZX;
        o.SH1 = o.sHG1 / o.sH1; o.SH2 = o.sHG2 / o.sH2; o.sHP1 = o.sHG1 / L.SHmin; o.sHP2 = o.sHG2 / L.SHmin;
        /* ── tooth root: form and stress correction factors by the 30° tangent ── */
        /* the share of the load at the outer point of single contact, by the overlap ratio and the virtual contact ratio (ISO 6336-3:2019) */
        o.fe = !(g.eb > 0) ? (g.ean < 2 ? 1 : 0.7) : g.eb >= 1 ? 1 / Math.sqrt(g.ean) : Math.sqrt((1 - g.eb) * (g.ean < 2 ? 1 : 0.5) + g.eb / g.ean);
        function root(z, zn, x, da, d, xs) {
            var r = {}, ra0 = I.ra0, ha0 = I.ha0;
            xs = xs || 0;                                                                        /* a thicker tooth: a narrower tool tooth */
            var E = PI / 4 * mn - ha0 * mn * Math.tan(an) + (I.pr || 0) * mn / Math.cos(an) - (1 - Math.sin(an)) * ra0 * mn / Math.cos(an) - xs * mn / 2;
            var G = ra0 - ha0 + x, H = 2 / zn * (PI / 2 - E / mn) - PI / 3, th = PI / 6;
            for (var i = 0; i < 30; i++) { th = 2 * G / zn * Math.tan(th) - H; }
            r.th = th;
            r.sFn = zn * Math.sin(PI / 3 - th) + Math.sqrt(3) * (G / Math.cos(th) - ra0);
            r.rF = ra0 + 2 * G * G / (Math.cos(th) * (zn * Math.pow(Math.cos(th), 2) - 2 * G));
            var dn = mn * zn, dbn = dn * Math.cos(an), dan = dn + da - d;
            var den = 2 * Math.sqrt(Math.pow(Math.sqrt(Math.pow(dan / 2, 2) - Math.pow(dbn / 2, 2)) - PI * d * Math.cos(b) * Math.cos(an) / z * (g.ean - 1), 2) + Math.pow(dbn / 2, 2));
            var aen = Math.acos(dbn / den), ge = (0.5 * PI + 2 * x * Math.tan(an) + xs) / zn + inv(an) - inv(aen), aFen = aen - ge;
            r.hFe = 0.5 * ((Math.cos(ge) - Math.sin(ge) * Math.tan(aFen)) * den / mn - zn * Math.cos(PI / 3 - th) - G / Math.cos(th) + ra0);
            r.YF = 6 * r.hFe * Math.cos(aFen) / (r.sFn * r.sFn * Math.cos(an)) * o.fe;
            r.La = r.sFn / r.hFe; r.qs = r.sFn / (2 * r.rF);
            r.YS = (1.2 + 0.13 * r.La) * Math.pow(r.qs, 1 / (1.21 + 2.3 / r.La));
            return r;
        }
        /* the root of a ring, at the 60° tangent; cut by a shaper cutter of z0 teeth and profile shift x0, whose fillet in the ring is
           larger than its tip radius ra0 (I.ha02, I.ra02, I.z0, I.x0, I.pr2 in modules) */
        function rootRing(zn, x, da, d) {
            var r = {}, ha0 = fin(I.ha02) ? I.ha02 : I.ha0, ra0 = fin(I.ra02) ? I.ra02 : I.ra0, z0 = fin(I.z0) ? I.z0 : 25, x0 = I.x0 || 0;
            var rv = fin(I.rv2) ? I.rv2 : ra0 + Math.pow(Math.max(x0 + ha0 - ra0, 0), 1.95) / (3.156 * Math.pow(1.036, z0));
            var E = PI / 4 * mn - ha0 * mn * Math.tan(an) + (I.pr2 || 0) * mn / Math.cos(an) - (1 - Math.sin(an)) * ra0 * mn / Math.cos(an);
            var G = rv - ha0 + x, H = 2 / zn * (PI / 2 - E / mn) - PI / 6, th = PI / 3;
            for (var i = 0; i < 40; i++) { th = 2 * G / zn * Math.tan(th) - H; }
            r.th = th; r.rv = rv;
            r.sFn = zn * Math.sin(PI / 6 - th) + (G / Math.cos(th) - rv);
            r.rF = Math.max(rv + 2 * G * G / (Math.cos(th) * (zn * Math.pow(Math.cos(th), 2) - 2 * G)), 0.1);
            var dn = mn * zn, dbn = dn * Math.cos(an), dan = dn + da - d;
            var den = -2 * Math.sqrt(Math.pow(Math.sqrt(Math.pow(dan / 2, 2) - Math.pow(dbn / 2, 2)) + PI * mn * Math.cos(an) * (g.ean - 1), 2) + Math.pow(dbn / 2, 2));
            var aen = Math.acos(dbn / den), ge = (0.5 * PI + 2 * x * Math.tan(an)) / zn + inv(an) - inv(aen), aFen = aen - ge;
            r.hFe = 0.5 * ((Math.cos(ge) - Math.sin(ge) * Math.tan(aFen)) * den / mn - zn * Math.cos(PI / 6 - th) - Math.sqrt(3) * G / Math.cos(th) + Math.sqrt(3) * rv);
            r.YF = 6 * r.hFe * Math.cos(aFen) / (r.sFn * r.sFn * Math.cos(an)) * o.fe;
            r.La = r.sFn / r.hFe; r.qs = r.sFn / (2 * r.rF);
            r.YS = (1.2 + 0.13 * r.La) * Math.pow(r.qs, 1 / (1.21 + 2.3 / r.La));
            return r;
        }
        o.r1 = root(I.z1, g.zn1, I.x1, g.da1, g.d1, I.xs1); o.r2 = ext ? root(I.z2, g.zn2, I.x2, g.da2, g.d2, I.xs2) : rootRing(g.zn2, I.x2, g.da2, g.d2);
        o.r1.YS0 = o.r1.YS; o.r2.YS0 = o.r2.YS;
        if (fin(L.tg1) && fin(L.rg1) && L.tg1 > 0) { o.r1.YS = Math.max(1.3 * o.r1.YS / (1.3 - 0.6 * Math.sqrt(L.tg1 / L.rg1)), 1); }
        if (fin(L.tg2) && fin(L.rg2) && L.tg2 > 0) { o.r2.YS = Math.max(1.3 * o.r2.YS / (1.3 - 0.6 * Math.sqrt(L.tg2 / L.rg2)), 1); }
        var bc = Math.min(I.beta, 30) * R;
        o.Yb = (1 - Math.min(g.eb, 1) * Math.min(I.beta, 30) / 120) / Math.pow(Math.cos(bc), 3);
        o.YB1 = o.body1.sR / g.h1 >= 1.2 ? 1 : 1.6 * Math.log(2.242 * g.h1 / o.body1.sR); o.YB2 = ext ? (o.body2.sR / g.h2 >= 1.2 ? 1 : 1.6 * Math.log(2.242 * g.h2 / o.body2.sR)) : (o.body2.sR / mn >= 3.5 ? 1 : 1.15 * Math.log(8.324 * mn / Math.max(o.body2.sR, 1e-6)));
        o.YDT = Q <= 4 ? (g.ean <= 2.05 ? 1 : g.ean <= 2.5 ? -0.666 * g.ean + 2.366 : 0.7) : 1;
        /* slip layer thickness by Table 4 of ISO 6336-3:2019, on straight lines between the rows; under 300 MPa the trend of the rows goes on */
        function slip(m) {
            var c = m.cls, T = [[300, 0.0833], [400, 0.0445], [500, 0.0281], [600, 0.0194], [800, 0.0064], [1000, 0.0014]], i = 1;
            if (c === 'NT' || c === 'NV') { return 0.1005; } if (c === 'Eh' || c === 'IF') { return 0.003; }
            if (c === 'GG') { return 0.3124 - 0.0029 * Math.max(0, Math.min(1, (m.Rm - 150) / 150)); }
            if (m.Rp < 300) { return Math.min(0.32, 0.0833 * Math.pow(300 / m.Rp, 2.1)); }
            while (i < 5 && m.Rp > T[i][0]) { i++; }
            return T[i - 1][1] + (T[i][1] - T[i - 1][1]) * Math.min(1, (m.Rp - T[i - 1][0]) / (T[i][0] - T[i - 1][0]));
        }
        function ydelta(m, r) { var rp = slip(m); return (1 + Math.sqrt(rp * 0.2 * (1 + 2 * r.qs))) / (1 + Math.sqrt(rp * 1.2)); }
        o.Yd1 = ydelta(m1, o.r1); o.Yd2 = ydelta(m2, o.r2);
        /* the same for the static stress, formulas 78 to 83, from the stress correction factor of the fillet without a grinding notch */
        function ydstat(m, r) {
            var c = m.cls, Y = r.YS0, k = c === 'St' ? 0.93 * Math.pow(200 / m.Rp, 0.25) : 0.82 * Math.pow(300 / m.Rp, 0.25);
            return c === 'GG' ? 1 : (c === 'NT' || c === 'NV') ? 0.2 * Y + 0.6 : (c === 'Eh' || c === 'IF') ? 0.44 * Y + 0.12 : m.gts ? 0.075 * Y + 0.85 : (1 + k * (Y - 1)) / (1 + k);
        }
        o.Yds1 = ydstat(m1, o.r1); o.Yds2 = ydstat(m2, o.r2);
        function yx(m) { var c = m.cls; if (mn <= 5) { return 1; } return surfHard(c) ? (mn < 25 ? 1.05 - 0.01 * mn : 0.8) : c === 'GG' ? (mn < 25 ? 1.075 - 0.015 * mn : 0.7) : (mn < 30 ? 1.03 - 0.006 * mn : 0.85); }
        o.YX1 = yx(m1); o.YX2 = yx(m2);
        var RaF1 = fin(L.RaF1) ? L.RaF1 : GRADE[Math.min(Q + 2, 12)][mn <= 5 ? 0 : 1], RaF2 = fin(L.RaF2) ? L.RaF2 : RaF1;
        function yr(m, Rz) { var c = m.cls; if (Rz < 1) { return c === 'St' ? 1.07 : (c === 'GG' || c === 'NT' || c === 'NV') ? 1.025 : 1.12; } return c === 'St' ? 5.306 - 4.203 * Math.pow(Rz + 1, 0.01) : (c === 'GG' || c === 'NT' || c === 'NV') ? 4.299 - 3.259 * Math.pow(Rz + 1, 0.005) : 1.674 - 0.529 * Math.pow(Rz + 1, 0.1); }
        o.RaF1 = RaF1; o.RaF2 = RaF2; o.YR1 = yr(m1, 6 * RaF1); o.YR2 = yr(m2, 6 * RaF2);
        function stat(m) { return m.qF < 7 ? 1e4 : 1e3; }                                   /* cycles at the static end: 10^4 for St, V, GGG and GTS, 10^3 for the others */
        o.YNT1 = life(o.NL1, m1.NFlim, stat(m1), m1.YNmax, L.YNinf); o.YNT2 = life(o.NL2, m2.NFlim, stat(m2), m2.YNmax, L.YNinf);
        /* in a limited life the limit runs on a straight line of the log scales from the reference to the static stress, where the
           roughness and size factors are 1 and the notch sensitivity is the static one */
        o.wF1 = 1 - below(o.NL1, m1.NFlim, stat(m1)); o.wF2 = 1 - below(o.NL2, m2.NFlim, stat(m2));
        o.YL1 = Math.pow(o.Yd1 * o.YR1 * o.YX1, o.wF1) * Math.pow(o.Yds1, 1 - o.wF1); o.YL2 = Math.pow(o.Yd2 * o.YR2 * o.YX2, o.wF2) * Math.pow(o.Yds2, 1 - o.wF2);
        o.YA = L.YA || 1; o.YT = 1; o.YA1 = L.YA1 || o.YA; o.YA2 = L.YA2 || o.YA;          /* per gear where one is an idler or planet */
        o.sF01 = o.Ft / (I.b1 * mn) * o.r1.YF * o.r1.YS * o.Yb * o.YB1 * o.YDT; o.sF02 = o.Ft / (I.b2 * mn) * o.r2.YF * o.r2.YS * o.Yb * o.YB2 * o.YDT;
        var kF = KA * Kg * o.KV * o.KFb * o.KFa;
        o.sF1 = o.sF01 * kF; o.sF2 = o.sF02 * kF;
        o.sFG1 = m1.sFlim * m1.YST * o.YNT1 * o.YL1 * o.YA1 * o.YT; o.sFG2 = m2.sFlim * m2.YST * o.YNT2 * o.YL2 * o.YA2 * o.YT;
        o.SF1 = o.sFG1 / o.sF1; o.SF2 = o.sFG2 / o.sF2; o.sFP1 = o.sFG1 / L.SFmin; o.sFP2 = o.sFG2 / L.SFmin;
        /* static strength under the one-off overload: the life factors at the static end of the curves */
        var KAS = L.KAS || KA, sHst = o.ZK * o.ZE * o.ZH * o.Ze * o.Zb * Math.sqrt(o.Ft * o.KV * o.KHb * o.KHa * KAS / (g.bw * g.d1) * (g.u + 1) / g.u);
        o.SHst1 = m1.sHlim * m1.ZNmax / (o.ZB * sHst); o.SHst2 = m2.sHlim * m2.ZNmax / (o.ZD * sHst);
        /* root: the same nominal stress as for fatigue, under the peak load, with the static notch sensitivity; roughness and size count as 1 */
        o.SFst1 = m1.sFlim * m1.YST * m1.YNmax * o.Yds1 / (o.sF01 * o.KV * o.KFb * o.KFa * KAS); o.SFst2 = m2.sFlim * m2.YST * m2.YNmax * o.Yds2 / (o.sF02 * o.KV * o.KFb * o.KFa * KAS);
        /* efficiency and losses */
        /* tooth loss factor from the sliding along the path of contact: HV = π (1/z1 + 1/z2) (1 − εα + ε1² + ε2²) ÷ cos βb */
        o.f = GR[6]; o.HV = Math.max(0, PI * (1 / I.z1 + 1 / z2) * (1 - g.ea + g.e1 * g.e1 + g.e2 * g.e2) / Math.cos(g.bb)); o.eta = 1 - o.f * o.HV;
        o.loss = L.P * (1 - o.eta); o.T2 = o.T1 * g.u * o.eta;   /* the output torque, after the mesh losses */
        return o;
    }
    /* ── Bevel gears, DIN 3971 terms, the sizes at the mean section. B: z1, z2, sig (shaft angle), an (normal pressure angle), beta
       (mean spiral angle), mn (mean normal module), b, ha (addendum, modules), c (clearance), rho (root radius), x1 (profile shift of
       the pinion, the gear takes −x1), xs1 (change of tooth thickness, the gear takes −xs1), form (1 tapered depth: tip and root lines
       through the apex; 2 constant clearance; 3 uniform depth). Angles in degrees at the interface, radians inside. vI: the inputs of
       the virtual cylindrical pair of the mean section, with the effective face width 0.85 b. ── */
    function bevel(B) {
        var o = {}, sig = B.sig * R, an = B.an * R, bm = B.beta * R, mn = B.mn, b = B.b, x1 = B.x1 || 0, xs1 = B.xs1 || 0;
        o.d1 = Math.atan(Math.sin(sig) / (B.z2 / B.z1 + Math.cos(sig))); o.d2 = sig - o.d1;
        o.mt = mn / Math.cos(bm); o.dm1 = B.z1 * o.mt; o.dm2 = B.z2 * o.mt; o.u = B.z2 / B.z1;
        o.Rm = o.dm1 / (2 * Math.sin(o.d1)); o.Re = o.Rm + b / 2; o.Ri = o.Rm - b / 2;
        var ke = o.Re / o.Rm, ki = o.Ri / o.Rm;
        o.met = o.mt * ke; o.men = mn * ke; o.mti = o.mt * ki; o.min = mn * ki;
        o.de1 = o.dm1 * ke; o.de2 = o.dm2 * ke; o.di1 = o.dm1 * ki; o.di2 = o.dm2 * ki;
        o.ham1 = mn * (B.ha + x1); o.ham2 = mn * (B.ha - x1); o.hfm1 = mn * (B.ha + B.c - x1); o.hfm2 = mn * (B.ha + B.c + x1);
        var tf1 = Math.atan(o.hfm1 / o.Rm), tf2 = Math.atan(o.hfm2 / o.Rm);
        if (B.form === 3) { o.ta1 = o.ta2 = o.tf1 = o.tf2 = 0; }
        else if (B.form === 2) { o.tf1 = tf1; o.tf2 = tf2; o.ta1 = tf2; o.ta2 = tf1; }
        else { o.tf1 = tf1; o.tf2 = tf2; o.ta1 = Math.atan(o.ham1 / o.Rm); o.ta2 = Math.atan(o.ham2 / o.Rm); }
        [1, 2].forEach(function (n) {
            var d = o['d' + n], ha = o['ham' + n], hf = o['hfm' + n], ta = o['ta' + n], tf = o['tf' + n], dm = o['dm' + n], de = o['de' + n], di = o['di' + n];
            o['hae' + n] = ha + b / 2 * Math.tan(ta); o['hai' + n] = ha - b / 2 * Math.tan(ta); o['hfe' + n] = hf + b / 2 * Math.tan(tf); o['hfi' + n] = hf - b / 2 * Math.tan(tf);
            o['dae' + n] = de + 2 * o['hae' + n] * Math.cos(d); o['dam' + n] = dm + 2 * ha * Math.cos(d); o['dai' + n] = di + 2 * o['hai' + n] * Math.cos(d);
            o['dfe' + n] = de - 2 * o['hfe' + n] * Math.cos(d); o['dfm' + n] = dm - 2 * hf * Math.cos(d); o['dfi' + n] = di - 2 * o['hfi' + n] * Math.cos(d);
            o['da' + n] = d + ta; o['df' + n] = d - tf;                                          /* face and root cone angles */
            o['ze' + n] = Math.sqrt(o.Re * o.Re - Math.pow(de / 2, 2)) - o['hae' + n] * Math.sin(d);    /* apex to the crown of the teeth, along the axis */
        });
        o.sn1 = mn * (PI / 2 + 2 * x1 * Math.tan(an) + xs1); o.sn2 = mn * (PI / 2 - 2 * x1 * Math.tan(an) - xs1);
        o.zv1 = B.z1 / Math.cos(o.d1); o.zv2 = B.z2 / Math.cos(o.d2); o.dv1 = o.dm1 / Math.cos(o.d1); o.dv2 = o.dm2 / Math.cos(o.d2); o.uv = o.zv2 / o.zv1;
        o.be = 0.85 * b;
        o.vI = { z1: o.zv1, z2: o.zv2, mn: mn, an: B.an, beta: B.beta, b1: o.be, b2: o.be, x1: x1, x2: -x1, xs1: xs1, xs2: -xs1, jn: 0, ha0: B.ha + B.c, hf0: B.ha, ra0: B.rho };
        return o;
    }
    /* the usual minimum shaft diameter (mm) for a power and speed, from the tensile strength of the pinion */
    function shaftMin(P, n, Rm, KA) { var t = Math.pow(Rm, 0.8) / (5 * Math.pow(Math.max(KA, 1.25), 1.7)); return 365 * Math.pow(P / n / t, 0.33); }
    window.GEAR = { R: R, inv: inv, invInv: invInv, wna: wna, GRADE: GRADE, MAT: MAT, material: material, range: range, surfHard: surfHard, geom: geom, body: body, thin: thin, visc50: visc50, iso1328: iso1328, r1328: r1328,
        rate: rate, shaftMin: shaftMin, ring: ring, bevel: bevel, KPRIME: KPRIME, HELIX: HELIX, iso1328old: iso1328old, iso1328radial: iso1328radial };
})();
