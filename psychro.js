/* psychro.js – moist air as a mixture of ideal gases by the equations of the ASHRAE Handbook, Fundamentals: the state from any of eight pairs of
   values and the lines of the psychrometric chart. Temperatures in °C, pressures in Pa, humidity ratio in kg/kg, enthalpy in J/kg of dry air. */
(function () {
    'use strict';
    var EPS = 0.621945, RA = 287.042, RV = RA / EPS;
    /* the pressure of saturated vapour, over ice below 0 °C and over water above. liq: over water at any temperature */
    function pws(t, liq) {
        var T = t + 273.15;
        return Math.exp(t < 0 && !liq ? -5.6745359e3 / T + 6.3925247 - 9.677843e-3 * T + 6.2215701e-7 * T * T + 2.0747825e-9 * T * T * T - 9.484024e-13 * T * T * T * T + 4.1635019 * Math.log(T)
            : -5.8002206e3 / T + 1.3914993 - 4.8640239e-2 * T + 4.1764768e-5 * T * T - 1.4452093e-8 * T * T * T + 6.5459673 * Math.log(T));
    }
    function pAlt(z) { return 101325 * Math.pow(1 - 2.25577e-5 * z, 5.2559); }
    function Wp(pw, p) { return EPS * pw / (p - pw); }
    function Pw(W, p) { return p * W / (EPS + W); }
    function Ws(t, p, liq) { var s = pws(t, liq); return s < p ? Wp(s, p) : Infinity; }
    function bis(f, a, b) { var fa = f(a), m, i, v; var fb = f(b), tol = 1e-9 * Math.max(Math.abs(fa), Math.abs(fb)); if (fa * fb > 0) { return Math.abs(fb) <= tol ? b : Math.abs(fa) <= tol ? a : NaN; }   /* an end that meets the equation within rounding is a root */
        for (i = 0; i < 100; i++) { m = (a + b) / 2; v = f(m); if ((v > 0) === (fa > 0)) { a = m; } else { b = m; } } return (a + b) / 2; }
    /* the humidity ratio at a dry bulb and a wet bulb temperature. c: what covers a wet bulb below 0 °C, 'ice' or 'water' */
    function Wwb(t, w, p, c) { var q = w > 0 || c === 'water', s = Ws(w, p, q); return q ? ((2501 - 2.326 * w) * s - 1.006 * (t - w)) / (2501 + 1.86 * t - 4.186 * w) : ((2830 - 0.24 * w) * s - 1.006 * (t - w)) / (2830 + 1.86 * t - 2.1 * w); }
    function dew(pw) { var e = pws(-100); if (Math.abs(pw / e - 1) <= 1e-9) { return -100; } return pw > e && pw < pws(200) ? bis(function (t) { return pws(t) - pw; }, -100, 200) : pw > 0 ? NaN : -Infinity; }
    function wet(t, W, p, c) {
        var d = dew(Pw(W, p)), lo = isFinite(d) ? Math.max(-100, d - 10) : -100, hi = t,      /* it lies between the dew point and the dry bulb. Supercooled water can read a little less than the frost point */
             f = function (x) { return Wwb(t, x, p, c) - W; }; if (pws(hi) >= p) { hi = bis(function (x) { return pws(x) - p * 0.999999; }, -100, 200); }
        if (c !== 'water' && lo < 0 && hi > 0) { if (f(0) >= 0) { hi = 0; } else { lo = 1e-12; } }                      /* near 0 °C both ice and water have a reading. Ice comes first */
        var x = bis(f, lo, hi); return Math.abs(f(x)) <= 1e-7 * Math.max(1, W) ? x : NaN;
    }
    function enth(t, W) { return 1000 * (1.006 * t + W * (2501 + 1.86 * t)); }
    function vol(t, W, p) { return RA * (t + 273.15) * (1 + W / EPS) / p; }
    var WET = 'This water content exceeds saturation at this temperature.';
    /* dry air found from two other values may land just below no water at all by rounding. It is then dry. A real negative content stays negative */
    function dry(W) { return W < 0 && W > -1e-12 ? 0 : W; }
    /* everything from the dry bulb temperature and the humidity ratio */
    function full(t, W, p, c) {
        var s = pws(t), r = { t: t, W: W, p: p, pws: s, pw: Pw(W, p) };
        W = dry(W); r.W = W; r.pw = Pw(W, p); if (!(W >= 0)) { return { err: 'These values give a negative humidity ratio.' }; }
        r.rh = r.pw / s; if (r.rh > 1 + 1e-7) { return { err: WET }; } r.rh = Math.min(1, r.rh);
        r.Ws = Ws(t, p); r.mu = isFinite(r.Ws) ? W / r.Ws : null; r.dp = r.rh > 1 - 1e-9 ? t : dew(r.pw); r.wb = r.rh > 1 - 1e-9 && (t >= 0 || c !== 'water') ? t : wet(t, W, p, c); r.wb2 = r.wb < 0.5 ? wet(t, W, p, c === 'water' ? 'ice' : 'water') : null; if (r.wb2 !== null && (!isFinite(r.wb2) || Math.abs(r.wb2 - r.wb) < 5e-5)) { r.wb2 = null; } r.cov = r.wb > 0 || c === 'water' ? 'water' : 'ice'; r.cov2 = r.cov === 'water' ? 'ice' : 'water'; r.h = enth(t, W); r.v = vol(t, W, p); r.rho = (1 + W) / r.v; r.ah = r.pw / (RV * (t + 273.15)); r.cp = 1006 + 1860 * W; r.vpd = s - r.pw;
        return r;
    }
    /* by: trh, twb, tdp, tw, th, dprh, wbrh, wbdp. q: t, rh (0 to 1), wb, dp, W, h */
    function solve(by, q, p, c) {
        var r = pair(by, q, p, c), x;
        /* a wet bulb that was measured stays the wet bulb of the result. The reading with the other cover goes beside it */
        if (!r.err && by.indexOf('wb') >= 0 && r.wb2 !== null && Math.abs(r.wb2 - q.wb) < Math.abs(r.wb - q.wb)) { x = r.wb; r.wb = r.wb2; r.wb2 = x; x = r.cov; r.cov = r.cov2; r.cov2 = x; }
        return r;
    }
    /* a dry bulb found from two other values may land just past the 200 °C end of the range by rounding. It is then 200 °C */
    var TOP = 200, HAIR = 1e-6;
    function top(t) { return t > TOP && t <= TOP + 2 * HAIR ? TOP : t; }
    function pair(by, q, p, c) {
        var t = q.t, W;
        if (by === 'trh') { W = q.rh * pws(t); if (!(W < p)) { return { err: 'At this temperature the water vapour alone would exceed the pressure.' }; } return full(t, Wp(W, p), p, c); }
        if (by === 'twb') { if (q.wb > t + 1e-9) { return { err: 'The wet bulb temperature cannot exceed the dry bulb temperature.' }; } if (!(pws(q.wb) < p)) { return { err: 'At this temperature the water vapour alone would exceed the pressure.' }; } W = dry(Wwb(t, q.wb, p, c)); return W < 0 ? { err: 'Completely dry air already gives a higher wet bulb temperature.' } : full(t, W, p, c); }
        if (by === 'tdp' || by === 'dprh' || by === 'wbdp') {
            if (!(pws(q.dp) < p)) { return { err: 'At this temperature the water vapour alone would exceed the pressure.' }; } W = Ws(q.dp, p);
            if (by === 'dprh') { if (!(q.rh > 0)) { return { err: 'The relative humidity must be above zero here.' }; } t = top(bis(function (x) { return q.rh * pws(x) - pws(q.dp); }, q.dp - 1e-9, TOP + HAIR)); if (!isFinite(t)) { return { err: 'The dry bulb would lie above 200 °C.' }; } }
            if (by === 'wbdp') { if (q.dp > q.wb + 1e-9 && (c !== 'water' || q.wb >= 0)) { return { err: 'The dew point cannot lie above the wet bulb.' }; } var liq = q.wb > 0 || c === 'water', s = Ws(q.wb, p, liq); t = liq ? ((2501 - 2.326 * q.wb) * s + 1.006 * q.wb - W * (2501 - 4.186 * q.wb)) / (1.006 + 1.86 * W) : ((2830 - 0.24 * q.wb) * s + 1.006 * q.wb - W * (2830 - 2.1 * q.wb)) / (1.006 + 1.86 * W); t = top(t); if (t > 200) { return { err: 'The dry bulb would lie above 200 °C.' }; } }
            if (q.dp > t + 1e-9) { return { err: 'The dew point cannot lie above the dry bulb.' }; } return full(t, W, p, c);
        }
        if (by === 'tw') { return full(t, q.W, p, c); }
        if (by === 'th') { return full(t, (q.h / 1000 - 1.006 * t) / (2501 + 1.86 * t), p, c); }
        if (!(q.rh > 0)) { return { err: 'The relative humidity must be above zero here.' }; }
        if (!(pws(q.wb) < p)) { return { err: 'At this temperature the water vapour alone would exceed the pressure.' }; }
        if (q.rh >= 1 && (c !== 'water' || q.wb >= 0)) { return full(q.wb, Ws(q.wb, p), p, c); }
        t = top(bis(function (x) { var a = q.rh * pws(x); return (a < p ? Wp(a, p) : 1e9) - Wwb(x, q.wb, p, c); }, q.wb, TOP + HAIR)); return isFinite(t) ? full(t, Wp(q.rh * pws(t), p), p, c) : { err: 'The dry bulb would lie above 200 °C.' };
    }
    window.PSYCHRO = { pws: pws, pAlt: pAlt, Ws: Ws, Wp: Wp, Pw: Pw, Wwb: Wwb, enth: enth, vol: vol, full: full, solve: solve, EPS: EPS, RA: RA, bis: bis };
})();
