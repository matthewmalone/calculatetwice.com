/* vessel-draw.js – drawings of pressure vessels and flanges in simple outlines: a shell in section, heads, a shell under external pressure with its lobes, a bolted flange with its loads, standard flanges, and bars for the shares used. The part that is worked out is orange.
   Shared code: calc-core.js, fluid-power-ui.js for the pen. */
(function () {
    'use strict';
    var U = window.HUI, C = window.CORE, PI = Math.PI;
    if (!U) { return; }
    function cl(x, a, b) { return Math.max(a, Math.min(b, x)); }
    function r1(v) { return +(+v).toFixed(1); }
    function path(a, close) { return a.map(function (p, i) { return (i ? 'L' : 'M') + r1(p[0]) + ' ' + r1(p[1]); }).join('') + (close ? 'Z' : ''); }
    function tl(t) { return C.tl(t || ''); }
    /* a level dimension at y with its two extension lines from the part, y0 and y1 their starts */
    function dimX(P, x1, x2, y, y0, t, y1) { P.ext(x1, y0, x1, y + (y > y0 ? 4 : -4)); P.ext(x2, y1 === undefined ? y0 : y1, x2, y + (y > y0 ? 4 : -4)); if (x2 - x1 > tl(t) + 8) { P.dimH(x1, x2, y, t); } else { P.line(x1 - 16, y, x2 + 16, y, 'wd-dim'); P.head(x1, y, PI, 'bs-dimhead', 5); P.head(x2, y, 0, 'bs-dimhead', 5); P.text(x2 + 20, y + 4, t, 'wd-dtxt cd-bg'); } }
    /* an upright one at x. side 1: the text to the right of the line */
    function dimY(P, x, y1, y2, x0, t, side) { P.ext(x0, y1, x + (x > x0 ? 4 : -4), y1); P.ext(x0, y2, x + (x > x0 ? 4 : -4), y2); if (y2 - y1 > tl(t) + 8) { P.dimV(x, y1, y2, t, side); } else { P.line(x, y1 - 14, x, y2 + 14, 'wd-dim'); P.head(x, y1, -PI / 2, 'bs-dimhead', 5); P.head(x, y2, PI / 2, 'bs-dimhead', 5); P.text(side ? x + 8 : x - 8, (y1 + y2) / 2 + 4, t, 'wd-dtxt cd-bg', side ? 'start' : 'end'); } }
    /* the thickness of a wall: an arrow on each face along its normal, the text at the end outside. a: point inside, b: point outside */
    function wall(P, a, b, t, len) {
        var g = Math.atan2(b[1] - a[1], b[0] - a[0]), c = Math.cos(g), s = Math.sin(g), n = len || 30, e = [b[0] + n * c, b[1] + n * s];
        P.line(e[0], e[1], b[0], b[1], 'wd-dim'); P.head(b[0], b[1], g + PI, 'wd-dimhead', 6); P.line(a[0] - 16 * c, a[1] - 16 * s, a[0], a[1], 'wd-dim'); P.head(a[0], a[1], g, 'wd-dimhead', 6);
        P.line(e[0], e[1], e[0] + (c < 0 ? -8 : 8), e[1], 'wd-dim'); P.text(e[0] + (c < 0 ? -12 : 12), e[1] + 4, t, 'wd-dtxt cd-bg', c < 0 ? 'end' : 'start');
    }
    /* an axis that leaves room for a text at (x, y): level when y1 is y2 */
    function axis(P, x1, y1, x2, y2, x, y, t) { var g = tl(t) / 2 + 9; if (!t) { P.line(x1, y1, x2, y2, 'wd-axis'); } else if (y1 === y2) { P.line(x1, y1, x - g, y1, 'wd-axis'); P.line(x + g, y1, x2, y2, 'wd-axis'); } else { P.line(x1, y1, x1, y - 13, 'wd-axis'); P.line(x1, y + 6, x1, y2, 'wd-axis'); } }
    /* a radius: an arrow from the point c towards the point p on the surface */
    function radius(P, c, p, t, anchor) { P.line(c[0], c[1], p[0], p[1], 'wd-dim'); P.head(p[0], p[1], Math.atan2(p[1] - c[1], p[0] - c[0]), 'wd-dimhead', 6); P.text(c[0] + (anchor === 'end' ? -4 : anchor === 'middle' ? 0 : 4), c[1] + (anchor === 'middle' ? 14 : 4), t, 'wd-dtxt', anchor || 'start'); }

    /* ── A length of the shell in section ── o: W, D (outside), t, out (the dimension is the outside diameter), t: words { D, t, P } */
    function shell(o) {
        var P = new U.Pen(), W = Math.round(cl(o.W, 280, 640)), d = cl(W * 0.3, 110, 170), w = cl(o.t0 / o.D * d, 6, d * 0.3), x1 = 62, x2 = W - Math.max(76, tl(o.t.t) + 34), y1 = 20, y2 = y1 + d, ym = (y1 + y2) / 2, i, n, x;
        P.rect(x1, y1 + w, x2 - x1, d - 2 * w, 'hy-press');
        [[y1, y1 + w], [y2 - w, y2]].forEach(function (q) { P.poly([[x1, q[0]], [x2, q[0]], [x2, q[1]], [x1, q[1]]], 'mc-on'); });
        axis(P, x1 - 12, ym, x2 + 12, ym, (x1 + x2) / 2, ym, o.t.P);
        n = Math.max(3, Math.round((x2 - x1) / 70)); for (i = 0; i < n; i++) { x = x1 + (x2 - x1) * (i + 0.5) / n; P.arrow(x, ym - 16, x, y1 + w + 2); P.arrow(x, ym + 16, x, y2 - w - 2); }
        P.text((x1 + x2) / 2, ym + 5, o.t.P, 'wd-ltxt', 'middle');
        if (o.out) { dimY(P, 24, y1, y2, x1, o.t.D); } else { dimY(P, 24, y1 + w, y2 - w, x1, o.t.D); }
        dimY(P, x2 + 22, y1, y1 + w, x2, o.t.t, 1);
        return U.svg(W, y2 + 16, P, 'A length of the cylindrical shell in section');
    }

    /* the inside of a head from the shell to the crown, x from the axis and y up from the tangent line, and its unit normals */
    function profile(o) {
        var R = o.D / 2, a = [], i, n = 40, f, x, y;
        if (o.ty === 'hemi' || o.ty === 'ell') { var h = o.ty === 'hemi' ? R : R / o.a; for (i = 0; i <= n; i++) { f = i / n * PI / 2; x = R * Math.cos(f); y = h * Math.sin(f); var l = Math.hypot(Math.cos(f) / R, Math.sin(f) / h); a.push([x, y, Math.cos(f) / R / l, Math.sin(f) / h / l]); } }
        else if (o.ty === 'tor') { var b = R - o.r, c = Math.max(b + 1e-6, o.L - o.r), p = Math.asin(b / c), yc = -Math.sqrt(c * c - b * b); for (i = 0; i <= 16; i++) { f = (PI / 2 - p) * i / 16; a.push([b + o.r * Math.cos(f), o.r * Math.sin(f), Math.cos(f), Math.sin(f)]); } for (i = 1; i <= 24; i++) { f = p * (1 - i / 24); a.push([o.L * Math.sin(f), yc + o.L * Math.cos(f), Math.sin(f), Math.cos(f)]); } a.yc = yc; a.p = p; a.b = b; }
        else { var g = o.al * PI / 180, r = o.r || 0; if (r) { for (i = 0; i <= 12; i++) { f = g * i / 12; a.push([R - r + r * Math.cos(f), r * Math.sin(f), Math.cos(f), Math.sin(f)]); } } else { a.push([R, 0, 1, 0]); a.push([R, 0, Math.cos(g), Math.sin(g)]); } var q = a[a.length - 1]; a.push([0, q[1] + q[0] / Math.tan(g), Math.cos(g), Math.sin(g)]); }
        return a;
    }
    /* ── A head on its shell ── o: W, ty with its shape, D (inside), t0, flat 'weld' | 'bolt', t: words { D, t, h, L, r, al, P } */
    function head(o) {
        var P = new U.Pen(), W = Math.round(cl(o.W, 280, 560)), S = o.t, m = Math.max(tl(S.h) > 0 ? 44 : 20, 44), room = W - 2 * m - 20, a, h, k, w, cx = W / 2, sk, y0, i;
        if (o.ty === 'flat') {
            var bolt = o.flat !== 'weld', mr = tl(S.t) + 38, d = Math.min(W - mr - 16 - (bolt ? 68 : 18), 300), tp = cl(o.t0 / o.D * d, 9, 0.3 * d), ws = 9, yt = 26, yb = yt + tp, len = 70, half = d / 2, ov = bolt ? 34 : ws; cx = W - mr - half - ov - Math.max(0, (W - mr - 16 - d - 2 * ov) / 2);
            P.rect(cx - half, yb, d, len, 'hy-press');
            [-1, 1].forEach(function (u) {
                if (bolt) { P.poly([[cx + u * half, yb + 3], [cx + u * (half + ov), yb + 3], [cx + u * (half + ov), yb + 20], [cx + u * (half + ws), yb + 20], [cx + u * (half + ws), yb + len], [cx + u * half, yb + len]], 'wd-part'); }
                else { P.poly([[cx + u * half, yb], [cx + u * (half + ws), yb], [cx + u * (half + ws), yb + len], [cx + u * half, yb + len]], 'wd-part'); }
            });
            P.rect(cx - half - ov, yt, d + 2 * ov, tp, 'mc-on');
            if (bolt) { [-1, 1].forEach(function (u) { var x = cx + u * (half + 0.62 * ov); P.rect(x - 3.5, yt - 7, 7, tp + 38, 'gk-bolt'); P.rect(x - 7, yt - 8, 14, 8, 'gk-bolt'); P.rect(x - 7, yb + 20, 14, 8, 'gk-bolt'); }); }
            for (i = 0; i < 5; i++) { var x = cx + d * (i - 2) / 5; if (i !== 2) { P.arrow(x, yb + 34, x, yb + 3); } } P.text(cx, yb + 54, S.P, 'wd-ltxt', 'middle');
            dimX(P, cx - half, cx + half, yb + len + 26, yb + len, S.D); dimY(P, cx + half + ov + 24, yt, yb, cx + half + ov, S.t, 1);
            return U.svg(W, yb + len + 40, P, 'The flat head on its shell in section');
        }
        a = profile(o); h = a[a.length - 1][1]; sk = 0.22 * o.D; k = Math.min(room * 0.72 / o.D, 230 / (h + sk)); w = cl(o.t0 * k, 6, 0.12 * o.D * k); y0 = 34 + w + h * k;
        function I(q) { return [cx + q[0] * k, y0 - q[1] * k]; } function O(q) { return [cx + (q[0] * k + q[2] * w), y0 - (q[1] * k + q[3] * w)]; } function mir(p) { return [2 * cx - p[0], p[1]]; }
        var ins = a.map(I), out = a.map(O), last = out[out.length - 1]; if (o.ty === 'cone') { out[out.length - 1] = [cx, y0 - h * k - w / Math.sin(o.al * PI / 180)]; if (!o.r) { var T = Math.tan(o.al * PI / 360); out[0] = out[1] = [cx + a[0][0] * k + w, y0 - w * T]; } last = out[out.length - 1]; }
        var yb2 = y0 + sk * k, xi = o.D / 2 * k;
        P.path(path(ins.concat([[cx - xi, y0]]).concat([[cx - xi, yb2], [cx + xi, yb2]]).slice(0, ins.length).concat(ins.slice(0, -1).reverse().map(mir), [[cx - xi, yb2], [cx + xi, yb2]]), true), 'hy-press');
        [-1, 1].forEach(function (u) { P.poly([[cx + u * xi, y0], [cx + u * (xi + w), y0], [cx + u * (xi + w), yb2], [cx + u * xi, yb2]], 'wd-part'); });
        P.path(path(out.concat(out.slice(0, -1).reverse().map(mir), ins.map(mir), ins.slice(0, -1).reverse()), true), 'mc-on');
        var yp = o.ty === 'tor' ? yb2 - 8 : y0 + 6; axis(P, cx, y0 - h * k - w - (o.ty === 'cone' ? w : 0) - 12, cx, yb2 + 8, cx, yp, S.P);
        dimX(P, cx - xi, cx + xi, yb2 + 26, yb2, S.D);
        /* the depth inside, on the right */
        var xr = cx + xi + w + 26; P.ext(cx + xi + w, y0, xr + 4, y0); P.ext(cx + 6, y0 - h * k, xr + 4, y0 - h * k); P.dimV(xr, y0 - h * k, y0, S.h, 1);
        /* the wall thickness on the left shoulder */
        i = o.ty === 'cone' ? a.length - 1 : Math.round(a.length * (o.ty === 'tor' ? 0.72 : 0.62)); var pi, po;
        if (o.ty === 'cone') { var A = a[a.length - 2], B = a[a.length - 1], q = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, B[2], B[3]]; pi = mir(I(q)); po = mir(O(q)); } else { pi = mir(ins[i]); po = mir(out[i]); }
        wall(P, pi, po, S.t, 22);
        var slim = o.ty === 'tor' && 2 * xi < tl(S.r) + tl(S.L) + 110; if (slim) { P.text(cx, yb2 + 48, S.L + ', ' + S.r, 'wd-dtxt', 'middle'); }
        if (o.ty === 'tor' && !slim) {
            var u = a.p * 0.45, pL = [cx + o.L * Math.sin(u) * k, y0 - (a.yc + o.L * Math.cos(u)) * k], ln = Math.min(0.6 * h * k + 0.1 * xi, 70), cL = [pL[0] - ln * Math.sin(u), pL[1] + ln * Math.cos(u)]; radius(P, cL, pL, S.L, 'middle');
            var gr = (PI / 2 - a.p) * 0.35, pr = [cx - (a.b + o.r * Math.cos(gr)) * k, y0 - o.r * Math.sin(gr) * k], lr = Math.max(26, Math.min(o.r * k, 60)), cr = [pr[0] + lr * Math.cos(gr), pr[1] + lr * Math.sin(gr)]; radius(P, cr, pr, S.r, 'start');
        }
        if (o.ty === 'cone') { var ya = y0 - h * k, ra = Math.min(46, 0.45 * h * k), g = o.al * PI / 180; P.path('M' + r1(cx) + ' ' + r1(ya + ra) + 'A' + r1(ra) + ' ' + r1(ra) + ' 0 0 0 ' + r1(cx + ra * Math.sin(g)) + ' ' + r1(ya + ra * Math.cos(g)), 'wd-dimarc'); P.text(cx + 6, ya + ra + 15, S.al, 'wd-dtxt'); }
        P.text(cx, yp, S.P, 'wd-ltxt', 'middle');
        return U.svg(W, yb2 + (slim ? 58 : 40), P, 'The head on its shell in section');
    }

    /* ── A vessel under external pressure from the side ── o: W, D, L (between the tangent lines), hd (depth of a head), nr (rings), t: words { D, L, Ls, P } */
    function outer(o) {
        var P = new U.Pen(), W = Math.round(cl(o.W, 280, 720)), m = 58, full = o.L + 2 * o.hd, k = Math.min((W - m - 24) / full, 150 / o.D), dy = Math.max(tl(o.t.D) + 14, k * o.D), len = o.L * k, hd = Math.max(o.hd * k, 0), x0, y1 = 58, y2 = y1 + dy, ym = (y1 + y2) / 2, i, n = o.nr, b, sh = Math.min(n, 9);
        x0 = m + (W - m - 24 - len - 2 * hd) / 2 + hd; var x1 = x0 + len; b = len / (sh + 1);
        [[x0, -1], [x1, 1]].forEach(function (q) { if (hd > 1) { P.path('M' + r1(q[0]) + ' ' + r1(y1) + 'A' + r1(hd) + ' ' + r1(dy / 2) + ' 0 0 ' + (q[1] > 0 ? 1 : 0) + ' ' + r1(q[0]) + ' ' + r1(y2) + 'Z', 'wd-part'); } });
        P.rect(x0, y1, len, dy, 'wd-part'); P.rect(x0, y1, b, dy, 'mc-on');
        for (i = 1; i <= sh; i++) { P.rect(x0 + i * b - 2.5, y1 - 9, 5, dy + 18, 'sd-hub'); }
        P.line(x0 - hd - 10, ym, x1 + hd + 10, ym, 'wd-axis');
        var na = Math.max(3, Math.round(len / 60)); for (i = 0; i < na; i++) { var x = x0 + len * (i + 0.5) / na; if (sh && Math.abs((x - x0) / b - Math.round((x - x0) / b)) * b < 7) { x += 9; } P.arrow(x, y1 - 32, x, y1 - 2); }
        P.text((x0 + x1) / 2, 14, o.t.P, 'wd-ltxt', 'middle');
        dimY(P, 26, y1, y2, x0, o.t.D);
        if (n) { dimX(P, x0, x0 + b, y2 + 30, y2, o.t.Ls, y2 + 10); dimX(P, x0, x1, y2 + 54, y2, o.t.L); } else { dimX(P, x0, x1, y2 + 28, y2, o.t.L); }
        return U.svg(W, y2 + (n ? 68 : 42), P, 'The vessel from the side with the length between supports');
    }
    /* the shape in which the shell buckles: n lobes round the circumference */
    function lobes(o) {
        var P = new U.Pen(), W = Math.round(cl(o.W, 240, 420)), R = 74, cx = W / 2, cy = R + 24, a = [], i, f, e = Math.min(9, 40 / o.n + 2);
        for (i = 0; i <= 240; i++) { f = i / 240 * 2 * PI; a.push([cx + (R + e * Math.cos(o.n * f)) * Math.cos(f), cy + (R + e * Math.cos(o.n * f)) * Math.sin(f)]); }
        P.path(path(a, true), 'vs-lobe'); P.circle(cx, cy, R, 'wd-ghost'); P.text(cx, cy + 5, o.t, 'wd-dtxt', 'middle');
        return U.svg(W, 2 * cy, P, 'The shape in which the shell buckles');
    }

    /* ── The two flanges bolted together in section, the loads on the upper one ── o: W, A, B, C, G, Gi, Go, th, g0, g1, h, loose, d (bolt), t: words { A, B, C, G, t, g1, W, HD, HT, HG, P } */
    function joint(o) {
        var P = new U.Pen(), W = Math.round(cl(o.W, 290, 640)), S = o.t, ml = tl(S.t) + 34, mr = tl(S.W) + 6, k = (W - ml - mr) / o.A, cx = ml + (W - ml - mr) / 2, a = o.A / 2 * k, b = o.B / 2 * k, c = o.C / 2 * k, g = o.G / 2 * k, th = cl(o.th * k, 22, 70), g0 = Math.max(5, o.g0 * k), g1 = Math.max(g0, o.g1 * k), h = o.loose ? 0 : cl(o.h * k, 0, 60), tg = 7, gi = o.Gi / 2 * k, go = o.Go / 2 * k, bw = cl(o.d * k, 5, 20), nk = 34, yg = 46 + nk + h + th, f = 4;
        g1 = Math.min(g1, c - b - bw * 0.9); if (c - bw / 2 - go < 4) { go = c - bw / 2 - 4; }
        [-1, 1].forEach(function (u) {
            [-1, 1].forEach(function (v) {
                var y = function (q) { return yg + (v < 0 ? -q : tg + q); }, X = function (q) { return cx + u * q; }, rf = Math.min(go + 3, c - bw / 2 - 2);
                P.poly([[X(b), y(0)], [X(rf), y(0)], [X(rf), y(f)], [X(a), y(f)], [X(a), y(th)]].concat(o.loose ? [[X(b), y(th)]] : [[X(b + g1), y(th)], [X(b + g0), y(th + h)], [X(b + g0), y(th + h + nk)], [X(b), y(th + h + nk)]]), v < 0 ? 'mc-on' : 'wd-part');
                if (o.loose) { P.poly([[X(b), y(4)], [X(b - g0), y(4)], [X(b - g0), y(th + nk)], [X(b), y(th + nk)]], 'wd-part'); }
            });
            P.rect(cx + (u > 0 ? gi : -go), yg, go - gi, tg, 'sd-hub');
            P.rect(cx + u * c - bw / 2, yg - th - 8, bw, 2 * th + tg + 16, 'gk-bolt'); [yg - th - 8, yg + tg + th].forEach(function (y) { P.rect(cx + u * c - bw * 0.95, y, bw * 1.9, 8, 'gk-bolt'); });
        });
        P.line(cx, 14, cx, yg + tg + th + nk + 8, 'wd-axis');
        /* loads on the right half of the upper flange: the end force at the pipe, the gasket force and the bolts */
        var yt = yg - th - h - nk; P.arrow(cx + c, yg - th - 42, cx + c, yg - th - 9); P.text(cx + c + 6, yg - th - 30, S.W, 'wd-ltxt');
        P.arrow(cx + b + g0 / 2, yt - 2, cx + b + g0 / 2, yt - 30); P.text(cx + b + g0 / 2 - 6, yt - 18, S.HD, 'wd-ltxt', 'end');
        /* dimensions: thickness on the left, diameters below */
        dimY(P, cx - a - 24, yg - th, yg - (S.rf ? f : 0), cx - a, S.t);
        var yb = yg + tg + th; [[b, S.B, yb + nk + (o.loose ? 0 : h)], [g, S.G, 0], [c, S.C, yb + 9], [a, S.A, yb - 2]].forEach(function (q, i) { var y = yb + nk + (o.loose ? 0 : h) + 26 + i * 24; dimX(P, cx - q[0], cx + q[0], y, i === 1 ? yb + nk + (o.loose ? 0 : h) + 8 : q[2], q[1]); });
        return U.svg(W, yb + nk + (o.loose ? 0 : h) + 26 + 3 * 24 + 12, P, 'The flanges, gasket and bolts in section with the loads');
    }
    /* the share used of each limit as bars. rows: [[name, share, text]], a dashed line at 1 */
    function shares(o) {
        var P = new U.Pen(), W = Math.round(cl(o.W, 280, 720)), L = Math.max.apply(null, o.rows.map(function (r) { return tl(r[0]); })) + 12, top = Math.max(1.15, Math.min(3, Math.max.apply(null, o.rows.map(function (r) { return r[1]; })) * 1.05)), k = (W - L - 52) / top, H = o.rows.length * 28 + 8;
        o.rows.forEach(function (r, i) { var y = 8 + i * 28, w = Math.min(r[1], top) * k; P.text(L - 8, y + 14, r[0], 'wd-dtxt', 'end'); P.rect(L, y, w, 20, 'mc-on'); if (w < k && w + 12 + tl(r[2]) > k) { P.text(L + w - 6, y + 14, r[2], 'vs-inbar', 'end'); } else { P.text(L + w + 6, y + 14, r[2], 'wd-dtxt'); } });
        P.line(L + k, 2, L + k, H + 2, 'pl-lim'); P.line(L, 2, L, H + 2, 'or-axis'); return U.svg(W, H + 6, P, o.label);
    }

    /* values beside each other as bars. rows: [[name, value, text, on]], name: the heading */
    function bars(o) {
        var P = new U.Pen(), W = Math.round(cl(o.W, 280, 720)), L = Math.max.apply(null, o.rows.map(function (r) { return tl(r[0]); })) + 14, top = Math.max.apply(null, o.rows.map(function (r) { return r[1]; })), rw = Math.max.apply(null, o.rows.map(function (r) { return tl(r[2]); })) + 14, k = (W - L - rw) / top, H = o.rows.length * 30 + 26;
        P.text(L + tl(o.name) * 1.05 > W ? 2 : L, 12, o.name, 'wd-gtxt'); o.rows.forEach(function (r, i) { var y = 26 + i * 30, w = r[1] * k; P.text(L - 8, y + 14, r[0], 'wd-dtxt', 'end'); P.rect(L, y, w, 20, r[3] ? 'mc-on' : 'wd-part'); P.text(L + w + 7, y + 14, r[2], 'wd-dtxt'); });
        P.line(L, 20, L, H, 'or-axis'); return U.svg(W, H + 4, P, o.name);
    }

    /* ── A standard flange ── the section and the face. o: W, f (the flange of flange.js), t: words { D, K, bore, hub, t, H, rf, hole, f } */
    function section(o) {
        var P = new U.Pen(), W = Math.round(cl(o.W, 280, 560)), F = o.f, S = o.t, ml = tl(S.t) + 32, mr = F.H > F.t ? 48 : 14, k = (W - ml - mr) / F.D, cx = ml + (W - ml - mr) / 2, H = F.H * k, sc = Math.max(1, Math.min(2.2, 34 / (F.t * k))), v = function (x) { return x * k * sc; };
        if (v(F.H) > 220) { sc = 220 / (F.H * k); } var a = F.D / 2 * k, c = F.K / 2 * k, bo = F.bore / 2 * k, y0 = Math.max(26 + v(F.H), (S.hole ? 38 : 26) + v(F.t)), rf = F.f ? F.rf / 2 * k : 0, ft = Math.max(F.f ? 3 : 0, v(F.f)), hw = Math.max(4, F.hole / 2 * k), od = F.od / 2 * k, hb = F.hub ? F.hub / 2 * k : 0, yt = y0 - v(F.t), yh = y0 - v(F.H);
        [-1, 1].forEach(function (u) {
            var X = function (q) { return cx + u * q; }, pts = [[X(bo), y0 + ft], [X(F.f ? rf : a), y0 + ft]].concat(F.f ? [[X(rf), y0], [X(a), y0]] : [], [[X(a), yt]]);
            if (F.type === 'wn') { pts = pts.concat([[X(hb), yt], [X(od), yh + v(F.he)], [X(od), yh], [X(bo), yh]]); } else if (F.type === 'so') { pts = pts.concat([[X(hb), yt], [X(hb), yh], [X(bo), yh]]); } else { pts.push([X(bo), yt]); }
            P.poly(pts, 'mc-on'); P.rect(cx + u * c - hw, yt, 2 * hw, y0 - yt, 'kj-bore'); P.line(cx + u * c, yt - 8, cx + u * c, y0 + 8, 'wd-axis');
        });
        P.line(cx, yh - 12, cx, y0 + ft + 3, 'wd-axis');
        /* the bolt hole on the left, its text on the side away from the hub */
        if (S.hole) { var xa = cx - c - hw, xb = cx - c + hw, yo = yt - 25; P.ext(xa, yt, xa, yo - 4); P.ext(xb, yt, xb, yo - 4); P.line(xa - 14, yo, xb + 5, yo, 'wd-dim'); P.head(xa, yo, PI, 'bs-dimhead', 5); P.head(xb, yo, 0, 'bs-dimhead', 5); P.text(xa - 18, yo + 4, S.hole, 'wd-dtxt', 'end'); }
        var y = y0 + ft + 24, list = []; if (F.type !== 'bl') { list.push([bo, S.bore, y0 + ft]); } if (F.f) { list.push([rf, S.rf, y0 + ft]); } list.push([c, S.K, y0 + 8], [a, S.D, y0]);
        list.forEach(function (q, i) { dimX(P, cx - q[0], cx + q[0], y + i * 23, q[2], q[1]); });
        var yl = F.inc ? y0 + ft : y0, xt = cx - a - 22; P.ext(cx - (F.inc && F.f ? rf : a), yl, xt - 4, yl); P.ext(cx - a, yt, xt - 4, yt); P.line(xt, yt - (yl - yt > tl(S.t) + 8 ? 0 : 14), xt, yl + (yl - yt > tl(S.t) + 8 ? 0 : 14), 'wd-dim'); P.head(xt, yt, -PI / 2, 'bs-dimhead', 5); P.head(xt, yl, PI / 2, 'bs-dimhead', 5); if (yl - yt > tl(S.t) + 8) { P.dimV(xt, yt, yl, S.t); } else { P.text(xt - 8, (yt + yl) / 2 + 4, S.t, 'wd-dtxt cd-bg', 'end'); } if (F.H > F.t) { var xh = cx + a + 24; P.ext(cx + (F.type === 'wn' ? od : hb), yh, xh + 4, yh); P.ext(cx + (F.inc && F.f ? rf : a), yl, xh + 4, yl); P.dimV(xh, yh, yl, yl - yh > tl(S.H) + 8 ? S.H : '', 1); if (yl - yh <= tl(S.H) + 8) { P.text(W - 2, yh - 6, S.H, 'wd-dtxt cd-bg', 'end'); } }
        return U.svg(W, y + (list.length - 1) * 23 + 14, P, 'The flange in section');
    }
    function face(o) {
        var P = new U.Pen(), W = Math.round(cl(o.W, 240, 460)), F = o.f, R = Math.min((W - 40) / 2, 150), k = R / (F.D / 2), cx = W / 2, cy = R + 10, i, g, h = Math.max(2.2, F.hole / 2 * k);
        P.circle(cx, cy, R, 'mc-on'); if (F.f) { P.circle(cx, cy, F.rf / 2 * k, 'vs-edge'); } if (F.bore) { P.circle(cx, cy, F.bore / 2 * k, 'kj-bore'); } P.circle(cx, cy, F.K / 2 * k, 'vs-pcd');
        for (i = 0; i < F.n; i++) { g = (i + 0.5) * 2 * PI / F.n - PI / 2; P.circle(cx + F.K / 2 * k * Math.cos(g), cy + F.K / 2 * k * Math.sin(g), h, 'kj-bore'); }
        P.line(cx - R - 7, cy, cx + R + 7, cy, 'wd-axis'); P.line(cx, cy - R - 7, cx, cy + R + 7, 'wd-axis'); P.text(cx, cy + R + 26, o.t, 'wd-dtxt', 'middle');
        return U.svg(W, 2 * R + 44, P, 'The face of the flange with its bolt holes');
    }
    window.VESSELDRAW = { shell: shell, head: head, outer: outer, lobes: lobes, joint: joint, shares: shares, bars: bars, section: section, face: face };
})();
