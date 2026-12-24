/* machining.js – the pages on machining: work materials with their specific cutting force and usual cutting speeds, milling, turning, drilling
   and tapping times, cutting force, power and torque, and the deflection of a tool. Lengths in mm, speeds in m/min, feeds in mm,
   removal rates in cm³/min, forces in N, times in s. */
(function () {
    'use strict';
    var PI = Math.PI;
    /* ── Work materials: id, name, group of ISO 513, specific cutting force kc1.1 in N/mm² and its exponent mc, then the usual cutting speeds:
       turning, milling and drilling each with coated carbide and with high speed steel, tapping with high speed steel. Then the class of the drill feeds and the typical chip thickness of milling cutters: the lowest from 13 mm and the highest from 25 mm ── */
    var MAT = [
        ['low', 'Low carbon steel, 125 HB', 'P', 1350, 0.21, [150, 300, 30, 50, 120, 275, 25, 40, 70, 120, 25, 35, 8, 13], 's', [0.05, 0.2]],
        ['med', 'Medium carbon steel, 190 HB', 'P', 1500, 0.22, [120, 240, 20, 35, 100, 230, 20, 30, 60, 100, 20, 28, 7, 12], 's', [0.05, 0.15]],
        ['aln', 'Alloy steel, annealed, 200 HB', 'P', 1775, 0.24, [90, 180, 15, 25, 100, 220, 18, 28, 60, 85, 16, 25, 7, 12], 's', [0.05, 0.15]],
        ['alq', 'Alloy steel, hardened and tempered, 300 HB', 'P', 1725, 0.24, [90, 150, 12, 20, 80, 150, 12, 20, 50, 80, 12, 18, 3, 5], 's', [0.04, 0.1]],
        ['tool', 'Tool steel, annealed, 200 HB', 'P', 2450, 0.23, [85, 170, 14, 22, 60, 150, 15, 25, 50, 85, 13, 19, 6, 9], 's', [0.04, 0.1]],
        ['fms', 'Ferritic or martensitic stainless steel, 200 HB', 'P', 1875, 0.21, [120, 220, 14, 22, 110, 170, 14, 22, 60, 110, 10, 18, 4, 8], 'm', [0.04, 0.12]],
        ['aus', 'Austenitic stainless steel, 180 HB', 'M', 2150, 0.2, [100, 160, 12, 22, 80, 150, 10, 20, 40, 70, 10, 15, 4, 8], 'm', [0.04, 0.1]],
        ['dup', 'Duplex stainless steel, 230 HB', 'M', 2150, 0.2, [80, 130, 14, 22, 55, 100, 12, 24, 35, 60, 8, 14, 3, 6], 'm', [0.04, 0.1]],
        ['gci', 'Grey cast iron, 180 HB', 'K', 1150, 0.2, [100, 280, 18, 35, 80, 220, 15, 30, 60, 110, 20, 30, 10, 15], 'k', [0.05, 0.15]],
        ['sgi', 'Nodular cast iron, 250 HB', 'K', 1350, 0.28, [160, 260, 15, 25, 100, 200, 15, 25, 60, 100, 18, 30, 7, 12], 'k', [0.05, 0.15]],
        ['alw', 'Wrought aluminium alloy, 100 HB', 'N', 800, 0.25, [300, 800, 100, 250, 300, 800, 100, 300, 150, 400, 60, 120, 10, 20], 'n', [0.1, 0.3]],
        ['alc', 'Cast aluminium alloy, up to 12 % silicon', 'N', 700, 0.25, [200, 500, 80, 150, 200, 500, 80, 150, 120, 300, 40, 80, 10, 15], 'n', [0.1, 0.3]],
        ['brs', 'Free cutting brass, 110 HB', 'N', 700, 0.27, [200, 400, 60, 120, 200, 400, 60, 120, 100, 200, 50, 90, 10, 20], 'n', [0.1, 0.3]],
        ['cu', 'Copper and lead free bronze, 100 HB', 'N', 1350, 0.25, [100, 250, 30, 60, 100, 200, 30, 60, 60, 120, 25, 45, 6, 11], 'n', [0.05, 0.25]],
        ['ti', 'Titanium alloy, Ti-6Al-4V', 'S', 2110, 0.22, [35, 60, 6, 12, 30, 50, 8, 15, 30, 50, 6, 10, 3, 8], 'm', [0.04, 0.1]],
        ['ni', 'Nickel alloy, age hardened, 350 HB', 'S', 3300, 0.24, [20, 40, 3, 6, 20, 35, 4, 8, 12, 30, 3, 7, 1, 3], 'm', [0.04, 0.08]],
        ['hrd', 'Hardened steel, 55 HRC', 'H', 4600, 0.1, [40, 70, 0, 0, 40, 80, 0, 0, 20, 40, 0, 0, 0, 0], 's', [0.02, 0.05]]
    ];
    function mat(id) { return MAT.filter(function (m) { return m[0] === id; })[0] || null; }
    /* the usual cutting speeds of an operation: op 'turn' | 'mill' | 'drill' | 'tap', tool 'c' | 'h', as [lowest, highest] or null */
    function speeds(id, op, tool) {
        var m = mat(id), k = { turn: 0, mill: 4, drill: 8, tap: 12 }[op] + (tool === 'h' && op !== 'tap' ? 2 : 0), a = m && [m[5][k], m[5][k + 1]];
        return a && a[1] > 0 ? a : null;
    }
    /* a starting value a third of the way up the range, on a round figure */
    function start(a) { if (!a) { return null; } var x = a[0] + (a[1] - a[0]) / 3, s = x >= 100 ? 10 : x >= 30 ? 5 : 1; return Math.max(a[0], Math.round(x / s) * s); }
    /* feed of a twist drill in mm/rev by its diameter and the class of the material: largest diameter, then lowest and highest feed for steel, stainless and high temperature alloys, cast iron, light and copper alloys */
    var DF = [[2, 0.02, 0.05, 0.02, 0.04, 0.03, 0.06, 0.03, 0.06], [4, 0.05, 0.1, 0.04, 0.08, 0.06, 0.12, 0.06, 0.12], [6, 0.08, 0.15, 0.06, 0.12, 0.1, 0.18, 0.1, 0.2], [10, 0.12, 0.2, 0.1, 0.16, 0.15, 0.25, 0.15, 0.3], [16, 0.18, 0.28, 0.14, 0.22, 0.2, 0.32, 0.22, 0.4], [25, 0.25, 0.35, 0.2, 0.28, 0.28, 0.4, 0.3, 0.5], [40, 0.3, 0.45, 0.25, 0.35, 0.35, 0.5, 0.4, 0.6], [1e9, 0.4, 0.6, 0.3, 0.45, 0.45, 0.65, 0.5, 0.8]];
    function drillFeed(id, d) { var m = mat(id), r = DF.filter(function (q) { return d <= q[0] + 1e-9; })[0], k = { s: 1, m: 3, k: 5, n: 7 }[m ? m[6] : 's']; return [r[k], r[k + 1]]; }

    /* typical chip thickness of a milling cutter of the diameter d. It falls with the size of a smaller cutter */
    function chip(id, d) { var m = mat(id), q = d / 12.7; return m ? [m[7][0] * Math.min(1, q), m[7][1] * (q <= 1 ? 0.68 * Math.pow(q, 0.95) : Math.min(1, 0.68 + 0.32 * (q - 1)))] : null; }

    /* ── Common to all ── */
    function rpm(vc, d) { return 1000 * vc / (PI * d); }
    function vel(n, d) { return PI * d * n / 1000; }
    /* specific cutting force at a chip thickness h, for a rake angle g in degrees and a wear factor */
    function kc(k1, mc, h, g, w) { return k1 * Math.pow(h, -mc) * (1 - (g || 0) / 100) * (w || 1); }

    /* ── Milling ── o: D, z, ae, ap, fz, kr (cutting edge angle in degrees), pos 'side' | 'mid' ── */
    function mill(o) {
        var q = o.ae / o.D, s = Math.sin(o.kr * PI / 180), r = {};
        r.phi = o.pos === 'mid' ? 2 * Math.asin(Math.min(1, q)) : Math.acos(1 - 2 * Math.min(1, q));         /* angle of engagement */
        /* the greatest chip thickness for each unit of feed: the full feed once the cut passes the middle of the cutter */
        r.kx = s * (o.pos === 'side' && q < 0.5 ? 2 * Math.sqrt(q * (1 - q)) : 1);
        r.km = s * 2 * q / r.phi; r.hex = o.fz * r.kx; r.hm = o.fz * r.km;
        r.zc = o.z * r.phi / (2 * PI);                                                                      /* teeth in the cut on average */
        r.b = o.ap / s; return r;
    }
    /* the torque in N·mm of all teeth in the cut while the cutter turns by one tooth: the highest value, for straight teeth. o as in millForce */
    function millPeak(o) {
        var m = mill(o), s = Math.sin(o.kr * PI / 180), t0 = o.pos === 'mid' ? (PI - m.phi) / 2 : 0, top = 0, i, j, N = 180, st = 2 * PI / o.z; for (i = 0; i <= N; i++) { var sum = 0; for (j = 0; j < o.z; j++) { var a = i / N * st + j * st - t0; if (a >= -1e-12 && a <= m.phi + 1e-12) { var h = o.fz * s * Math.sin(a + t0); if (h > 1e-9) { sum += kc(o.k1, o.mc, h, o.g, o.w) * m.b * h; } } } top = Math.max(top, sum); }
        var f = kc(o.k1, o.mc, m.hex, o.g, o.w) * m.b * m.hex; return Math.max(top, f) * o.D / 2;          /* at least the greatest force of one tooth */
    }
    /* travel beyond the length of the work: until the tooth path clears it */
    function millRun(o) { var a = Math.sqrt(Math.max(0, o.ae * (o.D - o.ae))); return o.pos === 'mid' ? o.D : o.ae > o.D / 2 ? o.D / 2 : a; }

    /* ── Turning ── o: op 'ext' | 'int' | 'face', d1, d2 (diameter before and after), L (length, or the stock on the face), np, f, vc, mode 'css' | 'rpm', nmax, run (approach and overrun), vr (rapid) ── */
    function turn(o) {
        var r = { pass: [], cut: 0, ret: 0 }, i, k = 1000 * o.vc / PI, face = o.op === 'face';
        r.dc = k / o.nmax; r.ap = face ? o.L / o.np : Math.abs(o.d1 - o.d2) / 2 / o.np;
        if (face) {
            var a = o.d1 + 2 * o.run, b = o.d2, n0 = Math.min(o.nmax, k / o.d1), t;
            if (o.mode === 'css') { var m = Math.max(b, Math.min(a, r.dc)); t = (a * a - m * m) / (4 * k * o.f) + (m - b) / (2 * o.nmax * o.f); } else { t = (a - b) / (2 * n0 * o.f); }
            r.n = [n0, o.mode === 'css' ? Math.min(o.nmax, b > 0 ? k / b : Infinity) : n0]; r.trav = (a - b) / 2;
            for (i = 0; i < o.np; i++) { r.pass.push({ d: o.d1, n: n0, t: t * 60 }); r.cut += t * 60; }
            r.Q = PI * o.d1 * r.ap * o.f * n0 / 1000;
        } else {
            r.trav = o.L + o.run; r.Q = 0;
            for (i = 0; i < o.np; i++) {
                /* the speed holds at the larger diameter of the pass: the surface before an outside cut, after an inside cut */
                var di = o.op === 'ext' ? o.d1 - 2 * r.ap * i : o.d1 + 2 * r.ap * (i + 1), n = o.mode === 'css' ? Math.min(o.nmax, k / di) : Math.min(o.nmax, k / Math.max(o.d1, o.d2)), s = r.trav / (n * o.f) * 60;
                r.pass.push({ d: di, n: n, t: s }); r.cut += s; r.Q = Math.max(r.Q, PI * (di - r.ap) * r.ap * o.f * n / 1000);
            }
            r.n = [r.pass[0].n, r.pass[o.np - 1].n];
        }
        /* the cutting speed that is really reached: its lowest value and where. A facing cut ends at its smallest diameter */
        r.pass.forEach(function (q) { q.v = PI * q.d * q.n / 1000; }); r.low = face ? { d: o.d2, v: PI * o.d2 * r.n[1] / 1000 } : r.pass.reduce(function (a, q) { return q.v < a.v - 1e-9 ? q : a; }); r.capped = r.pass.filter(function (q) { return q.n >= o.nmax * (1 - 1e-9); }).length;
        r.ret = o.np * (r.trav) / o.vr * 60; r.time = r.cut + r.ret; r.lim = r.n[0] >= o.nmax * (1 - 1e-9) || r.n[1] >= o.nmax * (1 - 1e-9);
        r.vf = [r.n[0] * o.f, r.n[1] * o.f]; return r;
    }

    /* ── Drilling ── o: D, H (depth), tip (point angle), kind 'thru' | 'blind' | 'point' (H to the tip), out, near (approach), cyc 'one' | 'chip' | 'full', q (peck), back (distance for a new start), vf, vr, dwell ── */
    function drill(o) {
        var r = { lp: o.D / 2 / Math.tan(o.tip * PI / 360) };
        r.deep = o.kind === 'thru' ? o.H + r.lp + o.out : o.kind === 'blind' ? o.H + r.lp : o.H;              /* where the point stops */
        r.path = o.near + r.deep; r.np = o.cyc === 'one' ? 1 : Math.max(1, Math.ceil(r.deep / o.q - 1e-9));
        r.feed = r.path + (r.np - 1) * o.back; r.rapid = r.path;
        for (var i = 1; i < r.np; i++) { r.rapid += o.cyc === 'full' ? 2 * (o.near + i * o.q) - o.back : o.back; }
        r.tf = r.feed / o.vf * 60; r.tr = r.rapid / o.vr * 60; r.td = r.np * o.dwell; r.t = r.tf + r.tr + r.td; return r;
    }

    /* ── Tapping ── time of one stroke s at the speed v, with the spindle that needs the time ta to reach that speed: [time, share of the speed reached] ── */
    function stroke(s, v, ta) { var vs = v / 60, a = ta > 0 ? vs / ta : Infinity; return ta <= 0 ? [s / vs, 1] : s >= vs * vs / a ? [s / vs + ta, 1] : [2 * Math.sqrt(s / a), Math.sqrt(s * a) / vs]; }

    /* the speed at the depth x of a stroke, as a share of the programmed speed: up from rest, level, and down to rest at the end */
    function strokeAt(x, s, v, ta) { if (ta <= 0) { return 1; } var vs = v / 60, a = vs / ta; return Math.min(1, Math.sqrt(2 * a * Math.max(0, x)) / vs, Math.sqrt(2 * a * Math.max(0, s - x)) / vs); }
    /* the highest speed beyond the depth x0: in the middle of the stroke, or at x0 when the spindle already slows down there */
    function strokePeak(x0, s, v, ta) { return strokeAt(Math.max(x0, s / 2), s, v, ta); }

    /* ── Force, power and torque ── Fc in N, vc in m/min: power in W. Drill: f in mm/rev ── */
    function turnForce(o) { var h = o.f * Math.sin(o.kr * PI / 180), k = kc(o.k1, o.mc, h, o.g, o.w), F = k * o.ap * o.f; var m = o.D ? (o.D - o.ap) / o.D : 1; return { h: h, kc: k, F: F, m: m, P: F * o.vc * m / 60, Q: o.vc * m * o.ap * o.f }; }          /* m: the mean diameter of the chip ÷ the diameter at which vc holds */
    function millForce(o) { var m = mill(o), k = kc(o.k1, o.mc, m.hm, o.g, o.w), n = rpm(o.vc, o.D), vf = n * o.z * o.fz, Q = o.ae * o.ap * vf / 1000, P = Q * k / 60; return { h: m.hm, kc: k, P: P, Q: Q, F: P / (o.vc / 60), Ft: k * m.b * m.hm, Fx: kc(o.k1, o.mc, m.hex, o.g, o.w) * m.b * m.hex, m: m }; }
    function drillForce(o) { var s = Math.sin(o.tip * PI / 360), h = o.f / 2 * s, k = kc(o.k1, o.mc, h, o.g, o.w), M = k * o.f * o.D * o.D / 8000, n = rpm(o.vc, o.D); return { h: h, kc: k, M: M, P: M * 2 * PI * n / 60, Q: PI * o.D * o.D / 4 * o.f * n / 1000, F: k * o.f * o.D / 4, Ff: 0.5 * k * o.D / 2 * o.f * s }; }

    /* ── A tool as a cantilever of one or two sections ── o: F, L, E, a (force to the tip), kh (stiffness of the holder in N/mm, 0 for rigid), sec [{ I, W, len }] from the holder to the tip ── */
    function bend(o) {
        var x = 0, d = 0, th = 0, s = [], c = o.L - o.a;
        o.sec.forEach(function (q) {
            var x1 = x + q.len, e = Math.min(x1, c), m = function (y) { return o.F * Math.max(0, c - y); }, EI = o.E * q.I;
            s.push(m(x) / q.W);
            if (e > x) { var u = c - x, v = c - e, dth = o.F * (u * u - v * v) / 2 / EI, dd = o.F * (u * (e - x) * (e - x) / 2 - Math.pow(e - x, 3) / 6) / EI; d += th * (e - x) + dd; th += dth; }
            d += th * (x1 - Math.max(e, x)); x = x1;
        });
        return { bend: d, hold: o.kh > 0 ? o.F / o.kh : 0, tot: d + (o.kh > 0 ? o.F / o.kh : 0), s: s };
    }
    /* second moment and section modulus: round with a hole, rectangle with its height h in the direction of the force */
    function round(D, d) { var I = PI / 64 * (Math.pow(D, 4) - Math.pow(d || 0, 4)); return { I: I, W: 2 * I / D }; }
    function rect(b, h) { return { I: b * h * h * h / 12, W: b * h * h / 6 }; }

    window.MACHINING = { MAT: MAT, mat: mat, speeds: speeds, start: start, drillFeed: drillFeed, chip: chip, rpm: rpm, vel: vel, kc: kc, mill: mill, millRun: millRun, turn: turn, drill: drill, stroke: stroke, strokeAt: strokeAt, strokePeak: strokePeak, millPeak: millPeak, turnForce: turnForce, millForce: millForce, drillForce: drillForce, bend: bend, round: round, rect: rect };
})();
