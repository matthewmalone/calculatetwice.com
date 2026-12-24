/* mohr.js – states of stress and strain: principal values and directions, planes at any angle, Mohr's circles, the stressed element and the strain gauge rosette. MPa, µε, degrees.
   Shared code: section-draw.js. */
(function () {
    'use strict';
    var PI = Math.PI, DEG = 180 / PI, D = window.SECDRAW;
    /* the principal values of a symmetric tensor [xx, yy, zz, xy, yz, zx], largest first, with their directions (Jacobi rotations) */
    function eigen(s) {
        var A = [[s[0], s[3], s[5]], [s[3], s[1], s[4]], [s[5], s[4], s[2]]], V = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], n, p, q, k, big = Math.max.apply(null, s.map(Math.abs)) || 1;
        for (n = 0; n < 60; n++) {
            p = 0; q = 1; if (Math.abs(A[0][2]) > Math.abs(A[p][q])) { q = 2; } if (Math.abs(A[1][2]) > Math.abs(A[p][q])) { p = 1; q = 2; }
            if (Math.abs(A[p][q]) < 1e-14 * big) { break; }
            var h = (A[q][q] - A[p][p]) / (2 * A[p][q]), t = (h >= 0 ? 1 : -1) / (Math.abs(h) + Math.sqrt(h * h + 1)), c = 1 / Math.sqrt(t * t + 1), w = t * c, a, b;
            for (k = 0; k < 3; k++) { a = A[k][p]; b = A[k][q]; A[k][p] = c * a - w * b; A[k][q] = w * a + c * b; } for (k = 0; k < 3; k++) { a = A[p][k]; b = A[q][k]; A[p][k] = c * a - w * b; A[q][k] = w * a + c * b; } for (k = 0; k < 3; k++) { a = V[k][p]; b = V[k][q]; V[k][p] = c * a - w * b; V[k][q] = w * a + c * b; }
        }
        var r = [0, 1, 2].map(function (i) { var v = [V[0][i], V[1][i], V[2][i]], m = Math.abs(v[0]) > 1e-9 ? v[0] : Math.abs(v[1]) > 1e-9 ? v[1] : v[2]; return { s: A[i][i], v: v.map(function (x) { x = m < 0 ? -x : x; return Math.abs(x) < 1e-12 ? 0 : x; }) }; });
        return r.sort(function (a, b) { return b.s - a.s; });
    }
    /* the values that follow from a state of stress */
    function values(s) {
        var e = eigen(s), a = e[0].s, b = e[1].s, c = e[2].s, m = (a + b + c) / 3, z = 1e-12 * (Math.abs(a) + Math.abs(b) + Math.abs(c));
        [e[0], e[1], e[2]].forEach(function (q) { if (Math.abs(q.s) < z) { q.s = 0; } });
        return { e: e, s1: e[0].s, s2: e[1].s, s3: e[2].s, tmax: (a - c) / 2, mises: Math.sqrt(((a - b) * (a - b) + (b - c) * (b - c) + (c - a) * (c - a)) / 2), tresca: a - c, hyd: m, I1: a + b + c, I2: a * b + b * c + c * a, I3: a * b * c, J2: ((a - b) * (a - b) + (b - c) * (b - c) + (c - a) * (c - a)) / 6 };
    }
    /* a safety factor against its limit: 1 above it, 0 on it, −1 below it */
    function level(n) { return n === null ? null : Math.abs(n - 1) <= 1e-6 ? 0 : n > 1 ? 1 : -1; }
    /* in the plane: the state on axes turned anticlockwise by the angle t in degrees */
    function turn(x, y, xy, t) { var c = Math.cos(2 * t / DEG), s = Math.sin(2 * t / DEG), m = (x + y) / 2, d = (x - y) / 2; return { x: m + d * c + xy * s, y: m - d * c - xy * s, xy: -d * s + xy * c }; }
    /* the circle in the plane: middle, radius, the angle to the larger principal value and to the greatest shear, both in degrees */
    function plane(x, y, xy) { var m = (x + y) / 2, d = (x - y) / 2, R = Math.hypot(d, xy), tp = R > 1e-12 * (Math.abs(x) + Math.abs(y) + 1e-9) ? Math.atan2(xy, d) / 2 * DEG : 0, ts = tp - 45; if (ts <= -90) { ts += 180; } return { c: m, R: R, a: m + R, b: m - R, tp: tp, ts: ts }; }
    /* the stresses on the plane with the normal n (any length) */
    function on(s, n) { var l = Math.hypot(n[0], n[1], n[2]), u = n.map(function (x) { return x / l; }), t = [s[0] * u[0] + s[3] * u[1] + s[5] * u[2], s[3] * u[0] + s[1] * u[1] + s[4] * u[2], s[5] * u[0] + s[4] * u[1] + s[2] * u[2]], sn = t[0] * u[0] + t[1] * u[1] + t[2] * u[2], T = Math.hypot(t[0], t[1], t[2]); return { n: u, t: t, T: T, s: sn, tau: Math.hypot(t[0] - sn * u[0], t[1] - sn * u[1], t[2] - sn * u[2]) }; }      /* the shear is the length of the part of the stress that lies in the plane */
    /* the normal of a plane that has the normal stress s and the shear stress t, in the directions e of eigen(), or null outside the circles */
    function normal(e, s, t) {
        var a = e[0].s, b = e[1].s, c = e[2].s, q; if (!(a - b > 1e-9 && b - c > 1e-9)) { return null; }
        q = [(t * t + (s - b) * (s - c)) / ((a - b) * (a - c)), (t * t + (s - c) * (s - a)) / ((b - c) * (b - a)), (t * t + (s - a) * (s - b)) / ((c - a) * (c - b))]; if (q.some(function (x) { return x < -1e-6; })) { return null; } q = q.map(function (x) { return Math.sqrt(Math.max(0, x)); });
        return [0, 1, 2].map(function (i) { return q[0] * e[0].v[i] + q[1] * e[1].v[i] + q[2] * e[2].v[i]; });
    }
    /* ── The rosette ── three gauges at the angles th (degrees) with the readings r (µε), Kt transverse sensitivity as a share and v0 Poisson's ratio of the gauge calibration */
    function rosette(th, r, Kt, v0) {
        var M = th.map(function (t) { var c = Math.cos(t / DEG), s = Math.sin(t / DEG), q = 1 - v0 * Kt; return [(c * c + Kt * s * s) / q, (s * s + Kt * c * c) / q, (1 - Kt) * s * c / q]; });
        function det(m) { return m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]); }
        var d = det(M); if (Math.abs(d) < 0.02) { return null; }
        var x = [0, 1, 2].map(function (j) { return det(M.map(function (row, i) { var q = row.slice(); q[j] = r[i]; return q; })) / d; }); return { x: x[0], y: x[1], g: x[2], det: d };
    }
    /* ── Drawings ── */
    /* puts names beside points: the first free place of several round each point, away from the middle of the circle */
    function Names(P) { this.P = P; this.used = []; }
    Names.prototype.block = function (x0, y0, x1, y1) { this.used.push([x0, y0, x1, y1]); };
    /* a line that no name may cross */
    Names.prototype.wire = function (x0, y0, x1, y1) { var n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 6)), i; for (i = 0; i <= n; i++) { var x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; this.block(x - 1.5, y - 1.5, x + 1.5, y + 1.5); } };
    Names.prototype.ring = function (cx, r) { var n = Math.max(12, Math.ceil(r)), i; for (i = 0; i < n; i++) { var a = 2 * PI * i / n; this.block(cx + r * Math.cos(a) - 1.5, r * Math.sin(a) - 1.5, cx + r * Math.cos(a) + 1.5, r * Math.sin(a) + 1.5); } };
    Names.prototype.put = function (x, y, a, t, cls) {
        var w = D.width(t), me = this, best = null, i, j;
        for (j = 0; j < 6 && !best; j++) { for (i = 0; i < 17 && !best; i++) { var g = a + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.3, r = 8 + 6 * j, cx = x + Math.cos(g) * (r + w / 2 * Math.abs(Math.cos(g))), cy = y + Math.sin(g) * (r + 6), b = [cx - w / 2 - 2, cy - 7, cx + w / 2 + 2, cy + 7]; if (!me.used.some(function (u) { return b[0] < u[2] && b[2] > u[0] && b[1] < u[3] && b[3] > u[1]; })) { best = [cx, cy, b]; } } }
        if (!best) { return; } this.used.push(best[2]); this.P.label(best[0], best[1] + 4, t, cls || 'wd-dtxt cd-bg', 'middle');
    };
    /* Mohr's circles. The shear axis points down, so that an angle on the element and twice the angle on the circle turn the same way. V: circles [[lo, hi, cls]], fill (three circles with the field between them),
       pts [{ s, t, name, cls, tip }], rays [[s, t, cls]], half (upper half only), W, sn and tn names of the axes, zero (the shear axis is drawn at 0 when it is near) */
    function circles(V) {
        var P = new D.Pen(), N = new Names(P), lo = Math.min.apply(null, V.circles.map(function (c) { return c[0]; })), hi = Math.max.apply(null, V.circles.map(function (c) { return c[1]; })), R = Math.max((hi - lo) / 2, 1e-9 + 1e-6 * Math.abs(hi)), k = 118 / R, c0 = (lo + hi) / 2, near = lo <= 0 && hi >= 0 || Math.min(Math.abs(lo), Math.abs(hi)) < 0.9 * R, xa = -118 - 34, xb = 118 + 40;
        function X(s) { return (s - c0) * k; }
        if (near) { xa = Math.min(xa, X(0) - 22); xb = Math.max(xb, X(0) + 22); }
        if (V.fill) { V.circles.forEach(function (c, i) { P.circle(X((c[0] + c[1]) / 2), 0, (c[1] - c[0]) / 2 * k, i ? 'mc-hole' : 'mc-field', c[3]); }); } else { V.circles.forEach(function (c) { P.circle(X((c[0] + c[1]) / 2), 0, (c[1] - c[0]) / 2 * k, c[2] || 'mc-circle', c[3]); }); }
        P.line(xa, 0, xb, 0, 'pl-axis'); P.poly([[xb + 6, 0], [xb - 2, -3.5], [xb - 2, 3.5]], 'mc-head'); P.label(xb + 10, 4, V.sn); N.block(xb - 2, -8, xb + 30, 8);
        if (near) { P.line(X(0), -132, X(0), 132, 'pl-axis'); P.poly([[X(0), 139], [X(0) - 3.5, 131], [X(0) + 3.5, 131]], 'mc-head'); P.label(X(0) + 7, 142, V.tn); N.block(X(0) - 4, 126, X(0) + 34, 146); }
        N.wire(xa, 0, xb + 6, 0); if (near) { N.wire(X(0), -132, X(0), 139); } V.circles.forEach(function (c) { N.ring(X((c[0] + c[1]) / 2), (c[1] - c[0]) / 2 * k); });
        (V.rays || []).forEach(function (r) { P.line(X(r[0]), r[1] * k, X(r[2]), r[3] * k, r[4]); N.wire(X(r[0]), r[1] * k, X(r[2]), r[3] * k); });
        V.pts.forEach(function (p) { N.block(X(p.s) - 4, p.t * k - 4, X(p.s) + 4, p.t * k + 4); });
        V.pts.forEach(function (p) { P.circle(X(p.s), p.t * k, p.r || 4, p.cls || 'pl-dot', p.tip); if (p.name) { N.put(X(p.s), p.t * k, p.a === undefined ? Math.atan2(p.t * k || 0.01, X(p.s) - X(p.m === undefined ? c0 : p.m)) : p.a, p.name); } });
        return P.svg(V.title || "Mohr's circle", V.W).replace('<svg ', '<svg data-m="' + c0 + ',' + k + '" ' + (V.pick ? 'class="st-pick" ' : ''));
    }
    /* the normal and shear stress under a click, or null */
    function at(el, ev) { var g = el.querySelector('svg[data-m]'); if (!g) { return null; } var m = g.getAttribute('data-m').split(',').map(Number), b = g.getBoundingClientRect(), v = g.viewBox.baseVal, q = v.width / b.width; return { s: (v.x + (ev.clientX - b.left) * q) / m[1] + m[0], t: (v.y + (ev.clientY - b.top) * q) / m[1] }; }
    function arrow(P, x1, y1, x2, y2, cls) { var a = Math.atan2(y2 - y1, x2 - x1), h = 7, w = 0.42; P.line(x1, y1, x2 - Math.cos(a) * 4, y2 - Math.sin(a) * 4, cls || 'wd-load'); P.poly([[x2, y2], [x2 - h * Math.cos(a - w), y2 - h * Math.sin(a - w)], [x2 - h * Math.cos(a + w), y2 - h * Math.sin(a + w)]], cls === 'mc-shear' ? 'mc-shhead' : 'wd-loadhead'); }
    /* a square element turned anticlockwise by t degrees with its stresses. V: t, x, y, xy, big (the stress of the longest arrow), name, lab(v), W */
    function element(V) {
        var P = new D.Pen(), N = new Names(P), a = 34, g = -V.t / DEG, u = [Math.cos(g), Math.sin(g)], v = [Math.sin(g), -Math.cos(g)], big = V.big || 1, z = 1e-6 * big; function pt(p, q) { return [u[0] * p + v[0] * q, u[1] * p + v[1] * q]; }
        P.line(-a - 52, 0, a + 52, 0, 'wd-axis'); P.line(0, -a - 52, 0, a + 52, 'wd-axis'); P.poly([pt(a, a), pt(-a, a), pt(-a, -a), pt(a, -a)], 'mc-elem');
        P.label(0, 4, V.name, 'wd-dtxt cd-bg', 'middle'); N.wire(-a - 52, 0, a + 52, 0); N.wire(0, -a - 52, 0, a + 52);
        var late = [];
        [[1, V.x, u, v], [-1, V.x, u, v], [1, V.y, v, u], [-1, V.y, v, u]].forEach(function (q, i) {
            var s = q[0], n = q[2], w = q[3], l = 13 + 17 * Math.min(1, Math.abs(q[1]) / big), f = a + 14; function p(d, e) { return [n[0] * d * s + w[0] * e, n[1] * d * s + w[1] * e]; }
            if (Math.abs(q[1]) > z) { var A = p(f, 0), B = p(f + l, 0); if (q[1] > 0) { arrow(P, A[0], A[1], B[0], B[1]); } else { arrow(P, B[0], B[1], A[0], A[1]); } N.wire(A[0], A[1], B[0], B[1]); if (s > 0) { late.push([B[0], B[1], Math.atan2(B[1], B[0]), V.lab(q[1]), 'wd-ltxt cd-bg']); } }
            if (Math.abs(V.xy) > z) { var e = 25 * s * (V.xy > 0 ? 1 : -1), C = p(a + 6, -e), E = p(a + 6, e), G = p(a + 6, -25); arrow(P, C[0], C[1], E[0], E[1], 'mc-shear'); N.wire(C[0], C[1], E[0], E[1]); if (i === 0) { late.push([G[0], G[1], Math.atan2(G[1], G[0]), 'τ ' + V.lab(Math.abs(V.xy)), 'mc-shtxt cd-bg']); } }
        });
        [pt(a, a), pt(-a, a), pt(-a, -a), pt(a, -a)].forEach(function (c, i, Z) { var d = Z[(i + 1) % 4]; N.wire(c[0], c[1], d[0], d[1]); }); late.forEach(function (q) { N.put(q[0], q[1], q[2], q[3], q[4]); });
        return P.svg('The element with its stresses, ' + V.name, V.W);
    }
    /* a point of the space seen along (1, 1, 0.8): x to the lower left, y to the right, z up */
    function iso(p) { return [(-0.78 * p[0] + 0.86 * p[1]), (0.42 * p[0] + 0.36 * p[1] - 0.92 * p[2])]; }
    /* a cube with the stresses on the three faces in sight. V: s, big, lab, W */
    function cube(V) {
        var P = new D.Pen(), N = new Names(P), a = 40, z = 1e-6 * V.big; function q(x, y, w) { var r = iso([x, y, w]); return [r[0], r[1]]; }
        [[[a, -a, -a], [a, a, -a], [a, a, a], [a, -a, a]], [[-a, a, -a], [a, a, -a], [a, a, a], [-a, a, a]], [[-a, -a, a], [a, -a, a], [a, a, a], [-a, a, a]]].forEach(function (f, i) { P.poly(f.map(function (p) { return q(p[0], p[1], p[2]); }), i === 2 ? 'mc-top' : i ? 'mc-side' : 'mc-elem'); });
        var ax = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], T = [[V.s[0], V.s[3], V.s[5]], [V.s[3], V.s[1], V.s[4]], [V.s[5], V.s[4], V.s[2]]], nm = 'xyz';
        ax.forEach(function (n, i) {
            var s = T[i][i], l = 20 + 22 * Math.min(1, Math.abs(s) / V.big), A = q(n[0] * (a + 4), n[1] * (a + 4), n[2] * (a + 4)), B = q(n[0] * (a + 4 + l), n[1] * (a + 4 + l), n[2] * (a + 4 + l)), g = Math.atan2(B[1] - A[1], B[0] - A[0]);
            if (Math.abs(s) > z) { if (s > 0) { arrow(P, A[0], A[1], B[0], B[1]); } else { arrow(P, B[0], B[1], A[0], A[1]); } } N.put(B[0], B[1], g, 'σ' + nm[i] + ' ' + V.lab(s), 'wd-ltxt cd-bg');
            ax.forEach(function (m, j) { if (j === i || Math.abs(T[i][j]) <= z) { return; } var h = (T[i][j] > 0 ? 1 : -1) * 0.55 * a, o = 0.62 * a, k = 3 - i - j, c = ax[k], C = [0, 1, 2].map(function (r) { return n[r] * a + c[r] * -o; }), S = [0, 1, 2].map(function (r) { return C[r] + m[r] * -h; }), E = [0, 1, 2].map(function (r) { return C[r] + m[r] * h; }), p = q(S[0], S[1], S[2]), e = q(E[0], E[1], E[2]); arrow(P, p[0], p[1], e[0], e[1], 'mc-shear'); });
        });
        return P.svg('The element with its stresses in space', V.W);
    }
    /* the principal directions in the axes x, y and z. V: e of eigen(), lab, W */
    function triad(V) {
        var P = new D.Pen(), N = new Names(P), L = 74; ['x', 'y', 'z'].forEach(function (n, i) { var p = [0, 0, 0]; p[i] = L; var q = iso(p); P.line(0, 0, q[0], q[1], 'wd-axis'); N.put(q[0], q[1], Math.atan2(q[1], q[0]), n); });
        V.e.forEach(function (r, i) { var q = iso(r.v.map(function (x) { return x * L; })), l = Math.hypot(q[0], q[1]); P.line(-q[0], -q[1], 0, 0, 'mc-dir' + (i + 1) + ' mc-back'); if (l > 6) { arrow(P, 0, 0, q[0], q[1], 'mc-dir' + (i + 1)); } N.put(q[0], q[1], Math.atan2(q[1], q[0]), 'σ' + (i + 1) + ' ' + V.lab(r.s)); }); P.circle(0, 0, 2.5, 'oc-dot');
        return P.svg('The principal directions', V.W);
    }
    /* a rosette: the grids of the gauges at their angles, and the principal directions. V: th, names, tp (degrees or null), W */
    function gauges(V) {
        var P = new D.Pen(), N = new Names(P), R = 74, span = 0; P.line(-112, 0, 112, 0, 'wd-axis'); P.line(0, 96, 0, -112, 'wd-axis'); P.label(116, 4, 'x'); P.label(0, -117, 'y', null, 'middle'); N.block(100, -8, 126, 8); N.block(-8, -128, 8, -108); N.wire(-112, 0, 112, 0); N.wire(0, 96, 0, -112);
        if (V.tp !== null) { [[V.tp, 'mc-dir1', V.n1], [V.tp + 90, 'mc-dir2', V.n2]].forEach(function (q) { var a = -q[0] / DEG, c = Math.cos(a), s = Math.sin(a); P.line(-96 * c, -96 * s, 96 * c, 96 * s, q[1]); N.wire(-96 * c, -96 * s, 96 * c, 96 * s); N.block(96 * c - 3, 96 * s - 3, 96 * c + 3, 96 * s + 3); N.put(96 * c, 96 * s, Math.atan2(s, c), q[2]); }); }
        V.th.forEach(function (t, i) {
            var a = -t / DEG, c = Math.cos(a), s = Math.sin(a), n = [-s, c], o = 54, l = 17, w = 9, j, q = []; function p(d, e) { return [c * d + n[0] * e, s * d + n[1] * e]; }
            P.poly([p(o - l - 7, -w - 4), p(o + l + 7, -w - 4), p(o + l + 7, w + 4), p(o - l - 7, w + 4)], 'mc-pad', false, 'Gauge ' + V.names[i]);
            for (j = 0; j <= 6; j++) { var e = -w + 2 * w * j / 6; q.push(p(j % 2 ? o + l : o - l, e), p(j % 2 ? o - l : o + l, e)); } P.poly(q, 'mc-grid', true); var m = p(o + l + 7, 0); N.block(p(o, 0)[0] - 20, p(o, 0)[1] - 20, p(o, 0)[0] + 20, p(o, 0)[1] + 20); N.put(m[0], m[1], a, V.names[i]);
        });
        return P.svg('The gauges of the rosette and the principal directions', V.W);
    }
    window.MOHR = { level: level, eigen: eigen, values: values, turn: turn, plane: plane, on: on, normal: normal, rosette: rosette, circles: circles, at: at, element: element, cube: cube, triad: triad, gauges: gauges, DEG: DEG };
})();
