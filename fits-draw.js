/* fits-draw.js – drawings for the Press Fit, Shrink Fit and Clamped Hub pages: the joint in section, the tolerance zones and
   interference of the fit, and the clamped hub seen end on. Shared code: calc-core.js. */
(function () {
    'use strict';
    var C = window.CORE;
    function f(v) { v = +v; return isFinite(v) ? +v.toFixed(1) : 0; }   /* a value off the page (from inputs that make no sense) draws at nought, never as NaN */
    function esc(s) { return C.esc(String(s).replace(/-?NaN|-?Infinity/g, '–')); }   /* a label from inputs that make no sense reads as a dash */
    function Pen() { this.s = ''; this.x0 = 1e9; this.y0 = 1e9; this.x1 = -1e9; this.y1 = -1e9; }
    Pen.prototype.ext = function (x, y) { if (x < this.x0) { this.x0 = x; } if (x > this.x1) { this.x1 = x; } if (y < this.y0) { this.y0 = y; } if (y > this.y1) { this.y1 = y; } };
    Pen.prototype.poly = function (pts, cls, closed, tip) {
        var me = this, d = pts.map(function (q, i) { me.ext(q[0], q[1]); return (i ? 'L' : 'M') + f(q[0]) + ' ' + f(q[1]); }).join('') + (closed ? 'Z' : '');
        this.s += '<path d="' + d + '" class="' + cls + '"' + (tip ? ' data-tip="' + esc(tip) + '"' : '') + '/>';
    };
    Pen.prototype.rect = function (x, y, w, h, cls, tip) { this.poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], cls, true, tip); };
    Pen.prototype.line = function (x1, y1, x2, y2, cls) { this.ext(x1, y1); this.ext(x2, y2); this.s += '<line x1="' + f(x1) + '" y1="' + f(y1) + '" x2="' + f(x2) + '" y2="' + f(y2) + '" class="' + cls + '"/>'; };
    Pen.prototype.circle = function (x, y, r, cls, tip) { this.ext(x - r, y - r); this.ext(x + r, y + r); this.s += '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(Math.max(0, r)) + '" class="' + cls + '"' + (tip ? ' data-tip="' + esc(tip) + '"' : '') + '/>'; };
    Pen.prototype.path = function (d, cls, box) { if (box) { this.ext(box[0], box[1]); this.ext(box[2], box[3]); } this.s += '<path d="' + d + '" class="' + cls + '"/>'; };
    Pen.prototype.text = function (x, y, t, cls, anchor, rot) {
        var w = t.length * 6.4;
        if (rot) { this.ext(x - 11, y - w / 2); this.ext(x + 3, y + w / 2); }
        else { this.ext(anchor === 'end' ? x - w : anchor === 'middle' ? x - w / 2 : x, y - 11); this.ext(anchor === 'end' ? x : anchor === 'middle' ? x + w / 2 : x + w, y + 3); }
        this.s += '<text x="' + f(x) + '" y="' + f(y) + '" class="' + cls + '"' + (anchor ? ' text-anchor="' + anchor + '"' : '') + (rot ? ' transform="rotate(-90 ' + f(x) + ' ' + f(y) + ')"' : '') + '>' + esc(t) + '</text>';
    };
    Pen.prototype.arrow = function (x1, y1, x2, y2, cls) {
        var a = Math.atan2(y2 - y1, x2 - x1), h = 6, w = 0.45;
        this.line(x1, y1, x2 - Math.cos(a) * 3, y2 - Math.sin(a) * 3, cls || 'wd-load');
        this.poly([[x2, y2], [x2 - h * Math.cos(a - w), y2 - h * Math.sin(a - w)], [x2 - h * Math.cos(a + w), y2 - h * Math.sin(a + w)]], 'wd-loadhead', true);
    };
    Pen.prototype.dimH = function (xa, xb, yFrom, y, t) { t = window.CORE.mm(t);
        var me = this, dn = y > yFrom;
        [xa, xb].forEach(function (x) { me.line(x, yFrom + (dn ? 2 : -2), x, y + (dn ? 4 : -4), 'wd-ext'); });
        this.line(xa, y, xb, y, 'wd-dim');
        [xa, xb].forEach(function (x) { me.line(x - 3.5, y + 3.5, x + 3.5, y - 3.5, 'wd-dim'); });
        this.text((xa + xb) / 2, y - 6, t, 'wd-dtxt', 'middle');
    };
    Pen.prototype.dimV = function (x, ya, yb, xFrom, t) { t = window.CORE.mm(t);
        var me = this, rt = x > xFrom;
        [ya, yb].forEach(function (y) { me.line(xFrom + (rt ? 2 : -2), y, x + (rt ? 4 : -4), y, 'wd-ext'); });
        this.line(x, ya, x, yb, 'wd-dim');
        [ya, yb].forEach(function (y) { me.line(x - 3.5, y + 3.5, x + 3.5, y - 3.5, 'wd-dim'); });
        this.text(rt ? x + 15 : x - 5, (ya + yb) / 2, t, 'wd-dtxt', 'middle', true);   /* on the outer side, clear of the part and its axis */
    };
    Pen.prototype.svg = function (label, maxW) {
        var pad = 6, x = this.x0 - pad, y = this.y0 - pad, w = this.x1 - this.x0 + 2 * pad, h = this.y1 - this.y0 + 2 * pad;
        return '<svg viewBox="' + f(x) + ' ' + f(y) + ' ' + f(w) + ' ' + f(h) + '" width="' + f(Math.min(w, maxW || w)) + '" height="' + f(Math.min(w, maxW || w) / w * h) + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + esc(label) + '">' + this.s + '</svg>';
    };
    function nl(v) { var x = C.fromSI('len', v), ax = Math.abs(x), d = C.units === 'imp' ? (ax < 10 ? 3 : 2) : (ax < 10 ? 1 : 0); return String(+x.toFixed(d)); }
    /* a size label: a string, or { t, up, lo } for a size with its deviations stacked small after it */
    function lw(L) { if (typeof L === 'string') { return window.CORE.tl(L); } var d = Math.max((L.up || '').length, (L.lo || '').length); return window.CORE.tl(L.t) + (d ? 4 + d * 5.5 : 0); }
    Pen.prototype.label = function (x, y, L, cls, anchor) {
        if (typeof L === 'string' || !L) { if (L) { this.text(x, y, L, cls, anchor); } return; }
        var w = lw(L), x0 = anchor === 'end' ? x - w : anchor === 'middle' ? x - w / 2 : x, tw = window.CORE.tl(L.t);
        this.ext(x0, y - 11); this.ext(x0 + w, y + 4);
        this.s += '<text x="' + f(x0) + '" y="' + f(y) + '" class="' + cls + '">' + esc(L.t) + '</text>';
        if (L.up || L.lo) { this.s += '<text x="' + f(x0 + tw + 4) + '" y="' + f(y - 5) + '" class="wd-dev">' + esc(L.up || '') + '</text><text x="' + f(x0 + tw + 4) + '" y="' + f(y + 4) + '" class="wd-dev">' + esc(L.lo || '') + '</text>'; }
    };
    /* a vertical dimension, its label turned to read upwards on the outer side of the line (away from the part) */
    Pen.prototype.dimVt = function (x, ya, yb, xFrom, L) { L = window.CORE.mm(L);
        var me = this, rt = x > xFrom, w = lw(L);
        [ya, yb].forEach(function (y) { me.line(xFrom + (rt ? 2 : -2), y, x + (rt ? 4 : -4), y, 'wd-ext'); });
        this.line(x, ya, x, yb, 'wd-dim');
        [ya, yb].forEach(function (y) { me.line(x - 3.5, y + 3.5, x + 3.5, y - 3.5, 'wd-dim'); });
        var keep = this.s, bx = [this.x0, this.y0, this.x1, this.y1];
        this.s = ''; this.label(0, 0, L, 'wd-dtxt', 'middle'); var inner = this.s; this.s = keep; this.x0 = bx[0]; this.y0 = bx[1]; this.x1 = bx[2]; this.y1 = bx[3];
        var lx = rt ? x + 19 : x - 9 - (L && L.lo ? 4 : 0), ly = (ya + yb) / 2;   /* the lower deviation clear of the line */
        this.ext(lx - 12, ly - w / 2); this.ext(lx + 3, ly + w / 2);
        this.s += '<g transform="translate(' + f(lx) + ' ' + f(ly) + ') rotate(-90)">' + inner + '</g>';
    };

    /* ── The two parts apart, each with only its own sizes and tolerances: the shaft from the side on the left, the hub
       cut along its axis on the right. V: d, d0 (shaft bore), D (hub outside, 0 if not a plain sleeve), L (hub length),
       lab {shaft, bore0, bore, D, L} (labels, plain or { t, up, lo }), tipShaft, tipHub ── */
    function parts(V, box) {
        var W = Math.round(Math.max(280, Math.min(520, (box && box.clientWidth) || 460))), P = new Pen();
        var r = V.d / 2, R = (V.D > 0 ? V.D : 1.9 * V.d) / 2, Ls = Math.max(0.9 * V.L, 0.8 * V.d), gap = 0.45 * V.d;
        var sc = Math.min((W - 150) / (Ls + gap + V.L), 170 / (2 * R)), x0 = 0, xs = Ls * sc, xh0 = (Ls + gap) * sc, xh1 = xh0 + V.L * sc;
        function Y(y) { return -y * sc; }
        /* the shaft, its left end square, its right end chamfered a little for pressing on */
        var ch = Math.min(0.06 * V.d, 0.2 * Ls) * sc;
        P.poly([[x0, Y(r)], [xs - ch, Y(r)], [xs, Y(r) + ch], [xs, Y(-r) - ch], [xs - ch, Y(-r)], [x0, Y(-r)]], 'wd-part', true, V.tipShaft);
        if (V.d0 > 0) { [1, -1].forEach(function (k) { P.line(x0, Y(k * V.d0 / 2), xs, Y(k * V.d0 / 2), 'wd-hidden'); }); }
        /* the hub, cut along its axis: its wall above and below the bore */
        [1, -1].forEach(function (k) { P.rect(xh0, Math.min(Y(k * r), Y(k * R)), V.L * sc, (R - r) * sc, 'fr-hub', V.tipHub); });
        P.line(x0 - 8, 0, xh1 + 8, 0, 'wd-axis');
        P.text(xs / 2, Y(r) - 10, 'Shaft', 'wd-small', 'middle');
        P.text((xh0 + xh1) / 2, Y(R) - 10, V.D > 0 ? 'Hub, cut along its axis' : 'Hub bore, cut along its axis', 'wd-small', 'middle');
        /* the shaft's sizes off its left end, the hub's off its right end, the smallest nearest the part */
        var xl = x0 - 22;
        if (V.d0 > 0) { P.dimVt(xl, Y(V.d0 / 2), Y(-V.d0 / 2), x0, V.lab.bore0); xl -= 26; }
        P.dimVt(xl, Y(r), Y(-r), x0, V.lab.shaft);
        var xr = xh1 + 22;
        P.dimVt(xr, Y(r), Y(-r), xh1, V.lab.bore); xr += 26;
        if (V.D > 0) { P.dimVt(xr, Y(R), Y(-R), xh1, V.lab.D); }
        P.dimH(xh0, xh1, Y(-R), Y(-R) + 18, V.lab.L);
        return P.svg('The shaft and the hub apart, each with its sizes and tolerances', W);
    }

    /* ── The joint in section. V: d, D, L, d0, tips ── */
    function joint(V, box) {
        var W = Math.round(Math.max(260, Math.min(460, (box.clientWidth || 420)))), P = new Pen();
        var ext = Math.max(0.45 * V.d, 0.35 * V.L), Ls = V.L + 2 * ext, sc = Math.min((W - 110) / Ls, 190 / V.D), x0 = 50, cy = 0;
        function X(x) { return x0 + (x + ext) * sc; }
        function Y(r) { return cy - r * sc; }
        var r = V.d / 2, R = V.D / 2, r0 = (V.d0 || 0) / 2;
        /* hub, top and bottom halves */
        [1, -1].forEach(function (k) { P.rect(X(0), Math.min(Y(k * r), Y(k * R)), V.L * sc, (R - r) * sc, 'fr-hub', V.tipHub); });
        /* shaft */
        P.rect(X(-ext), Y(r), Ls * sc, 2 * r * sc, 'wd-part', V.tipShaft);
        if (r0 > 0) { P.rect(X(-ext), Y(r0), Ls * sc, 2 * r0 * sc, 'fr-void', 'Bore ' + 'Ø' + nl(V.d0)); }     /* a hollow shaft: the bore is cut open in the section */
        /* contact pressure */
        var n = Math.max(3, Math.min(9, Math.round(V.L * sc / 22)));
        for (var i = 0; i <= n; i++) {
            var x = X(V.L * (i + 0.5) / (n + 1));
            P.arrow(x, Y(r) - 14, x, Y(r) - 1, 'fr-p'); P.arrow(x, Y(-r) + 14, x, Y(-r) + 1, 'fr-p');
        }
        P.line(X(-ext) - 10, cy, X(V.L + ext) + 10, cy, 'wd-axis');
        P.text(X(V.L / 2), Y(R) - 6, 'Hub', 'wd-small', 'middle');
        P.text(X(-ext), Y(-r) + 15, 'Shaft', 'wd-small');
        /* sizes: the shaft (and its bore, nearer the part) on the left, the hub on the right, the length below */
        P.dimH(X(0), X(V.L), Y(-R), Y(-R) + 18, 'L ' + nl(V.L));
        if (r0 > 0) {
            P.dimV(X(-ext) - 16, Y(r0), Y(-r0), X(-ext), 'Ø' + nl(V.d0) + ' bore');
            P.dimV(X(-ext) - 46, Y(r), Y(-r), X(-ext), 'Ø' + nl(V.d) + ' shaft');
        } else { P.dimV(X(-ext) - 18, Y(r), Y(-r), X(-ext), 'Ø' + nl(V.d) + ' shaft'); }
        P.dimV(X(V.L + ext) + 22, Y(R), Y(-R), X(V.L), 'Ø' + nl(V.D) + ' hub');
        return P.svg('The hub on the shaft in section, with the contact pressure', W);
    }

    /* ── The tolerance zones and the interference. V: ES, EI, es, ei, dMin, dMax, dReq, dAllow, hole, shaft (names), um (formatter) ── */
    function nice(lo, hi, n) {
        var span = hi - lo || Math.abs(hi) || 1, raw = span / n, mag = Math.pow(10, Math.floor(Math.log10(raw))), st = [1, 2, 2.5, 5, 10].map(function (k) { return k * mag; }).filter(function (k) { return k >= raw; })[0];
        var a = Math.floor(lo / st) * st, b = Math.ceil(hi / st) * st, out = [];
        for (var v = a; v <= b + st * 1e-6; v += st) { out.push(Math.abs(v) < st * 1e-6 ? 0 : +v.toPrecision(10)); }
        out.step = st;
        return out;
    }
    function zones(V, box) {
        var P = new Pen(), H = 200, T = 20, B = T + H, nar = box && box.clientWidth > 0 && box.clientWidth < 420;      /* on a phone the interference stands below the limits */
        var k = C.fromSI('um', 1), lo = Math.min(0, V.EI, V.ei, V.ES, V.es) * k, hi = Math.max(0, V.ES, V.es, V.EI, V.ei) * k;
        if (hi - lo < 1e-9) { hi = lo + k; }
        var t1 = nice(lo, hi, 4), y0 = t1[0], y1 = t1[t1.length - 1];
        function Y1(v) { return B - (v * k - y0) / (y1 - y0) * H; }
        var dec = function (st) { return Math.max(0, -Math.floor(Math.log10(st) + 1e-9)) + (Math.abs(st / Math.pow(10, Math.floor(Math.log10(st) + 1e-9)) - 2.5) < 1e-6 ? 1 : 0); };
        var L = 46;
        t1.forEach(function (v) { P.line(L, B - (v - y0) / (y1 - y0) * H, L + 150, B - (v - y0) / (y1 - y0) * H, v === 0 ? 'pl-zero' : 'pl-grid'); P.text(L - 4, B - (v - y0) / (y1 - y0) * H + 4, C.num(v, dec(t1.step)), 'pl-ctxt', 'end'); });
        P.rect(L + 18, Y1(V.ES), 46, Math.max(1.5, Y1(V.EI) - Y1(V.ES)), 'fr-hole', 'Hole ' + V.hole + ': ' + V.um(V.ES) + ' to ' + V.um(V.EI));
        P.rect(L + 86, Y1(V.es), 46, Math.max(1.5, Y1(V.ei) - Y1(V.es)), 'fr-shaft', 'Shaft ' + V.shaft + ': ' + V.um(V.es) + ' to ' + V.um(V.ei));
        P.text(L + 41, Math.min(Y1(V.ES), Y1(V.EI)) - 5, V.hole, 'pl-ctitle', 'middle');
        P.text(L + 109, Math.min(Y1(V.es), Y1(V.ei)) - 5, V.shaft, 'pl-ctitle', 'middle');
        P.text(L + 75, B + 18, 'Limits (' + C.unit('um') + ')', 'pl-ctxt', 'middle');
        P.text(L + 152, Y1(0) - 3, 'Ød', 'pl-ctxt', 'end');
        /* interference */
        var L2 = nar ? L : L + 220, B2 = nar ? B + H + 56 : B, top = Math.max(V.dMax, V.dAllow, V.dReq, 1e-9) * k * 1.08, bot = Math.min(0, V.dMin * k), t2 = nice(bot, Math.max(top, bot + k), 4), z0 = t2[0], z1 = t2[t2.length - 1];
        function Y2(v) { return B2 - (v * k - z0) / (z1 - z0) * H; }
        t2.forEach(function (v) { var y = B2 - (v - z0) / (z1 - z0) * H; P.line(L2, y, L2 + 130, y, v === 0 ? 'pl-zero' : 'pl-grid'); P.text(L2 - 4, y + 4, C.num(v, dec(t2.step)), 'pl-ctxt', 'end'); });
        P.rect(L2 + 40, Y2(V.dMax), 50, Math.max(1.5, Y2(V.dMin) - Y2(V.dMax)), 'fr-range', 'Interference ' + V.um(V.dMin) + ' to ' + V.um(V.dMax));
        P.line(L2, Y2(V.dReq), L2 + 130, Y2(V.dReq), 'fr-req'); P.line(L2, Y2(V.dAllow), L2 + 130, Y2(V.dAllow), 'fr-max');
        var ya = Y2(V.dAllow), yr = Y2(V.dReq), gp = 14 - Math.abs(yr - ya), ab = ya <= yr ? 1 : -1;            /* the two captions kept a line apart */
        if (gp > 0) { ya -= ab * gp / 2; yr += ab * gp / 2; }
        P.text(L2 + 132, yr + 4, 'Minimum required', 'fr-reqtxt'); P.text(L2 + 132, ya + 4, 'Maximum allowable', 'fr-maxtxt');
        var yt = Math.min(Y2(V.dMax), Y2(V.dMin)), yu = Math.max(Y2(V.dMax), Y2(V.dMin));
        P.text(L2 + 65, yu - yt > 20 ? (yt + yu) / 2 + 4 : yt - 5, V.hole + '/' + V.shaft, 'pl-ctitle', 'middle');
        P.text(L2 + 65, B2 + 18, 'Interference (' + C.unit('um') + ')', 'pl-ctxt', 'middle');
        return P.svg('The limits of hole and shaft, and the interference of the fit against the minimum required to hold the load and the maximum allowable for the strength of the parts', 520);
    }

    /* ── The clamped hub, end on. V: d, type (1 split in two, 2 slotted), i (bolts), eF, eN ── */
    /* ── The clamped hub: end on, and from above with the bolts along its length. V: d, d0, type, i, eF, eN, L, bolt (name),
       bd (thread diameter). The hub's outside is drawn in the usual proportions; the check does not use it. ── */
    function clamp(V, box) {
        var P = new Pen(), r = V.d / 2, R = 1.9 * r, L = V.L > 0 ? V.L : V.d, sc = Math.min(46 / r, 150 / L), cx = 0, cy = 0, gap = 3;   /* small enough that its figures stay readable a third of a page wide */
        function X(x) { return cx + x * sc; }
        function Y(y) { return cy - y * sc; }
        function arc(rad, from, to, step) { var out = []; for (var a = from; step > 0 ? a <= to + 1e-9 : a >= to - 1e-9; a += step) { var t = a * Math.PI / 180; out.push([X(rad * Math.cos(t)), Y(rad * Math.sin(t))]); } return out; }
        function dimHb(xa, xb, ya, yb, y, t) { t = window.CORE.mm(t);           /* a dimension below the end view, its extension lines from the points named */
            P.line(xa, ya + 2, xa, y + 4, 'wd-ext'); P.line(xb, yb + 2, xb, y + 4, 'wd-ext'); P.line(xa, y, xb, y, 'wd-dim');
            P.line(xa - 3.5, y + 3.5, xa + 3.5, y - 3.5, 'wd-dim'); P.line(xb - 3.5, y + 3.5, xb + 3.5, y - 3.5, 'wd-dim');
            var w = t.length * 6.4 + 6;
            if (Math.abs(xb - xa) >= w) { P.text((xa + xb) / 2, y - 6, t, 'wd-dtxt', 'middle'); }
            else { P.line(Math.max(xa, xb), y, Math.max(xa, xb) + 10, y, 'wd-dim'); P.text(Math.max(xa, xb) + 13, y + 4, t, 'wd-dtxt'); }
        }
        var g = gap / sc, h = 0.6 * r, th = Math.asin(h / R) * 180 / Math.PI, xa = Math.sqrt(R * R - h * h), bd = V.bd > 0 ? V.bd : 0.2 * V.d, bw = Math.max(5, bd * sc);
        var bname = V.bolt || 'bolt', boltsX = [], left, right, n;
        /* the bolt to scale in both views: a socket head cap screw, head 1.5 d across and d high, through a clearance hole
           (ISO 273, medium) in the upper part and screwed into the lower */
        var HOLES = [[3, 3.4], [4, 4.5], [5, 5.5], [6, 6.6], [8, 9], [10, 11], [12, 13.5], [14, 15.5], [16, 17.5], [18, 20], [20, 22], [22, 24], [24, 26], [27, 30], [30, 33], [33, 36], [36, 39], [39, 42], [42, 45], [45, 48], [48, 52]];
        var dh = 1.1 * bd; HOLES.forEach(function (q) { if (Math.abs(q[0] - bd) < 0.05) { dh = q[1]; } });
        var dk = 1.5 * bd, kh = bd, bwS = bd * sc, dhS = dh * sc, dkS = dk * sc, khS = kh * sc;
        function boltSide(x) {
            P.rect(x - dhS / 2, Y(h), dhS, (h - g) * sc, 'fr-void', 'Clearance hole Ø' + nl(dh));
            P.rect(x - bwS / 2, Y(h), bwS, (1.75 * h) * sc, 'fr-bolt', bname);
            [-1, 1].forEach(function (s) { P.line(x + s * (bwS / 2 - Math.min(1.2, bwS * 0.12)), Y(-g), x + s * (bwS / 2 - Math.min(1.2, bwS * 0.12)), Y(-0.75 * h), 'fr-thread'); });
            P.rect(x - dkS / 2, Y(h) - khS, dkS, khS, 'fr-bolt', bname + ' head Ø' + nl(dk));
        }
        if (V.type === 1) {
            /* two halves split across, held by bolts through lugs on each side */
            var hw = R + 0.8 * r;
            [1, -1].forEach(function (s) {
                var pts = [[X(hw), Y(s * g)], [X(hw), Y(s * h)], [X(xa), Y(s * h)]].concat(s > 0 ? arc(R, th, 180 - th, 4) : arc(R, -th, -180 + th, -4)).concat([[X(-xa), Y(s * h)], [X(-hw), Y(s * h)], [X(-hw), Y(s * g)]]);
                P.poly(pts, 'fr-hub', true, 'Hub half');
            });
            [1, -1].forEach(function (s) { var bx = X(s * (R + 0.4 * r)); boltSide(bx); boltsX.push(bx); });
            left = -hw; right = hw; n = Math.max(1, Math.round(V.i / 2));
        } else {
            /* one piece slotted on one side, pulled closed by bolts across the slot; it bends about the side opposite */
            var eN = V.eN > 0 ? V.eN : 0.6 * r * 2, ex = (V.eF > 0 ? V.eF : 1.2 * V.d) - eN, arm = Math.max(ex + 0.45 * r + bd / 2, R + 0.3 * r);
            var pts2 = [[X(arm), Y(g)], [X(arm), Y(h)], [X(xa), Y(h)]].concat(arc(R, th, 360 - th, 4)).concat([[X(xa), Y(-h)], [X(arm), Y(-h)], [X(arm), Y(-g)], [X(0), Y(-g)], [X(0), Y(g)]]);
            P.poly(pts2, 'fr-hub', true, 'Hub, slotted');
            boltSide(X(ex)); boltsX.push(X(ex));
            P.circle(X(-eN), Y(0), 3.5, 'fr-hinge', 'The hub bends about this side');
            left = -R; right = arm; n = Math.max(1, V.i);
        }
        P.circle(X(0), Y(0), r * sc, 'wd-part', 'Shaft');
        if (V.d0 > 0) { P.circle(X(0), Y(0), V.d0 / 2 * sc, 'fr-void', 'Bore Ø' + nl(V.d0)); }
        P.line(X(left) - 8, Y(0), X(right) + 8, Y(0), 'wd-axis'); P.line(X(0), Y(R) - 8, X(0), Y(-R) + 8, 'wd-axis');
        /* the bolt named beside the first one */
        var bx0 = Math.max.apply(null, boltsX), byTop = Y(h) - khS;
        P.line(bx0 + dkS / 2, byTop + 2, bx0 + dkS / 2 + 14, byTop - 12, 'wd-ext');
        P.text(bx0 + dkS / 2 + 16, byTop - 14, V.i + ' × ' + bname + (V.type === 1 ? ', ' + n + ' each side' : ''), 'wd-dtxt');
        var lx = Math.max(X(right), bx0 + dkS / 2) + 14;   /* the notes clear of the lug */
        P.line(bx0 + dhS / 2, Y((h + g) / 2), lx, Y((h + g) / 2), 'wd-ext');
        P.text(lx + 3, Y((h + g) / 2) + 4, 'Ø' + nl(dh) + ' ' + C.unit('len') + ' clearance hole', 'wd-dtxt');
        P.line(bx0 + bwS / 2, Y(-0.45 * h), lx, Y(-0.45 * h), 'wd-ext');
        P.text(lx + 3, Y(-0.45 * h) + 4, 'Thread ' + bname, 'wd-dtxt');
        /* sizes below the end view: the bolt centres, and for the slotted hub the arms of the lever */
        /* stacked with the shortest nearest the view and the longest furthest out, so no figure sits on another's lines */
        /* the shaft and the bore are dimensioned on the drawing of the parts apart, with their tolerances */
        var yb = Y(-R) + 20, dl = [];
        if (V.type === 1 && boltsX.length > 1) { dl.push([Math.min.apply(null, boltsX), Math.max.apply(null, boltsX), Y(-h), Y(-h), nl((Math.max.apply(null, boltsX) - Math.min.apply(null, boltsX)) / sc) + ' bolt centres', (Math.max.apply(null, boltsX) - Math.min.apply(null, boltsX)) / sc]); }
        if (V.type !== 1) {
            dl.push([X(-eN), X(0), Y(0), Y(0), 'eN ' + nl(eN), eN]);
            dl.push([X(-eN), X(ex), Y(0), Y(-h), 'eF ' + nl(eN + ex), eN + ex]);
        }
        dl.sort(function (p, q) { return p[5] - q[5]; }).forEach(function (q) { dimHb(q[0], q[1], q[2], q[3], yb, q[4]); yb += 20; });
        /* from above: the hub's length with the bolts along it, evenly spaced, drawn above the end view on the same scale */
        var ov = Math.min(0.35 * L, r, 16 / sc), zt = Y(R) - 44 - (L + ov) * sc, Z = function (z) { return zt + z * sc; };
        P.rect(X(-r), Z(-ov), 2 * r * sc, (L + 2 * ov) * sc, 'wd-part', 'Shaft');
        P.rect(X(left), Z(0), (right - left) * sc, L * sc, 'fr-hub', 'Hub, ' + nl(L) + ' long');
        [-r, r].forEach(function (x) { P.line(X(x), Z(0), X(x), Z(L), 'wd-hidden'); });
        if (V.type === 1) { [-xa, xa].forEach(function (x) { P.line(X(x), Z(0), X(x), Z(L), 'fr-edge'); }); }
        P.line(X(0), Z(-ov) - 8, X(0), Z(L + ov) + 8, 'wd-axis');
        var zs = [];
        for (var k = 0; k < n; k++) { zs.push(L * (k + 0.5) / n); }
        boltsX.forEach(function (bx) { zs.forEach(function (z) {
            P.circle(bx, Z(z), dkS / 2, 'fr-bolt', bname + ' head Ø' + nl(dk));
            P.circle(bx, Z(z), dhS / 2, 'fr-hidhole');
            var sa = 0.375 * bwS / Math.cos(Math.PI / 6), hx = [];   /* the hexagon socket, 0.75 d across the flats */
            for (var q = 0; q < 6; q++) { var aq = Math.PI / 6 + q * Math.PI / 3; hx.push([bx + sa * Math.cos(aq), Z(z) + sa * Math.sin(aq)]); }
            P.poly(hx, 'fr-socket', true);
        }); });
        /* the head named on the first bolt from above */
        var hz = Z(zs[0]);
        P.line(bxr0() + dkS / 2 * 0.7, hz - dkS / 2 * 0.7, bxr0() + dkS / 2 + 10, hz - dkS / 2 - 10, 'wd-ext');
        function bxr0() { return Math.min.apply(null, boltsX); }
        /* the length on the left, the bolt spacing along it on the right */
        var xl = X(left) - 16;
        P.line(X(left) - 2, Z(0), xl - 4, Z(0), 'wd-ext'); P.line(X(left) - 2, Z(L), xl - 4, Z(L), 'wd-ext'); P.line(xl, Z(0), xl, Z(L), 'wd-dim');
        P.line(xl - 3.5, Z(0) + 3.5, xl + 3.5, Z(0) - 3.5, 'wd-dim'); P.line(xl - 3.5, Z(L) + 3.5, xl + 3.5, Z(L) - 3.5, 'wd-dim');
        P.text(xl - 5, (Z(0) + Z(L)) / 2, window.CORE.mm('L ' + nl(L)), 'wd-dtxt', 'middle', true);
        var xr = X(right) + 16, stops = [0].concat(zs, [L]), bxr = Math.max.apply(null, boltsX);
        stops.forEach(function (z, i) { var from = i === 0 || i === stops.length - 1 ? X(right) + 2 : bxr + dkS / 2 + 2; P.line(from, Z(z), xr + 4, Z(z), 'wd-ext'); P.line(xr - 3.5, Z(z) + 3.5, xr + 3.5, Z(z) - 3.5, 'wd-dim'); });
        P.line(xr, Z(0), xr, Z(L), 'wd-dim');
        for (var j = 1; j < stops.length; j++) {
            var zm = (Z(stops[j - 1]) + Z(stops[j])) / 2, t = window.CORE.mm(nl(stops[j] - stops[j - 1]));
            P.text(xr + 6, zm + 4, t, 'wd-dtxt');
        }
        /* the names of the views at their left, clear of the centre line down the middle */
        P.text(X(left), Z(-ov) - 10, 'From above', 'wd-small', 'start');
        P.text(X(left), yb + 2, 'End on', 'wd-small', 'start');
        return P.svg('The clamped hub seen from above and end on, with its bolts and sizes', 420);
    }
    /* ── The preload per bolt: the range that holds and does not crush, the chosen preload, and what the bolt can carry ── */
    function preload(V, box) {
        var P = new Pen(), W = 300, L = 10, Hh = 26, top = Math.max(V.max, V.F0, V.cap || 0) * 1.15, k = W / top;
        function X(v) { return L + v * k; }
        P.rect(X(0), 12, W, Hh, 'fr-track');
        if (V.max > V.min) { P.rect(X(V.min), 12, (V.max - V.min) * k, Hh, 'fr-range', 'Prevents slip without crushing: ' + V.fmt(V.min) + ' to ' + V.fmt(V.max)); }
        else { P.rect(X(V.max), 12, Math.max(2, (V.min - V.max) * k), Hh, 'fr-gap', 'No preload prevents slip without crushing'); }
        if (V.cap > 0) { P.line(X(V.cap), 6, X(V.cap), 44, 'fr-max'); P.text(X(V.cap), 58, 'Bolt limit ' + V.fmt(V.cap), 'fr-maxtxt', V.cap > top * 0.7 ? 'end' : 'middle'); }
        P.line(X(V.F0), 8, X(V.F0), 42, 'fr-mark'); P.poly([[X(V.F0) - 5, 3], [X(V.F0) + 5, 3], [X(V.F0), 9]], 'fr-markhead', true);
        P.text(X(V.min), 58 + (V.cap > 0 ? 16 : 0), 'Holds from ' + V.fmt(V.min), 'pl-ctxt', 'start');
        P.text(X(V.max), 74 + (V.cap > 0 ? 16 : 0), 'Crushes above ' + V.fmt(V.max), 'pl-ctxt', 'end');
        P.text(X(V.F0), 0, V.fmt(V.F0), 'fr-marktxt', 'middle');
        return P.svg('The preload per bolt against the range that prevents slip without crushing', 340);
    }
    window.FRICDRAW = { joint: joint, zones: zones, clamp: clamp, preload: preload, parts: parts };
})();
