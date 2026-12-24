/* fastening.js – bolts: tightening torque and preload, the share of each bolt of a group, and the stripping strength of engaged threads; and adhesive joints with the shear
   and peel stress along the overlap. mm, N, MPa, N·mm. Shared code: thread.js for the size of the threads. */
(function () {
    'use strict';
    var PI = Math.PI, IN = 25.4, KSI = 6.894757, T = window.THREAD;

    /* ── Threads ── id, name, size and pitch: ISO coarse and the first fine pitch, UNC and UNF ── */
    var LIST = [];
    if (T) {
        T.ISO_D.forEach(function (d) { if (d < 3 || d > 100) { return; } T.ISO[d].forEach(function (P, i) { if (P && (i === 0 || (i === 1 && T.ISO[d][0]) || (d >= 8 && d <= 36 && i === 2 && T.ISO[d][0]))) { LIST.push({ id: 'M' + d + 'x' + P, n: 'M' + d + (i ? ' × ' + P : ''), d: d, P: P, g: i ? 'Metric fine' : 'Metric coarse' }); } }); });
        ['UNC', 'UNF'].forEach(function (s) { T.SER[s].forEach(function (r) { if (r[1] >= 0.1899 && r[1] <= 4) { LIST.push({ id: s + r[1], n: T.uname(s, r), d: r[1] * IN, P: IN / r[2], D: r[1], t: r[2], u: true, g: s === 'UNC' ? 'Unified coarse, UNC' : 'Unified fine, UNF' }); } }); });
        LIST.sort(function (a, b) { var o = ['Metric coarse', 'Metric fine', 'Unified coarse, UNC', 'Unified fine, UNF']; return o.indexOf(a.g) - o.indexOf(b.g) || a.d - b.d || b.P - a.P; });
        LIST.forEach(function (t) { t.d2 = t.d - 0.6495191 * t.P; t.d3 = t.d - (t.u ? 1.190785 : 1.2268694) * t.P; t.As = T.area(t.d, t.P, t.u); t.ds = Math.sqrt(4 * t.As / PI); });
    }
    function thread(id) { return LIST.filter(function (t) { return t.id === id; })[0] || null; }
    /* limits of size of both threads, 6g and 6H, or 2A and 2B: d the least crest of the bolt, d2 its least pitch diameter, D1 the largest minor diameter of the hole, D2 the largest pitch diameter */
    function limits(t) {
        var r = t.u ? T.unified(t.D, t.t, '2A', '2B', t.D) : T.iso(t.d, t.P, '6g', '6H'), k = t.u ? IN : 1;
        return { d: r.ext.d[0] * k, d2: r.ext.d2[0] * k, D1: r.int.D1[1] * k, D2: r.int.D2[1] * k };
    }

    /* ── Property classes and grades: id, name, then for each range of sizes the largest size in mm, proof strength, yield strength and tensile strength in MPa ── */
    var GRADES = [
        ['4.6', 'ISO 898-1, class 4.6', [[39, 225, 240, 400]]], ['5.6', 'ISO 898-1, class 5.6', [[39, 280, 300, 500]]], ['5.8', 'ISO 898-1, class 5.8', [[39, 380, 420, 520]]], ['6.8', 'ISO 898-1, class 6.8', [[39, 440, 480, 600]]],
        ['8.8', 'ISO 898-1, class 8.8', [[16, 580, 640, 800], [39, 600, 660, 830]]], ['10.9', 'ISO 898-1, class 10.9', [[39, 830, 940, 1040]]], ['12.9', 'ISO 898-1, class 12.9', [[39, 970, 1100, 1220]]],
        ['A2-50', 'ISO 3506-1, A2-50 or A4-50', [[39, 210, 210, 500]]], ['A2-70', 'ISO 3506-1, A2-70 or A4-70', [[24, 450, 450, 700]]], ['A4-80', 'ISO 3506-1, A2-80 or A4-80', [[24, 600, 600, 800]]],
        ['G2', 'SAE J429, grade 2', [[0.75 * IN, 55 * KSI, 57 * KSI, 74 * KSI], [1.5 * IN, 33 * KSI, 36 * KSI, 60 * KSI]]], ['G5', 'SAE J429, grade 5', [[1 * IN, 85 * KSI, 92 * KSI, 120 * KSI], [1.5 * IN, 74 * KSI, 81 * KSI, 105 * KSI]]], ['G8', 'SAE J429, grade 8', [[1.5 * IN, 120 * KSI, 130 * KSI, 150 * KSI]]],
        ['B7', 'ASTM A193 B7', [[2.5 * IN, 105 * KSI, 105 * KSI, 125 * KSI], [4 * IN, 95 * KSI, 95 * KSI, 115 * KSI]]]
    ];
    function grade(id, d) { var g = GRADES.filter(function (q) { return q[0] === id; })[0], i = 0; if (!g) { return null; } while (i < g[2].length - 1 && d > g[2][i][0] + 1e-9) { i++; } var q = g[2][i]; return { name: g[1], Sp: q[1], Re: q[2], Rm: q[3], ok: d <= q[0] + 1e-9, top: q[0] }; }
    /* the bearing face of a hexagon head or nut and its clearance hole: width across flats of ISO 4014 and hole of ISO 273, medium series. Inch sizes: 1.5 d and d + 1/16 in, 1/32 in below 1/2 in */
    var FLATS = { 3: 5.5, 3.5: 6, 4: 7, 5: 8, 6: 10, 7: 11, 8: 13, 10: 16, 12: 18, 14: 21, 16: 24, 18: 27, 20: 30, 22: 34, 24: 36, 27: 41, 30: 46, 33: 50, 36: 55, 39: 60, 42: 65, 45: 70, 48: 75, 52: 80, 56: 85, 60: 90, 64: 95 }, HOLES = { 3: 3.4, 3.5: 3.9, 4: 4.5, 5: 5.5, 6: 6.6, 7: 7.6, 8: 9, 10: 11, 12: 13.5, 14: 15.5, 16: 17.5, 18: 20, 20: 22, 22: 24, 24: 26, 27: 30, 30: 33, 33: 36, 36: 39, 39: 42, 42: 45, 45: 48, 48: 52, 52: 56, 56: 62, 60: 66, 64: 70 };
    function head(t) { return t.u ? { Do: 1.5 * t.d, Dh: t.d + (t.D < 0.499 ? 1 : 2) / 32 * IN } : { Do: 0.95 * (FLATS[t.d] || 1.5 * t.d), Dh: HOLES[t.d] || 1.1 * t.d }; }
    /* friction by the state of the surfaces: id, name, least and greatest coefficient, for the thread and under the head alike */
    var FRICTION = [['moly', 'Class A, solid lubricant or wax on phosphated or plated steel', 0.04, 0.1], ['oil', 'Class B, oil, grease or paste on plain or plated steel', 0.08, 0.16], ['zinc', 'Class C, zinc plated without lubricant, or steel as delivered', 0.14, 0.24], ['ss', 'Class D, stainless steel with oil, or hot dip galvanised', 0.2, 0.35], ['dry', 'Class E, stainless steel or aluminium without lubricant', 0.3, 0.5], ['own', 'Entered values', null, null]];
    /* spread of the tightening tool itself, as a share of the torque */
    var TOOLS = [['tw', 'Torque wrench', 0.05], ['pw', 'Precision power tool', 0.1], ['iw', 'Impact wrench', 0.3], ['own', 'Entered value', null]];

    /* ── Torque and preload ── t: thread, Db: mean bearing diameter, mg, mb: friction in the thread and under the head */
    function factor(t, mg, mb, Db) { var P = t.P / (2 * PI), g = mg * t.d2 / (2 * Math.cos(PI / 6)), b = mb * Db / 2; return { P: P, g: g, b: b, k: P + g + b }; }          /* torque for each newton of preload */
    /* tension with the torsion of the thread torque, spread over the section as it yields */
    function equiv(t, F, mg) { var s = F / t.As, tau = F * (t.P / (2 * PI) + mg * t.d2 / (2 * Math.cos(PI / 6))) / (PI / 12 * Math.pow(t.ds, 3)); return { s: s, tau: tau, v: Math.sqrt(s * s + 3 * tau * tau) }; }
    /* o: t, Do, Dh (outside of the bearing face, hole), mg, mb and their limits mg0, mg1, mb0, mb1, tool (share), by 'T' | 'F', T, F, Sp, Re */
    function torque(o) {
        var r = {}, t = o.t; r.Db = 2 / 3 * (Math.pow(o.Do, 3) - Math.pow(o.Dh, 3)) / (o.Do * o.Do - o.Dh * o.Dh);          /* friction radius of a ring under even pressure */
        r.f = factor(t, o.mg, o.mb, r.Db); r.lo = factor(t, o.mg1, o.mb1, r.Db); r.hi = factor(t, o.mg0, o.mb0, r.Db);
        if (o.by === 'T') { r.T = o.T; r.F = o.T / r.f.k; } else { r.F = o.F; r.T = o.F * r.f.k; }
        r.Fmin = r.T * (1 - o.tool) / r.lo.k; r.Fmax = r.T * (1 + o.tool) / r.hi.k; r.K = r.f.k / t.d; r.alpha = r.Fmax / r.Fmin; r.Fp = o.Sp * t.As; r.u = r.F / r.Fp; r.umax = r.Fmax / r.Fp;
        r.e = equiv(t, r.F, o.mg);
        /* the friction in the thread and under the head can differ, so every pair of their limits is tried at the greatest torque. A lower friction gives more tension and a higher one more torsion */
        r.em = null; [o.mg0, o.mg1].forEach(function (g) { [o.mb0, o.mb1].forEach(function (b) { var F = r.T * (1 + o.tool) / factor(t, g, b, r.Db).k, e = equiv(t, F, g); if (!r.em || e.v > r.em.v * (1 + 1e-12)) { r.em = e; r.em.F = F; r.em.g = g; r.em.b = b; } }); });
        r.uy = r.em.v / o.Re; r.Tp = r.T / r.umax; r.Ty = r.T / r.uy; r.Tm = Math.min(r.Tp, r.Ty); r.Fm = r.F * r.Tm / r.T;          /* the greatest torque for the proof load, for the yield strength and for both, and its mean preload */ r.pb = r.Fmax / (PI / 4 * (o.Do * o.Do - o.Dh * o.Dh)); r.part = [r.f.P / r.f.k, r.f.g / r.f.k, r.f.b / r.f.k]; r.loose = r.F * (-r.f.P + r.f.g + r.f.b);
        return r;
    }

    /* ── A rigid plate that rests on its support and is held by bolts of equal stiffness that only pull. Fz: pull, Mx, My: moments about the origin, box: the plate.
       The lift is w = p + q y + s x. It is zero or more at every corner, and the energy of the bolts less the work of the loads is least. Each set of corners that touch is tried until the forces of the support are all pushes ── */
    function rest(b, Fz, Mx, My, box) {
        var x0 = (box[0] + box[1]) / 2, y0 = (box[2] + box[3]) / 2, c = Math.max(box[1] - box[0], box[3] - box[2]), P = b.map(function (q) { return [1, (q[1] - y0) / c, (q[0] - x0) / c]; }), Q = [[box[0], box[2]], [box[1], box[2]], [box[0], box[3]], [box[1], box[3]]].map(function (q) { return [1, (q[1] - y0) / c, (q[0] - x0) / c]; });
        var f = [Fz, (Mx - Fz * y0) / c, (My - Fz * x0) / c], big = Math.abs(f[0]) + Math.abs(f[1]) + Math.abs(f[2]), K = [0, 1, 2].map(function (i) { return [0, 1, 2].map(function (j) { return P.reduce(function (a, q) { return a + q[i] * q[j]; }, 0); }); });
        if (big < 1e-9) { return { N: b.map(function () { return 0; }), R: 0, at: 'none' }; }
        for (var m = 0; m < 16; m++) {
            var on = [0, 1, 2, 3].filter(function (i) { return m >> i & 1; }), n = on.length, A = [], v = [], i, j, z; if (n > 3) { continue; }
            for (i = 0; i < 3 + n; i++) { A.push([]); v.push(i < 3 ? f[i] : 0); for (j = 0; j < 3 + n; j++) { A[i].push(i < 3 && j < 3 ? K[i][j] : i < 3 ? -Q[on[j - 3]][i] : j < 3 ? -Q[on[i - 3]][j] : 0); } }
            z = solve(A, v); if (!z) { continue; }
            var w = function (q) { return q[0] * z[0] + q[1] * z[1] + q[2] * z[2]; }, R = z.slice(3); if (R.some(function (q) { return q < -1e-7 * big; }) || Q.some(function (q) { return w(q) < -1e-7 * big; })) { continue; }
            var N = P.map(function (q) { var u = w(q); return u < 1e-9 * big ? 0 : u; }), S = R.reduce(function (a, q) { return a + Math.max(0, q); }, 0); return { N: N, R: S, at: !n ? 'none' : N.every(function (q) { return q === 0; }) ? 'face' : n === 1 ? 'corner' : 'edge' };
        }
        return null;
    }
    /* linear equations by elimination, or null without a single solution */
    function solve(A, b) { var n = b.length, i, j, k, p, t, m = 0; A.forEach(function (r) { r.forEach(function (q) { m = Math.max(m, Math.abs(q)); }); }); for (k = 0; k < n; k++) { p = k; for (i = k + 1; i < n; i++) { if (Math.abs(A[i][k]) > Math.abs(A[p][k])) { p = i; } } if (Math.abs(A[p][k]) < 1e-10 * m) { return null; } t = A[k]; A[k] = A[p]; A[p] = t; t = b[k]; b[k] = b[p]; b[p] = t; for (i = k + 1; i < n; i++) { t = A[i][k] / A[k][k]; for (j = k; j < n; j++) { A[i][j] -= t * A[k][j]; } b[i] -= t * b[k]; } } for (k = n - 1; k >= 0; k--) { for (j = k + 1; j < n; j++) { b[k] -= A[k][j] * b[j]; } b[k] /= A[k][k]; } return b; }
    /* the pair of bolts that is closest together: [distance, first, second] */
    function close(b) { var m = [Infinity, 0, 0], i, j, d; for (i = 0; i < b.length; i++) { for (j = i + 1; j < b.length; j++) { d = Math.hypot(b[i][0] - b[j][0], b[i][1] - b[j][1]); if (d < m[0] - 1e-9) { m = [d, i, j]; } } } return m; }

    /* ── A group of bolts ── b: [[x, y] …], all alike. L: Fx, Fy (shear) and Fz (pull) that act at (x, y), and the moments Mx, My (over the axes x and y) and Mz (torsion).
       way 'c': the plate turns about the centroid and its bolts also push. 'e': the plate rests on its support, turns about the edge or corner that is pressed and only pulls on the bolts; box [x0, x1, y0, y1] is the plate ── */
    function group(b, L, way, box) {
        var n = b.length, r = { n: n }, S = function (f) { return b.reduce(function (a, q) { return a + f(q); }, 0); };
        r.x = S(function (q) { return q[0]; }) / n; r.y = S(function (q) { return q[1]; }) / n;
        r.Ix = S(function (q) { return Math.pow(q[1] - r.y, 2); }); r.Iy = S(function (q) { return Math.pow(q[0] - r.x, 2); }); r.Ixy = S(function (q) { return (q[0] - r.x) * (q[1] - r.y); }); r.Ip = r.Ix + r.Iy;
        /* the loads moved to the centroid. A moment Mx pulls on the bolts with a large y, My on those with a large x */
        r.Mx = L.Mx + L.Fz * (L.y - r.y); r.My = L.My + L.Fz * (L.x - r.x); r.Mz = L.Mz + L.Fy * (L.x - r.x) - L.Fx * (L.y - r.y);
        if (r.Ip < 1e-9 && Math.abs(r.Mz) > 1e-6) { return { err: 'One bolt, or bolts in one place, cannot carry the torsional moment.' }; }
        var D = r.Ix * r.Iy - r.Ixy * r.Ixy, flat = D <= 1e-9 * Math.max(1, r.Ip * r.Ip), a = 0, c = 0;
        if (way === 'c') {
            if (!flat) { a = (r.Mx * r.Iy - r.My * r.Ixy) / D; c = (r.My * r.Ix - r.Mx * r.Ixy) / D; }
            else if (r.Ip > 1e-9) {
                /* bolts in one line carry a moment only along that line */
                var ux = Math.sqrt(r.Iy / r.Ip), uy = (r.Ixy < 0 ? -1 : 1) * Math.sqrt(r.Ix / r.Ip), along = r.Mx * uy + r.My * ux, across = r.Mx * ux - r.My * uy; if (Math.abs(across) > 1e-6 * Math.max(1, Math.abs(r.Mx) + Math.abs(r.My))) { return { err: 'Bolts in one line cannot carry a moment across that line.' }; }
                a = along / r.Ip * uy; c = along / r.Ip * ux;
            } else if (Math.abs(r.Mx) + Math.abs(r.My) > 1e-6) { return { err: 'Bolts in one place cannot carry an overturning moment.' }; }
        }
        r.b = b.map(function (q, i) {
            var dx = q[0] - r.x, dy = q[1] - r.y, vx = L.Fx / n, vy = L.Fy / n; if (r.Ip > 1e-9) { vx -= r.Mz * dy / r.Ip; vy += r.Mz * dx / r.Ip; }
            var t = L.Fz / n; if (way === 'c') { t += a * dy + c * dx; }
            return { i: i, x: q[0], y: q[1], vx: vx, vy: vy, V: Math.hypot(vx, vy), N: t };
        });
        if (way === 'e') {
            var e = rest(b, L.Fz, r.Mx + L.Fz * r.y, r.My + L.Fz * r.x, box); if (!e) { return { err: 'The loads tip the plate over. Bolts at the edge of the plate, or in one line, cannot hold it.' }; }
            r.b.forEach(function (q, i) { q.N = e.N[i]; }); r.R = e.R; r.at = e.at;
        }
        return r;
    }
    /* the use of a bolt of tensile stress area As and shear area Av with the allowable stresses ft and fv */
    function use(q, As, Av, ft, fv) { var s = Math.max(0, q.N) / As, t = q.V / Av; return { s: s, t: t, ut: s / ft, uv: t / fv, u: Math.sqrt(s * s / ft / ft + t * t / fv / fv) }; }

    /* ── Thread engagement ── shear areas of both threads for each millimetre of engagement, with the least material the tolerances allow ── */
    function areas(t) { var m = limits(t), c = 1 / Math.sqrt(3); return { m: m, e: PI / t.P * m.D1 * (t.P / 2 + c * (m.d2 - m.D1)), i: PI / t.P * m.d * (t.P / 2 + c * (m.d - m.D2)) }; }
    /* the loss of strength as the threads bend, by the ratio of the strengths of nut and bolt thread */
    function bend(R) { return { e: R <= 1 ? 0.897 : R >= 2.2 ? 1.187 : 5.594 - 13.682 * R + 14.107 * R * R - 6.057 * R * R * R + 0.9353 * R * R * R * R, i: R >= 1 ? 0.897 : R <= 0.4 ? 0.728 + 1.769 * 0.4 - 2.896 * 0.16 + 1.296 * 0.064 : 0.728 + 1.769 * R - 2.896 * R * R + 1.296 * R * R * R }; }
    /* o: t, L (engagement), Rb, Rn (tensile strength of bolt and tapped part), kb, kn (shear ÷ tensile strength), soft (count the bending of the threads), sf, F (load, or null for the strength of the bolt), lost (pitches that carry nothing) */
    function strip(o) {
        var r = {}, a = areas(o.t); r.a = a; r.Le = Math.max(0, o.L - o.lost * o.t.P); r.R = o.Rn * o.kn * a.i / (o.Rb * o.kb * a.e); r.c = o.soft ? bend(r.R) : { e: 1, i: 1 };
        r.qe = o.Rb * o.kb * a.e * r.c.e; r.qi = o.Rn * o.kn * a.i * r.c.i;                                                       /* strength for each millimetre */
        r.Fe = r.qe * r.Le; r.Fi = r.qi * r.Le; r.Fb = o.Rb * o.t.As; r.min = Math.min(r.Fb, r.Fe, r.Fi); r.by = r.min === r.Fb ? 'bolt' : r.Fe <= r.Fi ? 'ext' : 'int';
        r.need = (o.F === null ? r.Fb : o.F) * o.sf; r.Lbolt = r.Fb * o.sf / Math.min(r.qe, r.qi) + o.lost * o.t.P; r.Lneed = r.need / Math.min(r.qe, r.qi) + o.lost * o.t.P; r.sf = r.min / (o.F === null ? r.Fb : o.F); r.sfs = Math.min(r.Fe, r.Fi) / (o.F === null ? r.Fb : o.F);
        r.ok = o.F === null ? Math.min(r.Fe, r.Fi) >= r.Fb * o.sf * (1 - 1e-9) : r.min >= r.need * (1 - 1e-9); return r;
    }

    window.FASTENING = { LIST: LIST, thread: thread, limits: limits, GRADES: GRADES, grade: grade, head: head, FRICTION: FRICTION, TOOLS: TOOLS, factor: factor, equiv: equiv, torque: torque, group: group, rest: rest, close: close, use: use, areas: areas, bend: bend, strip: strip };
})();
