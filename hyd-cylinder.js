/* hyd-cylinder.js – hydraulic cylinder: force from the bore and pressure and the bore or pressure for a force, speeds and stroke
   times from the flow, and extension with the oil of the rod end fed back to the cap end (regenerative circuit).
   SI units: m, m², Pa (gauge), N, m³/s, s. Shared code: fluid-power-cylinder.js, fluid-power-ui.js. */
(function () {
    'use strict';
    var CY = window.CYL, U = window.HUI, PI = Math.PI;
    /* ── Calculation ── */
    /* force of one stroke: the pressure on its own side less the back pressure on the other, times the efficiency, less seal friction */
    function force(p, pb, Aon, Aoff, eta, Fs) {
        var x = eta * (p * Aon - pb * Aoff) - Fs;
        return Math.abs(x) <= 1e-12 * (eta * (Math.abs(p) * Aon + Math.abs(pb) * Aoff) + Fs) ? 0 : x;      /* a difference of rounding only is an exact balance */
    }
    /* o: mode F (forces), D (bore for a force) or p (pressure for a force); D, d, p, pb1 and pb2 (back pressure extending and
       retracting), eta, Fs, F and dir (e or r) for the last two; series (iso or inch) */
    function forces(o) {
        var D = o.D, p = o.p, r = {}, Ad = CY.circle(o.d), Fn = (o.F + o.Fs) / o.eta, list = CY.BORES[o.series], ext = o.dir === 'e', pb = ext ? o.pb1 : o.pb2;
        if (o.mode === 'D') {
            /* the bore for the force. None when the rod already sets the bore, because the oil on both sides leaves only the rod area to push */
            r.Areq = p > pb ? (ext ? (Fn - pb * Ad) / (p - pb) : (Fn + p * Ad) / (p - pb)) : null;
            r.Dreq = r.Areq !== null && r.Areq > Ad ? Math.sqrt(4 * r.Areq / PI) : null;
            /* with a back pressure above the supply pressure a larger piston loses force, so the bore has an upper limit. None when the rod area alone is not enough */
            r.Dmax = null; if (p < pb && ext) { var Am = (pb * Ad - Fn) / (pb - p); r.Dmax = Am > Ad ? Math.sqrt(4 * Am / PI) : 0; }
            D = list.filter(function (x) { if (!(x > o.d * (1 + 1e-9))) { return false; } var q = CY.areas(x, o.d); return (ext ? force(p, pb, q.Ap, q.Ar, o.eta, o.Fs) : force(p, pb, q.Ar, q.Ap, o.eta, o.Fs)) >= o.F * (1 - 1e-9) - 1e-9; })[0];
            if (!D) {
                return { err: !(o.d < list[list.length - 1]) ? 'The rod is thicker than every standard bore. Enter a smaller rod.' : r.Dmax ? 'With a back pressure above the supply pressure the bore must lie between ' + U.show('mmd', o.d, 4) + ' and ' + U.show('mmd', r.Dmax, 4) + '. No standard bore lies there. Reduce the back pressure.' : !(p > pb) ? 'The back pressure is as high as the supply pressure. ' + (ext ? 'Only the rod area generates force, which is insufficient for this force.' : 'The cylinder cannot pull.')
                    : 'The force needs a bore over ' + U.show('mmd', list[list.length - 1], 4) + ', beyond the standard sizes. Raise the pressure or divide the load between cylinders.' };
            }
        }
        if (!(D > o.d)) { return { err: 'The rod is as thick as the bore. Enter a rod smaller than the bore.' }; }
        var a = CY.areas(D, o.d);
        if (o.mode === 'p') { p = ext ? (Fn + o.pb1 * a.Ar) / a.Ap : (Fn + o.pb2 * a.Ap) / a.Ar; }
        r.D = D; r.d = o.d; r.p = p; r.a = a;
        r.Fe = force(p, o.pb1, a.Ap, a.Ar, o.eta, o.Fs); r.Fr = force(p, o.pb2, a.Ar, a.Ap, o.eta, o.Fs);
        r.The = p * a.Ap; r.Thr = p * a.Ar; r.Be = o.pb1 * a.Ar; r.Br = o.pb2 * a.Ap;      /* before losses, and lost to the back pressure */
        r.Le = r.The - r.Be - r.Fe; r.Lr = r.Thr - r.Br - r.Fr;                             /* lost to friction */
        var fit = list.filter(function (x) { return x > o.d * (1 + 1e-9); }); r.near = fit.length ? CY.nearest(fit, D) : null;
        /* the highest pressure at each port and the stroke in which it acts */
        r.cap = p >= o.pb2 ? [p, 'extending'] : [o.pb2, 'retracting']; r.rodEnd = p >= o.pb1 ? [p, 'retracting'] : [o.pb1, 'extending']; r.list = list;
        return r;
    }
    /* o: mode Q (speeds from the flow) or t (flow for a stroke time); D, d, s, Q, t, dir, ev (share of the flow that moves the piston),
       leak (where the rest goes: piston, past the piston to the other end, or tank, before it reaches the cylinder) */
    function speeds(o) {
        if (!(o.D > o.d)) { return { err: 'The rod is as thick as the bore. Enter a rod smaller than the bore.' }; }
        var a = CY.areas(o.D, o.d), Q = o.Q, r = { a: a };
        if (o.mode === 't') { r.vreq = o.s / o.t; Q = r.vreq * (o.dir === 'e' ? a.Ap : a.Ar) / o.ev; }
        r.Q = Q; r.ve = Q * o.ev / a.Ap; r.vr = Q * o.ev / a.Ar; r.te = o.s / r.ve; r.tr = o.s / r.vr;
        r.Ve = a.Ap * o.s; r.Vr = a.Ar * o.s; r.Vd = a.Ad * o.s;                            /* oil taken in, and the swing of the tank */
        r.Ql = Q * (1 - o.ev); var past = o.leak === 'tank' ? 0 : r.Ql; r.Qin = Q - (o.leak === 'tank' ? r.Ql : 0); r.Qby = Q - r.Qin;      /* Ql does not move the piston. Qin enters the cylinder port, Qby returns to the tank before it */
        r.Qre = r.ve * a.Ar + past; r.Qrr = r.vr * a.Ap + past;                             /* out of the return port, extending and retracting */
        r.Qte = r.ve * a.Ar + r.Ql; r.Qtr = r.vr * a.Ap + r.Ql;                             /* back to the tank in all */
        r.Vsup = (r.Ve + r.Vr) / o.ev;                                                      /* oil the pump supplies for a cycle */
        r.tc = r.te + r.tr;
        return r;
    }
    /* o: D, d, s, p, Q, eta, dpl (pressure lost from the rod end round to the cap end), F (load) */
    function regen(o) {
        if (!(o.D > o.d)) { return { err: 'The rod is as thick as the bore. Enter a rod smaller than the bore.' }; }
        var a = CY.areas(o.D, o.d), r = { a: a };
        r.v = o.Q / a.Ad; r.Qg = r.v * a.Ar; r.Qp = r.v * a.Ap; r.t = o.s / r.v;             /* regenerative: the pump fills the space of the rod */
        r.F = o.eta * (o.p * a.Ap - (o.p + o.dpl) * a.Ar);
        r.vc = o.Q / a.Ap; r.tcv = o.s / r.vc; r.Fc = o.eta * o.p * a.Ap; r.Qrc = r.vc * a.Ar;   /* conventional */
        r.vr = o.Q / a.Ar; r.tr = o.s / r.vr; r.Fr = o.eta * o.p * a.Ar;                     /* retracting */
        r.kv = r.v / r.vc; r.kF = r.F / r.Fc;
        r.pload = (o.F / o.eta + o.dpl * a.Ar) / a.Ad; r.pc = o.F / o.eta / a.Ap;           /* pressure to move the load */
        r.dEq = o.D / Math.SQRT2;                                                           /* rod for the same speed out and back */
        r.ok = r.F > 0 && r.F >= o.F * (1 - 1e-9); r.okc = r.Fc >= o.F * (1 - 1e-9);
        /* share of the pump flow at which it still moves the load, with the line loss falling with the square of the flow */
        var left = o.p * a.Ad - o.F / o.eta; r.kq = left <= 0 ? 0 : o.dpl > 0 ? Math.sqrt(left / (o.dpl * a.Ar)) : Infinity; r.Qlim = r.kq * o.Q;
        return r;
    }

    /* ── Drawings ── the regenerative circuit. o: W, D, d, t (labels: Q, Qg, Qp, v, F) */
    function circuit(o) {
        var W = Math.max(300, o.W || 460), P = new U.Pen(), t = o.t, nar = W < 400, ra = nar ? 44 : 60, z = window.CYL.size(o.D, o.s, 0.4, W - 18 - ra, nar ? 44 : 50, nar ? 84 : 116, 0.08);
        var hb = z.hb, x0 = 18 + (W - 18 - ra - z.all) / 2, xh = x0 + z.len, re = xh + z.out, yc = Math.max(54, hb / 2 + 14, 40 + hb / 2 * Math.min(0.97, o.d / o.D) + 6), b = window.CYL.body(P, { x0: x0, xh: xh, yc: yc, hb: hb, q: o.d / o.D, k: o.tube ? o.tube.k : 1.2, x: 0.4, re: re, fc: 'p', fr: 'p', down: true });
        P.arrow(re + 8, yc, re + ra - 6, yc); var xt = Math.min(W - 4, re + ra); P.text(xt, yc - b.r - 26, t.F, 'fl-ltxt', 'end'); P.text(xt, yc - b.r - 10, t.v, 'fl-ltxt', 'end');
        /* the lines: rod end down, along and into the cap end line, where the pump joins */
        var yb = yc + b.Rb, xa = b.pc, xb = b.ph, yj = yb + 48, yp = yj + 62, H = yp + 24;
        P.pline([[xb, yb], [xb, yj], [xa, yj]], 'hy-linep'); P.pline([[xa, yb], [xa, yp - 17]], 'hy-linep'); P.circle(xa, yj, 3.4, 'hy-node');
        P.head((xa + xb) / 2 + 8, yj, PI, 'hy-flowph', 9); P.head(xa, yb + 16, -PI / 2, 'hy-flowph', 9); P.head(xb, yb + 30, PI / 2, 'hy-flowph', 9); P.head(xa, yj + 18, -PI / 2, 'hy-flowph', 9);
        P.text(xa + 12, yj + 18, t.Qg, 'wd-dtxt'); P.text(xa + 12, yb + 28, t.Qp, 'wd-dtxt');
        /* the pump, by its symbol */
        P.circle(xa, yp, 17, 'hy-sym'); P.poly([[xa, yp - 17], [xa - 7, yp - 6], [xa + 7, yp - 6]], 'hy-flowph'); P.text(xa + 26, yp + 4.5, t.Q, 'wd-dtxt');
        return U.svg(W, H, P, 'The rod end joined to the cap end, with the pump feeding both');
    }
    window.HYDCYL = { force: force, forces: forces, speeds: speeds, regen: regen, circuit: circuit };
})();
