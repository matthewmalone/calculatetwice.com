/* gear-draw.js – drawings for the gear pages, from the geometry of the gears: an external or internal pair with its mesh enlarged
   and the line of action, a rack, a planetary set, bevel and hypoid pairs, and the teeth of one gear with their sizes. */
(function () {
    'use strict';
    function f(v) { return isFinite(v) ? Math.round(v * 10) / 10 : 0; }
    function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    function inv(a) { return Math.tan(a) - a; }
    /* the outline of a gear in the transverse section: involute flanks from the base or root circle to the tip, root arcs between */
    function outline(z, rb, ra, rf, psi, at, rot, n, k0, k1) {
        var pts = [], dth = 2 * Math.PI / z, r0 = Math.max(rb, rf), k, j, zz = Math.floor(z + 1e-9), part = k0 !== undefined;
        if (part) { pts.push([0, 0]); }                                                 /* a few teeth only: a sector from the centre */
        function phi(r) { return psi + inv(at) - inv(Math.acos(Math.min(1, rb / r))); }
        for (k = part ? Math.max(0, k0) : 0; k < (part ? Math.min(zz, k1 + 1) : zz); k++) {   /* whole teeth (a virtual gear may have a fraction) */
            var c = rot + k * dth, flank = [];
            for (j = 0; j <= n; j++) { var r = r0 + (ra - r0) * j / n; flank.push([r, phi(r)]); }
            var p0 = phi(r0), pa = phi(ra);
            if (pa < 0) { pa = 0; }
            /* root arc from the end of the previous space, a radial line down from the flank if the root is below the base circle */
            var prevEnd = c - dth + p0, start = c - p0;
            for (j = 0; j <= 4; j++) { var a = prevEnd + (start - prevEnd) * j / 4; pts.push([rf * Math.cos(a), rf * Math.sin(a)]); }
            if (rf < r0) { pts.push([r0 * Math.cos(c - p0), r0 * Math.sin(c - p0)]); }
            for (j = 0; j <= n; j++) { var q = flank[j], aa = c - Math.max(q[1], 0); pts.push([q[0] * Math.cos(aa), q[0] * Math.sin(aa)]); }
            for (j = 1; j < 4; j++) { var at2 = c - pa + 2 * pa * j / 4; pts.push([ra * Math.cos(at2), ra * Math.sin(at2)]); }
            for (j = n; j >= 0; j--) { var q2 = flank[j], ab = c + Math.max(q2[1], 0); pts.push([q2[0] * Math.cos(ab), q2[0] * Math.sin(ab)]); }
            if (rf < r0) { pts.push([rf * Math.cos(c + p0), rf * Math.sin(c + p0)]); }
        }
        return pts;
    }
    /* ── dimensions in pixels: a straight one with its extension lines, a vertical one, an angle, and a leader ── */
    function num3(v) { return String(Math.round(v * 1000) / 1000); }
    function pl(x1, y1, x2, y2, cls) { return '<line x1="' + f(x1) + '" y1="' + f(y1) + '" x2="' + f(x2) + '" y2="' + f(y2) + '" class="' + cls + '"></line>'; }
    function slash(x, y) { return pl(x - 3, y + 3, x + 3, y - 3, 'gd-dim'); }
    function dtx(x, y, t, anchor, rot) { return '<text x="' + f(x) + '" y="' + f(y) + '" class="gd-dtxt"' + (anchor ? ' text-anchor="' + anchor + '"' : '') + (rot ? ' transform="rotate(' + rot + ' ' + f(x) + ' ' + f(y) + ')"' : '') + '>' + esc(t) + '</text>'; }
    /* horizontal: from (xa, ya) and (xb, yb) to a line at y; the figure on the far side of the line from the part */
    function hdimP(xa, ya, xb, yb, y, t) { t = window.CORE.mm(t);
        var dn = y > Math.max(ya, yb), e = dn ? 4 : -4, lo = Math.min(xa, xb), hi = Math.max(xa, xb), tw = t.length * 6.2 + 8;
        var s = pl(xa, ya + (dn ? 3 : -3), xa, y + e, 'gd-ext') + pl(xb, yb + (dn ? 3 : -3), xb, y + e, 'gd-ext') + pl(lo, y, hi, y, 'gd-dim') + slash(xa, y) + slash(xb, y);
        if (hi - lo >= tw) { return s + dtx((lo + hi) / 2, y + (dn ? 16 : -6), t, 'middle'); }
        return s + pl(hi, y, hi + 12, y, 'gd-dim') + dtx(hi + 15, y + 4, t, 'start');
    }
    /* vertical: from (xa, ya) and (xb, yb) to a line at x; the figure turned, on the far side */
    function vdimP(xa, ya, xb, yb, x, t) { t = window.CORE.mm(t);
        var rt = x > Math.max(xa, xb), e = rt ? 4 : -4, lo = Math.min(ya, yb), hi = Math.max(ya, yb), tw = t.length * 6.2 + 8;
        var s = pl(xa + (rt ? 3 : -3), ya, x + e, ya, 'gd-ext') + pl(xb + (rt ? 3 : -3), yb, x + e, yb, 'gd-ext') + pl(x, lo, x, hi, 'gd-dim') + slash(x, ya) + slash(x, yb);
        if (hi - lo >= tw) { var tx = x + (rt ? 13 : -6); return s + dtx(tx, (lo + hi) / 2, t, 'middle', -90); }
        return s + pl(x, lo, x, lo - 12, 'gd-dim') + dtx(x + (rt ? 4 : -4), lo - 15, t, rt ? 'start' : 'end');
    }
    /* an angle at c (pixels) from screen angle a0 to a1 (radians, y down), radius r */
    function arcP(c, r, a0, a1, t, at) {      /* at: [x, y, anchor] puts the figure there, not beside the middle of the arc */
        var p0 = [c[0] + r * Math.cos(a0), c[1] + r * Math.sin(a0)], p1 = [c[0] + r * Math.cos(a1), c[1] + r * Math.sin(a1)], am = (a0 + a1) / 2;
        var tp = [c[0] + (r + 10) * Math.cos(am), c[1] + (r + 10) * Math.sin(am) + 4], ca = Math.cos(am);
        return '<path d="M' + f(p0[0]) + ' ' + f(p0[1]) + 'A' + f(r) + ' ' + f(r) + ' 0 0 ' + (a1 > a0 ? 1 : 0) + ' ' + f(p1[0]) + ' ' + f(p1[1]) + '" class="gd-dim"></path>'
            + (at ? dtx(at[0], at[1], t, at[2]) : dtx(tp[0], tp[1], t, ca > 0.3 ? 'start' : ca < -0.3 ? 'end' : 'middle'));
    }
    /* an aligned dimension from pixel points a to b, moved off by `off` along the unit normal nv; its extension lines start ga and gb from the points */
    function adimP(a, b, nv, off, t, ga, gb) { t = window.CORE.mm(t);
        var A = [a[0] + nv[0] * off, a[1] + nv[1] * off], B = [b[0] + nv[0] * off, b[1] + nv[1] * off], ux = B[0] - A[0], uy = B[1] - A[1], L = Math.hypot(ux, uy) || 1;
        ux /= L; uy /= L;
        var k = [(ux + nv[0]) * 2.2, (uy + nv[1]) * 2.2], s = pl(a[0] + nv[0] * ga, a[1] + nv[1] * ga, a[0] + nv[0] * (off + 4), a[1] + nv[1] * (off + 4), 'gd-ext')
            + pl(b[0] + nv[0] * gb, b[1] + nv[1] * gb, b[0] + nv[0] * (off + 4), b[1] + nv[1] * (off + 4), 'gd-ext') + pl(A[0], A[1], B[0], B[1], 'gd-dim')
            + pl(A[0] - k[0], A[1] - k[1], A[0] + k[0], A[1] + k[1], 'gd-dim') + pl(B[0] - k[0], B[1] - k[1], B[0] + k[0], B[1] + k[1], 'gd-dim');
        var ang = Math.atan2(uy, ux) * 180 / Math.PI, tw = t.length * 6.2 + 8, m;
        if (ang > 90) { ang -= 180; } else if (ang < -90) { ang += 180; }
        if (L >= tw) { m = [(A[0] + B[0]) / 2 + nv[0] * 9, (A[1] + B[1]) / 2 + nv[1] * 9]; }
        else { s += pl(B[0], B[1], B[0] + ux * 12, B[1] + uy * 12, 'gd-dim'); m = [B[0] + ux * (tw / 2 + 14) + nv[0] * 9, B[1] + uy * (tw / 2 + 14) + nv[1] * 9]; }
        return s + '<text x="' + f(m[0]) + '" y="' + f(m[1]) + '" class="gd-dtxt" text-anchor="middle" dominant-baseline="central" transform="rotate(' + f(ang) + ' ' + f(m[0]) + ' ' + f(m[1]) + ')">' + esc(t) + '</text>';
    }
    /* a leader from a point on the drawing to its figure */
    function leadP(p, q, t, anchor) {
        return '<circle cx="' + f(p[0]) + '" cy="' + f(p[1]) + '" r="1.8" class="gd-leaddot"></circle>' + pl(p[0], p[1], q[0], q[1], 'gd-lead') + dtx(q[0] + (anchor === 'end' ? -3 : 3), q[1] + 4, t, anchor || 'start');
    }
    function circle(cx, cy, r, cls) { return '<circle cx="' + f(cx) + '" cy="' + f(cy) + '" r="' + f(r) + '" class="' + cls + '"></circle>'; }
    /* o: { W, g (geometry), I (inputs), zoom, Do (outside diameter of a ring) } */
    function mesh(o) {
        if (o.g.int) { return meshInt(o); }
        var g = o.g, I = o.I, W = Math.max(280, o.W), zoom = !!o.zoom;
        var ra1 = g.da1 / 2, ra2 = g.da2 / 2, rf1 = g.df1 / 2, rf2 = g.df2 / 2, rb1 = g.db1 / 2, rb2 = g.db2 / 2, aw = g.aw;
        var psi1 = g.st1 / g.d1, psi2 = g.st2 / g.d2, x0, x1, y0, y1, H, sc, s = '';
        if (zoom) { var span = Math.max(7 * I.mn / Math.cos(I.beta * Math.PI / 180), 2.6 * (g.h1 + g.h2)); var cxp = g.dw1 / 2; x0 = cxp - span * 0.5; x1 = cxp + span * 0.5; y0 = -span * 0.36; y1 = span * 0.36; }
        else { x0 = -ra1 * 1.04; x1 = aw + ra2 * 1.04; y0 = -Math.max(ra1, ra2) * 1.04; y1 = -y0; }
        H = Math.round(Math.min(W * (y1 - y0) / (x1 - x0), zoom ? 300 : 340)); sc = Math.min(W / (x1 - x0), H / (y1 - y0));
        var ox = (W - (x1 - x0) * sc) / 2 - x0 * sc, oy = H / 2, Hd = zoom ? 0 : 38;
        function X(x) { return ox + x * sc; } function Y(y) { return oy - y * sc; }
        function poly(pts, dx, cls) { return '<path d="' + pts.map(function (p, i) { return (i ? 'L' : 'M') + f(X(p[0] + dx)) + ' ' + f(Y(p[1])); }).join('') + 'Z" class="' + cls + '"></path>'; }
        var n = zoom ? 14 : 6, z1 = I.z1, z2 = I.z2;
        /* the teeth are numbered from the far side, so any gap of a fractional count lies away from the mesh */
        var h1 = Math.floor(z1 / 2), h2 = Math.floor(z2 / 2), w1 = zoom && z1 > 24 ? 7 : 0, w2 = zoom && z2 > 24 ? 7 : 0;   /* enlarged: only the teeth near the mesh */
        var P1 = w1 ? outline(z1, rb1, ra1, rf1, psi1, g.at, -h1 * 2 * Math.PI / z1, n, h1 - w1, h1 + w1) : outline(z1, rb1, ra1, rf1, psi1, g.at, -h1 * 2 * Math.PI / z1, n);
        var P2 = w2 ? outline(z2, rb2, ra2, rf2, psi2, g.at, Math.PI + Math.PI / z2 - h2 * 2 * Math.PI / z2, n, h2 - w2, h2 + w2) : outline(z2, rb2, ra2, rf2, psi2, g.at, Math.PI + Math.PI / z2 - h2 * 2 * Math.PI / z2, n);
        if (!zoom || true) { s += '<clipPath id="gdc' + (zoom ? 'z' : 'p') + '"><rect x="0" y="0" width="' + W + '" height="' + H + '"></rect></clipPath><g clip-path="url(#gdc' + (zoom ? 'z' : 'p') + ')">'; }
        s += poly(P2, aw, 'gd-gear') + poly(P1, 0, 'gd-pin');
        s += circle(X(0), Y(0), (g.dw1 / 2) * sc, 'gd-pitch') + circle(X(aw), Y(0), (g.dw2 / 2) * sc, 'gd-pitch');
        if (zoom) {
            s += circle(X(0), Y(0), rb1 * sc, 'gd-base') + circle(X(aw), Y(0), rb2 * sc, 'gd-base');
            /* the line of action, tangent to both base circles through the pitch point, and the path of contact between the tip circles */
            var t = g.awt, T1 = [rb1 * Math.cos(t), rb1 * Math.sin(t)], T2 = [aw - rb2 * Math.cos(t), -rb2 * Math.sin(t)], ux = T2[0] - T1[0], uy = T2[1] - T1[1], Ln = Math.hypot(ux, uy);
            ux /= Ln; uy /= Ln;
            var gA = Math.sqrt(ra2 * ra2 - rb2 * rb2), gE = Math.sqrt(ra1 * ra1 - rb1 * rb1), A = [T2[0] - ux * gA, T2[1] - uy * gA], E = [T1[0] + ux * gE, T1[1] + uy * gE];
            s += '<line x1="' + f(X(T1[0])) + '" y1="' + f(Y(T1[1])) + '" x2="' + f(X(T2[0])) + '" y2="' + f(Y(T2[1])) + '" class="gd-loa"></line>';
            s += '<line x1="' + f(X(A[0])) + '" y1="' + f(Y(A[1])) + '" x2="' + f(X(E[0])) + '" y2="' + f(Y(E[1])) + '" class="gd-path"></line>';
            [['A', A], ['E', E]].forEach(function (q) { s += '<circle cx="' + f(X(q[1][0])) + '" cy="' + f(Y(q[1][1])) + '" r="3.2" class="gd-pt"></circle><text x="' + f(X(q[1][0]) + 6) + '" y="' + f(Y(q[1][1]) - 6) + '" class="gd-txt">' + q[0] + '</text>'; });
            var C = [g.dw1 / 2, 0];
            s += '<circle cx="' + f(X(C[0])) + '" cy="' + f(Y(C[1])) + '" r="3.2" class="gd-ptc"></circle><text x="' + f(X(C[0]) + 6) + '" y="' + f(Y(C[1]) + 14) + '" class="gd-txt">C</text>';
        } else {
            s += '<line x1="' + f(X(0)) + '" y1="' + f(Y(0)) + '" x2="' + f(X(aw)) + '" y2="' + f(Y(0)) + '" class="gd-axis"></line>';
            [[0, 0], [aw, 0]].forEach(function (c) { s += '<line x1="' + f(X(c[0]) - 6) + '" y1="' + f(Y(0)) + '" x2="' + f(X(c[0]) + 6) + '" y2="' + f(Y(0)) + '" class="gd-cross"></line><line x1="' + f(X(c[0])) + '" y1="' + f(Y(0) - 6) + '" x2="' + f(X(c[0])) + '" y2="' + f(Y(0) + 6) + '" class="gd-cross"></line>'; });
        }
        s += '</g>';
        if (!zoom) { s += hdimP(X(0), Y(-ra1), X(aw), Y(-ra2), H + 14, 'aw ' + num3(aw)); }   /* the centre distance under the pair */
        if (o.labels) { s += '<text x="6" y="14" class="gd-txt">' + esc(o.labels[0]) + '</text><text x="' + (W - 6) + '" y="14" class="gd-txt" text-anchor="end">' + esc(o.labels[1]) + '</text>'; }
        var cap = zoom ? '<span><span class="sm-ln gd-l-loa"></span> Line of action</span><span><span class="sm-ln gd-l-path"></span> Path of contact, A to E</span><span><span class="sm-ln gd-l-pitch"></span> Operating pitch circles</span>'
            : '<span><span class="sm-sw gd-sw-pin"></span> Pinion</span><span><span class="sm-sw gd-sw-gear"></span> Gear</span><span><span class="sm-ln gd-l-pitch"></span> Operating pitch circles</span>';
        return '<svg viewBox="0 0 ' + W + ' ' + (H + Hd) + '" width="' + W + '" height="' + (H + Hd) + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + (zoom ? 'The mesh of the teeth, enlarged' : 'The pair of gears') + '">' + s + '</svg>'
            + '<figcaption class="small text-body-secondary d-flex flex-wrap justify-content-center column-gap-3">' + cap + '</figcaption>';
    }
    /* a pinion inside a ring gear: the ring's tooth spaces drawn as the teeth of a gear whose tip is the ring's root; the ring's
       centre lies on the left (the signed centre distance is negative) */
    function meshInt(o) {
        var g = o.g, I = o.I, W = Math.max(280, o.W), zoom = !!o.zoom, z1 = I.z1, z2 = Math.abs(I.z2), aw = g.aw;
        var ra1 = g.da1 / 2, rf1 = g.df1 / 2, rb1 = g.db1 / 2, ra2 = Math.abs(g.da2) / 2, rf2 = Math.abs(g.df2) / 2, rb2 = Math.abs(g.db2) / 2, Ro = Math.max((o.Do || 0) / 2, rf2 + g.h2);
        var x0, x1, y0, y1, H, sc, s = '';
        if (zoom) { var span = Math.max(7 * I.mn / Math.cos(I.beta * Math.PI / 180), 2.6 * (g.h1 + g.h2)), cxp = g.dw1 / 2; x0 = cxp - span * 0.5; x1 = cxp + span * 0.5; y0 = -span * 0.36; y1 = span * 0.36; }
        else { x0 = aw - Ro * 1.04; x1 = aw + Ro * 1.04; y0 = -Ro * 1.04; y1 = -y0; }
        H = Math.round(Math.min(W * (y1 - y0) / (x1 - x0), zoom ? 300 : 340)); sc = Math.min(W / (x1 - x0), H / (y1 - y0));
        var ox = (W - (x1 - x0) * sc) / 2 - x0 * sc, oy = H / 2;
        function X(x) { return ox + x * sc; } function Y(y) { return oy - y * sc; }
        function d(pts, dx) { return pts.map(function (p, i) { return (i ? 'L' : 'M') + f(X(p[0] + dx)) + ' ' + f(Y(p[1])); }).join('') + 'Z'; }
        var n = zoom ? 14 : 6;
        var P1 = outline(z1, rb1, ra1, rf1, g.st1 / g.d1, g.at, 0, n), S2 = outline(z2, rb2, rf2, ra2, (g.pt - g.st2) / Math.abs(g.d2), g.at, 0, n);
        var ring = 'M' + f(X(aw - Ro)) + ' ' + f(Y(0)) + 'A' + f(Ro * sc) + ' ' + f(Ro * sc) + ' 0 1 0 ' + f(X(aw + Ro)) + ' ' + f(Y(0)) + 'A' + f(Ro * sc) + ' ' + f(Ro * sc) + ' 0 1 0 ' + f(X(aw - Ro)) + ' ' + f(Y(0)) + 'Z';
        var id = 'gdi' + (zoom ? 'z' : 'p');
        s += '<clipPath id="' + id + '"><rect x="0" y="0" width="' + W + '" height="' + H + '"></rect></clipPath><g clip-path="url(#' + id + ')">';
        s += '<path d="' + ring + d(S2, aw) + '" fill-rule="evenodd" class="gd-gear"></path><path d="' + d(P1, 0) + '" class="gd-pin"></path>';
        s += circle(X(0), Y(0), (g.dw1 / 2) * sc, 'gd-pitch') + circle(X(aw), Y(0), Math.abs(g.dw2 / 2) * sc, 'gd-pitch');
        if (zoom) {
            s += circle(X(0), Y(0), rb1 * sc, 'gd-base') + circle(X(aw), Y(0), rb2 * sc, 'gd-base');
            /* the line of action touches both base circles on the same side; from the ring's tangent point T2 it passes the pinion's T1,
               then A (ring tip), the pitch point C and E (pinion tip) */
            var t = g.awt, T1 = [rb1 * Math.cos(t), rb1 * Math.sin(t)], T2 = [aw + rb2 * Math.cos(t), rb2 * Math.sin(t)], ux = T1[0] - T2[0], uy = T1[1] - T2[1], Ln = Math.hypot(ux, uy);
            ux /= Ln; uy /= Ln;
            var sA = Math.sqrt(Math.max(ra2 * ra2 - rb2 * rb2, 0)), sE = Math.sqrt(Math.max(ra1 * ra1 - rb1 * rb1, 0)), A = [T2[0] + ux * sA, T2[1] + uy * sA], E = [T1[0] + ux * sE, T1[1] + uy * sE], Z = [E[0] + ux * sE * 0.6, E[1] + uy * sE * 0.6];
            s += '<line x1="' + f(X(T2[0])) + '" y1="' + f(Y(T2[1])) + '" x2="' + f(X(Z[0])) + '" y2="' + f(Y(Z[1])) + '" class="gd-loa"></line>';
            s += '<line x1="' + f(X(A[0])) + '" y1="' + f(Y(A[1])) + '" x2="' + f(X(E[0])) + '" y2="' + f(Y(E[1])) + '" class="gd-path"></line>';
            [['A', A], ['E', E]].forEach(function (q) { s += '<circle cx="' + f(X(q[1][0])) + '" cy="' + f(Y(q[1][1])) + '" r="3.2" class="gd-pt"></circle><text x="' + f(X(q[1][0]) + 6) + '" y="' + f(Y(q[1][1]) - 6) + '" class="gd-txt">' + q[0] + '</text>'; });
            var C = [g.dw1 / 2, 0];
            s += '<circle cx="' + f(X(C[0])) + '" cy="' + f(Y(C[1])) + '" r="3.2" class="gd-ptc"></circle><text x="' + f(X(C[0]) + 6) + '" y="' + f(Y(C[1]) + 14) + '" class="gd-txt">C</text>';
        } else {
            s += '<line x1="' + f(X(aw)) + '" y1="' + f(Y(0)) + '" x2="' + f(X(0)) + '" y2="' + f(Y(0)) + '" class="gd-axis"></line>';
            [aw, 0].forEach(function (c) { s += '<line x1="' + f(X(c) - 6) + '" y1="' + f(Y(0)) + '" x2="' + f(X(c) + 6) + '" y2="' + f(Y(0)) + '" class="gd-cross"></line><line x1="' + f(X(c)) + '" y1="' + f(Y(0) - 6) + '" x2="' + f(X(c)) + '" y2="' + f(Y(0) + 6) + '" class="gd-cross"></line>'; });
        }
        s += '</g>';
        if (!zoom) {                                                    /* the centre distance over the pinion, in the open space inside the ring */
            var yd = Y(ra1) - 16, room = Y(0) - sc * Math.sqrt(Math.max(0, ra2 * ra2 - aw * aw));
            if (yd - 16 > room) { s += hdimP(X(aw), Y(0) - 8, X(0), Y(ra1), yd, 'aw ' + num3(Math.abs(aw))); }
        }
        var cap = zoom ? '<span><span class="sm-ln gd-l-loa"></span> Line of action</span><span><span class="sm-ln gd-l-path"></span> Path of contact, A to E</span><span><span class="sm-ln gd-l-pitch"></span> Operating pitch circles</span>'
            : '<span><span class="sm-sw gd-sw-pin"></span> Pinion</span><span><span class="sm-sw gd-sw-gear"></span> Ring gear</span><span><span class="sm-ln gd-l-pitch"></span> Operating pitch circles</span>';
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + (zoom ? 'The mesh of the teeth, enlarged' : 'The pinion inside the ring gear') + '">' + s + '</svg>'
            + '<figcaption class="small text-body-secondary d-flex flex-wrap justify-content-center column-gap-3">' + cap + '</figcaption>';
    }
    /* a bevel pair in the axial section: the pinion axis to the right of the apex O, the gear axis at the shaft angle; o: { W, bv (geometry
       from GEAR.bevel), sig (shaft angle, degrees) } */
    function bevel(o) {
        var bv = o.bv, W = Math.max(280, o.W), sig = o.sig * Math.PI / 180, d1 = bv.d1, e = [Math.cos(d1), Math.sin(d1)], n = [-Math.sin(d1), Math.cos(d1)];
        var u1 = [1, 0], u2 = [Math.cos(sig), Math.sin(sig)], b = bv.Re - bv.Ri;
        function P(R, h) { return [R * e[0] + h * n[0], R * e[1] + h * n[1]]; }
        function cr(a, c) { return a[0] * c[1] - a[1] * c[0]; }
        /* a point on the line from p in direction dv where its distance from the axis u falls to rs, held to a length cap */
        function toAxis(p, dv, u, rs, cap) {
            var d0 = Math.abs(cr(u, p)), s = cr(u, p) >= 0 ? 1 : -1, k = s * cr(u, dv), t = Math.abs(k) < 1e-9 ? cap : (rs - d0) / k;
            if (!(t > 0) || t > cap) { t = cap; }
            return [p[0] + t * dv[0], p[1] + t * dv[1]];
        }
        function refl(p, u) { var k = 2 * (p[0] * u[0] + p[1] * u[1]); return [k * u[0] - p[0], k * u[1] - p[1]]; }
        var ha1 = function (R) { return bv.ham1 + (R - bv.Rm) * Math.tan(bv.ta1); }, hf1 = function (R) { return bv.hfm1 + (R - bv.Rm) * Math.tan(bv.tf1); };
        var ha2 = function (R) { return bv.ham2 + (R - bv.Rm) * Math.tan(bv.ta2); }, hf2 = function (R) { return bv.hfm2 + (R - bv.Rm) * Math.tan(bv.tf2); };
        /* a blank: the tip cone, a short back cone band, the back face square to the axis down to the bore, the bore, and the front face */
        function blank(ti, te, dv, u, rs, hdep) {
            var be = [te[0] + dv[0] * hdep, te[1] + dv[1] * hdep], side = cr(u, te) >= 0 ? 1 : -1, up = [-u[1] * side, u[0] * side];
            function at(ax, r) { return [ax * u[0] + r * up[0], ax * u[1] + r * up[1]]; }
            var aBack = be[0] * u[0] + be[1] * u[1], aFront = ti[0] * u[0] + ti[1] * u[1];
            return [ti, te, be, at(aBack, rs), at(aFront, rs)];
        }
        var t1i = P(bv.Ri, ha1(bv.Ri)), t1e = P(bv.Re, ha1(bv.Re)), rs1 = 0.4 * Math.max(bv.dfi1 / 2, 1), h1 = ha1(bv.Re) + hf1(bv.Re);
        var t2i = P(bv.Ri, -ha2(bv.Ri)), t2e = P(bv.Re, -ha2(bv.Re)), rs2 = 0.3 * Math.max(bv.dfi2 / 2, 1), h2 = ha2(bv.Re) + hf2(bv.Re);
        var pin = blank(t1i, t1e, [-n[0], -n[1]], u1, rs1, 1.6 * h1), gear = blank(t2i, t2e, n, u2, rs2, 1.6 * h2);
        var shapes = [[pin, 'gd-pin'], [pin.map(function (p) { return [p[0], -p[1]]; }), 'gd-pin'], [gear, 'gd-gear'], [gear.map(function (p) { return refl(p, u2); }), 'gd-gear']];
        var lines = [[P(bv.Ri, -hf1(bv.Ri)), P(bv.Re, -hf1(bv.Re)), 'gd-base'], [P(bv.Ri, hf2(bv.Ri)), P(bv.Re, hf2(bv.Re)), 'gd-base']];
        var all = []; shapes.forEach(function (q) { all = all.concat(q[0]); }); all.push([0, 0]);
        var xs = all.map(function (p) { return p[0]; }), ys = all.map(function (p) { return p[1]; });
        var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys), pad = 0.06 * Math.max(x1 - x0, y1 - y0);
        x0 -= pad * 3; x1 += pad; y0 -= pad; y1 += pad;
        var H = Math.round(Math.min(W * (y1 - y0) / (x1 - x0), 380)), sc = Math.min(W / (x1 - x0), H / (y1 - y0));
        var ox = (W - (x1 - x0) * sc) / 2 - x0 * sc, oy = (H + (y1 - y0) * sc) / 2 + y0 * sc;
        function X(x) { return ox + x * sc; } function Y(y) { return oy - y * sc; }
        function path(pts, cls) { return '<path d="' + pts.map(function (p, i) { return (i ? 'L' : 'M') + f(X(p[0])) + ' ' + f(Y(p[1])); }).join('') + 'Z" class="' + cls + '"></path>'; }
        function line(a, c, cls) { return '<line x1="' + f(X(a[0])) + '" y1="' + f(Y(a[1])) + '" x2="' + f(X(c[0])) + '" y2="' + f(Y(c[1])) + '" class="' + cls + '"></line>'; }
        var s = '';
        shapes.forEach(function (q) { s += path(q[0], q[1]); });
        lines.forEach(function (q) { s += line(q[0], q[1], q[2]); s += line([q[0][0], -q[0][1]], [q[1][0], -q[1][1]], q[2]); });
        /* axes, pitch cones from the apex, and the apex */
        var L = Math.max(x1 - x0, y1 - y0);
        s += line([0, 0], [u1[0] * L, u1[1] * L], 'gd-axis') + line([0, 0], [u2[0] * L, u2[1] * L], 'gd-axis');
        s += line([0, 0], P(bv.Re, 0), 'gd-pitch') + line([0, 0], [bv.Re * e[0], -bv.Re * e[1]], 'gd-pitch') + line([0, 0], refl(P(bv.Re, 0), u2), 'gd-pitch');
        s += '<circle cx="' + f(X(0)) + '" cy="' + f(Y(0)) + '" r="3" class="gd-ptc"></circle><text x="' + f(X(0) - 8) + '" y="' + f(Y(0) + 16) + '" class="gd-txt" text-anchor="end">O</text>';
        /* names below the lower half of the pinion and above the gear, kept inside the picture */
        function lab(pts, below, t) {
            var cx = pts.reduce(function (a, p) { return a + X(p[0]); }, 0) / pts.length, ys = pts.map(function (p) { return Y(p[1]); });
            var y = below ? Math.max.apply(null, ys) + 15 : Math.min.apply(null, ys) - 6;
            var hw = t.length * 3.6 + 4; y = Math.max(13, Math.min(H - 4, y)); cx = Math.max(hw, Math.min(W - hw, cx));
            return '<text x="' + f(cx) + '" y="' + f(y) + '" class="gd-txt" text-anchor="middle">' + t + '</text>';
        }
        var dg2 = sig - d1, de1 = 2 * bv.Re * Math.sin(d1), de2 = 2 * bv.Re * Math.sin(dg2);
        s += lab(shapes[1][0], true, window.CORE.mm('Pinion, de1 Ø' + num3(de1))) + lab(gear, false, window.CORE.mm('Gear, de2 Ø' + num3(de2)));
        function ang(v) { return Math.atan2(-v[1], v[0]); }
        /* the pinion's angle arc is small enough for its figure to end before the pinion's teeth */
        var tD1 = 'δ1 ' + num3(Math.round(d1 * 18000 / Math.PI) / 100) + '°';
        var Op = [X(0), Y(0)], ra0 = Math.max(22, Math.min(0.55 * bv.Ri * sc, 64)), ra = Math.max(22, Math.min(ra0, (bv.Ri * sc * Math.cos(d1) - 14 - 6.8 * tD1.length) / Math.cos(d1 / 2) - 10));
        s += arcP(Op, ra, ang(e), 0, tD1);
        var re = refl(e, u2), a2 = [ang(u2), ang(re)].sort(function (p, q) { return p - q; });
        /* the gear's figure goes out along the middle of its arc to the first place where it crosses neither the gear's
           outline nor a centre or pitch line: wholly inside the gear body or wholly clear of it */
        var tD2 = 'δ2 ' + num3(Math.round(dg2 * 18000 / Math.PI) / 100) + '°', am2 = (a2[0] + a2[1]) / 2, ca2 = Math.cos(am2), anc2 = ca2 > 0.3 ? 'start' : ca2 < -0.3 ? 'end' : 'middle';
        var gL = gear.map(function (p) { var q = refl(p, u2); return [X(q[0]), Y(q[1])]; }), pE = refl(P(bv.Re, 0), u2);
        var fences = gL.map(function (p, k) { return [p, gL[(k + 1) % gL.length]]; }).concat([[Op, [X(pE[0]), Y(pE[1])]], [Op, [X(u2[0] * L), Y(u2[1] * L)]]]);
        function hitsRect(a, c, r) {                         /* does the segment a–c pass through the rectangle r */
            var t0 = 0, t1 = 1, dx = c[0] - a[0], dy = c[1] - a[1], pq = [[-dx, a[0] - r.l], [dx, r.r - a[0]], [-dy, a[1] - r.t], [dy, r.b - a[1]]];
            for (var k = 0; k < 4; k++) {
                if (pq[k][0] === 0) { if (pq[k][1] < 0) { return false; } } else {
                    var tt = pq[k][1] / pq[k][0];
                    if (pq[k][0] < 0) { t0 = Math.max(t0, tt); } else { t1 = Math.min(t1, tt); }
                }
            }
            return t0 <= t1;
        }
        var w2 = 6.8 * tD2.length, at2 = null;
        for (var rr = ra0 * 0.8 + 10; rr <= ra0 * 0.8 + 110 && !at2; rr += 3) {
            var tx2 = Op[0] + rr * Math.cos(am2), ty2 = Op[1] + rr * Math.sin(am2) + 4, xl2 = anc2 === 'end' ? tx2 - w2 : anc2 === 'middle' ? tx2 - w2 / 2 : tx2;
            var box = { l: xl2 - 3, r: xl2 + w2 + 3, t: ty2 - 13, b: ty2 + 4 };
            if (box.l >= 2 && box.r <= W - 2 && box.t >= 2 && box.b <= H - 2 && !fences.some(function (q) { return hitsRect(q[0], q[1], box); })) { at2 = [tx2, ty2, anc2]; }
        }
        s += arcP(Op, ra0 * 0.8, a2[0], a2[1], tD2, at2);
        /* along the gear's other pitch line, on the side away from its body: the face width nearer, the outer cone distance beyond */
        var pE = refl(P(bv.Re, 0), u2), pI = refl(P(bv.Ri, 0), u2), nd = refl([-n[0], -n[1]], u2), nv = [nd[0], -nd[1]], hE = ha2(bv.Re) * sc, hI = ha2(bv.Ri) * sc;
        var PE = [X(pE[0]), Y(pE[1])], PI = [X(pI[0]), Y(pI[1])], o1 = Math.max(hE, hI) + 12;
        s += adimP(PE, PI, nv, o1, 'b ' + num3(b), hE + 3, hI + 3) + adimP(Op, PE, nv, o1 + 20, 'Re ' + num3(bv.Re), 5, hE + 3);
        var cap2 = '<span><span class="sm-sw gd-sw-pin"></span> Pinion</span><span><span class="sm-sw gd-sw-gear"></span> Gear</span><span><span class="sm-ln gd-l-pitch"></span> Pitch cones from the apex O</span>';
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="The bevel pair in section through its axes">' + s + '</svg>'
            + '<figcaption class="small text-body-secondary d-flex flex-wrap justify-content-center column-gap-3">' + cap2 + '</figcaption>';
    }
    /* a pinion over a rack: the pinion at the origin, the rack datum line h below it; o: { W, g (geometry of the pair, the rack as a
       gear of very many teeth), I (inputs), h (pinion axis to the rack datum), zoom } */
    function rack(o) {
        var g = o.g, I = o.I, W = Math.max(280, o.W), zoom = !!o.zoom, z1 = I.z1, h = o.h, pt = g.pt, at = g.at;
        var ra1 = g.da1 / 2, rf1 = g.df1 / 2, rb1 = g.db1 / 2, rw = g.dw1 / 2, ha2 = (g.da2 - g.d2) / 2, hf2 = (g.d2 - g.df2) / 2, s2 = g.st2;
        var yT = -h + ha2, yR = -h - hf2, x0, x1, y0, y1, H, sc, s = '';
        if (zoom) { var span = Math.max(7 * g.mt, 2.6 * (g.h1 + g.h2)); x0 = -span * 0.5; x1 = span * 0.5; y0 = -rw - span * 0.36; y1 = -rw + span * 0.36; }
        else { var half = Math.max(ra1 * 1.5, 2.2 * pt); x0 = -half; x1 = half; y0 = yR - 1.6 * (ha2 + hf2); y1 = ra1 * 1.05; }
        var Wr = zoom ? 0 : 62, Wd = W - Wr;                           /* room on the right for the height of the pinion axis */
        H = Math.round(Math.min(Wd * (y1 - y0) / (x1 - x0), zoom ? 300 : 340)); sc = Math.min(Wd / (x1 - x0), H / (y1 - y0));
        var ox = (Wd - (x1 - x0) * sc) / 2 - x0 * sc, oy = (H + (y1 - y0) * sc) / 2 + y0 * sc;
        function X(x) { return ox + x * sc; } function Y(y) { return oy - y * sc; }
        function d(pts) { return pts.map(function (p, i) { return (i ? 'L' : 'M') + f(X(p[0])) + ' ' + f(Y(p[1])); }).join('') + 'Z'; }
        var n = zoom ? 14 : 6, hz = Math.floor(z1 / 2);
        /* the pinion with a tooth pointing down at the rack */
        var P1 = outline(z1, rb1, ra1, rf1, g.st1 / g.d1, at, -Math.PI / 2 - hz * 2 * Math.PI / z1, n);
        /* rack teeth centred between the pitch points, half a tooth thickness s2 at the datum, flanks at αt */
        var t = Math.tan(at), kmin = Math.floor((x0 - pt) / pt), kmax = Math.ceil((x1 + pt) / pt), R = [[x0 - 2 * pt, yR - 1.6 * (ha2 + hf2)]];
        for (var k = kmin; k <= kmax; k++) {
            var c = (k + 0.5) * pt, wR = s2 / 2 + hf2 * t, wT = s2 / 2 - ha2 * t;
            R.push([c - wR, yR], [c - wT, yT], [c + wT, yT], [c + wR, yR]);
        }
        R.push([x1 + 2 * pt, yR - 1.6 * (ha2 + hf2)]);
        var id = 'gdr' + (zoom ? 'z' : 'p');
        s += '<clipPath id="' + id + '"><rect x="0" y="0" width="' + Wd + '" height="' + H + '"></rect></clipPath><g clip-path="url(#' + id + ')">';
        s += '<path d="' + d(R) + '" class="gd-gear"></path><path d="' + d(P1) + '" class="gd-pin"></path>';
        s += circle(X(0), Y(0), rw * sc, 'gd-pitch') + '<line x1="0" y1="' + f(Y(-rw)) + '" x2="' + Wd + '" y2="' + f(Y(-rw)) + '" class="gd-pitch"></line>';
        if (zoom) {
            s += circle(X(0), Y(0), rb1 * sc, 'gd-base');
            /* the line of action through the pitch point C at αt to the rack, touching the pinion base circle at T1 */
            var aw = g.awt, u = [Math.cos(aw), Math.sin(aw)], C = [0, -rw], T1 = [C[0] + u[0] * rw * Math.sin(aw), C[1] + u[1] * rw * Math.sin(aw)];
            var sA = (yT - C[1]) / Math.sin(aw), A = [C[0] + u[0] * sA, C[1] + u[1] * sA], gE = Math.sqrt(Math.max(ra1 * ra1 - rb1 * rb1, 0)), E = [T1[0] - u[0] * gE, T1[1] - u[1] * gE];
            var Z = [E[0] - u[0] * gE * 0.5, E[1] - u[1] * gE * 0.5];
            s += '<line x1="' + f(X(T1[0])) + '" y1="' + f(Y(T1[1])) + '" x2="' + f(X(Z[0])) + '" y2="' + f(Y(Z[1])) + '" class="gd-loa"></line>';
            s += '<line x1="' + f(X(A[0])) + '" y1="' + f(Y(A[1])) + '" x2="' + f(X(E[0])) + '" y2="' + f(Y(E[1])) + '" class="gd-path"></line>';
            [['A', A], ['E', E]].forEach(function (q) { s += '<circle cx="' + f(X(q[1][0])) + '" cy="' + f(Y(q[1][1])) + '" r="3.2" class="gd-pt"></circle><text x="' + f(X(q[1][0]) + 6) + '" y="' + f(Y(q[1][1]) - 6) + '" class="gd-txt">' + q[0] + '</text>'; });
            s += '<circle cx="' + f(X(C[0])) + '" cy="' + f(Y(C[1])) + '" r="3.2" class="gd-ptc"></circle><text x="' + f(X(C[0]) + 6) + '" y="' + f(Y(C[1]) + 14) + '" class="gd-txt">C</text>';
        } else {
            s += '<line x1="' + f(X(0) - 6) + '" y1="' + f(Y(0)) + '" x2="' + f(X(0) + 6) + '" y2="' + f(Y(0)) + '" class="gd-cross"></line><line x1="' + f(X(0)) + '" y1="' + f(Y(0) - 6) + '" x2="' + f(X(0)) + '" y2="' + f(Y(0) + 6) + '" class="gd-cross"></line>';
            s += '<line x1="' + f(X(0)) + '" y1="' + f(Y(0)) + '" x2="' + f(X(0)) + '" y2="' + f(Y(-h)) + '" class="gd-axis"></line>';
        }
        s += '</g>';
        if (!zoom) { s += pl(Wd, Y(-h), Wd + 14, Y(-h), 'gd-axis') + vdimP(X(ra1), Y(0), Wd + 14, Y(-h), Wd + 22, 'H ' + num3(h)); }   /* the datum line run out from the rack's end */
        var cap = zoom ? '<span><span class="sm-ln gd-l-loa"></span> Line of action</span><span><span class="sm-ln gd-l-path"></span> Path of contact, A to E</span><span><span class="sm-ln gd-l-pitch"></span> Pitch circle and line</span>'
            : '<span><span class="sm-sw gd-sw-pin"></span> Pinion</span><span><span class="sm-sw gd-sw-gear"></span> Rack</span><span><span class="sm-ln gd-l-pitch"></span> Pitch circle and line</span>';
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + (zoom ? 'The mesh of the teeth, enlarged' : 'The pinion and the rack') + '">' + s + '</svg>'
            + '<figcaption class="small text-body-secondary d-flex flex-wrap justify-content-center column-gap-3">' + cap + '</figcaption>';
    }
    /* a planetary set: the sun at the centre, np planets on the carrier circle, the ring around; o: { W, gA (sun and planet), gB (planet
       and ring, internal), zs, zp, zr, np, Do (ring outside diameter) } */
    function planet(o) {
        var gA = o.gA, gB = o.gB, W = Math.max(280, o.W), zs = o.zs, zp = o.zp, zr = o.zr, np = o.np, aw = gA.aw;
        var Ro = Math.max((o.Do || 0) / 2, Math.abs(gB.df2) / 2 + gB.h2), H = Math.round(Math.min(W, 420)), sc = Math.min(W, H) / (2.08 * Ro), cx = W / 2, cy = H / 2, s = '', n = 5;
        function X(x) { return cx + x * sc; } function Y(y) { return cy - y * sc; }
        function d(pts, dx, dy) { return pts.map(function (p, i) { return (i ? 'L' : 'M') + f(X(p[0] + dx)) + ' ' + f(Y(p[1] + dy)); }).join('') + 'Z'; }
        var T = 2 * Math.PI, ps = T / zs, pp = T / zp;
        /* the sun with a tooth on the line to the first planet; each planet turned to fit the sun where it sits */
        var sun = outline(zs, gA.db1 / 2, gA.da1 / 2, gA.df1 / 2, gA.st1 / gA.d1, gA.at, 0, n);
        var rot0 = Math.PI + Math.PI / zp, k0 = Math.round(-rot0 / pp), eps = rot0 + k0 * pp;   /* the planet tooth nearest the ring side of planet one */
        var ringRot = eps * zp / zr;
        var ring = outline(zr, Math.abs(gB.db2) / 2, Math.abs(gB.df2) / 2, Math.abs(gB.da2) / 2, (gB.pt - gB.st2) / Math.abs(gB.d2), gB.at, ringRot, n);
        var R = 'M' + f(X(-Ro)) + ' ' + f(Y(0)) + 'A' + f(Ro * sc) + ' ' + f(Ro * sc) + ' 0 1 0 ' + f(X(Ro)) + ' ' + f(Y(0)) + 'A' + f(Ro * sc) + ' ' + f(Ro * sc) + ' 0 1 0 ' + f(X(-Ro)) + ' ' + f(Y(0)) + 'Z';
        s += '<path d="' + R + d(ring, 0, 0) + '" fill-rule="evenodd" class="gd-gear"></path>';
        s += circle(X(0), Y(0), aw * sc, 'gd-carrier');
        for (var k = 0; k < np; k++) {
            var th = k * T / np, dl = th - Math.round(th / ps) * ps, rot = th + Math.PI + Math.PI / zp - dl * zs / zp;
            var P = outline(zp, gA.db2 / 2, gA.da2 / 2, gA.df2 / 2, gA.st2 / gA.d2, gA.at, rot, n), px = aw * Math.cos(th), py = aw * Math.sin(th);
            s += '<path d="' + d(P, px, py) + '" class="gd-pin"></path>' + '<line x1="' + f(X(px) - 5) + '" y1="' + f(Y(py)) + '" x2="' + f(X(px) + 5) + '" y2="' + f(Y(py)) + '" class="gd-cross"></line><line x1="' + f(X(px)) + '" y1="' + f(Y(py) - 5) + '" x2="' + f(X(px)) + '" y2="' + f(Y(py) + 5) + '" class="gd-cross"></line>';
        }
        s += '<path d="' + d(sun, 0, 0) + '" class="gd-sun"></path>';
        s += '<line x1="' + f(X(0) - 6) + '" y1="' + f(Y(0)) + '" x2="' + f(X(0) + 6) + '" y2="' + f(Y(0)) + '" class="gd-cross"></line><line x1="' + f(X(0)) + '" y1="' + f(Y(0) - 6) + '" x2="' + f(X(0)) + '" y2="' + f(Y(0) + 6) + '" class="gd-cross"></line>';
        var cap = '<span><span class="sm-sw gd-sw-sun"></span> Sun</span><span><span class="sm-sw gd-sw-pin"></span> Planets</span><span><span class="sm-sw gd-sw-gear"></span> Ring</span><span><span class="sm-ln gd-l-axis"></span> Carrier circle, radius a ' + num3(aw) + '</span>';
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="The planetary set">' + s + '</svg>'
            + '<figcaption class="small text-body-secondary d-flex flex-wrap justify-content-center column-gap-3">' + cap + '</figcaption>';
    }
    /* a bevel or hypoid pair from hypoid-engine.js; o: { W, h (its results), sig (shaft angle, degrees), view ('section' through the
       axes, each member in its own axial plane placed by its distances from the crossing point O; or 'top', along the wheel axis) } */
    function hypoid(o) {
        var h = o.h, W = Math.max(280, o.W), S = o.sig * Math.PI / 180, s = '', top = o.view === 'top';
        function bbox(pts, extra) {
            var xs = pts.map(function (p) { return p[0]; }), ys = pts.map(function (p) { return p[1]; });
            var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys), pad = (extra || 0.06) * Math.max(x1 - x0, y1 - y0);
            return [x0 - pad, x1 + pad, y0 - pad, y1 + pad];
        }
        var bb, H, sc, ox, oy;
        function fit(b, Hmax) { bb = b; H = Math.round(Math.min(W * (b[3] - b[2]) / (b[1] - b[0]), Hmax)); sc = Math.min(W / (b[1] - b[0]), H / (b[3] - b[2])); ox = (W - (b[1] - b[0]) * sc) / 2 - b[0] * sc; oy = (H + (b[3] - b[2]) * sc) / 2 + b[2] * sc; }
        function X(x) { return ox + x * sc; } function Y(y) { return oy - y * sc; }
        function path(pts, cls) { return '<path d="' + pts.map(function (p, i) { return (i ? 'L' : 'M') + f(X(p[0])) + ' ' + f(Y(p[1])); }).join('') + 'Z" class="' + cls + '"></path>'; }
        function line(a, c, cls) { return '<line x1="' + f(X(a[0])) + '" y1="' + f(Y(a[1])) + '" x2="' + f(X(c[0])) + '" y2="' + f(Y(c[1])) + '" class="' + cls + '"></line>'; }
        function txt(p, t, dx, dy, anchor) { return '<text x="' + f(X(p[0]) + (dx || 0)) + '" y="' + f(Y(p[1]) + (dy || 0)) + '" class="gd-txt"' + (anchor ? ' text-anchor="' + anchor + '"' : '') + '>' + t + '</text>'; }
        /* one member in its axial plane: local (t along the axis from O, r from the axis) */
        function member(k) {
            var d = h['d' + k], tzm = h['tzm' + k], be = h['be' + k], bi = h['bi' + k], c = Math.cos(d), sn = Math.sin(d), he = h['hae' + k] + h['hfe' + k];
            var tO = [h['txo' + k], h['dae' + k] / 2], tI = [h['txi' + k], h['dai' + k] / 2];
            var rO = [tzm + be * c + h['hfe' + k] * sn, h['dfe' + k] / 2], rI = [tzm - bi * c + h['hfi' + k] * sn, h['dfi' + k] / 2];
            var hd = 1.6 * he, bk = [tO[0] + sn * hd, tO[1] - c * hd], rs = (k === 1 ? 0.4 : 0.3) * Math.max(h['dfi' + k] / 2, 1);
            var ap = [-h['tz' + k], 0], pO = [tzm + be * c, h['de' + k] / 2];
            return { blank: [tI, tO, bk, [bk[0], rs], [tI[0], rs]], root: [rI, rO], pitch: [ap, pO], rs: rs, tO: tO, tI: tI };
        }
        var cap;
        if (!top) {
            var u1 = [1, 0], n1 = [0, 1], u2 = [Math.cos(S), Math.sin(S)], n2 = [Math.sin(S), -Math.cos(S)];
            var m1 = member(1), m2 = member(2);
            function G(u, n, p, sg) { return [p[0] * u[0] + sg * p[1] * n[0], p[0] * u[1] + sg * p[1] * n[1]]; }
            function place(m, u, n, sg) { return { blank: m.blank.map(function (p) { return G(u, n, p, sg); }), root: m.root.map(function (p) { return G(u, n, p, sg); }), pitch: m.pitch.map(function (p) { return G(u, n, p, sg); }) }; }
            var P = [place(m1, u1, n1, 1), place(m1, u1, n1, -1)], Q = [place(m2, u2, n2, 1), place(m2, u2, n2, -1)], all = [[0, 0]];
            P.concat(Q).forEach(function (q) { all = all.concat(q.blank).concat([q.pitch[0]]); });
            fit(bbox(all), 380);
            var L = 2 * Math.max(bb[1] - bb[0], bb[3] - bb[2]);
            P.forEach(function (q) { s += path(q.blank, 'gd-pin'); }); Q.forEach(function (q) { s += path(q.blank, 'gd-gear'); });
            P.concat(Q).forEach(function (q) { s += line(q.root[0], q.root[1], 'gd-base') + line(q.pitch[0], q.pitch[1], 'gd-pitch'); });
            s += line([-L * u1[0], -L * u1[1]], [L * u1[0], L * u1[1]], 'gd-axis') + line([-L * u2[0], -L * u2[1]], [L * u2[0], L * u2[1]], 'gd-axis');
            [P[0].pitch[0], Q[0].pitch[0]].forEach(function (p) { s += '<circle cx="' + f(X(p[0])) + '" cy="' + f(Y(p[1])) + '" r="2.4" class="gd-pt"></circle>'; });
            s += '<circle cx="' + f(X(0)) + '" cy="' + f(Y(0)) + '" r="3" class="gd-ptc"></circle>' + txt([0, 0], 'O', -8, 16, 'end');
            /* each member named with its outer pitch diameter: the pinion under its lower half, the wheel over its upper half */
            function nameAt(pts, below, t) {
                var xs = pts.map(function (p) { return X(p[0]); }), ys = pts.map(function (p) { return Y(p[1]); }), hw = t.length * 3.6 + 4;
                var cx = Math.max(hw, Math.min(W - hw, (Math.min.apply(null, xs) + Math.max.apply(null, xs)) / 2)), y = below ? Math.max.apply(null, ys) + 15 : Math.min.apply(null, ys) - 6;
                return '<text x="' + f(cx) + '" y="' + f(Math.max(13, Math.min(H - 4, y))) + '" class="gd-txt" text-anchor="middle">' + esc(t) + '</text>';
            }
            var lowP = P[0].blank[0][1] < P[1].blank[0][1] ? P[0] : P[1], upQ = Q[0].blank[0][1] > Q[1].blank[0][1] ? Q[0] : Q[1];
            s += nameAt(lowP.blank, true, window.CORE.mm('Pinion, de1 Ø' + num3(h.de1))) + nameAt(upQ.blank, false, window.CORE.mm('Wheel, de2 Ø' + num3(h.de2)));
            cap = '<span><span class="sm-sw gd-sw-pin"></span> Pinion</span><span><span class="sm-sw gd-sw-gear"></span> Wheel</span><span><span class="sm-ln gd-l-pitch"></span> Pitch cones and their apexes</span>';
        } else {
            /* along the wheel axis: the wheel face, and the pinion with its axis the offset away from the wheel centre */
            var Ro = h.dae2 / 2, a = h.a || 0, yp = -a, m = member(1), xe = Math.max(m.tO[0] + 1.2 * (h.hae1 + h.hfe1), Ro * 0.2);
            var pin = [[m.tI[0], yp - m.tI[1]], [m.tO[0], yp - m.tO[1]], [m.blank[2][0], yp - Math.max(m.blank[2][1], m.rs)], [m.blank[2][0], yp + Math.max(m.blank[2][1], m.rs)], [m.tO[0], yp + m.tO[1]], [m.tI[0], yp + m.tI[1]]];
            var shaft = [[m.blank[2][0], yp - m.rs], [xe + 0.25 * Ro, yp - m.rs], [xe + 0.25 * Ro, yp + m.rs], [m.blank[2][0], yp + m.rs]];
            var all2 = [[-Ro * 1.22, -Ro], [Ro, Ro * 1.12]].concat(pin).concat(shaft);
            fit(bbox(all2, 0.04), 360);
            s += '<circle cx="' + f(X(0)) + '" cy="' + f(Y(0)) + '" r="' + f(Ro * sc) + '" class="gd-gear"></circle>';
            s += '<circle cx="' + f(X(0)) + '" cy="' + f(Y(0)) + '" r="' + f(h.dai2 / 2 * sc) + '" class="gd-base"></circle><circle cx="' + f(X(0)) + '" cy="' + f(Y(0)) + '" r="' + f(h.de2 / 2 * sc) + '" class="gd-pitch"></circle>';
            s += path(shaft, 'gd-pin') + path(pin, 'gd-pin');
            s += line([bb[0], 0], [bb[1], 0], 'gd-axis') + line([bb[0], yp], [bb[1], yp], 'gd-axis') + line([0, bb[2]], [0, bb[3]], 'gd-axis');
            if (Math.abs(a) > 1e-9) { s += vdimP(X(-Ro), Y(0), X(-Ro), Y(yp), X(-Ro) - 18, 'a ' + num3(Math.abs(a))); }   /* the offset, out to the left */
            var q45 = [-Math.SQRT1_2 * h.de2 / 2, Math.SQRT1_2 * h.de2 / 2];
            s += leadP([X(q45[0]), Y(q45[1])], [X(-Ro * 0.98), Y(Ro * 1.07)], window.CORE.mm('de2 Ø' + num3(h.de2)), 'start');
            s += '<line x1="' + f(X(0) - 6) + '" y1="' + f(Y(0)) + '" x2="' + f(X(0) + 6) + '" y2="' + f(Y(0)) + '" class="gd-cross"></line><line x1="' + f(X(0)) + '" y1="' + f(Y(0) - 6) + '" x2="' + f(X(0)) + '" y2="' + f(Y(0) + 6) + '" class="gd-cross"></line>';
            cap = '<span><span class="sm-sw gd-sw-pin"></span> Pinion</span><span><span class="sm-sw gd-sw-gear"></span> Wheel face</span><span><span class="sm-ln gd-l-pitch"></span> Outer pitch circle</span>';
        }
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + (top ? 'The pair seen along the wheel axis' : 'The pair in section through the axes') + '">' + s + '</svg>'
            + '<figcaption class="small text-body-secondary d-flex flex-wrap justify-content-center column-gap-3">' + cap + '</figcaption>';
    }
    /* ── Three teeth of one gear, enlarged, with the sizes of a tooth: pitch, tooth thickness, addendum, dedendum and whole
       depth, and the diameters of its tip, reference, base and root circles. o: { W, kind ('ext' | 'int' | 'rack'), z, d, da, df,
       db, st (tooth thickness on the reference circle, or line for a rack), pt (pitch), at, cls, name, note, L (length text) }.
       An internal gear's teeth point inwards: its tip circle is the smaller. A rack's lines are straight. ── */
    function tooth(o) {
        var W = Math.max(280, o.W || 420), L = o.L || function (v) { return String(Math.round(v * 1000) / 1000); }, kind = o.kind || 'ext';
        var rack = kind === 'rack', inner = kind === 'int', r = o.d / 2, ra = o.da / 2, rf = o.df / 2, rb = o.db / 2, pt = o.pt, st = o.st;
        var ha = Math.abs(ra - r), hf = Math.abs(r - rf), hh = ha + hf, wD = 6.3 * Math.max(window.CORE.mm('ha ' + L(ha)).length, window.CORE.mm('hf ' + L(hf)).length), mR = Math.max(106, wD + 50), top = 48;
        /* the diameters are named at the left edge: room for the longest name */
        var labTxt = rack ? ['Tip line', 'Reference line', 'Root line'] : ['Ø' + L(o.da) + ' tip', 'Ø' + L(o.d) + ' reference', 'Ø' + L(o.db) + ' base', 'Ø' + L(o.df) + ' root'].map(window.CORE.mm);
        var mL = Math.max(116, 20 + 6.6 * Math.max.apply(null, labTxt.map(function (t) { return t.length; })));
        var sc = Math.min((W - mL - mR) / (2.6 * pt), 190 / (hh * 1.9)), Hh, s = '';
        /* gear coordinates: x across, y up from the reference line (circle or rack line) at the middle tooth */
        var yT = (inner ? -ha : ha), yR = (inner ? hf : -hf);       /* tip and root levels on the centre line of the middle tooth */
        var x0 = -1.3 * pt, x1 = 1.3 * pt, Rlo = rack ? 0 : Math.min(ra, rf), drop = rack ? 0 : Rlo - Math.sqrt(Math.max(0, Rlo * Rlo - x0 * x0));
        var yMax = Math.max(yT, yR) + 0.25 * hh, yMin = Math.min(yT, yR) - 0.2 * hh - drop;
        sc = Math.min((W - mL - mR) / (2.6 * pt), 210 / (yMax - yMin));
        Hh = Math.round((yMax - yMin) * sc + top + 26);
        function X(x) { return mL + (x - x0) * sc; } function Y(y) { return top + (yMax - y) * sc; }
        var clip = 'gdt' + Math.round(Math.random() * 1e9), body = '';
        /* the outline in the same coordinates: a circle of radius R about (0, −r) for a gear, a straight line for a rack */
        function arcY(R, x) { return Math.sqrt(Math.max(0, R * R - x * x)) - r; }
        if (rack) {
            /* rack teeth pointing up: flanks straight at the pressure angle */
            var tn = Math.tan(o.at), pts = [[x0 - pt, yMin - hh], [x0 - pt, yR]], k;
            for (k = -2; k <= 2; k++) {
                var c = k * pt, hs = st / 2;
                pts.push([c - hs - hf * tn, yR], [c - hs + ha * tn, yT], [c + hs - ha * tn, yT], [c + hs + hf * tn, yR]);
            }
            pts.push([x1 + pt, yR], [x1 + pt, yMin - hh]);
            body = '<path d="' + pts.map(function (q, i) { return (i ? 'L' : 'M') + f(X(q[0])) + ' ' + f(Y(q[1])); }).join('') + 'Z" class="' + (o.cls || 'gd-gear') + '"></path>';
        } else {
            var z = o.z, dth = 2 * Math.PI / z, psi = inner ? (pt - st) / o.d : st / o.d, pts2;
            /* teeth about the top of the gear; for an internal gear the spaces are drawn as the teeth of a gear whose tip is the
               ring's root, cut out of the ring */
            if (inner) { pts2 = outline(z, rb, rf, ra, psi, o.at, Math.PI / 2 - 3 * dth, 10, 0, 6); }
            else { pts2 = outline(z, rb, ra, rf, psi, o.at, Math.PI / 2 - 3 * dth, 10, 0, 6); }
            var d2 = pts2.map(function (q, i) { return (i ? 'L' : 'M') + f(X(q[0])) + ' ' + f(Y(q[1] - r)); }).join('') + 'Z';
            if (inner) { body = '<rect x="0" y="0" width="' + W + '" height="' + Hh + '" class="' + (o.cls || 'gd-gear') + '"></rect><path d="' + d2 + '" class="gd-space"></path>'; }
            else { body = '<path d="' + d2 + '" class="' + (o.cls || 'gd-pin') + '"></path>'; }
        }
        s += '<clipPath id="' + clip + '"><rect x="' + f(X(x0)) + '" y="' + f(Y(yMax)) + '" width="' + f((x1 - x0) * sc) + '" height="' + f((yMax - yMin) * sc) + '"></rect></clipPath><g clip-path="url(#' + clip + ')">' + body;
        /* the circles (or lines): tip, reference, base and root */
        function curve(R, cls) {
            if (rack) { return '<line x1="' + f(X(x0)) + '" y1="' + f(Y(R)) + '" x2="' + f(X(x1)) + '" y2="' + f(Y(R)) + '" class="' + cls + '"></line>'; }
            var q = [], j; for (j = 0; j <= 40; j++) { var xx = x0 + (x1 - x0) * j / 40; q.push([xx, arcY(R, xx)]); }
            return '<path d="' + q.map(function (p2, i) { return (i ? 'L' : 'M') + f(X(p2[0])) + ' ' + f(Y(p2[1])); }).join('') + '" class="' + cls + '"></path>';
        }
        s += rack ? curve(0, 'gd-pitch') : curve(r, 'gd-pitch');
        if (!rack && rb > 0) { s += curve(rb, 'gd-base'); }
        s += '</g><rect x="' + f(X(x0)) + '" y="' + f(Y(yMax)) + '" width="' + f((x1 - x0) * sc) + '" height="' + f((yMax - yMin) * sc) + '" class="gd-frame"></rect>';
        function lvl(R) { return rack ? R : arcY(R, x0); }                    /* where a circle meets the left edge of the view */
        /* the diameters at the left edge, kept apart */
        var labs = rack ? [[yT, labTxt[0]], [0, labTxt[1]], [yR, labTxt[2]]]
            : [[lvl(ra), labTxt[0]], [lvl(r), labTxt[1]], [lvl(rb), labTxt[2]], [lvl(rf), labTxt[3]]];
        labs = labs.filter(function (q) { return q[0] <= yMax && q[0] >= yMin; }).map(function (q) { return [Y(q[0]), q[1]]; }).sort(function (a2, b2) { return a2[0] - b2[0]; });
        var last = -1e9;
        labs.forEach(function (q) { var y = Math.max(q[0], last + 13); last = y; s += '<line x1="' + f(X(x0) - 2) + '" y1="' + f(q[0]) + '" x2="' + f(X(x0) - 8) + '" y2="' + f(y - 4) + '" class="gd-ext"></line><text x="' + f(X(x0) - 10) + '" y="' + f(y) + '" class="gd-dtxt" text-anchor="end">' + esc(q[1]) + '</text>'; });
        /* the depths at the right: addendum, dedendum and the whole depth, read at the right edge of the view */
        var xr = X(x1), yTe = Y(rack ? yT : (inner ? lvl(ra) : lvl(ra))), yRe = Y(rack ? 0 : lvl(r)), yFe = Y(rack ? yR : lvl(rf));
        function vd(x, ya, yb, t2, below, turned) { t2 = window.CORE.mm(t2); return '<line x1="' + f(xr) + '" y1="' + f(ya) + '" x2="' + f(x + 4) + '" y2="' + f(ya) + '" class="gd-ext"></line><line x1="' + f(xr) + '" y1="' + f(yb) + '" x2="' + f(x + 4) + '" y2="' + f(yb) + '" class="gd-ext"></line><line x1="' + f(x) + '" y1="' + f(ya) + '" x2="' + f(x) + '" y2="' + f(yb) + '" class="gd-dim"></line>' + [ya, yb].map(function (y) { return '<line x1="' + f(x - 3) + '" y1="' + f(y + 3) + '" x2="' + f(x + 3) + '" y2="' + f(y - 3) + '" class="gd-dim"></line>'; }).join('') + (turned ? '<text transform="translate(' + f(x + 14) + ' ' + f((ya + yb) / 2) + ') rotate(-90)" text-anchor="middle" class="gd-dtxt">' + esc(t2) + '</text>' : Math.abs(yb - ya) >= 15 ? '<text x="' + f(x + 5) + '" y="' + f((ya + yb) / 2 + 4) + '" class="gd-dtxt">' + esc(t2) + '</text>'
            : '<text x="' + f(x + 5) + '" y="' + f(below ? Math.max(ya, yb) + 13 : Math.min(ya, yb) - 5) + '" class="gd-dtxt">' + esc(t2) + '</text>'); }   /* too short to hold its figure: above it, or below for the lower one */
        s += vd(xr + 10, yTe, yRe, 'ha ' + L(ha), inner) + vd(xr + 10, yRe, yFe, 'hf ' + L(hf), !inner) + vd(xr + Math.max(78, wD + 22), yTe, yFe, 'h ' + L(hh), false, true);
        /* across the top: the tooth thickness on the reference circle, then the pitch between tooth centres */
        function at(x2, R) { return rack ? 0 : arcY(R, x2); }
        var xs0 = -st / 2, xs1 = st / 2, ySt = inner ? Y(Math.min(yT, yR)) + 18 : Y(yMax) - 8, yPt = inner ? ySt + 18 : ySt - 22;
        var t0 = Y(at(xs0, r)), t1 = Y(at(xs1, r));
        function hd(xa, xb, ya, yb, y, t2) { t2 = window.CORE.mm(t2); return '<line x1="' + f(xa) + '" y1="' + f(ya) + '" x2="' + f(xa) + '" y2="' + f(y + (y < ya ? -4 : 4)) + '" class="gd-ext"></line><line x1="' + f(xb) + '" y1="' + f(yb) + '" x2="' + f(xb) + '" y2="' + f(y + (y < yb ? -4 : 4)) + '" class="gd-ext"></line><line x1="' + f(xa) + '" y1="' + f(y) + '" x2="' + f(xb) + '" y2="' + f(y) + '" class="gd-dim"></line>' + [xa, xb].map(function (x) { return '<line x1="' + f(x - 3) + '" y1="' + f(y + 3) + '" x2="' + f(x + 3) + '" y2="' + f(y - 3) + '" class="gd-dim"></line>'; }).join('') + dtext(xa, xb, y, y + (y < ya ? -6 : 16), t2); }
        /* the figure over the middle of its dimension line, on a ground of its own */
        function dtext(xa, xb, y, yt, t2) {
            return '<text x="' + f((xa + xb) / 2) + '" y="' + f(yt) + '" class="gd-dtxt cd-bg" text-anchor="middle">' + esc(t2) + '</text>';
        }
        if (inner) {
            s += hd(X(xs0), X(xs1), t0, t1, ySt + 14, 'Space ' + L(pt - st)) ;
            s += hd(X(xs0), X(xs0 + pt), t0, Y(at(xs0 + pt, r)), yPt + 30, 'p ' + L(pt));   /* flank to flank, on the same extension line as the space */
            Hh += 56;
        } else {
            s += hd(X(xs0), X(xs0 + pt), t0, Y(at(xs0 + pt, r)), yPt, 'p ' + L(pt));   /* flank to flank, on the same extension line as s */
            s += hd(X(xs0), X(xs1), t0, t1, ySt, 's ' + L(st));
        }
        var title = (o.name || '') + (o.note ? ', ' + o.note : '');
        return '<svg viewBox="0 0 ' + W + ' ' + Hh + '" width="' + W + '" height="' + Hh + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + esc('Teeth of the ' + (o.name || 'gear') + ', enlarged, with their sizes') + '">' + s + '</svg>'
            + '';
    }
    window.GDRAW = { mesh: mesh, outline: outline, bevel: bevel, rack: rack, planet: planet, hypoid: hypoid, tooth: tooth };
})();
