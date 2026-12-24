/* thread-draw.js – drawings for the thread, tap drill, gauge and position pages: the profile of a thread and its mate, the size over
   wires, tolerance zones, the planes of a taper pipe thread, the lead of a thread, a tapped hole, gauges and a position zone.
   Shared code: calc-core.js, fluid-power-ui.js for the pen, tool-draw.js for bolts, taps, drills and helical threads. */
(function () {
    'use strict';
    var U = window.HUI, C = window.CORE, T = window.TOOLDRAW, PI = Math.PI;
    if (!U || !C || !T) { return; }
    function r1(v) { return +(+v).toFixed(2); }
    function cl(x, a, b) { return Math.max(a, Math.min(b, x)); }
    function out(W, H, P, t) { return U.svg(Math.round(W), Math.round(H), P, t); }
    function lab(P, x, y, t, anchor, cls) { P.text(x, y, t, (cls || 'wd-dtxt') + ' cd-bg', anchor); }
    function line(a, close) { return a.map(function (p, i) { return (i ? 'L' : 'M') + r1(p[0]) + ' ' + r1(p[1]); }).join('') + (close ? 'Z' : ''); }
    /* corners given as [x, y, radius], rounded, as a list of points */
    function round(v) {
        var o = [], i, j;
        for (i = 0; i < v.length; i++) {
            var p = v[i], a = v[i - 1], b = v[i + 1]; if (!a || !b || !(p[2] > 0)) { o.push([p[0], p[1]]); continue; }
            var ux = a[0] - p[0], uy = a[1] - p[1], vx = b[0] - p[0], vy = b[1] - p[1], lu = Math.hypot(ux, uy) || 1, lv = Math.hypot(vx, vy) || 1; ux /= lu; uy /= lu; vx /= lv; vy /= lv;
            var c = cl(ux * vx + uy * vy, -1, 1), h = Math.acos(c) / 2, L = Math.min(p[2] / Math.tan(h), lu * 0.999, lv * 0.999), R = L * Math.tan(h), bx = ux + vx, by = uy + vy, lb = Math.hypot(bx, by) || 1, m = R / Math.sin(h), cx = p[0] + bx / lb * m, cy = p[1] + by / lb * m;
            var g0 = Math.atan2(p[1] + uy * L - cy, p[0] + ux * L - cx), g1 = Math.atan2(p[1] + vy * L - cy, p[0] + vx * L - cx), d = g1 - g0; while (d > PI) { d -= 2 * PI; } while (d < -PI) { d += 2 * PI; }
            for (j = 0; j <= 8; j++) { o.push([cx + R * Math.cos(g0 + d * j / 8), cy + R * Math.sin(g0 + d * j / 8)]); }
        }
        return o;
    }
    /* the edge of a thread from x0 to x1. g: P, aR and aL (angles of the flanks right and left of an external crest), r2 its pitch radius,
       hi and lo the radii of its upper and lower flats, Rh and Rl the radii there. An external crest stands at x = 0, P, 2 P … */
    function edge(g, x0, x1) {
        var v = [], k, P = g.P, tr = Math.tan(g.aR), tl = Math.tan(g.aL), q = function (r) { return g.r2 - r; }, w = g.w === undefined ? P / 4 : g.w;
        for (k = Math.floor(x0 / P) - 1; k <= Math.ceil(x1 / P) + 1; k++) { v.push([k * P - w - q(g.lo) * tl, g.lo, g.Rl], [k * P - w - q(g.hi) * tl, g.hi, g.Rh], [k * P + w + q(g.hi) * tr, g.hi, g.Rh], [k * P + w + q(g.lo) * tr, g.lo, g.Rl]); }
        /* where the flanks meet before a flat, its two corners fall on their crossing */
        for (k = 0; k < v.length - 1; k++) { if (v[k + 1][0] < v[k][0]) { v[k][0] = v[k + 1][0] = (v[k][0] + v[k + 1][0]) / 2; } }
        var o = round(v), c = [], i;
        function at(a, b, x) { return [x, a[1] + (b[1] - a[1]) * (x - a[0]) / ((b[0] - a[0]) || 1)]; }
        for (i = 0; i < o.length; i++) { var a = o[i], b = o[i + 1]; if (a[0] >= x0 && a[0] <= x1) { c.push(a); } if (b) { if (a[0] < x0 && b[0] > x0) { c.push(at(a, b, x0)); } if (a[0] < x1 && b[0] > x1) { c.push(at(a, b, x1)); } } }
        return c;
    }

    /* ── The profile of a thread and its mate. o: W, ext and int (as for edge), levels [[radius, text]], tP, tA (angles, one or two), bolt: the part itself beside it, a bolt in its nut with the detail marked ── */
    function profile(o) {
        var W0 = Math.round(o.W), side = o.bolt && W0 >= 560, xb = side ? 176 : 0, yb = o.bolt && !side ? 124 : 0, W = W0 - xb, P = new U.Pen(), e = o.ext, n = o.int, p = e.P, rt = Math.max.apply(null, o.levels.map(function (l) { return C.tl(l[1]); })) + 18, lt = 14, hi = n.hi + 0.42 * p, lo = e.lo - 0.36 * p, wx = W - rt - lt;
        var k = Math.min(wx / (2.55 * p), 250 / (hi - lo)), N = wx / k / p, x0 = -0.62 * p, x1 = x0 + Math.min(N, 3.6) * p, top = 34 + yb, H = top + (hi - lo) * k + 14, ox = xb + lt + Math.max(0, (wx - (x1 - x0) * k) / 2);
        function X(x) { return ox + (x - x0) * k; } function Y(r) { return top + (hi - r) * k; } function S(a) { return a.map(function (q) { return [X(q[0]), Y(q[1])]; }); }
        if (o.bolt) { joint(P, side, side ? 92 : W0 / 2, side ? (Y(hi) + Y(lo)) / 2 : 58, [[X(x0), Y(hi)], [side ? X(x0) : X(x1), side ? Y(lo) : Y(hi)]]); }
        P.path(line([[X(x0), Y(hi)]].concat(S(edge(n, x0, x1)), [[X(x1), Y(hi)]]), true), 'wd-part');
        P.path(line([[X(x0), Y(lo)]].concat(S(edge(e, x0, x1)), [[X(x1), Y(lo)]]), true), 'mk-on');
        /* the diameters as lines across, named on the right */
        var last = -99, L = o.levels.slice().sort(function (a, b) { return b[0] - a[0]; }), ys = [];
        L.forEach(function (l) { var y = Y(l[0]), ty = Math.max(y + 4, last + 14); last = ty; ys.push([y, ty, l[1]]); });
        var over = last - (H - 4); if (over > 0) { ys.forEach(function (q, i) { q[1] = Math.min(q[1], H - 4 - 14 * (ys.length - 1 - i)); }); }
        ys.forEach(function (q) { P.line(X(x0) - 4, q[0], X(x1) + 4, q[0], 'th-level'); if (Math.abs(q[1] - 4 - q[0]) > 3) { P.line(X(x1) + 4, q[0], X(x1) + 11, q[1] - 4, 'th-level'); } lab(P, X(x1) + 13, q[1], q[2]); });
        /* the pitch above, from one groove of the external thread to the next */
        var g0 = p / 2, ya = top - 12; if (g0 + p > x1) { g0 -= p; } P.ext(X(g0), Y(hi) - 2, X(g0), ya - 4); P.ext(X(g0 + p), Y(hi) - 2, X(g0 + p), ya - 4); P.dimH(X(g0), X(g0 + p), ya, o.tP);
        /* the flank angles in the tooth of the internal thread */
        var c0 = g0 - p / 2 + p / 2, base = e.r2 - (p / 2) / (Math.tan(e.aR) + Math.tan(e.aL) || 1e9), R, ap;
        if (e.aR + e.aL > 0.02) {
            ap = [c0 - p / 2 + (e.w === undefined ? p / 4 : e.w) + (e.r2 - base) * Math.tan(e.aR), base]; R = Math.min(hi - 0.13 * p - base, (n.hi - base) + 0.2 * p);
            var A = [ap[0] - R * Math.sin(e.aR), base + R * Math.cos(e.aR)], B = [ap[0] + R * Math.sin(e.aL), base + R * Math.cos(e.aL)], rr = R * k, f = function (g, m) { return [ap[0] + m * Math.sin(g), base + m * Math.cos(g)]; };
            [-e.aR, e.aL].forEach(function (g) { var a = f(g, (n.hi - base) / Math.cos(g) * 0.98), b = f(g, R + 0.05 * p); if ((R + 0.05 * p) > (n.hi - base) / Math.cos(g)) { P.line(X(a[0]), Y(a[1]), X(b[0]), Y(b[1]), 'th-level'); } });
            if (o.tA.length > 1) { var T = f(0, R + 0.05 * p); P.line(X(ap[0]), Y(base + 0.55 * (R)), X(T[0]), Y(T[1]), 'th-level'); }
            P.path('M' + r1(X(A[0])) + ' ' + r1(Y(A[1])) + 'A' + r1(rr) + ' ' + r1(rr) + ' 0 0 1 ' + r1(X(B[0])) + ' ' + r1(Y(B[1])), 'wd-dimarc');
            if (o.tA.length > 1) { var M1 = f(-0.52 * e.aR, R - 0.02 * p); P.text(X(M1[0]), Y(M1[1]) + 15, o.tA[0], 'wd-gtxt', 'middle'); P.text(X(B[0]) + 5, Y(B[1]) + 4, o.tA[1], 'wd-gtxt'); }
            else { P.text(X(ap[0]), Y(base + R) + 15, o.tA[0], 'wd-gtxt', 'middle'); }
        }
        return out(W0, H, P, o.bolt ? 'A bolt in its nut, and the profile of the two threads' : 'The profile of the external and the internal thread');
    }
    /* a bolt in its nut, cut open, with a circle where the profile is taken and lines to its corners c. up: the bolt stands on its thread */
    function joint(P, up, x, y, c) {
        var L = 176, k = 20, m = up ? function (u, v) { return [x + v, y - (L - k) / 2 + u]; } : function (u, v) { return [x - (L - k) / 2 + u, y + v]; }, r = 21, rc = 16.6, s = 39, n0 = 104, n1 = 142, f = m((n0 + n1) / 2, up ? 19 : -19);
        [-1, 1].forEach(function (q) { T.poly(P, m, [[n0, q * s], [n0, q * rc], [n1, q * rc], [n1, q * s]], 'wd-part'); });
        T.bolt(P, m, { r: r, rc: rc, p: 10, k: k, s: s, us: 48, L: L - k });
        var a = m(-k - 6, 0), b = m(L - k + 6, 0); P.line(a[0], a[1], b[0], b[1], 'wd-axis');
        c.forEach(function (q, i) { var g = Math.atan2(q[1] - f[1], q[0] - f[0]) + (i ? 1 : -1) * (up ? 1.1 : 1.35) * (up ? 1 : i ? -1 : -1); P.line(f[0] + 12 * Math.cos(g), f[1] + 12 * Math.sin(g), q[0], q[1], 'mc-lead'); }); P.circle(f[0], f[1], 12, 'mc-ring');
    }

    /* ── The size over three wires between the faces of a micrometer. o: W, ext, w wire diameter (mm), L offset of the lower side, t { M, w, d2 } ── */
    function wires(o) {
        var W = Math.round(o.W), P = new U.Pen(), e = o.ext, p = e.P, k = Math.min(58, (W - 130) / 4.2) / p, N = 4, x0 = -0.75 * p, x1 = x0 + N * p, core = 70, face = 30, yo = face + 12 + Math.max(0, (o.rw + o.w / 2 - e.hi) * k), y1 = yo + (e.hi - e.lo) * k + core, H, ox = Math.max(20, (W - N * p * k - 84) / 2, C.tl(o.t.w) + 24 - (1.25 * p - 0.36 * o.w) * k);
        function X(x) { return ox + (x - x0) * k; } function Y(r) { return yo + (e.hi - r) * k; } function B(r) { return y1 + (r - e.lo) * k; }
        var a = edge(e, x0, x1), b = edge(e, x0 + p / 2, x1 + p / 2).map(function (q) { return [q[0] - p / 2, q[1]]; }), g = p / 2, up = [g, g + p], lo = [p], r = o.w / 2 * k, yt = Y(o.rw) - r, yb = B(o.rw) + r, xd = X(x1) + 34;
        /* the faces of the spindle and the anvil */
        var fa = X(up[0]) - 0.3 * r, fb = X(up[1]) + 0.3 * r, fm = (fa + fb) / 2, fw = (fb - fa) / 2; [[yt, -1], [yb, 1]].forEach(function (q) { P.rect(fm - fw, q[1] < 0 ? q[0] - face + 6 : q[0], 2 * fw, face - 6, 'hy-steel'); });
        P.path(line(a.map(function (q) { return [X(q[0]), Y(q[1])]; }).concat(b.map(function (q) { return [X(q[0]), B(q[1])]; }).reverse()), true), 'wd-part');
        P.line(X(x0) - 8, (yo + B(e.hi)) / 2, X(x1) + 8, (yo + B(e.hi)) / 2, 'wd-axis');
        up.forEach(function (x) { P.circle(X(x), Y(o.rw), r, 'mk-on'); }); lo.forEach(function (x) { P.circle(X(x), B(o.rw), r, 'mk-on'); });
        P.ext(fm + fw + 3, yt, xd + 4, yt); P.ext(fm + fw + 3, yb, xd + 4, yb); P.dimV(xd, yt, yb, o.t.M, 1);
        /* the wire named on the left */
        var xl = X(up[0]) - r * 0.71, yl = Y(o.rw) - r * 0.71; P.line(xl, yl, xl - 14, yl - 12, 'wd-dim'); lab(P, xl - 17, yl - 11, o.t.w, 'end');
        H = yb + face + 10; return out(W, H, P, 'Three wires in the grooves of the thread, between the faces of a micrometer');
    }

    /* ── Tolerance zones beside the basic size. o: W, H, groups [{ name, boxes [{ lo, hi (µm), cls, tl, th }] }], zero text ── */
    function zones(o) {
        var W = Math.round(o.W), H = o.H || 250, P = new U.Pen(), all = [0], n = 0, L = 14, top = 26, bot = H - 44; o.groups.forEach(function (g) { g.boxes.forEach(function (b) { all.push(b.lo, b.hi); }); n += g.boxes.length; });
        var hi = Math.max.apply(null, all), lo = Math.min.apply(null, all), k = (bot - top) / Math.max(1e-9, hi - lo), gw = (W - 2 * L) / o.groups.length, y = function (v) { return bot - (v - lo) * k; };
        P.line(L, y(0), W - L, y(0), 'th-zero');
        o.groups.forEach(function (g, i) {
            var x = L + i * gw, m = g.boxes.length, bw = Math.min(46, gw / m - 8), s = (gw - m * bw) / (m + 1); if (i) { P.line(x, top - 14, x, H - 26, 'pl-grid'); }
            g.boxes.forEach(function (b, j) { var bx = x + s + j * (bw + s), y1 = y(b.hi), y2 = y(b.lo); P.rect(bx, y1, bw, Math.max(1.5, y2 - y1), b.cls); var z = y(0), u = y1 - 5, d = y2 + 14; if (z < u + 5 && z > u - 14) { u = z - 5; } if (z > d - 13 && z < d + 4) { d = z + 14; }      /* a figure clear of the line of the basic size */
                lab(P, bx + bw / 2, u, b.th, 'middle'); if (b.tl !== undefined) { lab(P, bx + bw / 2, d, b.tl, 'middle'); } });
            P.text(x + gw / 2, H - 8, g.name, 'wd-gtxt', 'middle');
        });
        return out(W, H, P, 'The tolerance zones beside the basic size');
    }

    /* ── A taper pipe thread in its fitting, screwed on by hand, cut through the axis. o: W, g { P, h }, L length of the full drawing (mm), full, hand (plane of the face of the fitting), over (length of the fitting past the end of the pipe), planes [{ x, t }], notes [{ x, t, row }] ── */
    function planes(o) {
        var W = Math.round(o.W), P = new U.Pen(), g = o.g, k = (W - 40) / (o.L + o.over + 0.6 * g.P), hk = Math.max(k, 9 / g.h), H, wall = Math.max(30, 2.6 * g.h * hk), x0 = 20 + (o.over + 0.6 * g.P) * k, sl = k / 32, i, up = [], n0 = Math.ceil(o.over / g.P), hc = g.h * hk / 2, fit = 34, top = 44 + fit;
        function X(x) { return x0 + x * k; }
        var y0 = top + o.L * sl + hc;                                                        /* the pitch line at the end of the pipe */
        function Y(x) { return y0 - x * sl; }
        /* the fitting: its thread is seen past the end of the pipe, and the pipe covers the rest */
        var f = [], xf = X(o.hand), xa = X(-o.over - 0.6 * g.P), yo = Y(o.hand) - hc - fit; for (i = 0; i < n0; i++) { var q = -i * g.P; f.push([X(q - 0.08 * g.P), Y(q) - hc], [X(q - 0.42 * g.P), Y(q) + hc], [X(q - 0.58 * g.P), Y(q) + hc], [X(q - 0.92 * g.P), Y(q) - hc]); }
        P.path(line([[xa, yo], [xf - 4, yo], [xf, yo + 4], [xf, Y(o.hand) - hc - 3], [xf - 5, Y(o.hand) + hc], [X(0), Y(0) + hc]].concat(f, [[X(-n0 * g.P), Y(0) - hc], [xa, Y(0) - hc]]), true), 'wd-part');
        /* the thread of the pipe: a groove for each pitch, fading out past the full thread */
        up.push([X(0), Y(0) + hc]);
        for (i = 0; i * g.P < o.full + 3.4 * g.P - 1e-9 && (i + 0.5) * g.P < o.L; i++) {
            var x = i * g.P, m = x < o.full ? 1 : Math.max(0, 1 - (x - o.full) / (3.47 * g.P)), deep = -hc + 2 * hc * m;                 /* depth of the groove below the crest line */
            up.push([X(x + 0.08 * g.P), Y(x) + deep], [X(x + 0.42 * g.P), Y(x) - hc], [X(x + 0.58 * g.P), Y(x) - hc], [X(x + 0.92 * g.P), Y(x) + deep]);
        }
        var xe = o.L, yp = up[up.length - 1], ye = Y(Math.min(o.L, i * g.P)) - hc; up.push([Math.max(yp[0], X(Math.min(o.L, i * g.P))), ye], [X(xe), ye]);
        var yb = y0 + hc + wall, ax = yb + 24; P.path(line(up.concat([[X(xe), yb], [X(0), yb]]), true), 'mk-on');
        P.line(X(0) - 8, y0, X(xe), Y(o.L), 'th-pitch'); P.line(X(0), yb, X(0), ax, 'mc-edge'); P.line(xa, ax, X(xe) + 6, ax, 'wd-axis');
        /* the diameters over their planes, and the lengths below */
        o.notes.forEach(function (q) { var tw = C.tl(q.t), xx = X(q.x), right = xx + tw + 8 < W - 2; P.line(xx, q.x === o.hand ? yo - 3 : Y(q.x) - hc, xx, 14 + 16 * q.row, 'th-level'); lab(P, right ? xx + 5 : xx - 5, 18 + 16 * q.row, q.t, right ? 'start' : 'end'); });
        P.ext(X(0), ax + 3, X(0), ax + 22 * o.planes.length + 6);
        o.planes.forEach(function (q, j) { var y = ax + 22 * (j + 1); P.ext(X(q.x), yb + 3, X(q.x), y + 4); P.line(X(0), y, X(q.x), y, 'wd-dim'); P.head(X(0), y, PI, 'bs-dimhead', 5); P.head(X(q.x), y, 0, 'bs-dimhead', 5); var tw = C.tl(q.t); if (X(q.x) - X(0) > tw + 6) { lab(P, (X(0) + X(q.x)) / 2, y - 5, q.t, 'middle'); } else { lab(P, Math.min(X(q.x) + 7, W - tw - 2), y + 4, q.t); } });
        H = ax + 22 * o.planes.length + 12; return out(W, H, P, 'The taper thread of a pipe in its fitting, with the reference planes');
    }

    /* ── A screw in its nut, cut open. o: W, d, d3, P, n starts, L lead, wc, wr, wc2, wr2 (half widths of the crest and the root on each side), hand 1 or −1, t { L, d, g } ── */
    function screw(o) {
        var W = Math.round(o.W), P = new U.Pen(), tr = C.tl(o.t.d) + 24, x0 = 12, x1 = W - tr, len = x1 - x0, R = Math.min(42, len * 0.13), k = R / (o.d / 2), p = Math.max(o.P * k, len / 13), z = p / o.P, y = 48 + 1.4 * R, m = T.right(x0, y), r = o.d3 / 2 * k, a = Math.max(3 * p, len * 0.3), nut = cl(3.4 * R, 70, len * 0.36), xn = Math.min(len - nut - 18, Math.max(len * 0.52, o.n * p + 3.2 * p)), s;
        for (s = -1; s < 2; s += 2) {
            T.poly(P, m, [[xn, s * r], [xn + nut, s * r], [xn + nut, s * 1.6 * R], [xn, s * 1.6 * R]], 'wd-part');
        }
        var at = 0.5 * p; T.thread(P, m, { R: R, r: r, p: p, L: p * o.n, wc: o.wc * z, wr: o.wr * z, wc2: o.wc2 * z, wr2: o.wr2 * z, u0: 0, u1: len, hand: o.hand, lines: 2 });
        P.line(x0 - 8, y, x1 + 8, y, 'wd-axis');
        /* the lead along the crests on the upper side, from one thread to the same one after a turn */
        var off = -(o.hand || 1) * p * o.n / 4, u0 = at + off; while (u0 < 4) { u0 += p; } var xa = x0 + u0, xb = xa + p * o.n, yd = y - 1.6 * R - 12, wide = xb - xa > C.tl(o.t.L) + 6;
        P.ext(xa, y - R - 3, xa, yd - 4); P.ext(xb, y - R - 3, xb, yd - 4); P.line(xa, yd, xb, yd, 'wd-dim'); P.head(xa, yd, PI, 'bs-dimhead', 5); P.head(xb, yd, 0, 'bs-dimhead', 5); if (wide) { lab(P, (xa + xb) / 2, yd - 6, o.t.L, 'middle'); } else { lab(P, xb + 7, yd + 4, o.t.L); }
        P.ext(x1 + 3, y - R, x1 + 16, y - R); P.ext(x1 + 3, y + R, x1 + 16, y + R); P.line(x1 + 12, y - R, x1 + 12, y + R, 'wd-dim'); P.head(x1 + 12, y - R, -PI / 2, 'bs-dimhead', 5); P.head(x1 + 12, y + R, PI / 2, 'bs-dimhead', 5); lab(P, x1 + 19, y + 4, o.t.d);
        /* the lead angle: between the thread and a plane across the axis */
        var xg = x0 + Math.min(xn * 0.5, 2.5 * p + 30), yg = y + R; P.line(xg, yg + 4, xg, yg + 26, 'wd-dim'); lab(P, xg, yg + 40, o.t.g, 'middle');
        return out(W, y + Math.max(1.6 * R + 12, R + 52), P, 'A screw in its nut, with the lead of the thread');
    }

    /* ── Drilling and tapping: a drill in its hole on the left, a tap in the threaded hole on the right, cut through the axes. o: W, d, P, dh drill, form, dc minor diameter after tapping, taper, t { d, h } ── */
    function hole(o) {
        var W = Math.round(o.W), P = new U.Pen(), D = Math.min(74, W * 0.18), k = D / o.d, R = D / 2, rh = Math.min(o.dh / 2 * k, R - 0.8), p = T.pitch(o.P, k, 11), ri = Math.max(1, Math.min(o.form ? o.dc / 2 * k : rh, R - Math.min(0.5 * p, 0.17 * D))), rd = Math.min(rh, R - 0.6), c1 = W * 0.29, c2 = W * 0.71, x0 = Math.max(8, c1 - 1.55 * D), x1 = W - x0, y0 = 8, top = 92, bot = top + Math.max(1.75 * D, 92), mid = top + 0.52 * (bot - top), i, y, w = [];
        /* the part: a plain hole and a threaded one */
        function wall(s) { var a = [[c2 + s * ri, top]]; for (y = top + 2; y + p < bot - 1; y += p) { a.push([c2 + s * ri, y], [c2 + s * R, y + 0.44 * p], [c2 + s * R, y + 0.56 * p], [c2 + s * ri, y + p]); } a.push([c2 + s * ri, bot]); return a; }
        P.path(line([[x0, top], [c1 - rd, top], [c1 - rd, bot], [x0, bot]], true), 'wd-part'); P.path(line([[c1 + rd, top]].concat(wall(-1), [[c1 + rd, bot]]), true), 'wd-part'); P.path(line([[x1, top]].concat(wall(1), [[x1, bot]]), true), 'wd-part');
        [c1, c2].forEach(function (c) { var h = c === c1 ? rd : ri; P.line(c - h, bot, c + h, bot, 'mc-edge'); });
        T.drill(P, T.up(c1, mid), { r: rd - 0.4, lp: rd * 0.6, L: mid - top + 34, top: mid - y0 });
        T.tap(P, T.up(c2, mid), { r: R - 0.4, rc: ri, p: p, ch: 2 * p, L: mid - top + 22, top: mid - y0, form: o.form });
        P.line(c1, 2, c1, bot + 10, 'wd-axis'); P.line(c2, 2, c2, bot + 10, 'wd-axis');
        [[c1, rd, o.t.h], [c2, R, o.t.d]].forEach(function (q) { var yd = bot + 26; P.ext(q[0] - q[1], bot + 3, q[0] - q[1], yd + 4); P.ext(q[0] + q[1], bot + 3, q[0] + q[1], yd + 4); P.line(q[0] - q[1], yd, q[0] + q[1], yd, 'wd-dim'); P.head(q[0] - q[1], yd, PI, 'bs-dimhead', 5); P.head(q[0] + q[1], yd, 0, 'bs-dimhead', 5); lab(P, q[0], yd + 16, q[2], 'middle'); });
        return out(W, bot + 50, P, 'A drill in its hole and a tap in the threaded hole');
    }

    /* ── The zones of a part and its gauges. o: W, part [lo, hi], go, no, wear, f(text of a size), names { part, go, no } ── */
    function gaugeZones(o) {
        var W = Math.round(o.W), H = 300, P = new U.Pen(), all = o.part.concat(o.go, o.no, [o.wear]), hi = Math.max.apply(null, all), lo = Math.min.apply(null, all), top = 34, bot = H - 52, k = (bot - top) / Math.max(1e-9, hi - lo), y = function (v) { return bot - (v - lo) * k; };
        var tw = Math.max(C.tl(o.f(hi)), C.tl(o.f(o.go[1])), C.tl(o.f(o.no[0]))) + 6, free = W - 3 * tw - 28, w2 = cl(free * 0.3, 16, 70), w1 = cl(free - 2 * w2, 18, 96), x0 = tw + 4 + Math.max(0, free - w1 - 2 * w2) / 2, x1 = x0 + w1 + 14, x2 = x1 + w2 + tw + 8;
        P.rect(x0, y(o.part[1]), w1, y(o.part[0]) - y(o.part[1]), 'wd-part');
        [o.part[1], o.part[0]].forEach(function (v, i) { P.line(x0, y(v), x2 + w2, y(v), 'th-level'); lab(P, x0 - 5, y(v) + 4, o.f(v), 'end'); });
        [[x1, o.go], [x2, o.no]].forEach(function (g) { var a = y(g[1][1]), b = y(g[1][0]), h = Math.max(2, b - a), t1 = a + 4, t2 = b + 4; P.rect(g[0], a, w2, h, 'mk-on'); if (t2 - t1 < 13) { var m = (t1 + t2) / 2; t1 = m - 6.5; t2 = m + 6.5; } lab(P, g[0] + w2 + 5, t1, o.f(g[1][1])); lab(P, g[0] + w2 + 5, t2, o.f(g[1][0])); });
        var yw = y(o.wear); P.line(x1 - 6, yw, x1 + w2 + 4, yw, 'pl-lim'); var near = Math.min(Math.abs(yw + 4 - (y(o.go[0]) + 4)), Math.abs(yw + 4 - (y(o.go[1]) + 4)));
        P.text(x0 + w1 / 2, H - 28, o.names.part, 'wd-gtxt', 'middle'); P.text(x1 + w2 / 2, H - 28, o.names.go, 'wd-gtxt', 'middle'); P.text(x2 + w2 / 2, H - 28, o.names.no, 'wd-gtxt', 'middle');
        return out(W, H - 14, P, 'The tolerance zone of the part and the zones of its gauges');
    }

    /* ── The gauge at the part: the Go side enters or passes, the No go side stops. o: W, kind 'plug' | 'ring' | 'snap', t { go, no } ── */
    function tool(o) {
        var W = Math.round(o.W), P = new U.Pen(), cx = W / 2, H = 196, y = 104, i;
        /* a gauge face: name and size above, what it does below */
        function names(x, yt, yb, a, b, c) { var h = Math.max(C.tl(a), C.tl(b)) / 2 + 3; x = cl(x, h, W - h); lab(P, x, yt - 23, a, 'middle', 'wd-gtxt'); lab(P, x, yt - 8, b, 'middle'); if (c) { lab(P, cl(x, C.tl(c) / 2 + 2, W - C.tl(c) / 2 - 2), yb + 18, c, 'middle'); } }
        if (o.kind === 'plug') {
            var h = Math.min(44, W * 0.105), a = Math.min(72, W * 0.17), b = Math.min(36, W * 0.09), n = 10, g = Math.min(110, W * 0.24), q = Math.min(42, W * 0.1), part = 24, x0 = cx - (a + b + 2 * n + g) / 2, x1 = x0 + a + n, x2 = x1 + g + n, x3 = x2 + b;
            /* the part on the left lets the Go end in, the same part on the right stops the No go end */
            [-1, 1].forEach(function (s) { P.path(line([[x0 - 16, y + s * (h / 2 + 1)], [x0 - 16 + q, y + s * (h / 2 + 1)], [x0 - 16 + q, y + s * (h / 2 + part)], [x0 - 16, y + s * (h / 2 + part)]], true), 'wd-part'); P.path(line([[x3 + 0.5, y + s * (h / 2 - 2)], [x3 + q, y + s * (h / 2 - 2)], [x3 + q, y + s * (h / 2 + part)], [x3 + 0.5, y + s * (h / 2 + part)]], true), 'wd-part'); });
            P.line(x0 - 16, y - h / 2, x0 - 16, y + h / 2, 'mc-edge'); P.line(x3 + q, y - h / 2 + 2, x3 + q, y + h / 2 - 2, 'mc-edge');
            P.path(line([[x0 + 3, y - h / 2], [x0 + a - 2, y - h / 2], [x0 + a, y - h / 2 + 2], [x0 + a, y + h / 2 - 2], [x0 + a - 2, y + h / 2], [x0 + 3, y + h / 2], [x0, y + h / 2 - 3], [x0, y - h / 2 + 3]], true), 'mk-on'); P.rect(x0 + a, y - h * 0.24, n, h * 0.48, 'hy-steel');
            P.rect(x1, y - h * 0.4, g, h * 0.8, 'hy-steel', 3);
            P.rect(x1 + g, y - h * 0.24, n, h * 0.48, 'hy-steel'); P.rect(x2 - 5, y - h * 0.24, 4, h * 0.48, 'th-red'); P.path(line([[x2, y - h / 2 + 2], [x2 + 2, y - h / 2], [x3, y - h / 2], [x3, y + h / 2], [x2 + 2, y + h / 2], [x2, y + h / 2 - 2]], true), 'mk-on');
            P.line(x0 - 24, y, x3 + q + 8, y, 'wd-axis'); names(x0 + a / 2 - 4, y - h / 2 - part, y + h / 2 + part, 'Go', o.t.go, 'Enters'); names(x2 + b / 2 + 4, y - h / 2 - part, y + h / 2 + part, 'No go', o.t.no, 'Stops');
        } else if (o.kind === 'ring') {
            var R = Math.min(52, W * 0.14), r = R * 0.5, t = Math.min(34, W * 0.09), xs = Math.min(64, W * 0.15);
            [[cx - W * 0.23, 0, 'Go', o.t.go, 'Passes'], [cx + W * 0.25, 1, 'No go', o.t.no, 'Stops']].forEach(function (q) {
                var no = q[1], x = q[0], rb = no ? r - 2 : r + 1, xe = no ? x - t / 2 - 0.5 : x + xs * 0.75;
                /* the ring cut open */
                [-1, 1].forEach(function (s) { P.path(line([[x - t / 2, y + s * rb], [x + t / 2, y + s * rb], [x + t / 2, y + s * (R - 3)], [x + t / 2 - 3, y + s * R], [x - t / 2 + 3, y + s * R], [x - t / 2, y + s * (R - 3)]], true), 'mk-on'); if (no) { P.rect(x - 2, s < 0 ? y - R : y + R - 5, 4, 5, 'th-red'); } });
                P.line(x + t / 2, y - rb, x + t / 2, y + rb, 'mc-edge'); P.line(x - t / 2, y - rb, x - t / 2, y + rb, 'mc-edge');
                P.path(line([[x - xs, y - r], [xe - 2, y - r], [xe, y - r + 2], [xe, y + r - 2], [xe - 2, y + r], [x - xs, y + r]], true), 'wd-part'); P.line(x - xs - 6, y, x + xs * 0.75 + 6, y, 'wd-axis'); names(x, y - R, y + R, q[2], q[3], q[4]);
            });
        } else {
            var s = Math.min(1, W / 400), X = function (v) { return cx + v * s; }, G1 = 30 * s, G2 = 26 * s, rs = G1 - 1;
            /* a snap gauge with a stepped gap: the shaft passes the Go faces first and stops at the No go faces */
            P.path('M' + r1(X(-110)) + ' ' + r1(y - 62 * s) + 'H' + r1(X(30)) + 'A' + r1(62 * s) + ' ' + r1(62 * s) + ' 0 0 1 ' + r1(X(30)) + ' ' + r1(y + 62 * s) + 'H' + r1(X(-110)) + 'V' + r1(y + G1 + 12 * s) + 'H' + r1(X(-34)) + 'V' + r1(y + G2 + 12 * s) + 'H' + r1(X(28)) + 'A' + r1(12 * s) + ' ' + r1(12 * s) + ' 0 0 0 ' + r1(X(40)) + ' ' + r1(y + G2) + 'V' + r1(y - G2) + 'A' + r1(12 * s) + ' ' + r1(12 * s) + ' 0 0 0 ' + r1(X(28)) + ' ' + r1(y - G2 - 12 * s) + 'H' + r1(X(-34)) + 'V' + r1(y - G1 - 12 * s) + 'H' + r1(X(-110)) + 'Z', 'hy-steel');
            [[-106, -36, G1], [-32, 20, G2]].forEach(function (q) { [-1, 1].forEach(function (d) { P.rect(X(q[0]), d < 0 ? y - q[2] - 12 * s : y + q[2], (q[1] - q[0]) * s, 12 * s, 'mk-on'); }); });
            var xc = X(-32) - Math.sqrt(rs * rs - G2 * G2); P.circle(xc, y, rs, 'wd-part'); P.line(xc - rs - 6, y, xc + rs + 6, y, 'wd-axis'); P.line(xc, y - rs - 4, xc, y + rs + 4, 'wd-axis');
            names(X(-72), y - 62 * s, 0, 'Go', o.t.go, ''); names(X(18), y - 62 * s, 0, 'No go', o.t.no, '');
        }
        return out(W, H, P, 'The limit gauge at the part: the Go side enters, the No go side stops');
    }

    /* ── Position errors in the tolerance zone. o: W, t the position tolerance, pts [{ dx, dy, tot, ok, n }], sel, f(text) ── */
    function target(o) {
        var W = Math.round(Math.min(o.W, 420)), H = W * 0.86, P = new U.Pen(), cx = W / 2, cy = H / 2, big = Math.max.apply(null, o.pts.map(function (p) { return Math.max(p.tot / 2, Math.hypot(p.dx, p.dy)); }).concat([o.t / 2, 1e-9])), k = (H / 2 - 26) / big, s = o.pts[o.sel];
        P.circle(cx, cy, s.tot / 2 * k, 'th-total'); P.circle(cx, cy, o.t / 2 * k, 'th-zone');
        P.line(cx - big * k - 12, cy, cx + big * k + 12, cy, 'wd-axis'); P.line(cx, cy - big * k - 12, cx, cy + big * k + 12, 'wd-axis');
        P.line(cx, cy, cx + s.dx * k, cy - s.dy * k, 'th-err');
        o.pts.forEach(function (p, i) { P.circle(cx + p.dx * k, cy - p.dy * k, i === o.sel ? 5 : 3.6, p.ok ? 'mk-on' : 'mk-point'); });
        var used = []; o.pts.forEach(function (p, i) { if (o.pts.length < 2) { return; } var x = cx + p.dx * k, y = cy - p.dy * k, dx = p.dx >= 0 ? 1 : -1; if (used.some(function (u) { return Math.abs(u[0] - x) < 12 && Math.abs(u[1] - y) < 12; })) { dx = -dx; } used.push([x, y]); lab(P, x + dx * 9, y + 4, String(p.n), dx > 0 ? 'start' : 'end', 'wd-gtxt'); });
        return out(W, H, P, 'The measured axes in the position tolerance zone');
    }

    /* ── The features where they lie, with the tolerance frame. o: W, pts [{ x, y, mx, my, d, ok, n }], hole, frame (its text) ── */
    function pattern(o) {
        var W = Math.round(o.W), P = new U.Pen(), b = [Infinity, -Infinity, Infinity, -Infinity], m = Math.max.apply(null, o.pts.map(function (p) { return p.d; }));
        o.pts.forEach(function (p) { b[0] = Math.min(b[0], p.x, p.mx); b[1] = Math.max(b[1], p.x, p.mx); b[2] = Math.min(b[2], p.y, p.my); b[3] = Math.max(b[3], p.y, p.my); });
        var w = b[1] - b[0] + 3 * m, h = b[3] - b[2] + 3 * m, k = Math.min((W - 40) / w, 250 / h), fr = o.frame ? 34 : 0, H = Math.max(120, h * k + 30) + fr, X = function (x) { return W / 2 + (x - (b[0] + b[1]) / 2) * k; }, Y = function (y) { return fr + (H - fr) / 2 - (y - (b[2] + b[3]) / 2) * k; };
        P.rect(X((b[0] + b[1]) / 2) - w * k / 2, Y((b[2] + b[3]) / 2) - h * k / 2, w * k, h * k, 'wd-part', 4);
        o.pts.forEach(function (p) { var r = Math.max(3, p.d / 2 * k), c = (p.ok ? 'th-hole' : 'th-holebad') + (o.hole ? '' : ' th-pin'); P.circle(X(p.mx), Y(p.my), r, c); P.line(X(p.x) - r - 6, Y(p.y), X(p.x) + r + 6, Y(p.y), 'wd-axis'); P.line(X(p.x), Y(p.y) - r - 6, X(p.x), Y(p.y) + r + 6, 'wd-axis'); if (o.pts.length > 1) { P.text(X(p.x) + r + 5, Y(p.y) - r * 0.5 - 4, String(p.n), 'wd-gtxt'); } });
        if (fr) {
            /* the frame of the position tolerance, with its arrow at the highest feature on the right */
            var q = o.pts.reduce(function (m2, p) { return p.y - p.x * 1e-6 > m2.y - m2.x * 1e-6 + 1e-9 || (Math.abs(p.y - m2.y) < 1e-9 && p.x > m2.x) ? p : m2; }), rq = Math.max(3, q.d / 2 * k), fw = 24 + C.tl(o.frame) + 22, xf = Math.max(2, Math.min(W - fw - 2, X(q.mx) - fw - 16)), a = -2.2;
            P.rect(xf, 4, 24, 22, 'mc-frame'); P.rect(xf + 24, 4, fw - 24, 22, 'mc-frame'); P.circle(xf + 12, 15, 5, 'mc-sym'); P.line(xf + 4, 15, xf + 20, 15, 'mc-sym'); P.line(xf + 12, 7, xf + 12, 23, 'mc-sym'); P.text(xf + 31, 19, o.frame, 'wd-dtxt');
            var ex = X(q.mx) + (rq + 2) * Math.cos(a), ey = Y(q.my) + (rq + 2) * Math.sin(a), sx = xf + fw, sy = 15; if (sx > ex - 4) { sx = Math.max(xf + 6, Math.min(xf + fw - 6, ex)); sy = 26; } P.arrow(sx, sy, ex, ey, 'wd-dim', 'mk-turnhead', 7);
        }
        return out(W, H, P, 'The features at their measured positions');
    }

    window.THREADDRAW = { gaugeZones: gaugeZones, tool: tool, target: target, pattern: pattern, edge: edge, profile: profile, wires: wires, zones: zones, planes: planes, screw: screw, hole: hole };
})();
