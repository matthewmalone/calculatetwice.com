/* hyd-tele.js – a telescopic hydraulic cylinder: the area, pressure, speed and volume of each stage, the stress in the sleeves, and the buckling and
   bending of the extended cylinder as a column in steps. SI units: m, Pa, N, m³/s. Shared code: hyd-column.js, fluid-power-ui.js. */
(function () {
    'use strict';
    var PI = Math.PI, U = window.HUI, HC = window.HYDCOL, G = 9.80665, RHO = 7850, OIL = 870;
    function circle(d) { return PI * d * d / 4; }
    function second(D, d) { return PI * (Math.pow(D, 4) - Math.pow(d || 0, 4)) / 64; }
    /* the largest von Mises stress of a sleeve under inside pressure for every axial load it can carry, from the full thrust of the stages inside it to none:
       the hoop less the radial stress at the bore */
    function sleeve(p, D, b) { return 2 * p * D * D / (D * D - b * b); }
    /* o: B and Do (bore and outside diameter of the barrel), st: [{ D, w (wall, 0 for a solid bar), s (stroke) }] from the outside in, seal (od: every stage seals on its outside, bore: every stage has a piston),
       p (working pressure), F (load), Q, eta, E, re (function of a stage: its yield strength), Eb, S (safety factor on yield), nu (on buckling), Lc (closed length between the mountings), x0 (its part above the barrel),
       hold ([base, end, whether the barrel is part of the column]), cos (of the angle above the level), bow, play (on the diameter), lap (distance between the guides of a stage over its diameter, between which it bends: ISO/TS 13725) */
    function calc(o) {
        var r = { st: [] }, b = o.B, n = o.st.length, i, z, q, sum = 0, bad = null;
        for (i = 0; i < n; i++) {
            z = o.st[i]; q = { D: z.D, w: z.w, s: z.s, solid: !(z.w > 0) || 2 * z.w >= z.D, out: b, gap: (b - z.D) / 2 };
            if (!(z.D < b)) { bad = 'Stage ' + (i + 1) + ' of ' + U.show('mmd', z.D, 4) + ' does not fit into the bore of ' + U.show('mmd', b, 4) + ' around it.'; break; }
            if (q.solid && i < n - 1) { bad = 'Stage ' + (i + 1) + ' must be hollow to take the stages inside it. Enter a wall.'; break; }
            q.b = q.solid ? 0 : z.D - 2 * z.w; q.A = o.seal === 'bore' ? circle(b) : circle(z.D); q.R = o.seal === 'bore' ? circle(b) - circle(z.D) : 0;
            q.pl = o.F / (o.eta * q.A); q.v = o.Q / q.A; q.t = z.s / q.v; q.V = q.A * z.s; q.F = o.eta * o.p * q.A; q.vr = q.R > 0 ? o.Q / q.R : null; q.Fr = o.eta * o.p * q.R;
            q.Re = o.re(q); if (q.Re === null) { bad = 'The material has no listed strength for stage ' + (i + 1) + '. Choose another material or enter user-defined values.'; break; }
            q.sig = q.solid ? 0 : sleeve(o.p, z.D, q.b); q.sf = q.solid ? Infinity : q.Re / q.sig;
            /* the thinnest wall: 2 p k² ÷ (k² − 1) at the allowable stress */
            var al = q.Re / o.S; q.wmin = q.solid ? 0 : al > 2 * o.p ? z.D / 2 * (1 - Math.sqrt(1 - 2 * o.p / al)) : null;
            q.x0 = sum; sum += z.s; q.x1 = sum; r.st.push(q); b = q.b;
        }
        if (bad) { return { err: bad }; }
        var last = r.st[n - 1]; r.stroke = sum; r.V = r.t = 0; r.st.forEach(function (x) { r.V += x.V; r.t += x.t; });
        r.pmax = last.pl; r.pmin = r.st[0].pl; r.Fmax = last.F; r.okF = r.Fmax >= o.F * (1 - 1e-9); r.sfw = Math.min.apply(null, r.st.map(function (x) { return x.sf; })); r.okW = r.sfw >= o.S * (1 - 1e-9); r.L = o.Lc + sum; r.x0 = Math.min(o.x0, o.Lc);
        /* the column: the barrel when it is part of it, then the visible length of every stage */
        var base = o.hold[0], end = o.hold[1], Lb = o.hold[2] ? o.Lc - r.x0 : 0;
        function parts(f) {
            var a = [], c = o.cos * f * G; if (Lb > 0) { a.push({ L: Lb, EI: o.Eb * second(o.Do, o.B), w: ((circle(o.Do) - circle(o.B)) * RHO + circle(o.B) * RHO * 0.8) * c }); }      /* the barrel is filled with oil and the ends of the stages */
            r.st.forEach(function (x, k) { a.push({ L: x.s + (k === n - 1 ? r.x0 : 0), EI: o.E * second(x.D, x.b), w: ((circle(x.D) - circle(x.b)) * RHO + circle(x.b) * OIL) * c, k: (k || Lb > 0 || base === 'wall' ? o.play / (o.lap * x.D) : 0), c: o.lap * x.D / (3 * o.E * second(x.D, x.b)) }); }); return a;
        }
        r.col = parts(0); r.Lk = r.col.reduce(function (s, x) { return s + x.L; }, 0);
        r.Fe = HC.critical(r.col.map(function (x) { return { L: x.L, EI: x.EI, c: x.c }; }), base, end);
        var A = circle(last.D) - circle(last.b), Y = A * last.Re; r.Fk = r.Fe <= Y / 2 ? r.Fe : Y * (1 - Y / (4 * r.Fe)); r.euler = r.Fe <= Y / 2; r.sfb = r.Fk / o.F;
        /* the largest share of its yield strength in any stage with the load and the weight times f. The pressure stays the working pressure */
        function vm(h, s, x) { return Math.sqrt(((h - s) * (h - s) + (s - x) * (s - x) + (x - h) * (x - h)) / 2); }
        function reach(f) {
            var a = parts(f), m = HC.bend(a, base, end, f * o.F, { bow: o.bow * r.Lk, e: 0 }), top = { u: 0 }; if (!m) { return { u: Infinity }; }
            r.st.forEach(function (x, k) {
                var M = m.M[k + (Lb > 0 ? 1 : 0)], I = second(x.D, x.b), Aw = circle(x.D) - circle(x.b), c, u = 0, kk, ax = (x.solid ? 0 : o.p * circle(x.b) / Aw) - f * o.F / Aw;
                [-1, 1].forEach(function (g) {
                    u = Math.max(u, x.solid ? Math.abs(ax + g * M * x.D / 2 / I) : 0);
                    if (!x.solid) { kk = x.D * x.D / (x.b * x.b); c = o.p / (kk - 1); u = Math.max(u, vm(2 * c, 0, ax + g * M * x.D / 2 / I), vm(c * (kk + 1), -o.p, ax + g * M * x.b / 2 / I)); }
                }); u /= x.Re; if (u > top.u) { top = { u: u, k: k, M: M, s: u * x.Re, y: m.y }; }
            }); return top;
        }
        var lo = 0, hi = r.sfb * 2.1, x, w; for (i = 0; i < 36; i++) { x = (lo + hi) / 2; w = reach(x); if (w.u <= 1) { lo = x; } else { hi = x; } }
        r.sfy = lo; r.at = reach(1); r.where = reach(Math.max(lo * (1 + 1e-9), 1e-6)).k; r.sf = Math.min(r.sfb, r.sfy); r.okB = r.sf >= o.nu * (1 - 1e-9);
        r.ok = r.okF && r.okW && r.okB; return r;
    }
    /* ── Drawing ── the extended cylinder cut along its axis. o: W, r (from calc), B, Do, t (labels: F, L, D (a list), Do) */
    function draw(o) {
        var W = Math.max(300, o.W || 480), P = new U.Pen(), r = o.r, n = r.st.length, hb = Math.max(56, Math.min(96, W * 0.19)), k = hb / o.Do, yc = 28 + hb / 2, x0 = 30, xF = W - 66, Lt = xF - x0, Lb = Lt * 0.3, Ls = (Lt - Lb) / n, i, q, x, R, rb;
        function pipe(xa, xb, Ro, Ri, cls) { P.rect(xa, yc - Ro, xb - xa, Ro - Ri, cls); P.rect(xa, yc + Ri, xb - xa, Ro - Ri, cls); }
        var RB = hb / 2, rB = o.B / 2 * k; P.rect(x0 + 9, yc - rB, Lb - 9, 2 * rB, 'hy-portp'); pipe(x0, x0 + Lb, RB, rB, 'hy-steel'); P.rect(x0, yc - RB, 9, 2 * RB, 'hy-steel');
        var ends = [], lap = Math.max(12, Ls * 0.22);
        for (i = 0; i < n; i++) {
            q = r.st[i]; x = x0 + Lb + Ls * i; R = q.D / 2 * k; rb = q.b / 2 * k; var xa = x - lap, xb = x + Ls;
            if (q.solid) { P.rect(xa, yc - R, xb - xa, 2 * R, 'hy-rod'); } else { P.rect(xa, yc - rb, xb - xa, 2 * rb, 'hy-portp'); pipe(xa, xb, R, rb, 'hy-rod'); }
            /* the gland at the mouth of the part around it */
            var Rg = i ? r.st[i - 1].b / 2 * k : rB, Ro = i ? r.st[i - 1].D / 2 * k : RB; if (Rg - R > 0.4) { pipe(x - 7, x, Rg, R, 'hy-piston'); } P.rect(x - 1.5, yc - Ro, 1.5, Ro - R, 'hy-steel'); P.rect(x - 1.5, yc + R, 1.5, Ro - R, 'hy-steel');
            ends.push([x + Ls * 0.55, R]);
        }
        if (!r.st[n - 1].solid) { P.rect(xF - 7, yc - r.st[n - 1].b / 2 * k, 7, r.st[n - 1].b * k, 'hy-steel'); }
        P.line(x0 - 8, yc, xF + 8, yc, 'wd-axis'); P.arrow(W - 6, yc, xF + 10, yc); P.text(W - 5, yc - 10, o.t.F, 'fl-ltxt', 'end');
        P.rect(x0 + 14, yc + rB, 9, RB - rB + 11, 'hy-steel'); P.rect(x0 + 16.5, yc + rB - 0.5, 4, RB - rB + 12, 'hy-portp'); P.arrow(x0 + 18.5, yc + RB + 36, x0 + 18.5, yc + RB + 13, 'hy-flowp', 'hy-flowph', 7); P.text(x0 + 27, yc + RB + 32, o.t.p, 'wd-dtxt');
        /* the diameter of each stage with a leader from below, the longer length further out */
        var yn = yc + RB + 58; ends.forEach(function (e, j) { P.line(e[0], yn - 13, e[0], yc + e[1] + 5, 'wd-dim'); P.head(e[0], yc + e[1], -PI / 2, 'wd-dimhead', 6); P.text(e[0], yn, o.t.D[j], 'wd-dtxt', 'middle'); });
        var yd = yn + 22; P.ext(x0, yc + RB + 4, x0, yd + 4); P.ext(xF, yc + r.st[n - 1].D / 2 * k + 4, xF, yd + 4); P.dimH(x0, xF, yd, o.t.L, true);
        return U.svg(W, yd + 24, P, 'The telescopic cylinder fully extended, cut along its axis');
    }
    window.HYDTELE = { calc: calc, draw: draw, sleeve: sleeve };
})();
