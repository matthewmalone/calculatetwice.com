/* shells-draw.js – drawings for the shell pages: a thin shell of revolution cut along its axis with its load, a thick
   wall seen end on, and two shells joined, each with its deformed shape. The charts use chart-draw.js. Shared code:
   calc-core.js. */
(function () {
    'use strict';
    var C = window.CORE, PI = Math.PI;
    function f(v) { v = +v; return isFinite(v) ? +v.toFixed(1) : 0; }   /* a value off the page (from inputs that make no sense) draws at nought, never as NaN */
    function esc(s) { return C.esc(String(s).replace(/-?NaN|-?Infinity/g, '–')); }   /* a label from inputs that make no sense reads as a dash */
    function Pen() { this.s = ''; }
    Pen.prototype.line = function (x1, y1, x2, y2, cls) { this.s += '<line x1="' + f(x1) + '" y1="' + f(y1) + '" x2="' + f(x2) + '" y2="' + f(y2) + '" class="' + cls + '"/>'; };
    Pen.prototype.poly = function (pts, cls, open) { this.s += '<' + (open ? 'polyline' : 'polygon') + ' points="' + pts.map(function (p) { return f(p[0]) + ',' + f(p[1]); }).join(' ') + '" class="' + cls + '"/>'; };
    Pen.prototype.path = function (d, cls) { this.s += '<path d="' + d + '" class="' + cls + '"/>'; };
    Pen.prototype.circle = function (x, y, r, cls) { this.s += '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(Math.max(0, r)) + '" class="' + cls + '"/>'; };
    Pen.prototype.text = function (x, y, t, cls, anchor) { this.s += '<text x="' + f(x) + '" y="' + f(y) + '" class="' + cls + '"' + (anchor ? ' text-anchor="' + anchor + '"' : '') + '>' + esc(t) + '</text>'; };
    Pen.prototype.head = function (x, y, ang, cls, s) { if (cls === 'bs-dimhead') { window.CORE.slash(this, x, y, ang); return; } s = s || 6; var a1 = ang + 2.7, a2 = ang - 2.7; this.poly([[x, y], [x + s * Math.cos(a1), y + s * Math.sin(a1)], [x + s * Math.cos(a2), y + s * Math.sin(a2)]], cls); };
    /* an arrow from (x1, y1) to (x2, y2) */
    Pen.prototype.arrow = function (x1, y1, x2, y2, cls, s) {
        var a = Math.atan2(y2 - y1, x2 - x1), L = Math.hypot(x2 - x1, y2 - y1), h = s || 6;
        if (L < 2) { return; }
        this.line(x1, y1, x2 - (h - 1) * Math.cos(a), y2 - (h - 1) * Math.sin(a), cls === 'load' ? 'wd-load' : cls);
        this.head(x2, y2, a, cls === 'load' ? 'wd-loadhead' : 'wd-dimhead', h);
    };
    function svg(W, H, P, label) { return '<svg viewBox="0 0 ' + f(W) + ' ' + f(H) + '" width="' + f(W) + '" height="' + f(H) + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + esc(label) + '">' + P.s + '</svg>'; }

    /* ── A thin shell cut along its axis. o: W, H, shape ('cyl', 'cone', 'sphere'), load (the case id), mer: the meridian
       [[r, z]] from the bottom (pole or apex) up, def: the deformed meridian, t (drawn width), liquid (depth from the
       bottom), band (true for a truncated cone or a band of a sphere), lab {R, H, a, t, d}, supportTop ── */
    function thin(o) {
        var W = Math.max(280, Math.round(o.W || 460)), H = o.H || 300, P = new Pen(), mer = o.mer;
        var rMax = 0, zMax = 0;
        mer.concat(o.def || []).forEach(function (p) { rMax = Math.max(rMax, Math.abs(p[0])); zMax = Math.max(zMax, p[1]); });
        var sc = Math.min((W - 200) / (2 * rMax), (H - (o.load === 'spin' ? 108 : o.load === 'axial' || o.load === 'capped' ? 112 : 84)) / Math.max(zMax, rMax * 0.2))   /* room above for the end loads and the radius */, cx = W / 2 - 14, zb = H - 40;
        var X = function (r) { return cx + r * sc; }, Y = function (z) { return zb - z * sc; }, tw = Math.max(3, Math.min(o.tpx || 4, 8));
        /* the liquid */
        if (o.liquid > 0) {
            var lv = Math.min(o.liquid, zMax), inside = mer.filter(function (p) { return p[1] <= lv; });
            var edge = mer.filter(function (p) { return p[1] > lv; })[0], last = inside[inside.length - 1];
            var rl = edge && last ? last[0] + (edge[0] - last[0]) * (lv - last[1]) / (edge[1] - last[1] || 1) : last ? last[0] : 0;
            var pts = inside.map(function (p) { return [X(p[0]), Y(p[1])]; }).concat([[X(rl), Y(lv)], [X(-rl), Y(lv)]]).concat(inside.slice().reverse().map(function (p) { return [X(-p[0]), Y(p[1])]; }));
            P.poly(pts, 'sh-liquid');
            P.text(X(0), Y(lv / 2) + 4, o.lab.d || '', 'wd-dtxt cd-bg', 'middle');
        }
        /* the wall, both sides, and the deformed wall */
        [1, -1].forEach(function (sg) {
            P.poly(mer.map(function (p) { return [X(sg * p[0]), Y(p[1])]; }), 'sh-wall', true);
            if (o.def) { P.poly(o.def.map(function (p) { return [X(sg * p[0]), Y(p[1])]; }), 'pl-defl', true); }
        });
        P.s = P.s.replace(/class="sh-wall"/g, 'class="sh-wall" style="stroke-width:' + tw + 'px"');
        P.line(cx, Y(0) + 14, cx, Y(zMax) - (o.load === 'spin' ? 58 : 18), 'wd-axis');
        var top = mer[mer.length - 1], bot = mer[0];
        /* the load */
        var L = o.load, n = 7, k, p1, p2, nx, ny, al = 16;
        function normalAt(i) { var a = mer[Math.max(0, i - 1)], b = mer[Math.min(mer.length - 1, i + 1)], dr = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dr, dz) || 1; return [dz / l, -dr / l]; }
        if (L === 'radial' || L === 'capped' || L === 'pressure' || L === 'linear') {
            for (k = 1; k < n; k++) {
                var i = Math.round(k * (mer.length - 1) / n), p = mer[i], nn = normalAt(i), len = L === 'linear' ? al * (1 - p[1] / zMax) + 3 : al;
                [1, -1].forEach(function (sg) {
                    var x0 = X(sg * p[0]), y0 = Y(p[1]), dx = sg * nn[0], dy = -nn[1];
                    P.arrow(x0 + dx * 3, y0 + dy * 3, x0 + dx * (3 + len), y0 + dy * (3 + len), 'load', 6);
                });
            }
        }
        if (L === 'axial' || L === 'capped') {
            [[top, -1], [bot, 1]].forEach(function (e) { [1, -1].forEach(function (sg) { var x0 = X(sg * e[0][0]), y0 = Y(e[0][1]); P.arrow(x0, y0 + e[1] * -4, x0, y0 + e[1] * -24, 'load', 7); }); });
        }
        if (L === 'edge') {
            var a2 = mer[mer.length - 2];
            [1, -1].forEach(function (sg) { var x0 = X(sg * top[0]), y0 = Y(top[1]), dx = sg * (top[0] - a2[0]), dz = top[1] - a2[1], l = Math.hypot(dx, dz) || 1; P.arrow(x0 + dx / l * 4, y0 - dz / l * 4, x0 + dx / l * 26, y0 - dz / l * 26, 'load', 7); });
            if (o.band) { var b2 = mer[1]; [1, -1].forEach(function (sg) { var x0 = X(sg * bot[0]), y0 = Y(bot[1]), dx = sg * (bot[0] - b2[0]), dz = bot[1] - b2[1], l = Math.hypot(dx, dz) || 1; P.arrow(x0 + dx / l * 4, y0 - dz / l * 4, x0 + dx / l * 26, y0 - dz / l * 26, 'load', 7); }); }
        }
        if (L === 'snow') {
            for (k = 0; k <= 8; k++) { var xr = -top[0] + 2 * top[0] * k / 8; P.arrow(X(xr), Y(zMax) - 30, X(xr), Y(zMax) - 8, 'load', 6); }
        }
        if (L === 'weight') { P.arrow(W - 30, Y(zMax * 0.75), W - 30, Y(zMax * 0.75) + 34, 'load', 8); P.text(W - 24, Y(zMax * 0.75) + 22, 'g', 'wd-dtxt', 'start'); }
        if (L === 'spin') {
            /* three quarters of a turn round the axis, above the shell, open at the back, the head at the end of the turn */
            var ry = Y(zMax) - 34, rx = Math.max(16, Math.min(40, top[0] * sc * 0.6)), ey = Math.max(5, rx * 0.3), t0 = 300, t1 = 590, pts = [];
            for (var ta = t0; ta <= t1; ta += 10) { var rad = ta * PI / 180; pts.push(f(cx + rx * Math.cos(rad)) + ' ' + f(ry + ey * Math.sin(rad))); }
            P.path('M' + pts.join('L'), 'wd-loadarc');
            var te = t1 * PI / 180;
            P.head(cx + rx * Math.cos(te), ry + ey * Math.sin(te), Math.atan2(ey * Math.cos(te), -rx * Math.sin(te)), 'wd-loadhead', 7);
            P.text(cx + rx + 8, ry + 4, 'ω', 'wd-ltxt', 'start');
        }
        /* the supports for own weight and liquid: held at the top edge */
        if (o.supportTop) {
            [1, -1].forEach(function (sg) { var x0 = X(sg * top[0]), y0 = Y(top[1]); P.poly([[x0, y0], [x0 + sg * 9, y0 - 12], [x0 - sg * 9, y0 - 12]], 'sh-sup'); });
        }
        /* sizes: R at the top, the height at the right */
        var yr = Y(top[1]) - (o.supportTop ? 18 : 8) - (L === 'axial' || L === 'capped' ? 24 : 0);
        if (L !== 'snow' && L !== 'spin') { P.line(cx, yr, X(top[0]), yr, 'wd-dim'); P.head(X(top[0]), yr, 0, 'bs-dimhead'); P.text((cx + X(top[0])) / 2, yr - 5, o.lab.R, 'wd-dtxt cd-bg', 'middle'); }
        var xh = X(rMax) + 24;
        P.line(xh, Y(bot[1]), xh, Y(top[1]), 'wd-dim'); P.head(xh, Y(bot[1]), PI / 2, 'bs-dimhead'); P.head(xh, Y(top[1]), -PI / 2, 'bs-dimhead');
        P.text(xh + 5, (Y(bot[1]) + Y(top[1])) / 2 + 4, o.lab.H, 'wd-dtxt cd-bg', 'start');
        if (o.lab.a) {
            /* the angle or radius of the bottom, as low inside the shell as it fits clear of the wall */
            var wa = o.lab.a.length * 6.4 + 16 + tw, za = mer[0][1];
            for (var q = 0; q < mer.length; q++) { za = mer[q][1]; if (mer[q][0] * sc >= wa) { break; } }
            P.text(X(0) + 6, Math.min(Y(0) - 8, Y(za) - 2), o.lab.a, 'wd-dtxt cd-bg', 'start');
        }
        P.text(X(-top[0]) - 6, (Y(top[1]) + Y(bot[1])) / 2, o.lab.t, 'wd-dtxt cd-bg', 'end');
        return svg(W, H, P, 'The shell cut along its axis');
    }

    /* ── A thick wall seen end on (a ring), o: W, H, a, b, r (the radius looked at), inner (pressure inside), lab {D, d, r}: the
       outside and bore diameters are dimensioned above the ring, the bore nearer to it; nothing crosses the ring but the
       extension lines of the bore ── */
    function thick(o) {
        var W = Math.max(260, Math.round(o.W || 360)), H = o.H || 300, P = new Pen(), lo = o.inner ? 0 : 22;
        var A = Math.max(30, Math.min((W - 40) / 2 - lo, (H - 72 - 2 * lo) / 2)), sc = A / o.a, B = o.b * sc, cx = W / 2, cy = H - lo - 8 - A;
        P.path('M' + f(cx - A) + ' ' + f(cy) + 'a' + f(A) + ' ' + f(A) + ' 0 1 0 ' + f(2 * A) + ' 0a' + f(A) + ' ' + f(A) + ' 0 1 0 ' + f(-2 * A) + ' 0Z M' + f(cx - B) + ' ' + f(cy) + 'a' + f(B) + ' ' + f(B) + ' 0 1 1 ' + f(2 * B) + ' 0a' + f(B) + ' ' + f(B) + ' 0 1 1 ' + f(-2 * B) + ' 0Z', 'sh-ring');
        if (o.r > o.b && o.r < o.a) { P.circle(cx, cy, o.r * sc, 'sh-look'); }
        var inBore = 2 * B >= String(o.lab.d).length * 6.6 + 24;          /* the bore's diameter fits across the bore */
        if (!(o.inner && B < 26) && !inBore) { P.line(cx - 6, cy, cx + 6, cy, 'wd-axis'); P.line(cx, cy - 6, cx, cy + 6, 'wd-axis'); }
        /* the pressure: arrows onto the loaded face; a bore too small for twelve arrows has four short ones, or is shaded */
        var nA = o.inner ? (B >= 26 ? 12 : B >= 12 ? 4 : 0) : 12, la = o.inner ? Math.min(18, B - 6) : 18;
        if (o.inner && B < 26) { P.circle(cx, cy, B - 1, 'sh-pbore'); }
        for (var k = 0; k < nA; k++) {
            var an = k * 2 * PI / nA + PI / nA, c = Math.cos(an), s = Math.sin(an);
            if (o.inner) { P.arrow(cx + c * (B - 2 - la), cy + s * (B - 2 - la), cx + c * (B - 2), cy + s * (B - 2), 'load', 6); }
            else { P.arrow(cx + c * (A + 20), cy + s * (A + 20), cx + c * (A + 2), cy + s * (A + 2), 'load', 6); }
        }
        /* a diameter above the ring: extension lines up from the ends of the horizontal centre line, arrows out to them */
        function dia(r, y, text) {
            P.line(cx - r, cy - 3, cx - r, y - 4, 'wd-ext'); P.line(cx + r, cy - 3, cx + r, y - 4, 'wd-ext');
            P.line(cx - r, y, cx + r, y, 'wd-dim'); P.head(cx - r, y, PI, 'bs-dimhead'); P.head(cx + r, y, 0, 'bs-dimhead');
            P.text(cx, y - 6, text, 'wd-dtxt cd-bg', 'middle');
        }
        var yI = cy - A - lo - 14;
        if (inBore) {                                    /* across the bore through the centre, so that nothing crosses the wall */
            P.line(cx - B, cy, cx + B, cy, 'wd-dim'); P.head(cx - B, cy, PI, 'bs-dimhead'); P.head(cx + B, cy, 0, 'bs-dimhead');
            P.text(cx, cy - 6, o.lab.d, 'wd-dtxt cd-bg', 'middle');
            dia(A, yI, o.lab.D);
        } else { dia(B, yI, o.lab.d); dia(A, yI - 26, o.lab.D); }
        /* the radius looked at, named under the centre in the wider of the two bands it splits the wall into */
        if (o.r > o.b && o.r < o.a) { var rs = o.r * sc; P.text(cx, cy + (A - rs >= rs - B ? (rs + A) / 2 : (B + rs) / 2) + 4, o.lab.r, 'wd-dtxt cd-bg', 'middle'); }
        return svg(W, H, P, o.sphere ? 'The sphere cut through its centre' : 'End view of the cylinder');
    }

    /* ── Two shells joined, cut along the axis, right half. o: W, H, parts [{mer: [[r, z]], def: [[r, z]], t (px)}],
       joint [r, z], lab {X1, X2} ── */
    function joint(o) {
        var W = Math.max(280, Math.round(o.W || 460)), H = o.H || 300, P = new Pen();
        var r0 = Infinity, r1 = -Infinity, z0 = Infinity, z1 = -Infinity;
        o.parts.forEach(function (p) { p.mer.concat(p.def || []).forEach(function (q) { r0 = Math.min(r0, q[0]); r1 = Math.max(r1, q[0]); z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); }); });
        var axis = r0 <= (r1 - r0) * 0.25, sc, x0;
        if (axis) { r0 = 0; sc = Math.min((W - 110) / (r1 || 1), (H - 70) / (z1 - z0 || 1)); x0 = 40; }
        else { sc = Math.min((W - 110) / Math.max(r1 - r0, (z1 - z0) * 0.3), (H - 70) / (z1 - z0 || 1)); x0 = W / 2 - (r0 + r1) / 2 * sc; }
        var yb = H - 34 + z0 * sc;
        var X = function (r) { return x0 + r * sc; }, Y = function (z) { return yb - z * sc; };
        if (axis) { P.line(X(0), Y(z0) + 12, X(0), Y(z1) - 12, 'wd-axis'); }
        o.parts.forEach(function (p, i) {
            var pts = p.mer.map(function (q) { return [X(q[0]), Y(q[1])]; });
            P.poly(pts, i ? 'sh-wall2' : 'sh-wall', true);
            if (p.def) { P.poly(p.def.map(function (q) { return [X(q[0]), Y(q[1])]; }), 'pl-defl', true); }
            if (p.fixed) { var e = pts[0]; P.poly([[e[0] - 10, e[1]], [e[0] + 10, e[1]], [e[0] + 10, e[1] + 10], [e[0] - 10, e[1] + 10]], 'sh-fix'); }
            if (p.label) { var m = pts[Math.floor(pts.length * 0.55)]; P.text(m[0] + 10, m[1], p.label, 'wd-dtxt cd-bg', 'start'); }
        });
        P.s = P.s.replace(/class="sh-wall"/g, 'class="sh-wall" style="stroke-width:' + Math.max(3, Math.min(o.parts[0].t || 4, 9)) + 'px"');
        if (o.parts[1]) { P.s = P.s.replace(/class="sh-wall2"/g, 'class="sh-wall2" style="stroke-width:' + Math.max(3, Math.min(o.parts[1].t || 4, 9)) + 'px"'); }
        if (o.joint) { P.circle(X(o.joint[0]), Y(o.joint[1]), 4.5, 'sh-joint'); }
        if (o.ring) { var rj = o.joint; P.arrow(X(rj[0]) + 30, Y(rj[1]), X(rj[0]) + 5, Y(rj[1]), 'load', 7); }
        return svg(W, H, P, 'The joined shells cut along the axis');
    }
    /* ── The shell as a solid of revolution, shaded, seen from a little above (elev about 25°) or from straight above
       (elev 90°, the top view). o: W, H, elev (degrees), parts [{mer: [[r, z]] from the bottom up, t (mm), b (true: the
       second part, drawn tinted), flat (a plate)}], ring [r, z] (a load ring to mark), dims {D: label for the diameter
       across the top, H: label for the height} ── */
    var SHADES = 17;
    function solid(o) {
        var W = Math.max(220, Math.round(o.W || 360)), H = o.H || 260, P = new Pen(), e = (o.elev === undefined ? 25 : o.elev) * PI / 180;
        var ce = Math.cos(e), se = Math.sin(e), N = 48, L = [-0.45, 0.55, 0.7], ll = Math.hypot(L[0], L[1], L[2]);
        L = L.map(function (v) { return v / ll; });
        /* the meridian in steps of about the same length */
        function resample(m, n) {
            var d = [0], i, out = [];
            for (i = 1; i < m.length; i++) { d.push(d[i - 1] + Math.hypot(m[i][0] - m[i - 1][0], m[i][1] - m[i - 1][1])); }
            var tot = d[d.length - 1] || 1, j = 0;
            for (i = 0; i <= n; i++) {
                var at = tot * i / n;
                while (j < m.length - 2 && d[j + 1] < at) { j++; }
                var u = (at - d[j]) / ((d[j + 1] - d[j]) || 1);
                out.push([m[j][0] + (m[j + 1][0] - m[j][0]) * u, m[j][1] + (m[j + 1][1] - m[j][1]) * u]);
            }
            return out;
        }
        function pr(r, th, z) { var X = r * Math.cos(th), Yd = r * Math.sin(th); return [X, -z * ce + Yd * se, Yd * ce + z * se]; }
        var quads = [], bx = [1e9, -1e9, 1e9, -1e9];
        o.parts.forEach(function (pt) {
            var m = resample(pt.mer, Math.max(6, Math.min(36, pt.mer.length * 2)));
            for (var i = 0; i < m.length - 1; i++) {
                var a = m[i], b = m[i + 1], dr = b[0] - a[0], dz = b[1] - a[1], dl = Math.hypot(dr, dz) || 1, nr = dz / dl, nz = -dr / dl;
                for (var k = 0; k < N; k++) {
                    var t0 = 2 * PI * k / N, t1 = 2 * PI * (k + 1) / N, tm = (t0 + t1) / 2;
                    var q = [pr(a[0], t0, a[1]), pr(a[0], t1, a[1]), pr(b[0], t1, b[1]), pr(b[0], t0, b[1])];
                    var n3 = [nr * Math.cos(tm), nr * Math.sin(tm), nz], fac = n3[1] * ce + n3[2] * se, inner = false;
                    if (fac < 0) { n3 = n3.map(function (v) { return -v; }); inner = !pt.flat; }
                    var lit = Math.max(0, n3[0] * L[0] + n3[1] * L[1] + n3[2] * L[2]), sh = inner ? 0.12 + 0.4 * lit : 0.38 + 0.62 * lit;
                    var dep = (q[0][2] + q[1][2] + q[2][2] + q[3][2]) / 4;
                    q.forEach(function (c) { bx[0] = Math.min(bx[0], c[0]); bx[1] = Math.max(bx[1], c[0]); bx[2] = Math.min(bx[2], c[1]); bx[3] = Math.max(bx[3], c[1]); });
                    quads.push({ q: q, d: dep, c: (pt.b ? 'sh-b' : 'sh-q') + Math.max(0, Math.min(SHADES - 1, Math.round(sh * (SHADES - 1)))) });
                }
            }
        });
        var pad = 26, sc = Math.min((W - 2 * pad) / ((bx[1] - bx[0]) || 1), (H - 2 * pad - (o.dims && o.dims.D ? 34 : 0)) / ((bx[3] - bx[2]) || 1));
        var ox = W / 2 - (bx[0] + bx[1]) / 2 * sc, oy = pad - bx[2] * sc;
        function SX(v) { return ox + v * sc; }
        function SY(v) { return oy + v * sc; }
        quads.sort(function (u, v) { return u.d - v.d; });
        var byC = {};
        quads.forEach(function (u) { (byC[u.c] = byC[u.c] || []).push('M' + u.q.map(function (c) { return f(SX(c[0])) + ' ' + f(SY(c[1])); }).join('L') + 'Z'); });
        /* one path for each run of the same shade, kept in depth order */
        var run = null, d = '';
        quads.forEach(function (u) {
            var seg = 'M' + u.q.map(function (c) { return f(SX(c[0])) + ' ' + f(SY(c[1])); }).join('L') + 'Z';
            if (u.c !== run) { if (run) { P.path(d, 'sh-face ' + run); } run = u.c; d = ''; }
            d += seg;
        });
        if (run) { P.path(d, 'sh-face ' + run); }
        /* the open edges as rings as thick as the wall, and the outline */
        o.parts.forEach(function (pt, i) {
            [[pt.mer[0], i === 0], [pt.mer[pt.mer.length - 1], i === o.parts.length - 1]].forEach(function (ed) {
                var p = ed[0];
                if (!ed[1] || p[0] <= 1e-9 || pt.flat || pt.closed) { return; }
                var tw2 = Math.max(1.8 / sc, pt.t || 0), ro = p[0] + tw2 / 2, ri = Math.max(0, p[0] - tw2 / 2), dd = '';
                [ro, ri].forEach(function (rr, j) {
                    var pts = [];
                    for (var k = 0; k <= 72; k++) { var c = pr(rr, (j ? -1 : 1) * 2 * PI * k / 72, p[1]); pts.push(f(SX(c[0])) + ' ' + f(SY(c[1]))); }
                    dd += 'M' + pts.join('L') + 'Z';
                });
                P.s += '<path d="' + dd + '" class="sh-rim" fill-rule="evenodd"/>';
            });
        });
        /* the outline: the sides of each part, and the edge of a flat one */
        o.parts.forEach(function (pt) {
            if (o.elev !== 90 && !pt.flat) {
                /* the outline of a surface of revolution: the places where the line of sight touches it, at sin θ = −nz sin e ÷ (nr cos e) */
                var mm = resample(pt.mer, 160);
                [1, -1].forEach(function (sd) {
                    var dd = '', on = false;
                    mm.forEach(function (q, i) {
                        var a = mm[Math.max(0, i - 1)], b = mm[Math.min(mm.length - 1, i + 1)], s = -(-(b[0] - a[0])) * se / (((b[1] - a[1]) || 1e-12) * ce), ok = Math.abs(s) <= 1, th = Math.asin(Math.max(-1, Math.min(1, s)));
                        if (ok || on) { var c = pr(q[0], sd > 0 ? th : PI - th, q[1]); dd += (on ? 'L' : 'M') + f(SX(c[0])) + ' ' + f(SY(c[1])); }
                        on = ok;
                    });
                    P.s += '<path d="' + dd + '" class="sh-edge"/>';
                });
            }
            if (pt.flat) {
                var rr = Math.max(pt.mer[0][0], pt.mer[pt.mer.length - 1][0]), zz = pt.mer[0][1], ep = [];
                for (var k2 = 0; k2 <= 72; k2++) { var c2 = pr(rr, 2 * PI * k2 / 72, zz); ep.push(f(SX(c2[0])) + ' ' + f(SY(c2[1]))); }
                P.s += '<path d="M' + ep.join('L') + 'Z" class="sh-edge"/>';
            }
        });
        if (o.ring) {
            /* the near half only: the far half is behind the part */
            var rp = [];
            for (var k = 0; k <= 36; k++) { var c = pr(o.ring[0], PI * k / 36, o.ring[1]); rp.push(f(SX(c[0])) + ' ' + f(SY(c[1]))); }
            P.s += '<path d="M' + rp.join('L') + '" class="sh-ringload"/>';
        }
        /* the axis */
        if (o.elev !== 90) {
            var zt = -1e9, zb = 1e9; o.parts.forEach(function (pt) { pt.mer.forEach(function (q) { zt = Math.max(zt, q[1]); zb = Math.min(zb, q[1]); }); });
            var a1 = pr(0, 0, zb), a2 = pr(0, 0, zt);
            P.line(SX(a1[0]), SY(a1[1]) + 14, SX(a2[0]), SY(a2[1]) - 14, 'wd-axis');
        } else {
            var rm = 0; o.parts.forEach(function (pt) { pt.mer.forEach(function (q) { rm = Math.max(rm, q[0]); }); });
            P.line(SX(-rm) - 12, SY(0), SX(rm) + 12, SY(0), 'wd-axis'); P.line(SX(0), SY(-rm) - 12, SX(0), SY(rm) + 12, 'wd-axis');
        }
        /* sizes: the diameter across the widest place, in the top view; the height beside the 3D view */
        if (o.dims && o.dims.D && o.elev === 90) {
            var rw = 0; o.parts.forEach(function (pt) { pt.mer.forEach(function (q) { rw = Math.max(rw, q[0] + (pt.t || 0) / 2); }); });
            var yd = SY(rw) + 32;
            P.line(SX(-rw), SY(0), SX(-rw), yd + 4, 'wd-ext'); P.line(SX(rw), SY(0), SX(rw), yd + 4, 'wd-ext');
            P.line(SX(-rw), yd, SX(rw), yd, 'wd-dim'); P.head(SX(-rw), yd, PI, 'bs-dimhead'); P.head(SX(rw), yd, 0, 'bs-dimhead');
            P.text(SX(0), yd - 6, o.dims.D, 'wd-dtxt cd-bg', 'middle');
        }
        return svg(W, H, P, o.elev === 90 ? 'Top view of the shell' : 'The shell in three dimensions');
    }
    window.SHDRAW = { thin: thin, thick: thick, joint: joint, solid: solid };
})();
