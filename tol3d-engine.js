/* tol3d-engine.js – tolerance analysis of 2-D and 3-D dimensional chains: each closed size a formula of the input dimensions, analysed
   by the worst case over a grid of values of each input, by Monte Carlo simulation with the distribution of each input, and by
   the sensitivity of the formula to each input. Formulas are read by a small parser of their own, never run as code. */
(function () {
    'use strict';
    function fin(x) { return typeof x === 'number' && isFinite(x); }
    var D2R = Math.PI / 180;
    /* ── The formula parser: numbers, + − × ÷ ^, brackets, the names of the inputs and earlier results, and the functions below.
       The trigonometric functions work in degrees. ── */
    var FUN = {
        sin: [1, function (a) { return Math.sin(a[0] * D2R); }], cos: [1, function (a) { return Math.cos(a[0] * D2R); }], tan: [1, function (a) { return Math.tan(a[0] * D2R); }],
        asin: [1, function (a) { return Math.asin(a[0]) / D2R; }], acos: [1, function (a) { return Math.acos(a[0]) / D2R; }], atan: [1, function (a) { return Math.atan(a[0]) / D2R; }],
        atan2: [2, function (a) { return Math.atan2(a[0], a[1]) / D2R; }], sqrt: [1, function (a) { return Math.sqrt(a[0]); }], abs: [1, function (a) { return Math.abs(a[0]); }],
        exp: [1, function (a) { return Math.exp(a[0]); }], ln: [1, function (a) { return Math.log(a[0]); }], log: [1, function (a) { return Math.log10(a[0]); }],
        pow: [2, function (a) { return Math.pow(a[0], a[1]); }], hypot: [-1, function (a) { return Math.hypot.apply(null, a); }],
        min: [-1, function (a) { return Math.min.apply(null, a); }], max: [-1, function (a) { return Math.max.apply(null, a); }],
        rad: [1, function (a) { return a[0] * D2R; }], deg: [1, function (a) { return a[0] / D2R; }]
    };
    var CONST = { pi: Math.PI };
    /* ── Interval arithmetic: each function also takes ranges [lo, hi] and gives a range sure to hold every value it can take
       over them, or null where it may have no value (a root of a negative number, a division by a range holding zero …).
       Used to prove the worst case of a formula over the whole tolerance zone. ── */
    var INF = Infinity;
    function iok(a) { return a && a[0] === a[0] && a[1] === a[1]; }
    function imul(a, b) {
        if (!iok(a) || !iok(b)) { return null; }
        function m(x, y) { var z = x * y; return z === z ? z : 0; }   /* 0 × ∞ taken as 0 */
        var p = [m(a[0], b[0]), m(a[0], b[1]), m(a[1], b[0]), m(a[1], b[1])];
        return [Math.min.apply(null, p), Math.max.apply(null, p)];
    }
    function idiv(a, b) {
        if (!iok(a) || !iok(b) || (b[0] <= 0 && b[1] >= 0)) { return null; }
        return imul(a, [1 / b[1], 1 / b[0]]);
    }
    function imono(f, a, up) { if (!iok(a)) { return null; } var x = f(a[0]), y = f(a[1]); if (!(x === x && y === y)) { return null; } return up ? [x, y] : [y, x]; }
    function ipowi(a, n) {                                             /* a whole power n */
        if (!iok(a)) { return null; }
        if (n === 0) { return [1, 1]; }
        if (n < 0) { return idiv([1, 1], ipowi(a, -n)); }
        var x = Math.pow(a[0], n), y = Math.pow(a[1], n);
        if (n % 2) { return [x, y]; }
        return a[0] <= 0 && a[1] >= 0 ? [0, Math.max(x, y)] : [Math.min(x, y), Math.max(x, y)];
    }
    function ipow(a, b) {
        if (!iok(a) || !iok(b)) { return null; }
        if (b[0] === b[1] && Math.round(b[0]) === b[0] && Math.abs(b[0]) < 64) { return ipowi(a, b[0]); }
        if (!(a[0] > 0)) { return null; }
        var l = [Math.log(a[0]), Math.log(a[1])], e = imul(b, l);
        return e ? [Math.exp(e[0]), Math.exp(e[1])] : null;
    }
    function itrig(a, phase) {                                         /* sin (phase 0) or cos (phase π/2) of a range in degrees */
        if (!iok(a)) { return null; }
        var x0 = a[0] * D2R + phase, x1 = a[1] * D2R + phase, P = 2 * Math.PI;
        if (!isFinite(x0) || !isFinite(x1) || x1 - x0 >= P) { return [-1, 1]; }
        var lo = Math.min(Math.sin(x0), Math.sin(x1)), hi = Math.max(Math.sin(x0), Math.sin(x1));
        if (Math.ceil((x0 - Math.PI / 2) / P) <= Math.floor((x1 - Math.PI / 2) / P)) { hi = 1; }
        if (Math.ceil((x0 + Math.PI / 2) / P) <= Math.floor((x1 + Math.PI / 2) / P)) { lo = -1; }
        return [lo, hi];
    }
    function iabs(a) { if (!iok(a)) { return null; } return a[0] >= 0 ? a : a[1] <= 0 ? [-a[1], -a[0]] : [0, Math.max(-a[0], a[1])]; }
    var IFUN = {
        sin: function (a) { return itrig(a[0], 0); }, cos: function (a) { return itrig(a[0], Math.PI / 2); },
        tan: function (a) {
            var x = a[0]; if (!iok(x)) { return null; }
            var k0 = Math.ceil((x[0] - 90) / 180), k1 = Math.floor((x[1] - 90) / 180);
            return k0 <= k1 ? null : imono(function (t) { return Math.tan(t * D2R); }, x, true);
        },
        asin: function (a) { var x = a[0]; return iok(x) && x[0] >= -1 && x[1] <= 1 ? imono(function (t) { return Math.asin(t) / D2R; }, x, true) : null; },
        acos: function (a) { var x = a[0]; return iok(x) && x[0] >= -1 && x[1] <= 1 ? imono(function (t) { return Math.acos(t) / D2R; }, x, false) : null; },
        atan: function (a) { return imono(function (t) { return Math.atan(t) / D2R; }, a[0], true); },
        atan2: function (a) {
            var y = a[0], x = a[1]; if (!iok(y) || !iok(x)) { return null; }
            if (x[1] <= 0 && y[0] <= 0 && y[1] >= 0) { return [-180, 180]; }      /* touches the cut along the negative x axis, or the origin */
            if (x[0] <= 0 && x[1] >= 0 && y[0] <= 0 && y[1] >= 0) { return [-180, 180]; }
            if (x[0] <= 0 && y[0] < 0 && y[1] > 0) { return [-180, 180]; }
            var c = [[y[0], x[0]], [y[0], x[1]], [y[1], x[0]], [y[1], x[1]]].map(function (q) { return Math.atan2(q[0], q[1]) / D2R; });
            return [Math.min.apply(null, c), Math.max.apply(null, c)];         /* off the origin and the cut the extremes are at the corners */
        },
        sqrt: function (a) { var x = a[0]; return iok(x) && x[0] >= 0 ? [Math.sqrt(x[0]), Math.sqrt(x[1])] : null; },
        abs: function (a) { return iabs(a[0]); },
        exp: function (a) { return imono(Math.exp, a[0], true); },
        ln: function (a) { var x = a[0]; return iok(x) && x[0] > 0 ? imono(Math.log, x, true) : null; },
        log: function (a) { var x = a[0]; return iok(x) && x[0] > 0 ? imono(Math.log10, x, true) : null; },
        pow: function (a) { return ipow(a[0], a[1]); },
        hypot: function (a) { var s = [0, 0]; for (var i = 0; i < a.length; i++) { var q = ipowi(iabs(a[i]), 2); if (!q) { return null; } s = [s[0] + q[0], s[1] + q[1]]; } return [Math.sqrt(s[0]), Math.sqrt(s[1])]; },
        min: function (a) { if (!a.every(iok)) { return null; } return [Math.min.apply(null, a.map(function (q) { return q[0]; })), Math.min.apply(null, a.map(function (q) { return q[1]; }))]; },
        max: function (a) { if (!a.every(iok)) { return null; } return [Math.max.apply(null, a.map(function (q) { return q[0]; })), Math.max.apply(null, a.map(function (q) { return q[1]; }))]; },
        rad: function (a) { return imul(a[0], [D2R, D2R]); }, deg: function (a) { return imul(a[0], [1 / D2R, 1 / D2R]); }
    };
    function lex(s) {
        var t = [], i = 0, m;
        while (i < s.length) {
            var c = s[i];
            if (/\s/.test(c)) { i++; continue; }
            if ((m = /^(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?/.exec(s.slice(i)))) { t.push({ t: 'n', v: parseFloat(m[0]) }); i += m[0].length; continue; }
            if ((m = /^_?[A-Za-z][A-Za-z0-9]*/.exec(s.slice(i)))) { t.push({ t: 'i', v: m[0].replace(/^_/, '') }); i += m[0].length; continue; }
            if ('+-*/^(),'.indexOf(c) >= 0) { t.push({ t: c }); i++; continue; }
            if (c === '×') { t.push({ t: '*' }); i++; continue; } if (c === '÷') { t.push({ t: '/' }); i++; continue; } if (c === '−') { t.push({ t: '-' }); i++; continue; }
            throw new Error('the sign "' + c + '" is not understood');
        }
        return t;
    }
    /* names: { A: 0, B: 1, …, Z1: n, … } → index into the vector of values */
    function parse(src, names) {
        var tk, p = 0, used = {};
        try { tk = lex(String(src || '')); } catch (e) { return { err: e.message }; }
        if (!tk.length) { return { err: 'the formula is empty' }; }
        function peek() { return tk[p] && tk[p].t; }
        function want(t) { if (peek() !== t) { throw new Error(t === ')' ? 'a bracket is not closed' : 'an operand is missing'); } p++; }
        /* each operation is made by bin(), so every closure keeps its own two operands */
        /* every node is a function of the values with its interval twin .I, a function of the ranges */
        function tw(f, I) { f.I = I; return f; }
        function bin(op, x, y) {
            var xi = x.I, yi = y.I;
            if (op === '+') { return tw(function (v) { return x(v) + y(v); }, function (V) { var a = xi(V), b = yi(V); return iok(a) && iok(b) ? [a[0] + b[0], a[1] + b[1]] : null; }); }
            if (op === '-') { return tw(function (v) { return x(v) - y(v); }, function (V) { var a = xi(V), b = yi(V); return iok(a) && iok(b) ? [a[0] - b[1], a[1] - b[0]] : null; }); }
            if (op === '*') { return tw(function (v) { return x(v) * y(v); }, function (V) { return imul(xi(V), yi(V)); }); }
            if (op === '/') { return tw(function (v) { return x(v) / y(v); }, function (V) { return idiv(xi(V), yi(V)); }); }
            return tw(function (v) { return Math.pow(x(v), y(v)); }, function (V) { return ipow(xi(V), yi(V)); });
        }
        function expr() { var a = term(); while (peek() === '+' || peek() === '-') { var op = tk[p++].t; a = bin(op, a, term()); } return a; }
        function term() { var a = unary(); while (peek() === '*' || peek() === '/') { var op = tk[p++].t; a = bin(op, a, unary()); } return a; }
        function neg(a) { var ai = a.I; return tw(function (v) { return -a(v); }, function (V) { var q = ai(V); return iok(q) ? [-q[1], -q[0]] : null; }); }
        function unary() { if (peek() === '-') { p++; return neg(unary()); } if (peek() === '+') { p++; return unary(); } return power(); }
        function power() { var a = prim(); if (peek() === '^') { p++; return bin('^', a, unary()); } return a; }
        function prim() {
            var k = tk[p];
            if (!k) { throw new Error('the formula is incomplete'); }
            if (k.t === 'n') { p++; var c = k.v; return tw(function () { return c; }, function () { return [c, c]; }); }
            if (k.t === '(') { p++; var e = expr(); want(')'); return e; }
            if (k.t === 'i') {
                p++;
                var nm = k.v, lo = nm.toLowerCase();
                if (peek() === '(') {
                    var f = FUN[lo]; if (!f) { throw new Error('there is no function "' + nm + '"'); }
                    p++; var args = [];
                    if (peek() !== ')') { args.push(expr()); while (peek() === ',') { p++; args.push(expr()); } }
                    want(')');
                    if (f[0] >= 0 && args.length !== f[0]) { throw new Error(nm + ' takes ' + f[0] + ' value' + (f[0] > 1 ? 's' : '')); }
                    if (!args.length) { throw new Error(nm + ' needs a value'); }
                    var g = f[1], gi = IFUN[lo], n = args.length;
                    return tw(function (v) { var a = new Array(n); for (var i = 0; i < n; i++) { a[i] = args[i](v); } return g(a); },
                        function (V) { var a = new Array(n); for (var i = 0; i < n; i++) { a[i] = args[i].I(V); if (!iok(a[i])) { return null; } } return gi(a); });
                }
                var up = nm.toUpperCase();
                if (names[up] !== undefined) { var ix = names[up]; used[up] = true; return tw(function (v) { return v[ix]; }, function (V) { return V[ix]; }); }
                if (CONST[lo] !== undefined) { var cv = CONST[lo]; return tw(function () { return cv; }, function () { return [cv, cv]; }); }
                throw new Error('"' + nm + '" is not one of the dimensions');
            }
            throw new Error('the formula has a misplaced operator');
        }
        try { var fn = expr(); if (p < tk.length) { throw new Error('the formula has extra characters after its end'); } return { fn: fn, used: used }; }
        catch (e) { return { err: e.message }; }
    }

    /* ── Inputs: { n: nominal, up, lo, dist: 0 normal ±3 σ, 1 ±4.5 σ, 2 ±6 σ, 3 uniform, 4 triangular } ── */
    var DISTS = ['Normal, ±3 σ', 'Normal, ±4.5 σ', 'Normal, ±6 σ', 'Uniform', 'Triangular'];
    function lim(x) { var a = x.n + x.lo, b = x.n + x.up; return [Math.min(a, b), Math.max(a, b)]; }
    function sigma(x) { var L = lim(x), T = L[1] - L[0]; return [T / 6, T / 9, T / 12, T / Math.sqrt(12), T / Math.sqrt(24)][x.dist] || T / 6; }
    /* evaluate every result in turn: v holds the inputs then the results */
    function evalAll(fns, nIn, v) { for (var j = 0; j < fns.length; j++) { v[nIn + j] = fns[j] ? fns[j](v) : NaN; } return v; }
    function ievalAll(fns, nIn, V) { for (var j = 0; j < fns.length; j++) { V[nIn + j] = fns[j] && fns[j].I ? fns[j].I(V) : null; } return V; }
    /* the worst case over a grid of k values across each tolerance; k cut down so the grid stays within maxEval. The grid, the
       nominal sizes, the middle of the tolerances and any seeds (points inside the tolerances, such as the highest and lowest
       products of a simulation) are each a start for a search. What they find is the widest range found, an estimate. Beside
       it, interval arithmetic over the tolerance zone, cut into smaller boxes where it is loose, gives bounds that are proven;
       the worst case is proven when these meet the range found. bad counts the points tried inside the tolerances where the formula has no
       value. A box that may hold such a point has no bound, so an unbounded result says that the formula may have no value somewhere. */
    function worst(ins, fns, k, maxEval, seeds) {
        var n = ins.length, m = fns.length, L = ins.map(lim), kk = Math.max(2, k), lv;
        while (kk > 2 && Math.pow(kk, n) > maxEval) { kk--; }
        var tot = Math.pow(kk, n), full = tot <= maxEval;
        var mn = Array(m).fill(Infinity), mx = Array(m).fill(-Infinity), amn = Array(m).fill(null), amx = Array(m).fill(null), bad = Array(m).fill(0);
        var v = new Float64Array(n + m), idx = new Int32Array(n), cnt = 0;
        lv = L.map(function (l) { var r = []; for (var j = 0; j < kk; j++) { r.push(kk === 1 ? (l[0] + l[1]) / 2 : l[0] + (l[1] - l[0]) * j / (kk - 1)); } return r; });
        if (!full) { tot = 0; }
        for (var c = 0; c < tot; c++) {
            for (var i = 0; i < n; i++) { v[i] = lv[i][idx[i]]; }
            evalAll(fns, n, v); cnt++;
            for (var j = 0; j < m; j++) { var z = v[n + j]; if (!fin(z)) { bad[j]++; continue; } if (z < mn[j]) { mn[j] = z; amn[j] = Array.from(idx); } if (z > mx[j]) { mx[j] = z; amx[j] = Array.from(idx); } }
            for (i = n - 1; i >= 0; i--) { idx[i]++; if (idx[i] < kk) { break; } idx[i] = 0; }
        }
        /* the grid can step over a highest or lowest point between its values: from the best point of the grid and from each other
           start, a search along each input in steps that halve, kept within the tolerances, finds it */
        var ptMin = Array(m).fill(null), ptMax = Array(m).fill(null);
        function inside(p) { for (var i = 0; i < n; i++) { if (!(p[i] >= L[i][0] - 1e-12 * (Math.abs(L[i][0]) + 1) && p[i] <= L[i][1] + 1e-12 * (Math.abs(L[i][1]) + 1))) { return false; } } return true; }
        var starts = [ins.map(function (x) { return x.n; }), L.map(function (l) { return (l[0] + l[1]) / 2; })].concat(seeds || []).filter(function (p) { return p && p.length === n && inside(p); })
            .map(function (p) { return Array.from(p, function (x, i) { return Math.min(L[i][1], Math.max(L[i][0], x)); }); });
        function refine(j, x0, sign) {
            if (!x0) { return null; }
            var x = x0.slice(), st = L.map(function (l) { return (l[1] - l[0]) / Math.max(1, kk - 1); });
            function val(p) { for (var i = 0; i < n; i++) { v[i] = p[i]; } evalAll(fns, n, v); cnt++; var z = v[n + j]; if (!fin(z)) { bad[j]++; return -Infinity; } return sign * z; }
            var best = val(x), loops = 0;
            while (loops++ < 400) {
                var moved = false;
                for (var i = 0; i < n && !moved; i++) {
                    if (!(st[i] > 0)) { continue; }
                    for (var d = -1; d <= 1; d += 2) {
                        var y = x.slice(); y[i] = Math.min(L[i][1], Math.max(L[i][0], x[i] + d * st[i]));
                        if (y[i] === x[i]) { continue; }
                        var f = val(y);
                        if (f > best + 1e-15 * Math.abs(best)) { best = f; x = y; moved = true; break; }
                    }
                }
                if (!moved) {
                    var any = false;
                    for (i = 0; i < n; i++) { st[i] /= 2; if (st[i] > 1e-12 * (Math.abs(L[i][1] - L[i][0]) + 1e-300)) { any = true; } }
                    if (!any) { break; }
                }
            }
            return { z: sign * best, x: x };
        }
        function gridPt(ix) { return ix ? ix.map(function (q, i) { return lv[i][q]; }) : null; }
        for (var jj = 0; jj < m; jj++) {
            [-1, 1].forEach(function (sign) {
                var list = [gridPt(sign < 0 ? amn[jj] : amx[jj])].concat(starts), bestR = null;
                list.forEach(function (p) { var a = refine(jj, p, sign); if (a && fin(a.z) && (!bestR || sign * a.z > sign * bestR.z)) { bestR = a; } });
                if (!bestR) { return; }
                if (sign < 0) { if (bestR.z < mn[jj]) { mn[jj] = bestR.z; } ptMin[jj] = bestR.x; } else { if (bestR.z > mx[jj]) { mx[jj] = bestR.z; } ptMax[jj] = bestR.x; }
            });
        }
        /* proven bounds: boxes split where their interval is widest, the box with the worst bound first, until the bound meets the
           best value found or the boxes run out */
        var bMin = Array(m).fill(-Infinity), bMax = Array(m).fill(Infinity), proven = Array(m).fill(false);
        function bound(j, sign, found) {
            var heap = [], used = 0, budget = Math.max(400, Math.floor(6000 / Math.max(1, m)));
            function push(e) { heap.push(e); var i = heap.length - 1; while (i > 0) { var pi = (i - 1) >> 1; if (heap[pi].u >= heap[i].u) { break; } var t = heap[pi]; heap[pi] = heap[i]; heap[i] = t; i = pi; } }
            function pop() { var top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; var i = 0; for (;;) { var l = 2 * i + 1, r = l + 1, b = i; if (l < heap.length && heap[l].u > heap[b].u) { b = l; } if (r < heap.length && heap[r].u > heap[b].u) { b = r; } if (b === i) { break; } var t = heap[b]; heap[b] = heap[i]; heap[i] = t; i = b; } } return top; }
            function box(B) { var V = B.slice(); for (var q = 0; q < m; q++) { V.push(null); } ievalAll(fns, n, V); used++; var r = V[n + j]; return { B: B, u: iok(r) ? (sign > 0 ? r[1] : -r[0]) : Infinity }; }
            var best = sign * found, scale = Math.max(Math.abs(found), Math.abs(mx[j] - mn[j]), 1e-12), tol = 1e-9 * scale;
            push(box(L.map(function (l) { return [l[0], l[1]]; })));
            while (heap.length && used < budget) {
                if (heap[0].u - best <= tol) { break; }
                var e = pop(), B = e.B, w = -1, d = -1;
                for (var i = 0; i < n; i++) { var span = L[i][1] - L[i][0]; if (span > 0) { var rel = (B[i][1] - B[i][0]) / span; if (rel > w) { w = rel; d = i; } } }
                if (d < 0) { push(e); break; }
                var mid = (B[d][0] + B[d][1]) / 2, p = B.map(function (q) { return (q[0] + q[1]) / 2; });
                for (i = 0; i < n; i++) { v[i] = p[i]; } evalAll(fns, n, v); cnt++; var z = v[n + j];
                if (!fin(z)) { bad[j]++; break; }                       /* a point inside the tolerances with no value: nothing can be proven */
                if (sign * z > best) { best = sign * z; }
                var b1 = B.slice(), b2 = B.slice(); b1[d] = [B[d][0], mid]; b2[d] = [mid, B[d][1]];
                push(box(b1)); push(box(b2));
            }
            var top = heap.length ? heap[0].u : best; if (bad[j]) { top = Infinity; }
            return { b: sign * top, best: sign * best, ok: isFinite(top) && top - best <= Math.max(tol, 1e-7 * scale) };
        }
        for (jj = 0; jj < m; jj++) {
            if (!fns[jj] || !fns[jj].I || !fin(mn[jj]) || !fin(mx[jj])) { continue; }
            var up = bound(jj, 1, mx[jj]), dn = bound(jj, -1, mn[jj]);
            if (up.best > mx[jj]) { mx[jj] = up.best; } if (dn.best < mn[jj]) { mn[jj] = dn.best; }
            bMax[jj] = up.b; bMin[jj] = dn.b; proven[jj] = up.ok && dn.ok && !bad[jj];
        }
        return { min: mn, max: mx, argMin: amn, argMax: amx, ptMin: ptMin, ptMax: ptMax, k: kk, cycles: cnt, bad: bad, full: full, bMin: bMin, bMax: bMax, proven: proven };
    }
    /* a small fast generator, so a run can be repeated exactly */
    function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
    function monte(ins, fns, N, seed) {
        var n = ins.length, m = fns.length, R = rng(seed || 12345), out = [], j, i, spare = null;
        for (j = 0; j < m; j++) { out.push(new Float64Array(N)); }
        var L = ins.map(lim), M = L.map(function (l) { return (l[0] + l[1]) / 2; }), Sg = ins.map(sigma), v = new Float64Array(n + m);
        function gauss() { if (spare !== null) { var s = spare; spare = null; return s; } var u = 0, w = 0; while (u === 0) { u = R(); } w = R(); var r = Math.sqrt(-2 * Math.log(u)); spare = r * Math.sin(2 * Math.PI * w); return r * Math.cos(2 * Math.PI * w); }
        var aMax = Array(m).fill(-Infinity), aMin = Array(m).fill(Infinity), sMax = Array(m).fill(null), sMin = Array(m).fill(null);
        for (var c = 0; c < N; c++) {
            var adm = true;
            for (i = 0; i < n; i++) {
                var d = ins[i].dist, l = L[i];
                v[i] = d <= 2 ? M[i] + Sg[i] * gauss() : d === 3 ? l[0] + (l[1] - l[0]) * R() : l[0] + (l[1] - l[0]) * (R() + R()) / 2;
                if (v[i] < l[0] || v[i] > l[1]) { adm = false; }
            }
            evalAll(fns, n, v);
            for (j = 0; j < m; j++) {
                var zz = v[n + j]; out[j][c] = zz;
                /* a product with every input inside its tolerance: a start for the worst case search */
                if (adm && fin(zz)) { if (zz > aMax[j]) { aMax[j] = zz; sMax[j] = Array.from(v.slice(0, n)); } if (zz < aMin[j]) { aMin[j] = zz; sMin[j] = Array.from(v.slice(0, n)); } }
            }
        }
        return out.map(function (a, jx) {
            var s = 0, s2 = 0, mn = Infinity, mx = -Infinity, ok = 0, k;
            for (k = 0; k < N; k++) { var z = a[k]; if (!fin(z)) { continue; } ok++; s += z; if (z < mn) { mn = z; } if (z > mx) { mx = z; } }
            var mean = ok ? s / ok : NaN;
            for (k = 0; k < N; k++) { var zz = a[k]; if (fin(zz)) { s2 += (zz - mean) * (zz - mean); } }
            return { data: a, n: ok, mean: mean, s: ok > 1 ? Math.sqrt(s2 / (ok - 1)) : 0, min: mn, max: mx, bad: N - ok, seedMax: sMax[jx], seedMin: sMin[jx] };
        });
    }
    /* the share of samples within limits (either limit may be missing) */
    function within(r, LL, UL) {
        if (!r.data.length) { return { y: NaN, ppm: NaN, below: 0, above: 0 }; }
        if (!r.n) { return { y: 0, ppm: 1e6, below: 0, above: 0 }; }                  /* no product gives a number: none is good */
        var lo = 0, hi = 0, a = r.data;
        for (var k = 0; k < a.length; k++) { var z = a[k]; if (!fin(z)) { continue; } if (fin(LL) && z < LL) { lo++; } else if (fin(UL) && z > UL) { hi++; } }
        var out = (lo + hi + r.bad) / a.length;
        return { y: 100 * (1 - out), ppm: 1e6 * out, below: lo, above: hi };
    }
    function histogram(r, bins, lo, hi) {
        var a = r.data, h = new Array(bins).fill(0), w = (hi - lo) / bins;
        if (!(w > 0)) { return { h: h, lo: lo, hi: hi, w: 0 }; }
        for (var k = 0; k < a.length; k++) { var z = a[k]; if (!fin(z)) { continue; } var b = Math.floor((z - lo) / w); if (b === bins) { b--; } if (b >= 0 && b < bins) { h[b]++; } }
        return { h: h, lo: lo, hi: hi, w: w };
    }
    /* the partial derivative of each result to each input at the means, by central differences, and the linear estimates */
    function sens(ins, fns) {
        var n = ins.length, m = fns.length, L = ins.map(lim), M = L.map(function (l) { return (l[0] + l[1]) / 2; }), Sg = ins.map(sigma), v = new Float64Array(n + m);
        for (var i = 0; i < n; i++) { v[i] = M[i]; }
        var z0 = Array.from(evalAll(fns, n, v).slice(n)), S = [];
        for (i = 0; i < n; i++) {
            var h = Math.max((L[i][1] - L[i][0]) / 100, Math.abs(M[i]) * 1e-7, 1e-9), vp = new Float64Array(n + m), vm = new Float64Array(n + m);
            for (var q = 0; q < n; q++) { vp[q] = M[q]; vm[q] = M[q]; }
            vp[i] += h; vm[i] -= h; evalAll(fns, n, vp); evalAll(fns, n, vm);
            S.push(Array.from({ length: m }, function (_, j) { return (vp[n + j] - vm[n + j]) / (2 * h); }));
        }
        var lin = z0.map(function (z, j) {
            var wc = 0, vr = 0;
            for (var i = 0; i < n; i++) { var d = S[i][j]; wc += Math.abs(d) * (L[i][1] - L[i][0]) / 2; vr += d * d * Sg[i] * Sg[i]; }
            return { z: z, wc: wc, s: Math.sqrt(vr), share: ins.map(function (_, i) { var d = S[i][j], t = d * d * Sg[i] * Sg[i]; return vr > 0 ? t / vr : 0; }) };
        });
        return { d: S, lin: lin };
    }
    window.TOL3D = { parse: parse, FUN: FUN, DISTS: DISTS, lim: lim, sigma: sigma, evalAll: evalAll, worst: worst, monte: monte, within: within, histogram: histogram, sens: sens, rng: rng };
})();
