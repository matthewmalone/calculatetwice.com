/* bearing-draw.js – a rolling bearing cut through its axis, drawn to its sizes: the rings, the balls or rollers in their typical proportions, seals and shields,
   a matched pair as two bearings, and the bore, outside diameter and width. RBDRAW.half draws one half for other pages. Shared code: calc-core.js. */
(function () {
    'use strict';
    var C = window.CORE, PI = Math.PI;
    function f(v) { v = +v; return isFinite(v) ? +v.toFixed(1) : 0; }   /* a value off the page (from inputs that make no sense) draws at nought, never as NaN */
    function Pen() { this.s = ''; }
    Pen.prototype.add = function (t) { this.s += t; };
    Pen.prototype.line = function (x1, y1, x2, y2, cls) { this.s += '<line x1="' + f(x1) + '" y1="' + f(y1) + '" x2="' + f(x2) + '" y2="' + f(y2) + '" class="' + cls + '"/>'; };
    Pen.prototype.poly = function (pts, cls) { this.s += '<polygon points="' + pts.map(function (p) { return f(p[0]) + ',' + f(p[1]); }).join(' ') + '" class="' + cls + '"/>'; };
    Pen.prototype.path = function (d, cls) { this.s += '<path d="' + d + '" class="' + cls + '"/>'; };
    Pen.prototype.circle = function (x, y, r, cls) { this.s += '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(Math.max(0, r)) + '" class="' + cls + '"/>'; };
    Pen.prototype.text = function (x, y, t, cls, anchor) { this.s += '<text x="' + f(x) + '" y="' + f(y) + '" class="' + cls + '"' + (anchor ? ' text-anchor="' + anchor + '"' : '') + '>' + C.esc(t) + '</text>'; };
    Pen.prototype.head = function (x, y, ang, cls, s) { if (cls === 'bs-dimhead') { window.CORE.slash(this, x, y, ang); return; } s = s || 6; this.poly([[x, y], [x - s * Math.cos(ang - 0.42), y - s * Math.sin(ang - 0.42)], [x - s * Math.cos(ang + 0.42), y - s * Math.sin(ang + 0.42)]], cls); };

    /* the kind of bearing from its type and design names */
    function kindOf(tn, dn) {
        var t = (tn + ' ' + (dn || '')).toLowerCase();
        if (/spherical roller thrust/.test(t)) { return 'sphthrust'; }
        if (/cylindrical roller thrust/.test(t)) { return 'cylthrust'; }
        if (/needle roller thrust/.test(t)) { return 'needlethrust'; }
        if (/thrust ball/.test(t)) { return /double direction/.test(t) ? 'ballthrust2' : 'ballthrust'; }
        if (/self-aligning ball/.test(t)) { return 'selfalign'; }
        if (/tapered roller|taper roller/.test(t)) { return 'taper'; }
        if (/toroidal/.test(t)) { return 'toroidal'; }
        if (/spherical roller/.test(t)) { return 'spherical'; }
        if (/needle/.test(t)) { return /without inner ring/.test(t) ? 'needle0' : 'needle'; }
        if (/cylindrical roller/.test(t)) { return /double row/.test(t) ? 'cyl2' : 'cyl'; }
        if (/self-aligning/.test(t)) { return 'selfalign'; }
        if (/four-point/.test(t)) { return 'fourpoint'; }
        if (/angular contact|spindle/.test(t)) { return /double row/.test(t) ? 'angular2' : 'angular'; }
        return /double row/.test(t) ? 'ball2' : 'ball';
    }
    /* a rectangle [u0, u1] × [r0, r1] cut by a line through p along e, keeping the side where (q − p) × e has the sign sg */
    function clipBox(u0, u1, r0, r1, p, e, sg) {
        var poly = [[u0, r0], [u1, r0], [u1, r1], [u0, r1]], out = [], i;
        function side(q) { return sg * ((q[0] - p[0]) * e[1] - (q[1] - p[1]) * e[0]); }
        for (i = 0; i < poly.length; i++) {
            var A = poly[i], Bq = poly[(i + 1) % poly.length], sa = side(A), sb = side(Bq);
            if (sa >= 0) { out.push(A); }
            if ((sa >= 0) !== (sb >= 0)) { var t = sa / (sa - sb); out.push([A[0] + (Bq[0] - A[0]) * t, A[1] + (Bq[1] - A[1]) * t]); }
        }
        return out;
    }
    /* points on a circle centred (cu, cr) of radius R, from angle a0 to a1 (radians, r up) */
    function arcPts(cu, cr, R, a0, a1, n) { var out = []; for (var i = 0; i <= n; i++) { var a = a0 + (a1 - a0) * i / n; out.push([cu + R * Math.cos(a), cr + R * Math.sin(a)]); } return out; }
    /* one half of a bearing. P the pen, k the kind, o: d, D, B, tn, dn, F and E (raceway diameters, or null for the typical proportions), snap [u0, u1, r] (a snap ring
       groove in the outer ring) and cls { ring, roll } (or null). X(u) places the axis, u from 0 to B, and Y(r) the radius r. s is the scale */
    function half(P, k, o, X, Y, s) {
        var d = o.d, D = o.D, B = o.B, thrust = /thrust/.test(k), RING = o.cls ? o.cls.ring : 'rb-ring', ROLL = o.cls ? o.cls.roll : 'rb-roll';
        function rect(u0, u1, r0, r1, cls) { P.poly([[X(u0), Y(r0)], [X(u1), Y(r0)], [X(u1), Y(r1)], [X(u0), Y(r1)]], cls); }
        function polyU(pts, cls) { P.poly(pts.map(function (p) { return [X(p[0]), Y(p[1])]; }), cls); }
        var ri = d / 2, ro = D / 2, h = ro - ri, rm = o.F ? (o.F + o.E) / 4 : (ri + ro) / 2, De = o.F ? (o.E - o.F) / 2 : null, cf = Math.min(0.06 * h, 0.05 * B);
        if (thrust) {
            /* the washers stacked along the axis: shaft washer at u = 0, housing washer at u = B */
            var gw = h * 0.05;
            if (k === 'ballthrust' || k === 'ballthrust2') {
                var two2 = k === 'ballthrust2', Dt = Math.min(two2 ? B * 0.34 : B * 0.58, h * 0.46), gd = Dt * 0.18, Rt = Dt * 0.53;
                var rest = B - (two2 ? 2 : 1) * (Dt - 2 * gd), tw1 = two2 ? rest * 0.3 : rest / 2, tc = two2 ? rest * 0.4 : 0;
                var centres = two2 ? [tw1 - gd + Dt / 2, B - tw1 + gd - Dt / 2] : [tw1 - gd + Dt / 2];
                /* a washer from u0 to u1 between radii, with a groove cut in each face that meets a ball */
                function washer(u0, u1, r0, r1, faces) {
                    var pts = [[u0, r0], [u1, r0]];
                    if (faces.right !== undefined) { var c1 = faces.right, a1 = Math.acos(Math.min(1, (u1 - c1) / Rt)); pts.push([u1, rm - Rt * Math.sin(a1)]); pts = pts.concat(arcPts(c1, rm, Rt, PI + a1, PI - a1, 12).map(function (q) { return q; }).reverse().reverse()); pts.push([u1, rm + Rt * Math.sin(a1)]); }
                    pts.push([u1, r1], [u0, r1]);
                    if (faces.left !== undefined) { var c0 = faces.left, a0 = Math.acos(Math.min(1, (c0 - u0) / Rt)); pts.push([u0, rm + Rt * Math.sin(a0)]); pts = pts.concat(arcPts(c0, rm, Rt, a0, -a0, 12)); pts.push([u0, rm - Rt * Math.sin(a0)]); }
                    polyU(pts, RING);
                }
                if (two2) {
                    washer(0, tw1, ri + gw * 2, ro, { right: centres[0] });
                    washer(B / 2 - tc / 2, B / 2 + tc / 2, ri, ro - gw * 2, { left: centres[0], right: centres[1] });
                    washer(B - tw1, B, ri + gw * 2, ro, { left: centres[1] });
                } else {
                    washer(0, tw1, ri, ro - gw, { right: centres[0] });
                    washer(B - tw1, B, ri + gw, ro, { left: centres[0] });
                }
                centres.forEach(function (u) { P.circle(X(u), Y(rm), Dt / 2 * s, ROLL); });
            } else if (k === 'sphthrust') {
                /* the rollers lean 45°, the load line through them from the housing washer (outer, at B) to the shaft
                   washer (inner, at 0); each washer is cut by the line of the roller side that it carries */
                var Lq = h * 0.5, Dq = h * 0.24, cq = [B * 0.5, rm], nq = [Math.SQRT1_2, Math.SQRT1_2], eq = [Math.SQRT1_2, -Math.SQRT1_2];
                function pt(t, off) { return [cq[0] + t * eq[0] + off * nq[0], cq[1] + t * eq[1] + off * nq[1]]; }
                var hs = pt(0, Dq / 2), ss = pt(0, -Dq / 2);
                polyU(clipBox(B * 0.3, B, rm - 0.22 * h, ro, hs, eq, -1), RING);
                polyU(clipBox(0, B * 0.7, ri, rm + 0.24 * h, ss, eq, 1), RING);
                var rp = [], bulge = Dq * 0.1, j2;
                for (j2 = 0; j2 <= 10; j2++) { var v = -Lq / 2 + Lq * j2 / 10, w = Dq / 2 + bulge * (1 - Math.pow(2 * v / Lq, 2)) - bulge; rp.push(pt(v, w)); }
                for (j2 = 10; j2 >= 0; j2--) { var v2 = -Lq / 2 + Lq * j2 / 10, w2 = Dq / 2 + bulge * (1 - Math.pow(2 * v2 / Lq, 2)) - bulge; rp.push(pt(v2, -w2)); }
                polyU(rp, ROLL);
            } else {
                var tw = B * 0.3, wr = k === 'needlethrust' ? Math.min(B - 2 * tw, h * 0.18) : (B - 2 * tw);
                rect(0, tw, ri, ro - gw, RING); rect(B - tw, B, ri + gw, ro, RING);
                rect(tw, B - tw, rm - h * 0.32, rm + h * 0.32, ROLL);
                void wr;
            }
            return;
        }
        /* the faces of a ring towards the housing and towards the shaft, with their corners broken */
        function top(u0, u1) { return [[u0, ro - cf], [u0 + cf, ro]].concat(o.snap ? [[o.snap[0], ro], [o.snap[0], o.snap[2]], [o.snap[1], o.snap[2]], [o.snap[1], ro]] : [], [[u1 - cf, ro], [u1, ro - cf]]); }
        function low() { return [[0, bore(0) + cf], [cf, bore(cf)], [B - cf, bore(B - cf)], [B, bore(B) + cf]]; }
        var Dw = De || Math.min(h * 0.55, B * 0.62), shO = rm + Dw * 0.3, shI = rm - Dw * 0.3, two = /2$|selfalign|spherical/.test(k);
        var tl = (o.tn + ' ' + (o.dn || '')).toLowerCase(), ext = /extended inner ring/.test(tl), kb = /tapered bore/.test(tl);
        var Cw = ext ? Math.min(B, Math.max(0.9 * h, B * 0.3)) : B, uL = (B - Cw) / 2, uR = uL + Cw, Bc = B / 2;
        /* the bore of the inner ring: plain, or tapered 1:12 on the diameter */
        function bore(u) { return kb ? ri + (u / B) * B / 24 : ri; }
        if (/ball|angular|fourpoint|selfalign/.test(k)) {
            var Rg, lo, li, us, ang = /angular/.test(k);
            if (k === 'selfalign') {
                /* two rows on a sphere centred on the axis: the outer race is that sphere, so the rings can tilt */
                Dw = Math.min(h * 0.46, Cw * 0.44);
                var sp = Math.max(Dw * 0.53, Math.min(rm * Math.tan(12 * PI / 180), Cw / 2 - Dw / 2 - 0.03 * Cw));
                us = [Bc - sp, Bc + sp];
                var Rs = Math.sqrt(rm * rm + sp * sp) + Dw * 0.52;
                var ptsO = top(uL, uR).concat(arcPts(Bc, 0, Rs, Math.acos(Math.min(1, (uR - Bc) / Rs)), Math.acos(Math.max(-1, (uL - Bc) / Rs)), 24));
                polyU(ptsO, RING);
                Rg = Dw * 0.53; li = rm - Dw * 0.3;
                var du = Math.sqrt(Math.max(0, Rg * Rg - (rm - li) * (rm - li))), ptsI = low().concat([[B, li]]);
                [us[1], us[0]].forEach(function (u) { ptsI.push([u + du, li]); ptsI = ptsI.concat(arcPts(u, rm, Rg, -Math.asin((rm - li) / Rg), -PI + Math.asin((rm - li) / Rg), 14)); ptsI.push([u - du, li]); });
                ptsI.push([0, li]); polyU(ptsI, RING);
            } else {
                if (De) { Dw = De; } else if (two) { Dw = Math.min(h * 0.5, B * 0.42); }
                else { Dw = Math.min(h * 0.56, Cw * 0.66); }
                us = two ? [Bc - Math.max(Dw * 0.56, B * 0.24), Bc + Math.max(Dw * 0.56, B * 0.24)] : [Bc];
                Rg = Dw * 0.53; lo = rm + Dw * 0.3; li = rm - Dw * 0.3;
                /* the outer ring: lands at lo, a groove round each row; an angular contact ring is cut low on its front */
                var dO = Math.sqrt(Math.max(0, Rg * Rg - (lo - rm) * (lo - rm))), pO = top(uL, uR).concat([[uR, lo]]);
                us.slice().reverse().forEach(function (u, j) {
                    var front = ang && (us.length === 1 || (j === 0) === false ? true : true), low = rm + Dw * 0.08;
                    var aR = Math.asin((lo - rm) / Rg), aL = PI - aR;
                    if (ang) {
                        /* high shoulder at the back (right for the first row), low on the front */
                        var backRight = us.length === 1 ? true : u > Bc, aLow = Math.asin((low - rm) / Rg);
                        if (backRight) { pO.push([u + dO, lo]); pO = pO.concat(arcPts(u, rm, Rg, aR, PI - aLow, 14)); pO.push([u - Math.sqrt(Math.max(0, Rg * Rg - (low - rm) * (low - rm))), low]); pO.push([Math.max(uL, u - Dw * 0.9), low]); }
                        else { pO.push([Math.min(uR, u + Dw * 0.9), low]); pO.push([u + Math.sqrt(Math.max(0, Rg * Rg - (low - rm) * (low - rm))), low]); pO = pO.concat(arcPts(u, rm, Rg, aLow, PI - aR, 14)); pO.push([u - dO, lo]); }
                    } else { pO.push([u + dO, lo]); pO = pO.concat(arcPts(u, rm, Rg, aR, aL, 14)); pO.push([u - dO, lo]); }
                    void front;
                });
                pO.push([uL, pO[pO.length - 1][1]]); polyU(pO, RING);
                /* the inner ring the same way below the balls, the other way round for an angular contact bearing */
                var dI = Math.sqrt(Math.max(0, Rg * Rg - (rm - li) * (rm - li))), pI = low().concat([[B, li]]);
                us.slice().reverse().forEach(function (u) {
                    var aR2 = -Math.asin((rm - li) / Rg), aL2 = -PI + Math.asin((rm - li) / Rg), low2 = rm - Dw * 0.08;
                    if (ang) {
                        var backRight2 = us.length === 1 ? true : u > Bc, aLow2 = -Math.asin((rm - low2) / Rg), dl2 = Math.sqrt(Math.max(0, Rg * Rg - (rm - low2) * (rm - low2)));
                        if (backRight2) { pI.push([Math.min(B, u + Dw * 0.9), low2]); pI.push([u + dl2, low2]); pI = pI.concat(arcPts(u, rm, Rg, aLow2, aL2, 14)); pI.push([u - dI, li]); }
                        else { pI.push([u + dI, li]); pI = pI.concat(arcPts(u, rm, Rg, aR2, -PI - aLow2, 14)); pI.push([u - dl2, low2]); pI.push([Math.max(0, u - Dw * 0.9), low2]); }
                    } else { pI.push([u + dI, li]); pI = pI.concat(arcPts(u, rm, Rg, aR2, aL2, 14)); pI.push([u - dI, li]); }
                });
                pI.push([0, pI[pI.length - 1][1]]); polyU(pI, RING);
                shO = lo; shI = li;
            }
            if (k === 'fourpoint') { P.line(X(B / 2), Y(ri), X(B / 2), Y(rm - Dw * 0.5), 'rb-split'); }
            us.forEach(function (u) { P.circle(X(u), Y(rm), Dw / 2 * s, ROLL); });
            if (ang) { us.forEach(function (u) { var a = (us.length === 1 || u > Bc ? 1 : -1) * 40 * PI / 180, L = Dw * 0.9; P.line(X(u - L * Math.sin(a)), Y(rm - L * Math.cos(a)), X(u + L * Math.sin(a)), Y(rm + L * Math.cos(a)), 'rb-contact'); }); }
        } else if (k === 'taper') {
            /* the roller leans θ to the axis and tapers; the cup is cut by the line of its top, the cone by the line of its
               bottom, and the cone carries a rib at the roller's large end */
            var th = 15 * PI / 180, Lr = B * 0.62, Ds = Math.min(h * 0.32, B * 0.3), Dl = Ds * 1.22, cu = B * 0.5, cr = rm + 0.02 * h;
            var e = [Math.cos(th), Math.sin(th)], nrm = [-Math.sin(th), Math.cos(th)];
            function at(t, off) { return [cu + t * e[0] + off * nrm[0], cr + t * e[1] + off * nrm[1]]; }
            var tS = at(-Lr / 2, Ds / 2), tL = at(Lr / 2, Dl / 2), bS = at(-Lr / 2, -Ds / 2), bL = at(Lr / 2, -Dl / 2);
            var eT = [tL[0] - tS[0], tL[1] - tS[1]], eB = [bL[0] - bS[0], bL[1] - bS[1]];
            var Ccup = Math.min(B, B * 0.82);
            polyU(clipBox(B - Ccup, B, rm - 0.1 * h, ro, tS, eT, -1), RING);
            /* the cone in one outline: its raceway, and the rib that guides the large end of the roller */
            var ub = bL[0] + 0.02 * B, ribTop = at(Lr / 2, -Dl / 2 + Dl * 0.4); function under(u) { return bS[1] + eB[1] / eB[0] * (u - bS[0]); }
            polyU([[0, ri], [B, ri], [B, ribTop[1]], [ub, ribTop[1]], [ub, under(ub)], [0, under(0)]], RING);
            polyU([tS, tL, bL, bS], ROLL);
        } else if (k === 'spherical') {
            /* the outer raceway is a sphere about the centre of the bearing. Two rows of barrel rollers lean towards it, and the inner ring has a raceway for each with a rib between them */
            var Rs2 = o.E ? o.E / 2 : ro - 0.2 * h, Db = De || Math.min(0.5 * h, 0.44 * B), Lb = 0.42 * B, tilt = Math.asin(Math.min(0.5, 0.245 * B / (Rs2 - Db / 2))), po = top(0, B), pin = low(), q2;
            for (q2 = 24; q2 >= 0; q2--) { var uq = q2 / 24 * B; po.push([uq, Math.sqrt(Math.max(0, Rs2 * Rs2 - (uq - Bc) * (uq - Bc)))]); }
            polyU(po, RING);
            /* a point on the row of sign g, v along the roller from its middle outwards, off the middle line towards the outer ring */
            function onRow(g, v, off) { var R3 = Rs2 - Db / 2 + off; return [Bc + g * (R3 * Math.sin(tilt) + v * Math.cos(tilt)), R3 * Math.cos(tilt) - v * Math.sin(tilt)]; }
            function crown(v) { return Db / 2 - v * v / (2 * Rs2); }
            var lipO = onRow(1, Lb / 2, -crown(Lb / 2)), lipI = onRow(1, -Lb / 2, -crown(Lb / 2)), rise = 0.16 * Db;
            pin.push([B, lipO[1] + rise], [lipO[0] + 0.01 * B, lipO[1] + rise]); for (q2 = 10; q2 >= 0; q2--) { var vq = -Lb / 2 + Lb * q2 / 10; pin.push(onRow(1, vq, -crown(vq))); }
            pin.push([lipI[0], lipI[1] + rise], [B - lipI[0], lipI[1] + rise]); for (q2 = 0; q2 <= 10; q2++) { var vr = -Lb / 2 + Lb * q2 / 10; pin.push(onRow(-1, vr, -crown(vr))); }
            pin.push([B - lipO[0] - 0.01 * B, lipO[1] + rise], [0, lipO[1] + rise]); polyU(pin, RING);
            [1, -1].forEach(function (g) { var pr = [], v3; for (q2 = 0; q2 <= 10; q2++) { v3 = -Lb / 2 + Lb * q2 / 10; pr.push(onRow(g, v3, crown(v3))); } for (q2 = 10; q2 >= 0; q2--) { v3 = -Lb / 2 + Lb * q2 / 10; pr.push(onRow(g, v3, -crown(v3))); } polyU(pr, ROLL); });
        } else if (k === 'toroidal') {
            var R2 = ro - h * 0.1, st = 16, pp = top(0, B), Dr2 = De ? 0.92 * De : Math.min(h * 0.4, B * 0.36);
            for (var j = st; j >= 0; j--) { var uu = j / st * B, dd = uu - B / 2; pp.push([uu, Math.sqrt(Math.max(0, R2 * R2 - dd * dd)) - (R2 - (rm + Dr2 * 0.5 + (De ? 0.04 * De : 0)))]); }
            polyU(pp, RING);
            polyU(low().concat([[B, rm - Dr2 * 0.5], [0, rm - Dr2 * 0.5]]), RING);
            var rows = [[B / 2, 0]];
            rows.forEach(function (q) {
                var Lr2 = B * 0.78, a = q[1] * 9 * PI / 180, cu = q[0], cr = rm, ex = Math.cos(a), ey = Math.sin(a), hw = Dr2 / 2, bul = Dr2 * 0.12;
                var p = [];
                for (var t = 0; t <= 10; t++) { var v = -Lr2 / 2 + Lr2 * t / 10, w = hw + bul * (1 - Math.pow(2 * v / Lr2, 2)); p.push([cu + v * ex - w * ey, cr + v * ey + w * ex]); }
                for (t = 10; t >= 0; t--) { var v2 = -Lr2 / 2 + Lr2 * t / 10, w2 = hw + bul * (1 - Math.pow(2 * v2 / Lr2, 2)); p.push([cu + v2 * ex + w2 * ey, cr + v2 * ey - w2 * ex]); }
                polyU(p, ROLL);
            });
        } else {
            /* cylindrical and needle rollers between rings with ribs */
            var needle = /needle/.test(k), Dr3 = De ? De : needle ? Math.min(h * 0.36, B * 0.25) : Math.min(h * 0.42, B * 0.5), rib = Dr3 * 0.35, Lr3 = needle ? B * 0.78 : (k === 'cyl2' ? B * 0.36 : B * 0.62);
            var rT = rm + Dr3 / 2, rB = rm - Dr3 / 2, e0 = (B - (k === 'cyl2' ? 2 * Lr3 + B * 0.06 : Lr3)) / 2;
            polyU(top(0, B).concat([[B, rT - rib], [B - e0 * 0.7, rT - rib], [B - e0 * 0.7, rT], [e0 * 0.7, rT], [e0 * 0.7, rT - rib], [0, rT - rib]]), RING);
            if (k !== 'needle0') { polyU(low().concat([[B, rB], [0, rB]]), RING); } else { P.line(X(-B * 0.08), Y(rB), X(B * 1.08), Y(rB), 'rb-shaft'); }
            var us2 = k === 'cyl2' ? [e0, B / 2 + B * 0.03] : [e0];
            us2.forEach(function (u) { rect(u, u + Lr3, rB, rT, ROLL); });
        }
        var sh = /shield/.test(tl); if ((o.sealed || sh) && !thrust) { (/one side/.test(tl) ? [B * 0.96] : [B * 0.04, B * 0.96]).forEach(function (u) { P.line(X(u), Y(shI + (shO - shI) * 0.05), X(u), Y(shO), sh ? 'rb-shield' : 'rb-seal'); }); }
    }
    /* o: W, H, tn (type name), dn (design name), d, D, B (of the pair for a pair), sealed, pair (two bearings side by side), t { d, D, B, B1 (width of one bearing of a pair) } labels.
       A pair for paired mounting is drawn in its arrangement: back to back, face to face or tandem */
    function section(o) {
        var W = Math.max(260, Math.round(o.W || 420)), H = o.H || 300, P = new Pen(), k = kindOf(o.tn, o.dn), thrust = /thrust/.test(k);
        var d = o.d, D = o.D, B = o.B, padL = 70, padR = 22, padT = 16, padB = o.pair ? 62 : 40;
        var s = Math.min((W - padL - padR) / B, (H - padT - padB) / D);
        if (!(s > 0) || !isFinite(s)) { return ''; }
        var bw = B * s, x0 = padL + (W - padL - padR - bw) / 2, cy = padT + D * s / 2;
        var dn = (o.dn || '').toLowerCase(), n = o.pair ? 2 : 1, B1 = B / n, lean = k === 'taper', one = { d: d, D: D, B: B1, tn: o.tn, dn: o.dn, sealed: o.sealed }, i, u0;
        for (i = 0; i < n; i++) {
            /* a back to back pair opens towards the middle, a face to face pair towards the outside. The taper roller bearing is drawn the other way round */
            var turn = n > 1 && (/back-to-back/.test(dn) ? i === 1 : /face-to-face/.test(dn) ? i === 0 : false); if (lean && n > 1 && !/tandem/.test(dn)) { turn = !turn; } u0 = x0 + i * B1 * s;
            [1, -1].forEach(function (sg) { half(P, k, one, function (u) { return u0 + (turn ? B1 - u : u) * s; }, function (r) { return cy - sg * r * s; }, s); });
        }
        P.line(x0 - 16, cy, x0 + bw + 16, cy, 'wd-axis');
        if (o.t) {
            /* bore and outside on the left, width below */
            var xd = x0 - 16, xD = x0 - 44, yT = cy - D / 2 * s, yB = cy + D / 2 * s, yt = cy - d / 2 * s, yb = cy + d / 2 * s;
            P.line(x0 - 2, yT, xD - 4, yT, 'wd-ext'); P.line(x0 - 2, yB, xD - 4, yB, 'wd-ext');
            P.line(x0 - 2, yt, xd - 4, yt, 'wd-ext'); P.line(x0 - 2, yb, xd - 4, yb, 'wd-ext');
            P.line(xD, yT, xD, yB, 'wd-dim'); P.head(xD, yT, -PI / 2, 'bs-dimhead', 6); P.head(xD, yB, PI / 2, 'bs-dimhead', 6);
            P.line(xd, yt, xd, yb, 'wd-dim'); P.head(xd, yt, -PI / 2, 'bs-dimhead', 6); P.head(xd, yb, PI / 2, 'bs-dimhead', 6);
            P.add('<text x="' + f(xD - 4) + '" y="' + f(cy - 28) + '" class="wd-dtxt cd-bg" text-anchor="middle" transform="rotate(-90 ' + f(xD - 4) + ' ' + f(cy - 28) + ')">' + C.esc(o.t.D) + '</text>');
            P.add('<text x="' + f(xd - 4) + '" y="' + f(cy + 4) + '" class="wd-dtxt cd-bg" text-anchor="middle" transform="rotate(-90 ' + f(xd - 4) + ' ' + f(cy + 4) + ')">' + C.esc(o.t.d) + '</text>');
            var yw = yB + 20;
            if (n > 1) {
                P.line(x0, yB + 2, x0, yw + 4, 'wd-ext'); P.line(x0 + bw / 2, yB + 2, x0 + bw / 2, yw + 4, 'wd-ext'); P.line(x0, yw, x0 + bw / 2, yw, 'wd-dim'); P.head(x0, yw, PI, 'bs-dimhead', 6); P.head(x0 + bw / 2, yw, 0, 'bs-dimhead', 6);
                if (bw / 2 > 7 * o.t.B1.length + 6) { P.text(x0 + bw / 4, yw - 4, o.t.B1, 'wd-dtxt cd-bg', 'middle'); } else { P.text(x0 - 6, yw + 4, o.t.B1, 'wd-dtxt cd-bg', 'end'); }
                yw += 22; yB += 26;
            }
            P.line(x0, yB + 2, x0, yw + 4, 'wd-ext'); P.line(x0 + bw, yB + 2, x0 + bw, yw + 4, 'wd-ext');
            P.line(x0, yw, x0 + bw, yw, 'wd-dim'); P.head(x0, yw, PI, 'bs-dimhead', 6); P.head(x0 + bw, yw, 0, 'bs-dimhead', 6);
            if (bw > 6.8 * o.t.B.length + 6) { P.text(x0 + bw / 2, yw - 4, o.t.B, 'wd-dtxt cd-bg', 'middle'); } else { P.text(x0 + bw + 8, yw + 4, o.t.B, 'wd-dtxt cd-bg'); }
        }
        var h2 = Math.max(H, cy + D / 2 * s + padB);
        return '<svg viewBox="0 0 ' + W + ' ' + f(h2) + '" width="' + W + '" height="' + f(h2) + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + C.esc('The bearing cut through its axis') + '">' + P.s + '</svg>';
    }
    window.RBDRAW = { section: section, half: half, kindOf: kindOf };
})();
