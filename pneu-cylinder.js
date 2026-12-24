/* pneu-cylinder.js – pneumatic cylinder: force and the bore or pressure for a load, air used by a group of cylinders, and the
   energy its cushion takes at the end of the stroke. SI units: m, Pa (gauge unless said), N, m³, s. Shared code: fluid-power-cylinder.js, fluid-power-ui.js. */
(function () {
    'use strict';
    var CY = window.CYL, U = window.HUI, G = 9.80665, IN = 0.0254, PA = 101325;
    /* ── Data ── inch cylinders, bore and usual rod */
    var INCH = [[1.5, 0.625], [2, 0.625], [2.5, 0.625], [3.25, 1], [4, 1], [5, 1], [6, 1.375], [8, 1.375], [10, 1.75], [12, 2], [14, 2.5]].map(function (q) { return [q[0] * IN, q[1] * IN]; });
    /* ── Calculation ── */
    function series(k) { return k === 'inch' ? INCH : CY.PNEU; }
    /* the usual rod of a bore: that of the standard cylinder nearest to it */
    function rodOf(D, k) { return series(k).reduce(function (a, b) { return Math.abs(b[0] - D) < Math.abs(a[0] - D) ? b : a; })[1]; }
    /* o: mode F, D or p; D, d (null for the usual rod), p, pb1 and pb2 (pressure left in the return chamber, extending and retracting),
       eta, Ff (friction force), F (load), lf (share of the force the load may use), dir, act (double or single), Fs0 and Fsp (spring with the rod
       in and at full stroke), series */
    function forces(o) {
        var S = series(o.series), r = { series: S }, sa = o.act === 'single', dir = sa ? 'e' : o.dir;
        function net(D, d, p, dr) {
            var a = CY.areas(D, d);
            var f = dr === 'e' ? o.eta * (p * a.Ap - (sa ? 0 : o.pb1 * a.Ar)) - o.Ff - (sa ? o.Fsp : 0) : sa ? o.Fs0 - o.Ff : o.eta * (p * a.Ar - o.pb2 * a.Ap) - o.Ff;
            /* a force that is only the rounding error of the opposing forces counts as zero */
            var s = dr === 'e' ? p * a.Ap + (sa ? o.Fsp : o.pb1 * a.Ar) + o.Ff : sa ? o.Fs0 + o.Ff : p * a.Ar + o.pb2 * a.Ap + o.Ff;
            return Math.abs(f) <= 1e-9 * s ? 0 : f;
        }
        if (sa && o.Fs0 > o.Fsp) { return { err: 'The spring force is highest at full stroke. Enter a force there that is at least the force with the rod retracted.' }; }
        var D = o.D, d, p = o.p, need = o.F / o.lf;
        if (o.mode === 'D') {
            D = null;
            for (var i = 0; i < S.length && !D; i++) { d = o.d === null ? S[i][1] : o.d; if (S[i][0] > d && net(S[i][0], d, p, dir) >= need) { D = S[i][0]; } }
            if (!D && (dir === 'e' ? o.pb1 : o.pb2) >= p && !sa) { return { err: 'No standard bore gives this force. The pressure in the return chamber is ' + ((dir === 'e' ? o.pb1 : o.pb2) > p ? 'above' : 'equal to') + ' the supply pressure, so a larger bore ' + ((dir === 'e' ? o.pb1 : o.pb2) > p ? 'reduces the force' : 'has no effect') + '. Lower the pressure in the return chamber.', badge: 'Return pressure too high' }; }
            if (!D) { return { err: 'No standard bore up to ' + U.show('mmd', S[S.length - 1][0], 3) + ' gives this force. Raise the pressure or divide the load between cylinders.' }; }
        }
        if (o.d === null && (D < S[0][0] * 0.8 || D > S[S.length - 1][0] * 1.25)) { return { err: 'This bore lies outside the standard cylinders, so there is no typical rod for it. Enter the rod diameter.' }; }
        d = o.d === null ? rodOf(D, o.series) : o.d; r.est = o.d === null && !S.some(function (q) { return Math.abs(q[0] - D) < 1e-7; });      /* a rod taken over from the nearest bore */
        if (!(D > d)) { return { err: 'The rod is as thick as the bore. Enter a rod smaller than the bore.' }; }
        var a = CY.areas(D, d), Fn = (need + o.Ff + (sa ? o.Fsp : 0)) / o.eta;
        if (o.mode === 'p') { p = dir === 'e' ? (Fn + (sa ? 0 : o.pb1 * a.Ar)) / a.Ap : (Fn + o.pb2 * a.Ap) / a.Ar; }
        if (o.mode === 'D') { var pb = sa ? 0 : dir === 'e' ? o.pb1 : o.pb2; var A = p > pb ? (dir === 'e' ? (Fn - pb * a.Ad) / (p - pb) : (Fn + p * a.Ad) / (p - pb)) : null; r.Dreq = A !== null && A > a.Ad ? Math.sqrt(4 * A / Math.PI) : null;      /* none when the rod sets the bore */
            /* above the supply pressure the return chamber takes more force from a larger bore than the supply adds, so the bore has an upper limit */
            r.Dmax = dir === 'e' && pb > p ? Math.sqrt(4 * (pb * a.Ad - Fn) / (pb - p) / Math.PI) : null; }
        r.D = D; r.d = d; r.p = p; r.a = a; r.dir = dir; r.sa = sa;
        r.Fe = net(D, d, p, 'e'); r.Fr = net(D, d, p, 'r'); r.The = p * a.Ap; r.Thr = sa ? 0 : p * a.Ar;
        r.Be = sa ? 0 : o.pb1 * a.Ar; r.Br = sa ? 0 : o.pb2 * a.Ap; r.use = (dir === 'e' ? r.Fe : r.Fr) > 0 ? o.F / (dir === 'e' ? r.Fe : r.Fr) : Infinity;
        r.rev = !sa && (dir === 'e' ? o.pb1 : o.pb2) > p;                        /* a larger bore gives less force */
        r.Fsum = dir === 'e' ? r.The - r.Be - (sa ? o.Fsp : 0) : r.Thr - r.Br;      /* pressure and spring forces, before friction */
        r.rows = S.map(function (q) { var dd = o.d === null ? q[1] : o.d; return q[0] > dd ? [q[0], dd, net(q[0], dd, p, 'e'), net(q[0], dd, p, 'r')] : null; }).filter(Boolean);
        return r;
    }
    /* free air of cylinders. o: p, pa (air pressure outside), T (air in the cylinder, °C), pn and Tn (free air stated at), rn (its density there, kg/m³, or null for dry air), cyl (rows of
       number, action, bore, rod, stroke, cycles a second), v0 (dead volume at each end, share of the stroke volume), dt and Lt (bore and length of each
       line), leak (share added) */
    function air(o) {
        var rn = o.rn || o.pn / (287.05 * (o.Tn + 273.15)), k = 1 / (287.05 * (o.T + 273.15) * rn), r = { rn: rn, rows: [], bad: null, cr: (o.p + o.pa) / o.pa };
        r.k = (o.p + o.pa) * k; r.kt = o.p * k;                                   /* free air per volume of cylinder, and of line, which stays full of air at rest */
        var line = CY.circle(o.dt) * o.Lt;
        o.cyl.forEach(function (q, i) {
            if (!(q[2] > q[3])) { r.bad = i + 1; return; }
            var a = CY.areas(q[2], q[3]), two = q[1] === 'double', ve = a.Ap * q[4], vr = two ? a.Ar * q[4] : 0, nl = two ? 2 : 1;
            var e = ve * r.k, b = vr * r.k, t = (nl * line + o.v0 * (ve + vr)) * r.kt, c = e + b + t;
            r.rows.push({ n: q[0], ve: ve, vr: vr, e: e, b: b, t: t, c: c, q: c * q[5] * q[0], qc: (ve + vr) * q[5] * q[0] });
        });
        if (r.bad) { return { err: 'The rod of cylinder ' + r.bad + ' is as thick as its bore. Enter a rod smaller than the bore.' }; }
        r.q0 = r.rows.reduce(function (s, q) { return s + q.q; }, 0); r.qt = r.rows.reduce(function (s, q, i) { return s + q.t * o.cyl[i][5] * q.n; }, 0);
        r.q = r.q0 * (1 + o.leak); r.qc = r.q / r.k; r.m = r.q * rn;                             /* the mass does not depend on the reference state */
        return r;
    }
    /* cushioning. o: m, v, sc (cushion length), ang (degrees above the level, the way it moves), Fd (driving force), Ff, Emax, by
       (kinetic or total), cpm (stops a second) */
    function cushion(o) {
        var r = {}, g = G * Math.sin(o.ang * Math.PI / 180), kin = o.by === 'kinetic';
        r.Ek = o.m * o.v * o.v / 2; r.Fg = -o.m * g;                              /* weight along the motion, driving when downwards */
        r.Fx = o.Fd + r.Fg - o.Ff; r.Wx = r.Fx * o.sc; r.E = r.Ek + r.Wx;
        r.short = r.E < -1e-12 * r.Ek;                                            /* the forces against the motion stop the load before the end */
        r.x = r.short ? r.Ek / -r.Fx : o.sc; r.t = r.short ? o.m * o.v / -r.Fx : 2 * o.sc / o.v; r.a = o.v * o.v / (2 * r.x);
        r.Fav = r.short ? 0 : r.E / o.sc;
        r.ref = kin ? r.Ek : Math.max(0, r.E); r.use = r.ref / o.Emax; r.ok = r.use <= 1;
        var Ea = kin ? o.Emax : o.Emax - r.Wx; r.vmax = Ea > 0 ? Math.sqrt(2 * Ea / o.m) : 0;
        /* the masses that keep within the capacity at this speed: E = B + m A. When the weight takes away more than the motion brings (A below
           zero), a small mass is the hard case, and past m = B ÷ −A the load stops short. m is [least, most], most null for no upper end */
        var A = o.v * o.v / 2 - g * o.sc, B = (o.Fd - o.Ff) * o.sc, e = 1e-12 * o.v * o.v, tiny = 1e-12 * (Math.abs(o.Fd) + Math.abs(o.Ff)) * o.sc;
        r.mass = kin ? [0, 2 * o.Emax / (o.v * o.v)] : A > e ? (o.Emax > B ? [0, (o.Emax - B) / A] : null) : A < -e ? [Math.max(0, (o.Emax - B) / A), null] : B <= o.Emax ? [0, null] : null;
        r.mshort = A < -e && B > tiny ? B / -A : null;                               /* heaviest load that still reaches the end */
        /* against a net resisting force the load has to bring enough energy to reach the end: the least mass at this speed, null for no limit
           and Infinity when no mass does it, and the least speed of this mass */
        r.mmin = B < -tiny ? (A > e ? -B / A : Infinity) : B <= tiny && A < -e ? Infinity : null;       /* with no net force of drive and friction the weight alone decides */ r.vmin = r.Wx < 0 ? Math.sqrt(-2 * r.Wx / o.m) : 0;
        r.Ph = Math.max(0, r.E) * o.cpm;
        return r;
    }
    window.PNEUCYL = { INCH: INCH, series: series, rodOf: rodOf, forces: forces, air: air, cushion: cushion, PA: PA };
})();
