/* formulas-draw.js – the drawings of the technical formula pages: solids with their sizes and axis, friction cases and drive
   arrangements. Each takes W, the labels of its sizes and the values in SI, and returns an SVG. */
(function () {
    'use strict';
    function f(v) { return isFinite(v) ? Math.round(v * 10) / 10 : 0; }
    function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    function P(pts) { return pts.map(function (p) { return f(p[0]) + ',' + f(p[1]); }).join(' '); }
    function line(a, b, cls) { return '<line x1="' + f(a[0]) + '" y1="' + f(a[1]) + '" x2="' + f(b[0]) + '" y2="' + f(b[1]) + '" class="' + cls + '"></line>'; }
    function txt(x, y, s, cls, anc) { return '<text x="' + f(x) + '" y="' + f(y) + '" class="' + (cls || 'wd-dtxt') + '" text-anchor="' + (anc || 'middle') + '">' + esc(s) + '</text>'; }
    function arrow(a, b, cls) {
        var ang = Math.atan2(b[1] - a[1], b[0] - a[0]), h = 9, w = 4.5, c = [b[0] - h * 0.8 * Math.cos(ang), b[1] - h * 0.8 * Math.sin(ang)];
        return line(a, c, cls || 'wd-load') + '<polygon points="' + P([b, [b[0] - h * Math.cos(ang) + w * Math.sin(ang), b[1] - h * Math.sin(ang) - w * Math.cos(ang)], [b[0] - h * Math.cos(ang) - w * Math.sin(ang), b[1] - h * Math.sin(ang) + w * Math.cos(ang)]]) + '" class="wd-loadhead"></polygon>';
    }
    /* a dimension between a and b, its text set off to the side by off (px) */
    function dim(a, b, s, off, side) {
        var dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L * off, ny = dx / L * off, A = [a[0] + nx, a[1] + ny], B = [b[0] + nx, b[1] + ny], t = 4;
        var o = line(a, A, 'wd-dim') + line(b, B, 'wd-dim') + line(A, B, 'wd-dimv');
        o += line([A[0] - dy / L * t + dx / L * t, A[1] + dx / L * t + dy / L * t], [A[0] + dy / L * t - dx / L * t, A[1] - dx / L * t - dy / L * t], 'wd-dimv');
        o += line([B[0] - dy / L * t + dx / L * t, B[1] + dx / L * t + dy / L * t], [B[0] + dy / L * t - dx / L * t, B[1] - dx / L * t - dy / L * t], 'wd-dimv');
        var mx = (A[0] + B[0]) / 2 + (side || 0), my = (A[1] + B[1]) / 2, ux = nx / Math.abs(off || 1), uy = ny / Math.abs(off || 1);
        if (Math.abs(dy) > 0.15 * Math.abs(dx) && Math.abs(dx) > 0.15 * Math.abs(dy)) {
            /* a sloping line: the text starts beside its middle, on the side away from the part, clear of the line */
            return o + txt(mx + ux * 8, my + uy * 8 + (uy > 0 ? 9 : -2), s, 'wd-dtxt', ux > 0 ? 'start' : 'end');
        }
        if (Math.abs(dy) > Math.abs(dx)) { return o + txt(mx + ux * 7, my + 4, s, 'wd-dtxt', nx > 0 ? 'start' : 'end'); }
        /* level: the figure above the line, or below it, clear of the line and its ticks */
        return o + txt(mx, my + (uy > 0 ? 16 : -6), s, 'wd-dtxt', 'middle');
    }
    function ell(cx, cy, rx, ry, cls, half) {
        if (!half) { return '<ellipse cx="' + f(cx) + '" cy="' + f(cy) + '" rx="' + f(rx) + '" ry="' + f(ry) + '" class="' + cls + '"></ellipse>'; }
        var sweep = half === 'front' ? 0 : 1;
        return '<path d="M' + f(cx - rx) + ',' + f(cy) + ' A' + f(rx) + ',' + f(ry) + ' 0 0 ' + sweep + ' ' + f(cx + rx) + ',' + f(cy) + '" class="' + cls + '" fill="none"></path>';
    }
    function svg(W, H, body, label, show) { var sw = show && show < W ? show : W; return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + f(sw) + '" height="' + f(H * sw / W) + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + esc(label) + '">' + body + '</svg>'; }
    var K = 0.32; /* the squash of circles seen at a slant */
    /* o: { W, kind, x: values (SI), lab(symbol) → text, axis } */
    function solid(o) {
        var W = Math.max(260, o.W), H = 260, cx = W * 0.42, s = '', x = o.x, lab = o.lab, k = o.kind, top, bot, sc;
        if (k === 'sphere') {
            var R = Math.min(95, W * 0.25); cx = W * 0.45;
            s += '<circle cx="' + f(cx) + '" cy="130" r="' + f(R) + '" class="wd-part2"></circle>' + ell(cx, 130, R, R * K, 'wd-hidden', 'back') + ell(cx, 130, R, R * K, 'wd-dimv', 'front');
            s += line([cx, 130], [cx + R * 0.72, 130 - R * 0.69], 'wd-dimv') + txt(cx + R * 0.36 - 8, 130 - R * 0.345 - 8, lab('r'), 'wd-dtxt', 'end');
            if (o.axis) { s += line([cx - R - 18, 130], [cx + R + 18, 130], 'wd-axis'); }
            return svg(W, H, s, 'Sphere of radius r');
        }
        if (k === 'cyl' || k === 'cone') {
            var r1 = k === 'cyl' ? x[1] : x[1], r2 = k === 'cyl' ? x[1] : x[2], h = k === 'cyl' ? x[2] : x[3], rm = Math.max(r1, r2, 1e-12);
            sc = Math.min((W * 0.6) / (2 * rm), 190 / (h + 2 * rm * K)); var R1 = Math.max(r1 * sc, 8), R2 = r2 > 0 ? Math.max(r2 * sc, 4) : 0, Hh = Math.max(h * sc, 16);
            bot = 130 + Hh / 2; top = 130 - Hh / 2;
            s += '<path d="M' + f(cx - R1) + ',' + f(bot) + ' L' + f(cx - R2) + ',' + f(top) + (R2 > 0 ? ' A' + f(R2) + ',' + f(R2 * K) + ' 0 0 1 ' + f(cx + R2) + ',' + f(top) : '') + ' L' + f(cx + R1) + ',' + f(bot) + ' A' + f(R1) + ',' + f(R1 * K) + ' 0 0 1 ' + f(cx - R1) + ',' + f(bot) + 'Z" class="wd-part2"></path>';
            s += ell(cx, bot, R1, R1 * K, 'wd-hidden', 'back');
            if (R2 > 0) { s += ell(cx, top, R2, R2 * K, 'wd-part'); }
            if (k === 'cyl') {
                /* the radius on the top face, named above it */
                s += line([cx, top], [cx + R2, top], 'wd-dimv') + txt(cx + R2 / 2, top - R2 * K - 7, lab('r'));
            } else {
                /* r1 on the base, named below its front edge; r2 on the top face, named above and to the right */
                s += line([cx, bot], [cx + R1, bot], 'wd-dimv') + txt(cx + R1 / 2, bot + R1 * K + 16, lab('r1'));
                if (R2 > 0) { s += line([cx, top], [cx + R2, top], 'wd-dimv') + txt(cx + R2 + 6, top - R2 * K - 4, lab('r2'), 'wd-dtxt', 'start'); }
            }
            s += dim([cx + R1, bot], [cx + R1, top], lab('H'), Math.max(R1, R2) - R1 + 24);
            if (o.axis) { s += line([cx, top - 26], [cx, bot + 26], 'wd-axis'); }
            return svg(W, H, s, k === 'cyl' ? 'Cylinder of radius r and height H' : 'Frustum of a cone');
        }
        if (k === 'pyramid' || k === 'box') {
            var A = x[1], B = x[2], C = x[3], dk = 0.45, ang = Math.PI / 6;
            /* room at each side for the dimension beside the block, by the longer of its two labels */
            var sideW = 28 + 6.8 * Math.max(String(lab('C')).length, k === 'box' ? String(lab('B')).length : 0);
            sc = Math.min(Math.max(60, Math.min(W * 0.62, W - 2 * sideW)) / (A + B * dk * Math.cos(ang)), 180 / (C + B * dk * Math.sin(ang))); var a = Math.max(A * sc, 12), b = Math.max(B * sc * dk, 8), c = Math.max(C * sc, 12);
            cx = W / 2; var bx = b * Math.cos(ang), by = -b * Math.sin(ang), ox = cx - (a + bx) / 2, oy = 130 + (k === 'box' ? (c - by) / 2 : (c - by / 2) / 2);
            var p0 = [ox, oy], p1 = [ox + a, oy], p2 = [ox + a + bx, oy + by], p3 = [ox + bx, oy + by];
            if (k === 'box') {
                var u = function (p) { return [p[0], p[1] - c]; };
                s += '<polygon points="' + P([p0, p1, u(p1), u(p0)]) + '" class="wd-part2"></polygon><polygon points="' + P([p1, p2, u(p2), u(p1)]) + '" class="wd-part"></polygon><polygon points="' + P([u(p0), u(p1), u(p2), u(p3)]) + '" class="wd-part2"></polygon>';
                s += line(p0, p3, 'wd-hidden') + line(p3, p2, 'wd-hidden') + line(p3, u(p3), 'wd-hidden');
                s += dim(p0, p1, lab('A'), 18) + dim(p1, p2, lab('B'), 16) + dim(p0, u(p0), lab('C'), -18);
                if (o.axis) { var m0 = [(p0[0] + p2[0]) / 2, (p0[1] + p2[1]) / 2]; s += line([m0[0], m0[1] + 26], [m0[0], m0[1] - c - 26], 'wd-axis'); }
                return svg(W, H, s, 'Rectangular block A by B by C');
            }
            var mc = [(p0[0] + p2[0]) / 2, (p0[1] + p2[1]) / 2], ap = [mc[0], mc[1] - c];
            s += '<polygon points="' + P([p0, p1, ap]) + '" class="wd-part2"></polygon><polygon points="' + P([p1, p2, ap]) + '" class="wd-part"></polygon>';
            s += line(p0, p3, 'wd-hidden') + line(p3, p2, 'wd-hidden') + line(p3, ap, 'wd-hidden') + line(mc, ap, 'wd-hidden');
            var xh = Math.max(p1[0], p2[0]) + 22;
            s += dim(p0, p1, lab('A'), 18) + dim(p1, p2, lab('B'), 16);
            s += line(ap, [xh + 4, ap[1]], 'wd-dim') + line(mc, [xh + 4, mc[1]], 'wd-dim') + dim([xh, mc[1]], [xh, ap[1]], lab('H'), 0.001);
            if (o.axis) { s += line([mc[0], mc[1] + 26], [mc[0], ap[1] - 22], 'wd-axis'); }
            return svg(W, H, s, 'Pyramid on an A by B base, height H');
        }
        if (k === 'hex') {
            var rr = x[1], hh = x[2], sw = 2 * rr / Math.sqrt(3);
            sc = Math.min((W * 0.6) / (2 * sw), 180 / (hh + 2 * rr * K)); var Rv = Math.max(sw * sc, 10), Hx = Math.max(hh * sc, 14), cy0 = 130 - Hx / 2, cy1 = 130 + Hx / 2;
            var hexp = function (cy) { var out = []; for (var i = 0; i < 6; i++) { var t = i * Math.PI / 3; out.push([cx + Rv * Math.cos(t), cy + Rv * K * Math.sin(t)]); } return out; };
            var T6 = hexp(cy0), B6 = hexp(cy1);
            s += '<polygon points="' + P([B6[0], B6[1], B6[2], B6[3], T6[3], T6[0]]) + '" class="wd-part2"></polygon>';
            s += '<polygon points="' + P([B6[0], B6[1], T6[1], T6[0]]) + '" class="wd-part"></polygon><polygon points="' + P([B6[2], B6[3], T6[3], T6[2]]) + '" class="wd-part"></polygon>';
            s += '<polygon points="' + P(T6) + '" class="wd-part2"></polygon>' + line(T6[1], B6[1], 'wd-dimv') + line(T6[2], B6[2], 'wd-dimv');
            var mf = [(T6[0][0] + T6[1][0]) / 2, (T6[0][1] + T6[1][1]) / 2];
            s += line([cx, cy0], mf, 'wd-dimv') + txt(cx, cy0 - Rv * K - 7, lab('r'));
            s += dim([cx + Rv, cy1], [cx + Rv, cy0], lab('H'), 24);
            if (o.axis) { s += line([cx, cy0 - 26], [cx, cy1 + 26], 'wd-axis'); }
            return svg(W, H, s, 'Hexagonal prism');
        }
        return '';
    }
    function hatch(x0, x1, y, step) { var o = line([x0, y], [x1, y], 'wd-dimv'); for (var x = x0; x < x1; x += step || 10) { o += line([x, y], [x - 7, y + 8], 'wd-dim'); } return o; }
    function friction(o) {
        var W = Math.max(260, o.W), H = 250, cx = W / 2, s = '', lab = o.lab, k = o.kind;
        if (k === 'slide') {
            s += hatch(cx - 140, cx + 140, 180) + '<rect x="' + f(cx - 55) + '" y="120" width="110" height="60" class="wd-part2"></rect>';
            s += arrow([cx, 40], [cx, 118]) + txt(cx + 8, 70, lab('Q'), 'wd-ltxt', 'start');
            s += arrow([cx + 60, 150], [cx + 125, 150], 'wd-dimv') + txt(cx + 92, 142, 'Motion', 'wd-dtxt');
            s += arrow([cx - 60, 172], [cx - 130, 172]) + txt(cx - 95, 165, lab('F'), 'wd-ltxt');
            s += txt(cx, 215, lab('μ'), 'wd-dtxt');
            return svg(W, H, s, 'Block sliding on a surface');
        }
        if (k === 'vgroove') {
            var b1 = (o.x[o.sym ? 3 : 4]) * Math.PI / 180, b2 = (o.x[o.sym ? 3 : 5]) * Math.PI / 180, y0 = 205;
            /* the groove no deeper than 120 and no wider than leaves room at each side for the angle marks and their names */
            var Hh = Math.max(12, Math.min(120, (W / 2 - 58) / Math.max(Math.tan(b1), Math.tan(b2), 1e-6))), yS = y0 - Hh;
            var L1 = [cx - Hh * Math.tan(b1), yS], L2 = [cx + Hh * Math.tan(b2), yS];
            s += '<polygon points="' + P([[20, yS], L1, [cx, y0], L2, [W - 20, yS], [W - 20, y0 + 30], [20, y0 + 30]]) + '" class="wd-wall"></polygon>';
            /* a round bar resting on both flanks: its centre on the bisector of the groove, its size kept so that it sits in view */
            var m = (b1 + b2) / 2, d = (b2 - b1) / 2, r = Math.max(10, Math.min(42, 125 / (Math.cos(d) / Math.sin(m) + 1)));
            var t = r / Math.sin(m), cy = y0 - t * Math.cos(d), cxx = cx + t * Math.sin(d);
            s += '<circle cx="' + f(cxx) + '" cy="' + f(cy) + '" r="' + f(r) + '" class="wd-part2"></circle>';
            s += line([cxx, cy + r + 8], [cxx, cy - r], 'wd-axis');
            /* the load pressing down on the top of the bar, named above its tail */
            s += arrow([cxx, cy - r - 52], [cxx, cy - r]) + txt(cxx, cy - r - 58, lab('Q'), 'wd-ltxt');
            /* each flank's angle from the line of the load, marked at the top edge of the groove, above the block: a line up
               from the edge, the flank carried on past it, the arc between them and the name above, on the side of the arc */
            var ang = function (P0, bb, sgn, name) {
                var R = 34, up = [P0[0], P0[1] - R - 8], ex = [P0[0] - sgn * (R + 8) * Math.sin(bb), P0[1] - (R + 8) * Math.cos(bb)];
                var a = [P0[0], P0[1] - R], e = [P0[0] - sgn * R * Math.sin(bb), P0[1] - R * Math.cos(bb)];
                return line(P0, up, 'wd-dim') + line(P0, ex, 'wd-dim') + '<path d="M' + f(a[0]) + ',' + f(a[1]) + ' A' + R + ',' + R + ' 0 0 ' + (sgn > 0 ? 0 : 1) + ' ' + f(e[0]) + ',' + f(e[1]) + '" class="wd-dimarc"></path>'
                    + txt(P0[0] + sgn * 2, up[1] - 6, name, 'wd-dtxt', sgn > 0 ? 'end' : 'start');
            };
            s += ang(L1, b1, 1, lab(o.sym ? 'β' : 'β1')) + ang(L2, b2, -1, lab(o.sym ? 'β' : 'β2'));
            return svg(W, H, s, 'Bar in a V-groove');
        }
        if (k === 'journal') {
            var R0 = 80, Ri = 52;
            s += '<circle cx="' + cx + '" cy="130" r="' + R0 + '" class="wd-wall"></circle><circle cx="' + cx + '" cy="130" r="' + (Ri + 3) + '" class="pn-hole"></circle><circle cx="' + cx + '" cy="133" r="' + Ri + '" class="wd-part2"></circle>';
            s += line([cx - R0 - 14, 133], [cx + R0 + 14, 133], 'wd-axis') + line([cx, 40], [cx, 220], 'wd-axis');
            var c45 = Math.SQRT1_2, re = R0 + 16;
            s += line([cx, 133], [cx + Ri * c45, 133 - Ri * c45], 'wd-dimv') + line([cx + Ri * c45, 133 - Ri * c45], [cx + re * c45, 133 - re * c45], 'wd-ext') + txt(cx + re * c45 + 4, 133 - re * c45 - 2, lab('r'), 'wd-dtxt', 'start');
            s += arrow([cx - 18, 20], [cx - 18, 100]) + txt(cx - 24, 40, lab('Q'), 'wd-ltxt', 'end');
            s += '<path d="M' + f(cx + R0 + 22) + ',130 A' + (R0 + 22) + ',' + (R0 + 22) + ' 0 0 1 ' + f(cx + (R0 + 22) * Math.cos(1.1)) + ',' + f(130 + (R0 + 22) * Math.sin(1.1)) + '" class="wd-loadarc"></path>';
            /* the torque label beside the arc, or under its end where the figure is narrow */
            var mFits = cx + R0 + 30 + 7.5 * String(lab('M')).length <= W - 4;
            s += txt(mFits ? cx + R0 + 30 : W - 4, mFits ? 180 : 210, lab('M'), 'wd-ltxt', mFits ? 'start' : 'end');
            return svg(W, H, s, 'Journal in a plain bearing');
        }
        if (k === 'collar') {
            /* a section through the axis: the shaft with its collar presses down on a fixed seat. The seat's bore, r1, clears the
               shaft, so the face touches from r1 out to the collar's edge, r2. With no bore the flat end of the shaft is the face */
            var mw = String(lab('M')).length * 6.6, r2 = o.x[3], r1 = o.x[4], sc = Math.max(40, Math.min(110, cx - 14 - mw)) / Math.max(r2, 1e-12), R2 = Math.max(r2 * sc, 20);
            var R1 = r1 > 0 ? Math.max(Math.min(r1 * sc, R2 - 8), 7) : 0, yb = 156, ts = 22, tc = 24, rs = R1 > 0 ? R1 - Math.max(3, 0.15 * R1) : R2, So = R2 + Math.max(14, 0.25 * R2);
            function rect(x, y, w, h, cls) { return '<rect x="' + f(x) + '" y="' + f(y) + '" width="' + f(w) + '" height="' + f(h) + '" class="' + cls + '"></rect>'; }
            s += R1 > 0 ? rect(cx - So, yb, So - R1, ts, 'wd-wall') + rect(cx + R1, yb, So - R1, ts, 'wd-wall') : rect(cx - So, yb, 2 * So, ts, 'wd-wall');
            var sh = R1 > 0 ? [[cx - rs, 34], [cx + rs, 34], [cx + rs, yb - tc], [cx + R2, yb - tc], [cx + R2, yb], [cx + rs, yb], [cx + rs, yb + ts], [cx - rs, yb + ts], [cx - rs, yb], [cx - R2, yb], [cx - R2, yb - tc], [cx - rs, yb - tc]]
                : [[cx - R2, 34], [cx + R2, 34], [cx + R2, yb], [cx - R2, yb]];
            s += '<polygon points="' + P(sh) + '" class="wd-part2"></polygon>';
            s += line([cx, 24], [cx, yb + ts + 30], 'wd-axis');
            /* the load down on the collar, and the friction torque named beside the shaft */
            var xq = R2 - rs >= 16 ? cx + (rs + R2) / 2 : cx + R2 + 16;
            s += arrow([xq, 40], [xq, yb - tc - 3]) + txt(xq + 6, 58, lab('Q'), 'wd-ltxt', 'start');
            s += txt(cx - Math.max(rs, 4) - 10, 64, lab('M'), 'wd-ltxt', 'end');
            /* both radii below the seat, from the axis: the collar's edge to the right, the seat's bore to the left */
            s += dim([cx, yb], [cx + R2, yb], lab('r2'), ts + 18);
            if (R1 > 0) { s += dim([cx, yb], [cx - R1, yb], lab('r1'), -(ts + 18), Math.min(0, R1 / 2 - String(lab('r1')).length * 3.3 - 8)); }
            return svg(W, H, s, 'A shaft collar pressing on its seat, cut through the axis');
        }
        if (k === 'belt') {
            var deg = Math.max(0.05, o.x[3]), full = Math.floor(deg / 360 + 1e-9), rest = Math.max(0, deg - 360 * full), th = rest * Math.PI / 180, Rb = 70, cyb = 125, st = Math.PI / 2 + th / 2;
            /* the rope wraps from angle st down round to st − th, measured from the positive x axis, y up */
            var pA = [cx + Rb * Math.cos(st), cyb - Rb * Math.sin(st)], pB = [cx + Rb * Math.cos(st - th), cyb - Rb * Math.sin(st - th)];
            s += '<circle cx="' + cx + '" cy="' + cyb + '" r="' + (Rb - 3) + '" class="wd-part2"></circle><circle cx="' + cx + '" cy="' + cyb + '" r="6" class="pn-hole"></circle>';
            if (full) { s += '<circle cx="' + cx + '" cy="' + cyb + '" r="' + Rb + '" class="wd-loadarc" stroke-width="3"></circle>'; }
            if (rest > 0.01) { s += '<path d="M' + f(pA[0]) + ',' + f(pA[1]) + ' A' + Rb + ',' + Rb + ' 0 ' + (th > Math.PI ? 1 : 0) + ' 1 ' + f(pB[0]) + ',' + f(pB[1]) + '" class="wd-loadarc" stroke-width="3"></path>'; }
            var tA = [-Math.sin(st), -Math.cos(st)], tB = [Math.sin(st - th), Math.cos(st - th)];
            s += arrow(pA, [pA[0] + tA[0] * 80, pA[1] + tA[1] * 80]) + txt(pA[0] + tA[0] * (tA[0] < -0.5 ? 86 : 92), pA[1] + tA[1] * 92 + 4, lab('F1'), 'wd-ltxt', tA[0] < -0.5 ? 'end' : tA[0] > 0.5 ? 'start' : undefined);
            s += arrow(pB, [pB[0] + tB[0] * 80, pB[1] + tB[1] * 80]) + txt(pB[0] + tB[0] * (tB[0] > 0.5 ? 86 : 92), pB[1] + tB[1] * 92 + 4, lab('F2'), 'wd-ltxt', tB[0] > 0.5 ? 'start' : tB[0] < -0.5 ? 'end' : undefined);
            s += txt(cx, cyb + 28, lab('θ'), 'wd-dtxt') + (full ? txt(cx, cyb - 18, full + (full > 1 ? ' turns' : ' turn') + (rest > 0.01 ? ' + ' + String(+rest.toFixed(1)) + '°' : ''), 'wd-dtxt') : '') + txt(cx, 238, lab('μ'), 'wd-dtxt');
            return svg(W, H, s, 'Rope wrapped around a drum');
        }
        if (k === 'roll') {
            var Rw = 70, yg = 200, cw = cx - 20;
            s += hatch(cx - 150, cx + 150, yg) + '<circle cx="' + cw + '" cy="' + (yg - Rw) + '" r="' + Rw + '" class="wd-part2"></circle><circle cx="' + cw + '" cy="' + (yg - Rw) + '" r="8" class="pn-hole"></circle>';
            s += arrow([cw, yg - Rw - 90], [cw, yg - Rw - 10]) + txt(cw + 8, yg - Rw - 78, lab('Q'), 'wd-ltxt', 'start');
            var lever = o.ksym === 'ξ';   /* a wheel's lever arm and radius; a whole vehicle has only its traction coefficient */
            s += arrow([cw + 14, yg - Rw], [cw + 110, yg - Rw]) + txt(cw + Rw + 4, yg - Rw - 8, lab('F'), 'wd-ltxt', 'start');
            var c4 = Math.SQRT1_2, rw2 = Rw + 18;
            if (!lever) { s += txt(cw, yg + 30, lab('fr'), 'wd-dtxt'); return svg(W, H, s, 'Wheel rolling on a surface'); }
            s += arrow([cw + 16, yg + 40], [cw + 16, yg + 2], 'wd-dimv') + line([cw, yg - Rw], [cw - Rw * c4, yg - Rw - Rw * c4], 'wd-dimv') + line([cw - Rw * c4, yg - Rw - Rw * c4], [cw - rw2 * c4, yg - Rw - rw2 * c4], 'wd-ext') + txt(cw - rw2 * c4 - 4, yg - Rw - rw2 * c4 - 2, lab('r'), 'wd-dtxt', 'end');
            /* the lever arm between the wheel's centre line and the reaction, named beyond the reaction's arrow */
            var yd = yg + 28;
            s += line([cw, yg + 2], [cw, yd + 4], 'wd-dim') + line([cw, yd], [cw + 16, yd], 'wd-dimv') + line([cw - 3, yd + 3], [cw + 3, yd - 3], 'wd-dimv') + line([cw + 13, yd + 3], [cw + 19, yd - 3], 'wd-dimv');
            s += txt(cw + 24, yd + 4, lab('ξ'), 'wd-dtxt', 'start');
            return svg(W, H, s, 'Wheel rolling on a surface');
        }
        return '';
    }
    function drive(o) {
        /* drawn on a fixed width and scaled down to fit a narrow screen, so its parts and sizes stay inside */
        var W = 440, H = 250, cx = W / 2, s = '', lab = o.lab, k = o.kind, show = Math.max(260, o.W || W);
        if (k === 'pump') {
            s += '<rect x="' + f(cx + 40) + '" y="30" width="110" height="60" class="wd-wall"></rect>' + line([cx + 40, 50], [cx + 150, 50], 'wd-dimv');
            s += '<rect x="' + f(cx - 150) + '" y="170" width="110" height="50" class="wd-wall"></rect>' + line([cx - 150, 185], [cx - 40, 185], 'wd-dimv');
            s += '<circle cx="' + f(cx - 10) + '" cy="200" r="22" class="wd-part2"></circle>' + line([cx - 40, 200], [cx - 32, 200], 'wd-dimv');
            s += '<polyline points="' + P([[cx + 12, 200], [cx + 60, 200], [cx + 60, 60]]) + '" class="wd-loadarc" stroke-width="3"></polyline>' + arrow([cx + 60, 140], [cx + 60, 100]) + txt(cx + 68, 130, lab('Q'), 'wd-ltxt', 'start');
            s += dim([cx + 150, 185], [cx + 150, 50], lab('h'), 18) + txt(cx - 10, 240, lab('η'), 'wd-dtxt');
            return svg(W, H, s, 'Pump lifting liquid to a height', show);
        }
        if (k === 'fan') {
            /* a section along the duct, open at both ends, with an axial fan seen from the side: its hub and motor on the
               duct's axis, held to the walls by struts, and its blades across the air stream */
            var x0 = 40, x1 = W - 40, yT = 86, yB = 174, yc = 130, t = 8, fx = cx - 10;
            s += '<rect x="' + x0 + '" y="' + (yT - t) + '" width="' + (x1 - x0) + '" height="' + t + '" class="wd-wall"></rect>';
            s += '<rect x="' + x0 + '" y="' + yB + '" width="' + (x1 - x0) + '" height="' + t + '" class="wd-wall"></rect>';
            s += line([10, yc], [W - 10, yc], 'wd-axis');
            /* struts from the motor to the walls, behind the blades */
            s += line([fx + 44, yT], [fx + 44, yc - 10], 'wd-part') + line([fx + 44, yc + 10], [fx + 44, yB], 'wd-part');
            /* motor body, then the hub with its rounded nose facing the oncoming air */
            s += '<rect x="' + f(fx + 8) + '" y="' + (yc - 12) + '" width="48" height="24" rx="3" class="wd-part"></rect>';
            s += '<path d="M' + f(fx + 10) + ',' + (yc - 14) + ' L' + f(fx - 4) + ',' + (yc - 14) + ' A16,14 0 0 0 ' + f(fx - 4) + ',' + (yc + 14) + ' L' + f(fx + 10) + ',' + (yc + 14) + ' Z" class="wd-part"></path>';
            /* the blades seen edge on, twisted: the tip leans with the air */
            var blade = function (dir) {
                var r0 = yc + dir * 14, r1 = (dir < 0 ? yT : yB) - dir * 5;
                return '<polygon points="' + P([[fx - 6, r0], [fx + 8, r0], [fx + 13, r1], [fx - 3, r1]]) + '" class="wd-part2"></polygon>';
            };
            s += blade(-1) + blade(1);
            /* the air: in at the open left end, out at the open right end */
            [yc - 22, yc + 22].forEach(function (y) { s += arrow([6, y], [fx - 30, y]) + arrow([fx + 70, y], [W - 6, y]); });
            s += txt(8, yc - 30, lab('Q'), 'wd-ltxt', 'start');
            s += txt((x0 + fx) / 2, yT - t - 8, 'p1', 'wd-dtxt') + txt((fx + 60 + x1) / 2, yT - t - 8, 'p1 + ' + lab('Δp'), 'wd-dtxt') + txt(fx + 20, yB + t + 22, lab('η'), 'wd-dtxt');
            return svg(W, H, s, 'Axial fan in a duct, seen from the side', show);
        }
        if (k === 'hoist') {
            var al = Math.max(1, Math.min(o.x[3], 90)) * Math.PI / 180, L = 170, x0 = cx - Math.min(L * Math.cos(al), W - 60) / 2, y0 = 215, x1 = x0 + L * Math.cos(al), y1 = y0 - L * Math.sin(al);
            if (al > 1.5) { x0 = cx; x1 = cx; }
            s += line([x0 - 40, y0], [Math.max(x1, x0) + 60, y0], 'wd-dimv') + line([x0, y0], [x1, y1], 'wd-dimv');
            var bx = x0 + 0.45 * (x1 - x0), by = y0 + 0.45 * (y1 - y0), ux = Math.cos(al), uy = -Math.sin(al);
            var box = [[bx, by], [bx + 40 * ux, by + 40 * uy], [bx + 40 * ux - 34 * Math.sin(al), by + 40 * uy - 34 * Math.cos(al)], [bx - 34 * Math.sin(al), by - 34 * Math.cos(al)]];
            /* the mass beside the load, on the side away from the slope: left of it when steep, above it when shallow */
            var bxs = box.map(function (q) { return q[0]; }), bys = box.map(function (q) { return q[1]; });
            var mlab = al > Math.PI / 4 ? txt(Math.min.apply(null, bxs) - 6, (Math.min.apply(null, bys) + Math.max.apply(null, bys)) / 2 + 4, lab('m'), 'wd-dtxt', 'end')
                : txt((Math.min.apply(null, bxs) + Math.max.apply(null, bxs)) / 2, Math.min.apply(null, bys) - 6, lab('m'), 'wd-dtxt', 'middle');
            s += '<polygon points="' + P(box) + '" class="wd-part2"></polygon>' + mlab;
            s += arrow([bx + 50 * ux - 20 * Math.sin(al), by + 50 * uy - 20 * Math.cos(al)], [bx + 110 * ux - 20 * Math.sin(al), by + 110 * uy - 20 * Math.cos(al)]) + txt(bx + 120 * ux - 20 * Math.sin(al) + 8, by + 120 * uy - 20 * Math.cos(al), lab('v'), 'wd-ltxt', 'start');
            if (al < 1.5) { s += '<path d="M' + f(x0 + 50) + ',' + y0 + ' A50,50 0 0 0 ' + f(x0 + 50 * Math.cos(al)) + ',' + f(y0 - 50 * Math.sin(al)) + '" class="wd-dimarc"></path>' + (al < 25 * Math.PI / 180 ? txt(x0 + 56, y0 + 16, lab('α'), 'wd-dtxt', 'start') : txt(x0 + 58, y0 - 10, lab('α'), 'wd-dtxt', 'start')); }   /* a shallow slope leaves no room inside the angle: the name goes under the ground line */
            else { s += txt(x0 + 12, y0 - 10, lab('α'), 'wd-dtxt', 'start'); }
            return svg(W, H, s, 'Load lifted along a slope', show);
        }
        return '';
    }
    window.FDRAW = { solid: solid, friction: friction, drive: drive };
})();
