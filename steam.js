/* steam.js – water and steam from the IAPWS Industrial Formulation 1997: its regions 1, 2, 3 and 5 and the saturation line, solved from any of
   seven pairs of values, with the IAPWS viscosity (2008), thermal conductivity (2011) and surface tension (2014), and the lines for the state
   diagrams. Pressures in MPa, temperatures in K, energies in kJ/kg, volumes in m³/kg, speeds in m/s. */
(function () {
    'use strict';
    var R = 0.461526, TC = 647.096, PC = 22.064, RC = 322, T0 = 273.15;
    /* the terms [I, J, n] of the published equations */
    var R1 = [[0,-2,0.14632971213167],[0,-1,-0.84548187169114],[0,0,-3.756360367204],[0,1,3.3855169168385],[0,2,-0.95791963387872],[0,3,0.15772038513228],[0,4,-0.016616417199501],[0,5,0.00081214629983568],[1,-9,0.00028319080123804],[1,-7,-0.00060706301565874],[1,-1,-0.018990068218419],[1,0,-0.032529748770505],[1,1,-0.021841717175414],[1,3,-5.283835796993e-05],[2,-3,-0.00047184321073267],[2,0,-0.00030001780793026],[2,1,4.7661393906987e-05],[2,3,-4.4141845330846e-06],[2,17,-7.2694996297594e-16],[3,-4,-3.1679644845054e-05],[3,0,-2.8270797985312e-06],[3,6,-8.5205128120103e-10],[4,-5,-2.2425281908e-06],[4,-2,-6.5171222895601e-07],[4,10,-1.4341729937924e-13],[5,-8,-4.0516996860117e-07],[8,-11,-1.2734301741641e-09],[8,-6,-1.7424871230634e-10],[21,-29,-6.8762131295531e-19],[23,-31,1.4478307828521e-20],[29,-38,2.6335781662795e-23],[30,-39,-1.1947622640071e-23],[31,-40,1.8228094581404e-24],[32,-41,-9.3537087292458e-26]];
    var R2 = [[1,0,-0.0017731742473213],[1,1,-0.017834862292358],[1,2,-0.045996013696365],[1,3,-0.057581259083432],[1,6,-0.05032527872793],[2,1,-3.3032641670203e-05],[2,2,-0.00018948987516315],[2,4,-0.0039392777243355],[2,7,-0.043797295650573],[2,36,-2.6674547914087e-05],[3,0,2.0481737692309e-08],[3,1,4.3870667284435e-07],[3,3,-3.227767723857e-05],[3,6,-0.0015033924542148],[3,35,-0.040668253562649],[4,1,-7.8847309559367e-10],[4,2,1.2790717852285e-08],[4,3,4.8225372718507e-07],[5,7,2.2922076337661e-06],[6,3,-1.6714766451061e-11],[6,16,-0.0021171472321355],[6,35,-23.895741934104],[7,0,-5.905956432427e-18],[7,11,-1.2621808899101e-06],[7,25,-0.038946842435739],[8,8,1.1256211360459e-11],[8,36,-8.2311340897998],[9,13,1.9809712802088e-08],[10,4,1.0406965210174e-19],[10,10,-1.0234747095929e-13],[10,14,-1.0018179379511e-09],[16,29,-8.0882908646985e-11],[16,50,0.10693031879409],[18,57,-0.33662250574171],[20,20,8.9185845355421e-25],[20,35,3.0629316876232e-13],[20,48,-4.2002467698208e-06],[21,21,-5.9056029685639e-26],[22,53,3.7826947613457e-06],[23,39,-1.2768608934681e-15],[24,26,7.3087610595061e-29],[24,40,5.5414715350778e-17],[24,58,-9.436970724121e-07]];
    var I2 = [[0,-9.6927686500217],[1,10.086655968018],[-5,-0.005608791128302],[-4,0.071452738081455],[-3,-0.40710498223928],[-2,1.4240819171444],[-1,-4.383951131945],[2,-0.28408632460772],[3,0.021268463753307]];
    var R3 = [[0,0,-15.732845290239],[0,1,20.944396974307],[0,2,-7.6867707878716],[0,7,2.6185947787954],[0,10,-2.808078114862],[0,12,1.2053369696517],[0,23,-0.0084566812812502],[1,2,-1.2654315477714],[1,6,-1.1524407806681],[1,15,0.88521043984318],[1,17,-0.64207765181607],[2,0,0.38493460186671],[2,2,-0.85214708824206],[2,6,4.8972281541877],[2,7,-3.0502617256965],[2,22,0.039420536879154],[2,26,0.12558408424308],[3,0,-0.2799932969871],[3,2,1.389979956946],[3,4,-2.018991502357],[3,16,-0.0082147637173963],[3,26,-0.47596035734923],[4,0,0.0439840744735],[4,2,-0.44476435428739],[4,4,0.90572070719733],[4,26,0.70522450087967],[5,1,0.10770512626332],[5,3,-0.32913623258954],[5,26,-0.50871062041158],[6,0,-0.022175400873096],[6,2,0.094260751665092],[6,26,0.16436278447961],[7,2,-0.013503372241348],[8,26,-0.014834345352472],[9,2,0.00057922953628084],[9,26,0.0032308904703711],[10,0,8.0964802996215e-05],[10,1,-0.00016557679795037],[11,26,-4.4923899061815e-05]];
    var R5 = [[1,1,0.0015736404855259],[1,2,0.00090153761673944],[1,3,-0.0050270077677648],[2,3,2.2440037409485e-06],[2,9,-4.1163275453471e-06],[3,7,3.7919454822955e-08]];
    var I5 = [[0,-13.179983674201],[1,6.8540841634434],[-3,-0.024805148933466],[-2,0.36901534980333],[-1,-3.1161318213925],[2,-0.32961626538917]];

    function pw(x, n) { return n === 0 ? 1 : Math.pow(x, n); }
    /* the sums of a Gibbs equation and its derivatives: g, gp, gpp, gt, gtt, gpt */
    function sums(A, a, b, sa) {
        var g = 0, gp = 0, gpp = 0, gt = 0, gtt = 0, gpt = 0, i, I, J, n, x, y;
        for (i = 0; i < A.length; i++) { I = A[i][0]; J = A[i][1]; n = A[i][2]; x = pw(a, I); y = pw(b, J); g += n * x * y; if (I) { gp += n * I * pw(a, I - 1) * y; gpp += n * I * (I - 1) * pw(a, I - 2) * y; } if (J) { gt += n * J * x * pw(b, J - 1); gtt += n * J * (J - 1) * x * pw(b, J - 2); if (I) { gpt += n * I * J * pw(a, I - 1) * pw(b, J - 1); } } }
        return [g, sa * gp, gpp, gt, gtt, sa * gpt];
    }
    function ideal(A, p, t) { var g = Math.log(p), gt = 0, gtt = 0, i, J; for (i = 0; i < A.length; i++) { J = A[i][0]; g += A[i][1] * pw(t, J); if (J) { gt += A[i][1] * J * pw(t, J - 1); gtt += A[i][1] * J * (J - 1) * pw(t, J - 2); } } return [g, 1 / p, -1 / p / p, gt, gtt, 0]; }
    /* everything from g(π, τ): π = p / ps, τ = Ts / T */
    function gibbs(q, p, T, ps, Ts, reg) {
        var pi = p / ps, t = Ts / T, g = q[0], gp = q[1], gpp = q[2], gt = q[3], gtt = q[4], a = gp - t * q[5];
        return { p: p, T: T, reg: reg, v: pi * gp * R * T / p / 1000, h: t * gt * R * T, u: R * T * (t * gt - pi * gp), s: R * (t * gt - g), cp: -R * t * t * gtt, cv: R * (-t * t * gtt + a * a / gpp), w: Math.sqrt(R * T * 1000 * gp * gp / (a * a / (t * t * gtt) - gpp)), kt: -pi * gpp / gp / p, av: (1 - t * q[5] / gp) / T };
    }
    function r1(p, T) { return gibbs(sums(R1, 7.1 - p / 16.53, 1386 / T - 1.222, -1), p, T, 16.53, 1386, 1); }
    function plus(a, b) { return a.map(function (x, i) { return x + b[i]; }); }
    function r2(p, T) { return gibbs(plus(ideal(I2, p, 540 / T), sums(R2, p, 540 / T - 0.5, 1)), p, T, 1, 540, 2); }
    function r5(p, T) { return gibbs(plus(ideal(I5, p, 1000 / T), sums(R5, p, 1000 / T, 1)), p, T, 1, 1000, 5); }
    var N1 = 1.0658070028513;
    function r3(rho, T) {
        var d = rho / RC, t = TC / T, q = sums(R3, d, t, 1), g = q[0] + N1 * Math.log(d), gd = q[1] + N1 / d, gdd = q[2] - N1 / d / d, gt = q[3], gtt = q[4], gdt = q[5], a = d * gd - d * t * gdt, b = 2 * d * gd + d * d * gdd;
        return { p: d * gd * R * T * rho / 1000, T: T, reg: 3, v: 1 / rho, h: R * T * (t * gt + d * gd), u: R * T * t * gt, s: R * (t * gt - g), cp: R * (-t * t * gtt + a * a / b), cv: -R * t * t * gtt, w: Math.sqrt(R * T * 1000 * (b - a * a / (t * t * gtt))), kt: 1000 / (b * rho * R * T), av: (gd - t * gdt) / (2 * gd + d * gdd) / T };
    }
    function p3(rho, T) { var d = rho / RC, t = TC / T, s = N1 / d, i, a; for (i = 0; i < R3.length; i++) { a = R3[i]; if (a[0]) { s += a[2] * a[0] * pw(d, a[0] - 1) * pw(t, a[1]); } } return d * s * R * T * rho / 1000; }

    /* ── The saturation line and the border of regions 2 and 3 ── */
    var S4 = [0, 0.11670521452767e4, -0.72421316703206e6, -0.17073846940092e2, 0.12020824702470e5, -0.32325550322333e7, 0.14915108613530e2, -0.48232657361591e4, 0.40511340542057e6, -0.23855557567849, 0.65017534844798e3];
    function psat(T) { var x = T + S4[9] / (T - S4[10]), A = x * x + S4[1] * x + S4[2], B = S4[3] * x * x + S4[4] * x + S4[5], D = S4[6] * x * x + S4[7] * x + S4[8]; return Math.pow(2 * D / (-B + Math.sqrt(B * B - 4 * A * D)), 4); }
    var PT = psat(T0);                                                             /* the lowest pressure of the saturation line, 611.2127 Pa at 0 °C, where the formulation starts */
    function tsat(p) { var b = Math.pow(p, 0.25), E = b * b + S4[3] * b + S4[6], F = S4[1] * b * b + S4[4] * b + S4[7], G = S4[2] * b * b + S4[5] * b + S4[8], D = 2 * G / (-F - Math.sqrt(F * F - 4 * E * G)); return (S4[10] + D - Math.sqrt(Math.pow(S4[10] + D, 2) - 4 * (S4[9] + S4[10] * D))) / 2; }
    function p23(T) { return 348.05185628969 - 1.1671859879975 * T + 0.0010192970039326 * T * T; }

    /* a root of f between a and b, where it changes sign */
    function root(f, a, b, tol) {
        var fa = f(a), fb = f(b), c = a, fc = fa, d = b - a, e = d, i, s, p, q, r, m, t; if (fa === 0) { return a; } if (fb === 0) { return b; } if (fa * fb > 0) { return NaN; }
        for (i = 0; i < 100; i++) {
            if (fb * fc > 0) { c = a; fc = fa; d = e = b - a; } if (Math.abs(fc) < Math.abs(fb)) { a = b; b = c; c = a; fa = fb; fb = fc; fc = fa; }
            t = 2e-16 * Math.abs(b) + (tol || 1e-13) * Math.max(1e-3, Math.abs(b)) / 2; m = (c - b) / 2; if (Math.abs(m) <= t || fb === 0) { return b; }
            if (Math.abs(e) >= t && Math.abs(fa) > Math.abs(fb)) { s = fb / fa; if (a === c) { p = 2 * m * s; q = 1 - s; } else { q = fa / fc; r = fb / fc; p = s * (2 * m * q * (q - r) - (b - a) * (r - 1)); q = (q - 1) * (r - 1) * (s - 1); } if (p > 0) { q = -q; } p = Math.abs(p); if (2 * p < Math.min(3 * m * q - Math.abs(t * q), Math.abs(e * q))) { e = d; d = p / q; } else { d = m; e = m; } } else { d = m; e = m; }
            a = b; fa = fb; b += Math.abs(d) > t ? d : m > 0 ? t : -t; fb = f(b);
        }
        return b;
    }
    /* region 3 at a pressure and a temperature. side: −1 the vapour branch, 1 the liquid branch, 0 to choose by the saturation line */
    function dens3(p, T, side) {
        if (T >= TC) { return root(function (r) { return p3(r, T) - p; }, 90, 800); }
        if (!side) { side = p > psat(T) ? 1 : -1; }
        /* from the far end of the branch towards the critical density, up to where the pressure passes p or turns back */
        var x = side > 0 ? 800 : 90, h = side > 0 ? -8 : 4, f0 = p3(x, T) - p, x1, f1, k;
        for (k = 0; k < 400; k++) { x1 = x + h; if (side > 0 ? x1 < RC : x1 > RC) { x1 = RC; } f1 = p3(x1, T) - p; if (f0 * f1 <= 0) { return root(function (r) { return p3(r, T) - p; }, x, x1); } if (side > 0 ? f1 > f0 : f1 < f0) { return x1; } if (x1 === RC) { return RC; } x = x1; f0 = f1; }
        return RC;
    }
    /* one phase at p and T. side as above, for a point on the saturation line */
    function at(p, T, side) {
        if (T > 1073.15) { return r5(p, T); }
        if (T <= 623.15) { return (side ? side > 0 : p > psat(T)) ? r1(p, T) : r2(p, T); }
        if (T > 863.15 || p <= p23(T)) { return r2(p, T); }
        var r = r3(dens3(p, T, side), T); r.p = p; return r;
    }
    function limits(p, T) { return p > 0 && p <= 100 && T >= T0 && (T <= 1073.15 || (T <= 2273.15 && p <= 50)); }
    function tmax(p) { return p <= 50 ? 2273.15 : 1073.15; }
    function satT(T) { var p = psat(T); return { T: T, p: p, f: at(p, T, 1), g: at(p, T, -1) }; }
    function satP(p) { var T = tsat(p); return { T: T, p: p, f: at(p, T, 1), g: at(p, T, -1) }; }
    var KEYS = ['v', 'h', 'u', 's'];
    function wet(s, x) { var r = { p: s.p, T: s.T, x: x, sat: s, reg: 4, phase: 'wet' }; KEYS.forEach(function (k) { r[k] = s.f[k] + x * (s.g[k] - s.f[k]); }); return r; }
    function named(r) {
        if (r.p >= PC && r.T >= TC) { r.phase = 'super'; } else if (r.T >= TC) { r.phase = 'gas'; } else if (r.p < PT) { r.phase = 'vap'; } else if (r.p >= PC) { r.phase = 'liq'; } else { r.phase = r.T > tsat(r.p) ? 'vap' : 'liq'; }
        if (r.p >= PT && r.p < PC) { r.sat = satP(r.p); r.x = null; }
        return r;
    }

    /* ── The state from two values. Returns { err } for a pair outside the equations ── */
    var OUT = 'These values lie outside the range of the equations.';
    var DSAT = 0.001;                                                                /* K. Closer to the saturation line than this, temperature and pressure do not tell water from steam */
    function pT(p, T) {
        if (!limits(p, T)) { return { err: OUT }; }
        if (p >= PT && p < PC && T < TC && Math.abs(T - tsat(p)) <= DSAT) { return { err: 'This temperature and pressure lie on the saturation line.', onsat: satP(p) }; }
        return named(at(p, T));
    }
    /* the temperature at p where the property k (h or s) has the value y */
    function pk(p, k, y) {
        var lo = T0, hi = tmax(p), s, T, f = function (T) { return at(p, T)[k] - y; };
        if (!(p > 0 && p <= 100)) { return { err: OUT }; }
        if (p >= PT && p < PC) { s = satP(p); if (y >= s.f[k] && y <= s.g[k]) { return wet(s, (y - s.f[k]) / (s.g[k] - s.f[k])); } if (y < s.f[k]) { hi = s.T; f = function (T) { return at(p, T, 1)[k] - y; }; } else { lo = s.T; f = function (T) { return at(p, T, T > TC ? 0 : -1)[k] - y; }; } }
        /* the ends of the range belong to it */
        if (Math.abs(f(lo)) < 1e-8) { s = named(at(p, lo, lo < TC && p >= PT && p < PC ? (hi <= tsat(p) + 1e-9 ? 1 : -1) : 0)); if (lo === T0) { s.phase = p >= PT ? 'liq' : 'vap'; } return s; } if (Math.abs(f(hi)) < 1e-8 && hi > TC) { return named(at(p, hi)); }
        if (f(lo) > 0 || f(hi) < 0) { return { err: OUT }; }
        /* the borders between the regions first, so that the search runs inside one of them */
        [623.15, TC, 863.15, 1073.15].forEach(function (b) { if (b > lo && b < hi) { if (f(b) > 0) { hi = b; } else { lo = b; } } });
        if (p > 16.529 && lo < 863.15 && hi > 623.15) { T = root(function (t) { return p23(t) - p; }, 623.15, 863.15); if (T > lo && T < hi) { if (f(T) > 0) { hi = T; } else { lo = T; } } }
        T = root(f, lo, hi); if (!isFinite(T)) { T = Math.abs(f(lo)) < Math.abs(f(hi)) ? lo : hi; } s = named(p >= PT && p < PC ? at(p, T, hi <= tsat(p) + 1e-9 ? 1 : T > TC ? 0 : -1) : at(p, T)); if (p >= PT && p < PC) { s.phase = y < satP(p).f[k] ? 'liq' : T >= TC ? 'gas' : 'vap'; } return s;
    }
    /* water at the temperature T with the entropy y: every pressure between saturation and 100 MPa. Near 4 °C and below, the entropy of water rises with the pressure before it falls, so there can be two */
    function liquid(T, y, p0) {
        var L = [], n = 120, a = p0, fa = at(a, T, 1).s - y, k, b, fb, r; if (Math.abs(fa) < 1e-10) { L.push(a); }
        for (k = 1; k <= n; k++) { b = p0 + (100 - p0) * k / n; fb = at(b, T, 1).s - y; if (Math.abs(fb) < 1e-10) { L.push(b); } else if (fa * fb < 0 && Math.abs(fa) >= 1e-10) { r = root(function (q) { return at(q, T, 1).s - y; }, a, b); if (isFinite(r)) { L.push(r); } } a = b; fa = fb; }
        /* the highest entropy between two points of the grid that lies above y while both ends lie below it */
        if (!L.length && T < 290) { var g = function (q) { return at(q, T, 1).s; }, lo = p0, hi = 100, i, u, v; for (i = 0; i < 60; i++) { u = lo + (hi - lo) / 3; v = hi - (hi - lo) / 3; if (g(u) < g(v)) { lo = u; } else { hi = v; } } u = (lo + hi) / 2; if (g(u) > y) { if (g(p0) < y) { L.push(root(function (q) { return g(q) - y; }, p0, u)); } if (g(100) < y) { L.push(root(function (q) { return g(q) - y; }, u, 100)); } } }
        return L.map(function (p) { var s = named(at(p, T, 1)); s.phase = 'liq'; return s; });
    }
    function Ts(T, y) {
        if (!(T >= T0 && T <= 2273.15)) { return { err: OUT }; }
        var hi = T > 1073.15 ? 50 : 100, lo = 1e-12, f = function (q) { return at(Math.exp(q), T)[ 's'] - y; }, s, side = 0, L, w = null;
        if (T < TC) {
            s = satT(T); if (y >= s.f.s - 1e-12 && y <= s.g.s + 1e-12) { w = wet(s, Math.max(0, Math.min(1, (y - s.f.s) / (s.g.s - s.f.s)))); }
            if (T < 300) { L = liquid(T, y, s.p).filter(function (q) { return !w || w.x > 1e-9 || Math.abs(q.p / s.p - 1) > 1e-6; }); if (w) { L.push(w); } if (L.length > 1) { return { err: 'This temperature and entropy describe more than one state.', several: L }; } if (L.length) { return L[0]; } }
            if (w) { return w; }
            if (y < s.f.s) { lo = s.p; side = 1; } else { hi = s.p; side = -1; } f = function (q) { return at(Math.exp(q), T, side).s - y; };
        }
        lo = Math.log(lo); hi = Math.log(hi); var end = Math.abs(f(hi)) < 1e-9 ? hi : Math.abs(f(lo)) < 1e-9 ? lo : NaN; if (!isFinite(end) && (f(lo) < 0 || f(hi) > 0)) { return { err: OUT }; }
        if (isFinite(end)) { lo = hi = end; } else if (T > 623.15 && T < 863.15) { var b = Math.log(p23(T)); if (b > lo && b < hi) { if (f(b) > 0) { lo = b; } else { hi = b; } } }
        var q = lo === hi ? lo : root(f, lo, hi), r = named(at(Math.min(T > 1073.15 ? 50 : 100, Math.exp(isFinite(q) ? q : lo)), T, side)); if (side) { r.phase = side > 0 ? 'liq' : 'vap'; } return r;
    }
    /* cold water from the enthalpy and the entropy: along a line of constant enthalpy the entropy always falls as the pressure rises, also below 4 °C */
    function cold(h, s) {
        var lo = PT, hi = 100, h0 = function (p) { return at(p, T0, 1).h - h; }, st = function (p) { var r = pk(p, 'h', h); return r.err ? named(at(p, T0, 1)) : r; }, f = function (p) { return st(p).s - s; }, a, b;
        if (h0(PT) > 1e-8) { return { err: OUT }; } if (h0(100) > 0) { hi = h0(PT) >= 0 ? PT : root(h0, PT, 100); }
        a = f(lo); b = f(hi); if (Math.abs(b) < 1e-9) { return st(hi); } if (Math.abs(a) < 1e-9) { return st(lo); } if (a < 0 || b > 0) { return { err: OUT }; } return st(root(f, lo, hi));
    }
    /* along a line of constant entropy the enthalpy rises with the pressure */
    function hs(h, s) {
        var gt = satP(PT), lo, hi = 100, ex = function (q) { return Math.min(hi, Math.max(lo, Math.exp(q))); }, f = function (q) { var r = pk(ex(q), 's', s); return r.err ? NaN : r.h - h; }, top = function (p) { return at(p, tmax(p) - 1e-9).s; };
        if (s < 0.5) { return cold(h, s); }
        if (s <= gt.g.s) { lo = PT; } else { if (s > at(1e-12, T0).s) { return { err: OUT }; } lo = Math.exp(root(function (q) { return at(Math.exp(q), T0).s - s; }, Math.log(1e-12), Math.log(PT))) * (1 + 1e-9); }
        if (top(100) < s) { hi = top(50.0001) >= s ? Math.exp(root(function (q) { return top(Math.exp(q)) - s; }, Math.log(50.0001), Math.log(100))) * (1 - 1e-9) : top(50) < s ? Math.exp(root(function (q) { return top(Math.exp(q)) - s; }, Math.log(1e-12), Math.log(50))) * (1 - 1e-9) : 50; }
        if (at(hi, T0).s > s) { return { err: OUT }; }
        var a = Math.log(Math.max(lo, PT * (s <= gt.g.s ? 1 + 1e-12 : 0))), b = Math.log(hi), fa = f(a), fb = f(b); if (!(fa <= 1e-6 && fb >= -1e-6)) { return { err: OUT }; }
        var q = fa >= 0 ? a : fb <= 0 ? b : root(f, a, b); return pk(ex(q), 's', s);
    }
    function solve(by, a, b) {
        var s;
        if (by === 'pT') { return pT(a, b); } if (by === 'ph') { return pk(a, 'h', b); } if (by === 'ps') { return pk(a, 's', b); } if (by === 'Ts') { return Ts(a, b); } if (by === 'hs') { return hs(a, b); }
        if (by === 'px') { if (!(a >= PT * 0.99999 && a < PC)) { return { err: 'Wet steam exists from 0.6112 kPa up to the critical pressure of 220.64 bar.' }; } s = satP(Math.max(a, PT)); } else { if (!(a >= T0 && a < TC)) { return { err: 'Wet steam exists from 0 °C up to the critical temperature of 373.946 °C.' }; } s = satT(a); }
        return wet(s, b);
    }

    /* ── Transport properties of one phase ── */
    var H0 = [1.67752, 2.20462, 0.6366564, -0.241605], H1 = [[0, 0, 0.520094], [1, 0, 0.0850895], [2, 0, -1.08374], [3, 0, -0.289555], [0, 1, 0.222531], [1, 1, 0.999115], [2, 1, 1.88797], [3, 1, 1.26613], [5, 1, 0.120573], [0, 2, -0.281378], [1, 2, -0.906851], [2, 2, -0.772479], [3, 2, -0.489837], [4, 2, -0.25704], [0, 3, 0.161913], [1, 3, 0.257399], [0, 4, -0.0325372], [3, 4, 0.0698452], [4, 5, 0.00872102], [3, 6, -0.00435673], [5, 6, -0.000593264]];
    function visc(rho, T) { var t = T / TC, d = rho / RC, s = 0, m = 0; H0.forEach(function (h, i) { s += h / Math.pow(t, i); }); H1.forEach(function (q) { m += pw(1 / t - 1, q[0]) * q[2] * pw(d - 1, q[1]); }); return 1e-4 * Math.sqrt(t) / s * Math.exp(d * m); }
    var L0 = [2.443221e-3, 1.323095e-2, 6.770357e-3, -3.454586e-3, 4.096266e-4], L1 = [[1.60397357, -0.646013523, 0.111443906, 0.102997357, -0.0504123634, 0.00609859258], [2.33771842, -2.78843778, 1.53616167, -0.463045512, 0.0832827019, -0.00719201245], [2.19650529, -4.54580785, 3.55777244, -1.40944978, 0.275418278, -0.0205938816], [-1.21051378, 1.60812989, -0.621178141, 0.0716373224, 0, 0], [-2.720337, 4.57586331, -3.18369245, 1.1168348, -0.19268305, 0.012913842]];
    var LR = [[0.310559006, [6.53786807199516, -5.61149954923348, 3.39624167361325, -2.27492629730878, 10.2631854662709, 1.97815050331519]], [0.776397516, [6.52717759281799, -6.30816983387575, 8.08379285492595, -9.82240510197603, 12.1358413791395, -5.54349664571295]], [1.242236025, [5.35500529896124, -3.96415689925446, 8.91990208918795, -12.033872950579, 9.19494865194302, -2.16866274479712]], [1.863354037, [1.55225959906681, 0.464621290821181, 8.93237374861479, -11.0321960061126, 6.1678099993336, -0.965458722086812]], [1e9, [1.11999926419994, 0.595748562571649, 9.8895256507892, -10.3255051147040, 4.66861294457414, -0.503243546373828]]];
    /* the state r carries cp, cv and the compressibility for the part that rises near the critical point */
    function cond(r, mu) {
        var rho = 1 / r.v, t = r.T / TC, d = rho / RC, s = 0, m = 0, zr = 0, A = LR.filter(function (q) { return d <= q[0]; })[0][1], dx, y, Z = 0;
        L0.forEach(function (n, i) { s += n / Math.pow(t, i); }); L1.forEach(function (q, i) { q.forEach(function (n, j) { m += pw(1 / t - 1, i) * n * pw(d - 1, j); }); }); A.forEach(function (a, i) { zr += a * pw(d, i); });
        dx = Math.max(0, d * (rho * r.kt * PC / RC - 1.5 / t / zr)); y = 0.13 * Math.pow(dx / 0.06, 0.63 / 1.239) / 0.4;
        if (y > 1.2e-7) { Z = 2 / Math.PI / y * ((1 - r.cv / r.cp) * Math.atan(y) + r.cv / r.cp * y - (1 - Math.exp(-1 / (1 / y + y * y / 3 / d / d)))); }
        return 1e-3 * (Math.sqrt(t) / s * Math.exp(d * m) + 177.8514 * d * r.cp / 0.46151805 * t / (mu * 1e6) * Z);
    }
    function tension(T) { var a = 1 - T / TC; return a > 0 ? 0.2358 * Math.pow(a, 1.256) * (1 - 0.625 * a) : 0; }
    /* adds viscosity (Pa·s), conductivity (W/(m·K)) and Prandtl number */
    function full(r) { if (r.mu === undefined) { r.mu = visc(1 / r.v, r.T); if (r.T <= 1173.15 && r.cp > 0) { r.k = cond(r, r.mu); r.Pr = r.mu * r.cp * 1000 / r.k; } else { r.k = r.Pr = null; } } return r; }

    /* ── Lines for the diagrams, as states [{ p, T, h, s, v }] ── */
    function thin(r) { return { p: r.p, T: r.T, h: r.h, s: r.s, v: r.v }; }
    function dome() { var f = [], g = [], i, T, s; for (i = 0; i <= 70; i++) { T = T0 + 0.01 + (TC - T0 - 0.02) * (1 - Math.pow(1 - i / 70, 1.8)); s = satT(T); f.push(thin(s.f)); g.push(thin(s.g)); } return { f: f, g: g }; }
    function isobar(p, T1) { var a = [], i, n = 26, s, T; T1 = Math.min(T1 || 1073.15, tmax(p)); if (p >= PT && p < PC) { s = satP(p); for (i = 0; i <= 14; i++) { a.push(thin(at(p, T0 + (s.T - T0) * i / 14, 1))); } a.push(thin(s.g)); for (i = 1; i <= n; i++) { T = s.T + (T1 - s.T) * Math.pow(i / n, 1.7); a.push(thin(at(p, T, T > TC ? 0 : -1))); } } else { for (i = 0; i <= 60; i++) { a.push(thin(at(p, T0 + (T1 - T0) * i / 60))); } } return a; }
    function isotherm(T, p1, p0) { var a = [], i, s, n = 26; p1 = p1 || 100; p0 = p0 || 0.001; if (T < TC) { s = satT(T); for (i = 0; i <= 10; i++) { a.push(thin(at(p1 * Math.pow(s.p / p1, i / 10), T, 1))); } if (s.p > p0) { for (i = 0; i <= n; i++) { a.push(thin(at(s.p * Math.pow(p0 / s.p, i / n), T, -1))); } } else { a.push(thin(s.g)); } } else { for (i = 0; i <= 60; i++) { a.push(thin(at(p1 * Math.pow(p0 / p1, i / 60), T))); } } return a; }
    function quality(x) { var a = [], i, T; for (i = 0; i <= 50; i++) { T = T0 + 0.01 + (TC - T0 - 0.02) * (1 - Math.pow(1 - i / 50, 1.8)); a.push(thin(wet(satT(T), x))); } return a; }
    window.STEAM = { TC: TC, PC: PC, PT: PT, at: at, solve: solve, satT: satT, satP: satP, psat: psat, tsat: tsat, limits: limits, visc: visc, cond: cond, tension: tension, full: full, root: root, dome: dome, isobar: isobar, isotherm: isotherm, quality: quality };
})();
