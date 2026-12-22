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

    /* ── One pad cut along the mean circle and laid flat. The collar slides to the right over the pad and drags oil into the
       narrowing gap. o: W, H, type, aF (tilting), w (taper ÷ L, fixed), h (hmin ÷ Cwed), t {L, part (Lw or aF), hmin, h1, U}.
       The film is drawn enlarged; the pressure in it, from Reynolds' equation for the long pad, is drawn above the collar ── */
    function cut(o) {
        var W = Math.max(280, Math.round(o.W || 420)), H = o.H || 260, P = new Pen();
        var xl = 112, xr = W - 112, Lp = xr - xl, yc = 74, tc = 20, gmax = 34, h = Math.max(0.02, o.h || 0.5), w = o.type === 'fixed' ? Math.max(0, Math.min(1, o.w || 0.75)) : 0;
        /* film along the pad, in units of Cwed: tilting, a straight slope from 1 + h to h; fixed, the taper then the land */
        function gap(u) { return o.type === 'fixed' ? h + (w > 0 ? Math.max(0, 1 - u / w) : 0) : h + (1 - u); }
        var k = gmax / gap(0), hmPx = Math.max(3, h * k), g0 = Math.max(hmPx + 6, gap(0) * k);
        function gy(u) { var g = gap(u) * k; return hmPx + (g - h * k) / (gap(0) * k - h * k) * (g0 - hmPx); }
        var y0 = yc + tc, tp = Math.min(46, Math.max(28, Lp * 0.16));
        /* the pressure: p' = (hm - g) / g³ integrated, hm such that p = 0 at both ends */
        var N = 120, i, a2 = 0, a3 = 0, gs = [];
        for (i = 0; i <= N; i++) { var gg = gap(i / N); gs.push(gg); var wt = i === 0 || i === N ? 0.5 : 1; a2 += wt / (gg * gg); a3 += wt / (gg * gg * gg); }
        var hm = a2 / a3, p = [0], pmax = 0;
        for (i = 1; i <= N; i++) { var q0 = (gs[i - 1] - hm) / Math.pow(gs[i - 1], 3), q1 = (gs[i] - hm) / Math.pow(gs[i], 3); p.push(p[i - 1] + (q0 + q1) / 2 / N); pmax = Math.max(pmax, p[i]); }
        if (pmax > 0) {
            var d = 'M' + f(xl) + ' ' + f(yc);
            for (i = 0; i <= N; i++) { d += 'L' + f(xl + Lp * i / N) + ' ' + f(yc - Math.max(0, p[i]) / pmax * (yc - 22)); }
            P.path(d + 'L' + f(xr) + ' ' + f(yc) + 'Z', 'pb-press');
        }
        /* the collar */
        P.path('M' + f(xl - 12) + ' ' + f(yc) + 'L' + f(xr + 12) + ' ' + f(yc) + 'L' + f(xr + 12) + ' ' + f(y0) + 'L' + f(xl - 12) + ' ' + f(y0) + 'Z', 'pb-shaft');
        /* the sliding speed: an arrow and its figure, centred in the collar and kept inside it */
        var tU = o.t && o.t.U ? o.t.U : '', twU = tU.length * 6.4, al = 44, tot = al + (tU ? 8 + twU : 0);
        if (tot > Lp + 14) { al = 24; tot = al + (tU ? 8 + twU : 0); }
        var ax = (xl + xr) / 2 - tot / 2; P.line(ax, yc + tc / 2, ax + al - 6, yc + tc / 2, 'pb-turn'); P.head(ax + al, yc + tc / 2, 0, 'pb-turnhead', 7);
        if (tU) { P.text(ax + al + 8, yc + tc / 2 + 4, tU, 'wd-dtxt', 'start'); }
        /* the oil film and the pad */
        var top = [];
        for (i = 0; i <= 40; i++) { top.push([xl + Lp * i / 40, y0 + gy(i / 40)]); }
        if (w > 0) { top = [[xl, y0 + gy(0)], [xl + Lp * w, y0 + hmPx], [xr, y0 + hmPx]]; }
        P.poly([[xl, y0]].concat(top).concat([[xr, y0]]), 'pb-oil');
        var ys;
        if (o.type === 'tilt') {
            /* a rigid pad of even thickness, tilted with its film: it rests only on the pivot, a pin standing in the carrier ring
               with a ball end, so the pad clears the ring everywhere else */
            var under = top.map(function (q) { return [q[0], q[1] + tp]; }).reverse(), af = o.aF || 0.6, xp = xl + Lp * af;
            P.poly(top.concat(under), 'pb-pad');
            var m = (gy(1) - gy(0)) / Lp, yu = y0 + gy(af) + tp, pr = 7, cyp = yu + pr * Math.sqrt(1 + m * m);   /* the ball touches the sloping underside */
            ys = Math.max(y0 + gy(0) + tp, y0 + gy(1) + tp) + 16;
            P.path('M' + f(xp - pr) + ' ' + f(ys) + 'L' + f(xp - pr) + ' ' + f(cyp) + 'A' + pr + ' ' + pr + ' 0 0 1 ' + f(xp + pr) + ' ' + f(cyp) + 'L' + f(xp + pr) + ' ' + f(ys) + 'Z', 'pb-house');
        } else {
            ys = y0 + g0 + tp;
            P.poly(top.concat([[xr, ys], [xl, ys]]), 'pb-pad');
        }
        P.line(xl - 6, ys, xr + 6, ys, 'pb-groundl');
        for (var gx = xl - 4; gx < xr + 2; gx += 6) { P.line(gx, ys + 5, gx + 5, ys, 'pl-hatch'); }
        /* the film at each end, its size written under the dimension */
        var xa = xr + 22, xb = xl - 24, gl = gy(0);
        P.line(xr + 4, y0, xa + 8, y0, 'wd-ext'); P.line(xr + 4, y0 + hmPx, xa + 8, y0 + hmPx, 'wd-ext');
        P.line(xa, y0 - 12, xa, y0, 'wd-dim'); P.head(xa, y0, PI / 2, 'bs-dimhead', 5);
        P.line(xa, y0 + hmPx + 12, xa, y0 + hmPx, 'wd-dim'); P.head(xa, y0 + hmPx, -PI / 2, 'bs-dimhead', 5);
        P.line(xb - 8, y0 + gl, xl - 4, y0 + gl, 'wd-ext');
        P.line(xb, y0 - 12, xb, y0, 'wd-dim'); P.head(xb, y0, PI / 2, 'bs-dimhead', 5);
        P.line(xb, y0 + gl + 12, xb, y0 + gl, 'wd-dim'); P.head(xb, y0 + gl, -PI / 2, 'bs-dimhead', 5);
        if (o.t) {
            /* each size beside its dimension, outside the pad */
            P.text(xa + 11, y0 + hmPx / 2 + 4, 'hmin ' + o.t.hmin, 'wd-dtxt', 'start');
            P.text(xb - 11, y0 + gl / 2 + 4, 'h1 ' + o.t.h1, 'wd-dtxt', 'end');
            P.text(xb - 8, yc + tc / 2 + 4, 'collar', 'wd-small', 'end');
            P.text(xl - 18, ys - 6, o.type === 'tilt' ? 'pad on pivot' : 'pad', 'wd-small', 'end');
        }
        /* lengths below the carrier, clear of its hatching */
        var yd1 = ys + 28, yd2 = yd1 + 22;
        var yl0 = o.type === 'tilt' ? y0 + gy(0) + tp + 2 : ys - 4, yr0 = o.type === 'tilt' ? y0 + gy(1) + tp + 2 : ys - 4;   /* from the pad's corners */
        P.line(xl, yl0, xl, yd2 + 4, 'wd-ext'); P.line(xr, yr0, xr, yd1 + 4, 'wd-ext');
        P.line(xl, yd1, xr, yd1, 'wd-dim'); P.head(xl, yd1, PI, 'bs-dimhead', 6); P.head(xr, yd1, 0, 'bs-dimhead', 6);
        if (o.t) { P.text((xl + xr) / 2, yd1 - 5, o.t.L, 'wd-dtxt cd-bg', 'middle'); }
        var xm = xl + Lp * (o.type === 'fixed' ? w : (o.aF || 0.6));
        P.line(xm, ys - 4, xm, yd2 + 4, 'wd-ext');
        P.line(xl, yd2, xm, yd2, 'wd-dim'); P.head(xl, yd2, PI, 'bs-dimhead', 6); P.head(xm, yd2, 0, 'bs-dimhead', 6);
        if (o.t) { P.text((xl + xm) / 2, yd2 - 5, o.t.part, 'wd-dtxt cd-bg', 'middle'); }
        return svg(W, yd2 + 12, P, 'One ' + (o.type === 'fixed' ? 'fixed pad with its taper' : 'tilting pad on its pivot') + ' cut along the mean circle, the collar sliding over it on a film of oil');
    }
    window.PBDRAW = { radial: radial, thrust: thrust, cut: cut };
})();
