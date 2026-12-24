/* tol-draw.js – the tolerance zones of a hole and a shaft against the zero line of the basic size, to scale in µm or thousandths. */
(function () {
    'use strict';
    function f(v) { return isFinite(v) ? Math.round(v * 10) / 10 : 0; }
    function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    function nice(span) { var raw = span / 5, mag = Math.pow(10, Math.floor(Math.log10(raw || 1))); return [1, 2, 2.5, 5, 10].map(function (k) { return k * mag; }).filter(function (k) { return k >= raw; })[0] || mag * 10; }
    /* o: { W, f (fit: ES EI es ei Cmax Cmin), unit, hole (label), shaft (label), fmt(v) → signed text, mag(v) → unsigned text, k → shown units per unit }
       The hole and shaft zones stand side by side on one scale of deviation from the basic size. Between their edges, the
       maximum clearance (hole at its maximum, ES, over shaft at its minimum, ei) and the minimum clearance or maximum
       interference (hole at its minimum, EI, against shaft at its maximum, es) are dimensioned; beside them, the range of the
       fit is drawn as one bar on the same scale: up from zero for clearance, down for interference. */
    function zones(o) {
        var W = Math.max(300, o.W), H = 300, L = 52, R = W - 8, top = 24, B = H - 34, x = o.f, fmt = o.fmt, mag = o.mag || o.fmt;
        var vals = [x.ES, x.EI, x.es, x.ei, 0, x.Cmax, x.Cmin], hi = Math.max.apply(null, vals), lo = Math.min.apply(null, vals), span = (hi - lo) || 1;
        hi += span * 0.1; lo -= span * 0.1;
        function Y(v) { return top + (hi - v) / (hi - lo) * (B - top); }
        var k = o.k || 1, s = '', st = nice((hi - lo) * k), t, i;
        for (i = Math.ceil(lo * k / st); i * st <= hi * k + 1e-12; i++) { t = i * st / k; s += '<line x1="' + L + '" y1="' + f(Y(t)) + '" x2="' + R + '" y2="' + f(Y(t)) + '" class="pl-grid"></line><text x="' + (L - 6) + '" y="' + f(Y(t) + 4) + '" class="pl-ctxt" text-anchor="end">' + esc(i === 0 ? '0' : fmt(t)) + '</text>'; }
        var avail = R - L, zw = Math.min(90, Math.max(36, avail * 0.15)), gap = 16, fw = Math.max(18, Math.min(40, zw * 0.45));
        var G = 48 + zw + gap + zw + 58 + fw + 92, xh = L + Math.max(50, (avail - G) / 2 + 48), xs = xh + zw + gap, xf = xs + zw + 58;
        function tw(t2) { return String(t2).length * 6.3; }
        s += '<line x1="' + L + '" y1="' + f(Y(0)) + '" x2="' + R + '" y2="' + f(Y(0)) + '" class="tz-zero"></line><text x="' + (R - 2) + '" y="' + f(Y(0) - 5) + '" class="pl-ctxt tz-halo" text-anchor="end">Basic size' + (o.basic ? ' ' + esc(o.basic) : '') + '</text>';
        s += '<rect x="' + f(xh) + '" y="' + f(Y(x.ES)) + '" width="' + f(zw) + '" height="' + f(Math.max(1.5, Y(x.EI) - Y(x.ES))) + '" class="tz-hole"><title>' + esc(o.hole + ': ' + fmt(x.EI) + ' to ' + fmt(x.ES)) + '</title></rect>';
        s += '<rect x="' + f(xs) + '" y="' + f(Y(x.es)) + '" width="' + f(zw) + '" height="' + f(Math.max(1.5, Y(x.ei) - Y(x.es))) + '" class="tz-shaft"><title>' + esc(o.shaft + ': ' + fmt(x.ei) + ' to ' + fmt(x.es)) + '</title></rect>';
        /* the limits, written inside each zone when it is tall enough, else just outside its top and bottom */
        function lab(xx, v, name, up) { return '<text x="' + f(xx) + '" y="' + f(Y(v) + (up ? -4 : 13)) + '" class="tz-lab tz-halo" text-anchor="middle">' + esc(name + ' ' + fmt(v)) + '</text>'; }
        s += '<text x="' + f(xh + zw / 2) + '" y="' + (H - 10) + '" class="pl-ctitle" text-anchor="middle">' + esc(o.hole) + '</text><text x="' + f(xs + zw / 2) + '" y="' + (H - 10) + '" class="pl-ctitle" text-anchor="middle">' + esc(o.shaft) + '</text>';
        /* a dimension between two levels, with extension lines from the zone edges that set it */
        function dim(xd, v1, x1from, v2, x2from, name, left) {
            var y1 = Y(v1), y2 = Y(v2), e = left ? -4 : 4, out = '';
            out += '<line x1="' + f(x1from) + '" y1="' + f(y1) + '" x2="' + f(xd + e) + '" y2="' + f(y1) + '" class="tz-ext"></line><line x1="' + f(x2from) + '" y1="' + f(y2) + '" x2="' + f(xd + e) + '" y2="' + f(y2) + '" class="tz-ext"></line>';
            out += '<line x1="' + f(xd) + '" y1="' + f(y1) + '" x2="' + f(xd) + '" y2="' + f(y2) + '" class="tz-dim"></line>';
            [y1, y2].forEach(function (y) { out += '<line x1="' + f(xd - 3) + '" y1="' + f(y + 3) + '" x2="' + f(xd + 3) + '" y2="' + f(y - 3) + '" class="tz-dim"></line>'; });
            return out + '<text x="' + f(left ? xd - 5 : xd + 5) + '" y="' + f((y1 + y2) / 2 + 4) + '" class="tz-lab tz-halo" text-anchor="' + (left ? 'end' : 'start') + '">' + esc(name) + '</text>';
        }
        var nMax = x.Cmax >= 0 ? 'Cmax' : 'Imin', nMin = x.Cmin >= 0 ? 'Cmin' : 'Imax';
        s += dim(xs + zw + 12, x.ES, xh + zw, x.ei, xs + zw, nMax, false);
        s += dim(xh - 12, x.EI, xh, x.es, xs, nMin, true);
        s += lab(xh + zw / 2, x.ES, 'ES', true) + lab(xh + zw / 2, x.EI, 'EI', false) + lab(xs + zw / 2, x.es, 'es', true) + lab(xs + zw / 2, x.ei, 'ei', false);
        /* the fit to scale: one bar from the minimum to the maximum, clearance up, interference down */
        var top2 = Math.max(x.Cmax, x.Cmin), bot2 = Math.min(x.Cmax, x.Cmin);
        if (top2 > 0) { var a0 = Math.max(0, bot2); s += '<rect x="' + f(xf) + '" y="' + f(Y(top2)) + '" width="' + f(fw) + '" height="' + f(Math.max(1.5, Y(a0) - Y(top2))) + '" class="tz-clear"><title>Clearance up to ' + esc(mag(top2)) + '</title></rect>'; }
        if (bot2 < 0) { var a1 = Math.min(0, top2); s += '<rect x="' + f(xf) + '" y="' + f(Y(a1)) + '" width="' + f(fw) + '" height="' + f(Math.max(1.5, Y(bot2) - Y(a1))) + '" class="tz-intf"><title>Interference up to ' + esc(mag(-bot2)) + '</title></rect>'; }
        function tag(v, name) { var y = Y(v); return '<line x1="' + f(xf + fw) + '" y1="' + f(y) + '" x2="' + f(xf + fw + 8) + '" y2="' + f(y) + '" class="tz-dim"></line><text x="' + f(Math.min(xf + fw + 11, R - tw(name))) + '" y="' + f(y + 4) + '" class="tz-lab tz-halo" text-anchor="start">' + esc(name) + '</text>'; }
        s += tag(x.Cmax, nMax + ' ' + mag(Math.abs(x.Cmax))) + tag(x.Cmin, nMin + ' ' + mag(Math.abs(x.Cmin)));
        s += '<text x="' + f(xf + fw / 2) + '" y="' + (H - 10) + '" class="pl-ctitle" text-anchor="middle">Fit</text>';
        s += '<text x="' + L + '" y="12" class="pl-ctitle">Deviations and fit (' + esc(o.unit) + ')</text>';
        return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Tolerance zones of the hole and shaft, and the range of the fit">' + s + '</svg>'
            + '<figcaption class="small text-body-secondary d-flex flex-wrap justify-content-center column-gap-3"><span><span class="sm-sw tz-sw-hole"></span> Hole</span><span><span class="sm-sw tz-sw-shaft"></span> Shaft</span><span><span class="sm-sw tz-sw-clear"></span> Clearance</span><span><span class="sm-sw tz-sw-intf"></span> Interference</span></figcaption>'
            + '';
    }
    window.TOLDRAW = { zones: zones };
})();
