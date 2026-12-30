/* cyl-data.js – steels for the parts of a hydraulic cylinder, by the size that sets their strength. Each: name, elastic modulus (GPa), then
   [size up to (mm), least yield strength, least tensile strength (MPa)]. The size is the diameter of a bar, the wall of a hollow bar, the outside
   diameter of a tube or the thickness of a plate. The last size is where the list ends. */
(function () {
    'use strict';
    /* rods and pins: EN 10083-2, EN 10083-3, EN 10088-3, EN 10267 and EN 10294-1. Chrome plated bar by its grade: typical */
    var RODS = [
        ['Steel C45E, quenched and tempered', 210, [[16, 490, 700], [40, 430, 650], [100, 370, 630]]],
        ['Steel C45E, normalised', 210, [[16, 340, 620], [100, 305, 580], [250, 275, 560]]],
        ['Steel 42CrMo4, quenched and tempered', 210, [[16, 900, 1100], [40, 750, 1000], [100, 650, 900], [160, 550, 800], [250, 500, 750]]],
        ['Chrome plated bar 1045, 75 ksi', 207, [[250, 517, 655]]],
        ['Chrome plated bar 1045, 100 ksi', 207, [[250, 690, 827]]],
        ['Stainless steel 1.4301', 200, [[160, 190, 500]]],
        ['Duplex stainless steel 1.4462', 200, [[160, 450, 650]]],
        ['Chrome plated bar 20MnV6', 210, [[70, 450, 600], [250, 380, 530]]],
        ['Steel 38MnVS6, precipitation hardened', 210, [[120, 520, 800]]],
        ['Hollow bar E470, 20MnV6', 210, [[16, 470, 650], [25, 460, 620], [40, 430, 600], [50, 430, 550]], 'wall'],
        ['Chrome plated bar 20MnV6, 520 MPa grade', 210, [[90, 520, 600], [125, 440, 550], [250, 400, 550]]]];
    /* barrels: EN 10305-1, EN 10294-1, EN 10088-3 and ASTM A513 type 5. bw: weld factor of EN 1993-1-8, w: yield and tensile strength beside a weld when lower */
    var BARRELS = [
        ['Honed tube E355+SR', 210, [[160, 450, 580], [500, 420, 580]], 0.9, [355, 490]],
        ['Precision tube E355+N', 210, [[500, 355, 490]], 0.9],
        ['Precision tube E235+N', 210, [[500, 235, 340]], 0.8],
        ['Precision tube E235+SR', 210, [[500, 350, 420]], 0.8, [235, 340]],
        ['Drawn tube 1026, ASTM A513 type 5', 207, [[500, 483, 552]], 0.9, [355, 490]],
        ['Stainless steel 1.4301', 200, [[500, 190, 500]], 1],
        ['Duplex stainless steel 1.4462', 200, [[500, 450, 650]], 1]];
    /* end caps, glands, pistons, flanges and eyes: EN 10025-2, EN 10083-2, EN 10083-3, EN 1563 and EN 10088-3 */
    var PLATES = [
        ['Structural steel S355J2', 210, [[16, 355, 470], [40, 345, 470], [63, 335, 470], [80, 325, 470], [100, 315, 470], [150, 295, 450], [200, 285, 450], [250, 275, 450]], 0.9],
        ['Structural steel S235JR', 210, [[16, 235, 360], [40, 225, 360], [100, 215, 360], [150, 195, 350], [200, 185, 340], [250, 175, 340]], 0.8],
        ['Steel C45E, normalised', 210, [[16, 340, 620], [100, 305, 580], [250, 275, 560]], 1],
        ['Steel C45E, quenched and tempered', 210, [[16, 490, 700], [40, 430, 650], [100, 370, 630]], 1],
        ['Steel 42CrMo4, quenched and tempered', 210, [[16, 900, 1100], [40, 750, 1000], [100, 650, 900], [160, 550, 800], [250, 500, 750]], 1],
        ['Ductile cast iron EN-GJS-500-7', 169, [[30, 320, 500], [60, 300, 450], [200, 290, 420]], 0],
        ['Stainless steel 1.4301', 200, [[160, 190, 500], [250, 190, 500]], 1]];
    /* the row of a list for a size in m: { Re, Rm (Pa), E (Pa) }, or null past the end of the list */
    function at(list, i, size) { var q = list[i], b = q[2], k; for (k = 0; k < b.length; k++) { if (size * 1000 <= b[k][0] + 1e-6) { return { Re: b[k][1] * 1e6, Rm: b[k][2] * 1e6, E: q[1] * 1e9, name: q[0] }; } } return null; }
    function end(list, i) { var b = list[i][2]; return b[b.length - 1][0] / 1000; }
    function options(list, own) { return list.map(function (m, i) { return '<option value="' + i + '">' + m[0] + '</option>'; }).join('') + (own ? '<option value="-1">' + own + '</option>' : ''); }
    window.CYLDATA = { RODS: RODS, BARRELS: BARRELS, PLATES: PLATES, at: at, end: end, options: options };
})();
