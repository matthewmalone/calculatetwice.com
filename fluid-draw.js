/* fluid-draw.js – drawings for the fluid mechanics pages: a plate under water with its pressure, a tank accelerating or turning,
   a tank draining through an opening, weirs, a pipe with an outlet nozzle, a line of pipes, and a pipe closed by a valve.
   Shared code: calc-core.js. */
(function () {
    'use strict';
    var C = window.CORE, PI = Math.PI;
    function f(v) { v = +v; return isFinite(v) ? +v.toFixed(1) : 0; }   /* a value off the page (from inputs that make no sense) draws at nought, never as NaN */
    function Pen() { this.s = ''; }
    Pen.prototype.add = function (t) { this.s += t; };
    Pen.prototype.line = function (x1, y1, x2, y2, cls) { this.s += '<line x1="' + f(x1) + '" y1="' + f(y1) + '" x2="' + f(x2) + '" y2="' + f(y2) + '" class="' + cls + '"/>'; };
    Pen.prototype.poly = function (pts, cls) { this.s += '<polygon points="' + pts.map(function (p) { return f(p[0]) + ',' + f(p[1]); }).join(' ') + '" class="' + cls + '"/>'; };
    Pen.prototype.pline = function (pts, cls) { this.s += '<polyline points="' + pts.map(function (p) { return f(p[0]) + ',' + f(p[1]); }).join(' ') + '" class="' + cls + '"/>'; };
    Pen.prototype.path = function (d, cls) { this.s += '<path d="' + d + '" class="' + cls + '"/>'; };
    Pen.prototype.circle = function (x, y, r, cls) { this.s += '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(Math.max(0, r)) + '" class="' + cls + '"/>'; };
    Pen.prototype.rect = function (x, y, w, h, cls) { this.s += '<rect x="' + f(x) + '" y="' + f(y) + '" width="' + f(Math.max(0, w)) + '" height="' + f(Math.max(0, h)) + '" class="' + cls + '"/>'; };
    Pen.prototype.text = function (x, y, t, cls, anchor) { this.s += '<text x="' + f(x) + '" y="' + f(y) + '" class="' + cls + '"' + (anchor ? ' text-anchor="' + anchor + '"' : '') + '>' + C.esc(t) + '</text>'; };
    Pen.prototype.head = function (x, y, ang, cls, s) { s = s || 7; this.poly([[x, y], [x - s * Math.cos(ang - 0.42), y - s * Math.sin(ang - 0.42)], [x - s * Math.cos(ang + 0.42), y - s * Math.sin(ang + 0.42)]], cls); };
    /* a curved arrow: the curve stops inside the head, and the head points along the chord of the curve over its own length,
       so a tight curve never runs out past the sides of the head */
    Pen.prototype.curl = function (pts, cls, hcls, h) {
        var w = 0.42;
        var e = pts[pts.length - 1], c = h * Math.cos(w) - 0.8, k = pts.length - 2, i, m, q;
        while (k > 0 && Math.hypot(pts[k][0] - e[0], pts[k][1] - e[1]) < c) { k--; }
        var a = pts[k], b = pts[k + 1], lo = 0, hi = 1;
        for (i = 0; i < 30; i++) { m = (lo + hi) / 2; q = [a[0] + (b[0] - a[0]) * m, a[1] + (b[1] - a[1]) * m]; if (Math.hypot(q[0] - e[0], q[1] - e[1]) > c) { lo = m; } else { hi = m; } }
        var s = [a[0] + (b[0] - a[0]) * lo, a[1] + (b[1] - a[1]) * lo], g = Math.atan2(e[1] - s[1], e[0] - s[0]);
        this.pline(pts.slice(0, k + 1).concat([s]), cls);
        this.head(e[0], e[1], g, hcls, h);
    };
    Pen.prototype.arrow = function (x1, y1, x2, y2, cls, hcls) { this.line(x1, y1, x2, y2, cls); this.head(x2, y2, Math.atan2(y2 - y1, x2 - x1), hcls || 'fl-head', 8); };
    Pen.prototype.dimV = function (x, y1, y2, t, side) { this.line(x, y1, x, y2, 'wd-dim'); this.head(x, y1, y1 < y2 ? -PI / 2 : PI / 2, 'bs-dimhead', 5); this.head(x, y2, y1 < y2 ? PI / 2 : -PI / 2, 'bs-dimhead', 5); if (t) { this.text(x + (side || 5), (y1 + y2) / 2 + 4, t, 'wd-dtxt cd-bg', side < 0 ? 'end' : 'start'); } };
    Pen.prototype.dimVt = function (x, y1, y2, t) { this.line(x, y1, x, y2, 'wd-dim'); this.head(x, y1, y1 < y2 ? -PI / 2 : PI / 2, 'bs-dimhead', 5); this.head(x, y2, y1 < y2 ? PI / 2 : -PI / 2, 'bs-dimhead', 5); if (t) { var ty = (y1 + y2) / 2; this.s += '<text x="' + f(x - 6) + '" y="' + f(ty) + '" class="wd-dtxt cd-bg" text-anchor="middle" transform="rotate(-90 ' + f(x - 6) + ' ' + f(ty) + ')">' + C.esc(t) + '</text>'; } };
    Pen.prototype.dimH = function (x1, x2, y, t) { this.line(x1, y, x2, y, 'wd-dim'); this.head(x1, y, PI, 'bs-dimhead', 5); this.head(x2, y, 0, 'bs-dimhead', 5); if (t) { this.text((x1 + x2) / 2, y - 6, t, 'wd-dtxt cd-bg', 'middle'); } };
    function svg(W, H, P, label) { return '<svg viewBox="0 0 ' + f(W) + ' ' + f(H) + '" width="' + f(W) + '" height="' + f(H) + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + C.esc(label) + '">' + P.s + '</svg>'; }
    function ripples(P, x1, x2, y) { P.line(x1, y, x2, y, 'fl-surf'); var m = (x1 + x2) / 2; P.poly([[m, y], [m - 6, y - 8], [m + 6, y - 8]], 'fl-tri'); P.line(m - 8, y + 4, m + 8, y + 4, 'fl-surf'); P.line(m - 4, y + 8, m + 4, y + 8, 'fl-surf'); }

    /* ── a plate under water, cut through. o: W, H, h, a, delta, shape, yG, yP (along the plate from the surface line), t {F, h, a} ── */
    function plane(o) {
        var W = Math.max(280, o.W || 440), H = o.H || 300, P = new Pen(), hor = o.delta >= 89.99, dl = Math.min(o.delta, 89.9) * PI / 180;
        var depth = o.h + o.a * Math.cos(dl), reach = (o.h + o.a * Math.cos(dl)) * Math.tan(dl), pmax = 0.22 * Math.min(W, H);
        var sc = hor ? Math.min((H - 50 - pmax) / Math.max(depth, 1e-9), (W - 60) / Math.max(o.a * 1.6, 1e-9)) : Math.min((H - 40 - pmax * Math.sin(dl)) / Math.max(depth, 1e-9), (W - 90) / Math.max(reach + 1e-9, depth * 0.4));
        var x0 = hor ? 30 : 36 + pmax * Math.cos(dl) * 0.6, ys = 30, yb = H - 8;
        var ux = Math.sin(dl), uy = Math.cos(dl), nx = Math.cos(dl), ny = -Math.sin(dl);      /* down the plate, and into the liquid */
        var ax, ay, bx, by;
        if (hor) { ax = x0 + 20; ay = ys + o.h * sc; bx = ax + o.a * sc; by = ay; nx = 0; ny = -1; P.rect(0, ys, W, ay - ys, 'fl-water'); }
        else {
            var y0 = o.h / Math.cos(dl);
            ax = x0 + y0 * ux * sc; ay = ys + y0 * uy * sc; bx = ax + o.a * ux * sc; by = ay + o.a * uy * sc;
            var xw = x0 + (yb - ys) * Math.tan(dl);
            P.poly([[x0, ys], [W, ys], [W, yb], [Math.min(W, xw), yb]], 'fl-water');
            P.line(x0, ys, Math.min(W, xw), Math.min(yb, ys + (W - x0) / Math.max(Math.tan(dl), 1e-9)), 'fl-wallline');
        }
        ripples(P, W * 0.7, W * 0.88, ys);
        /* the pressure on the plate, drawn on its dry side, growing with depth */
        var k = pmax / Math.max(1e-9, depth), pa = o.h * k, pb = (hor ? o.h : depth) * k;
        P.poly([[ax, ay], [bx, by], [bx - nx * pb, by - ny * pb], [ax - nx * pa, ay - ny * pa]], 'fl-press');
        P.line(ax, ay, bx, by, 'fl-plate');
        if (!hor && o.yG && o.yP) {
            var y00 = o.h / Math.cos(dl), g0 = (o.yG - y00) * sc, p0 = (o.yP - y00) * sc, px = ax + ux * p0, py = ay + uy * p0;
            P.circle(ax + ux * g0, ay + uy * g0, 4, 'fl-cg'); P.text(ax + ux * g0 - nx * 12, ay + uy * g0 - ny * 12 + 4, 'G', 'wd-dtxt', 'middle');
            P.arrow(px + nx * 70, py + ny * 70, px + nx * 3, py + ny * 3, 'fl-force', 'fl-head');
            if (o.t) {                                                   /* the label turns to the left of the arrow's tail where the right edge is near */
                var tx = px + nx * 74, ty = py + ny * 74 - 4, flip = tx + 7 * String(o.t.F).length > W - 30;
                P.text(flip ? Math.min(tx, W - 32) : tx, ty, o.t.F, 'wd-dtxt cd-bg', flip ? 'end' : 'start');
            }
        } else if (hor) { var mx = (ax + bx) / 2; P.arrow(mx, ay - 70, mx, ay - 3, 'fl-force', 'fl-head'); if (o.t) { P.text(mx + 6, ay - 60, o.t.F, 'wd-dtxt cd-bg', 'start'); } }
        if (o.t) { P.dimV(W - 24, ys, ay, o.t.h, -5); }
        return svg(W, H, P, 'The plate under the liquid, with the pressure on it and the force at its centre of pressure');
    }
    /* the shape of the plate seen face on. o: W, H, shape, a, b, b2 */
    function shape(o) {
        var W = o.W || 160, H = o.H || 140, P = new Pen(), a = o.a, b = o.shape === 'circle' ? o.a : Math.max(o.b, o.shape === 'trap' ? o.b2 : 0);
        var sc = Math.min((W - 50) / b, (H - 74) / a), cx = W / 2, y0 = 30, h = a * sc;
        if (o.shape === 'circle') { P.circle(cx, y0 + h / 2, h / 2, 'fl-plateface'); }
        else if (o.shape === 'triup') { P.poly([[cx, y0], [cx + o.b * sc / 2, y0 + h], [cx - o.b * sc / 2, y0 + h]], 'fl-plateface'); }
        else if (o.shape === 'tridown') { P.poly([[cx - o.b * sc / 2, y0], [cx + o.b * sc / 2, y0], [cx, y0 + h]], 'fl-plateface'); }
        else if (o.shape === 'trap') { P.poly([[cx - o.b * sc / 2, y0], [cx + o.b * sc / 2, y0], [cx + o.b2 * sc / 2, y0 + h], [cx - o.b2 * sc / 2, y0 + h]], 'fl-plateface'); }
        else { P.rect(cx - o.b * sc / 2, y0, o.b * sc, h, 'fl-plateface'); }
        if (o.t) { P.dimV(cx - b * sc / 2 - 12, y0, y0 + h, o.t.a, -4); }
        if (o.t && o.t.b) {                                             /* the widths, at the edges where they are */
            if (o.shape === 'tridown') { P.dimH(cx - o.b * sc / 2, cx + o.b * sc / 2, y0 - 12, o.t.b); }
            else if (o.shape === 'trap') { P.dimH(cx - o.b * sc / 2, cx + o.b * sc / 2, y0 - 12, o.t.b); if (o.t.b2) { P.dimH(cx - o.b2 * sc / 2, cx + o.b2 * sc / 2, y0 + h + 24, o.t.b2); } }
            else if (o.shape !== 'circle') { P.dimH(cx - o.b * sc / 2, cx + o.b * sc / 2, y0 + h + 24, o.t.b); }
        }
        return svg(W, H, P, 'Front view of the plate');
    }
    /* ── a tank accelerating to the right. o: W, H, L, Ht (tank height), h0, r (from accel), t ── */
    function accel(o) {
        var W = Math.max(280, o.W || 440), H = o.H || 260, P = new Pen(), r = o.r, Ht = o.Ht > 0 ? o.Ht : Math.max(r.hRear * 1.15, o.h0 * 1.6);
        var sc = Math.min((W - 200) / o.L, (H - 56) / Ht), x0 = 132, yb = H - 30, xr = x0 + o.L * sc;
        /* the liquid: rear (left) high, front low */
        var yl = yb - r.hRear * sc, yr = yb - r.hFront * sc;
        if (r.dry > 0) { P.poly([[x0, yb], [x0, yl], [x0 + (o.L - r.dry) * sc, yb]], 'fl-water'); }
        else { P.poly([[x0, yb], [x0, yl], [xr, yr], [xr, yb]], 'fl-water'); }
        P.line(x0, yb - o.h0 * sc, xr, yb - o.h0 * sc, 'fl-guide');
        P.pline([[x0, yb - Ht * sc], [x0, yb], [xr, yb], [xr, yb - Ht * sc]], 'fl-tank');
        P.arrow(xr + 14, yb - Ht * sc * 0.5, xr + 52, yb - Ht * sc * 0.5, 'fl-force', 'fl-head');
        if (o.t) {
            P.text(xr + 33, yb - Ht * sc * 0.5 - 8, o.t.a, 'wd-dtxt cd-bg', 'middle');
            P.circle(x0, yb, 4, 'fl-cg'); P.text(x0 - 6, yb + 16, 'A', 'wd-dtxt', 'middle');
            /* on the left, nearest first: the level at rest, the rear level, the tank's height; under it, its length */
            var lv = [[o.h0, o.t.h0], [r.hRear, r.spill ? '' : o.t.hr], [o.Ht || Ht, o.t.Ht]].filter(function (q) { return q[1]; }).sort(function (p, q) { return p[0] - q[0]; });
            lv.forEach(function (q, i) { var x = x0 - 18 - i * 30, yy = yb - q[0] * sc; P.line(x0 - 2, yy, x - 4, yy, 'wd-ext'); P.dimVt(x, yb, yy, q[1]); });
            if (o.t.L) { P.dimH(x0, xr, yb + 22, o.t.L); }
            P.text(x0 + o.L * sc * 0.5, yb - o.h0 * sc - 6, o.t.al, 'wd-dtxt cd-bg', 'middle');
        }
        return svg(W, H, P, 'The tank accelerating, the liquid tilting back');
    }
    /* ── a round tank turning. o: W, H, D, Ht, h0, r (from rotate), rr (radius for results), t ── */
    function rotate(o) {
        var W = Math.max(280, o.W || 440), H = o.H || 280, P = new Pen(), r = o.r, R = o.D / 2, Ht = o.Ht > 0 ? o.Ht : Math.max(r.hWall * 1.15, o.h0 * 1.6);
        var sc = Math.min((W - 190) / o.D, (H - 56) / Ht), cx = W / 2, yb = H - 30, pts = [], k;
        for (k = 0; k <= 60; k++) { var x = -R + 2 * R * k / 60; pts.push([cx + x * sc, yb - r.z(Math.abs(x)) * sc]); }
        P.poly([[cx - R * sc, yb]].concat(pts).concat([[cx + R * sc, yb]]), 'fl-water');
        P.line(cx - R * sc, yb - o.h0 * sc, cx + R * sc, yb - o.h0 * sc, 'fl-guide');
        P.pline([[cx - R * sc, yb - Ht * sc], [cx - R * sc, yb], [cx + R * sc, yb], [cx + R * sc, yb - Ht * sc]], 'fl-tank');
        P.line(cx, yb - Ht * sc - 12, cx, yb + 8, 'wd-axis');
        var ry = yb - Ht * sc - 6, rr = R * sc * 0.35;
        var tp = []; for (k = 0; k <= 30; k++) { var th = PI - PI * k / 30; tp.push([cx + rr * Math.cos(th), ry + rr * 0.3 * Math.sin(th)]); }
        P.curl(tp, 'pb-turn', 'pb-turnhead', 6);
        if (o.t) {
            P.dimV(cx + R * sc + 16, yb, yb - r.hWall * sc, o.t.hw, 5);
            if (r.hCentre > 0) { P.dimV(cx - 10, yb, yb - r.hCentre * sc, o.t.hc, -5); }
            var xr = cx + Math.min(o.rr, R) * sc; P.circle(xr, yb - r.zr * sc, 4, 'fl-cg');
            [[o.h0, o.t.h0], [o.Ht || Ht, o.t.Ht]].filter(function (q) { return q[1]; }).forEach(function (q, i) { var x = cx - R * sc - 18 - i * 30, yy = yb - q[0] * sc; P.line(cx - R * sc - 2, yy, x - 4, yy, 'wd-ext'); P.dimVt(x, yb, yy, q[1]); });
            if (o.t.D) { P.dimH(cx - R * sc, cx + R * sc, yb + 22, o.t.D); }
        }
        return svg(W, H, P, 'The rotating tank, with the surface in the form of a paraboloid');
    }
    /* ── a tank draining through a small hole. o: W, H, h1, h2, d1, hT, t ── */
    function tank(o) {
        var W = Math.max(280, o.W || 440), H = o.H || 260, P = new Pen(), Ht = o.h1 * 1.25;
        var sc = Math.min((W * 0.42) / o.d1, (H - 50) / Ht), x0 = 96, yb = H - 34, xr = x0 + o.d1 * sc;
        P.rect(x0, yb - o.h1 * sc, xr - x0, o.h1 * sc, 'fl-water'); ripples(P, x0 + 10, x0 + 40, yb - o.h1 * sc);
        if (o.hT >= 0) { P.line(x0, yb - o.hT * sc, xr, yb - o.hT * sc, 'fl-guide'); }
        if (o.h2 >= 0 && o.h2 < o.h1) { P.line(x0, yb - o.h2 * sc, xr, yb - o.h2 * sc, 'fl-guide2'); }
        P.pline([[x0, yb - Ht * sc], [x0, yb], [xr, yb], [xr, yb - Ht * sc]], 'fl-tank');
        /* a jet from the side at the bottom */
        var jy = yb - 6;
        P.path('M' + f(xr) + ' ' + f(jy - 3) + 'Q' + f(xr + 60) + ' ' + f(jy - 3) + ' ' + f(xr + 90) + ' ' + f(yb + 26) + 'L' + f(xr + 82) + ' ' + f(yb + 26) + 'Q' + f(xr + 55) + ' ' + f(jy + 3) + ' ' + f(xr) + ' ' + f(jy + 3) + 'Z', 'fl-jet');
        if (o.t) {
            P.dimV(x0 - 14, yb, yb - o.h1 * sc, o.t.h1, -5);
            if (o.h2 < o.h1) { P.line(xr, yb - o.h2 * sc, xr + 14, yb - o.h2 * sc, 'fl-guide2'); P.text(xr + 17, yb - o.h2 * sc + 4, o.t.h2, 'wd-dtxt', 'start'); }
            P.dimH(x0, xr, yb + 16, o.t.d1);
            /* the hole in the wall, named by a leader */
            P.line(xr - 3, jy, xr + 3, jy, 'fl-tank'); P.line(xr + 2, jy - 4, xr + 22, jy - 34, 'pb-lead'); P.text(xr + 24, jy - 36, o.t.d2, 'wd-dtxt', 'start');
        }
        return svg(W, H, P, 'The tank draining through a small hole');
    }
    /* ── a large opening in a wall that leans δ from upright: cut through the wall, and the opening face on. o: W, H, shape
       ('rect' | 'circle'), h (depth of the top edge), a (height along the wall, or diameter), b (width), delta (°), t {h, a, b, d} ── */
    function opening(o) {
        var W = Math.max(280, o.W || 440), H = o.H || 260, P = new Pen(), dl = Math.min(Math.max(o.delta || 0, 0), 60) * PI / 180, c = Math.cos(dl), sn = Math.sin(dl);
        var circ = o.shape === 'circle', a = o.a, b = circ ? o.a : o.b, depth = o.h + a * c, half = W * 0.55, mL = 92;
        var sc = Math.min((H - 70) / (depth * 1.22), (half - mL - 70) / Math.max(depth * 1.22 * sn + 0.45 * depth, 0.3 * depth)), ys = 46;
        var xwl = mL, xs = xwl + Math.max(46, 0.45 * depth * sc);
        /* the wall's inner face starts at the surface and runs down the slope; n̂ points out through the wall */
        function wall(s2) { return [xs + s2 * sn * sc, ys + s2 * c * sc]; }
        var s1 = o.h / c, s2 = s1 + a, sEnd = depth * 1.18 / c, th = 9;
        var A = wall(0), B = wall(s1), Cc = wall(s2), Dd = wall(sEnd), nx = c * th, ny = sn * th;
        P.poly([[xwl, ys], A, B, Cc, Dd, [xwl, Dd[1]]], 'fl-water'); ripples(P, xwl + 6, xwl + 34, ys);
        [[wall(-0.1 * depth), B], [Cc, Dd]].forEach(function (q) { P.poly([q[0], q[1], [q[1][0] + nx, q[1][1] - ny], [q[0][0] + nx, q[0][1] - ny]], 'fl-wall'); });
        var ja = [B[0] + nx, B[1] - ny], jb = [Cc[0] + nx, Cc[1] - ny];
        P.path('M' + f(ja[0]) + ' ' + f(ja[1]) + 'Q' + f(ja[0] + 50) + ' ' + f(ja[1]) + ' ' + f(ja[0] + 66) + ' ' + f(Dd[1]) + 'L' + f(jb[0] + 36) + ' ' + f(Dd[1]) + 'Q' + f(jb[0] + 22) + ' ' + f(jb[1] + 10) + ' ' + f(jb[0]) + ' ' + f(jb[1]) + 'Z', 'fl-jet');
        if (o.t) {
            P.text(xwl, wall(-0.1 * depth)[1] - 8, 'Cut through the wall', 'wd-small', 'start');
            /* the depth of the top edge, upright, at the left of the water */
            P.line(B[0] - 2, B[1], xwl - 16, B[1], 'wd-ext'); P.line(xwl, ys, xwl - 16, ys, 'wd-ext');
            P.dimV(xwl - 12, ys, B[1], o.t.h, -5);
            /* the opening along the wall, just inside the water; its size written at the left, joined by a leader */
            var pa = [B[0] - c * 14, B[1] + sn * 14], pb = [Cc[0] - c * 14, Cc[1] + sn * 14];
            P.line(B[0] - 2 * c, B[1] + 2 * sn, pa[0] - 4 * c, pa[1] + 4 * sn, 'wd-ext'); P.line(Cc[0] - 2 * c, Cc[1] + 2 * sn, pb[0] - 4 * c, pb[1] + 4 * sn, 'wd-ext');
            P.line(pa[0], pa[1], pb[0], pb[1], 'wd-dim'); P.head(pa[0], pa[1], Math.atan2(pa[1] - pb[1], pa[0] - pb[0]), 'bs-dimhead', 5); P.head(pb[0], pb[1], Math.atan2(pb[1] - pa[1], pb[0] - pa[0]), 'bs-dimhead', 5);
            var pm = [(pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2], ly = Math.max(pm[1], B[1] + 16);
            P.line(pm[0], pm[1], xwl + 2, ly, 'pb-lead'); P.line(xwl + 2, ly, xwl - 6, ly, 'pb-lead');
            P.text(xwl - 9, ly + 4, circ ? o.t.d : o.t.a, 'wd-dtxt', 'end');
            if (dl > 0.01) {
                /* the lean, between an upright line and the outside of the wall at its top */
                var r = 30, ax = A[0] + nx, ay = A[1] - ny;
                P.line(ax, ay - 4, ax, ay + r + 8, 'fl-guide');
                P.path('M' + f(ax) + ' ' + f(ay + r) + 'A' + r + ' ' + r + ' 0 0 0 ' + f(ax + r * sn) + ' ' + f(ay + r * c), 'pb-arc');
                P.text(ax + r * Math.sin(dl / 2) + 8, ay + r * Math.cos(dl / 2) + 8, o.t.delta, 'wd-dtxt', 'start');
            }
        }
        /* face on: the wall with the opening in it, at its true size */
        var fx0 = half + 12, fw = W - fx0 - 84, scF = Math.min(sc * 1.4, (fw - 30) / Math.max(b, 1e-9), (H - 100) / Math.max(a, 1e-9)), cxF = fx0 + fw / 2, fh = Math.max(a * scF + 50, 80), cyF = ys + 8 + fh / 2;
        P.rect(fx0, ys + 8, fw, fh, 'fl-wall');
        if (circ) { P.circle(cxF, cyF, a * scF / 2, 'fl-water'); }
        else { P.rect(cxF - b * scF / 2, cyF - a * scF / 2, b * scF, a * scF, 'fl-water'); }
        var yBot = ys + 8 + fh;
        if (o.t) {
            P.text(cxF, ys, 'Face on', 'wd-small', 'middle');
            var yo = circ ? cyF : cyF + a * scF / 2;
            P.line(cxF - b * scF / 2, yo + 2, cxF - b * scF / 2, yBot + 20, 'wd-ext'); P.line(cxF + b * scF / 2, yo + 2, cxF + b * scF / 2, yBot + 20, 'wd-ext');
            P.dimH(cxF - b * scF / 2, cxF + b * scF / 2, yBot + 16, circ ? o.t.d : o.t.b);
            if (!circ) {
                var xd = fx0 + fw + 12;
                P.line(cxF + b * scF / 2 + 2, cyF - a * scF / 2, xd + 4, cyF - a * scF / 2, 'wd-ext'); P.line(cxF + b * scF / 2 + 2, cyF + a * scF / 2, xd + 4, cyF + a * scF / 2, 'wd-ext');
                P.dimV(xd, cyF - a * scF / 2, cyF + a * scF / 2, o.t.a, 5);
            }
        }
        return svg(W, Math.max(Dd[1] + 10, yBot + 30), P, 'The large opening in the wall, in section and front view');
    }
    /* ── a sharp-crested weir from the side and from upstream. o: W, H, kind ('rect' | 'v'), h, p, b, B, theta, h2, t ── */
    function weir(o) {
        var W = Math.max(280, o.W || 440), H = o.H || 260, P = new Pen(), tot = o.p + o.h * 1.3, half = W / 2 - 10;
        var sc = Math.min((H - 90) / tot, half * 0.8 / (o.p + o.h + 0.3 * tot));
        /* side view, left half: cut through the middle of the notch. The plate is cut only below the crest; beside the notch
           it stands to its full height, drawn dashed as it lies beyond the cut. The sizes stand at the left, clear of the water */
        var yb = H - 30, mL = 100, xw = Math.max(mL + 50, half * 0.72), yc = yb - o.p * sc, yh = yc - o.h * sc, ytop = yh - 12;
        P.poly([[mL, yb], [mL, yh], [xw - 8, yh + 4], [xw, yc], [xw, yb]], 'fl-water'); ripples(P, mL + 6, mL + 32, yh);
        var j = Math.max(0.5, Math.min(1, (half - 2 - xw) / 45));                     /* the falling water stays clear of the view beside it */
        P.path('M' + f(xw) + ' ' + f(yc) + 'Q' + f(xw + 30 * j) + ' ' + f(yc - 2) + ' ' + f(xw + 45 * j) + ' ' + f(yb) + 'L' + f(xw + 28 * j) + ' ' + f(yb) + 'Q' + f(xw + 18 * j) + ' ' + f(yc + 16) + ' ' + f(xw + 2) + ' ' + f(yc + 10) + 'Z', 'fl-jet');
        if (o.h2 > 0) { P.rect(xw + 3, yc - o.h2 * sc, half - xw - 3, yb - yc + o.h2 * sc, 'fl-water'); }
        if (o.kind !== 'v' && (o.B || 0) > o.b + 1e-9 || o.kind === 'v') { P.rect(xw - 3, ytop, 6, yc - ytop, 'fl-beyond'); }
        P.rect(xw - 3, yc, 6, yb - yc, 'fl-wall'); P.line(mL - 4, yb, half, yb, 'fl-tank');
        if (o.t) {
            P.line(xw - 5, yc, mL - 22, yc, 'wd-ext'); P.line(mL, yh, mL - 22, yh, 'wd-ext');
            P.dimV(mL - 16, yb, yc, o.t.p, -5); P.dimV(mL - 16, yc, yh, o.t.h, -5);
            P.text(mL, yh - 40, 'Section', 'wd-small', 'start');
        }
        /* front view, right half */
        var x0 = half + 20, wB = W - x0 - 10, scB = Math.min(sc, wB / Math.max(o.B || o.b || 1, 1e-9)), Bp = (o.B || o.b) * scB, cx = x0 + wB / 2, yC = yb - o.p * sc;
        P.rect(cx - Bp / 2, yh, Bp, yb - yh, 'fl-water');
        if (o.t) { P.text(cx, yh - 40, 'From upstream', 'wd-small', 'middle'); }
        if (o.kind === 'v') {
            var hw = Math.min(Bp / 2 - 10, Math.tan(o.theta / 2 * PI / 180) * o.h * sc);
            P.poly([[cx - Bp / 2, yb], [cx - Bp / 2, yh - 10], [cx - hw - 6, yh - 10], [cx, yC], [cx + hw + 6, yh - 10], [cx + Bp / 2, yh - 10], [cx + Bp / 2, yb]], 'fl-wall');
            if (o.t) { P.text(cx, yh - 16, o.t.th, 'wd-dtxt cd-bg', 'middle'); if (o.t.B) { P.dimH(cx - Bp / 2, cx + Bp / 2, yb + 22, o.t.B); } }
        } else {
            var bp = o.b * scB;
            P.poly([[cx - Bp / 2, yb], [cx - Bp / 2, yh - 12], [cx - bp / 2, yh - 12], [cx - bp / 2, yC], [cx + bp / 2, yC], [cx + bp / 2, yh - 12], [cx + Bp / 2, yh - 12], [cx + Bp / 2, yb]], 'fl-wall');
            if (o.t) { P.dimH(cx - bp / 2, cx + bp / 2, yh - 18, o.t.b); if (Math.abs(Bp - bp) > 2) { P.dimH(cx - Bp / 2, cx + Bp / 2, yb + 22, o.t.B); } }
        }
        return svg(W, H + 6, P, 'The weir from the side and from upstream');
    }
    /* ── shared by the pipe drawings: a pipe along a centre line of straight runs, its bends rounded, drawn as its wall with
       the water inside; a valve on it (two cones point to point, with its stem and handwheel); an open tank ── */
    function pipeRun(P, pts, dp, r) {
        var d = 'M' + f(pts[0][0]) + ' ' + f(pts[0][1]);
        for (var i = 1; i < pts.length - 1; i++) {
            var a = pts[i - 1], b = pts[i], c = pts[i + 1], l1 = Math.hypot(b[0] - a[0], b[1] - a[1]), l2 = Math.hypot(c[0] - b[0], c[1] - b[1]), rr = Math.min(r, l1 / 2, l2 / 2);
            var p1 = [b[0] + (a[0] - b[0]) / l1 * rr, b[1] + (a[1] - b[1]) / l1 * rr], p2 = [b[0] + (c[0] - b[0]) / l2 * rr, b[1] + (c[1] - b[1]) / l2 * rr];
            d += 'L' + f(p1[0]) + ' ' + f(p1[1]) + 'Q' + f(b[0]) + ' ' + f(b[1]) + ' ' + f(p2[0]) + ' ' + f(p2[1]);
        }
        d += 'L' + f(pts[pts.length - 1][0]) + ' ' + f(pts[pts.length - 1][1]);
        P.add('<path d="' + d + '" class="fl-pipewall" style="stroke-width:' + f(dp + 4) + 'px"/><path d="' + d + '" class="fl-pipewater" style="stroke-width:' + f(dp) + 'px"/>');
    }
    function valve(P, x, y, dp) {
        var h = dp / 2 + 5, w = h * 1.1;
        P.poly([[x - w, y - h], [x, y], [x - w, y + h]], 'fl-valve'); P.poly([[x + w, y - h], [x, y], [x + w, y + h]], 'fl-valve');
        P.line(x, y, x, y - h - 9, 'fl-stem'); P.line(x - 8, y - h - 9, x + 8, y - h - 9, 'fl-stem');
    }
    function openTank(P, x0, yt, w, yb, ys) {
        P.rect(x0, ys, w, yb - ys, 'fl-water'); ripples(P, x0 + 10, x0 + w - 10, ys);
        P.pline([[x0, yt], [x0, yb], [x0 + w, yb], [x0 + w, yt]], 'fl-tank');
    }
    /* ── a tank, the pipe down to the outlet with a bend and a valve, and the outlet: a nozzle, a diffuser or the open
       end, with the jet (not to scale). The head H runs from the water surface to the outlet, on the right; the
       sizes are named under the pipe. o: W, H, noz, d, d2, t {H, L, bv, vo, noz} ── */
    function nozzle(o) {
        var W = Math.max(300, o.W || 460), H = o.H || 230, P = new Pen(), dp = 14, x0 = 14, tw = Math.round(W * 0.17);
        var yt = 14, ys = 32, yb = Math.round(H * 0.52), y1 = yb - 16, y2 = Math.round(H * 0.66), xt = x0 + tw, xb = xt + 30;
        var xH = W - 76, jl = Math.max(36, Math.round(W * 0.13)), jEnd = xH - 14, xe = jEnd - jl, nz = o.noz ? 34 : 0, xn = xe - nz;
        var d2 = o.noz ? Math.max(4, Math.min(26, dp * o.d2 / o.d)) : dp, t = o.t || {};
        openTank(P, x0, yt, tw, yb, ys);
        pipeRun(P, [[xt - 2, y1], [xb, y1], [xb, y2], [xn, y2]], dp, 12);
        if (o.noz) {
            P.poly([[xn, y2 - dp / 2], [xe, y2 - d2 / 2], [xe, y2 + d2 / 2], [xn, y2 + dp / 2]], 'fl-water');
            P.line(xn, y2 - dp / 2 - 2, xe, y2 - d2 / 2 - 2, 'fl-tank2'); P.line(xn, y2 + dp / 2 + 2, xe, y2 + d2 / 2 + 2, 'fl-tank2');
        }
        var xv = xb + (xn - xb) * 0.4;
        valve(P, xv, y2, dp);
        /* the jet, narrowing a little, with its speed over it */
        P.poly([[xe, y2 - d2 / 2], [jEnd, y2 - d2 * 0.38], [jEnd, y2 + d2 * 0.38], [xe, y2 + d2 / 2]], 'fl-jet');
        var yA = y2 - Math.max(dp, d2) / 2 - 12;
        P.arrow(xe + 4, yA, jEnd, yA, 'fl-force', 'fl-head');
        if (t.vo) { P.text((xe + jEnd) / 2, yA - 7, 'vo ' + t.vo, 'wd-dtxt', 'middle'); }
        /* the head, from the water surface to the outlet */
        if (t.H) {
            P.line(xt + 4, ys, xH + 4, ys, 'fl-guide'); P.line(jEnd + 4, y2, xH + 4, y2, 'wd-ext');
            P.dimV(xH, ys, y2, t.H, 6);
        }
        /* names under the pipe: the pipe on the first row, the bends and valves and the outlet on the next */
        var r1 = y2 + dp / 2 + 18, r2 = r1 + 16;
        if (t.L) { P.text((xb + xn) / 2, r1, 'Pipe ' + t.L, 'wd-dtxt', 'middle'); }
        if (t.bv) { P.text(xv, r2, t.bv, 'wd-dtxt', 'middle'); }
        if (o.noz && t.noz) {
            var lab = (o.d2 < o.d ? 'Nozzle ' : 'Diffuser ') + t.noz, w1 = t.bv ? t.bv.length * 3.2 : 0, w2 = lab.length * 3.2, xm = Math.min((xn + xe) / 2, W - w2 - 4);
            P.text(xm, xv + w1 + 12 > xm - w2 ? r2 + 16 : r2, lab, 'wd-dtxt', 'middle');
        }
        return svg(W, H, P, 'The tank, the pipe with its bends and valves, and the outlet');
    }
    /* ── a pipe from a tank closed by a valve at its end, just after the valve shut: the raised pressure (the pipe swelling a
       little under it) runs back to the tank at the wave speed. o: W, H, t {a, dp, L} ── */
    function hammer(o) {
        var W = Math.max(300, o.W || 460), H = o.H || 180, P = new Pen(), dp = 16, x0 = 14, tw = Math.round(W * 0.14), t = o.t || {};
        var yt = 12, ys = 28, y = Math.round(H * 0.5), yb = y + dp / 2 + 18, xt = x0 + tw, xv = W - 40, xw = xt + (xv - xt) * 0.5;
        openTank(P, x0, yt, tw, yb, ys);
        pipeRun(P, [[xt - 2, y], [xv - 12, y]], dp, 0);
        /* the swollen run behind the wave front, and the front itself */
        var sw = 3;
        P.rect(xw, y - dp / 2 - 2 - sw, xv - 12 - xw, dp + 4 + 2 * sw, 'fl-pwall'); P.rect(xw, y - dp / 2 - sw, xv - 12 - xw, dp + 2 * sw, 'fl-pbase'); P.rect(xw, y - dp / 2 - sw, xv - 12 - xw, dp + 2 * sw, 'fl-press');
        P.line(xw, y - dp / 2 - 6, xw, y + dp / 2 + 6, 'fl-front');
        pipeRun(P, [[xv + 10, y], [W - 6, y]], dp, 0);
        valve(P, xv, y, dp);
        /* the wave speed over the front, the surge over the swollen run */
        var yA = y - dp / 2 - sw - 14;
        P.arrow(xw, yA, xw - 54, yA, 'fl-force', 'fl-head');
        if (t.a) { P.text(xw - 27, yA - 7, t.a, 'wd-dtxt', 'middle'); }
        if (t.dp) { P.text((xw + xv - 22) / 2 + 8, yA + 4, t.dp, 'fl-ptxt', 'middle'); }
        /* the length, under the pipe, from the tank to the valve */
        if (t.L) {
            var yL = y + dp / 2 + sw + 26;
            P.line(xt, yb + 2, xt, yL + 4, 'wd-ext'); P.line(xv, y + dp / 2 + 9, xv, yL + 4, 'wd-ext');
            P.dimH(xt, xv, yL, t.L);
            if (t.pipe) { P.text((xt + xv) / 2, yL + 32, t.pipe, 'wd-dtxt', 'middle'); }
        }
        return svg(W, H, P, 'The pipe closed by a valve, the pressure wave travelling back to the tank');
    }
    window.FLDRAW = { opening: opening, plane: plane, shape: shape, accel: accel, rotate: rotate, tank: tank, weir: weir, nozzle: nozzle, hammer: hammer };
})();
