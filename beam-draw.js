/* beam-draw.js – drawings for the Beam Deflection page: the beam to scale along its length with its supports, loads and the enlarged
   deflected shape; the chart of any value along the beam; and the cross-section with its bending axis. Shared code: calc-core.js. */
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
    /* several closed rings in one path, the inner ones as holes */
    Pen.prototype.rings = function (rings, cls, tip) {
        var me = this, d = rings.map(function (r) { return r.map(function (q, i) { me.ext(q[0], q[1]); return (i ? 'L' : 'M') + f(q[0]) + ' ' + f(q[1]); }).join('') + 'Z'; }).join('');
        this.s += '<path d="' + d + '" class="' + cls + '" fill-rule="evenodd"' + (tip ? ' data-tip="' + esc(tip) + '"' : '') + '/>';
    };
    Pen.prototype.path = function (d, cls, box, tip) { if (box) { this.ext(box[0], box[1]); this.ext(box[2], box[3]); } this.s += '<path d="' + d + '" class="' + cls + '"' + (tip ? ' data-tip="' + esc(tip) + '"' : '') + '/>'; };
    Pen.prototype.rect = function (x, y, w, h, cls, tip) { this.poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], cls, true, tip); };
    Pen.prototype.line = function (x1, y1, x2, y2, cls) { this.ext(x1, y1); this.ext(x2, y2); this.s += '<line x1="' + f(x1) + '" y1="' + f(y1) + '" x2="' + f(x2) + '" y2="' + f(y2) + '" class="' + cls + '"/>'; };
    Pen.prototype.circle = function (x, y, r, cls, tip) { this.ext(x - r, y - r); this.ext(x + r, y + r); this.s += '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(Math.max(0, r)) + '" class="' + cls + '"' + (tip ? ' data-tip="' + esc(tip) + '"' : '') + '/>'; };
    Pen.prototype.text = function (x, y, t, cls, anchor) {
        var w = t.length * 6.4;
        this.ext(anchor === 'end' ? x - w : anchor === 'middle' ? x - w / 2 : x, y - 11); this.ext(anchor === 'end' ? x : anchor === 'middle' ? x + w / 2 : x + w, y + 3);
        this.s += '<text x="' + f(x) + '" y="' + f(y) + '" class="' + cls + '"' + (anchor ? ' text-anchor="' + anchor + '"' : '') + '>' + esc(t) + '</text>';
    };
    Pen.prototype.arrow = function (x1, y1, x2, y2, tip, cls) {
        var a = Math.atan2(y2 - y1, x2 - x1), h = 7, w = 0.42;
        this.line(x1, y1, x2 - Math.cos(a) * 3, y2 - Math.sin(a) * 3, cls || 'wd-load');
        this.poly([[x2, y2], [x2 - h * Math.cos(a - w), y2 - h * Math.sin(a - w)], [x2 - h * Math.cos(a + w), y2 - h * Math.sin(a + w)]], 'wd-loadhead', true, tip);
    };
    Pen.prototype.dimH = function (xa, xb, yFrom, yAt, t) { t = window.CORE.mm(t);
        var me = this, y = yAt;
        [xa, xb].forEach(function (x) { me.line(x, yFrom + (y > yFrom ? 2 : -2), x, y + (y > yFrom ? 4 : -4), 'wd-ext'); });
        this.line(xa, y, xb, y, 'wd-dim');
        [xa, xb].forEach(function (x) { me.line(x - 3.5, y + 3.5, x + 3.5, y - 3.5, 'wd-dim'); });
        if (t) { this.text((xa + xb) / 2, y - 6, t, 'wd-dtxt', 'middle'); }
    };
    Pen.prototype.dimV = function (ya, yb, xFrom, xAt, t) { t = window.CORE.mm(t);
        var me = this, x = xAt;
        [ya, yb].forEach(function (y) { me.line(xFrom + (x > xFrom ? 2 : -2), y, x + (x > xFrom ? 4 : -4), y, 'wd-ext'); });
        this.line(x, ya, x, yb, 'wd-dim');
        [ya, yb].forEach(function (y) { me.line(x - 3.5, y + 3.5, x + 3.5, y - 3.5, 'wd-dim'); });
        if (t) { this.text(x + 6, (ya + yb) / 2 + 4, t, 'wd-dtxt'); }
    };
    Pen.prototype.svg = function (label, maxW) {
        var pad = 6, x = this.x0 - pad, y = this.y0 - pad, w = this.x1 - this.x0 + 2 * pad, h = this.y1 - this.y0 + 2 * pad;
        return '<svg viewBox="' + f(x) + ' ' + f(y) + ' ' + f(w) + ' ' + f(h) + '" width="' + f(Math.min(w, maxW || w)) + '" height="' + f(Math.min(w, maxW || w) / w * h) + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + esc(label) + '">' + this.s + '</svg>';
    };

    /* the svg at a fixed width, so the beam and the charts below it share one scale along x */
    Pen.prototype.svgW = function (label, W) {
        var pad = 6, y = this.y0 - pad, h = this.y1 - this.y0 + 2 * pad;
        return '<svg viewBox="0 ' + f(y) + ' ' + W + ' ' + f(h) + '" width="' + W + '" height="' + f(h) + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + esc(label) + '">' + this.s + '</svg>';
    };
    /* the plot area along x, shared by the beam and the charts */
    function frame(box) { var W = Math.round(Math.max(300, box.clientWidth || 700)); return { W: W, XL: W < 480 ? 54 : 64, XR: W - (W < 480 ? 46 : 58) }; }

    /* ── The beam. V: bnd [field ends], ends [left, right] (1 free, 2 simple, 3 fixed), q [per field], F [{x, F, tip}],
       M [{x, M, tip}], R [{x, fix, tip}], defl [[x, y]], fmt {force, moment, fline, len, lenBare}; fr from frame() ── */
    function beam(V, fr) {
        var W = fr.W, P = new Pen();
        var n = V.bnd.length - 1, Lt = V.bnd[n], x0 = fr.XL, sc = (fr.XR - fr.XL) / Lt, hb = 12, top = 0, bot = hb, cy = hb / 2;
        function X(x) { return x0 + x * sc; }
        function clampX(x, w) { return Math.max(w / 2 + 2, Math.min(W - w / 2 - 2, x)); }
        /* the beam, and each field faintly marked */
        P.rect(X(0), top, Lt * sc, hb, 'wd-part', 'The beam, ' + V.fmt.len(Lt) + ' long');
        for (var i = 1; i < n; i++) { P.line(X(V.bnd[i]), top + 1, X(V.bnd[i]), bot - 1, 'wd-hidden'); }
        /* supports */
        var k = 0, pinDone = false;
        function simple(x, lab, tip) {
            var xx = X(x), pin = !pinDone;
            pinDone = true;
            P.poly([[xx, bot], [xx - 8, bot + 13], [xx + 8, bot + 13]], 'pl-sup', true, tip);
            if (pin) { P.line(xx - 12, bot + 13, xx + 12, bot + 13, 'pl-ground'); for (var j = -12; j < 12; j += 5) { P.line(xx + j, bot + 17.5, xx + j + 4, bot + 13, 'pl-hatch'); } }
            else { P.circle(xx - 4.5, bot + 16.5, 3, 'pl-roller'); P.circle(xx + 4.5, bot + 16.5, 3, 'pl-roller'); P.line(xx - 12, bot + 20, xx + 12, bot + 20, 'pl-ground'); }
            P.text(xx + 7, bot + 34, lab, 'wd-dtxt', 'start');   /* beside the extension line that runs down from the support */
        }
        function wall(x, side, lab, tip) {
            var xx = X(x), w = 9, s = side < 0 ? -1 : 1;
            P.rect(side < 0 ? xx - w : xx, top - 16, w, hb + 32, 'pl-wall', tip);
            for (var y = top - 16; y < bot + 16; y += 6) { P.line(xx + s * w, y + 6, xx + s * (w - 7), y, 'pl-hatch'); }
            P.line(xx, top - 16, xx, bot + 16, 'pl-ground');
            P.text(xx + s * (w + 4), bot + 34, lab, 'wd-dtxt', side < 0 ? 'end' : 'start');
        }
        V.R.forEach(function (r) {
            k++;
            var lab = 'R' + k;
            if (r.fix) { wall(r.x, r.x < Lt / 2 ? -1 : 1, lab, r.tip); } else { simple(r.x, lab, r.tip); }
        });
        /* the deflected shape, enlarged */
        if (V.defl && V.defl.length) {
            var ym = Math.max.apply(null, V.defl.map(function (q) { return Math.abs(q[1]); }));
            if (ym > 0) { P.poly(V.defl.map(function (q) { return [X(q[0]), cy - q[1] / ym * 24]; }), 'pl-defl'); P.ext(X(0), cy + 26); }
        }
        /* spread loads, above the beam */
        var hi = top, qy = top - 30, labs = [];
        V.q.forEach(function (q, i) {
            if (!q) { return; }
            var a = V.bnd[i], b = V.bnd[i + 1], m = Math.max(2, Math.round((b - a) * sc / 14)), up = q < 0;
            for (var j = 0; j <= m; j++) {
                var xx = X(a + (b - a) * j / m);
                if (up) { P.arrow(xx, top - 3, xx, qy + 4); } else { P.arrow(xx, qy, xx, top - 3); }
            }
            P.line(X(a), qy, X(b), qy, 'pl-ptop');
            labs.push({ x: X((a + b) / 2), y: qy - 6, t: 'q' + (i + 1) + ' ' + V.fmt.fline(q), lead: false });
            hi = Math.min(hi, qy);
        });
        /* point forces: down from above, up from below; a load between the ends of a field named with its distance from the left end */
        function atX(x) { return V.bnd.some(function (b) { return Math.abs(b - x) < 1e-6 * Math.max(1, Lt); }) ? '' : ' at x ' + V.fmt.lenBare(x); }
        V.F.forEach(function (p, i) {
            if (!p.F) { return; }
            var xx = X(p.x);
            if (p.F > 0) { var ya = Math.min(hi, top) - (hi < top ? 6 : 0); P.arrow(xx, ya - 34, xx, top - 2, p.tip); labs.push({ x: xx, y: ya - 40, t: 'F' + (i + 1) + ' ' + V.fmt.force(p.F) + atX(p.x), lead: true, ly: ya - 34 }); }
            else { P.arrow(xx, bot + 40, xx, bot + 2, p.tip); labs.push({ x: xx, y: Math.min(hi, top) - 12, t: 'F' + (i + 1) + ' ' + V.fmt.force(p.F) + atX(p.x), lead: true, ly: top }); }
        });
        /* point moments: a curl round the point, clockwise when positive */
        V.M.forEach(function (p, i) {
            if (!p.M) { return; }
            var xx = X(p.x), r = 15, cw = p.M > 0;
            P.path('M' + f(xx - r) + ' ' + f(cy) + ' A ' + r + ' ' + r + ' 0 1 1 ' + f(xx + r * 0.71) + ' ' + f(cy + r * 0.71), 'sh-torque', [xx - r, cy - r, xx + r, cy + r], p.tip);
            if (cw) { P.poly([[xx + r * 0.71, cy + r * 0.71], [xx + r * 0.71 + 1, cy + r * 0.71 - 8], [xx + r * 0.71 - 7, cy + r * 0.71 - 1]], 'sh-torquehead', true, p.tip); }
            else { P.poly([[xx - r, cy], [xx - r - 4, cy - 7], [xx - r + 4, cy - 7]], 'sh-torquehead', true, p.tip); }
            labs.push({ x: xx, y: Math.min(hi, top) - 12, t: 'M' + (i + 1) + ' ' + V.fmt.moment(p.M) + atX(p.x), lead: true, ly: cy - r });
        });
        /* labels in rows above, kept on the drawing and nudged apart */
        labs.sort(function (a, b) { return a.x - b.x; });
        var rows = [];
        labs.forEach(function (l) {
            var w = l.t.length * 6.2, lx = clampX(l.x, w), row = 0;
            while (rows[row] !== undefined && rows[row] > lx - w / 2 - 6) { row++; }
            rows[row] = lx + w / 2;
            var y = Math.min(l.y, hi - 10) - row * 15;
            if (l.lead && l.ly - y > 18) { P.line(l.x, y + 4, l.x, l.ly - 2, 'sh-leader'); }
            P.text(lx, y, l.t, 'sh-ltxt', 'middle');
        });
        /* field lengths and the whole */
        /* the figure of a span: with its unit where it fits, the number alone in a short span, none in a very short one */
        function spanTxt(t, w) { return C.tl(C.mm(t)) + 4 <= w ? t : C.tl(C.mm(t)) - 20 <= w ? '\u2060' + t : ''; }
        var yd = bot + 58;
        for (i = 0; i < n; i++) { P.dimH(X(V.bnd[i]), X(V.bnd[i + 1]), bot + 22, yd, spanTxt(V.fmt.lenBare(V.bnd[i + 1] - V.bnd[i]), (V.bnd[i + 1] - V.bnd[i]) * sc)); }
        if (n > 1) { P.dimH(X(0), X(Lt), bot + 22, yd + 22, V.fmt.lenBare(Lt)); }
        return P.svgW('The beam along its length, with its supports and loads', W);
    }

    /* ── Charts along the beam, on the beam's own scale along x. o: pts [[x, v]], xmax, name, unit, marks [[x, label]],
       at [x, v, tip], lim (± line) and limName, segs [[x0, x1, v]] (± line over part of the beam) and segName,
       right {k, unit} (a second scale, v × k), xTitle (under the last chart only) ── */
    function nice(lo, hi, n) {
        var span = hi - lo || Math.abs(hi) || 1, raw = span / n, mag = Math.pow(10, Math.floor(Math.log10(raw))), st = [1, 2, 2.5, 5, 10].map(function (k) { return k * mag; }).filter(function (k) { return k >= raw; })[0];
        var a = Math.floor(lo / st) * st, b = Math.ceil(hi / st) * st, out = [];
        for (var v = a; v <= b + st * 1e-6; v += st) { out.push(Math.abs(v) < st * 1e-6 ? 0 : +v.toPrecision(10)); }
        out.step = st;
        return out;
    }
    function lab(v, step) {
        if (v === 0) { return '0'; }
        if (Math.abs(v) >= 1e6) { return v.toExponential(1); }
        var d = Math.max(0, -Math.floor(Math.log10(step) + 1e-9)), m = step / Math.pow(10, Math.floor(Math.log10(step) + 1e-9));
        if (Math.abs(m - 2.5) < 1e-6 && step < 10) { d += 1; }
        return C.num(v, Math.min(d, 8));
    }
    function chart(o, fr) {
        var narrow = fr.W < 640, two = narrow && (o.lim > 0 || !!o.segs);
        var W = fr.W, H = (o.xTitle ? 196 : 178) + (two ? 14 : 0), P = new Pen(), L = fr.XL, R = fr.XR, T = two ? 34 : 20, B = H - (o.xTitle ? 38 : 22);
        var pts = o.pts.filter(function (p) { return isFinite(p[1]); });
        var vs = pts.map(function (p) { return p[1]; }), vmin = Math.min(0, Math.min.apply(null, vs)), vmax = Math.max(0, Math.max.apply(null, vs));
        var big = Math.max(Math.abs(vmin), Math.abs(vmax)), name = o.name + (o.unit ? ' (' + o.unit + ')' : '');
        /* a limit is drawn where the curve comes within reach of it, so a small curve keeps its shape */
        var limOn = o.lim > 0 && big >= 0.5 * o.lim;
        var segOn = (o.segs || []).map(function (s) {
            var pk = 0; pts.forEach(function (p) { if (p[0] >= s[0] - 1e-9 && p[0] <= s[1] + 1e-9) { pk = Math.max(pk, Math.abs(p[1])); } });
            return s[2] > 0 && pk >= 0.4 * s[2];
        }), segsOn = segOn.indexOf(true) >= 0;
        if (limOn) { vmin = Math.min(vmin, -o.lim * 1.04); vmax = Math.max(vmax, o.lim * 1.04); }
        (o.segs || []).forEach(function (s, i) { if (segOn[i]) { vmin = Math.min(vmin, -s[2] * 1.04); vmax = Math.max(vmax, s[2] * 1.04); } });
        if (vmax - vmin < 1e-12) { vmax = vmin + 1; }
        var ticks = nice(vmin, vmax, 4), y0 = ticks[0], y1 = ticks[ticks.length - 1], xn = nice(0, o.xmax, W < 480 ? 4 : 6);
        var xt = xn.filter(function (v) { return v >= -1e-9 && v <= o.xmax * (1 + 1e-9); });
        function X(v) { return L + v / o.xmax * (R - L); }
        function Y(v) { return B - (Math.max(y0, Math.min(y1, v)) - y0) / (y1 - y0) * (B - T); }
        ticks.forEach(function (v) { P.line(L, Y(v), R, Y(v), v === 0 ? 'pl-zero' : 'pl-grid'); P.text(L - 5, Y(v) + 4, lab(v, ticks.step), 'pl-ctxt', 'end'); });
        xt.forEach(function (v) { P.line(X(v), B, X(v), B + 4, 'pl-grid'); P.text(X(v), B + 15, lab(v, xn.step), 'pl-ctxt', 'middle'); });
        P.line(L, T, L, B, 'pl-axis'); P.line(L, B, R, B, 'pl-axis');
        if (o.right) {
            var rt = nice(y0 * o.right.k, y1 * o.right.k, 4);
            P.line(R, T, R, B, 'pl-axis');
            rt.forEach(function (v) { var y = Y(v / o.right.k); if (v / o.right.k >= y0 - 1e-9 && v / o.right.k <= y1 + 1e-9) { P.line(R, y, R + 4, y, 'pl-axis'); P.text(R + 7, y + 4, lab(v, rt.step), 'pl-ctxt'); } });
            P.text(W - 2, two ? T - 21 : T - 7, o.right.unit, 'pl-ctxt', 'end');
        }
        (o.marks || []).forEach(function (m) { P.line(X(m[0]), T, X(m[0]), B, 'sh-mark'); P.text(X(m[0]) + 3, T + 9, m[1], 'pl-ctxt'); });
        if (limOn) { [o.lim, -o.lim].forEach(function (v) { P.line(L, Y(v), R, Y(v), 'pl-lim'); }); }
        if (segsOn) { o.segs.forEach(function (s, i) { if (segOn[i]) { [s[2], -s[2]].forEach(function (v) { P.line(X(s[0]), Y(v), X(s[1]), Y(v), 'pl-lim'); }); } }); }
        if (pts.length > 1) { P.path(pts.map(function (p, i) { return (i ? 'L' : 'M') + f(X(p[0])) + ' ' + f(Y(p[1])); }).join(''), 'pl-curve'); }
        if (o.at && isFinite(o.at[1])) { P.line(X(o.at[0]), T, X(o.at[0]), B, 'pl-mark'); P.circle(X(o.at[0]), Y(o.at[1]), 3.5, 'pl-dot', o.at[2]); }
        var note = o.lim > 0 ? (limOn ? ' · ' + o.limName : ' · ' + o.limName + ', off the scale') : o.segs ? (segOn.every(Boolean) ? ' · ' + o.segName : segsOn ? ' · ' + o.segName + ', where near' : ' · ' + o.segName + ', off the scale') : '';
        P.text(L, two ? T - 21 : T - 7, name, 'pl-ctitle');
        if (note) { if (two) { P.text(L, T - 7, note.slice(3), 'pl-ctxt'); } else { P.text(L + name.length * 6.6 + 4, T - 7, note.slice(3), 'pl-ctxt'); } }
        if (o.xTitle) { P.text((L + R) / 2, H - 4, o.xTitle, 'pl-ctxt', 'middle'); }
        P.ext(0, 0); P.ext(W, H);
        return P.svgW(o.name + ' along the beam', W);
    }

    /* ── The cross-section. V: id (a shape from its sizes, or a family's kind: I, C, L, LU, T), dims (mm), weak (turned on its
       side), tip, txt (sizes to print: [[name, value]]), schematic ── */
    function circlePts(cx, cy, r, a0, a1, n) { var out = []; for (var i = 0; i <= n; i++) { var a = a0 + (a1 - a0) * i / n; out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return out; }
    function outline(id, v) {
        var a = v[0], b = v[1], c = v[2], d = v[3], s3 = Math.sqrt(3);
        switch (id) {
        case 'sq': return [[[0, 0], [a, 0], [a, a], [0, a]]];
        case 'sqd': return [[[0, a / Math.SQRT2], [a / Math.SQRT2, 0], [a * Math.SQRT2, a / Math.SQRT2], [a / Math.SQRT2, a * Math.SQRT2]]];
        case 'rect': return [[[0, 0], [a, 0], [a, b], [0, b]]];
        case 'rhs': return [[[0, 0], [a, 0], [a, b], [0, b]], [[(a - c) / 2, (b - d) / 2], [(a + c) / 2, (b - d) / 2], [(a + c) / 2, (b + d) / 2], [(a - c) / 2, (b + d) / 2]]];
        case 'tri': return [[[0, 0], [a, 0], [a / 2, b]]];
        case 'trap': var w = Math.max(a, c); return [[[(w - c) / 2, 0], [(w + c) / 2, 0], [(w + a) / 2, b], [(w - a) / 2, b]]];
        case 'hex': var r = a / s3; return [[[0, a / 2], [r / 2, 0], [r * 1.5, 0], [2 * r, a / 2], [r * 1.5, a], [r / 2, a]]];
        case 'rd': return [circlePts(a / 2, a / 2, a / 2, 0, 2 * Math.PI, 64)];
        case 'tube': return [circlePts(a / 2, a / 2, a / 2, 0, 2 * Math.PI, 64), circlePts(a / 2, a / 2, b / 2, 0, 2 * Math.PI, 64)];
        case 'half': return [circlePts(a / 2, 0, a / 2, 0, Math.PI, 40)];
        case 'ib': return [[[0, 0], [a, 0], [a, c], [(a + d) / 2, c], [(a + d) / 2, b - c], [a, b - c], [a, b], [0, b], [0, b - c], [(a - d) / 2, b - c], [(a - d) / 2, c], [0, c]]];
        case 'ub': return [[[0, 0], [a, 0], [a, c], [d, c], [d, b - c], [a, b - c], [a, b], [0, b]]];
        case 'tb': return [[[(a - d) / 2, 0], [(a + d) / 2, 0], [(a + d) / 2, b - c], [a, b - c], [a, b], [0, b], [0, b - c], [(a - d) / 2, b - c]]];
        case 'leq': return [[[0, 0], [a, 0], [a, b], [b, b], [b, a], [0, a]]];
        case 'lun': return [[[0, 0], [a, 0], [a, c], [d, c], [d, b], [0, b]]];
        case 'lv': var p = [[0, 0], [a, 0], [a, b], [b, b], [b, a], [0, a]], q = Math.SQRT1_2; return [p.map(function (z) { return [(z[0] - z[1]) * q, (z[0] + z[1]) * q]; })];
        case 'cross': return [[[(a - d) / 2, 0], [(a + d) / 2, 0], [(a + d) / 2, (b - c) / 2], [a, (b - c) / 2], [a, (b + c) / 2], [(a + d) / 2, (b + c) / 2], [(a + d) / 2, b], [(a - d) / 2, b], [(a - d) / 2, (b + c) / 2], [0, (b + c) / 2], [0, (b - c) / 2], [(a - d) / 2, (b - c) / 2]]];
        }
        return [];
    }
    function centroid(rings) {
        var A = 0, cx = 0, cy = 0;
        rings.forEach(function (r, k) {
            var a = 0, x = 0, y = 0;
            for (var i = 0; i < r.length; i++) { var p = r[i], q = r[(i + 1) % r.length], c = p[0] * q[1] - q[0] * p[1]; a += c; x += (p[0] + q[0]) * c; y += (p[1] + q[1]) * c; }
            var sg = k === 0 ? 1 : -1, sa = a < 0 ? -1 : 1;
            A += sg * Math.abs(a) / 2; cx += sg * sa * x / 6; cy += sg * sa * y / 6;
        });
        return [cx / A, cy / A];
    }
    /* the sizes beyond the outer ones: [name, p1, p2, where] with p1 and p2 the ends in the section's own sizes (along x or y)
       and where a side outside the outline (L, R, T, B) or 'in' for a line through the part between them. thin marks a
       wall or flange thickness, which a table profile only approximates */
    function details(id, v) {
        var a = v[0], b = v[1], c = v[2], d = v[3], y;
        switch (id) {
        case 'rhs': return [['b', [(a - c) / 2, (b + d) / 2], [(a + c) / 2, (b + d) / 2], 'T'], ['h', [(a + c) / 2, (b - d) / 2], [(a + c) / 2, (b + d) / 2], 'R']];
        case 'tube': return [['Ø', [a / 2, (a - b) / 2], [a / 2, (a + b) / 2], 'in']];     /* the bore, up its middle, so that nothing crosses the wall */
        case 'trap': return [['a', [(Math.max(a, c) - a) / 2, b], [(Math.max(a, c) + a) / 2, b], 'T'], ['c', [(Math.max(a, c) - c) / 2, 0], [(Math.max(a, c) + c) / 2, 0], 'B']];
        case 'ib': y = c + (b - 2 * c) * 0.22; return [['t', [0, b - c], [0, b], 'L', true], ['s', [(a - d) / 2, y], [(a + d) / 2, y], 'in', true]];
        case 'ub': y = c + (b - 2 * c) * 0.22; return [['t', [0, b - c], [0, b], 'L', true], ['s', [0, y], [d, y], 'in', true]];
        case 'tb': y = (b - c) * 0.35; return [['t', [0, b - c], [0, b], 'L', true], ['s', [(a - d) / 2, y], [(a + d) / 2, y], 'in', true]];
        case 'leq': y = b + (a - b) * 0.75; return [['t', [0, y], [b, y], 'in', true]];
        case 'lun': return [['t', [0, 0], [0, c], 'L', true], ['s', [0, c + (b - c) * 0.8], [d, c + (b - c) * 0.8], 'in', true]];
        case 'cross': return [['t', [a, (b - c) / 2], [a, (b + c) / 2], 'R', true], ['s', [(a - d) / 2, (b + c) / 2 + (b - c) * 0.3], [(a + d) / 2, (b + c) / 2 + (b - c) * 0.3], 'in', true]];
        }
        return [];
    }
    /* the names of the outer width and height, for a section the right way up */
    var OUTER = { sq: ['a', 'a'], rect: ['b', 'h'], rhs: ['B', 'H'], tri: ['b', 'h'], trap: [null, 'h'], hex: ['e', 's'], rd: ['Ø', null], tube: ['Ø', null], half: ['Ø', ''],
        ib: ['B', 'H'], ub: ['B', 'H'], tb: ['B', 'H'], leq: ['a', 'a'], lun: ['B', 'H'], cross: ['B', 'H'] };
    function section(V) {
        var rings = outline(V.id, V.dims), P = new Pen();
        if (!rings.length || !rings[0].length) { return ''; }
        function rot(p) { return V.weak ? [-p[1], p[0]] : p; }
        rings = rings.map(function (r) { return r.map(rot); });
        var xs = [], ys = [];
        rings.forEach(function (r) { r.forEach(function (p) { xs.push(p[0]); ys.push(p[1]); }); });
        var minX = Math.min.apply(null, xs), maxX = Math.max.apply(null, xs), minY = Math.min.apply(null, ys), maxY = Math.max.apply(null, ys);
        var sc = Math.min(150 / (maxX - minX || 1), 150 / (maxY - minY || 1));
        function X(x) { return (x - minX) * sc; }
        function Y(y) { return (maxY - y) * sc; }
        var scr = rings.map(function (r) { return r.map(function (p) { return [X(p[0]), Y(p[1])]; }); });
        P.rings(scr, V.schematic ? 'wd-part2' : 'wd-part', V.tip);
        var c = centroid(rings), w = (maxX - minX) * sc, h = (maxY - minY) * sc;
        /* the bending axis through the centroid, and the load across it */
        if (V.axisAngle === undefined) {
            P.line(-16, Y(c[1]), w + 16, Y(c[1]), 'wd-axis');
            P.text(-20, Y(c[1]) + 4, 'x', 'wd-small', 'end');
        } else if (V.axisLabel === 'n') {
            /* the inclined axis an angle bends about, kept clear of the sizes: named at its upper end */
            var tn = Math.tan(V.axisAngle), cx0 = X(c[0]), cy0 = Y(c[1]), xl = tn > 0 ? 64 : -14, xr = tn > 0 ? w + 12 : Math.min(w + 12, cx0 + (h - 1 - cy0) / -tn);
            P.line(xl, cy0 - (xl - cx0) * tn, xr, cy0 - (xr - cx0) * tn, 'wd-axis');
            if (tn > 0) { P.text(xr + 3, cy0 - (xr - cx0) * tn + 1, 'n', 'wd-small', 'start'); } else { P.text(xl - 4, cy0 - (xl - cx0) * tn + 2, 'n', 'wd-small', 'end'); }
        } else {
            /* another axis through the centroid, at an angle from x (counter-clockwise) */
            var ca = Math.cos(V.axisAngle), sa = Math.sin(V.axisAngle), ln = Math.max(w, h) / 2 + 18, gx = X(c[0]), gy = Y(c[1]);
            var l2 = Math.abs(sa) < 1e-9 ? ln : ln - 12;
            /* an end that runs down past the part stops short of the width dimension and its text below */
            if (sa > 1e-9) { l2 = Math.min(l2, (h + 1 - gy) / sa); } else if (sa < -1e-9) { ln = Math.min(ln, (h + 1 - gy) / -sa); }
            P.line(gx - l2 * ca, gy + l2 * sa, gx + ln * ca, gy - ln * sa, 'wd-axis');
            var sg = Math.abs(sa) < 1e-9 ? -1 : 1, tx = gx + sg * (ln + 5) * ca, ty = gy - sg * (ln + 5) * sa;
            P.text(tx, ty + (sg * sa > 0.2 ? -2 : 4), V.axisLabel || 'x', 'wd-small', sg * ca >= 0.2 ? 'start' : sg * ca <= -0.2 ? 'end' : 'middle');
        }
        if (!V.noLoad) { P.arrow(w / 2, -34, w / 2, -6); }
        if (V.schematic) { return P.svg('The cross-section, with the axis it bends about', 260); }
        if (!V.fmt) {
            P.dimH(0, w, h, h + 18, V.wTxt);
            P.dimV(0, h, w, w + 30, V.hTxt);
            return P.svg('The cross-section, with the axis it bends about', 260);
        }
        /* the sizes inside, then the outer width and height beyond them */
        /* a load arrow or an upright axis comes down the middle: text above or below the part moves aside */
        var mid = !V.noLoad || (V.axisAngle !== undefined && Math.abs(Math.cos(V.axisAngle)) < 0.3);
        var far = 0, used = { L: 0, R: 0, T: 0, B: 0 }, TURN = { L: 'B', T: 'L', R: 'T', B: 'R' };
        details(V.id, V.dims).forEach(function (q) {
            var p1 = rot(q[1]), p2 = rot(q[2]), s1 = [X(p1[0]), Y(p1[1])], s2 = [X(p2[0]), Y(p2[1])], side = q[3] === 'in' ? 'in' : V.weak ? TURN[q[3]] : q[3];
            var val = Math.abs(q[0] === 'Ø' ? V.dims[1] : (Math.abs(s1[0] - s2[0]) > Math.abs(s1[1] - s2[1]) ? p2[0] - p1[0] : p2[1] - p1[1]));
            var t = C.mm(q[0] === 'Ø' ? 'Ø' + V.fmt(val) : q[0] + (q[4] && V.approx ? ' ≈ ' : ' ') + V.fmt(val));
            var horiz = Math.abs(s1[0] - s2[0]) > Math.abs(s1[1] - s2[1]), tw = t.length * 6.2, k = side === 'in' ? 0 : used[side]++;
            var off = 16 + 20 * k, xa, xb, ya, yb, at;
            if (horiz) {
                xa = Math.min(s1[0], s2[0]); xb = Math.max(s1[0], s2[0]);
                at = side === 'T' ? -off : side === 'B' ? h + off : s1[1];
                if (side !== 'in') { [s1, s2].forEach(function (s) { P.line(s[0], s[1] + (at > s[1] ? 2 : -2), s[0], at + (at > s[1] ? 4 : -4), 'wd-ext'); }); }
                var small = xb - xa < tw + 10;
                P.line(small ? xa - 9 : xa, at, small ? xb + 9 : xb, at, 'wd-dim');
                [xa, xb].forEach(function (x) { P.line(x - 3.5, at + 3.5, x + 3.5, at - 3.5, 'wd-dim'); });
                /* clear of the load arrow, which comes down the middle from above */
                /* to the right, or to the left when the height of the part stands there */
                if (small && side === 'in' && xb + 14 + tw > w + 24 && xa - 14 - tw > 4) { P.text(xa - 12, at + 4, t, 'wd-dtxt', 'end'); }
                else if (small && side === 'in' && xb + 14 + tw > w + 24) { P.text(xb + 12, at + 4, t, 'wd-dtxt cd-bg'); far = Math.max(far, xb + 18 + tw * 1.08 - w); }
                else if (small) { P.text(xb + 12, at + 4, t, side === 'in' ? 'wd-dtxt cd-bg' : 'wd-dtxt'); }
                else if ((side === 'T' || side === 'B') && mid) { P.text(w / 2 - 7, at - 4, t, 'wd-dtxt', 'end'); }
                else { P.text((xa + xb) / 2, at - 4, t, 'wd-dtxt', 'middle'); }
            } else {
                ya = Math.min(s1[1], s2[1]); yb = Math.max(s1[1], s2[1]);
                at = side === 'L' ? -off : side === 'R' ? w + off : s1[0];
                if (side !== 'in') { [s1, s2].forEach(function (s) { P.line(s[0] + (at > s[0] ? 2 : -2), s[1], at + (at > s[0] ? 4 : -4), s[1], 'wd-ext'); }); }
                var tiny = yb - ya < 16;
                P.line(at, tiny ? ya - 9 : ya, at, tiny ? yb + 9 : yb, 'wd-dim');
                [ya, yb].forEach(function (y) { P.line(at - 3.5, y + 3.5, at + 3.5, y - 3.5, 'wd-dim'); });
                if (side === 'L') { P.text(at - 5, (ya + yb) / 2 + 4, t, 'wd-dtxt', 'end'); }
                else if (side === 'in') { P.text(at + 5, ya + 16, t, 'wd-dtxt'); }      /* inside: near the top, clear of an axis through the middle */
                else { P.text(at + 5, (ya + yb) / 2 + 4, t, 'wd-dtxt'); }
            }
        });
        var nm = OUTER[V.id] || ['', ''];
        if (V.weak) { nm = [nm[1], nm[0]]; }
        function named(n, t) { return n === null ? null : !n ? t : n === 'Ø' ? 'Ø' + t : n + ' ' + t; }
        var wT = named(nm[0], V.wTxt), hT = named(nm[1], V.hTxt);
        if (wT !== null) {
            wT = window.CORE.mm(wT);
            var yw = h + 18 + 20 * used.B;
            /* below the part only an upright axis comes down the middle */
            var midB = V.axisAngle !== undefined && Math.abs(Math.cos(V.axisAngle)) < 0.3;
            var side = !midB && window.CORE.tl(wT) > w - 8;                 /* too short for its figure: the figure stands beside it */
            P.dimH(0, w, h, yw, midB || side ? '' : wT);
            if (side) { P.text(w + 8, yw + 4, wT, 'wd-dtxt'); }
            if (midB) { if (wT.length * 6.6 + 12 < w / 2) { P.text(w / 2 - 7, yw - 4, wT, 'wd-dtxt', 'end'); } else { P.text(w + 8, yw + 4, wT, 'wd-dtxt'); } }
        }
        if (hT !== null) { P.dimV(0, h, w, w + Math.max(30 + 22 * used.R, far), hT); }
        return P.svg('The cross-section with its sizes, and the axis it bends about', 300);
    }
    /* the distances from the bending axis to the top and bottom edges, in the units of the sizes */
    function edges(id, dims, weak) {
        var rings = outline(id, dims);
        if (!rings.length || !rings[0].length) { return null; }
        if (weak) { rings = rings.map(function (r) { return r.map(function (p) { return [-p[1], p[0]]; }); }); }
        var ys = []; rings.forEach(function (r) { r.forEach(function (p) { ys.push(p[1]); }); });
        var c = centroid(rings);
        return { top: Math.max.apply(null, ys) - c[1], bot: c[1] - Math.min.apply(null, ys) };
    }
    /* ── The bending stress through the depth of the section. V: top, bot (distances from the axis), sTop, sBot (signed,
       null when not known), fmt (stress text), label ── */
    function depth(V) {
        var P = new Pen(), D = V.top + V.bot, hpx = 170, sc = hpx / (D || 1), yA = V.top * sc, x0 = 160;
        var known = [V.sTop, V.sBot].filter(function (s) { return s !== null && isFinite(s); });
        var big = Math.max.apply(null, known.map(Math.abs).concat([1e-12])), k = 110 / big;
        /* the depth of the section, edge on, with its axis */
        P.rect(0, 0, 14, hpx, 'wd-part', 'The depth of the section');
        P.line(-8, yA, x0 + 130, yA, 'wd-axis');
        P.text(-12, yA + 4, 'x', 'wd-small', 'end');
        P.line(x0, -6, x0, hpx + 6, 'pl-axis');
        function side(y, s, txt) {
            if (s === null || !isFinite(s)) { P.line(x0, y, x0 + 40, y, 'pl-curve2'); P.text(x0 + 46, y + 4, txt, 'wd-small'); return; }
            var x = x0 + s * k;
            P.poly([[x0, yA], [x0, y], [x, y]], s > 0 ? 'bm-ten' : 'bm-comp', true, (s > 0 ? 'Tension ' : 'Compression ') + V.fmt(Math.abs(s)));
            var up = y < yA, tx = Math.max(x0 - 112, Math.min(x0 + 112, x));
            P.text(tx, up ? y - 8 : y + 18, V.fmt(s) + (s > 0 ? ', tension' : ', compression'), s > 0 ? 'bm-tentxt' : 'bm-comptxt', 'middle');
        }
        side(0, V.sTop, 'top edge: not in the table');
        side(hpx, V.sBot, 'bottom edge: not in the table');
        P.ext(x0 - 175, 0); P.ext(x0 + 175, 0);
        return P.svg(V.label, 360);
    }
    window.BEAMDRAW = { frame: frame, beam: beam, chart: chart, section: section, edges: edges, depth: depth, outline: outline };
})();
