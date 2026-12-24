/* chart-draw.js – line charts for the calculator pages: one or more curves against one variable, straight or logarithmic axes,
   dots at the working point, at a fixed width so charts side by side match. Shared code: calc-core.js. */
(function () {
    'use strict';
    var C = window.CORE;
    function f(v) { v = +v; return isFinite(v) ? +v.toFixed(1) : 0; }   /* a value off the page (from inputs that make no sense) draws at nought, never as NaN */
    function esc(s) { return C.esc(String(s).replace(/-?NaN|-?Infinity/g, '–')); }   /* a label from inputs that make no sense reads as a dash */
    function Pen() { this.s = ''; }
    Pen.prototype.line = function (x1, y1, x2, y2, cls) { this.s += '<line x1="' + f(x1) + '" y1="' + f(y1) + '" x2="' + f(x2) + '" y2="' + f(y2) + '" class="' + cls + '"/>'; };
    Pen.prototype.path = function (d, cls, tip) { this.s += '<path d="' + d + '" class="' + cls + '"' + (tip ? ' data-tip="' + esc(tip) + '"' : '') + '/>'; };
    Pen.prototype.circle = function (x, y, r, cls, tip, attr) { this.s += '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(Math.max(0, r)) + '" class="' + cls + '"' + (tip ? ' data-tip="' + esc(tip) + '"' : '') + (attr ? ' ' + attr : '') + '/>'; };
    Pen.prototype.text = function (x, y, t, cls, anchor) { this.s += '<text x="' + f(x) + '" y="' + f(y) + '" class="' + cls + '"' + (anchor ? ' text-anchor="' + anchor + '"' : '') + '>' + esc(t) + '</text>'; };
    function nice(lo, hi, n, whole) {
        var span = hi - lo || Math.abs(hi) || 1, raw = span / n, mag = Math.pow(10, Math.floor(Math.log10(raw))), st = [1, 2, 2.5, 5, 10].map(function (k) { return k * mag; }).filter(function (k) { return k >= raw; })[0];
        if (whole) { st = Math.max(1, Math.floor(st)); }   /* whole-number ticks, for classes and counts */
        var a = Math.floor(lo / st) * st, b = Math.ceil(hi / st) * st, out = [];
        for (var v = a; v <= b + st * 1e-6; v += st) { out.push(Math.abs(v) < st * 1e-6 ? 0 : +v.toPrecision(10)); }
        out.step = st;
        return out;
    }
    /* ticks for a logarithmic scale: 1, 2 and 5 times the powers of ten over a short range, fewer over a long one */
    function logTicks(lo, hi) {
        var dec = Math.log10(hi / lo), sets = [[1], [1, 3], [1, 2, 5], [1, 1.5, 2, 3, 5, 7], [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8]], k = dec > 4 ? 0 : dec > 2.5 ? 1 : dec > 1.2 ? 2 : dec > 0.6 ? 3 : 4, out;
        do {
            out = [];
            for (var e = Math.floor(Math.log10(lo)) - 1; e <= Math.ceil(Math.log10(hi)); e++) {
                sets[k].forEach(function (m) { var v = +(m * Math.pow(10, e)).toPrecision(6); if (v >= lo * (1 - 1e-9) && v <= hi * (1 + 1e-9)) { out.push(v); } });
            }
            k++;
        } while (out.length < 3 && k < sets.length);
        return out;
    }
    function logLab(v) { var t = String(+v.toPrecision(4)), d = t.indexOf('.') < 0 || /e/.test(t) ? 0 : t.length - t.indexOf('.') - 1; return Math.abs(v) >= 1e6 ? v.toExponential(0) : C.num(v, Math.min(d, 8)); }
    function lab(v, step) {
        if (v === 0) { return '0'; }
        if (Math.abs(v) >= 1e6) { return v.toExponential(1); }
        var d = Math.max(0, -Math.floor(Math.log10(step) + 1e-9)), m = step / Math.pow(10, Math.floor(Math.log10(step) + 1e-9));
        if (Math.abs(m - 2.5) < 1e-6 && step < 10) { d += 1; }
        return C.num(v, Math.min(d, 8));
    }
    /* the class of a level line from its label: a maximum, a required minimum or a reference */
    function limit(t) { t = String(t || ''); return /minimum|needed|required|hlim|÷ 0\.8|×|^(Fm1|nm1|Load|F ÷ A)$|Locks|Vapour|Vacuum/i.test(t) ? 'pl-req' : /allow|maximum|yield|capacity/i.test(t) ? 'pl-lim' : 'pl-req'; }
    /* o: W, H, series [{pts [[x, v]], cls, tip}], name, unit, xName, xmin, xmax, zeroLine, hline {v, label}, dots [[x, v, tip, cls, r, attr]], vmin0 (keep 0 in range),
       xint (whole-number ticks on x), xlog and ylog (logarithmic scales; values of nought or less are left out) */
    function chart(o) {
        if (!(isFinite(o.xmin === undefined ? 0 : o.xmin) && isFinite(o.xmax)) || o.xmax <= (o.xmin || 0) || !o.series.some(function (s) { return s.pts.some(function (p) { return isFinite(p[0]) && isFinite(p[1]); }); })) {
            return '<p class="small text-body-secondary mb-0">No chart for these values.</p>';
        }
        var xlog = !!o.xlog, ylog = !!o.ylog, ok = function (x, v) { return isFinite(x) && isFinite(v) && (!xlog || x > 0) && (!ylog || v > 0); };
        o.series = o.series.map(function (s) { return Object.assign({}, s, { pts: s.pts.map(function (p) { return ok(p[0], p[1]) ? p : null; }) }); });      /* a value that cannot be drawn breaks the line */
        if (o.dots) { o.dots = o.dots.filter(function (d) { return ok(d[0], d[1]); }); }
        if (xlog && !(o.xmin > 0)) { return '<p class="small text-body-secondary mb-0">No chart for these values.</p>'; }
        if (o.hline && !isFinite(o.hline.v)) { o.hline = null; }
        var W = Math.round(Math.max(260, o.W || 600)), H = o.H || 220, P = new Pen(), L = W < 420 ? 50 : 58, R = W - 20, T = 22, B = H - 36;
        var all = [];
        o.series.forEach(function (s) { s.pts.forEach(function (p) { if (p) { all.push(p[1]); } }); });
        (o.dots || []).forEach(function (d) { if (d[0] >= (o.xmin || 0) - 1e-9 && d[0] <= o.xmax + 1e-9) { all.push(d[1]); } });      /* every mark lies inside the scale */
        if (o.hline && isFinite(o.hline.v)) { all.push(o.hline.v); }
        var vmin = Math.min.apply(null, all.length ? all : [0]), vmax = Math.max.apply(null, all.length ? all : [1]);
        var ticks, y0, y1, ylab;
        if (ylog) {
            if (!(vmin > 0)) { vmin = vmax > 0 ? vmax / 10 : 1; vmax = Math.max(vmax, vmin * 10); }
            y0 = vmin / 1.15; y1 = vmax * 1.15; ticks = logTicks(y0, y1); ylab = logLab;
        } else {
            if (o.vmin0 !== false) { vmin = Math.min(0, vmin); vmax = Math.max(0, vmax); }
            if (vmax - vmin < 1e-12) { vmax = vmin + 1; }
            ticks = nice(vmin, vmax, 4); y0 = ticks[0]; y1 = ticks[ticks.length - 1]; ylab = function (v) { return lab(v, ticks.step); };
        }
        /* room on the left for the longest value on the scale */
        L = Math.max(L, Math.round(12 + 7 * Math.max.apply(null, ticks.map(function (v) { return ylab(v).length; }))));
        /* the title over the plot: from the axis, or from the left edge when long, on two lines when longer still */
        var tName = o.name + (o.unit ? ' (' + o.unit + ')' : ''), tLines = [tName], tx = L;
        if (tName.length * 6.6 > W - L - 4) { tx = 4; }
        if (tName.length * 6.6 > W - 8) {
            var tw = tName.split(' '), t1 = '';
            while (tw.length > 1 && (t1 + ' ' + tw[0]).length * 6.6 <= W - 8) { t1 = (t1 ? t1 + ' ' : '') + tw.shift(); }
            tLines = [t1, tw.join(' ')]; T += 14;
        }
        var xmin = o.xmin === undefined ? 0 : o.xmin, xmax = o.xmax, xa, xn, xlab;
        if (xlog) { xn = logTicks(xmin, xmax); if (W < 420 && xn.length > 6) { xn = xn.filter(function (v) { return /^[125]/.test(String(v).replace(/^0\.0*/, '')); }); } xlab = logLab; }
        else { xa = nice(xmin, xmax, W < 420 ? 4 : 6, o.xint); xn = xa.filter(function (v) { return v >= xmin - 1e-9 && v <= xmax + 1e-9; }); xn.step = xa.step; xlab = function (v) { return lab(v, xn.step); }; }
        var lx0 = xlog ? Math.log10(xmin) : 0, lx1 = xlog ? Math.log10(xmax) : 1, ly0 = ylog ? Math.log10(y0) : 0, ly1 = ylog ? Math.log10(y1) : 1;
        function X(v) { return xlog ? L + (Math.log10(v) - lx0) / (lx1 - lx0 || 1) * (R - L) : L + (v - xmin) / (xmax - xmin || 1) * (R - L); }
        function Y(v) { var c = Math.max(y0, Math.min(y1, v)); return ylog ? B - (Math.log10(c) - ly0) / (ly1 - ly0 || 1) * (B - T) : B - (c - y0) / (y1 - y0) * (B - T); }
        ticks.forEach(function (v) { P.line(L, Y(v), R, Y(v), v === 0 && o.zeroLine !== false ? 'pl-zero' : 'pl-grid'); P.text(L - 5, Y(v) + 4, ylab(v), 'pl-ctxt', 'end'); });
        var xe = -1e9; xn.forEach(function (v) { var t = xlab(v), h = t.length * 3.1; P.line(X(v), B, X(v), B + 4, 'pl-grid'); if (xlog && X(v) - h < xe + 5) { return; } xe = X(v) + h; P.text(X(v), B + 15, t, 'pl-ctxt', 'middle'); });      /* on a logarithmic scale a figure that would touch the one before it is left out */
        P.line(L, T, L, B, 'pl-axis'); P.line(L, B, R, B, 'pl-axis');
        if (o.hline && isFinite(o.hline.v) && o.hline.v >= y0 && o.hline.v <= y1) { P.line(L, Y(o.hline.v), R, Y(o.hline.v), limit(o.hline.label)); var hy = Y(o.hline.v), wide = String((o.name || '') + ' (' + (o.unit || '') + ')').length * 6.6 + String(o.hline.label || '').length * 6.2 + 12 > R - L; P.text(R - 2, hy < Y(y1) + 10 && wide ? hy + 13 : hy - 4, o.hline.label, 'pl-ctxt', 'end'); }      /* below its line where the title of the chart leaves no room above it */
        o.series.forEach(function (s) {
            var up = true, n = 0, path = '';
            s.pts.forEach(function (p) {
                if (!p) { up = true; return; }
                if (p[0] < xmin - 1e-9 || p[0] > xmax + 1e-9) { return; }
                path += (up ? 'M' : 'L') + f(X(p[0])) + ' ' + f(Y(p[1])); up = false; n++;
            });
            if (n > 1) { P.path(path, s.cls, s.tip); }
        });
        (o.dots || []).forEach(function (d) { if (isFinite(d[1]) && d[0] >= xmin - 1e-9 && d[0] <= xmax + 1e-9) { P.circle(X(d[0]), Y(d[1]), d[4] || 4, d[3] || 'pl-dot', d[2], d[5]); } });
        tLines.forEach(function (t, i) { P.text(tx, T - 8 - (tLines.length - 1 - i) * 14, t, 'pl-ctitle'); });
        P.text((L + R) / 2, H - 4, o.xName, 'pl-ctxt', 'middle');
        /* the plot area and its scales, so that a page can turn a pointer on the chart into a value */
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + esc(o.name) + '" data-plot="' + [L, R, xmin, xmax, T, B, y0, y1].join(',') + (xlog || ylog ? ',' + (xlog ? 'xlog' : '') + ',' + (ylog ? 'ylog' : '') : '') + '">' + P.s + '</svg>';
    }
    window.CHARTDRAW = { chart: chart };
})();
