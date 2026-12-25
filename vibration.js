/* vibration.js – a mass on springs with damping, straight-line or torsional: natural frequency, the steady response to a force, to an
   unbalance or to a moving base, and the isolation of a machine on its mounts, with their drawings. SI units: kg, N/m, N·s/m, s, Hz, or
   kg·m², N·m/rad and N·m·s/rad for torsion. Shared code: section-draw.js. */
(function () {
    'use strict';
    var PI = Math.PI, G = 9.80665, D = window.SECDRAW;

    /* ── Natural frequency ── */
    /* rows [[k, n], …]: n equal springs side by side in a row. The rows act side by side or one after another */
    function stiffness(rows, series) { var s = 0; rows.forEach(function (r) { s += series ? 1 / (r[0] * r[1]) : r[0] * r[1]; }); return series ? 1 / s : s; }
    /* o: tor (torsion), src (k or defl), rows, series, defl (m), m, ms (mass of the spring), m2 (mass at the other end, 0 for a fixed end), dm (z, c or dec), z, c, dec */
    function natural(o) {
        var r = {};
        r.m = o.m2 > 0 ? o.m * o.m2 / (o.m + o.m2) : o.m + (o.ms || 0) / 3;
        if (o.src === 'defl') { r.k = o.m * G / o.defl; r.m = o.m; } else { r.k = stiffness(o.rows, o.series); }
        r.w = Math.sqrt(r.k / r.m); r.f = r.w / (2 * PI); r.T = 1 / r.f; r.cc = 2 * Math.sqrt(r.k * r.m);
        r.z = o.dm === 'c' ? o.c / r.cc : o.dm === 'dec' ? o.dec / Math.sqrt(4 * PI * PI + o.dec * o.dec) : o.z; r.c = r.z * r.cc;
        r.osc = r.z < 1; r.wd = r.osc ? r.w * Math.sqrt(1 - r.z * r.z) : 0; r.fd = r.wd / (2 * PI); r.dec = r.osc ? 2 * PI * r.z / Math.sqrt(1 - r.z * r.z) : Infinity;
        r.st = o.tor ? null : o.src === 'defl' ? o.defl : o.m * G / r.k;                       /* under the weight of the mass alone, without that of the springs */
        r.n10 = r.osc && r.z > 0 ? Math.log(10) / r.dec : null;                     /* cycles to a tenth */
        return r;
    }
    /* the motion after a release from 1 at rest */
    function free(r, t) {
        var z = r.z, w = r.w;
        if (z < 1) { return Math.exp(-z * w * t) * (Math.cos(r.wd * t) + z / Math.sqrt(1 - z * z) * Math.sin(r.wd * t)); }
        if (z < 1 + 1e-9) { return Math.exp(-w * t) * (1 + w * t); }
        var q = Math.sqrt(z * z - 1), b = -w * (z + q), a = -w / (z + q); return (b * Math.exp(a * t) - a * Math.exp(b * t)) / (b - a);
    }

    /* the times of that motion at a tenth: first, when it first comes down to a tenth, and stay, from when it never leaves a tenth again. The
       peaks stand at the multiples of π ÷ wd and fall by exp(−ζ w t), with one zero between two of them */
    function tenth(r) {
        if (!(r.z > 0)) { return null; }
        function cross(a, b) { for (var i = 0; i < 100; i++) { var m = (a + b) / 2; if (Math.abs(free(r, m)) > 0.1) { a = m; } else { b = m; } } return (a + b) / 2; }
        if (!r.osc) { var hi = 1 / r.w; for (var n = 0; free(r, hi) > 0.1 && n < 900; n++) { hi *= 2; } if (!(free(r, hi) <= 0.1)) { return null; } var x = cross(0, hi); return { first: x, stay: x }; }
        var half = PI / r.wd, zero = (PI / 2 + Math.asin(r.z)) / r.wd, k = Math.max(0, Math.ceil(Math.log(10) / (r.z * r.w * half)) - 1);
        while (k > 0 && Math.exp(-r.z * r.w * half * k) <= 0.1) { k -= 1; }
        return { first: cross(0, zero), stay: cross(k * half, k * half + zero) };
    }

    /* ── Steady response ── x the ratio of the driving to the natural frequency */
    function mag(x, z) { return 1 / Math.sqrt(Math.pow(1 - x * x, 2) + Math.pow(2 * z * x, 2)); }
    function trans(x, z) { return Math.sqrt(1 + Math.pow(2 * z * x, 2)) * mag(x, z); }
    /* the ratio at which the transmissibility is greatest, written without a difference of nearly equal numbers so that it holds for the smallest damping */
    function peakRatio(z) { return Math.sqrt(2 / (1 + Math.sqrt(1 + 8 * z * z))); }
    /* the angle by which the motion lags the force, 0 to π */
    function lag(x, z) { return Math.atan2(2 * z * x, 1 - x * x); }
    /* the angle by which the motion of the mass lags the base */
    function lagBase(x, z) { return Math.atan2(2 * z * x * x * x, 1 - x * x + Math.pow(2 * z * x, 2)); }
    /* amplitude of the mass for a drive of f Hz. o: ex (force, unb or base), k, m, z, F, U (kg·m), Y (m) */
    function amp(o, f) { if (!((o.ex === 'base' ? o.Y : o.ex === 'unb' ? o.U : o.F) > 0)) { return 0; } var fn = Math.sqrt(o.k / o.m) / (2 * PI), x = f / fn; return o.ex === 'base' ? o.Y * trans(x, o.z) : o.ex === 'unb' ? o.U / o.m * x * x * mag(x, o.z) : o.F / o.k * mag(x, o.z); }
    function forced(o) {
        var r = { w: Math.sqrt(o.k / o.m) }, z, x, w = 2 * PI * o.f;
        r.f = r.w / (2 * PI); r.cc = 2 * Math.sqrt(o.k * o.m); r.z = z = o.dm === 'c' ? o.c / r.cc : o.z; r.c = z * r.cc; r.x = x = o.f / r.f; r.om = w;
        r.D = mag(x, z); r.TR = trans(x, z);
        var q = { ex: o.ex, k: o.k, m: o.m, z: z, F: o.F, U: o.U, Y: o.Y };
        r.X = amp(q, o.f); r.V = w * r.X; r.A = w * w * r.X; r.phi = o.ex === 'base' ? lagBase(x, z) : lag(x, z);
        r.idle = !((o.ex === 'base' ? o.Y : o.ex === 'unb' ? o.U : o.F) > 0);          /* nothing drives the mass: no driven motion, and no phase */
        r.F0 = o.ex === 'unb' ? o.U * w * w : o.ex === 'force' ? o.F : null;
        r.Ft = o.ex === 'base' ? o.m * r.A : r.F0 * r.TR;                             /* what the springs and the damper pass on, or carry */
        r.Z = o.ex === 'base' ? o.Y * x * x * r.D : null;                           /* motion of the mass against the base */
        r.ref = o.ex === 'base' ? o.Y : o.ex === 'unb' ? o.U / o.m : o.F / o.k;
        /* the driving frequency of the greatest amplitude */
        if (o.ex === 'force') { r.fp = z < Math.SQRT1_2 ? r.f * Math.sqrt(1 - 2 * z * z) : 0; } else if (o.ex === 'unb') { r.fp = z < Math.SQRT1_2 ? r.f / Math.sqrt(1 - 2 * z * z) : Infinity; }
        else { r.fp = r.f * peakRatio(z); }
        r.Xp = r.fp === 0 ? o.F / o.k : !isFinite(r.fp) ? null : z > 0 ? amp(q, r.fp) : Infinity;
        r.Q = z > 0 ? 1 / (2 * z) : Infinity; r.q = q; if (r.idle) { r.Ft = 0; r.Xp = null; r.phi = NaN; if (o.ex === 'base') { r.Z = 0; } }
        return r;
    }

    /* ── Isolation ── o: m, n (mounts), f (Hz), z, ratio (dynamic over static stiffness), by (k, defl or eff), k (one mount, dynamic), defl (m), eff (share isolated), F */
    /* the frequency ratio that passes on the share T, from the quadratic in its square */
    function ratioFor(T, z) { var b = 4 * z * z - 2 - 4 * z * z / (T * T), c = 1 - 1 / (T * T); return Math.sqrt((-b + Math.sqrt(b * b - 4 * c)) / 2); }
    function isolate(o) {
        var r = {}, K;
        if (o.by === 'eff') { r.x = ratioFor(1 - o.eff, o.z); r.fn = o.f / r.x; K = o.m * Math.pow(2 * PI * r.fn, 2); }
        else { K = o.by === 'defl' ? o.m * G / o.defl * o.ratio : o.k * o.n; r.fn = Math.sqrt(K / o.m) / (2 * PI); r.x = o.f / r.fn; }
        r.K = K; r.k = K / o.n; r.ks = r.k / o.ratio; r.d = o.m * G / (K / o.ratio); r.T = trans(r.x, o.z); r.eff = 1 - r.T; r.load = o.m * G / o.n;
        r.D = mag(r.x, o.z); r.X = o.F > 0 ? o.F / K * r.D : null; r.Ft = o.F > 0 ? o.F * r.T : null; r.Tp = o.z > 0 ? trans(peakRatio(o.z), o.z) : Infinity;
        r.zone = r.x < Math.SQRT2 ? -1 : r.x < 2 ? 0 : 1;
        /* the least force on a mount, the weight less the force it passes on. Below 0, or with a motion beyond the static compression, a mount without a hold down loses contact */
        r.low = r.Ft === null ? null : r.load - r.Ft / o.n; r.lift = r.Ft !== null && (r.low < 0 || r.X > r.d);
        return r;
    }

    /* ── Drawings ── */
    function spring(P, x, ya, yb, w, n) { var p = [[x, ya], [x, ya + (yb - ya) * 0.14]], a = ya + (yb - ya) * 0.14, b = yb - (yb - ya) * 0.14, i; n = n || 6; for (i = 0; i < n * 2; i++) { p.push([x + (i % 2 ? -w : w), a + (b - a) * (i + 0.5) / (2 * n)]); } p.push([x, b], [x, yb]); P.poly(p, 'vi-spring', true); }
    function damper(P, x, ya, yb) { var m = (ya + yb) / 2, h = Math.min(16, (yb - ya) * 0.2); P.line(x, yb, x, m + h, 'vi-damp'); P.poly([[x - 9, m - h], [x - 9, m + h], [x + 9, m + h], [x + 9, m - h]], 'vi-damp', true); P.line(x, ya, x, m, 'vi-damp'); P.line(x - 7, m, x + 7, m, 'vi-damp'); }
    function ground(P, xa, xb, y, up) { P.line(xa, y, xb, y, 'hy-fixed'); for (var x = xa + 4; x <= xb; x += 8) { P.line(x, y, x - 6, y + (up ? -7 : 7), 'hy-hatch'); } }
    /* springs, a damper and a mass, or a shaft and its discs. V: tor, rows, series, damp, m2, W, lab {m, m2, k [..], c, x} */
    function system(V) {
        var P = new D.Pen(), n = Math.min(V.rows.length, 4), i, more = V.rows.length > 4;
        if (V.tor) {
            var L = 190, h = 11, seg = V.series ? n : 1, x0 = 0;
            for (i = 0; i < seg; i++) { var hh = h - (seg > 1 ? (i % 2) * 3 : 0); P.box(x0 + L * i / seg, -hh, x0 + L * (i + 1) / seg, hh, 'wd-part'); P.label(x0 + L * (i + 0.5) / seg, V.series && V.lab.k.some(function (t) { return D.width(t) > L / seg - 4; }) ? 64 + 15 * i : 34, V.lab.k[V.series ? i : 0], null, 'middle'); }
            if (V.m2) { P.box(-22, -44, 0, 44, 'hy-mass'); P.label(-11, -51, V.lab.m2, null, 'middle'); } else { P.line(0, -46, 0, 46, 'hy-fixed'); for (i = -46; i < 44; i += 8) { P.line(0, i + 8, -7, i, 'hy-hatch'); } }
            P.box(L, -52, L + 24, 52, 'hy-mass'); P.label(L + 12, -59, V.lab.m, null, 'middle'); P.line(-34, 0, L + 44, 0, 'wd-axis');
            var q = [], a; for (i = 0; i <= 14; i++) { a = -1.15 + 2.3 * i / 14; q.push([L + 42 + 11 * Math.cos(a), 34 * Math.sin(a)]); } P.poly(q.slice(0, 14), 'wd-loadarc', true); P.poly([[q[14][0] - 1, q[14][1] + 3], [q[14][0] + 8, q[14][1] - 5], [q[14][0] - 1, q[14][1] - 9]], 'wd-loadhead'); P.label(L + 60, 5, V.lab.x, 'wd-ltxt');
            return P.svg('The shaft and the rotating masses', V.W);
        }
        var cols = V.series ? 1 : n, gap = 46, wT = Math.max(120, (cols + (V.damp ? 1 : 0)) * gap + 26), yM = 0, hM = 52, H = V.series ? 60 * n + 20 : 104, x = -((cols + (V.damp ? 1 : 0)) - 1) * gap / 2;
        P.box(-wT / 2, yM - hM, wT / 2, yM, 'hy-mass'); P.label(0, yM - hM / 2 + 4, V.lab.m, null, 'middle');
        for (i = 0; i < cols; i++) {
            if (V.series) { for (var j = 0; j < n; j++) { spring(P, x, H * j / n, H * (j + 1) / n, 11, 4); if (j) { P.line(x - 14, H * j / n, x + 14, H * j / n, 'vi-damp'); } P.label(x - 18, H * (j + 0.5) / n + 4, V.lab.k[j], null, 'end'); } }
            else { spring(P, x + gap * i, 0, H, 11, 6); P.label(x + gap * i, H + (V.m2 ? hM : 9) + 18 + (i % 2 && V.lab.k.some(function (t) { return D.width(t) > gap - 5; }) ? 15 : 0), V.lab.k[i], null, 'middle'); }
        }
        if (V.damp) { var xd = x + gap * cols; damper(P, xd, 0, H); P.label(xd + 16, H / 2 + 4, V.lab.c); }
        if (V.m2) { P.box(-wT / 2, H, wT / 2, H + hM, 'hy-mass'); P.label(0, H + hM / 2 + 4, V.lab.m2, null, 'middle'); } else { ground(P, -wT / 2 - 8, wT / 2 + 8, H); }
        if (more) { P.label(0, H + (V.m2 ? hM : 9) + 50, 'And ' + (V.rows.length - 4) + ' more', null, 'middle'); }
        P.arrow(wT / 2 + 18, yM - 8, wT / 2 + 18, yM - hM + 4); P.label(wT / 2 + 26, yM - hM / 2, V.lab.x, 'wd-ltxt');
        return P.svg('The mass on its springs', V.W);
    }
    /* the driven system. V: ex, damp, W, lab {m, k, c, F, X, Y} */
    function driven(V) {
        var P = new D.Pen(), H = 104, hM = 54, w = 76;
        P.box(-w, -hM, w, 0, 'hy-mass'); P.label(V.ex === 'unb' ? -42 : 0, -hM / 2 + 4, V.lab.m, null, 'middle');
        spring(P, -26, 0, H, 11, 6); P.label(-44, H / 2 + 4, V.lab.k, null, 'end'); if (V.damp) { damper(P, 26, 0, H); P.label(42, H / 2 + 4, V.lab.c); }
        if (V.ex === 'base') { P.box(-w - 8, H, w + 8, H + 12, 'sd-hub'); P.arrow(w + 24, H + 16, w + 24, H - 14); P.label(w + 32, H + 4, V.lab.Y, 'wd-ltxt'); } else { ground(P, -w - 8, w + 8, H); }
        if (V.ex === 'force') { P.arrow(0, -hM - 40, 0, -hM - 2); P.label(8, -hM - 24, V.lab.F, 'wd-ltxt'); }
        if (V.ex === 'unb') { P.circle(34, -hM / 2, 18, 'wd-part'); P.circle(34 + 10, -hM / 2 - 8, 4.5, 'kj-key'); P.line(34 - 5, -hM / 2, 34 + 5, -hM / 2, 'wd-axis'); P.line(34, -hM / 2 - 5, 34, -hM / 2 + 5, 'wd-axis'); P.label(34, -hM - 8, V.lab.F, 'wd-ltxt', 'middle'); }
        P.arrow(w + 24, -8, w + 24, -hM + 6); P.label(w + 32, -hM / 2 + 4, V.lab.X, 'wd-ltxt');
        return P.svg('The mass with its spring, damper and drive', V.W);
    }
    /* a machine on its mounts. V: n, d (deflection share), W, lab {m, k, F, Ft, d} */
    function machine(V) {
        var P = new D.Pen(), w = 104, hs = 46, c = Math.min(5, Math.max(2, Math.ceil(V.n / 2))), i;
        P.box(-w, -14, w, 0, 'sd-hub'); P.box(-70, -74, 26, -14, 'hy-mass'); P.box(38, -56, 84, -14, 'hy-mass'); P.box(26, -40, 38, -30, 'wd-part'); P.label(-22, -40, V.lab.m, null, 'middle');
        for (i = 0; i < c; i++) { spring(P, -w + 18 + (2 * w - 36) * i / (c - 1), 0, hs, 9, 4); }
        ground(P, -w - 14, w + 14, hs);
        P.arrow(-22, -112, -22, -76); P.label(-14, -98, V.lab.F, 'wd-ltxt'); P.arrow(0, hs + 10, 0, hs + 40); P.label(8, hs + 32, V.lab.Ft, 'wd-ltxt');
        P.label(-w, hs + 32, V.lab.k); P.dimV(w + 26, 0, hs, [w, w + 14], V.lab.d);
        return P.svg('The machine on its mounts', V.W);
    }
    window.VIBRATION = { tenth: tenth, G: G, stiffness: stiffness, natural: natural, free: free, mag: mag, trans: trans, lag: lag, lagBase: lagBase, amp: amp, forced: forced, ratioFor: ratioFor, isolate: isolate, system: system, driven: driven, machine: machine, spring: spring, ground: ground };
})();
