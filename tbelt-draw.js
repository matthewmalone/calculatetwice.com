/* tbelt-draw.js – timing belt drawings shared by the Timing Belt Drive and Timing Belt Sizes pages: the tooth profiles, and the belt teeth
   laid flat in the pulley grooves. Sizes in mm; the text in the reader's units, through calc-core.js. */
(function () {
    'use strict';
    var C = window.CORE;
    if (!C) { return; }
    var esc = C.esc, num = C.num, show = C.show;
    function f(v) { return +v.toFixed(1); }
    /* ── Tooth profiles, in mm: x along the belt from the tooth centre line, y down from the land line into the groove ──
       Trapezoidal teeth: the ISO 5296 belt tooth (2β, s, ht, root and tip radii) in the ISO 5294 straight-sided groove
       (bottom width, depth, 2φ, bottom and tip radii). HTD: the ISO 13050 H profile, flanks of radius R = 0.324p with
       centres 0.011p either side of the tooth centre line, and a root radius of 0.095p. GT2 and STD: the makers do not
       publish the outline, so a typical rounded tooth is drawn from the tooth height and width in the belt data. */
    var TRAP = { MXL: [40, 1.14, 0.51, 0.13, 0.13, 0.84, 0.69, 40, 0.25, 0.13], XXL: [50, 1.73, 0.76, 0.2, 0.3, 0.96, 0.84, 50, 0.35, 0.3],
        XL: [50, 2.57, 1.27, 0.38, 0.38, 1.32, 1.65, 50, 0.41, 0.64], L: [40, 4.65, 1.91, 0.51, 0.51, 3.05, 2.67, 40, 1.19, 1.17],
        H: [40, 6.12, 2.29, 1.02, 1.02, 4.19, 3.05, 40, 1.6, 1.6], XH: [40, 12.57, 6.35, 1.57, 1.19, 7.9, 7.14, 40, 1.98, 2.39],
        XXH: [40, 19.05, 9.53, 2.29, 1.52, 12.17, 10.31, 40, 3.96, 3.18] };
    /* a polyline with its corners rounded; R[i] is the radius at corner i */
    function roundPath(P, R, nSeg) {
        var out = [P[0]], i, k;
        for (i = 1; i < P.length - 1; i++) {
            var a = P[i - 1], b = P[i], c = P[i + 1], r = R[i];
            var l1 = Math.hypot(a[0] - b[0], a[1] - b[1]), l2 = Math.hypot(c[0] - b[0], c[1] - b[1]);
            var u1 = [(a[0] - b[0]) / l1, (a[1] - b[1]) / l1], u2 = [(c[0] - b[0]) / l2, (c[1] - b[1]) / l2];
            var th = Math.acos(Math.max(-1, Math.min(1, u1[0] * u2[0] + u1[1] * u2[1])));
            if (!(r > 0) || th > Math.PI - 1e-6) { out.push(b); continue; }
            var d = r / Math.tan(th / 2), dm = 0.5 * Math.min(l1, l2);
            if (d > dm) { r *= dm / d; d = dm; }
            var p1 = [b[0] + u1[0] * d, b[1] + u1[1] * d], p2 = [b[0] + u2[0] * d, b[1] + u2[1] * d];
            var bx = u1[0] + u2[0], by = u1[1] + u2[1], bl = Math.hypot(bx, by), hc = r / Math.sin(th / 2), cc = [b[0] + bx / bl * hc, b[1] + by / bl * hc];
            var a0 = Math.atan2(p1[1] - cc[1], p1[0] - cc[0]), da = Math.atan2(p2[1] - cc[1], p2[0] - cc[0]) - a0;
            while (da > Math.PI) { da -= 2 * Math.PI; } while (da < -Math.PI) { da += 2 * Math.PI; }
            for (k = 0; k <= nSeg; k++) { out.push([cc[0] + r * Math.cos(a0 + da * k / nSeg), cc[1] + r * Math.sin(a0 + da * k / nSeg)]); }
        }
        out.push(P[P.length - 1]);
        return out;
    }
    /* a rounded tooth (or groove): flanks of radius R centred at (±X, ht − R), met by fillets of radius r from the land
       line y = 0; the fillets shrink if the tooth would reach further than lim from its centre line */
    function bump(X, R, ht, r, lim, nF, nA) {
        var Y = ht - R, pts = [], k, i;
        function reach(rr) { return X + Math.sqrt(Math.max(0, (R + rr) * (R + rr) - (rr - Y) * (rr - Y))); }
        if (reach(r) > lim) { var lo = 0, hi = r; for (i = 0; i < 30; i++) { var m = (lo + hi) / 2; if (reach(m) > lim) { hi = m; } else { lo = m; } } r = lo; }
        var xc = -reach(r), tx = -X + R * (xc + X) / (R + r), ty = Y + R * (r - Y) / (R + r);
        var f0 = -Math.PI / 2, f1 = Math.atan2(ty - r, tx - xc), g0 = Math.atan2(ty - Y, tx + X), g1 = Math.PI / 2;
        if (g0 < g1) { g0 += 2 * Math.PI; }
        for (k = 0; k <= nF; k++) { var a = f0 + (f1 - f0) * k / nF; pts.push([xc + r * Math.cos(a), r + r * Math.sin(a)]); }
        for (k = 1; k <= nA; k++) { var b = g0 + (g1 - g0) * k / nA; pts.push([-X + R * Math.cos(b), Y + R * Math.sin(b)]); }
        return pts.concat(pts.slice().reverse().map(function (q) { return [-q[0], q[1]]; }));
    }
    function profile(t) {
        var p = t.p, o = { p: p, hs: t.h, u: t.u }, tr = (t.kind === 'trap' || t.kind === 'mxl') && TRAP[t.name];
        if (tr) {
            var tb = Math.tan(tr[0] * Math.PI / 360), tf = Math.tan(tr[7] * Math.PI / 360), s = tr[1], ht = tr[2], bw = tr[5], hg = tr[6], gt = bw + 2 * hg * tf;
            o.kind = 'trap'; o.ht = ht; o.s = s; o.ang = tr[0]; o.hg = hg; o.tipX = s / 2 - ht * tb;
            o.tooth = function (n) { return roundPath([[-p / 2, 0], [-s / 2, 0], [-o.tipX, ht], [o.tipX, ht], [s / 2, 0], [p / 2, 0]], [0, tr[3], tr[4], tr[4], tr[3], 0], n); };
            o.groove = function (n) { return roundPath([[-p / 2, 0], [-gt / 2, 0], [-bw / 2, hg], [bw / 2, hg], [gt / 2, 0], [p / 2, 0]], [0, tr[9], tr[8], tr[8], tr[9], 0], n); };
        } else {
            var htd = /HTD/.test(t.name), std = /STD/.test(t.name), h2 = t.gh, X, Rf;
            if (htd) { Rf = 0.324 * p; X = 0.011 * p; }
            else { var a = Math.min(t.gl, 0.68 * p) / 2; X = (std ? 0.35 : 0.15) * a; Rf = ((a - X) * (a - X) + h2 * h2) / (2 * h2); }
            Rf = Math.max(Rf, h2 / 2);
            var cg = 0.015 * p;
            o.kind = htd ? 'htd' : std ? 'std' : 'gt'; o.ht = h2; o.R = Rf; o.tipX = X; o.hg = h2 + 2 * cg;
            o.s = 2 * (X + Math.sqrt(Math.max(0, Rf * Rf - (h2 - Rf) * (h2 - Rf))));
            o.tooth = function (n) { return [[-p / 2, 0]].concat(bump(X, Rf, h2, 0.095 * p, 0.47 * p, n, 2 * n), [[p / 2, 0]]); };
            o.groove = function (n) { return [[-p / 2, 0]].concat(bump(X, Rf + cg, h2 + 2 * cg, 0.1 * p, 0.48 * p, n, 2 * n), [[p / 2, 0]]); };
        }
        o.hb = Math.max(o.hs - o.ht, 0.2 * o.hs);
        return o;
    }
    function profName(pf) {
        return pf.kind === 'trap' ? 'Trapezoidal teeth, ' + num(pf.ang, 0) + '° included angle' : pf.kind === 'htd' ? 'HTD teeth, flanks of radius ' + show('len', pf.R, C.units === 'imp' ? 3 : 2)
            : (pf.kind === 'std' ? 'STD' : 'GT2') + ' teeth, typical shape';
    }
    function tick(x, y) { return '<line x1="' + f(x - 3.5) + '" y1="' + f(y + 3.5) + '" x2="' + f(x + 3.5) + '" y2="' + f(y - 3.5) + '" class="cd-dim"/>'; }
    function ln(xa, ya, xb, yb, cls) { return '<line x1="' + f(xa) + '" y1="' + f(ya) + '" x2="' + f(xb) + '" y2="' + f(yb) + '" class="' + cls + '"/>'; }
    function poly(pts, cls) { return '<polygon points="' + pts.map(function (q) { return f(q[0]) + ',' + f(q[1]); }).join(' ') + '" class="' + cls + '"/>'; }

    /* ── Belt teeth in the pulley grooves, laid out flat, with the tooth dimensions. opt: W (px), label (the first line under it) ── */
    function teeth(t, opt) {
        var Wd = opt.W, pf = profile(t), p = pf.p, n = 3;
        var Dm = function (v) { return show('len', v, C.units === 'imp' ? 3 : 2); };
        var tH = 'ht ' + Dm(pf.ht), tS = 'hs ' + Dm(pf.hs), mL = 30, mR = 32;                   /* the side dimensions read upwards */
        var x0 = -0.25 * p, xe = n * p + 0.25 * p, span = xe - x0, hb = pf.hs - pf.ht, rim = pf.hg + 0.3 * p;
        var sc = Math.min((Wd - mL - mR) / span, 200 / (hb + rim)), ox = mL + ((Wd - mL - mR) - span * sc) / 2, oy = 34 + hb * sc;
        var X = function (x) { return ox + (x - x0) * sc; }, Y = function (y) { return oy + y * sc; };
        var GR = pf.groove(6).slice(1, -1), TO = pf.tooth(6).slice(1, -1), k;
        /* the pulley rim, its grooves cut from the tip line y = 0 */
        var pts = [[x0, 0]];
        for (k = 0; k < n; k++) { var c = (k + 0.5) * p; pts = pts.concat(GR.map(function (q) { return [c + q[0], q[1]]; })); }
        pts.push([xe, 0], [xe, rim], [x0, rim]);
        var Hh = Y(rim) + 12, o = '<svg viewBox="0 0 ' + Wd + ' ' + f(Hh) + '" width="' + Wd + '" height="' + f(Hh) + '" xmlns="http://www.w3.org/2000/svg">';
        o += poly(pts.map(function (q) { return [X(q[0]), Y(q[1])]; }), 'cd-body');
        /* the belt: its back hb above the tips, the teeth down into the grooves */
        var bp = [[x0, -hb], [xe, -hb], [xe, 0]];
        for (k = n - 1; k >= 0; k--) { var cc = (k + 0.5) * p; bp = bp.concat(TO.slice().reverse().map(function (q) { return [cc + q[0], q[1]]; })); }
        bp.push([x0, 0]);
        o += poly(bp.map(function (q) { return [X(q[0]), Y(q[1])]; }), 'vb-beltsec');
        /* pitch line: u outside the tips */
        o += ln(X(x0), Y(-t.u), X(xe), Y(-t.u), 'cd-pitch');
        function hdim(xa, xb, y, text, yfrom) {
            var s = ln(xa, yfrom, xa, y - 4, 'cd-ext') + ln(xb, yfrom, xb, y - 4, 'cd-ext') + ln(xa, y, xb, y, 'cd-dim') + tick(xa, y) + tick(xb, y);
            return s + '<text x="' + f((xa + xb) / 2) + '" y="' + f(y - 5) + '" text-anchor="middle" class="cd-t cd-ts cd-bg">' + text + '</text>';
        }
        function vdim(ya, yb, x, text, xa, xb, left) {
            var e = left ? -3 : 3, s = ln(xa, ya, x + e, ya, 'cd-ext') + ln(xb, yb, x + e, yb, 'cd-ext') + ln(x, ya, x, yb, 'cd-dim') + tick(x, ya) + tick(x, yb);
            var tx = left ? x - 7 : x + 15, ty = (ya + yb) / 2;             /* the turned figure clear of the extension lines' ends */
            return s + '<text x="' + f(tx) + '" y="' + f(ty) + '" text-anchor="middle" transform="rotate(-90 ' + f(tx) + ' ' + f(ty) + ')" class="cd-t cd-ts cd-bg">' + text + '</text>';
        }
        var yRow = Y(-hb) - 16;
        o += hdim(X(0.5 * p), X(1.5 * p), yRow, 'p ' + Dm(p), Y(-hb) - 2);                                 /* pitch, centre to centre */
        if (pf.kind === 'trap') { o += hdim(X(2.5 * p - pf.s / 2), X(2.5 * p + pf.s / 2), yRow, 's ' + Dm(pf.s), Y(0)); }   /* tooth width at its root */
        o += vdim(Y(0), Y(pf.ht), X(x0) - 10, tH, X(x0), X(0.5 * p - pf.tipX), true);                       /* tooth height, land to tip */
        o += vdim(Y(-hb), Y(pf.ht), X(xe) + 9, tS, X(xe), X(2.5 * p + pf.tipX), false);                   /* belt thickness, back to tip */
        return o + '</svg>';
    }
    window.TBDRAW = { profile: profile, profName: profName, teeth: teeth };
})();
