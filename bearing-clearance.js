/* bearing-clearance.js – radial internal clearance of a rolling bearing: as made, after the rings are fitted, and at the running temperatures. mm, µm, °C, GPa.
   Shared code: fits-engine.js for the zones of the shaft and the housing, section-draw.js. */
(function () {
    'use strict';
    var D = window.SECDRAW, F = window.SHAFTFITS;
    /* radial internal clearance by bore up to, then least and greatest of C2, CN, C3, C4 and C5, µm */
    var CLR = { ball: [[10,0,7,2,13,8,23,14,29,20,37],[18,0,9,3,18,11,25,18,33,25,45],[24,0,10,5,20,13,28,20,36,28,48],[30,1,11,5,20,13,28,23,41,30,53],[40,1,11,6,20,15,33,28,46,40,64],[50,1,11,6,23,18,36,30,51,45,73],[65,1,15,8,28,23,43,38,61,55,90],[80,1,15,10,30,25,51,46,71,65,105],[100,1,18,12,36,30,58,53,84,75,120],[120,2,20,15,41,36,66,61,97,90,140],[140,2,23,18,48,41,81,71,114,105,160],[160,2,23,18,53,46,91,81,130,120,180],[180,2,25,20,61,53,102,91,147,135,200],[200,2,30,25,71,63,117,107,163,150,230],[225,2,35,25,85,75,140,125,195,175,265],[250,2,40,30,95,85,160,145,225,205,300],[280,2,45,35,105,90,170,155,245,225,340],[315,2,55,40,115,100,190,175,270,245,370],[355,3,60,45,125,110,210,195,300,275,410],[400,3,70,55,145,130,240,225,340,315,460]],
        cyl: [[24,0,25,20,45,35,60,50,75,65,90],[30,0,25,20,45,35,60,50,75,70,95],[40,5,30,25,50,45,70,60,85,80,105],[50,5,35,30,60,50,80,70,100,95,125],[65,10,40,40,70,60,90,80,110,110,140],[80,10,45,40,75,65,100,90,125,130,165],[100,15,50,50,85,75,110,105,140,155,190],[120,15,55,50,90,85,125,125,165,180,220],[140,15,60,60,105,100,145,145,190,200,245],[160,20,70,70,120,115,165,165,215,225,275],[180,25,75,75,125,120,170,170,220,250,300],[200,35,90,90,145,140,195,195,250,275,330],[225,45,105,105,165,160,220,220,280,305,365],[250,45,110,110,175,170,235,235,300,330,395],[280,55,125,125,195,190,260,260,330,370,440],[315,55,130,130,205,200,275,275,350,410,485],[355,65,145,145,225,225,305,305,385,455,535],[400,100,190,190,280,280,370,370,460,510,600],[450,110,210,210,310,310,410,410,510,565,665],[500,110,220,220,330,330,440,440,550,625,735]],
        sph: [[18,10,20,20,35,35,45,45,60,60,75],[24,10,20,20,35,35,45,45,60,60,75],[30,15,25,25,40,40,55,55,75,75,95],[40,15,30,30,45,45,60,60,80,80,100],[50,20,35,35,55,55,75,75,100,100,125],[65,20,40,40,65,65,90,90,120,120,150],[80,30,50,50,80,80,110,110,145,145,180],[100,35,60,60,100,100,135,135,180,180,225],[120,40,75,75,120,120,160,160,210,210,260],[140,50,95,95,145,145,190,190,240,240,300],[160,60,110,110,170,170,220,220,280,280,350],[180,65,120,120,180,180,240,240,310,310,390],[200,70,130,130,200,200,260,260,340,340,430],[225,80,140,140,220,220,290,290,380,380,470],[250,90,150,150,240,240,320,320,420,420,520],[280,100,170,170,260,260,350,350,460,460,570],[315,110,190,190,280,280,370,370,500,500,630],[355,120,200,200,310,310,410,410,550,550,690],[400,130,220,220,340,340,450,450,600,600,750],[450,140,240,240,370,370,500,500,660,660,820],[500,140,260,260,410,410,550,550,720,720,900]] };
    var CLS = ['C2', 'CN', 'C3', 'C4', 'C5'];
    /* bore, outside diameter and width of the diameter series 0, 2 and 3 */
    var SIZES = {"0":[[10,26,8],[12,28,8],[15,32,9],[17,35,10],[20,42,12],[25,47,12],[30,55,13],[35,62,14],[40,68,15],[45,75,16],[50,80,16],[55,90,18],[60,95,18],[65,100,18],[70,110,20],[75,115,20],[80,125,22],[85,130,22],[90,140,24],[95,145,24],[100,150,24],[105,160,26],[110,170,28],[120,180,28],[130,200,33],[140,210,33],[150,225,35],[160,240,38],[170,260,42],[180,280,46],[190,290,46],[200,310,51]],"2":[[10,30,9],[12,32,10],[15,35,11],[17,40,12],[20,47,14],[25,52,15],[30,62,16],[35,72,17],[40,80,18],[45,85,19],[50,90,20],[55,100,21],[60,110,22],[65,120,23],[70,125,24],[75,130,25],[80,140,26],[85,150,28],[90,160,30],[95,170,32],[100,180,34],[105,190,36],[110,200,38],[120,215,40],[130,230,40],[140,250,42],[150,270,45],[160,290,48],[170,310,52],[180,320,52],[190,340,55],[200,360,58]],"3":[[10,35,11],[12,37,12],[15,42,13],[17,47,14],[20,52,15],[25,62,17],[30,72,19],[35,80,21],[40,90,23],[45,100,25],[50,110,27],[55,120,29],[60,130,31],[65,140,33],[70,150,35],[75,160,37],[80,170,39],[85,180,41],[90,190,43],[95,200,45],[100,215,47],[105,225,49],[110,240,50],[120,260,55],[130,280,58],[140,300,62],[150,320,65],[160,340,68],[170,360,72],[180,380,75],[190,400,78],[200,420,80]]};
    /* bore and outside diameter below the nominal size: up to, class Normal, class 6, µm */
    var TB = [[18, 8, 7], [30, 10, 8], [50, 12, 10], [80, 15, 12], [120, 20, 15], [180, 25, 18], [250, 30, 22], [315, 35, 25], [400, 40, 30], [500, 45, 35]];
    var TD = [[18, 8, 7], [30, 9, 8], [50, 11, 9], [80, 13, 11], [120, 15, 13], [150, 18, 15], [180, 25, 18], [250, 30, 20], [315, 35, 25], [400, 40, 28], [500, 45, 33], [630, 50, 38], [800, 75, 45]];
    /* elastic modulus GPa, Poisson's ratio, expansion 1e-6 per K */
    var MAT = { steel: ['Steel', 210, 0.3, 12], sm: ['Martensitic stainless steel 1.4057', 215, 0.3, 10], sa: ['Austenitic stainless steel 1.4301', 200, 0.3, 16], gjl: ['Grey cast iron EN-GJL-250', 110, 0.26, 11], gjs: ['Ductile cast iron EN-GJS-400', 169, 0.275, 12.5], al: ['Aluminium alloy', 70, 0.3, 23] };
    var EB = 207, NB = 0.3, AB = 12.5;
    function up(T, x) { for (var i = 0; i < T.length; i++) { if (x <= T[i][0]) { return T[i]; } } return null; }
    function clear(kind, d, cls) { var q = CLR[kind] && d > (kind === 'sph' ? 13.99 : 2.49) ? up(CLR[kind], d) : null, i = CLS.indexOf(cls); return q && i >= 0 ? [q[1 + 2 * i], q[2 + 2 * i]] : null; }
    function tol(d, D0, six) { var a = up(TB, d), b = up(TD, D0), k = six ? 2 : 1; return a && b ? [a[k], b[k]] : null; }
    /* cylindrical roller bearings of the diameter series 0, 2 and 3: bore, outside diameter, usual inner and outer raceway diameter, 0 for none */
    var RACE = [[25,47,30.5,41.5],[30,55,36.5,48.5],[35,62,42,55],[40,68,47,61],[45,75,52.5,67.5],[50,80,57.5,72.5],[55,90,64.5,80.5],[60,95,69.5,85.5],[65,100,74.5,90.5],[70,110,80,100],[75,115,85,105],[80,125,91.5,113.5],[85,130,96.5,118.5],[90,140,103,127],[95,145,108,132],[100,150,113,137],[105,160,119.5,145.5],[110,170,125,155],[120,180,135,165],[20,47,26.5,41.5],[25,52,31.5,46.5],[30,62,37.5,55.5],[35,72,44,64],[40,80,49.5,71.5],[45,85,54.5,76.5],[50,90,59.5,81.5],[55,100,66,90],[60,110,72,100],[65,120,78.5,108.5],[70,125,83.5,113.5],[75,130,88.5,118.5],[80,140,95.3,127.3],[85,150,100.5,136.5],[90,160,107,145],[95,170,112.5,154.5],[100,180,119,0],[110,200,132.5,0],[120,215,143.5,0],[20,52,27.5,45.5],[25,62,34,54],[30,72,40.5,62.5],[35,80,46.2,70.2],[40,90,52,80],[45,100,58.5,88.5],[50,110,65,97],[55,120,70.5,106.5],[60,130,77,115],[65,140,82.5,124.5],[70,150,89,133],[75,160,95,143],[80,170,101,151],[85,180,108,0],[90,190,113.5,0],[95,200,121.5,0],[100,215,127.5,0],[110,240,143,0],[120,260,154,0]];
    /* raceway diameters: the usual ones of a cylindrical roller bearing, or an estimate from the bore and the outside diameter */
    function race(kind, d, O) {
        var y = kind === 'cyl', q = y ? RACE.filter(function (x) { return x[0] === d && x[1] === O; })[0] : null, F = d + (y ? 0.245 : 0.2) * (O - d), E = O - (y ? 0.225 : 0.2) * (O - d);
        return q ? [q[2], q[3] || E, true] : [F, E, false];
    }
    /* growth of the inner raceway F for each µm of interference on a shaft with the bore d0, and the pressure and hoop stress in MPa */
    function inner(d, Fi, d0, m) {
        var a = (Fi * Fi + d * d) / (Fi * Fi - d * d) + NB, b = (d * d + d0 * d0) / (d * d - d0 * d0) - m[2], p = 1 / (d * (a / EB + b / m[1]));
        return { p: p, k: Fi * 2 * p * d * d / (EB * (Fi * Fi - d * d)), s: p * (Fi * Fi + d * d) / (Fi * Fi - d * d) };
    }
    /* shrinkage of the outer raceway E for each µm of interference in a housing with the outside diameter H, or a thick one */
    function outer(O, Eo, H, m) {
        var a = (O * O + Eo * Eo) / (O * O - Eo * Eo) - NB, b = (H ? (H * H + O * O) / (H * H - O * O) : 1) + m[2], p = 1 / (O * (a / EB + b / m[1]));
        return { p: p, k: Eo * 2 * p * O * O / (EB * (O * O - Eo * Eo)) };
    }
    /* o: d, D, F, E in mm, g [least, greatest] clearance, us and uh [least, greatest] interference on the shaft and in the housing, µm, below zero for a gap, fin smoothing of the
       seats in mm of diameter, d0, H or null, ms, mh, Ts, Ti, To, Th and T0 */
    function calc(o) {
        var ms = MAT[o.ms], mh = MAT[o.mh], A = inner(o.d, o.F, o.d0, ms), B = outer(o.D, o.E, o.H, mh), cs = o.d / (o.d + o.fin), ch = o.D / (o.D + o.fin);
        function eff(u, c) { return u > 0 ? u * c : u; }
        /* change of the interference and of the clearance by temperature, µm */
        var dus = o.d * (ms[3] * (o.Ts - o.T0) - AB * (o.Ti - o.T0)) / 1000, duh = o.D * (AB * (o.To - o.T0) - mh[3] * (o.Th - o.T0)) / 1000, Te = Math.max(o.Ti, o.To), dT = AB * (o.E * (o.To - o.T0) - o.F * (o.Ti - o.T0) - (o.E - o.F) * (Te - o.T0)) / 1000;
        function state(hot) {
            var a = o.us.map(function (u) { return eff(u, cs) + (hot ? dus : 0); }), b = o.uh.map(function (u) { return eff(u, ch) + (hot ? duh : 0); }), L = function (u) { return Math.max(0, u) * A.k; }, M = function (u) { return Math.max(0, u) * B.k; }, t = hot ? dT : 0;
            var am = (a[0] + a[1]) / 2, bm = (b[0] + b[1]) / 2, gm = (o.g[0] + o.g[1]) / 2, gh = (o.g[1] - o.g[0]) / 2, mean = gm - L(am) - M(bm) + t;
            return { us: a, uh: b, ls: a.map(L), lh: b.map(M), g: [o.g[0] - L(a[1]) - M(b[1]) + t, o.g[1] - L(a[0]) - M(b[0]) + t], mean: mean, pr: [mean - Math.sqrt(gh * gh + Math.pow(L(a[1]) - L(am), 2) + Math.pow(M(b[1]) - M(bm), 2)), mean + Math.sqrt(gh * gh + Math.pow(L(am) - L(a[0]), 2) + Math.pow(M(bm) - M(b[0]), 2))] };
        }
        var c = state(false), h = state(true), u = Math.max(0, c.us[1], h.us[1]);
        return { ks: A.k, kh: B.k, dus: dus, duh: duh, dT: dT, Te: Te, cold: c, hot: h, pmax: A.p * u, sig: A.s * u, phmax: B.p * Math.max(0, c.uh[1], h.uh[1]) };
    }
    /* ── Drawings ── the bearing in section between the shaft and the housing. V: kind, d, D, B, F, E, d0, H, W, T { s, i, o, h }, lab { d, D, F, E } */
    function section(V) {
        var P = new D.Pen(), k = 116 / (V.D / 2), r = V.d / 2 * k, R = V.D / 2 * k, a = V.F / 2 * k, b = V.E / 2 * k, w = V.B * k, x1 = 70, x2 = x1 + w, xa = x1 - 26, xb = x2 + 26, h = R + (V.H ? Math.max(7, Math.min(40, (V.H - V.D) / 2 * k)) : 26), e = (b - a) / 2, r0 = Math.min(r - 5, V.d0 / 2 * k), tI, tO;
        tI = V.kind === 'ball' ? a + 0.2 * e : a; tO = V.kind === 'ball' ? b - 0.2 * e : b;
        [-1, 1].forEach(function (u) {
            P.box(x1 - 10, u * R, x2 + 10, u * h, 'sd-hub', 'Housing');
            if (r0 > 0) { P.box(xa, u * r0, xb, u * r, 'wd-part', 'Shaft'); }
            window.RBDRAW.half(P, { cyl: 'cyl', sph: 'spherical' }[V.kind] || 'ball', { d: V.d, D: V.D, B: V.B, F: V.F, E: V.E, tn: '', dn: '' }, function (x) { return x1 + x * k; }, function (y) { return u * y * k; }, k);
        });
        if (!(r0 > 0)) { P.box(xa, -r, xb, r, 'wd-part', 'Shaft'); } P.brk(xa, -r, xa, r); P.brk(xb, -r, xb, r); P.line(xa - 8, 0, xb + 8, 0, 'wd-axis');
        /* temperatures on the left, spread so that they stay clear of each other */
        var ys = [[-(R + h) / 2, x1 - 10, V.T.h], [-(tO + R) / 2, x1, V.T.o], [-(r + tI) / 2, x1, V.T.i], [-Math.max(r * 0.5, (r + Math.max(0, r0)) / 2), xa, V.T.s]], y = ys.map(function (q) { return q[0]; }), i;
        for (i = 1; i < 4; i++) { y[i] = Math.max(y[i], y[i - 1] + 17); } var sh = Math.min(0, -8 - y[3]); if (sh < 0) { for (i = 0; i < 4; i++) { y[i] += sh; } for (i = 2; i >= 0; i--) { y[i] = Math.min(ys[i][0] + 2, y[i], y[i + 1] - 17); } }
        ys.forEach(function (q, j) { P.line(q[1] + 4, q[0], 24, y[j], 'oc-lead'); P.line(24, y[j], 20, y[j], 'oc-lead'); P.circle(q[1] + 4, q[0], 1.6, 'oc-dot'); P.label(16, y[j] + 4, q[2], null, 'end'); });
        /* a size with its figure always along the line. The deviations go when even the next size line up would cross it */
        function dim(x, y, from, L, room) { L = window.CORE.mm(L); var o = L, q; if (typeof L === 'object' && D.width(L) / 2 > room - 4) { o = L.t; } P.dimV(x, -y, y, from, null); q = new D.Pen(); q.label(0, 0, o, null, 'middle'); P.ext(x + 24, -D.width(o) / 2); P.ext(x + 24, D.width(o) / 2); P.s += '<g transform="translate(' + (x + (o.t ? 19 : 15)).toFixed(1) + ' 0) rotate(-90)">' + q.s + '</g>'; }
        var X = xb + 16; dim(X, r, xb, V.lab.d, a); dim(X + 32, a, x2, V.lab.F, b); dim(X + 60, b, x2, V.lab.E, R); dim(X + 88, R, x2 + 10, V.lab.D, 1e9);
        return P.svg('The bearing in section between the shaft and the housing', V.W);
    }
    /* the clearance from step to step. V: steps [[name, [least, greatest], [probable least, greatest] or null]], lo, hi limits or null, W, lab(µm), heads */
    function steps(V) {
        var P = new D.Pen(), W = Math.max(250, Math.min(V.W, 440)) - 12, all = [0], x0 = 92, mn, mx, k, rw, n = V.steps.length, dy = 34, top = 4, bot = top + dy * n;
        V.steps.forEach(function (q) { all = all.concat(q[1]); }); if (V.lo !== null) { all.push(V.lo); } if (V.hi !== null) { all.push(V.hi); }
        mn = Math.min.apply(null, all); mx = Math.max.apply(null, all); if (mx - mn < 1) { mx = mn + 1; } var pd = (mx - mn) * 0.05; mn -= mn < 0 ? pd : 0; mx += pd; rw = Math.max.apply(null, V.steps.map(function (q) { return D.width(V.lab(q[1][0]) + ' to ' + V.lab(q[1][1])); })) + 10; k = (W - x0 - rw) / (mx - mn);
        function X(v) { return x0 + (v - mn) * k; }
        if (mn < 0) { P.box(X(mn), top, X(0), bot, 'oc-pre', 'Preload'); }
        [[V.lo, 'oc-lim'], [V.hi, 'oc-lim']].forEach(function (q) { if (q[0] !== null) { P.line(X(q[0]), top, X(q[0]), bot, q[1]); } }); P.line(X(0), top, X(0), bot, 'pl-axis');
        V.steps.forEach(function (q, i) {
            var y = top + dy * i + 17, l = V.lab(q[1][0]), g = V.lab(q[1][1]); P.label(x0 - 10, y + 4, q[0], null, 'end'); P.box(X(q[1][0]), y - 6, X(q[1][1]), y + 6, 'oc-bar', q[0] + ', minimum to maximum'); if (q[2]) { P.box(X(q[2][0]), y - 6, X(q[2][1]), y + 6, 'oc-barp', q[0] + ', probable'); }
            P.label(W - rw + 10, y + 4, l + ' to ' + g);
        });
        P.line(x0, bot, W - rw, bot, 'pl-axis'); P.label(X(0), bot + 15, '0', null, 'middle'); if (mn < 0) { P.label(Math.max(X(mn), X(0) - 12), bot + 15, 'Preload', null, X(0) - X(mn) > 60 ? 'end' : 'end'); } P.label(X(0) + 12, bot + 15, 'Clearance'); P.ext(W, 0);
        return P.svg('The clearance as made, after mounting and running', W + 12);
    }
    window.BRGCLR = { CLS: CLS, CLR: CLR, SIZES: SIZES, MAT: MAT, clear: clear, tol: tol, race: race, inner: inner, outer: outer, calc: calc, section: section, steps: steps };
})();
