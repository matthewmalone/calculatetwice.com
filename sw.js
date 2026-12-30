/* sw.js – the offline copy of Calculate Twice. Pages and files are kept on the device after the first visit, so the site opens at once and works without a connection.
   Pages show the kept copy straight away and refresh it in the background. Files are kept until the next version of the site. */
var VERSION = 'cd-4708574811';
var CORE = ['./', 'index.html'].concat(['bootstrap.min.css', 'bootstrap.bundle.min.js', 'site.css', 'calc.css', 'site.js', 'calculators.js', 'calc-core.js', 'chain-data.js', 'chain-engine.js', 'weld.js', 'vbelt-data.js', 'vbelt-engine.js', 'tbelt-data.js', 'tbelt-engine.js', 'pins.js', 'bolt.js', 'plates.js', 'shaft.js', 'fits-engine.js', 'fits-draw.js', 'keys.js', 'spline-profile.js', 'springs.js', 'beam-engine.js', 'beam-draw.js', 'ballistics-engine.js', 'chart-draw.js', 'ballscrew.js', 'buckling-engine.js', 'buckling-draw.js', 'flywheel.js', 'powerscrew.js', 'shells-engine.js', 'shells-draw.js', 'plain-bearing-radial-engine.js', 'plain-bearing-axial-engine.js', 'bearing.js', 'fluid-engine.js', 'form-ui.js', 'fluid-draw.js', 'fluid-power-ui.js', 'fluid-power-cylinder.js', 'hyd-cylinder.js', 'hyd-rod.js', 'hyd-pump.js', 'hyd-accumulator.js', 'hyd-reservoir.js', 'hyd-cooler.js', 'pneu-cylinder.js', 'pneu-cycle.js', 'air-pipe.js', 'air-receiver.js', 'air-leak.js', 'plain-bearing-draw.js', 'section-draw.js', 'retaining-ring.js', 'oring.js', 'oring-radial.js', 'oring-axial.js', 'e-clip.js', 'oring-sizes.js', 'lip-seal.js', 'seal-housing.js', 'wear-ring.js', 'gasket.js', 'snap-ring.js', 'push-on.js', 'bearing-clearance.js', 'mohr.js', 'hertz.js', 'fatigue.js', 'fracture.js', 'vibration.js', 'beam-modes.js', 'balancing.js', 'bearing-frequency.js', 'state-chart.js', 'steam.js', 'psychro.js', 'duct.js', 'refrigerant.js', 'pump.js', 'pump-draw.js', 'pump-ui.js', 'mechanism.js', 'cam-engine.js', 'linear-guide.js', 'scissor-lift.js', 'mech-draw.js', 'welding.js', 'sheet-metal.js', 'fab-draw.js', 'thread.js', 'tool-draw.js', 'thread-draw.js', 'gauge.js', 'machining.js', 'machining-draw.js', 'pressure-vessel.js', 'vessel-draw.js', 'flange-data.js', 'flange.js', 'fastening.js', 'adhesive.js', 'anchorage.js', 'hollow-sections.js', 'lifting.js', 'joint-draw.js', 'brakes.js', 'coil-springs.js', 'thermal-data.js', 'thermal-engine.js', 'thermal-draw.js', 'heat-data.js', 'heat-engine.js', 'heat-props.js', 'vehicle-engine.js', 'formulas-data.js', 'formulas-engine.js', 'formulas-draw.js', 'units-data.js', 'materials-data.js', 'tol-data.js', 'tol-engine.js', 'tol-draw.js', 'stack-engine.js', 'stack-ui.js', 'stack-draw.js', 'tol3d-engine.js', 'gear-engine.js', 'gear-draw.js', 'worm-engine.js', 'hypoid-engine.js', 'chain-draw.js', 'vbelt-draw.js', 'tbelt-draw.js', 'cyl-data.js', 'hyd-barrel.js', 'hyd-column.js', 'hyd-complete.js', 'hyd-cushion.js', 'hyd-eye.js', 'hyd-freq.js', 'hyd-head.js', 'hyd-line.js', 'hyd-tele.js', 'hyd-thread.js', 'hyd-trunnion.js'].map(function (f) { return f + '?v=' + VERSION.slice(3); }));   /* the pages ask for each file by its version */
self.addEventListener('install', function (e) {
    e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(CORE.map(function (u) { return new Request(u, { cache: 'reload' }); })); }).then(function () { return self.skipWaiting(); }));   /* fresh from the server, never an old copy */
});
self.addEventListener('activate', function (e) {
    e.waitUntil(caches.keys().then(function (keys) {
        return Promise.all(keys.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); }));
});
function keep(req, res) {
    if (res && (res.ok || res.type === 'opaque')) { var copy = res.clone(); caches.open(VERSION).then(function (c) { c.put(req, copy); }); }
    return res;
}
self.addEventListener('fetch', function (e) {
    var req = e.request;
    if (req.method !== 'GET') { return; }
    var url = new URL(req.url), same = url.origin === self.location.origin;
    if (!same) { return; }
    var page = req.mode === 'navigate' || /\.html$/.test(url.pathname) || /\/$/.test(url.pathname);
    if (page) {                                                     /* the kept page at once, refreshed for next time */
        var key = new Request(url.origin + url.pathname);
        e.respondWith(caches.match(key).then(function (hit) {
            var net = fetch(req).then(function (res) { return keep(key, res); });
            if (hit) { e.waitUntil(net.catch(function () { return null; })); return hit; }
            return net.catch(function () { return caches.match('index.html'); });
        }));
        return;
    }
    e.respondWith(caches.match(req).then(function (hit) { return hit || fetch(same ? new Request(req, { cache: 'no-cache' }) : req).then(function (res) { return keep(req, res); }); }));   /* checked with the server the first time */
});
