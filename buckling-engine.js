/* buckling-engine.js – a straight strut (column) under an axial load: the effective length from the end mountings, the
   slenderness, and the critical stress, critical force and safety factor by Euler, by a straight line (Tetmajer) and a parabola
   (Johnson) for intermediate struts, by the secant formula with an eccentric load, and in plain compression. Also the
   properties of a section from its outline, with its principal axes. Units: any consistent set (the page uses mm, N, MPa). */
(function () {
    'use strict';
    var T = {"mount":[["Clamped - Clamped",0.5,0.65],["Clamped - Hinged",0.7,0.8],["Clamped - Guided",1.0,1.2],["Hinged - Hinged",1.0,1.0],["Clamped - Free end",2.0,2.1],["Hinged - Guided",2.0,2.0]],"ecc":[0.025,0.05,0.1,0.15,0.2,0.25,0.5],"mat":[["Structural steel EC 3, EN 10025, Fe 360",7850.0,210000.0,360.0,235.0],["Structural steel EC 3, EN 10025, Fe 430",7850.0,210000.0,430.0,275.0],["Structural steel EC 3, EN 10025, Fe 510",7850.0,210000.0,510.0,355.0],["Structural steel 36 KSI",7850.0,200000.0,400.0,248.0],["Structural steel 50 KSI",7850.0,200000.0,450.0,345.0],["Cast steel",7800.0,200000.0,450.0,250.0],["Cast iron, ordinary",7200.0,60000.0,165.0,100.0],["Cast iron, good grade",7200.0,120000.0,210.0,125.0],["Al Alloy 1100-H14 (99 % Al)",2710.0,69600.0,125.0,115.0],["Al Alloy 2014-T6 (4.4 % Cu)",2800.0,73100.0,483.0,414.0],["Al Alloy 2024-T3",2800.0,73100.0,483.0,345.0],["Al Alloy 6061-T6 (1 % Mg)",2710.0,68900.0,310.0,276.0],["Spruce - 330 kg/m^3",330.0,11000.0,40.0,30.0],["Pine - 500 kg/m^3",500.0,12000.0,100.0,50.0],["Larch - 580 kg/m^3",580.0,13500.0,110.0,54.0],["Oak - 680 kg/m^3",680.0,13000.0,135.0,50.0],["Bronze",8800.0,100000.0,200.0,110.0],["Phosphor Bronze",8700.0,120000.0,250.0,138.0]]};
    var PI = Math.PI;

    /* ── A section from its outline: rings of points, the first the outside, the rest holes ── */
    function polyProps(rings) {
        var A = 0, Sx = 0, Sy = 0, Ixx = 0, Iyy = 0, Ixy = 0;
        rings.forEach(function (r, k) {
            var a = 0, sx = 0, sy = 0, ixx = 0, iyy = 0, ixy = 0;
            for (var i = 0; i < r.length; i++) {
                var p = r[i], q = r[(i + 1) % r.length], c = p[0] * q[1] - q[0] * p[1];
                a += c; sx += (p[0] + q[0]) * c; sy += (p[1] + q[1]) * c;
                ixx += (p[1] * p[1] + p[1] * q[1] + q[1] * q[1]) * c; iyy += (p[0] * p[0] + p[0] * q[0] + q[0] * q[0]) * c;
                ixy += (p[0] * q[1] + 2 * p[0] * p[1] + 2 * q[0] * q[1] + q[0] * p[1]) * c;
            }
            var sg = (k === 0 ? 1 : -1) * (a < 0 ? -1 : 1);
            A += sg * a / 2; Sx += sg * sx / 6; Sy += sg * sy / 6; Ixx += sg * ixx / 12; Iyy += sg * iyy / 12; Ixy += sg * ixy / 24;
        });
        var cx = Sx / A, cy = Sy / A;
        /* about the centroid: x horizontal, y vertical; Ix about the horizontal axis */
        var Ix = Ixx - A * cy * cy, Iy = Iyy - A * cx * cx, Pxy = Ixy - A * cx * cy;
        var m = (Ix + Iy) / 2, d = Math.sqrt(Math.pow((Ix - Iy) / 2, 2) + Pxy * Pxy);
        var Imin = m - d, Imax = m + d, ang = 0.5 * Math.atan2(-2 * Pxy, Ix - Iy);
        /* the axis of the minimum moment runs at ang + 90°; the fibre farthest across it */
        function far(theta) {
            var nx = -Math.sin(theta), ny = Math.cos(theta), e = 0;
            rings[0].forEach(function (p) { e = Math.max(e, Math.abs((p[0] - cx) * nx + (p[1] - cy) * ny)); });
            return e;
        }
        var ex = 0, ey = 0;
        rings[0].forEach(function (p) { ex = Math.max(ex, Math.abs(p[1] - cy)); ey = Math.max(ey, Math.abs(p[0] - cx)); });
        var aMin = Math.abs(Pxy) < 1e-9 * Math.max(Ix, Iy) ? (Ix <= Iy ? 0 : PI / 2) : ang + PI / 2;
        return { A: A, cx: cx, cy: cy, Ix: Ix, Iy: Iy, Ixy: Pxy, Imin: Imin, Imax: Imax, angMin: aMin, eMin: far(aMin), ex: ex, ey: ey };
    }

    /* ── The secant formula: the mean stress P ÷ A at which the edge stress σ (1 + m sec(λ/2 √(σ/E))) reaches the yield ── */
    function secantStress(SR, m, Sy, E, opt) {
        var top = Math.min(Sy / (1 + Math.max(m, 0)), PI * PI * E / (SR * SR)), lo = 0, hi = top;
        function edge(s) { var a = SR / 2 * Math.sqrt(s / E); return a >= PI / 2 ? Infinity : s * (1 + m / Math.cos(a)); }
        if (edge(top) <= Sy) { return top; }
        for (var k = 0; k < 200; k++) { var mid = (lo + hi) / 2; if (edge(mid) > Sy) { hi = mid; } else { lo = mid; } if (hi - lo < 1e-13 * top) { break; } }
        return (lo + hi) / 2;
    }

    /* the limits of slenderness from the material: long above √(2 π² E ÷ Sy), short below half of √(2 E ÷ Sy) */
    function limits(E, Sy) { return { SRc: Math.sqrt(E * PI * PI / (Sy * 0.5)), SRcs: (0.5 * Math.sqrt(E / (Sy * 0.5))) }; }

    /* critical stress of each method at a slenderness */
    function stresses(SR, E, Sy, SRc, m, opt) {
        var eu = Math.min(E * Math.pow(PI / SR, 2), Sy), ec = E * Math.pow(PI / SRc, 2);
        var dY = (Sy - ec) / SRc, Ap = (Sy - ec) / (SRc * SRc);
        return {
            euler: eu, eulerRaw: E * Math.pow(PI / SR, 2),
            linear: SR < SRc ? Sy - SR * dY : eu,
            johnson: SR < SRc ? Sy - Ap * SR * SR : eu,
            secant: secantStress(SR, m, Sy, E, opt),
            dY: dY, Ap: Ap
        };
    }

    /* ── The whole check. I: {A, I, e (farthest fibre), L, K, F, E, Sy, SRc, SRcs (null for the material's), ecc {mode 'm'
       or 'e', m, e}, SF (the safety factor wanted)} ── */
    function solve(I, opt) {
        var r = Math.sqrt(I.I / I.A), Leff = I.K * I.L, SR = Leff / r;
        var lim = limits(I.E, I.Sy), SRc = I.SRc > 0 ? I.SRc : lim.SRc, SRcs = I.SRcs > 0 ? I.SRcs : lim.SRcs;
        var m = I.ecc.mode === 'e' ? I.ecc.e * I.e / (r * r) : I.ecc.m, ecc = I.ecc.mode === 'e' ? I.ecc.e : I.ecc.m * r * r / I.e;
        var st = stresses(SR, I.E, I.Sy, SRc, m, opt);
        function out(s) { var Fcr = s * I.A; return { s: s, Fcr: Fcr, SF: Fcr / I.F, Fmax: Fcr / I.SF }; }
        var arg = Leff / (2 * r) * Math.sqrt(I.F / (I.E * I.A));
        var sigma = I.F / I.A, sEdge = arg >= PI / 2 ? Infinity : sigma * (1 + m / Math.cos(arg));
        return {
            r: r, Leff: Leff, SR: SR, SRc: SRc, SRcs: SRcs, lim: lim, m: m, e: ecc, regime: SR < SRcs ? 'short' : SR > SRc ? 'long' : 'intermediate',
            euler: out(st.euler), linear: out(st.linear), johnson: out(st.johnson), secant: out(st.secant), comp: out(I.Sy),
            eulerRaw: st.eulerRaw, sigma: sigma, sEdge: sEdge, dY: st.dY, Ap: st.Ap,
            /* the method that fits the slenderness: compression when short, the parabola when intermediate, Euler when long */
            rule: SR < SRcs ? 'comp' : SR > SRc ? 'euler' : 'johnson'
        };
    }

    window.BUCKLING = { T: T, MOUNTS: T.mount, MATS: T.mat, ECC: T.ecc, polyProps: polyProps, secantStress: secantStress, limits: limits, stresses: stresses, solve: solve };
})();
