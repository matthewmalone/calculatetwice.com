/* vbelt-draw.js – V-belt drawings shared by the V-Belt Drive and V-Belt Sizes pages: the pulley grooves in section with the belts in them,
   and a belt in section. Sizes in mm; the text in the reader's units, through calc-core.js. */
(function () {
    'use strict';
    var C = window.CORE;
    if (!C) { return; }
    var esc = C.esc, show = C.show;
    function f(v) { return +v.toFixed(1); }
    function ln(xa, ya, xb, yb, cls) { return '<line x1="' + f(xa) + '" y1="' + f(ya) + '" x2="' + f(xb) + '" y2="' + f(yb) + '" class="' + cls + '"/>'; }
    function tick(x, y) { return ln(x - 3.5, y + 3.5, x + 3.5, y - 3.5, 'cd-dim'); }
    function D(v) { return show('len', v, C.units === 'imp' ? 3 : 1); }
    /* a horizontal dimension: the text sits above the line, or outside it (left, or right with 'right') when the gap is too small */
    function hdim(xa, xb, y, text, ya0, yb0, outLeft) {
        var s = ln(xa, ya0, xa, y + (ya0 < y ? 4 : -4), 'cd-ext') + ln(xb, yb0, xb, y + (yb0 < y ? 4 : -4), 'cd-ext') + ln(xa, y, xb, y, 'cd-dim') + tick(xa, y) + tick(xb, y);
        var narrow = Math.abs(xb - xa) < text.length * 6.2 + 4;
        if (narrow && outLeft === 'right') { return s + ln(Math.max(xa, xb), y, Math.max(xa, xb) + 12, y, 'cd-dim') + '<text x="' + f(Math.max(xa, xb) + 15) + '" y="' + f(y + 4) + '" class="cd-t cd-ts cd-bg">' + text + '</text>'; }
        if (narrow && outLeft) { return s + ln(Math.min(xa, xb) - 12, y, Math.min(xa, xb), y, 'cd-dim') + '<text x="' + f(Math.min(xa, xb) - 15) + '" y="' + f(y + 4) + '" text-anchor="end" class="cd-t cd-ts cd-bg">' + text + '</text>'; }
        return s + '<text x="' + f((xa + xb) / 2) + '" y="' + f(y - 5) + '" text-anchor="middle" class="cd-t cd-ts cd-bg">' + text + '</text>';
    }

    /* ── The grooves of a pulley in section, with the belts in them. o: W (px), k (grooves), alpha [driving, driven] (degrees),
       width (mm), label (not drawn: no caption under the drawing) ── */
    function groove(t, o) {
        var W = o.W, g = t.groove, b = t.belt;
        var nk = isFinite(o.k) && o.k >= 1 ? Math.round(o.k) : 1, depth = g.t + 0.45 * g.e, al = o.alpha[0] * Math.PI / 360;
        var tB = 'b ' + D(g.b), mL = tB.length * 6 + 24, mR = 30;
        /* every groove, unless there are too many to read: then the first three and the last two, with a break between them */
        var scAll = Math.min((W - mL - mR) / (2 * g.f + g.e * (nk - 1)), 190 / depth), brk = nk > 5 && g.e * scAll < 16;
        var slots = brk ? [0, 1, 2, 4, 5] : Array.apply(null, Array(nk)).map(function (x, i) { return i; }), shown = slots.length;
        var GX = slots.map(function (i) { return g.f + g.e * i; }), w = 2 * g.f + g.e * slots[shown - 1], xB = g.f + g.e * 3;
        var sc = Math.min((W - mL - mR) / w, 190 / depth), ox = mL + ((W - mL - mR) - w * sc) / 2, top = shown === 1 ? 70 : 46, oy = top;
        var X = function (x) { return ox + x * sc; }, Y = function (y) { return oy + y * sc; }, Hh = Y(depth) + 62;
        var s = '<svg viewBox="0 0 ' + W + ' ' + f(Hh) + '" width="' + W + '" height="' + f(Hh) + '" xmlns="http://www.w3.org/2000/svg">';
        /* the rim with its grooves, cut through; with a break, in two pieces with a break line between them */
        var top2 = g.b1 / 2, bot2 = Math.max(0.3, g.b1 / 2 - g.t * Math.tan(al)), zz = 4 / sc;
        function cut(cx) { return [[cx - top2, 0], [cx - bot2, g.t], [cx + bot2, g.t], [cx + top2, 0]]; }
        function zig(x, down) { var q = [[x, 0], [x, 0.35 * depth], [x + zz, 0.45 * depth], [x - zz, 0.55 * depth], [x, 0.65 * depth], [x, depth]]; return down ? q : q.reverse(); }
        function piece(pts2) { return '<path d="' + pts2.map(function (q, i) { return (i ? 'L' : 'M') + f(X(q[0])) + ' ' + f(Y(q[1])); }).join('') + 'Z" class="cd-body vb-rim"/>'; }
        if (brk) {
            var lp = [[0, 0]], rp = [];
            GX.forEach(function (cx, i) { (i < 3 ? lp : rp).push.apply(i < 3 ? lp : rp, cut(cx)); });
            s += piece(lp.concat(zig(xB - 0.22 * g.e, true), [[0, depth]]));
            s += piece(zig(xB + 0.22 * g.e, false).concat(rp, [[w, 0], [w, depth]]).concat([[xB + 0.22 * g.e, depth]]));
        } else {
            var pts = [[0, 0]];
            GX.forEach(function (cx) { pts.push.apply(pts, cut(cx)); });
            s += piece(pts.concat([[w, 0], [w, depth], [0, depth]]));
        }
        /* the belts, their tops level with the rim unless the section says otherwise */
        var bt = b.bo || g.b1, bh = b.h || g.t * 0.7, hw = b.hw || g.b, y0 = g.b - hw;
        GX.forEach(function (c) {
            var tb = bt / 2, bb = Math.max(0.5, bt / 2 - bh * Math.tan(al));
            s += '<path d="M' + f(X(c - tb)) + ' ' + f(Y(y0)) + 'L' + f(X(c + tb)) + ' ' + f(Y(y0)) + 'L' + f(X(c + bb)) + ' ' + f(Y(y0 + bh)) + 'L' + f(X(c - bb)) + ' ' + f(Y(y0 + bh)) + 'Z" class="vb-beltsec"/>';
        });
        /* pitch line, stopping short of the side dimensions, and at the break */
        if (brk) {
            s += '<line x1="' + f(X(0) - 3) + '" y1="' + f(Y(g.b)) + '" x2="' + f(X(xB - 0.22 * g.e) - 3) + '" y2="' + f(Y(g.b)) + '" class="cd-pitch"/><line x1="' + f(X(xB + 0.22 * g.e) + 3) + '" y1="' + f(Y(g.b)) + '" x2="' + f(X(w) + 3) + '" y2="' + f(Y(g.b)) + '" class="cd-pitch"/>';
        } else { s += '<line x1="' + f(X(0) - 3) + '" y1="' + f(Y(g.b)) + '" x2="' + f(X(w) + 3) + '" y2="' + f(Y(g.b)) + '" class="cd-pitch"/>'; }
        /* above the rim: the top width of a groove, and the groove angle on the last groove */
        s += hdim(X(g.f - top2), X(g.f + top2), Y(0) - 16, 'b1 ' + D(g.b1), Y(0) - 2, Y(0) - 2);
        var lc = GX[shown - 1], ya = g.t + bot2 / Math.tan(al), ap = [X(lc), Y(ya)], rA = (ya * sc + (shown === 1 ? 34 : 10)) / Math.cos(al);
        var e1 = [ap[0] - rA * Math.sin(al), ap[1] - rA * Math.cos(al)], e2 = [ap[0] + rA * Math.sin(al), ap[1] - rA * Math.cos(al)];
        s += ln(X(lc - top2), Y(0) - 2, e1[0], e1[1] - 3, 'cd-ext') + ln(X(lc + top2), Y(0) - 2, e2[0], e2[1] - 3, 'cd-ext');
        s += '<path d="M' + f(e1[0]) + ' ' + f(e1[1]) + 'A' + f(rA) + ' ' + f(rA) + ' 0 0 1 ' + f(e2[0]) + ' ' + f(e2[1]) + '" class="cd-dim"/>';
        s += '<text x="' + f(ap[0]) + '" y="' + f(ap[1] - rA - 5) + '" text-anchor="middle" class="cd-t cd-ts cd-bg">α ' + o.alpha[0] + '°</text>';
        /* the sides: b from the rim to the pitch line on the left, the groove depth t on the right */
        var xb0 = X(0) - 10;
        s += ln(X(0) - 2, Y(0), xb0 - 4, Y(0), 'cd-ext') + ln(X(0) - 4, Y(g.b), xb0 - 4, Y(g.b), 'cd-ext') + ln(xb0, Y(0) - 8, xb0, Y(g.b) + 8, 'cd-dim') + tick(xb0, Y(0)) + tick(xb0, Y(g.b));
        s += '<text x="' + f(xb0 - 6) + '" y="' + f((Y(0) + Y(g.b)) / 2 + 4) + '" text-anchor="end" class="cd-t cd-ts cd-bg">' + tB + '</text>';
        var xt = X(w) + 10, tT = 't ' + D(g.t), tyy = (Y(0) + Y(g.t)) / 2;
        s += ln(X(w) + 2, Y(0), xt + 4, Y(0), 'cd-ext') + ln(X(lc + bot2) + 2, Y(g.t), xt + 4, Y(g.t), 'cd-ext') + ln(xt, Y(0), xt, Y(g.t), 'cd-dim') + tick(xt, Y(0)) + tick(xt, Y(g.t));
        s += '<text x="' + f(xt + 12) + '" y="' + f(tyy) + '" text-anchor="middle" transform="rotate(-90 ' + f(xt + 12) + ' ' + f(tyy) + ')" class="cd-t cd-ts cd-bg">' + tT + '</text>';
        /* below the rim: f from the edge to the first groove, e between grooves, then the width of the rim */
        var yr1 = Y(depth) + 20, yr2 = Y(depth) + 50;
        s += hdim(X(0), X(g.f), yr1, 'f ' + D(g.f), Y(depth) + 2, Y(g.t) + 2, true);
        if (shown > 1) { s += hdim(X(g.f), X(g.f + g.e), yr1, 'e ' + D(g.e), Y(g.t) + 2, Y(g.t) + 2, 'right'); }
        s += hdim(X(0), X(w), yr2, 'w ' + D(o.width) + (nk > 1 ? ', ' + nk + ' grooves' : ''), Y(depth) + 2, Y(depth) + 2);
        return s + '</svg>';
    }

    /* ── One belt in section, with its tension cords on the pitch line. The bottom width is the standard's where it gives
       one; otherwise the sides are drawn at the 40° of a new belt. o: W (px). Returns { svg, scale } ── */
    function section(t, o) {
        var W = o.W, b = t.belt, g = t.groove, bo = b.bo || g.b1, h = b.h || 0.7 * g.t, hw = b.hw || null, bw = b.bw || null;
        var tan20 = Math.tan(20 * Math.PI / 180), bu = b.bu || Math.max(0.15 * bo, bo - 2 * h * tan20);
        var tO = 'bo ' + D(bo), tH = 'h ' + D(h), tW = bw ? 'bw ' + D(bw) : '', tHw = hw ? 'hw ' + D(hw) : '';
        var mL = hw ? 34 : 12, mR = 34, top = 40, bottom = bw ? 46 : 14;
        var sc = Math.min((W - mL - mR) / bo, 210 / h), ox = mL + ((W - mL - mR) - bo * sc) / 2;
        var X = function (x) { return ox + (x + bo / 2) * sc; }, Y = function (y) { return top + y * sc; }, Hh = Math.round(Y(h) + bottom);
        var half = function (y) { return bo / 2 - (bo / 2 - bu / 2) * y / h; };      /* the half width at a depth y below the top */
        var s = '<svg viewBox="0 0 ' + W + ' ' + Hh + '" width="' + W + '" height="' + Hh + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + esc(t.sec + ' belt in section') + '">';
        s += '<path d="M' + f(X(-bo / 2)) + ' ' + f(Y(0)) + 'L' + f(X(bo / 2)) + ' ' + f(Y(0)) + 'L' + f(X(bu / 2)) + ' ' + f(Y(h)) + 'L' + f(X(-bu / 2)) + ' ' + f(Y(h)) + 'Z" class="vb-beltsec"/>';
        if (hw) { s += ln(X(-half(hw)) - 6, Y(hw), X(half(hw)) + 6, Y(hw), 'cd-pitch'); }
        /* the cords: a row of round strands across the pitch line, clear of the sides */
        var yc = hw || 0.3 * h, wc = 2 * half(yc), rc = Math.max(1.4, 0.03 * bo * sc), n = Math.max(3, Math.floor((wc * sc - 4 * rc) / (2.5 * rc)));
        for (var i = 0; i < n; i++) { var xc = -wc / 2 + 2 * rc / sc + (wc - 4 * rc / sc) * (n === 1 ? 0.5 : i / (n - 1)); s += '<circle cx="' + f(X(xc)) + '" cy="' + f(Y(yc)) + '" r="' + f(rc) + '" class="vb-cord"/>'; }
        /* top width above */
        var yT = Y(0) - 16;
        s += ln(X(-bo / 2), Y(0) - 2, X(-bo / 2), yT - 4, 'cd-ext') + ln(X(bo / 2), Y(0) - 2, X(bo / 2), yT - 4, 'cd-ext') + ln(X(-bo / 2), yT, X(bo / 2), yT, 'cd-dim') + tick(X(-bo / 2), yT) + tick(X(bo / 2), yT);
        s += '<text x="' + f(X(0)) + '" y="' + f(yT - 5) + '" text-anchor="middle" class="cd-t cd-ts cd-bg">' + tO + '</text>';
        /* height on the right, from the top corner and the bottom corner */
        var xh = X(bo / 2) + 12;
        s += ln(X(bo / 2) + 2, Y(0), xh + 4, Y(0), 'cd-ext') + ln(X(bu / 2) + 2, Y(h), xh + 4, Y(h), 'cd-ext') + ln(xh, Y(0), xh, Y(h), 'cd-dim') + tick(xh, Y(0)) + tick(xh, Y(h));
        var ty = (Y(0) + Y(h)) / 2;
        s += '<text x="' + f(xh + 12) + '" y="' + f(ty) + '" text-anchor="middle" transform="rotate(-90 ' + f(xh + 12) + ' ' + f(ty) + ')" class="cd-t cd-ts cd-bg">' + tH + '</text>';
        if (hw) {
            /* top to the pitch line on the left, the pitch width below, its extension lines falling clear of the narrowing sides */
            var xl = X(-bo / 2) - 12, tyl = (Y(0) + Y(hw)) / 2;
            s += ln(X(-bo / 2) - 2, Y(0), xl - 4, Y(0), 'cd-ext') + ln(X(-half(hw)) - 8, Y(hw), xl - 4, Y(hw), 'cd-ext') + ln(xl, Y(0) - 8, xl, Y(hw) + 8, 'cd-dim') + tick(xl, Y(0)) + tick(xl, Y(hw));
            s += '<text x="' + f(xl - 6) + '" y="' + f(tyl) + '" text-anchor="middle" transform="rotate(-90 ' + f(xl - 6) + ' ' + f(tyl) + ')" class="cd-t cd-ts cd-bg">' + tHw + '</text>';
        }
        if (bw) {
            var yB = Y(h) + 26, pa = X(-bw / 2), pb = X(bw / 2);
            s += ln(pa, Y(hw || 0) + 3, pa, yB + 4, 'cd-ext') + ln(pb, Y(hw || 0) + 3, pb, yB + 4, 'cd-ext') + ln(pa, yB, pb, yB, 'cd-dim') + tick(pa, yB) + tick(pb, yB);
            s += '<text x="' + f(X(0)) + '" y="' + f(yB + 15) + '" text-anchor="middle" class="cd-t cd-ts cd-bg">' + tW + '</text>';
        }
        return { svg: s + '</svg>', scale: sc };
    }
    window.VBDRAW = { groove: groove, section: section };
})();
