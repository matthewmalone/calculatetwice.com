/* section-draw.js – the pen for sections with toleranced sizes, shared by the retaining ring and O-ring groove pages: outlines
   with broken-off ends, arrows, and sizes outside the part with their deviations stacked after them. Shared code: calc-core.js. */
(function () {
    'use strict';
    var C = window.CORE;
    function f(v) { v = +v; return isFinite(v) ? +v.toFixed(1) : 0; }
    function esc(s) { return C.esc(String(s).replace(/-?NaN|-?Infinity/g, '–')); }
    function Pen() { this.s = ''; this.x0 = 1e9; this.y0 = 1e9; this.x1 = -1e9; this.y1 = -1e9; }
    var Q = Pen.prototype;
    Q.ext = function (x, y) { if (x < this.x0) { this.x0 = x; } if (x > this.x1) { this.x1 = x; } if (y < this.y0) { this.y0 = y; } if (y > this.y1) { this.y1 = y; } };
    Q.poly = function (pts, cls, open, tip) {
        var me = this, d = pts.map(function (q, i) { me.ext(q[0], q[1]); return (i ? 'L' : 'M') + f(q[0]) + ' ' + f(q[1]); }).join('') + (open ? '' : 'Z');
        this.s += '<path d="' + d + '" class="' + cls + '"' + (tip ? ' data-tip="' + esc(tip) + '"' : '') + '/>';
    };
    /* a rectangle between two corners, in any order, with an optional corner radius */
    Q.box = function (xa, ya, xb, yb, cls, tip, r) {
        var x = Math.min(xa, xb), y = Math.min(ya, yb), w = Math.abs(xb - xa), h = Math.abs(yb - ya);
        this.ext(x, y); this.ext(x + w, y + h);
        this.s += '<rect x="' + f(x) + '" y="' + f(y) + '" width="' + f(w) + '" height="' + f(h) + '"' + (r ? ' rx="' + f(Math.min(r, w / 2, h / 2)) + '"' : '') + ' class="' + cls + '"' + (tip ? ' data-tip="' + esc(tip) + '"' : '') + '/>';
    };
    Q.line = function (x1, y1, x2, y2, cls) { this.ext(x1, y1); this.ext(x2, y2); this.s += '<line x1="' + f(x1) + '" y1="' + f(y1) + '" x2="' + f(x2) + '" y2="' + f(y2) + '" class="' + cls + '"/>'; };
    Q.circle = function (x, y, r, cls, tip) { this.ext(x - r, y - r); this.ext(x + r, y + r); this.s += '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(Math.max(0, r)) + '" class="' + cls + '"' + (tip ? ' data-tip="' + esc(tip) + '"' : '') + '/>'; };
    Q.arrow = function (x1, y1, x2, y2) {
        var a = Math.atan2(y2 - y1, x2 - x1), h = 7, w = 0.45;
        this.line(x1, y1, x2 - Math.cos(a) * 4, y2 - Math.sin(a) * 4, 'wd-load');
        this.poly([[x2, y2], [x2 - h * Math.cos(a - w), y2 - h * Math.sin(a - w)], [x2 - h * Math.cos(a + w), y2 - h * Math.sin(a + w)]], 'wd-loadhead');
    };
    /* a curved arrow about a point, from one angle to another in degrees, clockwise from the right */
    Q.arc = function (cx, cy, R, a0, a1) {
        var s = a1 > a0 ? 1 : -1, r = Math.PI / 180, e = a1 - s * 6 / R / r, n = Math.max(6, Math.ceil(Math.abs(e - a0) / 8)), q = [], i, t = a1 * r, u = [-Math.sin(t) * s, Math.cos(t) * s];
        for (i = 0; i <= n; i++) { var a = (a0 + (e - a0) * i / n) * r; q.push([cx + R * Math.cos(a), cy + R * Math.sin(a)]); }
        this.poly(q, 'wd-loadarc', true);
        var x = cx + R * Math.cos(t), y = cy + R * Math.sin(t), b = [cx + R * Math.cos(e * r) - u[0] * 2, cy + R * Math.sin(e * r) - u[1] * 2]; this.poly([[x, y], [b[0] - u[1] * 4, b[1] + u[0] * 4], [b[0] + u[1] * 4, b[1] - u[0] * 4]], 'wd-loadhead');
    };
    /* the zigzag of a part broken off, from one end to the other */
    Q.brk = function (x1, y1, x2, y2) {
        var L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L, m = L / 2, a = 5;
        this.poly([[x1, y1], [x1 + ux * (m - 5), y1 + uy * (m - 5)], [x1 + ux * (m - 2) - uy * a, y1 + uy * (m - 2) + ux * a], [x1 + ux * (m + 2) + uy * a, y1 + uy * (m + 2) - ux * a], [x1 + ux * (m + 5), y1 + uy * (m + 5)], [x2, y2]], 'sd-break', true);
    };
    /* ── Labels: a string, or { t, up, lo } for a size with its deviations ── */
    /* the length of a text at 12 px by the kind of its letters, on the wide side, so that a tolerance placed after it stays clear */
    function tl(s) { var w = 0, i, c; for (i = 0; i < s.length; i++) { c = s.charAt(i); w += /[ØODGQHNUM]/.test(c) ? 9.3 : /[A-VX-Z]/.test(c) ? 8 : /[0-9]/.test(c) ? 7.3 : /[ .,'ijlt()]/.test(c) ? 3.9 : /[mwW]/.test(c) ? 11.5 : /[+±×−–]/.test(c) ? 8 : 6.6; } return w; }
    function lw(L) { if (!L) { return 0; } if (typeof L === 'string') { return tl(L); } var d = Math.max((L.up || '').length, (L.lo || '').length); return tl(L.t) + (d ? 3 + d * 5.5 : 0); }
    function two(L) { return !!(L && typeof L === 'object' && (L.up || L.lo)); }
    Q.label = function (x, y, L, cls, anchor) {
        if (!L) { return; }
        cls = cls || 'wd-dtxt';
        var o = typeof L === 'string' ? { t: L } : L, w = lw(L), x0 = anchor === 'end' ? x - w : anchor === 'middle' ? x - w / 2 : x, tw = tl(o.t);
        this.ext(x0, y - 11); this.ext(x0 + w, y + 4);
        if (two(L)) {
            this.s += '<text x="' + f(x0) + '" y="' + f(y) + '" class="' + cls + '">' + esc(o.t) + '</text>'
                + '<text x="' + f(x0 + tw + 3) + '" y="' + f(y - 5) + '" class="wd-dev">' + esc(o.up || '') + '</text><text x="' + f(x0 + tw + 3) + '" y="' + f(y + 4) + '" class="wd-dev">' + esc(o.lo || '') + '</text>';
        } else { this.s += '<text x="' + f(x) + '" y="' + f(y) + '" class="' + cls + '"' + (anchor ? ' text-anchor="' + anchor + '"' : '') + '>' + esc(o.t) + '</text>'; }
    };
    /* the figures of sizes go over every line, on a ground of their own, so that no extension line runs through them */
    function onTop(P, fn) { var k = P.s; P.s = ''; fn(); P.top = (P.top || '') + P.s.replace(/class="(wd-dtxt|wd-dev)"/g, 'class="$1 cd-bg"'); P.s = k; }
    function tick(P, x, y) { P.line(x - 3, y + 3, x + 3, y - 3, 'wd-dim'); }
    /* a level size. from: where the two extension lines start, one height or two. Its figure sits over the line, or beyond one end
       of it (side 'l' or 'r') when the line is too short for it */
    Q.dimH = function (xa, xb, from, y, L, side) { L = window.CORE.mm(L);
        var me = this, fr = Array.isArray(from) ? from : [from, from], w = lw(L), a = Math.min(xa, xb), b = Math.max(xa, xb);
        [[xa, fr[0]], [xb, fr[1]]].forEach(function (q) { if (q[1] === null) { return; } var dn = y > q[1]; me.line(q[0], q[1] + (dn ? 2 : -2), q[0], y + (dn ? 4 : -4), 'wd-ext'); });
        this.line(a, y, b, y, 'wd-dim'); tick(this, a, y); tick(this, b, y);
        if (b - a >= w + 8) { onTop(this, function () { me.label((a + b) / 2, y - (two(L) ? 9 : 6), L, null, 'middle'); }); }
        else if (side === 'l') { this.line(a - 9, y, a, y, 'wd-dim'); onTop(this, function () { me.label(a - 12, y + 4, L, null, 'end'); }); }
        else { this.line(b, y, b + 9, y, 'wd-dim'); onTop(this, function () { me.label(b + 12, y + 4, L); }); }
    };
    /* an upright size: its figure turned along the line on the outer side, or level beside it when the line is too short. turn: always along the line */
    Q.dimV = function (x, ya, yb, from, L, turn) { L = window.CORE.mm(L);
        var me = this, fr = Array.isArray(from) ? from : [from, from], w = lw(L), a = Math.min(ya, yb), b = Math.max(ya, yb), rt = x > fr[0];
        [[ya, fr[0]], [yb, fr[1]]].forEach(function (q) { if (q[1] === null) { return; } me.line(q[1] + (rt ? 2 : -2), q[0], x + (rt ? 4 : -4), q[0], 'wd-ext'); });
        this.line(x, a, x, b, 'wd-dim'); tick(this, x, a); tick(this, x, b);
        if (turn || b - a >= w + 6) {
            var keep = this.s, bx = [this.x0, this.y0, this.x1, this.y1]; this.s = ''; this.label(0, 0, L, null, 'middle');
            var inner = this.s, lx = rt ? x + (two(L) ? 19 : 15) : x - (two(L) ? 10 : 6), ly = (a + b) / 2;
            this.s = keep; this.x0 = bx[0]; this.y0 = bx[1]; this.x1 = bx[2]; this.y1 = bx[3];
            this.ext(lx - 14, ly - w / 2); this.ext(lx + 5, ly + w / 2);
            onTop(this, function () { me.s += '<g transform="translate(' + f(lx) + ' ' + f(ly) + ') rotate(-90)">' + inner + '</g>'; });
        } else { onTop(this, function () { me.label(rt ? x + 8 : x - 8, (a + b) / 2 + 4, L, null, rt ? 'start' : 'end'); }); }
    };
    /* a size between two points along a slanted direction. The extension lines run along the unit vector n, from g0 and g1 px off the points to the
       size line at off px. The figure stands beyond the size line */
    Q.dimA = function (p, q, n, g0, g1, off, L) { L = window.CORE.mm(L);
        var a = [p[0] + n[0] * off, p[1] + n[1] * off], b = [q[0] + n[0] * off, q[1] + n[1] * off], t = Math.atan2(b[1] - a[1], b[0] - a[0]) - Math.PI / 4, me = this;
        [[p, g0], [q, g1]].forEach(function (v) { me.line(v[0][0] + n[0] * v[1], v[0][1] + n[1] * v[1], v[0][0] + n[0] * (off + 4), v[0][1] + n[1] * (off + 4), 'wd-ext'); });
        this.line(a[0], a[1], b[0], b[1], 'wd-dim'); [a, b].forEach(function (c) { me.line(c[0] - 4.2 * Math.cos(t), c[1] - 4.2 * Math.sin(t), c[0] + 4.2 * Math.cos(t), c[1] + 4.2 * Math.sin(t), 'wd-dim'); });
        this.label((a[0] + b[0]) / 2 + n[0] * 9, (a[1] + b[1]) / 2 + n[1] * 9 + 4, L);
    };
    /* a strip of the thickness w along the middle line pts */
    Q.strip = function (pts, w, cls, tip) {
        var a = [], b = [], i, n = pts.length; for (i = 0; i < n; i++) { var p = pts[Math.max(0, i - 1)], q = pts[Math.min(n - 1, i + 1)], x = q[0] - p[0], y = q[1] - p[1], l = Math.hypot(x, y) || 1; a.push([pts[i][0] - y / l * w / 2, pts[i][1] + x / l * w / 2]); b.unshift([pts[i][0] + y / l * w / 2, pts[i][1] - x / l * w / 2]); }
        this.poly(a.concat(b), cls, false, tip);
    };
    Q.svg = function (label, maxW) {
        var pad = 6, x = this.x0 - pad, y = this.y0 - pad, w = this.x1 - this.x0 + 2 * pad, h = this.y1 - this.y0 + 2 * pad, k = Math.min(1, (maxW || w) / w);
        return '<svg viewBox="' + f(x) + ' ' + f(y) + ' ' + f(w) + ' ' + f(h) + '" width="' + f(w * k) + '" height="' + f(h * k) + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + esc(label) + '">' + this.s + (this.top || '') + '</svg>';
    };
    /* ── Figures in the reader's units ── */
    function imp() { return C.units === 'imp'; }
    function trim(x, d) { return String(+(+x).toFixed(d)); }
    function len(v, d) { var x = C.fromSI('len', v); return trim(x, d === undefined ? (imp() ? 3 : 2) : d); }
    function dev(v) { if (Math.abs(v) < 1e-9) { return '0'; } var x = C.fromSI('len', v); return (x > 0 ? '+' : '−') + trim(Math.abs(x), imp() ? 4 : 3); }
    /* a size with a letter, its figure, its zone and its deviations [upper, lower] in mm */
    function size(sym, v, zone, z) { var o = { t: sym + len(v) + (zone ? ' ' + zone : '') }; if (z) { o.up = dev(z[0]); o.lo = dev(z[1]); } return o; }
    /* rounds the corners of an outline. v: points [x, y] or [x, y, r] with the radius r in px. Each corner becomes a true arc that touches both sides, shorter where the
       sides leave no room. open: a line with two ends in place of a closed outline */
    function round(v, open) {
        var n = v.length, s = [0], i, j, T, co, out = [];
        for (i = 1; i <= n; i++) { s.push(s[i - 1] + (i === n && open ? 0 : Math.hypot(v[i % n][0] - v[i - 1][0], v[i % n][1] - v[i - 1][1]))); } T = s[n];
        function at(x) { if (open) { x = Math.max(0, Math.min(s[n - 1], x)); } else { x = (x % T + T) % T; } var a = 0, b = n, m; while (b - a > 1) { m = (a + b) >> 1; if (s[m] <= x) { a = m; } else { b = m; } } var q = v[(a + 1) % n], l = s[a + 1] - s[a], t = l > 0 ? (x - s[a]) / l : 0; return [v[a][0] + (q[0] - v[a][0]) * t, v[a][1] + (q[1] - v[a][1]) * t]; }
        co = v.map(function (p, i) { return p[2] > 0 ? { i: i, s: s[i], r: p[2], p: p } : null; }).filter(Boolean);
        co.forEach(function (c, j) {
            var a = co[j - 1], b = co[j + 1], room = Math.min(a ? c.s - a.s : open ? 2 * c.s : co.length > 1 ? c.s + T - co[co.length - 1].s : T, b ? b.s - c.s : open ? 2 * (s[n - 1] - c.s) : co.length > 1 ? co[0].s + T - c.s : T) / 2, l = Math.min(c.r, room), k, p, q, h;
            for (k = 0; k < 4; k++) { p = at(c.s - l); q = at(c.s + l); h = Math.abs(Math.atan2((p[0] - c.p[0]) * (q[1] - c.p[1]) - (p[1] - c.p[1]) * (q[0] - c.p[0]), (p[0] - c.p[0]) * (q[0] - c.p[0]) + (p[1] - c.p[1]) * (q[1] - c.p[1]))) / 2; l = Math.min(room, c.r / Math.max(0.05, Math.tan(h))); }
            c.l = l; c.a = at(c.s - l); c.b = at(c.s + l); c.w = Math.sin(h);
        });
        for (i = 0; i < n; i++) {
            var hit = null; for (j = 0; j < co.length; j++) { var d = Math.abs(s[i] - co[j].s); if (!open) { d = Math.min(d, T - d); } if (co[j].i === i || d < co[j].l - 1e-9) { hit = co[j]; if (co[j].i === i) { break; } } }
            if (!hit) { out.push([v[i][0], v[i][1]]); } else if (hit.i === i) { for (j = 0; j <= 10; j++) { var t = j / 10, a0 = (1 - t) * (1 - t), a1 = 2 * t * (1 - t) * hit.w, a2 = t * t, z = a0 + a1 + a2; out.push([(a0 * hit.a[0] + a1 * hit.p[0] + a2 * hit.b[0]) / z, (a0 * hit.a[1] + a1 * hit.p[1] + a2 * hit.b[1]) / z]); } }
        }
        return out;
    }
    window.SECDRAW = { round: round, Pen: Pen, len: len, dev: dev, size: size, width: function (L) { return lw(C.mm(L)); } };
})();
