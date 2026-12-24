/* mech-draw.js – drawings for the mechanism pages: a four bar linkage, a slider crank, a cam with its follower, a scissor lift and the
   carriages of a linear guide, and the button that sets a drawing in motion. Shared code: calc-core.js, fluid-power-ui.js for the pen. */
(function () {
    'use strict';
    var U = window.HUI, C = window.CORE, PI = Math.PI;
    if (!U || !C) { return; }
    function r1(v) { return +(+v).toFixed(1); }
    function cl(x, a, b) { return Math.max(a, Math.min(b, x)); }
    function out(W, H, P, t) { return U.svg(Math.round(W), Math.round(H), P, t); }
    /* a flat bar between two pins, with round ends and pin holes */
    function bar(P, p, q, w, cls, pins) {
        var g = Math.atan2(q[1] - p[1], q[0] - p[0]), nx = -Math.sin(g) * w, ny = Math.cos(g) * w;
        P.path('M' + r1(p[0] + nx) + ' ' + r1(p[1] + ny) + 'A' + r1(w) + ' ' + r1(w) + ' 0 0 1 ' + r1(p[0] - nx) + ' ' + r1(p[1] - ny) + 'L' + r1(q[0] - nx) + ' ' + r1(q[1] - ny) + 'A' + r1(w) + ' ' + r1(w) + ' 0 0 1 ' + r1(q[0] + nx) + ' ' + r1(q[1] + ny) + 'Z', cls);
        if (pins !== false) { P.circle(p[0], p[1], w * 0.42, 'mk-pin'); P.circle(q[0], q[1], w * 0.42, 'mk-pin'); }
    }
    /* a fixed bearing under a pin */
    function ground(P, x, y, s) {
        P.path('M' + r1(x - s) + ' ' + r1(y + 1.7 * s) + 'L' + r1(x - 0.62 * s) + ' ' + r1(y) + 'A' + r1(0.62 * s) + ' ' + r1(0.62 * s) + ' 0 0 1 ' + r1(x + 0.62 * s) + ' ' + r1(y) + 'L' + r1(x + s) + ' ' + r1(y + 1.7 * s) + 'Z', 'wd-part2');
        P.line(x - 1.5 * s, y + 1.7 * s, x + 1.5 * s, y + 1.7 * s, 'hy-fixed');
        for (var i = -2; i <= 2; i++) { P.line(x + i * 0.62 * s, y + 1.7 * s, x + i * 0.62 * s - 5, y + 1.7 * s + 6, 'hy-hatch'); }
    }
    /* an arc with a head, a to b in degrees from the right, anticlockwise positive */
    function turn(P, x, y, R, a, b, cls, hcls) {
        var t = PI / 180, A = [x + R * Math.cos(a * t), y - R * Math.sin(a * t)], B = [x + R * Math.cos(b * t), y - R * Math.sin(b * t)], s = b > a ? 1 : -1;
        P.path('M' + r1(A[0]) + ' ' + r1(A[1]) + 'A' + r1(R) + ' ' + r1(R) + ' 0 ' + (Math.abs(b - a) > 180 ? 1 : 0) + ' ' + (s > 0 ? 0 : 1) + ' ' + r1(B[0]) + ' ' + r1(B[1]), cls || 'wd-loadarc');
        P.head(B[0], B[1], -(b * t + s * PI / 2) + s * 3.5 / R, hcls || 'wd-loadhead', 7);
    }
    /* a label clear of what lies under it */
    function lab(P, x, y, t, anchor, cls) { P.text(x, y, t, (cls || 'wd-dtxt') + ' cd-bg', anchor); }
    /* a scale that fits the box [x0, x1, y0, y1] in W by Hm, with pad on every side */
    function fit(b, W, Hm, pad) {
        var w = Math.max(1e-9, b[1] - b[0]), h = Math.max(1e-9, b[3] - b[2]), k = Math.min((W - 2 * pad) / w, (Hm - 2 * pad) / h), H = h * k + 2 * pad, ox = (W - w * k) / 2;
        return { k: k, H: H, X: function (x) { return ox + (x - b[0]) * k; }, Y: function (y) { return H - pad - (y - b[2]) * k; } };
    }
    function box(pts) { var b = [Infinity, -Infinity, Infinity, -Infinity]; pts.forEach(function (p) { b[0] = Math.min(b[0], p[0]); b[1] = Math.max(b[1], p[0]); b[2] = Math.min(b[2], p[1]); b[3] = Math.max(b[3], p[1]); }); return b; }

    /* ── Four bar linkage. o: W, m (the mechanism), now, sweep, T2 and T4 (signs), F [Fx, Fy], t { a, b, c, d, F, T4, T2 } ── */
    function linkage(o) {
        var m = o.m, W = Math.round(o.W), P = new U.Pen(), O2 = [m.x2, m.y2], O4 = [m.x4, m.y4], pts = [O2, O4], n = o.now;
        o.sweep.forEach(function (s) { pts.push(s.A, s.B, s.P); });
        var f = fit(box(pts), W, W < 420 ? 300 : 360, 44), X = f.X, Y = f.Y, w = cl(0.045 * Math.min(m.a, m.b, m.c) * f.k + 4, 5, 9);
        function S(p) { return [X(p[0]), Y(p[1])]; }
        function curve(k, cls) { P.pline(o.sweep.map(function (s) { return S(s[k]); }), cls); }
        curve('A', 'mk-way'); curve('B', 'mk-way'); if (m.p > 0) { curve('P', 'mk-track'); }
        ground(P, X(O2[0]), Y(O2[1]), 9); ground(P, X(O4[0]), Y(O4[1]), 9);
        var A = S(n.A), B = S(n.B), Q = S(n.P), o2 = S(O2), o4 = S(O4);
        if (m.p > 0 && Math.hypot(Q[0] - A[0], Q[1] - A[1]) > 8 && Math.abs((B[0] - A[0]) * (Q[1] - A[1]) - (B[1] - A[1]) * (Q[0] - A[0])) > 60) { P.poly([A, B, Q], 'wd-part2'); }
        bar(P, o4, B, w, 'wd-part'); bar(P, A, B, w, 'wd-part'); if (m.p > 0) { P.circle(Q[0], Q[1], 3.4, 'mk-point'); }
        bar(P, o2, A, w, 'mk-on');
        /* names at the middle of each link, on the side away from the others */
        function name(p, q, t, away) { var g = Math.atan2(q[1] - p[1], q[0] - p[0]), nx = -Math.sin(g), ny = Math.cos(g), M = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], s = (M[0] - away[0]) * nx + (M[1] - away[1]) * ny >= 0 ? 1 : -1; lab(P, M[0] + s * nx * (w + 9), M[1] + s * ny * (w + 9) + 4, t, Math.abs(nx) < 0.35 ? 'middle' : s * nx > 0 ? 'start' : 'end'); }
        var mid = [(o2[0] + o4[0] + A[0] + B[0]) / 4, (o2[1] + o4[1] + A[1] + B[1]) / 4];
        name(o2, A, 'a', mid); name(A, B, 'b', mid); name(o4, B, 'c', mid);
        if (o.T2) { turn(P, o2[0], o2[1], w + 13, o.T2 > 0 ? 200 : 340, o.T2 > 0 ? 340 : 200); lab(P, o2[0], o2[1] + 40, o.t.T2, 'middle', 'fl-ltxt'); } else { lab(P, o2[0] - 16, o2[1] + 4, 'O2', 'end'); }
        if (o.T4) { turn(P, o4[0], o4[1], w + 13, o.T4 > 0 ? 200 : 340, o.T4 > 0 ? 340 : 200); lab(P, o4[0], o4[1] + 40, o.t.T4, 'middle', 'fl-ltxt'); } else { lab(P, o4[0] + 16, o4[1] + 4, 'O4'); }
        var Fm = Math.hypot(o.F[0], o.F[1]);
        if (Fm > 0) { var ux = o.F[0] / Fm, uy = -o.F[1] / Fm, tip = m.p > 0 ? Q : A; P.arrow(tip[0] - ux * 36, tip[1] - uy * 36, tip[0] - ux * 4, tip[1] - uy * 4); lab(P, cl(tip[0] - ux * 40, 40, W - 40), tip[1] - uy * 40 + (uy > 0.5 ? -4 : uy < -0.5 ? 12 : 4), o.t.F, ux > 0.35 ? 'end' : ux < -0.35 ? 'start' : 'middle', 'fl-ltxt'); }
        else if (m.p > 0) { lab(P, Q[0] + 8, Q[1] - 7, 'P'); }
        return out(W, Math.max(f.H, Math.max(o2[1], o4[1]) + 48), P, 'The linkage at the input angle, with the path of each moving point');
    }

    /* ── Slider crank. o: W, r, l, e, now, st (strokes), dir (1 anticlockwise), F (sign), T (sign), t { x, s, e, F, T } ── */
    function crank(o) {
        var W = Math.round(o.W), P = new U.Pen(), n = o.now, st = o.st, sl = 0.34 * o.r + 0.03 * o.l, Lx = o.r + st.x1 + sl + 0.3 * o.r, off = o.e !== 0 ? Math.max(54, C.tl(o.t.e) + 26) : 0, k = Math.min((W - 40 - off) / Lx, 118 / o.r), w = cl(0.09 * o.r * k, 5, 9);
        var y0 = Math.max(o.r * k + 34, o.e * k + 56), x0 = 20 + off + o.r * k + (W - 40 - off - Lx * k) / 2, ye = y0 - o.e * k, hb = cl(0.3 * o.r * k, 11, 22), yd = Math.max(ye + hb, y0 + 22) + 34, H = Math.max(y0 + o.r * k + 24, yd + 12);
        function X(x) { return x0 + x * k; } function Y(y) { return y0 - y * k; }
        var A = [X(o.r * Math.cos(n.th)), Y(o.r * Math.sin(n.th))], B = [X(n.x), ye], O = [x0, y0], wb = sl * k;
        P.circle(x0, y0, o.r * k, 'mk-way');
        /* the guide of the slider over its stroke */
        var g0 = X(st.x0) - wb - 8, g1 = X(st.x1) + wb + 8;
        [-1, 1].forEach(function (s) { var yy = ye + s * hb; P.line(g0, yy, g1, yy, 'hy-fixed'); for (var x = g0 + 4; x < g1 - 3; x += 9) { P.line(x, yy, x + 5, yy + s * 6, 'hy-hatch'); } });
        P.line(X(-o.r) - 8, y0, g1, y0, 'wd-axis'); if (Math.abs(o.e * k) > 3) { P.line(g0 - 6, ye, g1 + 4, ye, 'wd-axis'); }
        ground(P, x0, y0, 9); P.rect(B[0] - wb, ye - hb + 1, 2 * wb, 2 * hb - 2, 'wd-part', 2);
        bar(P, A, B, w, 'wd-part'); bar(P, O, A, w + 1, 'mk-on');
        turn(P, x0, y0, cl(o.r * k + 11, 20, 999), o.dir > 0 ? 225 : 285, o.dir > 0 ? 285 : 225, 'mk-turn', 'mk-turnhead');
        var ng = Math.atan2(A[1] - O[1], A[0] - O[0]); lab(P, (O[0] + A[0]) / 2 - Math.sin(ng) * -(w + 10), (O[1] + A[1]) / 2 + Math.cos(ng) * -(w + 10) + 4, 'r', 'middle');
        lab(P, (A[0] + B[0]) / 2, (A[1] + B[1]) / 2 - w - 7, 'l', 'middle');
        /* the travel of the slider: the stroke, and where it is now */
        P.ext(X(st.x0), ye + hb + 9, X(st.x0), yd + 4); P.ext(X(st.x1), ye + hb + 9, X(st.x1), yd + 4); P.dimH(X(st.x0), X(st.x1), yd, o.t.s);
        if (o.F) { var xf = B[0] + (o.F > 0 ? wb + 4 : wb + 40), up = o.F > 0 ? 36 : -36; xf = Math.min(xf, W - (o.F > 0 ? 42 : 6)); P.arrow(xf, ye, xf + up, ye); lab(P, Math.min(W - 4, B[0] + wb + 40), ye - hb - 10, o.t.F, 'end', 'fl-ltxt'); }
        if (off) { var xe = X(-o.r) - 18; P.ext(xe - 4, ye, g0 - 8, ye); P.ext(xe - 4, y0, X(-o.r) - 8, y0); P.line(xe, y0, xe, ye, 'wd-dim'); P.head(xe, y0, PI / 2, 'bs-dimhead', 5); P.head(xe, ye, -PI / 2, 'bs-dimhead', 5); P.text(xe - 7, (y0 + ye) / 2 + 4, o.t.e, 'wd-dtxt cd-bg', 'end'); }
        return out(W, H, P, 'The slider crank at the crank angle, with the stroke of the slider');
    }

    /* ── A cam and its follower. o: W, g (the cam), S (its shape), th (cam angle), N points, lift [min, max], t { Rb, pa, e } ── */
    function cam(o) {
        var W = Math.round(o.W), P = new U.Pen(), g = o.g, S = o.S, prof = [], pitch = [], R = 0, D = g.dir;
        o.pts.forEach(function (q) { prof.push(q.P); if (q.C) { pitch.push(q.C); } R = Math.max(R, Math.hypot(q.P[0], q.P[1])); });
        var now = S.at(o.th), top = g.type === 'arm' ? 0 : g.Rb + g.Rr + o.lift[1], c = Math.cos(D * o.th), s = Math.sin(D * o.th);
        function F(p) { return [c * p[0] - s * p[1], s * p[0] + c * p[1]]; }                          /* the cam turned to its angle now */
        var b = [-R, g.type === 'arm' ? Math.max(R, g.c + 0.2 * R) : R, -R, g.type === 'arm' ? Math.max(R, S.R0 + 0.4 * R) : Math.max(R, top) + 0.75 * R], f = fit(b, W, W < 420 ? 330 : 400, 26), X = f.X, Y = f.Y, k = f.k;
        function line(a, cls, close) { var d = a.map(function (p, j) { p = F(p); return (j ? 'L' : 'M') + r1(X(p[0])) + ' ' + r1(Y(p[1])); }).join('') + (close ? 'Z' : ''); P.path(d, cls); }
        line(prof, 'mk-cam', true); P.circle(X(0), Y(0), g.Rb * k, 'mk-way'); if (pitch.length) { line(pitch, 'mk-way'); }
        var sh = cl(0.28 * g.Rb * k, 5, 26); P.circle(X(0), Y(0), sh, 'mk-hub'); var kw = F([0, 1]); P.line(X(0) + kw[0] * sh, Y(0) - kw[1] * sh, X(0) + kw[0] * sh * 1.45, Y(0) - kw[1] * sh * 1.45, 'mk-keyway');
        P.line(X(0) - R * k - 8, Y(0), X(0) + R * k + 8, Y(0), 'wd-axis'); P.line(X(0), Y(0) + R * k + 8, X(0), Y(b[3]) + 4, 'wd-axis');
        turn(P, X(0), Y(0), sh + 13, D > 0 ? 200 : 340, D > 0 ? 340 : 200, 'mk-turn', 'mk-turnhead');
        if (g.type === 'flat') {
            var yf = Y(now.u[1]), fw = Math.max(o.face[1], -o.face[0], 0.2 * g.Rb) * k + 8, stem = cl(0.14 * g.Rb * k, 6, 14), y9 = Y(b[3]) + 2;
            P.rect(X(0) - stem, y9, 2 * stem, yf - 9 - y9, 'wd-part'); P.rect(X(0) - fw, yf - 10, 2 * fw, 10, 'wd-part'); P.circle(X(now.u[0]), yf, 3, 'mk-point'); guide(P, X(0), Y(top + 0.45 * R), stem);
        } else {
            var x = X(now.u[0]), y = Y(now.u[1]), rr = Math.max(3, g.Rr * k), nx = now.n[0], ny = -now.n[1];
            if (g.type === 'arm') { ground(P, X(g.c), Y(0), 9); bar(P, [X(g.c), Y(0)], [x, y], 7, 'wd-part'); }
            else { var hw = cl(0.45 * rr, 4, 12), yt = Y(b[3]) + 2; P.rect(x - hw, yt, 2 * hw, y - yt, 'wd-part'); guide(P, x, Y(top + 0.45 * R), hw); }
            P.circle(x, y, rr, 'wd-part'); P.circle(x, y, Math.max(1.8, rr * 0.28), 'mk-pin');
            /* the common normal and the direction in which the follower moves */
            var L = rr + 40, vx = g.type === 'arm' ? Math.sin(S.ps0 + now.m[0]) : 0, vy = g.type === 'arm' ? -Math.cos(S.ps0 + now.m[0]) : -1;
            if (Math.abs(now.pa) > 0.01) { P.line(x + nx * (rr + 12), y + ny * (rr + 12), x - nx * L, y - ny * L, 'mk-normal'); P.line(x, y, x + vx * L, y + vy * L, 'mk-dir'); lab(P, x - nx * L + (nx > 0 ? -5 : 5), y - ny * L - 2, o.t.pa, nx > 0 ? 'end' : 'start'); }
        }
        return out(W, f.H, P, 'The cam and its follower at the cam angle');
    }
    /* the guide of a stem: a cut bushing on both sides */
    function guide(P, x, y, w) { [-1, 1].forEach(function (s) { P.rect(s < 0 ? x - w - 11 : x + w + 1, y - 13, 10, 26, 'wd-part2'); for (var i = 0; i < 4; i++) { P.line(s < 0 ? x - w - 11 : x + w + 1, y - 7 + i * 6.5, s < 0 ? x - w - 1 : x + w + 11, y - 13 + i * 6.5, 'hy-hatch'); } }); }

    /* ── A scissor lift. o: W, s (the lift), th, t0, t1, t { H, w, W, F, l } ── */
    function lift(o) {
        var W = Math.round(o.W), P = new U.Pen(), s = o.s, T = window.SCISSOR, p = T.pins(s, o.th), hi = T.pins(s, o.t1), lo = T.pins(s, o.t0), act = T.actuator(s, o.th), i, xp = Math.max(s.L, s.xw) + 0.06 * s.L;
        var pts = [[-0.06 * s.L, 0], [xp, 0], [0, hi.H]]; [s.a, s.b].forEach(function (a) { [o.t0, o.t1].forEach(function (t) { pts.push(T.point(s, t, a)); }); });
        var f = fit(box(pts), W - 66, W < 420 ? 330 : 400, 30), X = function (x) { return f.X(x) + 58; }, Y = f.Y, k = f.k, w = cl(0.022 * s.L * k, 3.4, 7), wh = w + 2.5;
        function Q(q) { return [X(q[0]), Y(q[1])]; }
        var y0 = Y(0), x0 = X(-0.06 * s.L), x1 = X(xp);
        P.line(x0 - 6, y0, x1 + 6, y0, 'hy-fixed'); for (var x = x0; x < x1 + 4; x += 10) { P.line(x, y0, x - 5, y0 + 6, 'hy-hatch'); }
        /* the platform at its lowest and highest */
        [lo.H, hi.H].forEach(function (h) { P.line(x0, Y(h), x1, Y(h), 'mk-way'); });
        P.rect(X(-0.03 * s.L), Y(s.y0) + wh, X(0.03 * s.L) - X(-0.03 * s.L), Math.max(0, y0 - Y(s.y0) - wh), 'wd-part2');
        P.rect(X(0.3 * s.L), Y(s.y0) + wh, x1 - 6 - X(0.3 * s.L), Math.max(2, y0 - Y(s.y0) - wh), 'wd-part2');
        /* arms B behind, arms A in front, and the actuator between them */
        for (i = 0; i < s.n; i++) { bar(P, Q(p.right[i]), Q(p.left[i + 1]), w, 'wd-part2', false); }
        actuator(P, Q(act.p), Q(act.q), cl(0.03 * s.L * k, 4.5, 9), o.lmin * k);
        for (i = 0; i < s.n; i++) { bar(P, Q(p.left[i]), Q(p.right[i + 1]), w, 'wd-part', false); }
        var ytop = Y(p.H), yu = Y(p.H - s.yp); P.rect(x0, ytop, x1 - x0, Math.max(5, yu - ytop - wh), 'wd-part');
        p.left.concat(p.right, p.mid).forEach(function (q, j) { P.circle(X(q[0]), Y(q[1]), j === s.n + 1 || j === 2 * s.n + 1 ? wh : w * 0.5, j === s.n + 1 || j === 2 * s.n + 1 ? 'mk-hub' : 'mk-pin'); });
        P.circle(Q(act.p)[0], Q(act.p)[1], w * 0.55, 'mk-pin'); P.circle(Q(act.q)[0], Q(act.q)[1], w * 0.55, 'mk-pin');
        P.arrow(X(s.xw), ytop - 34, X(s.xw), ytop - 1); lab(P, X(s.xw) + 8, ytop - 22, o.t.W, X(s.xw) > W - 90 ? 'end' : 'start', 'fl-ltxt');
        P.ext(x0 - 4, ytop, 26, ytop); P.ext(x0 - 10, y0, 26, y0); P.dimV(30, y0, ytop, o.t.H);
        return '<svg viewBox="0 ' + r1(Math.min(0, ytop - 46)) + ' ' + W + ' ' + r1(f.H + 4 - Math.min(0, ytop - 46)) + '" width="' + W + '" height="' + r1(f.H + 4 - Math.min(0, ytop - 46)) + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="The scissor lift at the height entered, from the side">' + P.s + '</svg>';
    }
    /* a cylinder from p to q: the tube at p, the rod out to q */
    function actuator(P, p, q, w, lmin) {
        var g = Math.atan2(q[1] - p[1], q[0] - p[0]), L = Math.hypot(q[0] - p[0], q[1] - p[1]), t = Math.min(L * 0.92, Math.max(L * 0.35, lmin * 0.86)), c = Math.cos(g), s = Math.sin(g);
        function at(u, v) { return [p[0] + u * c - v * s, p[1] + u * s + v * c]; }
        P.poly([at(t - 2, -w * 0.45), at(L, -w * 0.45), at(L, w * 0.45), at(t - 2, w * 0.45)], 'mk-rod'); P.poly([at(w * 0.6, -w), at(t, -w), at(t, w), at(w * 0.6, w)], 'mk-on'); P.poly([at(0, -w * 0.55), at(w * 0.8, -w * 0.55), at(w * 0.8, w * 0.55), at(0, w * 0.55)], 'mk-on');
    }

    /* ── The carriages of a linear guide. o: W, cars [{ x, y, i, j }], lab [text for each], worst, xs, ys, masses and forces with a place [x, y, z, name],
       t { d, c } the largest spacings, size [length, width of a carriage] ── */
    function plan(o) {
        var W = Math.round(o.W), P = new U.Pen(), pts = [], a = o.size[0], b = o.size[1], i;
        o.cars.forEach(function (c) { pts.push([c.x - a * 0.7, c.y - b], [c.x + a * 0.7, c.y + b]); }); o.at.forEach(function (q) { pts.push([q[0], q[1]]); }); pts.push([0, 0]);
        var bx = box(pts), f = fit(bx, W, W < 420 ? 260 : 300, 46), X = f.X, Y = f.Y, k = f.k, hw = cl(0.2 * b * k, 3, 9), ex = X(bx[0]) - 14, fx = X(bx[1]) + 14;
        o.ys.forEach(function (y) { P.rect(ex, Y(y) - hw, fx - ex, 2 * hw, 'wd-part'); for (var x = ex + 16; x < fx - 8; x += 34) { P.circle(x, Y(y), hw * 0.42, 'mk-pin'); } });
        var x0 = X(Math.min.apply(null, o.xs) - a * 0.62), x1 = X(Math.max.apply(null, o.xs) + a * 0.62), y0 = Y(Math.max.apply(null, o.ys) + b * 0.62), y1 = Y(Math.min.apply(null, o.ys) - b * 0.62);
        P.rect(x0, y0, x1 - x0, y1 - y0, 'mk-table', 3);
        o.cars.forEach(function (c, j) { var cw = Math.max(20, a * k * 0.9), ch = Math.max(18, b * k * 0.86); P.rect(X(c.x) - cw / 2, Y(c.y) - ch / 2, cw, ch, j === o.worst ? 'mk-on mk-worst' : 'mk-on', 2); P.text(X(c.x), Y(c.y) + 4, String(j + 1), 'mk-num', 'middle'); });
        /* the loads stand outside the table. Where the carriages are too close for a figure each, only the governing one has its own */
        var gap = Infinity, sx = o.xs.slice().sort(function (p, q) { return p - q; }), ym = Math.max.apply(null, o.ys), yl = Math.min.apply(null, o.ys); sx.forEach(function (x, j) { if (j) { gap = Math.min(gap, (x - sx[j - 1]) * k); } });
        o.cars.forEach(function (c, j) { var ch = Math.max(18, b * k * 0.86); if (gap < 54 && j !== o.worst) { return; } lab(P, X(c.x), c.y === ym ? y0 - 6 : c.y === yl ? y1 + 14 : Y(c.y) - ch / 2 - 7, o.lab[j], 'middle', 'fl-ltxt'); });
        o.at.forEach(function (q) { P.circle(X(q[0]), Y(q[1]), 4, 'mk-point'); lab(P, X(q[0]) + 8, Y(q[1]) - 6, q[3]); });
        if (o.xs.length > 1) { var s0 = Math.min.apply(null, o.xs), s1 = Math.max.apply(null, o.xs), yd = f.H + 6; P.ext(X(s0), y1 + (o.ys.length > 1 ? 18 : 4), X(s0), yd + 4); P.ext(X(s1), y1 + (o.ys.length > 1 ? 18 : 4), X(s1), yd + 4); P.dimH(X(s0), X(s1), yd, o.t.d); }
        if (o.ys.length > 1) { var u0 = Math.min.apply(null, o.ys), u1 = Math.max.apply(null, o.ys), xd = Math.min(W - 18, fx + 16); P.ext(fx + 3, Y(u0), xd + 4, Y(u0)); P.ext(fx + 3, Y(u1), xd + 4, Y(u1)); P.dimV(xd, Y(u0), Y(u1), o.t.c, 0); }
        return out(W, f.H + 16, P, 'The carriages seen from above, with the largest load on each');
    }
    /* the end view: rails, carriages and table, with the masses and forces at their height. u: which axis runs across, 0 for x and 1 for y */
    function view(o, u) {
        var W = Math.round(o.W), P = new U.Pen(), a = o.size[u], vals = u ? o.ys : o.xs, lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals), hc = 0.42 * o.size[1];
        var pts = [[lo - a * 0.8, -1.5 * hc], [hi + a * 0.8, 1.6 * hc]]; o.at.forEach(function (q) { pts.push([q[u], q[2]]); });
        var bx = box(pts), f = fit(bx, W, 230, 40), X = f.X, Y = f.Y, k = f.k, h = Math.max(9, hc * k), y0 = Y(0), base = y0 + 1.35 * h, x0 = X(bx[0]) - 6, x1 = X(bx[1]) + 6, i;
        var rl = u ? null : true;
        P.line(x0 - 6, base + 4, x1 + 6, base + 4, 'hy-fixed'); for (i = x0; i < x1 + 4; i += 10) { P.line(i, base + 4, i - 5, base + 10, 'hy-hatch'); }
        if (rl) { P.rect(x0, y0 - 1, x1 - x0, base + 5 - y0, 'wd-part'); }
        vals.forEach(function (v) {
            var cw = Math.max(16, a * k * 0.9), x = X(v);
            if (u) { var rw = cw * 0.3; P.poly([[x - rw, y0 - h * 0.2], [x + rw, y0 - h * 0.2], [x + rw * 0.72, y0 + h * 0.35], [x + rw, y0 + h * 0.8], [x + rw, base + 4], [x - rw, base + 4], [x - rw, y0 + h * 0.8], [x - rw * 0.72, y0 + h * 0.35]], 'wd-part'); P.path('M' + r1(x - cw / 2) + ' ' + r1(y0 - h) + 'H' + r1(x + cw / 2) + 'V' + r1(y0 + h * 0.75) + 'H' + r1(x + rw + 2) + 'V' + r1(y0 - h * 0.28) + 'H' + r1(x - rw - 2) + 'V' + r1(y0 + h * 0.75) + 'H' + r1(x - cw / 2) + 'Z', 'mk-on'); }
            else { P.rect(x - cw / 2, y0 - h, cw, h * 1.75, 'mk-on', 2); }
        });
        P.rect(X(lo - a * 0.62), y0 - h - 9, X(hi + a * 0.62) - X(lo - a * 0.62), 8, 'wd-part');
        P.line(X(0), Y(bx[3]) - 12, X(0), base, 'wd-axis');
        o.at.forEach(function (q) { P.circle(X(q[u]), Y(q[2]), 4, 'mk-point'); lab(P, X(q[u]) + 8, Y(q[2]) - 6, q[3]); });
        lab(P, X(0) + 4, Y(bx[3]) - 16, u ? 'From the end' : 'From the side', 'middle');
        return out(W, Math.max(f.H, base + 14), P, u ? 'The rails and carriages from the end' : 'The rail and its carriages from the side');
    }

    /* ── Motion. btn: the button, frame(p) draws the part p of a turn, from 0 to 1, end() draws the state entered again. secs: the time of one turn ── */
    function player(btn, secs, frame, end) {
        var on = false, t0 = 0, last = 0, p0 = 0;
        function label() { btn.textContent = on ? 'Stop the motion' : 'Show the motion'; btn.setAttribute('aria-pressed', on ? 'true' : 'false'); }
        function step(t) { if (!on) { return; } if (!t0) { t0 = t; } requestAnimationFrame(step); if (t - last > 28) { last = t; frame((p0 + (t - t0) / 1000 / secs) % 1); } }
        function stop(quiet) { if (!on) { return; } on = false; label(); if (!quiet) { end(); } }
        btn.addEventListener('click', function () { if (on) { stop(); } else { on = true; t0 = 0; last = 0; label(); requestAnimationFrame(step); } });
        label(); return { stop: stop, on: function () { return on; } };
    }
    /* ── A click on a chart ── ids: the figures, set(x, x0, x1) takes the value on the horizontal axis and the ends of the axis. While the motion plays, the charts are drawn again
       many times in a second, so the press and the release are matched by their place and not by the part of the drawing under them ── */
    function pick(ids, set) {
        ids.forEach(function (id) {
            var el = document.getElementById(id), p = null; if (!el) { return; } el.classList.add('mk-pick');
            el.addEventListener('pointerdown', function (e) { p = e.isPrimary && e.button === 0 ? [e.clientX, e.clientY] : null; });
            window.addEventListener('pointercancel', function () { p = null; });
            window.addEventListener('pointerup', function (e) {
                var q = p, s, d, b, x; p = null; if (!q || Math.hypot(e.clientX - q[0], e.clientY - q[1]) > 8) { return; }
                s = el.querySelector('svg[data-plot]'); if (!s) { return; }
                d = s.getAttribute('data-plot').split(',').map(Number); b = s.getBoundingClientRect(); x = (e.clientX - b.left) * s.viewBox.baseVal.width / b.width;
                if (!(b.width > 0) || e.clientY < b.top || e.clientY > b.bottom || x < d[0] - 14 || x > d[1] + 14) { return; }
                set(d[2] + (Math.max(d[0], Math.min(d[1], x)) - d[0]) / (d[1] - d[0]) * (d[3] - d[2]), d[2], d[3]);
            });
        });
    }
    /* writes a value on a round figure into the box of the position, as if it was typed. The page then draws every figure again. a, b: the ends of the range, e: distance to keep from them */
    function move(id, v, a, b, e) {
        var st = Math.pow(10, Math.floor(Math.log10((b - a) / 150))), x = Math.max(a + (e || 0), Math.min(b - (e || 0), Math.round(v / st) * st)), el = document.getElementById(id);
        el.value = String(+x.toFixed(3)); el.dispatchEvent(new Event('input', { bubbles: true }));
    }
    window.MECHDRAW = { pick: pick, move: move, linkage: linkage, crank: crank, cam: cam, lift: lift, plan: plan, view: view, player: player };
})();
