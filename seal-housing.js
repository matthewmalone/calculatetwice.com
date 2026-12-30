/* seal-housing.js – housings for the seals of hydraulic pistons and rods: lip seals to ISO 5597 and PTFE-faced seals to ISO 7425, the
   gap a seal has to bridge and the gap it can take under pressure, and the drawings. mm, MPa. Shared code: section-draw.js,
   fits-engine.js for the ISO 286 limits. */
(function () {
    'use strict';
    var D = window.SECDRAW;
    /* ── Data ── ISO 5597:2010 by radial depth S: axial lengths short, medium and long, tolerance of the depth, greatest corner radius, lead-in chamfer length, and the bores and rods it is used for */
    var LIP = [{ S: 4, L: [5, 6.3, 14.5], t: [0.15, 0.05], r: 0.4, C: 2, P: [16, 40], R: [6, 25] }, { S: 5, L: [6.3, 8, 16], t: [0.15, 0.1], r: 0.4, C: 2.5, P: [25, 63], R: [10, 50] }, { S: 7.5, L: [9.5, 12.5, 25], t: [0.2, 0.1], r: 0.4, C: 4, P: [50, 110], R: [28, 90] },
        { S: 10, L: [12.5, 16, 32], t: [0.25, 0.1], r: 0.6, C: 5, P: [80, 180], R: [56, 140] }, { S: 12.5, L: [16, 20, 40], t: [0.3, 0.15], r: 0.8, C: 6.5, P: [125, 250], R: [100, 200] }, { S: 15, L: [20, 25, 50], t: [0.35, 0.2], r: 0.8, C: 7.5, P: [200, 360], R: [160, 280] }, { S: 20, L: [25, 32, 63], t: [0.4, 0.2], r: 1, C: 10, P: [400, 500], R: [320, 360] }];
    /* the same for the compact cylinders of ISO 6020-2, with one length */
    var COMPACT = [{ S: 3.5, L: [5.6], t: [0.15, 0.05], r: 0.5, C: 2, P: [25, 32], R: [12, 22] }, { S: 4, L: [6.3], t: [0.15, 0.05], r: 0.5, C: 2, P: [40, 63], R: [28, 45] }, { S: 5, L: [7.5], t: [0.15, 0.1], r: 0.5, C: 2.5, P: [80, 100], R: [56, 90] }, { S: 7.5, L: [10.6], t: [0.2, 0.1], r: 0.5, C: 4, P: [125, 200], R: [110, 140] }];
    /* ISO 7425-1:1988 for pistons and ISO 7425-2:2021 for rods, by radial depth: groove width, lead-in chamfer length, the bores and rods it is listed for. O-ring section o and the gaps
       allowed at 10, 20 and 40 MPa are those of seal makers: g for a face ring of plain section, gP and gR for one with tapered sides on a piston and for a stepped one on a rod */
    var FACED = [{ S: 2.5, L: 2.2, C: 1.5, o: 1.78, P: [16, 20], R: [6, 14], g: [0.3, 0.2, 0.15], gP: [0.4, 0.3, 0.2], gR: [0.3, 0.2, 0.15] }, { S: 3.75, L: 3.2, C: 2, o: 2.62, P: [16, 40], R: [12, 25], g: [0.4, 0.25, 0.15], gP: [0.6, 0.5, 0.3], gR: [0.4, 0.25, 0.15] },
        { S: 5.5, L: 4.2, C: 2.5, o: 3.53, P: [25, 100], R: [20, 63], g: [0.4, 0.25, 0.2], gP: [0.7, 0.5, 0.3], gR: [0.5, 0.3, 0.2] }, { S: 7.75, L: 6.3, C: 4, o: 5.33, P: [50, 200], R: [56, 180], g: [0.5, 0.3, 0.2], gP: [0.8, 0.6, 0.4], gR: [0.7, 0.4, 0.25] },
        { S: 10.5, L: 8.1, C: 5, o: 6.99, P: [125, 320], R: [160, 250], g: [0.6, 0.35, 0.25], gP: [0.8, 0.6, 0.4], gR: [0.8, 0.6, 0.35] }, { S: 12.25, L: 8.1, C: 6.5, o: 6.99, P: [250, 500], R: [280, 450], g: [0.6, 0.35, 0.25], gP: [0.9, 0.7, 0.5], gR: [0.9, 0.7, 0.4] },
        { S: 15, L: 12.5, C: 7.5, P: [400, 500], like: 12.25 }];
    /* the deep housings of ISO 7425-1, for pistons only: widths without and with back-up rings. like: the slim depth whose gaps are used */
    var DEEP = [{ S: 5, L: [5, 8], C: 2.5, P: [25, 40], like: 3.75 }, { S: 7.5, L: [7.5, 12.5], C: 4, P: [50, 63], like: 5.5 }, { S: 10, L: [10, 16], C: 5, P: [80, 125], like: 7.75 }, { S: 12.5, L: [12.5, 20], C: 6.5, P: [160, 200], like: 12.25 }, { S: 15, L: [15, 25], C: 7.5, P: [250, 320], like: 12.25 }, { S: 20, L: [20, 32], C: 10, P: [400, 500], like: 12.25 }];
    /* greatest corner radius of ISO 7425 in the groove, by the diameter */
    function corner(rod, d, S) { return (rod ? S < 6 || d < 63 : d < 80) ? 0.5 : 0.9; }
    /* the depth taken for a diameter up to a limit, PTFE-faced seals: one that the standard lists for it */
    var PICK = { P: [[14.99, 2.5], [39.99, 3.75], [79.99, 5.5], [132.99, 7.75], [329.99, 10.5], [1e9, 12.25]], R: [[11.99, 2.5], [18.99, 3.75], [55.99, 5.5], [199.99, 7.75], [255.99, 10.5], [1e9, 12.25]] };
    /* lip seals: the smallest depth listed for the diameter. The long housing of 4 mm is for rods only */
    function depth(T, k, d, len) { return (T.filter(function (q) { return d <= q[k][1] && !(k === 'P' && len === 2 && q.S === 4 && d >= 25); })[0] || T[T.length - 1]).S; }
    function up(v) { return Math.ceil(v * 100 - 1e-6) / 100; } function down(v) { return Math.floor(v * 100 + 1e-6) / 100; }
    /* gap allowed for lip seals up to 80 °C as [pressure, gap], polyurethane by radial depth */
    var PU = { 4: [[16, 0.35], [25, 0.2]], 5: [[16, 0.45], [25, 0.25], [35, 0.1]], 7.5: [[16, 0.5], [25, 0.3], [35, 0.15]], 10: [[16, 0.55], [25, 0.3], [35, 0.15]], 12.5: [[16, 0.6], [25, 0.3], [35, 0.2]] };
    var NBR = [[5, 0.3], [10, 0.2], [15, 0.15]];
    function curve(o, q) {
        if (o.type === 'faced') { if (q.like) { q = FACED.filter(function (x) { return x.S === q.like; })[0]; } var g = !o.shaped ? q.g : o.rod ? q.gR : q.gP; return [[10, g[0]], [20, g[1]], [40, g[2]]]; }
        return o.mat === 'nbr' ? NBR : PU[Math.max(4, Math.min(q.S, 12.5))];
    }
    /* the gap allowed at a pressure, level below the first point and none beyond the last */
    function gapAt(c, p) {
        if (p > c[c.length - 1][0] + 1e-9) { return 0; } if (p <= c[0][0]) { return c[0][1]; }
        for (var i = 1; p > c[i][0]; i++) { /* the span that holds p */ }
        return c[i - 1][1] + (c[i][1] - c[i - 1][1]) * (p - c[i - 1][0]) / (c[i][0] - c[i - 1][0]);
    }
    function dv(z) { return z ? [z[0] / 1000, z[1] / 1000] : [0, 0]; }

    /* o: type (lip or faced), compact (a housing for ISO 6020-2), deep (0, or 1 for a deep housing of ISO 7425-1 and 2 for one with back-up rings), shaped (a tapered or stepped face ring), rod, d (bore or rod), S (null for automatic), len (0 to 2), mat (pu, nbr), p, T, g (radial gap by design), guide (metal or ring), play (of the wear ring on the diameter), grow (of the bore on the diameter) */
    function calc(o) {
        var F = window.SHAFTFITS, lip = o.type === 'lip', deep = !lip && !o.rod && o.deep || 0, T = deep ? DEEP : !lip ? FACED : o.compact ? COMPACT : LIP, k = o.rod ? 'R' : 'P', S = (lip && o.compact) || deep ? null : o.S, len = o.compact ? 0 : o.len, r = {}, q;
        if (S === null) { S = lip || deep ? depth(T, k, o.d, len) : PICK[k].filter(function (x) { return o.d <= x[0]; })[0][1]; }
        q = T.filter(function (x) { return x.S === S; })[0]; r.q = q; r.S = S; r.usual = q[k] || null; r.deep = deep; r.r = lip ? q.r : corner(o.rod, o.d, S);
        r.dg = o.rod ? o.d + 2 * S : o.d - 2 * S; if (r.dg <= 1) { return { err: 'The seal is too deep for this bore. Choose a smaller radial depth.' }; }
        var it = lip ? 10 : o.rod && o.d > 100 ? 8 : 9;
        r.L = lip ? q.L[len] : deep ? q.L[deep - 1] : q.L; r.tL = lip || o.rod ? 0.25 : 0.2; r.zone = (o.rod ? 'H' : 'h') + it;
        r.zg = dv(o.rod ? F.isoHole(r.dg, 'H', it) : F.isoShaft(r.dg, 'h', it));
        r.zd = dv(o.rod ? F.isoShaft(o.d, 'f', 8) : F.isoHole(o.d, 'H', 9));                                            /* the running surface */
        r.dm = o.rod ? o.d + 2 * o.g : o.d - 2 * o.g; r.zm = dv(o.rod ? F.isoHole(r.dm, 'H', 9) : F.isoShaft(r.dm, 'f', 8));   /* the part beside the seal */
        r.cl = o.rod ? [r.dm + r.zm[1] - o.d - r.zd[0], r.dm + r.zm[0] - o.d - r.zd[1]] : [o.d + r.zd[1] - r.dm - r.zm[0], o.d + r.zd[0] - r.dm - r.zm[1]];
        r.clp = r.cl[1] + o.grow;                                                                                             /* greatest clearance on the diameter, with the bore grown under pressure */
        r.shift = (o.guide === 'ring' ? Math.min(o.play + o.grow, r.clp) : r.clp) / 2;                                         /* off centre at most. The clearance of the wear ring grows with the bore */
        r.gapC = r.clp / 2; r.gap = r.gapC + r.shift;
        /* ISO 5597, Table 7: the limits of the groove diameter that keep the depth in its tolerance wherever the parts lie. The zone 10 is kept where it lies inside them */
        if (lip) {
            var u = o.rod ? -1 : 1, pl = o.guide === 'ring' ? o.play : Infinity, big = u * (o.d + r.zd[o.rod ? 1 : 0]), small = u * (o.d + r.zd[o.rod ? 0 : 1]), part = u * (r.dm + r.zm[o.rod ? 0 : 1]), sMax = S + q.t[0], sMin = S - q.t[1];
            var wide = big + Math.min(pl, big - part), tight = small - Math.min(pl, small - part), a = u * (wide - 2 * sMax), b = u * (tight - 2 * sMin), lo = up(Math.min(a, b) - r.dg), hi = down(Math.max(a, b) - r.dg);
            r.ok = u * (b - a) > 0 && hi - lo > 0.005;
            if (r.ok && !(r.zg[0] <= hi + 1e-9 && r.zg[1] >= lo - 1e-9)) { r.zone = ''; r.zg = [hi, lo]; }
            var g1 = u * (r.dg + r.zg[o.rod ? 0 : 1]), g2 = u * (r.dg + r.zg[o.rod ? 1 : 0]); r.Sr = [(tight - g2) / 2, (wide - g1) / 2]; r.Sa = [sMin, sMax];
        }
        r.c = curve(o, q); r.ga = gapAt(r.c, o.p); r.pmax = r.c[r.c.length - 1][0];
        r.pfor = r.gap > r.c[0][1] ? 0 : r.pmax; if (r.pfor && r.gap > r.c[r.c.length - 1][1]) { for (var i = 1; i < r.c.length; i++) { if (r.gap >= r.c[i][1] - 1e-12) { r.pfor = r.c[i - 1][0] + (r.c[i][0] - r.c[i - 1][0]) * (r.c[i - 1][1] - r.gap) / (r.c[i - 1][1] - r.c[i][1]); break; } } }
        r.touch = o.guide === 'ring' && o.play / 2 > r.cl[0] / 2 - 1e-9;                                                      /* the metal parts can meet before the ring takes the load */
        r.ck = { p: o.p <= r.pmax + 1e-9 ? 1 : -1, g: r.gap <= r.ga + 1e-9 ? 1 : -1, T: o.T > 80 ? 0 : 1, d: q[k] && o.d >= q[k][0] && o.d <= q[k][1] ? 1 : 0, m: r.touch ? 0 : 1 };
        if (deep === 2) { r.ck.p = Math.max(0, r.ck.p); r.ck.g = Math.max(0, r.ck.g); }             /* the back-up rings take over the gap */
        if (lip) { r.ck.s = r.ok ? 1 : 0; r.ck.l = o.compact ? 1 : (!o.rod && len === 2 && S === 4) || (o.rod && len === 0 && S !== depth(T, k, o.d, 0)) ? 0 : 1; }
        r.level = Math.min.apply(null, Object.keys(r.ck).map(function (x) { return r.ck[x]; }));
        return r;
    }

    /* ── Drawings ── */
    /* a piston in its bore or a rod in its gland. V: r, o, W, lab {d, dg, C} */
    function assembly(V) {
        var P = new D.Pen(), o = V.o, r = V.r, big = Math.max(o.d, r.dg), k = 116 / big, rs = o.d / 2 * k, rg = r.dg / 2 * k, L = Math.max(7, Math.min(r.L * k, 34)), g = 1.6, c = 15, wt = 13;
        function fit(x, h) { return typeof x === 'string' || D.width(x) + 6 <= h ? x : x.t; }
        if (!o.rod) {
            var x0 = 26, x1 = x0 + Math.max(54, L + 30), xs = (x0 + x1) / 2 - L / 2, xe = x1 + 46;
            [-1, 1].forEach(function (u) { P.poly([[0, u * rs], [xe - c, u * rs], [xe, u * (rs + c * 0.42)], [xe, u * (rs + wt)], [0, u * (rs + wt)]], 'sd-hub'); });
            P.box(0, -rs, x0, rs, 'hy-press'); P.poly([[x0, -rs + g], [xs, -rs + g], [xs, -rg], [xs + L, -rg], [xs + L, -rs + g], [x1, -rs + g], [x1, rs - g], [xs + L, rs - g], [xs + L, rg], [xs, rg], [xs, rs - g], [x0, rs - g]], 'wd-part');
            [-1, 1].forEach(function (u) { P.box(xs + 0.5, u * rg, xs + L - 0.5, u * rs, 'kj-key', 'The seal'); });
            P.line(-10, 0, xe + 10, 0, 'wd-axis'); P.dimV(-24, -rg, rg, xs, fit(V.lab.dg, 2 * rg)); P.dimV(xe + 20, -rs, rs, xe - c, fit(V.lab.d, 2 * rs)); P.dimH(xe - c, xe, [-rs - wt, -rs - wt], -rs - wt - 16, V.lab.C, 'r');
        } else {
            var y0 = 20, y1 = y0 + Math.max(54, L + 30), yo = rg + 17, ys = (y0 + y1) / 2 - L / 2, xr = y1 + 60, xp = -26;
            [-1, 1].forEach(function (u) { P.box(xp, u * rs, y0, u * (yo - 8), 'hy-press'); });
            P.poly([[xp - 10, -rs], [xr - c, -rs], [xr, -rs + c * 0.42], [xr, rs - c * 0.42], [xr - c, rs], [xp - 10, rs]], 'wd-part wd-cutface'); P.poly([[xp - 10, -rs], [xr - c, -rs], [xr, -rs + c * 0.42], [xr, rs - c * 0.42], [xr - c, rs], [xp - 10, rs]], 'kj-edge', true); P.brk(xp - 10, -rs, xp - 10, rs);
            [-1, 1].forEach(function (u) { P.poly([[y0, u * (rs + g)], [ys, u * (rs + g)], [ys, u * rg], [ys + L, u * rg], [ys + L, u * (rs + g)], [y1, u * (rs + g)], [y1, u * yo], [y0, u * yo]], 'sd-hub'); P.box(ys + 0.5, u * rs, ys + L - 0.5, u * rg, 'kj-key', 'The seal'); });
            P.line(xp - 20, 0, xr + 10, 0, 'wd-axis'); P.dimV(xr + 20, -rs, rs, xr - c, fit(V.lab.d, 2 * rs)); P.dimV(xr + 60, -rg, rg, ys + L, fit(V.lab.dg, 2 * rg)); P.dimH(xr - c, xr, [-rs, -rs + c * 0.42], -yo - 14, V.lab.C, 'r');
        }
        return P.svg(o.rod ? 'The rod in its gland in section, with the seal in the gland' : 'The piston in its bore in section, with the seal on the piston', V.W);
    }
    /* the groove enlarged, the pressure on the left. V: r, o, W, lab {L, S, g, r, dg, d, p} */
    function detail(V) {
        var P = new D.Pen(), o = V.o, r = V.r, k = Math.min(150 / r.L, 105 / r.S), w = r.L * k, h = r.S * k, g = Math.max(5, Math.min(12, r.gap * k)), e = 50, hh = 32, u = o.rod ? -1 : 1, xa = -e, xb = w + e, rr = Math.min(8, Math.max(3, r.r * k));
        function T(a) { return a.map(function (q) { return [q[0], u * q[1]]; }); }
        P.poly(T([[xa, 0], [w * 0.5, 0], [w * 0.5, h], [0, h], [0, g], [xa, g]]), 'hy-press');
        P.box(xa, 0, xb, -u * hh, o.rod ? 'wd-part wd-cutface' : 'sd-hub wd-cutface'); P.line(xa, 0, xb, 0, 'kj-edge'); P.line(xa, -u * hh, xb, -u * hh, 'sd-break');
        var top = T([[xa, g], [0, g], [0, h - rr], [rr * 0.3, h - rr * 0.3], [rr, h], [w - rr, h], [w - rr * 0.3, h - rr * 0.3], [w, h - rr], [w, g], [xb, g]]), b = u * (h + hh);
        P.poly(top.concat([[xb, b], [xa, b]]), o.rod ? 'sd-hub wd-cutface' : 'wd-part wd-cutface'); P.poly(top, 'kj-edge', true); P.line(xa, b, xb, b, 'sd-break');
        [xa, xb].forEach(function (x) { P.brk(x, 0, x, -u * hh); P.brk(x, u * g, x, b); });
        if (o.type === 'lip') {
            var s0 = w * 0.1, s1 = w * 0.96, m = Math.min(w * 0.45, h * 0.5), body = T([[s0, 0], [s0 + w * 0.05, 0], [s1 - 3, h * 0.04], [s1, h * 0.09], [s1, h * 0.92], [s1 - 3, h * 0.97], [s0 + w * 0.05, h], [s0, h], [s0, h * 0.86], [s0 + m, h * 0.6], [s0 + m, h * 0.4], [s0, h * 0.14]]);
            P.poly(body, 'kj-bore'); P.poly(body, 'kj-key', false, 'The lip seal, its lips to the pressure');
        } else {
            var f = h * 0.36, bw = r.deep === 2 ? (r.q.L[1] - r.q.L[0]) / 2 * k : 0, wi = w - 2 * bw, ro = (h - f) / 2, or = Math.min(ro, wi / 2 - 2), hw = Math.min(wi * 0.46, or * 1.25);
            if (bw) { [0, w - bw].forEach(function (x) { P.box(x + 1, 0, x + bw - 1, u * h, 'sd-hub', 'Back-up ring'); }); }
            P.poly(T((o.shaped && o.rod ? [[0.04, h * 0.1], [0.55, h * 0.1], [0.6, 0], [0.96, h * 0.07], [0.96, f], [0.04, f]] : o.shaped ? [[0.13, 0], [0.87, 0], [0.96, f], [0.04, f]] : [[0.04, 0], [0.96, 0], [0.96, f], [0.04, f]]).map(function (q) { return [bw + q[0] * wi, q[1]]; })), 'sd-hub', false, 'PTFE face ring');
            P.box(w / 2 - hw, u * f, w / 2 + hw, u * h, 'kj-bore', null, or); P.box(w / 2 - hw, u * f, w / 2 + hw, u * h, 'kj-key', 'O-ring that energises the face ring', or);
        }
        P.label(w / 2, -u * hh / 2 + 4, window.CORE.mm(V.lab.d), 'wd-dtxt', 'middle'); P.label(w / 2, u * (h + hh / 2) + 4, window.CORE.mm(V.lab.dg), 'wd-dtxt', 'middle');
        P.arrow(xa - 34, u * g / 2, xa - 2, u * g / 2); P.label(xa - 20, u * g / 2 - 8, V.lab.p, 'wd-ltxt', 'middle');
        P.dimH(0, w, [null, null], b + u * (u > 0 ? 26 : 16), V.lab.L); [0, w].forEach(function (x) { P.line(x, b + u * 2, x, b + u * (u > 0 ? 30 : 20), 'wd-ext'); });
        P.dimV(xb + 16, 0, u * g, xb, V.lab.g); P.dimV(xb + 44 + D.width(V.lab.g), 0, u * h, [null, w], V.lab.S); P.line(xb + 34 + D.width(V.lab.g), 0, xb + 48 + D.width(V.lab.g), 0, 'wd-ext');
        return P.svg('The seal housing enlarged, with the gap on the side away from the pressure', V.W);
    }
    /* the growth of a bore D on its diameter under the pressure p, inside an outside diameter Do, with the ends closed (Lamé and Hooke). mm and MPa */
    function growth(D, Do, p, E) { var k = D * D / (Do * Do - D * D); return p * D / E * ((Do * Do + D * D) / (Do * Do - D * D) + 0.3 - 0.3 * k); }
    window.SEALHOUSE = { growth: growth, LIP: LIP, FACED: FACED, DEEP: DEEP, curve: curve, gapAt: gapAt, calc: calc, assembly: assembly, detail: detail };
})();
