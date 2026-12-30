/* calc-core.js – shared by the calculator pages: units, number formats, saved settings and share links, the toast,
   copying, and one tooltip for every drawing (SVG marks carry data-tip). */
(function () {
    'use strict';
    var C = window.CORE = {};
    /* the length of a text at 12 px by the kind of its letters, on the wide side */
    C.tl = function (s) { var w = 0, i, c; for (i = 0; i < s.length; i++) { c = s.charAt(i); w += /[ØODGQHNUM]/.test(c) ? 9.3 : /[A-VX-Z]/.test(c) ? 8 : /[0-9]/.test(c) ? 7.3 : /[ .,'ijlt()]/.test(c) ? 3.9 : /[mwW]/.test(c) ? 11.5 : /[+±×−–]/.test(c) ? 8 : 6.6; } return w; };
    /* the figure of a length on a drawing with its unit: after the number, before a tolerance class, and left as it is when it has a unit or no number.
       L: a string, or { t, up, lo } for a size with its deviations */
    C.mm = function (L) {
        if (!L) { return L; }
        if (typeof L === 'object') { return L.t ? Object.assign({}, L, { t: C.mm(L.t) }) : L; }
        var t = String(L).replace(/(^|[^\d.,])(\d{4,})(?!\d)/g, function (q, a, b) { return a + b.replace(/\B(?=(\d{3})+$)/g, ','); }), u = '\u00a0' + C.unit('len'), m;
        if (t.charAt(0) === '\u2060') { return t; }                                                                             /* a figure kept without its unit, where the drawing has no room for it */
        if (!/\d/.test(t) || /°|%|\d[\s\u00a0]*(mm|cm|m|in|ft|µm|µin|N|kN|kg|lb|lbf)\b/.test(t)) { return t; }
        m = /^(.*\d)( [A-Za-z]{1,3}\d{1,2}(?:\/[A-Za-z]{1,3}\d{1,2})?)$/.exec(t); if (m) { return m[1] + u + m[2]; }       /* 30 h7, 4 H7/m6 */
        m = /^(.*\d)(\)?)$/.exec(t); if (m) { return m[1] + u + m[2]; }                                                       /* d 12, ±0.1, (Lf 52) */
        m = /^(.*?\d[\d.,]*)( [^\d]*)$/.exec(t); return m ? m[1] + u + m[2] : t;                                              /* 0.36 max, 57.86 over the plates */
    };
    /* the end of a dimension line: a slash, leaning the same way on level and upright lines. P: the pen, g: the direction of the line there */
    C.slash = function (P, x, y, g) { var d = 3, a = Math.abs(Math.sin(2 * g)) < 1e-6 ? -Math.PI / 4 : g - Math.PI / 4, u = d * Math.SQRT2 * Math.cos(a), v = d * Math.SQRT2 * Math.sin(a); P.line(x - u, y - v, x + u, y + v, 'wd-dim'); };
    function $(id) { return document.getElementById(id); }
    function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    C.$ = $; C.esc = esc;

    /* ── Numbers ── */
    function num(x, d) {                                           /* to d decimals at most: trailing zeros are dropped, so 4.750 shows as 4.75 and 26.000 as 26 */
        if (x === null || x === undefined || !isFinite(x)) { return '–'; }
        var s = x.toLocaleString('en-AU', { minimumFractionDigits: 0, maximumFractionDigits: d });
        return s === '-0' ? '0' : s.replace('-', '−');             /* a true minus sign */
    }
    C.num = num;
    /* a safety factor to d decimals. One just below a round value keeps a further digit, so 1.997 does not read as 2 */
    C.fac = function (x, d) {
        d = d === undefined ? 2 : d;
        if (x === null || x === undefined || !isFinite(x)) { return '–'; }
        var r = +x.toFixed(d);
        return d === 2 && r - x > 1e-9 * r && Math.abs(r * 20 - Math.round(r * 20)) < 1e-9 ? num(Math.floor(x * 1000 + 1e-6) / 1000, 3) : num(x, d);
    };

    /* ── Units. Everything is worked in SI. Each kind has its metric and imperial unit, the factor from SI, and decimals ── */
    var KINDS = {
        len:    { si: ['mm', 1, 1],      imp: ['in', 1 / 25.4, 3] },
        cd:     { si: ['mm', 1, 1],      imp: ['in', 1 / 25.4, 2] },
        pow:    { si: ['kW', 1, 2],      imp: ['hp', 1 / 0.7456999, 2] },
        force:  { si: ['N', 1, 0],       imp: ['lbf', 0.2248089, 0] },
        speed:  { si: ['m/s', 1, 2],     imp: ['ft/min', 196.8504, 0] },
        press:  { si: ['MPa', 1, 2],     imp: ['psi', 145.0377, 0] },
        mass:   { si: ['kg', 1, 1],      imp: ['lb', 2.204623, 1] },
        qm:     { si: ['kg/m', 1, 2],    imp: ['lb/ft', 0.6719689, 2] },
        torque: { si: ['N·m', 1, 1],     imp: ['lbf·in', 8.850746, 0] },
        area:   { si: ['mm²', 1, 0],     imp: ['in²', 1 / 645.16, 3] },
        temp:   { si: ['°C', 1, 0],      imp: ['°F', 1, 0] },
        stress: { si: ['MPa', 1, 1],     imp: ['ksi', 0.1450377, 2] },
        sif:    { si: ['MPa√m', 1, 1],   imp: ['ksi√in', 0.9100477, 1] },
        moment: { si: ['N·m', 1, 1],     imp: ['lbf·ft', 0.7375621, 1] },
        cm3:    { si: ['cm³', 1, 2],     imp: ['in³', 1 / 16.387064, 3] },
        cm4:    { si: ['cm⁴', 1, 1],     imp: ['in⁴', 1 / 41.623143, 3] },
        stiff:  { si: ['N/mm', 1, 0],    imp: ['lbf/in', 5.7101471, 0] },
        fline:  { si: ['N/mm', 1, 2],    imp: ['lbf/in', 5.7101471, 1] },
        mline:  { si: ['N·m/m', 1, 1],   imp: ['lbf·in/in', 0.2248089, 1] },
        dens:   { si: ['kg/m³', 1, 0],   imp: ['lb/ft³', 0.06242796, 1] },
        expan:  { si: ['×10⁻⁶/°C', 1, 1], imp: ['×10⁻⁶/°F', 1 / 1.8, 2] },
        dtemp:  { si: ['°C', 1, 0],      imp: ['°F', 1.8, 0] },
        um:     { si: ['µm', 1, 1],      imp: ['in', 1 / 25400, 5] },
        energy: { si: ['J', 1, 2],       imp: ['ft·lbf', 0.7375621, 2] },
        trate:  { si: ['N·mm/°', 1, 1],  imp: ['lbf·in/°', 0.008850746, 3] },
        ra:     { si: ['µm', 1, 2],      imp: ['µin', 39.37008, 0] },
        dist:   { si: ['m', 1, 1],       imp: ['yd', 1.0936133, 1] },
        alt:    { si: ['m', 1, 0],       imp: ['ft', 3.2808399, 0] },
        vel:    { si: ['m/s', 1, 1],     imp: ['ft/s', 3.2808399, 0] },
        cm:     { si: ['cm', 1, 1],      imp: ['in', 0.39370079, 2] },
        kpa:    { si: ['kPa', 1, 2],     imp: ['inHg', 0.29529983, 2] },
        gram:   { si: ['g', 1, 2],       imp: ['gr', 15.432358, 1] },
        kmh:    { si: ['km/h', 1, 0],    imp: ['mph', 0.62137119, 0] },
        e100:   { si: ['kWh/100 km', 1, 2], imp: ['kWh/100 mi', 1.609344, 2] },
        l100:   { si: ['L/100 km', 1, 2], imp: ['gal/100 mi', 0.42514371, 3] },
        kwhkg:  { si: ['kWh/kg', 1, 3], imp: ['Btu/lb', 1547.7212, 0] },
        kgl:    { si: ['kg/L', 1, 3],   imp: ['lb/gal', 8.3454044, 3] },
        time:   { si: ['s', 1, 2],      imp: ['s', 1, 2] },
        rads:   { si: ['rad/s', 1, 3],  imp: ['rad/s', 1, 3] },
        rads2:  { si: ['rad/s²', 1, 3], imp: ['rad/s²', 1, 3] },
        radn:   { si: ['rad', 1, 3],    imp: ['rad', 1, 3] },
        rpm:    { si: ['rpm', 1, 1],    imp: ['rpm', 1, 1] },
        deg:    { si: ['°', 1, 2],      imp: ['°', 1, 2] },
        expv:   { si: ['×10⁻⁴/°C', 1, 2], imp: ['×10⁻⁴/°F', 1 / 1.8, 3] },
        m3h:    { si: ['m³/h', 1, 2],   imp: ['gal/min', 4.4028675, 2] },
        bar:    { si: ['bar', 1, 4],    imp: ['psi', 14.503774, 3] },
        jcm2:   { si: ['J/cm²', 1, 1],   imp: ['ft·lbf/in²', 4.7584560, 1] },
        mms:    { si: ['mm/s', 1, 1],    imp: ['in/s', 1 / 25.4, 2] },
        rig:    { si: ['N/µm', 1, 1],    imp: ['lbf/in', 5710.1471, 0] },
        inert:  { si: ['kg·m²', 1, 6],   imp: ['lb·ft²', 23.730360, 5] },
        accel:  { si: ['m/s²', 1, 2],    imp: ['ft/s²', 3.2808399, 2] },
        km:     { si: ['km', 1, 1],      imp: ['mi', 0.62137119, 1] },
        /* fluids: lengths in m, pressures in Pa, flows in m³/s, power in W */
        m:      { si: ['m', 1, 3],       imp: ['ft', 3.2808399, 3] },
        mmd:    { si: ['mm', 1000, 1],   imp: ['in', 39.370079, 3] },
        m2:     { si: ['m²', 1, 4],      imp: ['ft²', 10.763910, 3] },
        mm2:    { si: ['mm²', 1e6, 1],   imp: ['in²', 1550.0031, 3] },
        pa:     { si: ['kPa', 0.001, 2], imp: ['psi', 1.4503774e-4, 3] },
        mpa:    { si: ['MPa', 1e-6, 2],  imp: ['psi', 1.4503774e-4, 0] },
        gpa:    { si: ['GPa', 1e-9, 3],  imp: ['Mpsi', 1.4503774e-10, 3] },
        flow:   { si: ['L/s', 1000, 3],  imp: ['gal/min', 15850.323, 2] },
        vol:    { si: ['L', 1000, 2],    imp: ['gal', 264.17205, 2] },
        nu:     { si: ['mm²/s', 1e6, 3], imp: ['ft²/s', 10.763910, 6] },
        mu:     { si: ['mPa·s', 1000, 3], imp: ['lbf·s/ft²', 0.020885434, 7] },
        watt:   { si: ['kW', 0.001, 3],  imp: ['hp', 1 / 745.69987, 3] },
        /* heat: energies in J, specific heats in J/(kg·K), conductivities W/(m·K), coefficients W/(m²·K), fluxes W/m² */
        heat:   { si: ['kJ', 0.001, 2],  imp: ['Btu', 1 / 1055.05585, 2] },
        cp:     { si: ['J/(kg·K)', 1, 0], imp: ['Btu/(lb·°F)', 1 / 4186.8, 4] },
        lh:     { si: ['kJ/kg', 0.001, 1], imp: ['Btu/lb', 1 / 2326, 1] },
        hv:     { si: ['MJ/kg', 1e-6, 2], imp: ['Btu/lb', 1 / 2326, 0] },
        cond:   { si: ['W/(m·K)', 1, 3], imp: ['Btu/(h·ft·°F)', 0.5777893, 3] },
        htc:    { si: ['W/(m²·K)', 1, 2], imp: ['Btu/(h·ft²·°F)', 0.1761102, 3] },
        flux:   { si: ['W/m²', 1, 1],    imp: ['Btu/(h·ft²)', 0.3169983, 2] },
        rth:    { si: ['m²·K/W', 1, 4],  imp: ['h·ft²·°F/Btu', 5.678263, 3] },
        m3:     { si: ['m³', 1, 4],      imp: ['ft³', 35.314667, 4] },
        kmol:   { si: ['kmol', 1, 4],    imp: ['lbmol', 2.2046226, 4] },
        molm:   { si: ['kg/kmol', 1, 3], imp: ['lb/lbmol', 1, 3] },
        sent:   { si: ['J/K', 1, 3],     imp: ['Btu/°R', 1 / 1899.1005, 5] },
        wm:     { si: ['W/m', 1, 2],     imp: ['Btu/(h·ft)', 1.0400206, 2] },
        wk:     { si: ['W/K', 1, 3],     imp: ['Btu/(h·°F)', 1.8956342, 3] },
        w:      { si: ['W', 1, 1],       imp: ['Btu/h', 3.4121416, 1] },
        kgs:    { si: ['kg/s', 1, 4],    imp: ['lb/s', 2.2046226, 4] },
        /* hydraulics and compressed air: pressures in Pa, flows in m³/s, displacements in m³ a turn, forces in N, areas in m² */
        pbar:   { si: ['bar', 1e-5, 2],  imp: ['psi', 1.4503774e-4, 1] },
        lpm:    { si: ['L/min', 60000, 2], imp: ['gal/min', 15850.323, 3] },
        disp:   { si: ['cm³/rev', 1e6, 2], imp: ['in³/rev', 61023.744, 3] },
        /* welding and sheet metal: heat input in kJ/mm, travel speed in mm/min, press forces in N and N/mm */
        hin:    { si: ['kJ/mm', 1, 3],   imp: ['kJ/in', 25.4, 1] },
        mmin:   { si: ['mm/min', 1, 0],  imp: ['in/min', 1 / 25.4, 2] },
        /* machining: cutting speed in m/min, feeds in mm, removal rate in cm³/min */
        vc:     { si: ['m/min', 1, 1],   imp: ['ft/min', 3.2808399, 0] },
        frev:   { si: ['mm/rev', 1, 3],  imp: ['in/rev', 1 / 25.4, 4] },
        ftooth: { si: ['mm/tooth', 1, 4], imp: ['in/tooth', 1 / 25.4, 5] },
        mrr:    { si: ['cm³/min', 1, 2], imp: ['in³/min', 1 / 16.387064, 3] },
        press2: { si: ['kN', 0.001, 1],  imp: ['tonf', 1 / 8896.4432, 1] },
        press1: { si: ['kN/m', 1, 0],    imp: ['tonf/ft', 304.8 / 8896.4432, 2] },
        kn:     { si: ['kN', 0.001, 3],  imp: ['lbf', 0.2248089, 1] },
        cm2:    { si: ['cm²', 1e4, 2],   imp: ['in²', 1550.0031, 3] },
        vms:    { si: ['m/s', 1, 3],     imp: ['in/s', 39.370079, 2] },
        air:    { si: ['L', 1000, 3],    imp: ['ft³', 35.314667, 4] },
        fad:    { si: ['L/min', 60000, 1], imp: ['ft³/min', 2118.88, 3] },
        fadm:   { si: ['m³/min', 60, 3], imp: ['ft³/min', 2118.88, 2] },
        spw:    { si: ['kW per m³/min', 1 / 60000, 2], imp: ['kW per 100 ft³/min', 1 / 21188.8, 2] },
        kwt:    { si: ['kW', 0.001, 3],  imp: ['kW', 0.001, 3] },
        kwc:    { si: ['W/°C', 1, 1],    imp: ['Btu/(h·°F)', 1.8956342, 1] },
        /* vibration: damping, torsional stiffness and damping, amplitudes, unbalance */
        cdamp:  { si: ['N·s/m', 1, 1],   imp: ['lbf·s/in', 0.0057101471, 3] },
        tstiff: { si: ['N·m/rad', 1, 1], imp: ['lbf·in/rad', 8.8507458, 0] },
        tdamp:  { si: ['N·m·s/rad', 1, 3], imp: ['lbf·in·s/rad', 8.8507458, 2] },
        mil:    { si: ['µm', 1, 2],      imp: ['mil', 0.039370079, 3] },
        unb:    { si: ['g·mm', 1, 1],    imp: ['oz·in', 0.0013887387, 4] },
        ozm:    { si: ['g', 1, 2],       imp: ['oz', 0.035273962, 4] },
        infl:   { si: ['per kg·mm', 1, 4], imp: ['per oz·in', 0.72007782, 4] },
        stens:  { si: ['mN/m', 1000, 2], imp: ['lbf/ft', 0.068521766, 6] },
        lha:    { si: ['kJ/kg', 0.001, 1], imp: ['Btu/lb', 1 / 2326, 1] },
        volq:   { si: ['kJ/m³', 0.001, 1], imp: ['Btu/ft³', 2.6839192e-5, 2] },
        /* moist air, steam and ducts: volumes in m³/kg, entropies in J/(kg·K), pressures in Pa, flows in m³/s */
        spv:    { si: ['m³/kg', 1, 4],   imp: ['ft³/lb', 16.018463, 3] },
        ent:    { si: ['kJ/(kg·K)', 0.001, 4], imp: ['Btu/(lb·°F)', 1 / 4186.8, 5] },
        hum:    { si: ['g/kg', 1000, 2], imp: ['gr/lb', 7000, 1] },
        absh:   { si: ['g/m³', 1000, 2], imp: ['gr/ft³', 436.99572, 2] },
        cfm:    { si: ['L/s', 1000, 1],  imp: ['ft³/min', 2118.88, 0] },
        pas:    { si: ['Pa', 1, 1],      imp: ['inH₂O', 0.0040146308, 4] },
        pam:    { si: ['Pa/m', 1, 2],    imp: ['inH₂O/100 ft', 0.12236594, 3] },
        cool:   { si: ['kW', 0.001, 3],  imp: ['ton', 1 / 3516.8528, 3] }
    };
    C.units = 'si';
    function sys() { return C.units === 'imp' ? 'imp' : 'si'; }
    C.unit = function (kind) { return KINDS[kind][sys()][0]; };
    var HA = 1006 * 32 / 1.8 / 2326;                                /* the enthalpy of moist air counts from 0 °C, and from 0 °F in imperial units */
    C.fromSI = function (kind, v) {
        if (kind === 'temp') { return sys() === 'imp' ? v * 9 / 5 + 32 : v; }
        if (kind === 'lha' && sys() === 'imp') { return v / 2326 + HA; }
        return v * KINDS[kind][sys()][1];
    };
    /* the last digit of the division is rounded off, so that 0.1 L is 0.0001 m³ and stays inside a limit of 0.0001 */
    C.toSI = function (kind, v) {
        if (kind === 'temp') { return sys() === 'imp' ? +((v - 32) * 5 / 9).toPrecision(15) : v; }
        if (kind === 'lha' && sys() === 'imp') { return (v - HA) * 2326; }
        return +(v / KINDS[kind][sys()][1]).toPrecision(15);
    };
    /* a limit as a number for a box in the reader's units: seven figures or more, rounded into the range, up for a minimum (side 1)
       and down for a maximum (side -1), so that the figure shown is accepted when it is typed again */
    C.inward = function (kind, v, side, scale) {
        var k = scale || 1, b = kind ? C.fromSI(kind, v / k) : v / k, n, p, y, q; if (!isFinite(b) || b === 0) { return b; }
        for (n = 7; n < 16; n++) {
            p = Math.pow(10, n - 1 - Math.floor(Math.log10(Math.abs(b)))); y = +((side > 0 ? Math.ceil : Math.floor)(+(b * p).toPrecision(14)) / p).toPrecision(n);
            q = (kind ? C.toSI(kind, y) : y) * k; if (side > 0 ? q >= v : q <= v) { return y; }
        }
        return b;
    };
    C.dec = function (kind) { return KINDS[kind][sys()][2]; };
    /* The detail beside the status badge, e.g. 'Passes' and beside it 'Clear of resonance' */
    C.aside = function (t) {
        var s = $('status'), n = $('statusNote');
        if (!n && t && s) { n = document.createElement('span'); n.id = 'statusNote'; n.className = 'text-body-secondary'; s.insertAdjacentElement('afterend', n); }
        if (n) { n.textContent = t || ''; n.hidden = !t; }
    };
    /* A value in the reader's units: show('len', 170.42) gives "170.4 mm" or "6.710 in" */
    C.show = function (kind, v, d, bare) {
        var x = C.fromSI(kind, v), dd = d === undefined || d === null ? C.dec(kind) : d;
        return num(x, dd) + (bare ? '' : ' ' + C.unit(kind));
    };

    /* A limit rounded to n figures towards the safe side, up for a minimum (side 1) and down for a maximum (side -1), as a number in the reader's units and back in SI:
       ok, when given, is the check that the rounded value has to pass. It moves on by one step until it does */
    C.safe = function (kind, v, n, side, ok) {
        var x = kind ? C.fromSI(kind, v) : v; if (!isFinite(x) || x === 0) { return { x: x, si: v, d: 0, t: x === 0 ? '0' + (kind ? '\u00a0' + C.unit(kind) : '') : '–' }; }
        var d = Math.max(0, Math.min(9, n - 1 - Math.floor(Math.log10(Math.abs(x))))), p = Math.pow(10, d), f = side > 0 ? Math.ceil : Math.floor, i = f(x * p * (1 - side * 1e-12)), k, si;
        for (k = 0; k < 50; k++, i += side) { si = kind ? C.toSI(kind, i / p) : i / p; if (!ok || ok(si)) { break; } }
        return { x: i / p, si: si, d: d, t: num(i / p, d) + (kind ? '\u00a0' + C.unit(kind) : '') };
    };
    /* the value v as text f(v, n), with more figures while it fails its limit but reads the same as the limit */
    C.tell = function (f, v, lim, n, ok) { var m = n; while (!ok && m < 9 && v !== lim && f(v, m) === f(lim, m)) { m++; } return f(v, m); };
    /* The largest value of f between a and b: n steps, closer and closer steps on both sides of the critical points crit, then each peak refined. [x, f(x)] */
    C.peak = function (f, a, b, n, crit) {
        var h = (b - a) / n, xs = [], ys, i, j, best = [a, -Infinity], G = (Math.sqrt(5) - 1) / 2, top = [];
        function g(x) { var y = f(x); return typeof y === 'number' && y === y ? y : -Infinity; }
        for (i = 0; i <= n; i++) { xs.push(a + h * i); }
        (crit || []).forEach(function (c) { if (c >= a && c <= b) { xs.push(c); } for (var k = 0; k < 40; k++) { var e = h * Math.pow(2, -k); if (c - e >= a && c - e <= b) { xs.push(c - e); } if (c + e >= a && c + e <= b) { xs.push(c + e); } } });
        xs.sort(function (p, q) { return p - q; }); ys = xs.map(g);
        for (i = 0; i < xs.length; i++) { if (ys[i] > best[1]) { best = [xs[i], ys[i]]; } if (isFinite(ys[i]) && (!i || ys[i] >= ys[i - 1]) && (i === xs.length - 1 || ys[i] >= ys[i + 1])) { top.push(i); } }
        if (best[1] === Infinity) { return best; }
        top.sort(function (p, q) { return ys[q] - ys[p]; }).slice(0, 12).forEach(function (m) {
            var lo = xs[Math.max(0, m - 1)], hi = xs[Math.min(xs.length - 1, m + 1)], p = hi - G * (hi - lo), q = lo + G * (hi - lo), fp = g(p), fq = g(q);
            for (j = 0; j < 70; j++) { if (fp >= fq) { hi = q; q = p; fq = fp; p = hi - G * (hi - lo); fp = g(p); } else { lo = p; p = q; fp = fq; q = lo + G * (hi - lo); fq = g(q); } }
            [[p, fp], [q, fq]].forEach(function (z) { if (z[1] > best[1]) { best = z; } });
        });
        return best;
    };

    /* ── A box left blank takes an automatic value: its placeholder shows it, "Auto 0.97", in the reader's units ── */
    C.auto = function (id, v, d) {
        var el = typeof id === 'string' ? $(id) : id;
        if (!el) { return; }
        if (v === null || v === undefined || !isFinite(v)) { el.placeholder = 'Auto'; return; }
        var k = el.getAttribute('data-kind') || el.getAttribute('data-unit-kind'), x = k && KINDS[k] ? C.fromSI(k, v) : v, dd = d;
        if (dd === undefined) { var a = Math.abs(x); dd = a === 0 ? 0 : Math.max(0, Math.min(6, 3 - Math.floor(Math.log10(a)))); }
        el.placeholder = 'Auto ' + num(x, dd);
    };

    /* ── Toast and copying ── */
    function toast(msg) {
        var el = $('toast');
        if (!el) { return; }
        $('toastBody').textContent = msg;
        if (window.bootstrap && window.bootstrap.Toast) { window.bootstrap.Toast.getOrCreateInstance(el, { delay: 3500 }).show(); }
        else { el.classList.add('show'); clearTimeout(toast.timer); toast.timer = setTimeout(function () { el.classList.remove('show'); }, 3500); }
    }
    function copy(text, msg) {
        function fallback() {
            var ta = document.createElement('textarea'), ok = false;
            ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
            document.body.appendChild(ta); ta.select();
            try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
            document.body.removeChild(ta);
            toast(ok ? msg : 'Copying is blocked here.');
        }
        if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(text).then(function () { toast(msg); }, fallback); } else { fallback(); }
    }
    C.toast = toast; C.copy = copy;

    /* ── Saved settings: a shared link first, then this browser's copy, then the defaults ── */
    C.keys = [];                                                   /* this page's saved settings, cleared by Reset to defaults */
    C.fresh = null;                                                /* true when the page opened with its defaults: nothing saved, no shared link */
    C.load = function (key, defaults, fromQuery) {
        var s = JSON.parse(JSON.stringify(defaults)), saved = null, shared = null;
        if (C.keys.indexOf(key) < 0) { C.keys.push(key); }
        try { saved = JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { saved = null; }
        if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
            Object.keys(defaults).forEach(function (k) { if (k in saved && (typeof saved[k] === typeof defaults[k] || defaults[k] === null || saved[k] === null)) { s[k] = saved[k]; } });
        }
        try { shared = fromQuery ? fromQuery(new URLSearchParams(location.search)) : null; } catch (e) { shared = null; }
        if (shared) {
            Object.keys(shared).forEach(function (k) { if (k in defaults && shared[k] !== undefined) { s[k] = shared[k]; } });
            try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) { /* ignore */ }
        }
        var isFresh = !(saved && typeof saved === 'object') && !shared;
        C.fresh = C.fresh === null ? isFresh : C.fresh && isFresh;
        return s;
    };
    C.save = function (key, s) { var j = JSON.stringify(s); held[key] = j; try { localStorage.setItem(key, j); } catch (e) { /* storage unavailable */ } soonRecord(); frameFold(); };
    C.link = function (params) {
        var q = new URLSearchParams();
        Object.keys(params).forEach(function (k) { q.set(k, params[k]); });
        return location.origin + location.pathname + '?' + q.toString();
    };

    /* ── One tooltip for every drawing ── */
    var gtip = null, gtipBy = null, gtipTimer = 0;
    function showTip(x, y, text, touch, by) {
        if (!gtip) { gtip = document.createElement('div'); gtip.className = 'calc-tip sm-gtip'; gtip.setAttribute('role', 'tooltip'); document.body.appendChild(gtip); }
        gtip.textContent = text;
        gtip.hidden = false;
        gtipBy = by || null;
        var w = gtip.offsetWidth, h = gtip.offsetHeight, vw = document.documentElement.clientWidth;
        gtip.style.left = Math.max(4, Math.min(x + 14, vw - w - 4)) + 'px';
        gtip.style.top = (y - h - 12 < 4 ? y + 20 : y - h - 12) + 'px';
        clearTimeout(gtipTimer);
        if (touch) { gtipTimer = setTimeout(hideTip, 3500); }
    }
    function hideTip() { if (gtip) { gtip.hidden = true; gtipBy = null; } }
    document.addEventListener('pointerover', function (e) { var m = e.target.closest && e.target.closest('[data-tip]'); if (m && e.pointerType === 'mouse') { showTip(e.clientX, e.clientY, m.getAttribute('data-tip'), false, m); } });
    document.addEventListener('pointermove', function (e) {
        if (e.pointerType !== 'mouse' || !gtip || gtip.hidden || !gtipBy) { return; }
        var m = e.target.closest && e.target.closest('[data-tip]');
        if (m) { showTip(e.clientX, e.clientY, m.getAttribute('data-tip'), false, m); } else { hideTip(); }
    });
    document.addEventListener('pointerdown', function (e) {
        var m = e.target.closest && e.target.closest('[data-tip]');
        if (m && e.pointerType !== 'mouse') { showTip(e.clientX, e.clientY, m.getAttribute('data-tip'), true, m); }
        else if (gtipBy && gtipBy.contains && !gtipBy.contains(e.target)) { hideTip(); }
    });
    window.addEventListener('scroll', hideTip, { passive: true });

    /* ── Undo and redo ── every change is kept as the settings of the whole page, for this tab only. A page that can take settings while it is open
       gives C.restore(settings), which returns true when it has done so. The others load again with the earlier settings, at the same place on the page ── */
    var held = {}, past = null, recordTimer = 0, PAST = 'ct.undo:' + location.pathname.split('/').pop(), MOST = 60;
    C.restore = null;
    function snap() { var o = {}; C.keys.forEach(function (k) { var v = null; try { v = localStorage.getItem(k); } catch (e) { v = null; } if (v === null) { v = held[k] || null; } if (v !== null) { o[k] = v; } }); return JSON.stringify(o); }
    function keepPast() { try { sessionStorage.setItem(PAST, JSON.stringify(past)); } catch (e) { /* storage unavailable, or full: undo works until the page is left */ } }
    function soonRecord() { if (!past) { return; } clearTimeout(recordTimer); recordTimer = setTimeout(record, 350); }                 /* typing a number counts as one change */
    function record() {
        clearTimeout(recordTimer); recordTimer = 0; if (!past) { return; }
        var s = snap(); if (s === past.list[past.at]) { showPast(); return; }
        past.list = past.list.slice(0, past.at + 1); past.list.push(s); if (past.list.length > MOST) { past.list.shift(); } past.at = past.list.length - 1; keepPast(); showPast();
    }
    function startPast() {
        if (past || !C.keys.length) { return; }
        var p = null, s = snap(); try { p = JSON.parse(sessionStorage.getItem(PAST) || 'null'); } catch (e) { p = null; }
        past = p && Array.isArray(p.list) && p.list.length && p.at >= 0 && p.at < p.list.length ? p : { list: [s], at: 0 };
        if (past.moved) { past.moved = 0; past.list[past.at] = s; keepPast(); }              /* loaded again by a step back or forward: the page may write the same settings in another order */
        record();
    }
    function putBack(s, back) {                                                 /* settings: { key: text }. back: true for undo and redo */
        var o = {}, kept = true, whole = true;
        /* a page keeps nothing until its first change. Settings that are not in s go back to the defaults, which the page only takes when it loads */
        C.keys.forEach(function (k) { if (s[k] !== undefined) { return; } whole = false; delete held[k]; try { localStorage.removeItem(k); } catch (e) { /* storage unavailable */ } });
        Object.keys(s).forEach(function (k) { held[k] = s[k]; try { localStorage.setItem(k, s[k]); if (localStorage.getItem(k) !== s[k]) { kept = false; } } catch (e) { kept = false; } try { o[k] = JSON.parse(s[k]); } catch (e) { /* not settings */ } });
        if (whole && C.restore && C.restore(o)) { return; }
        if (!kept) { toast('This browser does not allow settings to be kept, so they cannot be put back.'); return; }
        if (back) { past.moved = 1; keepPast(); } location.reload();
    }
    function step(d) {
        if (!past) { return; } if (recordTimer) { record(); }
        var n = past.at + d; if (n < 0 || n >= past.list.length) { return; }
        past.at = n; keepPast(); showPast(); putBack(JSON.parse(past.list[n]), true);
    }
    C.undo = function () { step(-1); }; C.redo = function () { step(1); };
    var pastBtns = [];
    function showPast() { pastBtns.forEach(function (q) { var off = !past || (q[1] < 0 ? past.at < 1 : past.at >= past.list.length - 1); q[0].disabled = off; }); }
    function button(text, cls, fn) { var b = document.createElement('button'); b.type = 'button'; b.className = 'btn ' + cls; b.textContent = text; b.addEventListener('click', fn); return b; }
    document.addEventListener('keydown', function (e) {
        var k = (e.key || '').toLowerCase(), t = e.target, box = t && t.tagName && (t.tagName === 'TEXTAREA' || t.isContentEditable || t.tagName === 'INPUT' && !/^(radio|checkbox|range|button)$/.test(t.type));
        if (!(e.ctrlKey || e.metaKey) || e.altKey || box || !pastBtns.length || (k !== 'z' && k !== 'y')) { return; }      /* inside a box the browser undoes the typing itself */
        e.preventDefault(); step(k === 'y' || e.shiftKey ? 1 : -1);
    });

    /* ── Files ── a file holds the settings of this page. It is made and read on the device ── */
    var OPENED = 'ct.undo:opened';
    function pageFile() { var n = location.pathname.split('/').pop() || 'index.html'; return /\.html$/.test(n) ? n : n + '.html'; }
    function pageTitle() { var h = document.querySelector('main h1'); return h ? h.textContent.trim() : document.title; }
    function saveFile() {
        var o = {}, s; if (recordTimer) { record(); }
        s = JSON.parse(snap()); Object.keys(s).forEach(function (q) { try { o[q] = JSON.parse(s[q]); } catch (e) { /* not settings */ } });
        var d = { app: 'Calculate Twice', type: 'calculation', version: 1, page: pageFile(), title: pageTitle(), saved: new Date().toISOString(), settings: o };
        var a = document.createElement('a'), url = URL.createObjectURL(new Blob([JSON.stringify(d, null, 1)], { type: 'application/json' }));
        a.href = url; a.download = pageFile().replace(/\.html$/, '-') + d.saved.slice(0, 10) + '.json'; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    }
    function openFile(f) {
        if (!f) { return; }
        if (f.size > 4e6) { toast('This file is too large to be a saved calculation.'); return; }
        var r = new FileReader();
        r.onerror = function () { toast('The file could not be read.'); };
        r.onload = function () {
            var d = null, s = {};
            try { d = JSON.parse(r.result); } catch (e) { d = null; }
            if (!d || d.app !== 'Calculate Twice' || d.type !== 'calculation' || !d.settings || typeof d.settings !== 'object') { toast('This is not a calculation saved on this website.'); return; }
            if (d.page !== pageFile()) { toast('This file belongs to another calculator' + (typeof d.title === 'string' && d.title ? ': ' + d.title.slice(0, 80) : '') + '. Open it on that page.'); return; }
            C.keys.forEach(function (k) { var v = d.settings[k]; if (v !== null && v !== undefined) { s[k] = JSON.stringify(v); } });
            if (recordTimer) { record(); }
            if (C.restore && C.keys.every(function (k) { return s[k] !== undefined; })) { putBack(s); record(); toast('Calculation opened.'); return; }
            try { sessionStorage.setItem(OPENED, 'Calculation opened.'); } catch (e) { /* no message then */ }
            putBack(s);
        };
        r.readAsText(f);
    }
    function fileButtons(row) {
        var pick = document.createElement('input'), note = $('shareNote'), bar = $('calcBar'), last = $('printBtn');
        pick.type = 'file'; pick.accept = '.json,application/json'; pick.hidden = true; pick.id = 'openPick'; pick.setAttribute('aria-label', 'Open a saved file');
        pick.addEventListener('change', function () { var f = pick.files && pick.files[0]; openFile(f); pick.value = ''; });
        [button('Save file', 'btn-outline-primary', saveFile), button('Open file', 'btn-outline-primary', function () { pick.click(); })].forEach(function (b, i) { b.id = ['saveBtn', 'openBtn'][i]; row.insertBefore(b, last.nextSibling); last = b; });
        row.appendChild(pick);
        [['Undo', -1], ['Redo', 1]].forEach(function (q) { var b = button(q[0], 'btn-outline-secondary', function () { step(q[1]); }); b.id = q[0].toLowerCase() + 'Btn'; row.insertBefore(b, last.nextSibling); last = b; pastBtns.push([b, q[1]]); });
        if (bar) {
            var g = document.createElement('span'); g.className = 'ct-past';
            [['Undo', -1, 'M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3'], ['Redo', 1, 'M15 14l5-5-5-5M20 9H10a6 6 0 0 0 0 12h3']].forEach(function (q) {
                var b = button('', 'btn-outline-secondary btn-sm', function () { step(q[1]); }); b.setAttribute('aria-label', q[0]); b.title = q[0]; b.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="' + q[2] + '"/></svg>';
                g.appendChild(b); pastBtns.push([b, q[1]]);
            });
            (bar.firstElementChild || bar).appendChild(g);
        }
        if (!note) { note = document.createElement('p'); note.className = 'small text-body-secondary mb-0'; note.id = 'shareNote'; row.insertAdjacentElement('afterend', note); }
        note.textContent = (note.textContent.trim() + ' A saved file holds the inputs of this page and opens on this page. Files are made on your device.').trim();
        showPast();
        window.addEventListener('load', function () {
            setTimeout(startPast, 250);
            var m = null; try { m = sessionStorage.getItem(OPENED); sessionStorage.removeItem(OPENED); } catch (e) { m = null; } if (m) { toast(m); }
        });
    }

    /* ── Printing ── the form does not print. A list of its boxes and their values does, made when the page is about to print ── */
    function shownIn(e) { return !e.closest('[hidden], .d-print-none, .calc-folded, .calc-search'); }
    function boxText(e) {
        var v, g, u;
        if (e.type === 'radio' || e.type === 'checkbox') { if (!e.checked) { return null; } v = e.id ? document.querySelector('label[for="' + e.id + '"]') : null; v = v ? v.textContent.replace(/\s+/g, ' ').trim() : ''; return v || 'Yes'; }
        if (e.type === 'range' || e.type === 'file' || e.type === 'button' || e.classList.contains('calc-find-box')) { return null; }
        if (e.tagName === 'SELECT') { return e.selectedIndex >= 0 ? entryText(e.options[e.selectedIndex]) : ''; }
        g = e.closest('.input-group'); u = g ? g.querySelector('.input-group-text') : null; v = e.value.trim();
        if (v === '') { v = e.placeholder && /\d/.test(e.placeholder) ? e.placeholder : ''; if (!v) { return '–'; } }
        else if (/^-?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(v)) { v = num(parseFloat(v), 6); }
        return v + (u && u.textContent.trim() ? ' ' + u.textContent.trim() : '');
    }
    function printList() {
        var main = document.querySelector('main.calc-page'), old = $('printInputs'), sets = [], used = [], html = '';
        if (old) { old.parentNode.removeChild(old); }
        if (!main || !main.firstElementChild) { return; }
        function set(e) { var s = e.closest('section'), h = s ? s.querySelector('h2') : null, n = h ? h.textContent.trim() : 'Inputs', q = sets.filter(function (x) { return x.n === n; })[0]; if (!q) { q = { n: n, r: [] }; sets.push(q); } return q; }
        Array.prototype.forEach.call(main.querySelectorAll('.calc-row'), function (row) {
            if (!shownIn(row) || row.classList.contains('cm-head') || row.closest('.sm-acc')) { return; }
            var v = [], heads = colHeads(row), cs = Array.prototype.filter.call(row.querySelectorAll('input, select, textarea'), shownIn);
            cs.forEach(function (e) { used.push(e); });
            cs.forEach(function (e, i) { var x = boxText(e), n = heads && heads[i] && cs.length === heads.length ? heads[i].toLowerCase() + ' ' : ''; if (x !== null && x !== '') { v.push(n + x); } });
            if (v.length) { set(row).r.push([rowLabel(row) || (cs[0] && cs[0].getAttribute('aria-label')) || '', v.join(', ')]); }
        });
        Array.prototype.forEach.call($('calcForm') ? $('calcForm').querySelectorAll('input, select, textarea') : [], function (e) {           /* boxes that stand in tables, or on their own */
            if (used.indexOf(e) >= 0 || !shownIn(e) || !shown(e)) { return; }
            var tr = e.closest('tr'), x, l;
            if (tr) { if (tr.ctUsed === used) { return; } tr.ctUsed = used; x = Array.prototype.map.call(tr.children, function (c) { var b = c.querySelectorAll('input, select, textarea'), t = b.length ? Array.prototype.map.call(b, boxText).filter(Boolean).join(' ') : c.textContent.replace(/\s+/g, ' ').trim(); return t; }).filter(Boolean); if (x.length) { set(e).r.push([x[0], x.slice(1).join(', ')]); } return; }
            x = boxText(e); if (x === null || x === '') { return; }
            l = e.type === 'radio' ? document.getElementById((e.closest('[aria-labelledby]') || e).getAttribute('aria-labelledby')) : document.querySelector('label[for="' + e.id + '"]'); l = l ? l.cloneNode(true) : null;
            if (l) { Array.prototype.forEach.call(l.querySelectorAll('.calc-hint'), function (h) { h.parentNode.removeChild(h); }); }
            set(e).r.push([l ? l.textContent.replace(/\s+/g, ' ').trim() : e.getAttribute('aria-label') || '', x]);
        });
        if (!sets.length) { return; }
        sets.forEach(function (q) { html += '<div class="ct-pset"><h3 class="h6">' + esc(q.n) + '</h3><table><tbody>' + q.r.map(function (r) { return '<tr><th scope="row">' + esc(r[0]) + '</th><td>' + esc(r[1]) + '</td></tr>'; }).join('') + '</tbody></table></div>'; });
        var d = document.createElement('section'); d.id = 'printInputs'; d.className = 'ct-print'; d.innerHTML = '<h2>Inputs</h2><div class="ct-pcols">' + html + '</div>';
        main.insertBefore(d, main.firstElementChild.nextSibling);
    }
    C.printList = printList;
    window.addEventListener('beforeprint', printList);
    /* paper is white, so the dark theme gives way to the light one while the page prints */
    var shade = null, rootEl = document.documentElement;
    window.addEventListener('beforeprint', function () { if (shade === null && rootEl.getAttribute('data-bs-theme') === 'dark') { shade = 'dark'; rootEl.setAttribute('data-bs-theme', 'light'); } });
    window.addEventListener('afterprint', function () { if (shade !== null) { rootEl.setAttribute('data-bs-theme', shade); shade = null; } });
    window.addEventListener('afterprint', function () { var d = $('printInputs'); if (d) { d.parentNode.removeChild(d); } });

    /* ── Share and print buttons ── */
    C.shareButtons = function (linkFn) {
        if ($('copyLink')) { $('copyLink').addEventListener('click', function () { copy(linkFn(), 'Link copied.'); }); }
        if ($('printBtn')) { $('printBtn').addEventListener('click', function () { window.print(); }); }
        if ($('printBtn')) { fileButtons($('printBtn').parentNode); }
        if ($('printBtn') && !$('resetBtn')) {                     /* Reset to defaults: a second click within a few seconds confirms it */
            var b = document.createElement('button'), armed = 0;
            b.type = 'button'; b.className = 'btn btn-outline-secondary'; b.id = 'resetBtn'; b.textContent = 'Reset to defaults';
            $('printBtn').parentNode.appendChild(b);
            var disarm = function () { clearTimeout(armed); armed = 0; b.textContent = 'Reset to defaults'; b.classList.remove('btn-outline-danger'); b.classList.add('btn-outline-secondary'); };
            b.addEventListener('click', function () {
                if (!armed) { b.textContent = 'Click again to reset'; b.classList.remove('btn-outline-secondary'); b.classList.add('btn-outline-danger'); armed = setTimeout(disarm, 4000); return; }
                disarm();
                C.keys.forEach(function (k) { try { localStorage.removeItem(k); } catch (e) { /* storage unavailable */ } });
                location.replace(location.pathname);
            });
            b.addEventListener('blur', function () { if (armed) { disarm(); } });
        }
    };

    /* ── Units: the reader's last choice of metric or imperial is the starting choice on every other page ── */
    var UNIT_KEY = 'ct.units';
    function unitRadio(v) { return v === 'imp' ? ($('unitImp') || document.querySelector('input[name="ru"][value="imp"]')) : ($('unitSI') || document.querySelector('input[name="ru"][value="si"]')); }
    document.addEventListener('change', function (e) {
        var t = e.target;
        if (!t || t.type !== 'radio' || !t.checked) { return; }
        if (t === unitRadio('imp') || t === unitRadio('si')) { try { localStorage.setItem(UNIT_KEY, t === unitRadio('imp') ? 'imp' : 'si'); } catch (x) { /* storage unavailable */ } }
    });
    function applyUnits() {
        var pref = null;
        try { pref = localStorage.getItem(UNIT_KEY); } catch (e) { pref = null; }
        if (!C.fresh || pref !== 'imp') { return; }
        var r = unitRadio('imp');
        if (r && !r.checked && !r.disabled) { r.click(); }
    }

    /* ── Long lists: a search box above any list of more than 60 entries ── */
    /* ── Rows the page fills in itself, such as a material's typical values or a size from a table, leave the form while
       their boxes are locked and come back when "Your own" is chosen. Values the results do not already show are listed
       there instead. C.fold(ids, { to: section id, list: false or the ids to list, title }) ── */
    var folds = [], foldTimer = 0, foldBoxes = {};
    C.fold = function (ids, o) { folds.push({ ids: ids, o: o || {} }); soonFold(); };
    function soonFold() { if (folds.length && !foldTimer) { foldTimer = setTimeout(function () { foldTimer = 0; runFold(); }, 0); } }
    /* after a change the page fills its locked boxes in its next frame, so the list is read after that frame, never before it */
    var foldFrame = false;
    function frameFold() { if (folds.length && !foldFrame) { foldFrame = true; requestAnimationFrame(function () { foldFrame = false; soonFold(); }); } }
    function rowCtrls(row) { return Array.prototype.filter.call(row.querySelectorAll('input, select, textarea'), function (e) { return e.type !== 'hidden' && !e.classList.contains('calc-find-box'); }); }
    function rowLabel(row) {
        var l = row.querySelector('label, .calc-label');
        if (!l) { return ''; }
        l = l.cloneNode(true);
        Array.prototype.forEach.call(l.querySelectorAll('.calc-hint'), function (h) { h.parentNode.removeChild(h); });
        return l.textContent.replace(/\s+/g, ' ').trim();
    }
    function ctrlShown(e) {
        var v = e.value.trim(), g = e.closest('.input-group'), u = g ? g.querySelector('.input-group-text') : null;
        if (e.tagName === 'SELECT') { return e.selectedIndex >= 0 ? entryText(e.options[e.selectedIndex]) : '–'; }
        if (v === '') { return '–'; }
        if (/^-?(\d+\.?\d*|\.\d+)(e-?\d+)?$/i.test(v)) { v = num(parseFloat(v), 6); }
        return v + (u ? ' ' + u.textContent.trim() : '');
    }
    function colHeads(row) {
        for (var n = row.previousElementSibling; n; n = n.previousElementSibling) {
            if (n.classList.contains('cm-head')) { return Array.prototype.map.call(n.querySelectorAll('.cm-grid > span'), function (s) { return s.textContent.trim(); }); }
        }
        return null;
    }
    function runFold() {
        var lists = {};
        folds.forEach(function (f) {
            f.ids.forEach(function (id) {
                var el = $(id), row = el && el.closest('.calc-row');
                if (!row) { return; }
                var cs = rowCtrls(row), locked = cs.length > 0 && cs.every(function (e) { return e.disabled; });
                row.classList.toggle('calc-folded', locked);
                if (!locked || f.o.list === false || (f.o.list && f.o.list.indexOf(id) < 0) || row.closest('[hidden]')) { return; }
                var to = f.o.to || 'results', L = lists[to] = lists[to] || { title: f.o.title || 'Values used', rows: [], seen: [], heads: null };
                if (L.seen.indexOf(row) >= 0) { return; }
                L.seen.push(row);
                if (cs.length > 1 && !L.heads) { L.heads = colHeads(row); }
                L.rows.push([rowLabel(row), cs.map(ctrlShown)]);
            });
        });
        Array.prototype.forEach.call(document.querySelectorAll('main .cm-head'), function (h) {   /* a column heading goes with its rows */
            var any = false, all = true;
            for (var n = h.nextElementSibling; n && !n.classList.contains('cm-head'); n = n.nextElementSibling) {
                if (n.classList.contains('calc-row')) { any = true; if (!n.classList.contains('calc-folded')) { all = false; } }
            }
            h.classList.toggle('calc-folded', any && all);
        });
        Object.keys(lists).concat(Object.keys(foldBoxes)).forEach(function (to) {
            var L = lists[to], box = foldBoxes[to];
            if (!L || !L.rows.length) { if (box) { box.hidden = true; } return; }
            if (!box) {
                var sec = $(to);
                if (!sec) { return; }
                box = foldBoxes[to] = document.createElement('div');
                box.className = 'calc-used';
                sec.appendChild(box);
            }
            var multi = L.rows.some(function (r) { return r.length > 1 && r[1].length > 1; }), heads = multi && L.heads ? L.heads : null;
            var plain = $(to).querySelector('table th[scope="row"].fw-normal') ? ' class="fw-normal"' : '';   /* row headings as the page's own results */
            var html = '<h3 class="h6 mt-4">' + esc(L.title) + '</h3><div class="table-responsive"><table class="table table-sm align-middle mb-0 sm-table" data-all>' +
                (heads ? '<thead><tr><th></th>' + heads.map(function (x) { return '<th class="text-end">' + esc(x) + '</th>'; }).join('') + '</tr></thead>' : '') + '<tbody>' +
                L.rows.map(function (r) { return '<tr><th scope="row"' + plain + '>' + esc(r[0]) + '</th>' + r[1].map(function (v) { return '<td class="calc-num' + (multi ? ' text-end' : '') + '">' + esc(v) + '</td>'; }).join('') + '</tr>'; }).join('') +
                '</tbody></table></div>';
            if (box.foldHtml !== html) { box.innerHTML = html; box.foldHtml = html; }
            box.hidden = false;
        });
    }
    document.addEventListener('change', frameFold);
    document.addEventListener('input', frameFold);
    document.addEventListener('DOMContentLoaded', function () { var fx = $('facts'); if (fx && window.MutationObserver) { new MutationObserver(soonFold).observe(fx, { childList: true }); } });

    var LONG = 60, nSearch = 0;
    function entryText(o) { return o.text.replace(/\s+/g, ' ').trim(); }
    function isPrompt(o) { return o.disabled || /^Choose…$/.test(entryText(o)); }
    function searchable(sel) {
        if (sel.dataset.search) { return; }
        sel.dataset.search = '1';
        var id = 'calcFind' + (++nSearch), wrap = document.createElement('div'), box = document.createElement('input'), dl = document.createElement('datalist'), map = {};
        var lab = sel.id ? document.querySelector('label[for="' + sel.id + '"]') : null, name = lab ? lab.textContent.replace(/\s+/g, ' ').trim() : 'the list';
        wrap.className = 'calc-find';
        box.type = 'search'; box.className = 'form-control calc-find-box'; box.placeholder = 'Type to search the list'; box.setAttribute('list', id);
        box.setAttribute('aria-label', 'Search ' + name); box.autocomplete = 'off'; box.spellcheck = false;
        dl.id = id;
        sel.parentNode.insertBefore(wrap, sel);
        wrap.appendChild(box); wrap.appendChild(dl); wrap.appendChild(sel);
        function build() {
            var seen = {}, html = [];
            map = {};
            Array.prototype.forEach.call(sel.options, function (o) {
                if (isPrompt(o)) { return; }
                var t = entryText(o), g = o.parentNode && o.parentNode.tagName === 'OPTGROUP' ? o.parentNode.label : '';
                if (seen[t] || map[t]) { t = t + (g ? ' · ' + g : ' · ' + o.value); }
                seen[t] = 1; map[t] = o.value;
                html.push('<option value="' + esc(t) + '">');
            });
            dl.innerHTML = html.join('');
            wrap.classList.toggle('calc-find-short', sel.options.length <= LONG);
        }
        function pick(exactOnly) {
            var v = box.value.trim(), key = null;
            if (!v) { return; }
            if (Object.prototype.hasOwnProperty.call(map, v)) { key = map[v]; }
            else if (!exactOnly) {
                var lv = v.toLowerCase(), hit = Object.keys(map).filter(function (t) { return t.toLowerCase().indexOf(lv) >= 0; })[0];
                if (hit) { key = map[hit]; }
            }
            if (key === null) { return; }
            if (sel.value !== key) { sel.value = key; sel.dispatchEvent(new Event('input', { bubbles: true })); sel.dispatchEvent(new Event('change', { bubbles: true })); }
            box.value = '';
        }
        box.addEventListener('input', function () { pick(true); });
        box.addEventListener('change', function () { pick(false); });
        box.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); pick(false); } });
        build();
        if (window.MutationObserver) { new MutationObserver(build).observe(sel, { childList: true, subtree: true }); }
    }
    function findLong() {
        Array.prototype.forEach.call(document.querySelectorAll('main select'), function (sel) { if (sel.options.length > LONG) { searchable(sel); } });
    }
    C.searchLists = findLong;

    /* ── Results that no longer match the form: while a box of the form is marked invalid (empty, or out of its range) the page keeps
       the results of the last valid values. They are greyed, the status says so, and the link and print buttons wait, so a pass is
       never shown, shared or printed against values the form no longer holds. ── */
    var STALE = 'Check the inputs', stale = false, keep = null, staleTimer = 0;
    function shown(e) { return !!(e.offsetParent || e.getClientRects().length); }
    function badBoxes() { var m = document.querySelector('main'); return m ? Array.prototype.filter.call(m.querySelectorAll('input.is-invalid, select.is-invalid, textarea.is-invalid'), shown) : []; }
    function staleNote(on) {
        var st = $('stage'), n = $('staleNote');
        if (on && st && !n && !C.clears) {                                        /* a page that takes its results away itself needs no note */
            n = document.createElement('p'); n.id = 'staleNote'; n.className = 'calc-stale-note'; n.setAttribute('role', 'status');
            var pl = st.querySelector('.sm-place'); (pl || st.firstChild) ? (pl ? pl.insertAdjacentElement('afterend', n) : st.insertBefore(n, st.firstChild)) : st.appendChild(n);
        }
        if (n) {
            n.hidden = !on;
            if (on) { var w = 'The results below are for the last valid values. Correct the box marked in red to update them.' + (badBoxes().some(fraction) ? ' It takes whole numbers only.' : ''); if (n.textContent !== w) { n.textContent = w; } }
        }
    }
    function setStale(on) {
        var s = $('status'), b = $('barValue');
        if (on) {
            if (s && s.textContent !== STALE) { keep = { s: s.textContent, c: s.className, b: b ? b.textContent : '' }; s.textContent = STALE; s.className = 'badge text-bg-warning'; }
            if (b && b.textContent !== STALE) { b.textContent = STALE; }
        } else if (stale && keep && s && s.textContent === STALE) { s.textContent = keep.s; s.className = keep.c; if (b && b.textContent === STALE) { b.textContent = keep.b; } }
        if (!on) { keep = null; }
        stale = on;
        document.body.classList.toggle('calc-stale', on && !C.clears);
        staleNote(on);
        ['copyLink', 'printBtn'].forEach(function (id) { var e = $(id); if (e) { e.disabled = on; } });
    }
    function checkStale() { staleTimer = 0; var on = badBoxes().length > 0; if (on || stale) { setStale(on); } }
    function soonStale() { if (!staleTimer) { staleTimer = setTimeout(checkStale, 30); } }
    if (window.MutationObserver) {
        document.addEventListener('DOMContentLoaded', function () {
            var m = document.querySelector('main'); if (!m || !$('calcForm')) { return; }
            /* a box marked or cleared, or the page writing new results while a box is still marked */
            new MutationObserver(soonStale).observe(m, { attributes: true, attributeFilter: ['class', 'hidden'], subtree: true });
            ['status', 'barValue'].forEach(function (id) { var e = $(id); if (e) { new MutationObserver(function () { if (stale) { soonStale(); } }).observe(e, { childList: true, characterData: true, subtree: true }); } });
            document.addEventListener('input', soonStale, true); document.addEventListener('change', soonStale, true);
        });
    }
    C.stale = function () { return stale; };
    /* ── The limits of a box: from its data-min, data-max and data-kind, or given here by the page. A value on a limit may read just
       outside it once it is converted and rounded. The figure shown is then rounded into the range, so that it can be typed again ── */
    C.box = function (el, lo, hi, kind, scale) { if (el) { el.ctBox = { lo: lo, hi: hi, k: kind || null, s: scale || 1 }; soonTidy(); } return el; };
    function limits(el) {
        if (el.ctBox) { return el.ctBox; }
        if (!el.hasAttribute('data-min') && !el.hasAttribute('data-max')) { return null; }
        var a = el.getAttribute('data-min'), b = el.getAttribute('data-max'), k = el.getAttribute('data-kind');
        return { lo: a === null ? -Infinity : +a, hi: b === null ? Infinity : +b, k: k && KINDS[k] ? k : null, s: 1 };
    }
    C.tidy = function () {
        Array.prototype.forEach.call(document.querySelectorAll('main input[type="number"]'), function (el) {
            var t = el.value.trim(), L; if (t === '' || el === document.activeElement || el.classList.contains('is-invalid')) { return; }
            L = limits(el); if (!L) { return; }
            var x = parseFloat(t), si = (L.k ? C.toSI(L.k, x) : x) * L.s, side = si < L.lo ? 1 : si > L.hi ? -1 : 0; if (!side) { return; }
            var v = side > 0 ? L.lo : L.hi, b = L.k ? C.fromSI(L.k, v / L.s) : v / L.s, m = /^-?\d*\.?(\d*)(?:e([+-]?\d+))?$/i.exec(t), d = m ? m[1].length - (m[2] ? +m[2] : 0) : 0;
            if (Math.abs(x - b) <= 0.501 * Math.pow(10, -d)) { el.value = String(C.inward(L.k, v, side, L.s)); }
        });
    };
    var tidyTimer = 0;
    function soonTidy() { if (!tidyTimer) { tidyTimer = setTimeout(function () { tidyTimer = 0; C.tidy(); setTimeout(C.tidy, 60); }, 0); } }
    document.addEventListener('change', soonTidy); document.addEventListener('input', soonTidy); window.addEventListener('load', soonTidy);
    /* ── An unfinished number, such as 120e: the browser hands the page an empty text and says so only in validity.badInput. The box is
       marked here, before the page's own code runs, so that it is never taken for a box left blank on purpose. A page that clears its
       results sets C.onBad to be told ── */
    /* a box that counts things (data-int) takes whole numbers only: 21.5 teeth are refused here, never rounded by the page */
    function fraction(t) { var x = parseFloat(t.value); return t.hasAttribute('data-int') && isFinite(x) && Math.abs(x - Math.round(x)) > 1e-9; }
    function unread(e) {
        var t = e.target;
        if (!t || t.tagName !== 'INPUT' || t.type !== 'number' || !t.validity || !(t.validity.badInput || fraction(t))) { return; }
        e.stopImmediatePropagation(); t.classList.add('is-invalid'); soonStale();
        if (C.onBad) { C.onBad(t); }
    }
    document.addEventListener('input', unread, true); document.addEventListener('change', unread, true);
    /* whether a box holds a number, apart from whether that number is allowed. mark() flags a box for a value out of its range and
       keeps the flag of an empty or unreadable box, whatever else on the page changes */
    C.readable = function (el) { return el.value.trim() !== '' && isFinite(parseFloat(el.value)); };
    C.mark = function (el, bad) { el.classList.toggle('is-invalid', !!bad || !C.readable(el)); };

    /* the unit beside a box belongs to its description, so that it is read out with the name of the box */
    function sayUnits() {
        Array.prototype.forEach.call(document.querySelectorAll('.input-group > input[id]:not([aria-describedby]) + .input-group-text'), function (u) {
            var e = u.previousElementSibling; if (!u.id) { u.id = 'u-' + e.id; } e.setAttribute('aria-describedby', u.id);
        });
    }
    window.addEventListener('load', function () {
        setTimeout(function () {
            applyUnits();
            findLong(); sayUnits();
            if (window.MutationObserver) {                          /* lists filled later, or grown past the limit */
                var main = document.querySelector('main'), queued = 0;
                if (main) { new MutationObserver(function () { if (!queued) { queued = setTimeout(function () { queued = 0; findLong(); sayUnits(); }, 200); } }).observe(main, { childList: true, subtree: true }); }
            }
        }, 0);
    });
})();
