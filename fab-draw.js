/* fab-draw.js – drawings for the welding and sheet metal pages: a torch over its weld, a welded joint, the make-up of the carbon
   equivalents, a bent profile, its flat pattern, one bend with its setbacks, and a punch and die. Shared code: calc-core.js, fluid-power-ui.js for the pen. */
(function () {
    'use strict';
    var U = window.HUI, C = window.CORE, PI = Math.PI;
    if (!U || !C) { return; }
    function r1(v) { return +(+v).toFixed(1); }
    function cl(x, a, b) { return Math.max(a, Math.min(b, x)); }
    function out(W, H, P, t) { return U.svg(Math.round(W), Math.round(H), P, t); }
    function lab(P, x, y, t, anchor, cls) { P.text(x, y, t, (cls || 'wd-dtxt') + ' cd-bg', anchor); }
    function pt(p) { return r1(p[0]) + ' ' + r1(p[1]); }
    function line(a, close) { return a.map(function (p, i) { return (i ? 'L' : 'M') + pt(p); }).join('') + (close ? 'Z' : ''); }
    /* a text turned along a direction, always read from below or from the right */
    function along(P, x, y, g, t, cls) { while (g > PI / 2 - 1e-6) { g -= PI; } while (g <= -PI / 2 - 1e-6) { g += PI; } P.add('<text x="' + r1(x) + '" y="' + r1(y) + '" class="' + (cls || 'wd-dtxt') + ' cd-bg" text-anchor="middle" dominant-baseline="central" transform="rotate(' + r1(g * 180 / PI) + ' ' + r1(x) + ' ' + r1(y) + ')">' + C.esc(t) + '</text>'); }
    /* a dimension between two points, moved square to them by off, with its text on the far side */
    function dim(P, a, b, off, t, gap) {
        var g = Math.atan2(b[1] - a[1], b[0] - a[0]), nx = -Math.sin(g), ny = Math.cos(g), s = off < 0 ? -1 : 1, A = [a[0] + nx * off, a[1] + ny * off], B = [b[0] + nx * off, b[1] + ny * off];
        P.ext(a[0] + nx * s * (gap || 3), a[1] + ny * s * (gap || 3), A[0] + nx * s * 4, A[1] + ny * s * 4); P.ext(b[0] + nx * s * (gap || 3), b[1] + ny * s * (gap || 3), B[0] + nx * s * 4, B[1] + ny * s * 4);
        P.line(A[0], A[1], B[0], B[1], 'wd-dim'); P.head(A[0], A[1], g + PI, 'bs-dimhead', 5); P.head(B[0], B[1], g, 'bs-dimhead', 5);
        along(P, (A[0] + B[0]) / 2 + nx * s * 10, (A[1] + B[1]) / 2 + ny * s * 10, g, t);
    }

    /* ── The torch over its weld, cut along the weld. o: W, kind 'rod' | 'wire' | 'flux' | 'tig', t { el, v } ── */
    function torch(o) {
        var W = Math.round(o.W), H = 236, P = new U.Pen(), x0 = 14, x1 = W - 14, y = 150, th = 46, xt = x0 + (x1 - x0) * (W < 420 ? 0.46 : 0.52), top = y - 9, i;
        P.rect(x0, y, x1 - x0, th, 'wd-part');
        /* the weld behind the arc: its cap over the plate and its depth in it */
        P.path('M' + x0 + ' ' + (y + 22) + 'V' + top + 'H' + r1(xt - 26) + 'C' + r1(xt - 14) + ' ' + top + ' ' + r1(xt - 10) + ' ' + (y - 1) + ' ' + r1(xt + 13) + ' ' + y + 'C' + r1(xt + 12) + ' ' + (y + 14) + ' ' + r1(xt + 2) + ' ' + (y + 22) + ' ' + r1(xt - 12) + ' ' + (y + 22) + 'Z', 'mk-on');
        for (i = x0 + 14; i < xt - 30; i += 12) { P.path('M' + r1(i) + ' ' + top + 'q5 15 -1 31', 'fb-ripple'); }
        if (o.kind === 'flux') { P.path('M' + r1(xt - 86) + ' ' + top + 'C' + r1(xt - 70) + ' ' + (y - 34) + ' ' + r1(xt + 34) + ' ' + (y - 36) + ' ' + r1(xt + 62) + ' ' + y + 'H' + r1(xt + 13) + 'L' + r1(xt - 26) + ' ' + top + 'Z', 'fb-flux'); for (i = 0; i < 22; i++) { P.circle(xt - 66 + i * 5.4, y - 13 - (i * 7 % 13) * (1 - Math.abs(i - 11) / 13), 1.1, 'fb-grain'); } }
        else { P.poly([[xt - 2, y - 22], [xt + 2, y - 22], [xt + 11, y - 1], [xt - 12, y - 3]], 'fb-arc'); }
        if (o.kind === 'rod') {
            P.add('<g transform="rotate(14 ' + r1(xt) + ' ' + (y - 22) + ')">'); P.rect(xt - 7, y - 128, 14, 104, 'wd-part'); P.rect(xt - 3, y - 142, 6, 120, 'mk-hub'); P.add('</g>');
        } else if (o.kind === 'tig') {
            P.path('M' + r1(xt - 11) + ' ' + (y - 34) + 'L' + r1(xt - 14) + ' ' + (y - 78) + 'V' + (y - 132) + 'H' + r1(xt + 14) + 'V' + (y - 78) + 'L' + r1(xt + 11) + ' ' + (y - 34) + 'Z', 'wd-part');
            P.poly([[xt - 3, y - 46], [xt - 3, y - 30], [xt, y - 20], [xt + 3, y - 30], [xt + 3, y - 46]], 'mk-hub');
            P.add('<g transform="rotate(62 ' + r1(xt + 12) + ' ' + (y - 4) + ')">'); P.rect(xt + 9, y - 78, 5, 72, 'mk-hub'); P.add('</g>');
        } else {
            P.path('M' + r1(xt - 13) + ' ' + (y - 38) + 'L' + r1(xt - 17) + ' ' + (y - 66) + 'V' + (y - 132) + 'H' + r1(xt + 17) + 'V' + (y - 66) + 'L' + r1(xt + 13) + ' ' + (y - 38) + 'Z', 'wd-part');
            P.rect(xt - 6, y - 38, 12, 6, 'mk-hub'); P.rect(xt - 1.6, y - 32, 3.2, 11, 'mk-hub');
        }
        lab(P, xt - (o.kind === 'rod' ? 22 : 28), y - 96, o.t.el, 'end', 'wd-gtxt');
        var ya = y - (o.kind === 'tig' ? 74 : 62), xa = xt + (o.kind === 'rod' ? 52 : 34) + (o.kind === 'tig' ? 46 : 0); P.line(xa, ya, Math.min(xa + 56, x1 - 10), ya, 'mk-turn'); P.head(Math.min(xa + 64, x1 - 2), ya, 0, 'mk-turnhead', 9); lab(P, Math.min(xa, x1 - C.tl(o.t.v)), ya - 9, o.t.v);
        lab(P, x0, y + th + 22, o.t.Q, 'start', 'wd-gtxt');
        return out(W, H, P, 'The torch over the weld, cut along the weld');
    }

    /* ── A welded joint in section. o: W, kind 'butt' | 'tee', t1, t2, t { t1, t2 } ── */
    function joint(o) {
        var W = Math.round(o.W), P = new U.Pen(), big = Math.max(o.t1, o.t2), k = cl(74 / big, 0.2, 60), a = Math.max(9, o.t1 * k), b = Math.max(9, o.t2 * k), x = W / 2, H, y;
        if (o.kind === 'tee') {
            var xw = Math.min(W * 0.34, 150), h = 110, y0 = 40 + h, w = Math.min(a, b), z = cl(0.62 * w, 9, 34);
            P.rect(x - xw, y0, 2 * xw, a, 'wd-part'); P.rect(x - b / 2, y0 - h, b, h, 'wd-part');
            [-1, 1].forEach(function (s) { P.path('M' + r1(x + s * b / 2) + ' ' + y0 + 'V' + r1(y0 - z) + 'Q' + r1(x + s * (b / 2 + 0.62 * z)) + ' ' + r1(y0 - 0.62 * z) + ' ' + r1(x + s * (b / 2 + z)) + ' ' + y0 + 'Z', 'mk-on'); });
            P.ext(x - b / 2, y0 - h - 3, x - b / 2, 20); P.ext(x + b / 2, y0 - h - 3, x + b / 2, 20); P.dimH(x - b / 2, x + b / 2, 24, ''); lab(P, x + b / 2 + 10, 28, o.t.t2);
            P.ext(x + xw + 3, y0, x + xw + 20, y0); P.ext(x + xw + 3, y0 + a, x + xw + 20, y0 + a); P.dimV(x + xw + 16, y0, y0 + a, ''); lab(P, Math.min(x + xw + 24, W - C.tl(o.t.t1)), y0 + a / 2 + 4 + (x + xw + 24 > W - C.tl(o.t.t1) ? a / 2 + 16 : 0), o.t.t1);
            H = y0 + a + 26;
        } else {
            y = 34 + big * 0 + Math.max(a, b); var xl = Math.min(W * 0.36, 190), g = Math.min(4, 0.12 * Math.min(a, b)) + 1.5, c = Math.tan(PI / 6), ya = y - a, yb = y - b;
            P.poly([[x - xl, ya], [x - g - a * c, ya], [x - g, y], [x - xl, y]], 'wd-part'); P.poly([[x + xl, yb], [x + g + b * c, yb], [x + g, y], [x + xl, y]], 'wd-part');
            var L = [x - g - a * c - 3, ya], R = [x + g + b * c + 3, yb], cap = cl(0.09 * Math.min(a, b) + 2, 3, 8);
            P.path('M' + pt([x - g - 1, y]) + 'L' + pt([L[0] + 3, L[1]]) + 'L' + pt(L) + 'Q' + pt([(L[0] + R[0]) / 2, (L[1] + R[1]) / 2 - 2 * cap]) + ' ' + pt(R) + 'L' + pt([R[0] - 3, R[1]]) + 'L' + pt([x + g + 1, y]) + 'Q' + pt([x, y + 6]) + ' ' + pt([x - g - 1, y]) + 'Z', 'mk-on');
            [[-1, a, o.t.t1, ya], [1, b, o.t.t2, yb]].forEach(function (q) { var xe = x + q[0] * xl, xd = xe + q[0] * 16; P.ext(xe + q[0] * 3, q[3], xd + q[0] * 4, q[3]); P.ext(xe + q[0] * 3, y, xd + q[0] * 4, y); P.dimV(xd, q[3], y, q[1] > C.tl(q[2]) + 6 ? q[2] : '', q[0] > 0 ? 1 : 0); if (q[1] <= C.tl(q[2]) + 6) { lab(P, q[0] < 0 ? Math.max(2, xe) : Math.min(W - 2, xe), y + 20, q[2], q[0] < 0 ? 'start' : 'end'); } });
            H = y + 34;
        }
        return out(W, H, P, 'The welded joint in section');
    }

    /* ── The make-up of each carbon equivalent. o: W, rows [{ name, total, text, parts [[symbol, value]] }] ── */
    function bars(o) {
        var W = Math.round(o.W), P = new U.Pen(), x0 = W < 420 ? 62 : 84, x1 = W - 58, hi = Math.max.apply(null, o.rows.map(function (r) { return r.total; }).concat([1e-6])), k = (x1 - x0) / hi, y = 12;
        o.rows.forEach(function (r) {
            var x = x0; lab(P, x0 - 8, y + 18, r.name, 'end', r.on ? 'wd-gtxt' : 'wd-dtxt');
            r.parts.forEach(function (q, i) { var w = q[1] * k; if (w < 0.3) { return; } P.rect(x, y, w, 26, q[0] === 'C' ? 'mk-on' : i % 2 ? 'wd-part' : 'mk-hub'); if (w > C.tl(q[0]) + 5) { P.text(x + w / 2, y + 17.5, q[0], q[0] === 'C' ? 'mk-num' : 'wd-gtxt', 'middle'); } x += w; });
            P.text(x + 7, y + 18, r.text, 'wd-gtxt'); y += 38;
        });
        return out(W, y - 4, P, 'The share of each element in each carbon equivalent');
    }

    /* ── The bent profile. o: W, F (the form), P (the lengths), t (text of a length) ── */
    function profile(o) {
        var W = Math.round(o.W), P = new U.Pen(), b = [Infinity, -Infinity, Infinity, -Infinity], pad = 46;
        o.F.seg.forEach(function (s) { s.lo.concat(s.hi).forEach(function (p) { b[0] = Math.min(b[0], p[0]); b[1] = Math.max(b[1], p[0]); b[2] = Math.min(b[2], p[1]); b[3] = Math.max(b[3], p[1]); }); });
        var w = Math.max(1e-6, b[1] - b[0]), h = Math.max(1e-6, b[3] - b[2]), k = Math.min((W - 2 * pad) / w, 300 / h), H = h * k + 2 * pad, ox = (W - w * k) / 2;
        function S(p) { return [ox + (p[0] - b[0]) * k, H - pad - (p[1] - b[2]) * k]; }
        var edge = [], cen = [0, 0], used = [];
        o.F.seg.forEach(function (s) { s.lo.concat(s.hi).forEach(function (p) { p = S(p); edge.push(p); cen[0] += p[0]; cen[1] += p[1]; }); if (s.kind === 'leg') { for (var i = 1; i < 12; i++) { edge.push(S([s.lo[0][0] + (s.lo[1][0] - s.lo[0][0]) * i / 12, s.lo[0][1] + (s.lo[1][1] - s.lo[0][1]) * i / 12])); } } });
        cen = [cen[0] / edge.length, cen[1] / edge.length];
        o.F.seg.forEach(function (s) { if (s.kind === 'leg') { P.path(line(s.lo.map(S).concat(s.hi.map(S).reverse()), true), 'wd-part'); } });
        o.F.seg.forEach(function (s) { if (s.kind === 'bend') { P.path(line(s.lo.map(S).concat(s.hi.map(S).reverse()), true), 'mk-on'); } });
        function clear(pts) { var m = Infinity; pts.forEach(function (p) { edge.concat(used).forEach(function (q) { m = Math.min(m, Math.hypot(p[0] - q[0], p[1] - q[1])); }); if (p[0] < 6 || p[0] > W - 6 || p[1] < 6 || p[1] > H - 6) { m = Math.min(m, -1); } }); return m; }
        function run(a, c) { var l = [], n = Math.max(4, Math.ceil(Math.hypot(c[0] - a[0], c[1] - a[1]) / 9)); for (var i = 0; i <= n; i++) { l.push([a[0] + (c[0] - a[0]) * i / n, a[1] + (c[1] - a[1]) * i / n]); } return l; }
        /* each leg with its length, on the side with room, away from the middle where both sides are free */
        o.F.legs.forEach(function (L, i) {
            var a = [L.a[0] - L.u[0] * L.s0, L.a[1] - L.u[1] * L.s0], c = [L.b[0] + L.u[0] * L.s1, L.b[1] + L.u[1] * L.s1], T = o.P.t, best = null;
            [-1, 1].forEach(function (s) {
                var q = s > 0 ? [L.m[0] * T, L.m[1] * T] : [0, 0], A = S([a[0] + q[0], a[1] + q[1]]), B = S([c[0] + q[0], c[1] + q[1]]), g = Math.atan2(B[1] - A[1], B[0] - A[0]), nx = Math.sin(g) * s, ny = -Math.cos(g) * s, m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
                [22, 40, 58].forEach(function (off, j) {
                    var A1 = [A[0] + nx * off, A[1] + ny * off], B1 = [B[0] + nx * off, B[1] + ny * off], tw = C.tl(o.t(o.P.legs[i])) / 2, tm = [m[0] + nx * (off + 10), m[1] + ny * (off + 10)], line_ = run(A1, B1), txt = run([tm[0] - Math.cos(g) * tw, tm[1] - Math.sin(g) * tw], [tm[0] + Math.cos(g) * tw, tm[1] + Math.sin(g) * tw]);
                    var free = Math.min(clear(line_), clear(txt) + 4), away = (m[0] - cen[0]) * nx + (m[1] - cen[1]) * ny > 0, score = Math.min(free, 17) * 10 + (away ? 12 : 0) - j * 9;
                    if (!best || score > best.score) { best = { score: score, A: A, B: B, off: off * (s > 0 ? -1 : 1), all: line_.concat(txt) }; }
                });
            });
            /* dim() moves to the left of its direction on the page for a positive offset */
            dim(P, best.A, best.B, best.off, o.t(o.P.legs[i])); used = used.concat(best.all);
        });
        /* each bend with its number and angle */
        o.F.seg.forEach(function (s) {
            if (s.kind !== 'bend') { return; }
            var n = s.lo.length, mi = Math.floor(n / 2), lo = S(s.lo[mi]), hi = S(s.hi[mi]), ux = hi[0] - lo[0], uy = hi[1] - lo[1], l = Math.hypot(ux, uy) || 1, t = o.names[s.i], tw = C.tl(t) / 2, best = null; ux /= l; uy /= l;
            [1, -1].forEach(function (d) { [14, 22, 32, 44].forEach(function (off, j) { var c = d > 0 ? hi : lo, x = c[0] + d * ux * (off + Math.abs(ux) * tw), y = c[1] + d * uy * off, f = clear(run([x - tw, y], [x + tw, y])), sc = Math.min(f, 11) * 10 - j * 6 + (d === s.dir ? 4 : 0); if (!best || sc > best.sc) { best = { sc: sc, x: x, y: y, tw: tw }; } }); });
            lab(P, best.x, best.y + 4, t, 'middle', 'wd-gtxt'); used = used.concat(run([best.x - tw, best.y], [best.x + tw, best.y]));
        });
        return out(W, H, P, 'The bent profile with the length of each leg');
    }

    /* ── The flat pattern. o: W, P (the lengths), b width of the part, t(text of a length), names ── */
    function flat(o) {
        var W = Math.round(o.W), P = new U.Pen(), x0 = 12, x1 = W - 34, k = (x1 - x0) / o.P.flat, h = cl(o.b * k, 44, 130), y0 = 40, B = o.P.B, i, y = y0 + h + 26, ends = [-1e9, -1e9];
        function X(v) { return x0 + v * k; }
        P.rect(x0, y0, x1 - x0, h, 'wd-part');
        B.forEach(function (q) { P.rect(X(q.x0), y0, Math.max(1.5, (q.x1 - q.x0) * k), h, 'fb-zone'); });
        B.forEach(function (q, j) {
            P.line(X(q.x), y0 - 4, X(q.x), y0 + h, 'fb-line'); P.ext(X(q.x), y0 + h + 3, X(q.x), y + 4 + 22 * j);
            var t = o.names[j], w = C.tl(t) / 2, c = cl(X(q.x), w + 2, W - w - 2), row = c - w > ends[0] + 5 ? 0 : c - w > ends[1] + 5 ? 1 : -1; if (row < 0) { t = String(j + 1); w = C.tl(t) / 2; c = X(q.x); row = c - w > ends[0] + 5 ? 0 : 1; } ends[row] = c + w; P.text(c, y0 - 9 - 14 * row, t, 'wd-gtxt cd-bg', 'middle');
        });
        P.ext(x0, y0 + h + 3, x0, y + 4 + 22 * B.length); P.ext(x1, y0 + h + 3, x1, y + 4 + 22 * B.length);
        B.forEach(function (q, j) { dimLeft(P, x0, X(q.x), y + 22 * j, o.t(q.x), W); }); dimLeft(P, x0, x1, y + 22 * B.length, o.t(o.P.flat), W);
        P.ext(x1 + 3, y0, x1 + 18, y0); P.ext(x1 + 3, y0 + h, x1 + 18, y0 + h); P.line(x1 + 14, y0, x1 + 14, y0 + h, 'wd-dim'); P.head(x1 + 14, y0, -PI / 2, 'bs-dimhead', 5); P.head(x1 + 14, y0 + h, PI / 2, 'bs-dimhead', 5);
        along(P, x1 + 25, y0 + h / 2, -PI / 2, o.t(o.b));
        return out(W, y + 22 * B.length + 12, P, 'The flat pattern with the position of each bend line');
    }
    /* a dimension from the left edge with its text over the line, or beside it when it is short */
    function dimLeft(P, a, b, y, t, W) { P.line(a, y, b, y, 'wd-dim'); P.head(a, y, PI, 'bs-dimhead', 5); P.head(b, y, 0, 'bs-dimhead', 5); var w = C.tl(t); if (b - a > w + 4) { P.text((a + b) / 2, y - 5, t, 'wd-dtxt cd-bg', 'middle'); } else { P.text(Math.min(b + 7, W - w), y + 4, t, 'wd-dtxt cd-bg'); } }

    /* ── One bend with its setbacks. o: W, th, r, t, K, t { r, t, is, os, n, a } ── */
    function detail(o) {
        var W = Math.round(o.W), P = new U.Pen(), th = o.th, a = Math.tan(th / 2), q = cl(o.r / o.t, 0.25, 6), osr = (q + 1) * a, leg = 1.3 + 0.35 * q, lt = Math.max(C.tl(o.t2.is), C.tl(o.t2.os)) + 16, k = 54, t, r, G, up, lift, right, x0, y0;
        /* the largest scale at which the bend, its setbacks and their names fit */
        for (; k > 3; k *= 0.95) { t = k; r = q * k; G = leg * k; right = Math.max(osr * k, (r + t) * Math.sin(th) + Math.max(0, G * Math.cos(th))) + Math.max(26, (r + t) * a * 0.55) + 48; up = (r + t) * (1 - Math.cos(th)) + G * Math.sin(th); if (Math.max(lt, G + C.tl(o.t2.t) + 28) + right <= W && up <= 200) { break; } }
        lift = Math.max(up, t) + (th > PI / 2 ? t * Math.abs(Math.cos(th)) : 0); x0 = Math.max(lt, G + C.tl(o.t2.t) + 28); x0 += Math.max(0, (W - x0 - right) / 2); y0 = 26 + Math.max(lift, r + t + 12);
        function N(v, g) { return [x0 + v * Math.sin(g), y0 - (r + t) + v * Math.cos(g)]; }                     /* a point at the radius v and angle g of the bend */
        function arc(v) { var l = [], n = 26; for (var i = 0; i <= n; i++) { l.push(N(v, th * i / n)); } return l; }
        var e = [Math.cos(th), -Math.sin(th)], O1 = N(r + t, th), I1 = N(r, th), end = function (p) { return [p[0] + e[0] * G, p[1] + e[1] * G]; };
        P.poly([[x0 - G, y0 - t], [x0, y0 - t], [x0, y0], [x0 - G, y0]], 'wd-part'); P.poly([O1, I1, end(I1), end(O1)], 'wd-part');
        P.path(line(arc(r + t).concat(arc(r).reverse()), true), 'mk-on');
        var rn = r + o.K * t; P.pline([[x0 - G, y0 - t + o.K * t]].concat(arc(rn), [end(N(rn, th))]), 'fb-neutral');
        var ax = x0 + (r + t) * a, ix = x0 + r * a; P.line(x0, y0, ax, y0, 'wd-hidden'); P.line(O1[0], O1[1], ax, y0, 'wd-hidden'); P.line(x0, y0 - t, ix, y0 - t, 'wd-hidden'); P.line(I1[0], I1[1], ix, y0 - t, 'wd-hidden');
        /* below: the inside setback, then the outside one */
        var y1 = y0 + 24, y2 = y0 + 46; P.ext(x0, y0 + 3, x0, y2 + 4); P.ext(ix, y0 + 3, ix, y1 + 4); P.ext(ax, y0 + 3, ax, y2 + 4);
        dimLeft2(P, x0, ix, y1, o.t2.is); dimLeft2(P, x0, ax, y2, o.t2.os);
        var xt = x0 - G; P.ext(xt - 3, y0 - t, xt - 20, y0 - t); P.ext(xt - 3, y0, xt - 20, y0); P.dimV(xt - 16, y0 - t, y0, ''); lab(P, xt - 22, y0 - t / 2 + 4, o.t2.t, 'end');
        /* the radius from its centre and the bend angle beside the bent leg */
        var cx = x0, cy = y0 - t - r, m = N(r, th * 0.5); P.circle(cx, cy, 1.8, 'wd-leaddot'); P.line(cx, cy, m[0], m[1], 'wd-dim'); P.head(m[0], m[1], Math.atan2(m[1] - cy, m[0] - cx), 'fb-dimhead', 7); lab(P, cx - 7, cy + (th > PI / 2 ? 4 : -2), o.t2.r, 'end');
        var R2 = Math.max(26, (r + t) * a * 0.55), am = th / 2, hx = ax + R2 + 8; P.ext(ax + 3, y0, hx, y0); P.path('M' + pt([ax + R2, y0]) + 'A' + r1(R2) + ' ' + r1(R2) + ' 0 0 0 ' + pt([ax + R2 * Math.cos(th), y0 - R2 * Math.sin(th)]), 'wd-dimarc'); lab(P, ax + (R2 + 6) * Math.cos(am * 0.8), y0 - (R2 + 6) * Math.sin(am * 0.8) + 4, o.t2.a);
        return out(W, y2 + 14, P, 'One bend with its inside radius, neutral axis and setbacks');
    }
    /* a dimension with its text to the left of it */
    function dimLeft2(P, a, b, y, t) { P.line(a, y, b, y, 'wd-dim'); P.head(a, y, PI, 'bs-dimhead', 5); P.head(b, y, 0, 'bs-dimhead', 5); P.text(a - 9, y + 4, t, 'wd-dtxt cd-bg', 'end'); }

    /* ── Punch and die in section. o: W, V, t, b included angle, da and pa angles of the die and the punch, rd shoulder radius, rp punch tip radius, r inside radius,
       t2 { V, t, F, p, d } ── */
    function brake(o) {
        var W = Math.round(o.W), P = new U.Pen(), al = (PI - o.b) / 2, V = o.V, da = o.da, ph = PI / 2 - da / 2, tl = o.rd * Math.tan(ph / 2), wd = V / 2 + tl + Math.max(0.3 * V, 1.2 * o.t), gd = V / 2 / Math.tan(da / 2), hd = gd + 0.3 * V, leg = V / 2 / Math.cos(al) + 0.55 * V + o.t;
        var cx = V / 2 + tl, cp = [cx - o.rd * Math.sin(al), -o.rd + o.rd * Math.cos(al)], ya = cp[1] - cp[0] * Math.tan(al), R = o.r + o.t, yc = ya + R / Math.cos(al), top = Math.max(ya + leg * Math.sin(al) + o.t, 0.5 * V + o.t), wmax = Math.max(wd, leg * Math.cos(al) + o.t * Math.sin(al)), hp = Math.max(top, 0.85 * V) + 0.25 * V;
        var k = Math.min((W - 40) / (2 * wmax), 300 / (hp + hd)), x0 = W / 2, y0 = 46 + hp * k;
        function S(x, y) { return [x0 + x * k, y0 - y * k]; }
        /* the die */
        var D = [S(-wd, 0), S(-cx, 0)], i, n = 8;
        for (i = 1; i <= n; i++) { var g = ph * i / n; D.push(S(-cx + o.rd * Math.sin(g), -o.rd + o.rd * Math.cos(g))); }
        D.push(S(0, -gd)); for (i = n; i >= 1; i--) { g = ph * i / n; D.push(S(cx - o.rd * Math.sin(g), -o.rd + o.rd * Math.cos(g))); } D.push(S(cx, 0), S(wd, 0), S(wd, -hd), S(-wd, -hd));
        P.path(line(D, true), 'wd-part');
        /* the sheet: two legs and the bend between them */
        var u = [Math.cos(al), Math.sin(al)], m = [-Math.sin(al), Math.cos(al)], ce = [0, yc], lo = [], hi = [];
        for (i = -14; i <= 14; i++) { g = al * i / 14; lo.push([R * Math.sin(g), yc - R * Math.cos(g)]); hi.push([o.r * Math.sin(g), yc - o.r * Math.cos(g)]); }
        var L1 = (leg - 0) - R * Math.tan(al), ex = function (p, s) { return [p[0] + s * u[0] * L1, p[1] + u[1] * L1]; };
        var low = [ex(lo[0], -1)].concat(lo, [ex(lo[28], 1)]), up = [ex(hi[0], -1)].concat(hi, [ex(hi[28], 1)]);
        P.path(line(low.concat(up.slice().reverse()).map(function (p) { return S(p[0], p[1]); }), true), 'mk-on');
        /* the punch: the tip, its flanks up to the body, and the body */
        var yi = yc - o.r, rp = Math.min(o.rp, o.r), hb = Math.min(o.pa, o.b) / 2, yp = yi + rp, bw = cl(0.2 * V + 0.6 * rp, 1.05 * rp * Math.cos(hb), Math.max(0.42 * V, 1.3 * rp)), Q = [], gm = PI / 2 - hb;
        for (i = -8; i <= 8; i++) { g = gm * i / 8; Q.push([rp * Math.sin(g), yp - rp * Math.cos(g)]); }
        var yb = Q[16][1] + Math.max(0, bw - Q[16][0]) / Math.tan(hb), yt = Math.max(hp, yb + 0.05 * V);
        P.path(line([[-bw, yt], [-bw, yb]].concat(Q, [[bw, yb], [bw, yt]]).map(function (p) { return S(p[0], p[1]); }), true), 'mk-hub');
        /* force, thickness and opening */
        var F0 = S(0, yt); P.arrow(F0[0], F0[1] - 38, F0[0], F0[1] - 2); lab(P, F0[0] + 12, F0[1] - 22, o.t2.F, 'start', 'fl-ltxt');
        var bL = S(-V / 2, 0), bR = S(V / 2, 0), yd = S(0, -hd)[1] + 24; P.ext(bL[0], S(0, -hd)[1] + 3, bL[0], yd + 4); P.ext(bR[0], S(0, -hd)[1] + 3, bR[0], yd + 4); P.ext(bL[0], bL[1] + 3, bL[0], S(0, -hd)[1]); P.ext(bR[0], bR[1] + 3, bR[0], S(0, -hd)[1]); P.dimH(bL[0], bR[0], yd, '', true); P.text((bL[0] + bR[0]) / 2, yd + 16, o.t2.V, 'wd-dtxt cd-bg', 'middle');
        var a0 = S(low[0][0], low[0][1]), a1 = S(up[0][0], up[0][1]), ux = -u[0], uy = -u[1]; P.ext(a0[0] + ux * 3, a0[1] + uy * 3, a0[0] + ux * 15, a0[1] + uy * 15); P.ext(a1[0] + ux * 3, a1[1] + uy * 3, a1[0] + ux * 15, a1[1] + uy * 15);
        P.line(a0[0] + ux * 11, a0[1] + uy * 11, a1[0] + ux * 11, a1[1] + uy * 11, 'wd-dim'); [a0, a1].forEach(function (p) { P.head(p[0] + ux * 11, p[1] + uy * 11, Math.atan2(a1[1] - a0[1], a1[0] - a0[0]), 'bs-dimhead', 5); });
        var tx = (a0[0] + a1[0]) / 2 + ux * 11, ty = (a0[1] + a1[1]) / 2 + uy * 11; lab(P, Math.max(2, Math.min(tx + 4, W / 2 - bw * k - C.tl(o.t2.t) - 8) - C.tl(o.t2.t) / 2), ty - 9, o.t2.t);
        /* the tip radius beside the punch, or below the die where the punch leaves no room */
        var pp = S(bw, yt), yn = yd + 34; if (o.t2.p) { if (pp[0] + 12 + C.tl(o.t2.p) < W) { lab(P, pp[0] + 10, pp[1] + 14, o.t2.p); } else { lab(P, W / 2, yn, o.t2.p, 'middle'); yn += 18; } }
        if (o.t2.d) { lab(P, W / 2, yn, o.t2.d, 'middle'); yn += 18; }
        return out(W, yn - 10, P, 'The sheet between the punch and the die');
    }

    /* ── Wiping: the sheet held on the die and its edge turned down by the punch. o: W, t, rp, rd, t2 { t, F, c } ── */
    function wiping(o) {
        var W = Math.round(o.W), P = new U.Pen(), s = o.rd + o.rp + o.t, k = cl(46 / o.t, 0.1, 40), t, rd, rp; k = Math.min(k, 120 / s); t = Math.max(9, o.t * k); rd = Math.max(4, o.rd * k); rp = Math.max(4, o.rp * k);
        var L = Math.min(150, W * 0.36), x = Math.max(W * 0.48, L + C.tl(o.t2.t) + 26), y = 170, h = 96, B = rd + t + 62;
        P.path('M' + r1(x - L) + ' ' + y + 'H' + r1(x - rd) + 'A' + r1(rd) + ' ' + r1(rd) + ' 0 0 1 ' + r1(x) + ' ' + r1(y + rd) + 'V' + r1(y + B) + 'H' + r1(x - L) + 'Z', 'wd-part');
        P.rect(x - L, y - t - h * 0.55, L - rd - 4, h * 0.55, 'wd-part2');
        P.path('M' + r1(x - L) + ' ' + r1(y - t) + 'H' + r1(x - rd) + 'A' + r1(rd + t) + ' ' + r1(rd + t) + ' 0 0 1 ' + r1(x + t) + ' ' + r1(y + rd) + 'V' + r1(y + rd + 46) + 'H' + r1(x) + 'V' + r1(y + rd) + 'A' + r1(rd) + ' ' + r1(rd) + ' 0 0 0 ' + r1(x - rd) + ' ' + y + 'H' + r1(x - L) + 'Z', 'mk-on');
        var px = x + t + 1, pb = y + rd + 24, pw = Math.max(46, rp + 20); P.path('M' + r1(px) + ' ' + r1(y - t - h) + 'V' + r1(pb - rp) + 'A' + r1(rp) + ' ' + r1(rp) + ' 0 0 0 ' + r1(px + rp) + ' ' + r1(pb) + 'H' + r1(px + pw) + 'V' + r1(y - t - h) + 'Z', 'mk-hub');
        var fy = y - t - h; P.arrow(px + pw / 2, fy - 38, px + pw / 2, fy - 2); if (px + pw / 2 + 12 + C.tl(o.t2.F) > W - 2) { lab(P, px + pw / 2 - 10, fy - 22, o.t2.F, 'end', 'fl-ltxt'); } else { lab(P, px + pw / 2 + 12, fy - 22, o.t2.F, 'start', 'fl-ltxt'); }
        P.arrow(x - L / 2 - rd / 2, y - t - h * 0.55 - 26, x - L / 2 - rd / 2, y - t - h * 0.55 - 2, 'fl-force', 'fl-head', 7); lab(P, x - L / 2 - rd / 2, y - t - h * 0.55 - 31, 'Pad', 'middle', 'fl-ltxt');
        P.ext(x - L - 3, y - t, x - L - 18, y - t); P.ext(x - L - 3, y, x - L - 18, y); P.dimV(x - L - 14, y - t, y, ''); lab(P, x - L - 20, y - t / 2 + 4, o.t2.t, 'end');
        lab(P, cl(x, C.tl(o.t2.c) / 2 + 2, W - C.tl(o.t2.c) / 2 - 2), y + B + 20, o.t2.c, 'middle');
        return out(W, y + B + 30, P, 'The sheet between the die, the pad and the punch');
    }

    window.FABDRAW = { torch: torch, joint: joint, bars: bars, profile: profile, flat: flat, detail: detail, brake: brake, wiping: wiping };
})();
