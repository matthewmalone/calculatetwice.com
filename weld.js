/* weld.js – the Butt, Fillet, Plug and Slot, and Spot Weld pages: the data, calculation and drawings. */
/* ── Data ── the welded joints: the kinds and types of joint with their sizes and loads (each with its label,
   hint, symbol, unit and defaults), the stresses worked out, and the tensile and yield strength of about 700 steels by
   standard. Sizes and loads are in SI: mm, N, N·m, degrees, mm², cm⁴; strengths in MPa. A load with a parent only
   counts when its parent load is on. */
(function (root) {
    'use strict';
    var DATA = {
    types: {
    butt: [
        {"id":1,"name":"Flat plates joined end to end","sizes":["buttS","buttL"],"loads":["buttFn","buttFt","buttM1","buttM2","buttT"],"eff":true},
        {"id":2,"name":"Flat plates joined by an oblique weld","sizes":["buttS","buttL","buttAngle"],"loads":["obliqueF"],"eff":true},
        {"id":3,"name":"Beam welded to a base plate (T-joint)","sizes":["teeS","teeL"],"loads":["teeFz","teeFy","teeE","buttM"],"eff":true},
        {"id":4,"name":"Thin-walled tubes joined end to end","sizes":["tubeS","tubeD"],"loads":["tubeFz","buttM","buttT"],"eff":false},
        {"id":5,"name":"Thin-walled tube welded to a base plate","sizes":["tubeS","tubeD"],"loads":["tubeFz","teeFy","teeE","buttT"],"eff":false}
    ],
    lap: [
        {"id":1,"name":"One weld, across the load","sizes":["lapA","lapL"],"loads":["lapFx","lapFy","lapE","lapF","lapDelta","lapX","lapY","lapM"],"eff":true,"inner":false,"dbl":true},
        {"id":2,"name":"One weld, along the load","sizes":["lapA","lapL"],"loads":["lapFx","lapFy","lapE","lapF","lapDelta","lapX","lapY","lapM"],"eff":true,"inner":false,"dbl":true},
        {"id":3,"name":"Two welds: left and top","sizes":["lapA","lapH","lapB"],"loads":["lapFx","lapFy","lapE","lapF","lapDelta","lapX","lapY","lapM"],"eff":true,"inner":false,"dbl":true},
        {"id":4,"name":"Two welds: top and right","sizes":["lapA","lapH","lapB"],"loads":["lapFx","lapFy","lapE","lapF","lapDelta","lapX","lapY","lapM"],"eff":true,"inner":false,"dbl":true},
        {"id":5,"name":"Two welds: left and bottom","sizes":["lapA","lapH","lapB"],"loads":["lapFx","lapFy","lapE","lapF","lapDelta","lapX","lapY","lapM"],"eff":true,"inner":false,"dbl":true},
        {"id":6,"name":"Two welds: right and bottom","sizes":["lapA","lapH","lapB"],"loads":["lapFx","lapFy","lapE","lapF","lapDelta","lapX","lapY","lapM"],"eff":true,"inner":false,"dbl":true},
        {"id":7,"name":"Two welds: left and right","sizes":["lapA","lapH","lapB"],"loads":["lapFx","lapFy","lapE","lapF","lapDelta","lapX","lapY","lapM"],"eff":true,"inner":false,"dbl":true},
        {"id":8,"name":"Two welds: top and bottom","sizes":["lapA","lapH","lapB"],"loads":["lapFx","lapFy","lapE","lapF","lapDelta","lapX","lapY","lapM"],"eff":true,"inner":false,"dbl":true},
        {"id":9,"name":"Three welds: open on the right","sizes":["lapA","lapH","lapB"],"loads":["lapFx","lapFy","lapE","lapF","lapDelta","lapX","lapY","lapM"],"eff":true,"inner":false,"dbl":true},
        {"id":10,"name":"Three welds: open on the left","sizes":["lapA","lapH","lapB"],"loads":["lapFx","lapFy","lapE","lapF","lapDelta","lapX","lapY","lapM"],"eff":true,"inner":false,"dbl":true},
        {"id":11,"name":"Three welds: open at the top","sizes":["lapA","lapHWide","lapBWide"],"loads":["lapFx","lapFy","lapE","lapF","lapDelta","lapX","lapY","lapM"],"eff":true,"inner":false,"dbl":true},
        {"id":12,"name":"Three welds: open at the bottom","sizes":["lapA","lapHWide","lapBWide"],"loads":["lapFx","lapFy","lapE","lapF","lapDelta","lapX","lapY","lapM"],"eff":true,"inner":false,"dbl":true},
        {"id":13,"name":"Rectangle, welded all round","sizes":["lapA","lapH","lapB"],"loads":["lapFx","lapFy","lapE","lapF","lapDelta","lapX","lapY","lapM"],"eff":false,"inner":true,"dbl":true},
        {"id":14,"name":"Circle","sizes":["lapA","lapD"],"loads":["lapFx","lapFy","lapE","lapF","lapDelta","lapX","lapY","lapM"],"eff":false,"inner":true,"dbl":true},
        {"id":15,"name":"Slot, upright","sizes":["lapA","lapH","lapB"],"loads":["lapFx","lapFy","lapE","lapF","lapDelta","lapX","lapY","lapM"],"eff":false,"inner":true,"dbl":true},
        {"id":16,"name":"Slot, lying","sizes":["lapA","lapHWide","lapBWide"],"loads":["lapFx","lapFy","lapE","lapF","lapDelta","lapX","lapY","lapM"],"eff":false,"inner":true,"dbl":true},
        {"id":17,"name":"Any shape, symmetric about both axes","sizes":["lapArea","lapJ","lapRmax","lapPhiMax"],"loads":["lapFx","lapFy","lapE","lapF","lapDelta","lapX","lapY","lapM"],"eff":false,"inner":false,"dbl":true},
        {"id":18,"name":"Any shape, check by quadrant","sizes":["lapArea","lapJ","lapRi","lapPhi"],"loads":["lapFx","lapFy","lapE","lapF","lapDelta","lapX","lapY","lapM"],"eff":false,"inner":false,"dbl":true},
        {"id":19,"name":"T-section: flange top and web","sizes":["lapA","lapH","lapB","lapFlangeT","lapWebS"],"loads":["lapFy","lapE","lapF","lapDelta","lapX","lapY","lapM"],"eff":true,"inner":false,"dbl":true},
        {"id":20,"name":"T-section upside down: flange and web","sizes":["lapA","lapH","lapB","lapFlangeT","lapWebS"],"loads":["lapFy","lapE","lapF","lapDelta","lapX","lapY","lapM"],"eff":true,"inner":false,"dbl":true},
        {"id":21,"name":"T-section on its side, flange left","sizes":["lapA","lapHWide","lapBWide","lapFlangeT","lapWebS"],"loads":["lapFx","lapFy","lapE","lapF","lapDelta","lapX","lapY","lapM"],"eff":true,"inner":false,"dbl":true},
        {"id":22,"name":"T-section on its side, flange right","sizes":["lapA","lapHWide","lapBWide","lapFlangeT","lapWebS"],"loads":["lapFx","lapFy","lapE","lapF","lapDelta","lapX","lapY","lapM"],"eff":true,"inner":false,"dbl":true},
        {"id":23,"name":"T-section, welded all round","sizes":["lapA","lapH","lapB","lapFlangeT","lapWebS"],"loads":["lapFy","lapE","lapF","lapDelta","lapX","lapY","lapM"],"eff":false,"inner":false,"dbl":true},
        {"id":24,"name":"T-section upside down, welded all round","sizes":["lapA","lapH","lapB","lapFlangeT","lapWebS"],"loads":["lapFy","lapE","lapF","lapDelta","lapX","lapY","lapM"],"eff":false,"inner":false,"dbl":true},
        {"id":25,"name":"T-section on its side (left), welded all round","sizes":["lapA","lapHWide","lapBWide","lapFlangeT","lapWebS"],"loads":["lapFx","lapFy","lapE","lapF","lapDelta","lapX","lapY","lapM"],"eff":false,"inner":false,"dbl":true},
        {"id":26,"name":"T-section on its side (right), welded all round","sizes":["lapA","lapHWide","lapBWide","lapFlangeT","lapWebS"],"loads":["lapFx","lapFy","lapE","lapF","lapDelta","lapX","lapY","lapM"],"eff":false,"inner":false,"dbl":true},
        {"id":27,"name":"I-section: outer flange faces and web","sizes":["lapA","lapH","lapB","lapFlangeT","lapWebS"],"loads":["lapFx","lapFy","lapE","lapF","lapDelta","lapX","lapY","lapM"],"eff":true,"inner":false,"dbl":true},
        {"id":28,"name":"H-section: outer flange faces and web","sizes":["lapA","lapHWide","lapBWide","lapFlangeT","lapWebS"],"loads":["lapFx","lapFy","lapE","lapF","lapDelta","lapX","lapY","lapM"],"eff":true,"inner":false,"dbl":true},
        {"id":29,"name":"I-section, welded all round","sizes":["lapA","lapH","lapB","lapFlangeT","lapWebS"],"loads":["lapFx","lapFy","lapE","lapF","lapDelta","lapX","lapY","lapM"],"eff":false,"inner":false,"dbl":true},
        {"id":30,"name":"H-section, welded all round","sizes":["lapA","lapHWide","lapBWide","lapFlangeT","lapWebS"],"loads":["lapFx","lapFy","lapE","lapF","lapDelta","lapX","lapY","lapM"],"eff":false,"inner":false,"dbl":true},
        {"id":31,"name":"Cross section: arm edges","sizes":["lapA","lapH","lapB","lapArmT","lapArmS"],"loads":["lapFx","lapFy","lapE","lapF","lapDelta","lapX","lapY","lapM"],"eff":true,"inner":false,"dbl":true},
        {"id":32,"name":"Cruciform section, welded all round","sizes":["lapA","lapH","lapB","lapArmT","lapArmS"],"loads":["lapFx","lapFy","lapE","lapF","lapDelta","lapX","lapY","lapM"],"eff":false,"inner":false,"dbl":true},
        {"id":33,"name":"Plate end with angled welds, axial force","sizes":["lapA","endL1","angledL2","sideL3","angledPhi"],"loads":["lapAxial"],"eff":true,"inner":false,"dbl":true},
        {"id":34,"name":"Angle bar on a gusset: heel and toe welds","sizes":["lapA","heelL1","toeL2","legB","legE"],"loads":["lapAxial"],"eff":true,"inner":false,"dbl":true},
        {"id":35,"name":"Angle bar on a gusset: a heel weld and two short toe welds","sizes":["lapA","heelL1","toesL2","legB","legE"],"loads":["lapAxial"],"eff":true,"inner":false,"dbl":true},
        {"id":36,"name":"Any weld group, axial force only","sizes":["lapArea"],"loads":["lapAxial"],"eff":false,"inner":false,"dbl":true}
    ],
    beam: [
        {"id":1,"name":"One weld","sizes":["beamA","beamL"],"loads":["beamFz","beamFy","beamE","beamF","beamDelta","beamZ","beamY","beamM"],"eff":true,"pos":false},
        {"id":2,"name":"Two welds: left and right","sizes":["beamA","beamH","beamB"],"loads":["beamFz","beamFy","beamE","beamF","beamDelta","beamZ","beamY","beamM","beamT"],"eff":true,"pos":false},
        {"id":3,"name":"Two welds: top and bottom","sizes":["beamA","beamH","beamB"],"loads":["beamFz","beamFy","beamE","beamF","beamDelta","beamZ","beamY","beamM","beamT"],"eff":true,"pos":false},
        {"id":4,"name":"Three welds: open at the bottom","sizes":["beamA","beamHWide","beamBWide"],"loads":["beamFz","beamFy","beamE","beamF","beamDelta","beamZ","beamY","beamM","beamT"],"eff":true,"pos":true,"twoPoints":true},
        {"id":5,"name":"Three welds: open at the top","sizes":["beamA","beamHWide","beamBWide"],"loads":["beamFz","beamFy","beamE","beamF","beamDelta","beamZ","beamY","beamM","beamT"],"eff":true,"pos":true,"twoPoints":true},
        {"id":6,"name":"Rectangle, welded all round","sizes":["beamA","beamH","beamB"],"loads":["beamFz","beamFy","beamE","beamF","beamDelta","beamZ","beamY","beamM","beamT"],"eff":false,"pos":false},
        {"id":7,"name":"Tube or round bar, welded all round","sizes":["beamA","beamD"],"loads":["beamFz","beamFy","beamE","beamF","beamDelta","beamZ","beamY","beamM","beamT"],"eff":false,"pos":false},
        {"id":8,"name":"Slot, upright","sizes":["beamA","beamH","beamB"],"loads":["beamFz","beamFy","beamE","beamF","beamDelta","beamZ","beamY","beamM","beamT"],"eff":false,"pos":false},
        {"id":9,"name":"Slot, lying","sizes":["beamA","beamHWide","beamBWide"],"loads":["beamFz","beamFy","beamE","beamF","beamDelta","beamZ","beamY","beamM","beamT"],"eff":false,"pos":false},
        {"id":10,"name":"T-section: flange top and web","sizes":["beamA","beamH","beamB","beamFlangeT","beamWebS"],"loads":["beamFz","beamFy","beamE","beamF","beamDelta","beamZ","beamY","beamM","beamT"],"eff":true,"pos":true,"twoPoints":true},
        {"id":11,"name":"T-section upside down: flange and web","sizes":["beamA","beamH","beamB","beamFlangeT","beamWebS"],"loads":["beamFz","beamFy","beamE","beamF","beamDelta","beamZ","beamY","beamM","beamT"],"eff":true,"pos":true,"twoPoints":true},
        {"id":12,"name":"T-section, welded all round","sizes":["beamA","beamH","beamB","beamFlangeT","beamWebS"],"loads":["beamFz","beamFy","beamE","beamF","beamDelta","beamZ","beamY","beamM","beamT"],"eff":false,"pos":true,"twoPoints":true},
        {"id":13,"name":"T-section upside down, welded all round","sizes":["beamA","beamH","beamB","beamFlangeT","beamWebS"],"loads":["beamFz","beamFy","beamE","beamF","beamDelta","beamZ","beamY","beamM","beamT"],"eff":false,"pos":true,"twoPoints":true},
        {"id":14,"name":"I-section: outer flange faces and web","sizes":["beamA","beamH","beamB","beamFlangeT","beamWebS"],"loads":["beamFz","beamFy","beamE","beamF","beamDelta","beamZ","beamY","beamM","beamT"],"eff":true,"pos":false},
        {"id":15,"name":"I-section, welded all round","sizes":["beamA","beamH","beamB","beamFlangeT","beamWebS"],"loads":["beamFz","beamFy","beamE","beamF","beamDelta","beamZ","beamY","beamM","beamT"],"eff":false,"pos":false},
        {"id":16,"name":"H-section: outer flange faces and web","sizes":["beamA","beamHWide","beamBWide","beamFlangeT","beamWebS"],"loads":["beamFz","beamFy","beamE","beamF","beamDelta","beamZ","beamY","beamM","beamT"],"eff":true,"pos":false},
        {"id":17,"name":"H-section, welded all round","sizes":["beamA","beamHWide","beamBWide","beamFlangeT","beamWebS"],"loads":["beamFz","beamFy","beamE","beamF","beamDelta","beamZ","beamY","beamM","beamT"],"eff":false,"pos":false},
        {"id":18,"name":"Cross section: arm edges","sizes":["beamA","beamH","beamB","beamArmT","beamArmS"],"loads":["beamFz","beamFy","beamE","beamF","beamDelta","beamZ","beamY","beamM","beamT"],"eff":true,"pos":false},
        {"id":19,"name":"Cruciform section, welded all round","sizes":["beamA","beamH","beamB","beamArmT","beamArmS"],"loads":["beamFz","beamFy","beamE","beamF","beamDelta","beamZ","beamY","beamM","beamT"],"eff":false,"pos":false},
        {"id":20,"name":"Two welds: left and top","sizes":["beamA","beamH","beamB"],"loads":["beamFz","beamM"],"eff":true,"pos":true,"twoPoints":true},
        {"id":21,"name":"Two welds: left and bottom","sizes":["beamA","beamH","beamB"],"loads":["beamFz","beamM"],"eff":true,"pos":true,"twoPoints":true},
        {"id":22,"name":"Three welds: open on the right","sizes":["beamA","beamH","beamB"],"loads":["beamFz","beamM"],"eff":true,"pos":false},
        {"id":23,"name":"T-section on its side: flange and web","sizes":["beamA","beamHWide","beamBWide","beamFlangeT","beamWebS"],"loads":["beamFz","beamM"],"eff":true,"pos":false},
        {"id":24,"name":"T-section on its side, welded all round","sizes":["beamA","beamHWide","beamBWide","beamFlangeT","beamWebS"],"loads":["beamFz","beamM"],"eff":false,"pos":false},
        {"id":25,"name":"Any shape, symmetric about the vertical axis","sizes":["beamArea","beamIx","beamH1","beamH2"],"loads":["beamFz","beamFy","beamE","beamF","beamDelta","beamZ","beamY","beamM"],"eff":false,"pos":true,"twoPoints":true},
        {"id":26,"name":"Any shape, symmetric about both axes","sizes":["beamArea","beamIx","beamHGroup"],"loads":["beamFz","beamFy","beamE","beamF","beamDelta","beamZ","beamY","beamM"],"eff":false,"pos":false}
    ],
    plug: [
        {"id":1,"name":"Lap joint with plug welds","sizes":["plugCount","plugS","plugD"],"loads":["plugF"]},
        {"id":2,"name":"Lap joint with slot welds","sizes":["plugCount","plugS","slotWidth","slotLength"],"loads":["plugF"]}
    ],
    spot: [
        {"id":1,"name":"Single-shear lap joint, spot welds in shear","sizes":["spotCount","spotS","spotD"],"loads":["spotFs"]},
        {"id":2,"name":"Double-shear lap joint, spot welds in shear","sizes":["spotCount","spotS","spotD"],"loads":["spotFs"]},
        {"id":3,"name":"Spot welds in tension","sizes":["spotCount","spotS","spotD"],"loads":["spotFn"]}
    ]
    },
    sizes: {
        "buttL": {"label":"Weld length, L","hint":"Across the plates","sym":"L","unit":"len","defSI":200,"defImp":10,"min":0.0001,"max":1000000},
        "buttS": {"label":"Plate thickness, s","hint":"The thinner plate. A full penetration weld carries this thickness","sym":"s","unit":"len","defSI":5,"defImp":0.25,"min":0.0001,"max":1000000},
        "buttAngle": {"label":"Weld angle, δ","hint":"From square to the load, 0 to 45°","sym":"delta","unit":"angle","defSI":30,"defImp":30,"min":0,"max":45},
        "teeS": {"label":"Plate thickness, s","hint":"The plate welded end on to the base","sym":"s","unit":"len","defSI":5,"defImp":0.25,"min":0.0001,"max":1000000},
        "teeL": {"label":"Weld length, L","hint":"Along the base","sym":"L","unit":"len","defSI":100,"defImp":5,"min":0.0001,"max":1000000},
        "tubeS": {"label":"Tube wall, s","hint":"Wall thickness","sym":"s","unit":"len","defSI":5,"defImp":0.25,"min":0.0001,"max":1000000},
        "tubeD": {"label":"Tube diameter, D","hint":"Outside","sym":"D","unit":"len","defSI":100,"defImp":5,"min":0.0001,"max":1000000},
        "lapA": {"label":"Weld throat, a","hint":"About 0.7 × the leg. Usually at least 3 mm and no more than 0.7 × the thinner plate","sym":"a","unit":"len","defSI":5,"defImp":0.25,"min":0.0001,"max":1000000},
        "lapL": {"label":"Weld length, L","hint":"","sym":"L","unit":"len","defSI":100,"defImp":5,"min":0.0001,"max":1000000},
        "lapH": {"label":"Height, H","hint":"Of the welded shape","sym":"H","unit":"len","defSI":100,"defImp":5,"min":0.0001,"max":1000000},
        "lapB": {"label":"Width, B","hint":"Of the welded shape","sym":"B","unit":"len","defSI":50,"defImp":2.5,"min":0.0001,"max":1000000},
        "lapHWide": {"label":"Height, H","hint":"Of the welded shape","sym":"H","unit":"len","defSI":50,"defImp":2.5,"min":0.0001,"max":1000000},
        "lapBWide": {"label":"Width, B","hint":"Of the welded shape","sym":"B","unit":"len","defSI":100,"defImp":5,"min":0.0001,"max":1000000},
        "lapD": {"label":"Diameter, D","hint":"Of the circular weld","sym":"D","unit":"len","defSI":100,"defImp":5,"min":0.0001,"max":1000000},
        "lapArea": {"label":"Throat area, A","hint":"Of all the welds together","sym":"A","unit":"area","defSI":1500,"defImp":2.5,"min":0.0001,"max":10000000000},
        "lapJ": {"label":"Polar moment of inertia, J","hint":"Of the weld throats about the centroid G","sym":"J","unit":"cm4","defSI":200,"defImp":5,"min":0.0001,"max":10000000000},
        "lapRmax": {"label":"Distance to the point checked, rmax","hint":"From G, usually the farthest point of the welds","sym":"rmax","unit":"len","defSI":50,"defImp":2,"min":0.0001,"max":1000000},
        "lapPhiMax": {"label":"Angle of the point checked, φ","hint":"From the horizontal, 0 to 90°","sym":"phi","unit":"angle","defSI":45,"defImp":45,"min":0,"max":90},
        "lapRi": {"label":"Distance to the point checked, ri","hint":"From G","sym":"ri","unit":"len","defSI":50,"defImp":2,"min":0.0001,"max":1000000},
        "lapPhi": {"label":"Angle of the point checked, φ","hint":"From the horizontal, anticlockwise, 0 to 360°","sym":"phi","unit":"angle","defSI":45,"defImp":45,"min":0,"max":360},
        "lapFlangeT": {"label":"Flange thickness, t","hint":"","sym":"t","unit":"len","defSI":8,"defImp":0.3125,"min":0.0001,"max":1000000},
        "lapWebS": {"label":"Web thickness, s","hint":"","sym":"s","unit":"len","defSI":6,"defImp":0.25,"min":0.0001,"max":1000000},
        "lapArmT": {"label":"Horizontal arm thickness, t","hint":"","sym":"t","unit":"len","defSI":6,"defImp":0.25,"min":0.0001,"max":1000000},
        "lapArmS": {"label":"Vertical arm width, s","hint":"","sym":"s","unit":"len","defSI":6,"defImp":0.25,"min":0.0001,"max":1000000},
        "endL1": {"label":"End weld, L1","hint":"Across the end of the plate. 0 for none","sym":"L1","unit":"len","defSI":50,"defImp":2.5,"min":0,"max":1000000},
        "angledL2": {"label":"Each angled weld, L2","hint":"","sym":"L2","unit":"len","defSI":50,"defImp":2.5,"min":0.0001,"max":1000000},
        "sideL3": {"label":"Each side weld, L3","hint":"0 for none","sym":"L3","unit":"len","defSI":50,"defImp":2.5,"min":0,"max":1000000},
        "angledPhi": {"label":"Angle of the angled welds, φ","hint":"To the line of the load","sym":"phi","unit":"angle","defSI":45,"defImp":45,"min":0,"max":90},
        "plugCount": {"label":"Number of welds, i","hint":"","sym":"i","unit":"count","defSI":4,"defImp":4,"min":1,"max":200},
        "plugS": {"label":"Plate thickness, s","hint":"The plate with the holes","sym":"s","unit":"len","defSI":5,"defImp":0.25,"min":0.0001,"max":1000000},
        "plugD": {"label":"Plug diameter, d","hint":"At the bottom of the hole","sym":"d","unit":"len","defSI":5,"defImp":0.25,"min":0.0001,"max":1000000},
        "slotWidth": {"label":"Slot width, d","hint":"","sym":"d","unit":"len","defSI":5,"defImp":0.25,"min":0.0001,"max":1000000},
        "slotLength": {"label":"Slot length, L","hint":"Overall","sym":"L","unit":"len","defSI":20,"defImp":1,"min":0.0001,"max":1000000},
        "spotCount": {"label":"Number of spot welds, i","hint":"","sym":"i","unit":"count","defSI":4,"defImp":4,"min":1,"max":200},
        "spotS": {"label":"Sheet thickness, s","hint":"The thinnest sheet","sym":"s","unit":"len","defSI":3,"defImp":0.125,"min":0.0001,"max":1000000},
        "spotD": {"label":"Spot weld diameter, d","hint":"Of the weld nugget, about 5√s","sym":"d","unit":"len","defSI":8,"defImp":0.375,"min":0.0001,"max":1000000},
        "heelL1": {"label":"Heel weld, L1","hint":"Along the edge of the angle nearer its centroid","sym":"L1","unit":"len","defSI":100,"defImp":5,"min":0.0001,"max":1000000},
        "toeL2": {"label":"Toe weld, L2","hint":"Along the outside edge of the leg","sym":"L2","unit":"len","defSI":50,"defImp":2.5,"min":0.0001,"max":1000000},
        "toesL2": {"label":"Each toe weld, L2","hint":"One at each end of the outside edge","sym":"L2","unit":"len","defSI":25,"defImp":1,"min":0.0001,"max":1000000},
        "legB": {"label":"Leg width, B","hint":"Of the leg lying on the gusset","sym":"B","unit":"len","defSI":50,"defImp":2,"min":0.0001,"max":1000000},
        "legE": {"label":"Centroid of the angle, e","hint":"From the heel edge","sym":"e","unit":"len","defSI":14,"defImp":0.6,"min":0.0001,"max":1000000},
        "beamA": {"label":"Weld throat, a","hint":"About 0.7 × the leg. Usually at least 3 mm and no more than 0.7 × the thinner plate","sym":"a","unit":"len","defSI":5,"defImp":0.25,"min":0.0001,"max":1000000},
        "beamL": {"label":"Weld length, L","hint":"","sym":"L","unit":"len","defSI":100,"defImp":5,"min":0.0001,"max":1000000},
        "beamH": {"label":"Height, H","hint":"Of the beam","sym":"H","unit":"len","defSI":100,"defImp":5,"min":0.0001,"max":1000000},
        "beamB": {"label":"Width, B","hint":"Of the beam","sym":"B","unit":"len","defSI":50,"defImp":2.5,"min":0.0001,"max":1000000},
        "beamHWide": {"label":"Height, H","hint":"Of the beam","sym":"H","unit":"len","defSI":50,"defImp":2.5,"min":0.0001,"max":1000000},
        "beamBWide": {"label":"Width, B","hint":"Of the beam","sym":"B","unit":"len","defSI":100,"defImp":5,"min":0.0001,"max":1000000},
        "beamD": {"label":"Diameter, D","hint":"Of the tube or bar","sym":"D","unit":"len","defSI":100,"defImp":5,"min":0.0001,"max":1000000},
        "beamFlangeT": {"label":"Flange thickness, t","hint":"","sym":"t","unit":"len","defSI":8,"defImp":0.3125,"min":0.0001,"max":1000000},
        "beamWebS": {"label":"Web thickness, s","hint":"","sym":"s","unit":"len","defSI":6,"defImp":0.25,"min":0.0001,"max":1000000},
        "beamArmT": {"label":"Horizontal arm thickness, t","hint":"","sym":"t","unit":"len","defSI":6,"defImp":0.25,"min":0.0001,"max":1000000},
        "beamArmS": {"label":"Vertical arm width, s","hint":"","sym":"s","unit":"len","defSI":6,"defImp":0.25,"min":0.0001,"max":1000000},
        "beamArea": {"label":"Throat area, A","hint":"Of all the welds together","sym":"A","unit":"area","defSI":1500,"defImp":2.5,"min":0.0001,"max":10000000000},
        "beamIx": {"label":"Moment of inertia, Ix","hint":"Of the weld throats about the horizontal axis through G","sym":"Ix","unit":"cm4","defSI":200,"defImp":5,"min":0.0001,"max":10000000000},
        "beamH1": {"label":"Height above the axis, H1","hint":"From the axis through G to the top weld","sym":"H1","unit":"len","defSI":25,"defImp":1,"min":0.0001,"max":1000000},
        "beamH2": {"label":"Height below the axis, H2","hint":"From the axis through G to the bottom weld","sym":"H2","unit":"len","defSI":75,"defImp":3,"min":0.0001,"max":1000000},
        "beamHGroup": {"label":"Height, H","hint":"Of the weld group","sym":"H","unit":"len","defSI":100,"defImp":4,"min":0.0001,"max":1000000}
    },
    loads: {
        "buttFn": {"label":"Normal force, Fn","hint":"Pulls the plates apart, square to the weld","sym":"Fn","unit":"force","defSI":2000,"defImp":400,"min":0.0001,"max":1000000000,"design":true},
        "buttFt": {"label":"Force along the weld, Ft","hint":"In the plane of the plates","sym":"Ft","unit":"force","defSI":1000,"defImp":200,"min":0.0001,"max":1000000000,"design":true},
        "buttM1": {"label":"Bending in the plane, M1","hint":"Bends the plates in their own plane","sym":"M1","unit":"moment","defSI":30,"defImp":20,"min":0.0001,"max":1000000000,"design":true},
        "buttM2": {"label":"Bending out of the plane, M2","hint":"Bends the plates about the weld line","sym":"M2","unit":"moment","defSI":20,"defImp":15,"min":0.0001,"max":1000000000,"design":true},
        "buttT": {"label":"Torque, T","hint":"Twists about the length of the parts","sym":"T","unit":"moment","defSI":20,"defImp":15,"min":0.0001,"max":1000000000,"design":true},
        "obliqueF": {"label":"Force, F","hint":"Pulls the plates apart","sym":"F","unit":"force","defSI":1500,"defImp":300,"min":0.0001,"max":1000000000,"design":true},
        "teeFz": {"label":"Axial force, Fz","hint":"Along the plate, square to the base","sym":"Fz","unit":"force","defSI":2000,"defImp":400,"min":0.0001,"max":1000000000,"design":true},
        "teeFy": {"label":"Side force, Fy","hint":"Across, at the arm e","sym":"Fy","unit":"force","defSI":1000,"defImp":200,"min":0.0001,"max":1000000000,"design":true},
        "teeE": {"label":"Arm of Fy, e","hint":"From the weld to the line of Fy","sym":"e","unit":"len","defSI":100,"defImp":5,"min":0,"max":1000000,"design":false,"parent":"teeFy"},
        "buttM": {"label":"Bending moment, M","hint":"","sym":"M","unit":"moment","defSI":30,"defImp":20,"min":0.0001,"max":1000000000,"design":true},
        "tubeFz": {"label":"Axial force, Fz","hint":"Along the tube","sym":"Fz","unit":"force","defSI":2000,"defImp":400,"min":0.0001,"max":1000000000,"design":true},
        "plugF": {"label":"Force, F","hint":"Shears the welds between the plates","sym":"F","unit":"force","defSI":10000,"defImp":2000,"min":0.0001,"max":1000000000,"design":true},
        "spotFs": {"label":"Force, F","hint":"Shears the spot welds","sym":"Fs","unit":"force","defSI":10000,"defImp":2000,"min":0.0001,"max":1000000000,"design":true},
        "spotFn": {"label":"Force, F","hint":"Pulls the sheets apart","sym":"Fn","unit":"force","defSI":10000,"defImp":2000,"min":0.0001,"max":1000000000,"design":true},
        "lapFx": {"label":"Force along x, Fx","hint":"Horizontal, through the centroid G","sym":"Fx","unit":"force","defSI":1000,"defImp":200,"min":0.0001,"max":1000000000,"design":true},
        "lapFy": {"label":"Force along y, Fy","hint":"Downwards, at the arm e","sym":"Fy","unit":"force","defSI":1000,"defImp":200,"min":0.0001,"max":1000000000,"design":true},
        "lapE": {"label":"Arm of Fy, e","hint":"","sym":"e","unit":"len","defSI":50,"defImp":2.5,"min":-1000000,"max":1000000,"design":false,"parent":"lapFy"},
        "lapF": {"label":"Force at a point, F","hint":"Any force, at the point X, Y","sym":"F","unit":"force","defSI":1000,"defImp":200,"min":0.0001,"max":1000000000,"design":true},
        "lapDelta": {"label":"Angle of F, δ","hint":"Below the horizontal, 0 to 90°","sym":"delta","unit":"angle","defSI":30,"defImp":30,"min":0,"max":90,"design":false,"parent":"lapF"},
        "lapX": {"label":"Point of F, X","hint":"","sym":"X","unit":"len","defSI":50,"defImp":2.5,"min":-1000000,"max":1000000,"design":false,"parent":"lapF"},
        "lapY": {"label":"Point of F, Y","hint":"","sym":"Y","unit":"len","defSI":50,"defImp":2.5,"min":-1000000,"max":1000000,"design":false,"parent":"lapF"},
        "lapM": {"label":"Turning moment, M","hint":"In the plane of the welds, clockwise as drawn","sym":"M","unit":"moment","defSI":30,"defImp":20,"min":0.0001,"max":1000000000,"design":true},
        "lapAxial": {"label":"Axial force, Fx","hint":"Along the member, through its centroid","sym":"Fx","unit":"force","defSI":10000,"defImp":2000,"min":0.0001,"max":1000000000,"design":true},
        "beamFz": {"label":"Axial force, Fz","hint":"Pulls the beam away from the base, through G","sym":"Fz","unit":"force","defSI":2000,"defImp":400,"min":0.0001,"max":1000000000,"design":true},
        "beamFy": {"label":"Side force, Fy","hint":"Across the beam, downwards, at the arm e","sym":"Fy","unit":"force","defSI":1000,"defImp":200,"min":0.0001,"max":1000000000,"design":true},
        "beamE": {"label":"Arm of Fy, e","hint":"Out from the base to the line of Fy","sym":"e","unit":"len","defSI":50,"defImp":2.5,"min":0,"max":1000000,"design":false,"parent":"beamFy"},
        "beamF": {"label":"Force at a point, F","hint":"Any force in the side view, at the point Z, Y","sym":"F","unit":"force","defSI":1000,"defImp":200,"min":0.0001,"max":1000000000,"design":true},
        "beamDelta": {"label":"Angle of F, δ","hint":"Below the line of the beam, 0 to 90°","sym":"delta","unit":"angle","defSI":30,"defImp":30,"min":0,"max":90,"design":false,"parent":"beamF"},
        "beamZ": {"label":"Point of F, Z","hint":"Out from the base","sym":"Z","unit":"len","defSI":50,"defImp":2.5,"min":0,"max":1000000,"design":false,"parent":"beamF"},
        "beamY": {"label":"Point of F, Y","hint":"Down from the top of the beam","sym":"Y","unit":"len","defSI":25,"defImp":1,"min":0,"max":1000000,"design":false,"parent":"beamF"},
        "beamM": {"label":"Bending moment, M","hint":"Bends the beam downwards, clockwise in the side view","sym":"M","unit":"moment","defSI":50,"defImp":40,"min":0.0001,"max":1000000000,"design":true},
        "beamT": {"label":"Torque, T","hint":"Twists the beam about its length","sym":"T","unit":"moment","defSI":30,"defImp":20,"min":0.0001,"max":1000000000,"design":true}
    },
    outputs: {
        "normal": {"name":"Normal stress","sym":"Sw"},
        "shear": {"name":"Shear stress","sym":"Sw"},
        "equivalent": {"name":"Equivalent stress","sym":"Sw"},
        "comparison": {"name":"Comparison stress","sym":"Sw"},
        "plugShear": {"name":"Shear, bottom area of the welds","sym":"Swb","phrase":"the shear on the bottom area of the welds"},
        "plugEdgeShear": {"name":"Shear, around the edge of the welds","sym":"Swp","phrase":"the shear around the edge of the welds"},
        "plugComparison": {"name":"Comparison stress, bottom area","sym":"Swb","phrase":"the comparison stress on the bottom area"},
        "plugEdgeComparison": {"name":"Comparison stress, around the edge","sym":"Swp","phrase":"the comparison stress around the edge"},
        "spotShear": {"name":"Shear, weld cross-section","sym":"Swa","phrase":"the shear on the weld cross-section"},
        "spotEdgeShear": {"name":"Shear, around the edge of the welds","sym":"Swc","phrase":"the shear around the edge of the welds"},
        "spotComparison": {"name":"Comparison stress, cross-section","sym":"Swa","phrase":"the comparison stress on the cross-section"},
        "spotEdgeComparison": {"name":"Comparison stress, around the edge","sym":"Swc","phrase":"the comparison stress around the edge"},
        "spotTension": {"name":"Tension, weld cross-section","sym":"Swa","phrase":"the tension on the weld cross-section"},
        "plugEquivalent": {"name":"Equivalent stress, bottom area","sym":"Swb","phrase":"the equivalent stress on the bottom area of the welds"},
        "plugEdgeEquivalent": {"name":"Equivalent stress, around the edge","sym":"Swp","phrase":"the equivalent stress around the edge of the welds"},
        "spotEquivalent": {"name":"Equivalent stress, cross-section","sym":"Swa","phrase":"the equivalent stress on the weld cross-section"},
        "spotEdgeEquivalent": {"name":"Equivalent stress, around the edge","sym":"Swc","phrase":"the equivalent stress around the edge of the welds"},
        "p1Equivalent": {"name":"Point 1: equivalent stress","sym":"Sw1"},
        "p2Equivalent": {"name":"Point 2: equivalent stress","sym":"Sw2"},
        "p3Equivalent": {"name":"Point 3: equivalent stress","sym":"Sw3"},
        "p4Equivalent": {"name":"Point 4: equivalent stress","sym":"Sw4"},
        "ptEquivalent": {"name":"Point checked: equivalent stress","sym":"Sw"},
        "p1Shear": {"name":"Point 1: shear stress","sym":"Sw1"},
        "p1Comparison": {"name":"Point 1: comparison stress","sym":"Sw1"},
        "p2Shear": {"name":"Point 2: shear stress","sym":"Sw2"},
        "p2Comparison": {"name":"Point 2: comparison stress","sym":"Sw2"},
        "p3Shear": {"name":"Point 3: shear stress","sym":"Sw3"},
        "p3Comparison": {"name":"Point 3: comparison stress","sym":"Sw3"},
        "p4Shear": {"name":"Point 4: shear stress","sym":"Sw4"},
        "p4Comparison": {"name":"Point 4: comparison stress","sym":"Sw4"},
        "ptShear": {"name":"Point checked: shear stress","sym":"Sw"},
        "ptComparison": {"name":"Point checked: comparison stress","sym":"Sw"},
        "heelEquivalent": {"name":"Heel weld, L1: equivalent stress","sym":"Sw1"},
        "heelComparison": {"name":"Heel weld, L1: comparison stress","sym":"Sw1"},
        "toeEquivalent": {"name":"Toe weld, L2: equivalent stress","sym":"Sw2"},
        "toeComparison": {"name":"Toe weld, L2: comparison stress","sym":"Sw2"},
        "topNormal": {"name":"Top weld, 1: normal stress","sym":"Sw1"},
        "topShear": {"name":"Top weld, 1: shear stress","sym":"Sw1"},
        "topEquivalent": {"name":"Top weld, 1: equivalent stress","sym":"Sw1"},
        "topComparison": {"name":"Top weld, 1: comparison stress","sym":"Sw1"},
        "bottomNormal": {"name":"Bottom weld, 2: normal stress","sym":"Sw2"},
        "bottomShear": {"name":"Bottom weld, 2: shear stress","sym":"Sw2"},
        "bottomEquivalent": {"name":"Bottom weld, 2: equivalent stress","sym":"Sw2"},
        "bottomComparison": {"name":"Bottom weld, 2: comparison stress","sym":"Sw2"}
    },
    materials: [
        {"std":"ASTM","grades":[{"n":"ASTM A27 Grade 60-30","Su":415,"Sy":205},{"n":"ASTM A27 Grade 70-40","Su":485,"Sy":275},{"n":"ASTM A36","Su":400,"Sy":220},{"n":"ASTM A53 Grade A","Su":330,"Sy":205},{"n":"ASTM A53 Grade B","Su":415,"Sy":240},{"n":"ASTM A106 Grade A","Su":330,"Sy":205},{"n":"ASTM A106 Grade B","Su":415,"Sy":240},{"n":"ASTM A106 Grade C","Su":485,"Sy":275},{"n":"ASTM A131","Su":400,"Sy":220},{"n":"ASTM A216 Grade WCA","Su":415,"Sy":205},{"n":"ASTM A216 Grade WCB","Su":485,"Sy":250},{"n":"ASTM A216 Grade WCC","Su":485,"Sy":275},{"n":"ASTM A242","Su":435,"Sy":290},{"n":"ASTM A283 Grade A","Su":310,"Sy":165},{"n":"ASTM A283 Grade B","Su":345,"Sy":185},{"n":"ASTM A283 Grade C","Su":380,"Sy":205},{"n":"ASTM A283 Grade D","Su":415,"Sy":230},{"n":"ASTM A284 Grade C","Su":415,"Sy":205},{"n":"ASTM A284 Grade D","Su":415,"Sy":230},{"n":"ASTM A285 Grade A","Su":310,"Sy":165},{"n":"ASTM A285 Grade B","Su":345,"Sy":185},{"n":"ASTM A285 Grade C","Su":380,"Sy":205},{"n":"ASTM A381 Grade Y42","Su":415,"Sy":290},{"n":"ASTM A381 Grade Y52","Su":495,"Sy":360},{"n":"ASTM A381 Grade Y60","Su":540,"Sy":415},{"n":"ASTM A441","Su":415,"Sy":275},{"n":"ASTM A442 Grade 55","Su":380,"Sy":205},{"n":"ASTM A442 Grade 60","Su":415,"Sy":220},{"n":"ASTM A514","Su":700,"Sy":620},{"n":"ASTM A515 Grade 55","Su":380,"Sy":205},{"n":"ASTM A515 Grade 60","Su":415,"Sy":220},{"n":"ASTM A515 Grade 65","Su":450,"Sy":240},{"n":"ASTM A515 Grade 70","Su":485,"Sy":260},{"n":"ASTM A516 Grade 55","Su":380,"Sy":205},{"n":"ASTM A516 Grade 60","Su":415,"Sy":220},{"n":"ASTM A516 Grade 65","Su":450,"Sy":240},{"n":"ASTM A516 Grade 70","Su":485,"Sy":260},{"n":"ASTM A517","Su":725,"Sy":620},{"n":"ASTM A537 Grade C1.1","Su":450,"Sy":310},{"n":"ASTM A537 Grade C1.2","Su":515,"Sy":380},{"n":"ASTM A543","Su":620,"Sy":480},{"n":"ASTM A572 Grade 42","Su":415,"Sy":290},{"n":"ASTM A572 Grade 50","Su":450,"Sy":345},{"n":"ASTM A572 Grade 60","Su":515,"Sy":415},{"n":"ASTM A572 Grade 65","Su":550,"Sy":450},{"n":"ASTM A573 Grade 58","Su":400,"Sy":220},{"n":"ASTM A573 Grade 65","Su":450,"Sy":240},{"n":"ASTM A573 Grade 70","Su":485,"Sy":290},{"n":"ASTM A588","Su":435,"Sy":290},{"n":"ASTM A633 Grade A","Su":435,"Sy":290},{"n":"ASTM A633 Grade C","Su":450,"Sy":315},{"n":"ASTM A633 Grade D","Su":450,"Sy":315},{"n":"ASTM A633 Grade E","Su":515,"Sy":380},{"n":"ASTM A662 Grade A","Su":400,"Sy":275},{"n":"ASTM A662 Grade B","Su":450,"Sy":275},{"n":"ASTM A662 Grade C","Su":485,"Sy":295},{"n":"ASTM A710 Grade A","Su":450,"Sy":380},{"n":"ASTM A710 Grade B","Su":605,"Sy":515},{"n":"ASTM A167 Type 308","Su":515,"Sy":205},{"n":"ASTM A167 Type 309","Su":515,"Sy":205},{"n":"ASTM A167 Type 310","Su":515,"Sy":205},{"n":"ASTM A240 Type 202","Su":620,"Sy":260},{"n":"ASTM A240 Type 302","Su":515,"Sy":205},{"n":"ASTM A240 Type 304","Su":515,"Sy":205},{"n":"ASTM A240 Type 304L","Su":480,"Sy":170},{"n":"ASTM A240 Type 304H","Su":515,"Sy":205},{"n":"ASTM A240 Type 309S","Su":515,"Sy":205},{"n":"ASTM A240 Type 309H","Su":515,"Sy":205},{"n":"ASTM A240 Type 316","Su":515,"Sy":205},{"n":"ASTM A240 Type 316L","Su":480,"Sy":170},{"n":"ASTM A240 Type 316H","Su":515,"Sy":205},{"n":"ASTM A240 Type 317","Su":515,"Sy":205},{"n":"ASTM A240 Type 317L","Su":515,"Sy":205},{"n":"ASTM A240 Type 321","Su":515,"Sy":205},{"n":"ASTM A240 Type 347","Su":515,"Sy":205},{"n":"ASTM A240 Type 410","Su":450,"Sy":205},{"n":"ASTM A240 Type 410S","Su":415,"Sy":205},{"n":"ASTM A240 Type 430","Su":450,"Sy":205},{"n":"ASTM A479 Type 403","Su":480,"Sy":275},{"n":"ASTM A666 Type 202","Su":620,"Sy":260},{"n":"ASTM A666 Type 302","Su":515,"Sy":205},{"n":"ASTM A666 Type 304","Su":515,"Sy":205},{"n":"ASTM A666 Type 304L","Su":480,"Sy":170},{"n":"ASTM A666 Type 316","Su":515,"Sy":205},{"n":"ASTM A666 Type 316L","Su":480,"Sy":170},{"n":"ASTM A743 Type CA-15","Su":620,"Sy":450},{"n":"ASTM A743 Type CA-6NM","Su":760,"Sy":550},{"n":"ASTM A743 Type CF-8","Su":480,"Sy":205},{"n":"ASTM A743 Type CF-8M","Su":480,"Sy":205},{"n":"ASTM A743 Type CG-8M","Su":515,"Sy":240}]},
        {"std":"EN","grades":[{"n":"EN 10025-2:2004 S185","Su":290,"Sy":185},{"n":"EN 10025-2:2004 S235JR","Su":360,"Sy":235},{"n":"EN 10025-2:2004 S235J0","Su":360,"Sy":235},{"n":"EN 10025-2:2004 S235J2","Su":360,"Sy":235},{"n":"EN 10025-2:2004 S275JR","Su":410,"Sy":275},{"n":"EN 10025-2:2004 S275J0","Su":410,"Sy":275},{"n":"EN 10025-2:2004 S275J2","Su":410,"Sy":275},{"n":"EN 10025-2:2004 S355JR","Su":470,"Sy":355},{"n":"EN 10025-2:2004 S355J0","Su":470,"Sy":355},{"n":"EN 10025-2:2004 S355J2","Su":470,"Sy":355},{"n":"EN 10025-2:2004 S355K2","Su":470,"Sy":355},{"n":"EN 10025-2:2004 E295","Su":470,"Sy":295},{"n":"EN 10025-2:2004 E335","Su":570,"Sy":335},{"n":"EN 10025-2:2004 E360","Su":650,"Sy":360},{"n":"EN 10025-3:2004 S275N","Su":370,"Sy":275},{"n":"EN 10025-3:2004 S275NL","Su":370,"Sy":275},{"n":"EN 10025-3:2004 S355N","Su":470,"Sy":355},{"n":"EN 10025-3:2004 S355NL","Su":470,"Sy":355},{"n":"EN 10025-3:2004 S420N","Su":520,"Sy":420},{"n":"EN 10025-3:2004 S420NL","Su":520,"Sy":420},{"n":"EN 10025-3:2004 S460N","Su":550,"Sy":460},{"n":"EN 10025-3:2004 S460NL","Su":550,"Sy":460},{"n":"EN 10025-4:2004 S275M","Su":370,"Sy":275},{"n":"EN 10025-4:2004 S275ML","Su":370,"Sy":275},{"n":"EN 10025-4:2004 S355M","Su":470,"Sy":355},{"n":"EN 10025-4:2004 S355ML","Su":470,"Sy":355},{"n":"EN 10025-4:2004 S420M","Su":520,"Sy":420},{"n":"EN 10025-4:2004 S420ML","Su":520,"Sy":420},{"n":"EN 10025-4:2004 S460M","Su":550,"Sy":460},{"n":"EN 10025-4:2004 S460ML","Su":550,"Sy":460},{"n":"EN 10028-2:2003 P235GH","Su":360,"Sy":235},{"n":"EN 10028-2:2003 P265GH","Su":410,"Sy":265},{"n":"EN 10028-2:2003 P295GH","Su":460,"Sy":295},{"n":"EN 10028-2:2003 P355GH","Su":510,"Sy":355},{"n":"EN 10028-2:2003 16Mo3","Su":440,"Sy":275},{"n":"EN 10028-2:2003 13CrMo4-5","Su":450,"Sy":300},{"n":"EN 10028-3:2003 P275NH","Su":390,"Sy":275},{"n":"EN 10028-3:2003 P275NL1","Su":390,"Sy":275},{"n":"EN 10028-3:2003 P275NL2","Su":390,"Sy":275},{"n":"EN 10028-3:2003 P355N","Su":490,"Sy":355},{"n":"EN 10028-3:2003 P355NH","Su":490,"Sy":355},{"n":"EN 10028-3:2003 P355NL1","Su":490,"Sy":355},{"n":"EN 10028-3:2003 P355NL2","Su":490,"Sy":355},{"n":"EN 10028-3:2003 P460NH","Su":570,"Sy":460},{"n":"EN 10028-3:2003 P460NL1","Su":570,"Sy":460},{"n":"EN 10028-3:2003 P460NL2","Su":570,"Sy":460},{"n":"EN 10028-5:2003 P355M","Su":450,"Sy":355},{"n":"EN 10028-5:2003 P355ML1","Su":450,"Sy":355},{"n":"EN 10028-5:2003 P355ML2","Su":450,"Sy":355},{"n":"EN 10028-5:2003 P420M","Su":500,"Sy":420},{"n":"EN 10028-5:2003 P420ML1","Su":500,"Sy":420},{"n":"EN 10028-5:2003 P420ML2","Su":500,"Sy":420},{"n":"EN 10028-5:2003 P460M","Su":530,"Sy":460},{"n":"EN 10028-5:2003 P460ML1","Su":530,"Sy":460},{"n":"EN 10028-5:2003 P460ML2","Su":530,"Sy":460},{"n":"EN 10028-6:2003 P355Q","Su":490,"Sy":355},{"n":"EN 10028-6:2003 P355QH","Su":490,"Sy":355},{"n":"EN 10028-6:2003 P355QL1","Su":490,"Sy":355},{"n":"EN 10028-6:2003 P355QL2","Su":490,"Sy":355},{"n":"EN 10028-6:2003 P460Q","Su":550,"Sy":460},{"n":"EN 10028-6:2003 P460QH","Su":550,"Sy":460},{"n":"EN 10028-6:2003 P460QL1","Su":550,"Sy":460},{"n":"EN 10028-6:2003 P460QL2","Su":550,"Sy":460},{"n":"EN 10028-6:2003 P500Q","Su":590,"Sy":500},{"n":"EN 10028-6:2003 P500QH","Su":590,"Sy":500},{"n":"EN 10028-6:2003 P500QL1","Su":590,"Sy":500},{"n":"EN 10028-6:2003 P500QL2","Su":590,"Sy":500},{"n":"EN 10028-6:2003 P690Q","Su":770,"Sy":690},{"n":"EN 10028-6:2003 P690QH","Su":770,"Sy":690},{"n":"EN 10028-6:2003 P690QL1","Su":770,"Sy":690},{"n":"EN 10028-6:2003 P690QL2","Su":770,"Sy":690},{"n":"EN 10113-2:1993 S275N","Su":370,"Sy":275},{"n":"EN 10113-2:1993 S275NL","Su":370,"Sy":275},{"n":"EN 10113-2:1993 S355N","Su":470,"Sy":355},{"n":"EN 10113-2:1993 S355NL","Su":470,"Sy":355},{"n":"EN 10113-2:1993 S420N","Su":520,"Sy":420},{"n":"EN 10113-2:1993 S420NL","Su":520,"Sy":420},{"n":"EN 10113-2:1993 S460N","Su":550,"Sy":460},{"n":"EN 10113-2:1993 S460NL","Su":550,"Sy":460},{"n":"EN 10113-3:1993 S275M","Su":350,"Sy":275},{"n":"EN 10113-3:1993 S275ML","Su":350,"Sy":275},{"n":"EN 10113-3:1993 S355M","Su":450,"Sy":355},{"n":"EN 10113-3:1993 S355ML","Su":450,"Sy":355},{"n":"EN 10113-3:1993 S420M","Su":500,"Sy":420},{"n":"EN 10113-3:1993 S420ML","Su":500,"Sy":420},{"n":"EN 10113-3:1993 S460M","Su":530,"Sy":460},{"n":"EN 10113-3:1993 S460ML","Su":530,"Sy":460},{"n":"EN 10222-4:2001 P285NH","Su":390,"Sy":285},{"n":"EN 10222-4:2001 P285QH","Su":390,"Sy":285},{"n":"EN 10222-4:2001 P355NH","Su":490,"Sy":355},{"n":"EN 10222-4:2001 P355QH","Su":490,"Sy":355},{"n":"EN 10222-4:2001 P420NH","Su":530,"Sy":420},{"n":"EN 10222-4:2001 P420QH","Su":530,"Sy":420},{"n":"EN 10088-2:1995 (1.4000) X6Cr13","Su":400,"Sy":220},{"n":"EN 10088-2:1995 (1.4006) X12Cr13","Su":550,"Sy":400},{"n":"EN 10088-2:1995 (1.4301) X5CrNi18-10","Su":520,"Sy":210},{"n":"EN 10088-2:1995 (1.4306) X2CrNi19-11","Su":500,"Sy":200},{"n":"EN 10088-2:1995 (1.4311) X2CrNiN18-10","Su":550,"Sy":270},{"n":"EN 10088-2:1995 (1.4401) X5CrNiMo17-12-2","Su":520,"Sy":220},{"n":"EN 10088-2:1995 (1.4404) X2CrNiMo17-12-2","Su":520,"Sy":220},{"n":"EN 10088-2:1995 (1.4429) X2CrNiMoN17-13-3","Su":580,"Sy":280},{"n":"EN 10088-2:1995 (1.4435) X2CrNiMo18-14-3","Su":520,"Sy":220},{"n":"EN 10088-2:1995 (1.4436) X3CrNiMo17-13-3","Su":530,"Sy":220},{"n":"EN 10088-2:1995 (1.4438) X2CrNiMo18-15-4","Su":520,"Sy":220},{"n":"EN 10088-2:1995 (1.4541) X6CrNiTi18-10","Su":500,"Sy":200},{"n":"EN 10088-2:1995 (1.4550) X6CrNiNb18-10","Su":500,"Sy":200},{"n":"EN 10088-2:1995 (1.4571) X6CrNiMoTi17-12-2","Su":520,"Sy":220},{"n":"EN 10088-3:1995 (1.4000) X6Cr13","Su":400,"Sy":230},{"n":"EN 10088-3:1995 (1.4301) X5CrNi18-10","Su":500,"Sy":190},{"n":"EN 10088-3:1995 (1.4306) X2CrNi19-11","Su":460,"Sy":180},{"n":"EN 10088-3:1995 (1.4311) X2CrNiN18-10","Su":550,"Sy":270},{"n":"EN 10088-3:1995 (1.4401) X5CrNiMo17-12-2","Su":500,"Sy":200},{"n":"EN 10088-3:1995 (1.4404) X2CrNiMo17-12-2","Su":500,"Sy":200},{"n":"EN 10088-3:1995 (1.4429) X2CrNiMoN17-13-3","Su":580,"Sy":280},{"n":"EN 10088-3:1995 (1.4435) X2CrNiMo18-14-3","Su":500,"Sy":200},{"n":"EN 10088-3:1995 (1.4436) X3CrNiMo17-13-3","Su":500,"Sy":200},{"n":"EN 10088-3:1995 (1.4438) X2CrNiMo18-15-4","Su":500,"Sy":200},{"n":"EN 10088-3:1995 (1.4541) X6CrNiTi18-10","Su":500,"Sy":190},{"n":"EN 10088-3:1995 (1.4550) X6CrNiNb18-10","Su":510,"Sy":205},{"n":"EN 10088-3:1995 (1.4571) X6CrNiMoTi17-12-2","Su":500,"Sy":200}]},
        {"std":"JIS","grades":[{"n":"JIS G 3101:1995 SS330","Su":330,"Sy":205},{"n":"JIS G 3101:1995 SS400","Su":400,"Sy":245},{"n":"JIS G 3101:1995 SS490","Su":490,"Sy":285},{"n":"JIS G 3101:1995 SS540","Su":540,"Sy":400},{"n":"JIS G 3106:1999 SM400A","Su":400,"Sy":245},{"n":"JIS G 3106:1999 SM400B","Su":400,"Sy":245},{"n":"JIS G 3106:1999 SM400C","Su":400,"Sy":245},{"n":"JIS G 3106:1999 SM490A","Su":490,"Sy":325},{"n":"JIS G 3106:1999 SM490B","Su":490,"Sy":325},{"n":"JIS G 3106:1999 SM490C","Su":490,"Sy":325},{"n":"JIS G 3106:1999 SM490YA","Su":490,"Sy":365},{"n":"JIS G 3106:1999 SM490YB","Su":490,"Sy":365},{"n":"JIS G 3106:1999 SM520B","Su":520,"Sy":365},{"n":"JIS G 3106:1999 SM520C","Su":520,"Sy":365},{"n":"JIS G 3106:1999 SM570","Su":570,"Sy":460},{"n":"JIS G 3114:1998 SMA400AW","Su":400,"Sy":245},{"n":"JIS G 3114:1998 SMA400BW","Su":400,"Sy":245},{"n":"JIS G 3114:1998 SMA400CW","Su":400,"Sy":245},{"n":"JIS G 3114:1998 SMA400AP","Su":400,"Sy":245},{"n":"JIS G 3114:1998 SMA400BP","Su":400,"Sy":245},{"n":"JIS G 3114:1998 SMA400CP","Su":400,"Sy":245},{"n":"JIS G 3114:1998 SMA490AW","Su":490,"Sy":365},{"n":"JIS G 3114:1998 SMA490BW","Su":490,"Sy":365},{"n":"JIS G 3114:1998 SMA490CW","Su":490,"Sy":365},{"n":"JIS G 3114:1998 SMA490AP","Su":490,"Sy":365},{"n":"JIS G 3114:1998 SMA490BP","Su":490,"Sy":365},{"n":"JIS G 3114:1998 SMA490CP","Su":490,"Sy":365},{"n":"JIS G 3114:1998 SMA570W","Su":570,"Sy":460},{"n":"JIS G 3114:1998 SMA570P","Su":570,"Sy":460},{"n":"JIS G 3118:2000 SGV410","Su":410,"Sy":225},{"n":"JIS G 3118:2000 SGV450","Su":450,"Sy":245},{"n":"JIS G 3118:2000 SGV450","Su":480,"Sy":265},{"n":"JIS G 3124:1987 SEV245","Su":510,"Sy":370},{"n":"JIS G 3124:1987 SEV295","Su":540,"Sy":420},{"n":"JIS G 3126:2000 SLA235A","Su":400,"Sy":235},{"n":"JIS G 3126:2000 SLA235B","Su":400,"Sy":235},{"n":"JIS G 3126:2000 SLA325A","Su":440,"Sy":325},{"n":"JIS G 3126:2000 SLA325B","Su":440,"Sy":325},{"n":"JIS G 3126:2000 SLA365","Su":490,"Sy":365},{"n":"JIS G 3126:2000 SLA410","Su":520,"Sy":410},{"n":"JIS G 3136:1994 SN400A","Su":400,"Sy":235},{"n":"JIS G 3136:1994 SN400B","Su":400,"Sy":235},{"n":"JIS G 3136:1994 SN400C","Su":400,"Sy":235},{"n":"JIS G 3136:1994 SN490B","Su":490,"Sy":325},{"n":"JIS G 3136:1994 SN490C","Su":490,"Sy":325},{"n":"JIS G 5102:1991 SCW410","Su":410,"Sy":235},{"n":"JIS G 5102:1991 SCW450","Su":450,"Sy":255},{"n":"JIS G 5102:1991 SCW480","Su":480,"Sy":275},{"n":"JIS G 5102:1991 SCW550","Su":550,"Sy":355},{"n":"JIS G 5102:1991 SCW620","Su":620,"Sy":430},{"n":"JIS G 4304:1999 SUS410S","Su":410,"Sy":205},{"n":"JIS G 4304:1999 SUS302","Su":520,"Sy":205},{"n":"JIS G 4304:1999 SUS304","Su":520,"Sy":205},{"n":"JIS G 4304:1999 SUS304L","Su":480,"Sy":175},{"n":"JIS G 4304:1999 SUS309S","Su":520,"Sy":205},{"n":"JIS G 4304:1999 SUS310S","Su":520,"Sy":205},{"n":"JIS G 4304:1999 SUS316","Su":520,"Sy":205},{"n":"JIS G 4304:1999 SUS316L","Su":480,"Sy":175},{"n":"JIS G 4304:1999 SUS317L","Su":480,"Sy":175},{"n":"JIS G 4304:1999 SUS321","Su":520,"Sy":205},{"n":"JIS G 4304:1999 SUS347","Su":520,"Sy":205},{"n":"JIS G 4312:1991 SUH309","Su":560,"Sy":205},{"n":"JIS G 4312:1991 SUH310","Su":590,"Sy":205}]},
        {"std":"DIN","grades":[{"n":"DIN 17100 St 33","Su":310,"Sy":185},{"n":"DIN 17100 St 37-2","Su":360,"Sy":235},{"n":"DIN 17100 USt 37-2","Su":360,"Sy":235},{"n":"DIN 17100 RSt 37-2","Su":360,"Sy":235},{"n":"DIN 17100 St 37-3","Su":360,"Sy":235},{"n":"DIN 17100 St 44-2","Su":430,"Sy":275},{"n":"DIN 17100 St 44-3","Su":430,"Sy":275},{"n":"DIN 17100 St 52-3","Su":510,"Sy":355},{"n":"DIN 17100 St 50-2","Su":490,"Sy":295},{"n":"DIN 17100 St 60-2","Su":590,"Sy":335},{"n":"DIN 17100 St 70-2","Su":690,"Sy":360},{"n":"DIN 17102 StE 255","Su":360,"Sy":255},{"n":"DIN 17102 WStE 255","Su":360,"Sy":255},{"n":"DIN 17102 StE 285","Su":390,"Sy":285},{"n":"DIN 17102 WStE 285","Su":390,"Sy":285},{"n":"DIN 17102 TStE 285","Su":390,"Sy":285},{"n":"DIN 17102 EStE 285","Su":390,"Sy":285},{"n":"DIN 17102 StE 315","Su":440,"Sy":315},{"n":"DIN 17102 WStE 315","Su":440,"Sy":315},{"n":"DIN 17102 StE 355","Su":490,"Sy":355},{"n":"DIN 17102 WStE 355","Su":490,"Sy":355},{"n":"DIN 17102 TStE 355","Su":490,"Sy":355},{"n":"DIN 17102 EStE 355","Su":490,"Sy":355},{"n":"DIN 17102 StE 380","Su":500,"Sy":380},{"n":"DIN 17102 WStE 380","Su":500,"Sy":380},{"n":"DIN 17102 TStE 380","Su":500,"Sy":380},{"n":"DIN 17102 StE 420","Su":530,"Sy":420},{"n":"DIN 17102 WStE 420","Su":530,"Sy":420},{"n":"DIN 17102 TStE 420","Su":530,"Sy":420},{"n":"DIN 17102 StE 460","Su":560,"Sy":460},{"n":"DIN 17102 WStE 460","Su":560,"Sy":460},{"n":"DIN 17102 TStE 460","Su":560,"Sy":460},{"n":"DIN 17102 EStE 460","Su":560,"Sy":460},{"n":"DIN 17102 StE 500","Su":610,"Sy":500},{"n":"DIN 17102 WStE 500","Su":610,"Sy":500},{"n":"DIN 17102 TStE 500","Su":610,"Sy":500},{"n":"DIN 17155 H I","Su":350,"Sy":225},{"n":"DIN 17155 H II","Su":400,"Sy":255},{"n":"DIN 17155 17 Mn 4","Su":440,"Sy":285},{"n":"DIN 17155 19 Mn 6","Su":500,"Sy":355},{"n":"DIN 17155 15 Mo 3","Su":420,"Sy":275},{"n":"DIN 17155 13 CrMo 4 4","Su":420,"Sy":295},{"n":"DIN 17175 St 35.8","Su":360,"Sy":225},{"n":"DIN 17175 10 CrMo 9 10","Su":450,"Sy":280},{"n":"DIN 17440 (1.4000) X 6 Cr 13","Su":400,"Sy":220},{"n":"DIN 17440 (1.4006) X 12 Cr 13","Su":550,"Sy":400},{"n":"DIN 17440 (1.4301) X 5 CrNi 18 10","Su":500,"Sy":190},{"n":"DIN 17440 (1.4306) X 2 CrNi 19 11","Su":460,"Sy":180},{"n":"DIN 17440 (1.4311) X 2 CrNiN 18 10","Su":550,"Sy":270},{"n":"DIN 17440 (1.4401) X 5 CrNiMo 17 12 2","Su":500,"Sy":200},{"n":"DIN 17440 (1.4404) X 2 CrNiMo 17 13 2","Su":500,"Sy":200},{"n":"DIN 17440 (1.4429) X 2 CrNiMoN 17 13 2","Su":580,"Sy":280},{"n":"DIN 17440 (1.4435) X 2 CrNiMo 18 14 3","Su":500,"Sy":200},{"n":"DIN 17440 (1.4436) X 5 CrNiMo 17 13 3","Su":500,"Sy":200},{"n":"DIN 17440 (1.4438) X 2 CrNiMo 18 15 4","Su":500,"Sy":200},{"n":"DIN 17440 (1.4541) X 6 CrNiTi 18 10","Su":500,"Sy":190},{"n":"DIN 17440 (1.4550) X 6 CrNiNb 18 10","Su":510,"Sy":205},{"n":"DIN 17440 (1.4571) X 6 CrNiMoTi 17 12 2","Su":500,"Sy":200},{"n":"DIN 17445 (1.4308) G-X 6 CrNi 18 9","Su":440,"Sy":200},{"n":"DIN 17445 (1.4408) G-X 6 CrNiMo 18 10","Su":440,"Sy":210},{"n":"DIN 17445 (1.4552) G-X 5 CrNiNb 18 9","Su":440,"Sy":200},{"n":"DIN 17445 (1.4581) G-X 5 CrNiMoNb 18 10","Su":440,"Sy":210},{"n":"DIN 17445 (1.4313) G-X 5 CrNi 13 4","Su":760,"Sy":550}]},
        {"std":"BS","grades":[{"n":"BS 4360 40A","Su":400,"Sy":235},{"n":"BS 4360 40B","Su":400,"Sy":235},{"n":"BS 4360 40C","Su":400,"Sy":235},{"n":"BS 4360 40D","Su":400,"Sy":235},{"n":"BS 4360 40EE","Su":400,"Sy":260},{"n":"BS 4360 43A","Su":430,"Sy":275},{"n":"BS 4360 43B","Su":430,"Sy":275},{"n":"BS 4360 43C","Su":430,"Sy":275},{"n":"BS 4360 43D","Su":430,"Sy":275},{"n":"BS 4360 43DD","Su":430,"Sy":275},{"n":"BS 4360 43EE","Su":430,"Sy":275},{"n":"BS 4360 50A","Su":490,"Sy":355},{"n":"BS 4360 50B","Su":490,"Sy":355},{"n":"BS 4360 50C","Su":490,"Sy":355},{"n":"BS 4360 50D","Su":490,"Sy":355},{"n":"BS 4360 50DD","Su":490,"Sy":355},{"n":"BS 4360 50EE","Su":490,"Sy":355},{"n":"BS 4360 55C","Su":550,"Sy":450},{"n":"BS 4360 55EE","Su":550,"Sy":450},{"n":"BS 1501 161-360","Su":360,"Sy":225},{"n":"BS 1501 164-360","Su":360,"Sy":235},{"n":"BS 1501 161-400","Su":400,"Sy":255},{"n":"BS 1501 164-400","Su":400,"Sy":265},{"n":"BS 1501 224-400","Su":400,"Sy":275},{"n":"BS 1501 161-430","Su":430,"Sy":250},{"n":"BS 1501 224-430","Su":430,"Sy":305},{"n":"BS 1501 224-490","Su":490,"Sy":325},{"n":"BS 1501 225-490","Su":490,"Sy":355},{"n":"BS 1501 243 B","Su":440,"Sy":275},{"n":"BS 1501 620-27","Su":450,"Sy":300},{"n":"BS 970 403S17","Su":400,"Sy":220},{"n":"BS 970 304S31","Su":500,"Sy":190},{"n":"BS 970 304S11","Su":460,"Sy":180},{"n":"BS 970 304S61","Su":550,"Sy":270},{"n":"BS 970 316S31","Su":500,"Sy":200},{"n":"BS 970 316S11","Su":500,"Sy":200},{"n":"BS 970 316S63","Su":580,"Sy":280},{"n":"BS 970 316S13","Su":500,"Sy":200},{"n":"BS 970 316S33","Su":500,"Sy":200},{"n":"BS 970 317S12","Su":500,"Sy":200},{"n":"BS 970 321S31","Su":500,"Sy":190},{"n":"BS 970 347S17","Su":510,"Sy":205},{"n":"BS 970 320S17","Su":500,"Sy":200}]},
        {"std":"NF","grades":[{"n":"NF A35-501 A 33","Su":320,"Sy":195},{"n":"NF A35-501 E 24-2","Su":360,"Sy":235},{"n":"NF A35-501 E 24-3","Su":360,"Sy":235},{"n":"NF A35-501 E 24-4","Su":360,"Sy":235},{"n":"NF A35-501 E 28-2","Su":410,"Sy":275},{"n":"NF A35-501 E 28-3","Su":410,"Sy":275},{"n":"NF A35-501 E 28-4","Su":410,"Sy":275},{"n":"NF A35-501 E 36-2","Su":470,"Sy":355},{"n":"NF A35-501 E 36-3","Su":470,"Sy":355},{"n":"NF A35-501 E 36-4","Su":470,"Sy":355},{"n":"NF A35-501 A 50-2","Su":490,"Sy":295},{"n":"NF A35-501 A 60-2","Su":590,"Sy":335},{"n":"NF A35-501 A 70-2","Su":690,"Sy":360},{"n":"NF A36-201 E 355 R","Su":490,"Sy":355},{"n":"NF A36-201 E 355 FP","Su":490,"Sy":355},{"n":"NF A36-201 E 375 R","Su":500,"Sy":375},{"n":"NF A36-201 E 375 FP","Su":500,"Sy":375},{"n":"NF A36-201 E 420 R","Su":530,"Sy":420},{"n":"NF A36-201 E 420 FP","Su":530,"Sy":420},{"n":"NF A36-201 E 460 R","Su":570,"Sy":460},{"n":"NF A36-201 E 460 FP","Su":570,"Sy":460},{"n":"NF A36-205 A 37 CP","Su":370,"Sy":235},{"n":"NF A36-205 A 37 AP","Su":370,"Sy":235},{"n":"NF A36-205 A 37 FP","Su":370,"Sy":235},{"n":"NF A36-205 A 42 CP","Su":420,"Sy":265},{"n":"NF A36-205 A 42 AP","Su":420,"Sy":265},{"n":"NF A36-205 A 42 FP","Su":420,"Sy":265},{"n":"NF A36-205 A 48 CP","Su":480,"Sy":295},{"n":"NF A36-205 A 48 AP","Su":480,"Sy":295},{"n":"NF A36-205 A 48 FP","Su":480,"Sy":295},{"n":"NF A36-205 A 52 CP","Su":520,"Sy":355},{"n":"NF A36-205 A 52 AP","Su":520,"Sy":355},{"n":"NF A36-205 A 52 FP","Su":520,"Sy":355},{"n":"NF A36-206 15 D 3","Su":420,"Sy":275},{"n":"NF A36-206 15 CD 4.05","Su":450,"Sy":300},{"n":"NF A36-207 A 510 AP","Su":510,"Sy":355},{"n":"NF A36-207 A 510 FP","Su":510,"Sy":355},{"n":"NF A35-574 Z8C12","Su":400,"Sy":220},{"n":"NF A35-574 Z6CN18-09","Su":500,"Sy":190},{"n":"NF A35-574 Z2CN18-10","Su":460,"Sy":180},{"n":"NF A35-574 Z3CN18-10AZ","Su":550,"Sy":270},{"n":"NF A35-574 Z6CND17-11","Su":500,"Sy":200},{"n":"NF A35-574 Z2CND17-12","Su":500,"Sy":200},{"n":"NF A35-574 Z3CND17-12AZ","Su":580,"Sy":280},{"n":"NF A35-574 Z3CND17-12-03","Su":500,"Sy":200},{"n":"NF A35-574 Z6CND18-12-03","Su":500,"Sy":200},{"n":"NF A35-574 Z2CND19-15-04","Su":500,"Sy":200},{"n":"NF A35-574 Z6CNT18-10","Su":500,"Sy":190},{"n":"NF A35-574 Z6CNNb18-10","Su":510,"Sy":205},{"n":"NF A35-574 Z6CNDT17-12","Su":500,"Sy":200}]},
        {"std":"UNI","grades":[{"n":"UNI 5859 Fe 360-1 KW","Su":360,"Sy":235},{"n":"UNI 5859 Fe 410-1 KW","Su":410,"Sy":265},{"n":"UNI 5859 Fe 460-1 KW","Su":460,"Sy":295},{"n":"UNI 5859 Fe 510-1 KW","Su":510,"Sy":355},{"n":"UNI 5859 16 Mo 3","Su":440,"Sy":275},{"n":"UNI 5859 14 CrMo 4 5","Su":450,"Sy":300},{"n":"UNI 7070 Fe 320","Su":320,"Sy":195},{"n":"UNI 7070 Fe 360 B","Su":360,"Sy":235},{"n":"UNI 7070 Fe 360 C","Su":360,"Sy":235},{"n":"UNI 7070 Fe 360 D","Su":360,"Sy":235},{"n":"UNI 7070 Fe 430 B","Su":430,"Sy":275},{"n":"UNI 7070 Fe 430 C","Su":430,"Sy":275},{"n":"UNI 7070 Fe 430 D","Su":430,"Sy":275},{"n":"UNI 7070 Fe 510 B","Su":510,"Sy":355},{"n":"UNI 7070 Fe 510 C","Su":510,"Sy":355},{"n":"UNI 7070 Fe 510 D","Su":510,"Sy":355},{"n":"UNI 7070 Fe 490","Su":490,"Sy":295},{"n":"UNI 7070 Fe 590","Su":590,"Sy":335},{"n":"UNI 7070 Fe 690","Su":690,"Sy":360},{"n":"UNI 7382 Fe E 285 KW","Su":390,"Sy":285},{"n":"UNI 7382 Fe E 285 KT","Su":390,"Sy":285},{"n":"UNI 7382 Fe E 355 KG","Su":490,"Sy":355},{"n":"UNI 7382 Fe E 355 KW","Su":490,"Sy":355},{"n":"UNI 7382 Fe E 355 KT","Su":490,"Sy":355},{"n":"UNI 7382 Fe E 420 KG","Su":530,"Sy":420},{"n":"UNI 7382 Fe E 460 KG","Su":560,"Sy":460},{"n":"UNI 6900 X6Cr13","Su":400,"Sy":220},{"n":"UNI 6900 X5CrNi18 10","Su":500,"Sy":190},{"n":"UNI 6900 X2CrNi18 11","Su":460,"Sy":180},{"n":"UNI 6900 X2CrNiN18 11","Su":550,"Sy":270},{"n":"UNI 6900 X5CrNiMo17 12","Su":500,"Sy":200},{"n":"UNI 6900 X2CrNiMo17 12","Su":500,"Sy":200},{"n":"UNI 6900 X12CrNiMoN17 13","Su":580,"Sy":280},{"n":"UNI 6900 X2CrNiMo17 13","Su":500,"Sy":200},{"n":"UNI 6900 X5CrNiMo17 13","Su":500,"Sy":200},{"n":"UNI 6900 X2CrNiMo18 16","Su":500,"Sy":200},{"n":"UNI 6900 X6CrNiTi18 11","Su":500,"Sy":190},{"n":"UNI 6900 X6CrNiNb18 11","Su":510,"Sy":205},{"n":"UNI 6900 X6CrNiMoTi1712","Su":500,"Sy":200}]},
        {"std":"UNE","grades":[{"n":"UNE 36080 A 310","Su":310,"Sy":185},{"n":"UNE 36080 AE 235 B","Su":360,"Sy":235},{"n":"UNE 36080 AE 235 C","Su":360,"Sy":235},{"n":"UNE 36080 AE 235 D","Su":360,"Sy":235},{"n":"UNE 36080 AE 275 B","Su":430,"Sy":275},{"n":"UNE 36080 AE 275 C","Su":430,"Sy":275},{"n":"UNE 36080 AE 275 D","Su":430,"Sy":275},{"n":"UNE 36080 AE 355 B","Su":510,"Sy":355},{"n":"UNE 36080 AE 355 C","Su":510,"Sy":355},{"n":"UNE 36080 AE 355 D","Su":510,"Sy":355},{"n":"UNE 36080 A 490","Su":490,"Sy":295},{"n":"UNE 36080 A 590","Su":590,"Sy":335},{"n":"UNE 36080 A 690","Su":690,"Sy":360},{"n":"UNE 36081 AE 355 KG","Su":490,"Sy":355},{"n":"UNE 36081 AE 355 KT","Su":490,"Sy":355},{"n":"UNE 36087 A 37 RCI","Su":370,"Sy":235},{"n":"UNE 36087 A 42 RCI","Su":420,"Sy":265},{"n":"UNE 36087 A 47 RCI","Su":470,"Sy":295},{"n":"UNE 36087 A 52 RCI","Su":520,"Sy":355},{"n":"UNE 36087 16 Mo 3","Su":440,"Sy":275},{"n":"UNE 36087 14 CrMo 4 5","Su":450,"Sy":300},{"n":"UNE 36016 F-3504","Su":500,"Sy":190},{"n":"UNE 36016 F-3503","Su":460,"Sy":180},{"n":"UNE 36016 F-3541","Su":550,"Sy":270},{"n":"UNE 36016 F-3534","Su":500,"Sy":200},{"n":"UNE 36016 F-3533","Su":500,"Sy":200},{"n":"UNE 36016 F-3543","Su":580,"Sy":280},{"n":"UNE 36016 F-3539","Su":500,"Sy":200},{"n":"UNE 36016 F-3523","Su":500,"Sy":190},{"n":"UNE 36016 F-3524","Su":510,"Sy":205},{"n":"UNE 36016 F-3535","Su":500,"Sy":200}]},
        {"std":"SIS","grades":[{"n":"MNC 810E SS 13.00.00","Su":290,"Sy":185},{"n":"MNC 810E SS 13.11.00","Su":360,"Sy":235},{"n":"MNC 810E SS 13.12.00","Su":360,"Sy":235},{"n":"MNC 810E SS 14.12.00","Su":430,"Sy":275},{"n":"MNC 810E SS 14.14.00","Su":430,"Sy":275},{"n":"MNC 810E SS 14.14.01","Su":430,"Sy":275},{"n":"MNC 810E SS 21.32.01","Su":490,"Sy":355},{"n":"MNC 810E SS 21.34.01","Su":490,"Sy":355},{"n":"MNC 810E SS 21.35.01","Su":490,"Sy":355},{"n":"MNC 810E SS 26.42.00","Su":490,"Sy":355},{"n":"MNC 810E SS 21.42.01","Su":500,"Sy":380},{"n":"MNC 810E SS 21.44.01","Su":500,"Sy":380},{"n":"MNC 810E SS 21.45.01","Su":500,"Sy":380},{"n":"MNC 810E SS 26.52.00","Su":530,"Sy":420},{"n":"MNC 810E SS 26.54.11","Su":530,"Sy":420},{"n":"MNC 830E SS 13.30.01","Su":360,"Sy":255},{"n":"MNC 830E SS 13.31.01","Su":360,"Sy":255},{"n":"MNC 830E SS 14.30.01","Su":390,"Sy":285},{"n":"MNC 830E SS 14.31.01","Su":390,"Sy":285},{"n":"MNC 830E SS 14.32.01","Su":390,"Sy":285},{"n":"MNC 830E SS 21.01.01","Su":440,"Sy":315},{"n":"MNC 830E SS 21.02.01","Su":440,"Sy":315},{"n":"MNC 830E SS 21.06.01","Su":490,"Sy":355},{"n":"MNC 830E SS 21.07.01","Su":490,"Sy":355},{"n":"MNC 850E SS 15.50.00","Su":490,"Sy":295},{"n":"MNC 850E SS 16.50.00","Su":590,"Sy":335},{"n":"MNC 850E SS 16.55.00","Su":690,"Sy":360},{"n":"MNC 900E SIS 2301","Su":400,"Sy":220},{"n":"MNC 900E SIS 2332","Su":500,"Sy":190},{"n":"MNC 900E SIS 2333","Su":460,"Sy":180},{"n":"MNC 900E SIS 2371","Su":550,"Sy":270},{"n":"MNC 900E SIS 2347","Su":500,"Sy":200},{"n":"MNC 900E SIS 2348","Su":500,"Sy":200},{"n":"MNC 900E SIS 2375","Su":580,"Sy":280},{"n":"MNC 900E SIS 2353","Su":500,"Sy":200},{"n":"MNC 900E SIS 2343","Su":500,"Sy":200},{"n":"MNC 900E SIS 2367","Su":500,"Sy":200},{"n":"MNC 900E SIS 2337","Su":500,"Sy":190},{"n":"MNC 900E SIS 2338","Su":510,"Sy":205},{"n":"MNC 900E SIS 2350","Su":500,"Sy":200}]},
        {"std":"CSN","grades":[{"n":"11343.0","Su":330,"Sy":195},{"n":"11353.0","Su":340,"Sy":225},{"n":"11366.0","Su":350,"Sy":225},{"n":"11368.0","Su":350,"Sy":225},{"n":"11369.0","Su":350,"Sy":225},{"n":"11373.0","Su":360,"Sy":235},{"n":"11375.0","Su":360,"Sy":235},{"n":"11378.0","Su":360,"Sy":235},{"n":"11416.0","Su":400,"Sy":255},{"n":"11418.0","Su":400,"Sy":255},{"n":"11419.0","Su":400,"Sy":255},{"n":"11423.0","Su":410,"Sy":255},{"n":"11425.0","Su":410,"Sy":255},{"n":"11428.0","Su":410,"Sy":255},{"n":"11443.0","Su":430,"Sy":285},{"n":"11448.0","Su":430,"Sy":285},{"n":"11453.0","Su":440,"Sy":265},{"n":"11474.0","Su":470,"Sy":290},{"n":"11478.0","Su":460,"Sy":285},{"n":"11483.0","Su":470,"Sy":350},{"n":"11500.0","Su":490,"Sy":300},{"n":"11503.0","Su":490,"Sy":340},{"n":"11523.0","Su":510,"Sy":345},{"n":"11600.0","Su":590,"Sy":340},{"n":"11700.0","Su":690,"Sy":360},{"n":"13030.0","Su":460,"Sy":285},{"n":"13123.0","Su":490,"Sy":305},{"n":"15020.0","Su":450,"Sy":285},{"n":"15223.0","Su":510,"Sy":345},{"n":"16328.0","Su":530,"Sy":420},{"n":"16229.0","Su":560,"Sy":460},{"n":"17020.0","Su":400,"Sy":220},{"n":"17240.0","Su":500,"Sy":190},{"n":"17249.0","Su":460,"Sy":180},{"n":"17346.0","Su":500,"Sy":200},{"n":"17349.0","Su":500,"Sy":200},{"n":"17350.0","Su":500,"Sy":200},{"n":"17352.0","Su":500,"Sy":200},{"n":"17248.0","Su":500,"Sy":190},{"n":"17348.0","Su":500,"Sy":200}]},
        {"std":"ISO","grades":[{"n":"ISO 630:1995 E 185","Su":300,"Sy":185},{"n":"ISO 630:1995 E 235 A","Su":340,"Sy":235},{"n":"ISO 630:1995 E 235 B","Su":340,"Sy":235},{"n":"ISO 630:1995 E 235 C","Su":340,"Sy":235},{"n":"ISO 630:1995 E 235 D","Su":340,"Sy":235},{"n":"ISO 630:1995 E 275 A","Su":410,"Sy":275},{"n":"ISO 630:1995 E 275 B","Su":410,"Sy":275},{"n":"ISO 630:1995 E 275 C","Su":410,"Sy":275},{"n":"ISO 630:1995 E 275 D","Su":410,"Sy":275},{"n":"ISO 630:1995 E 355 C","Su":490,"Sy":355},{"n":"ISO 630:1995 E 355 D","Su":490,"Sy":355},{"n":"ISO 9327-4:1999 P 28","Su":390,"Sy":285},{"n":"ISO 9327-4:1999 PH 28","Su":390,"Sy":285},{"n":"ISO 9327-4:1999 PL 28","Su":390,"Sy":275},{"n":"ISO 9327-4:1999 P 35","Su":490,"Sy":355},{"n":"ISO 9327-4:1999 PH 35","Su":490,"Sy":355},{"n":"ISO 9327-4:1999 PL 35","Su":490,"Sy":325},{"n":"ISO 9327-4:1999 PLH 35","Su":490,"Sy":325},{"n":"ISO 9327-4:1999 P 42","Su":540,"Sy":420},{"n":"ISO 9327-4:1999 PH 42","Su":540,"Sy":420},{"n":"ISO 9327-4:1999 PL 42","Su":540,"Sy":400},{"n":"ISO 9327-4:1999 PLH 42","Su":540,"Sy":400},{"n":"ISO 9328-2:1991 P 235","Su":360,"Sy":235},{"n":"ISO 9328-2:1991 PH 235","Su":360,"Sy":235},{"n":"ISO 9328-2:1991 P 265","Su":410,"Sy":265},{"n":"ISO 9328-2:1991 PH 265","Su":410,"Sy":265},{"n":"ISO 9328-2:1991 P 290","Su":460,"Sy":290},{"n":"ISO 9328-2:1991 PH 290","Su":460,"Sy":290},{"n":"ISO 9328-2:1991 P 315","Su":490,"Sy":315},{"n":"ISO 9328-2:1991 PH 315","Su":490,"Sy":315},{"n":"ISO 9328-2:1991 P 355","Su":510,"Sy":355},{"n":"ISO 9328-2:1991 PH 355","Su":510,"Sy":355},{"n":"ISO 9328-2:1991 16 Mo 3","Su":450,"Sy":280},{"n":"ISO 9328-4:1991 P 315 TN","Su":440,"Sy":315},{"n":"ISO 9328-4:1991 PH 315 TN","Su":440,"Sy":315},{"n":"ISO 9328-4:1991 PL 315 TN","Su":440,"Sy":315},{"n":"ISO 9328-4:1991 P 255 TN","Su":360,"Sy":255},{"n":"ISO 9328-4:1991 PH 255 TN","Su":360,"Sy":255},{"n":"ISO 9328-4:1991 PL 255 TN","Su":360,"Sy":255},{"n":"ISO 9328-4:1991 P 285 TN","Su":390,"Sy":285},{"n":"ISO 9328-4:1991 PH 285 TN","Su":390,"Sy":285},{"n":"ISO 9328-4:1991 PL 285 TN","Su":390,"Sy":285},{"n":"ISO 9328-4:1991 P 355 TN","Su":490,"Sy":355},{"n":"ISO 9328-4:1991 PH 355 TN","Su":490,"Sy":355},{"n":"ISO 9328-4:1991 PL 355 TN","Su":490,"Sy":355},{"n":"ISO 9328-4:1991 PLH 355 TN","Su":490,"Sy":355}]},
        {"std":"Other","grades":[{"n":"CSA G40.21-04 230 G","Su":360,"Sy":230},{"n":"CSA G40.21-04 260 W","Su":410,"Sy":260},{"n":"CSA G40.21-04 260 WT","Su":410,"Sy":260},{"n":"CSA G40.21-04 300 W","Su":450,"Sy":300},{"n":"CSA G40.21-04 300 WT","Su":450,"Sy":300},{"n":"CSA G40.21-04 350 W","Su":450,"Sy":350},{"n":"CSA G40.21-04 350 WT","Su":480,"Sy":350},{"n":"CSA G40.21-04 380 W","Su":480,"Sy":380},{"n":"CSA G40.21-04 400 W","Su":520,"Sy":400},{"n":"CSA G40.21-04 400 WT","Su":520,"Sy":400},{"n":"CSA G40.21-04 350 R","Su":480,"Sy":350},{"n":"CSA G40.21-04 350 A","Su":480,"Sy":350},{"n":"CSA G40.21-04 350 AT","Su":480,"Sy":350},{"n":"CSA G40.21-04 400 A","Su":520,"Sy":400},{"n":"CSA G40.21-04 400 AT","Su":520,"Sy":400},{"n":"CSA G40.21-04 480 A","Su":590,"Sy":480},{"n":"CSA G40.21-04 480 AT","Su":590,"Sy":480},{"n":"CSA G40.21-04 550 A","Su":620,"Sy":550},{"n":"CSA G40.21-04 550 AT","Su":620,"Sy":550},{"n":"NBN 629 D 37-1","Su":370,"Sy":235},{"n":"NBN 629 D 42-1","Su":420,"Sy":265},{"n":"NBN 629 D 47-1","Su":470,"Sy":295},{"n":"NBN 629 D 52-1","Su":520,"Sy":355},{"n":"NBN 21101 A 320","Su":320,"Sy":195},{"n":"NBN 21101 AE 235 B","Su":360,"Sy":235},{"n":"NBN 21101 AE 235 C","Su":360,"Sy":235},{"n":"NBN 21101 AE 235 D","Su":360,"Sy":235},{"n":"NBN 21101 AE 295 B","Su":430,"Sy":295},{"n":"NBN 21101 AE 295 C","Su":430,"Sy":295},{"n":"NBN 21101 AE 295 D","Su":430,"Sy":295},{"n":"NBN 21101 AE 295 DD","Su":430,"Sy":295},{"n":"NBN 21101 AE 355 B","Su":510,"Sy":355},{"n":"NBN 21101 AE 355 C","Su":510,"Sy":355},{"n":"NBN 21101 AE 355 D","Su":510,"Sy":355},{"n":"NBN 21101 AE 355 DD","Su":510,"Sy":355},{"n":"NBN A21201 A 490","Su":490,"Sy":295},{"n":"NBN A21201 A 590","Su":590,"Sy":335},{"n":"NBN A21201 A 690","Su":690,"Sy":360},{"n":"NP 1729 Fe 310-0","Su":310,"Sy":185},{"n":"NP 1729 Fe 360-B","Su":360,"Sy":235},{"n":"NP 1729 Fe 360-C","Su":360,"Sy":235},{"n":"NP 1729 Fe 360-D","Su":360,"Sy":235},{"n":"NP 1729 Fe 430-B","Su":430,"Sy":275},{"n":"NP 1729 Fe 430-C","Su":430,"Sy":275},{"n":"NP 1729 Fe 430-D","Su":430,"Sy":275},{"n":"NP 1729 Fe 510-B","Su":510,"Sy":355},{"n":"NP 1729 Fe 510-C","Su":510,"Sy":355},{"n":"NP 1729 Fe 510-D","Su":510,"Sy":355},{"n":"NP 1729 Fe 510-DD","Su":510,"Sy":355},{"n":"NP 1729 Fe 490-2","Su":490,"Sy":295},{"n":"NP 1729 Fe 590-2","Su":590,"Sy":335},{"n":"NP 1729 Fe 690-2","Su":690,"Sy":360},{"n":"NS 12120","Su":290,"Sy":185},{"n":"NS 12123","Su":360,"Sy":235},{"n":"NS 12124","Su":360,"Sy":235},{"n":"NS 12142","Su":430,"Sy":275},{"n":"NS 12143","Su":430,"Sy":275},{"n":"NS 12153","Su":490,"Sy":355},{"n":"ON M3116 St 320","Su":320,"Sy":195},{"n":"ON M3116 RSt 360 B","Su":360,"Sy":235},{"n":"ON M3116 St 360 C","Su":360,"Sy":235},{"n":"ON M3116 St 360 CE","Su":360,"Sy":235},{"n":"ON M3116 St 360 D","Su":360,"Sy":235},{"n":"ON M3116 St 430 B","Su":430,"Sy":275},{"n":"ON M3116 St 430 C","Su":430,"Sy":275},{"n":"ON M3116 St 430 CE","Su":430,"Sy":275},{"n":"ON M3116 St 430 D","Su":430,"Sy":275},{"n":"ON M3116 St 510 C","Su":510,"Sy":355},{"n":"ON M3116 St 510 D","Su":510,"Sy":355},{"n":"ON M3116 St 490","Su":490,"Sy":295},{"n":"ON M3116 St 590","Su":590,"Sy":335},{"n":"ON M3116 St 690","Su":690,"Sy":360}]}
    ]
    };
    if (typeof module === 'object' && module.exports) { module.exports = { DATA: DATA }; } else { root.WELD_DATA = { DATA: DATA }; }
})(this);

/* ── Calculation ── strength of welded joints: butt welds, fillet weld groups in lap joints and on beams welded to a base,
   plug and slot welds, and spot welds. The stress in a weld group comes from the elastic method: forces spread evenly over
   the throat area, and a turning or bending moment shared out by the distance from the centroid of the throats. Three ways
   of judging the stress: against the yield strength, with conversion coefficients for each kind of weld and load, or
   against an allowed stress. Everything is in SI: mm, N, N·m (moments from the page), MPa. */
(function (root, factory) {
    var W = root.WELD_DATA;
    var api = factory(W);
    if (typeof module === 'object' && module.exports) { module.exports = api; } else { root.WELD = api; }
})(this, function (W) {
    'use strict';
    var DATA = W.DATA, PI = Math.PI, NM = 1000, CM4 = 1e4;
    var pow = Math.pow, sqrt = Math.sqrt, max = Math.max, min = Math.min, abs = Math.abs, sin = Math.sin, cos = Math.cos;

    /* The settings: conversion coefficients of each kind of weld and load (used by the coefficients method), and how the
       allowed stress method combines normal and shear stress. */
    var OPT = { butTen: 0.85, butShear: 0.7, filAcross: 0.75, filAlong: 0.65, plug: 0.65, spotShear: 0.65, spotTen: 0.5, butK: 3, filK: 1, along: true };

    /* ── Second moments of the throats of a weld group about its centroid ──
       a is the throat; the other sizes depend on the shape. inner: the welds lie inside the outline (a hollow section
       welded from within) rather than outside it. Returns { Ix, Iy }. */
    function moments(shape, a, d1, d2, d3, d4, inner) {
        var Ix = 0, Iy = 0, yc, xr, gap, web;
        switch (shape) {
        case 'line':                                   /* one weld of length d1 */
            Ix = a * pow(d1, 3) / 12; Iy = d1 * pow(a, 3) / 12; break;
        case 'angle':                                  /* an upright weld d1 and a level weld d2 meeting at a corner */
            xr = angleX(a, d1, d2); yc = angleY(a, d1, d2);
            Ix = a * pow(d1, 3) / 12 + a * d1 * pow(d1 / 2 - yc, 2) + d2 * pow(a, 3) / 12 + a * d2 * pow(a / 2 + yc, 2);
            Iy = a * pow(d2, 3) / 12 + a * d2 * pow(d2 / 2 - xr, 2) + d1 * pow(a, 3) / 12 + a * d1 * pow(a / 2 + xr, 2); break;
        case 'channel':                                /* two upright welds d1 joined by a level weld d2 */
            yc = channelY(a, d1, d2);
            Ix = 2 * (a * pow(d1, 3) / 12 + a * d1 * pow(d1 / 2 - yc, 2)) + d2 * pow(a, 3) / 12 + a * d2 * pow(a / 2 + yc, 2);
            Iy = 2 * (d1 * pow(a, 3) / 12 + a * d1 * pow(a / 2 + d2 / 2, 2)) + a * pow(d2, 3) / 12; break;
        case 'pair':                                   /* two parallel welds d1 long, d2 apart */
            Ix = a * pow(d1, 3) / 6; Iy = d1 * (pow(d2 + 2 * a, 3) - pow(d2, 3)) / 12; break;
        case 'box':                                    /* a rectangle d1 high and d2 wide, welded all round */
            if (inner) {
                a = min(a, d1 / 2, d2 / 2);
                Ix = d2 * pow(d1, 3) / 12 - (d2 - 2 * a) * pow(d1 - 2 * a, 3) / 12; Iy = d1 * pow(d2, 3) / 12 - (d1 - 2 * a) * pow(d2 - 2 * a, 3) / 12;
            } else {
                Ix = a * pow(d1, 3) / 6 + d2 * (pow(d1 + 2 * a, 3) - pow(d1, 3)) / 12; Iy = a * pow(d2, 3) / 6 + d1 * (pow(d2 + 2 * a, 3) - pow(d2, 3)) / 12;
            } break;
        case 'ring':                                   /* a circle of diameter d1 */
            if (inner) { a = min(a, d1 / 2); Ix = PI * (pow(d1, 4) - pow(d1 - 2 * a, 4)) / 64; }
            else { Ix = PI * (pow(d1 + 2 * a, 4) - pow(d1, 4)) / 64; }
            Iy = Ix; break;
        case 'slot':                                   /* a slot d1 long overall and d2 wide, with round ends */
            var st = max(0, d1 - d2), od, id;
            if (inner) { a = min(a, d2 / 2); od = d2; id = d2 - 2 * a; }
            else { od = d2 + 2 * a; id = d2; }
            Ix = PI * (pow(od, 4) - pow(id, 4)) / 64 + st * (pow(od, 3) - pow(id, 3)) / 6 + PI * st * st * (od * od - id * id) / 16 + a * pow(st, 3) / 6;
            Iy = PI * (pow(od, 4) - pow(id, 4)) / 64 + st * (pow(od, 3) - pow(id, 3)) / 12; break;
        case 'tee':                                    /* a T: flange weld d2 across the top, two web welds down a web d4 thick, flange d3 thick, d1 high */
            d3 = min(d3, d1); web = d1 - d3; yc = teeY(a, d1, d2, d3);
            Ix = a * pow(web, 3) / 6 + 2 * a * web * pow((d1 + d3) / 2 - yc, 2) + d2 * pow(a, 3) / 12 + d2 * a * pow(a / 2 + yc, 2);
            Iy = a * pow(d2, 3) / 12 + web * pow(a, 3) / 6 + web * a * pow(d4 + a, 2) / 2; break;
        case 'teeAll':                                 /* the same T welded all round */
            gap = max(0, d2 - d4 - 2 * a); d3 = min(d3, d1); yc = teeAllY(a, d1, d2, d3, d4);
            Ix = a * pow(d1, 3) / 6 + 2 * a * d1 * pow(d1 / 2 - yc, 2) + d2 * pow(a, 3) / 12 + a * d2 * pow(a / 2 + yc, 2)
                + gap * pow(a, 3) / 12 + a * gap * pow(yc - d3 - a / 2, 2) + d4 * pow(a, 3) / 12 + a * d4 * pow(d1 + a / 2 - yc, 2);
            Iy = a * pow(d2, 3) / 12 + a * pow(d4, 3) / 12 + (d1 - d3) * pow(a, 3) / 6 + (d1 - d3) * a * pow(d4 + a, 2) / 2
                + a * pow(gap, 3) / 48 + a * gap * pow(d2 + d4 + 2 * a, 2) / 16 + d3 * pow(a, 3) / 6 + d3 * a * pow(d2 + a, 2) / 2; break;
        case 'ibeam':                                  /* an I: both outer flange faces and the web, d1 high, d2 wide, flanges d3, web d4 */
            d3 = min(d3, d1 / 2); d4 = min(d4, d2); web = d1 - 2 * d3;
            Ix = a * pow(web, 3) / 6 + d2 * pow(a, 3) / 6 + d2 * a * pow(d1 + a, 2) / 2;
            Iy = a * pow(d2, 3) / 6 + web * pow(a, 3) / 6 + web * a * pow(d4 + a, 2) / 2; break;
        case 'ibeamAll':                               /* the same I welded all round */
            d3 = min(d3, d1 / 2); d4 = min(d4, d2);
            gap = max(0, d2 - d4 - 2 * a); var rise = max(0, d1 - 2 * d3 - a), web2 = max(0, d1 - 2 * d3);
            Ix = a * pow(d1, 3) / 6 + d2 * pow(a, 3) / 6 + d2 * a * pow(d1 + a, 2) / 2 + gap * pow(a, 3) / 6 + a * gap * rise * rise / 2;
            Iy = a * pow(d2, 3) / 6 + web2 * pow(a, 3) / 6 + a * web2 * pow(d4 + a, 2) / 2 + d3 * pow(a, 3) / 3 + a * d3 * pow(d2 + a, 2)
                + a * pow(gap, 3) / 24 + a * gap * pow(d2 + d4 + 2 * a, 2) / 8; break;
        case 'cross':                                  /* a cross: the edges of its arms, d1 high and d2 wide, arms d3 and d4 thick */
            d3 = min(d3, d1); d4 = min(d4, d2); gap = max(0, d2 - d4 - 2 * a);
            Ix = a * pow(d1 - d3, 3) / 24 + (d1 - d3) * a * pow(d1 + d3, 2) / 8 + gap * pow(a, 3) / 6 + gap * a * pow(d3 + a, 2) / 2;
            Iy = (d1 - d3) * pow(a, 3) / 6 + (d1 - d3) * a * pow(d4 + a, 2) / 2 + a * pow(gap, 3) / 24 + gap * a * pow(d2 + d4 + 2 * a, 2) / 8; break;
        case 'crossAll':                               /* the same cross welded all round */
            d3 = min(d3, d1); d4 = min(d4, d2); gap = max(0, d2 - d4 - 2 * a);
            Ix = a * pow(d1, 3) / 6 + gap * pow(a, 3) / 6 + gap * a * pow(d3 + a, 2) / 2 + d4 * pow(a, 3) / 6 + d4 * a * pow(d1 + a, 2) / 2;
            Iy = (d1 - d3) * pow(a, 3) / 6 + (d1 - d3) * a * pow(d4 + a, 2) / 2 + a * pow(gap, 3) / 24 + gap * a * pow(d2 + d4 + 2 * a, 2) / 8
                + a * pow(d4, 3) / 6 + d3 * pow(a, 3) / 6 + d3 * a * pow(d2 + a, 2) / 2; break;
        default:
            return null;
        }
        return { Ix: Ix, Iy: Iy };
    }
    /* centroids: of an angle from the outside of its corner, of a channel and of the Ts from the outside of the weld across them */
    function angleX(a, d1, d2) { return (d2 * d2 - a * d1) / (2 * d1 + 2 * d2); }
    function angleY(a, d1, d2) { return (d1 * d1 - a * d2) / (2 * d1 + 2 * d2); }
    function channelY(a, d1, d2) { return (d1 * d1 - a * d2 / 2) / (2 * d1 + d2); }
    function teeY(a, d1, d2, d3) { d3 = min(d3, d1); return (d1 * d1 - d2 * a / 2 - d3 * d3) / (2 * (d1 - d3) + d2); }
    function teeAllY(a, d1, d2, d3, d4) {
        var gap = max(0, d2 - d4 - 2 * a); d3 = min(d3, d1);
        return (d1 * d1 + d4 * (d1 + a / 2) + gap * (d3 + a / 2) - d2 * a / 2) / (2 * d1 + 2 * d2 - 2 * a);
    }

    /* ── The highest stress round the curved part of a weld ──
       The stress varies smoothly round a round end, so it is found by stepping round a quarter circle and narrowing in on
       the largest value. pt(angle) gives the point's x and y from the centroid. */
    function aroundQuarter(stress, pt, start, first) {
        var lo = 0, hi = PI / 2, best = start, at = 7, step, ang = [], k, i;
        if (first > best) { best = first; at = 1; }
        for (i = 0; i < 3; i++) {
            step = (hi - lo) / 6; ang[1] = lo; ang[7] = hi;
            for (k = 2; k <= 6; k++) {
                ang[k] = ang[k - 1] + step;
                var p = pt(ang[k]), s = stress(p[0], p[1]);
                if (s > best) { best = s; at = k; }
            }
            at = min(6, max(2, at));
            lo = ang[at - 1]; hi = ang[at + 1];
        }
        return best;
    }
    /* the end of a slot in a lap joint: in-plane shear from the forces and from the turning moment Mt, the round end centred
       yEnd from the centroid with radius r; searched by bisecting the angle while the stress still rises */
    function slotEndLap(yEnd, r, Mt, start, tx, ty, coef) {
        function s(x, y) { return coef * sqrt(pow(tx + Mt * y, 2) + pow(ty + Mt * x, 2)); }
        if (yEnd <= 0) { return coef * (sqrt(tx * tx + ty * ty) + Mt * r); }
        var A = [0, 0, 0, 0, 0, PI / 2], S = [0, 0, 0, 0, 0, start], best = start, n = 0, step = 0.4;
        A[1] = 0; S[1] = s(r, yEnd); if (S[1] > best) { best = S[1]; }
        while (n < 7 && step > 0.03) {
            step = (A[5] - A[1]) / 4; n++;
            var from = 1, to = 5;
            for (var k = 2; k <= 4; k++) {
                A[k] = A[k - 1] + step;
                S[k] = s(r * cos(A[k]), yEnd + r * sin(A[k]));
                if (S[k] > best) { best = S[k]; }
                if (S[k] <= S[k - 1]) { if (k > 3) { from = k - 2; } to = k; break; }
                else if (k === 4) { from = S[4] <= S[5] ? 4 : 3; }
            }
            A[1] = A[from]; S[1] = S[from]; A[5] = A[to]; S[5] = S[to];
        }
        return best;
    }
    /* the stress at a point of a weld on a beam: normal stress from the axial force and bending, shear from the shear
       force and the torque, each over its coefficient */
    function beamPointStress(sz, ty, Mb, Mt, kf, aA, aL, kn) {
        return function (x, y) { return sqrt(kn * pow((sz + Mb * y) / aA, 2) + kf / (aL * aL) * (pow(Mt * y, 2) + pow(ty + Mt * x, 2))); };
    }

    /* ── Helpers for the sizes a weld really works with ── */
    function cut(len, a, ends, on) { return on ? max(min(a, len), len - ends * a) : len; }          /* less a throat at each end */
    function cutT(len, a, flange, on) { return on ? max(min(flange + a, len), len - a) : len; }      /* a web weld that stops at a flange */
    function num(x) { return typeof x === 'number' && isFinite(x) ? x : NaN; }
    function out(key, value) { var o = DATA.outputs[key]; return { key: key, name: o.name, sym: o.sym, value: value }; }
    /* which stress a result is: comparison stress in the coefficients and allowed stress methods, otherwise normal, shear or
       the two together (equivalent) */
    function stressKind(m, normal, shear) { return m !== 1 ? 'comparison' : normal && shear ? 'equivalent' : shear ? 'shear' : 'normal'; }
    function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
    function byName(t, list, values) {                                 /* a joint's sizes or loads by symbol */
        var o = {}; t[list].forEach(function (key, i) { var d = DATA[list][key]; o[d.sym] = values[i]; }); return o;
    }
    function loadsOn(t, inp) {                                         /* the loads by symbol, with the ones switched off set to 0 */
        var o = {};
        t.loads.forEach(function (key, i) { var d = DATA.loads[key], v = inp.loads[i], on = inp.on ? inp.on[i] !== false : true; o[d.sym] = d.design && !on ? 0 : v; o['_' + d.sym] = v; });
        return o;
    }

    /* ── Butt welds ── */
    function butt(t, inp, o) {
        var z = byName(t, 'sizes', inp.sizes), L = loadsOn(t, inp), m = inp.method, eff = !!inp.eff;
        var s = z.s, g = { Le: 1, Aw: 1, Zw1: 1, Zw2: 1, ZwT: 1 }, sN = 0, tPar = 0, tPerp = 0;
        if (t.id === 1 || t.id === 3) {                                /* plates end to end, and a beam on a base plate */
            g.Le = max(min(s, z.L), z.L - 2 * s * eff); g.Aw = s * g.Le; g.Zw1 = s * g.Le * g.Le / 6;
            if (t.id === 1) {
                g.Zw2 = s * s * g.Le / 6; g.ZwT = s * s * g.Le * g.Le / (3 * g.Le + 1.8 * s);
                sN = L.Fn / g.Aw + L.M1 * NM / g.Zw1 + L.M2 * NM / g.Zw2; tPar = L.Ft / g.Aw; tPerp = L.T * NM / g.ZwT;
            } else {
                sN = L.Fz / g.Aw + (L.M * NM + L.Fy * L.e) / g.Zw1; tPar = L.Fy / g.Aw;
            }
        } else if (t.id === 2) {                                       /* an oblique weld: its length along the slope */
            var d = PI * z.delta / 180;
            g.Le = max(min(s, z.L), z.L / cos(d) - 2 * s * eff); g.Aw = s * g.Le;
            sN = L._F * cos(d) / g.Aw; tPar = L._F * sin(d) / g.Aw;       /* the one load is always on */
        } else {                                                       /* tubes: the full wall, d the bore */
            g.Le = z.D - 2 * s; g.Aw = PI * (z.D * z.D - g.Le * g.Le) / 4;
            g.Zw1 = PI * pow(z.D, 3) * (1 - pow(g.Le / z.D, 4)) / 32; g.ZwT = 2 * g.Zw1;
            if (t.id === 4) { sN = L.Fz / g.Aw + L.M * NM / g.Zw1; }
            tPerp = L.T * NM / g.ZwT;
        }
        var a1 = m === 2 ? o.butTen : 1, a2 = m === 2 ? o.butShear : 1;
        if (t.id === 5) {
            /* round the tube the torque shears along the wall everywhere, and the side force by its elastic shear flow, nought at the top and
               bottom and kV times the mean at the sides, where the two point the same way on one side. The bending is the other way round */
            var Ro = z.D / 2, Ri = g.Le / 2, s0 = L.Fz / g.Aw, sM = L.Fy * L.e / g.Zw1, tm = L.Fy / g.Aw, k5 = m === 3 ? o.butK : 3, top = -1, q, lo, hi, i;
            g.kV = 4 / 3 * (Ro * Ro + Ro * Ri + Ri * Ri) / (Ro * Ro + Ri * Ri); g.tMean = tm;
            var at = function (x) { return pow((abs(s0) + abs(sM) * cos(x)) / a1, 2) + k5 * pow((abs(tPerp) + g.kV * abs(tm) * sin(x)) / a2, 2); };
            for (i = 0; i <= 90; i++) { if (at(PI * i / 180) > top) { top = at(PI * i / 180); q = PI * i / 180; } }
            lo = max(0, q - PI / 180); hi = min(PI / 2, q + PI / 180);
            for (i = 0; i < 60; i++) { var u = lo + (hi - lo) / 3, w = hi - (hi - lo) / 3; if (at(u) < at(w)) { lo = u; } else { hi = w; } }
            q = at((lo + hi) / 2) > at(q) ? (lo + hi) / 2 : q;
            sN = abs(s0) + abs(sM) * cos(q); tPar = g.kV * abs(tm) * sin(q); g.at = q * 180 / PI;
        }
        /* the same yield criterion whatever the mix of stresses, so shear on its own counts √3 times against the yield strength.
           Only the allowed stress method can count it once, for an allowed stress given in shear */
        var k = m === 3 ? o.butK : 3, shear = tPar > 0 || tPerp > 0;
        /* the shear of the force and that of the torque run along the weld in the same line, so they add up on one side of it */
        var value = sqrt(pow(sN / a1, 2) + k * pow((abs(tPerp) + abs(tPar)) / a2, 2));
        return { stresses: [out(stressKind(m, sN > 0 || shear, shear), value)], worst: value, geom: g, comp: { sN: sN, tPar: tPar, tPerp: tPerp } };
    }

    /* ── Plug and slot welds in a lap joint: shear over the bottom of the holes and round their sides ── */
    function plug(t, inp, o) {
        var z = byName(t, 'sizes', inp.sizes), L = loadsOn(t, inp), m = inp.method, n = z.i, c = m === 2 ? o.plug : 1, Awb, Awp;
        if (t.id === 1) { Awb = n * PI * z.d * z.d / 4; Awp = n * z.s * PI * z.d; }
        else { var st = max(0, z.L - z.d); Awb = n * (st * z.d + PI * z.d * z.d / 4); Awp = n * z.s * (2 * st + PI * z.d); }
        /* the basic method compares with the yield strength in tension, which shear reaches at 1 ÷ √3 of it */
        var kv = m === 1 ? sqrt(3) : 1, sb = kv * L._F / (c * Awb), sp = kv * L._F / (c * Awp);
        return { stresses: [out(m === 1 ? 'plugEquivalent' : m === 2 ? 'plugComparison' : 'plugShear', sb), out(m === 1 ? 'plugEdgeEquivalent' : m === 2 ? 'plugEdgeComparison' : 'plugEdgeShear', sp)], worst: max(sb, sp), geom: { Awb: Awb, Awp: Awp }, comp: {} };
    }

    /* ── Spot welds: shear (or tension) over the weld nuggets, and shear round them through the sheet ── */
    function spot(t, inp, o) {
        var z = byName(t, 'sizes', inp.sizes), L = loadsOn(t, inp), m = inp.method, n = z.i;
        var planes = t.id === 2 ? 2 : 1, c = m === 2 ? (t.id === 3 ? o.spotTen : o.spotShear) : 1, F = t.id === 3 ? L._Fn : L._Fs;
        /* the nuggets of three sheets share the force over two shear planes, but all of it passes through the edges of the nuggets in the sheet in the middle */
        var Awa = planes * n * PI * z.d * z.d / 4, Awc = n * z.s * PI * z.d, kv = m === 1 ? sqrt(3) : 1, sa = (t.id === 3 ? 1 : kv) * F / (c * Awa), sc = kv * F / (c * Awc);
        var ka = m === 2 ? 'spotComparison' : t.id === 3 ? 'spotTension' : m === 1 ? 'spotEquivalent' : 'spotShear', kc = m === 1 ? 'spotEdgeEquivalent' : m === 2 ? 'spotEdgeComparison' : 'spotEdgeShear';
        return { stresses: [out(ka, sa), out(kc, sc)], worst: max(sa, sc), geom: { Awa: Awa, Awc: Awc }, comp: {} };
    }

    /* ── Fillet weld groups in a lap joint ──
       Each type gives: e, the sizes the welds really work with [a, d1, d2, d3, d4]; L, the total length of throat (so that
       the throat area is a L), and Lx, Ly, the lengths of the welds along x and along y; G, the centroid from the corner the
       drawing measures from, as gx, gy; xG, yG, where G lies from the point that e, X and Y are measured from; shape and
       ord, for the polar moment of inertia; pts, the points checked, each [x, y, kind] from G, kind 1 a weld across x,
       2 a weld along x, 3 a corner of two welds, 4 a curved or unknown weld; and map, which point each reported stress is. */
    function lapType(id, z, eff, inner) {
        var a = z.a, H = z.H, B = z.B, T = {}, e, gx, gy, q;
        function P(x, y, k) { return [x, y, k]; }
        var NONE = P(0, 0, 0);
        switch (id) {
        case 1: case 2:                                                /* one weld, across or along the load */
            e = [a, cut(z.L, a, 2, eff), 0, 0, 0];
            T = { L: e[1], Lx: e[1], Ly: e[1], shape: 'line', ord: [0, 1], absM: true, map: [1] };
            if (id === 1) { T.gx = a / 2; T.gy = z.L / 2; T.pts = [P(0, e[1] / 2, 1)]; T.xG = -T.gx; T.yG = T.gy; }
            else { T.gx = z.L / 2; T.gy = a / 2; T.pts = [P(e[1] / 2, 0, 2)]; T.xG = T.gx; T.yG = -T.gy; }
            break;
        case 3: case 4: case 5: case 6:                                /* two welds meeting at a corner */
            e = [a, cut(H, a, 1, eff), cut(B, a, 1, eff), 0, 0];
            gx = angleX(a, e[1], e[2]); gy = angleY(a, e[1], e[2]);
            T = { L: e[1] + e[2], Lx: e[2], Ly: e[1], gx: gx, gy: gy, shape: 'angle', ord: [0, 1, 2] };
            var tip = P(e[2] - gx, gy, 2), top = P(gx, e[1] - gy, 1), corner = P(gx, gy, 3);
            if (id === 3) { T.pts = [tip, NONE, top, corner]; T.map = [3, 4, 1]; T.xG = gx; T.yG = gy; }
            if (id === 4) { T.pts = [corner, top, NONE, tip]; T.map = [4, 1, 2]; T.xG = B - gx; T.yG = gy; }
            if (id === 5) { T.pts = [NONE, tip, corner, top]; T.map = [4, 3, 2]; T.xG = gx; T.yG = H - gy; }
            if (id === 6) { T.pts = [top, corner, tip, NONE]; T.map = [3, 2, 1]; T.xG = B - gx; T.yG = H - gy; }
            break;
        case 7: case 8:                                                /* two parallel welds */
            if (id === 7) { e = [a, cut(H, a, 2, eff), B, 0, 0]; T = { L: 2 * e[1], ord: [0, 1, 2], pts: [P(e[2] / 2, e[1] / 2, 1)] }; }
            else { e = [a, H, cut(B, a, 2, eff), 0, 0]; T = { L: 2 * e[2], ord: [0, 2, 1], pts: [P(e[2] / 2, e[1] / 2, 2)] }; }
            T.Lx = T.Ly = T.L; T.gx = B / 2; T.gy = H / 2; T.shape = 'pair'; T.absM = true; T.map = [1]; T.xG = T.gx; T.yG = T.gy;
            break;
        case 9: case 10:                                               /* three welds, open on the right or the left */
            e = [a, H, cut(B, a, 1, eff), 0, 0];
            gx = channelY(a, e[2], e[1]); gy = H / 2;
            T = { L: e[1] + 2 * e[2], Lx: 2 * e[2], Ly: e[1], gx: gx, gy: gy, shape: 'channel', ord: [0, 2, 1], map: [4, 1, 2, 3], yG: gy };
            var end = P(e[2] - gx, gy, 2), back = P(gx, gy, 3);
            if (id === 9) { T.pts = [end, end, back, back]; T.xG = gx; } else { T.pts = [back, back, end, end]; T.xG = B - gx; }
            break;
        case 11: case 12:                                              /* three welds, open at the top or the bottom */
            e = [a, cut(H, a, 1, eff), B, 0, 0];
            gx = B / 2; gy = channelY(a, e[1], e[2]);
            T = { L: 2 * e[1] + e[2], Lx: e[2], Ly: 2 * e[1], gx: gx, gy: gy, shape: 'channel', ord: [0, 1, 2], map: [4, 1, 2, 3], xG: gx };
            var leg = P(gx, e[1] - gy, 1), base = P(gx, gy, 3);
            if (id === 11) { T.pts = [leg, base, base, leg]; T.yG = H - gy; } else { T.pts = [base, leg, leg, base]; T.yG = gy; }
            break;
        case 13:                                                       /* a rectangle welded all round */
            e = [a, H, B, 0, min(H / 2, B / 2)];
            var solid = inner && e[4] <= a;
            T.L = inner ? (solid ? e[1] * e[2] / a : 2 * (e[1] + e[2] - 2 * a)) : 2 * (e[1] + e[2]);
            T.Lx = solid ? T.L : 2 * e[2]; T.Ly = solid ? T.L : 2 * e[1];
            T.gx = B / 2; T.gy = H / 2; T.shape = 'box'; T.ord = [0, 1, 2]; T.pts = [P(e[2] / 2, e[1] / 2, 3)]; T.absM = true; T.map = [1]; T.xG = T.gx; T.yG = T.gy;
            break;
        case 14:                                                       /* a circle */
            e = [a, z.D, 0, inner ? z.D : z.D + 2 * a, inner ? max(0, z.D - 2 * a) : z.D];
            T.L = PI * (e[3] * e[3] - e[4] * e[4]) / (4 * a); T.Lx = T.Ly = T.L / (e[4] > 0 ? 2 : 1);
            T.gx = T.gy = 0; T.shape = 'ring'; T.ord = [0, 1]; T.pts = [NONE]; T.absM = true; T.map = [1]; T.xG = 0; T.yG = 0; T.special = 'ring';
            break;
        case 15: case 16:                                              /* a slot, upright or lying */
            var up = id === 15, w = up ? B : H;
            e = [a, H, B, inner ? w : w + 2 * a, inner ? max(0, w - 2 * a) : w];
            var round = PI * (e[3] * e[3] - e[4] * e[4]) / (4 * a) / (e[4] > 0 ? 2 : 1), hollow = e[4] > 0;
            if (up) { T.Lx = round; T.Ly = max(0, e[1] - e[2]) * (hollow ? 2 : e[2] / a) + round; T.L = T.Ly + (hollow ? T.Lx : 0); T.ord = [0, 1, 2]; T.pts = [P(0, max(e[1], e[2]) / 2, 4)]; }
            else { T.Ly = round; T.Lx = max(0, e[2] - e[1]) * (hollow ? 2 : e[1] / a) + round; T.L = T.Lx + (hollow ? T.Ly : 0); T.ord = [0, 2, 1]; T.pts = [P(max(e[1], e[2]) / 2, 0, 4)]; }
            T.gx = T.gy = 0; T.shape = 'slot'; T.absM = true; T.map = [1]; T.xG = 0; T.yG = 0; T.special = up ? 'slotUp' : 'slotLying';
            break;
        case 17: case 18:                                              /* any shape, from its area and polar moment */
            var r = id === 17 ? z.rmax : z.ri, phi = z.phi;
            if (id === 18) { phi = phi > 270 ? 360 - phi : phi > 180 ? phi - 180 : phi > 90 ? 180 - phi : phi; }
            phi = PI * phi / 180;
            e = [z.A, z.J * CM4, r, phi, 0];
            T = { L: 1, Lx: 1, Ly: 1, gx: 0, gy: 0, shape: null, ord: [1], xG: 0, yG: 0 };
            q = P(r * cos(phi), r * sin(phi), 4);
            if (id === 17) { T.pts = [q]; T.absM = true; T.map = [1]; }
            else { T.pts = [q, q, q, q]; T.map = [z.phi > 270 ? 2 : z.phi > 180 ? 3 : z.phi > 90 ? 4 : 1]; }
            break;
        case 19: case 20:                                              /* a T, flange across the top (19) or the bottom (20) */
            e = [a, cutT(H, a, z.t, eff), cut(B, a, 2, eff), min(z.t, H), min(z.s, B)];
            gx = B / 2; gy = teeY(a, e[1], e[2], e[3]);
            T = { Lx: e[2], Ly: 2 * (e[1] - e[3]), gx: gx, gy: gy, shape: 'tee', ord: [0, 1, 2, 3, 4], map: [4, 1, 2, 3], xG: gx, noFx: true };
            T.L = T.Lx + T.Ly;
            var fl = P(e[2] / 2, gy, 2), wb = P(e[4] / 2, e[1] - gy, 1);
            if (id === 19) { T.pts = [fl, wb, wb, fl]; T.yG = gy; } else { T.pts = [wb, fl, fl, wb]; T.yG = H - gy; }
            break;
        case 21: case 22:                                              /* a T on its side, flange on the left (21) or the right (22) */
            e = [a, cut(H, a, 2, eff), cutT(B, a, z.t, eff), min(z.t, B), min(z.s, H)];
            gx = teeY(a, e[2], e[1], e[3]); gy = H / 2;
            T = { Lx: 2 * (e[2] - e[3]), Ly: e[1], gx: gx, gy: gy, shape: 'tee', ord: [0, 2, 1, 3, 4], map: [4, 1, 2, 3], yG: gy };
            T.L = T.Lx + T.Ly;
            var wb2 = P(e[2] - gx, e[4] / 2, 2), fl2 = P(gx, e[1] / 2, 1);
            if (id === 21) { T.pts = [wb2, wb2, fl2, fl2]; T.xG = gx; } else { T.pts = [fl2, fl2, wb2, wb2]; T.xG = B - gx; }
            break;
        case 23: case 24:                                              /* a T welded all round, upright */
            e = [a, H, B, min(z.t, H), min(z.s, B)];
            gx = B / 2; gy = teeAllY(a, e[1], e[2], e[3], e[4]);
            T = { L: 2 * (e[1] + max(0, e[2] - a)), Lx: 2 * e[2], Ly: 2 * e[1], gx: gx, gy: gy, shape: 'teeAll', ord: [0, 1, 2, 3, 4], map: [4, 1, 2, 3], xG: gx, noFx: true };
            var fl3 = P(e[2] / 2, gy, 3), wb3 = P(e[4] / 2, e[1] - gy, 3);
            if (id === 23) { T.pts = [fl3, wb3, wb3, fl3]; T.yG = gy; } else { T.pts = [wb3, fl3, fl3, wb3]; T.yG = H - gy; }
            break;
        case 25: case 26:                                              /* a T welded all round, on its side */
            e = [a, H, B, min(z.t, B), min(z.s, H)];
            gx = teeAllY(a, e[2], e[1], e[3], e[4]); gy = H / 2;
            T = { L: 2 * (e[1] + max(0, e[2] - a)), Lx: 2 * e[2], Ly: 2 * e[1], gx: gx, gy: gy, shape: 'teeAll', ord: [0, 2, 1, 3, 4], map: [4, 1, 2, 3], yG: gy };
            var wb4 = P(e[2] - gx, e[4] / 2, 3), fl4 = P(gx, e[1] / 2, 3);
            if (id === 25) { T.pts = [wb4, wb4, fl4, fl4]; T.xG = gx; } else { T.pts = [fl4, fl4, wb4, wb4]; T.xG = B - gx; }
            break;
        case 27: case 28:                                              /* an I or an H: outer flange faces and the web */
            if (id === 27) {
                e = [a, H, cut(B, a, 2, eff), min(z.t, H / 2), min(z.s, B)];
                T = { L: 2 * ((e[1] - 2 * e[3]) + e[2]), Lx: 2 * e[2], Ly: 2 * (e[1] - 2 * e[3]), ord: [0, 1, 2, 3, 4], pts: [P(e[2] / 2, e[1] / 2, 2)] };
            } else {
                e = [a, cut(H, a, 2, eff), B, min(z.t, B / 2), min(z.s, H)];
                T = { L: 2 * ((e[2] - 2 * e[3]) + e[1]), Lx: 2 * (e[2] - 2 * e[3]), Ly: 2 * e[1], ord: [0, 2, 1, 3, 4], pts: [P(e[2] / 2, e[1] / 2, 1)] };
            }
            T.gx = B / 2; T.gy = H / 2; T.shape = 'ibeam'; T.absM = true; T.map = [1]; T.xG = T.gx; T.yG = T.gy;
            break;
        case 29: case 30:                                              /* an I or an H welded all round */
            if (id === 29) {
                e = [a, H, B, min(z.t, H / 2), min(z.s, B)];
                T = { L: 2 * ((e[1] + e[2]) + max(0, e[2] - e[4] - 2 * a) * min(a, e[1] / 2 - e[3]) / a),
                    Lx: 2 * (e[2] + max(0, e[2] - e[4]) * min(a, e[1] / 2 - e[3]) / a), Ly: 2 * e[1], ord: [0, 1, 2, 3, 4] };
            } else {
                e = [a, H, B, min(z.t, B / 2), min(z.s, H)];
                T = { L: 2 * ((e[1] + e[2]) + max(0, e[1] - e[4] - 2 * a) * min(a, e[2] / 2 - e[3]) / a),
                    Lx: 2 * e[2], Ly: 2 * (e[1] + max(0, e[1] - e[4]) * min(a, e[2] / 2 - e[3]) / a), ord: [0, 2, 1, 3, 4] };
            }
            T.gx = B / 2; T.gy = H / 2; T.shape = 'ibeamAll'; T.pts = [P(e[2] / 2, e[1] / 2, 3)]; T.absM = true; T.map = [1]; T.xG = T.gx; T.yG = T.gy;
            break;
        case 31: case 32:                                              /* a cross: the edges of its arms, or all round */
            if (id === 31) { e = [a, eff ? max(min(z.t + 2 * a, H), H - 2 * a) : H, eff ? max(min(z.s + 2 * a, B), B - 2 * a) : B, min(z.t, H), min(z.s, B)]; T = { Lx: 2 * (e[2] - e[4]), Ly: 2 * (e[1] - e[3]), shape: 'cross', special: 'crossEdges' }; }
            else { e = [a, H, B, min(z.t, H), min(z.s, B)]; T = { Lx: 2 * e[2], Ly: 2 * e[1], shape: 'crossAll', special: 'crossAll' }; }
            T.L = max(0, T.Lx + T.Ly - 4 * a); T.gx = T.gy = 0; T.ord = [0, 1, 2, 3, 4]; T.pts = [P(e[4] / 2, e[1] / 2, id === 31 ? 1 : 3)];
            T.absM = true; T.map = [1]; T.xG = 0; T.yG = 0;
            break;
        case 33:                                                       /* the end of a plate: a weld across, two along and two at an angle */
            var phi3 = PI * z.phi / 180;
            e = [a, z.L1, eff ? max(min(a, z.L2), z.L2 - (z.L1 === 0 ? a : 0) - (z.L3 === 0 ? a : 0)) : z.L2, cut(z.L3, a, 1, eff), phi3];
            T = { L: e[1] + 2 * (e[2] + e[3]), Lx: 2 * (e[2] * cos(phi3) + e[3]), Ly: 1 / a, gx: 0, gy: 0, shape: null, ord: null, pts: [P(0, 0, 3)],
                absM: true, map: [1], xG: 0, yG: 0, special: 'plateEnd', axial: true };
            break;
        case 34: case 35:                                              /* an angle bar on a gusset: heel and toe welds */
            e = [a, cut(z.L1, a, 2, eff), cut(z.L2, a, 2, eff), z.B, min(z.e, z.B)];
            T = { L: 1, Lx: 1, Ly: 1, gx: 0, gy: 0, shape: null, ord: null, pts: [NONE], map: [1, 2], xG: 0, yG: 0, special: id === 34 ? 'angleBar' : 'angleBarShort', axial: true };
            break;
        default:                                                       /* any weld group carrying only an axial force */
            e = [z.A, 0, 0, 0, 0];
            T = { L: 1, Lx: 1, Ly: 1, gx: 0, gy: 0, shape: null, ord: null, pts: [P(0, 0, 4)], absM: true, map: [1], xG: 0, yG: 0, axial: true };
        }
        T.e = e;
        while (T.pts.length < 4) { T.pts.push(NONE); }
        return T;
    }
    function polar(T, inner) {                                         /* the polar moment of inertia of the throats about G */
        if (!T.ord) { return 1; }
        var d = [0, 1, 2, 3, 4].map(function (i) { return i < T.ord.length ? T.e[T.ord[i]] : 1; });
        if (!T.shape) { return d[0]; }
        var m = moments(T.shape, d[0], d[1], d[2], d[3], d[4], inner);
        return m.Ix + m.Iy;
    }

    /* the stresses of a lap joint weld group */
    function lap(t, inp, o) {
        var z = byName(t, 'sizes', inp.sizes), L = loadsOn(t, inp), m = inp.method, T = lapType(t.id, z, !!inp.eff, !!inp.inner), e = T.e;
        var half = inp.dbl ? 2 : 1, d = PI * (L._delta || 0) / 180;
        var Fx = T.axial ? L._Fx / half : (T.noFx ? 0 : L.Fx / half), Fy = T.axial ? 0 : L.Fy / half, F = T.axial ? 0 : L.F / half;
        var FxT = Fx + F * cos(d), FyT = Fy + F * sin(d);
        var along = m === 3 && o.along, Aw = e[0] * T.L, Awx = along ? e[0] * T.Lx : Aw, Awy = along ? e[0] * T.Ly : Aw;
        var tx = FxT / Awx, ty = FyT / Awy;
        var armF = ((L._X || 0) - T.xG) * sin(d) - ((L._Y || 0) - T.yG) * cos(d);
        var M = T.axial ? 0 : L.M * NM / half + Fy * ((L._e || 0) - T.xG) + F * armF;
        if (T.absM) { M = abs(M); }
        var J = polar(T, !!inp.inner);
        var across = m === 2 ? o.filAcross : 1, alongC = m === 2 ? o.filAlong : 1, kf = m === 1 ? 3 : m === 3 ? o.filK : 1, kb = m === 1 ? 3 : 1;   /* basic: the whole stress on the throat counts as shear, √3 times against the yield strength */
        var PAIR = [null, [across, alongC], [alongC, across], [across, across], [alongC, alongC]], SIGN = [null, [1, 1], [-1, 1], [-1, -1], [1, -1]];
        function at(r) {                                               /* the stress at point r, with that point's signs */
            var p = T.pts[r - 1], k = p[2]; if (!k) { return 0; }
            var s = SIGN[r], c = PAIR[k];
            return sqrt(kf * (pow((tx + s[0] * M * p[1] / J) / c[0], 2) + pow((ty + s[1] * M * p[0] / J) / c[1], 2)));
        }
        var first = at(1), coef = sqrt(kf) / alongC, vals;
        switch (T.special) {
        case 'ring': vals = [coef * (M * e[1] / (2 * J) + sqrt(tx * tx + ty * ty))]; break;
        case 'slotUp': vals = [J > 0 ? slotEndLap((e[1] - e[2]) / 2, e[2] / 2, M / J, first, tx, ty, coef) : first]; break;
        case 'slotLying': vals = [J > 0 ? slotEndLap((e[2] - e[1]) / 2, e[1] / 2, M / J, first, ty, tx, coef) : first]; break;
        case 'crossEdges': vals = [max(first, sqrt(kf * (pow((tx + M * e[3] / (2 * J)) / alongC, 2) + pow((ty + M * e[2] / (2 * J)) / across, 2))))]; break;
        case 'crossAll': vals = [max(first, sqrt(kf * (pow((tx + M * e[3] / (2 * J)) / across, 2) + pow((ty + M * e[2] / (2 * J)) / across, 2))))]; break;
        case 'plateEnd':
            vals = [m === 2 ? FxT / (e[0] * (across * e[1] + 2 * alongC * e[3] + 2 * e[2] / sqrt(pow(sin(e[4]) / across, 2) + pow(cos(e[4]) / alongC, 2)))) : first]; break;
        case 'angleBar': case 'angleBarShort':                         /* the force shared between heel and toe welds by the lever rule */
            var heel = FxT * (e[3] - e[4]) / e[3], toe = FxT * e[4] / e[3], short = T.special === 'angleBarShort';
            var Z = short ? e[0] * (2 * pow(e[1], 3) - pow(max(0, e[1] - 2 * e[2]), 3)) / 12 : e[0] * (pow(e[1], 3) + pow(e[2], 3)) / 12;
            vals = [sqrt(kf * pow(heel / (e[0] * e[1] * alongC), 2) + kb * pow(FxT * e[4] * e[1] / (2 * Z * across), 2)),
                short ? sqrt(kf * pow(toe / (2 * e[0] * e[2] * alongC), 2) + kb * pow(FxT * e[4] * e[1] / (2 * Z * across), 2))
                    : sqrt(kf * pow(toe / (e[0] * e[2] * alongC), 2) + kb * pow(FxT * e[4] * e[2] / (2 * Z * across), 2))];
            break;
        default: vals = T.map.map(at);
        }
        var kind = m === 1 ? 'Equivalent' : 'Comparison', keys;
        if (t.id === 18) { keys = ['pt' + kind]; }
        else if (t.id === 34 || t.id === 35) { keys = ['heel' + (m === 1 ? 'Equivalent' : 'Comparison'), 'toe' + (m === 1 ? 'Equivalent' : 'Comparison')]; }
        else if (T.map.length > 1) { keys = T.map.map(function (x, i) { return 'p' + (i + 1) + kind; }); }
        else { keys = [kind.toLowerCase()]; }
        return { stresses: vals.map(function (v, i) { return out(keys[i], v); }), worst: Math.max.apply(null, vals), eff: e, xG: T.xG, yG: T.yG,
            geom: { a: e[0], Aw: Aw, Awx: Awx, Awy: Awy, J: J, Gx: T.gx, Gy: T.gy }, comp: { Fx: FxT, Fy: FyT, tx: tx, ty: ty, M: M } };
    }

    /* ── Fillet welds of a beam welded to a base: bending about the x axis of the weld group, torque about the beam ──
       As the lap joint types, with gy the centroid down from the top of the beam, axis the axis of bending (x, or y for
       a shape drawn on its side), and pts the one or two points checked, the second below G. */
    function beamType(id, z, eff) {
        var a = z.a, H = z.H, B = z.B, T = {}, e, gy;
        function P(x, y, k) { return [x, y, k]; }
        switch (id) {
        case 1: e = [a, cut(z.L, a, 2, eff), 0, 0, 0]; T = { L: e[1], Lx: e[1], Ly: e[1], gy: z.L / 2, shape: 'line', ord: [0, 1], pts: [P(0, e[1] / 2, 1)], absM: true }; break;
        case 2: e = [a, cut(H, a, 2, eff), B, 0, 0]; T = { L: 2 * e[1], gy: H / 2, shape: 'pair', ord: [0, 1, 2], pts: [P(e[2] / 2, e[1] / 2, 1)], absM: true }; T.Lx = T.Ly = T.L; break;
        case 3: e = [a, H, cut(B, a, 2, eff), 0, 0]; T = { L: 2 * e[2], gy: H / 2, shape: 'pair', axis: 'y', ord: [0, 2, 1], pts: [P(e[2] / 2, e[1] / 2, 2)], absM: true }; T.Lx = T.Ly = T.L; break;
        case 4: case 5:
            e = [a, cut(H, a, 1, eff), B, 0, 0]; gy = channelY(a, e[1], e[2]);
            T = { L: 2 * e[1] + e[2], Lx: e[2], Ly: 2 * e[1], gy: gy, shape: 'channel', ord: [0, 1, 2] };
            var bt = P(e[2] / 2, gy, 3), lg = P(e[2] / 2, e[1] - gy, 1);
            if (id === 4) { T.pts = [bt, lg]; T.yG = gy; } else { T.pts = [lg, bt]; T.yG = H - gy; }
            break;
        case 6: e = [a, H, B, 0, 0]; T = { L: 2 * (e[1] + e[2]), Lx: 2 * e[2], Ly: 2 * e[1], gy: H / 2, shape: 'box', ord: [0, 1, 2], pts: [P(e[2] / 2, e[1] / 2, 3)], absM: true }; break;
        case 7:
            e = [a, z.D, 0, 0, 0]; T = { L: PI * (pow(e[1] + 2 * a, 2) - e[1] * e[1]) / (4 * a), gy: z.D / 2, shape: 'ring', ord: [0, 1, 2], pts: [P(0, e[1] / 2, 4), P(e[1] / 2, 0, 4)], n: 1, absM: true, special: 'tube' };
            T.Lx = T.Ly = T.L / 2; break;
        case 8: case 9:
            e = [a, H, B, 0, 0];
            var end8 = PI * (pow((id === 8 ? e[2] : e[1]) + 2 * a, 2) - pow(id === 8 ? e[2] : e[1], 2)) / (8 * a);
            if (id === 8) { T = { Lx: end8, Ly: 2 * max(0, e[1] - e[2]) + end8, ord: [0, 1, 2], pts: [P(0, max(e[1], e[2]) / 2, 4)], special: 'slotUp' }; }
            else { T = { Ly: end8, Lx: 2 * max(0, e[2] - e[1]) + end8, axis: 'y', ord: [0, 2, 1], pts: [P(max(0, e[2] - e[1]) / 2, e[1] / 2, 4), P(max(e[1], e[2]) / 2, 0, 4)], n: 1, special: 'slotLying' }; }
            T.L = T.Lx + T.Ly; T.gy = max(H, B) / 2; T.shape = 'slot'; T.absM = true;
            break;
        case 10: case 11:
            e = [a, cutT(H, a, z.t, eff), cut(B, a, 2, eff), min(z.t, H), min(z.s, B)]; gy = teeY(a, e[1], e[2], e[3]);
            T = { Lx: e[2], Ly: 2 * (e[1] - e[3]), gy: gy, shape: 'tee', ord: [0, 1, 2, 3, 4] }; T.L = T.Lx + T.Ly;
            var fl = P(e[2] / 2, gy, 2), wb = P(e[4] / 2, e[1] - gy, 1);
            if (id === 10) { T.pts = [fl, wb]; T.yG = gy; } else { T.pts = [wb, fl]; T.yG = H - gy; }
            break;
        case 12: case 13:
            e = [a, H, B, min(z.t, H), min(z.s, B)]; gy = teeAllY(a, e[1], e[2], e[3], e[4]);
            T = { L: 2 * (e[1] + max(0, e[2] - a)), Lx: 2 * e[2], Ly: 2 * e[1], gy: gy, shape: 'teeAll', ord: [0, 1, 2, 3, 4] };
            var fl2 = P(e[2] / 2, gy, 3), wb2 = P(e[4] / 2, e[1] - gy, 3);
            if (id === 12) { T.pts = [fl2, wb2]; T.yG = gy; } else { T.pts = [wb2, fl2]; T.yG = H - gy; }
            break;
        case 14: e = [a, H, cut(B, a, 2, eff), min(z.t, H / 2), min(z.s, B)];
            T = { L: 2 * ((e[1] - 2 * e[3]) + e[2]), Lx: 2 * e[2], Ly: 2 * (e[1] - 2 * e[3]), gy: H / 2, shape: 'ibeam', ord: [0, 1, 2, 3, 4], pts: [P(e[2] / 2, e[1] / 2, 2)], absM: true }; break;
        case 15: e = [a, H, B, min(z.t, H / 2), min(z.s, B)];
            T = { L: 2 * ((e[1] + e[2]) + max(0, e[2] - e[4] - 2 * a) * min(a, e[1] / 2 - e[3]) / a), Lx: 2 * (e[2] + max(0, e[2] - e[4]) * min(a, e[1] / 2 - e[3]) / a), Ly: 2 * e[1],
                gy: H / 2, shape: 'ibeamAll', ord: [0, 1, 2, 3, 4], pts: [P(e[2] / 2, e[1] / 2, 3)], absM: true }; break;
        case 16: e = [a, cut(H, a, 2, eff), B, min(z.t, B / 2), min(z.s, H)];
            T = { L: 2 * ((e[2] - 2 * e[3]) + e[1]), Lx: 2 * (e[2] - 2 * e[3]), Ly: 2 * e[1], gy: H / 2, shape: 'ibeam', axis: 'y', ord: [0, 2, 1, 3, 4], pts: [P(e[2] / 2, e[1] / 2, 1)], absM: true }; break;
        case 17: e = [a, H, B, min(z.t, B / 2), min(z.s, H)];
            T = { L: 2 * ((e[1] + e[2]) + max(0, e[1] - e[4] - 2 * a) * min(a, e[2] / 2 - e[3]) / a), Lx: 2 * e[2], Ly: 2 * (e[1] + max(0, e[1] - e[4]) * min(a, e[2] / 2 - e[3]) / a),
                gy: H / 2, shape: 'ibeamAll', axis: 'y', ord: [0, 2, 1, 3, 4], pts: [P(e[2] / 2, e[1] / 2, 3)], absM: true }; break;
        case 18: case 19:
            if (id === 18) { e = [a, eff ? max(min(z.t + 2 * a, H), H - 2 * a) : H, eff ? max(min(z.s + 2 * a, B), B - 2 * a) : B, min(z.t, H), min(z.s, B)]; T = { Lx: 2 * (e[2] - e[4]), Ly: 2 * (e[1] - e[3]), shape: 'cross', special: 'crossEdges' }; }
            else { e = [a, H, B, min(z.t, H), min(z.s, B)]; T = { Lx: 2 * e[2], Ly: 2 * e[1], shape: 'crossAll', special: 'crossAll' }; }
            T.L = max(0, T.Lx + T.Ly - 4 * a); T.gy = H / 2; T.ord = [0, 1, 2, 3, 4]; T.pts = [P(e[4] / 2, e[1] / 2, id === 18 ? 1 : 3)]; T.absM = true;
            break;
        case 20: case 21:
            e = [a, cut(H, a, 1, eff), cut(B, a, 1, eff), 0, 0]; gy = angleY(a, e[1], e[2]);
            T = { L: e[1] + e[2], Lx: e[2], Ly: e[1], gy: gy, shape: 'angle', ord: [0, 1, 2] };
            T.pts = id === 20 ? [P(0, gy, 2), P(0, e[1] - gy, 1)] : [P(0, e[1] - gy, 1), P(0, gy, 2)];
            break;
        case 22: e = [a, H, cut(B, a, 1, eff), 0, 0]; T = { L: e[1] + 2 * e[2], Lx: 2 * e[2], Ly: e[1], gy: H / 2, shape: 'channel', axis: 'y', ord: [0, 2, 1], pts: [P(0, e[1] / 2, 2)], absM: true }; break;
        case 23: e = [a, cut(H, a, 2, eff), cutT(B, a, z.t, eff), min(z.t, B), min(z.s, H)];
            T = { Lx: 2 * (e[2] - e[3]), Ly: e[1], gy: H / 2, shape: 'tee', axis: 'y', ord: [0, 2, 1, 3, 4], pts: [P(0, e[1] / 2, 1)], absM: true }; T.L = T.Lx + T.Ly; break;
        case 24: e = [a, H, B, min(z.t, B), min(z.s, H)];
            T = { L: 2 * (e[1] + max(0, e[2] - a)), Lx: 2 * e[2], Ly: 2 * e[1], gy: H / 2, shape: 'teeAll', axis: 'y', ord: [0, 2, 1, 3, 4], pts: [P(0, e[1] / 2, 3)], absM: true }; break;
        case 25: e = [z.A, z.Ix * CM4, z.H1, z.H2, 0]; T = { L: 1, Lx: 1, Ly: 1, gy: z.H1, shape: null, ord: [1], pts: [P(0, e[2], 3), P(0, e[3], 3)] }; break;
        default: e = [z.A, z.Ix * CM4, z.H, 0, 0]; T = { L: 1, Lx: 1, Ly: 1, gy: z.H / 2, shape: null, ord: [1], pts: [P(0, e[2] / 2, 3)], absM: true };
        }
        T.e = e;
        if (T.yG === undefined) { T.yG = T.gy; }
        if (!T.n) { T.n = T.pts.length; }
        return T;
    }
    function bending(T) {                                              /* Ix about the axis of bending, and J */
        var d = [0, 1, 2, 3, 4].map(function (i) { return i < T.ord.length ? T.e[T.ord[i]] : 1; });
        if (!T.shape) { return { I: d[0], J: d[0] }; }
        var m = moments(T.shape, d[0], d[1], d[2], d[3], d[4], false);
        return { I: T.axis === 'y' ? m.Iy : m.Ix, J: m.Ix + m.Iy };
    }
    function beam(t, inp, o) {
        var z = byName(t, 'sizes', inp.sizes), L = loadsOn(t, inp), m = inp.method, T = beamType(t.id, z, !!inp.eff), e = T.e;
        var d = PI * (L._delta || 0) / 180, Fz = L.Fz || 0, Fy = L.Fy || 0, F = L.F || 0;
        var FzT = Fz + F * cos(d), FyT = Fy + F * sin(d);
        var along = m === 3 && o.along, Aw = e[0] * T.L, Awy = along ? e[0] * T.Ly : Aw;
        var sz = FzT / Aw, ty = FyT / Awy;
        var Mb = (L.M || 0) * NM + Fy * (L._e || 0) + F * ((L._Z || 0) * sin(d) - ((L._Y || 0) - T.yG) * cos(d)), Mt = (L.T || 0) * NM;
        if (T.absM) { Mb = abs(Mb); }
        var IJ = bending(T), I = IJ.I, J = IJ.J;
        var across = m === 2 ? o.filAcross : 1, alongC = m === 2 ? o.filAlong : 1, kf = m === 1 ? 3 : m === 3 ? o.filK : 1, kn = m === 1 ? 3 : 1;
        var PAIR = [[1, 1], [across, alongC], [alongC, across], [across, across], [alongC, alongC]];
        function at(r) {                                               /* point 1 above G, point 2 below it; negative in compression */
            var p = T.pts[r - 1]; if (!p || !p[2]) { return 0; }
            var c = PAIR[p[2]], n = sz + (r === 1 ? 1 : -1) * Mb * p[1] / I;
            return (n < 0 ? -1 : 1) * sqrt(kn * pow(n / across, 2) + kf * (pow(Mt * p[1] / J / c[0], 2) + pow((ty + Mt * p[0] / J) / c[1], 2)));
        }
        var s1 = at(1), s2 = at(2), vals;
        var curve = beamPointStress(sz, ty, Mb / I, Mt / J, kf, across, alongC, kn);
        switch (T.special) {
        case 'tube': vals = [Mt === 0 || FyT === 0 ? s1 : Mb === 0 ? s2 : aroundQuarter(curve, function (q) { return [e[1] / 2 * cos(q), e[1] / 2 * sin(q)]; }, s1, s2)]; break;
        case 'slotUp':
            var yE = max(0, e[1] - e[2]) / 2, rE = e[2] / 2;
            vals = [Mt === 0 || FyT === 0 ? s1 : aroundQuarter(curve, function (q) { return [rE * cos(q), yE + rE * sin(q)]; }, s1, curve(rE, yE))]; break;
        case 'slotLying':
            var xE = max(0, e[2] - e[1]) / 2, rL = e[1] / 2;
            vals = [Mt === 0 ? s1 : Mb === 0 ? s2 : aroundQuarter(curve, function (q) { return [xE + rL * cos(q), rL * sin(q)]; }, s1, s2)]; break;
        case 'crossEdges': case 'crossAll':
            vals = [max(s1, sqrt(kn * pow((sz + Mb * e[3] / (2 * I)) / across, 2) + kf * (pow(Mt * e[3] / (2 * J * alongC), 2) + pow((ty + Mt * e[2] / (2 * J)) / across, 2))))]; break;
        default: vals = T.n > 1 ? [s1, s2] : [s1];
        }
        var kind = m === 1 ? 'equivalent' : 'comparison', keys = vals.length > 1 ? ['top' + cap(kind), 'bottom' + cap(kind)] : [kind];
        var pos = !!inp.pos, worst = max(pos ? vals[0] : abs(vals[0]), vals.length > 1 ? (pos ? vals[1] : abs(vals[1])) : 0);
        return { stresses: vals.map(function (v, i) { return out(keys[i], v); }), worst: worst, eff: e, xG: 0, yG: T.yG,
            geom: { a: e[0], Aw: Aw, Iw: I, J: J, Gy: T.gy }, comp: { sz: sz, ty: ty, M: Mb, T: Mt } };
    }

    /* ── The page's view of the calculation ──
       inp: method 1 basic, 2 conversion coefficients, 3 allowed stress; Sy the yield strength (MPa); FS the safety factor wanted;
       Sa the allowed stress (method 3); type, the number of the type within its kind; sizes and loads in the type's order;
       on, which loads apply; eff, cut a throat off each weld end; inner, welds inside a hollow outline; dbl, the joint is
       one of two alike that share the loads; pos, the parts bear on each other so a weld in compression is left out;
       opt, the settings of OPT. */
    /* sizes that cannot belong to one part: the reason, or '' */
    function misfit(ch, id, z) {
        if (ch === 'butt') { return id >= 4 && !(z.D > 2 * z.s) ? 'The tube wall must be less than half the outside diameter.' : ''; }
        if (ch === 'plug') { return id === 2 && z.L < z.d * (1 - 1e-9) ? 'The overall length of a slot must be at least its width. At the same length and width it is a circular plug.' : ''; }
        if (ch !== 'lap' && ch !== 'beam') { return ''; }
        var lap = ch === 'lap', H = z.H, B = z.B, e = 1 - 1e-9;
        function one(list) { return list.indexOf(id) >= 0; }
        if (one(lap ? [15] : [8])) { return H < B * e ? 'The height of an upright slot must be at least its width. At the same height and width it is a circle.' : ''; }
        if (one(lap ? [16] : [9])) { return B < H * e ? 'The width of a lying slot must be at least its height. At the same height and width it is a circle.' : ''; }
        if (one(lap ? [19, 20, 23, 24] : [10, 11, 12, 13])) { return z.t >= H ? 'The flange must be thinner than the height of the section.' : z.s > B ? 'The web must not be thicker than the width of the section.' : ''; }
        if (one(lap ? [21, 22, 25, 26] : [23, 24])) { return z.t >= B ? 'The flange must be thinner than the width of the section.' : z.s > H ? 'The web must not be thicker than the height of the section.' : ''; }
        if (one(lap ? [27, 29] : [14, 15])) { return 2 * z.t >= H ? 'The two flanges must be thinner than the height of the section.' : z.s > B ? 'The web must not be thicker than the width of the section.' : ''; }
        if (one(lap ? [28, 30] : [16, 17])) { return 2 * z.t >= B ? 'The two flanges must be thinner than the width of the section.' : z.s > H ? 'The web must not be thicker than the height of the section.' : ''; }
        if (one(lap ? [31, 32] : [18, 19])) { return z.t > H || z.s > B ? 'The arms must not be thicker than the section.' : ''; }
        return '';
    }
    var KIND = { butt: butt, lap: lap, beam: beam, plug: plug, spot: spot };
    function options(inp) { var o = {}, k; for (k in OPT) { o[k] = inp.opt && k in inp.opt ? inp.opt[k] : OPT[k]; } return o; }
    function calc(ch, inp) {
        var t = DATA.types[ch][inp.type - 1], o = options(inp), no = misfit(ch, t.id, byName(t, 'sizes', inp.sizes));
        if (no) { return { ch: ch, type: t, bad: no, safety: NaN, ok: false, stresses: [], geom: {}, comp: {}, required: inp.FS }; }
        var r = KIND[ch](t, inp, o);
        var Sa = inp.method === 3 ? inp.Sa : Math.round(inp.Sy / inp.FS * 100) / 100;
        var R = { ch: ch, type: t, Sa: Sa, required: inp.FS, geom: r.geom, comp: r.comp, stresses: r.stresses };
        if (r.eff) { R.eff = r.eff; }
        R.strength = inp.method === 3 ? Sa : inp.Sy;                  /* what the stress is compared with */
        R.safety = R.strength / r.worst;
        R.stress = R.strength / R.safety;                              /* the stress that sets the safety factor */
        R.stresses.forEach(function (s) {
            s.left = ch === 'beam' && !!inp.pos && s.value < 0;            /* a weld in compression, left out when the parts bear on each other */
            s.safety = s.left ? Infinity : R.strength / abs(s.value);
        });
        R.ok = R.safety >= inp.FS;
        R.factor = R.safety / inp.FS;                                  /* the loads (forces and moments) could all be multiplied by this */
        return R;
    }
    /* Where G is, measured from the point that X and Y (or Z and Y) are measured from, with y downwards; null for a joint
       without a point force F at an angle */
    function centroid(ch, inp) {
        if (ch !== 'lap' && ch !== 'beam') { return null; }
        var t = DATA.types[ch][inp.type - 1];
        if (!t.loads.some(function (key) { return DATA.loads[key].sym === 'delta'; })) { return null; }
        var r = KIND[ch](t, inp, options(inp));
        return { x: ch === 'lap' ? r.xG : 0, y: r.yG };
    }
    /* The smallest value of one size that passes, found by halving the interval (the safety factor rises with the size) */
    function smallest(ch, inp, idx, lo, hi) {
        function ok(x) { var q = JSON.parse(JSON.stringify(inp)); q.sizes[idx] = x; var r = calc(ch, q); return isFinite(r.safety) && r.safety >= inp.FS; }
        if (!ok(hi)) { return null; }
        if (ok(lo)) { return lo; }
        for (var n = 0; n < 60 && hi - lo > Math.max(1e-6, hi * 1e-6); n++) { var mid = (lo + hi) / 2; if (ok(mid)) { hi = mid; } else { lo = mid; } }
        return hi;
    }

    /* ── Fillet weld strength of EN 1993-1-8:2005, 4.5.3.3 ── the design shear strength fvw,d = fu / (√3 βw γM2) of a steel
       from its name and tensile strength Su: βw from Table 4.1, 1 for a steel that is not in it, γM2 = 1.25. It is
       for loads with their load factors in; f / LOADF, with the 1.5 of EN 1990 for variable loads, for loads without. */
    var BW = { 235: 0.8, 275: 0.85, 355: 0.9, 420: 1, 460: 1 }, GM2 = 1.25, LOADF = 1.5;
    function filletStrength(name, Su) {
        var m = /^EN (?:10025|10210|10219|10113)\S* S(235|275|355|420|460)/.exec(name), bw = m ? BW[m[1]] : 1;
        return { bw: bw, listed: !!m, f: Su / (sqrt(3) * bw * GM2), f0: Su / (sqrt(3) * bw * GM2 * LOADF) };
    }

    return { DATA: DATA, OPT: OPT, filletStrength: filletStrength, calc: calc, centroid: centroid, smallest: smallest, moments: moments };
});

/* ── Drawings ── drawings for the weld pages: the joint to scale with its welds, sizes, loads and the points
   checked, and a second view (a section through the weld, or the side view of a beam welded to a base).
   Shapes are built in mm with the origin at the top left and y downwards, then scaled to fit. Shared code: calc-core.js. */
(function () {
    'use strict';
    var C = window.CORE, PI = Math.PI;
    function f(v) { v = +v; return isFinite(v) ? +v.toFixed(1) : 0; }   /* a value off the page (from inputs that make no sense) draws at nought, never as NaN */
    function esc(s) { return C.esc(String(s).replace(/-?NaN|-?Infinity/g, '–')); }   /* a label from inputs that make no sense reads as a dash */
    /* a length in the reader's units without the unit, for labels on the drawing */
    function nl(v) {
        var x = C.fromSI('len', v), ax = Math.abs(x), d = C.units === 'imp' ? (ax < 10 ? 3 : 2) : (ax < 100 ? 1 : 0);
        return String(+x.toFixed(d));
    }

    /* ── Geometry helpers ── */
    function arcPts(cx, cy, r, a0, a1, n) {
        var p = [], k;
        n = n || Math.max(4, Math.ceil(Math.abs(a1 - a0) / (PI / 36)));
        for (k = 0; k <= n; k++) { var a = a0 + (a1 - a0) * k / n; p.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
        return p;
    }
    function join() {
        var out = [];
        for (var i = 0; i < arguments.length; i++) {
            arguments[i].forEach(function (q) { var l = out[out.length - 1]; if (!l || Math.abs(l[0] - q[0]) > 1e-9 || Math.abs(l[1] - q[1]) > 1e-9) { out.push(q); } });
        }
        return out;
    }
    /* A polyline moved sideways by d, to the left of its direction of travel (outwards for an outline drawn clockwise on screen) */
    function offset(p, d, closed) {
        var n = p.length, out = [], i;
        function nrm(a, b) { var dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [dy / l, -dx / l]; }
        for (i = 0; i < n; i++) {
            var q = p[i], prev = closed ? p[(i - 1 + n) % n] : (i > 0 ? p[i - 1] : null), next = closed ? p[(i + 1) % n] : (i < n - 1 ? p[i + 1] : null), m;
            if (!prev) { m = nrm(q, next); out.push([q[0] + m[0] * d, q[1] + m[1] * d]); continue; }
            if (!next) { m = nrm(prev, q); out.push([q[0] + m[0] * d, q[1] + m[1] * d]); continue; }
            var n1 = nrm(prev, q), n2 = nrm(q, next), bx = n1[0] + n2[0], by = n1[1] + n2[1], bl = Math.hypot(bx, by);
            if (bl < 1e-6) { out.push([q[0] + n1[0] * d, q[1] + n1[1] * d]); continue; }
            var c = (n1[0] * bx + n1[1] * by) / bl, k = d / Math.max(c, 0.25);
            out.push([q[0] + bx / bl * k, q[1] + by / bl * k]);
        }
        return out;
    }
    /* the centroid of the weld throats, each laid flat beside its edge */
    function weldCentroid(welds, a) {
        var sx = 0, sy = 0, sl = 0;
        welds.forEach(function (w) {
            var p = offset(w.p, w.inner ? -a / 2 : a / 2, w.closed), n = p.length, k;
            for (k = 0; k < (w.closed ? n : n - 1); k++) {
                var u = p[k], v = p[(k + 1) % n], l = Math.hypot(v[0] - u[0], v[1] - u[1]);
                sx += l * (u[0] + v[0]) / 2; sy += l * (u[1] + v[1]) / 2; sl += l;
            }
        });
        return sl > 0 ? [sx / sl, sy / sl] : null;
    }

    /* ── Profiles: each outline runs clockwise on screen from its top left ── */
    function rect(B, H) { return [[0, 0], [B, 0], [B, H], [0, H]]; }
    function sides(B, H) { return { T: [[0, 0], [B, 0]], R: [[B, 0], [B, H]], Bm: [[B, H], [0, H]], L: [[0, H], [0, 0]] }; }
    function circle(D) { var r = D / 2; return arcPts(r, r, r, -PI / 2, 1.5 * PI, 96).slice(0, -1); }
    function shut(p) { var a = p[0], b = p[p.length - 1]; if (p.length > 2 && Math.abs(a[0] - b[0]) < 1e-9 && Math.abs(a[1] - b[1]) < 1e-9) { p.pop(); } return p; }   /* a closed outline must not repeat its first point */
    function slotUp(B, H) { var r = B / 2, h = Math.max(H, B); return shut(join(arcPts(r, r, r, PI, 2 * PI, 36), arcPts(r, h - r, r, 0, PI, 36))); }
    function slotFlat(B, H) { var r = H / 2, w = Math.max(B, H); return shut(join(arcPts(r, r, r, PI, 1.5 * PI, 18), arcPts(w - r, r, r, -PI / 2, PI / 2, 36), arcPts(r, r, r, PI / 2, PI, 18))); }
    function tee(B, H, t, s, dir) {
        var xl = (B - s) / 2, xr = (B + s) / 2, yt = (H - s) / 2, yb = (H + s) / 2;
        if (dir === 'up') {         /* flange at the top */
            return { o: [[0, 0], [B, 0], [B, t], [xr, t], [xr, H], [xl, H], [xl, t], [0, t]],
                w8: [[[0, 0], [B, 0]], [[xr, t], [xr, H]], [[xl, H], [xl, t]]], pts: [[0, 0], [B, 0], [xr, H], [xl, H]] };
        }
        if (dir === 'down') {       /* flange at the bottom */
            return { o: [[xl, 0], [xr, 0], [xr, H - t], [B, H - t], [B, H], [0, H], [0, H - t], [xl, H - t]],
                w8: [[[xr, 0], [xr, H - t]], [[B, H], [0, H]], [[xl, H - t], [xl, 0]]], pts: [[xl, 0], [xr, 0], [B, H], [0, H]] };
        }
        if (dir === 'left') {       /* flange upright at the left, web out to the right */
            return { o: [[0, 0], [t, 0], [t, yt], [B, yt], [B, yb], [t, yb], [t, H], [0, H]],
                w8: [[[0, H], [0, 0]], [[t, yt], [B, yt]], [[B, yb], [t, yb]]], pts: [[0, 0], [B, yt], [B, yb], [0, H]] };
        }
        return { o: [[0, yt], [B - t, yt], [B - t, 0], [B, 0], [B, H], [B - t, H], [B - t, yb], [0, yb]],
            w8: [[[0, yt], [B - t, yt]], [[B, 0], [B, H]], [[B - t, yb], [0, yb]]], pts: [[0, yt], [B, 0], [B, H], [0, yb]] };
    }
    function iSect(B, H, t, s) {
        var xl = (B - s) / 2, xr = (B + s) / 2;
        return { o: [[0, 0], [B, 0], [B, t], [xr, t], [xr, H - t], [B, H - t], [B, H], [0, H], [0, H - t], [xl, H - t], [xl, t], [0, t]],
            w10: [[[0, 0], [B, 0]], [[xr, t], [xr, H - t]], [[B, H], [0, H]], [[xl, H - t], [xl, t]]] };
    }
    function hSect(B, H, t, s) {
        var yt = (H - s) / 2, yb = (H + s) / 2;
        return { o: [[0, 0], [t, 0], [t, yt], [B - t, yt], [B - t, 0], [B, 0], [B, H], [B - t, H], [B - t, yb], [t, yb], [t, H], [0, H]],
            w10: [[[0, H], [0, 0]], [[t, yt], [B - t, yt]], [[B, 0], [B, H]], [[B - t, yb], [t, yb]]] };
    }
    function cross(B, H, t, s) {
        var xl = (B - s) / 2, xr = (B + s) / 2, yt = (H - t) / 2, yb = (H + t) / 2;
        return { o: [[xl, 0], [xr, 0], [xr, yt], [B, yt], [B, yb], [xr, yb], [xr, H], [xl, H], [xl, yb], [0, yb], [0, yt], [xl, yt]],
            w12: [[[xr, 0], [xr, yt], [B, yt]], [[B, yb], [xr, yb], [xr, H]], [[xl, H], [xl, yb], [0, yb]], [[0, yt], [xl, yt], [xl, 0]]] };
    }
    /* a smooth closed shape for "any shape" types: r(θ) round G at (cx, cy); screen angle, clockwise */
    function blob(cx, cy, rf) { var p = [], k; for (k = 0; k < 120; k++) { var a = -PI / 2 + 2 * PI * k / 120, r = rf(a); p.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return p; }

    /* ── Each joint type as parts, welds, marked points, dimensions and where X and Y are measured from ── */
    var RECT_W = {
        lap3: [['L', 'T']], lap4: [['T', 'R']], lap5: [['Bm', 'L']], lap6: [['R', 'Bm']], lap7: [['L'], ['R']], lap8: [['T'], ['Bm']],
        lap9: [['Bm', 'L', 'T']], lap10: [['T', 'R', 'Bm']], lap11: [['R', 'Bm', 'L']], lap12: [['L', 'T', 'R']], lap13: 'all',
        beam2: [['L'], ['R']], beam3: [['T'], ['Bm']], beam4: [['L', 'T', 'R']], beam5: [['R', 'Bm', 'L']], beam6: 'all', beam20: [['L', 'T']], beam21: [['Bm', 'L']], beam22: [['Bm', 'L', 'T']]
    };
    var RECT_P = { lap3: [[0, 1], [0, 0], [1, 0]], lap4: [[0, 0], [1, 0], [1, 1]], lap5: [[0, 0], [0, 1], [1, 1]], lap6: [[0, 1], [1, 1], [1, 0]],
        lap9: [[0, 0], [1, 0], [1, 1], [0, 1]], lap10: [[0, 0], [1, 0], [1, 1], [0, 1]], lap11: [[0, 0], [1, 0], [1, 1], [0, 1]], lap12: [[0, 0], [1, 0], [1, 1], [0, 1]] };

    function shape(ch, t, S, inner) {
        var key = ch + t.id, o = { parts: [], welds: [], marks: [], dims: [], centred: false, axes: false, notes: [] }, a = S.a || 0;
        function H(x1, x2, y, side, lv, sym, v) { o.dims.push({ o: 'h', a: x1, b: x2, at: y, side: side, lv: lv, t: sym + ' ' + nl(v) }); }
        function V(y1, y2, x, side, lv, sym, v) { o.dims.push({ o: 'v', a: y1, b: y2, at: x, side: side, lv: lv, t: sym + ' ' + nl(v) }); }
        function W(p, closed, inn) { o.welds.push({ p: p, closed: !!closed, inner: !!inn }); }
        function pts(list) { list.forEach(function (q, i) { o.marks.push([q[0], q[1], String(i + 1)]); }); }
        function rectType(B, Hh, set, pfr) {
            var sd = sides(B, Hh);
            o.parts.push(rect(B, Hh));
            if (set === 'all') { W(rect(B, Hh), true); } else { set.forEach(function (s) { W(join.apply(null, s.map(function (k) { return sd[k]; }))); }); }
            if (pfr) { pts(pfr.map(function (q) { return [q[0] * B, q[1] * Hh]; })); }
            H(0, B, Hh, 'bottom', 1, 'B', B); V(0, Hh, 0, 'left', 0, 'H', Hh);
        }
        var B = S.B, Hh = S.H, sh;
        if (RECT_W[key]) { rectType(B, Hh, RECT_W[key], RECT_P[key]); return o; }
        switch (key) {
            case 'lap1': { var w1 = 0.7 * S.L; o.parts.push(rect(w1, S.L)); W([[0, S.L], [0, 0]]); V(0, S.L, 0, 'left', 0, 'L', S.L); return o; }
            case 'lap2': { o.parts.push(rect(S.L, 0.35 * S.L)); W([[0, 0], [S.L, 0]]); H(0, S.L, 0.35 * S.L, 'bottom', 1, 'L', S.L); return o; }
            case 'beam1': { var w2 = Math.max(0.12 * S.L, 1.6 * a); o.parts.push(rect(w2, S.L)); W([[0, S.L], [0, 0]]); V(0, S.L, 0, 'left', 0, 'L', S.L); return o; }
            case 'lap14': case 'beam7': { var D = S.D; o.parts.push(circle(D)); W(circle(D), true, inner); o.centred = true; o.axes = true; H(0, D, D, 'bottom', 1, 'D', D); return o; }
            case 'lap15': case 'beam8': { o.parts.push(slotUp(B, Hh)); W(slotUp(B, Hh), true, inner); o.centred = true; o.axes = true; H(0, B, Math.max(Hh, B), 'bottom', 1, 'B', B); V(0, Math.max(Hh, B), 0, 'left', 0, 'H', Hh); return o; }
            case 'lap16': case 'beam9': { o.parts.push(slotFlat(B, Hh)); W(slotFlat(B, Hh), true, inner); o.centred = true; o.axes = true; H(0, Math.max(B, Hh), Hh, 'bottom', 1, 'B', B); V(0, Hh, 0, 'left', 0, 'H', Hh); return o; }
        }
        var tm = { lap19: 'up', lap20: 'down', lap21: 'left', lap22: 'right', lap23: 'up', lap24: 'down', lap25: 'left', lap26: 'right', beam10: 'up', beam11: 'down', beam12: 'up', beam13: 'down', beam23: 'left', beam24: 'left' };
        if (tm[key]) {
            sh = tee(B, Hh, S.t, S.s, tm[key]);
            var all = /^(lap2[3-6]|beam1[23]|beam24)$/.test(key);
            o.parts.push(sh.o);
            if (all) { W(sh.o, true); } else { sh.w8.forEach(function (p) { W(p); }); }
            if (ch === 'lap') { pts(sh.pts); }
            H(0, B, Hh, 'bottom', 1, 'B', B); V(0, Hh, 0, 'left', 0, 'H', Hh);
            if (tm[key] === 'up') { V(0, S.t, B, 'right', 0, 't', S.t); H((B - S.s) / 2, (B + S.s) / 2, Hh, 'bottom', 0, 's', S.s); }
            else if (tm[key] === 'down') { V(Hh - S.t, Hh, B, 'right', 0, 't', S.t); H((B - S.s) / 2, (B + S.s) / 2, 0, 'top', 0, 's', S.s); }
            else if (tm[key] === 'left') { H(0, S.t, 0, 'top', 0, 't', S.t); V((Hh - S.s) / 2, (Hh + S.s) / 2, B, 'right', 0, 's', S.s); }
            else { H(B - S.t, B, 0, 'top', 0, 't', S.t); V((Hh - S.s) / 2, (Hh + S.s) / 2, 0, 'left', 1, 's', S.s); }
            return o;
        }
        if (/^(lap2[7-9]|lap30|beam1[4-7])$/.test(key)) {
            var isH = /^(lap28|lap30|beam16|beam17)$/.test(key), allIH = /^(lap29|lap30|beam15|beam17)$/.test(key);
            sh = isH ? hSect(B, Hh, S.t, S.s) : iSect(B, Hh, S.t, S.s);
            o.parts.push(sh.o);
            if (allIH) { W(sh.o, true); } else { sh.w10.forEach(function (p) { W(p); }); }
            H(0, B, Hh, 'bottom', 1, 'B', B); V(0, Hh, 0, 'left', 0, 'H', Hh);
            if (isH) { H(0, S.t, 0, 'top', 0, 't', S.t); V((Hh - S.s) / 2, (Hh + S.s) / 2, B, 'right', 0, 's', S.s); }
            else { V(0, S.t, B, 'right', 0, 't', S.t); H((B - S.s) / 2, (B + S.s) / 2, Hh, 'bottom', 0, 's', S.s); }
            return o;
        }
        if (/^(lap3[12]|beam1[89])$/.test(key)) {
            sh = cross(B, Hh, S.t, S.s);
            o.parts.push(sh.o);
            if (key === 'lap32' || key === 'beam19') { W(sh.o, true); } else { sh.w12.forEach(function (p) { W(p); }); }
            o.centred = ch === 'lap'; o.axes = true;
            H(0, B, Hh, 'bottom', 1, 'B', B); V(0, Hh, 0, 'left', 0, 'H', Hh);
            H((B - S.s) / 2, (B + S.s) / 2, 0, 'top', 0, 's', S.s); V((Hh - S.t) / 2, (Hh + S.t) / 2, B, 'right', 0, 't', S.t);
            return o;
        }
        if (key === 'lap17' || key === 'beam26' || key === 'lap36') {
            var R0 = key === 'lap17' ? S.rmax : key === 'beam26' ? S.H / 2 : Math.sqrt(S.A) * 1.6, sq = function (q) { return R0 / Math.pow(Math.pow(Math.abs(Math.cos(q)), 3) + Math.pow(Math.abs(Math.sin(q)), 3), 1 / 3) * (1 - 0.06 * Math.cos(4 * q) * 0); };
            var sh17 = blob(R0, R0, function (q) { return sq(q) * (0.93 + 0.07 * Math.cos(4 * q)); });
            o.parts.push(sh17); W(sh17, true); o.centred = ch === 'lap' || key === 'beam26'; o.axes = true;
            if (key === 'lap17') { o.vec = { r: S.rmax, phi: S.phi, t: 'rmax' }; }
            if (key === 'beam26') { V(0, 2 * R0, 0, 'left', 0, 'H', S.H); }
            if (key === 'lap36') { o.notes.push('Weld throat area A ' + C.show('area', S.A)); }
            return o;
        }
        if (key === 'lap18') {
            var ri = S.ri, phi = S.phi * PI / 180, rf = function (q) { return 0.78 + 0.16 * Math.sin(2 * q + 0.6) + 0.07 * Math.cos(3 * q - 0.4); };
            var k18 = ri / rf(-phi), sh18 = blob(1.25 * ri, 1.25 * ri, function (q) { return k18 * rf(q); });
            o.parts.push(sh18); W(sh18, true); o.centred = true; o.axes = true; o.quad = true;
            o.vec = { r: ri, phi: S.phi, t: 'ri', c: [1.25 * ri, 1.25 * ri] };
            return o;
        }
        if (key === 'beam25') {
            var H1 = S.H1, H2 = S.H2, Ht = H1 + H2, wt = 0.75 * Ht, wb = 0.42 * Ht, rr = 0.12 * Ht, top = Math.max(wt, wb);
            var p25 = join(arcPts((top - wt) / 2 + rr, rr, rr, PI, 1.5 * PI, 8), arcPts((top + wt) / 2 - rr, rr, rr, -PI / 2, 0, 8),
                arcPts((top + wb) / 2 - rr, Ht - rr, rr, 0, PI / 2, 8), arcPts((top - wb) / 2 + rr, Ht - rr, rr, PI / 2, PI, 8));
            o.parts.push(p25); W(p25, true); o.axes = 'v';
            V(0, H1, 0, 'left', 0, 'H1', H1); V(H1, Ht, 0, 'left', 0, 'H2', H2); o.na = H1;
            return o;
        }
        if (key === 'lap33') {
            var ph = S.phi * PI / 180, dx = S.L2 * Math.cos(ph), dy = S.L2 * Math.sin(ph), Wd = S.L1 + 2 * dy, xe = dx + S.L3 + Math.max(0.35 * Wd, 0.5 * S.L3);
            o.parts.push([[0, dy], [dx, 0], [xe, 0], [xe, Wd], [dx, Wd], [0, dy + S.L1]]);
            W(join([[dx + S.L3, Wd], [dx, Wd]], [[0, dy + S.L1], [0, dy]], [[dx, 0], [dx + S.L3, 0]]));
            V(dy, dy + S.L1, 0, 'left', 0, 'L1', S.L1); H(dx, dx + S.L3, Wd, 'bottom', 0, 'L3', S.L3);
            o.axial = { y: Wd / 2, x: xe }; o.ang = { x: dx, y: Wd, a: S.phi, t: 'φ' }; o.diag = { a: [0, dy], b: [dx, 0], t: 'L2 ' + nl(S.L2) };
            return o;
        }
        if (key === 'lap34' || key === 'lap35') {
            var L1 = S.L1, L2 = S.L2, Bw = S.B, len = 1.35 * L1;
            o.ghost = [[-0.25 * L1, -0.3 * Bw], [L1, -0.3 * Bw], [L1, 1.3 * Bw], [-0.25 * L1, 1.3 * Bw]];
            o.parts.push(rect(len, Bw));
            W([[0, 0], [L1, 0]]);
            if (key === 'lap34') { W([[(L1 + L2) / 2, Bw], [(L1 - L2) / 2, Bw]]); H((L1 - L2) / 2, (L1 + L2) / 2, Bw, 'bottom', 0, 'L2', L2); }
            else { W([[L2, Bw], [0, Bw]]); W([[L1, Bw], [L1 - L2, Bw]]); H(0, L2, Bw, 'bottom', 0, 'L2', L2); }
            H(0, L1, 0, 'top', 0, 'L1', L1); V(0, Bw, len, 'right', 0, 'B', Bw); V(0, S.e, 0, 'left', 0, 'e', S.e);
            o.axial = { y: S.e, x: len }; o.cline = S.e;
            return o;
        }
        return o;
    }

    /* ── SVG building ── */
    function Pen() { this.s = ''; this.x0 = 1e9; this.y0 = 1e9; this.x1 = -1e9; this.y1 = -1e9; }
    Pen.prototype.ext = function (x, y) { if (x < this.x0) { this.x0 = x; } if (x > this.x1) { this.x1 = x; } if (y < this.y0) { this.y0 = y; } if (y > this.y1) { this.y1 = y; } };
    Pen.prototype.add = function (svg) { this.s += svg; };
    Pen.prototype.poly = function (pts, cls, closed, extra) {
        var me = this, d = pts.map(function (q, i) { me.ext(q[0], q[1]); return (i ? 'L' : 'M') + f(q[0]) + ' ' + f(q[1]); }).join('') + (closed ? 'Z' : '');
        this.s += '<path d="' + d + '" class="' + cls + '"' + (extra || '') + '/>';
    };
    Pen.prototype.line = function (x1, y1, x2, y2, cls) { this.ext(x1, y1); this.ext(x2, y2); this.s += '<line x1="' + f(x1) + '" y1="' + f(y1) + '" x2="' + f(x2) + '" y2="' + f(y2) + '" class="' + cls + '"/>'; };
    Pen.prototype.text = function (x, y, t, cls, anchor) {
        var w = t.length * 6.6;
        this.ext(anchor === 'end' ? x - w : anchor === 'middle' ? x - w / 2 : x, y - 11); this.ext(anchor === 'end' ? x : anchor === 'middle' ? x + w / 2 : x + w, y + 3);
        this.s += '<text x="' + f(x) + '" y="' + f(y) + '" class="' + cls + '"' + (anchor ? ' text-anchor="' + anchor + '"' : '') + '>' + esc(t) + '</text>';
    };
    Pen.prototype.arrow = function (x1, y1, x2, y2, label, lp, tip) {
        var a = Math.atan2(y2 - y1, x2 - x1), h = 8, w = 0.42;
        this.line(x1, y1, x2 - Math.cos(a) * 3, y2 - Math.sin(a) * 3, 'wd-load');
        this.poly([[x2, y2], [x2 - h * Math.cos(a - w), y2 - h * Math.sin(a - w)], [x2 - h * Math.cos(a + w), y2 - h * Math.sin(a + w)]], 'wd-loadhead', true);
        if (label) { var at = lp || [x1, y1, 'start']; this.text(at[0], at[1], label, 'wd-ltxt', at[2]); }
        if (tip) { this.s = this.s.replace(/<path d="([^"]*)" class="wd-loadhead"\/>$/, '<path d="$1" class="wd-loadhead"><title>' + esc(tip) + '</title></path>'); }
    };
    /* a curved arrow: the curve stops inside the head, and the head points along the chord of the curve over its own length,
       so a tight curve never runs out past the sides of the head */
    Pen.prototype.curl = function (pts, cls) {
        var h = 8, w = 0.42;
        var e = pts[pts.length - 1], c = h * Math.cos(w) - 0.8, k = pts.length - 2, i, m, q;
        while (k > 0 && Math.hypot(pts[k][0] - e[0], pts[k][1] - e[1]) < c) { k--; }
        var a = pts[k], b = pts[k + 1], lo = 0, hi = 1;
        for (i = 0; i < 30; i++) { m = (lo + hi) / 2; q = [a[0] + (b[0] - a[0]) * m, a[1] + (b[1] - a[1]) * m]; if (Math.hypot(q[0] - e[0], q[1] - e[1]) > c) { lo = m; } else { hi = m; } }
        var s = [a[0] + (b[0] - a[0]) * lo, a[1] + (b[1] - a[1]) * lo], g = Math.atan2(e[1] - s[1], e[0] - s[0]);
        this.poly(pts.slice(0, k + 1).concat([s]), cls);
        this.poly([[e[0], e[1]], [e[0] - h * Math.cos(g - w), e[1] - h * Math.sin(g - w)], [e[0] - h * Math.cos(g + w), e[1] - h * Math.sin(g + w)]], 'wd-loadhead', true);
    };
    /* a turning load: an arc round (cx, cy), clockwise on screen when cw, with its head at the end */
    Pen.prototype.turn = function (cx, cy, r, a0, a1, label, lp) {
        this.curl(arcPts(cx, cy, r, a0, a1, 16), 'wd-loadarc');
        if (label) { this.text(lp[0], lp[1], label, 'wd-ltxt', lp[2]); }
    };
    Pen.prototype.dim = function (x1, y1, x2, y2, t, horizontal) { t = C.mm(t);
        this.line(x1, y1, x2, y2, 'wd-dim');
        var me = this;
        [[x1, y1], [x2, y2]].forEach(function (q) { me.line(q[0] - 3.5, q[1] + 3.5, q[0] + 3.5, q[1] - 3.5, 'wd-dim'); });
        if (horizontal) {
            if (Math.abs(x2 - x1) < t.length * 6.6 + 8) { this.text(Math.max(x1, x2) + 6, y1 + 4, t, 'wd-dtxt'); }   /* a narrow dimension: the figure beside it */
            else { this.text((x1 + x2) / 2, y1 - 4, t, 'wd-dtxt', 'middle'); }
        }
        else { this.text(x1 - 5, (y1 + y2) / 2 + 4, t, 'wd-dtxt', 'end'); }
    };
    Pen.prototype.svg = function (label, maxW) {
        var pad = 6, x = this.x0 - pad, y = this.y0 - pad, w = this.x1 - this.x0 + 2 * pad, h = this.y1 - this.y0 + 2 * pad;
        return '<svg viewBox="' + f(x) + ' ' + f(y) + ' ' + f(w) + ' ' + f(h) + '" width="' + f(Math.min(w, maxW || w)) + '" height="' + f(Math.min(w, maxW || w) / w * h) + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + esc(label) + '">' + this.s + '</svg>';
    };

    /* ── The main view ── */
    function mainView(V, box) {
        var W = Math.round(Math.max(280, Math.min(900, box.clientWidth || 600)));
        if (V.ch === 'butt') { return buttView(V, W); }
        if (V.ch === 'plug' || V.ch === 'spot') { return lapView(V, W); }
        var sh = shape(V.ch, V.type, V.S, V.inner), a = V.S.a || 0, pen = new Pen();
        /* the extent of the joint in mm */
        var bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9;
        function grow(q) { bx0 = Math.min(bx0, q[0]); bx1 = Math.max(bx1, q[0]); by0 = Math.min(by0, q[1]); by1 = Math.max(by1, q[1]); }
        sh.parts.forEach(function (p) { p.forEach(grow); });
        sh.welds.forEach(function (w) { offset(w.p, w.inner ? -a : a, w.closed).forEach(grow); });
        if (sh.ghost) { sh.ghost.forEach(grow); }
        /* the middle of the part (for centre lines), and where X, Y and e are measured from */
        var mx0 = 1e9, mx1 = -1e9, my0 = 1e9, my1 = -1e9;
        (sh.parts[0] || []).forEach(function (q) { mx0 = Math.min(mx0, q[0]); mx1 = Math.max(mx1, q[0]); my0 = Math.min(my0, q[1]); my1 = Math.max(my1, q[1]); });
        var mcx = sh.vec && sh.vec.c ? sh.vec.c[0] : (mx0 + mx1) / 2, mcy = sh.vec && sh.vec.c ? sh.vec.c[1] : (my0 + my1) / 2;
        var ox = V.ch === 'lap' && sh.centred ? mcx : 0, oy = V.ch === 'lap' && sh.centred ? mcy : 0;
        var L = V.loads, F = L.F && L.F.on, P = null;
        if (V.ch === 'lap' && F) { P = [ox + L.X.v, oy + L.Y.v]; grow(P); }
        if (V.ch === 'lap' && L.Fy && L.Fy.on && L.e) { grow([ox + L.e.v, by0]); }
        var bw = Math.max(bx1 - bx0, 1e-6), bh = Math.max(by1 - by0, 1e-6), avW = W - 150, avH = W < 576 ? 220 : 300;
        var sc = Math.min(avW / bw, avH / bh, 40);
        function X(x) { return (x - bx0) * sc; }
        function Y(y) { return (y - by0) * sc; }
        function P2(q) { return [X(q[0]), Y(q[1])]; }
        var tips = V.tips || {};
        if (sh.ghost) { pen.poly(sh.ghost.map(P2), 'wd-ghost', true); }
        sh.parts.forEach(function (p) { pen.poly(p.map(P2), 'wd-part', true, tips.part ? '><title>' + esc(tips.part) + '</title></path' : ''); });
        if (sh.axes) {
            var cx = X(mcx), cy = Y(mcy);
            if (sh.axes !== 'v') { pen.line(X(bx0) - 8, cy, X(bx1) + 8, cy, 'wd-axis'); } pen.line(cx, Y(by0) - 8, cx, Y(by1) + 8, 'wd-axis');
        }
        if (sh.na !== undefined) { pen.line(X(bx0) - 8, Y(sh.na), X(bx1) + 8, Y(sh.na), 'wd-axis'); }
        if (sh.cline !== undefined) { pen.line(X(bx0) - 8, Y(sh.cline), X(bx1) + 8, Y(sh.cline), 'wd-axis'); }
        var sw = Math.max(3, a * sc);
        sh.welds.forEach(function (w) {
            var p = offset(w.p, (w.inner ? -1 : 1) * (sw / sc) / 2, w.closed).map(P2);
            pen.poly(p, 'wd-weld', w.closed, ' stroke-width="' + f(sw) + '"><title>' + esc(tips.weld || 'Weld') + '</title></path');
        });
        if (sh.quad) {
            var qc = [X(mcx), Y(mcy)], qd = 22;
            [['I', 1, -1], ['II', -1, -1], ['III', -1, 1], ['IV', 1, 1]].forEach(function (q) { pen.text(qc[0] + q[1] * qd, qc[1] + q[2] * qd + 4, q[0], 'wd-small', 'middle'); });
        }
        /* G: the centroid of the weld group */
        var own = weldCentroid(sh.welds, a) || [mcx, mcy];
        var G = V.ch === 'lap' && V.G ? [ox + V.G.x, oy + V.G.y] : V.ch === 'beam' && V.G ? [own[0], V.G.y] : own;
        var g = P2(G);
        pen.add('<circle cx="' + f(g[0]) + '" cy="' + f(g[1]) + '" r="3" class="wd-g"><title>' + esc('G, the centroid of the weld group') + '</title></circle>');
        pen.text(g[0] + 5, g[1] + 15, 'G', 'wd-gtxt');
        /* the numbered points where the stress is checked */
        sh.marks.forEach(function (m) {
            var q = P2([m[0], m[1]]), dx = m[0] <= (bx0 + bx1) / 2 ? -1 : 1, dy = m[1] <= (by0 + by1) / 2 ? -1 : 1;
            pen.line(q[0], q[1], q[0] + dx * 10, q[1] + dy * 10, 'wd-dim');
            pen.text(q[0] + dx * 13, q[1] + dy * 13 + 4, m[2], 'wd-pt', dx < 0 ? 'end' : 'start');
        });
        if (sh.vec) {
            var ph = sh.vec.phi * PI / 180, c0 = P2([mcx, mcy]), r = sh.vec.r * sc, e2 = [c0[0] + r * Math.cos(ph), c0[1] - r * Math.sin(ph)];
            pen.line(c0[0], c0[1], e2[0], e2[1], 'wd-dimv');
            pen.add('<circle cx="' + f(e2[0]) + '" cy="' + f(e2[1]) + '" r="3" class="wd-pmark"/>');
            pen.text((c0[0] + e2[0]) / 2 + 6, (c0[1] + e2[1]) / 2 - 6, sh.vec.t, 'wd-dtxt');
            var ar = Math.min(26, r * 0.45); pen.poly(arcPts(c0[0], c0[1], ar, 0, -ph, 10), 'wd-dimarc');
            pen.text(c0[0] + ar + 4, c0[1] - 4, 'φ', 'wd-dtxt');
        }
        if (sh.diag) { var d1 = P2(sh.diag.a), d2 = P2(sh.diag.b); pen.text((d1[0] + d2[0]) / 2 - 6, (d1[1] + d2[1]) / 2 - 2, sh.diag.t, 'wd-dtxt', 'end'); }
        if (sh.ang) { var q0 = P2([sh.ang.x, sh.ang.y]), ra = 22, ang = sh.ang.a * PI / 180; pen.poly(arcPts(q0[0], q0[1], ra, PI, PI + ang, 10), 'wd-dimarc'); pen.text(q0[0] - ra - 4, q0[1] - 6, sh.ang.t, 'wd-dtxt', 'end'); }
        /* dimensions, outside the joint */
        var lv = { top: 0, bottom: 0, left: 0, right: 0 };
        sh.dims.forEach(function (d) {
            var off = 22 + 18 * d.lv;
            if (d.o === 'h') {
                var yy = d.side === 'top' ? Y(by0) - off : Y(by1) + off, yf = Y(d.at), xa = X(d.a), xb = X(d.b);
                pen.line(xa, yf, xa, yy + (d.side === 'top' ? -4 : 4), 'wd-ext'); pen.line(xb, yf, xb, yy + (d.side === 'top' ? -4 : 4), 'wd-ext');
                pen.dim(xa, yy, xb, yy, d.t, true);
            } else {
                var xx = d.side === 'left' ? X(bx0) - off : X(bx1) + off, xf = X(d.at), ya = Y(d.a), yb = Y(d.b);
                pen.line(xf, ya, xx + (d.side === 'left' ? -4 : 4), ya, 'wd-ext'); pen.line(xf, yb, xx + (d.side === 'left' ? -4 : 4), yb, 'wd-ext');
                if (d.side === 'left') { pen.dim(xx, ya, xx, yb, d.t, false); }
                else { pen.line(xx, ya, xx, yb, 'wd-dim'); [ya, yb].forEach(function (y) { pen.line(xx - 3.5, y + 3.5, xx + 3.5, y - 3.5, 'wd-dim'); }); pen.text(xx + 5, (ya + yb) / 2 + 4, d.t, 'wd-dtxt'); }
            }
            lv[d.side] = Math.max(lv[d.side], d.lv + 1);
        });
        /* loads */
        if (V.ch === 'lap') {
            if (L.Fx && L.Fx.on && !sh.axial) { pen.arrow(g[0], g[1], g[0] + 46, g[1], 'Fx', [g[0] + 30, g[1] - 7, 'start']); }
            if (sh.axial) { var ay = Y(sh.axial.y), ax = X(sh.axial.x); pen.arrow(ax + 4, ay, ax + 52, ay, 'Fx', [ax + 40, ay - 7, 'start']); }
            if (L.Fy && L.Fy.on) {
                var fx = X(ox + (L.e ? L.e.v : 0)), ft = Y(by0) - 18 * lv.top - 46;
                pen.arrow(fx, ft, fx, Y(by0), 'Fy', [fx + 5, ft + 10, 'start']);
                if (L.e) { var ey = Y(by0) - 18 * lv.top - 22, ex0 = X(ox); pen.line(ex0, Y(sh.centred ? oy : by0), ex0, ey - 4, 'wd-ext'); pen.dim(ex0, ey, fx, ey, 'e ' + nl(L.e.v), true); }
            }
            if (L.M && L.M.on) { pen.turn(g[0], g[1], 20, 0.75 * PI, 1.7 * PI, 'M', [g[0] - 26, g[1] - 14, 'end']); }
            if (P) {
                var p = P2(P), dl = L.delta.v * PI / 180, o0 = P2([ox, oy]);
                pen.add('<circle cx="' + f(p[0]) + '" cy="' + f(p[1]) + '" r="2.5" class="wd-loadhead"/>');
                pen.arrow(p[0], p[1], p[0] + 46 * Math.cos(dl), p[1] + 46 * Math.sin(dl), 'F', [p[0] + 50 * Math.cos(dl) + 4, p[1] + 50 * Math.sin(dl) + 10, 'start']);
                pen.line(p[0], p[1], p[0] + 30, p[1], 'wd-ext'); pen.poly(arcPts(p[0], p[1], 24, 0, dl, 8), 'wd-dimarc'); pen.text(p[0] + 30, p[1] + 13 + (dl > 0.6 ? 0 : 4), 'δ', 'wd-dtxt');
                var xy = Y(by1) + 18 * lv.bottom + 24, yx = X(bx1) + 18 * lv.right + 40;
                pen.line(p[0], p[1], p[0], xy + 4, 'wd-ext'); pen.line(o0[0], sh.centred ? o0[1] : Y(by1), o0[0], xy + 4, 'wd-ext');
                pen.dim(o0[0], xy, p[0], xy, 'X ' + nl(L.X.v), true);
                pen.line(p[0], p[1], yx + 4, p[1], 'wd-ext'); pen.line(sh.centred ? o0[0] : X(bx1), o0[1], yx + 4, o0[1], 'wd-ext');
                pen.line(yx, o0[1], yx, p[1], 'wd-dim'); [o0[1], p[1]].forEach(function (y) { pen.line(yx - 3.5, y + 3.5, yx + 3.5, y - 3.5, 'wd-dim'); });
                pen.text(yx + 5, (o0[1] + p[1]) / 2 + 4, 'Y ' + nl(L.Y.v), 'wd-dtxt');
            }
        } else {
            if (L.Fz && L.Fz.on) { pen.perp(g[0], g[1], true, 'Fz', g[0] + 10, g[1] + 1); }
            if (L.T && L.T.on) { pen.turn(g[0], g[1], 24, 0.85 * PI, 1.8 * PI, 'T', [g[0] - 30, g[1] - 14, 'end']); }
        }
        if (V.ch === 'lap') {
            var cu = cutOf(V, sh);
            if (cu.vert) { pen.cutMark(X(cu.c), Y(by0) - 16, X(cu.c), Y(by1) + 16, 1, 0, 'A'); }
            else { pen.cutMark(X(bx0) - 16, Y(cu.c), X(bx1) + 16, Y(cu.c), 0, -1, 'A'); }
        }
        sh.notes.forEach(function (t, i) { pen.text(X(bx0), Y(by1) + 18 * lv.bottom + 30 + 14 * i, t, 'wd-small'); });
        pen.cap(V.ch === 'beam' ? 'The weld group, seen along the beam' : 'Plan: the welded part on the base plate', true);
        return pen.svg(V.label, W);
    }

    /* ── Butt welds: the plates in plan, the plate on its base from the side, or the tubes cut along their length ── */
    function buttView(V, W) {
        var S = V.S, L = V.loads, id = V.type.id, pen = new Pen(), s = S.s, sc;
        if (id === 1 || id === 2) {
            var Lw = S.L, dlt = id === 2 ? S.delta * PI / 180 : 0, d = Lw / 2 * Math.tan(dlt), Pw = 0.6 * Lw + d, span = 2 * Pw;
            sc = Math.min((W - 200) / span, (W < 576 ? 200 : 260) / Lw);
            var X = function (x) { return x * sc; }, xr = X(span), hy = Lw * sc, my = hy / 2, yc = hy * 0.22;
            pen.poly([[0, 0], [X(Pw + d), 0], [X(Pw - d), hy], [0, hy]], 'wd-part', true, '><title>Plate</title></path');
            pen.poly([[X(Pw + d), 0], [xr, 0], [xr, hy], [X(Pw - d), hy]], 'wd-part', true, '><title>Plate</title></path');
            pen.poly([[X(Pw + d), 0], [X(Pw - d), hy]], 'wd-weld', false, ' stroke-width="' + f(Math.max(4, s * sc)) + '"><title>Butt weld</title></path');
            pen.vdim(xr + 30, 0, hy, xr, xr, 'L ' + nl(Lw), true);
            if (id === 2) {
                var bx = X(Pw - d), ra = 38;
                pen.line(bx, hy, bx, hy - ra - 8, 'wd-ext'); pen.poly(arcPts(bx, hy, ra, -PI / 2, -PI / 2 + dlt, 10), 'wd-dimarc');
                pen.text(bx + ra * Math.sin(dlt) + 7, hy - ra * Math.cos(dlt) + 8, 'δ ' + nl(S.delta).replace(/\.0$/, '') + '°', 'wd-dtxt');
            }
            var fn = id === 1 ? L.Fn : L.F, fs = id === 1 ? 'Fn' : 'F', ay = hy * 0.8;
            if (fn && fn.on) { pen.arrow(-8, ay, -54, ay, fs, [-31, ay - 8, 'middle']); pen.arrow(xr + 42, ay, xr + 88, ay, fs, [xr + 65, ay - 8, 'middle']); }
            if (id === 1) {
                var cx = X(Pw);
                if (L.Ft && L.Ft.on) { pen.arrow(cx - 14, my + 30, cx - 14, my - 16, 'Ft', [cx - 18, my - 20, 'end']); pen.arrow(cx + 14, my - 30, cx + 14, my + 16, 'Ft', [cx + 18, my + 28, 'start']); }
                if (L.M1 && L.M1.on) {
                    /* the names beside the turning arrows, or under and over them when the plates are too narrow for that */
                    var m1a = X(Pw * 0.45), m1b = X(Pw * 1.55), roomL = m1a - 24 - 18 >= 2, roomR = m1b + 24 + 18 <= xr - 2;
                    pen.turn(m1a, my + 10, 20, 0.7 * PI, 1.6 * PI, 'M1', roomL ? [m1a - 24, my - 8, 'end'] : [m1a, my + 44, 'middle']);
                    pen.turn(m1b, my + 10, 20, -0.3 * PI, 0.6 * PI, 'M1', roomR ? [m1b + 24, my + 32, 'start'] : [m1b, my - 16, 'middle']);
                }
            }
            pen.cutMark(-16, yc, xr + 16, yc, 0, -1, 'A');
            pen.cap('Plan of the plates', true);
            return pen.svg(V.label, W);
        }
        if (id === 3) {
            var Lw3 = S.L, e3 = L.e ? L.e.v : 0, Lp = buttSpan(V);
            sc = Math.min((W - 200) / Lp, (W < 576 ? 200 : 260) / Lw3);
            var hy3 = Lw3 * sc, x3 = Lp * sc, yc3 = hy3 * 0.22;
            pen.poly([[-16, -18], [0, -18], [0, hy3 + 18], [-16, hy3 + 18]], 'wd-wall', true, '><title>The base</title></path');
            pen.poly([[0, 0], [x3, 0], [x3, hy3], [0, hy3]], 'wd-part', true, '><title>The plate</title></path');
            pen.poly([[2, 0], [2, hy3]], 'wd-weld', false, ' stroke-width="' + f(Math.max(4, s * sc)) + '"><title>Butt weld</title></path');
            pen.vdim(x3 + 30, 0, hy3, x3, x3, 'L ' + nl(Lw3), true);
            if (L.Fy && L.Fy.on) { var fx3 = e3 * sc; pen.arrow(fx3, -50, fx3, 0, 'Fy', [fx3 + 5, -38, 'start']); pen.hdim(0, fx3, -28, -18, null, 'e ' + nl(e3)); }
            if (L.Fz && L.Fz.on) { pen.arrow(x3 + 42, hy3 * 0.8, x3 + 88, hy3 * 0.8, 'Fz', [x3 + 65, hy3 * 0.8 - 8, 'middle']); }
            if (L.M && L.M.on) { pen.turn(x3 * 0.45, hy3 * 0.55, 22, 0.75 * PI, 1.7 * PI, 'M', [x3 * 0.45 - 26, hy3 * 0.55 - 16, 'end']); }
            pen.cutMark(-30, yc3, x3 + 16, yc3, 0, -1, 'A');
            pen.text(-18, hy3 + 32, 'Base', 'wd-small', 'end');
            pen.cap('The plate welded end on to the base, seen from the side', true);
            return pen.svg(V.label, W);
        }
        var D = S.D, tube = id === 4, e5 = L.e ? L.e.v : 0, Lt = tube ? 2 * 0.75 * D : Math.max(1.3 * e5, 1.2 * D);
        sc = Math.min((W - 200) / Lt, (W < 576 ? 170 : 220) / D);
        var tw = Math.max(3, s * sc), Ht = D * sc, Lpx = Lt * sc, wx = tube ? Lpx / 2 : 0;
        if (!tube) { pen.cut(slabV(-16, -18, 0, Ht + 18, true, true), true, 'The base'); }
        if (tube) {
            pen.cut([[0, 0], [wx, 0], [wx, tw], [0, tw]], false, 'Tube wall'); pen.cut([[wx, 0], [Lpx, 0], [Lpx, tw], [wx, tw]], true, 'Tube wall');
            pen.cut([[0, Ht - tw], [wx, Ht - tw], [wx, Ht], [0, Ht]], false, 'Tube wall'); pen.cut([[wx, Ht - tw], [Lpx, Ht - tw], [Lpx, Ht], [wx, Ht]], true, 'Tube wall');
        } else {
            pen.cut([[0, 0], [Lpx, 0], [Lpx, tw], [0, tw]], false, 'Tube wall'); pen.cut([[0, Ht - tw], [Lpx, Ht - tw], [Lpx, Ht], [0, Ht]], false, 'Tube wall');
        }
        pen.line(tube ? -10 : 0, Ht / 2, Lpx + 10, Ht / 2, 'wd-axis');
        var bw = Math.max(4, tw * 1.1);
        [[0, tw], [Ht - tw, Ht]].forEach(function (yy) { pen.add('<rect x="' + f(wx - (tube ? bw / 2 : 0)) + '" y="' + f(yy[0] - 1) + '" width="' + f(bw) + '" height="' + f(yy[1] - yy[0] + 2) + '" class="wd-weldfill"><title>Butt weld, all round</title></rect>'); });
        if (tube) { pen.line(wx, tw, wx, Ht - tw, 'wd-hidden'); }
        pen.vdim(Lpx + 30, 0, Ht, Lpx, Lpx, 'D ' + nl(D), true);
        pen.lead(Lpx * 0.8, tw / 2, Lpx * 0.8 + 16, -16, 'wall s ' + nl(s));
        var ay5 = Ht * 0.78;
        if (L.Fz && L.Fz.on) { pen.arrow(Lpx + 42, ay5, Lpx + 88, ay5, 'Fz', [Lpx + 65, ay5 - 8, 'middle']); if (tube) { pen.arrow(-8, ay5, -54, ay5, 'Fz', [-31, ay5 - 8, 'middle']); } }
        if (L.Fy && L.Fy.on) { var fx5 = e5 * sc; pen.arrow(fx5, -50, fx5, 0, 'Fy', [fx5 + 5, -38, 'start']); pen.hdim(0, fx5, -28, -18, null, 'e ' + nl(e5)); }
        if (L.M && L.M.on) { pen.turn(Lpx * 0.2, Ht / 2, 20, 0.75 * PI, 1.7 * PI, 'M', [Lpx * 0.2 - 24, Ht / 2 - 14, 'end']); if (tube) { pen.turn(Lpx * 0.62, Ht / 2, 20, -0.3 * PI, 0.65 * PI, 'M', [Lpx * 0.62 + 24, Ht / 2 + 22, 'start']); } }
        if (L.T && L.T.on) { pen.ring(Lpx * (tube ? 0.87 : 0.6), Ht / 2, 7, Math.min(Ht * 0.3, 40), 'T'); }
        if (!tube) { pen.text(-18, Ht + 32, 'Base', 'wd-small', 'end'); }
        pen.cap('Section along the ' + (tube ? 'tubes' : 'tube') + '', true);
        return pen.svg(V.label, W);
    }

    /* ── Plug, slot and spot welds: the lapped plates in plan, the top one running off to the right ── */
    function lapView(V, W) {
        var S = V.S, L = V.loads, pen = new Pen(), gm = lapGeom(V), n = gm.n, d = gm.d, slot = gm.slot, Wp = gm.Wp, Hp = gm.Hp, spot = V.ch === 'spot';
        var sc = Math.min((W - 200) / (Wp * 1.5), (W < 576 ? 200 : 240) / (Hp * 1.15)), X = function (x) { return x * sc; }, yo = 0.06 * Hp * sc, hh = Hp * sc;
        pen.poly([[X(-0.25 * Wp), yo], [X(Wp), yo], [X(Wp), hh + yo], [X(-0.25 * Wp), hh + yo]], 'wd-part2', true, '><title>The lower plate</title></path');
        pen.poly([[0, 0], [X(1.25 * Wp), 0], [X(1.25 * Wp), hh], [0, hh]], 'wd-part', true, '><title>The top plate</title></path');
        pen.line(X(Wp), yo, X(Wp), hh, 'wd-hidden');
        var placed = 0, first = null;
        for (var c = 0; c < gm.cols; c++) {
            for (var r = 0; r < gm.rows && placed < n; r++, placed++) {
                var cx = X((c + 0.5) * gm.px), cy = X((r + 0.5) * gm.py);
                if (!first) { first = [cx, cy]; }
                if (slot) { var hw = gm.Ls / 2 * sc, rr = d / 2 * sc; pen.add('<rect x="' + f(cx - hw) + '" y="' + f(cy - rr) + '" width="' + f(2 * hw) + '" height="' + f(2 * rr) + '" rx="' + f(rr) + '" class="wd-weldfill"><title>Slot weld</title></rect>'); }
                else { pen.add('<circle cx="' + f(cx) + '" cy="' + f(cy) + '" r="' + f(Math.max(2.5, d / 2 * sc)) + '" class="' + (spot ? 'wd-spot' : 'wd-weldfill') + '"><title>' + (spot ? 'Spot weld' : 'Plug weld') + '</title></circle>'); }
            }
        }
        var xl = X(-0.25 * Wp), xr = X(1.25 * Wp), my = hh / 2, lf = L.F || L.Fs || L.Fn, tens = spot && V.type.id === 3;
        if (lf && lf.on && !tens) { pen.arrow(xl - 8, my + 14, xl - 54, my + 14, 'F', [xl - 31, my + 6, 'middle']); pen.arrow(xr + 8, my - 14, xr + 54, my - 14, 'F', [xr + 31, my - 22, 'middle']); }
        if (first) {
            var hx = slot ? gm.Ls / 2 * sc : Math.max(2.5, d / 2 * sc);
            pen.hdim(first[0] - hx, first[0] + hx, -18, first[1], first[1], slot ? 'L ' + nl(S.L) : 'd ' + nl(d));
            pen.cutMark(xl - 16, first[1], xr + 16, first[1], 0, -1, 'A');
        }
        pen.cap('Plan of the lapped ' + (spot ? 'sheets' : 'plates') + '', true);
        pen.cap(n + (spot ? ' spot welds' : slot ? ' slot welds, d ' + nl(d) + ' wide' : ' plug welds') + (spot && V.type.id === 2 ? ', each in double shear' : '') + (tens ? '. F pulls the sheets apart, perpendicular to them: see section A–A' : ''));
        return pen.svg(V.label, W);
    }

    /* ── Aids for the sections and details ── */
    var HID = 0;
    function pathD(pts, closed) { return pts.map(function (q, i) { return (i ? 'L' : 'M') + f(q[0]) + ' ' + f(q[1]); }).join('') + (closed ? 'Z' : ''); }
    Pen.prototype.hatch = function (alt) {
        var k = alt ? 'hb' : 'ha';
        if (!this[k]) {
            this[k] = 'wdh' + (++HID);
            this.s += '<defs><pattern id="' + this[k] + '" patternUnits="userSpaceOnUse" width="5" height="5" patternTransform="rotate(' + (alt ? -45 : 45) + ')"><line x1="2.5" y1="-1" x2="2.5" y2="6" class="wd-hatch"/></pattern></defs>';
        }
        return this[k];
    };
    /* a cut face: the part's fill with section lines over it (the second part's lines the other way) */
    Pen.prototype.cut = function (pts, alt, tip) {
        var id = this.hatch(alt);   /* first, as it may add the pattern to the drawing */
        this.poly(pts, alt ? 'wd-part2' : 'wd-part', true, tip ? '><title>' + esc(tip) + '</title></path' : '');
        this.s += '<path d="' + pathD(pts, true) + '" fill="url(#' + id + ')" class="wd-cutface"/>';
    };
    Pen.prototype.tick = function (x, y) { this.line(x - 3.5, y + 3.5, x + 3.5, y - 3.5, 'wd-dim'); };
    /* a dimension along x at height y, the features measured at heights fa (at x1) and fb (at x2) */
    Pen.prototype.hdim = function (x1, x2, y, fa, fb, t) { t = window.CORE.mm(t);
        var s1 = y < fa ? -1 : 1, s2 = y < fb ? -1 : 1;
        if (fa !== null && Math.abs(fa - y) > 4) { this.line(x1, fa + s1 * 2, x1, y + s1 * 4, 'wd-ext'); }
        if (fb !== null && Math.abs(fb - y) > 4) { this.line(x2, fb + s2 * 2, x2, y + s2 * 4, 'wd-ext'); }
        this.dim(x1, y, x2, y, t, true);
    };
    /* a dimension along y at x, the features measured at x = fa (at y1) and fb (at y2); the figure to the right or left */
    Pen.prototype.vdim = function (x, y1, y2, fa, fb, t, right) { t = window.CORE.mm(t);
        var s1 = x < fa ? -1 : 1, s2 = x < fb ? -1 : 1;
        if (fa !== null && Math.abs(fa - x) > 4) { this.line(fa + s1 * 2, y1, x + s1 * 4, y1, 'wd-ext'); }
        if (fb !== null && Math.abs(fb - x) > 4) { this.line(fb + s2 * 2, y2, x + s2 * 4, y2, 'wd-ext'); }
        this.line(x, y1, x, y2, 'wd-dim'); this.tick(x, y1); this.tick(x, y2);
        this.text(right ? x + 5 : x - 5, (y1 + y2) / 2 + 4, t, 'wd-dtxt', right ? null : 'end');
    };
    /* a leader from a point on the drawing to a note beside it */
    Pen.prototype.lead = function (x, y, tx, ty, t, anchor) {
        this.line(x, y, tx, ty, 'wd-ext');
        this.add('<circle cx="' + f(x) + '" cy="' + f(y) + '" r="1.8" class="wd-leaddot"/>');
        this.text(tx + (anchor === 'end' ? -3 : 3), ty + 4, t, 'wd-small', anchor);
    };
    /* captions under the views are not drawn */
    Pen.prototype.cap = function () { };
    Pen.prototype.capOld = function (t, bold) {
        var mc = Math.max(36, Math.floor((this.x1 - this.x0) / 6.4)), lines = [], line = '', me = this, x0 = this.x0;
        String(t).split(' ').forEach(function (w) { if (line && (line + ' ' + w).length > mc) { lines.push(line); line = w; } else { line = line ? line + ' ' + w : w; } });
        if (line) { lines.push(line); }
        lines.forEach(function (l) { me.text(x0, me.y1 + 15, l, bold ? 'wd-ctitle' : 'wd-small'); });
    };
    /* a load square to the drawing: out of it (a dot) or into it (a cross) */
    Pen.prototype.perp = function (x, y, out, label, lx, ly, anchor) {
        this.add('<circle cx="' + f(x) + '" cy="' + f(y) + '" r="6" class="wd-loadarc"/>'); this.ext(x - 6, y - 6); this.ext(x + 6, y + 6);
        if (out) { this.add('<circle cx="' + f(x) + '" cy="' + f(y) + '" r="2" class="wd-loadhead"/>'); }
        else { this.line(x - 3.6, y - 3.6, x + 3.6, y + 3.6, 'wd-loadx'); this.line(x - 3.6, y + 3.6, x + 3.6, y - 3.6, 'wd-loadx'); }
        if (label) { this.text(lx === undefined ? x + 9 : lx, ly === undefined ? y - 7 : ly, label, 'wd-ltxt', anchor); }
    };
    /* a twist about a line along x: a ring, the near half drawn, the far half dashed */
    Pen.prototype.ring = function (cx, cy, rx, ry, label) {
        var back = [], front = [], k;
        for (k = 0; k <= 24; k++) { var t1 = PI / 2 + PI * k / 24; back.push([cx + rx * Math.cos(t1), cy + ry * Math.sin(t1)]); }
        for (k = 0; k <= 24; k++) { var t2 = -PI / 2 + PI * k / 24; front.push([cx + rx * Math.cos(t2), cy + ry * Math.sin(t2)]); }
        this.poly(back.slice(3), 'wd-loadback');                       /* clear of the point of the head */
        this.curl(front, 'wd-loadarc');
        this.text(cx + rx + 5, cy - ry + 6, label, 'wd-ltxt');
    };
    /* where a section is cut: a chain line with heavy ends, arrows the way the section is seen, and its letter */
    Pen.prototype.cutMark = function (x1, y1, x2, y2, dx, dy, letter) {
        var L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L, me = this;
        this.line(x1, y1, x2, y2, 'wd-cutl');
        this.line(x1, y1, x1 + ux * 10, y1 + uy * 10, 'wd-cutend'); this.line(x2, y2, x2 - ux * 10, y2 - uy * 10, 'wd-cutend');
        [[x1, y1], [x2, y2]].forEach(function (q) {
            var ex = q[0] + dx * 15, ey = q[1] + dy * 15;
            me.line(q[0], q[1], ex - dx * 5, ey - dy * 5, 'wd-cutl2');
            me.poly([[ex, ey], [ex - dx * 7 - dy * 3.5, ey - dy * 7 + dx * 3.5], [ex - dx * 7 + dy * 3.5, ey - dy * 7 - dx * 3.5]], 'wd-cuthead', true);
            me.text(ex + dx * 7, ey + dy * 6 + 4, letter, 'wd-cuttxt', dx ? 'start' : 'middle');
        });
    };
    /* plates in section, with break lines where they carry on */
    function slab(x0, y0, x1, y1, brk0, brk1) {
        var h = y1 - y0, p = [[x0, y0], [x1, y0]];
        if (brk1) { p.push([x1 + 3, y0 + h * 0.35], [x1 - 3, y0 + h * 0.65]); }
        p.push([x1, y1], [x0, y1]);
        if (brk0) { p.push([x0 - 3, y0 + h * 0.65], [x0 + 3, y0 + h * 0.35]); }
        return p;
    }
    function slabV(x0, y0, x1, y1, brk0, brk1) {
        var w = x1 - x0, p = [[x0, y0]];
        if (brk0) { p.push([x0 + w * 0.35, y0 - 3], [x0 + w * 0.65, y0 + 3]); }
        p.push([x1, y0], [x1, y1]);
        if (brk1) { p.push([x0 + w * 0.65, y1 + 3], [x0 + w * 0.35, y1 - 3]); }
        p.push([x0, y1]);
        return p;
    }
    function arcCap(x0, x1, y, h) {   /* a shallow bead from x0 to x1 standing h above (h < 0: below) y */
        var p = [], k, m = (x0 + x1) / 2, w = (x1 - x0) / 2;
        for (k = 0; k <= 10; k++) { var x = x0 + (x1 - x0) * k / 10, u = (x - m) / w; p.push([x, y - h * (1 - u * u)]); }
        return p;
    }
    function fillet(pen, x, y, dx, dy, zp, tip) {
        pen.poly([[x, y], [x + dx * zp, y], [x, y + dy * zp]], 'wd-weldfill', true, '><title>' + esc(tip || 'Fillet weld') + '</title></path');
    }
    /* two plates butted at xc, a single V weld from the top face y0 through to the root at y0 + sp */
    function vJoint(pen, xa, xb, xc, y0, sp, brkA, brkB, tip) {
        var g = Math.max(0.5, sp * 0.05), wt = g + sp * Math.tan(PI / 6), cap = Math.max(1, sp * 0.12), ov = Math.max(0.6, sp * 0.06), rb = Math.max(0.6, sp * 0.07);
        var Lp = [[xa, y0], [xc - wt, y0], [xc - g, y0 + sp], [xa, y0 + sp]], Rp = [[xc + wt, y0], [xb, y0]];
        if (brkA) { Lp.push([xa - 3, y0 + sp * 0.65], [xa + 3, y0 + sp * 0.35]); }
        if (brkB) { Rp.push([xb + 3, y0 + sp * 0.35], [xb - 3, y0 + sp * 0.65]); }
        Rp.push([xb, y0 + sp], [xc + g, y0 + sp]);
        pen.cut(Lp, false); pen.cut(Rp, true);
        var w = join(arcCap(xc - wt - ov, xc + wt + ov, y0, cap), [[xc + wt, y0], [xc + g, y0 + sp]], arcCap(xc + g + ov, xc - g - ov, y0 + sp, -rb), [[xc - g, y0 + sp], [xc - wt, y0]]);
        pen.poly(w, 'wd-weldfill', true, '><title>' + esc(tip || 'Butt weld') + '</title></path');
    }
    /* a plate (y0 to y0 + sp) welded end on to a base face at x0, with a double bevel (or a single bevel from the top) and full penetration */
    function kJoint(pen, x0, y0, sp, xe, brkE, single, tip) {
        var g = Math.max(0.5, sp * 0.05), r = Math.max(1.2, sp * 0.14), P, Wd;
        if (single) {
            var bt = x0 + g + sp;
            P = [[bt, y0], [xe, y0]];
            if (brkE) { P.push([xe + 3, y0 + sp * 0.35], [xe - 3, y0 + sp * 0.65]); }
            P.push([xe, y0 + sp], [x0 + g, y0 + sp]);
            Wd = [[x0, y0 - r], [bt + r, y0], [bt, y0], [x0 + g, y0 + sp], [x0, y0 + sp + Math.max(0.5, sp * 0.05)]];
        } else {
            var bk = x0 + g + sp / 2;
            P = [[bk, y0], [xe, y0]];
            if (brkE) { P.push([xe + 3, y0 + sp * 0.35], [xe - 3, y0 + sp * 0.65]); }
            P.push([xe, y0 + sp], [bk, y0 + sp], [x0 + g, y0 + sp / 2]);
            Wd = [[x0, y0 - r], [bk + r, y0], [bk, y0], [x0 + g, y0 + sp / 2], [bk, y0 + sp], [bk + r, y0 + sp], [x0, y0 + sp + r]];
        }
        pen.cut(P, true);
        pen.poly(Wd, 'wd-weldfill', true, '><title>' + esc(tip || 'Butt weld') + '</title></path');
    }

    /* ── The second view, beside the first: a weld detail, enlarged (or the end view of a tube) ── */
    function sideView(V, box) {
        var W = Math.round(Math.max(240, Math.min(560, box.clientWidth || 320)));
        if (V.ch === 'beam') { return filletDetail(V, W, 'tee'); }
        if (V.ch === 'lap') { return filletDetail(V, W, V.dbl ? 'dbl' : 'lap'); }
        if (V.ch === 'butt') { return V.type.id >= 4 ? tubeEnd(V, W) : buttDetail(V, W); }
        if (V.ch === 'plug') { return plugDetail(V, W); }
        return spotDetail(V, W);
    }
    /* ── The third view, full width under the others: a section to scale (or the side view of a beam on a base) ── */
    function sectionView(V, box) {
        /* laid out at least 560 wide, or 430 on a phone, so the loads keep apart. There the drawing is scaled down to fit */
        var bw = box.clientWidth || 600, W = Math.round(Math.max(bw < 420 ? 430 : 560, Math.min(900, bw)));
        if (V.ch === 'beam') { return beamSide(V, W); }
        if (V.ch === 'lap') { return filletCut(V, W); }
        if (V.ch === 'butt') { return V.type.id >= 4 ? buttDetail(V, W) : buttCut(V, W); }
        return lapCut(V, W);
    }

    /* a fillet weld, enlarged: leg z and throat a, on a lap joint, a double lap or a T-joint */
    function filletDetail(V, W, mode) {
        var pen = new Pen(), a = V.S.a || 0, z = a * Math.SQRT2, has = a > 0, an = has ? C.mm('a ' + nl(a)) : 'a', zn = has ? C.mm('z ' + nl(z)) : 'z', Z = mode === 'dbl' ? 46 : 60, tw = has ? 'Fillet weld, throat ' + nl(a) + ', leg ' + nl(z) : 'Fillet weld';
        if (mode === 'tee') {
            var TB = 30, TW = 34, xe = Z + 116;
            pen.cut(slabV(-TB, -Z - 64, 0, TW + 40, true, true), true, 'The base');
            pen.cut(slab(0, 0, xe, TW, false, true), false, 'The beam wall');
            fillet(pen, 0, 0, 1, -1, Z, tw);
            pen.line(0, 0, Z / 2, -Z / 2, 'wd-dimv');
            pen.line(Z / 2, -Z / 2, Z + 8, -Z / 2, 'wd-ext'); pen.text(Z + 11, -Z / 2 + 4, an, 'wd-dtxt');     /* between the two dimensions of the leg, clear of their lines */
            pen.hdim(0, Z, -Z - 22, null, 0, zn);
            pen.vdim(Z + 20 + C.tl(an), -Z, 0, 0, Z, zn, true);
            pen.text(-TB - 6, -Z - 44, 'Base', 'wd-small', 'end');
            pen.text(xe * 0.45, TW + 17, 'Beam wall', 'wd-small', 'middle');
            pen.cap('Fillet weld, enlarged', true);
            pen.cap('Throat a\u00a0=\u00a00.707\u00a0×\u00a0leg\u00a0z, from the root to the face of the weld');
            if (!has) { pen.cap('The throat is not entered here: the group is given by its throat area'); }
            return pen.svg('Fillet weld detail', Math.min(W, 330));
        }
        var TP = mode === 'dbl' ? 2 * Z + 34 : Z + 16, TB2 = 30, xl = -Z - 70, xr = 120;
        pen.cut(slab(xl, 0, xr, TB2, true, true), true, mode === 'dbl' ? 'Lower cover plate' : 'The base plate');
        pen.cut(slab(0, -TP, xr, 0, false, true), false, 'The welded part');
        if (mode === 'dbl') { pen.cut(slab(xl, -TP - TB2, xr, -TP, true, true), true, 'Upper cover plate'); fillet(pen, 0, -TP, -1, 1, Z, tw); }
        fillet(pen, 0, 0, -1, -1, Z, tw);
        pen.line(0, 0, -Z / 2, -Z / 2, 'wd-dimv');
        if (mode === 'dbl') {
            pen.line(-Z / 2, -Z / 2, -Z / 2 - 30, -Z / 2 - 30, 'wd-ext');
            pen.text(-Z / 2 - 33, -Z / 2 - 28, an, 'wd-dtxt', 'end');
        } else {
            pen.line(-Z / 2, -Z / 2, -Z / 2 - 40, -Z / 2 - 40, 'wd-ext'); pen.text(-Z / 2 - 43, -Z / 2 - 38, an, 'wd-dtxt', 'end');
            pen.hdim(-Z, 0, -TP - 18, 0, -TP, zn);
        }
        pen.vdim(-Z - 24, -Z, 0, 0, -Z, zn, false);
        if (mode === 'dbl') {
            pen.text(xr * 0.55, -TP - TB2 - 9, 'Cover plate', 'wd-small', 'middle');
            pen.text(xr + 8, -TP / 2 + 4, 'Part', 'wd-small');
            pen.text(xr * 0.55, TB2 + 17, 'Cover plate', 'wd-small', 'middle');
        } else {
            pen.text(xr - 2, -TP - 9, 'Welded part', 'wd-small', 'end');
            pen.text(xr * 0.55 - 20, TB2 + 17, 'Base plate', 'wd-small', 'middle');
        }
        pen.cap('Fillet weld, enlarged' + (V.inner ? ', around the inside of a hole' : ''), true);
        pen.cap('Throat a\u00a0=\u00a00.707\u00a0×\u00a0leg\u00a0z, from the root to the face');
        pen.cap(mode === 'dbl' ? 'Double lap: a weld on each side shares the load. Both legs are z' : 'Lap joint: one set of welds carries the load');
        if (!has) { pen.cap('The throat is not entered here: the group is given by its throat area'); }
        return pen.svg('Fillet weld detail', Math.min(W, 360));
    }

    /* a full penetration butt weld, enlarged */
    function buttDetail(V, W) {
        var pen = new Pen(), S = V.S, id = V.type.id, sp = 54, s = S.s;
        if (id === 3 || id === 5) {
            var TB = 30;
            pen.cut(slabV(-TB, -50, 0, sp + 50, true, true), false, 'The base');
            kJoint(pen, 0, 0, sp, 150, true, id === 5, 'Full penetration weld');
            pen.vdim(150 + 22, 0, sp, 150, 150, 's ' + nl(s), true);
            pen.lead(sp * 0.22, sp * 0.18, 60, -30, id === 5 ? 'Single bevel' : 'Double bevel');
            pen.text(-TB - 6, -32, 'Base', 'wd-small', 'end');
            pen.text(95, sp + 17, id === 5 ? 'Tube wall' : 'Plate', 'wd-small', 'middle');
            pen.cap('Butt weld, enlarged', true);
            pen.cap(id === 5 ? 'Bevelled from the outside and welded through the wall' : 'Bevelled both sides and welded from both sides');
        } else {
            vJoint(pen, -130, 130, 0, 0, sp, true, true, 'Full penetration butt weld');
            pen.vdim(130 + 22, 0, sp, 130, 130, 's ' + nl(s), true);
            pen.lead(-5, -4, -40, -30, 'Single V', 'end');
            pen.lead(7, sp + 3, 52, sp + 26, 'Root run');
            pen.text(-70, sp + 17, id === 4 ? 'Tube wall' : 'Plate', 'wd-small', 'middle');
            pen.cap('Butt weld, enlarged', true);
            pen.cap('Single V, welded from the top, with a root run below');
        }
        pen.cap('Full penetration: the throat is the plate thickness s');
        if (id === 1 || id === 2 || id === 3) {
            var Lw = id === 2 ? S.L / Math.cos((S.delta || 0) * PI / 180) : S.L, used = V.eff ? Lw - 2 * s : Lw;
            pen.cap((id === 2 ? 'Weld length L ÷ cos δ = ' + nl(Lw) + ', ' : 'Weld length ' + nl(Lw) + ', ') + (V.eff ? 'used ' + nl(Math.max(0, used)) + ' (less s at each end)' : 'all of it used'));
        } else {
            pen.cap('Weld area: π × (D − s) × s, around the tube');
        }
        return pen.svg('Butt weld detail, plate thickness ' + nl(s), Math.min(W, id === 4 || id === 5 ? 420 : 380));
    }

    /* the end of a tube: the ring of weld, D and s */
    function tubeEnd(V, W) {
        var pen = new Pen(), S = V.S, L = V.loads, R = 70, t = Math.max(4, Math.min(30, S.s / S.D * 140));
        pen.add('<circle cx="0" cy="0" r="' + f(Math.max(0, R - t / 2)) + '" class="wd-ring" stroke-width="' + f(t) + '"/>'); pen.ext(-R, -R); pen.ext(R, R);
        pen.add('<circle cx="0" cy="0" r="' + f(R - t) + '" class="wd-ringin"/>');
        pen.add('<circle cx="0" cy="0" r="' + f(Math.max(0, R)) + '" class="wd-weldring"><title>Butt weld, all round</title></circle>');
        pen.line(-R - 10, 0, R + 10, 0, 'wd-axis'); pen.line(0, -R - 10, 0, R + 10, 'wd-axis');
        var c45 = Math.SQRT1_2; pen.line(R * c45, -R * c45, R * c45 + 18, -R * c45 - 18, 'wd-ext'); pen.text(R * c45 + 21, -R * c45 - 20, 's ' + nl(S.s), 'wd-dtxt');
        pen.hdim(-R, R, R + 24, 0, 0, 'D ' + nl(S.D));
        if (L.T && L.T.on) { pen.turn(0, 0, R + 18, -0.95 * PI, -0.6 * PI, 'T', [-R * 0.8 - 8, -R - 8, 'end']); }
        if (L.Fz && L.Fz.on) { pen.perp(0, 0, true, 'Fz', 9, -9); }
        pen.cap('End view of the tube', true);
        pen.cap('The weld runs all round, through the wall s');
        return pen.svg('End view of the tube', Math.min(W, 320));
    }

    /* a plug or slot weld, enlarged: the hole in the top plate filled with weld, sheared where the plates meet */
    function plugDetail(V, W) {
        var pen = new Pen(), S = V.S, slot = V.type.id === 2, sp = 48, dp = Math.max(34, Math.min(150, S.d / Math.max(S.s, 1e-6) * sp)), x1 = dp / 2 + 74;
        pen.cut(slab(-x1, 0, x1, sp, true, true), true, 'The lower plate');
        pen.cut(slab(-x1, -sp, -dp / 2, 0, true, false), false, 'The plate with the ' + (slot ? 'slots' : 'holes'));
        pen.cut(slab(dp / 2, -sp, x1, 0, false, true), false, 'The plate with the ' + (slot ? 'slots' : 'holes'));
        var wd = join(arcCap(-dp / 2 - 3, dp / 2 + 3, -sp, 6), [[dp / 2, -sp], [dp / 2, 0]], arcCap(dp / 2 - 2, -dp / 2 + 2, 0, -8), [[-dp / 2, 0], [-dp / 2, -sp]]);
        pen.poly(wd, 'wd-weldfill', true, '><title>' + (slot ? 'Slot weld' : 'Plug weld') + '</title></path');
        pen.line(-dp / 2, 0, dp / 2, 0, 'wd-shear');
        pen.hdim(-dp / 2, dp / 2, -sp - 24, -sp - 3, -sp - 3, 'd ' + nl(S.d));
        pen.vdim(x1 + 20, -sp, 0, x1, x1, 's ' + nl(S.s), true);
        pen.text(-dp / 2 - 10, -sp - 9, 'Top plate', 'wd-small', 'end');
        pen.text(0, sp + 17, 'Lower plate', 'wd-small', 'middle');
        pen.cap((slot ? 'Slot weld across its width' : 'Plug weld') + ', enlarged', true);
        pen.cap('The weld fills a ' + (slot ? 'slot' : 'hole') + ' in the top plate and fuses into the plate below');
        pen.cap('Dashed: where it is sheared, ' + (slot ? 'area about d\u00a0×\u00a0L' : 'area π\u00a0d²\u00a0÷\u00a04'));
        return pen.svg((slot ? 'Slot' : 'Plug') + ' weld detail', Math.min(W, 380));
    }

    /* a spot weld nugget, enlarged */
    function spotDetail(V, W) {
        var pen = new Pen(), S = V.S, id = V.type.id, sp = 34, rx = Math.max(20, Math.min(80, S.d / Math.max(S.s, 1e-6) * sp / 2)), x1 = rx + 80, n = id === 2 ? 3 : 2;
        var H = n * sp, ry = (n - 1) * sp / 2 + 0.62 * sp, cy = (n * sp) / 2 - sp;
        for (var k = 0; k < n; k++) { pen.cut(slab(-x1, -sp + k * sp, x1, k * sp, true, true), k % 2 === 1, 'Sheet ' + (k + 1)); }
        pen.add('<ellipse cx="0" cy="' + f(cy) + '" rx="' + f(rx) + '" ry="' + f(ry) + '" class="wd-weldfill"><title>Spot weld nugget</title></ellipse>');
        for (var j = 1; j < n; j++) { pen.line(-rx * 0.97, -sp + j * sp, rx * 0.97, -sp + j * sp, 'wd-shear'); }
        pen.line(-rx, cy, -rx, -sp - 22, 'wd-ext'); pen.line(rx, cy, rx, -sp - 22, 'wd-ext'); pen.dim(-rx, -sp - 18, rx, -sp - 18, 'd ' + nl(S.d), true);
        pen.vdim(x1 + 20, -sp, 0, x1, x1, 's ' + nl(S.s), true);
        if (id === 3) {
            pen.arrow(0, -sp - 34, 0, -sp - 70, 'F', [6, -sp - 58, 'start']); pen.arrow(0, H - sp + 6, 0, H - sp + 42, 'F', [6, H - sp + 34, 'start']);
        }
        pen.text(-x1 * 0.6, -sp - 9, 'Sheet', 'wd-small', 'middle');
        pen.cap('Spot weld, enlarged', true);
        pen.cap('A nugget of diameter d fused through the sheets');
        pen.cap(id === 3 ? 'F pulls the sheets apart across the nugget, area π\u00a0d²\u00a0÷\u00a04' : id === 2 ? 'Dashed: two planes of shear, each of area π\u00a0d²\u00a0÷\u00a04' : 'Dashed: where it is sheared, area π\u00a0d²\u00a0÷\u00a04');
        return pen.svg('Spot weld detail', Math.min(W, 360));
    }

    /* section A–A through butt welded plates, or a plate welded end on to a base, to scale */
    function buttSpan(V) { var S = V.S, id = V.type.id; if (id === 3) { var e3 = V.loads.e ? V.loads.e.v : 0; return Math.max(1.3 * e3, 0.8 * S.L); } var d = S.L / 2 * Math.tan((id === 2 ? S.delta : 0) * PI / 180); return 2 * (0.6 * S.L + d); }
    function buttCut(V, W) {
        var pen = new Pen(), S = V.S, L = V.loads, id = V.type.id, s = S.s, span = buttSpan(V);
        var sc = Math.min((W - 220) / span, 8), sp = Math.max(5, s * sc), big = s * sc < 5, X = function (x) { return x * sc; };
        if (id === 3) {
            var TB = Math.max(14, sp * 1.4), Lp = X(span), e3 = L.e ? L.e.v : 0;
            var bt = -0.6 * sp - 20;
            pen.cut(slabV(-TB, bt, 0, 1.6 * sp + 20, true, true), false, 'The base');
            kJoint(pen, 0, 0, sp, Lp, false, false, 'Full penetration weld');
            var xr = Lp;
            if (L.Fz && L.Fz.on) { var zb = sp >= 16; pen.arrow(xr + 6, sp / 2, xr + 50, sp / 2, 'Fz', zb ? [xr + 55, sp / 2 + 4, 'start'] : [xr + 28, -6, 'middle']); xr += zb ? 74 : 56; }
            pen.vdim(xr + 18, 0, sp, Lp, Lp, 's ' + nl(s), true);
            if (L.Fy && L.Fy.on) { var fx = X(e3); pen.perp(fx, -22, false, 'Fy', fx + 9, -29); pen.line(fx, -16, fx, -2, 'wd-ext'); pen.hdim(0, fx, -44, bt > -44 ? bt : null, -28, 'e ' + nl(e3)); }
            pen.text(-TB - 6, 1.6 * sp + 14, 'Base', 'wd-small', 'end');
            pen.cap('Section A–A' + (big ? ' (the plate thickness is exaggerated)' : ''), true);
            pen.cap('Plan view of the plate welded to the base. Fy acts into the page');
            return pen.svg('Section A–A through the plate and the base', W);
        }
        var Pw = span / 2, dl = id === 2 ? S.delta * PI / 180 : 0, d = S.L / 2 * Math.tan(dl), xw = Pw + d - 2 * d * 0.22;
        /* the plates either side of the weld, cut off where they carry on, so that their thickness shows */
        var hwin = Math.min(span / 2, Math.max(10 * s, 0.12 * span)), x0w = xw - hwin;
        span = 2 * hwin; sc = Math.min((W - 220) / span, 8); sp = Math.max(5, s * sc); big = s * sc < 5;
        X = function (x) { return (x - x0w) * sc; };
        vJoint(pen, 0, X(xw + hwin), X(xw), 0, sp, true, true, 'Full penetration butt weld');
        var fn = id === 1 ? L.Fn : L.F, xr = X(xw + hwin), xl = 0;
        if (fn && fn.on) {
            /* the names beyond the arrow heads, clear of the extension lines of s; above them when the plate is thin */
            var fl = id === 1 ? 'Fn' : 'F', ly = sp >= 16 ? sp / 2 + 4 : -6, lw = fl.length * 7 + 4;
            pen.arrow(-6, sp / 2, -50, sp / 2, fl, sp >= 16 ? [-55, ly, 'end'] : [-28, ly, 'middle']); xl = -56 - lw;
            pen.arrow(xr + 6, sp / 2, xr + 50, sp / 2, fl, sp >= 16 ? [xr + 55, ly, 'start'] : [xr + 28, ly, 'middle']); xr += sp >= 16 ? 56 + lw : 56;
        }
        pen.vdim(xr + 18, 0, sp, X(xw + hwin), X(xw + hwin), 's ' + nl(s), true);
        if (id === 1) {
            var xc = X(xw), xa = X(x0w + 0.18 * span), xb = X(x0w + 0.82 * span), xt = X(x0w + 0.66 * span);
            if (L.Ft && L.Ft.on) { pen.perp(xc - 34, -20, true, 'Ft', xc - 43, -27, 'end'); pen.perp(xc + 34, -20, false, 'Ft', xc + 43, -27); }
            if (L.M2 && L.M2.on) {
                var mx = xa; pen.turn(mx, sp / 2, 20, 0.75 * PI, 1.65 * PI, 'M2', [mx - 24, sp / 2 - 18, 'end']);
                var mx2 = xb; pen.turn(mx2, sp / 2, 20, -0.25 * PI, 0.65 * PI, 'M2', [mx2 + 24, sp / 2 + 26, 'start']);
            }
            if (L.T && L.T.on) { pen.ring(xt, sp / 2, 7, Math.max(18, sp * 0.9), 'T'); }
            void xl;
        }
        pen.cap('Section A–A' + (big ? ' (the plate thickness is exaggerated)' : ''), true);
        pen.cap(id === 1 ? 'Across the weld. Ft acts along the weld, square to the page. M2 bends the plates about the weld. T twists them about their length' : 'Across the weld, which runs at δ to the line square to the load');
        return pen.svg('Section A–A across the butt weld', W);
    }

    /* the centroid G as the main view places it, and the extent of the part */
    function gOf(V, sh) {
        var a = V.S.a || 0, mx0 = 1e9, mx1 = -1e9, my0 = 1e9, my1 = -1e9;
        (sh.parts[0] || []).forEach(function (q) { mx0 = Math.min(mx0, q[0]); mx1 = Math.max(mx1, q[0]); my0 = Math.min(my0, q[1]); my1 = Math.max(my1, q[1]); });
        var mcx = sh.vec && sh.vec.c ? sh.vec.c[0] : (mx0 + mx1) / 2, mcy = sh.vec && sh.vec.c ? sh.vec.c[1] : (my0 + my1) / 2;
        var ox = V.ch === 'lap' && sh.centred ? mcx : 0, oy = V.ch === 'lap' && sh.centred ? mcy : 0, own = weldCentroid(sh.welds, a) || [mcx, mcy];
        var G = V.ch === 'lap' && V.G ? [ox + V.G.x, oy + V.G.y] : V.ch === 'beam' && V.G ? [own[0], V.G.y] : own;
        return { G: G, box: [mx0, my0, mx1, my1] };
    }
    /* where section A–A cuts the welds of a group in the plane: along x through G, or along y for welds that run along x */
    function crossCount(sh, vert, c) {
        var k = 0;
        sh.welds.forEach(function (w) {
            var p = w.p, n = p.length, i;
            for (i = 0; i < (w.closed ? n : n - 1); i++) { var A = p[i], B = p[(i + 1) % n], a1 = (vert ? A[0] : A[1]) - c, b1 = (vert ? B[0] : B[1]) - c; if ((a1 < 0) !== (b1 < 0)) { k++; } }
        });
        return k;
    }
    function cutOf(V, sh) {
        var q = gOf(V, sh), vert = [2, 8, 33, 34, 35].indexOf(V.type.id) >= 0, b = q.box;
        var lo = vert ? b[0] : b[1], hi = vert ? b[2] : b[3], g = vert ? q.G[0] : q.G[1], ext = hi - lo;
        function clamp(c) { return Math.min(hi - 0.06 * ext, Math.max(lo + 0.06 * ext, c)); }
        /* off G where loads are drawn round it, as long as the cut still meets as many welds */
        var Fon = V.loads.F && V.loads.F.on, tries = sh.centred && !Fon ? [0] : [0.25, -0.25, 0.35, -0.35, 0.15, -0.15, 0.42, -0.42, 0], need = Math.max(1, crossCount(sh, vert, clamp(g))), c = null;
        /* keep clear of the loads drawn at G and at the point of F, and of the figures of the dimensions the cut runs through */
        var keep = [[g, 0.14 * ext]], ox = sh.centred ? (b[0] + b[2]) / 2 : 0, oy = sh.centred ? (b[1] + b[3]) / 2 : 0;
        if (Fon && V.loads.X && V.loads.Y) { keep.push([vert ? ox + V.loads.X.v : oy + V.loads.Y.v, 0.3 * ext]); }
        if (vert) { sh.dims.forEach(function (d) { if (d.o === 'h') { keep.push([(d.a + d.b) / 2, 0.16 * ext]); } }); }
        function clear(v) { return keep.every(function (k) { return Math.abs(v - k[0]) > k[1]; }); }
        [true, false].forEach(function (strict) {
            tries.forEach(function (k) { var v = clamp(g + k * ext); if (c === null && crossCount(sh, vert, v) >= need && (!strict || clear(v))) { c = v; } });
        });
        return { vert: vert, c: c === null ? clamp(g) : c, G: q.G };
    }
    /* section A–A through fillet welds in the plane: the part on the base plate, widths to scale */
    function filletCut(V, W) {
        var sh = shape('lap', V.type, V.S, V.inner), part = sh.parts[0], pen = new Pen(), id = V.type.id, S = V.S, a = S.a || 0, z = a * Math.SQRT2;
        if (!part || !part.length) { return ''; }
        var cu = cutOf(V, sh), vert = cu.vert, c0 = cu.c;
        function U(q) { return vert ? q[1] : q[0]; } function Cc(q) { return vert ? q[0] : q[1]; }
        /* where the outline of the part crosses the cut */
        var xs = [], n = part.length, i;
        for (i = 0; i < n; i++) {
            var p = part[i], q = part[(i + 1) % n], pc = Cc(p) - c0, qc = Cc(q) - c0;
            if ((pc < 0) !== (qc < 0)) { xs.push(U(p) + (U(q) - U(p)) * pc / (pc - qc)); }
        }
        xs.sort(function (A, B) { return A - B; });
        var iv = []; for (i = 0; i + 1 < xs.length; i += 2) { iv.push([xs[i], xs[i + 1]]); }
        if (!iv.length) { return ''; }
        var u0 = iv[0][0], u1 = iv[iv.length - 1][1], wpart = Math.max(u1 - u0, 1e-6), m = Math.max(0.22 * wpart, 2.5 * z);
        /* the welds the cut crosses, and the side of the edge each lies on */
        var cr = [];
        sh.welds.forEach(function (w) {
            var pts = w.p, k, nn = pts.length;
            for (k = 0; k < (w.closed ? nn : nn - 1); k++) {
                var A = pts[k], B = pts[(k + 1) % nn], ac = Cc(A) - c0, bc = Cc(B) - c0;
                if ((ac < 0) === (bc < 0)) { continue; }
                var dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy) || 1, nx = dy / l * (w.inner ? -1 : 1), ny = -dx / l * (w.inner ? -1 : 1), nu = vert ? ny : nx;
                if (Math.abs(nu) < 0.2) { continue; }
                cr.push([U(A) + (U(B) - U(A)) * ac / (ac - bc), nu > 0 ? 1 : -1]);
            }
        });
        var span = wpart + 2 * m, sc = Math.min((W - 190) / span, 6), X = function (u) { return (u - u0 + m) * sc; };
        var zp = a > 0 ? Math.max(3, z * sc) : Math.max(5, Math.min(14, 0.04 * wpart * sc)), tp = V.dbl ? Math.max(2 * zp + 10, 22) : Math.max(1.6 * zp, 16), tb = Math.max(12, Math.min(26, tp * 0.8));
        var inner = V.inner && V.type.inner;
        var xL = 0, xR = X(u1 + m);
        pen.cut(slab(xL, 0, xR, tb, true, true), true, V.dbl ? 'Lower cover plate' : 'The base plate');
        if (V.dbl) { pen.cut(slab(xL, -tp - tb, xR, -tp, true, true), true, 'Upper cover plate'); }
        if (inner) {
            /* the plate with the hole lies outside the shape */
            pen.cut(slab(xL, -tp, X(u0), 0, true, false), false, 'The plate with the hole');
            pen.cut(slab(X(u1), -tp, xR, 0, false, true), false, 'The plate with the hole');
        } else {
            iv.forEach(function (r) { pen.cut([[X(r[0]), -tp], [X(r[1]), -tp], [X(r[1]), 0], [X(r[0]), 0]], false, 'The welded part'); });
        }
        if ((id === 34 || id === 35) && !inner) {   /* the upright leg of the angle, at its heel */
            var hl = Math.min(X(u0) + Math.max(tp, 10), X(u1));
            pen.cut([[X(u0), -tp - Math.min(70, (u1 - u0) * sc)], [hl, -tp - Math.min(70, (u1 - u0) * sc)], [hl, -tp], [X(u0), -tp]], false, 'The upright leg of the angle');
        }
        cr.forEach(function (w) {
            fillet(pen, X(w[0]), 0, w[1], -1, zp, 'Fillet weld, throat ' + nl(a));
            if (V.dbl) { fillet(pen, X(w[0]), -tp, w[1], 1, zp, 'Fillet weld, throat ' + nl(a)); }
        });
        /* the widths cut, named where they match a size */
        function sym(v) {
            var best = ''; ['B', 'H', 'D', 's', 't', 'L1', 'L2', 'L3'].forEach(function (k) { if (best === '' && S[k] > 0 && Math.abs(S[k] - v) < 1e-6 * Math.max(1, v) + 1e-6) { best = k; } });
            return best ? best + ' ' + nl(v) : nl(v);
        }
        var ytop = V.dbl ? -tp - tb : -tp, named = function (v) { return sym(v).indexOf(' ') > 0; };
        if ((id === 34 || id === 35)) { ytop = -tp - Math.min(70, (u1 - u0) * sc); }
        if (!inner) {
            iv.forEach(function (r) { if (named(r[1] - r[0])) { pen.hdim(X(r[0]), X(r[1]), ytop - 22, V.dbl ? -tp - tb : -tp, V.dbl ? -tp - tb : -tp, sym(r[1] - r[0])); } });
        } else if (named(u1 - u0)) {
            pen.hdim(X(u0), X(u1), ytop - 22, -tp, -tp, sym(u1 - u0));
        }
        if (cr.length) {
            var w0 = cr.reduce(function (mm, w) { return w[0] < mm[0] ? w : mm; }, cr[0]), wx = X(w0[0]) + w0[1] * zp * 0.35, wy = -zp * 0.35;
            pen.lead(wx, wy, X(w0[0]) + w0[1] * (zp + 30), V.dbl ? tb + 22 : -tp - 8, a > 0 ? 'fillet weld, a ' + nl(a) : 'fillet weld', w0[1] < 0 ? 'end' : null);
        }
        var fxOn = V.loads.Fx && V.loads.Fx.on && id >= 33 && id <= 35;
        if ((id === 34 || id === 35) && S.e > 0) {
            var ex = X(u0 + S.e);
            if (fxOn) { pen.perp(ex, -tp / 2, false, 'Fx', ex + 9, -tp - 6); }
            pen.hdim(X(u0), ex, tb + 24, tb + 2, fxOn ? -tp / 2 + 8 : 0, 'e ' + nl(S.e));
        }
        if (id === 33 && fxOn) { var mxp = (X(u0) + X(u1)) / 2; pen.perp(mxp, -tp / 2, false, 'Fx', mxp + 9, -tp - 6); }
        pen.text(xR + 8, -tp / 2 + 4, inner ? 'Plate with the hole' : id === 34 || id === 35 ? 'angle' : 'Part', 'wd-small');
        pen.text(xR + 8, tb / 2 + 4, V.dbl ? 'Cover plates' : id === 34 || id === 35 ? 'gusset' : 'Base plate', 'wd-small');
        pen.cap('Section A–A', true);
        pen.cap((vert ? 'Across the length, ' : 'Along the width, ') + 'through the welds in the section plane. The plate thicknesses are nominal, as they are not used');
        return pen.svg('Section A–A through the welded part and the base', W);
    }

    /* section A–A through the first row of plug, slot or spot welds, to scale */
    function lapGeom(V) {
        var S = V.S, n = Math.max(1, Math.round(S.i)), rows = n >= 2 ? 2 : 1, cols = Math.ceil(n / rows), d = S.d, slot = V.ch === 'plug' && V.type.id === 2;
        var Ls = slot ? Math.max(S.L, d) : d, px = Math.max(Ls + 2 * d, 3 * d), py = 3 * d;
        return { n: n, rows: rows, cols: cols, d: d, slot: slot, Ls: Ls, px: px, py: py, Wp: cols * px, Hp: rows * py };
    }
    function lapCut(V, W) {
        var pen = new Pen(), S = V.S, id = V.type.id, gm = lapGeom(V), L = V.loads, s = S.s, plug = V.ch === 'plug';
        var span = 1.5 * gm.Wp, sc = Math.min((W - 220) / span, 10), sp = Math.max(5, s * sc), big = s * sc < 5, X = function (x) { return (x + 0.25 * gm.Wp) * sc; };
        var tens = V.ch === 'spot' && id === 3, dbl = V.ch === 'spot' && id === 2, xs = [];
        for (var c = 0; c < gm.cols; c++) { xs.push((c + 0.5) * gm.px); }
        var x0 = X(0), xw = X(gm.Wp), lf = L.F || L.Fs || L.Fn, on = lf && lf.on;
        if (tens) {
            var hf = Math.max(24, Math.min(70, 0.22 * gm.Wp * sc));
            pen.cut([[x0, -sp - hf], [x0 + sp, -sp - hf], [x0 + sp, -sp], [xw - sp, -sp], [xw - sp, -sp - hf], [xw, -sp - hf], [xw, 0], [x0, 0]], false, 'Upper sheet');
            pen.cut([[x0, 0], [xw, 0], [xw, sp + hf], [xw - sp, sp + hf], [xw - sp, sp], [x0 + sp, sp], [x0 + sp, sp + hf], [x0, sp + hf]], true, 'Lower sheet');
            xs.forEach(function (x) { pen.add('<ellipse cx="' + f(X(x)) + '" cy="0" rx="' + f(Math.max(2.5, S.d / 2 * sc)) + '" ry="' + f(Math.max(2, 0.62 * sp)) + '" class="wd-weldfill"><title>Spot weld</title></ellipse>'); });
            if (on) {
                [x0 + sp / 2, xw - sp / 2].forEach(function (x, k) { pen.arrow(x, -sp - hf - 4, x, -sp - hf - 40, k ? null : 'F', [x + 7, -sp - hf - 26, 'start']); pen.arrow(x, sp + hf + 4, x, sp + hf + 40, k ? null : 'F', [x + 7, sp + hf + 30, 'start']); });
            }
            pen.vdim(xw + 20, -sp, 0, xw, xw, 's ' + nl(s), true);
            pen.cap('Section A–A' + (big ? ' (the sheet thickness is exaggerated)' : ''), true);
            pen.cap('The sheets are pulled apart perpendicular to the welds: each nugget carries tension');
            return pen.svg('Section A–A through the spot welds in tension', W);
        }
        /* the top plate runs off to the right, the lower one to the left; a double shear joint has a sheet each side of the middle one */
        if (plug) {
            var hw = (gm.slot ? gm.Ls : gm.d) / 2, prev = x0;
            pen.cut(slab(X(-0.25 * gm.Wp), 0, xw, sp, true, false), true, 'The lower plate');
            xs.forEach(function (x) { pen.cut([[prev, -sp], [X(x - hw), -sp], [X(x - hw), 0], [prev, 0]], false, 'The plate with the ' + (gm.slot ? 'slots' : 'holes')); prev = X(x + hw); });
            pen.cut(slab(prev, -sp, X(1.25 * gm.Wp), 0, false, true), false, 'The plate with the ' + (gm.slot ? 'slots' : 'holes'));
            xs.forEach(function (x) {
                var a0 = X(x - hw), a1 = X(x + hw), ch = Math.max(1, sp * 0.12);
                pen.poly(join(arcCap(a0 - 1.5, a1 + 1.5, -sp, ch), [[a1, -sp], [a1, 0]], arcCap(a1 - 1, a0 + 1, 0, -Math.max(1, sp * 0.18)), [[a0, 0], [a0, -sp]]), 'wd-weldfill', true, '><title>' + (gm.slot ? 'Slot weld' : 'Plug weld') + '</title></path');
                pen.line(a0, 0, a1, 0, 'wd-shear');
            });
        } else {
            pen.cut(slab(X(-0.25 * gm.Wp), 0, xw, sp, true, false), true, 'Lower sheet');
            pen.cut(slab(x0, -sp, X(1.25 * gm.Wp), 0, false, true), false, 'Upper sheet');
            if (dbl) { pen.cut(slab(X(-0.25 * gm.Wp), -2 * sp, xw, -sp, true, false), true, 'Top sheet'); }
            xs.forEach(function (x) {
                var cx = X(x), rx = Math.max(2.5, S.d / 2 * sc), cy = dbl ? -sp / 2 : 0, ry = dbl ? sp / 2 + 0.62 * sp : Math.max(2, 0.62 * sp);
                pen.add('<ellipse cx="' + f(cx) + '" cy="' + f(cy) + '" rx="' + f(rx) + '" ry="' + f(ry) + '" class="wd-weldfill"><title>Spot weld</title></ellipse>');
                pen.line(cx - rx * 0.95, 0, cx + rx * 0.95, 0, 'wd-shear'); if (dbl) { pen.line(cx - rx * 0.95, -sp, cx + rx * 0.95, -sp, 'wd-shear'); }
            });
        }
        var xl = X(-0.25 * gm.Wp), xr = X(1.25 * gm.Wp);
        if (on) {
            pen.arrow(xl - 6, sp / 2, xl - 50, sp / 2, 'F', [xl - 28, sp / 2 + (dbl ? 20 : -9), 'middle']);
            if (dbl) { pen.arrow(xl - 6, -1.5 * sp, xl - 50, -1.5 * sp); }
            /* beyond the arrow head, clear of the extension lines of s; above them when the sheet is thin */
            pen.arrow(xr + 6, -sp / 2, xr + 50, -sp / 2, 'F', sp >= 16 ? [xr + 55, -sp / 2 + 4, 'start'] : [xr + 28, -sp - 6, 'middle']);
        }
        var tx = xr + (on ? (sp >= 16 ? 70 : 58) : 0) + 18;
        pen.vdim(tx, -sp, 0, xr, xr, 's ' + nl(s), true);
        var w0 = xs[0], hw0 = plug ? (gm.slot ? gm.Ls : gm.d) / 2 : S.d / 2, ytop = dbl ? -2 * sp : -sp;
        pen.hdim(X(w0 - hw0), X(w0 + hw0), ytop - 18, plug ? -sp - 2 : 0, plug ? -sp - 2 : 0, plug && gm.slot ? 'L ' + nl(S.L) : 'd ' + nl(S.d));
        pen.cap('Section A–A' + (big ? ' (the plate thickness is exaggerated)' : ''), true);
        pen.cap(plug ? (gm.slot ? 'Along the slots. ' : 'Through the plugs. ') + 'Dashed: the area that is sheared where the plates meet' : dbl ? 'The middle sheet and the outer sheets are pulled in opposite directions, so each weld is in double shear' : 'Each weld is sheared where the sheets meet. The load is eccentric, so the joint also bends slightly');
        return pen.svg('Section A–A through the lap joint', W);
    }

    /* The welds of a beam on a base as the side view shows them, looking from the left of the weld group. A weld that runs
       across the view (a horizontal line of the group) is seen end on: its section, a fillet in the corner against the base,
       on the outside of the part. A weld that runs up and down the group is seen face on: a strip as wide as the leg along
       the base, solid on the near face and dashed when it lies on the far face, behind the part. */
    function inPoly(p, x, y) {
        var c = false;
        for (var i = 0, j = p.length - 1; i < p.length; j = i++) {
            if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) { c = !c; }
        }
        return c;
    }
    function sideWelds(pen, V, sc, lw, tip) {
        var sh = shape('beam', V.type, V.S, V.inner), y0 = Infinity, y1 = -Infinity, x0 = Infinity, x1 = -Infinity;
        sh.parts.forEach(function (p) { p.forEach(function (q) { y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); }); });
        var eps = 1e-4 * Math.max(x1 - x0, y1 - y0, 1e-9), near = [], far = [], prof = [];
        function inPart(x, y) { return sh.parts.some(function (p) { return inPoly(p, x, y); }); }
        function Y(y) { return (y - y0) * sc; }
        function addProfile(x, y, hid) {
            var dir = inPart(x, y + 20 * eps) ? -1 : inPart(x, y - 20 * eps) ? 1 : (y - y0 < (y1 - y0) / 2 ? -1 : 1);
            if (hid) { dir = -dir; }
            if (!prof.some(function (q) { return Math.abs(q.y - Y(y)) < 1.5 && q.d === dir; })) { prof.push({ y: Y(y), d: dir, hid: hid }); }
        }
        sh.welds.forEach(function (w) {
            var p = w.p, n = p.length, segs = n - 1 + (w.closed ? 1 : 0), i;
            for (i = 0; i < segs; i++) {
                var a = p[i], b = p[(i + 1) % n], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
                if (!(len > 0)) { continue; }
                if (Math.abs(b[1] - a[1]) <= 0.02 * len) { addProfile((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, w.inner); continue; }
                var xm = (a[0] + b[0]) / 2, ym = (a[1] + b[1]) / 2, span = [Math.min(a[1], b[1]), Math.max(a[1], b[1])];
                var right = inPart(xm + eps, ym), left = inPart(xm - eps, ym);
                if (!w.inner && right && !left) { near.push(span); } else { far.push(span); }
            }
            /* the turning points of a curved weld are seen end on too */
            for (i = 0; i < n; i++) {
                if (!w.closed && (i === 0 || i === n - 1)) { continue; }
                var pv = p[(i - 1 + n) % n], nx = p[(i + 1) % n], d1 = p[i][1] - pv[1], d2 = nx[1] - p[i][1];
                if (d1 * d2 < 0) { addProfile(p[i][0], p[i][1], w.inner); }
            }
        });
        function merge(list) {
            list.sort(function (u, v) { return u[0] - v[0]; });
            var out = [];
            list.forEach(function (s) { var l = out[out.length - 1]; if (l && s[0] <= l[1] + eps) { l[1] = Math.max(l[1], s[1]); } else { out.push([s[0], s[1]]); } });
            return out;
        }
        var vis = merge(near), hid = merge(far);
        /* the far face shows only where the near face does not hide it */
        var hidOut = [];
        hid.forEach(function (h) {
            var parts = [[h[0], h[1]]];
            vis.forEach(function (v) { parts = [].concat.apply([], parts.map(function (q) { if (v[1] <= q[0] || v[0] >= q[1]) { return [q]; } var r = []; if (v[0] > q[0]) { r.push([q[0], v[0]]); } if (v[1] < q[1]) { r.push([v[1], q[1]]); } return r; })); });
            parts.forEach(function (q) { if (q[1] - q[0] > eps) { hidOut.push(q); } });
        });
        hidOut.forEach(function (q) { pen.add('<rect x="0" y="' + f(Y(q[0])) + '" width="' + f(lw) + '" height="' + f(Y(q[1]) - Y(q[0])) + '" class="wd-weldhid"><title>' + esc(tip + ', on the far face') + '</title></rect>'); });
        vis.forEach(function (q) { pen.add('<rect x="0" y="' + f(Y(q[0])) + '" width="' + f(lw) + '" height="' + f(Y(q[1]) - Y(q[0])) + '" class="wd-weldfill"><title>' + esc(tip) + '</title></rect>'); });
        prof.forEach(function (q) {
            if (q.hid) { pen.poly([[0, q.y], [lw, q.y], [0, q.y + q.d * lw]], 'wd-weldhid', true, '><title>' + esc(tip + ', inside the section') + '</title></path'); }
            else { fillet(pen, 0, q.y, 1, q.d, lw, tip); }
        });
    }

    /* a beam welded to a base, from the side: the loads out of the plane of the welds */
    function beamSide(V, W) {
        var S = V.S, L = V.loads, pen = new Pen(), Hs = V.Hs, a = S.a || 0, z = a * Math.SQRT2;
        var e = L.e && L.e.on !== false ? L.e.v : 0, Z = L.Z ? L.Z.v : 0, Lb = Math.max(e, Z, 0.8 * Hs) * 1.25 + 0.2 * Hs;
        var sc = Math.min((W - 200) / Lb, (W < 400 ? 170 : 230) / Hs), H = Hs * sc, Lp = Lb * sc, gy = (V.G ? V.G.y : Hs / 2) * sc;
        pen.cut(slabV(-16, -26, 0, H + 26, true, true), true, 'The base');
        pen.poly([[0, 0], [Lp, 0], [Lp, H], [0, H]], 'wd-part', true, '><title>The beam</title></path');
        var lw = a > 0 ? Math.max(3, z * sc) : Math.max(5, Math.min(12, 0.06 * H));
        sideWelds(pen, V, sc, lw, 'Fillet weld' + (a > 0 ? ', throat ' + nl(a) : ''));
        pen.line(-24, gy, Lp + 14, gy, 'wd-axis');
        if (V.twoPts) { pen.line(0, 0, -24, -14, 'wd-dim'); pen.text(-26, -16, '1', 'wd-pt', 'end'); pen.line(0, H, -24, H + 14, 'wd-dim'); pen.text(-26, H + 26, '2', 'wd-pt', 'end'); }
        var symH = S.H !== undefined ? 'H' : S.D !== undefined ? 'D' : S.L !== undefined ? 'L' : S.H1 !== undefined ? 'H1 + H2' : 'H';
        pen.vdim(-44, 0, H, -16, -16, symH + ' ' + nl(Hs), false);
        var xr = Lp + 14;
        if (L.Fz && L.Fz.on) { pen.arrow(Lp + 4, gy, Lp + 50, gy, 'Fz', [Lp + 30, gy - 8, 'middle']); xr = Lp + 56; }
        if (L.Fy && L.Fy.on) { var fx = e * sc; pen.arrow(fx, -50, fx, 0, 'Fy', [fx + 5, -38, 'start']); pen.hdim(0, fx, -28, -26, null, 'e ' + nl(e)); }
        if (L.M && L.M.on) { pen.turn(Math.max(34, lw + 26), H / 2, 18, 0.7 * PI, 1.6 * PI, 'M', [Math.max(34, lw + 26) - 4, H / 2 - 24, 'end']); }
        if (L.T && L.T.on) { pen.ring(Lp * 0.72, gy, 7, Math.max(20, Math.min(H * 0.45, 40)), 'T'); }
        if (L.F && L.F.on) {
            var p = [Z * sc, L.Y.v * sc], dl = L.delta.v * PI / 180;
            pen.add('<circle cx="' + f(p[0]) + '" cy="' + f(p[1]) + '" r="2.5" class="wd-loadhead"/>');
            pen.arrow(p[0], p[1], p[0] + 44 * Math.cos(dl), p[1] + 44 * Math.sin(dl), 'F', [p[0] + 48 * Math.cos(dl) + 4, p[1] + 48 * Math.sin(dl) + 10, 'start']);
            pen.line(p[0], p[1], p[0] + 30, p[1], 'wd-ext'); pen.poly(arcPts(p[0], p[1], 24, 0, dl, 8), 'wd-dimarc'); pen.text(p[0] + 30, p[1] + 14, 'δ', 'wd-dtxt');
            var yb = Math.max(H + 26, p[1]) + 22; pen.hdim(0, p[0], yb, H + 26, p[1] + 3, 'Z ' + nl(Z));
            var xr2 = Math.max(xr, p[0] + 60) + 10; pen.vdim(xr2, 0, p[1], Lp, p[0] + 4, 'Y ' + nl(L.Y.v), true);
        }
        pen.text(-18, -32, 'Base', 'wd-small', 'end');
        pen.cap('Side view: the beam welded end on to the base', true);
        pen.cap(a > 0 ? 'Fillet welds, leg z = ' + nl(z) + ' for the throat a = ' + nl(a) : 'Fillet welds drawn nominal: this weld group is given by its throat area and moment of inertia');
        return pen.svg('Side view of the beam and its loads', W);
    }

    window.WELDDRAW = { main: mainView, side: sideView, section: sectionView, shape: shape, centroid: weldCentroid };
})();
