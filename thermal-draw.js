/* thermal-draw.js – the comparison of two groups of parts in a chain: each part a segment of its group's bar, to one scale. */
(function () {
    'use strict';
    function f(v) { return isFinite(v) ? Math.round(v * 10) / 10 : 0; }
    function esc(s) { return String(s).replace(/NaN|Infinity/g, '–').replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    /* o: { W, A: [{v, tip}], B: [...], tA, tB (labels) } – the values are the extensions, which may be negative */
    function bars(o) {
        var W = Math.max(280, o.W || 600), L = 70, R = W - 16, H = 112, tot = function (l) { return l.reduce(function (s, x) { return s + x.v; }, 0); };
        var sA = tot(o.A), sB = tot(o.B), lo = Math.min(0, sA, sB, Math.min.apply(null, o.A.concat(o.B).map(function (x) { return x.v; }).concat([0]))), hi = Math.max(0, sA, sB, Math.max.apply(null, o.A.concat(o.B).map(function (x) { return x.v; }).concat([0])));
        var span = hi - lo || 1, X = function (v) { return L + (v - lo) / span * (R - L); }, s = '';
        function row(list, y, cls, label, txt) {
            var x = 0;
            s += '<text x="' + f(L - 8) + '" y="' + f(y + 15) + '" class="tp-btxt" text-anchor="end">' + esc(label) + '</text>';
            list.forEach(function (p) { var a = X(Math.min(x, x + p.v)), b = X(Math.max(x, x + p.v)); s += '<rect x="' + f(a) + '" y="' + f(y) + '" width="' + f(Math.max(0.5, b - a)) + '" height="22" class="' + cls + '" data-tip="' + esc(p.tip) + '"></rect>'; x += p.v; });
            s += '<text x="' + f(Math.min(R, Math.max(L, X(x)) + 4)) + '" y="' + f(y + 37) + '" class="tp-btxt" text-anchor="' + (X(x) > (L + R) / 2 ? 'end' : 'start') + '">' + esc(txt) + '</text>';
        }
        row(o.A, 10, 'tp-barA', 'Group A', o.tA); row(o.B, 62, 'tp-barB', 'Group B', o.tB);
        s += '<line x1="' + f(X(0)) + '" y1="4" x2="' + f(X(0)) + '" y2="' + (H - 4) + '" class="pl-axis"></line>';
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Extension of group A against group B">' + s + '</svg>';
    }
    window.TPDRAW = { bars: bars };
})();
