/* pump-ui.js – what the pump pages share: the liquid with its vapour pressure, the system curve, the columns of a pump curve and
   curves ready for a chart. Shared code: calc-core.js, form-ui.js, fluid-power-ui.js, fluid-engine.js and pump.js. */
(function () {
    'use strict';
    var C = window.CORE, U = window.HUI, UI = window.FUI, F = window.FLUID, P = window.PUMP;
    if (!C || !U || !UI || !F || !P) { return; }
    var $ = C.$, show = U.show, sig = U.sig;
    function hide(id, h) { if ($(id)) { $(id).hidden = h; } }
    function init() {
        if ($('in_fl')) { UI.fluidOptions($('in_fl')); }
        if ($('in_mat')) { $('in_mat').innerHTML = F.ROUGH.map(function (q, i) { return i === 4 || i === 5 || i === 11 ? '' : '<option value="' + i + '">' + C.esc(q[0]) + '</option>'; }).join('') + '<option value="-1">User-defined roughness</option>'; }
    }
    function water(S) { return S.fl === 0 || S.fl === 1; }
    /* the liquid. pv: its vapour pressure, absolute, from the temperature for water and seawater, or as entered */
    function liquid(S) {
        var p = UI.liquid(Object.assign({ K: 2.2e9 }, S));
        p.pv = water(S) ? F.vapour(S.fl, S.T) : S.pv === undefined ? NaN : S.pv;
        $('liqOut').textContent = 'Density ' + show('dens', p.rho, 4) + ', kinematic viscosity ' + show('nu', p.nu, 3) + (isFinite(p.pv) ? ', vapour pressure ' + show('pa', p.pv, 3) + ' absolute' : '') + '.';
        return p;
    }
    function rows(S) {
        hide('r_T', S.fl < 0); hide('r_rho', S.fl >= 0); hide('r_pv', water(S)); hide('r_kk', S.mat >= 0);
        hide('r_Qd', S.sys !== 'pt'); ['r_d', 'r_L', 'r_mat', 'r_K'].forEach(function (id) { if (S.sys) { hide(id, S.sys !== 'pipe'); } }); if (S.sys) { hide('r_kk', S.sys !== 'pipe' || S.mat >= 0); }
    }
    function rough(S) { return S.mat >= 0 ? F.ROUGH[S.mat][1] / 1000 : S.kk; }
    function system(S, liq) { return P.system({ sys: S.sys, Hst: S.Hst, Qd: S.Qd, Hd: S.Hd, d: S.d, L: S.L, k: rough(S), K: S.K }, liq); }
    var COLS = [{ name: 'Flow', kind: 'm3h', min: 0, max: 1e6 }, { name: 'Head', kind: 'm', min: 0, max: 1e5 }, { name: 'Efficiency', unit: '%', min: 0, max: 100, d: 1 }];
    function flow(q, n) { return show('m3h', q * 3600, n || 4); }
    function xq(q) { return C.fromSI('m3h', q * 3600); }
    /* f(q) from a to b as points for a chart, in the reader's units */
    function line(f, a, b, kind, n) { var out = [], i, q; n = n || 60; for (i = 0; i <= n; i++) { q = a + (b - a) * i / n; out.push([xq(q), kind ? C.fromSI(kind, f(q)) : f(q)]); } return out; }
    function thick(liq) { return liq.nu > 4.3e-6; }
    var THICK = ' The liquid is thicker than 4.3 mm²/s, so its head and efficiency are below the water curve of the pump. Correct the curve by ANSI/HI 9.6.7 before entering it.';
    window.PUMPUI = { init: init, hide: hide, liquid: liquid, rows: rows, rough: rough, system: system, COLS: COLS, flow: flow, xq: xq, line: line, thick: thick, THICK: THICK };
})();
