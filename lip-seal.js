/* lip-seal.js – rotary shaft lip seals to DIN 3760 and ISO 6194-1: sizes, lip speed, pressure, friction power, lip temperature, the fits
   of shaft and housing, and the drawings. mm, bar, m/s, W, °C. Shared code: section-draw.js, fits-engine.js for the ISO 286 limits. */
(function () {
    'use strict';
    var PI = Math.PI, D = window.SECDRAW;
    /* ── Data ── sizes of DIN 3760 as shaft diameter: housing bores / seal width, then those that only ISO 6194-1:2007 lists */
    var SIZES = [];
    ('6:16,22/7 7:22/7 8:22,24/7 9:22/7 10:22,25,26/7 12:22,25,30/7 14:24,30/7 15:26,30,35/7 16:30,35/7 18:30,35/7 20:30,35,40/7 22:35,40,47/7 25:35,40,47,52/7 28:40,47,52/7 30:40,42,47,52/7 32:45,47,52/7 32:45,47,52/8 35:47,50,52,55/7 35:47,50,52,55/8 '
        + '38:55,62/7 38:55,62/8 40:52,55,62/7 40:52,55,62/8 42:55,62/8 45:60,62,65/8 48:62/8 50:65,68,72/8 55:70,72,80/8 60:75,80,85/8 65:85,90/10 70:90,95/10 75:95,100/10 80:100,110/10 85:110,120/12 90:110,120/12 95:120,125/12 100:120,125,130/12 '
        + '105:130/12 110:130,140/12 115:140/12 120:150/12 125:150/12 130:160/12 135:170/12 140:170/15 145:175/15 150:180/15 160:190/15 170:200/15 180:210/15 190:220/15 200:230/15 210:240/15 220:250/15 230:260/15 240:270/15 250:280/15 '
        + '260:300/20 280:320/20 300:340/20 320:360/20 340:380/20 360:400/20 380:420/20 400:440/20 420:460/20 440:480/20 460:500/20 480:520/20 500:540/20').split(' ').forEach(function (q) {
        var a = q.split(':'), b = a[1].split('/'); b[0].split(',').forEach(function (o) { SIZES.push({ d: +a[0], D: +o, b: +b[1], id: a[0] + 'x' + o + 'x' + b[1] }); });
    });
    [[12, 24, 7], [38, 58, 8], [240, 270, 20], [450, 500, 25], [480, 530, 25]].forEach(function (q) { SIZES.push({ d: q[0], D: q[1], b: q[2], id: q.join('x'), iso: true }); });
    SIZES.sort(function (a, b) { return a.d - b.d || a.b - b.b || a.D - b.D; });
    /* highest lip speed in m/s by shaft diameter in mm, read from Figure 3 of DIN 3760:1996-09, without pressure */
    var VNBR = [[0, 0], [10, 0.95], [15, 1.6], [20, 2.55], [25, 3.4], [30, 4.35], [35, 5.15], [40, 5.9], [45, 6.5], [50, 7.1], [60, 8.15], [70, 9.05], [80, 9.7], [90, 10.25], [100, 10.8], [110, 11.15], [120, 11.45], [130, 11.7], [140, 11.95], [150, 12]];
    var VFKM = [[0, 0], [5, 3.3], [10, 6.8], [15, 10.7], [20, 13.7], [25, 16.4], [30, 18.6], [35, 20.6], [40, 22.1], [45, 23.6], [50, 24.9], [55, 26.1], [60, 27.2], [70, 29.2], [80, 30.7], [90, 31.9], [100, 32.9], [110, 33.9], [120, 34.6], [130, 35.3], [140, 35.9], [150, 36.4], [165, 37], [180, 37.5], [200, 38]];
    /* coaxiality tolerance of bore and shaft in mm by shaft diameter, Figure 7, and run-out tolerance of the shaft in mm by speed in rpm, Figure 8 */
    var COAX = [[6, 0.1], [12, 0.15], [20, 0.2], [30, 0.26], [40, 0.31], [50, 0.36], [60, 0.4], [80, 0.47], [100, 0.53], [120, 0.58], [140, 0.62], [160, 0.645], [180, 0.67], [200, 0.685], [220, 0.7], [240, 0.71], [260, 0.715]];
    var RUN = [[0, 0.36], [500, 0.315], [1000, 0.275], [1500, 0.24], [2000, 0.21], [2500, 0.18], [3000, 0.16], [3500, 0.145], [4000, 0.13], [4500, 0.115], [5000, 0.108], [5500, 0.103], [6000, 0.1]];
    /* a value from a chart, on straight lines between its points and level beyond them */
    function at(T, x) { if (x <= T[0][0]) { return T[0][1]; } for (var i = 1; i < T.length; i++) { if (x <= T[i][0]) { return T[i - 1][1] + (T[i][1] - T[i - 1][1]) * (x - T[i - 1][0]) / (T[i][0] - T[i - 1][0]); } } return T[T.length - 1][1]; }
    /* lip materials: name, highest lip speed with oil (m/s) or its chart, lowest and highest oil temperature, seal torque per mm of shaft in N·mm (ISO/TR 14179-1, null for none), column in FLUIDS or 0 */
    var LIPS = { nbr: ['Nitrile, NBR', VNBR, -40, 100, 2.429, 1], hnbr: ['Hydrogenated nitrile, HNBR', VNBR, -40, 125, 2.429, 0], fkm: ['Fluorocarbon, FKM', VFKM, -30, 150, 3.737, 2], ptfe: ['PTFE lip', 25, -70, 200, null, 0] };
    /* DIN 3760 Table 5: fluid, highest continuous temperature for NBR and FKM. 0: it does not resist the fluid. -1: not every fluid of the group, test first */
    var FLUIDS = { engine: ['Engine oil', 100, 150], gear: ['Gear oil', 80, 150], hypoid: ['Hypoid gear oil', 80, 140], atf: ['Automatic transmission fluid', 100, 150], hyd: ['Hydraulic oil', 90, 130], fuel: ['Fuel oil EL and L', 90, -1], grease: ['Grease', 90, -1], hfb: ['Water-in-oil emulsion', 70, -1], hfc: ['Polymer in water, fire resistant', 70, -1], hfd: ['Water-free fluid, fire resistant', 0, 150], water: ['Water', 90, -1], lye: ['Lye', 90, -1], brake: ['Brake fluid', 0, -1] };
    /* DIN 3760 Table 4: highest pressure (bar) up to a shaft speed (rpm) and a lip speed (m/s). None beyond */
    var PRESS = [[0.5, 1000, 2.8], [0.35, 2000, 3.15], [0.2, 3000, 5.6], [0, Infinity, Infinity]];
    /* DIN 3760 Table 7: seal land on the shaft by seal width, e1 and e2 without a dust lip, e3 and e4 with one */
    var LAND = { 7: [3.5, 6.1, 1.5, 7.6], 8: [3.5, 6.8, 1.5, 8.3], 10: [4.5, 8.5, 2, 10.5], 12: [5, 10, 2, 12], 15: [6, 12, 3, 15], 20: [9, 16.5, 3, 19.5] };
    /* DIN 3760 Table 2: out-of-round of the seal outside by its diameter */
    var ROUND = [[50, 0.25], [80, 0.35], [120, 0.5], [180, 0.65], [300, 0.8], [1e9, 1]];
    /* by seal outside diameter: press-fit allowance of the outside in mm, [highest, lowest], metal case (ISO 6194-1) and rubber cover (ISO 6194-1 and DIN 3760) */
    var FITS = [[50, [0.2, 0.08], [0.3, 0.15]], [80, [0.23, 0.09], [0.35, 0.2]], [120, [0.25, 0.1], [0.35, 0.2]], [180, [0.28, 0.12], [0.45, 0.25]], [300, [0.35, 0.15], [0.45, 0.25]], [1e9, [0.45, 0.2], [0.55, 0.3]]];
    /* by shaft diameter: what the lead-in chamfer takes off the shaft diameter (ISO 6194-1 and DIN 3760) */
    var LEAD = [[10, 1.5], [20, 2], [30, 2.5], [40, 3], [50, 3.5], [70, 4], [95, 4.5], [130, 5.5], [240, 7], [1e9, 11]];
    /* largest diameter of the step behind the seal, as the bore diameter less this, so that the outside of the seal bears on it: typical values */
    var STEP = [[50, 4], [150, 6], [300, 8], [500, 10], [1000, 12], [1e9, 14]];
    function band(T, v) { return T.filter(function (q) { return v <= q[0] + 1e-9; })[0]; }

    function speed(d, n) { return PI * d * n / 60000; }
    function pressAt(n, v) { var r = PRESS.filter(function (q) { return n <= q[1] + 1e-9 && v <= q[2] + 1e-9; })[0]; return r[0]; }
    /* friction power in W by three methods. nu in mm²/s at 40 °C, T the oil temperature */
    function p1(k, d, n) { return k === null ? null : k * d * n / 9549; }
    function p2(d, n) { return 7.69e-6 * d * d * n; }
    function p3(d, n, nu, T) { var a = Math.log10(Math.max(1, Math.log10(nu + 0.8))); return Math.max(0, 145 - 1.6 * T + 350 * a) * d * d * n * 1e-7; }
    /* the rise of the lip over the oil in °C: in °F it is about the square root of the lip speed in ft/min */
    function rise(v) { return 7.8 * Math.sqrt(v); }

    /* o: d, D, b, metal (case), dust (lip), k (torque factor), vm (highest lip speed or its chart), T0, T1 (range of the material), limit (of the fluid in Table 5, null for none), n, p (bar), T (oil), nu, grease, hrc, ra, run, coax */
    function calc(o) {
        if (o.D <= o.d + 4) { return { err: 'The housing bore must be larger than the shaft, with room for the seal.' }; }
        var F = window.SHAFTFITS, r = { d: o.d, D: o.D, b: o.b }, z, f;
        r.v = speed(o.d, o.n); r.v0 = Array.isArray(o.vm) ? at(o.vm, o.d) : o.vm; r.vm = r.v0 * (o.grease ? 0.5 : 1); r.nm = r.vm * 60000 / (PI * o.d); r.pm = pressAt(o.n, r.v);
        r.P = [p1(o.k, o.d, o.n), p2(o.d, o.n), p3(o.d, o.n, o.nu, o.T)]; var q = r.P.filter(function (x) { return x !== null; });
        r.Plo = Math.min.apply(null, q); r.Phi = Math.max.apply(null, q); r.Tq = o.n > 0 ? r.Phi * 9.549 / o.n : 0;
        r.dT = rise(r.v); r.TL = o.T + r.dT;
        z = F.isoShaft(o.d, 'h', 11) || [0, 0]; r.zs = [z[0] / 1000, z[1] / 1000]; z = F.isoHole(o.D, 'H', 8) || [0, 0]; r.zh = [z[0] / 1000, z[1] / 1000];
        f = band(FITS, o.D)[o.metal ? 1 : 2]; r.f = f; r.i = [f[1] - r.zh[0], f[0] - r.zh[1]];                          /* interference in the bore, least and greatest */
        r.d3 = o.d - band(LEAD, o.d)[1]; r.Ds = o.D - band(STEP, o.D)[1]; if (r.Ds <= o.d) { r.Ds = (o.d + o.D) / 2; } r.w = o.b <= 10 ? { t: o.b + 0.9, c: [0.7, 1], r: 0.5 } : { t: o.b + 1.2, c: [1.2, 1.5], r: 0.7 }; r.w.s = 0.85 * o.b; r.w.din = o.b + 0.3;
        var l = LAND[o.b]; r.land = !l ? null : o.dust ? [l[2], l[3]] : [l[0], l[1]]; r.r1 = o.dust ? 1 : 0.6; r.round = o.metal ? null : band(ROUND, o.D)[1];
        r.hrc = r.v > 4 ? 55 : 45; r.run = at(RUN, o.n); r.coax = at(COAX, o.d); r.runX = o.n > RUN[RUN.length - 1][0]; r.coaxX = o.d < COAX[0][0] || o.d > COAX[COAX.length - 1][0];      /* outside the two charts */
        r.T1 = o.limit > 0 ? o.limit : o.T1;
        var near = (r.v > 0.9 * r.vm ? 1 : 0) + (o.T > r.T1 - 5 ? 1 : 0) + (o.p > 0 && o.p > 0.9 * r.pm ? 1 : 0);
        r.ck = { v: r.v <= r.vm * (1 + 1e-9) ? 1 : -1, p: o.p <= r.pm + 1e-9 ? 1 : -1, T: o.T <= r.T1 + 1e-9 && o.T >= o.T0 ? 1 : -1, f: o.limit === 0 ? -1 : o.limit === -1 ? 0 : 1, h: o.hrc >= r.hrc ? 1 : 0, ra: o.ra >= 0.2 - 1e-9 && o.ra <= 0.8 + 1e-9 ? 1 : 0, run: o.run > r.run + 1e-9 ? -1 : r.runX ? 0 : 1, coax: o.coax > r.coax + 1e-9 ? -1 : r.coaxX ? 0 : 1, near: near > 1 ? 0 : 1, old: o.b === 7 && o.d >= 32 && o.d <= 40 ? 0 : 1 };
        r.level = Math.min.apply(null, Object.keys(r.ck).map(function (k) { return r.ck[k]; }));
        return r;
    }

    /* ── Drawings ── */
    /* one seal in section between the shaft at y0 and the bore at y0 + H, away from the axis on the side u (−1 up, 1 down). The oil is on the left */
    function seal(P, x, y0, w, H, u, V, tips) {
        function T(a) { return a.map(function (q) { return [x + q[0] * w, u * (y0 + q[1] * H)]; }); }
        var lip = [[0.93, 0.42], [0.72, 0.36], [0.52, 0], [0.44, 0], [0.3, 0.2], [0.24, 0.2], [0.24, 0.46], [0.3, 0.46], [0.3, 0.36], [0.44, 0.36], [0.44, 0.46], [0.56, 0.5], [0.8, 0.56]];
        var rub = V.metal ? lip.concat([[0.8, 0.62], [0.93, 0.62]]) : lip.concat([[0.8, 0.84], [0.04, 0.84], [0.04, 0.97], [0.07, 1], [1, 1], [1, 0.42]]);
        if (V.dust) { rub = rub.concat(V.metal ? [[0.99, 0.62], [0.99, 0.3], [0.99, 0.02], [0.94, 0.02], [0.93, 0.32]] : [[1, 0.3], [0.99, 0.02], [0.94, 0.02], [0.93, 0.32]]); }
        if (V.plain) { rub = lip.concat([[0.8, 0.84], [0, 0.84], [0, 1], [1, 1], [1, 0.42]]); P.poly(T(rub), 'kj-bore'); P.poly(T(rub), 'kj-key', false, 'The seal'); return; }
        P.poly(T(rub), 'kj-bore'); P.poly(T(rub), 'kj-key', false, tips ? 'Rubber body with the sealing lip' + (V.dust ? ' and the dust lip' : '') : null);
        P.poly(T(V.metal ? [[0.04, 1], [1, 1], [1, 0.45], [0.92, 0.45], [0.92, 0.9], [0.04, 0.9]] : [[0.1, 0.95], [0.95, 0.95], [0.95, 0.5], [0.88, 0.5], [0.88, 0.89], [0.1, 0.89]]), 'sd-hub', false, tips ? 'Metal case' : null);
        P.circle(x + 0.37 * w, u * (y0 + 0.43 * H), Math.max(1.4, Math.min(0.075 * w, 0.075 * H)), 'wd-part', tips ? 'Garter spring' : null);
    }
    /* the shaft and housing in section. V: r, metal, dust, W, lab {d, D} */
    function assembly(V) {
        var P = new D.Pen(), r = V.r, k = 150 / r.D, rs = r.d / 2 * k, rb = r.D / 2 * k, w = Math.max(r.b * k, 10), H = rb - rs, bl = 30, xe = w + 20, hs = 22, sh = Math.max(3, Math.min((r.D - r.Ds) / 2 * k, 0.6 * H));
        P.box(-bl - 16, -rs, xe + 14, rs, 'wd-part wd-cutface'); [-1, 1].forEach(function (u) { P.line(-bl - 16, u * rs, xe + 14, u * rs, 'kj-edge'); });
        P.brk(-bl - 16, -rs, -bl - 16, rs); P.brk(xe + 14, -rs, xe + 14, rs);
        [-1, 1].forEach(function (u) {
            P.box(-bl, u * rs, 0, u * (rb - sh), 'hy-press'); P.poly([[0, u * rs], [w * 0.48, u * rs], [w * 0.5, u * (rs + 0.3 * H)], [w * 0.8, u * (rs + 0.5 * H)], [w * 0.8, u * (rb - 0.1 * H)], [0, u * (rb - 0.1 * H)]], 'hy-press');
            P.poly([[-bl, u * (rb - sh)], [-2, u * (rb - sh)], [-2, u * rb], [w, u * rb], [w, u * (rb + hs)], [-bl, u * (rb + hs)]], 'sd-hub'); seal(P, 0, rs, w, H, u, { plain: true });
        });
        P.line(-bl - 26, 0, xe + 24, 0, 'wd-axis');
        var ld = D.width(V.lab.d); P.dimV(xe + 34, -rs, rs, xe + 14, V.lab.d); P.dimV(xe + 34 + (ld + 6 <= 2 * rs ? 40 : 24 + ld), -rb, rb, w, V.lab.D);
        P.dimV(-bl - 38, -(rb - sh), rb - sh, -bl, V.lab.Ds);
        return P.svg('The shaft and housing in section with the seal between them', V.W);
    }
    /* the seal enlarged. V: r, metal, dust, W, lab {b, t, c, d3, p, v} */
    function detail(V) {
        var P = new D.Pen(), r = V.r, h = (r.D - r.d) / 2, k = Math.min(150 / r.b, 130 / h), w = r.b * k, H = h * k, gap = (r.w.t - r.b) * k, xs = -gap, ln = 56, sd = 34, hh = 26, sh = Math.max(5, Math.min((r.D - r.Ds) / 2 * k, 0.6 * H)), c = Math.max(4, r.w.c[1] * k), xe = w + 34, cs = Math.max(6, (r.d - r.d3) / 2 * k);
        P.poly([[xs - ln, 0], [w * 0.48, 0], [w * 0.5, -0.3 * H], [w * 0.75, -0.48 * H], [w * 0.9, -0.5 * H], [w * 0.95, -0.6 * H], [w * 0.95, -H], [xs, -H], [xs, -H + sh], [xs - ln, -H + sh]], 'hy-press');
        P.poly([[xs - ln, 0], [xe, 0], [xe + cs * 2, cs], [xe + cs * 2, sd], [xs - ln, sd]], 'wd-part wd-cutface'); P.poly([[xs - ln, 0], [xe, 0], [xe + cs * 2, cs], [xe + cs * 2, sd]], 'kj-edge', true); P.brk(xs - ln, 0, xs - ln, sd); P.line(xs - ln, sd, xe + cs * 2, sd, 'sd-break');
        var hs = [[xs - ln, -H + sh], [xs, -H + sh], [xs, -H], [w - c, -H], [w, -H - c * 0.32]];
        P.poly(hs.concat([[w, -H - hh], [xs - ln, -H - hh]]), 'sd-hub wd-cutface'); P.poly(hs.concat([[w, -H - hh]]), 'kj-edge', true); P.brk(xs - ln, -H + sh, xs - ln, -H - hh); P.line(xs - ln, -H - hh, w, -H - hh, 'sd-break');
        seal(P, 0, 0, w, H, -1, V, true);
        P.label(xs - ln / 2, -H / 2 + sh / 2 + 4, V.lab.p, 'wd-ltxt', 'middle');
        P.dimH(0, w, [null, null], -H - hh - 18, V.lab.b); P.dimH(xs, w, [null, -H - hh], -H - hh - 44, V.lab.t);
        P.line(xs, -H - hh - 2, xs, -H - hh - 48, 'wd-ext'); P.line(0, -H - hh - 2, 0, -H - hh - 22, 'wd-ext');
        P.label(xe + cs * 2 + 8, cs + 12, window.CORE.mm(V.lab.d3), 'wd-dtxt'); P.line(xe + cs * 2, cs, xe + cs * 2 + 6, cs + 8, 'wd-dim');
        P.label(w * 0.47, sd / 2 + 6, V.lab.v, 'wd-dtxt', 'middle');
        return P.svg('The seal enlarged in its housing bore, with the oil on the left', V.W);
    }
    window.LIPSEAL = { FLUIDS: FLUIDS, at: at, COAX: COAX, RUN: RUN, SIZES: SIZES, LIPS: LIPS, speed: speed, pressAt: pressAt, p1: p1, p2: p2, p3: p3, calc: calc, assembly: assembly, detail: detail };
})();
