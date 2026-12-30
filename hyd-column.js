/* hyd-column.js – a hydraulic cylinder as a column in steps, barrel then rod or stages, under an axial load: the critical load, and the
   bending with its own weight, the play in the guides, an initial bow and an offset of the load. Each step is cut into beam elements with their
   stiffness and the part the axial load takes from it. SI units: m, N, N·m², rad. */
(function () {
    'use strict';
    var PI = Math.PI, HB = 3;                                                      /* half the band of the equations */
    /* the symmetric band matrix as rows of 2 HB + 1 places, the diagonal in the middle */
    function band(n) { var a = [], i; for (i = 0; i < n; i++) { a.push([0, 0, 0, 0, 0, 0, 0]); } return a; }
    /* solves A x = b by elimination without exchanges. Returns null when a pivot is not above zero: the load is at or over the critical load */
    function solve(A, b) {
        var n = b.length, a = A.map(function (r) { return r.slice(); }), x = b.slice(), i, k, j, f;
        for (i = 0; i < n; i++) {
            if (!(a[i][HB] > 0)) { return null; }
            for (k = 1; k <= HB && i + k < n; k++) { f = a[i + k][HB - k] / a[i][HB]; if (f) { for (j = 0; j <= HB; j++) { a[i + k][HB - k + j] -= f * a[i][HB + j]; } x[i + k] -= f * x[i]; } }
        }
        for (i = n - 1; i >= 0; i--) { for (k = 1; k <= HB && i + k < n; k++) { x[i] -= a[i][HB + k] * x[i + k]; } x[i] /= a[i][HB]; }
        return x;
    }
    /* segs: [{ L, EI, w (load across, N/m), k (kink at the start of the step, rad), c (turn of the step in its guides for each unit of moment, rad/(N·m)) }]. The turn is put in a short soft element. base: pin or wall. end: pin (guided, turns), fixed (guided, held), free */
    function build(segs, base, end) {
        var el = [], i, k, n, L = 0, per;
        segs = segs.filter(function (s) { return s.L > 1e-9; });
        segs.forEach(function (s) { L += s.L; });
        segs.forEach(function (s, q) {
            per = Math.max(6, Math.ceil(24 * s.L / L)); var h = s.c ? s.L / per / 50 : 0; if (h) { el.push({ L: h, EI: h / (s.c + h / s.EI), w: s.w || 0, k: s.k || 0, s: q }); } for (i = 0; i < per; i++) { el.push({ L: (s.L - h) / per, EI: s.EI, w: s.w || 0, k: i || h ? 0 : s.k || 0, s: q }); }
        });
        n = 2 * (el.length + 1);
        var fix = {}; fix[0] = true; if (base === 'wall') { fix[1] = true; } if (end !== 'free') { fix[n - 2] = true; } if (end === 'fixed') { fix[n - 1] = true; }
        var ix = [], m = 0; for (k = 0; k < n; k++) { ix.push(fix[k] ? -1 : m++); }
        return { el: el, ix: ix, m: m, L: L, segs: segs, loose: base === 'pin' && end === 'free' };
    }
    function ke(e) { var L = e.L, c = e.EI / (L * L * L); return [[12 * c, 6 * L * c, -12 * c, 6 * L * c], [6 * L * c, 4 * L * L * c, -6 * L * c, 2 * L * L * c], [-12 * c, -6 * L * c, 12 * c, -6 * L * c], [6 * L * c, 2 * L * L * c, -6 * L * c, 4 * L * L * c]]; }
    function kg(e) { var L = e.L, c = 1 / (30 * L); return [[36 * c, 3 * L * c, -36 * c, 3 * L * c], [3 * L * c, 4 * L * L * c, -3 * L * c, -L * L * c], [-36 * c, -3 * L * c, 36 * c, -3 * L * c], [3 * L * c, -L * L * c, -3 * L * c, 4 * L * L * c]]; }
    function matrix(B, f) {
        var M = band(B.m);
        B.el.forEach(function (e, j) { var q = f(e), a, b, r, c; for (a = 0; a < 4; a++) { r = B.ix[2 * j + a]; if (r < 0) { continue; } for (b = 0; b < 4; b++) { c = B.ix[2 * j + b]; if (c >= 0) { M[r][HB + c - r] += q[a][b]; } } } });
        return M;
    }
    function times(M, x) { return M.map(function (r, i) { var s = 0, k; for (k = -HB; k <= HB; k++) { if (i + k >= 0 && i + k < x.length) { s += r[HB + k] * x[i + k]; } } return s; }); }
    /* the critical load by inverse iteration, for a column that is straight and weightless */
    function critical(segs, base, end) {
        var B = build(segs, base, end); if (B.loose) { return 0; }
        var K = matrix(B, ke), G = matrix(B, kg), x = [], lam = 0, i, y, Gy, Ky, a, b, l, s;
        for (i = 0; i < B.m; i++) { x.push(1 + 0.37 * ((i * 7) % 5)); }
        for (var it = 0; it < 200; it++) {
            y = solve(K, times(G, x)); if (!y) { return 0; }
            Gy = times(G, y); Ky = times(K, y); a = b = s = 0;
            for (i = 0; i < B.m; i++) { a += y[i] * Ky[i]; b += y[i] * Gy[i]; s = Math.max(s, Math.abs(y[i])); }
            l = a / b; x = y.map(function (v) { return v / s; }); if (Math.abs(l - lam) < 1e-11 * l) { return l; } lam = l;
        }
        return lam;
    }
    /* the deflection and the slope at every node of a line that is held in a wall and guided at its end, with the shape it buckles to and the greatest deflection bow */
    function shape(B, end, bow) {
        var q = 4.493409457909064, z = 2 * Math.atan(q), top = q * (1 - Math.cos(z)) + Math.sin(z) - z, x = 0, r = [];
        function at(u) { return end === 'fixed' ? [bow * (1 - Math.cos(2 * PI * u)) / 2, bow * PI * Math.sin(2 * PI * u) / B.L] : [bow * (q * (1 - Math.cos(q * u)) + Math.sin(q * u) - q * u) / top, bow * q * (q * Math.sin(q * u) + Math.cos(q * u) - 1) / top / B.L]; }
        r.push(at(0)); B.el.forEach(function (e) { x += e.L; r.push(at(x / B.L)); }); return r;
    }
    /* the bending under the axial load P. o: e (offset of the load at the ends), bow (greatest initial bow over the length), and the weight and the kinks of
       the steps. The offset, the bow and the kinks can lie either way, so the moments of the four causes are added at every point as if each lay the worst way.
       Returns the largest moment in each step, the largest deflection and the deflected line, or null when P is not below the critical load */
    function bend(segs, base, end, P, o) {
        var B = build(segs, base, end); if (B.loose) { return null; }
        var n = B.ix.length, c0 = -8 * (o.bow || 0) / (B.L * B.L), nE = B.el.length, sumM = [], sumY = [], i;
        function kt(e) { var a = ke(e), b = kg(e), p, q; for (p = 0; p < 4; p++) { for (q = 0; q < 4; q++) { a[p][q] -= P * b[p][q]; } } return a; }
        var T = B.el.map(kt), A = matrix(B, kt); if (!solve(A, B.ix.filter(function (q) { return q >= 0; }).map(function () { return 0; }))) { return null; }
        for (i = 0; i <= nE; i++) { sumM.push([0, 0]); sumY.push(0); }
        /* the line under one load. Returns the moments at both ends of every element and the deflections, or null without a load */
        function line(load) {
            var f = [], add = [], any = false, k, p, q, mo = [], y = [0]; for (k = 0; k < n; k++) { f.push(0); }
            if (load) { B.el.forEach(function (e, z) { var r = load(e, z); add.push(r); if (r) { any = true; for (p = 0; p < 4; p++) { f[2 * z + p] += r[p]; } } }); }
            else if (o.e) { any = true; f[1] += P * o.e; f[n - 1] -= (end === 'free' ? -1 : 1) * P * o.e; }
            if (!any) { return null; }
            var x = solve(A, f.filter(function (v, z) { return B.ix[z] >= 0; })), u = B.ix.map(function (z) { return z < 0 ? 0 : x[z]; });
            for (k = 0; k < nE; k++) {
                var r1 = 0, r3 = 0; for (q = 0; q < 4; q++) { r1 += T[k][1][q] * u[2 * k + q]; r3 += T[k][3][q] * u[2 * k + q]; }
                if (add[k]) { r1 -= add[k][1]; r3 -= add[k][3]; }
                mo.push([r1, r3]); y.push(u[2 * k + 2]);
            }
            return { m: mo, y: y };
        }
        function add(q, c) { if (q) { q.m.forEach(function (r, k) { sumM[k][1] += c * Math.abs(r[0]); sumM[k + 1][0] += c * Math.abs(r[1]); }); q.y.forEach(function (v, k) { sumY[k] += c * Math.abs(v); }); } }
        add(line(function (e) { var g = e.w * e.L, m = g * e.L / 12; return e.w ? [g / 2, m, g / 2, -m] : null; }), 1);
        /* the bow is free of stress before the load. Between mountings that hold the line at more places than needed it has the shape that fits them */
        var held = base === 'wall' && end !== 'free' && o.bow ? shape(B, end, o.bow) : null;
        add(line(function (e, k) { return held ? kg(e).map(function (r) { return P * (r[0] * held[k][0] + r[1] * held[k][1] + r[2] * held[k + 1][0] + r[3] * held[k + 1][1]); }) : c0 ? [0, -e.EI * c0, 0, e.EI * c0] : null; }), 1); add(line(null), 1);
        /* the play. Where the axial load presses the guide against its stop, the play is used up in full. Where the mountings hold the line straight, only the other
           loads use the play, at most as far as the moment in the guide falls to zero */
        B.el.map(function (e, z) { return e.k ? { z: z, M: sumM[z][1] } : null; }).filter(Boolean).forEach(function (h) {
            var q = line(function (e, k) { return k === h.z ? T[k].map(function (r) { return -r[1] * e.k; }) : null; }), r = q.m[h.z][0] * (B.el[h.z].k > 0 ? 1 : -1); add(q, r > 0 ? Math.min(1, h.M / r) : 1);
        });
        var M = B.segs.map(function () { return 0; }), at = 0, pts = [[0, 0]];
        B.el.forEach(function (e, k) { M[e.s] = Math.max(M[e.s], sumM[k][1], sumM[k + 1][0]); at += e.L; pts.push([at, sumY[k + 1]]); });
        return { M: M, y: Math.max.apply(null, sumY), pts: pts };
    }
    window.HYDCOL = { critical: critical, bend: bend };
})();
