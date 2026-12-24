/* tool-draw.js – the parts that the thread and machining drawings share, in simple outlines: drills, end mills, taps, bolts, screws and a tool holder.
   Every part is drawn in its own axes, u along its axis and v across it, and put on the page by a map m(u, v). A second, darker tone shows the
   flutes. Shared code: fluid-power-ui.js for the pen. */
(function () {
    'use strict';
    var PI = Math.PI, H = PI / 2;
    function r2(v) { return +(+v).toFixed(2); }
    function cl(x, a, b) { return Math.max(a, Math.min(b, x)); }
    function path(a, close) { return a.map(function (p, i) { return (i ? 'L' : 'M') + r2(p[0]) + ' ' + r2(p[1]); }).join('') + (close ? 'Z' : ''); }
    /* maps: up from (x, y) with the tip below, to the right and to the left */
    function up(x, y) { return function (u, v) { return [x + v, y - u]; }; }
    function right(x, y) { return function (u, v) { return [x + u, y + v]; }; }
    function left(x, y) { return function (u, v) { return [x - u, y + v]; }; }
    function poly(P, m, a, cls) { P.path(path(a.map(function (q) { return m(q[0], q[1]); }), true), cls); }
    function box(P, m, u0, u1, v, cls) { poly(P, m, [[u0, -v], [u1, -v], [u1, v], [u0, v]], cls); }
    /* a body of revolution from its upper outline [[u, v] …] */
    function rev(P, m, a, cls) { poly(P, m, a.concat(a.slice().reverse().map(function (q) { return [q[0], -q[1]]; })), cls); }
    function seg(P, m, u0, v0, u1, v1, cls) { P.path(path([m(u0, v0), m(u1, v1)]), cls); }

    /* ── Helical flutes as darker bands on a cylinder from u0 to u1. o: R, z teeth, turns (over the whole length), flute (share of a tooth), at (angle at u0) ── */
    function flutes(P, m, o) {
        var R = o.R, L = o.u1 - o.u0, n = 28, k, i, w = 2 * PI / o.z * o.flute, tw = 2 * PI * o.turns;
        for (k = Math.floor((-H - tw - w) / (2 * PI / o.z)); k <= Math.ceil(H / (2 * PI / o.z)); k++) {
            var a = [], b = []; for (i = 0; i <= n; i++) {
                var f = k * 2 * PI / o.z + (o.at || 0) + tw * i / n, g = f + w; if (g <= -H || f >= H) { continue; }
                a.push(m(o.u0 + L * i / n, R * Math.sin(cl(f, -H, H)))); b.unshift(m(o.u0 + L * i / n, R * Math.sin(cl(g, -H, H))));
            }
            if (a.length > 1) { P.path(path(a.concat(b), true), 'mc-dark'); }
        }
    }

    /* ── A thread seen from the side, from u0 to u1: its outline, with one line along each thread. o: R crest, r root, p pitch, L lead, wc and wr half widths of the crest and the root of the tooth, wc2 and wr2 those of its other side, ch length of a chamfer at u0, hand 1 or -1, plain without lines ── */
    function thread(P, m, o) {
        var c2 = o.wc2 === undefined ? o.wc : o.wc2, w2 = o.wr2 === undefined ? o.wr : o.wr2, half = o.L / 2, s = o.hand || 1, k, side = [];
        function R(u) { return o.ch && u < o.u0 + o.ch ? o.r - 1 + (o.R - o.r + 1) * (u - o.u0) / o.ch : o.R; }
        [-1, 1].forEach(function (d) {
            var a = [[o.u0, o.r]], off = d < 0 ? -s * half / 2 : s * half / 2, add = function (u, v) { if (u > o.u0 && u < o.u1) { a.push([u, Math.min(v, Math.max(o.r * (o.ch && u < o.u0 + o.ch ? 0.9 : 1), R(u)))]); } };
            for (k = -2 - Math.ceil(half / o.p); k * o.p < o.u1 - o.u0 + half + o.p; k++) { var u = o.u0 + (k + 0.5) * o.p + off; add(u - o.wr, o.r); add(u - o.wc, o.R); add(u + c2, o.R); add(u + w2, o.r); }
            a.push([o.u1, o.r]); side.push(a.map(function (q) { return [q[0], d * q[1]]; }));
        });
        poly(P, m, side[0].concat(side[1].reverse()), 'mc-on');
        if (o.plain) { return; }
        for (k = -2 - Math.ceil(half / o.p); k * o.p < o.u1 - o.u0 + half + o.p; k++) {
            var u = o.u0 + (k + 0.5) * o.p; [-o.wr, w2].slice(0, o.lines || 1).forEach(function (x) { var a = u + x - s * half / 2, b = u + x + s * half / 2; if (Math.min(a, b) >= o.u0 && Math.max(a, b) <= o.u1) { seg(P, m, a, -o.r, b, o.r, 'mc-line'); } });
        }
    }
    /* the pitch in the drawing: the true one, or a coarser one that can still be seen */
    function pitch(p, k, least) { return Math.max(p * k, least || 7); }

    /* ── A tool holder above a tool of radius r, u up from its face. h: its height ── */
    function holder(P, m, r, h) { var b = Math.max(r + 11, 20); rev(P, m, [[0, b - 5], [5, b], [h, b]], 'hy-steel'); }

    /* ── A twist drill with its point at u = 0. o: r, lp (height of the point), L (end of the flutes), top (end of the shank) ── */
    function drill(P, m, o) {
        var r = o.r, e = Math.min(o.L, o.top); rev(P, m, [[0, 0], [o.lp, r], [o.top, r]], 'mc-on');
        flutes(P, m, { R: r, z: 2, turns: cl((e - o.lp) / (9 * r), 0.35, 1.6), flute: 0.36, u0: o.lp, u1: e, at: 0.5 }); seg(P, m, o.lp, -r, o.lp, r, 'mc-line');
    }

    /* ── An end mill with its cutting end at u = 0. o: r, z, L (length of the flutes), top ── */
    function endmill(P, m, o) {
        var r = o.r, z = cl(o.z, 2, 6), e = Math.min(o.L, o.top); box(P, m, 0, o.top, r, 'mc-on');
        flutes(P, m, { R: r, z: z, turns: cl(e / (9 * r), 0.18, 1.2), flute: 0.36, u0: 0, u1: e, at: 0.35 });
    }

    /* ── A tap with its tip at u = 0. o: r (major), rc (minor), p pitch, ch chamfer length, L end of the thread, top, form true for a forming tap, which has no flutes ── */
    function tap(P, m, o) {
        var r = o.r, rc = o.rc, e = Math.min(o.L, o.top); if (o.top > e) { box(P, m, e - 1, o.top, rc * 0.9, 'mc-on'); }
        thread(P, m, { R: r, r: rc, p: o.p, L: o.p, wc: o.p * 0.06, wr: o.p * 0.44, u0: 0, u1: e, ch: o.ch, plain: !o.form });
        if (!o.form) { box(P, function (u, v) { return m(u, v); }, 0, e, rc * 0.3, 'mc-dark'); }
    }

    /* ── A hexagon bolt, head at u from -k to 0, thread to L. o: r, rc, p, k, s (half the width across corners), us start of the thread ── */
    function bolt(P, m, o) {
        var c = o.s, k = o.k; box(P, m, 0, o.us + 1, o.r, 'mc-on'); thread(P, m, { R: o.r, r: o.rc, p: o.p, L: o.p, wc: o.p * 0.06, wr: o.p * 0.44, u0: o.us, u1: o.L });
        box(P, m, -k, 0, c, 'mc-on'); seg(P, m, 0, -c / 2, -k, -c / 2, 'mc-line'); seg(P, m, 0, c / 2, -k, c / 2, 'mc-line');
    }
    window.TOOLDRAW = { up: up, right: right, left: left, path: path, box: box, poly: poly, rev: rev, seg: seg, flutes: flutes, thread: thread, pitch: pitch, holder: holder, drill: drill, endmill: endmill, tap: tap, bolt: bolt };
})();
