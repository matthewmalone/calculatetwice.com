/* state-chart.js – a chart with families of lines, each with its label on it, for the state diagrams of steam, moist air and refrigerants.
   Straight or logarithmic axes, the value axis on either side, clipped to the plot. Shared code: calc-core.js. */
(function () {
    'use strict';
    var C = window.CORE, seq = 0;
    function f(v) { v = +v; return isFinite(v) ? +v.toFixed(1) : 0; }
    function esc(s) { return C.esc(String(s).replace(/-?NaN|-?Infinity/g, '–')); }
    function step(span, n) { var raw = span / n, m = Math.pow(10, Math.floor(Math.log10(raw))); return [1, 2, 2.5, 5, 10].map(function (k) { return k * m; }).filter(function (k) { return k >= raw * 0.999; })[0]; }
    function ticks(a, n) {
        var out = [], v, s, e, sets;
        if (!isFinite(a.min) || !isFinite(a.max) || !(a.max > a.min) || a.log && !(a.min > 0)) { return out; }
        if (a.log) { s = Math.log10(a.max / a.min); sets = s > 3.2 ? [1] : s > 1.7 ? [1, 3] : [1, 2, 5]; for (e = Math.floor(Math.log10(a.min)); e <= Math.ceil(Math.log10(a.max)); e++) { sets.forEach(function (m) { v = +(m * Math.pow(10, e)).toPrecision(3); if (v >= a.min * 0.9999 && v <= a.max * 1.0001) { out.push(v); } }); } return out; }
        s = step(a.max - a.min, n); for (v = Math.ceil(a.min / s - 1e-9) * s; v <= a.max + s * 1e-6; v += s) { out.push(Math.abs(v) < s * 1e-6 ? 0 : +v.toPrecision(10)); } return out;
    }
    function lab(v) { var a = Math.abs(v); return a >= 1e5 || a === 0 ? C.num(v, 0) : C.num(v, a < 0.01 ? 5 : a < 0.1 ? 4 : a < 1 ? 3 : a < 10 ? 2 : 1); }
    /* o: W, H, x and y { min, max, log, name, right (y), fmt }, curves [{ pts, cls, label, at (share of the way along the visible part, 1 its end), tip }], areas [{ pts, cls }],
       dots [{ x, y, cls, r, label, tip, side }], paths [{ pts, cls }] drawn over the lines, name */
    function plot(o) {
        var W = Math.round(Math.max(260, o.W)), H = Math.round(o.H), x = o.x, y = o.y, yt = ticks(y, 6), xt = ticks(x, W < 420 ? 4 : 7), yf = y.fmt || lab, xf = x.fmt || lab, m = Math.max(34, 12 + 7 * Math.max.apply(null, yt.map(function (v) { return yf(v).length; }).concat([1])));
        var L = y.right ? 14 : m, R = W - (y.right ? m : 14), T = 24, B = H - 36, id = 'stc' + (++seq), s = '', used = [];
        function g(a, v) { return a.log ? (Math.log10(Math.max(v, 1e-300)) - Math.log10(a.min)) / (Math.log10(a.max) - Math.log10(a.min)) : (v - a.min) / (a.max - a.min); }
        function X(v) { return L + g(x, v) * (R - L); }
        function Y(v) { return B - g(y, v) * (B - T); }
        function inside(p) { return p[0] >= L - 0.5 && p[0] <= R + 0.5 && p[1] >= T - 0.5 && p[1] <= B + 0.5; }
        function path(pts, close) { var d = '', up = true; pts.forEach(function (p) { if (!p || !isFinite(p[0]) || !isFinite(p[1])) { up = true; return; } d += (up ? 'M' : 'L') + f(Math.max(-3000, Math.min(6000, X(p[0])))) + ' ' + f(Math.max(-3000, Math.min(6000, Y(p[1])))); up = false; }); return d + (close ? 'Z' : ''); }
        function free(a) { return !used.some(function (b) { return a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]; }); }
        yt.forEach(function (v) { s += '<line x1="' + f(L) + '" y1="' + f(Y(v)) + '" x2="' + f(R) + '" y2="' + f(Y(v)) + '" class="pl-grid"/><text x="' + f(y.right ? R + 5 : L - 5) + '" y="' + f(Y(v) + 4) + '" class="pl-ctxt" text-anchor="' + (y.right ? 'start' : 'end') + '">' + esc(yf(v)) + '</text>'; });
        var last = -1e9; xt.forEach(function (v) { var t = xf(v), h = t.length * 3.2; s += '<line x1="' + f(X(v)) + '" y1="' + f(T) + '" x2="' + f(X(v)) + '" y2="' + f(B + 4) + '" class="pl-grid"/>'; if (X(v) - h > last + 5) { last = X(v) + h; s += '<text x="' + f(X(v)) + '" y="' + f(B + 15) + '" class="pl-ctxt" text-anchor="middle">' + esc(t) + '</text>'; } });
        s += '<clipPath id="' + id + '"><rect x="' + f(L) + '" y="' + f(T) + '" width="' + f(R - L) + '" height="' + f(B - T) + '"/></clipPath><g clip-path="url(#' + id + ')">';
        (o.areas || []).forEach(function (a) { s += '<path d="' + path(a.pts, true) + '" class="' + a.cls + '"/>'; });
        o.curves.concat(o.paths || []).forEach(function (c) { s += '<path d="' + path(c.pts) + '" class="' + c.cls + '"' + (c.tip ? ' data-tip="' + esc(c.tip) + '"' : '') + '/>'; });
        s += '</g><line x1="' + f(y.right ? R : L) + '" y1="' + f(T) + '" x2="' + f(y.right ? R : L) + '" y2="' + f(B) + '" class="pl-axis"/><line x1="' + f(L) + '" y1="' + f(B) + '" x2="' + f(R) + '" y2="' + f(B) + '" class="pl-axis"/>';
        /* room for the names of the points first, then the lines name themselves where there is room */
        var dots = (o.dots || []).filter(function (d) { return isFinite(d.x) && isFinite(d.y) && inside([X(d.x), Y(d.y)]); }), marks = '';
        dots.forEach(function (d) {
            var px = X(d.x), py = Y(d.y), r = d.r || 4.5; used.push([px - r - 1, py - r - 1, px + r + 1, py + r + 1]); marks += '<circle cx="' + f(px) + '" cy="' + f(py) + '" r="' + r + '" class="' + (d.cls || 'pl-dot') + '"' + (d.tip ? ' data-tip="' + esc(d.tip) + '"' : '') + '/>';
            if (d.label) { var w = d.label.length * 6.8, best = null; (d.side === 'l' ? [[-r - 4 - w, 2, 0], [-r - 4 - w, -4, 0]]  : d.side === 'ul' ? [[-w - r - 1, -r - 3, 0]] : d.side === 'd' ? [[r - 1, r + 12, 0]] : d.side === 'u' ? [[r + 1, -r - 2, 0], [-w - r - 1, -r - 2, 0]] : []).concat([[r + 4, 4, 0], [-r - 4 - w, 4, 0], [-w / 2, -r - 5, 0], [-w / 2, r + 14, 0], [r + 2, -r - 3, 0], [-w - r - 2, r + 11, 0]]).forEach(function (q) { var a = [px + q[0], py + q[1] - 10, px + q[0] + w, py + q[1] + 3]; if (!best && a[0] >= L && a[2] <= R && a[1] >= T && a[3] <= B && free(a)) { best = a; } }); best = best || [px + r + 4, py - 6, px + r + 4 + w, py + 7]; used.push(best); marks += '<text x="' + f(best[0]) + '" y="' + f(best[3] - 3) + '" class="st-pt">' + esc(d.label) + '</text>'; }
        });
        o.curves.forEach(function (c) {
            if (!c.label) { return; }
            var q = c.pts.map(function (p) { return p ? [X(p[0]), Y(p[1])] : [NaN, NaN]; }), v = [], i, j, k, w = c.label.length * 5.8, tries = c.at === undefined ? [0.97, 0.85, 0.7, 0.55] : [c.at, c.at - 0.08, c.at + 0.08, c.at - 0.16, c.at + 0.16];
            /* the visible part, cut finely */
            for (i = 1; i < q.length; i++) { k = Math.max(1, Math.min(60, Math.ceil(Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]) / 6))); for (j = 0; j < k; j++) { var p = [q[i - 1][0] + (q[i][0] - q[i - 1][0]) * j / k, q[i - 1][1] + (q[i][1] - q[i - 1][1]) * j / k]; if (inside(p)) { v.push(p); } } }
            if (v.length < 4) { return; }
            tries.some(function (t) {
                if (t < 0 || t > 1) { return false; } var p = v[Math.min(v.length - 1, Math.round(t * (v.length - 1)))], cx = Math.max(L + w / 2 + 2, Math.min(R - w / 2 - 2, p[0])), cy = Math.max(T + 8, Math.min(B - 6, p[1])), a = [cx - w / 2 - 2, cy - 7, cx + w / 2 + 2, cy + 6]; if (!free(a)) { return false; }
                used.push(a); s += '<text x="' + f(cx) + '" y="' + f(cy + 4) + '" class="st-lab ' + (c.lcls || '') + '" text-anchor="middle">' + esc(c.label) + '</text>'; return true;
            });
        });
        s += marks + '<text x="' + f(y.right ? R : L) + '" y="' + f(T - 10) + '" class="pl-ctitle" text-anchor="' + (y.right ? 'end' : 'start') + '">' + esc(y.name) + '</text><text x="' + f((L + R) / 2) + '" y="' + f(H - 4) + '" class="pl-ctxt" text-anchor="middle">' + esc(x.name) + '</text>';
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + esc(o.name) + '"' + (o.pick ? ' class="st-pick"' : '') + ' data-axes="' + [L, R, T, B, x.min, x.max, x.log ? 1 : 0, y.min, y.max, y.log ? 1 : 0].join(',') + '">' + s + '</svg>';
    }
    /* the values under a click on the chart in the box el, or null beside the plot */
    function pick(el, ev) {
        var svg = el.querySelector('svg[data-axes]'); if (!svg) { return null; }
        var a = svg.getAttribute('data-axes').split(',').map(Number), b = svg.getBoundingClientRect(), k = svg.viewBox.baseVal.width / b.width, px = (ev.clientX - b.left) * k, py = (ev.clientY - b.top) * k, u = (px - a[0]) / (a[1] - a[0]), v = (a[3] - py) / (a[3] - a[2]);
        if (u < 0 || u > 1 || v < 0 || v > 1) { return null; }
        return [a[6] ? a[4] * Math.pow(a[5] / a[4], u) : a[4] + u * (a[5] - a[4]), a[9] ? a[7] * Math.pow(a[8] / a[7], v) : a[7] + v * (a[8] - a[7])];
    }
    window.STATECHART = { plot: plot, pick: pick };
})();
