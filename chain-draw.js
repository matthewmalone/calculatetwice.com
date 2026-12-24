/* chain-draw.js – a roller chain drawn to scale from its table row in chain-data.js: the side view over three pitches and the
   section across the chain through a pin, each as its own picture that fills the width it is given. Lengths in mm; labels in the
   reader's units through calc-core.js. */
(function () {
    'use strict';
    var C = window.CORE;
    function f(v) { return +v.toFixed(1); }
    function dm(v) { return d(v) + '\u00a0' + C.unit('len'); }
    function d(v) { return C.num(C.fromSI('len', v), C.units === 'imp' ? 3 : 2); }
    function name(c) { return c.no.replace(/\s*-\s*/g, '-'); }
    /* a dimension line with ticks at both ends */
    function dimLine(x1, y1, x2, y2) {
        var t = '<line x1="' + f(x1) + '" y1="' + f(y1) + '" x2="' + f(x2) + '" y2="' + f(y2) + '" class="cd-dim"/>';
        [[x1, y1], [x2, y2]].forEach(function (q) { t += '<line x1="' + f(q[0] - 3.5) + '" y1="' + f(q[1] + 3.5) + '" x2="' + f(q[0] + 3.5) + '" y2="' + f(q[1] - 3.5) + '" class="cd-dim"/>'; });
        return t;
    }
    /* the sizes both views use */
    function parts(ch, T) {
        var b2 = Math.max(ch.b2, ch.b1 + 0.5), multi = ch.e > 0 && ch.n > 1 && T.id !== 'H';
        var o = { p: ch.p, g: ch.g, rol: ch.d3, pin: ch.d1, b1: ch.b1, b2: b2, s2: ch.s2 || (b2 - ch.b1) / 2, multi: multi, n: multi ? ch.n : 1, e: multi ? ch.e : 0,
            word: T.id === 'G' ? 'bush' : T.id === 'H' ? '' : 'roller', unit: C.unit('len') };
        o.tInner = C.esc('Inner plate, ' + d(ch.s1) + ' ' + o.unit + ' thick\nHeight h ' + d(ch.g) + ' ' + o.unit);
        o.tOuter = C.esc('Outer plate, ' + d(ch.s2) + ' ' + o.unit + ' thick\nHeight h ' + d(ch.g) + ' ' + o.unit);
        return o;
    }
    /* the width over the outer plates of all strands, worked out from the table: b2, two outer plates and the strand spacing */
    function overall(ch, T) { if (T.id === 'H') { return NaN; } var P = parts(ch, T); return (P.n - 1) * P.e + P.b2 + 2 * P.s2; }   /* a gall chain has more plates across than are drawn */
    /* the side view: four pins, inner and outer plates, the rollers hidden behind the plates */
    function side(ch, T, Wbox, id) {
        var P = parts(ch, T), p = P.p, g = P.g, W = Math.round(Math.max(240, Wbox)), pad = 10, dimR = 36, sideW = 3.4 * p + g;
        var sc = Math.min((W - 2 * pad - dimR) / sideW, 160 / g), R2 = g / 2 * sc, top = 30, yc = top + R2, left = pad + ((W - 2 * pad - dimR) - sideW * sc) / 2, o = '';
        function X(x) { return left + (x + g / 2 + 0.2 * p) * sc; }
        function plateD(i, j) {
            var xa = X(i * p), xb = X(j * p), xm = (xa + xb) / 2, w = 0.1 * g * sc;
            return 'M' + f(xa) + ' ' + f(yc - R2) + ' Q' + f(xm) + ' ' + f(yc - R2 + 2 * w) + ' ' + f(xb) + ' ' + f(yc - R2) + ' A' + f(R2) + ' ' + f(R2) + ' 0 0 1 ' + f(xb) + ' ' + f(yc + R2) +
                ' Q' + f(xm) + ' ' + f(yc + R2 - 2 * w) + ' ' + f(xa) + ' ' + f(yc + R2) + ' A' + f(R2) + ' ' + f(R2) + ' 0 0 1 ' + f(xa) + ' ' + f(yc - R2) + 'Z';
        }
        var cx0 = X(-g / 2 - 0.2 * p), cx1 = X(3 * p + g / 2 + 0.2 * p), clip = (id || 'cs') + 'SideClip';
        o += '<defs><clipPath id="' + clip + '"><rect x="' + f(cx0) + '" y="' + f(yc - R2 - 2) + '" width="' + f(cx1 - cx0) + '" height="' + f(2 * R2 + 4) + '"/></clipPath></defs>';
        o += '<line x1="' + f(cx0 - 4) + '" y1="' + f(yc) + '" x2="' + f(cx1 + 4) + '" y2="' + f(yc) + '" class="cd-centre"/>';
        o += '<g clip-path="url(#' + clip + ')" data-tip="' + P.tInner + '">' + [[-1, 0], [1, 2], [3, 4]].map(function (q) { return '<path d="' + plateD(q[0], q[1]) + '" class="cd-inner"/>'; }).join('') + '</g>';
        o += '<g data-tip="' + P.tOuter + '">' + [[0, 1], [2, 3]].map(function (q) { return '<path d="' + plateD(q[0], q[1]) + '" class="cd-outer"/>'; }).join('') + '</g>';
        for (var k = 0; k < 4; k++) {
            o += '<circle cx="' + f(X(k * p)) + '" cy="' + f(yc) + '" r="' + f(P.rol / 2 * sc) + '" class="cd-hidden"/>';
            o += '<circle cx="' + f(X(k * p)) + '" cy="' + f(yc) + '" r="' + f(Math.max(1, P.pin / 2 * sc)) + '" class="cd-pin2" data-tip="' + C.esc('Pin, d2 ' + d(P.pin) + ' ' + P.unit) + '"/>';
        }
        /* the pitch over the middle link and the plate height at the right */
        var yp = top - 14, xa = X(p), xb = X(2 * p);
        o += '<line x1="' + f(xa) + '" y1="' + f(yc - 4) + '" x2="' + f(xa) + '" y2="' + f(yp - 4) + '" class="cd-ext"/><line x1="' + f(xb) + '" y1="' + f(yc - 4) + '" x2="' + f(xb) + '" y2="' + f(yp - 4) + '" class="cd-ext"/>';
        o += dimLine(xa, yp, xb, yp) + '<text x="' + f((xa + xb) / 2) + '" y="' + f(yp - 5) + '" text-anchor="middle" class="cd-t cd-ts cd-bg">p ' + dm(p) + '</text>';
        var xh = cx1 + 14;
        o += '<line x1="' + f(X(3 * p)) + '" y1="' + f(yc - R2) + '" x2="' + f(xh + 4) + '" y2="' + f(yc - R2) + '" class="cd-ext"/><line x1="' + f(X(3 * p)) + '" y1="' + f(yc + R2) + '" x2="' + f(xh + 4) + '" y2="' + f(yc + R2) + '" class="cd-ext"/>';
        o += dimLine(xh, yc - R2, xh, yc + R2) + '<text x="' + f(xh + 5) + '" y="' + f(yc) + '" text-anchor="middle" dy="0.9em" transform="rotate(-90 ' + f(xh + 5) + ' ' + f(yc) + ')" class="cd-t cd-ts cd-bg">h ' + dm(g) + '</text>';
        /* roller and pin diameters, with leaders */
        var yl = yc + R2 + 24, ar = P.rol / 2 * sc, an = 2.2;
        o += '<line x1="' + f(X(p) + ar * Math.cos(an)) + '" y1="' + f(yc + ar * Math.sin(an)) + '" x2="' + f(X(p) - 8) + '" y2="' + f(yl - 10) + '" class="cd-lead"/>';
        o += '<text x="' + f(Math.max(X(p) - 4, 8.2 * ('d1 ' + dm(P.rol) + ' ' + (P.word || '')).length)) + '" y="' + f(yl) + '" text-anchor="end" class="cd-t cd-ts cd-bg">d1 ' + dm(P.rol) + (P.word ? ' ' + P.word : '') + '</text>';
        o += '<line x1="' + f(X(2 * p) + 1) + '" y1="' + f(yc + 1) + '" x2="' + f(X(2 * p) + 8) + '" y2="' + f(yl - 10) + '" class="cd-lead"/>';
        o += '<text x="' + f(Math.max(X(2 * p) + 4, Math.max(X(p) - 4, 8.2 * ('d1 ' + dm(P.rol) + ' ' + (P.word || '')).length) + 12)) + '" y="' + f(yl) + '" class="cd-t cd-ts cd-bg">d2 ' + dm(P.pin) + ' pin</text>';
        var H = Math.round(yl + 10);
        return { svg: '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' +
            C.esc('Side view of chain ' + name(ch) + ': pitch ' + d(p) + ', roller diameter ' + d(P.rol) + ', pin diameter ' + d(P.pin) + ', plate height ' + d(g) + ' ' + P.unit) + '">' + o + '</svg>', scale: sc };
    }
    /* the section across the chain through a pin: rollers, inner and outer plates of each strand, and the pin through them all */
    function section(ch, T, Wbox) {
        var P = parts(ch, T), g = P.g, b1 = P.b1, b2 = P.b2, s2 = P.s2, W = Math.round(Math.max(240, Wbox)), pad = 10, RD = 58;
        var s1 = ch.s1 > 0 ? ch.s1 : (b2 - b1) / 2, l1 = ch.l1, l2 = ch.l2 > l1 + 0.05 ? ch.l2 : 0;
        /* the pin runs from −l1/2 to l1/2; at a connecting link it is l2 long, standing out further on the right */
        var plateHalf = (P.n - 1) * P.e / 2 + b2 / 2 + s2 + 0.15, uL = Math.min(-l1 / 2, -plateHalf), uR = Math.max(l2 ? -l1 / 2 + l2 : l1 / 2, plateHalf);
        var sc = Math.min((W - 2 * pad - RD) / (uR - uL), 160 / g), R2 = g / 2 * sc, nTop = P.multi ? 3 : 2, top = 16 + nTop * 22, yc = top + R2, o = '';
        var x0 = (W - ((uR - uL) * sc + RD)) / 2;
        function U(u) { return x0 + (u - uL) * sc; }
        var centres = [];
        for (var s = 0; s < P.n; s++) { centres.push((s - (P.n - 1) / 2) * P.e); }
        var hr = P.rol / 2 * sc, gap = 0.04 * b1, hp = Math.max(0.8, P.pin / 2 * sc);
        function rect(u0, u1, h, cls, tip, extra) { return '<rect x="' + f(U(u0)) + '" y="' + f(yc - h) + '" width="' + f((u1 - u0) * sc) + '" height="' + f(2 * h) + '" class="' + cls + '"' + (tip ? ' data-tip="' + tip + '"' : '') + (extra || '') + '/>'; }
        function txt(x, y, s, anc, rot) { return '<text x="' + f(x) + '" y="' + f(y) + '" text-anchor="' + (anc || 'middle') + '"' + (rot ? ' dy="0.9em" transform="rotate(-90 ' + f(x) + ' ' + f(y) + ')"' : '') + ' class="cd-t cd-ts cd-bg">' + C.esc(s) + '</text>'; }
        function tw(s) { return s.length * 6.1; }
        var tRol = C.esc((P.word ? P.word.replace(/^./, function (c) { return c.toUpperCase(); }) : 'Bearing') + ', d1 ' + d(P.rol) + ' ' + P.unit);
        centres.forEach(function (c, k) {
            /* the first two centre lines reach up to the strand spacing */
            o += '<line x1="' + f(U(c)) + '" y1="' + f(yc - R2 - (P.multi && k < 2 ? 62 : 6)) + '" x2="' + f(U(c)) + '" y2="' + f(yc + R2 + 6) + '" class="cd-centre"/>';
            o += rect(c - b1 / 2 + gap, c + b1 / 2 - gap, hr, 'cd-roll2', tRol);
            o += rect(c - b2 / 2, c - b1 / 2, R2, 'cd-inner', P.tInner) + rect(c + b1 / 2, c + b2 / 2, R2, 'cd-inner', P.tInner);
            o += rect(c - b2 / 2 - s2 - 0.15, c - b2 / 2 - 0.15, R2, 'cd-outer', P.tOuter) + rect(c + b2 / 2 + 0.15, c + b2 / 2 + s2 + 0.15, R2, 'cd-outer', P.tOuter);
        });
        if (l2) { o += rect(l1 / 2, -l1 / 2 + l2, hp, 'cd-hidden', C.esc('Pin of a connecting link, l2 ' + d(l2) + ' ' + P.unit)); }
        o += rect(-l1 / 2, l1 / 2, hp, 'cd-pinbar', C.esc('Pin, d2 ' + d(P.pin) + ' ' + P.unit + '\nLength l1 ' + d(l1) + ' ' + P.unit));
        /* above the last strand, smallest nearest the part: the inner width b1 and the width over the inner plates b2; then the
           strand spacing over the first two. A name goes over its dimension when it fits clear of any centre line, or else
           out to the right, beyond the width over the plates, on the dimension line drawn on to it */
        var c0 = centres[0], cN = centres[centres.length - 1], yPl = yc - R2 - 2, xOut = U(cN + b2 / 2) + 9, crossed = P.multi && P.n === 2;
        function hdim(u0, u1, y, label) { label = window.CORE.mm(label);
            var xa = U(u0), xb = U(u1), w = tw(label), mid = (xa + xb) / 2;
            var s = '<line x1="' + f(xa) + '" y1="' + f(yPl) + '" x2="' + f(xa) + '" y2="' + f(y - 4) + '" class="cd-ext"/><line x1="' + f(xb) + '" y1="' + f(yPl) + '" x2="' + f(xb) + '" y2="' + f(y - 4) + '" class="cd-ext"/>' + dimLine(xa, y, xb, y);
            if (!crossed && xb - xa - 10 >= w) { return s + txt(mid, y - 5, label); }
            return s + '<line x1="' + f(xb) + '" y1="' + f(y) + '" x2="' + f(xOut - 3) + '" y2="' + f(y) + '" class="cd-dim"/>' + txt(xOut, y + 4, label, 'start');
        }
        o += hdim(cN - b1 / 2, cN + b1 / 2, top - 14, 'b1 ' + dm(b1));
        o += hdim(cN - b2 / 2, cN + b2 / 2, top - 36, 'b2 ' + dm(b2));
        if (P.multi) {
            var ye = top - 58;
            o += dimLine(U(centres[0]), ye, U(centres[1]), ye) + txt((U(centres[0]) + U(centres[1])) / 2, ye - 5, 'pt ' + dm(P.e));
        }
        /* on the right, smallest nearest the part: the pin diameter, then the plate height */
        var xEnd = U(uR), xd = xEnd + 14, xh = xd + 26, xPl = U(plateHalf);
        /* the pin's name runs along its dimension, so it must stay between the extension lines of the plate height */
        if (tw('d2 ' + dm(P.pin)) / 2 <= R2 - 3) {
            o += '<line x1="' + f(xEnd + 2) + '" y1="' + f(yc - hp) + '" x2="' + f(xd + 4) + '" y2="' + f(yc - hp) + '" class="cd-ext"/><line x1="' + f(xEnd + 2) + '" y1="' + f(yc + hp) + '" x2="' + f(xd + 4) + '" y2="' + f(yc + hp) + '" class="cd-ext"/>';
            o += dimLine(xd, yc - hp, xd, yc + hp) + txt(xd + 5, yc, 'd2 ' + dm(P.pin), 'middle', true);
        }
        o += '<line x1="' + f(xPl + 2) + '" y1="' + f(yc - R2) + '" x2="' + f(xh + 4) + '" y2="' + f(yc - R2) + '" class="cd-ext"/><line x1="' + f(xPl + 2) + '" y1="' + f(yc + R2) + '" x2="' + f(xh + 4) + '" y2="' + f(yc + R2) + '" class="cd-ext"/>';
        o += dimLine(xh, yc - R2, xh, yc + R2) + txt(xh + 5, yc, 'h ' + dm(g), 'middle', true);
        /* below: the plate thicknesses with leaders, then, smallest nearest the part, the width over the outer plates, the pin
           length and the pin of a connecting link */
        var yS = yc + R2 + 20, cN = centres[centres.length - 1];
        var xo = U(c0 - b2 / 2 - 0.15 - s2 / 2), xi = U(cN + (b1 + b2) / 4);
        var t2 = 's2 ' + dm(s2) + ' outer plate', t1 = 's1 ' + dm(s1) + ' inner plate';
        if (xi - xo < tw(t1) + tw(t2) + 16) { t2 = 's2 ' + dm(s2) + ' outer'; t1 = 's1 ' + dm(s1) + ' inner'; }
        if (xi - xo < tw(t1) + tw(t2) + 16) { t2 = 's2 ' + dm(s2); t1 = 's1 ' + dm(s1); }
        o += '<line x1="' + f(xo) + '" y1="' + f(yc + R2 + 1) + '" x2="' + f(xo + 6) + '" y2="' + f(yS - 10) + '" class="cd-lead"/>' + txt(xo + 4, yS, t2, 'start');
        /* where even the short names meet, the inner plate's name goes a row lower */
        var y1 = xi - xo < tw(t1) + tw(t2) + 8 ? yS + 15 : yS;
        o += '<line x1="' + f(xi) + '" y1="' + f(yc + R2 + 1) + '" x2="' + f(xi - 6) + '" y2="' + f(y1 - 10) + '" class="cd-lead"/>' + txt(xi - 4, y1, t1, 'end');
        yS = y1;
        var la = U(-l1 / 2), lb = U(l1 / 2), lc = l2 ? U(-l1 / 2 + l2) : 0, ba = U(-plateHalf), bb = U(plateHalf);
        var Bw = overall(ch, T), hasB = isFinite(Bw), bFirst = hasB && Bw <= l1, yB = yS + (bFirst ? 16 : 46), yl1 = yS + (hasB && bFirst ? 46 : 16), yl2 = yl1 + 32;
        if (hasB && !bFirst) { yl2 = yB + 32; }
        /* a name goes under its dimension, and drops its words where it would reach a line passing by */
        function fitName(full, short, room) { return tw(full) <= room ? full : short; }
        if (hasB) {
            o += '<line x1="' + f(ba) + '" y1="' + f(yc + R2 + 2) + '" x2="' + f(ba) + '" y2="' + f(yB + 4) + '" class="cd-ext"/><line x1="' + f(bb) + '" y1="' + f(yc + R2 + 2) + '" x2="' + f(bb) + '" y2="' + f(yB + 4) + '" class="cd-ext"/>';
            o += dimLine(ba, yB, bb, yB) + txt((ba + bb) / 2, yB + 14, fitName('B ' + dm(Bw) + ' over the plates', 'B ' + dm(Bw), (bFirst ? lb - la : bb - ba) - 8));
        }
        o += '<line x1="' + f(la) + '" y1="' + f(yc + hp + 2) + '" x2="' + f(la) + '" y2="' + f((l2 ? yl2 : yl1) + 4) + '" class="cd-ext"/><line x1="' + f(lb) + '" y1="' + f(yc + hp + 2) + '" x2="' + f(lb) + '" y2="' + f(yl1 + 4) + '" class="cd-ext"/>';
        o += dimLine(la, yl1, lb, yl1) + txt((la + lb) / 2, yl1 + 14, fitName('l1 ' + dm(l1) + ' pin length', 'l1 ' + dm(l1), (hasB && !bFirst ? bb - ba : lb - la) - 8));
        if (l2) {
            o += '<line x1="' + f(lc) + '" y1="' + f(yc + hp + 2) + '" x2="' + f(lc) + '" y2="' + f(yl2 + 4) + '" class="cd-ext"/>';
            o += dimLine(la, yl2, lc, yl2) + txt((la + lc) / 2, yl2 + 14, 'l2 ' + dm(l2) + ' at a connecting link');
        }
        var H = Math.round(Math.max(l2 ? yl2 : yl1, hasB ? yB : 0) + 22);
        return { svg: '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' +
            C.esc('Section through a pin of chain ' + name(ch) + ': inner width ' + d(b1) + ', width over the inner plates ' + d(b2) + (P.multi ? ', transverse pitch ' + d(P.e) : '') + ', pin diameter ' + d(P.pin) + ', plate height ' + d(g) +
                ', plate thicknesses ' + d(s1) + ' inner and ' + d(s2) + ' outer' + (hasB ? ', width over the plates ' + d(Bw) : '') + ', pin length ' + d(l1) + (l2 ? ', ' + d(l2) + ' at a connecting link' : '') + ' ' + P.unit) + '">' + o + '</svg>', scale: sc };
    }
    window.CHAINDRAW = { side: side, section: section, name: name, overall: overall };
})();
