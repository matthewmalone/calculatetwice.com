/* stack-ui.js – the table of rows shared by the tolerance analysis pages and the Belt Length page: one row per dimension
   or pulley, its columns given by each page, values kept in millimetres and shown in the reader's units. Shared code: calc-core.js. */
(function () {
    'use strict';
    var C = window.CORE;
    if (!C) { return; }
    var esc = C.esc, LET = 'ABCDEFGHIJKLMNOPQRSTUVWXY';
    function fin(x) { return typeof x === 'number' && isFinite(x); }
    function imp() { return C.units === 'imp'; }
    function trim(x, d) { return fin(x) ? String(+(+x).toFixed(d)) : ''; }
    /* sizes and deviations in mm or inches */
    function lenDec() { return imp() ? 4 : 3; }
    function devDec() { return imp() ? 5 : 4; }
    function len(mm, d) { if (!fin(mm)) { return '–'; } var dd = d === undefined ? lenDec() : d, v = C.fromSI('len', mm); if (Math.abs(v) < 0.5 * Math.pow(10, -dd)) { v = 0; } return C.num(v, dd); }
    function dev(mm, d) {
        if (!fin(mm)) { return '–'; }
        var dd = d === undefined ? devDec() : d, v = C.fromSI('len', mm), t = C.num(Math.abs(v), dd);
        if (+Math.abs(v).toFixed(dd) === 0) { return '0'; }
        return (v < 0 ? '−' : '+') + t;
    }
    /* a deviation with trailing zeros dropped, for labels */
    function devS(mm) { if (!fin(mm)) { return '–'; } var v = +C.fromSI('len', mm).toFixed(devDec()); return v === 0 ? '0' : (v < 0 ? '−' : '+') + String(Math.abs(v)); }
    function lenS(mm) { if (!fin(mm)) { return '–'; } var v = +C.fromSI('len', mm).toFixed(lenDec()); return String(v === 0 ? 0 : v); }
    /* cols: [{ k, type: 'text' | 'dir' | 'len' | 'dev' | 'check' | 'select' | 'num', head, opts (select: [[value, text]]), min, max, kind (num),
       dec (num), place (placeholder), w (class) }] */
    function table(o) {
        var el = o.el, rows = o.rows, cols = o.cols;
        el.innerHTML = '<thead><tr><th></th>' + cols.map(function (c) { return '<th' + (c.type === 'check' ? ' class="text-center"' : '') + '>' + esc(typeof c.head === 'function' ? c.head() : c.head) + '</th>'; }).join('') + '</tr></thead><tbody>'
            + rows.map(function (r, i) {
                var nm = (o.rowName ? o.rowName(i) : 'Dimension ' + LET[i]);
                return '<tr><th scope="row">' + (o.rowLabel ? o.rowLabel(i) : LET[i]) + '</th>' + cols.map(function (c, j) {
                    var id = (o.prefix || 'sk') + i + '_' + j, lab = nm + ', ' + (typeof c.head === 'function' ? c.head() : c.head);
                    if (c.type === 'text') { return '<td><input type="text" class="form-control form-control-sm ' + (c.w || 'sk-c-name') + '" id="' + id + '" maxlength="' + (c.max || 40) + '" spellcheck="false" aria-label="' + esc(lab) + '"></td>'; }
                    if (c.type === 'dir') { return '<td><select class="form-select form-select-sm sk-c-dir" id="' + id + '" aria-label="' + esc(lab) + '"><option value="1">+ Increasing</option><option value="-1">− Decreasing</option></select></td>'; }
                    if (c.type === 'label') { return '<td class="text-body-secondary small" id="' + id + '">' + esc(c.text(r)) + '</td>'; }
                    if (c.type === 'check') { return '<td class="text-center"><input type="checkbox" class="form-check-input" id="' + id + '" aria-label="' + esc(lab) + '"></td>'; }
                    if (c.type === 'select') { var op = typeof c.opts === 'function' ? c.opts(r) : c.opts; return '<td><select class="form-select form-select-sm ' + (c.w || 'sk-c-sel') + '" id="' + id + '" aria-label="' + esc(lab) + '">' + op.map(function (x) { return '<option value="' + esc(x[0]) + '">' + esc(x[1]) + '</option>'; }).join('') + '</select></td>'; }
                    return '<td><input type="number" class="form-control form-control-sm ' + (c.w || 'sk-c-num') + '" id="' + id + '" step="any" inputmode="decimal"' + (c.place ? ' placeholder="' + esc(typeof c.place === 'function' ? c.place(r) : c.place) + '"' : '') + ' aria-label="' + esc(lab) + '"></td>';
                }).join('') + '</tr>';
            }).join('') + '</tbody>';
        rows.forEach(function (r, i) {
            cols.forEach(function (c, j) {
                var e = document.getElementById((o.prefix || 'sk') + i + '_' + j);
                if (c.type === 'label') { return; }
                if (c.type === 'text') { e.value = r[c.k] || ''; e.addEventListener('input', function () { r[c.k] = this.value.slice(0, c.max || 40); o.changed(c.k, i); }); return; }
                if (c.type === 'dir' || c.type === 'select') { e.value = String(r[c.k]); e.addEventListener('change', function () { r[c.k] = c.str ? this.value : +this.value; o.changed(c.k, i); }); return; }
                if (c.type === 'check') { e.checked = !!r[c.k]; e.addEventListener('change', function () { r[c.k] = this.checked; o.changed(c.k, i); }); return; }
                var kind = c.kindOf ? c.kindOf(r) : c.type === 'len' || c.type === 'dev' ? 'len' : c.kind, dec = c.decOf ? c.decOf(r) : c.type === 'len' ? lenDec() + 1 : c.type === 'dev' ? devDec() : (c.dec === undefined ? 4 : c.dec);
                e.value = r[c.k] === null || r[c.k] === undefined ? '' : trim(kind ? C.fromSI(kind, r[c.k]) : r[c.k], dec);
                C.box(e, c.min, c.max, kind); if (typeof c.int === 'function' ? c.int(r) : c.int) { e.setAttribute('data-int', ''); }
                e.addEventListener('input', function () {
                    var t = this.value.trim(), x = parseFloat(t), si = kind ? C.toSI(kind, x) : x;
                    if (t === '' && c.nul) { this.classList.remove('is-invalid'); r[c.k] = null; o.changed(c.k, i); return; }
                    if (t === '' || !fin(x) || si < c.min || si > c.max) { this.classList.add('is-invalid'); return; }
                    this.classList.remove('is-invalid'); r[c.k] = si; o.changed(c.k, i);
                });
            });
        });
    }
    /* the number-of-rows list */
    function count(sel, lo, hi, n) { var s = ''; for (var i = lo; i <= hi; i++) { s += '<option value="' + i + '">' + i + '</option>'; } sel.innerHTML = s; sel.value = String(n); }
    /* check saved rows against their columns; anything out of range back to the default row's value */
    function validRows(rows, cols, def, lo, hi) {
        if (!Array.isArray(rows) || rows.length < lo || rows.length > hi) { return JSON.parse(JSON.stringify(def)); }
        return rows.map(function (r, i) {
            var d = def[Math.min(i, def.length - 1)], o = {};
            if (!r || typeof r !== 'object') { return JSON.parse(JSON.stringify(d)); }
            Object.keys(d).forEach(function (k) { o[k] = r[k] === undefined ? d[k] : r[k]; });
            cols.forEach(function (c) {
                var v = o[c.k];
                if (c.type === 'label') { return; }
                if (c.type === 'text') { o[c.k] = typeof v === 'string' ? v.slice(0, c.max || 40) : ''; }
                else if (c.type === 'dir') { o[c.k] = v === -1 ? -1 : 1; }
                else if (c.type === 'check') { o[c.k] = v === true; }
                else if (c.type === 'select') { var op = typeof c.opts === 'function' ? c.opts(o) : c.opts; if (!op.some(function (x) { return String(x[0]) === String(v); })) { o[c.k] = d[c.k]; } }
                else if (v === null && c.nul) { o[c.k] = null; }
                else if (!fin(v) || v < c.min || v > c.max) { o[c.k] = d[c.k]; }
            });
            return o;
        });
    }
    window.SUI = { LET: LET, table: table, count: count, validRows: validRows, len: len, dev: dev, devS: devS, lenS: lenS, lenDec: lenDec, devDec: devDec, imp: imp };
})();
