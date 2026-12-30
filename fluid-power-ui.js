/* fluid-power-ui.js – shared page handling for the hydraulics and pneumatics pages: settings, units, lists of rows, result tables
   and the pen that draws their figures. Each page gives its defaults, its calculation and what to show.
   Shared code: calc-core.js, form-ui.js. */
(function () {
    'use strict';
    var C = window.CORE, U = window.FUI, PI = Math.PI, NB = ' ';
    function fin(x) { return typeof x === 'number' && isFinite(x); }
    function sig(x, n) { if (!isFinite(x)) { return '–'; } var a = Math.abs(x); if (a === 0) { return '0'; } var d = Math.max(0, Math.min(8, (n || 4) - 1 - Math.floor(Math.log10(a)))); return C.num(x, d); }
    function show(kind, v, n) { return fin(v) ? sig(C.fromSI(kind, v), n || 4) + NB + C.unit(kind) : '–'; }

    /* a minimum rounded up and a maximum rounded down, so that the figure shown works when it is entered. ok(si): a check the rounded value has to pass, in SI */
    function least(kind, v, n, ok) { return fin(v) ? C.safe(kind, v, n || 4, 1, ok).t : '–'; }
    function most(kind, v, n, ok) { return fin(v) ? C.safe(kind, v, n || 4, -1, ok).t : '–'; }

    function mostN(kind, v, n) { if (!fin(v)) { return '–'; } var q = C.safe(kind, v, n || 4, -1); return C.num(q.x, q.d); }
    function leastN(kind, v, n) { if (!fin(v)) { return '–'; } var q = C.safe(kind, v, n || 4, 1); return C.num(q.x, q.d); }          /* the same without its unit, for a table */

    /* the shared line chart. A page still gives its results when the chart file is missing */
    function chart(o) { return window.CHARTDRAW ? window.CHARTDRAW.chart(o) : ''; }

    /* ── The pen ── */
    function f(v) { v = +v; return isFinite(v) ? +v.toFixed(1) : 0; }
    function Pen() { this.s = ''; }
    Pen.prototype = {
        add: function (t) { this.s += t; },
        line: function (x1, y1, x2, y2, cls) { this.s += '<line x1="' + f(x1) + '" y1="' + f(y1) + '" x2="' + f(x2) + '" y2="' + f(y2) + '" class="' + cls + '"/>'; },
        poly: function (pts, cls) { this.s += '<polygon points="' + pts.map(function (p) { return f(p[0]) + ',' + f(p[1]); }).join(' ') + '" class="' + cls + '"/>'; },
        pline: function (pts, cls) { this.s += '<polyline points="' + pts.map(function (p) { return f(p[0]) + ',' + f(p[1]); }).join(' ') + '" class="' + cls + '"/>'; },
        path: function (d, cls) { this.s += '<path d="' + d + '" class="' + cls + '"/>'; },
        circle: function (x, y, r, cls) { this.s += '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(Math.max(0, r)) + '" class="' + cls + '"/>'; },
        rect: function (x, y, w, h, cls, r) { this.s += '<rect x="' + f(x) + '" y="' + f(y) + '" width="' + f(Math.max(0, w)) + '" height="' + f(Math.max(0, h)) + '"' + (r ? ' rx="' + f(r) + '"' : '') + ' class="' + cls + '"/>'; },
        text: function (x, y, t, cls, anchor) { if (t) { this.s += '<text x="' + f(x) + '" y="' + f(y) + '" class="' + (cls || 'wd-dtxt') + '"' + (anchor ? ' text-anchor="' + anchor + '"' : '') + '>' + C.esc(t) + '</text>'; } },
        head: function (x, y, ang, cls, s) { if (cls === 'bs-dimhead') { window.CORE.slash(this, x, y, ang); return; } s = s || 7; this.poly([[x, y], [x - s * Math.cos(ang - 0.42), y - s * Math.sin(ang - 0.42)], [x - s * Math.cos(ang + 0.42), y - s * Math.sin(ang + 0.42)]], cls); },
        /* an arrow: the line stops inside the head */
        arrow: function (x1, y1, x2, y2, cls, hcls, s) { s = s || 8; var g = Math.atan2(y2 - y1, x2 - x1), c = s * 0.8; this.line(x1, y1, x2 - c * Math.cos(g), y2 - c * Math.sin(g), cls || 'fl-force'); this.head(x2, y2, g, hcls || 'fl-head', s); },
        ext: function (x1, y1, x2, y2) { this.line(x1, y1, x2, y2, 'wd-ext'); },
        dimH: function (x1, x2, y, t, below) { this.line(x1, y, x2, y, 'wd-dim'); this.head(x1, y, PI, 'bs-dimhead', 5); this.head(x2, y, 0, 'bs-dimhead', 5); this.text((x1 + x2) / 2, below ? y + 15 : y - 6, t, 'wd-dtxt cd-bg', 'middle'); },
        /* an upright dimension with its text turned along it, to the left of the line, or on the right with side 1 */
        dimV: function (x, y1, y2, t, side) {
            var a = Math.min(y1, y2), b = Math.max(y1, y2);
            this.line(x, a, x, b, 'wd-dim'); this.head(x, a, -PI / 2, 'bs-dimhead', 5); this.head(x, b, PI / 2, 'bs-dimhead', 5);
            if (t) { var tx = side ? x + 14 : x - 6, ty = (a + b) / 2; this.s += '<text x="' + f(tx) + '" y="' + f(ty) + '" class="wd-dtxt cd-bg" text-anchor="middle" transform="rotate(-90 ' + f(tx) + ' ' + f(ty) + ')">' + C.esc(t) + '</text>'; }
        },
        /* the triangle and strokes that mark the level of a liquid */
        level: function (x, y) { this.poly([[x, y], [x - 6, y - 8], [x + 6, y - 8]], 'fl-tri'); this.line(x - 8, y + 4, x + 8, y + 4, 'fl-surf'); this.line(x - 4, y + 8, x + 4, y + 8, 'fl-surf'); },
        /* hatching along a fixed face from (x, y1) to (x, y2), on the side given */
        wall: function (x, y1, y2, side) { this.line(x, y1, x, y2, 'hy-fixed'); for (var y = y1; y < y2 - 2; y += 7) { this.line(x, y + 7, x + side * 7, y, 'hy-hatch'); } }
    };
    function svg(W, H, P, label) { return '<svg viewBox="0 0 ' + f(W) + ' ' + f(H) + '" width="' + f(W) + '" height="' + f(H) + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + C.esc(label) + '">' + P.s + '</svg>'; }
    function legend(items) { return '<figcaption class="small text-body-secondary d-flex flex-wrap justify-content-center column-gap-3">' + items.map(function (x) { return '<span><span class="' + (x[2] ? 'sm-sw ' : 'sm-ln ') + x[0] + '"></span> ' + C.esc(x[1]) + '</span>'; }).join('') + '</figcaption>'; }

    /* ── A page. o: key (settings), def (defaults), anchor (its first section), ready (true when its files are loaded), init(),
       rows(S) shows and hides boxes, lists (tables of rows to fill in), calc(S) gives the results or { err }, out(S, r, H) writes
       them, figs(S, r, H, w) draws, w the width of one figure ── */
    function page(o) {
        var $ = C.$, esc = C.esc, DEF = o.def, X = null, Sx = null, queued = false;
        if (o.ready === false) { $('libAlert').hidden = false; return; }
        function fromQuery(q) { if (!q.has('s')) { return null; } try { var s = JSON.parse(q.get('s')); return s && typeof s === 'object' ? s : null; } catch (e) { return null; } }
        C.clears = true;                                                          /* calc-core.js then leaves out its note on old results, as there are none */
        if (o.init) { o.init(); }
        var S = C.load(o.key, DEF, fromQuery);
        if (o.old) { o.old(S); }                                                  /* settings of an earlier version of the page, from a link or the browser */
        C.units = S.u = S.u === 'imp' ? 'imp' : 'si';
        U.valid(S, DEF);
        function checkLists() {
            (o.lists || []).forEach(function (L) {
                var d = DEF[L.key], a = Array.isArray(S[L.key]) && S[L.key].length && S[L.key].length <= L.max ? S[L.key] : d;
                S[L.key] = a.map(function (row, i) {
                    var q = Array.isArray(row) ? row : [], e = d[Math.min(i, d.length - 1)];
                    return L.cols.map(function (c, j) { return c.opts ? (c.opts.some(function (p) { return p[0] === q[j]; }) ? q[j] : e[j]) : fin(q[j]) && q[j] >= c.min && q[j] <= c.max && (c.d !== 0 || q[j] === Math.round(q[j])) ? q[j] : e[j]; });
                });
            });
        }
        checkLists();
        C.save(o.key, S);
        function queue() { if (!queued) { queued = true; requestAnimationFrame(function () { queued = false; render(); }); } }
        function changed() { C.save(o.key, S); queue(); }
        function after(k) { if (k === 'u') { C.units = S.u; U.fill(S); (o.lists || []).forEach(fillList); } if (o.after && o.after(S, k)) { U.fill(S); (o.lists || []).forEach(fillList); } if (o.rows) { o.rows(S); } }
        U.bind(S, changed, after, null, queue);
        /* earlier settings, or those of a file, put back while the page is open */
        C.restore = function (all) {
            var s = all[o.key]; if (!s || typeof s !== 'object') { return false; }
            Object.keys(DEF).forEach(function (k) { S[k] = k in s && (typeof s[k] === typeof DEF[k] || DEF[k] === null || s[k] === null) ? s[k] : JSON.parse(JSON.stringify(DEF[k])); });
            if (o.old) { o.old(S); } C.units = S.u = S.u === 'imp' ? 'imp' : 'si'; U.valid(S, DEF); checkLists();
            if (document.activeElement && document.activeElement.blur && document.activeElement.hasAttribute('data-k')) { document.activeElement.blur(); }
            U.fill(S); (o.lists || []).forEach(fillList); if (o.rows) { o.rows(S); } C.save(o.key, S); queue(); return true;
        };
        /* the buttons beside a result that set a size: { t (text), set (settings to change, or a function that finds them when pressed) }, or { same: true } when the size is already the one that would be set */
        var FIX = [];
        function fixes(id, a) { FIX = FIX.filter(function (q) { return q[0] !== id; }).concat(a); }
        function fixHtml(id, q, n) { return !q ? '' : q.same ? '<span class="ct-same">' + esc(q.t || 'Smallest that passes') + '</span>' : '<button type="button" class="btn btn-outline-primary btn-sm ct-fix d-print-none" data-fix="' + id + ':' + n + '">' + esc(q.t) + '</button>'; }
        $('main').addEventListener('click', function (e) {
            var b = e.target.closest ? e.target.closest('[data-fix]') : null, q; if (!b) { return; }
            q = FIX.filter(function (x) { return x[0] + ':' + x[1] === b.getAttribute('data-fix'); })[0]; if (!q) { return; }
            var set = typeof q[2].set === 'function' ? q[2].set() : q[2].set; if (set) { apply(set); }
        });
        function apply(set) {
            Object.keys(set).forEach(function (k) { S[k] = set[k]; });
            Object.keys(set).forEach(function (k) { if (o.after) { o.after(S, k); } });
            U.fill(S); (o.lists || []).forEach(fillList); if (o.rows) { o.rows(S); } changed();
        }
        C.onBad = queue;
        /* the rows of a list: a heading over the columns, then a line of boxes for each */
        function fillList(L) {
            var rows = S[L.key], n = $(L.count);
            if (n) { n.value = String(rows.length); }
            function unit(c) { return c.kind ? C.unit(c.kind) : c.unit || ''; }
            var cls = L.cls || 'fl-parts5';
            $(L.box).innerHTML = '<div class="calc-row hy-lhead"><span class="calc-label"></span><div class="' + cls + ' small text-body-secondary">' + L.cols.map(function (c) { var u = unit(c); return '<span>' + esc(c.name) + (u ? ' (' + esc(u) + ')' : '') + '</span>'; }).join('') + '</div></div>'
                + rows.map(function (row, i) {
                    return '<div class="calc-row wd-sub"><span class="calc-label">' + esc(L.label(i)) + '</span><div class="' + cls + '">' + L.cols.map(function (c, j) {
                        var id = L.key + i + '_' + j, u = unit(c), al = esc(L.label(i) + ', ' + c.name.toLowerCase() + (u ? ' in ' + u : ''));
                        if (c.opts) { return '<select class="form-select" id="' + id + '" aria-label="' + al + '">' + c.opts.map(function (p) { return '<option value="' + esc(p[0]) + '">' + esc(p[1]) + '</option>'; }).join('') + '</select>'; }
                        return '<input type="number" class="form-control" id="' + id + '" step="any" inputmode="decimal" aria-label="' + al + '" title="' + esc(c.name + (u ? ' (' + u + ')' : '')) + '">';
                    }).join('') + '</div></div>';
                }).join('');
            rows.forEach(function (row, i) {
                L.cols.forEach(function (c, j) {
                    var el = $(L.key + i + '_' + j);
                    if (c.opts) { el.value = row[j]; el.addEventListener('change', function () { S[L.key][i][j] = this.value; changed(); }); return; }
                    el.value = U.trim(c.kind ? C.fromSI(c.kind, row[j]) : row[j], c.kind ? C.dec(c.kind) + 1 : c.d === undefined ? 3 : c.d);
                    C.box(el, c.min, c.max, c.kind); if (c.d === 0) { el.setAttribute('data-int', ''); }
                    el.addEventListener('input', function () {
                        if (!S[L.key][i]) { return; }                                             /* a box of a row that has gone */
                        var x = parseFloat(this.value), si = c.kind ? C.toSI(c.kind, x) : x;
                        if (!fin(x) || si < c.min || si > c.max || (c.d === 0 && si !== Math.round(si))) { this.classList.add('is-invalid'); queue(); return; }
                        this.classList.remove('is-invalid'); S[L.key][i][j] = si; changed();
                    });
                });
            });
        }
        (o.lists || []).forEach(function (L) {
            var n = $(L.count);
            if (!n) { return; }
            n.innerHTML = Array.apply(null, Array(L.max)).map(function (x, i) { return '<option value="' + (i + 1) + '">' + (i + 1) + '</option>'; }).join('');
            n.addEventListener('change', function () { var k = +this.value, a = S[L.key]; while (a.length < k) { a.push(a[a.length - 1].slice()); } S[L.key] = a.slice(0, k); fillList(L); changed(); });
        });
        /* a box in use with a value that cannot be used, and what it asks for */
        function badBox() { return Array.prototype.filter.call($('calcForm').querySelectorAll('.is-invalid'), function (el) { return !el.closest('[hidden]'); })[0] || null; }
        /* a limit in four figures, rounded into the range */
        function edge(k, v, side) { if (!v) { return sig(k ? C.fromSI(k, v) : v, 4); } var q = C.safe(k, v, 4, side); return C.num(q.x, q.d); }
        function asks(el) {
            var lab = document.querySelector('label[for="' + el.id + '"]'), nm = el.getAttribute('aria-label'), k = el.getAttribute('data-kind'), lo = +el.getAttribute('data-min'), hi = +el.getAttribute('data-max'), it = el.hasAttribute('data-int'), un = el.nextElementSibling, c = null;
            if (!nm && lab) { nm = lab.childNodes[0].textContent.trim(); }
            (o.lists || []).forEach(function (L) { S[L.key].forEach(function (row, i) { L.cols.forEach(function (q, j) { if (el.id === L.key + i + '_' + j) { c = q; } }); }); });
            if (c) { lo = c.min; hi = c.max; k = c.kind; it = c.d === 0; }
            var u = k ? C.unit(k) : c ? c.unit || '' : un && un.classList.contains('input-group-text') ? un.textContent : '';
            return (nm || 'A box') + ' needs ' + (it ? 'a whole number' : 'a value') + ' from ' + edge(k, lo, 1) + ' to ' + edge(k, hi, -1) + (u && !c ? NB + u : '') + '.';
        }
        C.shareButtons(function () { return C.link({ s: JSON.stringify(S) }) + '#' + o.anchor; });
        var H = {
            sig: sig, show: show, imp: function () { return S.u === 'imp'; },
            status: function (t, c, n) { $('status').textContent = t; $('status').className = 'badge text-bg-' + (c || 'success'); C.aside(n); },   /* n: a detail shown beside the badge */
            place: function (a, b) { $('placeName').textContent = a; $('placeSub').textContent = b || ''; },
            facts: function (a) { $('facts').innerHTML = a.map(function (q, i) { return '<div class="' + (q[3] === false ? 'sm-bad' : q[3] ? 'sm-ok' : '') + '"><dt>' + esc(q[0]) + '</dt><dd>' + esc(q[1]) + '<small>' + esc(q[2] || '') + '</small>' + fixHtml('f', q[4], i) + '</dd></div>'; }).join(''); fixes('f', a.map(function (q, i) { return ['f', i, q[4]]; }).filter(function (q) { return q[2]; })); },
            note: function (t) { $('note').textContent = t; },
            table: function (rows) { $('resTable').innerHTML = '<tbody>' + rows.map(function (q) { return '<tr><th scope="row">' + esc(q[0]) + '</th><td class="calc-num">' + esc(q[1]) + '</td><td class="text-body-secondary">' + esc(q[2] || '') + '</td></tr>'; }).join('') + '</tbody>'; },
            /* a second table. mark: the row to pick out, id: another table than the usual one */
            grid: function (heads, rows, mark, id) {
                $(id || 'partTable').innerHTML = '<thead><tr>' + heads.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>'
                    + rows.map(function (r, i) { return '<tr' + (i === mark ? ' class="table-primary"' : '') + '>' + r.map(function (c, j) { return j ? '<td class="calc-num">' + esc(c) + '</td>' : '<td>' + esc(c) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody>';
            },
            /* the table of checks. rows: [name, value, allowed, 1 pass, 0 note, −1 fail or null for a value only, a button that sets a size or nothing] */
            checks: function (rows, heads, id) {
                var R = { '1': '<span class="sm-pass">Pass</span>', '0': '<span class="text-warning-emphasis fw-semibold">Note</span>', '-1': '<span class="sm-fail">Fail</span>' }, any = rows.some(function (x) { return x[4]; }), tag = id || 'partTable';
                fixes(tag, rows.map(function (x, i) { return [tag, i, x[4]]; }).filter(function (x) { return x[2]; }));
                $(tag).innerHTML = '<thead><tr>' + (heads || ['Check', 'Value', 'Limit', 'Result']).concat(any ? ['Size'] : []).map(function (h) { return '<th scope="col">' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.map(function (x, i) {
                    return '<tr' + (x[3] === 0 ? ' class="table-warning"' : x[3] === -1 ? ' class="table-danger"' : '') + '><th scope="row" class="fw-medium">' + esc(x[0]) + '</th><td>' + esc(x[1]) + '</td><td class="text-body-secondary">' + esc(x[2]) + '</td><td>' + (R[x[3]] || '–') + '</td>' + (any ? '<td>' + fixHtml(tag, x[4], i) + '</td>' : '') + '</tr>';
                }).join('') + '</tbody>';
            },
            /* a button that sets the size k to v, or the note that it is the smallest already. none: no size passes */
            size: function (k, v, name, kind, n) { var q = {}; if (!(v > 0)) { return null; } if (Math.abs(S[k] - v) <= 1e-9 * v) { return { same: true }; } q[k] = v; return { t: 'Set ' + name + ' to ' + (kind ? show(kind, v, n || 4) : sig(v, 4)), set: q }; },
            apply: apply,
            bar: function (a, b) { $('barPlace').textContent = a; $('barValue').textContent = b; $('calcBar').hidden = false; },
            legend: legend, two: function () { return window.matchMedia('(min-width: 768px)').matches; }
        };
        /* no result: the old figures, tables and drawings go, so that none of them stands beside inputs they do not belong to */
        function clear(badge, why) {
            H.status(badge, 'danger'); $('facts').innerHTML = ''; H.note(why); H.place(o.name, ''); $('resTable').innerHTML = '';
            if ($('partTable')) { $('partTable').innerHTML = ''; }
            ['figA', 'figB', 'figC', 'figD', 'figE', 'figF', 'figG', 'fitTable', 'clsTable'].forEach(function (id) { var e = $(id); if (e) { e.innerHTML = ''; } }); H.bar(o.name, badge);
        }
        /* o.keep: the results of the last inputs that work stay on the page, dimmed, until the inputs work again */
        function hold(badge, why) { if (!o.keep || !X || X.err) { X = null; clear(badge, why); return; } H.status(badge, 'danger'); H.note(why + ' The page shows the results of the last valid inputs.'); document.body.classList.add('ct-old'); }
        function render() {
            var b = badBox(), r;
            if (b) { hold('Check the inputs', asks(b)); return; }
            r = o.calc(S);
            if (r.err) { hold(r.badge || 'No result', r.err); return; }
            X = r; Sx = o.keep ? JSON.parse(JSON.stringify(S)) : S; document.body.classList.remove('ct-old');
            o.out(S, r, H); figures();
        }
        function figures() { var box = $('figA').parentNode, Wb = box.clientWidth || 800, w = H.two() ? Math.floor((Wb - 24) / 2) : Wb; try { o.figs(Sx || S, X, H, w); } catch (e) { $('figA').innerHTML = ''; $('figB').innerHTML = ''; if (window.console) { console.error(e.stack || e); } } }
        U.fill(S); (o.lists || []).forEach(fillList);
        if (o.rows) { o.rows(S); }
        render();
        var last = '';
        if (window.ResizeObserver) { new ResizeObserver(function () { var w = $('stage').clientWidth + ''; if (w !== last) { last = w; if (X && !X.err) { figures(); } } }).observe($('stage')); }
    }
    /* results that lie outside the range of the box that takes the same quantity, so they cannot be entered here again. list: [box, value as the box stores it, name] */
    function beyond(list) {
        return list.map(function (q) {
            var e = C.$(q[0]), k = e && e.dataset.kind, lo = e ? +e.dataset.min : NaN, hi = e ? +e.dataset.max : NaN, t = function (v) { return k ? show(k, v, 7) : C.num(v, 6) + (q[3] ? NB + q[3] : ''); }, v = q[1];
            return v > hi * (1 + 1e-9) ? q[2] + ' of ' + (k ? show(k, v, 4) : sig(v, 4) + (q[3] ? NB + q[3] : '')) + ' is above the maximum of ' + t(hi) + ' that this page takes as an entry.' : v < lo * (1 - 1e-9) ? q[2] + ' of ' + (k ? show(k, v, 4) : sig(v, 4) + (q[3] ? NB + q[3] : '')) + ' is below the minimum of ' + t(lo) + ' that this page takes as an entry.' : '';
        }).filter(Boolean).map(function (x) { return x + ' '; }).join('');
    }
    window.HUI = { beyond: beyond, page: page, Pen: Pen, svg: svg, sig: sig, show: show, least: least, leastN: leastN, most: most, mostN: mostN, chart: chart, legend: legend, NB: NB };
})();
