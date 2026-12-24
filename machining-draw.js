/* machining-draw.js – drawings for the machining pages: a milling cutter in its cut, a part in a lathe, a drill and a tap in their hole and a
   tool bent by its cutting force. The tool is orange, the work and the machine are grey. Shared code: calc-core.js, fluid-power-ui.js for the pen,
   tool-draw.js for the tools and holders. */
(function () {
    'use strict';
    var U = window.HUI, C = window.CORE, T = window.TOOLDRAW, PI = Math.PI;
    if (!U || !C || !T) { return; }
    function r1(v) { return +(+v).toFixed(1); }
    function cl(x, a, b) { return Math.max(a, Math.min(b, x)); }
    function out(W, H, P, t) { return U.svg(Math.round(W), Math.round(H), P, t); }
    function pt(p) { return r1(p[0]) + ' ' + r1(p[1]); }
    function line(a, close) { return a.map(function (p, i) { return (i ? 'L' : 'M') + pt(p); }).join('') + (close ? 'Z' : ''); }
    function lab(P, x, y, t, anchor, cls) { P.text(x, y, t, (cls || 'wd-dtxt') + ' cd-bg', anchor); }
    /* an upright dimension with its text beside it */
    function dimV(P, x, y1, y2, t, side) {
        P.line(x, y1, x, y2, 'wd-dim'); P.head(x, y1, -PI / 2, 'bs-dimhead', 5); P.head(x, y2, PI / 2, 'bs-dimhead', 5);
        lab(P, x + (side || 1) * 7, (y1 + y2) / 2 + 4, t, side < 0 ? 'end' : 'start');
    }
    /* direction of turning as an arc about a centre, clockwise */
    function spin(P, x, y, r, a0, a1) {
        var d = [], i; for (i = 0; i <= 14; i++) { var g = a0 + (a1 - a0) * i / 14; d.push([x + r * Math.cos(g), y + r * Math.sin(g)]); }
        P.path(line(d), 'mk-turn'); P.head(x + r * Math.cos(a1 + 0.08), y + r * Math.sin(a1 + 0.08), a1 + PI / 2 + 0.04, 'mk-turnhead', 8);
    }
    /* a curve through points, closed */
    function smooth(a) {
        var n = a.length, d = 'M' + pt(a[0]), i, q = function (k) { return a[(k + n) % n]; };
        for (i = 0; i < n; i++) {
            var p0 = q(i - 1), p1 = q(i), p2 = q(i + 1), p3 = q(i + 2); if (p1[2] || p2[2]) { if (p1[2] && p2[2]) { d += 'L' + pt(p2); continue; } }
            var c1 = p1[2] ? p1 : [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = p2[2] ? p2 : [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
            d += 'C' + pt(c1) + ' ' + pt(c2) + ' ' + pt(p2);
        }
        return d + 'Z';
    }

    /* ── The end of a cutter seen along its axis, turning clockwise. big: a face mill with indexable inserts ── */
    function cutter(P, x, y, R, z, big) {
        var p = 2 * PI / z, g0 = PI / 2 - 0.12, i, a = [], at = function (r, g) { return [x + r * Math.cos(g), y + r * Math.sin(g)]; };
        if (!big) {
            var c = z <= 3 ? 0.42 : z <= 5 ? 0.52 : z <= 8 ? 0.7 : 0.84;
            for (i = 0; i < z; i++) {
                var g = g0 - i * p, k = function (r, f, s) { var q = at(R * r, g - f * p); if (s) { q.push(1); } a.push(q); };
                k(1, 0, 1); k(0.985, 0.12, 1); k(0.93, 0.36); k((0.93 + c) / 2, 0.58); k(c, 0.76); k(c * 0.98 + 0.02, 0.86); k((1 + c) / 2, 0.96);
            }
            P.path(smooth(a), 'mc-on'); return;
        }
        P.circle(x, y, R * 0.93, 'mc-on');
        for (i = 0; i < z; i++) { var h = g0 - i * p, w = Math.min(0.3 * p, 0.16), s = Math.min(R * 0.22, 0.5 * R * p); P.path(line([at(R, h), at(R - s, h), at(R - s, h - w), at(R * 0.985, h - w)], true), 'mc-dark'); }
        P.circle(x, y, R * 0.3, 'hy-steel');
    }
    /* a face mill from the side: body with its inserts, tip at u = 0 */
    function facemill(P, m, R, h) {
        T.rev(P, m, [[2, R * 0.93], [h * 0.45, R * 0.95], [h * 0.8, R * 0.72], [h, R * 0.72]], 'mc-on');
        var b = Math.min(R * 0.3, h * 0.45, 13); [-0.8, 0, 0.8].forEach(function (v) { T.poly(P, m, [[0, v * R - b / 2], [b, v * R - b / 2], [b, v * R + b / 2], [0, v * R + b / 2]], 'mc-dark'); });
    }

    /* ── Milling, from above and along the feed. o: W, D, z, ae, ap, pos 'side' | 'mid', t { D, ae, ap, n, vf } ── */
    function mill(o) {
        var W = Math.round(o.W), P = new U.Pen(), two = W >= 500, w1 = two ? W * 0.6 : W, x0 = C.tl(o.t.D) + 22, x1 = w1 - C.tl(o.t.ae) - 26, big = o.D > 32, R = Math.min(66, (x1 - x0) * (o.pos === 'side' ? 0.29 : 0.25)), k = 2 * R / o.D, ae = o.ae * k, xc = x0 + (x1 - x0) * 0.42, yc = 46 + R, H1 = yc + R + 46, side = o.pos === 'side', yf = yc + R, yu = side ? yf - ae : yc - ae / 2, yl = side ? yf : yc + ae / 2;
        /* the work, with the surface already cut behind the tool */
        if (side) { var xe = xc + Math.sqrt(Math.max(0, R * R - Math.pow(R - ae, 2))); P.path('M' + pt([x0, yf]) + 'L' + pt([xc, yf]) + 'A' + r1(R) + ' ' + r1(R) + ' 0 0 0 ' + pt([xe, yu]) + 'L' + pt([x1, yu]) + 'L' + pt([x1, yf + 30]) + 'L' + pt([x0, yf + 30]) + 'Z', 'wd-part'); }
        else { P.rect(x0, yu, x1 - x0, yl - yu, 'wd-part'); P.rect(x0, yu, xc - x0, yl - yu, 'wd-part2'); P.path('M' + pt([xc, yu]) + 'L' + pt([x0, yu]) + 'L' + pt([x0, yl]) + 'L' + pt([xc, yl]) + 'Z', 'mc-cut'); }
        cutter(P, xc, yc, R, cl(o.z, 1, 24), big);
        P.line(xc - R - 6, yc, xc + R + 6, yc, 'wd-axis'); P.line(xc, yc - R - 6, xc, yc + R + 6, 'wd-axis');
        spin(P, xc, yc, R + 11, -2.2, -1.0); lab(P, xc, yc - R - 21, o.t.n, 'middle');
        /* the feed ahead of the cutter */
        var ya = side ? Math.min(yu - 18, yc) : yc, xa = xc + R + 14; P.arrow(xa, ya, Math.min(xa + 54, x1 - 4), ya, 'pu-flow', 'fl-head', 8); if (side) { lab(P, xa, ya - 9, o.t.vf, 'start', 'fl-ltxt'); } else { lab(P, x1, yu - 8, o.t.vf, 'end', 'fl-ltxt'); }
        P.ext(xc - 3, yc - R, x0 - 16, yc - R); P.ext(x0 - 3, yf, x0 - 16, yf); if (!side) { P.ext(xc - 3, yf, x0 - 16, yf); } dimV(P, x0 - 12, yc - R, yf, o.t.D, -1);
        P.ext(x1 + 3, yu, x1 + 16, yu); if (side) { P.line(xc, yf, x1, yf, 'cd-hidden'); } P.ext(x1 + 3, yl, x1 + 16, yl); dimV(P, x1 + 12, yu, yl, o.t.ae, 1);
        /* the second view: the depth of the cut along the axis of the cutter */
        var ox = two ? w1 : 0, oy = two ? 0 : H1 + 6, w2 = two ? W - w1 : W, tw = C.tl(o.t.ap) + 26, room = w2 - tw - 24, hd = 30, k2 = Math.min(56 / Math.max(o.D * 0.5, o.ap), room / (side ? 1.55 * o.D : 1.1 * o.D), (big ? 104 : 66) / o.D, 78 / o.ap), D2 = o.D * k2, ap = o.ap * k2, e2 = o.ae * k2, xl = ox + tw + (side ? 0 : (room - D2) / 2), xb = side ? xl + D2 - e2 : xl + (D2 - e2) / 2, yb = oy + 170, xr = side ? Math.min(ox + w2 - 8, xb + e2 + Math.max(40, 0.55 * D2)) : xb + e2, cx = xl + D2 / 2;
        P.path(side ? line([[xb, yb], [xb + e2, yb], [xb + e2, yb - ap], [xr, yb - ap], [xr, yb + 36], [xb, yb + 36]], true) : line([[xb, yb], [xr, yb], [xr, yb + 36], [xb, yb + 36]], true), 'wd-part');
        var yh = oy + 10 + hd, len = yb - yh, m = T.up(cx, yb);
        if (big) { var hb = cl(0.5 * D2, 30, 56), ra = Math.min(D2 * 0.24, 22); T.box(P, m, hb - 1, len + 1, ra, 'hy-steel'); facemill(P, m, D2 / 2, Math.max(hb, ap + 8)); T.holder(P, T.up(cx, yh), ra, hd); }
        else { T.endmill(P, m, { r: D2 / 2, z: o.z, L: Math.max(ap + 16, len * 0.7), top: len + 1 }); T.holder(P, T.up(cx, yh), D2 / 2, hd); }
        P.line(cx, oy + 2, cx, yb + 8, 'wd-axis');
        P.ext(xl - 3, yb, xl - 16, yb); P.ext(xl - 3, yb - ap, xl - 16, yb - ap); dimV(P, xl - 12, yb - ap, yb, o.t.ap, -1);
        return out(W, two ? Math.max(H1, yb + 44) : yb + 44, P, 'The milling cutter in its cut, from above and along the feed');
    }

    /* the chuck of a lathe with its jaws on a bar of radius r. x: its face */
    function chuck(P, x, y, r, hb) {
        var h = Math.max(hb, r + 24); P.rect(x - 38, y - h, 32, 2 * h, 'hy-steel', 2);
        [-1, 1].forEach(function (s) { P.rect(x - 6, s < 0 ? y - r - 16 : y + r, 24, 16, 'hy-steel'); });
    }
    /* direction of turning, as an ellipse in front of the bar */
    function spinSide(P, x, y, r) { P.path('M' + pt([x + 3, y - r - 7]) + 'C' + pt([x - 11, y - r * 0.6]) + ' ' + pt([x - 11, y + r * 0.6]) + ' ' + pt([x + 1, y + r + 5]), 'mk-turn'); P.head(x + 4, y + r + 10, 1.05, 'mk-turnhead', 8); }
    /* an 80° insert with its cutting corner at (x, y), its body to the right and below (s 1) or above (s −1) */
    function insert(P, x, y, a, s) { var c = a * Math.cos(5 * PI / 180), t = a * Math.sin(5 * PI / 180); P.path(line([[x, y], [x + c, y + t * s], [x + c + t, y + (c + t) * s], [x + t, y + c * s]], true), 'mc-dark'); }
    /* a turning tool below its corner at (x, y): the shank down to yb, then the insert */
    function tool(P, x, y, yb) { var a = 20; P.path(line([[x + 4, y + a * 0.7], [x + 4, yb], [x + 32, yb], [x + 32, y + a * 0.75], [x + a * 0.8, y + 4]], true), 'mc-on'); insert(P, x, y, a, 1); }
    /* ── Turning, seen from above. o: W, op 'ext' | 'int' | 'face', d1, d2, t { d1, d2, L, ap, n, f } ── */
    function turn(o) {
        var W = Math.round(o.W), P = new U.Pen(), big = Math.max(o.d1, o.d2), op = o.op, m1 = C.tl(o.t.d1), m2 = C.tl(o.t.d2), H, x0 = 56, rm = 56;
        if (op === 'ext') {
            var xR = W - Math.max(66, m2 + 42), r1_ = rm, r2 = Math.min(rm - 5, rm * o.d2 / big), yc = 46 + rm + 8, xs = x0 + 48, xt = xs + (xR - xs) * 0.45;
            chuck(P, x0, yc, r1_, 0); P.path(line([[x0 - 4, yc - r1_], [xt, yc - r1_], [xt, yc - r2], [xR, yc - r2], [xR, yc + r2], [xt, yc + r2], [xt, yc + r1_], [x0 - 4, yc + r1_]], true), 'wd-part'); P.line(xt, yc - r2, xt, yc + r2, 'mc-edge'); P.line(x0 - 52, yc, xR + 10, yc, 'wd-axis');
            if (o.t.L) { P.line(xs, yc - r1_, xs, yc - r1_ + 10, 'cd-hidden'); } spinSide(P, x0 + 30, yc, r1_ - 14); lab(P, x0 + 32, yc - 6, o.t.n);
            tool(P, xt, yc + r2, yc + r1_ + 48);
            P.arrow(xt - 14, yc + r1_ + 26, xt - 58, yc + r1_ + 26, 'pu-flow', 'fl-head', 8); lab(P, xt - 14, yc + r1_ + 44, o.t.f, 'end', 'fl-ltxt');
            if (o.t.L) { P.ext(xs, yc - r1_ - 3, xs, 24); P.ext(xR, yc - r2 - 3, xR, 24); P.dimH(xs, xR, 28, o.t.L); }
            P.ext(xR + 3, yc - r2, xR + 14, yc - r2); P.ext(xR + 3, yc + r2, xR + 14, yc + r2); dimV(P, xR + 10, yc - r2, yc + r2, o.t.d2, 1);
            P.ext(xt + 3, yc - r1_, xt + 44, yc - r1_); lab(P, xt + 48, yc - r1_ - 3, o.t.d1);
            H = yc + r1_ + 58;
        } else if (op === 'int') {
            var xR2 = W - Math.max(78, m2 + 42), rb = 40, ra = Math.min(rb - 5, rb * o.d1 / big), yo = rb + 24, y2 = 46 + yo, xs2 = x0 + 44, xt2 = xs2 + (xR2 - xs2) * 0.4;
            chuck(P, x0, y2, yo, 0); [-1, 1].forEach(function (s) { P.path(line([[x0 - 4, y2 + s * yo], [xR2, y2 + s * yo], [xR2, y2 + s * rb], [xt2, y2 + s * rb], [xt2, y2 + s * ra], [x0 - 4, y2 + s * ra]], true), 'wd-part'); });
            P.line(xt2, y2 - rb, xt2, y2 + rb, 'mc-edge'); P.line(xR2, y2 - rb, xR2, y2 + rb, 'mc-edge');
            /* boring bar on the axis with its insert */
var h = Math.max(7, ra * 0.42), a = Math.min(18, rb * 0.45); P.path(line([[xt2 + 5, y2 - h], [xR2 + 40, y2 - h], [xR2 + 40, y2 + h], [xt2 + a + 12, y2 + h], [xt2 + a * 0.8, y2 + rb - 5], [xt2 + 5, y2 + rb - a * 0.6]], true), 'mc-on'); insert(P, xt2, y2 + rb, a, -1);
            P.line(x0 - 52, y2, xR2 + 48, y2, 'wd-axis'); lab(P, x0 + 4, 14, o.t.n);
            P.arrow(xt2 + 62, y2 - h - 9, xt2 + 24, y2 - h - 9, 'pu-flow', 'fl-head', 7); lab(P, xt2 + 67, y2 - h - 6, o.t.f, 'start', 'fl-ltxt');
            P.ext(xs2, y2 + yo + 3, xs2, y2 + yo + 28); P.ext(xR2, y2 + yo + 3, xR2, y2 + yo + 28); P.dimH(xs2, xR2, y2 + yo + 24, o.t.L); P.line(xs2, y2 + ra, xs2, y2 + ra + 9, 'cd-hidden');
            P.ext(xR2 + 3, y2 - rb, xR2 + 58, y2 - rb); P.ext(xR2 + 3, y2 + rb, xR2 + 58, y2 + rb); P.line(xR2 + 52, y2 - rb, xR2 + 52, y2 + rb, 'wd-dim'); P.head(xR2 + 52, y2 - rb, -PI / 2, 'bs-dimhead', 5); P.head(xR2 + 52, y2 + rb, PI / 2, 'bs-dimhead', 5); lab(P, Math.min(W - m2 / 2 - 2, xR2 + 52), y2 - rb - 8, o.t.d2, 'middle');
            P.line(x0 + 34, y2 - ra, x0 + 34, y2 + ra, 'wd-dim'); P.head(x0 + 34, y2 - ra, -PI / 2, 'bs-dimhead', 5); P.head(x0 + 34, y2 + ra, PI / 2, 'bs-dimhead', 5); lab(P, x0 + 40, y2 - ra * 0.35, o.t.d1);
            H = y2 + yo + 36;
        } else {
            var y3 = 40 + rm, ap = 9, xf = Math.min(W - Math.max(m1, C.tl(o.t.f)) - 74, x0 + 150), r0 = rm * o.d2 / o.d1, rt = Math.max(r0 + 4, rm * 0.52), hole = o.d2 > 0;
            chuck(P, x0, y3, rm, 0); P.path(line([[x0 - 4, y3 - rm], [xf, y3 - rm], [xf, y3 + rt], [xf - ap, y3 + rt], [xf - ap, y3 + rm], [x0 - 4, y3 + rm]], true), 'wd-part');
            if (hole) { P.line(x0 + 20, y3 - r0, xf, y3 - r0, 'cd-hidden'); P.line(x0 + 20, y3 + r0, xf, y3 + r0, 'cd-hidden'); } P.line(x0 - 52, y3, xf + 12, y3, 'wd-axis');
            spinSide(P, x0 + 34, y3, rm - 14); lab(P, x0 + 38, y3 - 8, o.t.n);
            tool(P, xf - ap, y3 + rt, y3 + rm + 42);
            P.arrow(xf + 48, y3 + rm + 4, xf + 48, y3 + rt - 34, 'pu-flow', 'fl-head', 8); lab(P, xf + 56, y3 + rt - 4, o.t.f, 'start', 'fl-ltxt');
            P.ext(xf + 3, y3 - rm, xf + 18, y3 - rm); if (hole) { P.ext(xf + 3, y3 - r0, xf + 18, y3 - r0); }
            lab(P, xf + 22, y3 - rm + 4, o.t.d1); if (hole) { lab(P, xf + 22, y3 - r0 + (rm - r0 < 16 ? 16 : 4), o.t.d2); }
            P.ext(xf, y3 - rm - 3, xf, 16); P.ext(xf - ap, y3 - rm - 3, xf - ap, 16); P.line(xf - ap, 20, xf, 20, 'wd-dim'); P.head(xf - ap, 20, PI, 'bs-dimhead', 5); P.head(xf, 20, 0, 'bs-dimhead', 5); lab(P, xf + 8, 24, o.t.ap);
            H = y3 + rm + 52;
        }
        return out(W, H, P, op === 'face' ? 'Facing of a bar in the chuck of a lathe' : op === 'int' ? 'Boring of a hole in the chuck of a lathe' : 'Turning of a bar in the chuck of a lathe');
    }

    /* ── A drill or a tap in its hole, cut through the axis. o: W, kind 'thru' | 'blind' | 'point', D, H, lp, out, near, np, q, tap (pitch) or 0, form, t { D, H, near, out, lp, n, vf, q } ── */
    function hole(o) {
        var W = Math.round(o.W), P = new U.Pen(), low = o.kind === 'thru' ? o.lp + o.out : o.kind === 'blind' ? o.lp : 0, k = Math.min(150 / (o.H + low * 0.6), 74 / o.D), tL = o.t.H ? C.tl(o.t.H) + 26 : 8, tR = Math.max(o.t.near ? C.tl(o.t.near) + 28 : 8, o.t.out ? C.tl(o.t.out) + 28 : 8), r = Math.max(8, Math.min(o.D * k / 2, (W - tL - tR) / 2 - 30)), hh = Math.min(170, Math.max(60, o.H * k)), ky = hh / o.H, lp = o.tap ? Math.min(14, Math.max(5, o.lp * ky)) : cl(o.lp * Math.max(k, 2 * r / o.D), 3, 40), ne = cl(o.near * ky, 14, 34), ot = o.kind === 'thru' ? cl(o.out * ky, o.out > 0 ? 6 : 0, 26) : 0, yf = 52, top = yf + 46, mg = Math.min(66, (W - tL - tR) / 2 - r), cx = Math.max(tL + mg + r, Math.min(W - tR - mg - r, W / 2)), xl = cx - r - mg, xr = cx + r + mg, bot = o.kind === 'thru' ? top + hh : top + hh + (o.kind === 'blind' ? lp : 0) + 26, ys = o.kind === 'thru' ? top + hh + ot : o.kind === 'blind' ? top + hh : top + hh - lp, i;
        /* the hole as the tool leaves it. A tap cuts its thread into a drilled hole */
        var p = o.tap ? T.pitch(o.tap, k, 12) : 0, rc = o.tap ? r - Math.min(0.54 * p, 0.2 * r) : r, rw = rc, tip = o.tap && o.kind !== 'thru' ? ys + lp + 7 : ys, bw = o.tap && o.kind !== 'thru' ? bot + 8 : bot, cone = o.tap ? rc * 0.55 : lp;
        [-1, 1].forEach(function (s) { P.path(line([[cx + s * (r + mg), top], [cx + s * rw, top], [cx + s * rw, Math.min(bw, tip)]].concat(o.kind === 'thru' ? [[cx + s * rw, bw], [cx + s * (r + mg), bw]] : [[cx, tip + cone], [cx, bw + (o.tap ? cone : 0)], [cx + s * (r + mg), bw + (o.tap ? cone : 0)]]), true), 'wd-part'); });
        if (o.tap && o.kind !== 'thru') { bw += cone; } if (o.kind !== 'thru') { P.line(cx, tip + cone + 1, cx, bw - 1, 'mc-hide'); }
        var ye = ys + lp, m = T.up(cx, ye), len = ye - yf + 1;
        if (o.tap) { T.tap(P, m, { r: r, rc: rc, p: p, ch: lp, L: Math.min(len - 12, ye - top + Math.max(12, ne * 0.7)), top: len, form: o.form }); }
        else { T.drill(P, m, { r: r, lp: lp, L: Math.min(len, ye - top + ne + 12), top: len }); }
        T.holder(P, T.up(cx, yf), r, 24); P.line(cx, 4, cx, Math.max(bw, ye) + 10, 'wd-axis');
        /* levels: start of the feed, pecks */
        if (o.t.near) { P.line(cx - r - 40, top - ne, cx + r + 52, top - ne, 'cd-hidden'); }
        var deep = o.deep || 1, yat = function (z) { return o.kind === 'point' || z > o.H ? o.kind === 'point' ? top + z / o.H * hh : top + hh + (z - o.H) / Math.max(1e-9, deep - o.H) * (ye - top - hh) : top + z / o.H * hh; };          /* a depth on the scale of the drawing */
        for (i = 1; i < (o.np || 1); i++) { var yq = o.peck ? yat(i * o.peck) : top + (ye - top) * i / o.np; if (i <= 30) { P.line(cx + r, yq, cx + r + 16, yq, 'cd-hidden'); } }
        if (o.np > 1) { lab(P, C.tl(o.t.q) + 25 > mg ? xr + 7 : cx + r + 21, top + (Math.min(bot, ye) - top) * 0.5 + 4, o.t.q); }
        var re = Math.max(r + 10, 30); P.path('M' + pt([cx + re, 12]) + 'C' + pt([cx + re, 24]) + ' ' + pt([cx - re, 24]) + ' ' + pt([cx - re, 13]), 'mk-turn'); P.head(cx - re - 0.5, 8, -PI / 2, 'mk-turnhead', 8); lab(P, cx - re - 14, 18, o.t.n, 'end');
        var xa = cx + Math.max(r + 11, 20) + 16, vw = C.tl(o.t.vf); P.arrow(xa, 20, xa, 54, 'pu-flow', 'fl-head', 8); lab(P, Math.min(xa + 10, W - vw - 4), xa + 14 + vw > W ? 14 : 40, o.t.vf, 'start', 'fl-ltxt');
        if (o.t.near) { P.ext(xr + 3, top, xr + 18, top); P.ext(cx + r + 54, top - ne, xr + 18, top - ne); dimV(P, xr + 14, top - ne, top, o.t.near, 1); }
        var yh = o.kind === 'point' ? ye : top + hh; if (o.t.H) { P.ext(xl - 3, top, xl - 18, top); P.ext(o.kind === 'thru' ? xl - 3 : cx - r - 3, yh, xl - 18, yh); dimV(P, xl - 14, top, yh, o.t.H, -1); }
        if (o.kind === 'thru' && ot > 0) { P.ext(xr + 3, bot, xr + 18, bot); P.ext(cx + r + 3, ys, xr + 18, ys); dimV(P, xr + 14, bot, ys, o.t.out, 1); }
        var yd = Math.max(bw, ye) + 24, yo = o.kind === 'thru' ? Math.max(bot, ys) : bw; P.ext(cx - r, yo + 3, cx - r, yd + 4); P.ext(cx + r, yo + 3, cx + r, yd + 4); P.line(cx - r, yd, cx + r, yd, 'wd-dim'); P.head(cx - r, yd, PI, 'bs-dimhead', 5); P.head(cx + r, yd, 0, 'bs-dimhead', 5); lab(P, cx + r + 10, yd + 4, o.t.D);
        return out(W, yd + 14, P, o.tap ? 'A tap at the bottom of its thread' : 'A drill at the end of its hole');
    }

    /* ── A tool bent by its force. o: W, L, a, sec [{ len, h, I, fl }] from the holder to the tip, bar (a boring bar or a square shank, held in a block), t { L, F, d, h1, h2 } ── */
    function bent(o) {
        var W = Math.round(o.W), P = new U.Pen(), x0 = 76, x1 = W - C.tl(o.t.d) - 34, kx = (x1 - x0) / o.L, hm = Math.max.apply(null, o.sec.map(function (s) { return s.h; })), ky = Math.min(kx, 64 / hm), y0 = 96, i, pts = [], w = 0, s = 0, N = 160, dx = o.L / N, c = o.L - o.a, fl = o.sec.some(function (z) { return z.fl; });
        function at(x) { var q = 0, j; for (j = 0; j < o.sec.length; j++) { q += o.sec[j].len; if (x <= q + 1e-9) { return o.sec[j]; } } return o.sec[o.sec.length - 1]; }
        for (i = 0; i <= N; i++) { pts.push([i * dx, w]); var kap = Math.max(0, c - (i + 0.5) * dx) / at((i + 0.5) * dx).I; w += s * dx + kap * dx * dx / 2; s += kap * dx; }
        var kd = 34 / Math.max(1e-30, pts[N][1]);
        /* the axis of the bent tool at x px from the holder */
        function sag(x) { var t = cl(x / kx / dx, 0, N), j = Math.min(N - 1, Math.floor(t)); return (pts[j][1] + (pts[j + 1][1] - pts[j][1]) * (t - j)) * kd; }
        /* the tool without load, then bent, then its holder */
        var q = 0; o.sec.forEach(function (z) { P.rect(x0 + q * kx, y0 - z.h * ky / 2, z.len * kx, z.h * ky, 'mc-ghost'); q += z.len; });
        q = 0; o.sec.forEach(function (z) {
            var a = q * kx, n = z.len * kx, h = z.h * ky / 2;
            if (z.fl) { strip(a, n, h); T.flutes(P, function (u, v) { var x = a + n - u; return [x0 + x, y0 + sag(x) + v]; }, { R: h, z: 4, turns: cl(n / (9 * h), 0.2, 1.2), flute: 0.36, u0: 0, u1: n, at: 0.35 }); }
            else { strip(a, n, h); }
            q += z.len;
        });
        function strip(a, n, h) { var t = [], b = [], m = 40, e = a > 0 ? 1 : 0, i; for (i = 0; i <= m; i++) { var x = a - e + (n + e) * i / m; t.push([x0 + x, y0 + sag(x) - h]); b.unshift([x0 + x, y0 + sag(x) + h]); } P.path(line(t.concat(b), true), 'mc-on'); }
        var hh = hm * ky / 2, hb = hh + 14;
        P.rect(x0 - 62, y0 - hb, 62, 2 * hb, 'hy-steel', 2); if (!fl) { insertTip(x1, y0 + sag(x1 - x0) - at(o.L).h * ky / 2); }
        /* the insert of a boring bar or a turning tool, on the side where the force acts */
        function insertTip(x, y) { var a = Math.min(18, Math.max(9, at(o.L).h * ky * 0.4)); P.poly([[x - a, y + a * 0.7], [x - a * 0.9, y - 2], [x + 1, y - 5], [x + 1, y + a * 0.7]], 'mc-dark'); }
        P.line(x0 - 70, y0, x1 + 8, y0, 'wd-axis');
        /* the force where it acts, and the deflection at the tip */
        var xf = x0 + c * kx, yf = y0 + sag(c * kx) - at(c).h * ky / 2 - (fl ? 0 : 5); var xh = o.sec.length > 1 && o.t.h2 ? x0 + (o.sec[0].len + o.sec[1].len * 0.36) * kx + C.tl(o.t.h2) / 2 + 6 : 0, xh1 = x0 + Math.max(o.sec[0].len * kx * 0.3, 40) + C.tl(o.t.h1) / 2 + 6, yl = Math.min(yf - 30, y0 - at(c).h * ky / 2 - 12); if (xf - 9 - C.tl(o.t.F) < Math.max(xh, xh1)) { yl = Math.min(yl, y0 - hh - 25); } P.arrow(xf, Math.min(yf - 46, yl - 4), xf, yf - 3, 'fl-force', 'fl-head', 9); lab(P, xf - 9, yl, o.t.F, 'end', 'fl-ltxt');
        var yt = y0 + 34; P.ext(x1 + 9, y0, x1 + 22, y0); P.ext(x1 + 3, yt, x1 + 22, yt); dimV(P, x1 + 18, y0, yt, o.t.d, 1);
        var yb = y0 + Math.max(hb + 14, hh + 60); P.ext(x0, y0 + hb + 3, x0, yb + 4); P.ext(x1, yt + at(o.L).h * ky / 2 + 3, x1, yb + 4); P.line(x0, yb, x1, yb, 'wd-dim'); P.head(x0, yb, PI, 'bs-dimhead', 5); P.head(x1, yb, 0, 'bs-dimhead', 5); lab(P, (x0 + x1) / 2, yb + 15, o.t.L, 'middle');
        lab(P, x0 + Math.max(o.sec[0].len * kx * 0.3, 40), y0 - hh - 9, o.t.h1, 'middle'); if (o.sec.length > 1 && o.t.h2) { lab(P, x0 + (o.sec[0].len + o.sec[1].len * 0.36) * kx, y0 - o.sec[1].h * ky / 2 - 9, o.t.h2, 'middle'); }
        return out(W, yb + 24, P, 'The tool bent by its cutting force');
    }

    window.MACHDRAW = { mill: mill, turn: turn, hole: hole, bent: bent };
})();
