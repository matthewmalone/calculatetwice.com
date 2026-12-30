/* fluid-power-cylinder.js – hydraulic and pneumatic cylinders: standard bores and rods, piston areas, and the drawing of a
   cylinder cut along its axis. Lengths in m, areas in m². Shared code: fluid-power-ui.js. */
(function () {
    'use strict';
    var PI = Math.PI, U = window.HUI;
    /* ── Data ── bores and rods of ISO 3320 (mm), inch cylinders (in), and pneumatic cylinders of ISO 6432 and ISO 15552, bore and rod (mm) */
    var MM = 0.001, IN = 0.0254;
    var BORES = { iso: [8, 10, 12, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250, 320, 400, 500].map(function (x) { return x * MM; }),
        inch: [1.5, 2, 2.5, 3.25, 4, 5, 6, 7, 8, 10, 12, 14].map(function (x) { return x * IN; }) };
    var RODS = { iso: [4, 5, 6, 8, 10, 12, 14, 16, 18, 20, 22, 25, 28, 32, 36, 40, 45, 50, 56, 63, 70, 80, 90, 100, 110, 125, 140, 160, 180, 200, 220, 250, 280, 320, 360].map(function (x) { return x * MM; }),
        inch: [0.625, 1, 1.375, 1.75, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5].map(function (x) { return x * IN; }) };
    var PNEU = [[8, 4], [10, 4], [12, 6], [16, 6], [20, 8], [25, 10], [32, 12], [40, 16], [50, 20], [63, 20], [80, 25], [100, 25], [125, 32], [160, 40], [200, 40], [250, 50], [320, 63]].map(function (q) { return [q[0] * MM, q[1] * MM]; });
    /* ── Calculation ── */
    function circle(d) { return PI * d * d / 4; }
    /* ── Types of cylinder ── the areas of each stroke as shares of the piston area and the rod area. on: the side under pressure, off: the side that
       returns oil. two: pistons on the rod. A plunger has no piston and its load returns it. tandem: two pistons on one rod, each in its own bore */
    var TYPES = { single: { e: { on: [1, 0], off: [1, -1] }, r: { on: [1, -1], off: [1, 0] } }, through: { e: { on: [1, -1], off: [1, -1] }, r: { on: [1, -1], off: [1, -1] } },
        plunger: { e: { on: [0, 1], off: [0, 0] }, r: null }, tandem: { e: { on: [2, -1], off: [2, -2] }, r: { on: [2, -2], off: [2, -1] } } };
    /* the areas (m²) of the stroke k (e extending, r retracting) of a type. null when the oil cannot drive that stroke */
    function sides(type, k, D, d) { var q = (TYPES[type] || TYPES.single)[k], Ap = circle(D), Ad = circle(d); return q ? { on: q.on[0] * Ap + q.on[1] * Ad, off: q.off[0] * Ap + q.off[1] * Ad } : null; }
    function areas(D, d) { var Ap = circle(D), Ad = circle(d); return { Ap: Ap, Ad: Ad, Ar: Ap - Ad, phi: Ap / (Ap - Ad) }; }
    /* the first size of a list that is at least x, and above min */
    function next(list, x, min) { for (var i = 0; i < list.length; i++) { if (list[i] >= x * (1 - 1e-9) && (!min || list[i] > min)) { return list[i]; } } return null; }
    function nearest(list, x) { return list.reduce(function (a, b) { return Math.abs(b - x) < Math.abs(a - x) ? b : a; }); }

    /* ── Tube ── bore, then the usual outside diameters: honed steel tube (mm and in), and round tube of pneumatic cylinders (mm), stainless steel up to 25 mm, aluminium above */
    var TUBES = { '25': [35, 40], '30': [40, 45], '32': [42, 45], '35': [45, 50], '40': [50, 55, 60], '45': [55, 60], '50': [60, 65, 70], '55': [65, 70, 75], '60': [70, 75, 80], '63': [73, 75, 78, 80], '65': [75, 80, 85], '70': [80, 85, 90], '75': [85, 90, 95],
        '80': [90, 92, 95, 100, 105], '85': [95, 100, 105], '90': [100, 105, 110], '95': [105, 115, 120], '100': [110, 115, 120, 125], '105': [115, 125], '110': [125, 130, 140], '115': [130, 135, 140], '120': [130, 140, 145], '125': [140, 145, 150, 155],
        '130': [145, 155, 160], '140': [160, 170], '150': [170, 180], '160': [180, 190, 200], '170': [200, 210], '180': [210, 220], '200': [220, 230, 245, 250], '220': [260, 270], '250': [280, 300] };
    var TUBES_IN = { '1.5': [1.875, 2], '1.75': [2.25], '2': [2.375, 2.5], '2.25': [2.75], '2.5': [2.875, 3], '2.75': [3.25], '3': [3.5, 3.75], '3.25': [3.75, 4], '3.5': [4, 4.25], '3.75': [4.25], '4': [4.5, 4.75, 5], '4.25': [4.75, 5], '4.5': [5, 5.25, 5.5], '4.75': [5.25],
        '5': [5.5, 5.75, 6], '5.5': [6.25, 6.5], '6': [6.75, 7], '6.5': [7.5], '7': [8], '8': [9], '9': [10], '10': [12] };
    var TUBES_AIR = [[8, 9.3], [10, 11.3], [12, 13.3], [16, 17.3], [20, 21.3], [25, 26.5], [32, 37], [40, 45], [50, 55], [63, 68], [80, 86], [100, 106], [125, 132], [160, 167], [200, 210], [250, 262], [320, 336]];
    var STEEL = 450e6 / 3, STEEL2 = 420e6 / 3, WIDE = 0.16, ALU = 110e6 / 3, INOX = 190e6 / 3;       /* permissible stress (Pa): a third of the yield strength of E355+SR, which is lower over 160 mm outside diameter, EN AW-6063 T5 and 1.4301 */
    /* the von Mises stress at the bore of a closed tube, Lamé. k: outside diameter over the bore */
    function tubeStress(p, k) { return Math.sqrt(3) * p * k * k / (k * k - 1); }
    /* the outside diameter for a bore D (m) and a pressure p (Pa): the smallest usual size that keeps the stress permissible, or the calculated size rounded up. null when the tube cannot carry the pressure */
    function tube(D, p, air, wide) {
        var mm = D * 1000, inch = D / IN, isIn = Math.abs(inch * 8 - Math.round(inch * 8)) < 0.005, S = !air ? (wide ? STEEL2 : STEEL) : mm > 25.5 ? ALU : INOX, unit = isIn ? IN : MM, b = isIn ? Math.round(inch * 8) / 8 : mm, L = [], Do, i;
        if (!(p < S / Math.sqrt(3) * (1 - 1e-9))) { return null; }                       /* the bore of an infinitely thick closed tube still sees √3 p */
        var need = D / Math.sqrt(1 - Math.sqrt(3) * p / S);
        if (!air) { L = (isIn ? TUBES_IN : TUBES)[String(+b.toFixed(3))] || []; }
        else if (isIn) { L = [b + (b <= 6 ? 0.25 : b <= 8 ? 0.375 : 0.5)]; }
        else { TUBES_AIR.forEach(function (q) { if (Math.abs(q[0] - mm) < 0.02) { L = [q[1]]; } }); }
        for (i = 0; i < L.length; i++) { if (L[i] * unit >= need * (1 - 1e-9)) { Do = L[i] * unit; break; } }
        if (!Do) {      /* a bore or a pressure without a usual size */
            var w = !air ? (mm < 25 ? 4 : 5) : 0, st = isIn ? 0.25 : air ? 1 : 5;
            if (air) { for (i = 0; i < TUBES_AIR.length - 1 && TUBES_AIR[i][0] < mm; i++) { } w = Math.max(0.6, (TUBES_AIR[i][1] - TUBES_AIR[i][0]) / 2); if (mm < 25) { st = 0.1; } }
            Do = Math.ceil(Math.max(need, D + 2 * w * MM) / unit / st - 1e-6) * st * unit;
        }
        if (!air && !wide && Do > WIDE * (1 + 1e-9)) { return tube(D, p, air, true); }
        return { Do: Do, t: (Do - D) / 2, k: Do / D, S: S, sig: tubeStress(p, Do / D), p: p, far: p >= 0.6 * S / Math.sqrt(3) };       /* far: a wall thicker than any typical tube */
    }
    function named(S) { return S === STEEL || S === STEEL2 ? 'steel E355' : S === ALU ? 'aluminium EN AW-6063 T5' : 'stainless steel 1.4301'; }
    /* whether a tube can be given for the pressure. none: no wall is enough for the material, far: only a calculated size beyond the typical tubes. note: the sentence for the page */
    function tubeCheck(D, p, air) {
        var a = tube(D, p, air), st = function (v) { return U.show('stress', v / 1e6, 4); }, S = !air ? (D > 0.14 ? STEEL2 : STEEL) : D * 1000 > 25.5 ? ALU : INOX;
        if (!a) { return { none: true, far: false, note: ' The tube is not verified. At ' + U.show('pbar', p, 4) + ' the stress at the bore of a closed tube is at least √3 p, ' + st(Math.sqrt(3) * p) + ', however thick the wall, and the allowable stress of ' + named(S) + ' is ' + st(S) + '. Use a stronger tube material and check it separately.' }; }
        if (a.far) { return { none: false, far: true, note: ' At ' + U.show('pbar', p, 4) + ' the tube is thicker than the typical sizes. The outside diameter shown is calculated from the stress alone. Check the tube with its supplier.' }; }
        return { none: false, far: false, note: '' };
    }
    /* a chamber that reaches the pressure pk above the supply pressure p: the sentence for the note, or nothing when pk does not exceed p. who: the chamber, when: ' while extending' or nothing */
    function tubeNote(D, p, pk, air, who, when) {
        if (!(pk > p * (1 + 1e-6))) { return ''; }
        var a = tube(D, p, air), s = a ? tubeStress(pk, a.k) : null, st = function (v) { return U.show('stress', v / 1e6, 4); };
        return ' ' + who + ' reaches ' + U.show('pbar', pk, 4) + (when || '') + ', above the supply pressure. ' + (!a || !(s > a.S) ? '' : 'A tube of ' + U.show('mmd', a.Do, 4) + ', typical for the supply pressure, then carries ' + st(s) + ', above the allowable ' + st(a.S) + '. ') + 'Check the pressure rating of the tube, end caps and seals against it.';
    }
    /* the row of the results table for it */
    function tubeRow(tb) {
        return ['Tube outside diameter, ' + (tb && tb.far ? 'calculated' : 'typical'), tb ? U.show('mmd', tb.Do, 4) : 'None', tb ? 'Wall ' + U.show('mmd', tb.t, 3) + ', ' + (tb.S === STEEL || tb.S === STEEL2 ? 'steel E355' : tb.S === ALU ? 'aluminium' : 'stainless steel') + '. Stress ' + U.show('stress', tb.sig / 1e6, 3) + ' at ' + U.show('pbar', tb.p, 3) : 'No wall thickness keeps the stress within the allowable value of the material'];
    }
    /* ── Drawings ── the size of the drawing (px) for the space `room`. With a stroke, the bore, outside diameter, rod and stroke are to one scale; a long thin
       cylinder keeps a bore of at least lo. Without a stroke, the bore grows and shrinks with its size around ref (m), and the length fills the space */
    function clip(v, a, b) { return Math.max(a, Math.min(b, v)); }
    function parts(hb) { return { cap: clip(hb * 0.18, 7, 20), pw: clip(hb * 0.2, 8, 22) }; }
    function size(D, s, x, room, lo, hi, ref) {
        var hb, p, run, out, fix;
        if (s) {
            var k = Math.min(room / (s * (1 + x) + D * 0.86), hi / D); hb = clip(D * k, lo, hi); p = parts(hb); fix = 2 * p.cap + p.pw + 0.3 * hb;
            run = Math.min(Math.max(hb > D * k * 1.0001 ? Infinity : s * k, 48), (room - fix) / (1 + x)); out = run * x + 0.3 * hb;
        } else { hb = clip((lo + hi) * 0.55 * Math.pow(D / ref, 0.35), lo, hi); p = parts(hb); out = room < 280 ? 36 : 64; run = room - out - 2 * p.cap - p.pw; }
        return { hb: hb, len: 2 * p.cap + p.pw + run, out: out, all: 2 * p.cap + p.pw + run + out };
    }
    /* the cylinder lying down, cap end on the left, cut along its axis, with the bore and rod in proportion.
       body(P, g) draws the cylinder alone: tube, end caps, piston, rod and ports. g: x0 (left face of the cap), xh (right face of the head), yc (axis),
       hb (height of the bore), q (d over D), k (outside diameter of the tube over D), x (how far out the rod is, 0 to 1), re (end of the rod), fc and fr (the fluid at the cap and rod ends: 'p' supply,
       'r' return), plain (a plunger, without a piston), tail (the rod goes on through the cap by this length), spring, cushion (its length over the bore, or 0), back (the cushion is at the cap end), down (ports below), small (no ports).
       It returns the places that the sizes and lines join */
    function body(P, g) {
        var yc = g.yc, hb = g.hb, R = hb / 2, r = Math.max(2, Math.min(R * 0.97, R * g.q)), m = parts(hb), wall = Math.max(1.6, hb * (Math.min(1.7, g.k || 1.2) - 1) / 2), cap = m.cap, pw = m.pw, up = g.down ? 1 : -1;
        var xi = g.x0 + cap, xe = g.xh - cap, run = xe - xi - pw, xp = xi + run * g.x, Rb = R + wall + (g.small ? 0 : 12), pc = xi + 11, ph = xe - 11, i;
        var FC = g.fc === 'p' ? 'hy-portp' : 'hy-portr', FR = g.fr === 'p' ? 'hy-portp' : 'hy-portr', cw = g.cushion ? clip(g.cushion * hb, 6, run * 0.4) : 0;
        if (g.plain) { P.rect(xi, yc - R, xe - xi, hb, FC); } else { P.rect(xi, yc - R, xp - xi, hb, FC); P.rect(xp + pw, yc - R, xe - xp - pw, hb, FR); }
        if (cw) { P.rect(g.back ? xi : xe - cw, yc - R, cw, hb, 'hy-cush'); }
        /* the tube with its ports, and the end caps */
        P.rect(xi, yc - R - wall, xe - xi, wall, 'hy-steel'); P.rect(xi, yc + R, xe - xi, wall, 'hy-steel');
        if (!g.small) { [[pc, FC], [ph, FR]].slice(0, g.plain ? 1 : 2).forEach(function (q) { var y0 = up < 0 ? yc - Rb : yc + R + wall; P.rect(q[0] - 8, y0, 16, 12, 'hy-steel'); P.rect(q[0] - 4, up < 0 ? yc - Rb : yc + R - 0.5, 8, wall + 12.5, q[1]); }); }
        P.rect(g.x0, yc - R - wall, cap, hb + 2 * wall, 'hy-steel'); P.rect(xe, yc - R - wall, cap, hb + 2 * wall, 'hy-steel');
        /* the cushion sleeve beside the piston, on the side that closes */
        if (g.sleeve && cw) { var rs = clip(R * g.sleeve, r + (g.back ? -r + 3 : 1.5), R - 3); g.sleeveBox = [g.back ? xp - cw : xp + pw, cw, rs]; }
        /* the return spring, the rod and the piston */
        if (g.spring) { var n = 6, sp = [], xs = xp + pw, dx = (xe - xs) / n; for (i = 0; i <= n; i++) { sp.push([xs + i * dx, yc + (i % 2 ? -1 : 1) * (R - 4)]); } P.pline(sp, 'pn-spring'); }
        if (g.tail) { P.rect(g.x0 - g.tail, yc - r, xp - g.x0 + g.tail, 2 * r, 'hy-rod'); }
        if (g.plain) { P.rect(xp, yc - r, g.re - xp, 2 * r, 'hy-rod'); } else { P.rect(xp + pw, yc - r, g.re - xp - pw, 2 * r, 'hy-rod'); P.rect(xp, yc - R + 0.5, pw, hb - 1, 'hy-piston'); }
        if (g.sleeveBox) { P.rect(g.sleeveBox[0], yc - g.sleeveBox[2], g.sleeveBox[1], 2 * g.sleeveBox[2], 'hy-piston'); }
        P.line(g.x0 - (g.tail || 0) - 8, yc, g.re + 8, yc, 'wd-axis');
        return { xi: xi, xe: xe, xp: xp, pw: pw, R: R, r: r, Rb: Rb, out: R + wall, pc: pc, ph: ph, cw: cw };
    }
    /* an upright size with its text turned along it on the right. A short one has its arrows outside */
    function sizeV(P, x, y1, y2, t) {
        if (y2 - y1 >= 14) { P.dimV(x, y1, y2, t, 1); return; }
        P.line(x, y1 - 13, x, y1 - 4, 'wd-dim'); P.head(x, y1, PI / 2, 'bs-dimhead', 5); P.line(x, y2 + 4, x, y2 + 13, 'wd-dim'); P.head(x, y2, -PI / 2, 'bs-dimhead', 5); P.line(x, y1, x, y2, 'wd-dim');
        var c = (y1 + y2) / 2; P.s += '<text x="' + (x + 14).toFixed(1) + '" y="' + c.toFixed(1) + '" class="wd-dtxt cd-bg" text-anchor="middle" transform="rotate(-90 ' + (x + 14).toFixed(1) + ' ' + c.toFixed(1) + ')">' + window.CORE.esc(t) + '</text>';
    }
    /* the cylinder with its labels. o: W, D, d, s (m, or none), x, press ('cap' or 'rod': the end under pressure), tube (from tube()), t (labels: D, Do, d, s, F, p1, p2, q1, q2, sc, m),
       type (single, through, plunger or tandem), out (which way the force or speed arrow points: 1 out, -1 in), cushion (m, at the end the piston moves to), ref (the bore drawn at middle size, m), spring, mass */
    function draw(o) {
        var W = Math.max(300, o.W || 460), t = o.t || {}, P = new U.Pen(), nar = W < 400, two = t.q1 || t.q2, x = Math.max(0, Math.min(1, o.x === undefined ? 0.6 : o.x)), capP = o.press !== 'rod';
        var xl = t.Do ? 66 : t.D ? 46 : 14, tk = o.tube ? Math.min(o.tube.k, 1.7) : 1.2, mw = o.mass ? 34 : 0, right = (t.d && !o.mass ? 26 : 8) + (t.F ? (nar ? 34 : 46) : 0) + 6, room = W - xl - right - mw;
        var through = o.type === 'through', tail0 = through ? (nar ? 34 : 54) : 0, z = size(o.D, o.s, x, room - tail0, nar ? 50 : 56, nar ? 84 : 116, o.ref || 0.08), hb = z.hb, x0 = xl + tail0 + (room - tail0 - z.all) / 2, xh = x0 + z.len, re = xh + z.out, tl = tail0 ? tail0 - 14 : 0;
        /* the force stands clear of the size of the rod and below the labels of the ports */
        var r = Math.max(2, hb / 2 * Math.min(0.97, o.d / o.D)), yF = Math.max(o.mass ? 38 : 8 + (t.d || '').length * 3.4, r + 10), Rt = hb / 2 * tk + 12, up = Math.max(0, (t.F ? yF + 16 : 0) - Rt - 11), top = (two ? 44 : 32) + up, yc = top + Rt;
        /* a tandem is drawn as two cylinders end to end, the rod of the first ending at the piston of the second */
        var first = null, xm = x0 + (xh - x0) / 2, G = { yc: yc, hb: hb, q: o.d / o.D, k: tk, x: x, fc: capP ? 'p' : 'r', fr: capP ? 'r' : 'p' };
        if (o.type === 'tandem') { var rear = Object.assign({}, G, { x0: xm, xh: xh, re: re }), b2 = body(P, rear); first = body(P, Object.assign({}, G, { x0: x0, xh: xm, re: b2.xp })); first = { pc: first.pc, xi: first.xi, b2: b2 }; }
        var b = first ? Object.assign({}, first.b2, { pc: first.pc }) : body(P, { x0: x0, xh: xh, yc: yc, hb: hb, q: o.d / o.D, k: tk, x: x, re: re, plain: o.type === 'plunger', tail: tl, sleeve: o.sleeve ? o.sleeve / o.D : 0, spring: o.spring, cushion: o.cushion ? o.cushion / o.D : 0, back: o.cushion && !capP, fc: capP ? 'p' : 'r', fr: capP ? 'r' : 'p' }), y0 = yc - b.Rb, y9 = yc + b.out, H = y9 + 10;
        /* the flow in and out. The first label goes to the left of its arrow when the ports are close together */
        var wide = Math.max((t.q1 || '').length, (t.p1 || '').length) * 6.6 + 20 > b.ph - b.pc;
        [[b.pc, t.q1, t.p1, capP], [b.ph, t.q2, t.p2, !capP]].forEach(function (q, i) {
            var lf = i === 0 && wide, tx = q[0] + (lf ? -10 : 10), an = lf ? 'end' : 'start', ya = y0 - up;
            if (i === 1 && o.type === 'plunger') { return; }
            if (q[3]) { P.arrow(q[0], ya - 28, q[0], y0 - 4, 'hy-flowp', 'hy-flowph', 7); } else if (!o.spring || i === 0) { P.arrow(q[0], y0 - 4, q[0], ya - 28, 'hy-flowr', 'hy-flowrh', 7); }
            P.text(tx, ya - (q[1] ? 26 : 13), q[1], 'wd-dtxt', an); P.text(tx, ya - (q[1] ? 11 : 13), q[2], 'wd-dtxt', an);
        });
        if (o.mass) { var mh = Math.max(2 * b.r + 16, 48); P.rect(re, yc - mh / 2, mw, mh, 'hy-mass', 2); P.text(re + mw / 2, yc + mh / 2 + 16, t.m, 'wd-dtxt', 'middle'); re += mw; H = Math.max(H, yc + mh / 2 + 22); }
        /* the force or speed at the rod end */
        var a0 = re + (t.d && !o.mass ? 32 : 8), a1 = a0 + (nar ? 32 : 44);
        if (t.F) { if (o.out === -1) { P.arrow(a1, yc, a0, yc); } else { P.arrow(a0, yc, a1, yc); } P.text(Math.min(W - 4, Math.max(a1 + 4, a0 + 34 + t.F.length * 3)), yc - yF, t.F, 'fl-ltxt', 'end'); }
        /* sizes: the bore on the left, the rod at its end, the cushion and the stroke below, the longer one further out */
        if (t.D) { P.ext(x0 - 3, yc - b.R, x0 - tl - 26, yc - b.R); P.ext(x0 - 3, yc + b.R, x0 - tl - 26, yc + b.R); P.dimV(x0 - tl - 22, yc - b.R, yc + b.R, t.D); }
        if (t.Do) {
            /* the lines leave a gap where the figure of the bore reaches across them */
            var gap = t.D && t.D.length * 3.3 + 3 > b.out; [-1, 1].forEach(function (s) { var y = yc + s * b.out; if (gap) { P.ext(x0 - 3, y, x0 - tl - 25, y); P.ext(x0 - tl - 41, y, x0 - tl - 48, y); } else { P.ext(x0 - 3, y, x0 - tl - 48, y); } });
            P.dimV(x0 - tl - 44, yc - b.out, yc + b.out, t.Do); H = Math.max(H, yc + t.Do.length * 3.4 + 6); }
        if (t.d && !o.mass) { var xd = re + 13; P.ext(re + 2, yc - b.r, xd + 4, yc - b.r); P.ext(re + 2, yc + b.r, xd + 4, yc + b.r); sizeV(P, xd, yc - b.r, yc + b.r, t.d); H = Math.max(H, yc + t.d.length * 3.4 + 6); }
        if (t.sc) { var c0 = capP ? b.xe - b.cw : b.xi, c1 = c0 + b.cw, yk = y9 + 14; P.ext(c0, y9 + 3, c0, yk + 4); P.ext(c1, y9 + 3, c1, yk + 4); P.dimH(c0, c1, yk, ''); P.text(capP ? c0 - 6 : c1 + 6, yk + 4, t.sc, 'wd-dtxt', capP ? 'end' : 'start'); H = Math.max(H, yk + 10); }
        if (t.s) { var ys = y9 + 14 + (t.sc ? 24 : 0), s1 = b.xe - b.pw; P.ext(b.xi, y9 + 3, b.xi, ys + 4); P.ext(s1, y9 + 3, s1, ys + 4); P.dimH(b.xi, s1, ys, t.s, true); H = Math.max(H, ys + 22); }
        return U.svg(W, H, P, o.label || 'The cylinder cut along its axis');
    }
    window.CYL = { BORES: BORES, RODS: RODS, PNEU: PNEU, TYPES: TYPES, sides: sides, tubeStress: tubeStress, TUBES: TUBES, TUBES_IN: TUBES_IN, circle: circle, areas: areas, next: next, nearest: nearest, tube: tube, tubeCheck: tubeCheck, tubeRow: tubeRow, tubeNote: tubeNote, size: size, body: body, draw: draw };
})();
