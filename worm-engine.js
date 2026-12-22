/* worm-engine.js – cylindrical worm gear pairs: geometry after DIN 3975 / ISO 10828, and the load capacity by ISO/TS 14521:2020
   method B for an oil bath or oil spray: efficiency from the mean friction coefficient, wear, pitting, worm deflection, tooth root,
   and the oil sump temperature by the simplified method or by a heat balance of the housing, with an oil cooler or the spray flow. Sizes in mm, forces in N, torques in N·m, stresses in MPa, angles in degrees at the interface. */
(function () {
    'use strict';
    var PI = Math.PI, R = PI / 180;
    function fin(x) { return typeof x === 'number' && isFinite(x); }
    /* wheel materials: [name, class (1 bronze, 2 cast iron, 3 aluminium bronze), E (MPa), ν, density, WML for mineral, PAO, PEG oil, YW,
       σHlimT, τFlimT] */
    var MAT = [
        ['Bronze CuSn12-C-GZ, centrifugal', 1, 88300, 0.35, 8800, 1.6, 1.6, 2.25, 1.0, 425, 82],
        ['Bronze CuSn12Ni2-C-GZ, centrifugal', 1, 98100, 0.35, 8800, 1.0, 1.0, 1.75, 0.95, 520, 90],
        ['Bronze CuSn12Ni2-C-GC, continuous', 1, 98100, 0.35, 8800, 4.1, 4.1, 4.1, 0.95, 520, 90],
        ['Aluminium bronze CuAl10Fe5Ni5-C-GZ', 3, 122600, 0.35, 7400, 1, 1, 1, 1.1, 660, 120],
        ['Nodular iron EN-GJS-400-15', 2, 175000, 0.3, 7000, 1, 1, 1, 1.0, 490, 115],
        ['Grey iron EN-GJL-250', 2, 98100, 0.3, 7000, 1, 1, 1, 1.05, 350, 70]];
    /* oils: [name, Zoil, pressure-viscosity cα (m²/N), density coefficient kp (1/K)] */
    var OIL = [['Mineral oil', 0.89, 1.7e-8, 0.0007], ['Polyalphaolefin oil', 0.94, 1.4e-8, 0.00076], ['Polyglycol oil', 1.0, 1.3e-8, 0.00077]];
    /* the basic friction coefficient by the sliding speed, in an oil bath or with oil spray */
    function mu0(cls, oil, vg, spray) {
        if (spray && cls !== 2) { return oil === 0 ? Math.min(0.028 + 0.026 / Math.pow(vg + 0.17, 0.76), 0.1) : oil === 1 ? Math.min(0.026 + 0.017 / Math.pow(vg + 0.17, 0.92), 0.096) : Math.min(0.02 + 0.02 / Math.pow(vg + 0.2, 0.97), 0.094); }
        if (cls === 2) { return oil === 2 ? Math.min(0.034 + 0.015 / Math.pow(vg + 0.19, 0.97), 0.1) : Math.min(0.055 + 0.015 / Math.pow(vg + 0.2, 0.87), 0.1); }
        return oil === 0 ? Math.min(0.033 + 0.079 / Math.pow(vg + 0.2, 1.55), 0.1) : oil === 1 ? Math.min(0.027 + 0.0056 / Math.pow(vg + 0.15, 1.63), 0.096) : Math.min(0.024 + 0.0032 / Math.pow(vg + 0.1, 1.71), 0.094);
    }
    /* the basic wear intensity by the film parameter K, in an oil bath or with oil spray (only bronze wheels differ) */
    function J0(cls, oil, K, spray) {
        if (spray && cls === 1) { return oil === 0 ? Math.min(2.4e-11 * Math.pow(K, -3.1), 4e-7) : oil === 1 ? 3.18e-10 * Math.pow(K, -2.24) : 1.27e-10 * Math.pow(K, -2.24); }
        if (cls === 2) { return oil === 2 ? 5.8e-11 * Math.pow(K, -1.58) : Math.min(9e-11 * Math.pow(K, -3.7), 4e-7); }
        if (cls === 3) { return oil === 0 ? Math.min(5.45e-9 * Math.pow(K, -1.23), 4e-7) : 1.66e-8 * Math.pow(K, -1.17); }
        return oil === 0 ? Math.min(6.5e-11 * Math.pow(K, -2.68), 4e-7) : oil === 1 ? 5.58e-10 * Math.pow(K, -1.91) : 2.23e-10 * Math.pow(K, -1.91);
    }
    /* kinematic viscosity (mm²/s) at a temperature from its values at 40 and 100 °C, by the line of ASTM D341 */
    function visc(n40, n100, t) {
        var A = Math.log10(Math.log10(n40 + 0.7) / Math.log10(n100 + 0.7)) / Math.log10(313 / 373), B = Math.log10(Math.log10(n40 + 0.7)) - A * Math.log10(313);
        return Math.pow(10, Math.pow(10, A * Math.log10(t + 273) + B)) - 0.7;
    }
    /* I: z1, z2, mx, d1 (mean worm diameter), a0 (profile angle, degrees), amode ('x' axial or 'n' normal), form ('A','N','I','K','C'),
       x2, ha, hf (addendum and dedendum, modules), b2 (wheel face width), b1 (worm thread length), l11, l12 (bearing distances), sK
       (wheel rim under the roots), E1, nu1 (worm), mat (wheel material index), P2 (kW at the wheel), n1, drive ('worm' or 'wheel'), KA, Lh,
       NS (starts an hour), oil (0, 1, 2), n40, n100, rho15 (kg/dm³), Ra1 (µm), t0 (ambient), tSlim (limit of the sump), fan, lub ('below'
       oil bath with the worm dipping, 'above' oil bath with the worm above, 'spray'), seals (number), dseal, wlim ('m' 0.3 mx cos γ, 'tip'
       to a pointed tooth); the oil sump temperature: tmeth ('C' simplified, 'B' heat balance), house (housing type 0–5), A (housing surface,
       m², blank for an estimate), k (heat transfer coefficient, W/(m²·K), blank for an estimate), tSmax (sump temperature wanted, blank for
       tSlim ÷ 1.1), PKc (oil cooler, kW); oil spray: dTo (oil temperature rise, K), coil (J/(kg·K)), Q (L/s, blank for the flow proposed),
       pk0 (share of the housing heat counted with the spray cooling) */
    function worm(I) {
        var o = {}, z1 = I.z1, z2 = I.z2, mx = I.mx, d1 = I.d1, q = d1 / mx, u = z2 / z1, x2 = I.x2 || 0, M = MAT[I.mat], cls = M[1], oil = I.oil;
        var lub = I.lub || (I.above ? 'above' : 'below'), spray = lub === 'spray';
        o.lub = lub;
        o.q = q; o.u = u; o.g = Math.atan(z1 / q); o.gd = o.g / R;
        var g = o.g;
        o.mn = mx * Math.cos(g); o.px = PI * mx; o.pz = z1 * o.px;
        o.ax = I.amode === 'n' ? Math.atan(Math.tan(I.a0 * R) / Math.cos(g)) : I.a0 * R;          /* axial pressure angle */
        o.an = I.amode === 'n' ? I.a0 * R : Math.atan(Math.tan(I.a0 * R) * Math.cos(g));         /* normal pressure angle */
        o.a0 = I.a0;
        o.da1 = d1 + 2 * I.ha * mx; o.df1 = d1 - 2 * I.hf * mx;
        o.d2 = z2 * mx; o.dm2 = o.d2 + 2 * x2 * mx; o.da2 = o.d2 + 2 * mx * (I.ha + x2); o.df2 = o.d2 - 2 * mx * (I.hf - x2);
        o.a = (d1 + o.d2) / 2 + x2 * mx;
        o.de2 = fin(I.de2) && I.de2 > o.da2 ? I.de2 : o.da2 + mx;
        o.bstd = mx * (Math.sqrt(6 * q - 9) + 1);                                               /* the usual effective wheel width */
        o.b2H = Math.min(o.da1 + (I.hf - I.ha) * mx, I.b2);
        o.sx1 = PI * mx / 2; o.sn1 = o.sx1 * Math.cos(g); o.st2 = PI * mx / 2 + 2 * x2 * mx * Math.tan(o.ax);
        o.vg = d1 * I.n1 / (19098 * Math.cos(g));                                                /* sliding speed at the mean diameter, m/s */
        o.v1 = PI * d1 * I.n1 / 60000; o.n2 = I.n1 / u;
        /* friction: μzm = μ0T YS YG YW YR */
        o.mu0 = mu0(cls, oil, o.vg, spray);
        o.YS = o.a < 65 ? 1.24 : o.a > 250 ? Math.sqrt(100 / 250) : Math.sqrt(100 / o.a);
        var a0 = I.a0, P6 = Math.pow(z2, -0.0847) * Math.pow(a0, 0.0595) * (7.947e-7 * x2 + 5.927e-5) * ((1 - 0.038 * q) * q + 65.576) * ((108.8547 * z1 / q - 1) * z1 / q - 3294.921) * ((0.003291 * o.bstd + 1) * o.bstd - 13064.58);
        var hreg = I.form === 'C' ? -0.511 + 3.7904e-6 * P6 : -0.393 + 2.9157e-6 * P6, b = o.b2H, bs = o.bstd;
        o.fh = b <= bs ? (b >= bs - 2.5 * mx ? (-2 * b * b + (4 * bs + mx) * b + 75 * mx * mx - 2 * bs * bs - bs * mx) / (75 * mx * mx) : 0.8) : 1;
        o.hsRaw = hreg * o.fh; o.hs = Math.max(o.hsRaw, 1e-9);
        o.YG = Math.min(Math.sqrt(0.07 / o.hs), 2); o.YW = M[8]; o.YR = Math.pow(I.Ra1 / 0.5, 0.25);
        o.mu = o.mu0 * o.YS * o.YG * o.YW * o.YR; o.rho = Math.atan(o.mu);
        o.etaW = Math.tan(g) / Math.tan(g + o.rho);                                              /* the worm driving */
        o.etaB = Math.tan(g - o.rho) / Math.tan(g);                                              /* the wheel driving, back-driving */
        o.selfLock = !(o.etaB > 0);
        o.etaZ = I.drive === 'wheel' ? o.etaB : o.etaW;
        /* torques and losses (W) */
        var P2 = I.P2 * 1000;
        o.T2 = P2 * 30 / (PI * o.n2);
        o.PVz = I.drive === 'wheel' ? P2 * (1 - o.etaZ) : P2 * (1 / o.etaZ - 1);
        o.PV0 = 8.9e-5 * o.a * Math.pow(I.n1, 4 / 3);
        o.PVLP = 0.03 * P2 * Math.pow(o.a, 0.44) * u / o.dm2;
        o.PVD = (I.seals || 0) * 11.78e-6 * Math.pow(I.dseal || d1, 2) * I.n1;
        o.PV = o.PVz + o.PV0 + o.PVLP + o.PVD;
        o.eta = I.drive === 'wheel' ? (P2 - o.PV) / P2 : P2 / (P2 + o.PV);
        o.P1 = I.drive === 'wheel' ? P2 * o.eta : P2 / o.eta;                                      /* W at the worm */
        o.T1 = o.P1 * 30 / (PI * I.n1);
        /* the power through the teeth: the wheel's power and the mesh losses only. The no-load, bearing and seal losses load the
           worm shaft, not the teeth */
        o.P1z = I.drive === 'wheel' ? P2 * o.etaZ : P2 / o.etaZ; o.T1z = o.P1z * 30 / (PI * I.n1);
        /* forces with the application factor. Ft1 = Ft2 tan(γ ± ρ) */
        var KA = I.KA || 1;
        o.T2A = o.T2 * KA; o.Ft2 = 2000 * o.T2A / o.dm2; o.Ft1 = 2000 * o.T1z * KA / d1;
        o.Fr = I.drive === 'wheel' ? o.Ft2 * Math.tan(o.an) / Math.cos(g - o.rho) : o.Ft1 * Math.tan(o.an) / Math.sin(g + o.rho);
        o.Fn = o.Fr / Math.sin(o.an);
        /* oil sump temperature, simplified method, oil bath */
        var n1s = I.n1 / 60, nu = I.n40 / 100;
        o.c0 = I.fan ? 8.1 / 100 * Math.pow(Math.max(n1s - 0.23, 0), 0.7) * Math.pow(nu, 0.41) * Math.pow(o.a + 32, 0.63) : 5.23 / 100 * Math.pow(n1s + 0.28, 0.68) * Math.pow(Math.abs(nu - 2.203), 0.0237) * Math.pow(o.a + 22.36, 0.915);
        o.c1 = I.fan ? 3.9 / 100 * Math.pow(n1s + 2, 0.34) * Math.pow(nu, -0.17) * Math.pow(u, -0.22) * Math.pow(Math.max(o.a, 49) - 48, 0.34) : 3.4 / 100 * Math.pow(n1s + 0.22, 0.43) * Math.pow(Math.max(10.8 - nu, 0.01), -0.0636) * Math.pow(u, -0.18) * Math.pow(Math.max(o.a - 20.4, 0.01), 0.26);
        var den = (0.012 * u + 0.092) * Math.sqrt(I.n1) - 0.745 * u + 82.877;
        o.c2 = oil === 0 ? 1 - 9 / den : oil === 1 ? 1 - 5 / den : 1;
        o.tSC = I.t0 + (o.c1 * o.T2 / Math.pow(o.a / 63, 3) + o.c0) * o.c2;
        /* oil sump temperature by a heat balance: the losses leave through the housing surface A with the coefficient k, less any oil
           cooler. A is estimated as the smallest box around the pair (walls √a thick) times a factor for the ribbing, and k from the
           worm speed, the fan, the size, the temperature rise and the housing type */
        var house = fin(I.house) ? I.house : 3, tw = Math.sqrt(o.a), bx = o.da1 + o.da2 + 4 * mx + tw, by = o.da2 + 4 * mx + tw, bz = o.da1 + 2 * mx + tw;
        o.A0 = 2 * (bx * by + bx * bz + by * bz) / 1e6; o.Aest = o.A0 * [1, 1.3, 1.7, 2.2, 2.2, 2.2][house]; o.A = fin(I.A) && I.A > 0 ? I.A : o.Aest;
        o.tSmax = fin(I.tSmax) ? I.tSmax : Math.round(I.tSlim / 1.1 * 10) / 10;
        o.kL = 0.0066 * (1 + (I.fan ? 0.42 : 0.23) * Math.pow(I.n1 / 60, 0.75)) * 1000 * (lub === 'below' ? 1 : lub === 'above' ? 0.8 : 0.9);
        o.kA = Math.min((Math.pow(400 / o.a, 0.3) - 1) * 15 - 2, 10); o.kT = (o.tSmax - I.t0 - 40) * (I.fan ? 0.1 : 0.05);
        o.kH = [1, 1, 1, 0.95, 1, 0.92][house]; o.kest = o.kH * (o.kL + o.kA + o.kT); o.k = fin(I.k) && I.k > 0 ? I.k : o.kest;
        o.PKneed = Math.max(o.PV - o.k * o.A * (o.tSmax - I.t0), 0); o.PKc = (I.PKc || 0) * 1000;
        o.tSB = I.t0 + Math.max((o.PV - o.PKc) / (o.k * o.A), 0);
        o.tmeth = I.tmeth === 'B' ? 'B' : 'C'; o.tS = o.tmeth === 'B' ? o.tSB : o.tSC;
        o.PKL = o.tmeth === 'B' ? (o.tSB - I.t0) * o.k * o.A : o.PV;                              /* heat that leaves through the housing */
        if (spray) {
            /* oil spray: the oil drawn from the sump at ϑS is sprayed back ΔϑOil cooler; the flow Q carries c ρ Q ΔϑOil away, and the
               wheel runs warmer than the spray by 16 Kn Kv Ks PVz (kW) */
            o.dTo = fin(I.dTo) && I.dTo > 0 ? I.dTo : 15; o.coil = I.coil || 1900; o.PK0 = (I.pk0 || 0) * o.PKL;
            o.Qprop = Math.max((1.1 * o.PV - o.PK0) / (o.coil * I.rho15 * o.dTo), Math.pow(o.P1 / 1000, 0.75) / 100);
            o.Q = fin(I.Q) && I.Q > 0 ? I.Q : o.Qprop; o.PKs = o.coil * I.rho15 * o.Q * o.dTo;
            o.ST = (o.PKs + o.PK0) / o.PV;
            o.tE = o.tS - o.dTo; o.nuE = visc(I.n40, I.n100, o.tE);
            o.Kn = Math.pow(u * 72.5 / Math.max(I.n1, 150), 0.35); o.Kv = Math.pow(o.nuE / 55, 0.35); o.Ks = Math.pow(160 / o.a, 0.6);
            o.dT = 16 * o.Kn * o.Kv * o.Ks * o.PVz / 1000; o.tM = o.tE + o.dT;
        } else {
            o.ST = I.tSlim / o.tS;
            /* wheel bulk temperature: the mesh losses through the rim into the oil */
            o.AR = o.b2H * o.dm2 * 1e-6; o.aL = (I.n1 < 150 ? 4190 : 1940 + 15 * I.n1) * (lub === 'above' ? 0.8 : 1);
            o.dT = o.PVz / (o.aL * o.AR); o.tM = o.tS + o.dT;
        }
        /* oil at the wheel temperature */
        o.nuM = visc(I.n40, I.n100, o.tM); o.rhoM = I.rho15 / (1 + OIL[oil][3] * (o.tM - 15)); o.etaM = o.nuM * o.rhoM / 1000;
        /* contact */
        o.Ered = 2 / ((1 - I.nu1 * I.nu1) / I.E1 + (1 - M[3] * M[3]) / M[2]);
        var preg = I.form === 'C' ? 0.1401 + 0.1866 * o.a / d1 + 0.0595 * x2 * Math.pow(Math.abs(x2), 3.18) + 0.0419 * q - 0.00288 * z2 - 0.0089 * a0 + 35.1417 * (x2 + 0.005657) / z2 * Math.pow(z1 / q, 2.6872)
            : 0.1794 + 0.2389 * o.a / d1 + 0.0761 * x2 * Math.pow(Math.abs(x2), 3.18) + 0.0536 * q - 0.00369 * z2 - 0.01136 * a0 + 44.9814 * (x2 + 0.005657) / z2 * Math.pow(z1 / q, 2.6872);
        o.fp = b <= bs ? (b >= bs - 2.5 * mx ? (14 * b * b - (28 * bs + mx) * b + 300 * mx * mx + 14 * bs * bs + bs * mx) / (300 * mx * mx) : 1.3) : 1;
        o.pmRaw = preg * o.fp; o.pm = Math.max(o.pmRaw, 0.01);
        o.sHm = 4 / PI * Math.sqrt(o.pm * o.T2A * 1000 * o.Ered / Math.pow(o.a, 3));
        o.ss = I.form === 'C' ? 0.94 + 0.25 * u + 6.7 / Math.tan(g) : 0.78 + 0.21 * u + 5.6 / Math.tan(g);
        /* wear */
        o.hmin = 21 * o.hs * Math.pow(OIL[oil][2], 0.6) * Math.pow(o.etaM, 0.7) * Math.pow(I.n1, 0.7) * Math.pow(o.a, 1.39) * Math.pow(o.Ered, 0.03) / Math.pow(o.T2A, 0.13);   /* µm */
        o.WS = oil === 0 || (cls === 2 && oil === 1) ? 1 : 1 / Math.pow(o.etaM, 0.35);
        o.KW = cls === 2 ? Math.pow(300 / o.sHm, 1.4) : o.sHm < 450 ? 1 : Math.pow(450 / o.sHm, 4.5);
        o.K = o.hmin * o.WS * o.KW;
        o.J0T = J0(cls, oil, o.K, spray); o.WNS = Math.min(1 + 0.015 * (I.NS || 0), 4); o.WML = M[5 + oil];
        o.JW = o.J0T * o.WNS * o.WML;
        o.NL = I.Lh * I.n1 * 60 / u;
        o.sWm = o.ss * o.sHm * o.a / o.Ered * o.NL;                                              /* mean sliding path, mm */
        o.dWn = o.JW * o.sWm;                                                                     /* wear of the flanks, normal, mm */
        o.dWtip = mx * Math.cos(g) * (PI / 2 - 2 * I.ha * Math.tan(o.ax));                       /* the wear that leaves a pointed tooth, normal */
        o.dWlim = I.wlim === 'tip' ? o.dWtip : 0.3 * mx * Math.cos(g);
        o.SW = o.dWlim / o.dWn; o.LhW = I.Lh * o.dWlim / o.dWn;
        /* pitting */
        o.ZN = Math.min(Math.pow(25000 / I.Lh, 1 / 6), 1.6); o.Zv = Math.sqrt(5 / (4 + o.vg)); o.ZS = Math.sqrt(3000 / (2900 + o.a)); o.Zu = u < 20.5 ? Math.pow(u / 20.5, 1 / 6) : 1; o.Zoil = OIL[oil][1];
        o.sHG = M[9] * o.ZN * o.Zv * o.ZS * o.Zu * o.Zoil; o.SH = o.sHG / o.sHm;
        o.LhH = 25000 / Math.pow(o.sHm / (M[9] * o.Zv * o.ZS * o.Zu * o.Zoil), 6);
        /* worm deflection */
        var l1 = I.l11, l2 = I.l12;
        o.dm = 0.006592 / (I.E1 / 1000) * l1 * l1 * l2 * l2 * o.Ft2 * Math.sqrt(Math.pow(Math.tan(g + o.rho), 2) + Math.pow(Math.tan(o.ax), 2)) / (Math.pow(1.1 * o.df1, 4) * (l1 + l2));
        o.dlim = 0.04 * Math.sqrt(mx); o.Sd = o.dlim / o.dm;
        /* tooth root of the wheel, in shear */
        o.ds = Math.min(o.dWtip, o.dWn) / Math.cos(g);
        o.sf2 = 1.06 * (mx * PI / 2 + (o.dm2 - o.df2) * Math.tan(o.ax) - o.ds);                  /* tan αx = tan αn0 ÷ cos γm */
        o.YF = 2.9 * mx / o.sf2; o.Ye = 0.5; o.Yg = 1 / Math.cos(g);
        var sK = fin(I.sK) && I.sK > 0 ? I.sK : 2 * mx;
        o.YK = sK < 2 * mx ? 1.043 * Math.log(5.218 * mx / sK) : 1;
        o.tF = o.Ft2 / (o.b2H * mx) * o.Ye * o.YF * o.Yg * o.YK; o.tFG = M[10]; o.SF = o.tFG / o.tF;
        o.mat = M;
        return o;
    }
    /* the dimensions of ANSI/AGMA 6022-D19 and the wear and bending ratings of ANSI/AGMA 6034-C21 (6134-C21 in metric units). I: z1, z2, C (centre distance), d (worm pitch diameter), phin (normal pressure angle, degrees),
       B (axial backlash), FG (wheel face width, blank for the usual), l1, l2 (worm bearings from the mesh), P2 (kW out), n1, KA, cast
       (0 sand, 1 static chill, 2 centrifugal), sigb (allowable bending stress, MPa), oil (0 mineral, 1 PAO, 2 PEG), E1 (MPa) */
    var ZW = [1, 1.1, 1.21], ZM = [1, 0.85, 0.65];
    function agma(I) {
        var o = {}, IN = 25.4, C = I.C / IN, d = I.d / IN, NW = I.z1, NG = I.z2, fn = I.phin * R;
        o.mG = NG / NW; o.D = 2 * C - d; o.px = PI * o.D / NG; o.L = NW * o.px; o.lam = Math.atan(o.L / (PI * d)); o.dmin = Math.pow(C, 0.875) / 3; o.dmax = Math.pow(C, 0.875) / 1.6;
        var px = o.px, fine = !(px > 0.16);
        o.a = px / PI; o.b = fine ? 1.2 * px / PI + 0.002 : 1.157 * px / PI; o.ht = fine ? 2.2 * px / PI + 0.002 : 2.157 * px / PI;
        o.tnc = (px / 2 - (I.B || 0) / IN) * Math.cos(o.lam);
        o.do = d + 2 * o.a; o.dr = d - 2 * o.b; o.Dt = o.D + 2 * o.a; o.Dr = o.D - 2 * o.b; o.Do = o.Dt + o.a; o.c = o.b - o.a;
        o.dm = (o.do + o.dr + 2 * o.c) / 2; o.Dm = 2 * C - o.dm;
        o.FWmax = 2 * Math.sqrt(Math.pow(o.Dt / 2, 2) - Math.pow(o.D / 2 - o.a, 2));
        o.FGstd = fine ? 1.125 * Math.sqrt(Math.pow(o.do + 2 * o.c, 2) - Math.pow(o.do - 4 * o.a, 2)) : 2 / 3 * d;
        o.FG = fin(I.FG) && I.FG > 0 ? I.FG / IN : o.FGstd; o.Fe = Math.min(o.FG, 2 * d / 3);
        o.lf2 = (2 * C - o.Dr) * Math.asin(Math.min(o.Fe / (2 * C - o.Dr), 1));
        /* speeds and factors, in metric units from here */
        var Dm = o.Dm * IN, dm = o.dm * IN, mG = o.mG, n2 = I.n1 / mG;
        o.n2 = n2; o.vs = PI * I.n1 * dm / (60000 * Math.cos(o.lam));
        o.Cm = mG < 20 ? 0.303 - 33 * Math.pow(mG, -6) - 0.0112 * mG + 0.4975 * Math.log(Math.pow(mG, 0.4975)) : mG < 76 ? 0.0107 * Math.sqrt(-mG * mG + 56 * mG + 5145) : 1.1483 - 0.00658 * mG;
        o.Cv = o.vs <= 3.556 ? 0.659 * Math.exp(-0.21654 * o.vs) : o.vs <= 15.24 ? 0.651968 * Math.pow(o.vs, -0.571) : 1.098278 * Math.pow(o.vs, -0.774);
        var lg = Math.log10(Dm), Cc = [Dm <= 63.5 ? 1000 : 1859.1035 - 476.5454 * lg, Dm <= 203 ? 1000 : 2052.0114 - 455.8259 * lg, Dm <= 635 ? 1000 : 1503.8103 - 179.7503 * lg][I.cast];
        o.Cs = Math.min(Cc, 720 + Math.pow(I.C, 3) / 1580.24);
        o.Kn = n2 < 1 ? 0.626 + 0.2863 * Math.exp(-2.4726 * n2) : n2 < 200 ? 1 / (1.3776 + 0.163 * Math.pow(n2, 0.4003)) : 1 / (1.9236 + 0.05128 * Math.pow(n2, 0.5123));
        o.Zw = ZW[I.oil]; o.Zm = ZM[I.oil];
        o.mu = o.Zm * (0.01087 + 0.13528 * Math.exp(-1.43941 * Math.pow(o.vs, 0.3475)));
        var cf = Math.cos(fn), l = o.lam;
        o.etaW = (cf - o.mu * Math.tan(l)) / (cf + o.mu / Math.tan(l)); o.etaG = (cf - o.mu / Math.tan(l)) / (cf + o.mu * Math.tan(l));
        /* the load: torques without the other losses, forces with friction */
        o.T2 = I.P2 * 30000 / (PI * n2); o.T1 = o.T2 / (mG * o.etaW); o.P1 = I.P2 / o.etaW;
        o.Wtg = 2000 * o.T2 / Dm; var den = cf * Math.cos(l) - o.mu * Math.sin(l);
        o.Wtw = o.Wtg * (cf * Math.sin(l) + o.mu * Math.cos(l)) / den; o.Ws = o.Wtg * Math.sin(fn) / den;
        /* worm bearing reactions: the axial force on the worm acts at the pitch radius and adds a moment in the plane of the separating force */
        var L1 = I.l1, L2 = I.l2, LL = L1 + L2;
        o.RA = Math.sqrt(Math.pow(o.Ws * L2 / LL + o.Wtg * dm / (2 * LL), 2) + Math.pow(o.Wtw * L2 / LL, 2));
        o.RB = Math.sqrt(Math.pow(o.Ws * L1 / LL - o.Wtg * dm / (2 * LL), 2) + Math.pow(o.Wtw * L1 / LL, 2));
        o.F = o.RA + o.RB; o.k = o.RA / o.F;
        var Iw = PI * Math.pow(o.dr * IN, 4) / 64, k = o.k;
        o.y = o.F * Math.pow(LL, 3) / (3 * Iw * (I.E1 || 206843)) * (1 - k) * Math.pow(Math.max(2 * k / 3 - k * k / 3, 0), 1.5);
        o.yall = 0.025 * Math.sqrt(px * IN);
        /* wear rating */
        o.Wt = (1 / I.KA) * o.Cs * o.Cm * o.Cv * o.Fe * IN * o.Zw * Math.pow(Dm, 0.8) / 75.948;
        o.Wf = o.Wt * o.mu / (Math.cos(l) * cf); o.Po = PI * o.Wt * Dm * n2 / 6e7; o.Pf = o.vs * o.Wf / 1000; o.Pi = o.Po + o.Pf; o.Tw = o.Wt * Dm / 2000;
        /* bending rating */
        o.Wtb = (1 / I.KA) * 3.6 * o.Kn * px * IN * o.lf2 * IN * I.sigb * Math.cos(l) / PI; o.Tb = o.Wtb * Dm / 2000; o.Pib = 2 * PI * n2 / 60000 * o.Tb / o.etaW;
        o.SW = o.Wt / o.Wtg; o.SB = o.Wtb / o.Wtg; o.Sy = o.yall / o.y;
        /* inch values out in mm */
        ['D', 'px', 'L', 'a', 'b', 'ht', 'tnc', 'do', 'dr', 'Dt', 'Dr', 'Do', 'c', 'dm', 'Dm', 'FWmax', 'FGstd', 'FG', 'Fe', 'lf2', 'dmin', 'dmax'].forEach(function (key) { o[key] *= IN; });
        return o;
    }
    window.WORM = { worm: worm, agma: agma, MAT: MAT, OIL: OIL, visc: visc, R: R };
})();
