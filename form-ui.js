/* form-ui.js – shared form handling for the calculator pages: every input and select marked with data-k is read into the
   settings, checked against its data-min and data-max, shown in the reader's units by its data-kind, and kept. The fluid
   mechanics pages also take the liquid from here, by its temperature or its own properties, and gravity.
   Shared code: calc-core.js, and fluid-engine.js for the liquids. */
(function () {
    'use strict';
    var C = window.CORE, F = window.FLUID;
    function fin(x) { return typeof x === 'number' && isFinite(x); }
    /* a number for a box: d decimals when that is the whole number, all figures of a number typed with up to seven, and six figures of a converted one */
    function trim(x, d) {
        if (!fin(x)) { return ''; } x = +x; var r = +x.toFixed(d), a = Math.abs(x), t = +x.toPrecision(7);
        return String(Math.abs(r - x) <= 1e-11 * a ? r : Math.abs(t - x) <= 1e-12 * a ? t : +x.toPrecision(6));
    }
    /* a box for a count takes whole numbers only */
    function whole(el, v) { return !el.hasAttribute('data-int') || Math.abs(v - Math.round(v)) < 1e-9; }
    /* the fields of a form */
    function fields(root) { return Array.prototype.slice.call((root || document).querySelectorAll('[data-k]')); }
    function decOf(el) { var d = el.getAttribute('data-d'); return d !== null ? +d : null; }
    function kindOf(el) { return el.getAttribute('data-kind'); }
    /* check saved settings against the fields; anything out of range or of the wrong kind goes back to its default */
    function valid(S, DEF, root) {
        fields(root).forEach(function (el) {
            var k = el.getAttribute('data-k'), v = S[k];
            if (el.tagName === 'SELECT') {
                var ok = Array.prototype.some.call(el.options, function (o) { return o.value === String(v); });
                if (!ok && el.options.length) { S[k] = DEF[k]; }
                return;
            }
            if (el.type === 'radio') { return; }
            var lo = +el.getAttribute('data-min'), hi = +el.getAttribute('data-max'), nul = el.hasAttribute('data-null');
            if (v === null && nul) { return; }
            if (!fin(v) || v < lo || v > hi || !whole(el, v)) { S[k] = DEF[k]; }
        });
        fields(root).forEach(function (el) { if (el.type === 'radio') { var k = el.getAttribute('data-k'); var vals = fields(root).filter(function (x) { return x.type === 'radio' && x.getAttribute('data-k') === k; }).map(function (x) { return x.value; }); if (vals.indexOf(String(S[k])) < 0) { S[k] = DEF[k]; } } });
        return S;
    }
    function fill(S, root) {
        document.querySelectorAll('[data-unit]').forEach(function (el) { el.textContent = C.unit(el.getAttribute('data-unit')); });
        fields(root).forEach(function (el) {
            var k = el.getAttribute('data-k'), v = S[k];
            if (el.tagName === 'SELECT') { el.value = String(v); return; }
            if (el.type === 'radio') { el.checked = el.value === String(v); return; }
            if (document.activeElement === el) { return; }
            var kind = kindOf(el), d = decOf(el);
            el.value = v === null || v === undefined ? '' : trim(kind ? C.fromSI(kind, v) : v, d === null ? (kind ? C.dec(kind) + 1 : 4) : d);
            el.classList.remove('is-invalid');
        });
    }
    /* bad, when given, is called whenever a box is left with a value that cannot be used */
    function bind(S, changed, after, root, bad) {
        fields(root).forEach(function (el) {
            var k = el.getAttribute('data-k'), num = el.hasAttribute('data-num');
            if (el.tagName === 'SELECT') { el.addEventListener('change', function () { S[k] = num ? +this.value : this.value; if (after) { after(k); } changed(); }); return; }
            if (el.type === 'radio') { el.addEventListener('change', function () { if (this.checked) { S[k] = num ? +this.value : this.value; if (after) { after(k); } changed(); } }); return; }
            el.addEventListener('input', function () {
                var t = this.value.trim(), x = parseFloat(t), kind = kindOf(el), si = kind ? C.toSI(kind, x) : x;
                var lo = +el.getAttribute('data-min'), hi = +el.getAttribute('data-max'), nul = el.hasAttribute('data-null');
                if (t === '' && nul) { this.classList.remove('is-invalid'); S[k] = null; if (after) { after(k); } changed(); return; }
                if (t === '' || !fin(x) || si < lo || si > hi || !whole(el, si)) { this.classList.add('is-invalid'); if (bad) { bad(el); } return; }
                this.classList.remove('is-invalid'); S[k] = si; if (after) { after(k); } changed();
            });
        });
    }
    /* the liquid: a listed one at a temperature, or the reader's own density, viscosity and bulk modulus */
    function fluidOptions(el) { el.innerHTML = F.FLUIDS.map(function (f, i) { return '<option value="' + i + '">' + C.esc(f[0]) + '</option>'; }).join('') + '<option value="-1">User-defined liquid</option>'; }
    function liquid(S) {
        if (S.fl < 0) { frozen(null); return { rho: S.rho, nu: S.nu, mu: S.nu * S.rho, K: S.K, a: Math.sqrt(S.K / S.rho), own: true }; }
        var p = F.props(S.fl, S.T); p.name = F.FLUIDS[S.fl][0]; p.ice = F.freeze(S.fl, S.T); frozen(p, S); return p;
    }
    /* a warning under the liquid when its temperature is below its freezing point */
    function frozen(p, S) {
        var out = document.getElementById('liqOut'), w = document.getElementById('liqWarn'), t; if (!out) { return; }
        if (!w) { w = document.createElement('div'); w.id = 'liqWarn'; w.className = 'alert alert-warning small mt-2 mb-0'; w.setAttribute('role', 'status'); w.hidden = true; out.closest('.calc-row').insertAdjacentElement('afterend', w); }
        t = p && p.ice !== null ? 'Warning: ' + p.name.toLowerCase() + ' freezes at ' + deg(p.ice) + ' at atmospheric pressure. The results apply only while it stays liquid below this temperature.' + (F.FLUIDS[S.fl][7] && S.T < 0 ? ' The viscosity' + (/^[ws]$/.test(F.FLUIDS[S.fl][6]) ? ', vapour pressure and bulk modulus are' : ' is') + ' held at the value for ' + deg(0) + '.' : '') : '';
        w.hidden = !t; if (w.textContent !== t) { w.textContent = t; }
    }
    function deg(t) { return C.num(C.fromSI('temp', t), Math.abs(C.fromSI('temp', t) % 1) > 0.05 ? 1 : 0) + ' ' + C.unit('temp'); }
    /* the verdict of a flow below the freezing point of its liquid is qualified */
    function icy(p) { var s = document.getElementById('status'); if (p.ice !== null && p.ice !== undefined && s && !s.hidden && !/text-bg-(danger|warning)/.test(s.className)) { s.textContent = 'Below the freezing point'; s.className = 'badge text-bg-warning'; } }
    function liquidName(S) { return S.fl < 0 ? 'user-defined liquid' : F.FLUIDS[S.fl][0].toLowerCase() + ' at ' + (C.units === 'imp' ? C.num(S.T * 9 / 5 + 32, 0) + ' °F' : C.num(S.T, 0) + ' °C'); }
    window.FUI = { trim: trim, valid: valid, fill: fill, bind: bind, fluidOptions: fluidOptions, liquid: liquid, icy: icy, liquidName: liquidName };
})();
