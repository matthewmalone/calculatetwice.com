/* plain-bearing-draw.js – drawings for the plain bearing pages: the radial bearing seen end on, with the shaft sitting eccentric in
   its bush, the attitude of the line of centres, the minimum film and the pressure in the oil; and the thrust bearing's pads.
   Shared code: calc-core.js. */
(function () {
    'use strict';
    var C = window.CORE, PI = Math.PI;
    function f(v) { v = +v; return isFinite(v) ? +v.toFixed(1) : 0; }   /* a value off the page (from inputs that make no sense) draws at nought, never as NaN */
    function esc(s) { return C.esc(String(s).replace(/-?NaN|-?Infinity/g, '–')); }   /* a label from inputs that make no sense reads as a dash */
    function Pen() { this.s = ''; }
    Pen.prototype.add = function (t) { this.s += t; };
    Pen.prototype.line = function (x1, y1, x2, y2, cls) { this.s += '<line x1="' + f(x1) + '" y1="' + f(y1) + '" x2="' + f(x2) + '" y2="' + f(y2) + '" class="' + cls + '"/>'; };
    Pen.prototype.circle = function (x, y, r, cls) { this.s += '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(Math.max(0, r)) + '" class="' + cls + '"/>'; };
    Pen.prototype.path = function (d, cls, extra) { this.s += '<path d="' + d + '" class="' + cls + '"' + (extra || '') + '/>'; };
    Pen.prototype.poly = function (pts, cls) { this.s += '<polygon points="' + pts.map(function (p) { return f(p[0]) + ',' + f(p[1]); }).join(' ') + '" class="' + cls + '"/>'; };
    Pen.prototype.text = function (x, y, t, cls, anchor) { this.s += '<text x="' + f(x) + '" y="' + f(y) + '" class="' + cls + '"' + (anchor ? ' text-anchor="' + anchor + '"' : '') + '>' + esc(t) + '</text>'; };
    Pen.prototype.head = function (x, y, ang, cls, s) { s = s || 7; this.poly([[x, y], [x - s * Math.cos(ang - 0.42), y - s * Math.sin(ang - 0.42)], [x - s * Math.cos(ang + 0.42), y - s * Math.sin(ang + 0.42)]], cls); };
    function svg(W, H, P, label) { return '<svg viewBox="0 0 ' + f(W) + ' ' + f(H) + '" width="' + f(W) + '" height="' + f(H) + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + esc(label) + '">' + P.s + '</svg>'; }
    /* an annulus or a band of it, between radii r0 < r1, angles a0 to a1 (math, anticlockwise, radians) */
    function band(cx, cy, r0, r1, a0, a1) {
        if (a1 - a0 >= 2 * PI - 1e-6) {
            return 'M' + f(cx + r1) + ' ' + f(cy) + 'A' + f(r1) + ' ' + f(r1) + ' 0 1 0 ' + f(cx - r1) + ' ' + f(cy) + 'A' + f(r1) + ' ' + f(r1) + ' 0 1 0 ' + f(cx + r1) + ' ' + f(cy) + 'Z'
                + 'M' + f(cx + r0) + ' ' + f(cy) + 'A' + f(r0) + ' ' + f(r0) + ' 0 1 1 ' + f(cx - r0) + ' ' + f(cy) + 'A' + f(r0) + ' ' + f(r0) + ' 0 1 1 ' + f(cx + r0) + ' ' + f(cy) + 'Z';
        }
        function pt(r, a) { return f(cx + r * Math.cos(a)) + ' ' + f(cy - r * Math.sin(a)); }
        var big = a1 - a0 > PI ? 1 : 0;
        return 'M' + pt(r1, a0) + 'A' + f(r1) + ' ' + f(r1) + ' 0 ' + big + ' 0 ' + pt(r1, a1) + 'L' + pt(r0, a1) + 'A' + f(r0) + ' ' + f(r0) + ' 0 ' + big + ' 1 ' + pt(r0, a0) + 'Z';
    }

    /* ── The radial bearing end on, with a side view cut through the axis. o: W, D, Do, DH, B, eps, beta (°), omega (° the bush
       covers), hole ('A'–'E'), a1, a2 (°), dL, t {F, n, h, beta, D, Do, DH, B}. The shaft turns anticlockwise; the load acts
       downward; the clearance is drawn enlarged. The oil pressure on the shaft is plotted outside the housing, round the arc
       where it acts, so it does not sit on the parts ── */
    function radial(o) {
        var W = Math.max(280, Math.round(o.W || 420)), P = new Pen(), side = o.B > 0;
        var avail = side ? W * (W < 420 ? 0.66 : 0.62) : W, RH = Math.max(62, Math.min((avail - 90) / 2, 118)), sc = RH / (o.DH / 2);
        var nd = o.t && o.t.D && !side ? 3 : 0, cx = 44 + RH, cy = 26 + nd * 20 + RH, RO = Math.max(o.Do / 2 * sc, 0), RB = o.D / 2 * sc;
        if (!side) { cx = W / 2; }
        if (RO - RB < 6) { RO = Math.min(RH - 6, RB + 6); }
        var gap = Math.max(7, 0.11 * RB), rj = RB - gap, e = Math.max(0, Math.min(0.995, o.eps)) * gap;
        var aL = -PI / 2, aD = aL + o.beta * PI / 180, jx = cx + e * Math.cos(aD), jy = cy - e * Math.sin(aD);
        /* housing, bush (a full ring or the part on the load), oil, shaft */
        P.path(band(cx, cy, RO, RH, 0, 2 * PI), 'pb-house', ' fill-rule="evenodd"');
        var om = Math.min(360, o.omega || 360) * PI / 180;
        P.path(band(cx, cy, RB, RO, om >= 2 * PI - 1e-6 ? 0 : aL - om / 2, om >= 2 * PI - 1e-6 ? 2 * PI : aL + om / 2), 'pb-bush', ' fill-rule="evenodd"');
        if (om < 2 * PI - 1e-6) { P.path(band(cx, cy, RB, RO, aL + om / 2, aL - om / 2 + 2 * PI), 'pb-void', ' fill-rule="evenodd"'); }
        P.circle(cx, cy, RB, 'pb-oil');
        P.circle(jx, jy, rj, 'pb-shaft');
        /* oil feed */
        var aW = aD + PI, hw = Math.max(3, (o.dL || 6) / 2 * sc);
        function hole(a) { var c = Math.cos(a), s = Math.sin(a), nx = -s, ny = c; P.poly([[cx + RB * c + hw * nx, cy - RB * s - hw * ny], [cx + RO * c + hw * nx, cy - RO * s - hw * ny], [cx + RO * c - hw * nx, cy - RO * s + hw * ny], [cx + RB * c - hw * nx, cy - RB * s + hw * ny]], 'pb-feed'); }
        if (o.hole === 'A') { hole(aW); }
        else if (o.hole === 'B') { hole(PI); }
        else if (o.hole === 'C') { hole(PI); hole(0); }
        else if (o.hole === 'D') { P.circle(cx, cy, RB + 2.5, 'pb-groove'); }
        else if (o.hole === 'E') {
            var g0 = aW + (o.a1 || 0) * PI / 180, g1 = aW + (o.a2 || 60) * PI / 180;
            P.path(band(cx, cy, RB, RB + 4, Math.min(g0, g1), Math.max(g0, g1)), 'pb-feed');
        }
        /* the oil pressure (half-Sommerfeld), from the widest gap round to the narrowest, plotted outward from the housing */
        var ep = Math.max(0.05, Math.min(0.97, o.eps)), pts = [], pmax = 0, k, ph, p, R0 = RH + 4, amp = 26;
        for (k = 0; k <= 72; k++) { ph = PI * k / 72; p = ep * Math.sin(ph) * (2 + ep * Math.cos(ph)) / ((2 + ep * ep) * Math.pow(1 + ep * Math.cos(ph), 2)); pmax = Math.max(pmax, p); pts.push([ph, p]); }
        var d = '', d0 = '', pk = pts[0];
        pts.forEach(function (q, i) { var a = aD - PI + q[0], r = R0 + q[1] / pmax * amp; d += (i ? 'L' : 'M') + f(cx + r * Math.cos(a)) + ' ' + f(cy - r * Math.sin(a)); if (q[1] > pk[1]) { pk = q; } });
        for (k = 72; k >= 0; k--) { var a2 = aD - PI + PI * k / 72; d0 += 'L' + f(cx + R0 * Math.cos(a2)) + ' ' + f(cy - R0 * Math.sin(a2)); }
        P.path(d + d0 + 'Z', 'pb-press');
        var aP = aD - PI + pk[0], rP = R0 + amp + 6;
        P.text(cx + rP * Math.cos(aP) + (Math.cos(aP) >= 0 ? 4 : -4), cy - rP * Math.sin(aP) + 4, 'oil pressure', 'wd-small', Math.cos(aP) >= 0 ? 'start' : 'end');
        /* axes, line of centres, the minimum film with its label outside the housing */
        P.line(cx - RH - 10, cy, cx + RH + 10, cy, 'wd-axis'); P.line(cx, cy - RH - 10, cx, cy + RH + 10, 'wd-axis');
        P.line(cx, cy, cx + (RB + 2) * Math.cos(aD), cy - (RB + 2) * Math.sin(aD), 'pb-centres');
        P.circle(jx, jy, 2.2, 'pb-dot');
        var hx = cx + RB * Math.cos(aD), hy = cy - RB * Math.sin(aD), rl = RH + 10;
        P.circle(hx, hy, 3.5, 'pb-hmin');
        if (o.t && o.t.h) {
            var lx = cx + rl * Math.cos(aD), ly = cy - rl * Math.sin(aD), rt = Math.cos(aD) >= 0;
            P.line(hx, hy, lx, ly, 'pb-lead'); P.line(lx, ly, lx + (rt ? 10 : -10), ly, 'pb-lead');
            P.text(lx + (rt ? 13 : -13), ly + 4, o.t.h, 'wd-dtxt cd-bg', rt ? 'start' : 'end');
        }
        /* attitude angle between the load line and the line of centres, inside the journal */
        var ra = Math.min(rj * 0.62, 50);
        if (o.beta > 1) {
            P.path('M' + f(cx + ra * Math.cos(aL)) + ' ' + f(cy - ra * Math.sin(aL)) + 'A' + f(ra) + ' ' + f(ra) + ' 0 0 0 ' + f(cx + ra * Math.cos(aD)) + ' ' + f(cy - ra * Math.sin(aD)), 'pb-arc');
            if (o.t && o.t.beta) { var am = (aL + aD) / 2; P.text(cx + (ra - 6) * Math.cos(am) + 6, cy - (ra - 6) * Math.sin(am) - 2, o.t.beta, 'wd-dtxt cd-bg', 'start'); }
        }
        /* the load on the shaft from above, and its turning, both inside the journal and named */
        P.line(jx, jy - rj * 0.9, jx, jy - 5, 'pb-loadhalo'); P.line(jx, jy - rj * 0.9, jx, jy - 6, 'wd-load'); P.head(jx, jy - 3, PI / 2, 'wd-loadhead', 8);
        if (o.t && o.t.F) { P.text(jx - 6, jy - rj * 0.62, o.t.F, 'wd-ltxt cd-bg', 'end'); }
        var rr = rj * 0.5, s0 = PI * 1.05, s1 = PI * 1.38;
        P.path('M' + f(jx + rr * Math.cos(s0)) + ' ' + f(jy - rr * Math.sin(s0)) + 'A' + f(rr) + ' ' + f(rr) + ' 0 0 0 ' + f(jx + rr * Math.cos(s1)) + ' ' + f(jy - rr * Math.sin(s1)), 'pb-turn');
        P.head(jx + rr * Math.cos(s1), jy - rr * Math.sin(s1), Math.atan2(-Math.cos(s1), -Math.sin(s1)), 'pb-turnhead', 7);
        if (o.t && o.t.n) { P.text(jx - rr * 0.35, jy + rr * 0.4, o.t.n, 'pb-turntxt cd-bg', 'end'); }
        /* diameters above the end view, the oil pressure being below it: the bush bore (the journal is this less the
           clearance) nearest, then the bush outside, then the housing furthest out */
        var yb = cy - RH - 18;
        function dia(r, t) {
            P.line(cx - r, cy - 3, cx - r, yb - 4, 'wd-ext'); P.line(cx + r, cy - 3, cx + r, yb - 4, 'wd-ext'); P.line(cx - r, yb, cx + r, yb, 'wd-dim');
            P.line(cx - r - 3.5, yb + 3.5, cx - r + 3.5, yb - 3.5, 'wd-dim'); P.line(cx + r - 3.5, yb + 3.5, cx + r + 3.5, yb - 3.5, 'wd-dim');
            P.text(cx, yb - 4, t, 'wd-dtxt cd-bg', 'middle'); yb -= 20;
        }
        if (nd) { dia(RB, o.t.D); dia(RO, o.t.Do); dia(RH, o.t.DH); }   /* the smallest nearest the view, the largest furthest out */
        var Hh = cy + RH + amp + 30;
        /* the side view, cut through the axis: housing, bush and shaft over the width B */
        if (side) {
            var Bw = Math.max(16, o.B * sc), sx = cx + RH + (W < 420 ? 60 : 92), ex = Math.max(14, 0.25 * Bw), hRh = RH, hRo = RO, hRb = RB;
            [1, -1].forEach(function (k2) {
                P.poly([[sx, cy - k2 * hRo], [sx + Bw, cy - k2 * hRo], [sx + Bw, cy - k2 * hRh], [sx, cy - k2 * hRh]], 'pb-house');
                P.poly([[sx, cy - k2 * hRb], [sx + Bw, cy - k2 * hRb], [sx + Bw, cy - k2 * hRo], [sx, cy - k2 * hRo]], 'pb-bush');
            });
            var sy = jy;                                 /* the shaft sits as low in this cut as in the end view: the cut shows the vertical part of its offset */
            P.poly([[sx - ex, sy - rj], [sx + Bw + ex, sy - rj], [sx + Bw + ex, sy + rj], [sx - ex, sy + rj]], 'pb-shaft');
            P.line(sx - ex - 8, cy, sx + Bw + ex + 8, cy, 'wd-axis');
            var yB = cy + RH + 20;
            P.line(sx, cy + RH + 2, sx, yB + 4, 'wd-ext'); P.line(sx + Bw, cy + RH + 2, sx + Bw, yB + 4, 'wd-ext'); P.line(sx, yB, sx + Bw, yB, 'wd-dim');
            P.line(sx - 3.5, yB + 3.5, sx + 3.5, yB - 3.5, 'wd-dim'); P.line(sx + Bw - 3.5, yB + 3.5, sx + Bw + 3.5, yB - 3.5, 'wd-dim');
            /* on a narrow figure the width's figure goes under its line, clear of the film thickness label beside it */
            if (W < 420) { Hh = Math.max(Hh, yB + 24); }
            P.text(sx + Bw / 2, W < 420 ? yB + 16 : yB - 6, o.t ? o.t.B : '', 'wd-dtxt cd-bg', 'middle');
            P.text(sx + Bw / 2, cy - RH - 10, 'Cut through the axis', 'wd-small', 'middle');
            /* the diameters off the right-hand end face, the bush bore nearest, the housing furthest out; each figure turned
               along its line */
            var xd = sx + Bw + ex + 30;                 /* the first turned figure clear of the end of the centre line */
            if (o.t && o.t.D) {
                [[hRb, o.t.D], [hRo, o.t.Do], [hRh, o.t.DH]].forEach(function (q) {
                    var r = q[0];
                    [cy - r, cy + r].forEach(function (y) { P.line(sx + Bw + 2, y, xd + 4, y, 'wd-ext'); });
                    P.line(xd, cy - r, xd, cy + r, 'wd-dim'); P.line(xd - 3.5, cy - r + 3.5, xd + 3.5, cy - r - 3.5, 'wd-dim'); P.line(xd - 3.5, cy + r + 3.5, xd + 3.5, cy + r - 3.5, 'wd-dim');
                    var tq = String(q[1]).replace(/ (mm|in)\b/, '');    /* the unit is in the other figures; the turned figure has to fit between its own lines */
                    P.s += '<text transform="translate(' + f(xd - 6) + ' ' + f(cy) + ') rotate(-90)" text-anchor="middle" class="wd-dtxt">' + esc(tq) + '</text>';
                    xd += 20;
                });
            }
            W = Math.max(W, xd + 10);
        }
        return '<svg viewBox="0 0 ' + f(W) + ' ' + f(Hh) + '" width="' + f(W) + '" height="' + f(Hh) + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="The bearing end on, with the shaft sitting off centre in its bush, and cut through the axis">' + P.s + '</svg>';
    }

    /* ── The thrust bearing seen from above. o: W, H, Di, Do, z (pads), L (pad length on the mean circle), type ('tilt' |
       'fixed'), aF (pivot ÷ L, tilting), w (taper ÷ L, fixed), t {Do, Di, B}. The collar turns anticlockwise over the pads, so
       each pad's leading edge is its clockwise end; oil fills the grooves between the pads ── */
    function thrust(o) {
        var W = Math.max(260, Math.round(o.W || 420)), H = o.H || 300, P = new Pen();
        var Ro = Math.min(W - 150, H - 96) / 2, cx = W / 2 - 20, cy = 26 + Ro, Ri = Ro * o.Di / o.Do, z = Math.max(1, o.z | 0);
        var Dm = (o.Di + o.Do) / 2, span = Math.min(2 * PI / z * 0.97, 2 * (o.L || 0) / Dm), pitch = 2 * PI / z, rm = (Ri + Ro) / 2;
        if (!(span > 0)) { span = pitch * 0.8; }
        P.circle(cx, cy, Ro + 7, 'pb-house');
        P.path(band(cx, cy, Ri, Ro, 0, 2 * PI), 'pb-oil', ' fill-rule="evenodd"');
        P.circle(cx, cy, Ri - 5, 'pb-voidc');
        for (var k = 0; k < z; k++) {
            var a0 = PI / 2 + k * pitch - span / 2, a1 = a0 + span;
            P.path(band(cx, cy, Ri, Ro, a0, a1), 'pb-pad');
            if (o.type === 'fixed' && o.w > 0) { P.path(band(cx, cy, Ri, Ro, a0, a0 + span * Math.min(1, o.w)), 'pb-taper'); }
            if (o.type === 'tilt') { var am = a0 + span * (o.aF || 0.6); P.circle(cx + rm * Math.cos(am), cy - rm * Math.sin(am), 3, 'pb-dot'); }
        }
        P.line(cx - Ro - 14, cy, cx - Ri - 2, cy, 'wd-axis'); P.line(cx + Ri + 2, cy, cx + Ro + 14, cy, 'wd-axis');
        P.line(cx, cy - Ro - 14, cx, cy - 22, 'wd-axis'); P.line(cx, cy + 4, cx, cy + Ro + 14, 'wd-axis');
        /* the collar turns anticlockwise: an arrow outside the ring, upper left */
        var rt = Ro + 15, s0 = PI * 0.62, s1 = PI * 0.86;
        P.path('M' + f(cx + rt * Math.cos(s0)) + ' ' + f(cy - rt * Math.sin(s0)) + 'A' + f(rt) + ' ' + f(rt) + ' 0 0 0 ' + f(cx + rt * Math.cos(s1)) + ' ' + f(cy - rt * Math.sin(s1)), 'pb-turn');
        P.head(cx + rt * Math.cos(s1), cy - rt * Math.sin(s1), Math.atan2(-Math.cos(s1), -Math.sin(s1)), 'pb-turnhead', 6);
        if (o.t) {
            /* the two diameters below the ring, the inner one nearer, their extension lines from the sides of the circles */
            /* the inner diameter across the bore along the centre line, its figure above the line; the outer one below the ring,
               its extension lines starting clear of the housing */
            P.line(cx - Ri, cy, cx + Ri, cy, 'wd-dim'); P.head(cx - Ri, cy, PI, 'bs-dimhead', 6); P.head(cx + Ri, cy, 0, 'bs-dimhead', 6);
            P.text(cx, cy - 6, o.t.Di, 'wd-dtxt cd-bg', 'middle');
            var yo = cy + Ro + 26, y0 = cy + Math.sqrt(Math.max(0, (Ro + 7) * (Ro + 7) - Ro * Ro)) + 2;
            P.line(cx - Ro, y0, cx - Ro, yo + 4, 'wd-ext'); P.line(cx + Ro, y0, cx + Ro, yo + 4, 'wd-ext');
            P.line(cx - Ro, yo, cx + Ro, yo, 'wd-dim'); P.head(cx - Ro, yo, PI, 'bs-dimhead', 6); P.head(cx + Ro, yo, 0, 'bs-dimhead', 6);
            P.text(cx, yo - 4, o.t.Do, 'wd-dtxt cd-bg', 'middle');
            /* the pad width B, from the top pad out to the right of the ring */
            var xb = cx + Ro + 18;
            P.line(cx + 4, cy - Ro, xb + 4, cy - Ro, 'wd-ext'); P.line(cx + 4, cy - Ri, xb + 4, cy - Ri, 'wd-ext');
            P.line(xb, cy - Ro, xb, cy - Ri, 'wd-dim'); P.head(xb, cy - Ro, -PI / 2, 'bs-dimhead', 5); P.head(xb, cy - Ri, PI / 2, 'bs-dimhead', 5);
            P.text(xb + 5, cy - (Ri + Ro) / 2 + 4, o.t.B, 'wd-dtxt', 'start');
            if (o.t.z) { P.text(xb + 5, cy - (Ri + Ro) / 2 + 18, o.t.z, 'wd-small', 'start'); }
            H = cy + Ro + 36;
        }
        return svg(W, H, P, 'The thrust bearing seen from above: ' + z + ' ' + (o.type === 'fixed' ? 'fixed pads with a taper at their leading edge' : 'tilting pads on pivots') + ', oil between them');
    }

    /* a line broken off, drawn thin */
    Pen.prototype.brk = function (x, y1, y2) { var m = (y1 + y2) / 2, s = Math.min(1, Math.abs(y2 - y1) / 30); this.path('M' + f(x) + ' ' + f(y1) + 'L' + f(x) + ' ' + f(m - 5 * s) + 'L' + f(x - 5 * s) + ' ' + f(m - 2 * s) + 'L' + f(x + 5 * s) + ' ' + f(m + 2 * s) + 'L' + f(x) + ' ' + f(m + 5 * s) + 'L' + f(x) + ' ' + f(y2), 'sd-break'); };
    Pen.prototype.box = function (x1, y1, x2, y2, cls, r) { this.s += '<rect x="' + f(Math.min(x1, x2)) + '" y="' + f(Math.min(y1, y2)) + '" width="' + f(Math.abs(x2 - x1)) + '" height="' + f(Math.abs(y2 - y1)) + '"' + (r ? ' rx="' + f(r) + '"' : '') + ' class="' + cls + '"/>'; };

    /* ── The bearing cut through the axis of the shaft: the collar on the shaft, the pads with their lining, their pivots on the carrier ring and the housing,
       flooded with oil. The load pushes the collar to the right. o: W, Di, Do, L, type, t {F, n} ── */
    function side(o) {
        var W = Math.max(260, Math.round(o.W || 420)), P = new Pen(), B = (o.Do - o.Di) / 2, k = Math.min(112 / (o.Do * 0.62), 2.2 * 112 / o.Do), ri = o.Di / 2 * k, ro = o.Do / 2 * k, b = B * k, tilt = o.type !== 'fixed';
        var ds = ri * 0.86, rc = ro + Math.max(3, 0.07 * b), tc = Math.max(15, Math.min(34, 0.75 * b)), g = 3, tp = Math.max(12, Math.min(26, 0.4 * Math.min(b, (o.L || B) * k) + 6)), tl = Math.max(3, 0.18 * tp), tv = tilt ? 7 : 0, tr = Math.max(13, 0.42 * b), wall = Math.max(10, 0.26 * b), clr = Math.max(8, 0.2 * b);
        var x1 = 0, x2 = tc, x3 = x2 + g, x4 = x3 + tp, x5 = x4 + tv, x6 = x5 + tr, x7 = x6 + wall, xl = -clr - wall - 26, xr = x7 + 34, rh = rc + clr, rO = rh + wall, xh = -clr - wall, rm = (ri + ro) / 2, rb = ds + 3;
        var tot = xr - xl + 74 + 20, x0 = (W - tot) / 2 + 74 - xl, cy = rO + 16; function X(x) { return x0 + x; }
        [-1, 1].forEach(function (u) {
            function Y(r) { return cy + u * r; }
            P.box(X(xh + wall), Y(ds), X(x6), Y(rh), 'pb-flood');
            /* the housing: a cover on the left, the shell and the wall that carries the ring */
            P.poly([[X(xh), Y(rb)], [X(xh + wall), Y(rb)], [X(xh + wall), Y(rh)], [X(x6), Y(rh)], [X(x6), Y(rb)], [X(x7), Y(rb)], [X(x7), Y(rO)], [X(xh), Y(rO)]], 'pb-shaft');
            P.line(X(xh + wall), Y(rh), X(xh + wall), Y(rO), 'pb-joint');
            /* the carrier ring, and the pads with the lining towards the collar */
            if (tilt) {
                P.box(X(x5), Y(ri - 0.06 * b), X(x6), Y(rh), 'pb-house');
                P.box(X(x5 - 0.5), Y(rm - 0.17 * b), X(x5 + Math.min(5, 0.3 * tr)), Y(rm + 0.17 * b), 'pb-seat');
                P.box(X(x3 + tl), Y(ri), X(x4), Y(ro), 'pb-house');
                P.path('M' + f(X(x4 - 0.35 * tp)) + ' ' + f(Y(rm - 0.17 * b)) + 'L' + f(X(x4 + 1)) + ' ' + f(Y(rm - 0.17 * b)) + 'Q' + f(X(x5 + tv - 2)) + ' ' + f(Y(rm)) + ' ' + f(X(x4 + 1)) + ' ' + f(Y(rm + 0.17 * b)) + 'L' + f(X(x4 - 0.35 * tp)) + ' ' + f(Y(rm + 0.17 * b)) + 'Z', 'pb-seat');
            } else { P.poly([[X(x3 + tl), Y(ri)], [X(x6), Y(ri)], [X(x6), Y(rh)], [X(x4), Y(rh)], [X(x4), Y(ro)], [X(x3 + tl), Y(ro)]], 'pb-house'); }
            P.box(X(x3), Y(ri), X(x3 + tl), Y(ro), 'pb-pad');
        });
        /* the shaft with its collar in one piece */
        P.poly([[X(xl), cy - ds], [X(x1), cy - ds], [X(x1), cy - rc + 2], [X(x1 + 2), cy - rc], [X(x2 - 2), cy - rc], [X(x2), cy - rc + 2], [X(x2), cy - ds], [X(xr), cy - ds], [X(xr), cy + ds], [X(x2), cy + ds], [X(x2), cy + rc - 2], [X(x2 - 2), cy + rc], [X(x1 + 2), cy + rc], [X(x1), cy + rc - 2], [X(x1), cy + ds], [X(xl), cy + ds]], 'pb-collar');
        [xl, xr].forEach(function (x) { P.brk(X(x), cy - ds, cy + ds); });
        P.line(X(xl) - 8, cy, X(xr) + 8, cy, 'wd-axis');
        P.line(X(xl) - 54, cy, X(xl) - 14, cy, 'wd-load'); P.head(X(xl) - 9, cy, 0, 'wd-loadhead', 8);
        if (o.t && o.t.F) { P.text(X(xl) - 9, cy - 9, o.t.F, 'wd-ltxt', 'end'); }
        return svg(W, cy + rO + 14, P, 'The bearing cut through the axis: the collar of the shaft, ' + (tilt ? 'the tilting pads on the pivots of the carrier ring' : 'the ring with its fixed pads') + ' and the housing');
    }

    /* ── One pad cut along the mean circle and laid flat, between the collar above and the ring below. The collar slides to the right and drags oil into the narrowing gap.
       o: W, type, aF (tilting), w (taper ÷ L, fixed), h (hmin ÷ Cwed), gr (groove ÷ L), t {L, part (Lw or aF), hmin, h1, U}. The film is drawn enlarged. The pressure in it,
       from Reynolds' equation for the long pad, stands on the face of the collar ── */
    function cut(o) {
        var W = Math.max(300, Math.round(o.W || 420)), P = new Pen(), tilt = o.type !== 'fixed', small = W < 480, tx = o.t ? Math.max(String(o.t.hmin || '').length, String(o.t.h1 || '').length) : 0;
        var side0 = Math.max(small ? 84 : 112, 18 + 9 + 4 + (small ? Math.max(5, tx) : tx + 5) * 6.6);        /* room for the longest film label outside the broken edge */
        var gr = Math.max(0.12, Math.min(0.5, o.gr || 0.3)), Lp = (W - 2 * side0) / (1 + 2 * Math.min(gr, 0.24)), gw = Lp * Math.min(gr, 0.24), xl = side0 + gw, xr = xl + Lp, xA = xl - gw, xB = xr + gw;
        var gmax = 32, h = Math.max(0.02, o.h || 0.5), w = tilt ? 0 : Math.max(0, Math.min(1, o.w || 0.75)), yc = 12, y0 = yc + 104;
        /* film along the pad, in units of Cwed: tilting, a straight slope from 1 + h to h. Fixed, the taper then the land */
        function gap(u) { return tilt ? h + (1 - u) : h + (w > 0 ? Math.max(0, 1 - u / w) : 0); }
        var k = gmax / gap(0), hmPx = Math.max(4, h * k), g0 = Math.max(hmPx + 7, gap(0) * k), N = 120, i, a2 = 0, a3 = 0, gs = [];
        function gy(u) { return hmPx + (gap(u) * k - h * k) / (gap(0) * k - h * k) * (g0 - hmPx); }
        /* the pressure: p' = (hm - g) / g³ integrated, hm such that p = 0 at both ends */
        for (i = 0; i <= N; i++) { var gg = gap(i / N); gs.push(gg); var wt = i === 0 || i === N ? 0.5 : 1; a2 += wt / (gg * gg); a3 += wt / (gg * gg * gg); }
        var hm = a2 / a3, p = [0], pmax = 0;
        for (i = 1; i <= N; i++) { var q0 = (gs[i - 1] - hm) / Math.pow(gs[i - 1], 3), q1 = (gs[i] - hm) / Math.pow(gs[i], 3); p.push(p[i - 1] + (q0 + q1) / 2 / N); pmax = Math.max(pmax, p[i]); }
        /* the collar, broken off above and at both sides */
        P.box(xA, yc, xB, y0, 'pb-collar pb-cut'); P.line(xA, y0, xB, y0, 'pb-face'); P.brk(xA, yc, y0); P.brk(xB, yc, y0); P.line(xA, yc, xB, yc, 'sd-break');
        var tp = Math.max(34, Math.min(62, Lp * 0.27)), tl = 7, m = (gy(1) - gy(0)) / Lp, th = tilt ? Math.atan(m) : 0, Ls = Lp / Math.cos(th), af = o.aF || 0.6, dome = tilt ? Math.max(11, Math.abs(m) * Math.max(af, 1 - af) * Lp + 7) : 0, ys, yR;
        if (tilt) {
            ys = y0 + gy(0) + Math.sin(th) * af * Ls + Math.cos(th) * (tp + dome); yR = ys + 34;
            P.box(xA, y0, xB, ys, 'pb-flood');
            /* the carrier ring with its hardened seat */
            P.box(xA, ys, xB, yR, 'pb-house pb-cut'); P.line(xA, ys, xB, ys, 'pb-face');
            var xs = xl + af * Lp - Math.sin(th) * (tp + dome), bw = Math.max(13, Lp * 0.075); P.box(xs - bw * 1.35, ys, xs + bw * 1.35, ys + 9, 'pb-seat');
            /* the pad, tilted with its film: a steel body, the lining, and the button it rolls on */
            P.add('<g transform="translate(' + f(xl) + ' ' + f(y0 + gy(0)) + ') rotate(' + (th * 180 / PI).toFixed(2) + ')">');
            P.path('M' + f(af * Ls - bw) + ' ' + f(tp - 13) + 'L' + f(af * Ls + bw) + ' ' + f(tp - 13) + 'L' + f(af * Ls + bw) + ' ' + f(tp + 1) + 'Q' + f(af * Ls) + ' ' + f(tp + 2 * dome - 1) + ' ' + f(af * Ls - bw) + ' ' + f(tp + 1) + 'Z', 'pb-seat');
            P.path('M0 ' + tl + 'L' + f(Ls) + ' ' + tl + 'L' + f(Ls) + ' ' + f(tp - 4) + 'L' + f(Ls - 4) + ' ' + f(tp) + 'L' + f(af * Ls + bw) + ' ' + f(tp) + 'L' + f(af * Ls + bw) + ' ' + f(tp - 13) + 'L' + f(af * Ls - bw) + ' ' + f(tp - 13) + 'L' + f(af * Ls - bw) + ' ' + f(tp) + 'L4 ' + f(tp) + 'L0 ' + f(tp - 4) + 'Z', 'pb-house');
            P.path('M3 0L' + f(Ls - 1) + ' 0L' + f(Ls) + ' 1L' + f(Ls) + ' ' + tl + 'L0 ' + tl + 'L0 3Z', 'pb-pad');
            P.add('</g>');
        } else {
            /* the ring with its fixed pads: a taper, then a land, and an oil groove on either side */
            var yg = y0 + g0 + Math.max(26, tp * 0.6), T = y0 + gy(0), Lnd = y0 + hmPx, xw = xl + Lp * w; ys = yg; yR = yg + 40;
            P.box(xA, y0, xB, yg, 'pb-flood');
            P.path('M' + f(xA) + ' ' + f(yR) + 'L' + f(xA) + ' ' + f(yg) + 'L' + f(xl - 8) + ' ' + f(yg) + 'Q' + f(xl) + ' ' + f(yg) + ' ' + f(xl) + ' ' + f(yg - 8) + 'L' + f(xl) + ' ' + f(T + tl) + 'L' + f(xw) + ' ' + f(Lnd + tl) + 'L' + f(xr) + ' ' + f(Lnd + tl) + 'L' + f(xr) + ' ' + f(yg - 8) + 'Q' + f(xr) + ' ' + f(yg) + ' ' + f(xr + 8) + ' ' + f(yg) + 'L' + f(xB) + ' ' + f(yg) + 'L' + f(xB) + ' ' + f(yR) + 'Z', 'pb-house pb-cut');
            P.path('M' + f(xA) + ' ' + f(yg) + 'L' + f(xl - 8) + ' ' + f(yg) + 'Q' + f(xl) + ' ' + f(yg) + ' ' + f(xl) + ' ' + f(yg - 8) + 'L' + f(xl) + ' ' + f(T + tl) + 'M' + f(xr) + ' ' + f(Lnd + tl) + 'L' + f(xr) + ' ' + f(yg - 8) + 'Q' + f(xr) + ' ' + f(yg) + ' ' + f(xr + 8) + ' ' + f(yg) + 'L' + f(xB) + ' ' + f(yg), 'pb-face');
            P.poly([[xl, T], [xw, Lnd], [xr, Lnd], [xr, Lnd + tl], [xw, Lnd + tl], [xl, T + tl]], 'pb-pad');
        }
        P.brk(xA, ys, yR); P.brk(xB, ys, yR); P.line(xA, yR, xB, yR, 'sd-break');
        /* the pressure on the face of the collar */
        if (pmax > 0) {
            var d = 'M' + f(xl) + ' ' + f(y0); for (i = 0; i <= N; i++) { d += 'L' + f(xl + Lp * i / N) + ' ' + f(y0 - Math.max(0, p[i]) / pmax * 62); } P.path(d + 'L' + f(xr) + ' ' + f(y0) + 'Z', 'pb-press');
            for (i = 1; i < 9; i++) { var xu = xl + Lp * i / 9, pu = p[Math.round(N * i / 9)] / pmax * 62; if (pu > 15) { P.line(xu, y0 - pu + 1, xu, y0 - 7, 'pb-pline'); P.head(xu, y0 - pu, -PI / 2, 'pb-phead', 6); } }
        }
        /* the sliding speed */
        var tU = o.t && o.t.U ? o.t.U : '', al = 44, tot = al + 8 + tU.length * 6.4, ax = (xl + xr) / 2 - tot / 2, yU = yc + 20;
        P.line(ax, yU, ax + al - 6, yU, 'pb-turn'); P.head(ax + al, yU, 0, 'pb-turnhead', 7); if (tU) { P.text(ax + al + 8, yU + 4, tU, 'wd-dtxt', 'start'); }
        /* the film at each end, measured outside the broken edges */
        var xa = xB + 18, xb = xA - 18, gl = gy(0);
        function film(x, x1, y, txt, name, anchor) {
            P.line(x1, y0, x + (x > x1 ? 5 : -5), y0, 'wd-ext'); P.line(x > x1 ? xr + 3 : xl - 3, y, x + (x > x1 ? 5 : -5), y, 'wd-ext');
            P.line(x, y0 - 16, x, y0, 'wd-dim'); P.head(x, y0, PI / 2, 'bs-dimhead', 5); P.line(x, y + 16, x, y, 'wd-dim'); P.head(x, y, -PI / 2, 'bs-dimhead', 5);
            P.text(x + (x > x1 ? 9 : -9), (y0 + y) / 2 + (small ? -6 : 4), small ? name : name + ' ' + txt, 'wd-dtxt', anchor); if (small) { P.text(x + (x > x1 ? 9 : -9), (y0 + y) / 2 + 9, txt, 'wd-dtxt', anchor); }
        }
        if (o.t) { film(xa, xB + 3, y0 + hmPx, o.t.hmin, 'hmin', 'start'); film(xb, xA - 3, y0 + gl, o.t.h1, 'h1', 'end'); }
        /* lengths below the ring, the shorter one nearer */
        var yd1 = yR + 24, yd2 = yd1 + 25, xm = xl + Lp * (tilt ? af : w);
        P.line(xl, yR + 3, xl, yd2 + 4, 'wd-ext'); P.line(xm, yR + 3, xm, yd1 + 4, 'wd-ext'); P.line(xr, yR + 3, xr, yd2 + 4, 'wd-ext');
        [[xm, yd1, o.t && o.t.part], [xr, yd2, o.t && o.t.L]].forEach(function (q) { P.line(xl, q[1], q[0], q[1], 'wd-dim'); P.head(xl, q[1], PI, 'bs-dimhead', 6); P.head(q[0], q[1], 0, 'bs-dimhead', 6); if (q[2]) { P.text((xl + q[0]) / 2, q[1] - 5, q[2], 'wd-dtxt cd-bg', 'middle'); } });
        return svg(W, yd2 + 12, P, 'One ' + (tilt ? 'tilting pad on its pivot' : 'fixed pad with its taper and land') + ' cut along the mean circle, the collar sliding over it on a film of oil');
    }
    window.PBDRAW = { radial: radial, thrust: thrust, side: side, cut: cut };
})();
