/* hyd-pump.js – hydraulic pump and hydraulic motor: displacement, flow, speed, torque, power and losses.
   SI units: m³ a turn, m³/s, turns a second, Pa, N·m, W. Shared code: fluid-power-ui.js. */
(function () {
    'use strict';
    var PI = Math.PI, U = window.HUI;
    /* ── Data ── rated powers of electric motors: IEC (kW) and NEMA (hp) */
    var KW = [0.18, 0.25, 0.37, 0.55, 0.75, 1.1, 1.5, 2.2, 3, 4, 5.5, 7.5, 11, 15, 18.5, 22, 30, 37, 45, 55, 75, 90, 110, 132, 160, 200, 250, 315, 355, 400, 500];
    var HP = [0.25, 0.33, 0.5, 0.75, 1, 1.5, 2, 3, 5, 7.5, 10, 15, 20, 25, 30, 40, 50, 60, 75, 100, 125, 150, 200, 250, 300, 350, 400, 450, 500, 600];
    /* ── Calculation ── */
    /* o: mode V (displacement for a flow) or Q (flow from the displacement); V, Q, n, dp, ev, em */
    function pump(o) {
        var V = o.mode === 'V' ? o.Q / (o.n * o.ev) : o.V, r = { V: V, n: o.n };
        r.Qth = V * o.n; r.Q = r.Qth * o.ev; r.Ql = r.Qth - r.Q;
        r.Tth = V * o.dp / (2 * PI); r.T = r.Tth / o.em; r.P = 2 * PI * o.n * r.T; r.Ph = r.Q * o.dp; r.eta = o.ev * o.em;
        r.Pl = r.P - r.Ph; r.Plv = r.Ql * o.dp; r.Plm = r.Pl - r.Plv;                       /* lost to leakage, and to friction */
        return r;
    }
    /* o: mode V (displacement for a torque and speed) or T (torque and speed from the displacement and flow); V, Q, n, T, dp, ev, em */
    function motor(o) {
        var r = {}, V = o.mode === 'V' ? 2 * PI * o.T / (o.dp * o.em) : o.V;
        r.V = V; r.n = o.mode === 'V' ? o.n : o.Q * o.ev / V; r.Qth = V * r.n; r.Q = o.mode === 'V' ? r.Qth / o.ev : o.Q; r.Ql = r.Q - r.Qth;
        r.Tth = V * o.dp / (2 * PI); r.T = r.Tth * o.em; r.P = 2 * PI * r.n * r.T; r.Ph = r.Q * o.dp; r.eta = o.ev * o.em;
        r.Pl = r.Ph - r.P; r.Plv = r.Ql * o.dp; r.Plm = r.Pl - r.Plv;
        return r;
    }
    function rated(P, imp) { var a = (imp ? HP : KW), k = imp ? 745.69987 : 1000; for (var i = 0; i < a.length; i++) { if (a[i] * k >= P * (1 - 1e-9)) { return a[i] + (imp ? ' hp' : ' kW'); } } return null; }
    /* ── Drawings ── the symbol of a pump or motor with its lines and shaft, and the flow of power through it.
       o: W, kind (pump or motor), t (labels: hi, hq, lo, shaft, shaft2), share (power out over power in), loss, t.pin, t.pout, t.plv, t.plm */
    function draw(o) {
        var W = Math.max(300, o.W || 460), H = 268, P = new U.Pen(), t = o.t, pump = o.kind === 'pump', cx = W * 0.46, cy = 78, R = 34;
        P.line(cx, cy - R, cx, 6, 'hy-linep'); P.line(cx, cy + R, cx, 150, 'hy-liner');
        /* the arrows sit on the lines, clear of the circle */
        P.head(cx, pump ? 15 : 33, pump ? -PI / 2 : PI / 2, 'hy-flowph', 14); P.head(cx, pump ? 123 : 141, pump ? -PI / 2 : PI / 2, 'hy-flowrh', 14);
        P.rect(cx + R - 2, cy - 5, 62, 10, 'hy-rod'); P.circle(cx, cy, R, 'hy-sym');
        P.text(cx, cy + 5, pump ? 'Pump' : 'Motor', 'wd-dtxt', 'middle');
        P.text(cx - 14, 20, t.hi, 'wd-dtxt', 'end'); P.text(cx - 14, 36, t.hq, 'wd-dtxt', 'end'); P.text(cx - 14, 138, t.lo, 'wd-dtxt', 'end');
        P.text(cx + R + 14, cy - 16, t.shaft, 'wd-dtxt'); P.text(cx + R + 14, cy + 24, t.shaft2, 'wd-dtxt');
        /* the power: in on the left, out on the right, the losses falling away */
        var y0 = 178, hh = 44, x1 = 8, x2 = W - 8, w = x2 - x1, out = Math.max(0.02, Math.min(1, o.share)), hv = hh * (1 - out);
        var xs = x1 + w * 0.42, xq = x1 + w * 0.62;
        P.poly([[x1, y0], [x2 - 14, y0], [x2, y0 + hh * out / 2], [x2 - 14, y0 + hh * out], [xq, y0 + hh * out], [xs, y0 + hh], [x1, y0 + hh]], 'hy-power');
        if (hv > 0.4) { P.poly([[xs, y0 + hh], [xq, y0 + hh * out], [xq + 10, y0 + hh * out + 8], [xq + 10, y0 + hh + 6], [xq - 4, y0 + hh + 6]], 'hy-lossf'); }
        P.text(x1 + 8, y0 + 18, t.pin, 'wd-gtxt'); P.text(x1 + 8, y0 + 34, t.pinv, 'wd-gtxt'); P.text(x2 - 22, y0 - 8, t.pout, 'wd-gtxt', 'end');
        P.text(x2 - 4, y0 + hh + 24, t.loss, 'pl-ttxt', 'end'); P.text(x2 - 4, y0 + hh + 40, t.loss2, 'wd-dtxt', 'end');
        return U.svg(W, H, P, pump ? 'The pump with its lines and shaft, and its power' : 'The motor with its lines and shaft, and its power');
    }
    window.HYDPUMP = { pump: pump, motor: motor, rated: rated, draw: draw };
})();
