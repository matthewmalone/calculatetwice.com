/* buckling-draw.js – the strut on its end mountings with the shape it buckles into, for the Column Buckling page.
   The section is drawn by beam-draw.js and the charts by ballistics-draw.js. Shared code: calc-core.js. */
(function () {
    'use strict';
    var C = window.CORE;
    function f(v) { v = +v; return isFinite(v) ? +v.toFixed(1) : 0; }   /* a value off the page (from inputs that make no sense) draws at nought, never as NaN */
    function esc(s) { return C.esc(String(s).replace(/-?NaN|-?Infinity/g, '–')); }   /* a label from inputs that make no sense reads as a dash */
    function Pen() { this.s = ''; }
    Pen.prototype.line = function (x1, y1, x2, y2, cls) { this.s += '<line x1="' + f(x1) + '" y1="' + f(y1) + '" x2="' + f(x2) + '" y2="' + f(y2) + '" class="' + cls + '"/>'; };
    Pen.prototype.rect = function (x, y, w, h, cls) { this.s += '<rect x="' + f(x) + '" y="' + f(y) + '" width="' + f(w) + '" height="' + f(h) + '" class="' + cls + '"/>'; };
    Pen.prototype.circle = function (x, y, r, cls) { this.s += '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(Math.max(0, r)) + '" class="' + cls + '"/>'; };
    Pen.prototype.poly = function (pts, cls, open) { this.s += '<' + (open ? 'polyline' : 'polygon') + ' points="' + pts.map(function (p) { return f(p[0]) + ',' + f(p[1]); }).join(' ') + '" class="' + cls + '"/>'; };
    Pen.prototype.text = function (x, y, t, cls, anchor) { this.s += '<text x="' + f(x) + '" y="' + f(y) + '" class="' + cls + '"' + (anchor ? ' text-anchor="' + anchor + '"' : '') + '>' + esc(t) + '</text>'; };
    /* the shape of the first buckling mode, 0 at the foot to 1 at the head, largest sideways 1 */
    var K45 = 4.4934095;
    var MODES = [
        function (s) { return (1 - Math.cos(2 * Math.PI * s)) / 2; },
        function (s) { return -Math.sin(K45 * s) / K45 + Math.cos(K45 * s) + s - 1; },
        function (s) { return (1 - Math.cos(Math.PI * s)) / 2; },
        function (s) { return Math.sin(Math.PI * s); },
        function (s) { return 1 - Math.cos(Math.PI * s / 2); },
        function (s) { return Math.sin(Math.PI * s / 2); }
    ];
    /* foot and head of each mounting: c clamped, h hinged, g guided (slides sideways, does not turn), f free */
    var ENDS = [['c', 'c'], ['c', 'h'], ['c', 'g'], ['h', 'h'], ['c', 'f'], ['h', 'g']];
    function hatch(P, x1, x2, y, down) { P.line(x1, y, x2, y, 'pl-ground'); for (var x = x1 + 4; x <= x2; x += 7) { P.line(x, y, x - 6, y + (down ? 7 : -7), 'pl-hatch'); } }

    /* o: W, H, mount (0–5), t {L, Leff, F, K} */
    function column(o) {
        var W = Math.max(260, Math.round(o.W || 420)), H = o.H || 320, P = new Pen();
        var cx = W / 2 - 10, y0 = H - 46, y1 = 62, h = y0 - y1, bw = 14, amp = Math.min(46, W * 0.11);
        var mode = MODES[o.mount] || MODES[3], ends = ENDS[o.mount] || ENDS[3];
        var n = 60, mx = 0, k, pts = [];
        for (k = 0; k <= n; k++) { mx = Math.max(mx, Math.abs(mode(k / n))); }
        for (k = 0; k <= n; k++) { pts.push([cx + amp * mode(k / n) / mx, y0 - h * k / n]); }
        /* the straight strut, then the buckled shape over it */
        P.rect(cx - bw / 2, y1, bw, h, 'bk-ghost');
        P.poly(pts.map(function (p) { return [p[0] - bw / 2, p[1]]; }).concat(pts.slice().reverse().map(function (p) { return [p[0] + bw / 2, p[1]]; })), 'bk-strut');
        P.poly(pts, 'bk-mode', true);
        /* the foot */
        if (ends[0] === 'c') { P.rect(cx - 34, y0, 68, 12, 'pl-wall'); hatch(P, cx - 40, cx + 40, y0 + 12, true); }
        else { P.circle(cx, y0, 4.5, 'pl-pin'); P.poly([[cx, y0 + 4], [cx - 13, y0 + 20], [cx + 13, y0 + 20]], 'pl-sup'); hatch(P, cx - 22, cx + 22, y0 + 20, true); }
        /* the head, which moves with the mode; every head is free to move along the strut so the load reaches it */
        var hx = pts[n][0], top = y1;
        function plates(x, y, gap) {
            [[x - gap - 8, x - gap], [x + gap, x + gap + 8]].forEach(function (q, i) {
                P.rect(q[0], y - 6, 8, 34, 'pl-sup');
                for (var yy = y - 2; yy < y + 28; yy += 7) { P.line(i ? q[1] : q[0], yy, (i ? q[1] : q[0]) + (i ? 6 : -6), yy + 5, 'pl-hatch'); }
            });
        }
        if (ends[1] === 'c') { plates(hx, y1, bw / 2 + 1); P.rect(hx - bw / 2 - 2, y1 - 6, bw + 4, 6, 'pl-sup'); top = y1 - 6; }
        else if (ends[1] === 'h') { plates(hx, y1 - 4, 7); P.circle(hx, y1, 4.5, 'pl-pin'); top = y1 - 5; }
        else if (ends[1] === 'g') {
            P.rect(hx - 18, y1 - 8, 36, 8, 'pl-sup');
            P.circle(hx - 9, y1 - 13, 4.5, 'pl-roller'); P.circle(hx + 9, y1 - 13, 4.5, 'pl-roller');
            P.rect(hx - 26, y1 - 23, 52, 5, 'pl-sup'); top = y1 - 23;
        }
        /* the load, onto the head */
        P.line(hx, Math.max(10, top - 34), hx, top - 2, 'wd-load'); P.poly([[hx, top - 1], [hx - 5, top - 10], [hx + 5, top - 10]], 'wd-loadhead');
        P.text(hx + 9, Math.max(20, top - 22), o.t.F, 'wd-ltxt');
        /* the length */
        var dx = cx - amp - 40;
        P.line(dx - 6, y0, cx - 10, y0, 'wd-ext'); P.line(dx - 6, y1, cx - 10, y1, 'wd-ext');
        P.line(dx, y0, dx, y1, 'wd-dim');
        P.poly([[dx, y1], [dx - 3.5, y1 + 8], [dx + 3.5, y1 + 8]], 'bs-dimhead'); P.poly([[dx, y0], [dx - 3.5, y0 - 8], [dx + 3.5, y0 - 8]], 'bs-dimhead');
        P.text(dx - 6, (y0 + y1) / 2 + 4, o.t.L, 'wd-dtxt cd-bg', 'end');
        P.text(W / 2, H - 8, o.t.Leff, 'wd-small', 'middle');
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="The strut on its end mountings, with the shape it buckles into">' + P.s + '</svg>';
    }
    window.BKDRAW = { column: column, MODES: MODES };
})();
