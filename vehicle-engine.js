/* vehicle-engine.js – the driving resistance of a road vehicle: air drag, rolling resistance and slope; the power, the energy
   and fuel or charge per distance, the range, the top speed and the time to reach a speed from rest. SI: m, kg, s, N, W. */
(function () {
    'use strict';
    var G = 9.80665;
    /* typical vehicles: name, width m, height m, area factor, empty mass kg, drag coefficient, wheel diameter m, tyre (row of SURFACES),
       source P petrol D diesel E battery, kWh per kg of fuel (net heating value) or battery, fuel kg/L, tank L or battery kWh, efficiency of the engine or
       motor, efficiency of the drive, power kW, time 0–100 km/h s (null where not published), top speed km/h (null where not published) */
    var VEHICLES = [
        ['City car, 55 kW petrol', 1.641, 1.478, 0.87, 926, 0.32, 0.571, 1, 'P', 12.1, 0.73, 35, 0.32, 0.97, 55, 13.3, 172],
        ['Compact saloon, 66 kW diesel', 1.814, 1.461, 0.9, 1305, 0.3, 0.621, 1, 'D', 11.8, 0.84, 50, 0.37, 0.97, 66, 12.2, 186],
        ['Mid-size saloon, 103 kW diesel', 1.82, 1.472, 0.9, 1560, 0.29, 0.6175, 1, 'D', 11.8, 0.84, 65, 0.35, 0.96, 103, 9.8, 210],
        ['Large saloon, 146 kW petrol', 1.854, 1.496, 0.9, 1723, 0.3, 0.686, 1, 'P', 12.1, 0.73, 70, 0.32, 0.96, 146, 8.0, 230],
        ['Coupé, 120 kW petrol', 1.855, 1.417, 0.9, 1430, 0.284, 0.628, 1, 'P', 12.1, 0.73, 65, 0.3, 0.96, 120, 8.6, 220],
        ['Electric saloon, 278 kW, lithium-ion battery', 1.963, 1.435, 0.85, 2100, 0.24, 0.686, 1, 'E', 0.141, 0, 85, 0.9, 0.99, 278, 5.6, 250],
        ['Full-size pickup, 242 kW petrol', 2.029, 1.918, 0.95, 1838, 0.36, 0.7875, 1, 'P', 12.1, 0.73, 87, 0.32, 0.94, 242.4, 7.1, 240],
        ['Hypercar, 736 kW petrol', 1.998, 1.159, 0.89, 1888, 0.36, 0.691, 1, 'P', 12.1, 0.73, 100, 0.28, 0.95, 736, 2.46, 407],
        ['Truck tractor unit, 358 kW diesel', 2.6, 3.87, 0.97, 9330, 0.62, 0.99225, 0, 'D', 11.8, 0.84, 1000, 0.38, 0.92, 358, null, null],
        ['Truck tractor unit, 373 kW diesel, lower drag', 2.6, 3.91, 0.97, 9500, 0.58, 0.99225, 0, 'D', 11.8, 0.84, 1000, 0.38, 0.92, 373, null, null],
        ['Sports motorcycle, 81 kW petrol', 0.75, 1.4, 0.7, 210, 0.45, 0.6145, 2, 'P', 12.1, 0.73, 18, 0.3, 0.98, 81, 4.1, 266],
        ['Light motorcycle, 16 kW petrol', 0.7, 1.4, 0.7, 152, 0.5, 0.5985, 2, 'P', 12.1, 0.73, 19, 0.3, 0.98, 16, null, 152],
        ['Golf cart, 2.5 kW, lead-acid battery', 1.2, 1.8, 0.9, 250, 0.95, 0.441, 6, 'E', 0.04, 0, 1.5, 0.9, 0.98, 2.5, null, 25],
        ['Electric bicycle, 0.9 kW, lithium-ion battery', 0.7, 1.5, 0.7, 30, 0.9, 0.7, 3, 'E', 0.15, 0, 0.7, 0.9, 0.98, 0.9, null, 25],
        ['Electric bicycle, 0.35 kW, lithium-ion battery', 0.7, 1.5, 0.7, 30, 0.9, 0.7, 3, 'E', 0.15, 0, 0.7, 0.9, 1.0, 0.35, null, 25],
        ['Electric scooter, 1.9 kW, lead-acid battery', 0.75, 1.5, 0.9, 45, 0.95, 0.28, 4, 'E', 0.04, 0, 0.58, 0.9, 0.98, 1.9, null, 45],
        ['Electric scooter, 1.9 kW, lithium iron phosphate battery', 0.75, 1.5, 0.9, 36, 0.95, 0.28, 4, 'E', 0.125, 0, 1.0, 0.9, 0.98, 1.9, null, 45]];
    /* rolling resistance: road and tyre, lever arm ξ in m (the rolling coefficient is ξ ÷ wheel radius) */
    var SURFACES = [['Asphalt, truck tyre', 0.0047], ['Asphalt, car tyre', 0.0047], ['Asphalt, motorcycle tyre', 0.0047], ['Asphalt, bicycle tyre', 0.004], ['Asphalt, off-road tyre', 0.0055],
        ['Paving stones, tyre', 0.012], ['Grass, as on a golf course, tyre', 0.02], ['Sand and gravel, tyre', 0.04], ['Rail, steel wheel', 0.0005]];
    /* air at a height above sea level h (m), temperature t (°C) and sea-level pressure p0 (Pa) */
    function air(h, t, p0) { var p = p0 * Math.pow(1 - 0.0065 * h / (t + 0.0065 * h + 273.15), 5.257); return { p: p, rho: p * 0.0289647 / (8.314462 * (t + 273.15)) }; }
    /* o: { rho, cx, S, m, xi, D, slope (deg), etaE, etaG, P (W), amax (drive force the tyres pass on ÷ mass, on the level), src, ekg (kWh/kg), dens (kg/L), cap (L or kWh) } */
    function forces(o, v) {
        var a = o.slope * Math.PI / 180, Fa = 0.5 * o.rho * o.cx * o.S * v * v, Fr = o.m * G * Math.cos(a) * o.xi / (o.D / 2), Fu = o.m * G * Math.sin(a);
        return { Fa: Fa, Fr: Fr, Fu: Fu, F: Fa + Fr + Fu };
    }
    function state(o, v) {
        var f = forces(o, v), Pw = f.F * v, Pe = Pw > 0 ? Pw / o.etaG : 0, Pb = Math.max(0, -Pw), drive = Math.max(f.F, 0);
        var Ew = drive / 36, Ee = Ew / (o.etaE * o.etaG); /* kWh per 100 km: F (N) × 100 000 m ÷ 3.6 × 10⁶ J/kWh */
        var fuel = o.src === 'E' ? NaN : Ee / o.ekg / o.dens, range = Ee > 1e-9 ? (o.src === 'E' ? o.cap / Ee * 100 : o.cap / fuel * 100) : Infinity;
        return { Fa: f.Fa, Fr: f.Fr, Fu: f.Fu, F: f.F, M: f.F * o.D / 2, n: v / (Math.PI * o.D), Pw: Pw, Pe: Pe, Pb: Pb, Ew: Ew, Ee: Ee, fuel: fuel, range: range, massSrc: o.src === 'E' ? o.cap / o.ekg : o.cap * o.dens };
    }
    /* the drive force that the tyres can pass to the road: it falls with the force square to a slope */
    function grip(o) { return o.m * o.amax * Math.cos(o.slope * Math.PI / 180); }
    /* top speed: where the power needed reaches the power available, or the resistance reaches the grip of the tyres. 0 when the vehicle cannot start */
    function vmax(o) {
        var g = grip(o) * (1 - 1e-12), can = function (v) { return state(o, v).Pe < o.P && forces(o, v).F < g; }, lo = 0, hi = 1;
        if (!can(1e-6)) { return 0; }
        while (can(hi) && hi < 2000) { hi *= 2; }
        if (can(hi)) { return Infinity; }
        for (var k = 0; k < 80; k++) { var mid = (lo + hi) / 2; if (can(mid)) { lo = mid; } else { hi = mid; } }
        return (lo + hi) / 2;
    }
    /* from rest at full power: the force at the wheels is the power ÷ speed, up to the grip of the tyres, and the
       resistance is taken from it. A slope down adds to the acceleration beyond the grip. The time is the
       integral of dv ÷ a, by Simpson's rule. Any speed below the top speed vm is reached, however slowly at the end: the steps run in
       u = −ln(1 − v ÷ vm), in which that end is as smooth as the start. t is NaN from the top speed on */
    function accel(o, vt) {
        var vm = vmax(o), lim = isFinite(vm), hit = vm > 0 && vt < vm, pts = [[0, 0]], t = 0, tHit = NaN, Fg = grip(o);
        if (!(vm > 0) || !(o.amax > 0)) { return { t: NaN, pts: pts, vmax: vm }; }
        function V(u) { return lim ? vm * -Math.expm1(-u) : u; }
        function U(v) { return lim ? -Math.log1p(-v / vm) : v; }
        function f(u) { var v = V(u), a = (Math.min(v > 0 ? o.P * o.etaG / v : Infinity, Fg) - forces(o, v).F) / o.m; return (lim ? vm * Math.exp(-u) : 1) / a; }
        function run(u0, u1, n, stop) {
            var h = (u1 - u0) / n, a = f(u0);
            for (var k = 1; k <= n; k++) {
                var u = u0 + k * h, c = f(u); t += h / 6 * (a + 4 * f(u - h / 2) + c); a = c;
                if (k % 20 === 0) { pts.push([t, V(u)]); if (stop && stop(t, V(u))) { return; } }
            }
        }
        var ut = hit ? U(vt) : U(0.98 * vm);
        run(0, ut, 4000);
        if (hit) {
            /* a little further, so the curve shows how the speed levels off */
            tHit = t; var past = Math.max(1.25 * tHit, tHit + 2);
            run(ut, lim ? ut + 3 : 1.5 * vt, 3000, function (x, v) { return x > past && (!lim || v > 0.95 * vm || x > 6 * tHit); });
        } else { run(ut, ut + 1.2, 800); }
        return { t: tHit, pts: pts, vmax: vm };
    }
    /* slope at which the vehicle rolls on at a steady speed with no drive: sin α + k cos α = c */
    function coastSlope(o, v, withAir) { var k = o.xi / (o.D / 2), c = withAir ? -0.5 * o.rho * o.cx * o.S * v * v / (o.m * G) : 0, r = c / Math.sqrt(1 + k * k); return Math.abs(r) <= 1 ? (Math.asin(r) - Math.atan(k)) * 180 / Math.PI : NaN; }
    window.VEH = { G: G, VEHICLES: VEHICLES, SURFACES: SURFACES, air: air, forces: forces, state: state, grip: grip, vmax: vmax, accel: accel, coastSlope: coastSlope };
})();
