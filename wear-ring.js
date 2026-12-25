/* wear-ring.js – wear rings (guide rings) of a piston and a rod: the loads on the two guides of a cylinder from a side load, the
   ring width needed, the groove and the gap left between the metal parts, and the drawings. mm, N, MPa, °C.
   Shared code: section-draw.js, fits-engine.js for the ISO 286 limits. */
(function () {
    'use strict';
    var PI = Math.PI, D = window.SECDRAW;
    /* ── Data ── ISO 10766:2006: groove width, radial depth, and the bores (P) and rods (R) each is listed for in Tables 2 and 3.
       b: typical width of the ring itself, which is less than its groove */
    var RINGS = [{ id: '4x1.55', L: 4, b: 3.9, W: 1.55, P: [16, 50], R: [12, 28] }, { id: '5.6x2.5', L: 5.6, b: 5.4, W: 2.5, P: [16, 125], R: [25, 70] }, { id: '9.7x2.5', L: 9.7, b: 9.5, W: 2.5, P: [63, 250], R: [32, 180] }, { id: '15x2.5', L: 15, b: 14.8, W: 2.5, P: [140, 500], R: [80, 360] },
        { id: '25x2.5', L: 25, b: 24.5, W: 2.5, P: [280, 500], R: [200, 360] }, { id: '25x4', L: 25, b: 24.5, W: 4, P: [280, 500], R: [280, 360] }];
    /* Table 4: tolerance of the groove diameter, from 0 down on a piston and from 0 up in a gland */
    function tolG(dg, rod) { return dg <= (rod ? 115 : 100) ? 0.05 : 0.08; }
    /* materials: name, pressure allowed (MPa) by temperature (°C), highest sliding speed (m/s) */
    var MATS = { ptfe: ['PTFE, bronze filled', [[25, 15], [80, 7.5], [120, 5]], 5], pf: ['Phenolic resin with cotton fabric', [[20, 50], [80, 30], [100, 25]], 0.5], pes: ['Polyester resin with fabric', [[25, 100], [60, 50], [120, 50]], 1],
        pa: ['Polyamide with glass fibre', [[20, 40], [80, 30]], 1], pom: ['Acetal, POM', [[25, 40], [60, 25], [100, 25]], 0.8] };
    /* by diameter: radial gap between the metal parts, least and greatest */
    var GAP = [[20, 0.2, 0.3], [100, 0.25, 0.4], [250, 0.3, 0.6], [500, 0.4, 0.8], [1000, 0.5, 1.1], [1e9, 0.6, 1.2]];

    /* the pressure allowed at a temperature, on a straight line between the points. Null when it is hotter than the last one */
    function allowed(pts, T) {
        if (T > pts[pts.length - 1][0] + 1e-9) { return null; } if (T <= pts[0][0]) { return pts[0][1]; }
        for (var i = 1; T > pts[i][0]; i++) { /* the span that holds T */ }
        return pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * (T - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]);
    }
    function gapFor(d) { return GAP.filter(function (q) { return d <= q[0] + 1e-9; })[0]; }
    function dv(z) { return z ? [z[0] / 1000, z[1] / 1000] : [0, 0]; }
    /* one guide. o: rod (guides a rod, not a piston), d (bore or rod), R (load), f (safety factor), p (pressure allowed), ring (id or auto), n (0 for automatic), g (radial gap, null for automatic), b (width of the chosen ring, null for typical) */
    function guide(o) {
        var F = window.SHAFTFITS, k = o.rod ? 'R' : 'P', r = { rod: o.rod, d: o.d, R: o.R }, need = o.p > 0 ? o.R * o.f / (o.d * o.p) : Infinity, best = null;
        r.need = need;
        if (o.ring === 'auto') {
            var fit = RINGS.filter(function (q) { return o.d >= q[k][0] && o.d <= q[k][1]; }); if (!fit.length) { fit = [o.d < 100 ? RINGS[0] : RINGS[5]]; }
            if (fit.indexOf(RINGS[5]) >= 0) { fit = fit.filter(function (q) { return q !== RINGS[4]; }); }      /* the thicker of the two 25 mm rings where both are listed */
            for (var n = o.n || 1; n <= (o.n || 6) && !best; n++) { fit.forEach(function (q) { if (!best && q.b * n >= need - 1e-9) { best = [q, n]; } }); }
            if (!best) { best = [fit[fit.length - 1], o.n || 6]; }
        } else { var s = RINGS.filter(function (q) { return q.id === o.ring; })[0]; best = [s, o.n || Math.max(1, Math.min(6, Math.ceil(need / (o.b || s.b) - 1e-9)))]; }
        r.ring = best[0]; r.n = best[1]; r.b = o.ring !== 'auto' && o.b || r.ring.b;
        if (r.b > r.ring.L + 1e-9) { return { err: 'The ring must not be wider than its groove.' }; }
        r.w = r.b * r.n; r.lo = r.ring[k][0]; r.hi = r.ring[k][1]; r.inRange = o.d >= r.lo && o.d <= r.hi;
        r.p = o.R / (o.d * r.w); r.S = r.p > 0 ? o.p / r.p : Infinity;
        /* groove and play: bore H9 or rod f8, groove to Table 4, ring 0 to −0.08 */
        var W = r.ring.W; r.dg = o.rod ? o.d + 2 * W : o.d - 2 * W;
        if (r.dg <= 0) { return { err: 'The ring is too thick for this diameter.' }; }
        r.zd = dv(o.rod ? F.isoShaft(o.d, 'f', 8) : F.isoHole(o.d, 'H', 9)); r.zg = o.rod ? [tolG(r.dg, true), 0] : [0, -tolG(r.dg, false)];
        r.play = o.rod ? [r.zg[1] - r.zd[0], r.zg[0] - r.zd[1] + 0.16] : [r.zd[1] - r.zg[0], r.zd[0] - r.zg[1] + 0.16];      /* on the diameter, least and greatest */
        var G = gapFor(o.d); r.gr = G; r.g = o.g === null ? Math.floor((G[1] + G[2]) * 10 + 1e-6) / 20 : o.g;
        r.left = r.g - r.play[1] / 2; r.ext = r.g + r.play[1] / 2;                                                             /* gap left on the loaded side, and the widest on the other side */
        r.cut = 3.11 * (o.rod ? o.d + W : o.d - W) - 0.8; r.end = PI * (o.rod ? o.d + W : o.d - W) - r.cut;
        r.h = W - r.g; r.hmin = r.h - tolG(r.dg, !!o.rod) / 2;                                                                  /* depth of the groove in the metal: the shoulders that hold the ring */
        r.ck = { h: r.hmin <= 1e-9 ? -1 : r.h < W / 2 - 1e-9 ? 0 : 1, S: r.S >= o.f * (1 - 1e-9) ? 1 : -1, g: r.left > 0.02 ? 1 : r.left > 0 ? 0 : -1, d: r.inRange ? 1 : 0 };
        return r;
    }
    /* o: mode (cyl or one), rod (for one), D, d, F, a, c, pts, T, f, v, vm, ringP, nP, gP, bP, ringR, nR, gR, bR */
    function calc(o) {
        var r = { guides: [], p: allowed(o.pts, o.T) };
        if (o.mode === 'cyl' && o.d >= o.D) { return { err: 'The rod must be smaller than the bore.' }; }
        r.hot = r.p === null; if (r.hot) { r.p = o.pts[o.pts.length - 1][1]; }
        r.Rr = o.mode === 'cyl' ? o.F * (o.a + o.c) / o.c : o.F; r.Rp = o.mode === 'cyl' ? o.F * o.a / o.c : o.F;
        if (o.mode === 'cyl' || !o.rod) { r.P = guide({ rod: false, d: o.D, R: r.Rp, f: o.f, p: r.p, ring: o.ringP, n: o.nP, g: o.gP, b: o.bP }); r.guides.push(r.P); }
        if (o.mode === 'cyl' || o.rod) { r.R = guide({ rod: true, d: o.d, R: r.Rr, f: o.f, p: r.p, ring: o.ringR, n: o.nR, g: o.gR, b: o.bR }); r.guides.push(r.R); }
        var bad = r.guides.filter(function (q) { return q.err; })[0]; if (bad) { return bad; }
        r.ok = { T: r.hot ? -1 : 1, v: o.v <= o.vm + 1e-9 ? 1 : 0 };
        r.level = Math.min.apply(null, [r.ok.T, r.ok.v].concat(r.guides.map(function (q) { return Math.min(q.ck.S, q.ck.g, q.ck.d, q.ck.h); })));
        return r;
    }

    /* ── Drawings ── */
    /* the cylinder in section with its side load. V: o {D, d, a, c}, W, lab {D, d, a, c, F, Rr, Rp} */
    function cylinder(V) {
        var P = new D.Pen(), o = V.o, T = V.W < 400 ? 200 : 300, kx = T / (o.a + o.c), c = Math.max(76, Math.min(T - 76, o.c * kx)), a = T - c, yb = 66, yr = Math.max(7, Math.min(48, yb * o.d / o.D)), tw = 11, xp = 34, xg = xp + c, xe = xg + a, gw = 20;
        P.poly([[-12, -yb - tw], [xg + gw, -yb - tw], [xg + gw, -yb], [0, -yb], [0, yb], [xg + gw, yb], [xg + gw, yb + tw], [-12, yb + tw]], 'sd-hub');
        [-1, 1].forEach(function (u) { P.box(xg - gw, u * yr, xg + gw, u * yb, 'sd-hub'); });
        P.box(xp - 18, -yb + 1.5, xp + 18, yb - 1.5, 'wd-part'); P.box(xp + 18, -yr + 1, xe, yr - 1, 'wd-part');
        [-1, 1].forEach(function (u) { P.box(xp - 7, u * (yb - 7), xp + 7, u * yb, 'kj-key', 'Wear ring on the piston'); P.box(xg - 7, u * yr, xg + 7, u * (yr + Math.min(7, (yb - yr) * 0.6)), 'kj-key', 'Wear ring around the rod'); });
        P.line(-20, 0, xe + 14, 0, 'wd-axis');
        P.arrow(xe - 5, -yr - 44, xe - 5, -yr - 2); P.label(xe - 5, -yr - 50, V.lab.F, 'wd-ltxt', 'middle');
        P.arrow(xp, -yb - tw - 36, xp, -yb - tw - 2); P.label(xp + 8, -yb - tw - 24, V.lab.Rp, 'wd-ltxt'); P.arrow(xg, yb + tw + 36, xg, yb + tw + 2); P.label(xg + 8, yb + tw + 32, V.lab.Rr, 'wd-ltxt');
        var y = yb + tw + 62; P.dimH(xp, xg, [yb + tw, yb + tw + 38], y, V.lab.c); P.dimH(xg, xe, [null, yr], y, V.lab.a);
        P.dimV(-32, -yb, yb, -12, V.lab.D, 1); P.dimV(xe + 22, -yr, yr, xe, V.lab.d, 1);
        return P.svg('The cylinder in section with the side load on the rod and the loads on its two guides', V.W);
    }
    /* one groove enlarged. V: q (guide), W, lab {L, W, g, dg, d} */
    function detail(V) {
        var P = new D.Pen(), q = V.q, L = q.ring.L, W = q.ring.W, k = Math.min(130 / L, 15), w = L * k, t = W * k, g = Math.max(5, Math.min(12, q.g * k)), e = 48, hh = 34, u = q.rod ? -1 : 1, xa = -e, xb = w + e;
        /* the ring runs on the surface at 0. The grooved part lies on the other side of the gap */
        P.box(xa, 0, xb, -u * hh, q.rod ? 'wd-part wd-cutface' : 'sd-hub wd-cutface'); P.line(xa, 0, xb, 0, 'kj-edge'); P.line(xa, -u * hh, xb, -u * hh, 'sd-break');
        var top = [[xa, u * g], [0, u * g], [0, u * (t + 2)], [w, u * (t + 2)], [w, u * g], [xb, u * g]], bt = u * (t + 2 + hh);
        P.poly(top.concat([[xb, bt], [xa, bt]]), q.rod ? 'sd-hub wd-cutface' : 'wd-part wd-cutface'); P.poly(top, 'kj-edge', true); P.line(xa, bt, xb, bt, 'sd-break');
        [xa, xb].forEach(function (x) { P.brk(x, 0, x, -u * hh); P.brk(x, u * g, x, bt); });
        P.box(2, 0, w - 2, u * t, 'kj-key', 'The wear ring');
        P.label(w / 2, -u * hh / 2 + 4, window.CORE.mm(V.lab.d), 'wd-dtxt', 'middle'); P.label(w / 2, u * (t + 2 + hh / 2) + 4, window.CORE.mm(V.lab.dg), 'wd-dtxt', 'middle');
        P.dimH(0, w, [null, null], bt + u * (u > 0 ? 26 : 16), V.lab.L, 'l'); [0, w].forEach(function (x) { P.line(x, bt + u * 2, x, bt + u * (u > 0 ? 30 : 20), 'wd-ext'); });
        P.dimV(xb + 16, 0, u * t, [xb, w], V.lab.W, 1); P.dimV(xa - 16, 0, u * g, xa, V.lab.g);
        return P.svg(q.rod ? 'The groove for the wear ring around the rod' : 'The groove for the wear ring on the piston', V.W);
    }
    window.WEARRING = { RINGS: RINGS, tolG: tolG, MATS: MATS, allowed: allowed, gapFor: gapFor, guide: guide, calc: calc, cylinder: cylinder, detail: detail };
})();
