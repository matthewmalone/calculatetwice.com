/* shells-engine.js – shells of revolution and pressure vessels, by the formulas of Roark's Formulas for Stress and Strain:
   thin cylinders, cones and spheres under membrane loads, thick-walled cylinders and spheres, and thin shells and a
   circular plate loaded at an edge, with the joints between them. Any consistent units. */
(function () {
    'use strict';
    var T = {"mats":[["Structural steel EC 3, EN 10025, Fe 360",7850,210000,360,235,0.3,11.7],["Structural steel EC 3, EN 10025, Fe 430",7850,210000,430,275,0.3,11.7],["Structural steel EC 3, EN 10025, Fe 510",7850,210000,510,355,0.3,11.7],["Structural steel 36 KSI",7850,200000,400,248,0.3,11.7],["Structural steel 50 KSI",7850,200000,450,345,0.3,11.7],["Cast steel",7800,200000,450,250,0.3,11.7],["Cast iron, ordinary",7200,60000,165,100,0.25,8.5],["Cast iron, good grade",7200,120000,210,125,0.25,8.5],["Al Alloy 1100-H14 (99 % Al)",2710,69600,125,115,0.33,22.9],["Al Alloy 2014-T6 (4.4 % Cu)",2800,73100,483,414,0.33,22.9],["Al Alloy 2024-T3",2800,73100,483,345,0.33,22.9],["Al Alloy 6061-T6 (1 % Mg)",2710,68900,310,276,0.33,22.9],["Bronze",8800,100000,200,110,0.34,17.5],["Phosphor Bronze",8700,120000,250,138,0.34,17.5]]};
    var PI = Math.PI;

    /* ══ Thin shells under membrane loads ══
       Inputs in any consistent units: lengths, force, stress = force ÷ length², g (weight density, force ÷ length³),
       m (mass density, force · s² ÷ length⁴), w (rad/s). Each case gives the meridional and circumferential stresses σ1, σ2,
       the change of the radius ΔR, the change of height Δy, and the rotation of the meridian ψ (rad). */
    var THIN = {
        cyl: [
            { id: 'axial', name: 'Axial load, spread around the end' },
            { id: 'radial', name: 'Radial pressure, ends open' },
            { id: 'capped', name: 'Internal or external pressure, ends closed' },
            { id: 'linear', name: 'Radial pressure rising from a free end' },
            { id: 'weight', name: 'Its own weight, hung from the top edge' },
            { id: 'spin', name: 'Spinning about its axis' }],
        cone: [
            { id: 'pressure', name: 'Internal or external pressure' },
            { id: 'liquid', name: 'Filled with liquid' },
            { id: 'weight', name: 'Its own weight, held at the top edge' },
            { id: 'edge', name: 'Load along the shell only, a truncated cone' },
            { id: 'snow', name: 'Load on the projected area, such as snow' },
            { id: 'spin', name: 'Spinning about its axis' }],
        sphere: [
            { id: 'pressure', name: 'Internal or external pressure' },
            { id: 'liquid', name: 'Filled with liquid' },
            { id: 'weight', name: 'Its own weight, held at the edge' },
            { id: 'edge', name: 'Load along the shell only, a band of the sphere' },
            { id: 'snow', name: 'Load on the projected area, such as snow' },
            { id: 'spin', name: 'Spinning about its axis' }]
    };
    /* cylinder of mean radius R and thickness t; y the length (the height from the free end for the rising pressure, l the
       whole length there); p the axial load per length of circumference */
    function thinCyl(c, I) {
        var t = I.t, R = I.R, y = I.y, l = I.l || I.y, E = I.E, nu = I.nu, q = I.q, p = I.p, g = I.g, m = I.m, w = I.w, o;
        switch (c) {
            case 0: o = { s1: p / t, s2: 0, dR: -p * nu * R / (E * t), dy: p * y / (E * t), psi: 0 }; break;
            case 1: o = { s1: 0, s2: q * R / t, dR: q * R * R / (E * t), dy: -q * R * nu * y / (E * t), psi: 0 }; break;
            case 2: o = { s1: q * R / (2 * t), s2: q * R / t, dR: q * R * R / (E * t) * (1 - nu / 2), dy: q * R * y / (E * t) * (0.5 - nu), psi: 0 }; break;
            case 3: o = { s1: 0, s2: q * R / t * (y / l), dR: q * R * R / (E * t) * (y / l), dy: -q * R * nu * y / (2 * E * t) * (y / l), psi: q * R * R / (E * t * l) }; break;
            case 4: o = { s1: g * y, s2: 0, dR: -g * nu * R * y / E, dy: g * y * y / (2 * E), psi: -g * nu * R / E }; break;
            default: o = { s1: 0, s2: m * R * R * w * w, dR: m * R * R * R * w * w / E, dy: -nu * m * R * R * w * w * y / E, psi: 0 };
        }
        o.area = 2 * PI * R * (I.l || y);
        return o;
    }
    /* cone of half angle a (rad); R the radius at the edge, y its height from the apex (or the height of a truncated cone
       of top radius r); d the depth of liquid of weight density gL; P the whole load along the shell; q the pressure, or
       the load on the projected area */
    function thinCone(c, I) {
        var t = I.t, R = I.R, y = I.y, a = I.a, E = I.E, nu = I.nu, q = I.q, g = I.g, m = I.m, w = I.w, d = I.d, gL = I.gL, P = I.P, r = Math.max(I.r || 0, 1e-13);
        var sa = Math.sin(a), ca = Math.cos(a), ta = Math.tan(a), o;
        switch (c) {
            case 0: o = { s1: q * R / (2 * t * ca), s2: q * R / (t * ca), dR: q * R * R / (E * t * ca) * (1 - nu / 2), dy: q * R * R / (4 * E * t * sa) * (1 - 2 * nu - 3 * ta * ta), psi: 3 * q * R * ta / (2 * E * t * ca) }; break;
            case 1:
                if (!(d > 0)) { o = { s1: 0, s2: 0, dR: 0, dy: 0, psi: 0, s1max: 0, s2max: 0 }; break; }      /* empty: no load */
                if (y < d) {
                    o = { s1: gL * y * ta / (2 * t * ca) * (d - 2 * y / 3), s2: y * (d - y) * gL * ta / (t * ca),
                        dR: gL * y * y * ta * ta / (E * t * ca) * (d * (1 - nu / 2) - y * (1 - nu / 3)),
                        dy: gL * y * y * sa / (E * t * Math.pow(ca, 4)) * (d / 4 * (1 - 2 * nu) - y / 9 * (1 - 3 * nu) - sa * sa * (d / 2 * (2 - nu) - y / 3 * (3 - nu))),
                        psi: gL * y * sa * sa / (6 * E * t * Math.pow(ca, 3)) * (9 * d - 16 * y),
                        s1max: 3 * gL * d * d * ta / (16 * t * ca), s2max: gL * d * d * ta / (4 * t * ca) };
                } else {
                    o = { s1: gL * Math.pow(d, 3) * ta / (6 * t * y * ca), s2: 0, dR: -nu * gL * Math.pow(d, 3) * ta * ta / (6 * E * t * ca),
                        dy: gL * Math.pow(d, 3) * sa / (6 * E * t * Math.pow(ca, 4)) * (5 / 6 - nu * (1 - sa * sa) + Math.log(y / d)),
                        psi: -gL * Math.pow(d, 3) * sa * sa / (6 * E * t * Math.pow(ca, 3)) / y };
                }
                break;
            case 2: o = { s1: g * R / (2 * sa * ca), s2: g * R * ta, dR: g * R * R / (E * ca) * (sa - nu / (2 * sa)), dy: g * R * R / (E * ca * ca) * (1 / (4 * sa * sa) - sa * sa),
                psi: 2 * g * R / (E * ca * ca) * (sa * sa * (1 + nu / 2) - (1 + 2 * nu) / 4) }; break;
            case 3: o = { s1: P / (2 * PI * R * t * ca), s2: 0, dR: -nu * P / (2 * PI * E * t * ca), dy: P / (2 * PI * E * t * sa * ca * ca) * Math.log(R / r), psi: -P * sa / (2 * PI * E * R * t * ca * ca) }; break;
            /* Δy from the strains: the stretch along the generator, less the share of the growth of the radius across it,
               Δy = (∫ ε1 ds − ΔR sin α) ÷ cos α */
            case 4: o = { s1: q * R / (2 * t * ca), s2: q * R * sa * sa / (t * ca), dR: q * R * R / (E * t * ca) * (sa * sa - nu / 2),
                dy: q * R * R / (2 * E * t * ca * ca) * (1 / (2 * sa) - 2 * sa * sa * sa), psi: q * R * sa / (2 * E * t * ca * ca) * (4 * sa * sa - 1 - 2 * nu * ca * ca) }; break;
            default: o = { s1: 0, s2: m * R * R * w * w, dR: m * Math.pow(R, 3) * w * w / E, dy: -m * Math.pow(R, 3) * w * w / (E * ca) * (sa + nu / (3 * sa)), psi: m * R * R * w * w * ta / E * (3 + nu) };
        }
        var rr = c === 3 ? r : 0;
        o.area = PI * (R + rr) * (R - rr) / sa;                     /* the slant length (R − r) ÷ sin α, whatever height is given */
        o.h = (R - rr) / ta;                                          /* the height between the edges */
        return o;
    }
    /* sphere of mean radius R2, the edge at the angle th from the axis (rad), a band from th0 for the load along the shell;
       d the depth of liquid in the bowl */
    /* the height change of a bowl of liquid, from the pole up to th: the meridian's stretch R2 ε1 = cos φ du/dφ + sin φ dv/dφ
       solved for v and added up from the pole (v = 0 there), u = R2 sin φ ε2 the growth of the radius, by Gauss–Legendre on
       pieces that end at the liquid surface, where the stresses change their law */
    var GL = [[-0.9602898564975363, 0.1012285362903763], [-0.7966664774136267, 0.2223810344533745], [-0.5255324099163290, 0.3137066458778873], [-0.1834346424956498, 0.3626837833783620],
        [0.1834346424956498, 0.3626837833783620], [0.5255324099163290, 0.3137066458778873], [0.7966664774136267, 0.2223810344533745], [0.9602898564975363, 0.1012285362903763]];
    function bowlRise(I, th) {
        var R2 = I.R2, E = I.E, nu = I.nu, thL = I.d >= 2 * R2 ? PI : Math.acos(1 - I.d / R2), v = 0;
        function u(f) { var o = sphereStress(1, I, f); return R2 * Math.sin(f) * (o.s2 - nu * o.s1) / E; }
        function g(f) { var o = sphereStress(1, I, f), h = 1e-6 * Math.max(f, 1e-3), du = (u(f + h) - u(f - h)) / (2 * h); return (R2 * (o.s1 - nu * o.s2) / E - Math.cos(f) * du) / Math.sin(f); }
        [[0, Math.min(th, thL)], [thL, th]].forEach(function (pc) {
            if (!(pc[1] > pc[0])) { return; }
            for (var k = 0, n = 32; k < n; k++) {
                var a = pc[0] + (pc[1] - pc[0]) * k / n, b = pc[0] + (pc[1] - pc[0]) * (k + 1) / n;
                GL.forEach(function (q) { v += q[1] * (b - a) / 2 * g((a + b) / 2 + q[0] * (b - a) / 2); });
            }
        });
        return v;
    }
    function sphereStress(c, I, th) { var J = {}; for (var k in I) { J[k] = I[k]; } J.th = th; J.noRise = true; return thinSphere(c, J); }
    function thinSphere(c, I) {
        var t = I.t, R2 = I.R2, th = I.th, th0 = Math.max(I.th0 || 0, 1e-9), E = I.E, nu = I.nu, q = I.q, g = I.g, m = I.m, w = I.w, d = I.d, gL = I.gL, P = I.P;
        var s = Math.sin(th), c0 = Math.cos(th), R = R2 * s, y = c === 3 ? R2 * (Math.cos(th0) - c0) : R2 * (1 - c0), o;
        var PL = gL * PI * d * d * (R2 - d / 3);
        switch (c) {
            case 0: o = { s1: q * R2 / (2 * t), s2: q * R2 / (2 * t), dR: q * R2 * R2 / (2 * E * t) * (1 - nu) * s, dR2: q * R2 * R2 / (2 * E * t) * (1 - nu), dy: q * R2 * R2 / (2 * E * t) * (1 - nu) * (1 - c0), psi: 0 }; break;
            case 1:
                if (!(d > 0)) { o = { s1: 0, s2: 0, dR: 0, dy: 0, psi: 0, PL: 0 }; break; }                      /* empty: no load */
                if (y < d) {
                    o = { s1: gL * R2 * R2 / (6 * t) * (3 * d / R2 - 1 + 2 * c0 * c0 / (1 + c0)), s2: gL * R2 * R2 / (6 * t) * (3 * d / R2 - 5 + (3 + 2 * c0) * 2 * c0 / (1 + c0)),
                        dR: gL * Math.pow(R2, 3) * s / (6 * t * E) * (3 * (1 - nu) * d / R2 - 5 + nu + 2 * c0 * ((3 + (2 - nu) * c0) / (1 + c0))),
                        dy: 0, psi: -gL * R2 * R2 / (E * t) * s };
                } else {
                    var s1 = PL / (2 * PI * R2 * t * s * s);
                    o = { s1: s1, s2: -s1, dR: -PL * (1 + nu) / (2 * PI * E * t * s), dy: 0, psi: 0 };
                }
                if (!I.noRise) { o.dy = bowlRise(I, th); }
                o.PL = PL;
                break;
            case 2: o = { s1: g * R2 / (1 + c0), s2: -g * R2 * (1 / (1 + c0) - c0), dR: -g * R2 * R2 * s / E * ((1 + nu) / (1 + c0) - c0), dy: g * R2 * R2 / E * (s * s + (1 + nu) * Math.log(2 / (1 + c0))), psi: -g * R2 / E * (2 + nu) * s }; break;
            case 3: o = { s1: P / (2 * PI * R2 * t * s * s), s2: -P / (2 * PI * R2 * t * s * s), dR: -P * (1 + nu) / (2 * PI * E * t * s), dy: P * (1 + nu) / (2 * PI * E * t) * (Math.log(Math.tan(th / 2)) - Math.log(Math.tan(th0 / 2))), psi: 0 }; break;
            case 4: o = { s1: q * R2 / (2 * t), s2: q * R2 / (2 * t) * Math.cos(2 * th), dR: q * R2 * R2 * s / (2 * E * t) * (Math.cos(2 * th) - nu), dy: q * R2 * R2 / (2 * E * t) * (2 * (1 - Math.pow(c0, 3)) + (1 + nu) * (1 - c0)), psi: -q * R2 / (E * t) * (3 + nu) * s * c0 }; break;
            default: o = { s1: 0, s2: m * R * R * w * w, dR: m * R * R * R * w * w / E, dy: -m * Math.pow(R2, 3) * w * w / E * (1 + nu - nu * c0 - Math.pow(c0, 3)), psi: m * R2 * R2 * w * w * s * c0 / E * (3 + nu) };
        }
        o.R = R; o.y = y; o.area = 2 * PI * R2 * y;
        return o;
    }

    /* ══ Thick walls: a the outer and b the inner radius, r the radius looked at, L the length of a cylinder, q the pressure.
       σ1 along the axis (meridional), σ2 round (circumferential), σ3 radial; Δa, Δb the changes of the radii, ΔL of the
       length ══ */
    var THICK = [
        { id: 'cylIn', name: 'Cylinder, internal pressure, ends open', sphere: false, inner: true },
        { id: 'cylInCap', name: 'Cylinder, internal pressure, ends closed', sphere: false, inner: true },
        { id: 'cylOut', name: 'Cylinder, external pressure, ends open', sphere: false, inner: false },
        { id: 'cylOutCap', name: 'Cylinder, external pressure, ends closed', sphere: false, inner: false },
        { id: 'sphIn', name: 'Sphere, internal pressure', sphere: true, inner: true },
        { id: 'sphOut', name: 'Sphere, external pressure', sphere: true, inner: false }];
    function thick(c, I) {
        var a = I.a, b = I.b, r = Math.min(Math.max(I.r, b), a), q = I.q, E = I.E, nu = I.nu, L = I.L, a2 = a * a, b2 = b * b, r2 = r * r, k = a2 - b2, a3 = a * a * a, b3 = b * b * b, r3 = r * r * r, k3 = a3 - b3, o;
        switch (c) {
            case 0: o = { s1: 0, s2: q * b2 * (a2 + r2) / (r2 * k), s3: -q * b2 * (a2 - r2) / (r2 * k), da: q / E * 2 * a * b2 / k, db: q * b / E * ((a2 + b2) / k + nu), dL: -q * nu * L / E * 2 * b2 / k,
                s1max: 0, s2max: q * (a2 + b2) / k, s3max: -q, tmax: q * a2 / k }; break;
            case 1: o = { s1: q * b2 / k, s2: q * b2 * (a2 + r2) / (r2 * k), s3: -q * b2 * (a2 - r2) / (r2 * k), da: q * a / E * b2 * (2 - nu) / k, db: q * b / E * (a2 * (1 + nu) + b2 * (1 - 2 * nu)) / k, dL: q * L / E * b2 * (1 - 2 * nu) / k,
                s1max: q * b2 / k, s2max: q * (a2 + b2) / k, s3max: -q, tmax: q * a2 / k }; break;
            case 2: o = { s1: 0, s2: -q * a2 * (b2 + r2) / (r2 * k), s3: -q * a2 * (r2 - b2) / (r2 * k), da: -q * a / E * ((a2 + b2) / k - nu), db: -q / E * 2 * a2 * b / k, dL: q * nu * L / E * 2 * a2 / k,
                s1max: 0, s2max: -q * 2 * a2 / k, s3max: -q, tmax: q * a2 / k }; break;
            case 3: o = { s1: -q * a2 / k, s2: -q * a2 * (b2 + r2) / (r2 * k), s3: -q * a2 * (r2 - b2) / (r2 * k), da: -q * a / E * (a2 * (1 - 2 * nu) + b2 * (1 + nu)) / k, db: -q * b / E * a2 * (2 - nu) / k, dL: -q * L / E * a2 * (1 - 2 * nu) / k,
                s1max: -q * a2 / k, s2max: -q * 2 * a2 / k, s3max: -q, tmax: q * a2 / k }; break;
            case 4: o = { s1: q * b3 / (2 * r3) * (a3 + 2 * r3) / k3, s3: -q * b3 / r3 * (a3 - r3) / k3, da: q * a / E * 3 * (1 - nu) * b3 / (2 * k3), db: q * b / E * ((1 - nu) * (a3 + 2 * b3) / (2 * k3) + nu), dL: 0,
                s1max: q / 2 * (a3 + 2 * b3) / k3, s3max: -q, tmax: q * 3 * a3 / (4 * k3) }; o.s2 = o.s1; o.s2max = o.s1max; break;
            default: o = { s1: -q * a3 / (2 * r3) * (b3 + 2 * r3) / k3, s3: -q * a3 / r3 * (r3 - b3) / k3, da: -q * a / E * ((1 - nu) * (b3 + 2 * a3) / (2 * k3) - nu), db: -q * b / E * 3 * (1 - nu) * a3 / (2 * k3), dL: 0,
                s1max: -q * 3 * a3 / (2 * k3), s3max: -q, tmax: q * 3 * a3 / (4 * k3) }; o.s2 = o.s1; o.s2max = o.s1max;
        }
        o.r = r;
        o.vol = THICK[c].sphere ? 4 / 3 * PI * k3 : PI * k * L;
        return o;
    }

    /* ══ Shells loaded at an edge (Roark, tables for long cylinders, spherical and conical shells, and circular plates) ══
       Each part takes the pressure q, the axial load p per length of edge circumference (cylinder) or the axial load P in
       all (sphere, cone), and the edge shear V0 and moment M0 per length of edge. At a place along the meridian it gives,
       for each load and summed: the shear V, the meridional and circumferential moments M1, M2, the slope ψ, the change of
       radius ΔR, the membrane stresses σ1, σ2 and the bending stresses σ1', σ2' (on the outer face), and τ. ── */
    var EDGE = [
        { id: 'cyl', name: 'Cylinder' }, { id: 'sphere', name: 'Sphere' }, { id: 'cone', name: 'Cone' }, { id: 'plate', name: 'Circular plate' }];
    function zero() { return { V: 0, M1: 0, M2: 0, psi: 0, dR: 0, s1: 0, s2: 0, b1: 0, b2: 0, tau: 0 }; }
    function addTo(s, o) { for (var k in s) { if (o[k] !== undefined) { s[k] += o[k]; } } }
    function sum(cols) { var s = zero(); cols.forEach(function (c) { addTo(s, c); }); return s; }

    /* long cylinder: R mean radius, t, x from the edge */
    function edgeCyl(I, x) {
        var E = I.E, nu = I.nu, R = I.R, t = I.t, Rl = R;
        var lam = Math.pow(3 * (1 - nu * nu) / (Rl * Rl * t * t), 0.25), D = E * t * t * t / (12 * (1 - nu * nu));
        var e = Math.exp(-lam * x), cs = Math.cos(lam * x), sn = Math.sin(lam * x), V0 = I.V0, M0 = I.M0;
        var q = zero(), p = zero(), v = zero(), m = zero();
        q.dR = I.q * R * R / (E * t); q.s2 = I.q * R / t;
        p.dR = -I.p * nu * R / (E * t); p.s1 = I.p / t;
        v.V = -V0 * e * (cs - sn); v.M1 = -V0 / lam * e * sn; v.psi = -V0 / (2 * D * lam * lam) * e * (cs + sn); v.dR = -V0 / (2 * D * lam * lam * lam) * e * cs;
        m.V = -2 * M0 * lam * e * sn; m.M1 = M0 * e * (cs + sn); m.psi = M0 / (D * lam) * e * cs; m.dR = -M0 / (2 * D * lam * lam) * e * (sn - cs);
        [v, m].forEach(function (o) { o.s2 = o.dR * E / Rl; o.M2 = nu * o.M1; o.b1 = -6 * o.M1 / (t * t); o.b2 = nu * o.b1; o.tau = o.V / t; });
        return { cols: [q, p, v, m], s: sum([q, p, v, m]), lam: lam, D: D, long: 6 / lam };
    }

    /* the axial force that the pressure puts on a closed end, on its inner face: for the cylinder per length of the mean
       circumference, for the sphere and the cone in all */
    function pFromQ(type, I) {
        if (type === 'cyl') { return PI * Math.pow(I.R - I.t / 2, 2) * I.q / (2 * PI * I.R); }
        if (type === 'sphere') { return PI * I.q * Math.pow(I.R - I.t / (2 * Math.sin(I.phi)), 2); }
        if (type === 'cone') { return PI * I.q * Math.pow(I.R - I.t / (2 * Math.cos(I.a)), 2); }
        return 0;
    }

    /* spherical shell: R2 its radius, phi the angle of the edge from the axis (rad), w the angle from the edge; P the
       axial load in all on the edge, with the edge force that holds the pressure on the closed end */
    function edgeSphere(I, w) {
        var E = I.E, nu = I.nu, t = I.t, R2 = I.R2, phi = I.phi, R = R2 * Math.sin(phi), q0 = I.q;
        var beta = Math.pow(3 * (1 - nu * nu) * Math.pow(R2 / t, 2), 0.25), f = phi - w, sf = Math.sin(f), ct = Math.cos(f) / sf;
        var K1 = 1 - (1 - 2 * nu) / (2 * beta) * ct, K2 = 1 - (1 + 2 * nu) / (2 * beta) * ct, K3 = Math.exp(-beta * w) / Math.sqrt(sf);
        var K1A = 1 - (1 - 2 * nu) / (2 * beta) / Math.tan(phi);
        var Pc = -PI * q0 * Math.pow(R - t / (2 * Math.sin(phi)), 2);
        var q = zero(), p = zero(), v = zero(), m = zero();
        var cnt = { dR: -Pc * (1 + nu) / (2 * PI * E * t * sf), s1: Pc / (2 * PI * R2 * t * sf * sf) };
        q.dR = q0 * R2 * R2 / (2 * E * t) * (1 - nu) * sf + cnt.dR; q.s1 = q0 * R2 / (2 * t) + cnt.s1; q.s2 = q0 * R2 / (2 * t) - cnt.s1;
        p.dR = -I.P * (1 + nu) / (2 * PI * E * t * sf); p.s1 = I.P / (2 * PI * R2 * t * sf * sf); p.s2 = -p.s1;
        function load(o, C, ps) {
            var a = beta * w + ps, ca = Math.cos(a), sa = Math.sin(a);
            o.V = -C * K3 * sa;
            o.M1 = C * R2 * K3 / (2 * beta) * (K1 * ca + sa);
            o.M2 = C * R2 * K3 / (2 * beta) * (nu * sa + (2 - (1 - nu / 2) * (K1 + K2)) * ca);
            o.psi = C * 2 * beta * beta * K3 / (E * t) * ca;
            o.dR = C * R2 * beta * K3 * sf / (E * t) * (ca - K2 * sa);
            o.s1 = -C * K3 * ct / t * sa;
            o.s2 = C * beta * K3 / (2 * t) * (2 * ca - (K1 + K2) * sa);
            o.b1 = -6 * o.M1 / (t * t); o.b2 = -6 * o.M2 / (t * t); o.tau = o.V / t;
        }
        var Vn = -I.V0, Kc = K1A;
        load(v, Vn * Math.pow(Math.sin(phi), 1.5) * Math.sqrt(1 + Kc * Kc) / Kc, Math.atan(-Kc));
        load(m, I.M0 * 2 * beta * Math.sqrt(Math.sin(phi)) / (R2 * Kc), 0);
        return { cols: [q, p, v, m], s: sum([q, p, v, m]), beta: beta, R: R, wMax: (phi * 180 / PI > 20 ? phi * 180 / PI - 10 : phi * 180 / PI < 10 ? 0.8 * phi * 180 / PI : 10) * PI / 180 };
    }

    /* conical shell: R the radius at the edge, a the half angle (rad), x along the axis from the edge toward the apex */
    function edgeCone(I, x) {
        var E = I.E, nu = I.nu, t = I.t, RA = I.R, al = Math.max(I.a, 1e-9), q0 = I.q, sa = Math.sin(al), ca = Math.cos(al), ta = Math.tan(al);
        var R = RA - x * ta, r2 = Math.SQRT2;
        function kOf(r) { return 2 / sa * Math.pow(12 * (1 - nu * nu) * r * r * ca * ca / (t * t), 0.25); }
        /* the edge functions L, M, S and F of a long conical shell (asymptotic in k) */
        function edgeFunctions(k) { return { L: 1 - 1.326 / k - 0.218 / Math.pow(k, 3) - 0.317 / Math.pow(k, 4), M: 1.326 / k - 0.82 / (k * k) - 0.218 / Math.pow(k, 3), S: 1 - 1.679 / k + 1.233 / Math.pow(k, 3) + 0.759 / Math.pow(k, 4), F: 1.679 / k - 3.633 / (k * k) + 1.233 / Math.pow(k, 3) }; }
        var kA = kOf(RA), k = kOf(R), A = edgeFunctions(kA), B = edgeFunctions(k), mu = Math.abs((kA - k) / r2), beta = Math.sqrt(12 * (1 - nu * nu));
        var C1A = A.L * (A.S - A.F) + A.M * (A.S + A.F) + 2 * r2 * nu / kA * (A.L * A.L + A.M * A.M);
        var F1 = B.M * A.L - B.L * A.M, F2 = B.L * A.L + B.M * A.M, F3 = B.F * A.S - B.S * A.F, F4 = B.S * A.S + B.F * A.F;
        var F5 = B.L * (A.S - A.F) + B.M * (A.S + A.F), F6 = B.L * (A.S + A.F) - B.M * (A.S - A.F), F7 = B.S * (A.L - A.M) + B.F * (A.L + A.M), F8 = B.S * (A.L + A.M) - B.F * (A.L - A.M);
        var F9 = F5 + 2 * r2 * nu / kA * F2, F10 = F6 - 2 * r2 * nu / kA * F1, F11 = F4 + r2 * nu / kA * F8, F12 = F3 + r2 * nu / kA * F7;
        var Pc = -PI * q0 * Math.pow(RA - t / (2 * ca), 2);
        var q = zero(), p = zero(), v = zero(), m = zero(), ex = Math.exp(-mu), cm = Math.cos(mu), sm = Math.sin(mu);
        var N1c = Pc / (2 * PI * R * ca);
        q.dR = q0 * R * R / (E * t * ca) * (1 - nu / 2) - nu * Pc / (2 * PI * E * t * ca); q.psi = 3 * q0 * R * ta / (2 * E * t * ca) - Pc * sa / (2 * PI * E * R * t * ca * ca);
        q.s1 = (q0 * R / (2 * ca) + N1c) / t; q.s2 = q0 * R / ca / t;
        p.dR = -nu * I.P / (2 * PI * E * t * ca); p.psi = -I.P * sa / (2 * PI * E * R * t * ca * ca); p.s1 = I.P / (2 * PI * R * ca) / t;
        var Vn = -I.V0, M0 = I.M0, kr = kA / k;
        /* the edge shear */
        var N1v = Vn * sa * Math.pow(kr, 2.5) * ex / C1A * (F9 * cm - F10 * sm);
        v.s1 = N1v / t; v.V = N1v / ta;
        v.s2 = Vn * sa * Math.pow(kr, 1.5) * kA / r2 * ex / C1A * (F11 * cm + F12 * sm) / t;
        v.M1 = Vn * sa * Math.pow(kr, 1.5) * kA * t / (r2 * beta) * ex / C1A * (-(F12 - r2 * nu / k * F10) * cm + (F11 + r2 * nu / k * F9) * sm);
        v.M2 = Vn * sa * Math.pow(kr, 1.5) * kA * t / (r2 * beta) * ex / C1A * (-(nu * F12 - r2 / k * F10) * cm + (nu * F11 + r2 / k * F9) * sm);   /* ν multiplied through, so it holds at ν = 0 */
        v.psi = Vn * RA * beta / (E * t * t) * Math.sqrt(kr) * ex / C1A * (F10 * cm + F9 * sm);
        v.dR = Vn * R / (E * t) * sa * Math.pow(kr, 1.5) * kA / r2 * ex / C1A * ((F11 - r2 * nu / k * F9) * cm + (F12 + r2 * nu / k * F10) * sm);
        /* the edge moment */
        var N1m = M0 * Math.pow(kr, 2.5) * 2 * r2 * beta / (t * kA) * ex / C1A * (F1 * cm - F2 * sm);
        m.s1 = N1m / t; m.V = N1m / ta;
        m.s2 = M0 * Math.pow(kr, 1.5) * beta / t * ex / C1A * (F7 * cm - F8 * sm) / t;
        m.M1 = M0 * Math.pow(kr, 1.5) * ex / C1A * ((F8 + 2 * r2 * nu / k * F2) * cm + (F7 + 2 * r2 * nu / k * F1) * sm);
        m.M2 = M0 * Math.pow(kr, 1.5) * ex / C1A * ((nu * F8 + 2 * r2 / k * F2) * cm + (nu * F7 + 2 * r2 / k * F1) * sm);
        m.psi = M0 * Math.sqrt(kr) * 2 * r2 * beta * beta * RA / (E * t * t * t * kA * sa) * ex / C1A * (F2 * cm + F1 * sm);
        m.dR = M0 * Math.pow(kr, 1.5) * beta * R / (E * t * t) * ex / C1A * ((F7 - 2 * r2 * nu / k * F1) * cm - (F8 - 2 * r2 * nu / k * F2) * sm);
        [v, m].forEach(function (o) { o.b1 = -6 * o.M1 / (t * t); o.b2 = -6 * o.M2 / (t * t); o.tau = o.V / t; });
        /* the solution holds while k stays above about 4√2 more than at the edge allows: the length it reaches */
        var kl = kA > 0 ? kA - 4 * r2 : kA + 4 * r2, Rlim = Math.sqrt(Math.pow(kl, 4) * Math.pow(sa, 4) * t * t / (ca * ca) / (16 * 12 * (1 - nu * nu)));
        return { cols: [q, p, v, m], s: sum([q, p, v, m]), kA: kA, R: R, xMax: Math.abs((RA - Rlim) / ta), xApex: RA / ta };
    }

    /* solid circular plate of radius a, held at its rim against moving along the axis (the shell's wall), under the
       pressure q, the edge moment M0 and the radial edge force V0 in its plane; r from the centre. The slope and the
       change of radius at the rim join it to a shell */
    function edgePlate(I, r) {
        var E = I.E, nu = I.nu, a = I.R, t = I.t, D = E * t * t * t / (12 * (1 - nu * nu)), q0 = I.q, M0 = I.M0;
        var q = zero(), m = zero(), v = zero(), p = zero();
        q.y = -q0 / (64 * D) * (a * a - r * r) * ((5 + nu) / (1 + nu) * a * a - r * r);
        q.psi = q0 * r / (16 * D) * ((3 + nu) / (1 + nu) * a * a - r * r);
        q.M1 = q0 / 16 * (3 + nu) * (a * a - r * r); q.M2 = q0 / 16 * (a * a * (3 + nu) - r * r * (1 + 3 * nu)); q.V = -q0 * r / 2;
        m.y = M0 * (a * a - r * r) / (2 * D * (1 + nu)); m.psi = -M0 * r / (D * (1 + nu)); m.M1 = -M0; m.M2 = -M0; m.V = 0;
        v.dR = -I.V0 * r * (1 - nu) / (E * t); v.s1 = -I.V0 / t; v.s2 = -I.V0 / t;
        [q, m].forEach(function (o) { o.b1 = 6 * o.M1 / (t * t); o.b2 = 6 * o.M2 / (t * t); o.tau = o.V / t; });
        var s = sum([q, p, v, m]); s.y = (q.y || 0) + (m.y || 0);
        return { cols: [q, p, v, m], s: s, D: D };
    }
    function edge(type, I, pos) {
        return type === 'cyl' ? edgeCyl(I, pos) : type === 'sphere' ? edgeSphere(I, pos) : type === 'cone' ? edgeCone(I, pos) : edgePlate(I, pos);
    }

    /* ══ Joints. Two parts meet at a circle; the shear X1 and moment X2 there are found so both parts move out and turn
       alike. A part whose meridian is not parallel to the axis takes an extra edge shear that balances the radial part of
       its axial load. 'fixed' is a rigid support ══ */
    var JOINTS = [
        { id: 'cyl', name: 'Cylinder with loads at its edge', a: 'cyl', b: null },
        { id: 'sphere', name: 'Sphere with loads at its edge', a: 'sphere', b: null },
        { id: 'cone', name: 'Cone with loads at its edge', a: 'cone', b: null },
        { id: 'plate', name: 'Circular plate with loads at its edge', a: 'plate', b: null },
        { id: 'cyl-cyl', name: 'Cylinder joined to a cylinder of another thickness', a: 'cyl', b: 'cyl' },
        { id: 'cyl-fixed', name: 'Cylinder held at its edge', a: 'cyl', b: 'fixed' },
        { id: 'cyl-ring', name: 'Cylinder under a ring load, away from its ends', a: 'cyl', b: 'ring' },
        { id: 'cyl-cone', name: 'Cylinder joined to a cone', a: 'cyl', b: 'cone' },
        { id: 'cyl-plate', name: 'Cylinder closed by a flat plate', a: 'cyl', b: 'plate' },
        { id: 'cyl-sphere', name: 'Cylinder closed by a spherical head', a: 'cyl', b: 'sphere' },
        { id: 'sphere-sphere', name: 'Sphere joined to a sphere', a: 'sphere', b: 'sphere' },
        { id: 'sphere-cone', name: 'Sphere joined to a cone', a: 'sphere', b: 'cone' },
        { id: 'sphere-fixed', name: 'Sphere held at its edge', a: 'sphere', b: 'fixed' },
        { id: 'sphere-plate', name: 'Sphere closed by a flat plate', a: 'sphere', b: 'plate' },
        { id: 'cone-cone', name: 'Cone joined to a cone', a: 'cone', b: 'cone' },
        { id: 'cone-fixed', name: 'Cone held at its edge', a: 'cone', b: 'fixed' },
        { id: 'cone-plate', name: 'Cone closed by a flat plate', a: 'cone', b: 'plate' }];
    /* the axial load of part A per length of circumference at the joint radius */
    function pLine(type, I) { return type === 'cyl' ? I.p : I.P / (2 * PI * I.R); }
    /* the extra edge shear a sphere or cone takes from the axial load, so its meridian force has no radial part left over */
    function shift(type, I, pl) { return type === 'sphere' ? -pl / Math.tan(PI - I.phi) : type === 'cone' ? pl * Math.tan(I.a) : 0; }
    /* j: index in JOINTS; A, B: the parts' inputs (geometry, material, q, p or P); ring: the ring load per length for
       'cyl-ring'. Returns the edge loads of both parts and their responses at the joint */
    function joint(j, A, B, opt) {
        var J = JOINTS[j], ta = J.a, tb = J.b;
        A = Object.assign({}, A); B = B ? Object.assign({}, B) : null;
        if (!tb) { return { A: A, B: null, X: [A.V0, A.M0] }; }
        var pl = pLine(ta, A);
        if (B && tb !== 'fixed' && tb !== 'ring') {
            B.q = A.q;
            if (tb === 'cyl') { B.R = A.R; B.p = pl; }
            if (tb === 'sphere') { B.R = A.R; B.R2 = A.R / Math.sin(B.phi); B.P = pl * 2 * PI * A.R; }
            if (tb === 'cone') { B.R = A.R; B.P = pl * 2 * PI * A.R; }
            if (tb === 'plate') { B.R = ta === 'cyl' ? A.R + A.t / 2 : A.R; }
        }
        var sa = shift(ta, A, pl), sb = tb === 'cyl' || tb === 'plate' ? 0 : tb === 'sphere' || tb === 'cone' ? shift(tb, B, pl) : 0;
        function setX(X1, X2) {
            A.V0 = (ta === 'cyl' ? X1 : ta === 'sphere' ? X1 + sa : X1 + sa); A.M0 = X2;
            if (ta === 'cyl' && tb === 'ring') { A.V0 = opt.ring / 2; A.M0 = X1; }
            if (!B) { return; }
            if (tb === 'cyl') { B.V0 = -X1; B.M0 = X2; }
            if (tb === 'sphere') { B.V0 = -X1 + sb; B.M0 = X2; }
            if (tb === 'cone') { B.V0 = -X1 + sb; B.M0 = X2; }
            if (tb === 'plate') { B.V0 = -X1 - sa; B.M0 = X2; }
        }
        function at0(type, I) { return edge(type, I, type === 'plate' ? I.R : 0).s; }
        function res(X1, X2) {
            setX(X1, X2);
            var a = at0(ta, A);
            if (tb === 'fixed') { return [a.dR, a.psi]; }
            if (tb === 'ring') { return [a.psi, 0]; }
            var b = at0(tb, B);
            return tb === 'plate' ? [a.dR - b.dR, a.psi - b.psi] : [a.dR - b.dR, a.psi + b.psi];
        }
        var r0 = res(0, 0), r1 = res(1, 0), r2 = res(0, 1), X;
        if (tb === 'ring') { X = [-r0[0] / (r1[0] - r0[0]), 0]; }
        else {
            var a11 = r1[0] - r0[0], a12 = r2[0] - r0[0], a21 = r1[1] - r0[1], a22 = r2[1] - r0[1], det = a11 * a22 - a12 * a21;
            X = [(-r0[0] * a22 + r0[1] * a12) / det, (-a11 * r0[1] + a21 * r0[0]) / det];
        }
        setX(X[0], X[1]);
        var out = { A: A, B: tb === 'fixed' || tb === 'ring' ? null : B, X: X, res: res(X[0], X[1]) };
        setX(X[0], X[1]);
        return out;
    }

    window.SHELLS = { T: T, MATS: T.mats, THIN: THIN, THICK: THICK, thinCyl: thinCyl, thinCone: thinCone, thinSphere: thinSphere, thick: thick,
        EDGE: typeof EDGE !== 'undefined' ? EDGE : null, edge: typeof edge !== 'undefined' ? edge : null, JOINTS: typeof JOINTS !== 'undefined' ? JOINTS : null, joint: typeof joint !== 'undefined' ? joint : null };
})();
