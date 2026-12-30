/* anchorage.js – column base plates after AISC Design Guide 1, and anchors in concrete after ACI 318-19, chapter 17: steel, breakout, pullout, side-face blowout, bond and pryout in
   tension and shear with their interaction. mm, N, MPa. */
(function () {
    'use strict';
    var PI = Math.PI, E1 = 1 + 1e-9;

    /* ── The member on the plate ── q: ty, d (depth along the bending, x), b (width across it, y), t (flange or wall), tw (web), g (gap of two channels).
       ty: 'ib' I or H, 'ch' channel, 'cc' two channels back to back, 'cb' two channels toe to toe, 'shs', 'rhs', 'chs', 'sq' solid bar, 'rd' round bar, 'ang' angle, 'tee', 'crs' crossed plates.
       The centroid stands at the centre of the plate. x: [left, right] and y: [below, above], the lines about which the plate bends, from the centroid. e: the same to the outside of the member.
       The plate bends at 0.95 of a depth that ends in a flange or a wall, at 0.8 of a width that ends in free edges and at 0.8 of a round section.
       li: length for the plate inside an open section, X: its factor for a small pressure. xf: middle of the flange on the side of the anchors. only: true for a member that is covered for a centred load only */
    function member(q) {
        var s = { ty: q.ty, d: q.d, b: q.b, t: q.t || 0, tw: q.tw || 0, web: 0, li: 0, X: 0 }, d, b, A, xc, yc;
        if (q.ty === 'cc') { s.gap = q.g || 0; s.one = q.tw; s.b = 2 * q.b + s.gap; s.tw = 2 * q.tw + s.gap; } if (q.ty === 'cb') { s.b = 2 * q.b; } if (q.ty === 'shs' || q.ty === 'chs' || q.ty === 'rd') { s.b = q.d; } d = s.d; b = s.b;
        s.round = q.ty === 'chs' || q.ty === 'rd'; s.closed = s.round || q.ty === 'cb' || q.ty === 'shs' || q.ty === 'rhs' || q.ty === 'sq'; s.only = q.ty === 'ang' || q.ty === 'tee' || q.ty === 'crs'; s.xf = s.round ? 0.4 * d : q.ty === 'sq' ? 0.475 * d : d / 2 - s.t / 2;
        s.e = { x: [d / 2, d / 2], y: [b / 2, b / 2] }; s.x = [0.475 * d, 0.475 * d]; s.y = [0.475 * b, 0.475 * b];
        if (s.round) { s.x = [0.4 * d, 0.4 * d]; s.y = s.x; }
        else if (q.ty === 'ib' || q.ty === 'cc') { s.y = [0.4 * b, 0.4 * b]; s.li = Math.sqrt(d * b) / 4; s.X = 4 * d * b / Math.pow(d + b, 2); }
        else if (q.ty === 'ch') { A = s.tw * d + 2 * (b - s.tw) * s.t; yc = (s.tw * d * s.tw / 2 + (b - s.tw) * s.t * (b + s.tw)) / A; s.e.y = [yc, b - yc]; s.y = [yc, Math.max(0, 0.8 * b - yc)]; s.web = s.tw / 2 - yc; s.li = Math.sqrt(2 * d * b) / 4; }
        else if (q.ty === 'ang') { A = (d + b - s.t) * s.t; xc = (d * s.t * d / 2 + (b - s.t) * s.t * s.t / 2) / A; yc = (d * s.t * s.t / 2 + (b - s.t) * s.t * (b + s.t) / 2) / A; s.e = { x: [xc, d - xc], y: [yc, b - yc] }; s.tw = s.t; }
        else if (q.ty === 'tee') { A = b * s.t + (d - s.t) * s.tw; xc = (b * s.t * s.t / 2 + (d - s.t) * s.tw * (d + s.t) / 2) / A; s.e.x = [xc, d - xc]; }
        else if (q.ty === 'crs') { s.tw = s.t; }
        return s;
    }

    /* The area of the plate within the distance c of an angle, a T section or crossed plates: two rectangles made larger by c on all sides, cut by the edges of the plate */
    function around(s, N, B, c) {
        var x0 = -s.e.x[0], x1 = s.e.x[1], y0 = -s.e.y[0], y1 = s.e.y[1], t = s.t, w = s.tw, L = s.ty === 'ang' ? [[x0, x1, y0, y0 + t], [x0, x0 + t, y0, y1]] : s.ty === 'tee' ? [[x0, x0 + t, y0, y1], [x0, x1, -w / 2, w / 2]] : [[x0, x1, -t / 2, t / 2], [-t / 2, t / 2, y0, y1]], a = function (q) { return Math.max(0, q[1] - q[0]) * Math.max(0, q[3] - q[2]); };
        L = L.map(function (q) { return [Math.max(-N / 2, q[0] - c), Math.min(N / 2, q[1] + c), Math.max(-B / 2, q[2] - c), Math.min(B / 2, q[3] + c)]; });
        return { rects: L, A: a(L[0]) + a(L[1]) - a([Math.max(L[0][0], L[1][0]), Math.min(L[0][1], L[1][1]), Math.max(L[0][2], L[1][2]), Math.min(L[0][3], L[1][3])]) };
    }
    /* These sections by the effective area method of EN 1993-1-8, 6.2.5: the concrete carries its full strength on a strip of the width c round the section, and the plate bends elastically as a cantilever of the length c.
       The plate is not thinner than the section. o.tp: the entered thickness, for its own effective area */
    function effective(r, o, s) {
        var k = Math.sqrt(3 * r.fmax / (o.phiB * o.Fy)), A = function (c) { return around(s, o.N, o.B, c).A; }, need = o.P / r.fmax, lo = 0, hi = o.N + o.B, i, m; r.kind = 'axial'; r.eff = true; r.e = 0; r.T = 0; r.Y = o.N; r.over = need > o.N * o.B * (1 + 1e-9);
        if (r.over || A(0) >= need) { hi = r.over ? hi : 0; } else { for (i = 0; i < 80; i++) { m = (lo + hi) / 2; if (A(m) < need) { lo = m; } else { hi = m; } } }
        r.c = hi; r.te = hi * k; r.tmin = Math.max(s.t, s.tw); r.tr = Math.max(r.te, r.tmin); r.by = r.te >= r.tmin ? 'e' : 'k'; r.An = need; r.t = [r.te, r.tmin]; r.ce = o.tp / k; var z = around(s, o.N, o.B, r.ce); r.Ae = z.A; r.rects = z.rects; r.fp = o.P / z.A; r.cap = z.A * r.fmax;
        r.uc = r.fp / r.fmax; r.bear = !r.over; r.lam = 1; r.li = 0; return r;
    }

    /* The strips of the width c outside and inside the walls of a hollow section, cut by the edges of the plate: a function that gives the area at x ≥ a and its first moment about the centre of the plate */
    function tube(s, N, B, c) {
        var hN = N / 2, hB = B / 2;
        if (s.round) {
            /* a circle of the radius R, cut at y = ± cap and x = ± lim */
            var circle = function (R, cap, lim, a) {
                if (R <= 0) { return [0, 0]; } var L = Math.min(R, lim), xc = R > cap ? Math.sqrt(R * R - cap * cap) : 0, g = function (x) { return (x * Math.sqrt(Math.max(0, R * R - x * x)) + R * R * Math.asin(Math.min(1, x / R))) / 2; }, k = function (x) { return -Math.pow(Math.max(0, R * R - x * x), 1.5) / 3; }, h = Math.min(cap, R);
                var p0 = function (x) { var u = Math.abs(x), v = u <= xc ? h * u : h * xc + g(u) - g(xc); return x < 0 ? -v : v; }, p1 = function (x) { var u = Math.abs(x); return u <= xc ? h * u * u / 2 : h * xc * xc / 2 + k(u) - k(xc); }; a = Math.max(-L, Math.min(L, a)); return [2 * (p0(L) - p0(a)), 2 * (p1(L) - p1(a))];
            };
            return function (a) { var p = circle(s.d / 2 + c, hB, hN, a), q = circle(s.d / 2 - s.t - c, Infinity, Infinity, a); return [p[0] - q[0], p[1] - q[1]]; };
        }
        var Xo = Math.min(hN, s.d / 2 + c), Yo = Math.min(hB, s.b / 2 + c), Xi = Math.max(0, s.d / 2 - s.t - c), Yi = Math.max(0, s.b / 2 - (s.ty === 'cb' ? s.tw : s.t) - c), box = function (X, Y, a) { a = Math.max(-X, Math.min(X, a)); return [2 * Y * (X - a), Y * (X * X - a * a)]; }; if (!Xi || !Yi) { Xi = Yi = 0; }
        return function (a) { var p = box(Xo, Yo, a), q = box(Xi, Yi, a); return [p[0] - q[0], p[1] - q[1]]; };
    }
    /* A plate of the thickness tp under a hollow section by the effective area method of EN 1993-1-8, 6.2.5 and 6.2.8: the concrete carries its full strength on these strips, from the pressed side inwards. Without anchor tension when
       the load lies within the reach of the strips, otherwise with the tension that balances the moment about the anchors. ok: the plate carries the load, T: the tension of the row */
    function strips(r, o, s, tp) {
        var c = tp / r.kt, part = tube(s, o.N, o.B, c), P = o.P, M = Math.abs(o.M), hN = o.N / 2, find = function (lo, f, want) { var hi = hN, i, m; for (i = 0; i < 70; i++) { m = (lo + hi) / 2; if (f(m) > want) { lo = m; } else { hi = m; } } return lo; }, a, z;
        if (P > 0 && r.fmax * part(-hN)[0] >= P * E1) { a = find(-hN, function (x) { return part(x)[0]; }, P / r.fmax); z = part(a); if (M <= P * z[1] / z[0] * (1 + 1e-9)) { return { ok: true, T: 0, c: c, A: z[0] }; } }
        var arm = function (x) { var q = part(x); return r.fmax * (q[1] + r.f * q[0]); }, want = P * r.f + M; if (arm(-r.f) < want * E1) { return { ok: false, c: c }; }
        a = find(-r.f, arm, want); z = part(a); var T = Math.max(0, r.fmax * z[0] - P), q = { T: T, ys: r.ys, sy: r.sy, f: r.f, x: r.x, Mt: 0 }; anchorBend(q, o, s, o.B / 2); return { ok: Math.sqrt(4 * q.Mt / (o.phiB * o.Fy)) <= tp * (1 + 1e-9), T: T, c: c, A: z[0] };
    }

    /* the hole of an anchor in the plate: 6 mm over its diameter, AS 4100 */
    function hole(d) { return d + 6; }
    function len(v) { return window.HUI ? window.HUI.show('len', v, 3) : v + ' mm'; }

    /* ── Base plate ── o: P (compression, negative for uplift), M, N (length along the bending), B, s (the member), fc, ratio A2 ÷ A1, ed (edge to anchor), na (anchors on each side), da (their diameter),
       Fy, phiC, phiB, tp (the entered thickness, for the effective area) ── the plate presses on the concrete evenly over the length Y at the edge */
    function plate(o) {
        var r = {}, fa = Math.min(2, Math.sqrt(Math.max(1, o.ratio))), hN = o.N / 2, hB = o.B / 2, s = o.s, na = o.na || 2, i; r.fmax = o.phiC * 0.85 * o.fc * fa; r.q = r.fmax * o.B; r.f = hN - o.ed;
        if (Math.max(s.e.x[0], s.e.x[1]) > hN + 1e-6 || Math.max(s.e.y[0], s.e.y[1]) > hB + 1e-6) { return { err: s.only || s.ty === 'ch' ? 'The plate must cover the member with its centroid at the centre of the plate.' : 'The plate must be at least as large as the column.', badge: 'Check the plate' }; }
        r.m = hN - Math.min(s.x[0], s.x[1]); r.n = hB - Math.min(s.y[0], s.y[1]);
        if (r.f <= 0) { return { err: 'The anchors must lie between the edge and the centre of the plate.', badge: 'Check the anchors' }; }
        if (s.only && (Math.abs(o.M) > 1e-9 || o.P < 0)) { return { err: 'Angles, T sections and crossed plates are covered for a centred compression only. Remove the moment and the uplift, or choose another section.', badge: 'Not covered' }; }
        /* the anchors of one row. Every hole has to lie inside the plate, clear of the other holes, and clear of the member */
        r.dh = o.da ? hole(o.da) : 0; if (o.ed < r.dh / 2 * E1 || hB < r.dh / 2 * E1) { return { err: 'The anchor holes of ' + len(r.dh) + ' cut the edge of the plate. The distance from the edge to the anchor must be over ' + len(r.dh / 2) + '.', badge: 'Check the anchors' }; }
        r.ys = []; for (i = 0; i < na; i++) { r.ys.push(na === 1 ? 0 : -hB + o.ed + i * (o.B - 2 * o.ed) / (na - 1)); } r.sy = na > 1 ? (o.B - 2 * o.ed) / (na - 1) : Infinity; r.gap = Math.min(r.sy, 2 * r.f);
        if (r.gap < r.dh * E1) { return { err: 'The anchors stand ' + len(r.gap) + ' apart, so their holes of ' + len(r.dh) + ' overlap. ' + (r.sy < 2 * r.f ? 'Use fewer anchors on each side, a smaller distance to the edge or a wider plate.' : 'Use a smaller distance to the edge or a longer plate.'), badge: 'Check the anchors' }; }
        var c = r.dh / 2, hit = s.only ? around(s, o.N, o.B, 0).rects.some(function (q) { return [-r.f, r.f].some(function (x) { return r.ys.some(function (y) { return Math.hypot(Math.max(q[0] - x, 0, x - q[1]), Math.max(q[2] - y, 0, y - q[3])) < c; }); }); }) : r.ys.some(function (y) { var v = Math.abs(y); if (s.round) { return Math.hypot(r.f, y) < s.d / 2 + c; } if (r.f >= s.d / 2 + c) { return false; } if (s.closed) { return v < s.b / 2 + c; } return (r.f > s.d / 2 - s.t - c && y > -s.e.y[0] - c && y < s.e.y[1] + c) || Math.abs(y - s.web) < s.tw / 2 + c; });
        if (hit) { return { err: s.closed ? 'Anchors lie under the column. Move them to the outside, or widen the plate.' : 'Anchors lie under the ' + (s.only ? 'section' : 'web or the flange of the column') + '. Change their distance to the edge or their number.', badge: 'Check the anchors' }; }
        if (s.only) { return effective(r, o, s); }
        r.e = o.P > 0 ? Math.abs(o.M) / o.P : Infinity; r.T = 0; r.fp = 0; r.Y = 0;
        if (o.P > 0) {
            r.ec = hN - o.P / (2 * r.q); if (o.P > r.q * o.N * E1) { r.over = true; }
            if (r.e <= r.ec) { r.kind = r.e < 1e-9 ? 'axial' : 'small'; r.Y = o.N - 2 * r.e; r.fp = o.P / (o.B * r.Y); }
            else {
                /* the length Y that balances the moment about the anchors. It counts only with an anchor force of zero or more: a longer block than the load needs would ask the anchors to push */
                r.kind = 'large'; var a = r.f + hN, D = a * a - 2 * o.P * (r.e + r.f) / r.q, y = a - Math.sqrt(Math.max(0, D)), T = r.q * y - o.P; r.fp = r.fmax; if (D < 0 || T < -1e-9 * o.P) { r.fail = true; r.Y = Math.min(o.N, D < 0 ? a : o.P / r.q); r.T = Math.max(0, r.q * r.Y - o.P); } else { r.Y = y; r.T = Math.max(0, T); }
            }
        } else {
            /* uplift: both rows of anchors pull, or one row and the concrete when the moment is large */
            var U = -o.P, e = U > 1e-9 ? Math.abs(o.M) / U : Infinity; if (U < 1e-9 && Math.abs(o.M) < 1e-6) { r.kind = 'none'; }
            else if (e <= r.f) { r.kind = 'up'; r.T = U / 2 + Math.abs(o.M) / (2 * r.f); r.T2 = U / 2 - Math.abs(o.M) / (2 * r.f); }
            else { r.kind = 'large'; var s2 = r.f + hN, D2 = s2 * s2 - 2 * (Math.abs(o.M) - U * r.f) / r.q; if (D2 < 0) { r.fail = true; r.Y = s2; } else { r.Y = s2 - Math.sqrt(D2); } r.fp = r.fmax; r.T = r.q * r.Y + U; }
        }
        /* bending of the plate as a cantilever over the concrete, inside an open member, and from the anchors in tension. All moments for each unit of width */
        var th = function (M) { return Math.sqrt(4 * Math.max(0, M) / (o.phiB * o.Fy)); }, lam = 1, uc = Math.min(1, r.fp / r.fmax), X = Math.min(1, s.X * uc), in_ = s.li > 0 && r.fp > 0 ? Math.max(0, Math.min(1, (r.Y - (hN - s.d / 2 + s.t)) / s.li)) : 0;
        if (s.X) { lam = Math.min(1, 2 * Math.sqrt(X) / (1 + Math.sqrt(1 - X))); } r.lam = lam; r.li = s.li; r.Mm = r.fp <= 0 ? 0 : r.Y >= r.m ? r.fp * r.m * r.m / 2 : r.fp * r.Y * (r.m - r.Y / 2); r.Mn = r.fp * r.n * r.n / 2; r.Ml = in_ * r.fp * Math.pow(lam * s.li, 2) / 2;
        r.x = r.f - s.xf; r.Mt = 0; r.arm = 0; if (r.T > 0) { anchorBend(r, o, s, hB); }
        r.t = [th(r.Mm), th(r.Mn), th(r.Ml), th(r.Mt)]; r.tr = Math.max.apply(null, r.t); r.by = ['m', 'n', 'l', 't'][r.t.indexOf(r.tr)]; r.uc = r.fp / r.fmax; r.bear = !r.over && !r.fail; r.tg = r.tr; r.Tm = r.T;
        /* the second check of a hollow section. The plate needs the larger thickness, and the anchors the larger tension */
        if (r.bear && (s.ty === 'shs' || s.ty === 'rhs' || s.ty === 'chs' || s.ty === 'cb') && (r.kind === 'axial' || r.kind === 'small' || r.kind === 'large')) {
            r.kt = Math.sqrt(3 * r.fmax / (o.phiB * o.Fy)); var lo = 0, hi = r.kt * (o.N + o.B), j, mid; if (strips(r, o, s, hi).ok) {
                for (j = 0; j < 70; j++) { mid = (lo + hi) / 2; if (strips(r, o, s, mid).ok) { hi = mid; } else { lo = mid; } } r.two = true; r.te = hi; r.t.push(hi); if (hi > r.tr) { r.tr = hi; r.by = 'e'; }
                if (o.tp) { r.z = strips(r, o, s, o.tp); if (r.z.T > r.Tm) { r.Tm = r.z.T; } }
            }
        }
        return r;
    }
    /* bending from the anchors: the whole row over the full width of the plate, and each anchor over the width of a spread at 45° to the nearest wall, flange or web, whichever asks for more.
       Between the flanges of an open member the anchors bend the plate about the web */
    function anchorBend(r, o, s, hB) {
        var Ta = r.T / r.ys.length, half = r.sy / 2, put = function (M, a, w) { if (M > r.Mt) { r.Mt = M; r.arm = a; r.wide = w; } }, outside = s.round || r.f >= s.d / 2;
        if (r.x > 0 && outside) { put(r.T * r.x / o.B, r.x, o.B); }
        if (outside) { r.ys.forEach(function (y) { var a = s.round ? Math.hypot(r.f, y) - 0.4 * s.d : Math.hypot(r.x, Math.max(0, y > 0 ? y - s.e.y[1] : -y - s.e.y[0])), one = hB - Math.abs(y), w = r.ys.length === 1 ? 2 * Math.min(a, one) : Math.min(a, one < half ? one : half) + Math.min(a, half); put(Ta * a / w, a, w); }); r.how = 'out'; return; }
        r.how = s.closed ? 'side' : 'in'; [-1, 1].forEach(function (u) {
            var A = r.ys.map(function (y) { return s.closed ? u * y - s.b / 2 + s.t / 2 : u * (y - s.web) - s.tw / 2; }).filter(function (a) { return a > 0; }); if (!A.length) { return; }
            var far = Math.max.apply(null, A), c1 = s.closed ? o.ed : s.d / 2 - s.t - r.f, w = Math.min(far, c1 > 0 ? c1 : far) + Math.min(far, r.f); put(Ta * A.reduce(function (p, q) { return p + q; }, 0) / w, far, w);
        });
    }

    /* ── Anchors ── o: kind 'head' (cast in, headed) | 'hook' | 'exp' (post installed, expansion or undercut) | 'bond' (adhesive), da, futa, fya, Ase, duct, hef, Abrg, eh, Np (pullout from the product), tcr, tun (bond stress),
       cat (1 to 3), nx, ny, sx, sy (group; the shear acts along x towards the edge cx1), cx1, cx2, cy1, cy2 (Infinity without an edge), ha, fc, crack, sup (supplementary reinforcement), edge (1, 1.2 or 1.4), lam,
       N, V, eN, eNy, eV, grout, plate (anchors welded to the plate) ── */
    function anchors(o) {
        var r = { t: [], v: [] }, n = o.nx * o.ny, post = o.kind === 'exp' || o.kind === 'bond', la = o.lam < 1 && post ? 0.8 * o.lam : o.lam, rt = Math.min(8.3, Math.sqrt(o.fc)) * la, h = o.hef, Lx = (o.nx - 1) * o.sx, Ly = (o.ny - 1) * o.sy, fut = Math.min(o.futa, 1.9 * o.fya, 860), i, j;
        /* the radius of the anchor in the concrete: its head, to the corners of a hexagon, or its shank. It has to lie inside the concrete and clear of the next anchor */
        r.ra = o.kind === 'head' ? Math.sqrt(o.Abrg / PI + o.da * o.da / 4) * (o.stud ? 1 : 1.1) : o.da / 2; r.cmin = Math.min(o.cx1, o.cx2, o.cy1, o.cy2); r.cov = r.cmin - r.ra;
        if (r.cov <= 0) { return { err: 'The anchor does not fit inside the concrete. ' + (o.kind === 'head' ? 'Its head' : 'Its shank') + ' reaches ' + len(r.ra) + ' from the axis, and the edge is ' + len(r.cmin) + ' away.', badge: 'Check the edge distance' }; }
        if ((o.nx > 1 && o.sx <= 2 * r.ra) || (o.ny > 1 && o.sy <= 2 * r.ra)) { return { err: 'The ' + (o.kind === 'head' ? 'heads' : 'shanks') + ' of the anchors touch. The spacing must be over ' + len(2 * r.ra) + '.', badge: 'Check the spacing' }; }
        r.n = n; r.fut = fut; var phS = o.duct ? [0.75, 0.65] : [0.65, 0.6], phC = o.kind === 'head' || o.kind === 'hook' ? (o.sup ? 0.75 : 0.7) : (o.sup ? [0.75, 0.65, 0.55] : [0.65, 0.55, 0.45])[o.cat - 1], phV = o.sup ? 0.75 : 0.7, phP = post ? [0.65, 0.55, 0.45][o.cat - 1] : 0.7; r.ph = { s: phS, c: phC, v: phV, p: phP };
        /* ── The load of each anchor ── a stiff plate on anchors of equal stiffness. x counts from the first row away from the edge cx1, y from the left side. eN, eNy: offset of the tension towards the edge cx1 and towards the left,
           eV: offset of the shear towards the left. The shear is positive towards the edge */
        var ex = o.eN || 0, ey = o.eNy || 0, ev = o.eV || 0, a = [], Ix = 0, Iy = 0; for (i = 0; i < o.nx; i++) { for (j = 0; j < o.ny; j++) { a.push({ x: i * o.sx, y: j * o.sy, i: i, j: j, u: Lx / 2 - i * o.sx, v: Ly / 2 - j * o.sy }); } } a.forEach(function (q) { Ix += q.u * q.u; Iy += q.v * q.v; });
        if ((o.N > 0 && ((ex && Ix < 1e-9) || (ey && Iy < 1e-9))) || (o.V > 0 && ev && Ix + Iy < 1e-9)) { return { err: n === 1 ? 'One anchor cannot carry a load beside its axis. Set the eccentricity to zero or add anchors.' : 'One row of anchors cannot carry a tension beside the row. Set this eccentricity to zero or add a row.', badge: 'Check the eccentricity' }; }
        a.forEach(function (q) { q.N = o.N / n + (Ix ? o.N * ex * q.u / Ix : 0) + (Iy ? o.N * ey * q.v / Iy : 0); q.Vx = o.V / n + (ev ? o.V * ev * q.v / (Ix + Iy) : 0); q.Vy = ev ? o.V * ev * q.u / (Ix + Iy) : 0; q.V = Math.hypot(q.Vx, q.Vy); }); r.a = a;
        /* the anchors in tension with their resultant. Anchors on the far side of a large eccentricity press, and count for nothing here */
        var top = Math.max.apply(null, a.map(function (q) { return q.N; })), T = o.N > 0 ? a.filter(function (q) { return q.N > 1e-9 * top; }) : a, sum = function (L, f) { return L.reduce(function (p, q) { return p + f(q); }, 0); }; r.T = T; r.Nt = o.N > 0 ? sum(T, function (q) { return q.N; }) : 0; r.each = o.N > 0 ? top : 0; r.eachV = Math.max.apply(null, a.map(function (q) { return q.V; })); r.back = a.some(function (q) { return q.Vx < -1e-9 * o.V; });
        var mean = function (L, k) { return sum(L, function (q) { return q[k]; }) / L.length; }; r.ec = o.N > 0 ? [Math.abs(sum(T, function (q) { return q.N * q.x; }) / r.Nt - mean(T, 'x')), Math.abs(sum(T, function (q) { return q.N * q.y; }) / r.Nt - mean(T, 'y'))] : [0, 0];
        /* the area in plan within the distance w of a set of anchors, cut by the edges: strips between all the sides of the squares */
        function area(L, w) {
            var B = L.map(function (q) { return [q.x - Math.min(w, o.cx1 + q.x), q.x + Math.min(w, o.cx2 + Lx - q.x), q.y - Math.min(w, o.cy1 + q.y), q.y + Math.min(w, o.cy2 + Ly - q.y)]; }), X = [], A = 0, k; B.forEach(function (b) { X.push(b[0], b[1]); }); X.sort(function (p, q) { return p - q; });
            for (k = 1; k < X.length; k++) { if (X[k] - X[k - 1] > 1e-9) { var m = (X[k] + X[k - 1]) / 2, S = B.filter(function (b) { return b[0] < m && b[1] > m; }).sort(function (p, q) { return p[2] - q[2]; }), end = -Infinity, len = 0; S.forEach(function (b) { if (b[3] > end) { len += b[3] - Math.max(end, b[2]); end = b[3]; } }); A += len * (X[k] - X[k - 1]); } }
            return Math.min(A, L.length * 4 * w * w);
        }
        function edges(L) { var x = L.map(function (q) { return q.x; }), y = L.map(function (q) { return q.y; }); return [o.cx1 + Math.min.apply(null, x), o.cx2 + Lx - Math.max.apply(null, x), o.cy1 + Math.min.apply(null, y), o.cy2 + Ly - Math.max.apply(null, y)]; }
        function add(L, id, ph, R, sh) { var q = { id: id, ph: ph, R: R, d: ph * R, L: sh }; q.u = R > 0 ? sh / q.d : sh > 0 ? Infinity : 0; L.push(q); return q; }
        r.Nsa = o.Ase * fut; add(r.t, 'steel', phS[0], r.Nsa, r.each); r.kc = post ? 7 : 10;
        /* the breakout of a set of anchors with the offsets e of its resultant */
        function breakout(L, e) {
            var b = {}, C = edges(L), cmin = Math.min.apply(null, C), near = C.filter(function (c) { return c < 1.5 * h; }), many = function (k) { return L.some(function (q) { return q[k] !== L[0][k]; }); }; b.hb = h; b.cmin = cmin;
            /* an anchor close to three or more edges: the depth that counts is less */
            if (near.length >= 3) { b.hb = Math.min(h, Math.max(Math.max.apply(null, near) / 1.5, Math.max(many('x') ? o.sx : 0, many('y') ? o.sy : 0) / 3)); }
            var hb = b.hb, w = 1.5 * hb, cac = o.kind === 'exp' ? 4 * hb : o.kind === 'bond' ? 2 * hb : 0; b.ANo = 9 * hb * hb; b.AN = area(L, w); b.Nb = r.kc * rt * Math.pow(hb, 1.5); if (o.kind === 'head' && hb >= 280 && hb <= 635) { b.Nb = 3.9 * rt * Math.pow(hb, 5 / 3); }
            b.psi = { ec: 1 / (1 + 2 * e[0] / (3 * hb)) / (1 + 2 * e[1] / (3 * hb)), ed: cmin >= w ? 1 : 0.7 + 0.3 * cmin / w, c: o.crack ? 1 : post ? 1.4 : 1.25, cp: post && !o.crack && !o.sup && cmin < cac ? Math.max(cmin, w) / cac : 1 };
            b.Ncb = b.AN / b.ANo * b.psi.ec * b.psi.ed * b.psi.c * b.psi.cp * b.Nb; return b;
        }
        var z = breakout(T, r.ec), cmin = z.cmin; r.hb = z.hb; r.ANo = z.ANo; r.AN = z.AN; r.Nb = z.Nb; r.psi = z.psi; r.Ncb = z.Ncb; add(r.t, 'break', phC, r.Ncb, r.Nt);
        var pc = o.crack ? 1 : 1.4; if (o.kind === 'head') { r.Np = 8 * o.Abrg * o.fc * pc; } else if (o.kind === 'hook') { r.eh = Math.min(o.eh, 4.5 * o.da); r.Np = 0.9 * o.fc * r.eh * o.da * pc; } else if (o.kind === 'exp') { r.Np = o.Np; }
        if (r.Np !== null && r.Np !== undefined && o.kind !== 'bond') { add(r.t, 'pull', phP, r.Np, r.each); }
        if (o.kind === 'head') {
            /* side-face blowout: every edge that is close for the embedment, with the row of anchors in tension along it and the force of that row. The edge with the largest use counts */
            var C = edges(T), side = null; C.forEach(function (c, at) {
                if (!(h > 2.5 * c)) { return; }
                var ax = at < 2, key = ax ? 'x' : 'y', val = (at % 2 ? Math.max : Math.min).apply(null, T.map(function (q) { return q[key]; })), row = T.filter(function (q) { return q[key] === val; }), k = row.length, L = k > 1 ? (k - 1) * (ax ? o.sy : o.sx) : 0, c2 = ax ? Math.min(C[2], C[3]) : Math.min(C[0], C[1]), one = 13 * c * Math.sqrt(o.Abrg) * rt;
                if (c2 < 3 * c) { one *= (1 + Math.max(1, c2 / c)) / 4; } var R = k > 1 && L / (k - 1) < 6 * c ? one * (1 + L / (6 * c)) : one * k, F = o.N > 0 ? sum(row, function (q) { return q.N; }) : 0;
                if (!side || (F > 0 ? F / R > side.F / side.R : R < side.R)) { side = { R: R, F: F }; }
            });
            if (side) { r.Nsb = side.R; add(r.t, 'side', phC, side.R, side.F); }
        }
        function bond(L, e) {
            var cna = 10 * o.da * Math.sqrt(o.tun / 7.6), tk = o.crack ? o.tcr : o.tun, b = {}, c = Math.min.apply(null, edges(L)); b.cna = cna; b.ANao = 4 * cna * cna; b.ANa = area(L, cna); b.Nba = (o.lam < 1 ? 0.6 * o.lam : 1) * tk * PI * o.da * h; b.pa = { ec: 1 / (1 + e[0] / cna) / (1 + e[1] / cna), ed: c >= cna ? 1 : 0.7 + 0.3 * c / cna, cp: !o.crack && !o.sup && c < 2 * h ? Math.max(c, cna) / (2 * h) : 1 };
            b.Na = b.ANa / b.ANao * b.pa.ec * b.pa.ed * b.pa.cp * b.Nba; return b;
        }
        if (o.kind === 'bond') { var bd = bond(T, r.ec); ['cna', 'ANao', 'ANa', 'Nba', 'pa', 'Na'].forEach(function (k) { r[k] = bd[k]; }); add(r.t, 'bond', phP, r.Na, r.Nt); }
        /* shear. The steel check takes the anchor with the most shear from the force and the torsion of its offset */
        r.Vsa = (o.kind === 'head' && o.stud ? 1 : 0.6) * o.Ase * fut * (o.grout ? 0.8 : 1); add(r.v, 'steelv', phS[1], r.Vsa, r.eachV);
        if (isFinite(o.cx1)) {
            var le = Math.min(h, 8 * o.da), pv = { c: o.crack ? o.edge : 1.4 }, push = function (L) { return sum(L, function (q) { return Math.max(0, q.Vx); }); };
            var br = function (ca, rows) {
                var c1 = ca, q = {}, sd = [o.cy1, o.cy2].filter(function (c) { return c < 1.5 * ca; }); if (sd.length === 2 && o.ha < 1.5 * ca) { c1 = Math.min(ca, Math.max(Math.max(o.cy1, o.cy2) / 1.5, o.ha / 1.5, (o.ny > 1 ? o.sy : 0) / 3)); }
                q.ca = c1; q.Ao = 4.5 * c1 * c1; q.A = Math.min((Math.min(o.cy1, 1.5 * c1) + Math.min(o.cy2, 1.5 * c1) + Math.min(Ly, (o.ny - 1) * 3 * c1)) * Math.min(o.ha, 1.5 * c1), o.ny * q.Ao); q.Vb = Math.min(0.6 * Math.pow(le / o.da, 0.2) * Math.sqrt(o.da), 3.7) * rt * Math.pow(c1, 1.5);
                var c2 = Math.min(o.cy1, o.cy2); q.ec = 1 / (1 + 2 * Math.abs(ev) / (3 * c1)); q.ed = c2 >= 1.5 * c1 ? 1 : 0.7 + 0.3 * c2 / (1.5 * c1); q.h = o.ha < 1.5 * c1 ? Math.sqrt(1.5 * c1 / o.ha) : 1; q.c = pv.c; q.V = q.A / q.Ao * q.ec * q.ed * q.c * q.h * q.Vb; q.rows = rows; return q;
            };
            r.b1 = br(o.cx1, 1); r.b2 = br(o.cx1 + Lx, o.nx); r.fix = !!o.plate && o.nx > 1 && o.sx >= o.cx1;
            /* the row at the edge with its share of the shear, and the last row with all of it. Anchors welded to the plate need only the second. Only the anchors that push towards the edge count */
            if (!r.fix) { add(r.v, 'edge1', phV, r.b1.V, push(a.filter(function (q) { return q.i === 0; }))); } if (o.nx > 1) { add(r.v, 'edge2', phV, r.b2.V, push(a)); }
        }
        /* pryout of the whole group, with the offset of the shear */
        var all = breakout(a, [0, Math.abs(ev)]); r.kcp = h < 65 ? 1 : 2; r.Ncp = o.kind === 'bond' ? Math.min(bond(a, [0, Math.abs(ev)]).Na, all.Ncb) : all.Ncb; r.Vcp = r.kcp * r.Ncp; add(r.v, 'pry', phV, r.Vcp, o.V);
        r.un = Math.max.apply(null, r.t.map(function (q) { return q.u; })); r.uv = Math.max.apply(null, r.v.map(function (q) { return q.u; })); r.nb = r.t.filter(function (q) { return q.u === r.un; })[0]; r.vb = r.v.filter(function (q) { return q.u === r.uv; })[0];
        r.both = r.un > 0.2 && r.uv > 0.2; r.sum = r.un + r.uv; r.use = r.both ? Math.max(r.sum / 1.2, r.un, r.uv) : Math.max(r.un, r.uv); r.ok = r.use <= E1; r.Nd = o.N / r.un; r.Vd = o.V / r.uv;
        /* what the strength does not cover: a pullout strength that is missing, or an adhesive anchor outside the depths of the method */
        r.gap = o.N > 0 && o.kind === 'exp' && (o.Np === null || o.Np === undefined) ? 'pull' : o.kind === 'bond' && (h < 4 * o.da / E1 || h > 20 * o.da * E1) ? 'depth' : ''; return r;
    }
    window.ANCHORAGE = { member: member, tube: tube, plate: plate, anchors: anchors };
})();
