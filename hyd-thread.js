/* hyd-thread.js – the threads of a cylinder rod: the thread that joins the rod to its eye, outside or inside the rod, and the thread that holds the piston on its
   spigot. Tension, stripping, preload, the joint between the parts and the fatigue of the thread. SI units: m, Pa, N, N·m. The areas of the engaged threads come from
   thread.js and fastening.js, in mm. Shared code: fluid-power-ui.js. */
(function () {
    'use strict';
    var PI = Math.PI, U = window.HUI, FA = window.FASTENING, R3 = Math.sqrt(3);
    /* ── Data ── piston rod threads of ISO 4395: diameter, pitch, short and long length (mm). From M100 there is one length */
    var STD = [[10, 1.25, 14, 22], [12, 1.25, 16, 24], [14, 1.5, 18, 28], [16, 1.5, 22, 32], [18, 1.5, 25, 36], [20, 1.5, 28, 40], [22, 1.5, 30, 44], [24, 2, 32, 48], [27, 2, 36, 54], [30, 2, 40, 60], [33, 2, 45, 66], [36, 2, 50, 72], [42, 2, 56, 84], [48, 2, 63, 96], [56, 2, 75, 112], [64, 3, 85, 128], [72, 3, 85, 128], [80, 3, 95, 140], [90, 3, 106, 140],
        [100, 3, 112, 0], [110, 3, 112, 0], [125, 4, 125, 0], [140, 4, 140, 0], [160, 4, 160, 0], [180, 4, 180, 0], [200, 4, 200, 0], [220, 4, 220, 0], [250, 6, 250, 0], [280, 6, 280, 0]];
    var EMBED = 9.5e-6;                                                           /* m: the settling of one thread, the face of a nut or head and the joint after tightening */
    function name(d, P) { return 'M' + +(d * 1000).toFixed(2) + ' × ' + +(P * 1000).toFixed(3); }
    /* sizes of a thread in m, and the shear areas of both threads for each metre of engagement with the least material of 6g and 6H */
    function thread(d, P) {
        var t = { d: d, P: P, d2: d - 0.6495191 * P, d3: d - 1.2268694 * P }, a = FA.areas({ d: d * 1000, P: P * 1000 }); t.d0 = (t.d2 + t.d3) / 2; t.As = PI / 4 * t.d0 * t.d0; t.ae = a.e / 1000; t.ai = a.i / 1000; return t;
    }
    /* the stress range (Pa) that a thread in tension holds for N cycles: category 50 of EN 1993-1-9 with its size factor, the endurance limit from five million cycles */
    function range(N, d) { var c = 50e6 * (d > 0.03 ? Math.pow(0.03 / d, 0.25) : 1); return c * Math.pow(2e6 / Math.min(N, 5e6), 1 / 3); }
    function cycles(ds, d) { var c = 50e6 * (d > 0.03 ? Math.pow(0.03 / d, 0.25) : 1); return ds <= c * Math.pow(0.4, 1 / 3) ? Infinity : 2e6 * Math.pow(c / ds, 3); }
    /* the joint: the give of the spigot with its thread and of the clamped part as a sleeve (m/N), and the share of a load that the thread takes while the joint is closed. The share is that of the stiffness
       of the two sections. The give of the thread is left out of it, because the load also enters along the thread and the piston bends like a plate */
    function springs(o, t) {
        var A = PI / 4 * o.ds * o.ds, A3 = PI / 4 * t.d3 * t.d3, An = PI / 4 * t.d * t.d, dw = Math.min(o.dw, o.dr), DA = Math.max(dw, Math.min(o.DA, dw + o.lk)), x = Math.cbrt(o.lk * dw / (DA * DA)), Ap = PI / 4 * (dw * dw - o.dh * o.dh) + PI / 8 * dw * (DA - dw) * (Math.pow(x + 1, 2) - 1);
        var s = (o.lk + 0.4 * o.ds) / (o.Eb * A) + 0.5 * t.d / (o.Eb * A3) + (o.kind === 'piston' ? 0.4 : 0.33) * t.d / (o.Ei * An), p = o.lk / (o.Ep * Ap); return { s: s, p: p, Ap: Ap, phi: o.Eb * A / (o.Eb * A + o.Ep * Ap) };
    }
    /* o: kind (eye: thread outside on the rod, in: thread inside the rod, piston), F (pull), Fp (push), d, P, L (engagement), dr (rod), ds (spigot or shank), dh (hole of the clamped part), dw (nut face), DA (outside of the clamped part), lk (its length), dg (smallest diameter beside
       the thread, or null), Rb, Ri (yield strength of the outer and the inner thread), Rs (of the softer face at the shoulder), Rn (of the softer face at the nut), Rr (of the rod), Eb, Ei, Ep, pre (preload as a share of yield), mu, al (greatest over least preload), S, N, g (safety on the stress range) */
    function calc(o) {
        var t = thread(o.d, o.P), r = { t: t, q: [], at: {} }, F = o.F, V, c, face = o.kind === 'piston' ? Math.min(o.dw, o.DA) : Math.min(o.DA, o.dr);
        if (o.kind !== 'in' && !(o.dr > o.dh * (1 + 1e-6))) { return { err: 'The rod is too thin for a shoulder beside this thread. Select a smaller thread.' }; }
        if (o.kind === 'in' && !(o.dr > o.d * 1.02)) { return { err: 'The thread leaves no wall in the rod. Select a smaller thread.' }; }
        if (!(face > o.dh * (1 + 1e-6))) { return { err: 'The clamped part has no face around the hole. Enter a larger outside diameter.' }; }
        function add(id, v, lim, more, ok) { var q = { id: id, v: v, lim: lim, more: !!more, ok: ok !== undefined ? ok : more ? v >= lim * (1 - 1e-9) : v <= lim * (1 + 1e-9), u: more ? (v > 0 ? lim / v : Infinity) : v / lim }; r.q.push(q); r.at[id] = q; }
        r.A = Math.min(t.As, o.dg ? PI / 4 * o.dg * o.dg : Infinity); r.k = springs(o, t);
        /* the preload, its least value after the scatter of the tool and the settling, and the forces under the pull and the push. A pull on the piston presses beside the shoulder and is taken from the shoulder in full.
           A pull on a rod eye enters beyond the thread and is shared */
        r.V = V = o.pre * o.Rb * r.A; r.loss = V ? EMBED / (r.k.s + r.k.p) : 0; r.V0 = V ? Math.max(0, V / o.al - r.loss) : 0; c = r.k.phi; r.off = o.kind === 'piston' ? 1 : 1 - c;
        r.Fk = r.V0 - r.off * F; r.open = V > 0 && r.Fk < 0; r.Fo = r.V0 / r.off;
        r.Fs = V ? Math.max(V + c * F, F) : F; r.dF = V && !r.open ? c * (F + o.Fp) : F - (V ? Math.max(0, r.V0 - c * o.Fp) : 0); r.ds = r.dF / r.A;
        r.need = Math.max(o.S * F, r.Fs);
        add('ten', F / r.A, o.Rb / o.S); r.R = o.Ri * t.ai / (o.Rb * t.ae); r.b = FA.bend(r.R); r.qe = t.ae * o.Rb / R3 * r.b.e; r.qi = t.ai * o.Ri / R3 * r.b.i; r.Fe = r.qe * o.L; r.Fi = r.qi * o.L; add('se', r.Fe, r.need, true); add('si', r.Fi, r.need, true); r.Lmin = r.need / Math.min(r.qe, r.qi);
        var cosA = Math.cos(PI / 6), Tg = t.P / (2 * PI) + o.mu * t.d2 / (2 * cosA), Do = face; r.Dm = 2 / 3 * (Math.pow(Do, 3) - Math.pow(o.dh, 3)) / (Do * Do - o.dh * o.dh); r.T = V * (Tg + o.mu * r.Dm / 2);
        r.tq = V * Tg / (PI / 12 * Math.pow(Math.sqrt(4 * r.A / PI), 3));
        if (V) { r.sr = Math.sqrt(Math.pow(V / r.A, 2) + 3 * r.tq * r.tq); add('tight', r.sr, 0.9 * o.Rb); r.sv = Math.sqrt(Math.pow(r.Fs / r.A, 2) + 3 * r.tq * r.tq / 4); add('serv', r.sv, o.Rb); add('gap', r.Fk, 0, true, r.Fk >= 0); r.at.gap.u = r.off * F / Math.max(r.V0, 1e-9); }
        var sh = Math.min(o.dr, o.DA); r.Ash = PI / 4 * (sh * sh - o.dh * o.dh); r.psh = (V + o.Fp) / r.Ash; add('sh', r.psh, o.Rs);
        if (o.kind === 'piston') { r.pn = r.Fs / (PI / 4 * (face * face - o.dh * o.dh)); add('nut', r.pn, o.Rn); }
        if (o.kind === 'in') { r.Ar = PI / 4 * (o.dr * o.dr - o.d * o.d); r.sR = Math.max(F, o.Fp) / r.Ar; add('rod', r.sR, o.Rr / o.S); }
        r.dR = range(o.N, o.d) / o.g; r.Nf = cycles(r.ds * o.g, o.d); add('fat', r.ds, r.dR);
        r.ok = r.q.every(function (x) { return x.ok; }); r.worst = r.q.slice().sort(function (x, y) { return y.u - x.u; })[0];
        r.sf = Math.min(r.A * o.Rb, r.Fe, r.Fi) / F;
        /* the force in the thread and on the shoulder at a pull x, for the chart */
        r.path = function (x) { if (!V) { return [x, 0]; } return x < r.Fo ? [r.V0 + c * x, r.V0 - r.off * x] : [Math.max(r.V0 + c * r.Fo, x), 0]; };
        return r;
    }
    /* ── Drawing ── the joint cut along the axis. o: W, kind, dr, d, P, L, lk, DA, dw, dh, t (labels: d, L, dr, lk, DA) */
    function draw(o) {
        var W = Math.max(300, o.W || 500), P = new U.Pen(), t = o.t, pis = o.kind === 'piston', out = pis ? o.DA : Math.max(o.dr, o.DA) * 1.15, len = o.lk + o.L, k = Math.min(150 / out, (W - 190) / (len * 1.25 + (pis ? 0 : 0.5 * o.dr))), yc = 34 + out * k / 2, R = o.dr / 2 * k, r = o.d / 2 * k, L = o.L * k, lk = Math.max(6, o.lk * k), h = Math.max(2.5, 0.6 * o.P * k), xs = 78 + 34, x1 = xs + lk, x2 = x1 + L, A = o.DA / 2 * k, i, s;
        /* the flanks of a thread from xa to xb at the radius q, as a saw line on one side */
        function saw(xa, xb, q, side) { var n = Math.max(3, Math.min(26, Math.round((xb - xa) / Math.max(5, o.P * k)))), a = [], j, w = (xb - xa) / n; for (j = 0; j < n; j++) { a.push([xa + j * w, yc + side * (q - h)], [xa + (j + 0.5) * w, yc + side * q]); } a.push([xb, yc + side * (q - h)]); return a; }
        function brk(x, q, dir) { return 'q' + (dir * 5) + ' ' + (q / 2).toFixed(1) + ' 0 ' + q.toFixed(1) + 't0 ' + q.toFixed(1); }
        var up = saw(x1, x2, r, -1), dn = saw(x1, x2, r, 1), xe;
        if (o.kind !== 'in') {
            if (pis) {
                var rh = o.dh / 2 * k, rw = Math.min(o.dw / 2 * k, A);
                [-1, 1].forEach(function (z) { P.rect(xs, z < 0 ? yc - A : yc + rh, lk, A - rh, 'hy-piston'); P.rect(x1, z < 0 ? yc - rw : yc + r - h, L * 0.98, rw - r + h, 'hy-port', 1); });
                xe = x2;
            } else {
                var en = x2 + Math.max(16, 0.5 * o.dr * k);
                P.path('M' + xs.toFixed(1) + ' ' + (yc - A).toFixed(1) + 'H' + en.toFixed(1) + brk(en, A, 1) + 'H' + xs.toFixed(1) + 'Z', 'hy-port'); xe = x2;
            }
            P.path('M78 ' + (yc - R).toFixed(1) + 'H' + xs.toFixed(1) + 'V' + (yc + R).toFixed(1) + 'H78' + 'q-5 ' + (-R / 2).toFixed(1) + ' 0 ' + (-R).toFixed(1) + 't0 ' + (-R).toFixed(1) + 'Z', 'hy-rod');
            P.poly([[xs, yc - r + h], [x1, yc - r + h]].concat(up).concat([[x2 + 4, yc - r + h + 3], [x2 + 4, yc + r - h - 3]]).concat(dn.slice().reverse()).concat([[xs, yc + r - h]]), 'hy-rod');
        } else {
            /* the thread in the rod: the rod on the left with its hole, the stud of the eye in it */
            xs = 78 + 12 + L; var xr = 78, en2 = xs + Math.max(34, 0.7 * o.dr * k); up = saw(xs - L, xs, r, -1); dn = saw(xs - L, xs, r, 1);
            P.path('M' + xr + ' ' + (yc - R).toFixed(1) + 'H' + xs.toFixed(1) + 'V' + (yc + R).toFixed(1) + 'H' + xr + 'q-5 ' + (-R / 2).toFixed(1) + ' 0 ' + (-R).toFixed(1) + 't0 ' + (-R).toFixed(1) + 'Z', 'hy-rod');
            P.path('M' + xs.toFixed(1) + ' ' + (yc - A).toFixed(1) + 'H' + en2.toFixed(1) + brk(en2, A, 1) + 'H' + xs.toFixed(1) + 'Z', 'hy-port');
            P.poly([[xs + 1, yc - r + h]].concat(up.slice().reverse()).concat([[xs - L - 4, yc - r + h + 3], [xs - L - 4, yc + r - h - 3]]).concat(dn).concat([[xs + 1, yc + r - h]]), 'hy-port'); x1 = xs - L; x2 = xs; xe = en2;
        }
        /* the rod on the left, the thread on the right, the lengths below */
        P.line(66, yc, pis ? x2 + 9 : Math.max(xe, x2) + 26, yc, 'wd-axis');
        var top = pis ? A : Math.max(A, R), yb = yc + top + 22, xd = Math.max(xe + 12, x2 + (o.kind === 'eye' ? Math.max(16, 0.5 * o.dr * k) + 12 : 12)) + 14; P.ext(75, yc - R, 50, yc - R); P.ext(75, yc + R, 50, yc + R); P.dimV(54, yc - R, yc + R, t.dr);
        var xa = o.kind === 'in' ? xs + 2 : x2 + 6; if (o.kind === 'piston') { P.ext(x2 + 2, yc - r, xd + 4, yc - r); P.ext(x2 + 2, yc + r, xd + 4, yc + r); if (2 * r > String(t.d).length * 6.6) { P.dimV(xd, yc - r, yc + r, t.d, 1); } else { P.dimV(xd, yc - r, yc + r, ''); P.text(xd + 9, yc + 4, t.d, 'wd-dtxt'); } }
        else { var xm = o.kind === 'in' ? x1 + L * 0.3 : x1 + L * 0.6; P.line(xm, yc - top - 12, xm, yc - r + h + 1, 'wd-dim'); P.head(xm, yc - r + 1, PI / 2, 'wd-dimhead', 6); P.text(xm, yc - top - 17, t.d, 'wd-dtxt', 'middle'); }
        P.ext(x1, yc + r + 2, x1, yb + 4); P.ext(x2, yc + r + 2, x2, yb + 4); P.dimH(x1, x2, yb, t.L, true);
        if (o.kind !== 'in') { P.ext(xs, yc + Math.min(R, top) + 2, xs, yb + 4); P.line(xs, yb, x1, yb, 'wd-dim'); P.head(xs, yb, PI, 'bs-dimhead', 5); P.text(Math.min(xs + lk / 2, x1 - 4) , yb + 15, L > 60 && lk > 40 ? t.lk : '', 'wd-dtxt cd-bg', 'middle'); }
        if (pis) { P.text(xs + lk / 2, yc - A - 8, t.DA, 'wd-dtxt', 'middle'); }
        return U.svg(W, yb + 24, P, pis ? 'The piston clamped on its spigot, cut along the axis' : 'The thread between the rod and its eye, cut along the axis');
    }
    window.HYDTHREAD = { STD: STD, EMBED: EMBED, name: name, thread: thread, range: range, cycles: cycles, springs: springs, calc: calc, draw: draw };
})();
