/* pump-draw.js – drawings for the pump pages: a pump in its piping between two vessels, pumps in parallel and in series, an
   impeller at two diameters, and bars for the parts of the total head. Shared code: calc-core.js, fluid-power-ui.js for the pen. */
(function () {
    'use strict';
    var U = window.HUI, PI = Math.PI;
    if (!U) { return; }
    function cl(x, a, b) { return Math.max(a, Math.min(b, x)); }

    /* an end suction pump on its base with its motor, seen from the side. x, y: where the axes of suction and discharge meet, s: size */
    function pump(P, x, y, s, off) {
        var on = off ? 'hy-steel' : 'pu-on';
        P.rect(x - 0.55 * s, y + 0.95 * s, 3.45 * s, 0.16 * s, 'hy-steel');
        P.poly([[x + 1.62 * s, y + 0.95 * s], [x + 1.72 * s, y + 0.4 * s], [x + 2.52 * s, y + 0.4 * s], [x + 2.62 * s, y + 0.95 * s]], 'hy-steel');      /* motor foot */
        P.rect(x + 1.5 * s, y - 0.52 * s, 1.15 * s, 1.04 * s, 'hy-steel', 0.06 * s);
        for (var i = -2; i <= 2; i++) { P.line(x + 1.6 * s, y + i * 0.17 * s, x + 2.55 * s, y + i * 0.17 * s, 'hy-hatch'); }
        P.rect(x + 2.65 * s, y - 0.44 * s, 0.22 * s, 0.88 * s, 'hy-steel', 0.08 * s);
        P.rect(x + 1.0 * s, y - 0.07 * s, 0.5 * s, 0.14 * s, 'hy-rod');
        P.rect(x + 1.12 * s, y - 0.2 * s, 0.26 * s, 0.4 * s, 'hy-steel');
        P.poly([[x + 0.3 * s, y - 0.44 * s], [x + 0.5 * s, y - 0.44 * s], [x + 0.62 * s, y - 0.24 * s], [x + 1.02 * s, y - 0.24 * s], [x + 1.02 * s, y + 0.24 * s], [x + 0.62 * s, y + 0.24 * s], [x + 0.5 * s, y + 0.44 * s], [x + 0.3 * s, y + 0.44 * s]], 'hy-steel');
        P.poly([[x - 0.36 * s, y + 0.95 * s], [x - 0.22 * s, y + 0.5 * s], [x + 0.22 * s, y + 0.5 * s], [x + 0.36 * s, y + 0.95 * s]], on);
        /* the casing with its suction and discharge branches, in sizes of s from the two axes */
        P.path([['M', -0.72, -0.24], ['L', -0.34, -0.28], ['L', -0.3, -0.5], ['Q', -0.28, -0.62, -0.17, -0.64], ['L', -0.17, -1], ['L', 0.17, -1], ['L', 0.17, -0.64], ['Q', 0.3, -0.62, 0.3, -0.5],
            ['L', 0.3, 0.5], ['Q', 0.3, 0.64, 0.16, 0.64], ['L', -0.16, 0.64], ['Q', -0.3, 0.64, -0.3, 0.5], ['L', -0.34, 0.28], ['L', -0.72, 0.24]].map(function (q) {
            return q[0] + q.slice(1).map(function (v, k) { return r1((k % 2 ? y : x) + v * s); }).join(' ');
        }).join('') + 'Z', on);
        P.rect(x - 0.84 * s, y - 0.4 * s, 0.12 * s, 0.8 * s, on);
        P.rect(x - 0.34 * s, y - 1.12 * s, 0.68 * s, 0.12 * s, on);
    }
    function r1(v) { return +v.toFixed(1); }

    /* a pipe along points, drawn as its wall with the liquid inside */
    function run(P, pts, w) {
        var d = pts.map(function (p, i) { return (i ? 'L' : 'M') + r1(p[0]) + ' ' + r1(p[1]); }).join('');
        P.add('<path d="' + d + '" class="fl-pipewall" stroke-width="' + r1(w + 3) + '"/><path d="' + d + '" class="fl-pipewater" stroke-width="' + r1(w) + '"/>');
    }
    /* a vessel: open at the top, or closed when it holds a pressure */
    function vessel(P, x1, x2, top, lev, bot, closed) {
        P.rect(x1, lev, x2 - x1, bot - lev, 'fl-water'); P.line(x1, lev, x2, lev, 'fl-surf');
        if (closed) { P.path('M' + r1(x1) + ' ' + r1(top + 8) + 'Q' + r1(x1) + ' ' + r1(top) + ' ' + r1(x1 + 10) + ' ' + r1(top) + 'L' + r1(x2 - 10) + ' ' + r1(top) + 'Q' + r1(x2) + ' ' + r1(top) + ' ' + r1(x2) + ' ' + r1(top + 8) + 'L' + r1(x2) + ' ' + r1(bot) + 'L' + r1(x1) + ' ' + r1(bot) + 'Z', 'fl-tank'); }
        else { P.pline([[x1, top], [x1, bot], [x2, bot], [x2, top]], 'fl-tank'); }
    }

    /* ── A pump between two vessels. o: W, z1, z2 (levels above the pump; z2 null for the suction side only), c1, c2 (closed vessels),
       zmin (lowest level, or null), t: words { z1, z2, p1, p2, Q, H, zmin } ── */
    function plant(o) {
        var W = Math.round(o.W), P = new U.Pen(), big = W >= 560, half = o.z2 === null, s = big ? 27 : W >= 420 ? 23 : 18, pw = big ? 9 : 7, t = o.t;
        var up = 104, all = [o.z1, half ? 0 : o.z2, o.zmin === null || o.zmin === undefined ? 0 : o.zmin].map(Math.abs), sc = up / Math.max(1e-9, Math.max.apply(null, all));
        var L = 40, tw = cl(W * (half ? 0.3 : 0.2), 62, 130), x1 = L, x2 = L + tw, lift = o.z1 < 0, xp = x2 + (half ? cl(W * 0.16, 44, 80) : cl(W * 0.1, 24, 84)) + 0.84 * s;
        function off(z, m) { var d = Math.abs(z) * sc; return z === 0 ? 0 : (z > 0 ? -1 : 1) * Math.max(d, m); }
        /* heights from the centre line of the pump, down is positive */
        var y1 = lift ? Math.max(30, off(o.z1, 30)) : Math.min(-16, off(o.z1, 16)), t1 = lift ? 14 : y1 - 30, b1 = lift ? y1 + 62 : 22;
        var y2 = half ? 0 : off(o.z2, 6), tp2 = y2 - 30, b2 = y2 + 46, yh = half ? -1.12 * s - 34 : Math.min(tp2 - 16, -1.12 * s - 18);
        var top = Math.min(t1, yh - (half ? 4 : pw / 2 + 8), half ? 0 : tp2) - 22, bot = Math.max(b1 + (t.p1 ? 16 : 0), 1.11 * s + 24, half ? 0 : b2 + (t.p2 ? 16 : 0)) + 10, y0 = -top, H = bot - top;
        function Y(v) { return y0 + v; }
        /* the height the levels are measured from */
        P.line(L - 26, Y(0), half ? xp + 2.9 * s : W - 8, Y(0), 'cd-centre');
        vessel(P, x1, x2, Y(t1), Y(y1), Y(b1), o.c1);
        P.level((x1 + (lift ? cl(tw * 0.62, 36, 90) : tw * 0.5)), Y(y1));
        if (lift) { var xi = x1 + 20; run(P, [[xi, Y(y1 + 42)], [xi, Y(0)], [xp - 0.84 * s, Y(0)]], pw); P.poly([[xi - pw, Y(y1 + 46)], [xi - pw / 2 - 1, Y(y1 + 36)], [xi + pw / 2 + 1, Y(y1 + 36)], [xi + pw, Y(y1 + 46)]], 'hy-steel'); }
        else { run(P, [[x2 - 1, Y(0)], [xp - 0.84 * s, Y(0)]], pw); }
        if (half) {
            run(P, [[xp, Y(-1.12 * s)], [xp, Y(yh)]], pw);
            P.arrow(xp, Y(yh + 4), xp, Y(yh - 16), 'pu-flow', 'fl-head', 8); P.text(xp + 10, Y(yh - 4), t.Q, 'fl-ltxt');
        } else {
            var r2 = W - 40, r1x = r2 - tw, xd = r1x + 16;
            run(P, [[xp, Y(-1.12 * s)], [xp, Y(yh)], [xd, Y(yh)], [xd, Y(Math.min(y2 + 24, b2 - 8))]], pw);
            vessel(P, r1x, r2, Y(tp2), Y(y2), Y(b2), o.c2);
            P.level(r1x + tw * 0.66, Y(y2));
            var xa = (xp + xd) / 2; P.arrow(xa - 16, Y(yh - pw / 2 - 7), xa + 16, Y(yh - pw / 2 - 7), 'pu-flow', 'fl-head', 8); P.text(xa, Y(yh - pw / 2 - 13), t.Q, 'fl-ltxt', 'middle');
            if (t.p2) { P.text((r1x + r2) / 2, Y(b2 + 16), t.p2, 'wd-dtxt', 'middle'); }
            if (o.z2 !== 0) { P.ext(r2 + 2, Y(y2), W - 12, Y(y2)); P.dimV(W - 17, Y(y2), Y(0), t.z2); }
        }
        pump(P, xp, Y(0), s);
        if (t.p1) { P.text((x1 + x2) / 2, Y(b1 + 16), t.p1, 'wd-dtxt', 'middle'); }
        if (o.zmin !== null && o.zmin !== undefined) {
            var ym = Y(o.zmin * -sc), a = Y(t1 + 4), b = Y(b1 - 4);
            if (ym > a && ym < b && Math.abs(ym - Y(y1)) > 2) { P.line(x1 + 2, ym, x2 - 2, ym, 'pu-min'); }
        }
        if (o.z1 !== 0) { P.ext(L - 26, Y(y1), x1 - 2, Y(y1)); P.dimV(L - 22, Y(y1), Y(0), t.z1); }
        if (t.H) { P.text(xp + 1.15 * s, Y(1.11 * s + 16), t.H, 'wd-dtxt', 'middle'); }
        return U.svg(W, H, P, o.label);
    }

    /* ── A pump that lifts a liquid from an open tank to a higher one, with the head between the two levels. o: W, t { P, Q, h, e } ── */
    function lift(o) {
        var W = Math.max(290, Math.round(o.W)), P = new U.Pen(), s = W >= 420 ? 26 : 21, pw = 8, t = o.t, H = 318, m = 10, tw = cl(W * 0.24, 72, 120), xr = W - Math.max(62, window.CORE.tl(t.h) + 28), y0 = H - 56, x1 = m, x2 = x1 + tw, y1 = y0 - 22, xp = x2 + 0.84 * s + 16, r1x = xr - tw, y2 = 74, b2 = 118, yh = 26, xd = r1x + 16;
        run(P, [[x2 - 1, y0], [xp - 0.84 * s, y0]], pw); vessel(P, x1, x2, y1 - 34, y1, y0 + 20); P.level(x1 + tw * 0.5, y1);
        run(P, [[xp, y0 - 1.12 * s], [xp, yh], [xd, yh], [xd, y2 + 24]], pw); vessel(P, r1x, xr, y2 - 32, y2, b2); P.level(r1x + tw * 0.62, y2);
        /* the flow beside the rising pipe */
        P.arrow(xp + pw / 2 + 11, y0 - 1.12 * s - 26, xp + pw / 2 + 11, y0 - 1.12 * s - 62, 'pu-flow', 'fl-head', 8); P.text(xp + pw / 2 + 21, y0 - 1.12 * s - 40, t.Q, 'fl-ltxt');
        pump(P, xp, y0, s);
        /* the head from level to level, its line outside the upper tank */
        var xv = xr + 16; P.ext(xr + 3, y2, xv + 4, y2); P.ext(xp + 1.1 * s, y1, xv + 4, y1); P.line(xv, y2, xv, y1, 'wd-dim'); P.head(xv, y2, -PI / 2, 'bs-dimhead', 5); P.head(xv, y1, PI / 2, 'bs-dimhead', 5); P.text(xv + 7, (y1 + y2) / 2 + 4, t.h, 'wd-dtxt cd-bg');
        P.text(xp + 3.05 * s, y0 + 5, t.P, 'fl-ltxt cd-bg'); P.text(xp + 1.15 * s, y0 + 1.11 * s + 15, t.e, 'wd-dtxt', 'middle');
        return U.svg(W, H, P, 'A pump that lifts liquid from an open tank to a higher one');
    }

    /* ── Piping drawn as one piece. bends(pts, r) rounds the corners of a line. net(P, list, tees, caps) draws every wall before the
       liquid, so that branches open into their header. list: [path, bore], tees: [x, y, side, branch bore, header bore] with side 1 when
       the branch comes from the right, -1 from the left and 0 from above, caps: [x, y, bore, down] ── */
    function bends(pts, r) {
        var d = 'M' + r1(pts[0][0]) + ' ' + r1(pts[0][1]), i;
        for (i = 1; i < pts.length - 1; i++) {
            var a = pts[i - 1], b = pts[i], c = pts[i + 1], u = Math.hypot(a[0] - b[0], a[1] - b[1]), v = Math.hypot(c[0] - b[0], c[1] - b[1]), q = Math.min(r, i === 1 ? u : u / 2, i === pts.length - 2 ? v : v / 2);
            var p = [b[0] + (a[0] - b[0]) * q / u, b[1] + (a[1] - b[1]) * q / u], e = [b[0] + (c[0] - b[0]) * q / v, b[1] + (c[1] - b[1]) * q / v], turn = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
            d += 'L' + r1(p[0]) + ' ' + r1(p[1]) + 'A' + r1(q) + ' ' + r1(q) + ' 0 0 ' + (turn > 0 ? 1 : 0) + ' ' + r1(e[0]) + ' ' + r1(e[1]);
        }
        i = pts[pts.length - 1]; return d + 'L' + r1(i[0]) + ' ' + r1(i[1]);
    }
    function net(P, list, tees, caps) {
        [1.5, 0].forEach(function (t) {
            var c = t ? 'fl-pipewall' : 'fl-pipewater', k = t ? 'pu-wallfill' : 'pu-waterfill';
            list.forEach(function (q) { P.add('<path d="' + q[0] + '" class="' + c + '" stroke-width="' + r1(q[1] + 2 * t) + '"/>'); });
            tees.forEach(function (q) {
                var b = q[3] / 2 + t, h = q[4] / 2 + t, f = Math.max(1, q[3] * 0.75 - t), m = q[2], x = q[0] + m * h, F = function (v) { return +v.toFixed(2); };
                if (!m) { x = q[1] - h; f = Math.max(1, q[3] * 0.5 - t); P.path('M' + F(q[0] - b) + ' ' + F(x - f) + 'A' + F(f) + ' ' + F(f) + ' 0 0 1 ' + F(q[0] - b - f) + ' ' + F(x) + 'V' + F(x + 2) + 'H' + F(q[0] + b + f) + 'V' + F(x) + 'A' + F(f) + ' ' + F(f) + ' 0 0 1 ' + F(q[0] + b) + ' ' + F(x - f) + 'Z', k); return; }
                P.path('M' + F(x + m * f) + ' ' + F(q[1] - b) + 'A' + F(f) + ' ' + F(f) + ' 0 0 ' + (m > 0 ? 1 : 0) + ' ' + F(x) + ' ' + F(q[1] - b - f) + 'L' + F(x - m * 2) + ' ' + F(q[1] - b - f) + 'L' + F(x - m * 2) + ' ' + F(q[1] + b + f) + 'L' + F(x) + ' ' + F(q[1] + b + f) + 'A' + F(f) + ' ' + F(f) + ' 0 0 ' + (m > 0 ? 1 : 0) + ' ' + F(x + m * f) + ' ' + F(q[1] + b) + 'Z', k);
            });
            caps.forEach(function (q) { var h = q[2] / 2 + t; var o = q[1] + (q[3] ? -1.5 : 1.5); P.path('M' + r1(q[0] - h) + ' ' + r1(o) + 'V' + r1(q[1]) + 'A' + r1(h) + ' ' + r1(h * 0.8) + ' 0 0 ' + (q[3] ? 0 : 1) + ' ' + r1(q[0] + h) + ' ' + r1(q[1]) + 'V' + r1(o) + 'Z', k); });
        });
    }

    /* ── Pumps in parallel or in series. o: W, kind, each [{ a, b, off }] (two lines of words for each pump), total ── */
    function bank(o) {
        var W = Math.round(o.W), P = new U.Pen(), n = o.each.length, s, pw, x, y, H, list = [], tees = [], caps = [], after = [];
        if (o.kind === 'par') {
            /* one bank of pumps, or two banks on both sides of a common discharge header when there is room for them */
            var two = n > 4 && W >= 470, rows = two ? Math.ceil(n / 2) : n, half = two ? W / 2 : W;
            s = rows > 6 ? 15 : two ? 19 : W >= 420 ? 24 : 20; pw = s >= 19 ? 7 : 5; var hw = pw + 3 + (n > 4 ? 2 : 0), rise = s >= 19 ? 17 : 14, rowH = s * 3.5 + (s >= 19 ? 20 : 18), R = pw * 1.9, xl = two ? 22 : 30, xr = two ? W / 2 : W - 30, dp = 1.9 * s + (two ? 14 : 18), y0 = 40 + 1.12 * s + rise + 8, lo = y0 + (rows - 1) * rowH, top = function (q) { return q - 1.12 * s - rise; }, ends = top(y0);
            var yi = lo + 1.2 * s + 18, Rh = hw * 1.7; H = yi + hw / 2 + 8;
            /* the suction header with its inlet below the pumps, and the discharge header with its outlet at the top */
            var yc = y0 - pw / 2 - 7;
            if (two) { list.push([bends([[0, yi], [W - xl, yi], [W - xl, yc]], Rh), hw], ['M' + xl + ' ' + r1(yi) + 'L' + xl + ' ' + r1(yc), hw]); tees.push([xl, yi, 0, hw, hw]); caps.push([W - xl, yc, hw]); }
            else { list.push([bends([[0, yi], [xl, yi], [xl, yc]], Rh), hw]); }
            caps.push([xl, yc, hw]);
            var yd = top(lo) + pw / 2 + 7; list.push(['M' + r1(xr) + ' ' + r1(yd) + 'L' + r1(xr) + ' 0', hw]); caps.push([xr, yd, hw, 1]);
            o.each.forEach(function (q, k) {
                var rt = two && k >= rows, m = rt ? -1 : 1, X = function (v) { return rt ? W - v : v; }; y = y0 + (rt ? k - rows : k) * rowH; var yt = top(y), xp = xl + dp, xv = (xp + 3 * s + xr) / 2 + (two ? 0 : 14);
                list.push(['M' + r1(X(xl)) + ' ' + r1(y) + 'L' + r1(X(xp - 0.8 * s)) + ' ' + r1(y), pw], [bends([[X(xp), y - 1.08 * s], [X(xp), yt], [xr, yt]], R), pw]);
                tees.push([X(xl), y, m, pw, hw], [xr, yt, -m, pw, hw]);
                after.push(function () {
                    P.add('<g' + (rt ? ' transform="translate(' + W + ' 0) scale(-1 1)"' : '') + '>'); valve(P, xv, yt, pw + 1, q.off); pump(P, xp, y0 + (rt ? k - rows : k) * rowH, s, q.off); P.add('</g>');
                    P.text(X(xp + 12), yt - 9, q.a, 'wd-dtxt', rt ? 'end' : ''); P.text(X((xp + 3 * s + xr - hw / 2) / 2), y0 + (rt ? k - rows : k) * rowH + 4, q.b, q.off ? 'fl-ptxt' : 'fl-ltxt', 'middle');
                });
            });
            net(P, list, tees, caps); after.forEach(function (g) { g(); });
            P.arrow(xr - hw / 2 - 9, 30, xr - hw / 2 - 9, 5, 'pu-flow', 'fl-head', 8); P.text(xr - hw / 2 - 17, 20, o.total, 'fl-ltxt', 'end');
        } else {
            /* rows of up to four pumps, the outlet of a row led back under it to the first pump of the next row */
            var most = W >= 420 ? 4 : W >= 300 ? 3 : 2, nr = Math.ceil(n / most), per = Math.ceil(n / nr), L = nr > 1 ? 26 : 8, unit = (W - L - (nr > 1 ? 18 : 6)) / per; s = Math.min(nr > 1 ? 21 : 25, unit / 5.2); pw = s >= 19 ? 7 : 5; var Rs = pw * 1.8, ris = 16, Y0 = 34 + ris + 1.12 * s, step = 1.12 * s + ris + 1.2 * s + 44 + 26, YR = function (k) { return Y0 + k * step + (k && k === nr - 1 ? 18 : 0); }, line = [[0, Y0]];      /* more room above the last row for the total flow */
            H = YR(nr - 1) + 1.2 * s + 42;
            o.each.forEach(function (q, i) {
                var row = Math.floor(i / per), col = i - row * per, yy = YR(row), X = L + col * unit + 1.35 * s, last = i === n - 1, end = col === per - 1, tp = yy - 1.12 * s - ris, xn = L + (col + 1) * unit + 0.12 * s;
                line.push([X - 0.8 * s, yy]);
                list.push([bends(line, Rs), pw]); line = [[X, yy - 1.08 * s], [X, tp]];
                if (last) { line.push([W, tp]); list.push([bends(line, Rs), pw]); P.arrow(W - 32, tp - pw / 2 - 8, W - 5, tp - pw / 2 - 8, 'pu-flow', 'fl-head', 8); P.text(W - 38, tp - pw / 2 - 4, o.total, 'fl-ltxt', 'end'); }
                else if (end) { var yb = yy + 1.2 * s + 50; line.push([W - 8, tp], [W - 8, yb], [9, yb], [9, YR(row + 1)]); }
                else { line.push([xn, tp], [xn, yy]); }
                after.push(function () { pump(P, X, yy, s, q.off); P.text(X + 1.1 * s, yy + 1.11 * s + 16, q.a, 'wd-dtxt', 'middle'); P.text(X + 1.1 * s, yy + 1.11 * s + 32, q.b, 'fl-ltxt', 'middle'); });
            });
            net(P, list, [], []); after.forEach(function (g) { g(); });
        }
        return U.svg(W, H, P, o.label);
    }
    /* a swing check valve in a level pipe */
    function valve(P, x, y, h, shut) {
        P.rect(x - 11, y - h, 22, 2 * h, 'hy-steel', 3); P.rect(x - 14, y - h - 2, 3, 2 * h + 4, 'hy-steel'); P.rect(x + 11, y - h - 2, 3, 2 * h + 4, 'hy-steel');
        P.line(x - 5, y - h + 3, shut ? x - 5 : x + 6, shut ? y + h - 3 : y + 1, 'fl-stem');
    }

    /* ── An impeller seen from its inlet, at its first and its new diameter: the vanes on the back shroud, the hub with its key.
       o: W, k (new over first), t: { d1, d2, n } ── */
    function impeller(o) {
        var W = Math.round(Math.min(o.W, 420)), P = new U.Pen(), R = Math.min(96, W * 0.31), k = o.k, cx = W / 2, cy = 44 + R, r = R * Math.min(1, k), rr = k > 1 ? R / k : R, i, j, trim = Math.abs(k - 1) > 1e-6, r0 = 0.36 * R, T = 24 * PI / 180;
        function at(q, g) { return r1(cx + q * Math.cos(g)) + ' ' + r1(cy + q * Math.sin(g)); }
        /* the metal cut off, or added, stands as a dashed circle */
        P.circle(cx, cy, r, 'hy-steel'); if (trim) { P.circle(cx, cy, rr, 'pu-old'); }
        /* seven vanes swept back from the direction of turning (clockwise), thicker in the middle than at the inlet edge */
        for (i = 0; i < 7; i++) {
            var a = [], b = [];
            for (j = 0; j <= 18; j++) { var u = j / 18, q = r0 * Math.pow(r / r0, u), g = i * 2 * PI / 7 - Math.log(q / r0) / Math.tan(T), h = (0.012 + 0.03 * Math.min(1, u * 5)) * R / q / Math.sin(T); a.push(at(q, g - h)); b.unshift(at(q, g + h)); }
            P.path('M' + a.join('L') + 'A' + r1(r) + ' ' + r1(r) + ' 0 0 1 ' + b.join('L') + 'Z', 'pu-on');
        }
        /* the hub, its bore and the keyway */
        P.circle(cx, cy, 0.25 * R, 'mk-hub'); var bo = 0.12 * R, kw = 0.045 * R, kt = bo + 0.055 * R, y0 = Math.sqrt(bo * bo - kw * kw);
        P.path('M' + r1(cx - kw) + ' ' + r1(cy - y0) + 'V' + r1(cy - kt) + 'H' + r1(cx + kw) + 'V' + r1(cy - y0) + 'A' + r1(bo) + ' ' + r1(bo) + ' 0 1 1 ' + r1(cx - kw) + ' ' + r1(cy - y0) + 'Z', 'cd-bore');
        P.line(cx - R - 9, cy, cx + R + 9, cy, 'cd-centre'); P.line(cx, cy - R - 9, cx, cy + R + 9, 'cd-centre');
        /* direction of turning */
        var ra = R + 17, a0 = -2.15, a1 = -1.0, d2 = '';
        for (j = 0; j <= 12; j++) { d2 += (j ? 'L' : 'M') + at(ra, a0 + (a1 - a0) * j / 12); }
        P.path(d2, 'mk-turn'); P.head(cx + ra * Math.cos(a1 + 0.07), cy + ra * Math.sin(a1 + 0.07), a1 + PI / 2 + 0.03, 'mk-turnhead', 9);
        P.text(cx, cy - ra - 9, o.t.n, 'wd-dtxt', 'middle');
        var ya = cy + R + 30, yb = ya + 26, w1 = Math.min(r, rr), w2 = Math.max(r, rr);
        function dim(w, y, t) { P.ext(cx - w, cy + 3, cx - w, y + 5); P.ext(cx + w, cy + 3, cx + w, y + 5); P.dimH(cx - w, cx + w, y, t); }
        if (trim) { dim(w1, ya, k < 1 ? o.t.d2 : o.t.d1); dim(w2, yb, k < 1 ? o.t.d1 : o.t.d2); } else { dim(R, ya, o.t.d1); }
        return U.svg(W, (trim ? yb : ya) + 12, P, 'Impeller seen from its inlet with its diameter' + (trim ? 's before and after the change' : ''));
    }

    /* ── Bars. rows: [name, value, words] ── */
    function bars(o) {
        var W = Math.round(o.W), P = new U.Pen(), rh = W < 420 ? 40 : 28, two = W < 420, nl = two ? 0 : cl(Math.max.apply(null, o.rows.map(function (r) { return r[0].length; })) * 6.6 + 10, 90, W * 0.44);
        var tw = Math.max.apply(null, o.rows.map(function (r) { return r[2].length; })) * 7 + 10, lo = Math.min(0, Math.min.apply(null, o.rows.map(function (r) { return r[1]; }))), hi = Math.max(1e-9, Math.max.apply(null, o.rows.map(function (r) { return r[1]; })));
        var a = nl + 4 + (lo < 0 ? tw : 0), b = W - tw - 4, k = Math.max(10, b - a) / (hi - lo), x0 = a - lo * k, y = 28;
        P.text(two ? 4 : 0, 14, o.name, 'pl-ctitle');
        o.rows.forEach(function (r) {
            var yb = y + (two ? 16 : 0), w = Math.abs(r[1]) * k;
            P.text(two ? 4 : nl, two ? y + 10 : yb + 14, r[0], 'wd-dtxt', two ? 'start' : 'end');
            P.line(x0, yb - 2, x0, yb + 21, 'pl-axis');
            if (w > 0.4) { P.rect(r[1] >= 0 ? x0 : x0 - w, yb + 1, w, 17, r[1] >= 0 ? 'pu-bar' : 'pu-bar2'); }
            P.text(r[1] >= 0 ? x0 + w + 6 : x0 - w - 6, yb + 14, r[2], 'wd-dtxt', r[1] >= 0 ? 'start' : 'end'); y += rh;
        });
        return U.svg(W, y + 6, P, o.name);
    }
    window.PUMPDRAW = { pump: pump, plant: plant, lift: lift, bank: bank, impeller: impeller, bars: bars };
})();
