/* hyd-complete.js – a complete hydraulic cylinder in one model: force, buckling, barrel, head, threads, eyes or trunnions, end cap, cushion and natural frequency, with
   every part sized by the calculation of its own page. SI units: m, Pa, N, kg, s. Shared code: hyd-rod.js, hyd-barrel.js, hyd-head.js, hyd-thread.js, hyd-eye.js, hyd-trunnion.js,
   hyd-cushion.js, hyd-freq.js, hyd-line.js, fluid-power-cylinder.js, cyl-data.js. */
(function () {
    'use strict';
    var PI = Math.PI, U = window.HUI, CY = window.CYL, CD = window.CYLDATA, RB = window.HYDROD, HB = window.HYDBAR, HH = window.HYDHEAD, HT = window.HYDTHREAD, HE = window.HYDEYE, TR = window.HYDTRUN, HC = window.HYDCUSH, HF = window.HYDFREQ, HL = window.HYDLINE, FA = window.FASTENING, MM = 0.001, STEEL = 7850;
    var PIN = 2, TPIN = 2, RODS_TIE = 2;                                          /* the materials of the pins, the trunnions and the tie rods in their lists: 42CrMo4, C45E and 42CrMo4 */
    function up(v, step) { return +(Math.ceil(v / step - 1e-6) * step).toFixed(7); }
    function area(D, d) { return PI / 4 * (D * D - (d || 0) * (d || 0)); }
    function worst(q) { return q.slice().sort(function (x, y) { return y.u - x.u; })[0]; }
    /* the stress range (Pa) of the root of a fillet or partial penetration weld, category 36 of EN 1993-1-9, for N cycles */
    function weldRange(N) { return 36e6 * Math.pow(2e6 / Math.min(N, 5e6), 1 / 3); }
    /* the first size of a list that passes, or the one that comes closest. make(i) gives the result of size i, count is the length of the list, ids the checks that count (null for all) */
    function pick(count, make, ids) {
        var best = null, bi = null, bu = Infinity, i, r, q, u; for (i = 0; i < count; i++) { r = make(i); if (!r || r.err) { continue; } q = ids ? r.q.filter(function (x) { return ids.indexOf(x.id) >= 0; }) : r.q; if (q.every(function (x) { return x.ok; })) { r.i = i; r.none = false; return r; } u = worst(q).u; if (u < bu) { bu = u; best = r; bi = i; } }
        if (best) { best.i = bi; best.none = true; } return best;
    }
    /* ── The model ── S: p (working pressure), pr (highest pressure on the rod side, or null), Fe and Fr (push and pull required), eta (share), s, D, d, t, v, m, ang (degrees), N, mount, L0 and x0 (or null), mr, mb, mp (materials of rod, barrel and the other parts),
       way (how the head is held), stop, cush (n, e, r or b), Lc (length of the cushions, or null), pc (pressure that drives the load into them, or null), nu, S, Sb. quick: leaves out the parts that do not pass or fail */
    function model(S, quick) {
        var D = S.D, d = S.d, t = S.t, Do = D + 2 * t, r = { Do: Do, q: [], S: S }, Ae = area(D), Ar = area(D, d), pr = Math.max(S.p, S.pr || 0), m = RB.MOUNTS.filter(function (x) { return x[0] === S.mount; })[0], tie = S.way === 'tie';
        if (!(d < D)) { return { err: 'The rod is as thick as the bore. Enter a rod smaller than the bore.' }; }
        var rod = CD.at(CD.RODS, S.mr, d), tube = CD.at(CD.BARRELS, S.mb, Do), plate = function (h) { return CD.at(CD.PLATES, S.mp, h); }; if (!rod || !tube) { return { err: 'The ' + (rod ? 'barrel' : 'rod') + ' is larger than the sizes listed for its material. Select another material.', badge: 'No strength listed' }; }
        if (!plate(Math.max(D * 0.5, d))) { return { err: 'The end parts are larger than the sizes listed for their material. Select another material.', badge: 'No strength listed' }; }
        function add(id, u, ok, o) { r.q.push(Object.assign({ id: id, u: u, ok: ok !== undefined ? ok : u <= 1 + 1e-9 }, o || {})); }
        r.m = m; r.rod = rod; r.tube = tube; r.Ae = Ae; r.Ar = Ar; r.pr = pr; r.F = S.p * Ae; r.P = pr * Ar;                 /* the full thrust and the full pull, that load the parts */
        r.Fe = S.eta * S.p * Ae; r.Fr = S.eta * S.p * Ar; add('push', S.Fe / r.Fe, r.Fe >= S.Fe * (1 - 1e-9)); if (S.Fr > 0) { add('pull', S.Fr / r.Fr, r.Fr >= S.Fr * (1 - 1e-9)); }
        r.sr = Math.max(r.F, r.P) / area(d); add('rod', r.sr * S.S / rod.Re);
        /* the barrel with its least wall */
        r.barrel = HB.calc({ D: D, t: t, tol: 0.1, p: pr, pt: 1.5 * S.p, closed: !tie, mat: function (x) { return CD.at(CD.BARRELS, S.mb, x); }, S: S.S, Sb: S.Sb, g0: 0, gmax: null, list: [], step: 0.0005 }); if (r.barrel.err) { return r.barrel; }
        add('barrel', Math.max(S.S / r.barrel.sf, r.barrel.TEST / r.barrel.sft, S.Sb / r.barrel.fb), r.barrel.all);
        /* the threads of the rod */
        r.Bp = up(0.5 * D, MM); r.Lg = up(0.8 * D, MM); var pm = plate(r.Bp), em = plate(d);
        function th(kind, i, pre) {
            var q = HT.STD[i], b = q[0] * MM, pis = kind === 'piston'; if (b >= d) { return null; }
            var o = { kind: kind, F: r.P, Fp: r.F, d: b, P: q[1] * MM, L: q[2] * MM, dr: d, ds: b, dh: pis ? b : 1.05 * b, DA: pis ? D : d, dw: pis ? Math.min(1.5 * b, 0.95 * D) : d, lk: pis ? r.Bp : 0.3 * b, dg: null, Rb: rod.Re, Ri: em.Re, Rs: Math.min(rod.Re, em.Re), Rn: em.Re, Rr: rod.Re, Eb: rod.E, Ei: em.E, Ep: pis ? pm.E : em.E, pre: pre || 0, mu: 0.12, al: 1.6, S: S.S, N: S.N, g: 1.35 }; q = HT.calc(o); q.o = o; return q;
        }
        r.end = pick(HT.STD.length, function (i) { return th('eye', i); }); r.piston = null;
        /* the preload of the nut: 60 % of the yield strength, or less when the shoulder of the rod cannot carry it */
        [0.6, 0.5, 0.4, 0.3, 0.2].forEach(function (pre) { if (r.piston && !r.piston.none) { return; } var q = pick(HT.STD.length, function (i) { return th('piston', i, pre); }); if (q && (!r.piston || !q.none || q.worst.u < r.piston.worst.u)) { r.piston = q; } });
        add('end', r.end ? r.end.worst.u : Infinity, !!r.end && !r.end.none); add('piston', r.piston ? r.piston.worst.u : Infinity, !!r.piston && !r.piston.none);
        /* the eyes: at the rod end when it turns, and at the cap of a rear clevis */
        r.eye = null; if (m[6] === 'pin' || S.mount === 'pp') {
            r.eye = pick(HE.STD.length, function (i) { var o = HE.std(i), a = CD.at(CD.RODS, PIN, o.d), b = plate(o.b), c = plate(o.a), q; if (!a || !b || !c) { return null; } Object.assign(o, { dh: o.d, c: 0.0005, F: Math.max(r.F, r.P), pull: true, S: S.S, pz: 1e8, Rp: a.Re, Re: b.Re, Rc: c.Re }); q = HE.calc(o); q.o = o; return q; }); add('eye', r.eye ? r.eye.u : Infinity, !!r.eye && !r.eye.none);
        }
        r.trun = null; if (m[4] === 'pin' && m[5] !== 0) {
            r.trun = pick(TR.PINS.length, function (i) {
                var b = TR.PINS[i] * MM, a = CD.at(CD.PLATES, TPIN, b), h = up(0.5 * b, MM), c = plate(h), q, w; if (!a || !c) { return null; } var o = { F: Math.max(r.F, r.P), d: b, wb: up(0.8 * b, MM), g: 0.002, D: D, Do: Do, hr: h, br: up(b + 0.008, MM), weld: 'n', a1: 0.008, a2: 0.004, S: S.S, pz: 6e7, Rp: a.Re, Rr: c.Re, Rw: Math.min(490e6 / 0.9, c.Rm / (CD.PLATES[S.mp][3] || 0.9)) / 1.25 / 1.5 };
                w = TR.need(o, 'br', ['ring'], MM, 3 * D); if (w) { o.br = Math.max(o.br, w); } w = TR.need(o, 'a2', ['weld2'], 0.0005, t * 2); if (w) { o.a2 = Math.max(o.a2, w); } q = TR.calc(o); q.o = o; return q;
            }); add('trunnion', r.trun ? r.trun.worst.u : Infinity, !!r.trun && !r.trun.none);
        }
        r.head = head(S, r, plate); add('head', r.head ? r.head.worst.u : Infinity, !!r.head && r.head.ok);
        /* the end cap: a flat plate resting on its edge, and its weld to the barrel under the thrust, static and in fatigue */
        var cp = plate(0.3 * D), beta = CD.PLATES[S.mp][3], w2 = CD.BARRELS[S.mb][4], Rmw = w2 ? w2[1] * 1e6 : tube.Rm, Rew = w2 ? w2[0] * 1e6 : tube.Re; r.tc = up(Math.max(0.15 * D, D / 2 * Math.sqrt(1.2375 * S.p * S.S / cp.Re)), MM); r.cap = null;
        if (!tie) {
            var Rw = beta ? Math.min(Rmw / CD.BARRELS[S.mb][3], cp.Rm / beta) / 1.25 / 1.5 : 0, Rf = weldRange(S.N) / 1.35, l = PI * Do, a1 = beta ? Math.SQRT2 * r.F / l / Rw : Infinity, a2 = r.F / l / Rf; r.cap = { a: beta ? Math.max(0.003, up(Math.max(a1, a2), 0.0005)) : null, a1: a1, a2: a2, Rw: Rw, Rf: Rf, sx: r.F / area(Do, D), Rew: Rew }; r.cap.sw = beta ? Math.SQRT2 * r.F / l / r.cap.a : null; r.cap.sf = beta ? r.F / l / r.cap.a : null;
            add('weld', Math.max(beta ? r.cap.a / t : Infinity, r.cap.sx * S.S / Rew));
        }
        /* the length of the closed cylinder beyond its strokes, from the parts, and the buckling at full extension */
        var eR = r.eye ? r.eye.o.e : 0, xr = 0.02 + 0.1 * d, Lt = S.s + r.Bp + r.Lg; r.Lt = Lt; r.eR = eR; r.xr = xr; r.x0 = S.x0 !== null ? S.x0 : up(xr + (r.end ? r.end.o.L : 0) * (m[6] === 'pin' ? 0.3 : 1) + (m[6] === 'pin' ? 1.2 * eR : 0), 0.005);
        var back = m[4] === 'wall' ? (m[5] ? 0 : r.tc + r.Bp + r.Lg) : m[5] === 0 ? 1.1 * eR + r.tc + r.Bp + r.Lg : m[5] === 1 ? r.Lg : (r.Bp + r.Lg) / 2; r.L0 = S.L0 !== null ? S.L0 : up(back + r.x0, 0.005);
        r.buck = RB.calc({ d: d, di: 0, D: D, Do: Do, Eb: tube.E, Rb: tube.Re, closed: !tie, p: S.p, s: S.s, L0: r.L0, x0: r.x0, L: null, span: false, mount: S.mount, E: rod.E, Re: rod.Re, steps: null, F: r.F, nu: S.nu, by: 'low', lg: D, sag: { cos: Math.cos(S.ang * PI / 180), bow: 0.001, play: 0.0002 / D, e: 0 }, lists: [[], []], quick: true }); if (r.buck.err) { return r.buck; }
        add('buckling', S.nu / r.buck.sf, r.buck.sf >= S.nu * (1 - 1e-9));
        r.cush = []; ['e', 'r'].forEach(function (e) {
            if (S.cush !== 'b' && S.cush !== e) { return; } var ds = e === 'e' ? d + 0.3 * (D - d) : 0.5 * D, o = { end: e, D: D, d: d, ds: ds, L: S.Lc, m: S.m, v: e === 'e' ? S.v : S.v * Ae / Ar, p: S.pc === null ? S.p / 2 : S.pc, ang: S.ang * PI / 180 * (e === 'e' ? 1 : -1), Ff: 0, pa: 350e5, kp: 1.5, amax: null, rho: 870, Cd: 0.62 }, q; if (S.Lc === null) { o.L = 0.02; q = HC.calc(o); if (!q.err) { o.L = q.Lmin === null ? 0.02 : up(Math.max(0.02, q.Lmin), 0.005); } } q = HC.calc(o); if (q.err) { return; } q.o = o; q.e = e; r.cush.push(q); add('cushion' + e, Math.max(q.pp / o.pa, o.L / (0.5 * S.s)), q.ok && o.L <= 0.5 * S.s);
        });
        r.ok = r.q.every(function (x) { return x.ok; }); r.at = {}; r.q.forEach(function (x) { r.at[x.id] = x; }); r.worst = worst(r.q); if (quick) { return r; }
        r.Q = S.v * Ae; r.vr = r.Q / Ar; r.line = HL.calc({ kind: 'tube', Q: r.Q, vmax: HL.speed('pressure', S.p), nu: 30e-6, rho: 870, L: 5, z: 3, k: 3e-5, p: S.p, S: 2, Rt: 235e6, d: null, t: null }); if (r.line.err) { r.line = null; }
        r.freq = HF.calc({ D: D, d: d, type: 'single', s: S.s, Do: Do, Eb: tube.E, K: 1.6e9, air: 0.005, p: S.p / 2, m: S.m, E: rod.E, L0: S.s + r.Lg + r.x0, km: null, la: 0.5, da: 0.012, lb: 0.5, db: 0.012, rho: 870, z: 0.1, F: 5000 });
        r.grow = HB.growth(pr, D, Do - 0.2 * t, tube.E, !tie); r.closed = r.L0 + (m[2] > 0 ? (m[2] - 1) * S.s : 0); r.open = r.L0 + m[2] * S.s;
        r.kg = STEEL * (area(Do, D) * Lt + area(d) * (S.s + r.Lg + r.x0) + area(D, r.piston ? r.piston.o.d : 0) * r.Bp + area(Do) * r.tc + area(D, d) * r.Lg + (r.eye ? 2 * area(2 * r.eye.o.e, r.eye.o.d) * r.eye.o.b : 0)); r.oil = Ae * S.s;
        return r;
    }
    /* the head: every size of its joint worked out for the thrust */
    function head(S, r, plate) {
        var D = S.D, hd = plate(0.4 * D), o = { way: S.way, p: S.p, pr: r.pr, D: D, d: S.d, Ds: D, stop: S.stop === 'y', Do: r.Do, S: S.S, mu: 0.12, al: 1.6, N: S.N, g: 1.35, Rb: r.tube.Re, Eb: r.tube.E, Rg: hd.Re, Rgm: hd.Rm, Eh: hd.E }, q, v, w = CD.BARRELS[S.mb][4], beta = CD.PLATES[S.mp][3];
        if (S.way === 'screw') { o.P = D <= 0.063 ? 0.0015 : D <= 0.16 ? 0.002 : 0.003; o.dt = up(D + 2.5 * o.P, MM); o.L = up(0.2 * D, MM); v = HH.need(o, 'L', ['se', 'si', 'wall'], MM, o.L, D) || HH.need(o, 'L', ['se', 'si'], MM, o.L, D); if (v) { o.L = v; } q = HH.calc(o); }
        else if (S.way === 'groove') {
            var best = null, h; o.Rr = CD.at(CD.PLATES, 3, 0.02).Re; for (h = 0.001; h < S.t * 0.75; h += 0.0005) { var z = Object.assign({}, o, { Dg: up(D + 2 * h, 1e-5), s: up(1.5 * h, 0.0005), nn: up(1.5 * h, MM) }); v = HH.need(z, 's', ['ring'], 0.0005, z.s, D); if (v) { z.s = v; } v = HH.need(z, 'nn', ['end'], MM, z.nn, D); if (v) { z.nn = v; } q = HH.calc(z); if (q.err) { continue; } if (!best || q.worst.u < best.worst.u) { best = q; best.o = z; } if (q.ok) { break; } }
            if (best) { best.ok = best.q.every(function (x) { return x.ok; }); } return best;
        } else {
            var bolt = S.way === 'bolt', L = bolt ? HH.BOLTS : HH.TIES, ids = ['ten', 'gap', 'tight', 'serv', 'fat', 'se', 'si', 'head'], ns = bolt ? [6, 8, 10, 12, 16, 20, 24] : [4, 6, 8, 12], k, got = null, last = null;
            for (k = 0; k < ns.length && !got; k++) {
                q = pick(L.length, function (i) {
                    var b = L[i], g, x = Object.assign({}, o, { n: ns[k], pre: 0.6 });
                    if (bolt) { g = FA.grade('10.9', b[0]); x.db = b[0] * MM; x.Pb = b[1] * MM; x.dh = b[2] * MM; x.Rf = g.Re * 1e6; x.into = 'f'; x.th = up(0.3 * D, MM); x.tf = up(Math.max(1.5 * x.db, 0.2 * D), MM); x.aw = up(0.7 * S.t, 0.0005); x.Dc = up(r.Do + 2 * x.aw + 2 * x.db, MM); x.Df = up(x.Dc + 2.2 * x.db, MM); x.L = 1.5 * x.db; x.Rl = hd.Re; if (w) { x.Rb = w[0] * 1e6; } if (!beta) { return null; } x.Rw = Math.min((w ? w[1] * 1e6 : r.tube.Rm) / CD.BARRELS[S.mb][3], hd.Rm / beta) / 1.25 / 1.5; if (PI * x.Dc / x.n < 2 * x.db) { return null; } }
                    else { g = CD.at(CD.RODS, RODS_TIE, b[0] * MM); if (!g) { return null; } x.dr = b[0] * MM; x.Pr = b[1] * MM; x.Rf = g.Re; x.Er = g.E; x.Lt = S.s + r.Bp + r.Lg; x.Lr = x.Lt + 0.8 * D; }
                    var y = HH.calc(x); y.o = x; return y;
                }, ids); if (q) { last = q; if (!q.none) { got = q; } }
            }
            q = got || last; if (!q) { return null; } o = q.o; if (bolt) { [['th', ['plate']], ['tf', ['flange']], ['aw', ['weld']]].forEach(function (y) { v = HH.need(o, y[0], y[1], y[0] === 'aw' ? 0.0005 : MM, o[y[0]], 2 * D); if (v) { o[y[0]] = v; } }); } v = q.i; q = HH.calc(o); q.i = v;
        }
        if (!q || q.err) { return null; } q.o = o; return q;
    }
    /* the walls to try for a bore: the usual tubes, then half millimetres */
    function walls(D, inch) { var i = D / 0.0254, isIn = Math.abs(i * 8 - Math.round(i * 8)) < 0.005, L = (isIn ? CY.TUBES_IN[String(+(Math.round(i * 8) / 8).toFixed(3))] : CY.TUBES[String(+(D * 1000).toFixed(3))]) || [], a = L.map(function (x) { return +((x * (isIn ? 0.0254 : MM) - D) / 2).toFixed(7); }), top = a.length ? a[a.length - 1] : 0, st = inch ? 0.0254 / 16 : 0.0005, t; for (t = Math.max(up(0.03 * D, st), top + st); t < 0.4 * D; t += st * (D > 0.1 ? 2 : 1)) { a.push(+t.toFixed(7)); } return a; }
    /* the smallest bore, rod and wall that pass every check, or { none, why } with the check that stopped the search most often. keep: a bore or a rod that stays */
    function size(S, keep) {
        var inch = S.u === 'imp', B = keep && keep.D ? [keep.D] : (inch ? CY.BORES.inch : CY.BORES.iso).filter(function (x) { return x >= 0.02; }), R = inch ? CY.RODS.inch : CY.RODS.iso, i, j, k, tried = 0, miss = {}, bad = function () { var a = Object.keys(miss).sort(function (x, y) { return miss[y] - miss[x]; }); return { none: true, why: a[0] || 'push' }; };
        for (i = 0; i < B.length; i++) {
            var D = B[i]; if (S.eta * S.p * area(D) < S.Fe * (1 - 1e-9)) { continue; } if (tried++ > 3) { return bad(); }
            for (j = 0; j < R.length; j++) {
                var d = R[j]; if (d < 0.3 * D || d > 0.82 * D || keep && keep.d && d < keep.d || S.eta * S.p * area(D, d) < (S.Fr || 0) * (1 - 1e-9)) { continue; }
                var W = walls(D, inch), q, hit = null; for (k = 0; k < W.length; k++) {
                    q = model(Object.assign({}, S, { D: D, d: d, t: W[k] }), true); if (q.err) { miss[q.badge || 'other'] = (miss[q.badge || 'other'] || 0) + 1; if (q.badge) { break; } continue; } if (q.ok) { hit = W[k]; break; }
                    /* a thicker wall helps the barrel, the head and the weld, and the buckling a little. The rest needs another rod or bore */
                    var stop = q.q.filter(function (x) { return !x.ok && ['barrel', 'head', 'weld', 'trunnion'].indexOf(x.id) < 0 && !(x.id === 'buckling' && x.u < 1.15); }); if (stop.length) { stop.forEach(function (x) { miss[x.id] = (miss[x.id] || 0) + 1; }); break; }
                }
                if (hit !== null) { return { D: D, d: d, t: hit }; }
            }
        }
        return bad();
    }
    /* ── Drawing ── the whole cylinder cut along its axis. o: W, r (the model), t (labels: D, Do, d, Lt, piston, end, head, eye, trun) */
    function draw(o) {
        var r = o.r, S = r.S, W = Math.max(320, o.W || 900), P = new U.Pen(), t = o.t, nar = W < 620, m = r.m, bolt = S.way === 'bolt', tie = S.way === 'tie', eye = r.eye && r.eye.o, pp = S.mount === 'pp', Ho = Math.max(r.Do * (tie ? 1.35 : 1), bolt ? r.head.o.Df : 0, m[4] === 'wall' ? r.Do * 1.6 : 0, r.trun ? r.Do + 2 * (r.trun.o.hr + r.trun.o.g + r.trun.o.wb) : 0);
        var fix = r.tc + r.Bp + r.Lg + r.xr + (pp ? 2.1 * eye.e : 0) + (r.end ? r.end.o.L : 0.3 * S.d) + (m[6] === 'pin' && eye ? 2 * eye.e : 0) + (bolt ? r.head.o.th : 0), ext = 0.35, lm = nar ? (tie ? 58 : 44) : 62, k = Math.min((nar ? 100 : 170) / Ho, (W - lm - 22 - Math.min(S.s * 170 / Ho, nar ? 76 : 190)) / fix), room = W - lm - 22 - fix * k, sd = Math.min(S.s * k, room / (1 + ext)), brk = sd < S.s * k * 0.97; lm += Math.max(0, (room - sd * (1 + ext)) / 2);
        var yc = (nar ? 74 : 66) + Ho * k / 2, R = S.D / 2 * k, Ro = Math.max(r.Do / 2 * k, R + 3), d = S.d / 2 * k, x = lm, xc, xi, xp, xg, xe, bp = r.Bp * k, lg = r.Lg * k, tc = r.tc * k, i, nut = Math.max(6, (r.piston ? r.piston.o.L : 0.5 * S.d) * k * 0.8), dp = r.piston ? r.piston.o.d / 2 * k : d * 0.6;
        function both(f) { f(-1); f(1); } function box(z, xa, xb, ra, rb, c, q) { P.rect(xa, z < 0 ? yc - rb : yc + ra, xb - xa, rb - ra, c, q); }
        function eyeAt(cx, side) { var e = eye.e * k, h = Math.min(e * 0.72, Math.max(d * 0.95, e * 0.55)), xn = cx + side * e * 1.12, w = Math.sqrt(Math.max(1, e * e - h * h)); P.path('M' + xn.toFixed(1) + ' ' + (yc - h).toFixed(1) + 'L' + (cx + side * w).toFixed(1) + ' ' + (yc - h).toFixed(1) + 'A' + e.toFixed(1) + ' ' + e.toFixed(1) + ' 0 1 ' + (side > 0 ? 0 : 1) + ' ' + (cx + side * w).toFixed(1) + ' ' + (yc + h).toFixed(1) + 'L' + xn.toFixed(1) + ' ' + (yc + h).toFixed(1) + 'Z', 'hy-port'); P.circle(cx, yc, eye.d / 2 * k, 'hy-pin'); P.line(cx, yc - e - 6, cx, yc + e + 6, 'wd-axis'); }
        if (pp) { x += 1.0 * eye.e * k; eyeAt(x, 1); x += 1.1 * eye.e * k; }
        xc = x; xi = xc + tc; xp = xi + Math.max(nut + 4, sd * ext); xe = xi + sd + bp + lg; xg = xe - lg; if (xp + bp > xg - 6) { xp = xg - bp - 6; }
        /* the oil, the barrel, the end cap with its weld */
        P.rect(xi, yc - R, xp - xi, 2 * R, 'hy-press'); both(function (z) { P.rect(xp + bp, z < 0 ? yc - R : yc + d, xg - xp - bp, R - d, 'hy-ret'); });
        var Rh = tie ? r.Do * 0.675 * k : Ro; P.rect(xc, yc - Rh, tc, 2 * Rh, 'hy-port'); if (m[4] === 'wall' && m[5] === 0) { both(function (z) { box(z, xc, xc + tc * 0.8, Rh, r.Do * 0.8 * k, 'hy-port'); }); }
        var hs = r.head && r.head.o, xt = S.way === 'screw' && hs ? Math.max(14, Math.min(hs.L * k, lg * 0.7)) : 0;
        both(function (z) {
            if (S.way === 'screw') {
                var a = [], n = Math.max(4, Math.round(xt / Math.max(4, hs.P * k))), rt = Math.max(hs.dt / 2 * k, R + 1.5), hh = Math.max(1.6, 0.54 * hs.P * k), j; for (j = 0; j < n; j++) { a.push([xe - xt + j * xt / n, yc + z * (rt - hh)], [xe - xt + (j + 0.5) * xt / n, yc + z * rt]); } a.push([xe, yc + z * (rt - hh)]);
                P.poly([[xi, yc + z * R], [xe - xt, yc + z * R]].concat(a).concat([[xe, yc + z * Ro], [xi, yc + z * Ro]]), 'hy-steel'); P.poly([[xg, yc + z * (d + 0.8)], [xg, yc + z * R], [xe - xt, yc + z * R]].concat(a).concat([[xe, yc + z * (d + 0.8)]]), 'hy-port');
            } else if (S.way === 'groove' && hs) {
                var Rg = Math.min(Math.max(hs.Dg / 2 * k, R + 2), Ro - 1), s = Math.max(4, hs.s * k), nn = Math.max(4, hs.nn * k), xa = xe - nn - s, ri = Math.max(d + 4, 2 * R - Rg);
                P.poly([[xi, yc + z * R], [xa, yc + z * R], [xa, yc + z * Rg], [xa + s, yc + z * Rg], [xa + s, yc + z * R], [xe, yc + z * R], [xe, yc + z * Ro], [xi, yc + z * Ro]], 'hy-steel'); P.poly([[xg, yc + z * (d + 0.8)], [xg, yc + z * R], [xa, yc + z * R], [xa, yc + z * ri], [xe, yc + z * ri], [xe, yc + z * (d + 0.8)]], 'hy-port'); box(z, xa + 0.4, xa + s - 0.4, ri, Rg, 'hy-rod', 1);
            } else if (bolt && hs) {
                var th = hs.th * k, b = hs.db / 2 * k, rb = hs.Dc / 2 * k, Rf = hs.Df / 2 * k, tf = hs.tf * k; box(z, xi, xe, R, Ro, 'hy-steel'); box(z, xe - tf, xe, Ro, Rf, 'hy-steel'); P.poly([[xe - tf, yc + z * Ro], [xe - tf - 5, yc + z * Ro], [xe - tf, yc + z * (Ro + 5)]], 'hy-piston');
                P.poly([[xg, yc + z * (d + 0.8)], [xg, yc + z * R], [xe, yc + z * R], [xe, yc + z * Rf], [xe + th, yc + z * Rf], [xe + th, yc + z * (d + 0.8)]], 'hy-port'); box(z, xe - Math.min(tf, hs.L * k), xe + th, rb - b, rb + b, 'hy-rod'); box(z, xe + th, xe + th + 2 * b, rb - 1.5 * b, rb + 1.5 * b, 'hy-rod', 1);
            } else if (tie && hs) {
                var tr = Math.max(1.6, hs.dr / 2 * k), rr = (Ro + Rh) / 2; box(z, xi, xg, R, Ro, 'hy-steel'); box(z, xg, xe, d + 0.8, Rh, 'hy-port'); box(z, xc - 3 * tr, xe + 3 * tr, rr - tr, rr + tr, 'hy-rod', 1); box(z, xc - 2 * tr, xc, rr - 1.8 * tr, rr + 1.8 * tr, 'hy-port', 1); box(z, xe, xe + 2 * tr, rr - 1.8 * tr, rr + 1.8 * tr, 'hy-port', 1);
            }
            if (!tie) { P.poly([[xi - 4, yc + z * Ro], [xi, yc + z * (Ro - Math.min(6, Ro - R))], [xi + 4, yc + z * Ro]], 'hy-piston'); }
            if (m[4] === 'wall' && m[5] === 1 && !bolt) { box(z, xe - lg * 0.42, xe, Rh, r.Do * 0.8 * k, 'hy-port'); }
            /* the seals of the gland and its groove for the rod */
            if (R - d > 9) { box(z, xg + 5, xg + 11, R - 4, R, 'hy-piston'); box(z, xg + lg * 0.3, xg + lg * 0.3 + 6, d, d + 4, 'hy-piston'); }
        });
        var xh = bolt && hs ? xe + hs.th * k : xe;
        if (r.trun) { var u = r.trun.o, xm = m[5] === 1 ? xg + 4 : (xi + xe) / 2, bw = Math.min(u.br / 2 * k, 60); if (m[5] === 1) { xm = xe - bw - 4; } both(function (z) { box(z, xm - bw, xm + bw, Ro, Ro + u.hr * k, 'hy-steel'); box(z, xm - u.d / 2 * k, xm + u.d / 2 * k, Ro + u.hr * k, Ro + (u.hr + u.g + u.wb) * k, 'hy-rod', 1); }); P.line(xm, yc - Ho * k / 2 - 4, xm, yc - Ro + 2, 'wd-axis'); P.line(xm, yc + Ro - 2, xm, yc + Ho * k / 2 + 4, 'wd-axis'); if (!nar) { P.text(xm - u.d / 2 * k - 6, yc + Ho * k / 2 - 4, t.trun, 'wd-dtxt', 'end'); } }
        /* the rod with its spigot, the piston and the nut, the end of the rod */
        var xo = xh + r.xr * k + (xp - xi), eL = (r.end ? r.end.o.L : 0.3 * S.d) * k, xend = Math.min(xo, W - 22 - eL - (m[6] === 'pin' && eye ? 2 * eye.e * k : 0)), de = r.end ? r.end.o.d / 2 * k : d * 0.7;
        P.rect(xp - nut, yc - dp, nut + bp, 2 * dp, 'hy-rod'); P.rect(xp + bp, yc - d, xend - xp - bp, 2 * d, 'hy-rod');
        both(function (z) { box(z, xp, xp + bp, dp, R - 0.6, 'hy-piston'); box(z, xp - nut, xp, dp, Math.min(dp * 1.55, R - 2), 'hy-port', 1); if (bp > 20) { box(z, xp + bp * 0.42, xp + bp * 0.42 + Math.min(8, bp * 0.2), R - 5, R - 0.6, 'hy-port'); } });
        if (m[6] === 'pin' && eye) { var ce = xend + eye.e * k * 1.12; eyeAt(ce, -1); } else { P.rect(xend, yc - de, eL, 2 * de, 'hy-rod', 1); for (i = xend + 4; i < xend + eL - 3; i += 5) { P.line(i, yc - de, i + 2, yc + de, 'hy-hatch'); } }
        P.line(pp ? lm - 4 : xc - 10, yc, (m[6] === 'pin' && eye ? xend + 2.2 * eye.e * k : xend + eL) + 8, yc, 'wd-axis');
        /* a long stroke is drawn shorter, with a break */
        if (brk && xg - xp - bp > 46) { var xb = xp + bp + (xg - xp - bp) * 0.5, H1 = Ro + (tie ? Rh - Ro : 0) + 6, wv = function (q) { return 'M' + q.toFixed(1) + ' ' + (yc - H1).toFixed(1) + 'q5 ' + (H1 / 2).toFixed(1) + ' 0 ' + H1.toFixed(1) + 't0 ' + H1.toFixed(1); }; P.path(wv(xb - 4) + 'h8' + 'q-5 ' + (-H1 / 2).toFixed(1) + ' 0 ' + (-H1).toFixed(1) + 't0 ' + (-H1).toFixed(1) + 'Z', 'hy-gasbg'); P.path(wv(xb - 4), 'ha-brk'); P.path(wv(xb + 4), 'ha-brk'); }
        /* labels above with leaders, the outside on the left, the barrel below */
        var top = yc - Ho * k / 2, L = [[xp - nut / 2, yc - dp * 1.3, t.piston], [(bolt ? xh : xe) - (bolt ? 0 : (S.way === 'groove' ? Math.max(4, hs ? hs.nn * k : 4) + 3 : tie ? lg / 2 : xt / 2)), yc - (bolt && hs ? hs.Dc / 2 * k : tie ? (Ro + Rh) / 2 : Ro - 2), t.head], [m[6] === 'pin' && eye ? xend + eye.e * k * 1.12 : xend + eL / 2, yc - (m[6] === 'pin' && eye ? eye.d / 2 * k : de), m[6] === 'pin' && eye ? t.eye : t.end]].filter(function (q) { return q[2]; }), last = -1e9;
        if (nar) { L = L.slice(1); } L.sort(function (a, b) { return a[0] - b[0]; }); L.forEach(function (q, j) { var w = q[2].length * 3.2, tx = Math.max(w + 4, Math.min(W - w - 4, q[0])), row = tx - w < last + 8 ? 1 : 0, y = 14 + (row ? 15 : 0); last = Math.max(last, tx + w); P.text(tx, y, q[2], 'wd-dtxt', 'middle'); P.line(q[0], (row ? 33 : 18), q[0], q[1] - 1, 'wd-dim'); P.head(q[0], q[1], PI / 2, 'wd-dimhead', 6); });
        var xl = (pp ? lm : xc) - (tie ? 12 : 4), x1 = xl - 18; P.ext(xc - 3 - (tie ? 12 : 0), yc - Ro, x1 - 4, yc - Ro); P.ext(xc - 3 - (tie ? 12 : 0), yc + Ro, x1 - 4, yc + Ro); P.dimV(x1, yc - Ro, yc + Ro, t.Do);
        var yb = yc + Ho * k / 2, y1 = yb + 16; [[(xi + xp - nut) / 2 > xi + 12 ? xi + Math.min(18, (xp - nut - xi) / 2) : xi + 6, yc + R, t.D], [Math.min(xend - 4, Math.max(xh + (xend - xh) * 0.5, xh + t.d.length * 3.2 + 8)), yc + d, t.d]].forEach(function (q, j) { var y = yb + 30; P.line(q[0], y - 11, q[0], q[1] + 2, 'wd-dim'); P.head(q[0], q[1], -PI / 2, 'wd-dimhead', 6); P.text(Math.max(q[2].length * 3.2 + 4, q[0]), y + 2, q[2], 'wd-dtxt', 'middle'); });
        var y2 = yb + 50; P.ext(xi, yc + Ho * k / 2 + 36, xi, y2 + 4); P.ext(xe, yc + (bolt ? Ho * k / 2 : Rh) + 3, xe, y2 + 4); P.dimH(xi, xe, y2, t.Lt, true);
        return U.svg(W, y2 + 24, P, 'The complete cylinder, cut along its axis');
    }
    window.HYDALL = { model: model, size: size, walls: walls, weldRange: weldRange, draw: draw };
})();
