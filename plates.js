/* plates.js – the Circular and Annular Plate and Rectangular Plate pages: the calculation and drawings. */
/* ── Calculation ── flat plates after Roark's Formulas for Stress and Strain: solid and annular circular plates under a
   force on a circle, a uniform pressure, a pressure rising to the edge or a temperature difference between the faces, for
   every pairing of edge supports; rectangular plates by series and finite difference solutions of their own; and circular and rectangular
   plates with large deflection, where the plate also stretches as a membrane. Everything is in mm, N, MPa. */
(function () {
    'use strict';
    var PI = Math.PI, pow = Math.pow, log = Math.log, sqrt = Math.sqrt, abs = Math.abs, max = Math.max, min = Math.min;

    /* materials: density kg/m³, Young's modulus, tensile and yield strength MPa, Poisson's ratio, expansion 10⁻⁶/K */
    var MATS = [
        { name: 'Structural steel S235 (Fe 360)', rho: 7850, E: 210000, su: 360, sy: 235, nu: 0.3, g: 11.7 },
        { name: 'Structural steel S275 (Fe 430)', rho: 7850, E: 210000, su: 430, sy: 275, nu: 0.3, g: 11.7 },
        { name: 'Structural steel S355 (Fe 510)', rho: 7850, E: 210000, su: 510, sy: 355, nu: 0.3, g: 11.7 },
        { name: 'Structural steel, 36 ksi', rho: 7850, E: 200000, su: 400, sy: 248, nu: 0.3, g: 11.7 },
        { name: 'Structural steel, 50 ksi', rho: 7850, E: 200000, su: 450, sy: 345, nu: 0.3, g: 11.7 },
        { name: 'Cast steel', rho: 7800, E: 200000, su: 450, sy: 250, nu: 0.3, g: 11.7 },
        { name: 'Cast iron, ordinary', rho: 7200, E: 60000, su: 165, sy: 100, nu: 0.25, g: 8.5 },
        { name: 'Cast iron, good grade', rho: 7200, E: 120000, su: 210, sy: 125, nu: 0.25, g: 8.5 },
        { name: 'Aluminium alloy 1100-H14 (99 % Al)', rho: 2710, E: 69600, su: 125, sy: 115, nu: 0.33, g: 22.9 },
        { name: 'Aluminium alloy 2014-T6 (4.4 % Cu)', rho: 2800, E: 73100, su: 483, sy: 414, nu: 0.33, g: 22.9 },
        { name: 'Aluminium alloy 2024-T3', rho: 2800, E: 73100, su: 483, sy: 345, nu: 0.33, g: 22.9 },
        { name: 'Aluminium alloy 6061-T6 (1 % Mg)', rho: 2710, E: 68900, su: 310, sy: 276, nu: 0.33, g: 22.9 },
        { name: 'Bronze', rho: 8800, E: 100000, su: 200, sy: 110, nu: 0.34, g: 17.5 },
        { name: 'Phosphor bronze', rho: 8700, E: 120000, su: 250, sy: 138, nu: 0.34, g: 17.5 }
    ];

    /* ── Roark's plate functions ──
       F(r): the effect at the radius r of the edge values at the inner radius b. At r = a they are Roark's C1 to C9. */
    function Ffun(b, r, nu) {
        var p = b / r, L = log(r / b);
        return [0,
            (1 + nu) / 2 * p * L + (1 - nu) / 4 * (1 / p - p),
            0.25 * (1 - p * p * (1 + 2 * L)),
            p / 4 * ((p * p + 1) * L + p * p - 1),
            0.5 * ((1 + nu) * p + (1 - nu) / p),
            0.5 * (1 - p * p),
            p / 4 * (p * p - 1 + 2 * L),
            0.5 * (1 - nu * nu) * (1 / p - p),
            0.5 * (1 + nu + (1 - nu) * p * p),
            p * ((1 + nu) / 2 * L + (1 - nu) / 4 * (1 - p * p))];
    }
    /* G(r): the load terms of a load that starts at the radius ro, zero inside it. At r = a they are Roark's L terms. */
    function Gfun(ro, r, nu) {
        var G = {};
        if (!(r >= ro)) { return G; }
        var p = ro / r, L = log(r / ro), p2 = p * p, p3 = p2 * p, p4 = p2 * p2, p5 = p4 * p, k = r > ro ? r / (r - ro) : Infinity;
        G[2] = 0.25 * (1 - p2 * (1 + 2 * L));
        G[3] = p / 4 * ((p2 + 1) * L + p2 - 1);
        G[5] = 0.5 * (1 - p2);
        G[6] = p / 4 * (p2 - 1 + 2 * L);
        G[8] = 0.5 * (1 + nu + (1 - nu) * p2);
        G[9] = p * ((1 + nu) / 2 * L + (1 - nu) / 4 * (1 - p2));
        G[11] = (1 + 4 * p2 - 5 * p4 - 4 * p2 * (2 + p2) * L) / 64;
        G[14] = (1 - p4 - 4 * p2 * L) / 16;
        G[17] = 0.25 * (1 - (1 - nu) / 4 * (1 - p4) - p2 * (1 + (1 + nu) * L));
        G[12] = k / 14400 * (64 - 225 * p - 100 * p3 + 261 * p5 + 60 * p3 * (3 * p2 + 10) * L);
        G[15] = k / 720 * (16 - 45 * p + 9 * p5 + 20 * p3 * (1 + 3 * L));
        G[18] = k / 720 * ((20 * p3 + 16) * (4 + nu) - 45 * p * (3 + nu) - 9 * p5 * (1 - nu) + 60 * p3 * (1 + nu) * L);
        return G;
    }
    /* the deflection, slope, moments and shear at r of the load alone, as if the plate were free at r = 0 or r = b */
    function loadTerms(P, r) {
        var G = Gfun(P.ro, r, P.nu), out = { y: 0, th: 0, M: 0, Q: 0, Mt: 0 }, beyond = P.kind === 'thermal' ? r >= P.ro * (1 - 1e-9) : r > P.ro, D = P.D;   /* the temperature difference acts on the whole plate, its inner edge too */
        if (!beyond) { return out; }
        if (P.kind === 'force') {
            out.y = -P.w * pow(r, 3) / D * G[3]; out.th = -P.w * r * r / D * G[6]; out.M = -P.w * r * G[9]; out.Q = -P.w * P.ro / r;
        } else if (P.kind === 'pressure') {
            out.y = -P.q * pow(r, 4) / D * G[11]; out.th = -P.q * pow(r, 3) / D * G[14]; out.M = -P.q * r * r * G[17]; out.Q = -P.q / (2 * r) * (r * r - P.ro * P.ro);
        } else if (P.kind === 'rising') {
            var f = (r - P.ro) / (P.a - P.ro);
            out.y = -P.q * pow(r, 4) / D * f * G[12]; out.th = -P.q * pow(r, 3) / D * f * G[15]; out.M = -P.q * r * r * f * G[18];
            out.Q = -P.q * (2 * pow(r, 3) - 3 * P.ro * r * r + pow(P.ro, 3)) / (6 * r * (P.a - P.ro));
        } else {                                                       /* the faces at a temperature difference */
            var k = P.gdT * (1 + P.nu) / P.t;
            out.y = k * r * r * G[2]; out.th = k * r * G[5]; out.M = k * D * (G[8] - 1); out.Mt = -P.gdT * (1 - P.nu * P.nu) * D / P.t;
        }
        return out;
    }

    /* ── Circular plates: the state at r from the edge values ── */
    function stateAt(P, edge, r) {
        var D = P.D, nu = P.nu, L = loadTerms(P, r), y, th, M, Q;
        if (P.solid) {                                                 /* from the centre: its deflection yc and moment Mc */
            y = edge.yc + edge.Mc * r * r / (2 * D * (1 + nu)) + L.y;
            th = edge.Mc * r / (D * (1 + nu)) + L.th;
            M = edge.Mc + L.M; Q = L.Q;
        } else {                                                       /* from the inner edge b: yb, θb, Mrb and Qb */
            var F = Ffun(P.b, r, nu);
            y = edge.yb + edge.thb * r * F[1] + edge.Mb * r * r / D * F[2] + edge.Qb * pow(r, 3) / D * F[3] + L.y;
            th = edge.thb * F[4] + edge.Mb * r / D * F[5] + edge.Qb * r * r / D * F[6] + L.th;
            M = edge.thb * D / r * F[7] + edge.Mb * F[8] + edge.Qb * r * F[9] + L.M;
            Q = edge.Qb * P.b / r + L.Q;
        }
        var Mt = th * D * (1 - nu * nu) / r + nu * M + L.Mt;
        return { y: y, th: th, M: M, Mt: Mt, Q: Q };
    }
    /* the two edge values not set by the supports, from the conditions at the outer edge */
    var COND = { ss: ['y', 'M'], fixed: ['y', 'th'], guided: ['th', 'Q'], free: ['M', 'Q'] };
    var INNER = { free: { Mb: 0, Qb: 0 }, guided: { thb: 0, Qb: 0 }, ss: { yb: 0, Mb: 0 }, fixed: { yb: 0, thb: 0 } };
    function solveEdges(P, outer, inner) {
        var names = P.solid ? ['yc', 'Mc'] : ['yb', 'thb', 'Mb', 'Qb'], known = P.solid ? {} : INNER[inner];
        var unk = names.filter(function (n) { return !(n in known); });
        function at(vals) { var e = {}; names.forEach(function (n) { e[n] = n in known ? known[n] : vals[n] || 0; }); return stateAt(P, e, P.a); }
        /* the outer conditions are linear in the unknowns: find the system from the state with each unknown set to 1 */
        var base = at({}), cols = unk.map(function (n) { var v = {}; v[n] = 1; return at(v); }), c = COND[outer];
        var A = c.map(function (k) { return cols.map(function (s) { return s[k] - base[k]; }); }), rhs = c.map(function (k) { return -base[k]; });
        var det = A[0][0] * A[1][1] - A[0][1] * A[1][0], sol = {};
        sol[unk[0]] = (rhs[0] * A[1][1] - A[0][1] * rhs[1]) / det;
        sol[unk[1]] = (A[0][0] * rhs[1] - rhs[0] * A[1][0]) / det;
        var e = {}; names.forEach(function (n) { e[n] = n in known ? known[n] : sol[n]; });
        return e;
    }

    /* the cases of the circular and annular plates: the load, and the outer and inner supports */
    var LOADKIND = ['force', 'pressure', 'rising', 'thermal'];
    var SOLID_EDGES = ['ss', 'fixed'];
    var RING_EDGES = [['ss', 'free'], ['ss', 'guided'], ['ss', 'ss'], ['ss', 'fixed'], ['fixed', 'free'], ['fixed', 'guided'], ['fixed', 'ss'], ['fixed', 'fixed'],
        ['guided', 'ss'], ['guided', 'fixed'], ['free', 'ss'], ['free', 'fixed']];
    function equivRadius(ro, t) { return sqrt(1.6 * ro * ro + t * t) - 0.675 * t; }  /* a force on a circle smaller than the thickness */

    /* the equivalent stress of the maximum shear stress theory at a face, with no stress across it: the larger of the two stresses, or their difference when one pulls and the other presses */
    function tresca(s1, s2) { return max(abs(s1), abs(s2), abs(s1 - s2)); }

    function round(st, mat) {
        var ring = st.sec === 3, n = st.n, kindI = ring ? min(3, Math.floor((n - 1) / 12)) : Math.floor((n - 1) / 2), kind = LOADKIND[kindI];
        var edges = ring ? RING_EDGES[(n - 1) % 12] : [SOLID_EDGES[(n - 1) % 2], null];
        var t = st.t, a = st.a, b = ring ? max(st.b, 1e-4) : 0, nu = mat.nu, D = mat.E * pow(t, 3) / (12 * (1 - nu * nu));
        var small = st.ro < 0.5 * t && kind === 'force', ro = kind === 'thermal' ? (ring ? b : 1e-7) : small ? equivRadius(st.ro, t) : max(st.ro, ring ? 1e-6 : 1e-7);
        /* the area that turns a total force into the pressure: for a pressure rising linearly from ro to the edge, ∫ 2πr p dr = π q (a − ro)(2a + ro) ÷ 3 */
        var area = kind === 'rising' ? PI * (a - st.ro) * (2 * a + st.ro) / 3 : PI * (a * a - st.ro * st.ro);
        var P = { solid: !ring, kind: kind, a: a, b: b, ro: ro, t: t, nu: nu, D: D,
            w: st.W / (2 * PI * ro), q: st.q / (st.qm === 2 ? area : 1), gdT: mat.g * 1e-6 * st.dT };
        var edge = solveEdges(P, edges[0], edges[1]);
        /* the equivalent radius is that of a force spread evenly over the whole small circle, not of a ring. The difference of the two in the moments and the shear at r */
        var disc = small && !ring;
        function spread(s, r) {
            var w = st.W / (16 * PI), e = ro * ro / (a * a) * (edges[0] === 'ss' ? 1 - nu : -1 - nu), x = r / ro;
            if (r < ro) { s.M += w * (2 * (1 + nu) - (3 + nu) * x * x + e); s.Mt += w * (2 * (1 + nu) - (1 + 3 * nu) * x * x + e); s.Q -= st.W * r / (2 * PI * ro * ro); }
            else { s.M += w * (e - (1 - nu) / (x * x)); s.Mt += w * (e + (1 - nu) / (x * x)); }
        }
        function values(r) {
            var s = stateAt(P, edge, max(r, 1e-4)); if (disc) { spread(s, max(r, 1e-4)); } var sr = 6 * s.M / (t * t), stt = 6 * s.Mt / (t * t);
            return [s.y, s.th * 180 / PI, s.M, s.Mt, s.Q * 1000, sr, stt, mat.sy / tresca(sr, stt)];
        }
        var r0 = ring ? st.b : 0, step = (a - r0) / 50, r = r0, rows = [];
        for (var i = 0; i <= 50; i++) { rows.push([r].concat(values(r))); r += step; }
        /* the envelope: the plate is cut at the load circle into smooth parts, each sampled finely with both its ends, so the
           load circle, the supports and both sides of the load are always looked at; every hump found is then narrowed by
           golden-section search within its own part, so a peak between two samples is never missed */
        var cuts = [r0, a];
        if (kind !== 'thermal' && ro > r0 + 1e-9 * a && ro < a * (1 - 1e-9)) { cuts.splice(1, 0, ro); }
        var curve = [], parts = [];
        for (var c = 0; c + 1 < cuts.length; c++) {
            var p0 = cuts[c], p1 = cuts[c + 1], m = max(8, Math.ceil(400 * (p1 - p0) / (a - r0))), seg = [];
            for (var j = 0; j <= m; j++) {
                var rr = j === 0 ? p0 + (c > 0 ? 1e-9 * a : 0) : j === m ? p1 : p0 + (p1 - p0) * j / m;   /* just past the load circle on its outer side */
                seg.push([rr].concat(values(rr)));
            }
            parts.push(seg); curve = curve.concat(seg);
        }
        function golden(f, lo, hi) {                                   /* the largest of f between lo and hi, f having one hump there */
            var g = 0.6180339887498949, x1 = hi - g * (hi - lo), x2 = lo + g * (hi - lo), f1 = f(x1), f2 = f(x2);
            for (var k = 0; k < 80 && hi - lo > 1e-12 * a; k++) {
                if (f1 >= f2) { hi = x2; x2 = x1; f2 = f1; x1 = hi - g * (hi - lo); f1 = f(x1); } else { lo = x1; x1 = x2; f1 = f2; x2 = lo + g * (hi - lo); f2 = f(x2); }
            }
            return f1 >= f2 ? x1 : x2;
        }
        function envelope(col) {                                       /* the signed value of col with the largest size, and where it is */
            var best = { v: 0, r: r0, a: -1 };
            function take(row) { var v = row[col]; if (abs(v) > best.a) { best = { v: v, r: row[0], a: abs(v) }; } }
            parts.forEach(function (seg) {
                seg.forEach(take);
                for (var j = 1; j + 1 < seg.length; j++) {
                    var A = abs(seg[j - 1][col]), B = abs(seg[j][col]), Cc = abs(seg[j + 1][col]);
                    if (B >= A && B >= Cc && (B > A || B > Cc)) {
                        var rr = golden(function (x) { return abs(values(x)[col - 1]); }, seg[j - 1][0], seg[j + 1][0]);
                        take([rr].concat(values(rr)));
                    }
                }
            });
            return best;
        }
        var eR = envelope(6), eT = envelope(7), eY = envelope(1), sMax = abs(eR.v) >= abs(eT.v) ? eR : eT;
        var eQ = 0, rQ = r0; curve.forEach(function (row) { var v = tresca(row[6], row[7]); if (v > eQ * (1 + 1e-9)) { eQ = v; rQ = row[0]; } });
        if (eQ <= abs(sMax.v) * (1 + 1e-6)) { eQ = abs(sMax.v); rQ = sMax.r; }
        var sfmin = mat.sy / eQ;
        var res = { along: rows, curve: curve, at: values(st.r), kind: kind === 'force' ? 1 : kind === 'thermal' ? 3 : 2, sfmin: sfmin, smax: sMax.v, rS: sMax.r, seq: eQ, rQ: rQ,
            ymax: ring ? eY.v : edge.yc, rY: ring ? eY.r : 0, mass: PI * (a * a - (ring ? st.b * st.b : 0)) * t * mat.rho * 1e-9,
            roEq: equivRadius(st.ro, t), area: area };
        return res;
    }

    /* A table as a list [x, value, x, value, ...]: linear between the points, and beyond the ends it carries on along the end
       segment, or past the last point along the line from the origin when fromOrigin is set. */
    function interp(list, x, fromOrigin) {
        var n = list.length / 2, X = function (k) { return list[2 * k]; }, Y = function (k) { return list[2 * k + 1]; }, k;
        if (x < X(0)) { return Y(0) - (Y(1) - Y(0)) / (X(1) - X(0)) * (X(0) - x); }
        for (k = 0; k < n - 1; k++) { if (X(k) <= x && x < X(k + 1)) { return x === X(k) ? Y(k) : Y(k) + (Y(k + 1) - Y(k)) / (X(k + 1) - X(k)) * (x - X(k)); } }
        if (x === X(n - 1)) { return Y(n - 1); }
        if (fromOrigin) { return Y(n - 1) / X(n - 1) * x; }
        return Y(n - 1) + (Y(n - 1) - Y(n - 2)) / (X(n - 1) - X(n - 2)) * (x - X(n - 1));
    }
    /* ── Rectangular plates point by point, for the graphs along the two centre lines ──
       Where two opposite edges are simply supported (cases 1 to 7) Lévy's single series: w = Σ W_m(u) sin(m π s ÷ S) along those edges,
       each W_m the exact solution of D (W'''' − 2λ²W'' + λ⁴W) = q_m across the plate, written with terms that die away from each edge so
       no term overflows, and the supports, fixed edges or free edge across it met term by term. A force on a small circle is the strip's
       own solution P_m ÷ (4 D λ³) (1 + λ|u − u0|) e^(−λ|u − u0|). Fixed all round (cases 8 and 9) has no such series: finite
       differences on a fine grid, the force spread over its equivalent circle. Everything in mm, N, MPa. */
    var LEVY = { 1: ['x', 'ss', 'ss'], 2: ['x', 'ss', 'ss'], 3: ['y', 'ss', 'free'], 4: ['y', 'ss', 'fixed'], 5: ['x', 'ss', 'fixed'], 6: ['y', 'fixed', 'fixed'], 7: ['x', 'fixed', 'fixed'] };
    function solve4(A, r) {                                            /* Gaussian elimination with pivoting, 4 × 4 */
        var n = 4, M = A.map(function (row, i) { return row.concat([r[i]]); }), i, j, k;
        for (i = 0; i < n; i++) {
            var p = i; for (k = i + 1; k < n; k++) { if (abs(M[k][i]) > abs(M[p][i])) { p = k; } }
            var t = M[i]; M[i] = M[p]; M[p] = t;
            for (k = i + 1; k < n; k++) { var f = M[k][i] / M[i][i]; for (j = i; j <= n; j++) { M[k][j] -= f * M[i][j]; } }
        }
        var x = [0, 0, 0, 0];
        for (i = n - 1; i >= 0; i--) { var s = M[i][n]; for (j = i + 1; j < n; j++) { s -= M[i][j] * x[j]; } x[i] = s / M[i][i]; }
        return x;
    }
    function levy(c, a, b, D, nu, q, P, roEq) {
        var dir = LEVY[c][0], S = dir === 'x' ? a : b, U = dir === 'x' ? b : a, bc0 = LEVY[c][1], bc1 = LEVY[c][2], point = c === 2;
        var s0 = S / 2, u0 = U / 2, terms = [], M = point ? 2 * Math.floor(Math.min(4001, max(401, 40 * S / (PI * max(roEq, 1e-9)))) / 2) + 1 : 201;   /* a force needs terms short enough to see its circle */
        for (var m = 1; m <= M; m += 2) {
            var lam = m * PI / S, qm = point ? 2 * P / S * Math.sin(lam * s0) : 4 * q / (m * PI);
            /* the particular solution and its first three derivatives at u */
            var part = point ? function (u, L, Pm) { var x = u - u0, ax = abs(x), e = Math.exp(-L * ax), k = Pm / (4 * D * L * L * L), sg = x < 0 ? -1 : 1;
                return [k * (1 + L * ax) * e, -k * L * L * x * e, k * L * L * (L * ax - 1) * e, k * sg * L * L * L * (2 - L * ax) * e]; }
                : function (u, L, qm2) { return [qm2 / (D * L * L * L * L), 0, 0, 0]; };
            var base = function (u, L) {                               /* the four free terms and their derivatives: rows W, W', W'', W''' */
                var e1 = Math.exp(-L * u), e3 = Math.exp(-L * (U - u)), f1 = e1, f2 = L * u * e1, f3 = e3, f4 = L * (U - u) * e3;
                return [[f1, f2, f3, f4], [-L * f1, L * (f1 - f2), L * f3, -L * (f3 - f4)], [L * L * f1, L * L * (-2 * f1 + f2), L * L * f3, -L * L * (2 * f3 - f4)],
                    [-L * L * L * f1, L * L * L * (3 * f1 - f2), L * L * L * f3, -L * L * L * (3 * f3 - f4)]];
            };
            var rows = [], rhs = [];
            [[0, bc0], [U, bc1]].forEach(function (e) {
                var B = base(e[0], lam), Pp = part(e[0], lam, qm), nl = nu * lam * lam, tl = (2 - nu) * lam * lam;
                if (e[1] === 'ss') { rows.push(B[0], B[2]); rhs.push(-Pp[0], -Pp[2]); }
                else if (e[1] === 'fixed') { rows.push(B[0], B[1]); rhs.push(-Pp[0], -Pp[1]); }
                else { rows.push(B[2].map(function (v, i) { return v - nl * B[0][i]; }), B[3].map(function (v, i) { return v - tl * B[1][i]; })); rhs.push(-(Pp[2] - nl * Pp[0]), -(Pp[3] - tl * Pp[1])); }
            });
            /* the shear under a force has no finite value, and its series rings along a line through the force: Lanczos' factor calms
               the ringing without moving the curve elsewhere */
            var zl = PI * m / (M + 2), sig = point ? Math.sin(zl) / zl : 1;
            terms.push({ lam: lam, qm: qm, c: solve4(rows, rhs), part: part, base: base, sig: sig });
        }
        /* w and its derivatives at (s, u): w, ∂w/∂s, ∂w/∂u, M along s, M along u, Q along s, Q along u */
        /* the twisting moment at (0, u), at the end of the simply supported pair: where that corner is simply supported both ways the
           plate only twists there, and the largest stress in it is 6 M ÷ t² of this moment, at 45° to the edges */
        function twist(u) { var o = 0; terms.forEach(function (T) { var B = T.base(u, T.lam), v = T.part(u, T.lam, T.qm)[1], k; for (k = 0; k < 4; k++) { v += T.c[k] * B[1][k]; } o += T.lam * v; }); return abs(D * (1 - nu) * o); }
        var fn = function (s, u) {
            var o = [0, 0, 0, 0, 0, 0, 0];
            terms.forEach(function (T) {
                var L = T.lam, B = T.base(u, L), Pp = T.part(u, L, T.qm), W = [], i, k;
                for (i = 0; i < 4; i++) { var v = Pp[i]; for (k = 0; k < 4; k++) { v += T.c[k] * B[i][k]; } W.push(v); }
                var sn = Math.sin(L * s), cs = Math.cos(L * s);
                o[0] += W[0] * sn; o[1] += L * W[0] * cs; o[2] += W[1] * sn;
                o[3] += -D * (-L * L * W[0] + nu * W[2]) * sn; o[4] += -D * (W[2] - nu * L * L * W[0]) * sn;
                o[5] += -D * L * (W[2] - L * L * W[0]) * cs * T.sig; o[6] += -D * (W[3] - L * L * W[1]) * sn * T.sig;
            });
            return o;
        };
        fn.corner = max(bc0 === 'ss' ? twist(0) : 0, bc1 === 'ss' ? twist(U) : 0);
        return fn;
    }
    /* fixed all round: the plate cut into a grid, w on the edges nought and the row outside the edge equal to the row inside (no slope),
       the 13-point stencil of D ∇⁴w = q, solved as a band; the moments by central differences, at an edge from the two rows inside it */
    function clampedGrid(a, b, D, nu, q, P, roEq, nb, na, ss) {
        var g = ss ? -1 : 1;                                           /* the row outside a simply supported edge is minus the row inside */
        var hy = b / nb, hx = a / na, nx = na - 1, ny = nb - 1, n = nx * ny, bw = 2 * ny;
        var H = new Float64Array(n * (bw + 1)), f = new Float64Array(n);
        function id(i, j) { return (i - 1) * ny + (j - 1); }
        function add(r, i, j, v) { if (i === 0 || j === 0 || i === na || j === nb) { return; } if (i < 0) { i = -i; v *= g; } if (j < 0) { j = -j; v *= g; } if (i > na) { i = 2 * na - i; v *= g; } if (j > nb) { j = 2 * nb - j; v *= g; }
            var cI = id(i, j); if (cI < r) { return; } H[r * (bw + 1) + (cI - r)] += v; }
        /* ∂⁴w/∂x⁴ + 2 ∂⁴w/∂x²∂y² + ∂⁴w/∂y⁴ on cells hx by hy, times hx² hy² */
        var rx = hy * hy / (hx * hx), ry = hx * hx / (hy * hy);
        var st = [[0, 0, 6 * rx + 6 * ry + 8], [1, 0, -4 * rx - 4], [-1, 0, -4 * rx - 4], [0, 1, -4 * ry - 4], [0, -1, -4 * ry - 4], [1, 1, 2], [1, -1, 2], [-1, 1, 2], [-1, -1, 2], [2, 0, rx], [-2, 0, rx], [0, 2, ry], [0, -2, ry]];
        var cells = [], i, j;
        for (i = 1; i < na; i++) { for (j = 1; j < nb; j++) { var r = id(i, j); st.forEach(function (t) { add(r, i + t[0], j + t[1], t[2]); }); } }
        if (P) {                                                       /* the force over the equivalent circle, at least the nearest node */
            for (i = 1; i < na; i++) { for (j = 1; j < nb; j++) { if (Math.hypot(i * hx - a / 2, j * hy - b / 2) <= roEq) { cells.push(id(i, j)); } } }
            if (!cells.length) { cells.push(id(Math.round(na / 2), Math.round(nb / 2))); }
            cells.forEach(function (k) { f[k] += P / cells.length * hx * hy / D; });
        } else { for (var k0 = 0; k0 < n; k0++) { f[k0] = q * hx * hx * hy * hy / D; } }
        /* band Cholesky, upper storage: row r holds columns r to r + bw */
        for (var r0 = 0; r0 < n; r0++) {
            var base0 = r0 * (bw + 1), piv = H[base0];
            for (var k1 = Math.max(0, r0 - bw); k1 < r0; k1++) { var u1 = H[k1 * (bw + 1) + (r0 - k1)]; piv -= u1 * u1; }
            piv = Math.sqrt(piv); H[base0] = piv;
            for (var c1 = r0 + 1; c1 <= Math.min(n - 1, r0 + bw); c1++) {
                var v1 = H[base0 + (c1 - r0)];
                for (var k2 = Math.max(0, c1 - bw); k2 < r0; k2++) { v1 -= H[k2 * (bw + 1) + (r0 - k2)] * H[k2 * (bw + 1) + (c1 - k2)]; }
                H[base0 + (c1 - r0)] = v1 / piv;
            }
        }
        var y = new Float64Array(n);
        for (r0 = 0; r0 < n; r0++) { var s1 = f[r0]; for (k1 = Math.max(0, r0 - bw); k1 < r0; k1++) { s1 -= H[k1 * (bw + 1) + (r0 - k1)] * y[k1]; } y[r0] = s1 / H[r0 * (bw + 1)]; }
        for (r0 = n - 1; r0 >= 0; r0--) { var s2 = y[r0]; for (var c2 = r0 + 1; c2 <= Math.min(n - 1, r0 + bw); c2++) { s2 -= H[r0 * (bw + 1) + (c2 - r0)] * y[c2]; } y[r0] = s2 / H[r0 * (bw + 1)]; }
        function W(i2, j2) { if (i2 <= 0 || j2 <= 0 || i2 >= na || j2 >= nb) { return 0; } return y[id(i2, j2)]; }
        /* at a fixed edge the row outside equals the row inside, so ∂²w/∂n² = 2 w1 ÷ h² there */
        function wxx(i2, j2) { if (j2 === 0 || j2 === nb) { return 0; } if (i2 === 0 || i2 === na) { return ss ? 0 : 2 * W(i2 === 0 ? 1 : na - 1, j2) / (hx * hx); } return (W(i2 + 1, j2) - 2 * W(i2, j2) + W(i2 - 1, j2)) / (hx * hx); }
        function wyy(i2, j2) { if (i2 === 0 || i2 === na) { return 0; } if (j2 === 0 || j2 === nb) { return ss ? 0 : 2 * W(i2, j2 === 0 ? 1 : nb - 1) / (hy * hy); } return (W(i2, j2 + 1) - 2 * W(i2, j2) + W(i2, j2 - 1)) / (hy * hy); }
        function wx(i2, j2) { return i2 === 0 || i2 === na ? (ss ? (i2 === 0 ? 1 : -1) * W(i2 === 0 ? 1 : na - 1, j2) / hx : 0) : (W(i2 + 1, j2) - W(i2 - 1, j2)) / (2 * hx); }
        function wy(i2, j2) { return j2 === 0 || j2 === nb ? (ss ? (j2 === 0 ? 1 : -1) * W(i2, j2 === 0 ? 1 : nb - 1) / hy : 0) : (W(i2, j2 + 1) - W(i2, j2 - 1)) / (2 * hy); }
        return { na: na, nb: nb, hx: hx, hy: hy, at: function (i2, j2) {
            var xx = wxx(i2, j2), yy = wyy(i2, j2);
            /* the shear from the change of moment over two cells */
            function mx(i3) { return i3 < 0 || i3 > na ? 0 : -D * (wxx(i3, j2) + nu * wyy(i3, j2)); }
            function my(j3) { return j3 < 0 || j3 > nb ? 0 : -D * (wyy(i2, j3) + nu * wxx(i2, j3)); }
            var qx = i2 > 0 && i2 < na ? (mx(i2 + 1) - mx(i2 - 1)) / (2 * hx) : (i2 === 0 ? (mx(1) - mx(0)) / hx : (mx(na) - mx(na - 1)) / hx);
            var qy = j2 > 0 && j2 < nb ? (my(j2 + 1) - my(j2 - 1)) / (2 * hy) : (j2 === 0 ? (my(1) - my(0)) / hy : (my(nb) - my(nb - 1)) / hy);
            return [W(i2, j2), wx(i2, j2), wy(i2, j2), -D * (xx + nu * yy), -D * (yy + nu * xx), qx, qy];
        } };
    }
    /* the values along the centre line across the short side (line 'b', across b at the middle of a) and along the long side (line 'a'):
       rows of [position, deflection, slope °, M along the line, M across it, Q along it, σ along, σ across, safety factor]; the load point,
       where a force's moment has no finite value, is held at the value at its equivalent radius */
    function rectLines(st, mat, at2) {
        var c = st.n, t = st.t, a = st.a, b = st.b, nu = mat.nu, D = mat.E * pow(t, 3) / (12 * (1 - nu * nu)), point = c === 2 || c === 9;
        var P = point ? st.W : 0, q = point ? 0 : st.q / (st.qm === 2 ? a * b : 1), roEq = st.re > 0 ? st.re : st.ro < 0.5 * t ? equivRadius(st.ro, t) : st.ro;
        var lines = { a: [], b: [], corner: 0 }, sy = mat.sy;
        function row(pos, v, along) {                                  /* v: w, ∂w/∂x, ∂w/∂y, Mx, My, Qx, Qy in plate axes */
            var sl = along === 'x' ? v[1] : v[2], Ma = along === 'x' ? v[3] : v[4], Mc = along === 'x' ? v[4] : v[3], Qa = along === 'x' ? v[5] : v[6];
            var sa = 6 * Ma / (t * t), sc = 6 * Mc / (t * t);
            return [pos, -v[0], -Math.atan(sl) * 180 / PI, Ma, Mc, Qa * 1000, sa, sc, sy / max(tresca(sa, sc), 1e-300)];
        }
        var N = 80, k;
        if (LEVY[c]) {
            var F = levy(c, a, b, D, nu, q, P, roEq), dir = LEVY[c][0];
            lines.corner = 6 * F.corner / (t * t);
            /* the series works in (s, u): s along the simply supported pair, here x or y of the plate */
            var at = function (x, y) {
                var s = dir === 'x' ? x : y, u = dir === 'x' ? y : x, o = F(s, u);
                return dir === 'x' ? [o[0], o[1], o[2], o[3], o[4], o[5], o[6]] : [o[0], o[2], o[1], o[4], o[3], o[6], o[5]];
            };
            /* the force spread evenly over its equivalent circle, radius c, rather than at a point: outside the circle the moments differ
               from those of the point force by ± P (1 − ν) c² ÷ (16π r²), radial and tangential; inside they rise to the centre as in a
               uniformly loaded circle, by P (3 + ν) ÷ 16π (1 − r²/c²) radial and P (1 + 3ν) ÷ 16π (1 − r²/c²) tangential, from the
               values at its edge, which meet at the centre */
            var hold = function (x, y, dx, dy) {
                if (!point) { return at(x, y); }
                var c0 = max(roEq, 1e-9), dd = Math.hypot(x - a / 2, y - b / 2), alongX = dy === 0, v, k0 = P * (1 - nu) / (16 * PI), rr, rt;
                if (dd >= c0) { v = at(x, y); rr = k0 * c0 * c0 / (dd * dd); rt = -rr; return [v[0], v[1], v[2], v[3] + (alongX ? rr : rt), v[4] + (alongX ? rt : rr), v[5], v[6]]; }
                v = at(a / 2 + dx * c0, b / 2 + dy * c0);
                /* the deflection inside, A + B r² + p r⁴ ÷ 64D with p = P ÷ π c², meets the outside in value and slope at r = c */
                var f = 1 - dd * dd / (c0 * c0), pp = P / (PI * c0 * c0), sc = dx * v[1] + dy * v[2], Bc = (sc - pp * c0 * c0 * c0 / (16 * D)) / (2 * c0), Ac = v[0] - Bc * c0 * c0 - pp * Math.pow(c0, 4) / (64 * D);
                var wr = Ac + Bc * dd * dd + pp * Math.pow(dd, 4) / (64 * D), sr = 2 * Bc * dd + pp * Math.pow(dd, 3) / (16 * D);
                rr = k0 + P * (3 + nu) / (16 * PI) * f; rt = -k0 + P * (1 + 3 * nu) / (16 * PI) * f;
                return [wr, dx * sr, dy * sr, v[3] + (alongX ? rr : rt), v[4] + (alongX ? rt : rr), v[5] * dd / c0, v[6] * dd / c0];
            };
            var ys = at2 ? at2.b : [], xs = at2 ? at2.a : [];       /* the positions asked for, or 81 along each line with the centre among them */
            if (!at2) { for (k = 0; k <= N; k++) { ys.push(b * k / N); xs.push(a * k / N); } }
            ys.forEach(function (yb) { lines.b.push(row(yb, hold(a / 2, yb, 0, yb < b / 2 ? -1 : 1), 'y')); });
            xs.forEach(function (xa) { lines.a.push(row(xa, hold(xa, b / 2, xa < a / 2 ? -1 : 1, 0), 'x')); });
        } else {
            /* two grids, one twice as fine as the other, nested so every other fine point is a coarse one: Richardson's step,
               (4 fine − coarse) ÷ 3 there and the correction carried between, takes out most of the error of the fine grid */
            var n16 = Math.max(2, Math.min(240, 2 * Math.round(a / (b / 16) / 2)));
            var lineOf = function (G2) {
                var ic = G2.na / 2, jc = G2.nb / 2, A2 = [], B2 = [];
                for (k = 0; k <= G2.nb; k++) { B2.push(row(k * G2.hy, G2.at(ic, k), 'y')); }
                for (k = 0; k <= G2.na; k++) { A2.push(row(k * G2.hx, G2.at(k, jc), 'x')); }
                return { a: A2, b: B2 };
            };
            function rich(F2, C2) {
                var dl = [];
                C2.forEach(function (cr, i) { dl.push(cr.map(function (v, j) { return (F2[2 * i][j] - v) / 3; })); });
                F2.forEach(function (fr, i) { var corr = i % 2 ? dl[(i - 1) / 2].map(function (v, j) { return (v + dl[(i + 1) / 2][j]) / 2; }) : dl[i / 2]; for (var j = 1; j <= 7; j++) { fr[j] += corr[j]; } });
            }
            var fine = lineOf(clampedGrid(a, b, D, nu, q, P, roEq, 32, 2 * n16)), coarse = lineOf(clampedGrid(a, b, D, nu, q, P, roEq, 16, n16));
            if (point) {
                /* a force: the simply supported plate's exact series, which carries the force's own peak, plus what fixing the edges changes,
                   (fixed − simply supported) on the grids. That difference has no peak under the force, so the grid gives it well */
                var fineS = lineOf(clampedGrid(a, b, D, nu, q, P, roEq, 32, 2 * n16, true)), coarseS = lineOf(clampedGrid(a, b, D, nu, q, P, roEq, 16, n16, true));
                /* the series at the grid points and between them, closer in round the force, the smooth difference carried across */
                var pos = {};
                ['a', 'b'].forEach(function (L) {
                    var span = L === 'a' ? a : b, mid = span / 2, ps = fine[L].map(function (r2) { return r2[0]; });
                    for (k = 0; k <= 80; k++) { ps.push(span * k / 80); }
                    [0.5, 1, 1.5, 2, 3, 4, 6, 8, 12, 16].forEach(function (f) { [-1, 1].forEach(function (sg) { var x2 = mid + sg * f * max(roEq, span / 400); if (x2 > 0 && x2 < span) { ps.push(x2); } }); });
                    ps.sort(function (p1, p2) { return p1 - p2; });
                    pos[L] = ps.filter(function (x2, i) { return i === 0 || x2 - ps[i - 1] > 1e-9 * span; });
                });
                var S2 = rectLines({ n: 2, t: t, a: a, b: b, ro: st.ro, re: roEq, W: P, qm: 1, q: 0 }, mat, pos), out2 = { a: [], b: [] };
                ['a', 'b'].forEach(function (L) {
                    [[fine, fineS], [coarse, coarseS]].forEach(function (pr) { pr[0][L].forEach(function (r2, i) { for (var j = 1; j <= 7; j++) { r2[j] -= pr[1][L][i][j]; } }); });
                    rich(fine[L], coarse[L]);
                    var dF = fine[L];
                    S2[L].forEach(function (r2) {
                        var x2 = r2[0], i = 0; while (i < dF.length - 2 && dF[i + 1][0] < x2) { i++; }
                        /* a cubic through the four nearest grid points (Catmull–Rom), so the smooth difference stays smooth between them */
                        var u2 = (x2 - dF[i][0]) / ((dF[i + 1][0] - dF[i][0]) || 1), row2 = r2.slice(), i0 = max(0, i - 1), i3 = Math.min(dF.length - 1, i + 2);
                        for (var j = 1; j <= 7; j++) {
                            var p0 = dF[i0][j], p1 = dF[i][j], p2 = dF[i + 1][j], p3 = dF[i3][j];
                            if (i0 === i) { p0 = 2 * p1 - p2; } if (i3 === i + 1) { p3 = 2 * p2 - p1; }
                            row2[j] += 0.5 * (2 * p1 + (-p0 + p2) * u2 + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u2 * u2 + (-p0 + 3 * p1 - 3 * p2 + p3) * u2 * u2 * u2);
                        }
                        out2[L].push(row2);
                    });
                });
                fine = out2;
            } else { rich(fine.a, coarse.a); rich(fine.b, coarse.b); }
            ['a', 'b'].forEach(function (L) { fine[L].forEach(function (fr) { fr[8] = sy / max(tresca(fr[6], fr[7]), 1e-300); }); });
            lines = fine;
        }
        return lines;
    }

    /* ── Rectangular plates: the largest deflection and stress ──
       From the same solution as the graphs, worked once for a plate of short side 1 and thickness 1 and kept, as the deflection goes with
       q b⁴ ÷ (E t³) and the stress with q b² ÷ t² for a given ratio of the sides and Poisson's ratio:
       y = α q b⁴ ÷ (E t³), σ = β q b² ÷ t², and for a force on a small circle y = α W b² ÷ (E t³) and
       σ = 3 W ÷ (2π t²) ((1 + ν) ln(2b ÷ (π ro′)) + β) under it, or γ W ÷ t² at the middle of a fixed edge. */
    var COEF = {}, COEFN = 0;
    function rectCoef(n, k, nu, re) {                                  /* k = a ÷ b, re = ro′ ÷ b */
        var key = [n, k, nu, re || 0].join(), o = COEF[key]; if (o) { return o; }
        var force = n === 2 || n === 9, st = { n: n, t: 1, a: k, b: 1, ro: 0, re: re || 1, W: 1, q: 1, qm: 1 }, at2 = n === 2 ? { a: [k / 2], b: [0.5] } : undefined;
        var L = rectLines(st, { E: 1, nu: nu, sy: 1 }, at2);
        /* the largest equivalent stress as well: on the centre lines, and at the corners, where the plate only twists, one stress pulls as much as the other presses */
        o = { alpha: 0, beta: 0, gamma: 0, where: '', corner: L.corner || 0, eq: 0 };
        var top = { v: 0, L: 'a', x: 0 }, mid = 0, edge = 0;
        ['b', 'a'].forEach(function (ln) {
            var span = ln === 'a' ? k : 1;
            L[ln].forEach(function (r) {
                var v = max(abs(r[6]), abs(r[7])), u = r[0] / span;
                o.alpha = max(o.alpha, abs(r[1])); o.eq = max(o.eq, tresca(r[6], r[7]));
                if (v > top.v * (1 + 1e-9)) { top = { v: v, L: ln, x: u }; }
                if (abs(u - 0.5) < 1e-9) { mid = max(mid, v); }
                if (u < 1e-9 || u > 1 - 1e-9) { edge = max(edge, v); }
            });
        });
        if (force) { o.beta = mid * 2 * PI / 3 - (1 + nu) * log(2 / (PI * re)); o.gamma = n === 9 ? edge : 0; }
        else {
            o.beta = max(top.v, L.corner || 0); o.gamma = mid;
            o.where = L.corner > top.v ? 'corner' : top.x > 0.49 && top.x < 0.51 ? 'centre' : top.x > 0.01 && top.x < 0.99 ? 'line' : n === 3 ? 'free' : top.L === 'b' ? 'long' : 'short';
        }
        if (++COEFN > 400) { COEF = {}; COEFN = 0; }
        COEF[key] = o; return o;
    }
    function rect(st, mat) {
        var t = st.t, a = st.a, b = st.b, k = a / b, force = st.n === 2 || st.n === 9, y, s, where, eq, tw;
        var roEq = st.ro < 0.5 * t ? equivRadius(st.ro, t) : st.ro, c = st.coef || rectCoef(st.n, k, mat.nu, force ? roEq / b : 0);
        if (force) {
            y = c.alpha * st.W * b * b / (mat.E * pow(t, 3));
            var under = 3 * st.W / (2 * PI * t * t) * ((1 + mat.nu) * log(2 * b / (PI * roEq)) + c.beta), edge = c.gamma * st.W / (t * t);
            s = max(under, edge); where = under >= edge ? 'load' : 'long'; eq = s; tw = 2 * c.corner * st.W / (t * t);
        } else {
            var q = st.q / (st.qm === 2 ? a * b : 1);
            y = c.alpha * q * pow(b, 4) / (mat.E * pow(t, 3)); s = c.beta * q * b * b / (t * t); where = c.where; eq = max(s, c.eq * q * b * b / (t * t)); tw = 2 * c.corner * q * b * b / (t * t);
        }
        return { mass: a * b * t * mat.rho * 1e-9, ymax: -y, smax: s, where: where, seq: max(eq, tw), wq: tw > eq ? 'corner' : eq > s * 1.001 ? 'line' : where, sfmin: mat.sy / max(eq, tw), alpha: c.alpha, beta: c.beta, gamma: c.gamma, kind: force ? 1 : 2, roEq: roEq, area: a * b, coef: c };
    }

    /* ── Large deflection of a circular plate ── the plate bends and stretches. The slope p and n = r Nr (Nr: radial force of the middle plane for each mm) follow from
         D (p″ + p′ ÷ r − p ÷ r²) = n p ÷ r + Q,   n″ + n′ ÷ r − n ÷ r² = −E t p² ÷ (2 r),   Q: shear of the load alone.
       Differences on a grid that is fine at a force and at the edge, solved by Newton's method while the load rises in steps. */
    /* per case: the edge is fixed, the edge is held in the plane of the plate */
    var LARGE_ROUND = { 1: [1, 1], 2: [1, 0], 3: [0, 1], 4: [0, 0], 5: [1, 1], 6: [1, 0], 7: [0, 1], 8: [0, 0] };
    function largeRound(st, mat) {
        var c = LARGE_ROUND[st.n], t = st.t, a = st.a, E = mat.E, nu = mat.nu, area = PI * a * a, force = st.n >= 5, D = E * t * t * t / 12 / (1 - nu * nu), N = 160, i, k;
        var q = st.q / (st.qm === 2 ? area : 1), load = (force ? st.W * a * a : q * pow(a, 4)) / (E * pow(t, 4)), ro = force ? min(a / 2, st.ro > 0 && st.ro < 0.5 * t ? equivRadius(st.ro, t) : 0.325 * t) : 0;
        var r = [0], g = force ? 3 * a / ro : 0; for (i = 1; i <= N; i++) { r.push(i === N ? a : force ? a * (pow(1 + g, i / N) - 1) / g : a * (1 - pow(1 - i / N, 1.5))); }
        function Q(x) { return force ? (x >= ro ? st.W / (2 * PI * x) : st.W * x / (2 * PI * ro * ro)) : q * x / 2; }
        var p = r.map(function () { return 0; }), n = p.slice(), f = 0, step = 1 / max(1, Math.ceil(log(1 + load) / log(2))), last;
        /* one Newton step on the two unknowns of every point, with 2 × 2 blocks. Returns the size of the change over the size of the slope */
        function newton(f) {
            var B = [], C = [], R = [], h = a - r[N - 1], rm, rp, H, cm, cp, c0, x, A, b, y, d, det, m, w0, w1, e = 0, big = 0;
            for (i = 0; i <= N; i++) {
                x = r[i];
                if (i === 0) { B.push([1, 0, 0, 1]); C.push([0, 0]); R.push([-p[0], -n[0]]); continue; }
                if (i < N) {
                    rm = (x + r[i - 1]) / 2; rp = (x + r[i + 1]) / 2; H = rp - rm; cm = rm / (x - r[i - 1]) / H / x; cp = rp / (r[i + 1] - x) / H / x; c0 = -cm - cp - 1 / (x * x);
                    A = [D * cm, cm]; b = [D * c0 - n[i] / x, -p[i] / x, E * t * p[i] / x, c0]; C.push([D * cp, cp]);
                    y = [-(D * (cm * p[i - 1] + c0 * p[i] + cp * p[i + 1]) - n[i] * p[i] / x - f * Q(x)), -(cm * n[i - 1] + c0 * n[i] + cp * n[i + 1] + E * t * p[i] * p[i] / (2 * x))];
                } else {                                                 /* the half cell at the edge, with the slope of p or n from the edge condition */
                    k = 2 / (h * a); cm = k * (a - h / 2) / h; A = [0, 0]; b = [1, 0, 0, 1]; y = [-p[N], -n[N]]; C.push([0, 0]);
                    if (!c[0]) { c0 = -cm - k * nu - 1 / (a * a); A[0] = D * cm; b[0] = D * c0 - n[N] / a; b[1] = -p[N] / a; y[0] = -(D * (cm * p[N - 1] + c0 * p[N]) - n[N] * p[N] / a - f * Q(a)); }
                    if (c[1]) { c0 = -cm + k * nu - 1 / (a * a); A[1] = cm; b[2] = E * t * p[N] / a; b[3] = c0; y[1] = -(cm * n[N - 1] + c0 * n[N] + E * t * p[N] * p[N] / (2 * a)); }
                }
                m = B[i - 1]; det = m[0] * m[3] - m[1] * m[2]; d = C[i - 1];
                b[0] -= A[0] * m[3] / det * d[0]; b[1] += A[0] * m[1] / det * d[1]; b[2] += A[1] * m[2] / det * d[0]; b[3] -= A[1] * m[0] / det * d[1];
                w0 = R[i - 1][0]; w1 = R[i - 1][1]; y[0] -= A[0] * (m[3] * w0 - m[1] * w1) / det; y[1] -= A[1] * (m[0] * w1 - m[2] * w0) / det; B.push(b); R.push(y);
            }
            w0 = w1 = 0;
            for (i = N; i >= 0; i--) {
                m = B[i]; det = m[0] * m[3] - m[1] * m[2]; y = [R[i][0] - C[i][0] * w0, R[i][1] - C[i][1] * w1]; w0 = (m[3] * y[0] - m[1] * y[1]) / det; w1 = (m[0] * y[1] - m[2] * y[0]) / det;
                p[i] += w0; n[i] += w1; e = max(e, abs(w0)); big = max(big, abs(p[i]));
            }
            return big > 0 ? e / big : 0;
        }
        for (k = 0; load > 0 && f < 1 && k < 400; k++) {
            var keep = [p.slice(), n.slice()], to = min(1, f > 0 ? f + step : step * step), ok = false; for (i = 0; i < 25 && !ok; i++) { var it = i; last = newton(to); i = it; ok = last < 1e-10; if (!(last < 1e6)) { break; } }
            if (ok) { f = to; step *= 1.6; } else { p = keep[0]; n = keep[1]; step /= 4; if (step < 1e-7) { break; } }
        }
        if (load > 0 && f < 1) { return { mass: area * t * mat.rho * 1e-9, ymax: NaN, sc: NaN, sr: NaN, st: NaN, smax: NaN, rS: 0, sfmin: 0, area: area, load: load }; }
        /* the stresses at both faces of every point: bending E t ÷ (2 (1 − ν²)) times the curvatures, and the stretching */
        var y = 0, F = E * t / (2 * (1 - nu * nu)), dp, dn, top = { v: 0, r: 0 }, eq = { v: 0, r: 0 }, S = [];
        for (i = 0; i <= N; i++) {
            if (i) { y += (p[i] + p[i - 1]) / 2 * (r[i] - r[i - 1]); }
            if (i === 0) { dp = p[1] / r[1]; dn = n[1] / r[1]; S.push([F * (1 + nu) * dp, F * (1 + nu) * dp, dn / t, dn / t]); }
            else {
                if (i < N) { var h1 = r[i] - r[i - 1], h2 = r[i + 1] - r[i]; dp = (p[i + 1] * h1 / h2 + p[i] * (h2 / h1 - h1 / h2) - p[i - 1] * h2 / h1) / (h1 + h2); dn = (n[i + 1] * h1 / h2 + n[i] * (h2 / h1 - h1 / h2) - n[i - 1] * h2 / h1) / (h1 + h2); }
                else { h1 = a - r[N - 1]; h2 = a - r[N - 2]; dp = c[0] ? (p[N] * (h2 * h2 - h1 * h1) - p[N - 1] * h2 * h2 + p[N - 2] * h1 * h1) / (h1 * h2 * (h2 - h1)) : -nu * p[N] / a; dn = c[1] ? nu * n[N] / a : (n[N] * (h2 * h2 - h1 * h1) - n[N - 1] * h2 * h2 + n[N - 2] * h1 * h1) / (h1 * h2 * (h2 - h1)); }
                S.push([F * (dp + nu * p[i] / r[i]), F * (p[i] / r[i] + nu * dp), n[i] / r[i] / t, dn / t]);
            }
        }
        function face(s, m) { var u = m + s, v = m - s; return abs(u) >= abs(v) ? u : v; }                  /* the face with the larger stress */
        S.forEach(function (s, j) { [face(s[0], s[2]), face(s[1], s[3])].forEach(function (v) { if (abs(v) > abs(top.v) * (1 + 1e-9)) { top = { v: v, r: r[j] }; } }); [tresca(s[2] + s[0], s[3] + s[1]), tresca(s[2] - s[0], s[3] - s[1])].forEach(function (v) { if (v > eq.v * (1 + 1e-9)) { eq = { v: v, r: r[j] }; } }); });
        S[0] = [abs(S[0][0]), abs(S[0][1]), S[0][2], S[0][3]];
        return { mass: area * t * mat.rho * 1e-9, ymax: -abs(y), sc: face(S[0][0], S[0][2]), sr: face(S[N][0], S[N][2]), st: face(S[N][1], S[N][3]), smax: top.v, rS: top.r, seq: eq.v, rQ: eq.r, sfmin: mat.sy / eq.v, area: area, load: load, roEq: ro };
    }

    /* ── Large deflection of a rectangular plate: y/t and the stresses against q b⁴ ÷ (E t⁴), from the tables ──
       Lists of [load factor, value]: the deflection ÷ t, the bending stress and the total stress, each × b² ÷ (E t²). */
    var LARGE_RECT = {
        1: { b: 1, y: [0, 0, 12.5, 0.43, 25, 0.65, 50, 0.93, 75, 1.13, 100, 1.26, 125, 1.37, 150, 1.47, 175, 1.56, 200, 1.63, 250, 1.77],
            sd: [0, 0, 12.5, 0.7, 25, 1.6, 50, 3, 75, 4, 100, 5, 125, 6.1, 150, 7, 175, 7.95, 200, 8.6, 250, 10.2],
            s: [0, 0, 12.5, 3.8, 25, 5.8, 50, 8.7, 75, 10.9, 100, 12.8, 125, 14.3, 150, 15.6, 175, 17, 200, 18.2, 250, 20.5] },
        2: { b: 1, y: [0, 0, 12.5, 0.406, 25, 0.6, 50, 0.84, 75, 1, 100, 1.13, 125, 1.23, 150, 1.31, 175, 1.4, 200, 1.46, 250, 1.58],
            sd: [0, 0, 12.5, 0.609, 25, 1.38, 50, 2.68, 75, 3.8, 100, 4.78, 125, 5.75, 150, 6.54, 175, 7.55, 200, 8.1, 250, 9.53],
            s: [0, 0, 12.5, 3.19, 25, 5.18, 50, 7.77, 75, 9.72, 100, 11.34, 125, 12.8, 150, 14.1, 175, 15.4, 200, 16.4, 250, 18.4] },
        3: { b: 1, y: [0, 0, 12.5, 0.165, 25, 0.32, 50, 0.59, 75, 0.8, 100, 0.95, 125, 1.08, 150, 1.19, 175, 1.28, 200, 1.38, 250, 1.54],
            sd: [0, 0, 12.5, 0.07, 25, 0.22, 50, 0.75, 75, 1.35, 100, 2, 125, 2.7, 150, 3.3, 175, 4, 200, 4.6, 250, 5.9],
            s: [0, 0, 12.5, 3.8, 25, 6.9, 50, 14.7, 75, 21, 100, 26.5, 125, 31.5, 150, 36.2, 175, 40.7, 200, 45, 250, 53.5] },
        4: { b: 1, y: [0, 0, 12.5, 0.165, 25, 0.32, 50, 0.59, 75, 0.8, 100, 0.95, 125, 1.08, 150, 1.19, 175, 1.28, 200, 1.38, 250, 1.54],
            sd: [0, 0, 12.5, 0.075, 25, 0.3, 50, 0.95, 75, 1.65, 100, 2.4, 125, 3.1, 150, 3.8, 175, 4.5, 200, 5.2, 250, 6.5],
            s: [0, 0, 12.5, 1.8, 25, 3.5, 50, 6.6, 75, 9.2, 100, 11.6, 125, 13, 150, 14.5, 175, 15.8, 200, 17.1, 250, 19.4] },
        5: { b: 1.5, y: [0, 0, 12.5, 0.625, 25, 0.879, 50, 1.18, 75, 1.37, 100, 1.53, 125, 1.68, 150, 1.77, 175, 1.88, 200, 1.96, 250, 2.12],
            sd: [0, 0, 12.5, 1.06, 25, 2.11, 50, 3.78, 75, 5.18, 100, 6.41, 125, 7.65, 150, 8.6, 175, 9.55, 200, 10.6, 250, 12.3],
            s: [0, 0, 12.5, 4.48, 25, 6.81, 50, 9.92, 75, 12.25, 100, 14.22, 125, 16, 150, 17.5, 175, 18.9, 200, 20.3, 250, 22.8] },
        6: { y: [0, 0, 12.5, 0.696, 25, 0.946, 50, 1.24, 75, 1.44, 100, 1.6, 125, 1.72, 150, 1.84, 175, 1.94, 200, 2.03, 250, 2.2],
            sd: [0, 0, 12.5, 1.29, 25, 2.4, 50, 4.15, 75, 5.61, 100, 6.91, 125, 8.1, 150, 9.21, 175, 10.1, 200, 10.9, 250, 12.2],
            s: [0, 0, 12.5, 4.87, 25, 7.16, 50, 10.3, 75, 12.6, 100, 14.6, 125, 16.4, 150, 18, 175, 19.4, 200, 20.9, 250, 23.6] },
        7: { y: [0, 0, 12.5, 0.28, 25, 0.51, 50, 0.825, 75, 1.07, 100, 1.24, 125, 1.4, 150, 1.5, 175, 1.63, 200, 1.72, 250, 1.86],
            sd: [0, 0, 12.5, 0.2, 25, 0.66, 50, 1.9, 75, 3.2, 100, 4.35, 125, 5.4, 150, 6.5, 175, 7.5, 200, 8.5, 250, 10.3],
            s: [0, 0, 12.5, 5.75, 25, 11.12, 50, 20.3, 75, 27.8, 100, 35, 125, 41, 150, 47, 175, 52.5, 200, 57.6, 250, 67] }
    };
    function largeRect(st, mat) {
        var c = LARGE_RECT[st.n], t = st.t, a = st.a, b = c.b ? a / c.b : st.b;   /* the square and 1.5 : 1 tables set b from a */
        var area = a * b, q = st.q / (st.qm === 2 ? area : 1), load = q * pow(b, 4) / (mat.E * pow(t, 4));
        /* beyond the tables (a load factor over 250) the values carry on in proportion to the load */
        var yt = interp(c.y, load, true), k = mat.E * t * t / (b * b), sd = interp(c.sd, load, true) * k, s = interp(c.s, load, true) * k;
        /* the fixed square has a table for its centre and one for the middle of its edges: the plate is judged by the larger of the two */
        var sAll = s, other = st.n === 3 ? 4 : st.n === 4 ? 3 : 0, s2 = other ? interp(LARGE_RECT[other].s, load, true) * k : null;
        if (other) { sAll = max(abs(s), abs(s2)); }
        var ratio = a / b, bad = (st.n === 6 && ratio < 2) || (st.n === 7 && ratio < 1.5) ? 1 : 0;
        return { mass: a * b * t * mat.rho * 1e-9, ymax: -t * yt, sd: sd, ssum: s, sother: s2, smax: sAll, sfmin: mat.sy / abs(sAll), bad: bad, load: load, area: area, b: b, yt: yt };
    }

    /* st: { sec: 2 circular, 3 annular, 4 rectangular, 5 circular with large deflection, 6 rectangular with large deflection;
       n: the case in that part; t, a (outer radius or long side), b (inner radius or short side), ro (load radius), W (force,
       N), qm: 1 pressure or 2 total force, q (MPa, or N for a total), dT (K), r: the radius for the values at a point;
       mat: number in MATS, or -1 with own: { E, G, nu, g, rho, sy }; sf: the safety factor wanted } */
    function material(st) {
        var m = st.mat > 0 && MATS[st.mat - 1] ? MATS[st.mat - 1] : null, o = st.own || {};
        if (m) { return { E: m.E, G: m.E / (2 * (1 + m.nu)), nu: m.nu, g: m.g, rho: m.rho, sy: m.sy }; }
        return { E: o.E, G: o.G, nu: o.nu, g: o.g, rho: o.rho, sy: o.sy };
    }
    /* the thickness that just gives the safety factor wanted, found by working the plate again at each trial thickness: the stress
       falls roughly with t², but not exactly, since a small loaded circle grows into its equivalent radius with t */
    function thickness(st, mat, guess) {
        var held = null;
        function at(t) { var q = {}, k; for (k in st) { q[k] = st[k]; } q.t = t; if (held) { q.coef = held; } return st.sec === 4 ? rect(q, mat) : round(q, mat); }
        function search(from) {
            var lo = from, hi = from, i, m;
            if (!(from > 0) || !isFinite(from)) { return NaN; }
            for (i = 0; i < 80 && !(at(hi).sfmin >= st.sf); i++) { hi *= 1.25; }
            for (i = 0; i < 80 && at(lo).sfmin >= st.sf; i++) { lo /= 1.25; }
            if (!(at(hi).sfmin >= st.sf) || at(lo).sfmin >= st.sf) { return NaN; }
            for (i = 0; i < 60 && hi - lo > hi * 1e-7; i++) { m = (lo + hi) / 2; if (at(m).sfmin >= st.sf) { hi = m; } else { lo = m; } }
            return hi;
        }
        if (st.sec !== 4 || (st.n !== 2 && st.n !== 9)) { return search(guess); }
        /* under a force the coefficients of a rectangular plate change a little with the circle: held for a search, then worked again at the
           thickness it gives, until that settles */
        for (var n = 0, t = guess, was; n < 6; n++) {
            if (!(t > 0) || !isFinite(t)) { return NaN; }
            was = t; held = null; held = at(t).coef; t = search(t);
            if (abs(t - was) <= 1e-6 * t) { break; }
        }
        return t;
    }
    function calc(st) {
        var mat = material(st), sec = st.sec, res;
        if (sec === 2 || sec === 3) { res = round(st, mat); }
        else if (sec === 4) { res = rect(st, mat); }
        else if (sec === 5) { res = largeRound(st, mat); }
        else { res = largeRect(st, mat); }
        if (sec <= 4) {                                                /* the thickness, force and pressure that just give the safety factor wanted */
            var k = res.sfmin / st.sf;
            res.Wmax = st.W * k; res.qmax = st.q * k;                  /* small deflection: the stress is in proportion to the load */
            res.tmin = res.kind === 3 ? NaN : thickness(st, mat, st.t / sqrt(k));
            /* small deflection theory holds up to a deflection of half the thickness: the load and the thickness that just reach it */
            res.tS = res.tmin; res.WS = res.Wmax; res.qS = res.qmax;
            var kd = res.ymax ? st.t / (2 * abs(res.ymax)) : Infinity;
            res.WD = st.W * kd; res.qD = st.q * kd; res.Wmax = min(res.WS, res.WD); res.qmax = min(res.qS, res.qD);
            if (res.kind !== 3) {
                for (var t = st.t, i = 0, y = abs(res.ymax); i < 40 && y > 0; i++) { var tn = t * pow(2 * y / t, 0.25), q = {}, x; for (x in st) { q[x] = st[x]; } q.t = tn; y = abs((sec === 4 ? rect(q, mat) : round(q, mat)).ymax); if (abs(tn - t) < 1e-9 * t) { t = tn; break; } t = tn; }
                res.tD = y > 0 ? t : 0; res.tmin = max(res.tS, res.tD);
            }
        }
        res.mat = mat;
        return res;
    }

    window.PLATES = { MATS: MATS, calc: calc, rectLines: function (st) { return rectLines(st, material(st)); } };
})();

/* ── Drawings ── drawings for the plate pages: the plate in section with its supports, loads and enlarged deflected
   shape; a rectangular plate seen from above with its edges; and the chart of a value along the radius.
   Shapes are worked in mm, y downwards, then scaled to fit. Shared code: calc-core.js. */
(function () {
    'use strict';
    var C = window.CORE;
    function f(v) { v = +v; return isFinite(v) ? +v.toFixed(1) : 0; }   /* a value off the page (from inputs that make no sense) draws at nought, never as NaN */
    function esc(s) { return C.esc(String(s).replace(/-?NaN|-?Infinity/g, '–')); }   /* a label from inputs that make no sense reads as a dash */
    function nl(v) {
        var x = C.fromSI('len', v), ax = Math.abs(x), d = C.units === 'imp' ? (ax < 10 ? 3 : 2) : (ax < 10 ? 2 : ax < 100 ? 1 : 0);
        return String(+x.toFixed(d));
    }

    function Pen() { this.s = ''; this.x0 = 1e9; this.y0 = 1e9; this.x1 = -1e9; this.y1 = -1e9; }
    Pen.prototype.ext = function (x, y) { if (x < this.x0) { this.x0 = x; } if (x > this.x1) { this.x1 = x; } if (y < this.y0) { this.y0 = y; } if (y > this.y1) { this.y1 = y; } };
    Pen.prototype.poly = function (pts, cls, closed, tip) {
        var me = this, d = pts.map(function (q, i) { me.ext(q[0], q[1]); return (i ? 'L' : 'M') + f(q[0]) + ' ' + f(q[1]); }).join('') + (closed ? 'Z' : '');
        this.s += '<path d="' + d + '" class="' + cls + '"' + (tip ? ' data-tip="' + esc(tip) + '"' : '') + '/>';
    };
    Pen.prototype.rect = function (x, y, w, h, cls, tip) { this.poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], cls, true, tip); };
    Pen.prototype.line = function (x1, y1, x2, y2, cls) { this.ext(x1, y1); this.ext(x2, y2); this.s += '<line x1="' + f(x1) + '" y1="' + f(y1) + '" x2="' + f(x2) + '" y2="' + f(y2) + '" class="' + cls + '"/>'; };
    Pen.prototype.circle = function (x, y, r, cls) { this.ext(x - r, y - r); this.ext(x + r, y + r); this.s += '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(Math.max(0, r)) + '" class="' + cls + '"/>'; };
    Pen.prototype.text = function (x, y, t, cls, anchor) {
        var w = t.length * 6.6;
        this.ext(anchor === 'end' ? x - w : anchor === 'middle' ? x - w / 2 : x, y - 11); this.ext(anchor === 'end' ? x : anchor === 'middle' ? x + w / 2 : x + w, y + 3);
        this.s += '<text x="' + f(x) + '" y="' + f(y) + '" class="' + cls + '"' + (anchor ? ' text-anchor="' + anchor + '"' : '') + '>' + esc(t) + '</text>';
    };
    Pen.prototype.arrow = function (x1, y1, x2, y2, label, lp) {
        var a = Math.atan2(y2 - y1, x2 - x1), h = 7, w = 0.42;
        this.line(x1, y1, x2 - Math.cos(a) * 3, y2 - Math.sin(a) * 3, 'wd-load');
        this.poly([[x2, y2], [x2 - h * Math.cos(a - w), y2 - h * Math.sin(a - w)], [x2 - h * Math.cos(a + w), y2 - h * Math.sin(a + w)]], 'wd-loadhead', true);
        if (label) { this.text(lp[0], lp[1], label, 'wd-ltxt', lp[2]); }
    };
    Pen.prototype.dimH = function (xa, xb, yFrom, yAt, t) { t = window.CORE.mm(t);
        var me = this, y = yAt;
        [xa, xb].forEach(function (x) { me.line(x, yFrom + (y > yFrom ? 2 : -2), x, y + (y > yFrom ? 4 : -4), 'wd-ext'); });
        this.line(xa, y, xb, y, 'wd-dim');
        [xa, xb].forEach(function (x) { me.line(x - 3.5, y + 3.5, x + 3.5, y - 3.5, 'wd-dim'); });
        if (Math.abs(xb - xa) < t.length * 6.6 + 8) { this.text(Math.max(xa, xb) + 6, y + 4, t, 'wd-dtxt'); }
        else { this.text((xa + xb) / 2, y - 6, t, 'wd-dtxt', 'middle'); }
    };
    Pen.prototype.dimV = function (ya, yb, xFrom, xAt, t, right) { t = window.CORE.mm(t);
        var me = this, x = xAt;
        [ya, yb].forEach(function (y) { me.line(xFrom + (x > xFrom ? 2 : -2), y, x + (x > xFrom ? 4 : -4), y, 'wd-ext'); });
        this.line(x, ya, x, yb, 'wd-dim');
        [ya, yb].forEach(function (y) { me.line(x - 3.5, y + 3.5, x + 3.5, y - 3.5, 'wd-dim'); });
        var mid = (ya + yb) / 2 + 4;
        if (right) { this.text(x + 6, mid, t, 'wd-dtxt'); } else { this.text(x - 6, mid, t, 'wd-dtxt', 'end'); }
    };
    Pen.prototype.svg = function (label, maxW) {
        var pad = 6, x = this.x0 - pad, y = this.y0 - pad, w = this.x1 - this.x0 + 2 * pad, h = this.y1 - this.y0 + 2 * pad;
        return '<svg viewBox="' + f(x) + ' ' + f(y) + ' ' + f(w) + ' ' + f(h) + '" width="' + f(Math.min(w, maxW || w)) + '" height="' + f(Math.min(w, maxW || w) / w * h) + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + esc(label) + '">' + this.s + '</svg>';
    };

    /* An edge support at x, plate from yT to yB; side: -1 the support is to the left of x, +1 to the right. kind: 'ss',
       'fixed', 'guided', 'free', 'pin' (a membrane edge), with 'slide' for an edge free to move in. */
    function support(P, x, yT, yB, side, kind, slide) {
        var h = yB - yT, s = side;
        if (kind === 'ss') {
            P.poly([[x, yB], [x - 8, yB + 13], [x + 8, yB + 13]], 'pl-sup', true);
            P.line(x - 12, yB + 13, x + 12, yB + 13, 'pl-ground');
            if (slide) { P.circle(x - 5, yB + 16.5, 3, 'pl-roller'); P.circle(x + 5, yB + 16.5, 3, 'pl-roller'); P.line(x - 12, yB + 20, x + 12, yB + 20, 'pl-ground'); }
            else { for (var i = -12; i < 12; i += 5) { P.line(x + i, yB + 17.5, x + i + 4, yB + 13, 'pl-hatch'); } }
        } else if (kind === 'fixed' || kind === 'guided') {
            var x0 = x, w = 14 * s, top = yT - 14, bot = yB + 14;
            P.poly([[x0, top], [x0 + w, top], [x0 + w, bot], [x0, bot]], 'pl-wall', true);
            for (var y = top + 4; y < bot; y += 6) { P.line(x0 + w, y, x0 + w - 6 * s, y + 6, 'pl-hatch'); }
            if (kind === 'guided') {
                P.line(x0 + w * 0.5, yT - 2, x0 + w * 0.5, yB + 2, 'pl-gap');
                P.arrow(x0 - 9 * s, yT - 4, x0 - 9 * s, yT - 13); P.arrow(x0 - 9 * s, yB + 4, x0 - 9 * s, yB + 13);
            }
            if (slide) { P.circle(x0 + 4 * s, top + 4, 2.6, 'pl-roller'); P.circle(x0 + 4 * s, bot - 4, 2.6, 'pl-roller'); }
        } else if (kind === 'pin') {
            var cy = (yT + yB) / 2;
            P.line(x, cy, x + 16 * s, cy, 'pl-edge');
            P.circle(x, cy, 3.2, 'pl-pin');
            P.poly([[x + 16 * s, cy - 14], [x + 22 * s, cy - 14], [x + 22 * s, cy + 14], [x + 16 * s, cy + 14]], 'pl-wall', true);
        }
        void h;
    }
    function edgeKind(name) {
        var n = String(name).toLowerCase();
        if (n.indexOf('membrane') >= 0) { return 'pin'; }
        if (n.indexOf('fixed') >= 0) { return 'fixed'; }
        if (n.indexOf('guided') >= 0) { return 'guided'; }
        if (n.indexOf('free') === 0 || n === 'free') { return 'free'; }
        return 'ss';
    }

    /* ── A circular or annular plate in section. V: sec, n, load (F, P, L, T), kind, edge [case, name, [outer, inner]], t, a, b,
       ro, along (rows r, y, ...), ymax, r (the point) ── */
    function round(V, box) {
        var W = Math.round(Math.max(280, Math.min(620, box.clientWidth || 520))), P = new Pen();
        var a = V.a, b = V.sec === 3 ? V.b : 0, sc = (W - 120) / (2 * a), cx = W / 2;
        var th = Math.max(7, Math.min(18, V.t * sc)), y0 = 70, yT = y0, yB = y0 + th;
        function X(r) { return cx + r * sc; }
        var outer, inner = 'free', slide = false;
        if (V.sec === 3) { outer = edgeKind(V.edge[2][0]); inner = edgeKind(V.edge[2][1]); }
        else if (V.sec === 5) { outer = edgeKind(V.edge[1]); slide = /slide/.test(V.edge[1]); }
        else { outer = edgeKind(V.edge[1]); }
        /* the deflected middle line, enlarged */
        var amp = 32, ys = [];
        if (V.along) { ys = V.along.map(function (row) { return [row[0], row[1]]; }); }
        else {
            for (var i = 0; i <= 40; i++) { var rr = a * i / 40, u = rr / a; ys.push([rr, V.ymax * (outer === 'fixed' ? Math.pow(1 - u * u, 2) : (1 - u * u) * (1 + 0.3 * (1 - u * u)) / 1.3)]); }
        }
        var ym = Math.max.apply(null, ys.map(function (q) { return Math.abs(q[1]); })) || 1;
        /* plate */
        var tip = 'Plate ' + nl(V.t) + ' ' + C.unit('len') + ' thick';
        if (b > 0) { P.rect(X(-a), yT, (a - b) * sc, th, 'wd-part', tip); P.rect(X(b), yT, (a - b) * sc, th, 'wd-part', tip); }
        else { P.rect(X(-a), yT, 2 * a * sc, th, 'wd-part', tip); }
        P.line(cx, yT - 46, cx, yB + 30, 'wd-axis');
        var mid = (yT + yB) / 2, path = [];
        ys.slice().reverse().forEach(function (q) { path.push([X(-q[0]), mid - q[1] / ym * amp]); });
        ys.forEach(function (q) { path.push([X(q[0]), mid - q[1] / ym * amp]); });
        if (b > 0) {
            P.poly(path.slice(0, ys.length), 'pl-defl'); P.poly(path.slice(ys.length), 'pl-defl');
        } else { P.poly(path, 'pl-defl'); }
        /* supports */
        [-1, 1].forEach(function (s) { support(P, X(s * a), yT, yB, s, outer, slide); });
        if (b > 0 && inner !== 'free') {
            if (inner === 'ss') { [-1, 1].forEach(function (s) { support(P, X(s * b), yT, yB, -s, 'ss'); }); }
            else {
                /* a hub through the hole holds the inner edge */
                var hb = Math.max(6, b * sc - 2);
                P.poly([[cx - hb, yT - 16], [cx + hb, yT - 16], [cx + hb, yB + 26], [cx - hb, yB + 26]], 'pl-wall', true);
                if (inner === 'guided') {
                    P.line(cx - hb + 2, yT - 2, cx - hb + 2, yB + 2, 'pl-gap'); P.line(cx + hb - 2, yT - 2, cx + hb - 2, yB + 2, 'pl-gap');
                    P.arrow(cx - hb - 8, yT - 4, cx - hb - 8, yT - 14); P.arrow(cx - hb - 8, yB + 4, cx - hb - 8, yB + 14);
                }
            }
        }
        /* loads */
        if (V.kind === 1) {
            var r0 = V.sec === 5 ? 0 : Math.max(V.ro, 0);
            if (r0 < a * 0.015) { P.arrow(cx, yT - 46, cx, yT - 3, 'W', [cx + 6, yT - 32, 'start']); }
            else { [-1, 1].forEach(function (s) { P.arrow(X(s * r0), yT - 44, X(s * r0), yT - 3, s > 0 ? 'W' : '', [X(r0) + 6, yT - 30, 'start']); }); }
        } else if (V.kind === 2) {
            var from = V.sec === 5 ? 0 : Math.max(V.ro, b), n = Math.max(3, Math.round((a - from) * sc / 18)), hmax = 34;
            [-1, 1].forEach(function (s) {
                var top = [];
                for (var j = 0; j <= n; j++) {
                    var r = from + (a - from) * j / n, h = V.load === 'L' ? hmax * j / n : hmax;
                    if (h > 4) { P.arrow(X(s * r), yT - 3 - h, X(s * r), yT - 3); }
                    top.push([X(s * r), yT - 3 - h]);
                }
                P.poly(top, 'pl-ptop');
            });
            P.text(X(a) + 6, yT - 32, 'q', 'wd-ltxt');
        } else {
            var f0 = Math.max(V.ro, b);
            [-1, 1].forEach(function (s) {
                var xa = X(s * f0), xb = X(s * a);
                P.rect(Math.min(xa, xb), yT, Math.abs(xb - xa), 2.5, 'pl-cold');
                P.rect(Math.min(xa, xb), yB - 2.5, Math.abs(xb - xa), 2.5, 'pl-hot');
            });
        }
        /* point marker */
        if (V.along) { P.line(X(V.r), yT - 6, X(V.r), yB + 6, 'pl-mark'); }
        /* the thickness and the deflection on the section; the diameters go on the top view */
        P.text(X(a) + 22, (yT + yB) / 2 + 4, C.mm('t ' + nl(V.t)), 'wd-dtxt');
        var label = 'Deflection ' + nl(Math.abs(V.ymax)) + ' ' + C.unit('len');
        P.text(cx + (b > 0 ? b * sc + 8 : 8), mid - (V.ymax < 0 ? -amp - 12 : amp + 4), label, 'pl-dtxt', 'start');
        var yc1 = Math.max(yB + 48, mid + (V.ymax < 0 ? amp + 30 : 0));
        P.text(cx, yc1, V.kind === 1 || V.kind === 2 ? 'Section through the centre' : 'Section through the centre, with the bottom face hotter', V.kind === 1 || V.kind === 2 ? 'pl-vtxt' : 'pl-vtxt pl-vtxt-hot', 'middle');
        /* ── the top view, below: the plate and its hole, the loaded ring or area, with the diameters. The outside diameter is
           dimensioned above it; the hole and the load are named at the sides, their leaders along the centre line ── */
        var R = Math.max(40, Math.min(a * sc, 92, W / 2 - 100)), sp = R / a, rh = b * sp, yD = yc1 + 34, pcy = yD + 16 + R;
        function ring(r1, r2, cls) {
            var arc = function (r) { return 'M' + f(cx - r) + ' ' + f(pcy) + 'A' + f(r) + ' ' + f(r) + ' 0 1 0 ' + f(cx + r) + ' ' + f(pcy) + 'A' + f(r) + ' ' + f(r) + ' 0 1 0 ' + f(cx - r) + ' ' + f(pcy) + 'Z'; };
            P.ext(cx - r2, pcy - r2); P.ext(cx + r2, pcy + r2);
            P.s += '<path d="' + arc(r2) + (r1 > 0.5 ? arc(r1) : '') + '" fill-rule="evenodd" class="' + cls + '"/>';
        }
        ring(rh, R, 'wd-part');
        var from = V.sec === 5 ? 0 : Math.max(V.ro || 0, b);
        if (V.kind === 2) { ring(from * sp, R, 'pl-parea'); }
        else if (V.kind !== 1) { ring(from * sp, R, 'pl-tarea'); }
        P.line(cx - R - 8, pcy, cx + R + 8, pcy, 'wd-axis'); P.line(cx, pcy - R - 8, cx, pcy + R + 8, 'wd-axis');
        /* a leader along the centre line from a name at the side to a circle of radius r */
        function callout(side, r, text, cls) {
            var x0 = cx + side * (R + 12), x1 = cx + side * r, aa = side > 0 ? Math.PI : 0;
            P.line(x0, pcy, x1 + side * 4, pcy, 'wd-dim');
            P.poly([[x1, pcy], [x1 + 7 * Math.cos(aa - 0.4) * -1, pcy + 7 * Math.sin(aa - 0.4)], [x1 + 7 * Math.cos(aa + 0.4) * -1, pcy + 7 * Math.sin(aa + 0.4)]], 'wd-dimhead', true);
            P.text(x0 + side * 4, pcy + 4, text, cls || 'wd-dtxt', side > 0 ? 'start' : 'end');
        }
        if (b > 0) { callout(1, rh, 'Ø' + nl(2 * b) + ' hole'); }
        var r0 = V.sec === 5 ? 0 : Math.max(V.ro || 0, 0);
        if (V.kind === 1) {
            if (r0 * sp > 3) { P.circle(cx, pcy, r0 * sp, 'pl-lring'); callout(-1, r0 * sp, 'W on Ø' + nl(2 * r0), 'pl-ctxt'); }
            else { P.circle(cx, pcy, 3.5, 'pl-lpt'); callout(-1, 3.5, 'W at the centre', 'pl-ctxt'); }
        } else if (V.kind === 2) {
            callout(-1, (from + a) / 2 * sp, from > 0 ? 'q from Ø' + nl(2 * from) : 'q over the whole plate', 'pl-ctxt');
        } else { callout(-1, (from + a) / 2 * sp, from > b ? 'ΔT from Ø' + nl(2 * from) : 'ΔT over the whole plate', 'pl-ctxt pl-ctxt-hot'); }
        /* the outside diameter, its extension lines touching the rim */
        P.dimH(cx - R, cx + R, pcy, yD, 'Ø' + nl(2 * a));
        P.text(cx, pcy + R + 28, 'Top view', 'pl-vtxt', 'middle');
        return P.svg('Plate in section with its supports and loads, and seen from above', W);
    }

    /* edges of a rectangular plate: [top, right, bottom, left] with a along x (top and bottom are long edges) */
    function rectEdges(V) {
        var n = V.n, ss = 'ss', fx = 'fixed', fr = 'free';
        if (V.sec === 4) {
            return { 1: [ss, ss, ss, ss], 2: [ss, ss, ss, ss], 3: [ss, fr, ss, ss], 4: [ss, fx, ss, ss], 5: [ss, ss, fx, ss], 6: [ss, fx, ss, fx], 7: [fx, ss, fx, ss], 8: [fx, fx, fx, fx], 9: [fx, fx, fx, fx] }[n];
        }
        return { 1: [ss, ss, ss, ss], 2: ['riv', 'riv', 'riv', 'riv'], 3: [fx, fx, fx, fx], 4: [fx, fx, fx, fx], 5: [ss, ss, ss, ss], 6: [ss, ss, ss, ss], 7: [fx, fx, fx, fx] }[n];
    }
    function edgeLine(P, x1, y1, x2, y2, kind, nx, ny) {
        if (kind === 'free') { P.line(x1, y1, x2, y2, 'pl-free'); return; }
        if (kind === 'fixed') {
            P.line(x1, y1, x2, y2, 'pl-fixed');
            var len = Math.hypot(x2 - x1, y2 - y1), k = Math.floor(len / 7);
            for (var i = 0; i <= k; i++) { var t = i / Math.max(1, k), x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t; P.line(x, y, x + nx * 7 + ny * 4, y + ny * 7 - nx * 4, 'pl-hatch'); }
            return;
        }
        P.line(x1, y1, x2, y2, 'pl-ss');
        if (kind === 'riv') { var L = Math.hypot(x2 - x1, y2 - y1), m = Math.floor(L / 14); for (var j = 1; j < m; j++) { var u = j / m; P.circle(x1 + (x2 - x1) * u - nx * 4, y1 + (y2 - y1) * u - ny * 4, 1.6, 'pl-rivet'); } }
    }
    /* ── A rectangular plate from above ── */
    function rect(V, box) {
        var W = Math.round(Math.max(280, Math.min(560, box.clientWidth || 480))), P = new Pen();
        var a = V.a, b = V.b, sc = Math.min((W - 90) / a, 230 / b), x0 = 30, y0 = 20, w = a * sc, h = b * sc;
        P.rect(x0, y0, w, h, 'wd-part', 'Plate ' + nl(a) + ' × ' + nl(b) + ' × ' + nl(V.t) + ' ' + C.unit('len'));
        var e = rectEdges(V);
        edgeLine(P, x0, y0, x0 + w, y0, e[0], 0, -1);
        edgeLine(P, x0 + w, y0, x0 + w, y0 + h, e[1], 1, 0);
        edgeLine(P, x0 + w, y0 + h, x0, y0 + h, e[2], 0, 1);
        edgeLine(P, x0, y0 + h, x0, y0, e[3], -1, 0);
        var cx = x0 + w / 2, cy = y0 + h / 2;
        if (V.kind === 1) {
            var rr = Math.max(3, V.ro * sc);
            P.circle(cx, cy, rr, 'pl-loadarea');
            P.text(cx + rr + 4, cy - 4, 'W', 'wd-ltxt');
        } else {
            for (var i = 1; i < 6; i++) { for (var j = 1; j < 4; j++) { P.circle(x0 + w * i / 6, y0 + h * j / 4, 1.8, 'pl-qdot'); } }
            P.text(cx, cy + 4, 'q', 'wd-ltxt', 'middle');
        }
        P.dimH(x0, x0 + w, y0 + h + 10, y0 + h + 26, 'a ' + nl(a));
        P.dimV(y0, y0 + h, x0 + w + 10, x0 + w + 24, 'b ' + nl(b), true);
        return P.svg('Rectangular plate seen from above, with its edges', W);
    }
    function plate(V, box) { return V.sec === 4 || V.sec === 6 ? rect(V, box) : round(V, box); }

    /* ── A rectangular plate cut across its short side, with the enlarged deflection ── */
    function rect2(V, box) {
        var W = Math.round(Math.max(260, Math.min(460, box.clientWidth || 400))), P = new Pen();
        var b = V.b, sc = (W - 100) / b, x0 = 50, th = Math.max(5, Math.min(16, V.t * sc)), yT = 60, yB = yT + th;
        var e = rectEdges(V), left = e[2] === 'riv' ? 'ss' : e[2], right = e[0] === 'riv' ? 'ss' : e[0];
        P.rect(x0, yT, b * sc, th, 'wd-part', 'Section across the short side b');
        support(P, x0, yT, yB, -1, left === 'free' ? 'free' : left);
        support(P, x0 + b * sc, yT, yB, 1, right === 'free' ? 'free' : right);
        var mid = (yT + yB) / 2, amp = 24, pts = [];
        for (var i = 0; i <= 40; i++) {
            var u = i / 40, s = Math.sin(Math.PI * u), shape = left === 'fixed' && right === 'fixed' ? s * s : left === 'fixed' || right === 'fixed' ? s * (left === 'fixed' ? u : 1 - u) * 1.5 + s * 0.4 : s;
            pts.push([x0 + b * sc * u, mid + Math.min(1, shape) * amp * (V.ymax < 0 ? 1 : -1)]);
        }
        P.poly(pts, 'pl-defl');
        if (V.kind === 1) { P.arrow(x0 + b * sc / 2, yT - 40, x0 + b * sc / 2, yT - 3, 'W', [x0 + b * sc / 2 + 6, yT - 28, 'start']); }
        else {
            var n = Math.max(4, Math.round(b * sc / 18));
            for (var j = 0; j <= n; j++) { P.arrow(x0 + b * sc * j / n, yT - 30, x0 + b * sc * j / n, yT - 3); }
            P.line(x0, yT - 30, x0 + b * sc, yT - 30, 'pl-ptop');
            P.text(x0 + b * sc + 6, yT - 26, 'q', 'wd-ltxt');
        }
        P.dimH(x0, x0 + b * sc, yB + 30, yB + 62, 'b ' + nl(b));
        P.text(x0 + b * sc + 22, (yT + yB) / 2 + 4, C.mm('t ' + nl(V.t)), 'wd-dtxt');   /* the thickness, beside the right support as on a round plate */
        P.text(x0 + b * sc / 2, mid + amp + 15, 'Deflection ' + nl(Math.abs(V.ymax)) + ' ' + C.unit('len'), 'pl-dtxt', 'middle');
        P.text(x0 + b * sc / 2, yT - 46, 'Section across the short side', 'wd-small', 'middle');
        return P.svg('Section across the short side of the plate', W);
    }

    /* ── Chart of a value along the radius. o: pts [[x, v]], name, unit, xUnit, mark, sf (a safety factor curve), req ── */
    function nice(lo, hi, n) {
        var span = hi - lo || Math.abs(hi) || 1, raw = span / n, mag = Math.pow(10, Math.floor(Math.log10(raw))), st = [1, 2, 2.5, 5, 10].map(function (k) { return k * mag; }).filter(function (k) { return k >= raw; })[0];
        var a = Math.floor(lo / st) * st, b = Math.ceil(hi / st) * st, out = [];
        for (var v = a; v <= b + st * 1e-6; v += st) { out.push(Math.abs(v) < st * 1e-6 ? 0 : +v.toPrecision(10)); }
        out.step = st;
        return out;
    }
    function lab(v, step) {
        if (v === 0) { return '0'; }
        if (Math.abs(v) >= 1e6) { return v.toExponential(1); }
        var d = Math.max(0, -Math.floor(Math.log10(step) + 1e-9)), m = step / Math.pow(10, Math.floor(Math.log10(step) + 1e-9));
        if (Math.abs(m - 2.5) < 1e-6 && step < 10) { d += 1; }
        return C.num(v, Math.min(d, 8));
    }
    function chart(o, box) {
        var W = Math.round(Math.max(260, Math.min(640, (box.clientWidth || 380) - 4))), H = Math.round(Math.max(210, Math.min(330, W * 0.58))), P = new Pen();
        var L = 52, R = W - 12, T = 16, B = H - 34;
        var pts = o.pts.filter(function (p) { return isFinite(p[1]); });
        var xs = o.pts.map(function (p) { return p[0]; }), xmin = Math.min.apply(null, xs), xmax = Math.max.apply(null, xs);
        var vs = pts.map(function (p) { return p[1]; }).concat((o.pts2 || []).map(function (p) { return p[1]; })), vmin = Math.min(0, Math.min.apply(null, vs)), vmax = Math.max(0, Math.max.apply(null, vs));
        if (o.sf) { var top = Math.max(o.req * 3, Math.min.apply(null, vs) * 3); vmax = Math.min(vmax, top); vmin = 0; vmax = Math.max(vmax, o.req * 1.2); }
        var sp0 = vmax - vmin;                                         /* a rounding speck below or above nought is nought */
        if (vmin < 0 && -vmin < 1e-9 * sp0) { vmin = 0; } if (vmax > 0 && vmax < 1e-9 * sp0) { vmax = 0; }
        if (vmax - vmin < 1e-12) { vmax = vmin + 1; }
        var ticks = nice(vmin, vmax, 4), y0 = ticks[0], y1 = ticks[ticks.length - 1];
        var xt = nice(xmin, xmax, 4).filter(function (v) { return v >= xmin - 1e-9 && v <= xmax + 1e-9; });
        function X(v) { return L + (v - xmin) / (xmax - xmin || 1) * (R - L); }
        function Y(v) { return B - (Math.max(y0, Math.min(y1, v)) - y0) / (y1 - y0) * (B - T); }
        var xn = nice(xmin, xmax, 4);
        ticks.forEach(function (v) { P.line(L, Y(v), R, Y(v), v === 0 ? 'pl-zero' : 'pl-grid'); P.text(L - 5, Y(v) + 4, lab(v, ticks.step), 'pl-ctxt', 'end'); });
        xt.forEach(function (v) { P.line(X(v), B, X(v), B + 4, 'pl-grid'); P.text(X(v), B + 16, lab(v, xn.step), 'pl-ctxt', 'middle'); });
        P.line(L, T, L, B, 'pl-axis'); P.line(L, B, R, B, 'pl-axis');
        if (o.sf) { P.line(L, Y(o.req), R, Y(o.req), 'pl-req'); P.text(R - 2, Y(o.req) - 4, 'Required ' + C.num(o.req, 2), 'pl-ctxt', 'end'); }
        /* a safety factor curve stops where it runs off the top of the chart, rather than running flat along it */
        var segs = [], cur = [], prev = null;
        o.pts.forEach(function (p) {
            var ok = isFinite(p[1]) && (!o.sf || p[1] <= y1);
            if (o.sf && prev && isFinite(prev[1]) && isFinite(p[1]) && (prev[1] > y1) !== (p[1] > y1)) { var u = (y1 - prev[1]) / (p[1] - prev[1]); cur.push([X(prev[0] + u * (p[0] - prev[0])), Y(y1)]); if (!ok) { segs.push(cur); cur = []; } }
            if (ok) { cur.push([X(p[0]), Y(p[1])]); } else if (cur.length) { segs.push(cur); cur = []; }
            prev = p;
        });
        if (cur.length) { segs.push(cur); }
        if (o.pts2) {
            P.poly(o.pts2.map(function (p) { return [X(p[0]), Y(p[1])]; }), 'pl-curve2');
            /* its name above both curves a third of the way along, clear of the point marked and of the grid lines */
            var p2 = o.pts2[Math.round((o.pts2.length - 1) * 0.3)], hw = o.name2.length * 3.1 + 2, tx = X(p2[0]), ty = Infinity;
            [o.pts, o.pts2].forEach(function (ps) {
                for (var q = 1; q < ps.length; q++) {
                    var xa = X(ps[q - 1][0]), xb = X(ps[q][0]);
                    if (isFinite(ps[q][1]) && isFinite(ps[q - 1][1]) && xb >= tx - hw && xa <= tx + hw) { ty = Math.min(ty, Y(ps[q - 1][1]), Y(ps[q][1])); }
                }
            });
            ty = (isFinite(ty) ? ty : Y(p2[1])) - 5;
            ticks.slice().reverse().forEach(function (v) { var gy = Y(v); if (gy > ty - 11 && gy < ty + 3) { ty = gy - 3; } });
            P.text(tx, Math.max(T + 10, ty), o.name2, 'pl-ctxt', 'middle');
        }
        segs.forEach(function (s) { if (s.length > 1) { P.poly(s, 'pl-curve'); } });
        /* the point, with its value read off the curve */
        if (isFinite(o.mark)) {
            var mx = Math.max(xmin, Math.min(xmax, o.mark)), v = NaN;
            for (var i = 1; i < o.pts.length; i++) {
                var p0 = o.pts[i - 1], p1 = o.pts[i];
                if (mx >= p0[0] - 1e-9 && mx <= p1[0] + 1e-9) { v = p0[1] + (p1[1] - p0[1]) * ((mx - p0[0]) / ((p1[0] - p0[0]) || 1)); break; }
            }
            P.line(X(mx), T, X(mx), B, 'pl-mark');
            if (isFinite(v)) { P.circle(X(mx), Y(v), 3.2, 'pl-dot'); }
        }
        P.text(L, T - 5, o.name + (o.unit ? ' (' + o.unit + ')' : ''), 'pl-ctitle');
        P.text((L + R) / 2, H - 4, (o.xName || 'Radius, r') + ' (' + o.xUnit + ')', 'pl-ctxt', 'middle');
        return P.svg(o.name + (o.xName ? ' against ' + o.xName.toLowerCase() : ' along the radius'), W);
    }

    window.PLATEDRAW = { plate: plate, rect2: rect2, chart: chart };
})();
