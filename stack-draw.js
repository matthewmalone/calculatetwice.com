/* stack-draw.js – drawings for the tolerance analysis pages: the dimensional chain as a loop of dimension lines, and the spread of
   the closed size as normal curves against its limits. */
(function () {
    'use strict';
    function f(v) { return isFinite(v) ? Math.round(v * 10) / 10 : 0; }
    function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    function svg(W, H, s, label) { return '<svg viewBox="0 0 ' + Math.round(W) + ' ' + Math.round(H) + '" width="' + Math.round(W) + '" height="' + Math.round(H) + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + esc(label) + '">' + s + '</svg>'; }
    function head(x, y, dir, cls) { var a = 7, b = 3.5; return '<path d="M' + f(x) + ' ' + f(y) + 'l' + f(-dir * a) + ' ' + (-b) + 'v' + (2 * b) + 'z" class="' + cls + '"></path>'; }
    /* o: { W, rows: [{ label, text, d (+1/−1), n }], z: { label, text }, sub }: each part a dimension line, laid end to end; lengths to
       scale where the sizes allow, and never shorter than a readable minimum */
    function chain(o) {
        var W = Math.max(300, o.W), narrow = W < 560, rows = o.rows, L = 14, R = W - 14, rh = narrow ? 34 : 38, top = 16;
        var minL = narrow ? 34 : 48, span = R - L, lens, k;
        /* display lengths: to scale over the width the loop takes, then lifted to the minimum and the whole scaled back to fit */
        function extent(ls) { var x = 0, mn = 0, mx = 0; rows.forEach(function (r, j) { x += r.d * ls[j]; mn = Math.min(mn, x); mx = Math.max(mx, x); }); return mx - mn; }
        lens = rows.map(function (r) { return Math.abs(r.n); });
        var e0 = extent(lens) || 1; lens = lens.map(function (l) { return l / e0 * span; });
        for (k = 0; k < 6; k++) { lens = lens.map(function (l) { return Math.max(l, minL); }); var ext = extent(lens); if (ext <= span + 0.5) { break; } lens = lens.map(function (l) { return l * span / ext; }); }
        var xs = [0], mnX = 0, mxX = 0; rows.forEach(function (r, j) { xs.push(xs[j] + r.d * lens[j]); mnX = Math.min(mnX, xs[j + 1]); mxX = Math.max(mxX, xs[j + 1]); });
        var off = L + (span - (mxX - mnX)) / 2 - mnX, X = function (v) { return off + v; }, H = top + (rows.length + 1) * rh + 26, s = '';
        var zY = top + rows.length * rh + rh * 0.55;
        /* extension lines at each joint, down to the closed size at the two ends */
        xs.forEach(function (v, j) {
            var y1 = top + Math.max(0, j - 1) * rh + rh * 0.55, y2 = j < rows.length ? top + j * rh + rh * 0.55 : y1;
            if (j === 0 || j === rows.length) { y2 = zY; }
            s += '<line x1="' + f(X(v)) + '" y1="' + f(Math.min(y1, y2) - 8) + '" x2="' + f(X(v)) + '" y2="' + f(Math.max(y1, y2) + 8) + '" class="sk-ext"></line>';
        });
        rows.forEach(function (r, j) {
            var y = top + j * rh + rh * 0.55, x1 = X(xs[j]), x2 = X(xs[j + 1]), cls = r.d > 0 ? 'sk-up' : 'sk-dn', a = Math.min(x1, x2), b = Math.max(x1, x2);
            s += '<line x1="' + f(a + 1) + '" y1="' + f(y) + '" x2="' + f(b - 1) + '" y2="' + f(y) + '" class="' + cls + '"></line>' + head(b, y, 1, cls + 'h') + head(a, y, -1, cls + 'h');
            var t = r.label + ' ' + r.text, tx = (a + b) / 2, tw = t.length * 6.2;
            if (tw > b - a + 60 || (narrow && tw > b - a + 20)) { t = r.label; tw = t.length * 6.2; }
            if (tx - tw / 2 < 2) { tx = 2 + tw / 2; } if (tx + tw / 2 > W - 2) { tx = W - 2 - tw / 2; }
            s += '<text x="' + f(tx) + '" y="' + f(y - 6) + '" class="sk-txt" text-anchor="middle">' + esc(t) + '</text>';
        });
        var za = Math.min(X(0), X(xs[rows.length])), zb = Math.max(X(0), X(xs[rows.length]));
        if (zb - za < 2) { s += '<circle cx="' + f(za) + '" cy="' + f(zY) + '" r="3" class="sk-zh"></circle>'; }
        else { s += '<line x1="' + f(za + 1) + '" y1="' + f(zY) + '" x2="' + f(zb - 1) + '" y2="' + f(zY) + '" class="sk-z"></line>' + head(zb, zY, 1, 'sk-zh') + head(za, zY, -1, 'sk-zh'); }
        var zt = o.z.label + ' ' + o.z.text, ztx = (za + zb) / 2, ztw = zt.length * 6.6;
        if (ztx - ztw / 2 < 2) { ztx = 2 + ztw / 2; } if (ztx + ztw / 2 > W - 2) { ztx = W - 2 - ztw / 2; }
        s += '<text x="' + f(ztx) + '" y="' + f(zY + 18) + '" class="sk-ztxt" text-anchor="middle">' + esc(zt) + '</text>';
        return svg(W, H, s, 'The dimensional chain') + '<figcaption class="small text-body-secondary d-flex flex-wrap justify-content-center column-gap-3"><span><span class="sm-sw sk-sw-up"></span> Increasing</span><span><span class="sm-sw sk-sw-dn"></span> Decreasing</span><span><span class="sm-sw sk-sw-z"></span> Closed size</span>' + (o.sub ? '<span>' + esc(o.sub) + '</span>' : '') + '</figcaption>';
    }
    /* o: { W, curves: [{ m, s, cls, name, pdf (density about the mean, normal when left out), reach (its end either side of the mean) }], bands: [{ a, b, cls, name }], LL, UL, fmt(v), k (shown units per mm), title }: normal curves of the closed size
       against its limits; bands for the worst-case ranges, drawn under the axis */
    function dist(o) {
        var W = Math.max(280, o.W), H = 262, L = 16, R = W - 16, top = 42, B = H - 34 - (o.bands || []).length * 12, s = '';
        var lo = Infinity, hi = -Infinity;
        (o.curves || []).forEach(function (c) { if (c.s > 0) { lo = Math.min(lo, c.m - 4 * c.s); hi = Math.max(hi, c.m + 4 * c.s); } else { lo = Math.min(lo, c.m); hi = Math.max(hi, c.m); } });
        (o.bands || []).forEach(function (b) { lo = Math.min(lo, b.a); hi = Math.max(hi, b.b); });
        [o.LL, o.UL].forEach(function (v) { if (isFinite(v)) { lo = Math.min(lo, v); hi = Math.max(hi, v); } });
        if (!isFinite(lo) || !isFinite(hi)) { return ''; }
        var sp = (hi - lo) || Math.abs(hi) * 0.01 || 1; lo -= sp * 0.06; hi += sp * 0.06;
        function X(v) { return L + (v - lo) / (hi - lo) * (R - L); }
        var pk = 0; (o.curves || []).forEach(function (c) { if (c.s > 0) { pk = Math.max(pk, c.pdf ? c.pdf(0) : 1 / (c.s * Math.sqrt(2 * Math.PI))); } });
        function Y(p) { return B - (pk > 0 ? p / pk : 0) * (B - top); }
        /* the rejected tails, then the curves */
        (o.curves || []).forEach(function (c, ci) {
            if (!(c.s > 0)) { s += '<line x1="' + f(X(c.m)) + '" y1="' + B + '" x2="' + f(X(c.m)) + '" y2="' + top + '" class="' + c.cls + '"></line>'; return; }
            var rc = Math.min(4.5 * c.s, c.reach > 0 ? c.reach * 1.0001 : Infinity), a = Math.max(lo, c.m - rc), b = Math.min(hi, c.m + rc), n = 120, pts = [], i;
            for (i = 0; i <= n; i++) { var x = a + (b - a) * i / n, p = c.pdf ? c.pdf(x - c.m) : Math.exp(-0.5 * Math.pow((x - c.m) / c.s, 2)) / (c.s * Math.sqrt(2 * Math.PI)); pts.push([X(x), Y(p)]); }
            if (ci === 0 && isFinite(o.LL) && isFinite(o.UL)) {
                var tl = pts.filter(function (p) { return p[0] <= X(o.LL); }), tr = pts.filter(function (p) { return p[0] >= X(o.UL); });
                if (tl.length > 1) { s += '<path d="M' + f(tl[0][0]) + ' ' + B + tl.map(function (p) { return 'L' + f(p[0]) + ' ' + f(p[1]); }).join('') + 'L' + f(tl[tl.length - 1][0]) + ' ' + B + 'z" class="sk-rej"></path>'; }
                if (tr.length > 1) { s += '<path d="M' + f(tr[0][0]) + ' ' + B + tr.map(function (p) { return 'L' + f(p[0]) + ' ' + f(p[1]); }).join('') + 'L' + f(tr[tr.length - 1][0]) + ' ' + B + 'z" class="sk-rej"></path>'; }
            }
            s += '<path d="' + pts.map(function (p, i) { return (i ? 'L' : 'M') + f(p[0]) + ' ' + f(p[1]); }).join('') + '" class="' + c.cls + '"></path>';
        });
        s += '<line x1="' + L + '" y1="' + B + '" x2="' + R + '" y2="' + B + '" class="sk-axis"></line>';
        /* the limits */
        s += limits([[(o.labs || ['LL'])[0], o.LL], [(o.labs || ['LL', 'UL'])[1], o.UL]], X, L, R, top, B, o.fmt);
        /* ticks */
        /* ticks at round values of the units shown: k is shown units per unit of the sizes */
        var kk = o.k || 1, raw = (hi - lo) * kk / (W < 480 ? 4 : 7), mag = Math.pow(10, Math.floor(Math.log10(raw))), st = [1, 2, 2.5, 5, 10].map(function (k) { return k * mag; }).filter(function (k) { return k >= raw; })[0], i0, t;
        for (i0 = Math.ceil(lo * kk / st); i0 * st <= hi * kk + 1e-12; i0++) { t = i0 * st / kk; s += '<line x1="' + f(X(t)) + '" y1="' + B + '" x2="' + f(X(t)) + '" y2="' + (B + 4) + '" class="sk-axis"></line><text x="' + f(X(t)) + '" y="' + (B + 15) + '" class="pl-ctxt" text-anchor="middle">' + esc(i0 === 0 ? '0' : o.fmt(t)) + '</text>'; }
        (o.bands || []).forEach(function (b, i) { var y = B + 24 + i * 12; s += '<line x1="' + f(X(b.a)) + '" y1="' + y + '" x2="' + f(X(b.b)) + '" y2="' + y + '" class="' + b.cls + '"></line><line x1="' + f(X(b.a)) + '" y1="' + (y - 4) + '" x2="' + f(X(b.a)) + '" y2="' + (y + 4) + '" class="' + b.cls + '"></line><line x1="' + f(X(b.b)) + '" y1="' + (y - 4) + '" x2="' + f(X(b.b)) + '" y2="' + (y + 4) + '" class="' + b.cls + '"></line>'; });
        s += '<text x="' + L + '" y="12" class="pl-ctitle">' + esc(o.title) + '</text>';
        var cap = (o.curves || []).map(function (c) { return '<span><span class="sm-ln ' + c.sw + '"></span> ' + esc(c.name) + '</span>'; }).concat((o.bands || []).map(function (b) { return '<span><span class="sm-ln ' + b.sw + '"></span> ' + esc(b.name) + '</span>'; }));
        return svg(W, H, s, o.title) + '<figcaption class="small text-body-secondary d-flex flex-wrap justify-content-center column-gap-3">' + cap.join('') + '</figcaption>';
    }
    /* o: { W, items: [{ name, lo, hi, ok, n }], LL, UL, fmt(v), k, title }: the closed range of each combination against the limits */
    function ranges(o) {
        var W = Math.max(280, o.W), items = o.items, rh = 17, L = W < 480 ? 70 : 96, R = W - 14, top = 40, B = top + items.length * rh + 6, H = B + 24, s = '';
        var lo = Math.min(o.LL, Math.min.apply(null, items.map(function (x) { return x.lo; }))), hi = Math.max(o.UL, Math.max.apply(null, items.map(function (x) { return x.hi; })));
        var sp = (hi - lo) || 1; lo -= sp * 0.05; hi += sp * 0.05;
        function X(v) { return L + (v - lo) / (hi - lo) * (R - L); }
        items.forEach(function (it, i) {
            var y = top + i * rh;
            s += '<text x="' + (L - 6) + '" y="' + f(y + rh * 0.7) + '" class="sk-txt" text-anchor="end">' + esc(it.name) + '</text>';
            s += '<rect x="' + f(X(it.lo)) + '" y="' + f(y + 4) + '" width="' + f(Math.max(1.5, X(it.hi) - X(it.lo))) + '" height="' + (rh - 8) + '" rx="2" class="' + (it.ok ? 'sk-okb' : 'sk-badb') + '"><title>' + esc(it.name + ': ' + o.fmt(it.lo) + ' to ' + o.fmt(it.hi)) + '</title></rect>';
            if (it.n) { s += '<text x="' + f(Math.min(X(it.hi) + 4, R - 2)) + '" y="' + f(y + rh * 0.7) + '" class="pl-ctxt" text-anchor="' + (X(it.hi) + 40 > R ? 'end' : 'start') + '">' + esc(String(it.n)) + '</text>'; }
        });
        s += limits([[(o.labs || ['LL'])[0], o.LL], [(o.labs || ['LL', 'UL'])[1], o.UL]], X, L, R, top, B, o.fmt);
        s += '<line x1="' + L + '" y1="' + B + '" x2="' + R + '" y2="' + B + '" class="sk-axis"></line>';
        var kk = o.k || 1, raw = (hi - lo) * kk / (W < 480 ? 4 : 7), mag = Math.pow(10, Math.floor(Math.log10(raw))), st = [1, 2, 2.5, 5, 10].map(function (k) { return k * mag; }).filter(function (k) { return k >= raw; })[0], i0, t;
        for (i0 = Math.ceil(lo * kk / st); i0 * st <= hi * kk + 1e-12; i0++) { t = i0 * st / kk; s += '<line x1="' + f(X(t)) + '" y1="' + B + '" x2="' + f(X(t)) + '" y2="' + (B + 4) + '" class="sk-axis"></line><text x="' + f(X(t)) + '" y="' + (B + 15) + '" class="pl-ctxt" text-anchor="middle">' + esc(i0 === 0 ? '0' : o.fmt(t)) + '</text>'; }
        s += '<text x="' + 2 + '" y="12" class="pl-ctitle">' + esc(o.title) + '</text>';
        return svg(W, H, s, o.title) + '<figcaption class="small text-body-secondary d-flex flex-wrap justify-content-center column-gap-3"><span><span class="sm-sw sk-sw-ok"></span> Fits the limits</span><span><span class="sm-sw sk-sw-bad"></span> Does not fit</span>' + (o.cap ? '<span>' + esc(o.cap) + '</span>' : '') + '</figcaption>';
    }
    /* the lower and upper limits as dashed lines with their values over them: the lower one's name right of its line and the
       upper one's left, between the two; outside the pair when they are too close for that; kept inside the plot; and one name
       for both when even that will not fit */
    function limits(qs, X, L, R, top, B, fmt) {
        var s = '', T = [];
        qs.forEach(function (q, i) {
            if (!isFinite(q[1])) { return; }
            var x = X(q[1]), t = q[0] + ' ' + fmt(q[1]);
            s += '<line x1="' + f(x) + '" y1="' + (top - 6) + '" x2="' + f(x) + '" y2="' + B + '" class="sk-lim"></line>';
            T.push({ i: i, x: x, t: t, w: t.length * 6.4 + 2 });
        });
        function place(o, right) { o.a = right ? 'start' : 'end'; o.tx = right ? o.x + 4 : o.x - 4; o.l = right ? o.tx : o.tx - o.w; o.r = right ? o.tx + o.w : o.tx; }
        function keep(o) { if (o.r > R + 12) { place(o, false); } if (o.l < L - 12) { place(o, true); } }
        T.forEach(function (o) { place(o, o.i === 0); });
        if (T.length === 2) {
            var a = T[0].x <= T[1].x ? T[0] : T[1], b = a === T[0] ? T[1] : T[0];
            if (a.a === 'start' && b.a === 'end' && a.r + 6 > b.l) { place(a, false); place(b, true); }
            T.forEach(keep);
            var p = T[0].x <= T[1].x ? T[0] : T[1], q2 = p === T[0] ? T[1] : T[0];
            if (Math.max(p.l, q2.l) < Math.min(p.r, q2.r) + 6) {
                var o = { x: (p.x + q2.x) / 2, t: T[0].t + ' · ' + T[1].t }; o.w = o.t.length * 6.4 + 2;
                place(o, true); o.tx = o.x - o.w / 2; o.l = o.tx; o.r = o.tx + o.w; o.a = 'start';
                if (o.r > R + 12) { o.tx = R + 12 - o.w; } if (o.tx < L - 12) { o.tx = L - 12; }
                T = [o];
            }
        } else { T.forEach(keep); }
        T.forEach(function (o) { s += '<text x="' + f(o.tx) + '" y="' + (top - 10) + '" class="sk-ltxt" text-anchor="' + o.a + '">' + esc(o.t) + '</text>'; });
        return s;
    }
    window.STACKDRAW = { chain: chain, dist: dist, ranges: ranges, limits: limits };
})();
/* ── Monte Carlo histogram and the bar chart of shares, for the 2-D and 3-D tolerance analysis ── */
(function () {
    'use strict';
    var SD = window.STACKDRAW;
    if (!SD) { return; }
    function f(v) { return isFinite(v) ? Math.round(v * 10) / 10 : 0; }
    function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    function svg(W, H, s, label) { return '<svg viewBox="0 0 ' + Math.round(W) + ' ' + Math.round(H) + '" width="' + Math.round(W) + '" height="' + Math.round(H) + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + esc(label) + '">' + s + '</svg>'; }
    /* o: { W, h: { h: counts, lo, hi, w }, N, m, s, LL, UL, wc: [a, b], fmt, k, title } */
    function hist(o) {
        var W = Math.max(280, o.W), H = 270, L = 16, R = W - 16, top = 42, B = H - 46, s = '', hh = o.h;
        var lo = Math.min(hh.lo, o.wc ? o.wc[0] : Infinity), hi = Math.max(hh.hi, o.wc ? o.wc[1] : -Infinity);
        [o.LL, o.UL].forEach(function (v) { if (isFinite(v)) { lo = Math.min(lo, v); hi = Math.max(hi, v); } });
        var sp = (hi - lo) || Math.abs(hi) * 0.01 || 1; lo -= sp * 0.05; hi += sp * 0.05;
        function X(v) { return L + (v - lo) / (hi - lo) * (R - L); }
        var mx = Math.max.apply(null, hh.h.concat([1])), pk = o.s > 0 ? o.N * hh.w / (o.s * Math.sqrt(2 * Math.PI)) : 0, top2 = Math.max(mx, pk);
        function Y(c) { return B - c / top2 * (B - top); }
        hh.h.forEach(function (c, i) {
            if (!c) { return; }
            var a = hh.lo + i * hh.w, b = a + hh.w, out = (isFinite(o.LL) && b <= o.LL) || (isFinite(o.UL) && a >= o.UL);
            s += '<rect x="' + f(X(a)) + '" y="' + f(Y(c)) + '" width="' + f(Math.max(0.8, X(b) - X(a) - 0.6)) + '" height="' + f(B - Y(c)) + '" class="' + (out ? 'sk-hbad' : 'sk-hbar') + '"></rect>';
        });
        if (o.s > 0 && hh.w > 0) {
            var pts = [], n = 120, a0 = Math.max(lo, o.m - 4.5 * o.s), b0 = Math.min(hi, o.m + 4.5 * o.s);
            for (var i = 0; i <= n; i++) { var x = a0 + (b0 - a0) * i / n; pts.push('L' + f(X(x)) + ' ' + f(Y(o.N * hh.w * Math.exp(-0.5 * Math.pow((x - o.m) / o.s, 2)) / (o.s * Math.sqrt(2 * Math.PI))))); }
            s += '<path d="M' + pts.join('').slice(1) + '" class="sk-c1"></path>';
        }
        s += '<line x1="' + L + '" y1="' + B + '" x2="' + R + '" y2="' + B + '" class="sk-axis"></line>';
        s += SD.limits([['LL', o.LL], ['UL', o.UL]], X, L, R, top, B, o.fmt);
        var kk = o.k || 1, raw = (hi - lo) * kk / (W < 480 ? 4 : 7), mag = Math.pow(10, Math.floor(Math.log10(raw))), st = [1, 2, 2.5, 5, 10].map(function (k) { return k * mag; }).filter(function (k) { return k >= raw; })[0], i0, t;
        for (i0 = Math.ceil(lo * kk / st); i0 * st <= hi * kk + 1e-12; i0++) { t = i0 * st / kk; s += '<line x1="' + f(X(t)) + '" y1="' + B + '" x2="' + f(X(t)) + '" y2="' + (B + 4) + '" class="sk-axis"></line><text x="' + f(X(t)) + '" y="' + (B + 15) + '" class="pl-ctxt" text-anchor="middle">' + esc(i0 === 0 ? '0' : o.fmt(t)) + '</text>'; }
        if (o.wc) { var y = B + 28; s += '<line x1="' + f(X(o.wc[0])) + '" y1="' + y + '" x2="' + f(X(o.wc[1])) + '" y2="' + y + '" class="sk-b3"></line><line x1="' + f(X(o.wc[0])) + '" y1="' + (y - 4) + '" x2="' + f(X(o.wc[0])) + '" y2="' + (y + 4) + '" class="sk-b3"></line><line x1="' + f(X(o.wc[1])) + '" y1="' + (y - 4) + '" x2="' + f(X(o.wc[1])) + '" y2="' + (y + 4) + '" class="sk-b3"></line>'; }
        s += '<text x="' + L + '" y="12" class="pl-ctitle">' + esc(o.title) + '</text>';
        return svg(W, H, s, o.title) + '<figcaption class="small text-body-secondary d-flex flex-wrap justify-content-center column-gap-3"><span><span class="sm-sw sk-sw-hb"></span> Simulated products</span><span><span class="sm-ln sk-l1"></span> Normal curve of the same mean and σ</span>' + (o.wc ? '<span><span class="sm-ln sk-l3"></span> Worst case</span>' : '') + '</figcaption>';
    }
    /* o: { W, items: [{ name, v (share 0..1), d (signed sensitivity text) }], title } */
    function bars(o) {
        var W = Math.max(280, o.W), items = o.items, rh = 22, L = W < 480 ? 90 : 150, R = W - 60, top = 26, H = top + items.length * rh + 10, s = '';
        items.forEach(function (it, i) {
            var y = top + i * rh, w = Math.max(0, it.v) * (R - L);
            s += '<text x="' + (L - 6) + '" y="' + f(y + rh * 0.68) + '" class="sk-txt" text-anchor="end">' + esc(it.name) + '</text><rect x="' + L + '" y="' + f(y + 4) + '" width="' + f(Math.max(it.v > 0 ? 1 : 0, w)) + '" height="' + (rh - 8) + '" rx="2" class="sk-share"></rect><text x="' + f(L + w + 5) + '" y="' + f(y + rh * 0.68) + '" class="pl-ctxt">' + esc(String(+(it.v * 100).toFixed(1)) + ' %') + '</text>';
        });
        s += '<text x="2" y="12" class="pl-ctitle">' + esc(o.title) + '</text>';
        return svg(W, H, s, o.title) + '';
    }
    SD.hist = hist; SD.bars = bars;
})();
