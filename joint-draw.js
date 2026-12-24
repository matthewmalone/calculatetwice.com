/* joint-draw.js – drawings in simple outlines for the pages on bolts, adhesive joints, base plates, anchors and lifting. The part that is worked out is orange, loads are blue.
   Shared code: calc-core.js, fluid-power-ui.js for the pen. */
(function () {
    'use strict';
    var U = window.HUI, C = window.CORE, PI = Math.PI;
    if (!U) { return; }
    function cl(x, a, b) { return Math.max(a, Math.min(b, x)); }
    function r1(v) { return +(+v).toFixed(1); }
    function path(a, close) { return a.map(function (p, i) { return (i ? 'L' : 'M') + r1(p[0]) + ' ' + r1(p[1]); }).join('') + (close ? 'Z' : ''); }
    function tl(t) { return C.tl(t || ''); }
    /* a level dimension at y with extension lines from y0 and y1, and an upright one at x from x0 and x1. A text that does not fit between the ends stands beside them */
    function dimX(P, a, b, y, y0, t, y1) { P.ext(a, y0, a, y + (y > y0 ? 4 : -4)); P.ext(b, y1 === undefined ? y0 : y1, b, y + (y > y0 ? 4 : -4)); if (b - a > tl(t) + 8) { P.dimH(a, b, y, t); } else { P.line(a - 14, y, b + 14, y, 'wd-dim'); P.head(a, y, PI, 'bs-dimhead', 5); P.head(b, y, 0, 'bs-dimhead', 5); P.text(b + 18, y + 4, t, 'wd-dtxt cd-bg'); } }
    function dimY(P, x, a, b, x0, t, side, x1) { P.ext(x0, a, x + (x > x0 ? 4 : -4), a); P.ext(x1 === undefined ? x0 : x1, b, x + (x > x0 ? 4 : -4), b); if (b - a > tl(t) + 8) { P.dimV(x, a, b, t, side); } else { P.line(x, a - 14, x, b + 14, 'wd-dim'); P.head(x, a, -PI / 2, 'bs-dimhead', 5); P.head(x, b, PI / 2, 'bs-dimhead', 5); P.text(side ? x + 8 : x - 8, (a + b) / 2 + 4, t, 'wd-dtxt cd-bg', side ? 'start' : 'end'); } }
    function box(P, x, y, w, h, cls) { P.poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], cls); }
    /* part of a circle with an arrow head at its end, for a torque or a moment. a0, a1 in degrees, clockwise when a1 is larger */
    function turn(P, x, y, r, a0, a1) { var p = function (a) { return [x + r * Math.cos(a * PI / 180), y + r * Math.sin(a * PI / 180)]; }, A = p(a0), e = a1 - (a1 > a0 ? 1 : -1) * 420 / r, B = p(e), H = p(a1); P.path('M' + r1(A[0]) + ' ' + r1(A[1]) + 'A' + r1(r) + ' ' + r1(r) + ' 0 ' + (Math.abs(e - a0) > 180 ? 1 : 0) + ' ' + (a1 > a0 ? 1 : 0) + ' ' + r1(B[0]) + ' ' + r1(B[1]), 'jd-turn'); P.head(H[0], H[1], Math.atan2(H[1] - B[1], H[0] - B[0]), 'fl-head', 9); }
    /* a line along which the concrete goes on */
    function wave(P, x0, x1, y) { var n = Math.max(4, Math.round((x1 - x0) / 26)), a = 'M' + r1(x0) + ' ' + r1(y), w = (x1 - x0) / n, i; for (i = 0; i < n; i++) { a += 'q' + r1(w / 2) + ' ' + (i % 2 ? 7 : -7) + ' ' + r1(w) + ' 0'; } return a; }

    /* ── A bolt through two plates with its nut ── o: W, t: words { d, Do, F, T } */
    function bolt(o) {
        var P = new U.Pen(), W = Math.round(cl(o.W, 280, 460)), S = o.t, cx = W / 2, d = 34, h = 24, w = 58, pw = Math.min(200, W - 130), y0 = 78, y1 = y0 + h, tp = 34, y2 = y1 + 2 * tp, i;
        box(P, cx - pw / 2, y1, pw, tp, 'wd-part'); box(P, cx - pw / 2, y1 + tp, pw, tp, 'sd-hub');
        P.rect(cx - d / 2 - 2, y1, d + 4, 2 * tp, 'kj-bore'); box(P, cx - d / 2, y1 - 1, d, 2 * tp + 44, 'mc-on'); box(P, cx - w / 2, y0, w, h, 'mc-on'); box(P, cx - w / 2, y2, w, 28, 'mc-on');
        [-1, 1].forEach(function (u) { P.line(cx + u * w / 4, y0, cx + u * w / 4, y0 + h, 'mc-line'); P.line(cx + u * w / 4, y2, cx + u * w / 4, y2 + 28, 'mc-line'); });
        P.line(cx, y0 - 26, cx, y2 + 48, 'wd-axis'); turn(P, cx, y0 - 14, 46, 205, 335);
        P.text(cx + 52, y0 - 34, S.T, 'wd-ltxt');
        [-1, 1].forEach(function (u) { P.arrow(cx + u * (pw / 2 - 22), y1 - 34, cx + u * (pw / 2 - 22), y1 - 2); P.arrow(cx + u * (pw / 2 - 22), y2 + 34, cx + u * (pw / 2 - 22), y2 + 2); }); P.text(cx + pw / 2 - 12, y2 + 28, S.F, 'wd-ltxt');
        dimX(P, cx - d / 2, cx + d / 2, y2 + 66, y2 + 43, S.d); return U.svg(W, y2 + 82, P, 'The bolt through both plates');
    }

    /* ── A bolt group in plan ── o: W, b (results), box (plate) or null, load { x, y, fx, fy, mz }, u (use of each bolt, 0 to 1 and more), top (index), c [x, y], f (text of a shear), name(i), d (hole), t: words { V, M } */
    function group(o) {
        var P = new U.Pen(), W = Math.round(cl(o.W, 280, 640)), xs = o.b.map(function (q) { return q.x; }), ys = o.b.map(function (q) { return q.y; }), L = o.load, all = [xs.slice(), ys.slice()]; if (L) { all[0].push(L.x); all[1].push(L.y); } if (o.box) { all[0].push(o.box[0], o.box[1]); all[1].push(o.box[2], o.box[3]); }
        var x0 = Math.min.apply(null, all[0]), x1 = Math.max.apply(null, all[0]), y0 = Math.min.apply(null, all[1]), y1 = Math.max.apply(null, all[1]), m = 52, k = Math.min((W - 2 * m) / Math.max(1e-6, x1 - x0), 300 / Math.max(1e-6, y1 - y0)); if (!isFinite(k) || k > 1e5) { k = 1; } var H = Math.max(110, (y1 - y0) * k + 2 * m);
        function X(x) { return W / 2 + (x - (x0 + x1) / 2) * k; } function Y(y) { return H / 2 - (y - (y0 + y1) / 2) * k; }
        if (o.box) { box(P, X(o.box[0]), Y(o.box[3]), (o.box[1] - o.box[0]) * k, (o.box[3] - o.box[2]) * k, 'wd-part'); }
        else { var ax = Math.min.apply(null, xs), bx = Math.max.apply(null, xs), ay = Math.min.apply(null, ys), by = Math.max.apply(null, ys); box(P, X(ax) - 34, Y(by) - 34, (bx - ax) * k + 68, (by - ay) * k + 68, 'wd-part'); }
        P.line(X(o.c[0]) - 9, Y(o.c[1]), X(o.c[0]) + 9, Y(o.c[1]), 'jd-cross'); P.line(X(o.c[0]), Y(o.c[1]) - 9, X(o.c[0]), Y(o.c[1]) + 9, 'jd-cross');
        var gap = Infinity; o.b.forEach(function (a, i) { o.b.forEach(function (b, j) { if (j > i) { gap = Math.min(gap, Math.hypot(a.x - b.x, a.y - b.y) * k); } }); }); var R = cl(Math.min(gap * 0.34, 13), 4, 13), big = Math.max.apply(null, o.b.map(function (q) { return q.V; }).concat([1e-9])), len = cl(gap * 0.8, 22, 44);
        o.b.forEach(function (q, i) { var x = X(q.x), y = Y(q.y); P.add('<circle cx="' + r1(x) + '" cy="' + r1(y) + '" r="' + r1(R) + '" class="' + (o.u[o.top] > 0 && o.u[i] >= o.u[o.top] * (1 - 1e-6) ? 'jd-top' : 'mc-on') + '" style="fill-opacity:' + cl(0.18 + 0.82 * o.u[i] / Math.max(1e-9, o.u[o.top]), 0.18, 1).toFixed(2) + '" data-tip="' + C.esc(o.tip(q, i)) + '"/>'); });
        o.b.forEach(function (q, i) { if (q.V > 0.02 * big) { var x = X(q.x), y = Y(q.y), l = len * q.V / big, a = Math.atan2(-q.vy, q.vx); if (l > 7) { P.arrow(x, y, x + l * Math.cos(a), y + l * Math.sin(a), 'jd-arrow', 'fl-head', 6); } } });
        o.b.forEach(function (q, i) { if (o.ring && R > 4.5) { var g = Math.atan2(Y(q.y) - Y(o.c[1]), X(q.x) - X(o.c[0])); P.text(X(q.x) + (R + 11) * Math.cos(g), Y(q.y) + (R + 11) * Math.sin(g) + 4, String(i + 1), 'wd-dtxt cd-bg', 'middle'); } else if (R > 7) { P.text(X(q.x) - R - 2, Y(q.y) - R + 1, String(i + 1), 'wd-dtxt cd-bg', 'end'); } });
        if (L && (L.fx || L.fy)) { var a = Math.atan2(-L.fy, L.fx), px = X(L.x), py = Y(L.y); P.arrow(px, py, px + 40 * Math.cos(a), py + 40 * Math.sin(a)); P.circle(px, py, 3, 'fl-head'); P.text(cl(px + 40 * Math.cos(a) + (Math.cos(a) < -0.3 ? -6 : 6), 4 + (Math.cos(a) < -0.3 ? tl(o.t.V) : 0), W - 4 - (Math.cos(a) < -0.3 ? 0 : tl(o.t.V))), cl(py + 40 * Math.sin(a) + (Math.sin(a) > 0.3 ? 12 : 0), 12, H - 3), o.t.V, 'wd-ltxt cd-bg', Math.cos(a) < -0.3 ? 'end' : 'start'); }
        return U.svg(W, H, P, 'The bolts in plan with the shear force of each');
    }

    /* ── A bolt in a tapped hole in section ── o: W, d, L, D (shank to head), through, t: words { d, L } */
    function tapped(o) {
        var P = new U.Pen(), W = Math.round(cl(o.W, 280, 460)), S = o.t, cx = W / 2 - 10, d = 58, k = d / o.d, L = cl(o.L * k, 20, 190), p = cl(o.P * k, 7, 13), hd = 24, tp = 28, y0 = 40, y1 = y0 + hd, y2 = y1 + tp, pw = Math.min(230, W - 120), y3 = y2 + L + 34, n = Math.max(2, Math.round(L / p)), a = [], b = [], i, dp = p * 0.55; p = L / n;
        box(P, cx - pw / 2, y2, pw, y3 - y2, 'wd-part'); box(P, cx - pw / 2, y1, pw, tp, 'sd-hub'); P.rect(cx - d / 2 - 2, y1, d + 4, tp, 'kj-bore');
        P.poly([[cx - d / 2 + dp, y2], [cx + d / 2 - dp, y2], [cx + d / 2 - dp, y2 + L + 14], [cx, y2 + L + 30], [cx - d / 2 + dp, y2 + L + 14]], 'kj-bore');
        for (i = 0; i < n; i++) { a.push([cx + d / 2 - dp, y2 + i * p], [cx + d / 2, y2 + (i + 0.5) * p]); b.unshift([cx - d / 2 + dp, y2 + (i + 1) * p - 0.01]); b.unshift([cx - d / 2, y2 + (i + 0.5) * p]); }
        P.poly([[cx - d * 0.85, y0], [cx + d * 0.85, y0], [cx + d * 0.85, y1], [cx + d / 2 - 1, y1], [cx + d / 2 - 1, y2 - 4]].concat(a, [[cx + d / 2 - dp, y2 + L], [cx - d / 2 + dp, y2 + L]], b.reverse().sort(function (p1, q1) { return q1[1] - p1[1]; }), [[cx - d / 2 + dp, y2], [cx - d / 2 + 1, y2 - 4], [cx - d / 2 + 1, y1], [cx - d * 0.85, y1]]), 'mc-on');
        P.line(cx, y0 - 30, cx, y3 + 8, 'wd-axis'); P.arrow(cx + d * 0.3, y0 - 2, cx + d * 0.3, y0 - 32); P.text(cx + d * 0.3 + 8, y0 - 18, S.F, 'wd-ltxt');
        dimY(P, cx + pw / 2 + 22, y2, y2 + L, cx + pw / 2, S.L, 1, cx + d / 2); dimX(P, cx - d / 2, cx + d / 2, y3 + 26, y2 + L / 2, S.d); return U.svg(W, y3 + 42, P, 'The bolt in the tapped hole in section');
    }

    /* the thickness of a plate at x, its text above or below */
    function thick(P, x, a, b, t, up) { P.line(x, a - 14, x, b + 14, 'wd-dim'); P.head(x, a, PI / 2, 'wd-dimhead', 6); P.head(x, b, -PI / 2, 'wd-dimhead', 6); P.text(x, up ? a - 18 : b + 26, t, 'wd-dtxt', 'middle'); }

    /* ── An adhesive joint ── o: W, ty, L, t1, t2, eta, b, d, do2, t: words { L, t1, t2, eta, F, d, T } */
    function glue(o) {
        var P = new U.Pen(), W = Math.round(cl(o.W, 290, 640)), S = o.t, cx = W / 2, l = cl(W * 0.36, 100, 230), ym = 80, arm = Math.min(120, (W - l) / 2 - 62), k = 26 / Math.max(o.t1, o.t2), h1 = cl(o.t1 * k, 9, 26), h2 = cl(o.t2 * k, 9, 26), g = 7, x0 = cx - l / 2, x1 = cx + l / 2;
        function pull(x, y, u) { P.arrow(x, y, x + u * 34, y); P.text(x + u * 4, y - 8, S.F, 'wd-ltxt', u > 0 ? 'start' : 'end'); }
        function off(t) { return cl(tl(t) / 2 + 6, arm * 0.4, arm - 4); }
        if (o.ty === 'single') {
            box(P, x0 - arm, ym - g / 2 - h1, l + arm, h1, 'wd-part'); box(P, x0, ym + g / 2, l + arm, h2, 'sd-hub'); box(P, x0, ym - g / 2, l, g, 'mc-on'); pull(x0 - arm - 2, ym - g / 2 - h1 / 2, -1); pull(x1 + arm + 2, ym + g / 2 + h2 / 2, 1);
            dimX(P, x0, x1, ym + h2 + 32, ym + g / 2 + h2, S.L, ym + g / 2 + h2); thick(P, x0 - off(S.t1), ym - g / 2 - h1, ym - g / 2, S.t1, true); thick(P, x1 + off(S.t2), ym + g / 2, ym + g / 2 + h2, S.t2, true); return U.svg(W, ym + h2 + 48, P, 'The single lap joint from the side');
        }
        if (o.ty === 'double') {
            ym = 92; box(P, x0 - arm, ym - h1 / 2, l + arm, h1, 'wd-part'); [-1, 1].forEach(function (u) { box(P, x0, u > 0 ? ym + h1 / 2 + g : ym - h1 / 2 - g - h2, l + arm, h2, 'sd-hub'); box(P, x0, u > 0 ? ym + h1 / 2 : ym - h1 / 2 - g, l, g, 'mc-on'); }); pull(x0 - arm - 2, ym, -1); [-1, 1].forEach(function (u) { var y = ym + u * (h1 / 2 + g + h2 / 2); P.arrow(x1 + arm + 2, y, x1 + arm + 32, y); }); P.text(x1 + arm + 6, ym + 5, S.F2, 'wd-ltxt');
            var yb = ym + h1 / 2 + g + h2; dimX(P, x0, x1, yb + 26, yb, S.L); thick(P, x0 - off(S.t1), ym - h1 / 2, ym + h1 / 2, S.t1, true); thick(P, x1 + off(S.t2), ym - h1 / 2 - g - h2, ym - h1 / 2 - g, S.t2, true); return U.svg(W, yb + 42, P, 'The double lap joint from the side');
        }
        if (o.ty === 'butt') {
            var h = 74, y = 34, q = cl(W / 2 - 98, 46, 120); box(P, cx - g / 2 - q, y, q, h, 'wd-part'); box(P, cx + g / 2, y, q, h, 'sd-hub'); box(P, cx - g / 2, y, g, h, 'mc-on'); if (S.F) { pull(cx - g / 2 - q - 2, y + h / 2, -1); pull(cx + g / 2 + q + 2, y + h / 2, 1); } if (S.M) { turn(P, cx + q * 0.6, y + h / 2, 26, 130, -130 + 360); P.text(cx + q * 0.6, y + h + 18, S.M, 'wd-ltxt', 'middle'); }
            dimY(P, cx - g / 2 - q - 58, y, y + h, cx - g / 2 - q, S.L); return U.svg(W, y + h + 26, P, 'The butt joint from the side');
        }
        /* a shaft in a sleeve, in section */
        var kd = 74 / o.do2, rd = o.d * kd / 2, ro = o.do2 * kd / 2, yc = 66, gg = 5, lf = Math.max(40, (S.F ? tl(S.F) : 0) + 10); arm = Math.min(120, W - l - lf - 88); x0 = (W - lf - arm - l - 88) / 2 + lf + arm; x1 = x0 + l; box(P, x0, yc - ro, l + 40, 2 * ro, 'sd-hub'); box(P, x0, yc - rd - gg, l, 2 * rd + 2 * gg, 'mc-on'); box(P, x0 - arm, yc - rd, l + arm, 2 * rd, 'wd-part'); P.line(x0 - arm - 8, yc, x1 + 48, yc, 'wd-axis');
        if (S.F) { P.arrow(x0 - arm - 2, yc - 8, x0 - arm - 34, yc - 8); P.text(x0 - arm - 6, yc - 16, S.F, 'wd-ltxt', 'end'); } if (S.T) { turn(P, x0 - arm * 0.45, yc, rd + 14, 240, 120); P.text(x0 - arm * 0.45 - rd - 6, yc + rd + 24, S.T, 'wd-ltxt', 'middle'); }
        dimX(P, x0, x1, yc + ro + 26, yc + ro, S.L); dimY(P, x1 + 62, yc - ro, yc + ro, x1 + 40, S.do2, 1); return U.svg(W, yc + ro + 42, P, 'The round joint in section');
    }

    /* ── A base plate from the side with the pressure on the concrete, and in plan ── o: W, N, B, d, bf, tf, ed, tp, Y, fp, T, up, hss, t: words { N, B, d, tp, P, M, T, fp, ed } */
    function base(o) {
        var P = new U.Pen(), W = Math.round(cl(o.W, 290, 520)), S = o.t, k = Math.min(230, W - 174) / o.N, cx = W / 2 - 6, n = o.N * k, d = o.d * k, tf = Math.max(4, o.tf * k), tp = cl(o.tp * k, 7, 22), y0 = 84, y1 = y0 + 12, xl = cx - n / 2, xr = cx + n / 2, x, Y = Math.min(o.N, o.Y) * k, cw = n + 70, ye = y1 + tp + 92, xa = o.ed * k;
        box(P, cx - cw / 2, y1 + tp, cw, 74, 'jd-conc'); P.path(wave(P, cx - cw / 2, cx + cw / 2, y1 + tp + 74), 'jd-wave');
        [-1, 1].forEach(function (u) { x = cx + u * (n / 2 - xa); P.rect(x - 2.5, y1 - 12, 5, 12 + tp + 52, 'gk-bolt'); P.rect(x - 7, y1 - 8, 14, 8, 'gk-bolt'); P.rect(x - 7, y1 + tp + 46, 14, 6, 'gk-bolt'); });
        var m = o.s, x0 = cx - m.e.x[0] * k, px = o.eff ? [Math.min.apply(null, o.eff.map(function (q) { return q[0]; })), Math.max.apply(null, o.eff.map(function (q) { return q[1]; }))] : null; if (m.closed) { box(P, x0, 30, d, y1 - 30, 'wd-part'); if (m.round) { P.line(cx, 22, cx, y1 - 3, 'wd-axis'); } } else { box(P, x0, 30, d, y1 - 30, 'sd-hub'); (m.ty === 'crs' ? [cx - tf / 2] : m.ty === 'ang' || m.ty === 'tee' ? [x0] : [x0, x0 + d - tf]).forEach(function (q) { box(P, q, 30, tf, y1 - 30, 'wd-part'); }); } box(P, xl, y1, n, tp, 'mc-on');
        if (S.P) { if (o.up) { P.arrow(cx, 28, cx, 2); } else { P.arrow(cx, 2, cx, 28); } P.text(cx + 8, 14, S.P, 'wd-ltxt'); } if (S.M) { var mx = cx + d / 2 + 26; turn(P, mx, 50, 16, 130, 400); if (mx + 24 + tl(S.M) < W) { P.text(mx + 22, 34, S.M, 'wd-ltxt'); } else { P.text(W - tl(S.M) - 4, 80, S.M, 'wd-ltxt'); } }
        /* the pressure under the plate at the right edge, and the anchors that pull on the left */
        if (px) { Y = (px[1] - px[0]) * k; xr = cx + px[1] * k; }
        if (o.fp > 0) { P.rect(xr - Y, y1 + tp, Y, 26, 'jd-press'); var na = Math.max(2, Math.round(Y / 24)), i; for (i = 0; i < na; i++) { x = xr - Y + Y * (i + 0.5) / na; P.arrow(x, y1 + tp + 25, x, y1 + tp + 1, 'jd-arrow', 'fl-head', 6); } P.text(Math.min(xr - Y / 2, xr - tl(S.fp) / 2 - 8), y1 + tp + 66, S.fp, 'wd-ltxt cd-bg', 'middle'); }
        if (o.T > 0) { x = xl + xa; P.arrow(x - 13, y1 + tp + 6, x - 13, y1 + tp + 40); P.text(x + 12, y1 + tp + 45, S.T, 'wd-ltxt cd-bg'); }
        xr = cx + n / 2;
        dimY(P, xr + 26, y1, y1 + tp, xr, S.tp, 1); dimX(P, xl, xr, ye + 10, y1 + tp, S.N); return U.svg(W, ye + 26, P, 'The base plate from the side with the pressure on the concrete');
    }
    /* the outline of a member in plan, x to the right and y up from its centroid: outer lines, then holes. A circle is given as its radius */
    function plan(m, t, w) {
        var x0 = -m.e.x[0], x1 = m.e.x[1], y0 = -m.e.y[0], y1 = m.e.y[1], R = function (a, b, c, d) { return [[a, b], [c, b], [c, d], [a, d]]; }, H = function (c) { return [[x0, y0], [x0 + t, y0], [x0 + t, c - w / 2], [x1 - t, c - w / 2], [x1 - t, y0], [x1, y0], [x1, y1], [x1 - t, y1], [x1 - t, c + w / 2], [x0 + t, c + w / 2], [x0 + t, y1], [x0, y1]]; };
        if (m.round) { return { on: [m.d / 2], off: m.ty === 'chs' ? [m.d / 2 - t] : [] }; } if (m.ty === 'sq') { return { on: [R(x0, y0, x1, y1)], off: [] }; }
        if (m.ty === 'shs' || m.ty === 'rhs') { return { on: [R(x0, y0, x1, y1)], off: [R(x0 + t, y0 + t, x1 - t, y1 - t)] }; }
        if (m.ty === 'ch') { return { on: [[[x0, y0], [x1, y0], [x1, y1], [x1 - t, y1], [x1 - t, y0 + w], [x0 + t, y0 + w], [x0 + t, y1], [x0, y1]]], off: [] }; }
        if (m.ty === 'cc') { var g = m.gap / 2, v = m.one; return { on: [1, -1].map(function (u) { return [[x0, u * g], [x1, u * g], [x1, u * y1], [x1 - t, u * y1], [x1 - t, u * (g + v)], [x0 + t, u * (g + v)], [x0 + t, u * y1], [x0, u * y1]]; }), off: [] }; }
        if (m.ty === 'cb') { return { on: [R(x0, y0, x1, 0), R(x0, 0, x1, y1)], off: [R(x0 + t, y0 + w, x1 - t, y1 - w)] }; }
        if (m.ty === 'ang') { return { on: [[[x0, y0], [x1, y0], [x1, y0 + t], [x0 + t, y0 + t], [x0 + t, y1], [x0, y1]]], off: [] }; }
        if (m.ty === 'tee') { return { on: [[[x0, y0], [x0 + t, y0], [x0 + t, -w / 2], [x1, -w / 2], [x1, w / 2], [x0 + t, w / 2], [x0 + t, y1], [x0, y1]]], off: [] }; }
        if (m.ty === 'crs') { return { on: [[[x0, -t / 2], [-t / 2, -t / 2], [-t / 2, y0], [t / 2, y0], [t / 2, -t / 2], [x1, -t / 2], [x1, t / 2], [t / 2, t / 2], [t / 2, y1], [-t / 2, y1], [-t / 2, t / 2], [x0, t / 2]]], off: [] }; }
        return { on: [H(0)], off: [] };
    }
    function basePlan(o) {
        var P = new U.Pen(), W = Math.round(cl(o.W, 260, 460)), S = o.t, k = Math.min((W - 110) / o.N, 200 / o.B), cx = W / 2 + 18, n = o.N * k, b = o.B * k, cy = 18 + b / 2, i, y, m = o.s, q = plan(m, Math.max(3 / k, m.t), Math.max(2.5 / k, m.tw));
        box(P, cx - n / 2, cy - b / 2, n, b, 'mc-on'); if (o.eff) { [[0, 'jd-pressp'], [0.7, 'jd-pressf']].forEach(function (z) { var i = z[0]; P.path(o.eff.map(function (a) { var l = cx + a[0] * k + i, r = cx + a[1] * k - i, u = cy - a[3] * k + i, d = cy - a[2] * k - i; return path([[l, u], [r, u], [r, d], [l, d]], true); }).join(''), z[1]); }); }          /* the outline of both rectangles, then their fill over the lines inside */ else if (o.fp > 0 && o.Y < o.N) { P.rect(cx + n / 2 - o.Y * k, cy - b / 2, o.Y * k, b, 'jd-pressp'); }
        [['on', 'wd-part'], ['off', 'mc-on']].forEach(function (z) { q[z[0]].forEach(function (a) { if (typeof a === 'number') { if (a > 0) { P.circle(cx, cy, a * k, z[1]); } } else { P.path(path(a.map(function (v) { return [cx + v[0] * k, cy - v[1] * k]; }), true), z[1]); } }); });
        for (i = 0; i < o.na; i++) { y = o.na === 1 ? cy : cy - b / 2 + o.ed * k + (b - 2 * o.ed * k) * i / (o.na - 1); [-1, 1].forEach(function (u) { P.circle(cx + u * (n / 2 - o.ed * k), y, 4.5, 'kj-bore'); }); }
        dimY(P, cx - n / 2 - 22, cy - b / 2, cy + b / 2, cx - n / 2, S.B); dimX(P, cx - n / 2, cx - n / 2 + o.ed * k, cy + b / 2 + 22, cy + b / 2, S.ed); return U.svg(W, cy + b / 2 + 38, P, 'The base plate in plan');
    }

    /* ── Anchors in concrete ── the section along the shear. o: W, kind, h, hb, cx1, cx2, nx, sx, da, ha, N, V, t: words { h, c, s, N, V } */
    function anchor(o) {
        var P = new U.Pen(), W = Math.round(cl(o.W, 290, 520)), S = o.t, L = (o.nx - 1) * o.sx, cL = Math.min(o.cx1, 2.2 * o.h), cR = Math.min(o.cx2, (o.W < 420 ? 1.55 : 1.7) * o.h), x0 = W < 420 ? 20 : 60, k = Math.min((W - x0 - (o.h * Math.min((W - x0 - 52) / (cL + L + cR), 150 / o.h) > tl(S.h) + 8 ? 52 : 40 + tl(S.h))) / (cL + L + cR), 150 / o.h), y0 = 72, xa = x0 + cL * k, xb = xa + L * k, xe = xb + cR * k, h = o.h * k, D = cl(o.da * k, 6, 16), H = Math.min(o.ha * k, h + 46), i, x, w = 1.5 * o.hb * k, edge = isFinite(o.cx1), e2 = isFinite(o.cx2);
        box(P, x0, y0, xe - x0, H, 'jd-conc'); if (o.ha * k > h + 46) { P.path(wave(P, x0, xe, y0 + H), 'jd-wave'); } if (!edge || cL < o.cx1) { P.line(x0, y0, x0, y0 + H, 'jd-cut'); } if (!e2 || cR < o.cx2) { P.line(xe, y0, xe, y0 + H, 'jd-cut'); }
        var hl = Math.max(x0, xa - w), hr = Math.min(xe, xb + w), dl = (xa - hl) / 1.5, dr = (hr - xb) / 1.5; P.path(path([[hl, y0 + (xa - hl < w - 0.5 ? h - dl : 0)], [xa, y0 + h], [xb, y0 + h], [hr, y0 + (hr - xb < w - 0.5 ? h - dr : 0)]]), 'jd-cone');
        for (i = 0; i < o.nx; i++) {
            x = xa + i * o.sx * k; if (o.kind === 'bond') { P.rect(x - D / 2 - 3, y0, D + 6, h, 'jd-bond'); } box(P, x - D / 2, y0 - 26, D, h + 26, 'mc-on');
            if (o.kind === 'head') { box(P, x - D * 1.1, y0 + h, D * 2.2, Math.max(4, D * 0.6), 'mc-on'); } if (o.kind === 'hook') { box(P, x - D / 2, y0 + h - D, 3.4 * D, D, 'mc-on'); } if (o.kind === 'exp') { P.poly([[x - D / 2, y0 + h - 22], [x + D / 2, y0 + h - 22], [x + D, y0 + h], [x - D, y0 + h]], 'mc-dark'); }
        }
        box(P, xa - 24, y0 - 10, xb - xa + 48, 10, 'wd-part'); for (i = 0; i < o.nx; i++) { x = xa + i * o.sx * k; P.rect(x - D * 0.9, y0 - 19, D * 1.8, 9, 'gk-bolt'); }
        var cx = cl((xa + xb) / 2 - (o.eN || 0) * k, x0 + 6, xe - 6); if (o.N) { P.arrow(cx, y0 - 26, cx, y0 - 58); P.text(cx + 8, y0 - 46, S.N, 'wd-ltxt'); } if (o.V) { P.arrow(xa - 26, y0 - 5, xa - 58, y0 - 5); P.text(Math.max(tl(S.V) + 4, xa - 28), y0 - 14, S.V, 'wd-ltxt', 'end'); }
        dimY(P, xe + 20, y0, y0 + h, xe, S.h, 1, xb + D); var yb = y0 + H + 22; var two = edge && o.nx > 1 && (xa - x0 < tl(S.c) + 10 || o.sx * k < tl(S.s) + 10) ? 22 : 0; if (edge) { dimX(P, x0, xa, yb + two, y0 + H, S.c, y0 + h + 8); } if (o.nx > 1) { dimX(P, xa, xa + o.sx * k, yb, y0 + h + 8, S.s); } return U.svg(W, yb + two + 16, P, 'The anchors in the concrete in section with the breakout cone');
    }

    /* ── A lifting lug from the front ── o: W, shape, R, w, e, Dh, Dp, h, Lb, Rc, th, t: words { Dh, R, h, Lb, F } */
    function lug(o) {
        var P = new U.Pen(), W = Math.round(cl(o.W, 280, 460)), S = o.t, top = o.shape === 'round' ? o.R : o.e, half = o.shape === 'round' ? o.R : o.w / 2, k = Math.min((W - 150) / Math.max(o.Lb, 2 * half), 190 / (o.h + top)), cx = W / 2, yc = 66 + top * k, yb = yc + o.h * k, B = o.Lb / 2 * k, r = o.Dh / 2 * k, i, a = [], R = half * k;
        if (o.shape === 'round') {
            /* sides that touch the round top */
            var dx = B, dy = o.h * k, d = Math.hypot(dx, dy), f = Math.atan2(dy, dx), g = d > R ? Math.acos(R / d) : 0, a0 = f - g; for (i = 0; i <= 40; i++) { var q = a0 - (PI + 2 * a0) * i / 40 + 0; a.push([cx + R * Math.cos(q), yc + R * Math.sin(q)]); } a = [[cx + B, yb]].concat(a, [[cx - B, yb]]);
        } else { a = [[cx + B, yb], [cx + R, yc + Math.min(r * 1.6, o.h * k * 0.6)], [cx + R, yc - top * k], [cx - R, yc - top * k], [cx - R, yc + Math.min(r * 1.6, o.h * k * 0.6)], [cx - B, yb]]; }
        box(P, cx - Math.max(B, R) - 34, yb, 2 * Math.max(B, R) + 68, 16, 'wd-part'); P.path(path(a, true), 'mc-on'); if (o.Rc) { P.circle(cx, yc, o.Rc * k, 'mc-dark'); } P.circle(cx, yc, r, 'kj-bore'); P.circle(cx, yc - (o.Dh - o.Dp) / 2 * k, o.Dp / 2 * k, 'gk-bolt');
        var ln = top * k + 22, sx = Math.sin(o.th), cy = Math.cos(o.th), x1 = cx + ln * sx, y1 = yc - ln * cy, x2 = cx + (ln + 38) * sx, y2 = yc - (ln + 38) * cy; P.arrow(x1, y1, x2, y2); P.text(x2 + (o.th > 0.9 ? -4 : 8), y2 + (o.th > 0.9 ? -10 : 8), S.F, 'wd-ltxt', o.th > 0.9 ? 'end' : 'start'); if (o.th > 0.05) { P.line(cx, yc - top * k - 6, cx, yc - ln - 30, 'wd-axis'); }
        dimY(P, cx - Math.max(B, R) - 48, yc, yb, cx - r, S.h, 0, cx - Math.max(B, R) - 34); dimX(P, cx - B, cx + B, yb + 40, yb + 16, S.Lb); P.line(cx + r * 0.72, yc + r * 0.72, cx + Math.max(B, R) + 14, yc + r * 0.72 + 14, 'wd-dim'); P.text(cx + Math.max(B, R) + 18, yc + r * 0.72 + 18, S.Dh, 'wd-dtxt cd-bg');
        return U.svg(W, yb + 56, P, 'The lifting lug from the front with its load');
    }

    /* ── A load on its slings ── plane 'xz' from the side or 'xy' from above. o: W, p (points), c (centre of gravity), h (hook), box, up (the upright direction in the axes of the load when it hangs turned),
       tops (slings to pick out), slack (slings without load), dims (from the side): { H }, t: words { W } ── */
    function rig(o) {
        var turn = function (q) { return q; }, up = o.up; if (up && up[2] < 1 - 1e-8) {
            /* turn the load, its points and the hook so that up stands upright: about the level line square to it */
            var s = Math.hypot(up[0], up[1]), ax = s < 1e-9 ? [1, 0] : [up[1] / s, -up[0] / s], cs = up[2], sn = s < 1e-9 ? 0 : s; if (s < 1e-9) { cs = -1; }
            turn = function (q) { var a = q[0] - o.c[0], b = q[1] - o.c[1], z = q[2] - o.c[2], m = a * ax[0] + b * ax[1], v = a * -ax[1] + b * ax[0]; return [o.c[0] + m * ax[0] - (v * cs - z * sn) * ax[1], o.c[1] + m * ax[1] + (v * cs - z * sn) * ax[0], o.c[2] + v * sn + z * cs]; };
        }
        var P = new U.Pen(), W = Math.round(cl(o.W, 280, 560)), v = o.plane === 'xy' ? 1 : 2, b = o.box, pts = o.p.map(turn), hk = turn(o.h), K = [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) { return turn([i & 1 ? b.x1 : b.x0, i & 2 ? b.y1 : b.y0, i & 4 ? b.z1 : b.z0]); });
        var all = pts.concat(K, [o.c, hk]), xs = all.map(function (q) { return q[0]; }), ys = all.map(function (q) { return q[v]; }), x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys), ml = 58, mr = v === 2 ? 66 : 34, k = Math.min((W - ml - mr) / Math.max(1, x1 - x0), (v === 2 ? 320 : 240) / Math.max(1, y1 - y0)), top = v === 2 ? 40 : 26, H = (y1 - y0) * k + top + (o.dims ? 44 : 30);
        function X(x) { return ml + (W - ml - mr - (x1 - x0) * k) / 2 + (x - x0) * k; } function Y(y) { return top + (y1 - y) * k; }
        /* the faces of the load that can be seen: from the front, or from above */
        var kx = K.map(function (q) { return X(q[0]); }), ky = K.map(function (q) { return Y(q[v]); }), l0 = Math.min.apply(null, kx), l1 = Math.max.apply(null, kx), t0 = Math.min.apply(null, ky), t1 = Math.max.apply(null, ky);
        [[0, 1, 5, 4], [3, 2, 6, 7], [2, 0, 4, 6], [1, 3, 7, 5], [2, 3, 1, 0], [4, 5, 7, 6]].forEach(function (f) { var A = K[f[0]], B = K[f[1]], D = K[f[3]], a = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], c = [D[0] - A[0], D[1] - A[1], D[2] - A[2]], n = v === 2 ? -(a[2] * c[0] - a[0] * c[2]) : a[0] * c[1] - a[1] * c[0], L = Math.hypot(a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]); if (n > 1e-4 * L) { P.poly(f.map(function (i) { return [kx[i], ky[i]]; }), 'wd-part'); } });
        var hx = X(hk[0]), hy = Y(hk[v]);
        pts.forEach(function (q, i) { P.line(X(q[0]), Y(q[v]), hx, hy, o.slack && o.slack[i] ? 'jd-sling jd-slack' : (o.tops || []).indexOf(i) >= 0 ? 'jd-sling jd-slingtop' : 'jd-sling'); });
        pts.forEach(function (q) { P.circle(X(q[0]), Y(q[v]), 4, 'gk-bolt'); });
        if (v === 2) { P.path('M' + r1(hx) + ' ' + r1(hy - 26) + 'v12a7 7 0 1 1 -7 7', 'jd-hook'); P.line(hx, pts.length === 1 ? Y(pts[0][2]) + 6 : hy + 12, hx, t1 + 10, 'wd-axis'); } else { P.circle(hx, hy, 6, 'jd-hookdot'); }
        var gx = X(o.c[0]), gy = Y(o.c[v]); P.circle(gx, gy, 7, 'jd-cg'); P.path('M' + r1(gx) + ' ' + r1(gy) + 'v-7a7 7 0 0 1 7 7zM' + r1(gx) + ' ' + r1(gy) + 'v7a7 7 0 0 1 -7 -7z', 'jd-cgfill');
        if (v === 2 && o.t.W) { P.arrow(gx, t1 + 2, gx, t1 + 30); P.text(gx + 8, t1 + 24, o.t.W, 'wd-ltxt'); }
        /* the numbers of the lifting points, away from the hook */
        var seen = {}, one = Math.abs(gx - hx) < 2 && pts.length === 1; pts.forEach(function (q, i) { var x = X(q[0]), y = Y(q[v]), key = Math.round(x / 12) + ',' + Math.round(y / 12); (seen[key] = seen[key] || { x: x, y: y, n: [] }).n.push(i + 1); }); Object.keys(seen).forEach(function (s) { var q = seen[s], tx = q.n.join(', '), hw = tl(tx) / 2 + 3; if (one) { P.text(q.x + 9, q.y - (v === 2 ? 8 : 9), tx, 'wd-dtxt cd-bg'); return; } if (v === 2) { P.text(l1 - l0 > 2 * hw ? cl(q.x, l0 + hw, l1 - hw) : q.x, q.y + 17, tx, 'wd-dtxt cd-bg', 'middle'); return; } var g = Math.atan2(hy - q.y, hx - q.x) + 0.8; P.text(q.x + (12 + hw / 2) * Math.cos(g), q.y + 15 * Math.sin(g) + 4, tx, 'wd-dtxt cd-bg', 'middle'); });
        if (o.dims) { var xr = Math.max(l1, hx + 10) + 24; P.ext(hx + 8, hy, xr + 4, hy); P.ext(l1, t0, xr + 4, t0); if (t0 - hy > tl(o.dims.H) + 8) { P.dimV(xr, hy, t0, o.dims.H, 1); } else { P.line(xr, hy, xr, t0, 'wd-dim'); P.text(xr + 6, (hy + t0) / 2 + 4, o.dims.H, 'wd-dtxt cd-bg'); } }
        return U.svg(W, H, P, v === 2 ? 'The load on its slings from the side' : 'The load on its slings from above');
    }
    /* values beside each other as bars. rows: [[name, value, text, on, fail]], name: the heading, lim: a limit line or null */
    function bars(o) {
        var P = new U.Pen(), W = Math.round(cl(o.W, 280, 720)), L = Math.max.apply(null, o.rows.map(function (r) { return tl(r[0]); })) + 14, big = Math.max.apply(null, o.rows.map(function (r) { return r[1]; }).concat([1e-12])), top = o.lim ? Math.max(o.lim * 1.08, Math.min(big, 3 * o.lim)) : big, rw = Math.max.apply(null, o.rows.map(function (r) { return tl(r[2]); })) + 14, k = (W - L - rw) / top, H = o.rows.length * 28 + 26;
        P.text(L + tl(o.name) * 1.05 > W ? 2 : L, 12, o.name, 'wd-gtxt');
        o.rows.forEach(function (r, i) { var y = 26 + i * 28, w = Math.min(r[1], top) * k, z = o.lim ? o.lim * k : 0; P.text(L - 8, y + 14, r[0], 'wd-dtxt', 'end'); P.rect(L, y, w, 20, r[3] ? 'mc-on' : 'wd-part'); var hit = z && w < z && w + 12 + tl(r[2]) > z; if (hit && w > tl(r[2]) + 12) { P.text(L + w - 6, y + 14, r[2], r[3] ? 'vs-inbar' : 'wd-dtxt', 'end'); } else { P.text(L + (hit ? z : w) + 7, y + 14, r[2], 'wd-dtxt'); } });
        if (o.lim) { P.line(L + o.lim * k, 20, L + o.lim * k, H, 'pl-lim'); } P.line(L, 20, L, H, 'or-axis'); return U.svg(W, H + 4, P, o.name);
    }
    window.JOINTDRAW = { bars: bars, bolt: bolt, group: group, tapped: tapped, glue: glue, base: base, basePlan: basePlan, anchor: anchor, lug: lug, rig: rig };
})();
