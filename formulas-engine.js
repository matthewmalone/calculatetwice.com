/* formulas-engine.js – the technical formula pages: solids, linear and rotational motion, friction, expansion and heating, and the
   drive power of pumps, fans and hoists. Each formula is written once, for its first variable; any other variable is found by
   searching for the value that gives the first one (bracketing over the variable's range, then halving). SI units throughout. */
(function () {
    'use strict';
    var PI = Math.PI, G = 9.80665, RPM = PI / 30, R3 = Math.sqrt(3), RAD = PI / 180;
    /* a variable: symbol, name, kind of unit (null for a plain number), lowest and highest value, default, table of typical values */
    function v(s, n, k, lo, hi, d, tab) { return { s: s, n: n, k: k, lo: lo, hi: hi, d: d, tab: tab || null }; }
    var POS = 1e-12, BIG = 1e12, TINY = 1e-80;        /* TINY: a volume or inertia of the smallest sizes a page takes */
    /* the sum of two terms that may cancel: nothing left but rounding is nothing */
    function sum(a, b) { var r = a + b; return Math.abs(r) <= 1e-15 * (Math.abs(a) + Math.abs(b)) ? 0 : r; }
    /* 1 + coefficient × change of temperature has to stay above zero: a part or a liquid cannot shrink to nothing */
    function grows(k, what) { return k > 0 ? '' : 'The coefficient times the change of temperature gives ' + what + ' a size of zero or less, 1 + coefficient × (T2 − T1) = ' + String(+k.toPrecision(3)).replace('-', '−') + '. Lower the coefficient or the change of temperature.'; }
    /* the times at which a body at speed V under the acceleration a has moved by s: the roots of ½ a t² + V t − s = 0 above zero, the
       discriminant held at nothing when it is only rounding away from it */
    function times(V, a, s) {
        if (a === 0) { return V !== 0 ? (s / V > 0 ? [s / V] : []) : s === 0 ? null : []; }      /* null: at rest, any time fits */
        var D = sum(V * V, 2 * a * s); if (D < 0) { return []; }
        var q = -(V + (V < 0 ? -1 : 1) * Math.sqrt(D)), r = [q / a]; if (q !== 0) { r.push(-2 * s / q); }
        r = r.filter(function (x) { return isFinite(x) && x > 0; }).sort(function (x, y) { return x - y; });
        return r.length > 1 && r[1] - r[0] <= 1e-12 * r[1] ? [r[0]] : r;
    }
    var STILL = 'With zero speed at both ends the body does not cover the distance.', AWAY = 'The acceleration must act towards the end velocity, so that the time between the two is not negative.';
    function moves(i, j) { return function (x) { return x[i] === 0 && x[j] === 0 ? STILL : ''; }; }
    function towards(x) { return (x[2] - x[1]) * x[3] < 0 || (x[2] !== x[1] && x[3] === 0) ? AWAY : ''; }
    function L(s, n, d) { return v(s, n, 'm', POS, 1e6, d); }
    function T(s, n, d) { return v(s, n, 'time', POS, 1e9, d); }
    function SP(s, n, d, lo) { return v(s, n, 'vel', lo === undefined ? 0 : lo, 1e6, d); }
    function AC(s, n, d) { return v(s, n, 'accel', -1e9, 1e9, d); }
    function W(s, n, d, lo) { return v(s, n, 'rads', lo === undefined ? 0 : lo, 1e6, d); }
    function N(s, n, d) { return v(s, n, 'rpm', 0, 1e7, d); }
    var GROUPS = {
        solids: [
            { id: 'sph_v', n: 'Sphere: volume and surface', eq: 'V = 4/3 π r³,  S = 4 π r²', draw: 'sphere', vars: [v('V', 'Volume', 'm3', TINY, BIG, 0), L('r', 'Radius', 0.1)],
                f: function (x) { return 4 / 3 * PI * Math.pow(x[1], 3); }, ex: [['S', 'Surface area', 'm2', function (x) { return 4 * PI * x[1] * x[1]; }]] },
            { id: 'sph_i', n: 'Sphere: moment of inertia and mass', eq: 'I = 8/15 π ρ r⁵,  m = 4/3 π ρ r³', draw: 'sphere', axis: true, vars: [v('I', 'Moment of inertia about a diameter', 'inert', TINY, BIG, 0), L('r', 'Radius', 0.1), v('ρ', 'Density', 'dens', 1, 1e5, 7850, 'dens')],
                f: function (x) { return 8 / 15 * PI * x[2] * Math.pow(x[1], 5); }, ex: [['m', 'Mass', 'mass', function (x) { return 4 / 3 * PI * x[2] * Math.pow(x[1], 3); }]] },
            { id: 'cyl_v', n: 'Cylinder: volume and surface', eq: 'V = π r² H,  S = 2 π r (r + H)', draw: 'cyl', vars: [v('V', 'Volume', 'm3', TINY, BIG, 0), L('r', 'Radius', 0.1), L('H', 'Height', 0.3)],
                f: function (x) { return PI * x[1] * x[1] * x[2]; }, ex: [['S', 'Surface area', 'm2', function (x) { return 2 * PI * x[1] * (x[1] + x[2]); }]] },
            { id: 'cyl_i', n: 'Cylinder: moment of inertia and mass', eq: 'I = ½ π ρ r⁴ H,  m = π ρ r² H', draw: 'cyl', axis: true, vars: [v('I', 'Moment of inertia about its axis', 'inert', TINY, BIG, 0), L('r', 'Radius', 0.1), L('H', 'Height', 0.3), v('ρ', 'Density', 'dens', 1, 1e5, 7850, 'dens')],
                f: function (x) { return 0.5 * PI * x[3] * Math.pow(x[1], 4) * x[2]; }, ex: [['m', 'Mass', 'mass', function (x) { return PI * x[3] * x[1] * x[1] * x[2]; }]] },
            { id: 'fru_v', n: 'Cone or frustum of a cone: volume and surface', eq: 'V = π/3 (r1² + r1 r2 + r2²) H,  S = π (r1² + r2² + (r1 + r2) √((r1 − r2)² + H²))', draw: 'cone',
                vars: [v('V', 'Volume', 'm3', TINY, BIG, 0), L('r1', 'Radius at the base', 0.2), v('r2', 'Radius at the top, 0 for a cone', 'm', 0, 1e6, 0.1), L('H', 'Height', 0.3)],
                f: function (x) { return PI / 3 * (x[1] * x[1] + x[1] * x[2] + x[2] * x[2]) * x[3]; }, ex: [['S', 'Surface area', 'm2', function (x) { return PI * (x[1] * x[1] + x[2] * x[2] + (x[1] + x[2]) * Math.sqrt(Math.pow(x[1] - x[2], 2) + x[3] * x[3])); }]] },
            { id: 'fru_i', n: 'Cone or frustum of a cone: moment of inertia and mass', eq: 'I = 3/10 m (r1⁵ − r2⁵) ÷ (r1³ − r2³),  m = π/3 ρ (r1² + r1 r2 + r2²) H', draw: 'cone', axis: true,
                vars: [v('I', 'Moment of inertia about its axis', 'inert', TINY, BIG, 0), L('r1', 'Radius at the base', 0.2), v('r2', 'Radius at the top, 0 for a cone', 'm', 0, 1e6, 0.1), L('H', 'Height', 0.3), v('ρ', 'Density', 'dens', 1, 1e5, 7850, 'dens')],
                f: function (x) { var m = PI / 3 * x[4] * (x[1] * x[1] + x[1] * x[2] + x[2] * x[2]) * x[3], a = x[1], b = x[2], q = Math.abs(a - b) < 1e-9 * Math.max(a, b) ? 5 / 3 * a * a : (Math.pow(a, 5) - Math.pow(b, 5)) / (Math.pow(a, 3) - Math.pow(b, 3)); return 0.3 * m * q; },
                ex: [['m', 'Mass', 'mass', function (x) { return PI / 3 * x[4] * (x[1] * x[1] + x[1] * x[2] + x[2] * x[2]) * x[3]; }]] },
            { id: 'pyr_v', n: 'Pyramid on a rectangle: volume and surface', eq: 'V = A B H ÷ 3,  S = A B + ½ (A √(B² + 4 H²) + B √(A² + 4 H²))', draw: 'pyramid', vars: [v('V', 'Volume', 'm3', TINY, BIG, 0), L('A', 'Side of the base', 0.2), L('B', 'Side of the base', 0.3), L('H', 'Height', 0.4)],
                f: function (x) { return x[1] * x[2] * x[3] / 3; }, ex: [['S', 'Surface area', 'm2', function (x) { return x[1] * x[2] + 0.5 * (x[1] * Math.sqrt(x[2] * x[2] + 4 * x[3] * x[3]) + x[2] * Math.sqrt(x[1] * x[1] + 4 * x[3] * x[3])); }]] },
            { id: 'pyr_i', n: 'Pyramid on a rectangle: moment of inertia and mass', eq: 'I = m (A² + B²) ÷ 20,  m = ρ A B H ÷ 3', draw: 'pyramid', axis: true,
                vars: [v('I', 'Moment of inertia about its axis', 'inert', TINY, BIG, 0), L('A', 'Side of the base', 0.2), L('B', 'Side of the base', 0.3), L('H', 'Height', 0.4), v('ρ', 'Density', 'dens', 1, 1e5, 7850, 'dens')],
                f: function (x) { return x[4] * x[1] * x[2] * x[3] / 3 * (x[1] * x[1] + x[2] * x[2]) / 20; }, ex: [['m', 'Mass', 'mass', function (x) { return x[4] * x[1] * x[2] * x[3] / 3; }]] },
            { id: 'hex_v', n: 'Hexagonal prism: volume and surface', eq: 'V = 2√3 r² H,  S = 4√3 r² + 4√3 r H, with r half the width across the flats', draw: 'hex', vars: [v('V', 'Volume', 'm3', TINY, BIG, 0), L('r', 'Half the width across the flats', 0.05), L('H', 'Length', 0.3)],
                f: function (x) { return 2 * R3 * x[1] * x[1] * x[2]; }, ex: [['S', 'Surface area', 'm2', function (x) { return 4 * R3 * x[1] * x[1] + 4 * R3 * x[1] * x[2]; }]] },
            { id: 'hex_i', n: 'Hexagonal prism: moment of inertia and mass', eq: 'I = 10√3/9 ρ r⁴ H,  m = 2√3 ρ r² H', draw: 'hex', axis: true,
                vars: [v('I', 'Moment of inertia about its axis', 'inert', TINY, BIG, 0), L('r', 'Half the width across the flats', 0.05), L('H', 'Length', 0.3), v('ρ', 'Density', 'dens', 1, 1e5, 7850, 'dens')],
                f: function (x) { return 10 * R3 / 9 * x[3] * Math.pow(x[1], 4) * x[2]; }, ex: [['m', 'Mass', 'mass', function (x) { return 2 * R3 * x[3] * x[1] * x[1] * x[2]; }]] },
            { id: 'box_v', n: 'Rectangular block: volume and surface', eq: 'V = A B C,  S = 2 (A B + A C + B C)', draw: 'box', vars: [v('V', 'Volume', 'm3', TINY, BIG, 0), L('A', 'Width', 0.2), L('B', 'Depth', 0.3), L('C', 'Height', 0.1)],
                f: function (x) { return x[1] * x[2] * x[3]; }, ex: [['S', 'Surface area', 'm2', function (x) { return 2 * (x[1] * x[2] + x[1] * x[3] + x[2] * x[3]); }]] },
            { id: 'box_i', n: 'Rectangular block: moment of inertia and mass', eq: 'I = m (A² + B²) ÷ 12,  m = ρ A B C', draw: 'box', axis: true,
                vars: [v('I', 'Moment of inertia about the axis along C', 'inert', TINY, BIG, 0), L('A', 'Width', 0.2), L('B', 'Depth', 0.3), L('C', 'Height', 0.1), v('ρ', 'Density', 'dens', 1, 1e5, 7850, 'dens')],
                f: function (x) { return x[4] * x[1] * x[2] * x[3] * (x[1] * x[1] + x[2] * x[2]) / 12; }, ex: [['m', 'Mass', 'mass', function (x) { return x[4] * x[1] * x[2] * x[3]; }]] }],
        linear: [
            { id: 'a1', n: 'Acceleration from speed and time', eq: 'a = V ÷ t', vars: [AC('a', 'Acceleration', 0), SP('V', 'Speed reached from rest', 25), T('t', 'Time', 10)], f: function (x) { return x[1] / x[2]; } },
            { id: 'a2', n: 'Acceleration from speed and distance', eq: 'a = V² ÷ (2 s)', vars: [AC('a', 'Acceleration', 0), SP('V', 'Speed reached from rest', 25), L('s', 'Distance', 100)], f: function (x) { return x[1] * x[1] / (2 * x[2]); } },
            { id: 'a3', n: 'Acceleration between two speeds, from the times', eq: 'a = (V2 − V1) ÷ (t2 − t1)', vars: [AC('a', 'Acceleration', 0), SP('V1', 'Speed at the start', 10), SP('V2', 'Speed at the end', 25), v('t1', 'Time at the start', 'time', 0, 1e9, 0), T('t2', 'Time at the end', 10)],
                f: function (x) { return (x[2] - x[1]) / (x[4] - x[3]); }, chk: function (x) { return x[4] > x[3] ? '' : 'The time at the end must come after the time at the start.'; } },
            { id: 'a4', n: 'Acceleration between two speeds, from the distance', eq: 'a = (V2² − V1²) ÷ (2 s)', vars: [AC('a', 'Acceleration', 0), SP('V1', 'Speed at the start', 10), SP('V2', 'Speed at the end', 25), L('s', 'Distance', 100)],
                f: function (x) { return (x[2] * x[2] - x[1] * x[1]) / (2 * x[3]); }, chk: moves(1, 2) },
            { id: 'v1', n: 'Speed from acceleration and time', eq: 'V = a t', vars: [SP('V', 'Velocity reached from rest, signed', 0, -1e6), AC('a', 'Acceleration', 2), T('t', 'Time', 10)], f: function (x) { return x[1] * x[2]; } },
            { id: 'v2', n: 'Average speed', eq: 'V = s ÷ t', vars: [SP('V', 'Speed', 0), L('s', 'Distance', 100), T('t', 'Time', 10)], f: function (x) { return x[1] / x[2]; } },
            { id: 'v3', n: 'Speed after a time of acceleration', eq: 'V2 = V1 + a t', vars: [SP('V2', 'Velocity at the end, signed', 0, -1e6), SP('V1', 'Speed at the start', 10), AC('a', 'Acceleration', 2), T('t', 'Time', 5)], f: function (x) { return sum(x[1], x[2] * x[3]); } },
            { id: 'v4', n: 'Speed after a distance of acceleration', eq: 'V2 = √(V1² + 2 a s)', vars: [SP('V2', 'Speed at the end', 0), SP('V1', 'Speed at the start', 10), AC('a', 'Acceleration', 2), L('s', 'Distance', 50)], f: function (x) { var q = sum(x[1] * x[1], 2 * x[2] * x[3]); return q >= 0 ? Math.sqrt(q) : NaN; }, chk: moves(0, 1) },
            { id: 's1', n: 'Distance at a steady speed', eq: 's = V t', vars: [L('s', 'Distance', 0), SP('V', 'Speed', 20), T('t', 'Time', 10)], f: function (x) { return x[1] * x[2]; } },
            { id: 's2', n: 'Distance to reach a speed from rest', eq: 's = V² ÷ (2 a)', vars: [L('s', 'Distance', 0), SP('V', 'Speed', 25), AC('a', 'Acceleration', 3)], f: function (x) { return x[1] * x[1] / (2 * x[2]); }, chk: function (x) { return x[2] > 0 ? '' : 'To reach a speed from rest the acceleration must be above zero.'; } },
            /* s is the displacement, signed: once a slowing body stops and turns back it falls, and the distance it has travelled is
               the stopping distance plus the way back */
            { id: 's3', n: 'Distance in a time of acceleration', eq: 's = V1 t + ½ a t²', vars: [v('s', 'Displacement, signed', 'm', -1e6, 1e6, 0), SP('V1', 'Speed at the start', 10), T('t', 'Time', 5), AC('a', 'Acceleration', 2)], f: function (x) { return sum(x[1] * x[2], 0.5 * x[3] * x[2] * x[2]); }, inv: { 2: function (x) { return times(x[1], x[3], x[0]); } },
                ex: [['d', 'Distance travelled, out and back', 'm', function (x) { var V = x[1], t = x[2], a = x[3], ts = a < 0 ? V / -a : Infinity; return ts < t ? V * V / (-2 * a) + 0.5 * -a * (t - ts) * (t - ts) : Math.abs(V * t + 0.5 * a * t * t); }]] },
            { id: 's4', n: 'Distance between two speeds', eq: 's = (V2² − V1²) ÷ (2 a)', vars: [v('s', 'Displacement, signed', 'm', -1e6, 1e6, 0), SP('V1', 'Velocity at the start, signed', 10, -1e6), SP('V2', 'Velocity at the end, signed', 25, -1e6), AC('a', 'Acceleration, signed', 2)], f: function (x) { return (x[2] * x[2] - x[1] * x[1]) / (2 * x[3]); }, chk: towards },
            { id: 'f1', n: 'Force to accelerate a mass', eq: 'F = m a', vars: [v('F', 'Force', 'force', -1e12, 1e12, 0), v('m', 'Mass', 'mass', POS, 1e9, 1000), AC('a', 'Acceleration', 2)], f: function (x) { return x[1] * x[2]; } },
            { id: 'f2', n: 'Force to reach a speed in a time', eq: 'F = m V ÷ t', vars: [v('F', 'Force', 'force', -1e12, 1e12, 0), v('m', 'Mass', 'mass', POS, 1e9, 1000), SP('V', 'Speed reached from rest', 25), T('t', 'Time', 10)], f: function (x) { return x[1] * x[2] / x[3]; } },
            { id: 'f3', n: 'Force to change speed over a distance', eq: 'F = m (V2² − V1²) ÷ (2 s)', vars: [v('F', 'Force', 'force', -1e12, 1e12, 0), v('m', 'Mass', 'mass', POS, 1e9, 1000), SP('V1', 'Speed at the start', 10), SP('V2', 'Speed at the end', 25), L('s', 'Distance', 100)],
                f: function (x) { return x[1] * (x[3] * x[3] - x[2] * x[2]) / (2 * x[4]); }, chk: moves(2, 3) },
            { id: 'f4', n: 'Force from work and distance', eq: 'F = W ÷ s', vars: [v('F', 'Force', 'force', -1e12, 1e12, 0), v('W', 'Work', 'energy', -1e15, 1e15, 5000), L('s', 'Distance', 10)], f: function (x) { return x[1] / x[2]; } },
            { id: 'p1', n: 'Power from work and time', eq: 'P = W ÷ t', vars: [v('P', 'Power', 'watt', -1e12, 1e12, 0), v('W', 'Work', 'energy', -1e15, 1e15, 5000), T('t', 'Time', 10)], f: function (x) { return x[1] / x[2]; } },
            { id: 'p2', n: 'Power from force, distance and time', eq: 'P = F s ÷ t', vars: [v('P', 'Power', 'watt', -1e12, 1e12, 0), v('F', 'Force', 'force', -1e12, 1e12, 1000), L('s', 'Distance', 10), T('t', 'Time', 10)], f: function (x) { return x[1] * x[2] / x[3]; } },
            { id: 'p3', n: 'Power from force and speed', eq: 'P = F V', vars: [v('P', 'Power', 'watt', -1e12, 1e12, 0), v('F', 'Force', 'force', -1e12, 1e12, 1000), SP('V', 'Speed', 10)], f: function (x) { return x[1] * x[2]; } },
            { id: 'e1', n: 'Kinetic energy', eq: 'Ek = ½ m V²', vars: [v('Ek', 'Kinetic energy', 'energy', 0, 1e15, 0), v('m', 'Mass', 'mass', POS, 1e9, 1000), SP('V', 'Speed', 25)], f: function (x) { return 0.5 * x[1] * x[2] * x[2]; } },
            { id: 'e2', n: 'Potential energy', eq: 'Ep = m g h', vars: [v('Ep', 'Potential energy', 'energy', -1e15, 1e15, 0), v('m', 'Mass', 'mass', POS, 1e9, 1000), v('h', 'Height', 'm', -1e6, 1e6, 10)], f: function (x) { return x[1] * G * x[2]; } }],
        rotation: [
            { id: 'al1', n: 'Angular acceleration from angular speed and time', eq: 'α = ω ÷ t', vars: [v('α', 'Angular acceleration', 'rads2', -1e9, 1e9, 0), W('ω', 'Angular speed reached from rest', 100), T('t', 'Time', 5)], f: function (x) { return x[1] / x[2]; } },
            { id: 'al2', n: 'Angular acceleration from speed in rpm and time', eq: 'α = π n ÷ (30 t)', vars: [v('α', 'Angular acceleration', 'rads2', -1e9, 1e9, 0), N('n', 'Speed reached from rest', 1500), T('t', 'Time', 5)], f: function (x) { return RPM * x[1] / x[2]; } },
            { id: 'al3', n: 'Angular acceleration from angle and time', eq: 'α = 2 (φ − ω1 t) ÷ t²', vars: [v('α', 'Angular acceleration', 'rads2', -1e9, 1e9, 0), v('φ', 'Angle turned', 'radn', -1e12, 1e12, 300), W('ω1', 'Angular speed at the start', 10), T('t', 'Time', 5)],
                f: function (x) { return 2 * sum(x[1], -x[2] * x[3]) / (x[3] * x[3]); }, inv: { 3: function (x) { return times(x[2], x[0], x[1]); } } },
            { id: 'an1', n: 'Centripetal acceleration from angular speed', eq: 'aN = ω² r', vars: [v('aN', 'Centripetal acceleration', 'accel', 0, 1e12, 0), W('ω', 'Angular speed', 100), L('r', 'Radius', 0.2)], f: function (x) { return x[1] * x[1] * x[2]; } },
            { id: 'an2', n: 'Centripetal acceleration from speed in rpm', eq: 'aN = (π n ÷ 30)² r', vars: [v('aN', 'Centripetal acceleration', 'accel', 0, 1e12, 0), N('n', 'Speed', 1500), L('r', 'Radius', 0.2)], f: function (x) { return Math.pow(RPM * x[1], 2) * x[2]; } },
            { id: 'ph1', n: 'Angle turned between two angular speeds, in a time', eq: 'φ = ½ (ω1 + ω2) t', vars: [v('φ', 'Angle turned', 'radn', -1e12, 1e12, 0), W('ω1', 'Angular speed at the start', 10), W('ω2', 'Angular speed at the end', 100), T('t', 'Time', 5)], f: function (x) { return 0.5 * (x[1] + x[2]) * x[3]; } },
            { id: 'ph2', n: 'Angle turned in a time of acceleration', eq: 'φ = ω1 t + ½ α t²', vars: [v('φ', 'Angle turned, signed', 'radn', -1e12, 1e12, 0), W('ω1', 'Angular speed at the start', 10), T('t', 'Time', 5), v('α', 'Angular acceleration', 'rads2', -1e9, 1e9, 18)],
                f: function (x) { return sum(x[1] * x[2], 0.5 * x[3] * x[2] * x[2]); }, inv: { 2: function (x) { return times(x[1], x[3], x[0]); } },
                ex: [['φt', 'Total angle turned, out and back', 'radn', function (x) { var w = x[1], t = x[2], a = x[3], ts = a < 0 ? w / -a : Infinity; return ts < t ? w * w / (-2 * a) + 0.5 * -a * (t - ts) * (t - ts) : Math.abs(w * t + 0.5 * a * t * t); }]] },
            { id: 'ph3', n: 'Angle turned between two angular speeds, from the acceleration', eq: 'φ = (ω2² − ω1²) ÷ (2 α)', vars: [v('φ', 'Angle turned, signed', 'radn', -1e12, 1e12, 0), W('ω1', 'Angular velocity at the start, signed', 10, -1e6), W('ω2', 'Angular velocity at the end, signed', 100, -1e6), v('α', 'Angular acceleration, signed', 'rads2', -1e9, 1e9, 18)],
                f: function (x) { return (x[2] * x[2] - x[1] * x[1]) / (2 * x[3]); }, chk: towards },
            { id: 'w1', n: 'Mean angular speed', eq: 'ω = φ ÷ t', vars: [W('ω', 'Angular speed', 0, -1e6), v('φ', 'Angle turned', 'radn', -1e12, 1e12, 300), T('t', 'Time', 5)], f: function (x) { return x[1] / x[2]; } },
            { id: 'w2', n: 'Angular speed from speed in rpm', eq: 'ω = π n ÷ 30', vars: [W('ω', 'Angular speed', 0), N('n', 'Speed', 1500)], f: function (x) { return RPM * x[1]; } },
            { id: 'w3', n: 'Angular speed from rim speed and radius', eq: 'ω = v ÷ r', vars: [W('ω', 'Angular speed', 0), SP('v', 'Speed at the rim', 20), L('r', 'Radius', 0.2)], f: function (x) { return x[1] / x[2]; } },
            { id: 'fc1', n: 'Centrifugal force from the acceleration', eq: 'Fc = m aN', vars: [v('Fc', 'Centrifugal force', 'force', 0, 1e15, 0), v('m', 'Mass', 'mass', POS, 1e9, 1), v('aN', 'Centripetal acceleration', 'accel', 0, 1e12, 500)], f: function (x) { return x[1] * x[2]; } },
            { id: 'fc2', n: 'Centrifugal force from speed in rpm', eq: 'Fc = m (π n ÷ 30)² r', vars: [v('Fc', 'Centrifugal force', 'force', 0, 1e15, 0), v('m', 'Mass', 'mass', POS, 1e9, 1), N('n', 'Speed', 1500), L('r', 'Radius', 0.2)], f: function (x) { return x[1] * Math.pow(RPM * x[2], 2) * x[3]; } },
            { id: 'pw', n: 'Power from torque and speed', eq: 'P = M π n ÷ 30', vars: [v('P', 'Power', 'watt', -1e12, 1e12, 0), v('M', 'Torque', 'moment', -1e12, 1e12, 100), N('n', 'Speed', 1500)], f: function (x) { return x[1] * RPM * x[2]; } },
            { id: 'm1', n: 'Torque to change speed, from the moment of inertia', eq: 'M = I π (n2 − n1) ÷ (30 t)', vars: [v('M', 'Torque', 'moment', -1e12, 1e12, 0), N('n1', 'Speed at the start', 0), N('n2', 'Speed at the end', 1500), v('I', 'Moment of inertia', 'inert', POS, 1e12, 0.5), T('t', 'Time', 5)],
                f: function (x) { return x[3] * RPM * (x[2] - x[1]) / x[4]; } },
            { id: 'm2', n: 'Torque to change speed, from mass and radius of gyration', eq: 'M = m k² π (n2 − n1) ÷ (30 t)', vars: [v('M', 'Torque', 'moment', -1e12, 1e12, 0), L('k', 'Radius of gyration', 0.15), v('m', 'Mass', 'mass', POS, 1e9, 20), N('n1', 'Speed at the start', 0), N('n2', 'Speed at the end', 1500), T('t', 'Time', 5)],
                f: function (x) { return x[2] * x[1] * x[1] * RPM * (x[4] - x[3]) / x[5]; } },
            { id: 'm3', n: 'Torque to change angular speed', eq: 'M = I (ω2 − ω1) ÷ t', vars: [v('M', 'Torque', 'moment', -1e12, 1e12, 0), v('I', 'Moment of inertia', 'inert', POS, 1e12, 0.5), W('ω1', 'Angular speed at the start', 0), W('ω2', 'Angular speed at the end', 150), T('t', 'Time', 5)],
                f: function (x) { return x[1] * (x[3] - x[2]) / x[4]; } },
            { id: 'k', n: 'Radius of gyration', eq: 'k = √(I ÷ m)', vars: [L('k', 'Radius of gyration', 0), v('I', 'Moment of inertia', 'inert', POS, 1e12, 0.5), v('m', 'Mass', 'mass', POS, 1e9, 20)], f: function (x) { return Math.sqrt(x[1] / x[2]); } },
            { id: 'ek1', n: 'Kinetic energy of rotation, from the moment of inertia', eq: 'Ek = ½ I (π n ÷ 30)²', vars: [v('Ek', 'Kinetic energy', 'energy', 0, 1e15, 0), N('n', 'Speed', 1500), v('I', 'Moment of inertia', 'inert', POS, 1e12, 0.5)], f: function (x) { return 0.5 * x[2] * Math.pow(RPM * x[1], 2); } },
            { id: 'ek2', n: 'Kinetic energy of rotation, from mass and radius of gyration', eq: 'Ek = ½ m k² (π n ÷ 30)²', vars: [v('Ek', 'Kinetic energy', 'energy', 0, 1e15, 0), L('k', 'Radius of gyration', 0.15), N('n', 'Speed', 1500), v('m', 'Mass', 'mass', POS, 1e9, 20)],
                f: function (x) { return 0.5 * x[3] * x[1] * x[1] * Math.pow(RPM * x[2], 2); } },
            { id: 'wk', n: 'Work of a torque over a time', eq: 'W = M π n t ÷ 30', vars: [v('W', 'Work', 'energy', -1e15, 1e15, 0), v('M', 'Torque', 'moment', -1e12, 1e12, 100), N('n', 'Speed', 1500), T('t', 'Time', 60)], f: function (x) { return x[1] * RPM * x[2] * x[3]; } }],
        friction: [
            { id: 'sl', n: 'Sliding friction', eq: 'F = μ Q', draw: 'slide', vars: [v('F', 'Friction force', 'force', 0, 1e15, 0), v('Q', 'Force square to the surfaces', 'force', POS, 1e15, 1000), v('μ', 'Friction coefficient', null, 1e-6, 10, 0.15, 'fric')], f: function (x) { return x[2] * x[1]; } },
            { id: 'vg', n: 'Friction in an asymmetric V-groove', cond: 'Asymmetric', condHint: 'Flanks at different angles, or of different materials', eq: 'F = Q (μ1 cos β2 + μ2 cos β1) ÷ sin(β1 + β2)', draw: 'vgroove',
                vars: [v('F', 'Friction force along the groove', 'force', 0, 1e15, 0), v('Q', 'Load into the groove', 'force', POS, 1e15, 1000), v('μ1', 'Friction coefficient, flank 1', null, 1e-6, 10, 0.15, 'fric'), v('μ2', 'Friction coefficient, flank 2', null, 1e-6, 10, 0.15, 'fric'),
                    v('β1', 'Angle of flank 1 from the line of the load', 'deg', 0.01, 89.99, 30), v('β2', 'Angle of flank 2 from the line of the load', 'deg', 0.01, 89.99, 30)],
                f: function (x) { return x[1] * (x[2] * Math.cos(x[5] * RAD) + x[3] * Math.cos(x[4] * RAD)) / Math.sin((x[4] + x[5]) * RAD); } },
            { id: 'vs', n: 'Friction in a symmetrical V-groove', cond: 'Symmetrical', condHint: 'Both flanks at the same angle and of the same material', eq: 'F = μ Q ÷ sin β', draw: 'vgroove', sym: true,
                vars: [v('F', 'Friction force along the groove', 'force', 0, 1e15, 0), v('Q', 'Load into the groove', 'force', POS, 1e15, 1000), v('μ', 'Friction coefficient', null, 1e-6, 10, 0.15, 'fric'), v('β', 'Angle of each flank from the line of the load', 'deg', 0.01, 89.99, 30)],
                f: function (x) { return x[2] * x[1] / Math.sin(x[3] * RAD); } },
            { id: 'jr', n: 'Friction torque of a journal bearing', eq: 'M = μj Q r', draw: 'journal', vars: [v('M', 'Friction torque', 'torque', 0, 1e15, 0), v('Q', 'Load on the journal', 'force', POS, 1e15, 10000), v('μj', 'Journal friction coefficient', null, 1e-6, 10, 0.075, 'pin'), v('r', 'Radius of the journal', 'len', POS, 1e6, 25)],
                f: function (x) { return x[2] * x[1] * x[3] / 1000; } },
            { id: 'cw', n: 'Friction torque of a thrust collar, run in', dom: 'The inside radius must be smaller than the outside radius.', cond: 'Run in', condHint: 'Worn in: the wear is even over the face', eq: 'M = ½ μ Q (r1 + r2)', draw: 'collar', vars: [v('M', 'Friction torque', 'torque', 0, 1e15, 0), v('Q', 'Axial load', 'force', POS, 1e15, 10000), v('μ', 'Friction coefficient', null, 1e-6, 10, 0.08, 'fric'), v('r2', 'Outside radius', 'len', POS, 1e6, 40), v('r1', 'Inside radius, 0 for a solid end', 'len', 0, 1e6, 20)],
                f: function (x) { if (x[4] >= x[3]) { return NaN; } return 0.5 * x[2] * x[1] * (x[3] + x[4]) / 1000; } },   /* the face exists only with the inner radius inside the outer */
            { id: 'cn', n: 'Friction torque of a thrust collar, new', dom: 'The inside radius must be smaller than the outside radius.', cond: 'New', condHint: 'The pressure is even over the face', eq: 'M = ⅔ μ Q (r2³ − r1³) ÷ (r2² − r1²)', draw: 'collar', vars: [v('M', 'Friction torque', 'torque', 0, 1e15, 0), v('Q', 'Axial load', 'force', POS, 1e15, 10000), v('μ', 'Friction coefficient', null, 1e-6, 10, 0.08, 'fric'), v('r2', 'Outside radius', 'len', POS, 1e6, 40), v('r1', 'Inside radius, 0 for a solid end', 'len', 0, 1e6, 20)],
                f: function (x) { var a = x[3], b = x[4]; if (b >= a) { return NaN; } return 2 / 3 * x[2] * x[1] * (a * a + a * b + b * b) / (a + b) / 1000; } },   /* (r2³ − r1³) ÷ (r2² − r1²), with the common factor taken out so it keeps its digits as r1 nears r2 */
            { id: 'bt', n: 'Belt or rope over a drum (the capstan equation)', eq: 'F1 = F2 e^(μ θ)', draw: 'belt', vars: [v('F1', 'Pull on the tight side', 'force', POS, 1e15, 0), v('F2', 'Pull on the slack side', 'force', POS, 1e15, 100), v('μ', 'Friction coefficient', null, 1e-6, 10, 0.3, 'fric'), v('θ', 'Angle of wrap', 'deg', 0.01, 1e5, 180)],
                f: function (x) { return x[1] * Math.exp(x[2] * x[3] * RAD); } },
            { id: 'rl', n: 'Rolling resistance of a wheel or roller', eq: 'F = Q ξ ÷ r', draw: 'roll', vars: [v('F', 'Rolling resistance', 'force', 0, 1e15, 0), v('Q', 'Load on the wheel', 'force', POS, 1e15, 5000), v('ξ', 'Lever arm of rolling resistance', 'len', 1e-9, 1000, 0.5, 'rollA'), v('r', 'Radius of the wheel', 'len', POS, 1e6, 250)],
                f: function (x) { return x[1] * x[2] / x[3]; } },
            { id: 'tr', n: 'Resistance of a vehicle from its traction coefficient', eq: 'F = fr Q', draw: 'roll', vars: [v('F', 'Force to maintain motion', 'force', 0, 1e15, 0), v('Q', 'Weight on the wheels', 'force', POS, 1e15, 15000), v('fr', 'Traction coefficient', null, 1e-6, 10, 0.02, 'rollB')],
                f: function (x) { return x[2] * x[1]; } }],
        heat: [
            { id: 'lx', n: 'Linear expansion', eq: 'L = L1 (1 + α (T2 − T1))', vars: [v('L', 'Length at T2', 'len', POS, 1e9, 0), v('T1', 'Temperature at the start', 'temp', -273, 3000, 20), v('T2', 'Temperature at the end', 'temp', -273, 3000, 120), v('L1', 'Length at T1', 'len', POS, 1e9, 1000), v('α', 'Coefficient of linear expansion', 'expan', -1e3, 1e4, 12, 'alpha')],
                f: function (x) { return x[3] * (1 + x[4] * 1e-6 * (x[2] - x[1])); }, chk: function (x) { return grows(1 + x[4] * 1e-6 * (x[2] - x[1]), 'the part'); } },
            { id: 'lx2', n: 'Linear expansion of two parts end to end', eq: 'L = L1 (1 + α1 ΔT) + L2 (1 + α2 ΔT),  ΔT = T2 − T1',
                vars: [v('L', 'Length of both at T2', 'len', POS, 1e9, 0), v('T1', 'Temperature at the start', 'temp', -273, 3000, 20), v('T2', 'Temperature at the end', 'temp', -273, 3000, 120), v('L1', 'Length of part 1 at T1', 'len', POS, 1e9, 600), v('α1', 'Coefficient of expansion of part 1', 'expan', -1e3, 1e4, 12, 'alpha'),
                    v('L2', 'Length of part 2 at T1', 'len', POS, 1e9, 400), v('α2', 'Coefficient of expansion of part 2', 'expan', -1e3, 1e4, 24, 'alpha')],
                f: function (x) { var d = x[2] - x[1]; return x[3] * (1 + x[4] * 1e-6 * d) + x[5] * (1 + x[6] * 1e-6 * d); }, chk: function (x) { var d = x[2] - x[1]; return grows(1 + x[4] * 1e-6 * d, 'part 1') || grows(1 + x[6] * 1e-6 * d, 'part 2'); } },
            { id: 'vx', n: 'Volume expansion of a liquid', eq: 'V = V1 (1 + β (T2 − T1))', vars: [v('V', 'Volume at T2', 'vol', POS, 1e9, 0), v('T1', 'Temperature at the start', 'temp', -273, 3000, 20), v('T2', 'Temperature at the end', 'temp', -273, 3000, 60), v('V1', 'Volume at T1', 'vol', POS, 1e9, 0.1), v('β', 'Coefficient of volume expansion', 'expv', -1e3, 1e4, 2.07, 'beta')],
                f: function (x) { return x[3] * (1 + x[4] * 1e-4 * (x[2] - x[1])); }, chk: function (x) { return grows(1 + x[4] * 1e-4 * (x[2] - x[1]), 'the liquid'); } },
            { id: 'qm', n: 'Heat to melt a solid', eq: 'Q = Lf m', vars: [v('Q', 'Heat', 'heat', 0, 1e18, 0), v('Lf', 'Latent heat of melting', 'lh', 0, 1e9, 335000, 'fus'), v('m', 'Mass', 'mass', POS, 1e9, 10)], f: function (x) { return x[1] * x[2]; } },
            { id: 'qh', n: 'Heat to warm a body', eq: 'Q = cp m (T2 − T1)', vars: [v('Q', 'Heat', 'heat', -1e18, 1e18, 0), v('cp', 'Specific heat capacity', 'cp', POS, 1e6, 4180, 'cp'), v('m', 'Mass', 'mass', POS, 1e9, 10), v('T1', 'Temperature at the start', 'temp', -273, 3000, 20), v('T2', 'Temperature at the end', 'temp', -273, 3000, 80)],
                f: function (x) { return x[1] * x[2] * (x[4] - x[3]); } },
            { id: 'qv', n: 'Heat to boil a liquid away', eq: 'Q = Lv m', vars: [v('Q', 'Heat', 'heat', 0, 1e18, 0), v('Lv', 'Latent heat of boiling', 'lh', 0, 1e9, 2260000, 'vap'), v('m', 'Mass', 'mass', POS, 1e9, 10)], f: function (x) { return x[1] * x[2]; } }],
        drive: [
            { id: 'pump', n: 'Pump', eq: 'P = ρ g Q h ÷ η', draw: 'pump', vars: [v('P', 'Power of the motor', 'pow', POS, 1e9, 0), v('ρ', 'Density of the liquid', 'dens', 1, 1e5, 1000, 'fluid'), v('Q', 'Flow', 'm3h', POS, 1e9, 36), v('h', 'Head, the height lifted with the losses', 'm', POS, 1e6, 20), v('η', 'Efficiency of pump and motor', null, 0.01, 1, 0.6)],
                f: function (x) { return x[1] * G * x[2] / 3600 * x[3] / x[4] / 1000; } },
            { id: 'fan', n: 'Fan or blower', eq: 'P = Q Δp ÷ η', draw: 'fan', vars: [v('P', 'Power of the motor', 'pow', POS, 1e9, 0), v('Q', 'Flow', 'm3h', POS, 1e9, 3600), v('Δp', 'Pressure rise', 'bar', POS, 1e4, 0.05), v('η', 'Efficiency of fan and motor', null, 0.01, 1, 0.6)],
                f: function (x) { return x[1] / 3600 * x[2] * 1e5 / x[3] / 1000; },
                /* the classes of ISO 13349 by the pressure rise in standard air, in bar, and the power that an isentropic compression from the
                   atmosphere needs as a share of Q Δp: κ/(κ−1) p1 ((1 + Δp/p1)^((κ−1)/κ) − 1) ÷ Δp, with κ 1.4 and p1 1.01325 bar */
                range: [[0.02, 'Low-pressure fan', 'Neglected'], [0.1, 'Medium-pressure fan', 'Optional'], [0.3, 'High-pressure fan', 'Required'], [Infinity, 'Compressor', 'Required']],
                kp: function (dp) { var q = dp / 1.01325; return q > 1e-6 ? 3.5 * (Math.pow(1 + q, 1 / 3.5) - 1) / q : 1; },
                warn: function (x) { return x[2] > 0.3 * (1 + 1e-9) ? ['Outside the range for a fan', '', 'text-bg-danger'] : x[2] > 0.1 * (1 + 1e-9) ? ['Compressibility not included', ''] : null; } },
            { id: 'hoist', n: 'Hoist, lift or inclined conveyor', eq: 'P = m g v sin α ÷ η', draw: 'hoist', vars: [v('P', 'Power of the motor', 'pow', POS, 1e9, 0), v('m', 'Mass lifted', 'mass', POS, 1e9, 1000), SP('v', 'Speed along the path', 0.5, POS), v('α', 'Slope of the path, 90° for vertical', 'deg', 0.01, 90, 90), v('η', 'Efficiency of the drive', null, 0.01, 1, 0.6)],
                f: function (x) { return x[1] * G * x[2] * Math.sin(x[3] * RAD) / x[4] / 1000; } }]
    };
    /* the value of variable i that makes the formula give x[0]: scan its range for a change of sign, then halve; of several, the one
       nearest the value it had. A formula may give its own exact inverse for a variable (inv), and a check of values that belong
       together (chk: the reason they do not, or ''). After a call, roots holds every value that fits, and msg the reason for none */
    var api = { why: 'ok', roots: [], msg: '' };
    function pick(fm, x, i, roots) {
        var vr = fm.vars[i], y = x.slice(), msg = '';
        /* an exact answer on a limit may miss it by the last digits of the division */
        roots = roots.map(function (r) { return Math.abs(r - vr.lo) <= 1e-12 * Math.abs(vr.lo) ? vr.lo : Math.abs(r - vr.hi) <= 1e-12 * Math.abs(vr.hi) ? vr.hi : r; }).filter(function (r) {
            if (!(r >= vr.lo && r <= vr.hi)) { return false; }
            y[i] = r; var m = fm.chk ? fm.chk(y) : ''; if (m) { msg = m; } return !m;
        }).sort(function (a, b) { return a - b; }).filter(function (r, k, l) {
            if (!k) { return true; } if (r - l[k - 1] <= 1e-9 * Math.max(Math.abs(r), Math.abs(l[k - 1]))) { return false; }
            y[i] = (r + l[k - 1]) / 2; return !(Math.abs(fm.f(y) - x[0]) <= 1e-13 * Math.abs(x[0]));                        /* two values with no difference between them in the result are one answer */
        });
        if (!roots.length) { api.why = 'none'; api.msg = msg; return NaN; }
        api.roots = roots;
        return roots.reduce(function (a, r) { return Math.abs(r - x[i]) < Math.abs(a - x[i]) ? r : a; }, roots[0]);
    }
    function solve(fm, x, i) {
        api.why = 'ok'; api.roots = []; api.msg = '';
        if (i === 0) {
            var f0 = fm.f(x), x0 = x.slice(); x0[0] = f0; api.msg = fm.chk ? fm.chk(x0) : '';
            if (api.msg || !isFinite(f0)) { api.why = 'none'; return NaN; }
            api.roots = [f0]; return f0;
        }
        if (fm.inv && fm.inv[i]) {
            var ex = fm.inv[i](x);
            if (!ex) { api.why = 'indet'; return NaN; }
            return pick(fm, x, i, ex);
        }
        var vr = fm.vars[i], lo = vr.lo, hi = vr.hi, target = x[0], y = x.slice(), pts = [], k, n = 240;
        function g(t) { y[i] = t; var r = fm.f(y); return isFinite(r) ? r - target : NaN; }
        function logs(a, b) { var out = [], la = Math.log(a), lb = Math.log(b); for (var j = 0; j <= n; j++) { out.push(Math.exp(la + (lb - la) * j / n)); } return out; }
        var pmax = Math.min(hi, 1e15), pmin = Math.max(lo, 1e-15);
        if (lo >= 0) { if (lo === 0) { pts.push(0); } pts = pts.concat(logs(Math.max(pmin, 1e-15), pmax)); }
        else {
            var neg = logs(1e-12, Math.min(-lo, 1e15)).reverse().map(function (t) { return -t; });
            pts = neg.concat([0]).concat(hi > 0 ? logs(1e-12, Math.min(hi, 1e15)) : []);
        }
        if (vr.k === 'temp' || vr.k === 'deg') { pts = []; for (k = 0; k <= 2000; k++) { pts.push(lo + (hi - lo) * k / 2000); } }
        /* the search begins and ends on the limits themselves, not on their logarithms turned back */
        if (Math.abs(lo) <= 1e15 && (lo >= 0 ? lo >= 1e-15 : true)) { pts[0] = lo; }
        if (Math.abs(hi) <= 1e15) { pts[pts.length - 1] = hi; }
        var roots = [], gs = pts.map(g), g0 = gs[0], fmax = 0;
        gs.forEach(function (q) { if (isFinite(q)) { fmax = Math.max(fmax, Math.abs(q + target)); } });
        /* a root must give the formula back: a change of sign across a pole (a division by zero) is not one, nor a closest approach
           that does not reach the value. Judged against the value and what the formula gives one percent away, not against far trial
           values */
        var tol = 1e-7 * Math.max(Math.abs(target), 1e-9 * fmax, 1e-300), lin = vr.k === 'temp' || vr.k === 'deg';
        function real(t) {
            var q = g(t); if (!isFinite(q)) { return false; }
            var d = lin ? (hi - lo) * 1e-4 : Math.max(Math.abs(t) * 0.01, 1e-14), a = Math.abs(g(t - d)), b = Math.abs(g(t + d));
            return Math.abs(q) <= 1e-7 * Math.max(Math.abs(target), Math.min(isFinite(a) ? a : Infinity, isFinite(b) ? b : Infinity, 1e300), 1e-300);
        }
        /* the formula may not depend on this variable at all with the other values (a temperature rise of nothing, a force of
           nothing): then every value fits, or none does */
        var fin = gs.filter(function (q) { return isFinite(q); });
        if (fin.length > 1) {
            var gl = Math.min.apply(null, fin), gh = Math.max.apply(null, fin);
            if (gh - gl <= 1e-12 * Math.max(Math.abs(target), fmax, 1e-300)) { api.why = Math.abs(gl) <= tol ? 'indet' : 'none'; return NaN; }
        }
        /* where the formula has no value past some point (a square root of a negative number), the edge of its range is found by
           halving between the last sample with a value and the first without; the edge itself, and any root between it and that
           sample, are kept */
        for (k = 1; k < pts.length; k++) {
            var fa = isFinite(gs[k - 1]), fb = isFinite(gs[k]);
            if (fa === fb) { continue; }
            var ok = fa ? pts[k - 1] : pts[k], no = fa ? pts[k] : pts[k - 1];
            for (var hb = 0; hb < 200; hb++) { var mm = (ok + no) / 2; if (mm === ok || mm === no) { break; } if (isFinite(g(mm))) { ok = mm; } else { no = mm; } }
            var ge = g(ok), gv = fa ? gs[k - 1] : gs[k], from = fa ? pts[k - 1] : pts[k];
            if (real(ok)) { roots.push(ok); continue; }
            /* right at the edge the formula may lose its digits (a difference of two nearly equal numbers): step back from it a little
               until the value can be trusted */
            var edge = null;
            [0, 1e-12, 1e-9, 1e-6, 1e-4].forEach(function (f) { if (edge !== null) { return; } var q = ok + (from - ok) * f, gq = g(q); if (isFinite(gq) && gv * gq < 0) { edge = q; } });
            if (edge !== null) {
                var a3 = from, b3 = edge, ga3 = gv;
                for (var it3 = 0; it3 < 200; it3++) { var m3 = (a3 + b3) / 2, gm3 = g(m3); if (!isFinite(gm3) || gm3 === 0) { a3 = b3 = isFinite(gm3) ? m3 : a3; break; } if (ga3 * gm3 < 0) { b3 = m3; } else { a3 = m3; ga3 = gm3; } if (Math.abs(b3 - a3) <= 1e-15 * Math.max(Math.abs(a3), Math.abs(b3), 1e-300)) { break; } }
                if (real((a3 + b3) / 2)) { roots.push((a3 + b3) / 2); }
            }
        }
        if (g0 === 0) { roots.push(pts[0]); }
        /* a limit that gives the value back to the last digits is an answer, although there is no change of sign beyond it */
        [0, pts.length - 1].forEach(function (e) {
            var q = gs[e], c, d; if (!isFinite(q) || q === 0) { return; }
            c = gs[e ? e - 1 : 1]; d = isFinite(c) ? Math.abs(c - q) : 0;
            if (Math.abs(q) <= 1e-11 * Math.max(Math.abs(target), 1e-300) || (Math.abs(q) <= 1e-11 * d && real(pts[e]))) { roots.push(pts[e]); }
        });
        for (k = 1; k < pts.length; k++) {
            var g1 = g(pts[k]);
            if (g1 === 0) { if (g0 !== 0) { roots.push(pts[k]); } }                       /* a run of values too small to change the result counts once */
            else if (isFinite(g0) && isFinite(g1) && g0 * g1 < 0) {
                var a = pts[k - 1], b = pts[k], ga = g0;
                for (var it = 0; it < 200; it++) { var m = (a + b) / 2, gm = g(m); if (!isFinite(gm)) { break; } if (gm === 0) { a = b = m; break; } if (ga * gm < 0) { b = m; } else { a = m; ga = gm; } if (Math.abs(b - a) <= 1e-15 * Math.max(Math.abs(a), Math.abs(b), 1e-300)) { break; } }
                if (real((a + b) / 2)) { roots.push((a + b) / 2); }
            }
            g0 = g1;
        }
        /* two roots between three samples, where the formula turns back just past the value, or one where it only touches it: the turning
           point is found by golden-section search, and each side of it is halved on its own */
        for (k = 1; k < pts.length - 1; k++) {
            var sa = gs[k - 1], sb = gs[k], sc = gs[k + 1];
            if (!(isFinite(sa) && isFinite(sb) && isFinite(sc)) || sb === 0 || sa * sb < 0 || sb * sc < 0) { continue; }
            var up = sb > 0 ? 1 : -1; if (!(up * sb <= up * sa && up * sb <= up * sc)) { continue; }
            var lo2 = pts[k - 1], hi2 = pts[k + 1], R = 0.6180339887498949, c1 = hi2 - R * (hi2 - lo2), c2 = lo2 + R * (hi2 - lo2), f1 = up * g(c1), f2 = up * g(c2);
            for (var gi = 0; gi < 200 && hi2 - lo2 > 1e-15 * Math.max(Math.abs(lo2), Math.abs(hi2), 1e-300); gi++) {
                if (f1 < f2) { hi2 = c2; c2 = c1; f2 = f1; c1 = hi2 - R * (hi2 - lo2); f1 = up * g(c1); }
                else { lo2 = c1; c1 = c2; f1 = f2; c2 = lo2 + R * (hi2 - lo2); f2 = up * g(c2); }
            }
            var tm = (lo2 + hi2) / 2, vt = up * g(tm), two = 0;
            if (f1 < vt) { tm = c1; vt = f1; } if (f2 < vt) { tm = c2; vt = f2; }
            if (vt < 0) {
                [pts[k - 1], pts[k + 1]].forEach(function (from) {
                    var pa = from, pb = tm, it2, md, vm;
                    for (it2 = 0; it2 < 200; it2++) { md = (pa + pb) / 2; if (md === pa || md === pb) { break; } vm = up * g(md); if (vm > 0) { pa = md; } else { pb = md; } }
                    md = (pa + pb) / 2; if (real(md)) { roots.push(md); two++; }
                });
            }
            if (!two && real(tm) && !roots.some(function (r) { return Math.abs(r - tm) <= 1e-9 * Math.max(Math.abs(tm), 1e-300); })) { roots.push(tm); }
        }
        return pick(fm, x, i, roots);
    }
    api.GROUPS = GROUPS; api.solve = solve; api.G = G;
    window.FORMULAS = api;
})();
