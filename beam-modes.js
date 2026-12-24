/* beam-modes.js – bending modes of a straight beam of one section with point masses on it: Euler–Bernoulli beam elements with their
   consistent masses, a node at every mass, and the lowest modes of the inverse problem by Jacobi rotation. Its drawings too.
   SI units: N·m², kg/m, kg, m, Hz. Shared code: vibration.js, section-draw.js. */
(function () {
    'use strict';
    var PI = Math.PI, D = window.SECDRAW, V = window.VIBRATION;
    /* the two ends: 0 free, 1 pinned, 2 fixed */
    var ENDS = { cant: [2, 0], pin: [1, 1], fix: [2, 2], prop: [2, 1], free: [0, 0] };

    /* eigenvalues and vectors of a symmetric matrix */
    function jacobi(A) {
        var n = A.length, Q = A.map(function (r, i) { return r.map(function (x, j) { return i === j ? 1 : 0; }); }), i, j, k, s, sm, t, c, th, tau, g, h;
        for (s = 0; s < 60; s++) {
            sm = 0; for (i = 0; i < n; i++) { for (j = i + 1; j < n; j++) { sm += Math.abs(A[i][j]) / Math.sqrt(Math.abs(A[i][i] * A[j][j]) || 1e-300); } }
            if (sm < 1e-11 * n) { break; }
            for (i = 0; i < n - 1; i++) {
                for (j = i + 1; j < n; j++) {
                    if (Math.abs(A[i][j]) <= 1e-17 * Math.sqrt(Math.abs(A[i][i] * A[j][j]))) { continue; }
                    th = (A[j][j] - A[i][i]) / (2 * A[i][j]); t = (th >= 0 ? 1 : -1) / (Math.abs(th) + Math.sqrt(th * th + 1)); c = 1 / Math.sqrt(t * t + 1); s = +s; var sn = t * c; tau = sn / (1 + c); h = t * A[i][j];
                    A[i][i] -= h; A[j][j] += h; A[i][j] = 0;
                    for (k = 0; k < i; k++) { g = A[k][i]; h = A[k][j]; A[k][i] = g - sn * (h + g * tau); A[k][j] = h + sn * (g - h * tau); }
                    for (k = i + 1; k < j; k++) { g = A[i][k]; h = A[k][j]; A[i][k] = g - sn * (h + g * tau); A[k][j] = h + sn * (g - h * tau); }
                    for (k = j + 1; k < n; k++) { g = A[i][k]; h = A[j][k]; A[i][k] = g - sn * (h + g * tau); A[j][k] = h + sn * (g - h * tau); }
                    for (k = 0; k < n; k++) { g = Q[k][i]; h = Q[k][j]; Q[k][i] = g - sn * (h + g * tau); Q[k][j] = h + sn * (g - h * tau); }
                }
            }
        }
        return { d: A.map(function (r, i) { return r[i]; }), Q: Q };
    }
    /* o: sup, L (m), EI (N·m²), q (kg/m), masses [[x m, kg], …], n modes */
    function solve(o) {
        var ends = ENDS[o.sup], rm = o.q * o.L, P = [0, 1], M = {}, i, j, k, e, N = 44;
        /* a node at each mass, the heaviest first. A mass closer than a fifth of an element to a node already there gets none, as a very short element spoils the numbers: it is spread over the element that holds it, by the element's own shape functions */
        var loose = [];
        o.masses.filter(function (p) { return p[1] > 0; }).sort(function (a, b) { return b[1] - a[1]; }).forEach(function (p) { var x = Math.min(1, Math.max(0, p[0] / o.L)), hit = P.filter(function (y) { return Math.abs(y - x) < 1e-9; })[0]; if (hit === undefined && P.some(function (y) { return Math.abs(y - x) < 0.2 / N; })) { loose.push([x, p[1] / rm]); return; } if (hit === undefined) { P.push(x); hit = x; } M[hit] = (M[hit] || 0) + p[1] / rm; });
        P.sort(function (a, b) { return a - b; });
        var X = [0]; for (i = 1; i < P.length; i++) { k = Math.max(1, Math.ceil((P[i] - P[i - 1]) * N - 1e-9)); for (j = 1; j <= k; j++) { X.push(j === k ? P[i] : P[i - 1] + (P[i] - P[i - 1]) * j / k); } }
        var nd = 2 * X.length, K = [], G = []; for (i = 0; i < nd; i++) { K.push(new Array(nd).fill(0)); G.push(new Array(nd).fill(0)); }
        /* everything over EI, L and the mass of the bare beam, so ω² = λ EI ÷ (q L⁴) */
        for (e = 0; e < X.length - 1; e++) {
            var h = X[e + 1] - X[e], a = 1 / (h * h * h), b = h / 420;
            var ke = [[12 * a, 6 * h * a, -12 * a, 6 * h * a], [6 * h * a, 4 * h * h * a, -6 * h * a, 2 * h * h * a], [-12 * a, -6 * h * a, 12 * a, -6 * h * a], [6 * h * a, 2 * h * h * a, -6 * h * a, 4 * h * h * a]];
            var me = [[156 * b, 22 * h * b, 54 * b, -13 * h * b], [22 * h * b, 4 * h * h * b, 13 * h * b, -3 * h * h * b], [54 * b, 13 * h * b, 156 * b, -22 * h * b], [-13 * h * b, -3 * h * h * b, -22 * h * b, 4 * h * h * b]];
            for (i = 0; i < 4; i++) { for (j = 0; j < 4; j++) { K[2 * e + i][2 * e + j] += ke[i][j]; G[2 * e + i][2 * e + j] += me[i][j]; } }
        }
        X.forEach(function (x, i) { if (M[x]) { G[2 * i][2 * i] += M[x]; } });
        loose.forEach(function (p) {
            var e = 0; while (e < X.length - 2 && p[0] > X[e + 1]) { e++; } var h = X[e + 1] - X[e], q = (p[0] - X[e]) / h, q2 = q * q, q3 = q2 * q, w = [1 - 3 * q2 + 2 * q3, h * (q - 2 * q2 + q3), 3 * q2 - 2 * q3, h * (q3 - q2)], i, j;
            for (i = 0; i < 4; i++) { for (j = 0; j < 4; j++) { G[2 * e + i][2 * e + j] += p[1] * w[i] * w[j]; } }
        });
        var held = {}; if (ends[0] > 0) { held[0] = 1; } if (ends[0] > 1) { held[1] = 1; } if (ends[1] > 0) { held[nd - 2] = 1; } if (ends[1] > 1) { held[nd - 1] = 1; }
        var ix = []; for (i = 0; i < nd; i++) { if (!held[i]) { ix.push(i); } }
        var n = ix.length, sh = o.sup === 'free' ? 1 : 0, Kr = ix.map(function (p) { return ix.map(function (q) { return K[p][q] + sh * G[p][q]; }); }), Mr = ix.map(function (p) { return ix.map(function (q) { return G[p][q]; }); });
        /* K = R Rᵀ, then the greatest eigenvalues of R⁻¹ M R⁻ᵀ belong to the lowest modes */
        var R = Kr.map(function (r) { return r.map(function () { return 0; }); });
        for (i = 0; i < n; i++) { for (j = 0; j <= i; j++) { var s = Kr[i][j]; for (k = 0; k < j; k++) { s -= R[i][k] * R[j][k]; } R[i][j] = i === j ? Math.sqrt(s) : s / R[j][j]; } }
        function low(c) { var y = [], i, k, s; for (i = 0; i < n; i++) { s = c[i]; for (k = 0; k < i; k++) { s -= R[i][k] * y[k]; } y.push(s / R[i][i]); } return y; }
        var Y = []; for (j = 0; j < n; j++) { Y.push(low(Mr.map(function (r) { return r[j]; }))); }                 /* columns of R⁻¹ M, as rows here */
        var A = []; for (i = 0; i < n; i++) { A.push(low(Y.map(function (c) { return c[i]; }))); }
        for (i = 0; i < n; i++) { for (j = 0; j < i; j++) { A[i][j] = A[j][i] = (A[i][j] + A[j][i]) / 2; } }
        var J = jacobi(A), ord = J.d.map(function (d, i) { return i; }).sort(function (a, b) { return J.d[b] - J.d[a]; }), w0 = Math.sqrt(o.EI / (o.q * Math.pow(o.L, 4))), out = [], tot = 1; for (k in M) { tot += M[k]; } loose.forEach(function (p) { tot += p[1]; });
        ord.slice(sh ? 2 : 0, (sh ? 2 : 0) + o.n).forEach(function (c) {
            var lam = 1 / J.d[c] - sh, u = new Array(n), i, k, s; if (!(lam > 0)) { return; }
            for (i = n - 1; i >= 0; i--) { s = J.Q[i][c]; for (k = i + 1; k < n; k++) { s -= R[k][i] * u[k]; } u[i] = s / R[i][i]; }
            var U = new Array(nd).fill(0); ix.forEach(function (p, i) { U[p] = u[i]; });
            /* the shape between the nodes from the element's own curve */
            var pts = [], big = 0, e, t; for (e = 0; e < X.length - 1; e++) { var h = X[e + 1] - X[e], ns = 4; for (t = 0; t < ns + (e === X.length - 2 ? 1 : 0); t++) { var q = t / ns, q2 = q * q, q3 = q2 * q, y = (1 - 3 * q2 + 2 * q3) * U[2 * e] + h * (q - 2 * q2 + q3) * U[2 * e + 1] + (3 * q2 - 2 * q3) * U[2 * e + 2] + h * (q3 - q2) * U[2 * e + 3]; pts.push([X[e] + h * q, y]); if (Math.abs(y) > Math.abs(big)) { big = y; } } }
            pts = pts.map(function (p) { return [p[0], p[1] / big]; });
            var nodes = []; for (i = 1; i < pts.length; i++) { if (pts[i][1] * pts[i - 1][1] < 0 && Math.abs(pts[i][1] - pts[i - 1][1]) > 1e-9) { var x = pts[i - 1][0] - pts[i - 1][1] * (pts[i][0] - pts[i - 1][0]) / (pts[i][1] - pts[i - 1][1]); if (x > 1e-4 && x < 1 - 1e-4) { nodes.push(x); } } }
            out.push({ lam: lam, bl: Math.pow(lam, 0.25), w: Math.sqrt(lam) * w0, f: Math.sqrt(lam) * w0 / (2 * PI), pts: pts, nodes: nodes });
        });
        return { modes: out, w0: w0, mb: rm, mt: rm * tot };
    }
    /* the lowest modes beside each excitation. ex: [[Hz, multiple], …], mar the least gap as a share of the natural frequency */
    function compare(modes, ex, mar) {
        var out = [];
        ex.forEach(function (q, i) { for (var k = 1; k <= q[1]; k++) { var f = q[0] * k, b = null; modes.forEach(function (m, j) { var d = Math.abs(f - m.f) / m.f; if (!b || d < b.d) { b = { d: d, j: j, s: f > m.f ? 1 : -1 }; } }); out.push({ i: i, k: k, f: f, mode: b.j, gap: b.d, side: b.s, bad: b.d < mar }); } });
        return out;
    }

    /* ── Drawings ── */
    /* V: sup, L, masses [[share, text]], shape pts, W, lab {L}, xs [texts] */
    function beam(V_) {
        var P = new D.Pen(), W = 360, ends = ENDS[V_.sup], y0 = 0, h = 5, i, amp = 34;
        function X(x) { return x * W; }
        if (V_.pts) { P.poly(V_.pts.map(function (p) { return [X(p[0]), y0 - amp * p[1]]; }), 'vi-dash', true); }
        P.box(0, -h, W, h, 'wd-part');
        [[0, ends[0], -1], [W, ends[1], 1]].forEach(function (e) {
            if (e[1] === 2) { P.line(e[0], -26, e[0], 26, 'hy-fixed'); for (var y = -26; y < 24; y += 8) { P.line(e[0], y + 8, e[0] + 7 * e[2], y, 'hy-hatch'); } }
            if (e[1] === 1) { P.poly([[e[0], h], [e[0] - 9, h + 15], [e[0] + 9, h + 15]], 'sd-hub'); V.ground(P, e[0] - 14, e[0] + 14, h + 15); }
        });
        var big = Math.max.apply(null, V_.masses.map(function (m) { return m[2]; }).concat([1e-9])), used = [];
        V_.masses.slice().sort(function (a, b) { return a[0] - b[0]; }).forEach(function (m) {
            var s = 9 + 7 * Math.pow(m[2] / big, 1 / 3), x = X(m[0]); P.box(x - s, -h - 2 * s, x + s, -h, 'hy-mass');
            var w = D.width(m[1]), k = 0; while (used.some(function (u) { return u[2] === k && Math.abs(u[0] - x) < (u[1] + w) / 2 + 8; })) { k++; } used.push([x, w, k]); P.label(x, -h - 2 * 16 - 8 - 15 * k, m[1], null, 'middle');
        });
        var yb = amp + 14, k = 0; V_.masses.slice().sort(function (a, b) { return a[0] - b[0]; }).forEach(function (m) { if (m[0] > 1e-6 && m[0] < 1 - 1e-6) { P.dimH(0, X(m[0]), [h + (ends[0] ? 26 : 4), h + 2], yb + 20 * k, m[3]); k++; } });
        P.dimH(0, W, [h + (ends[0] ? 26 : 4), h + (ends[1] ? 26 : 4)], yb + 20 * k, V_.lab.L);
        return P.svg('The beam with its supports and masses', V_.W);
    }
    /* natural frequencies as bars from the axis, with the band to keep clear of, and the excitations as lines. V: W, modes [f], ex [[f, bad, text]], mar, lab f(v), name */
    function map(V_) {
        var P = new D.Pen(), W = V_.W - 24, H = 150, L = 8, top = Math.max.apply(null, V_.modes.concat(V_.ex.map(function (e) { return e[0]; }))), lo = Math.min.apply(null, V_.modes.concat(V_.ex.map(function (e) { return e[0]; }))), a = Math.log10(lo / 1.5), b = Math.log10(top * 1.5);
        function X(f) { return L + (Math.log10(f) - a) / (b - a) * (W - L); }
        P.ext(0, -34); P.ext(W + 6, H + 30);
        var last = -99;
        V_.modes.forEach(function (f, i) {
            var hit = V_.ex.some(function (e) { return Math.abs(e[0] - f) < V_.mar * f; });
            if (V_.ex.length) { P.box(X(f * (1 - V_.mar)), 0, X(f * (1 + V_.mar)), H, hit ? 'vi-bad' : 'vi-band'); }
            P.line(X(f), 0, X(f), H, 'sl-c1'); if (X(f) - last >= (i < 9 ? 14 : 20) || i === 0) { P.label(X(f), -6, String(i + 1), null, 'middle'); last = X(f); }      /* a number that would touch the one before is left out */
        });
        V_.ex.forEach(function (e) { P.line(X(e[0]), H * 0.35, X(e[0]), H, e[1] ? 'vi-exbad' : 'vi-ex'); P.circle(X(e[0]), H * 0.35, 3, e[1] ? 'pl-dot' : 'vi-point', e[2]); });
        P.line(L, H, W, H, 'pl-axis');
        for (var d = Math.floor(a); d <= Math.ceil(b); d++) { [1, 2, 5].forEach(function (m) { var v = m * Math.pow(10, d), x = X(v); if (x >= L && x <= W && (b - a < 1.6 || m === 1 || (b - a < 3 && m !== 2 && W > 330))) { P.line(x, H, x, H + 4, 'pl-grid'); P.label(x, H + 16, V_.lab(v), 'pl-ctxt', 'middle'); } }); }
        P.label(L, -22, 'Mode', 'pl-ctitle'); P.label((L + W) / 2, H + 30, V_.name, 'pl-ctxt', 'middle');
        return P.svg('Natural frequencies and excitations', V_.W);
    }
    window.BEAMMODES = { ENDS: ENDS, solve: solve, compare: compare, beam: beam, map: map };
})();
