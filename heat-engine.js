/* heat-engine.js – heat and thermodynamics, in SI: J, kg, K or °C, Pa, m³, W.
   Part 1, energy: heating and cooling, melting and boiling, and burning fuel. Data: heat-data.js. */
(function () {
    'use strict';
    var D = window.HEAT_DATA, H = window.HEAT = window.HEAT || {};
    H.D = D;
    /* sensible heat Q = m c ΔT, solved for whichever of Q, m and ΔT is asked for. A mass needs a heat and a change of temperature of
       the same sign, neither nothing: why says 'any' when both are nothing (every mass fits) and 'none' when no mass does */
    H.sensible = function (o) {
        var r = { m: o.m, dT: o.dT, Q: o.Q, c: o.c, why: '' };
        if (o.solve === 'm') {
            r.why = o.Q === 0 && o.dT === 0 ? 'any' : o.Q * o.dT > 0 ? '' : 'none';
            r.m = r.why ? NaN : o.Q / (o.c * o.dT);
        }
        else if (o.solve === 'dT') { r.dT = o.Q / (o.c * o.m); }
        else { r.Q = o.m * o.c * o.dT; }
        r.t = o.P > 0 && !r.why ? Math.abs(r.Q) / o.P : NaN;
        return r;
    };
    /* latent heat of melting and boiling (J/kg) for a mass. One that is not known (null) leaves its own heat and the total unknown */
    H.latent = function (m, Lm, Lb) { function k(L) { return typeof L === 'number' && isFinite(L) ? L : NaN; } return { melt: m * k(Lm), boil: m * k(Lb), both: m * (k(Lm) + k(Lb)) }; };
    /* heat set free by burning a mass of fuel of heating value hv (J/kg) at an efficiency (share), and the fuel for a heat */
    H.fuel = function (m, hv, eta) { return { Q: m * hv * eta, mFor: function (Q) { return Q / (hv * eta); } }; };
})();
/* Part 2, ideal gas: molar mass from a chemical formula, mixtures, states and changes of state. */
(function () {
    'use strict';
    var H = window.HEAT = window.HEAT || {}, D = window.HEAT_DATA;
    var R0 = H.R0 = 8314.46261815324;                 /* J/(kmol·K) */
    var EL = {};
    if (D && D.els) { D.els.forEach(function (e) { EL[e.sym] = e.A; }); }
    /* "C2H5OH", "Ca(OH)2", "CuSO4·5H2O" into its atoms: { M (kg/kmol), n (atoms in one molecule), el: { symbol: count } } or { err }.
       Every page that reads a formula reads it here */
    H.formula = function (s) {
        s = String(s || '').replace(/\s+/g, '');
        if (!s) { return { err: 'Enter a formula.' }; }
        var parts = s.split(/[·*.]/), o = { M: 0, n: 0, el: {} }, i;
        for (i = 0; i < parts.length; i++) {
            var m = parts[i].match(/^(\d*)(.*)$/), mult = count(m[1]), r;
            if (!m[2]) { return { err: 'There is a dot without an adjacent element in “' + s + '”.' }; }
            if (!mult) { return { err: BADN }; }
            r = group(m[2], s); if (r.err) { return r; }
            Object.keys(r).forEach(function (k) { o.el[k] = (o.el[k] || 0) + mult * r[k]; });
        }
        Object.keys(o.el).forEach(function (k) { o.M += o.el[k] * EL[k]; o.n += o.el[k]; });
        if (!(o.M > 0)) { return { err: '“' + s + '” has no atoms in it.' }; }
        return o;
    };
    /* a count: 1 when none is written, else a whole number from 1 to a million, or 0 for one that cannot be */
    var BADN = 'A count in the formula must be a whole number from 1 to a million.';
    function count(t) { if (!t) { return 1; } var n = +t; return n >= 1 && n <= 1e6 ? n : 0; }
    function group(s, all) {
        var stack = [{ el: {}, open: '' }], k = 0, m, c, n;
        while (k < s.length) {
            c = s[k];
            if (c === '(' || c === '[') { stack.push({ el: {}, open: c }); k++; continue; }
            if (c === ')' || c === ']') {
                /* a ) must close a ( and a ] a [; a group needs an element and any count after it must be 1 or more */
                if (stack.length < 2 || stack[stack.length - 1].open !== (c === ')' ? '(' : '[')) { return { err: 'A bracket in “' + all + '” does not match.' }; }
                m = s.slice(k + 1).match(/^\d*/); n = count(m[0]);
                var g = stack.pop().el, top = stack[stack.length - 1].el, ks = Object.keys(g);
                if (!ks.length) { return { err: 'A bracket in “' + all + '” is empty.' }; }
                if (!n) { return { err: BADN }; }
                ks.forEach(function (q) { top[q] = (top[q] || 0) + g[q] * n; }); k += 1 + m[0].length; continue;
            }
            m = s.slice(k).match(/^([A-Z][a-z]?)(\d*)/);
            if (!m) { return { err: 'The formula has “' + s.slice(k, k + 3) + '” where an element should be. Elements start with a capital, as in Cl or Na.' }; }
            if (!(m[1] in EL)) { return { err: 'There is no element “' + m[1] + '”. Check the capitals: a second letter is small, as in Cl.' }; }
            n = count(m[2]); if (!n) { return { err: BADN }; }
            var e = stack[stack.length - 1].el; e[m[1]] = (e[m[1]] || 0) + n; k += m[0].length;
        }
        if (stack.length !== 1) { return { err: 'A bracket in “' + all + '” does not match.' }; }
        return stack[0].el;
    }
    /* ratio of specific heats estimated from the atoms in a molecule: one 5/3, two 7/5, more 4/3 */
    H.kappaFromAtoms = function (n) { return n <= 1 ? 5 / 3 : n === 2 ? 7 / 5 : 4 / 3; };
    /* a gas from its molar mass and ratio of specific heats */
    H.gas = function (M, kappa) { var R = R0 / M; return { M: M, R: R, kappa: kappa, cp: kappa * R / (kappa - 1), cv: R / (kappa - 1) }; };
    /* a mixture of gases [{M, kappa, x}], x the mass fractions (frac 'mass') or mole fractions ('mole'); any total */
    H.mixture = function (parts, frac) {
        /* the shares against the largest of them, so that very large ones cannot overflow in the sum */
        var big = parts.reduce(function (a, p) { return Math.max(a, p.x); }, 0); if (!(big > 0) || !isFinite(big)) { return null; }
        var w = parts.map(function (p) { return frac === 'mole' ? p.x / big * p.M : p.x / big; }), sw = w.reduce(function (a, b) { return a + b; }, 0);
        if (!(sw > 0)) { return null; }
        var inv = 0, cp = 0, cv = 0;
        parts.forEach(function (p, i) { var g = H.gas(p.M, p.kappa), wi = w[i] / sw; inv += wi / p.M; cp += wi * g.cp; cv += wi * g.cv; });
        var M = 1 / inv;
        return { M: M, R: R0 / M, cp: cp, cv: cv, kappa: cp / cv, w: w.map(function (x) { return x / sw; }) };
    };
    /* the state from p (Pa), T (K) and one of V (m³), m (kg) */
    H.state = function (g, p, T, V, m) {
        if (V > 0) { m = p * V / (g.R * T); } else { V = m * g.R * T / p; }
        return { p: p, T: T, V: V, m: m, rho: m / V, N: m / g.M };
    };
    /* one change of state. type: 'p' constant pressure, 'T' constant temperature, 'v' constant volume, 's' isentropic, 'n' polytropic;
       the end given as end.k ('p', 'V' or 'T') with its value end.v */
    H.change = function (g, s1, type, nPoly, end) {
        var n = type === 'p' ? 0 : type === 'T' ? 1 : type === 'v' ? Infinity : type === 's' ? g.kappa : nPoly;
        var p1 = s1.p, V1 = s1.V, T1 = s1.T, p2, V2, T2, k = end.k, x = end.v;
        if (!(x > 0)) { return { err: 'The end value must be above zero.' }; }
        if (n === 0) { if (k === 'p') { return { err: 'At constant pressure enter the end volume or temperature.' }; } p2 = p1; if (k === 'V') { V2 = x; T2 = T1 * V2 / V1; } else { T2 = x; V2 = V1 * T2 / T1; } }
        else if (n === Infinity) { if (k === 'V') { return { err: 'At constant volume enter the end pressure or temperature.' }; } V2 = V1; if (k === 'p') { p2 = x; T2 = T1 * p2 / p1; } else { T2 = x; p2 = p1 * T2 / T1; } }
        else if (Math.abs(n - 1) < 1e-9) { if (k === 'T') { return { err: 'At constant temperature enter the end pressure or volume.' }; } T2 = T1; if (k === 'p') { p2 = x; V2 = V1 * p1 / p2; } else { V2 = x; p2 = p1 * V1 / V2; } }
        else {
            if (k === 'p') { p2 = x; V2 = V1 * Math.pow(p1 / p2, 1 / n); }
            else if (k === 'V') { V2 = x; p2 = p1 * Math.pow(V1 / V2, n); }
            else { T2 = x; p2 = p1 * Math.pow(T2 / T1, n / (n - 1)); V2 = V1 * Math.pow(p1 / p2, 1 / n); }
            T2 = T1 * (p2 * V2) / (p1 * V1);
        }
        var m = s1.m, s2 = { p: p2, V: V2, T: T2, m: m, rho: m / V2, N: s1.N }, o = { s2: s2, n: n };
        o.W = n === Infinity ? 0 : n === 0 ? p1 * (V2 - V1) : Math.abs(n - 1) < 1e-9 ? p1 * V1 * Math.log(V2 / V1) : (p2 * V2 - p1 * V1) / (1 - n);
        o.Wt = n === Infinity ? -V1 * (p2 - p1) : n === 0 ? 0 : Math.abs(n - 1) < 1e-9 ? o.W : n * o.W;
        o.dU = m * g.cv * (T2 - T1); o.dH = m * g.cp * (T2 - T1); o.Q = o.dU + o.W;
        o.dS = m * (g.cv * Math.log(T2 / T1) + g.R * Math.log(V2 / V1));
        o.cn = n === Infinity ? g.cv : Math.abs(n - 1) < 1e-9 ? Infinity : g.cv * (n - g.kappa) / (n - 1);
        /* points along the path for the p–V and T–s diagrams; s per kg from state 1 */
        o.path = function (steps, s0) {
            var pts = [], j;
            for (j = 0; j <= steps; j++) {
                var f = j / steps, p, V, T;
                if (n === Infinity) { V = V1; p = p1 + (p2 - p1) * f; }
                else if (n === 0) { p = p1; V = V1 + (V2 - V1) * f; }
                else { V = V1 * Math.pow(V2 / V1, f); p = p1 * Math.pow(V1 / V, n); }
                T = T1 * p * V / (p1 * V1);
                pts.push({ p: p, V: V, T: T, s: s0 + g.cv * Math.log(T / T1) + g.R * Math.log(V / V1) });
            }
            return pts;
        };
        return o;
    };
})();
/* Part 3, heat transfer: convection coefficients from the usual correlations, radiation, and the composite wall.
   Correlations as given by Çengel and Ghajar (Heat and Mass Transfer) and Incropera and DeWitt. */
(function () {
    'use strict';
    var H = window.HEAT = window.HEAT || {}, PI = Math.PI, SIG = H.SIGMA = 5.670374419e-8, G = 9.80665;
    function film(f, t1, t2, p) { return H.fluid(f, (t1 + t2) / 2, p); }
    /* the configurations: kind 'in' inside a passage, 'out' forced flow outside, 'free' free convection */
    H.CONV = [
        ['pipe', 'in', 'Inside a round pipe'], ['rect', 'in', 'Inside a rectangular duct'], ['annulus', 'in', 'Inside an annulus, on its inside or outside wall'], ['duct', 'in', 'Inside any duct, by its flow area and wetted perimeter'],
        ['cyl', 'out', 'Across a round tube or cylinder'], ['square', 'out', 'Across a square bar, face on'], ['hexagon', 'out', 'Across a hexagonal bar, face on'], ['sphere', 'out', 'Past a sphere'],
        ['plate', 'out', 'Along a flat plate'], ['bank', 'out', 'Across a bank of tubes'],
        ['vplate', 'free', 'Free convection, upright plate'], ['vcyl', 'free', 'Free convection, upright cylinder'], ['tilt', 'free', 'Free convection, sloping plate'],
        ['hup', 'free', 'Free convection, flat plate, hot side up or cold side down'], ['hdown', 'free', 'Free convection, flat plate, hot side down or cold side up'],
        ['hcyl', 'free', 'Free convection, horizontal cylinder'], ['fsphere', 'free', 'Free convection, sphere']
    ];
    /* laminar Nusselt number in a rectangular duct at a steady wall temperature, r the short side over the long side (Shah and London) */
    function rectLam(r) { return 7.541 * (1 + r * (-2.610 + r * (4.970 + r * (-5.119 + r * (2.702 - 0.548 * r))))); }
    function lin(tab, x) { var i; if (x <= tab[0][0]) { return tab[0][1]; } for (i = 1; i < tab.length; i++) { if (x <= tab[i][0]) { var a = tab[i - 1], b = tab[i]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); } } return tab[tab.length - 1][1]; }
    /* laminar annulus, steady wall temperature: Nu on the inner and on the outer wall by Di/Do (Kays and Perkins) */
    var ANN = [[0, Infinity, 3.66], [0.05, 17.46, 4.06], [0.1, 11.56, 4.11], [0.25, 7.37, 4.23], [0.5, 5.74, 4.43], [1, 4.86, 4.86]];
    function annLam(r, inner) { var i; r = Math.max(0.05, r); for (i = 1; i < ANN.length; i++) { if (r <= ANN[i][0]) { var a = ANN[i - 1], b = ANN[i], f = (r - a[0]) / (b[0] - a[0]), ya = inner ? (a[1] === Infinity ? b[1] * 2 : a[1]) : a[2], yb = inner ? b[1] : b[2]; return ya + (yb - ya) * f; } } return 4.86; }
    /* bars in cross flow, face on, D across the flats. Square: Igarashi, 0.14 Re^0.66 in air (Pr 0.71). Hexagon: Hilpert's constants
       (Jakob: 0.160 and 0.0385), which are on the diameter of a circle of the same perimeter, turned to the size across the flats */
    var HIL = { square: [[5.6e3, 5.6e4, 0.157, 0.66]], hexagon: [[4.5e3, 1.77e4, 0.154, 0.638], [1.77e4, 9.1e4, 0.0377, 0.782]] };
    /* Zukauskas tube banks: [Re from, to, C, m] for in-line and staggered, and the row correction for fewer than 16 rows */
    var ZUK = { A: [[0, 100, 0.9, 0.4], [100, 1000, 0.52, 0.5], [1000, 2e5, 0.27, 0.63], [2e5, 2e6, 0.033, 0.8]], B: [[0, 500, 1.04, 0.4], [500, 1000, 0.71, 0.5], [1000, 2e5, 0.35, 0.6], [2e5, 2e6, 0.031, 0.8]] };
    var ROWS = { A: [[1, 0.70], [2, 0.80], [3, 0.86], [4, 0.90], [5, 0.93], [7, 0.96], [10, 0.98], [13, 0.99], [16, 1]], B: [[1, 0.64], [2, 0.76], [3, 0.84], [4, 0.89], [5, 0.93], [7, 0.96], [10, 0.98], [13, 0.99], [16, 1]] };
    /* convection coefficient for one side. c: {conf, f (fluid), T (fluid), Ts (wall), p, v, D, L, a, b, d1, d2, inner, Ac, P, theta (from upright), ST, SL, NL, arr} */
    H.convection = function (c) {
        var cf = c.conf, o = { conf: cf };
        if (cf === 'vacuum') { o.h = 0; return o; }
        if (cf === 'contact') { o.h = Infinity; return o; }
        if (cf === 'own') { o.h = c.h; return o; }
        var kind = (H.CONV.filter(function (x) { return x[0] === cf; })[0] || [])[1];
        if (!kind) { return { err: 'Unknown flow.' }; }
        /* a passage that is closed carries no flow, so it has no film: that is not a perfect contact */
        if (cf === 'annulus' && !(c.inner ? c.d2 > c.d1 * (1 + 1e-9) : c.d1 > c.d2 * (1 + 1e-9))) { return { err: 'the annular gap is closed. On this side the other diameter must be ' + (c.inner ? 'larger' : 'smaller') + ' than that of the wall.' }; }
        if (cf === 'bank' && !(c.ST > c.D * (1 + 1e-9))) { return { err: 'the tubes across the flow touch or overlap. The pitch ST must be more than the tube diameter.' }; }
        if (cf === 'bank' && c.arr !== 'B' && !(c.SL > c.D * (1 + 1e-9))) { return { err: 'the tubes along the flow touch or overlap. The pitch SL must be more than the tube diameter.' }; }
        if (cf === 'bank' && c.arr === 'B' && !(Math.sqrt(c.SL * c.SL + c.ST * c.ST / 4) > c.D * (1 + 1e-9) && 2 * c.SL > c.D * (1 + 1e-9))) { return { err: 'the staggered tubes touch or overlap. Raise the pitch SL or ST.' }; }
        if (cf === 'duct' && !(c.P * c.P >= 4 * PI * c.Ac * (1 - 1e-9))) { return { err: 'the wetted perimeter is too short to enclose the flow area. A circle has the shortest perimeter, 2 √(π A).' }; }
        var bulk = kind === 'in' || cf === 'bank', pr = bulk ? H.fluid(c.f, c.T, c.p) : film(c.f, c.T, c.Ts, c.p), ps = H.fluid(c.f, c.Ts, c.p);
        if (!pr || !(pr.rho > 0) || !(pr.k > 0) || !(pr.nu > 0)) { return { err: 'no properties for this fluid at this temperature.' }; }
        o.props = pr; o.Pr = pr.Pr; o.Tdef = bulk ? c.T : (c.T + c.Ts) / 2;
        var Nu, Lc, Re = NaN, Ra = NaN, visc = pr.type === 'L' && ps && ps.mu > 0 ? pr.mu / ps.mu : 1;
        if (kind === 'in') {
            var Dh, NuL;
            if (cf === 'pipe') { Dh = c.D; NuL = null; }
            else if (cf === 'rect') { Dh = 2 * c.a * c.b / (c.a + c.b); NuL = rectLam(Math.min(c.a, c.b) / Math.max(c.a, c.b)); }
            else if (cf === 'annulus') { Dh = Math.abs(c.d2 - c.d1); NuL = annLam(Math.min(c.d1, c.d2) / Math.max(c.d1, c.d2), c.inner); }
            else { Dh = 4 * c.Ac / c.P; NuL = 3.66; }
            Lc = Dh; Re = c.v * Dh / pr.nu;
            var Gz = (Dh / c.L) * Re * pr.Pr;
            if (Re < 2300) {
                Nu = NuL === null ? 3.66 + 0.065 * Gz / (1 + 0.04 * Math.pow(Gz, 2 / 3)) : NuL;           /* Edwards, Denny and Mills, developing flow in a round pipe */
                Nu *= Math.pow(visc, 0.14);
                o.regime = 'Laminar';
            } else {
                var f = Math.pow(0.790 * Math.log(Re) - 1.64, -2);
                Nu = (f / 8) * (Re - 1000) * pr.Pr / (1 + 12.7 * Math.sqrt(f / 8) * (Math.pow(pr.Pr, 2 / 3) - 1));   /* Gnielinski */
                Nu *= 1 + Math.pow(Dh / c.L, 2 / 3);                                                          /* entry length */
                Nu *= Math.pow(visc, 0.11);
                o.regime = Re < 10000 ? 'Transitional' : 'Turbulent';
            }
        } else if (kind === 'out') {
            if (cf === 'plate') {
                Lc = c.L; Re = c.v * Lc / pr.nu;
                Nu = Re < 5e5 ? 0.664 * Math.sqrt(Re) * Math.pow(pr.Pr, 1 / 3) : (0.037 * Math.pow(Re, 0.8) - 871) * Math.pow(pr.Pr, 1 / 3);
                o.regime = Re < 5e5 ? 'Laminar boundary layer' : 'Mixed laminar and turbulent';
            } else if (cf === 'bank') {
                var D = c.D, ST = c.ST, SL = c.SL, arr = c.arr === 'B' ? 'B' : 'A', Vmax;
                if (arr === 'A') { Vmax = c.v * ST / (ST - D); }
                else { var SD = Math.sqrt(SL * SL + ST * ST / 4); Vmax = SD < (ST + D) / 2 ? c.v * ST / (2 * (SD - D)) : c.v * ST / (ST - D); }
                Lc = D; Re = Vmax * D / pr.nu; o.Vmax = Vmax;
                var t = ZUK[arr].filter(function (r) { return Re >= r[0] && Re < r[1]; })[0] || ZUK[arr][ZUK[arr].length - 1];
                var Prs = ps ? ps.Pr : pr.Pr, Cc = t[2] * (arr === 'B' && Re >= 1000 && Re < 2e5 ? Math.pow(Math.min(2, ST / SL), 0.2) : arr === 'B' && Re >= 2e5 ? Math.pow(ST / SL, 0.2) : 1);
                Nu = Cc * Math.pow(Re, t[3]) * Math.pow(pr.Pr, arr === 'A' && Re >= 2e5 ? 0.4 : 0.36) * Math.pow(pr.Pr / Prs, 0.25);
                var NL = Math.max(1, Math.round(c.NL || 1)); Nu *= lin(ROWS[arr], Math.min(16, NL));
                o.regime = (arr === 'A' ? 'In-line' : 'Staggered') + ' bank, ' + NL + ' row' + (NL > 1 ? 's' : '');
            } else {
                Lc = c.D; Re = c.v * Lc / pr.nu;
                if (cf === 'cyl') { Nu = 0.3 + 0.62 * Math.sqrt(Re) * Math.pow(pr.Pr, 1 / 3) / Math.pow(1 + Math.pow(0.4 / pr.Pr, 2 / 3), 0.25) * Math.pow(1 + Math.pow(Re / 282000, 5 / 8), 4 / 5); }   /* Churchill and Bernstein */
                else if (cf === 'sphere') {                                                                                  /* Whitaker, free-stream properties */
                    var p0 = H.fluid(c.f, c.T, c.p), mus = ps ? ps.mu : p0.mu; Re = c.v * Lc / p0.nu; o.props = p0; o.Pr = p0.Pr; o.Tdef = c.T; pr = p0;
                    Nu = 2 + (0.4 * Math.sqrt(Re) + 0.06 * Math.pow(Re, 2 / 3)) * Math.pow(p0.Pr, 0.4) * Math.pow(p0.mu / mus, 0.25);
                } else { var hr = HIL[cf].filter(function (r) { return Re < r[1]; })[0] || HIL[cf][HIL[cf].length - 1]; Nu = hr[2] * Math.pow(Re, hr[3]) * Math.pow(pr.Pr, 1 / 3); }
                o.regime = 'Cross flow' + (HIL[cf] && (Re < HIL[cf][0][0] || Re > HIL[cf][HIL[cf].length - 1][1]) ? ', outside the Reynolds numbers tested' : '');
            }
        } else {
            var th = cf === 'tilt' ? (c.theta || 0) * PI / 180 : 0, dT = Math.abs(c.Ts - c.T), beta = Math.abs(pr.beta);          /* water contracts on heating below 4 °C */
            Lc = cf === 'hcyl' || cf === 'fsphere' ? c.D : c.L;
            var Gr = G * (cf === 'tilt' ? Math.cos(th) : 1) * beta * dT * Math.pow(Lc, 3) / (pr.nu * pr.nu); Ra = Gr * pr.Pr; o.Gr = Gr;
            if (cf === 'vplate' || cf === 'vcyl' || cf === 'tilt') { Nu = Math.pow(0.825 + 0.387 * Math.pow(Ra, 1 / 6) / Math.pow(1 + Math.pow(0.492 / pr.Pr, 9 / 16), 8 / 27), 2); }   /* Churchill and Chu */
            else if (cf === 'hup') { Nu = Ra < 1e7 ? 0.54 * Math.pow(Ra, 0.25) : 0.15 * Math.pow(Ra, 1 / 3); }
            else if (cf === 'hdown') { Nu = 0.27 * Math.pow(Ra, 0.25); }
            else if (cf === 'hcyl') { Nu = Math.pow(0.6 + 0.387 * Math.pow(Ra, 1 / 6) / Math.pow(1 + Math.pow(0.559 / pr.Pr, 9 / 16), 8 / 27), 2); }
            else { Nu = 2 + 0.589 * Math.pow(Ra, 0.25) / Math.pow(1 + Math.pow(0.469 / pr.Pr, 9 / 16), 4 / 9); }
            if (cf === 'vcyl' && c.D > 0) { o.thin = c.D < 35 * c.L / Math.pow(Gr, 0.25); }   /* a thin cylinder runs above the plate value */
            o.regime = Ra < 1e9 ? 'Laminar' : 'Turbulent';
        }
        o.Re = Re; o.Ra = Ra; o.Nu = Nu; o.Lc = Lc; o.h = Nu * pr.k / Lc;
        return o;
    };
    /* radiation coefficient between a surface at Ts and surroundings at Tsur (°C), emissivity e */
    H.hrad = function (e, Ts, Tsur) { var a = Ts + 273.15, b = Tsur + 273.15; return e * SIG * (a * a + b * b) * (a + b); };

    /* The composite wall. W: { shape 'plane' | 'cyl' | 'sph', D1 (inner diameter, m), layers [{b, k}], T1, T2, side1 {...conv, rad: {e, Tsur}}, side2 } .
       Works per square metre of a plane wall, per metre of a cylinder, or for the whole sphere; iterates the surface temperatures. */
    H.wall = function (W) {
        /* a layer without thickness drops out. The others keep their place in the list entered (at), so that names stay with their layer */
        var L = W.layers.map(function (l, n) { return { b: l.b, k: l.k, at: n }; }).filter(function (l) { return l.b > 0; }), sh = W.shape, i, r = W.D1 / 2, rs = [r];
        if (!L.length) { return { err: 'Enter at least one layer with a thickness.' }; }
        if (L.some(function (l) { return !(l.k > 0); })) { return { err: 'Every layer needs a conductivity above zero.' }; }
        L.forEach(function (l) { r += l.b; rs.push(r); });
        function area(rad) { return sh === 'cyl' ? 2 * PI * rad : sh === 'sph' ? 4 * PI * rad * rad : 1; }
        var Rl = L.map(function (l, j) {
            var a = rs[j], b = rs[j + 1];
            return sh === 'cyl' ? Math.log(b / a) / (2 * PI * l.k) : sh === 'sph' ? (1 / a - 1 / b) / (4 * PI * l.k) : l.b / l.k;
        });
        var Rw = Rl.reduce(function (s, x) { return s + x; }, 0), A1 = area(rs[0]), A2 = area(rs[rs.length - 1]);
        var Ts1 = W.T1 - (W.T1 - W.T2) * 0.2, Ts2 = W.T2 + (W.T1 - W.T2) * 0.2, s1, s2, h1, h2, Q = 0, it, R1, R2;
        function side(sd, T, Ts, A) {
            var cv = H.convection(Object.assign({}, sd.conv, { T: T, Ts: Ts })), hr = sd.rad && sd.rad.e > 0 ? H.hrad(sd.rad.e, Ts, sd.rad.Tsur === null || sd.rad.Tsur === undefined ? T : sd.rad.Tsur) : 0;
            var Tr = sd.rad && sd.rad.Tsur !== null && sd.rad.Tsur !== undefined ? sd.rad.Tsur : T;
            /* convection to the medium at T and radiation to the surroundings at Tr act together: one coefficient hc + hr to the
               weighted temperature (hc T + hr Tr) ÷ (hc + hr) */
            var Te = cv.h === Infinity ? T : cv.h + hr > 0 ? (cv.h * T + hr * Tr) / (cv.h + hr) : T;
            return { cv: cv, hc: cv.h, hr: hr, A: A, Te: Te };
        }
        for (it = 0; it < 200; it++) {
            s1 = side(W.side1, W.T1, Ts1, A1); s2 = side(W.side2, W.T2, Ts2, A2);
            if (s1.cv.err || s2.cv.err) { return { err: s1.cv.err ? 'Inside, ' + s1.cv.err : 'Outside, ' + s2.cv.err }; }
            /* radiation to its own surroundings is added as a parallel path to the medium; with surroundings at the medium temperature it simply adds to h */
            R1 = s1.hc === Infinity ? 0 : 1 / ((s1.hc + s1.hr) * A1); R2 = s2.hc === Infinity ? 0 : 1 / ((s2.hc + s2.hr) * A2);
            /* still air with no temperature difference has no flow of its own: no heat, but no vacuum either */
            if (!isFinite(R1) && W.side1.conv.conf !== 'vacuum') { R1 = 1e30; } if (!isFinite(R2) && W.side2.conv.conf !== 'vacuum') { R2 = 1e30; }
            if (!isFinite(R1) || !isFinite(R2)) { return { err: 'No heat can pass: one side is in a vacuum with no radiation.', vac: true }; }
            Q = (s1.Te - s2.Te) / (R1 + Rw + R2);
            var n1 = s1.Te - Q * R1, n2 = s2.Te + Q * R2;
            if (Math.abs(n1 - Ts1) < 1e-7 && Math.abs(n2 - Ts2) < 1e-7) { Ts1 = n1; Ts2 = n2; break; }
            Ts1 = Ts1 + 0.6 * (n1 - Ts1); Ts2 = Ts2 + 0.6 * (n2 - Ts2);
        }
        var temps = [Ts1], t = Ts1; Rl.forEach(function (x) { t -= Q * x; temps.push(t); });
        var o = { Q: Q, Rw: Rw, R1: R1, R2: R2, Rt: R1 + Rw + R2, A1: A1, A2: A2, rs: rs, Rl: Rl, temps: temps, Ts1: Ts1, Ts2: Ts2, s1: s1, s2: s2, it: it, layers: L };
        o.U1 = 1 / (o.Rt * A1); o.U2 = 1 / (o.Rt * A2); o.q1 = Q / A1; o.q2 = Q / A2;
        o.UA = 1 / o.Rt;                         /* W/K per m² (plane), per m (cylinder) or for the sphere */
        o.Rwall = Rw * A1;                       /* the wall's resistance referred to its inner area, m²·K/W */
        return o;
    };
})();
/* Part 4, ISO 12241: the temperature of a fluid along a pipe that loses heat to steady surroundings, and the time a still
   fluid in a pipe, vessel or tank takes to cool (or warm) from one temperature to another. */
(function () {
    'use strict';
    var H = window.HEAT = window.HEAT || {};
    /* temperature at distance x (m) along a pipe: inlet T1, surroundings T2, flow mdot (kg/s), cp, heat transfer per metre UL (W/(m·K)) */
    H.pipeAt = function (T1, T2, mdot, cp, UL, x) { return T2 + (T1 - T2) * Math.exp(-UL * x / (mdot * cp)); };
    /* length at which the fluid reaches T */
    H.pipeLength = function (T1, T2, mdot, cp, UL, T) { if (T === T1) { return 0; } var r = (T - T2) / (T1 - T2); return r > 0 && r <= 1 ? -mdot * cp / UL * Math.log(r) : NaN; };
    /* time for a mass m of specific heat cp, behind a wall of overall coefficient U over area A, to go from Ts to Te with surroundings at T2 */
    H.coolTime = function (Ts, Te, T2, m, cp, U, A) { if (Te === Ts) { return 0; } var r = (Ts - T2) / (Te - T2); return r >= 1 ? m * cp * Math.log(r) / (U * A) : NaN; };
    H.coolAt = function (Ts, T2, m, cp, U, A, t) { return T2 + (Ts - T2) * Math.exp(-U * A * t / (m * cp)); };
})();
/* Part 5, heat exchangers by the effectiveness–NTU method, with the LMTD and its correction factor. */
(function () {
    'use strict';
    var H = window.HEAT = window.HEAT || {};
    H.HX = [['A', 'Parallel flow (tube in tube)'], ['B', 'Counterflow (tube in tube)'], ['E', 'Shell and tube, one shell pass, 2, 4, 6 … tube passes'], ['F', 'Shell and tube, two shell passes, 4, 8, 12 … tube passes'],
        ['G', 'Cross flow, one fluid mixed'], ['H', 'Cross flow, both fluids unmixed'], ['X', 'Any other type, with its correction factor F']];
    /* effectiveness from NTU and Cr = Cmin/Cmax; mixed: 'max' if the stream with Cmax is the mixed one, 'min' otherwise (type G) */
    H.hxEps = function (type, N, Cr, mixed) {
        var e = Math.exp, s;
        if (Cr < 1e-9) { return 1 - e(-N); }
        switch (type) {
            case 'A': return (1 - e(-N * (1 + Cr))) / (1 + Cr);
            case 'B': case 'X': return Math.abs(Cr - 1) < 1e-9 ? N / (1 + N) : (1 - e(-N * (1 - Cr))) / (1 - Cr * e(-N * (1 - Cr)));
            case 'E': s = Math.sqrt(1 + Cr * Cr); return 2 / (1 + Cr + s * (1 + e(-N * s)) / (1 - e(-N * s)));
            case 'F': var e1 = H.hxEps('E', N / 2, Cr), q = (1 - e1 * Cr) / (1 - e1); return Math.abs(Cr - 1) < 1e-9 ? 2 * e1 / (1 + e1) : (q * q - 1) / (q * q - Cr);
            case 'G': return mixed === 'min' ? 1 - e(-(1 - e(-Cr * N)) / Cr) : (1 - e(-Cr * (1 - e(-N)))) / Cr;
            case 'H': return 1 - e(Math.pow(N, 0.22) / Cr * (e(-Cr * Math.pow(N, 0.78)) - 1));
        }
        return NaN;
    };
    /* the highest effectiveness a type can reach, with an exchanger of no end */
    H.hxEpsMax = function (type, Cr, mixed) {
        if (Cr < 1e-9) { return 1; }
        switch (type) {
            case 'A': return 1 / (1 + Cr);
            case 'B': case 'X': case 'H': return 1;
            case 'E': return 2 / (1 + Cr + Math.sqrt(1 + Cr * Cr));
            case 'G': return mixed === 'min' ? 1 - Math.exp(-1 / Cr) : (1 - Math.exp(-Cr)) / Cr;
        }
        return H.hxEps(type, 1e7, Cr, mixed);
    };
    /* NTU for an effectiveness: the exact inverses of the formulas, worked with log1p so they keep their digits close to the limit,
       and halving on the monotonic ε(NTU) for the type that has none (H). NaN when the effectiveness is at or past the limit */
    H.hxNTU = function (type, eps, Cr, mixed) {
        var L1 = Math.log1p, k;
        if (!(eps > 0)) { return 0; }
        if (!(eps < H.hxEpsMax(type, Cr, mixed))) { return NaN; }
        if (Cr < 1e-9) { return -L1(-eps); }
        var N = NaN;
        switch (type) {
            case 'A': N = -L1(-eps * (1 + Cr)) / (1 + Cr); break;
            case 'B': case 'X': N = Math.abs(Cr - 1) < 1e-9 ? eps / (1 - eps) : (L1(-eps * Cr) - L1(-eps)) / (1 - Cr); break;
            case 'E': var s = Math.sqrt(1 + Cr * Cr), Ee = (2 / eps - (1 + Cr)) / s; N = Math.log((Ee + 1) / (Ee - 1)) / s; break;
            case 'F': var F = Math.abs(Cr - 1) < 1e-9 ? null : Math.sqrt((eps * Cr - 1) / (eps - 1)), e1 = F === null ? eps / (2 - eps) : (F - 1) / (F - Cr);
                N = 2 * H.hxNTU('E', e1, Cr); break;
            case 'G': N = mixed === 'min' ? -L1(Cr * Math.log(1 - eps)) / Cr : -Math.log(1 + Math.log(1 - eps * Cr) / Cr); break;
        }
        if (isFinite(N) && N >= 0) { return N; }
        var lo = 0, hi = 1;
        while (H.hxEps(type, hi, Cr, mixed) < eps && hi < 1e6) { hi *= 2; }
        if (H.hxEps(type, hi, Cr, mixed) < eps) { return NaN; }
        for (k = 0; k < 200; k++) { var m = (lo + hi) / 2; if (H.hxEps(type, m, Cr, mixed) < eps) { lo = m; } else { hi = m; } if (hi - lo <= 1e-14 * hi) { break; } }
        return (lo + hi) / 2;
    };
    /* counterflow log mean temperature difference */
    H.lmtd = function (Th1, Th2, Tc1, Tc2) { var a = Th1 - Tc2, b = Th2 - Tc1; return Math.abs(a - b) < 1e-9 * Math.max(Math.abs(a), 1) ? a : (a - b) / Math.log(a / b); };
    H.lmtdPar = function (Th1, Th2, Tc1, Tc2) { var a = Th1 - Tc1, b = Th2 - Tc2; return Math.abs(a - b) < 1e-9 * Math.max(Math.abs(a), 1) ? a : (a - b) / Math.log(a / b); };
    /* rating: outlets from the inlets, capacity rates C1 C2 (W/K) and UA (W/K); stream 1 hot or cold, whichever is hotter */
    H.hxRate = function (type, T1, T2, C1, C2, UA, mixed, Fown) {
        var Cmin = Math.min(C1, C2), Cmax = Math.max(C1, C2), Cr = Cmin / Cmax, N = UA * (type === 'X' ? Fown : 1) / Cmin;
        var mx = type === 'G' ? (mixed === 1 ? (C1 >= C2 ? 'max' : 'min') : (C2 >= C1 ? 'max' : 'min')) : null;
        var eps = H.hxEps(type, N, Cr, mx), Q = eps * Cmin * (T1 - T2);   /* from stream 1 to stream 2 */
        return { eps: eps, NTU: UA / Cmin, NTUeff: N, Cr: Cr, Q: Q, T1o: T1 - Q / C1, T2o: T2 + Q / C2 };   /* NTU = UA ÷ Cmin; NTUeff with F for an own type */
    };
    /* sizing: UA needed for the duty Q (W, from stream 1 to 2) with the inlets given */
    H.hxSize = function (type, T1, T2, C1, C2, Q, mixed, Fown) {
        var Cmin = Math.min(C1, C2), Cmax = Math.max(C1, C2), Cr = Cmin / Cmax, eps = Q / (Cmin * (T1 - T2));
        var mx = type === 'G' ? (mixed === 1 ? (C1 >= C2 ? 'max' : 'min') : (C2 >= C1 ? 'max' : 'min')) : null;
        if (!(eps > 0 && eps < 1)) { return { err: 'These temperatures cannot be reached: the duty requires an effectiveness of ' + (Math.round(eps * 1000) / 10) + ' %.' }; }
        var N = type === 'X' ? H.hxNTU('B', eps, Cr) / Fown : H.hxNTU(type, eps, Cr, mx);
        var emax = H.hxEpsMax(type === 'X' ? 'B' : type, Cr, mx);
        if (!isFinite(N)) { return { err: 'This type of exchanger cannot reach these temperatures: the duty requires an effectiveness of ' + (Math.round(eps * 1e5) / 1e3) + ' %, and this type can only approach ' + (Math.round(emax * 1e5) / 1e3) + ' % at any size. A counterflow exchanger may be suitable.' }; }
        /* within a thousandth of the limit, a small change of the duty or the temperatures changes the size a great deal */
        var near = (emax - eps) / emax < 1e-3;
        return { eps: eps, NTU: N, NTUeff: type === 'X' ? N * Fown : N, Cr: Cr, UA: N * Cmin, T1o: T1 - Q / C1, T2o: T2 + Q / C2, epsMax: emax, sensitive: near };
    };
    /* ── Part 6: radiation between grey surfaces ──
       Surface 1 inside or facing surface 2, with up to two thin shields x and y between them. Each gap is the enclosure
       resistance 1/(εi Ai) + (1/εj − 1)/Aj (view factor 1, so 1/(Ai F) + (1 − εi)/(εi Ai) = 1/(εi Ai)); for radiation to the sky or space
       only 1/(ε1 A1). Q = σ (T1⁴ − T2⁴) ÷ ΣR, and a shield sits at T⁴ = T1⁴ − Q × (resistance before it) ÷ σ. °C, m², W. */
    var SIG = H.SIGMA;
    H.radiation = function (R) {
        var a1 = R.T1 + 273.15, a2 = R.T2 + 273.15, rs;
        if (R.task === 'A') { rs = [1 / (R.e1 * R.A1)]; }
        else if (R.task === 'B') { rs = [1 / (R.e1 * R.A1) + (1 / R.e2 - 1) / R.A2]; }
        else if (R.task === 'C') { rs = [1 / (R.e1 * R.A1) + (1 / R.e3 - 1) / R.Ax, 1 / (R.e4 * R.Ax) + (1 / R.e2 - 1) / R.A2]; }
        else { rs = [1 / (R.e1 * R.A1) + (1 / R.e3 - 1) / R.Ax, 1 / (R.e4 * R.Ax) + (1 / R.e5 - 1) / R.Ay, 1 / (R.e6 * R.Ay) + (1 / R.e2 - 1) / R.A2]; }
        var sum = rs.reduce(function (s, x) { return s + x; }, 0), b1 = Math.pow(a1, 4), b2 = Math.pow(a2, 4), Q = SIG * (b1 - b2) / sum, acc = 0, sh = [];
        for (var i = 0; i < rs.length - 1; i++) { acc += rs[i]; sh.push(Math.pow(Math.max(b1 - Q * acc / SIG, 0), 0.25) - 273.15); }
        var q1 = Q / R.A1, q2 = R.task === 'A' ? -q1 : -Q / R.A2;
        /* the coefficient Q ÷ (T1 − T2), with T1⁴ − T2⁴ = (T1 − T2)(T1 + T2)(T1² + T2²), so it goes to 4 σ T³ ÷ ΣR as they meet */
        var hr = SIG * (a1 + a2) * (a1 * a1 + a2 * a2) / sum;
        return { Q: Q, q1: q1, q2: q2, rs: rs, Rsum: sum, shields: sh, hr1: hr / R.A1, hr2: hr / (R.task === 'A' ? R.A1 : R.A2) };
    };
    /* the equivalent temperature of the sky for a body outdoors, from the air temperature (°C) */
    H.skyT = function (Ta, how) { return how === 'm6' ? Ta - 6 : how === 'm12' ? Ta - 12 : how === 'sw' ? 0.0552 * Math.pow(Math.max(Ta + 273.15, 0), 1.5) - 273.15 : how === 'space' ? -270 : Ta; };
    /* ── Part 7: solar radiation on a surface ──
       Declination 23.45° sin(360° (284 + n) ÷ 365); local solar time, hour angle 15° (h − 12); the sun's height and azimuth (from
       south, west positive) by spherical trigonometry; the irradiance outside the air 1367 (1 + 0.033 cos(360° n ÷ 365)) W/m²; the
       direct beam through the air Qbn = Qon e^(−Z ÷ ε), with Z the pollution coefficient and ε a function of the sun's height and the
       altitude; diffuse on the level 0.33 (Qon − Qbn) sin φ, on a tilted face (1 + cos β) ÷ 2 of it; reflected from the ground
       ρ (1 − cos β) ÷ 2 of the direct and diffuse on the level. Degrees, metres, W/m². */
    var RAD = Math.PI / 180;
    H.MONTHDAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    H.dayOfYear = function (m, d) { var n = d; for (var i = 0; i < m - 1; i++) { n += H.MONTHDAYS[i]; } return n; };
    H.declination = function (n) { return 23.45 * Math.sin(360 * (284 + n) / 365 * RAD); };
    H.sunDay = function (n, lat) {
        var dl = H.declination(n), x = -Math.tan(dl * RAD) * Math.tan(lat * RAD), t0 = x < -1 ? 180 : x > 1 ? 0 : Math.acos(x) / RAD;
        return { delta: dl, rise: 12 - t0 / 15, set: 12 + t0 / 15, length: 2 * t0 / 15, polar: x < -1 ? 'day' : x > 1 ? 'night' : '' };
    };
    H.sunAt = function (o, h) {
        var dl = H.declination(o.n), tau = 15 * (h - 12), la = o.lat * RAD, de = dl * RAD, ta = tau * RAD;
        var sphi = Math.sin(la) * Math.sin(de) + Math.cos(la) * Math.cos(de) * Math.cos(ta), phi = Math.asin(Math.max(-1, Math.min(1, sphi))) / RAD;
        var gs = Math.atan2(Math.sin(ta) * Math.cos(de), Math.cos(ta) * Math.cos(de) * Math.sin(la) - Math.sin(de) * Math.cos(la)) / RAD;
        if (gs <= -179.95) { gs = 180; }
        var Qon = 1367 * (1 + 0.033 * Math.cos(360 * o.n / 365 * RAD)), sp = Math.max(sphi, 0);
        var eps = 9.38076 * (sp + Math.sqrt(0.003 + sp * sp)) / (2.0015 * (1 - o.alt * 1e-4)) + 0.91018;
        var up = phi > 0, Qbn = up ? Qon * Math.exp(-o.Z / eps) : 0, b = o.tilt * RAD;
        var cth = Math.sin(phi * RAD) * Math.cos(b) + Math.cos(phi * RAD) * Math.sin(b) * Math.cos((gs - o.az) * RAD), th = Math.acos(Math.max(-1, Math.min(1, cth))) / RAD;
        var Qb = Qbn * sp, Qd = up ? 0.33 * (Qon - Qbn) * sp : 0, QbT = Qbn * Math.max(cth, 0), QdT = (1 + Math.cos(b)) / 2 * Qd, QrT = o.rho * (1 - Math.cos(b)) / 2 * (Qb + Qd);
        return { delta: dl, tau: tau, phi: phi, gs: gs, theta: th, Qon: Qon, eps: eps, Qbn: Qbn, Qb: Qb, Qd: Qd, QbT: QbT, QdT: QdT, QrT: QrT, QT: QbT + QdT + QrT, AM: up ? 1 / sp : NaN };
    };
    /* the energy on the surface over the day, Wh/m², by steps of 0.05 h */
    H.sunEnergy = function (o) { var e = 0, k, st = 0.05; for (k = 0; k < 480; k++) { e += H.sunAt(o, (k + 0.5) * st).QT * st; } return e; };
})();
