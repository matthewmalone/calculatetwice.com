/* gasket.js – a bolted flange joint with a gasket inside the bolts: the bolt loads to seat the gasket and to hold it tight after ASME VIII,
   the gasket stress at assembly and in operation after the values of EN 13555, and the drawings. mm, N, MPa. Shared code: section-draw.js. */
(function () {
    'use strict';
    var PI = Math.PI, D = window.SECDRAW;
    /* ── Data ── gaskets: name, group, factor m and seating stress y (MPa) of ASME VIII, and the values of EN 1591-2 or null. A: stresses at assembly QA (MPa). L: for the class
       10^-n mg/(s m) the least stress at assembly and then the least stress in operation after each QA, each at 10, 40, 80 and 160 bar. S: temperature (°C), highest stress and
       share left after creep. ring: a ring joint */
    var GASKETS = {
        graph: { n: 'Graphite sheet with tanged steel core, 2 mm', g: 'Graphite sheet', m: 2, y: 17.2, en: { A: [20,40,60,80,100,160], L: {0:[[null,10],[null,10],[null,10],[null,10],[null,10],[null,10],[null,10]],1:[[10,15,27],[null,10],[null,10],[null,10],[null,10],[null,10],[10,10]],2:[[23,41,60],[],[],[null,10],[null,10],[null,10],[10,10]],3:[[49,84,96],[],[],[],[],[null,39],[10,12]],4:[[93,139],[],[],[],[],[],[16,95]],5:[[135,200],[],[],[],[],[],[130]]}, S: [[20,200,1],[300,140,0.78],[450,120,0.62]] } },
        grapht: { n: 'Graphite sheet with tanged steel core, second type, 2.1 mm', g: 'Graphite sheet', m: 2, y: 17.2, en: { A: [20,40,60,80,100,160], L: {1:[[10,10],[null,10],[null,10],[null,10],[null,10],[null,10],[null,10]],2:[[28,47],[],[],[null,11],[null,10],[null,10],[null,10]],3:[[62,88],[],[],[],[],[null,36],[null,10]],4:[[94,122],[],[],[],[],[],[10,29]],5:[[124,149],[],[],[],[],[],[33,117]]}, S: [[20,200,1],[300,120,1],[400,120,1]] } },
        graphm: { n: 'Graphite sheet with thin metal layers, 2.1 mm', g: 'Graphite sheet', m: 2, y: 17.2, en: { A: [20,40,60,80,100,160], L: {1:[[null,10],[null,10],[null,10],[null,10],[null,10],[null,10],[null,10]],2:[[10,30],[],[null,10],[null,10],[null,10],[null,10],[null,10]],3:[[38,72],[],[],[],[null,37],[null,17],[null,10]],4:[[83,120],[],[],[],[],[],[10,38]],5:[[123,157],[],[],[],[],[],[52,150]]}, S: [[20,120,1],[300,120,1],[400,120,0.98]] } },
        fibre: { n: 'Fibre sheet, rubber bound, 2 mm', g: 'Fibre sheet', m: 2.75, y: 25.5, en: { A: [20,40,60,80,100,160], L: {'-1':[[null,10],[null,10],[null,10],[null,10],[null,10],[null,10],[null,10]],0:[[null,12,10],[null,10,10],[null,10,10],[null,10,10],[null,10,10],[null,10,10],[null,10,10]],1:[[10,20,22],[null,null,10],[null,10,10],[null,10,10],[null,10,10],[null,10,10],[null,10,10]],2:[[16,35,43],[],[null,10,10],[null,10,10],[null,10,10],[null,10,10],[null,10,10]],3:[[33,57,69],[],[],[null,20],[null,19,15],[null,10,10],[null,10,10]],4:[[60,81,95],[],[],[],[null,40],[null,33,38],[null,17,19]],5:[[85,112,130],[],[],[],[],[],[null,33,37]],6:[[108,151],[],[],[],[],[],[null,125]]}, S: [[20,150,0.98],[200,60,0.81],[250,50,0.77]] } },
        fibreg: { n: 'Fibre sheet, rubber bound, second type, 2 mm', g: 'Fibre sheet', m: 2.75, y: 25.5, en: { A: [20,40,60,80,100,160], L: {1:[[10,10],[null,10],[null,10],[null,10],[null,10],[null,10],[null,10]],2:[[22,24],[],[null,10],[null,10],[null,10],[null,10],[null,10]],3:[[40,54],[],[],[null,19],[null,10],[null,10],[null,10]],4:[[66,68],[],[],[],[null,19],[null,10],[10,10]],5:[[100,83],[],[],[],[],[null,29],[12,14]],6:[[130,111],[],[],[],[],[],[79,108]]}, S: [[20,120,1],[175,120,0.9],[250,120,0.9]] } },
        fibreb: { n: 'Fibre sheet, rubber bound, third type, 2 mm', g: 'Fibre sheet', m: 2.75, y: 25.5, en: { A: [20,40,60,80,100,160], L: {1:[[10,10],[null,10],[null,10],[null,10],[null,10],[null,10],[null,10]],2:[[15,25],[],[null,10],[null,10],[null,10],[null,10],[null,10]],3:[[32,42],[],[],[null,10],[null,10],[null,10],[null,10]],4:[[47,54],[],[],[null,19],[null,10],[null,10],[null,10]],5:[[60,75],[],[],[],[null,34],[null,20],[10,19]],6:[[98,113],[],[],[],[],[],[92,109]]}, S: [[20,120,1],[175,80,0.8],[250,80,0.6]] } },
        fibree: { n: 'Fibre sheet with little binder, 2.1 mm', g: 'Fibre sheet', m: 2.75, y: 25.5, en: { A: [20,40,60,80,100,160], L: {1:[[10,10],[null,10],[null,10],[null,10],[null,10],[null,10],[null,10]],2:[[12,48],[],[],[null,15],[null,10],[null,10],[null,10]],3:[[56,86],[],[],[],[],[null,22],[null,10]],4:[[84,108],[],[],[],[],[],[10,15]],5:[[107,130],[],[],[],[],[],[18,39]],6:[[129],[],[],[],[],[],[52]]}, S: [[20,120,1],[175,120,0.8],[250,100,0.8]] } },
        fibred: { n: 'Fibre fabric, impregnated, 1.9 mm', g: 'Fibre sheet', m: 2.75, y: 25.5, en: { A: [20,40,60,80,100,160], L: {1:[[10,10],[null,10],[null,10],[null,10],[null,10],[null,10],[null,10]],2:[[40,64],[],[],[],[null,14],[null,10],[null,10]],3:[[77,92],[],[],[],[],[null,34],[10,13]],4:[[100,111],[],[],[],[],[],[17,32]],5:[[116,134],[],[],[],[],[],[44,111]],6:[[144],[],[],[],[],[],[140]]}, S: [[20,120,1],[175,80,0.7],[250,80,0.5]] } },
        fptfe: { n: 'Modified PTFE sheet, 2 mm', g: 'PTFE sheet', m: 3, y: 11.4, en: { A: [20,40,60,80,100,160], L: {0:[[10],[10,10],[10,10],[10,10],[10,10],[],[]],1:[[12,12,19],[10,10],[10,10],[10,10],[10,10,10],[],[]],2:[[17,16,26],[11,10],[10,10],[10,10],[10,10,10],[],[]],3:[[26,21,33],[],[10,10],[10,10],[10,10,10],[],[]],4:[[38,31,39],[],[17,10],[10,10],[10,10,10],[],[]],5:[[62,41],[],[],[null,11],[43,10],[],[]],6:[[null,67],[],[],[],[null,64],[],[]]}, S: [[20,60,0.9],[175,60,0.5],[225,60,0.42]] } },
        ptfe0: { n: 'Modified PTFE sheet, second type, 2 mm', g: 'PTFE sheet', m: 3, y: 11.4, en: { A: [20,40,60,80,100,160], L: {0:[[null,10],[null,10],[null,10],[null,10],[null,10],[],[]],1:[[null,10,10],[null,10],[null,10],[null,10],[null,10,10],[],[]],2:[[10,12,22],[10,10],[10,10],[10,10],[10,10,10],[],[]],3:[[12,17,30],[10,10],[10,10],[10,10],[10,10,10],[],[]],4:[[17,42,37],[10],[10],[10,10],[10,10,10],[],[]],5:[[50],[],[],[25],[10],[],[]]}, S: [[20,50,0.84],[175,40,0.41],[225,25,0.36]] } },
        ptfes: { n: 'PTFE with silicon carbide, 2 mm', g: 'PTFE sheet', m: 3, y: 11.4, en: { A: [20,40,60,80,100,160], L: {1:[[10,10],[null,10],[null,10],[null,10],[null,10],[null,10],[null,10]],2:[[11,25],[],[null,10],[null,10],[null,10],[null,10],[null,10]],3:[[27,52],[],[],[null,33],[null,13],[null,10],[null,10]],4:[[58,83],[],[],[],[],[null,27],[null,10]],5:[[94,160],[],[],[],[],[],[10]]}, S: [[20,120,1],[150,120,1],[225,120,0.8]] } },
        ptfeg: { n: 'PTFE with expanded graphite, 2 mm', g: 'PTFE sheet', m: 3, y: 11.4, en: { A: [20,40,60,80,100,160], L: {1:[[null,10],[null,10],[null,10],[null,10],[null,10],[null,10],[null,10]],2:[[10,25],[],[null,10],[null,10],[null,10],[null,10],[null,10]],3:[[22,30],[],[null,10],[null,10],[null,10],[null,10],[null,10]],4:[[31,36],[],[null,15],[null,10],[null,10],[null,10],[null,10]],5:[[40,54],[],[],[null,33],[null,16],[10,10],[null,10]]}, S: [[20,80,0.9],[150,40,0.6],[225,40,0.4]] } },
        ptfef: { n: 'PTFE with glass fibre, 2 mm', g: 'PTFE sheet', m: 3, y: 11.4, en: { A: [20,40,60,80,100,160], L: {1:[[null,10],[null,10],[null,10],[null,10],[null,10],[null,10],[null,10]],2:[[null,11],[],[null,10],[null,10],[null,10],[null,10],[null,10]],3:[[10,15],[null,10],[null,10],[null,10],[null,10],[null,10],[null,10]],4:[[12,20],[null,14],[null,10],[null,10],[null,10],[null,10],[null,10]],5:[[20,58],[],[],[null,50],[10,11],[null,10],[null,10]]}, S: [[20,120,0.9],[150,120,0.6],[225,120,0.5]] } },
        ptfee: { n: 'Expanded PTFE with a PTFE eyelet, 2 mm', g: 'PTFE sheet', m: 2.5, y: 19.3, en: { A: [20,40,60,80,100,160], L: {4:[[13,10],[null,10],[null,10],[null,10],[null,10],[null,10],[10,10]],5:[[17,27],[],[null,16],[null,13],[null,11],[null,10],[13,10]],6:[[40,92],[],[],[],[],[null,83],[31,65]]}, S: [[20,40,0.9],[150,40,0.5],[225,40,0.4]] } },
        eyelet: { n: 'PTFE and graphite with a metal eyelet, 1.9 mm', g: 'PTFE sheet', m: 3, y: 11.4, en: { A: [20,40,60,80,100,160], L: {4:[[10,10],[null,10],[null,10],[null,10],[null,10],[null,10],[null,10]],5:[[14,15],[],[],[null,37],[null,22],[null,19],[10,12]],6:[[28,107],[],[],[],[],[],[18,56]],7:[[106],[],[],[],[],[],[83]]}, S: [[20,120,1],[300,120,0.9]] } },
        sw: { n: 'Spiral wound, graphite, inner and outer ring, 4.5 mm', g: 'Spiral wound', m: 3, y: 69, en: { A: [20,40,60,80,100,160,320], L: {0:[[null,10,10,10],[null,10],[null,10],[null,10],[null,10],[null,10],[null,10,null,10],[null,10,10]],1:[[null,16,32,20],[],[null,10],[null,10],[null,10],[null,10],[null,10,null,10],[null,10,10]],2:[[null,25,48,45],[],[null,10],[null,10],[null,10],[null,10],[null,10,null,10],[null,10,10]],3:[[null,42,81,83],[],[],[null,16],[null,18],[null,17],[null,10,null,31],[null,10,15]],4:[[null,81,143,159],[],[],[],[],[null,62],[null,35,null,157],[null,26,51]],5:[[null,181,281],[],[],[],[],[],[],[null,83,198]],6:[[null,314],[],[],[],[],[],[],[null,298]]}, S: [[20,311,1],[300,250,0.94],[450,220,0.92]] } },
        swl: { n: 'Spiral wound, low stress, graphite, inner and outer ring, 4.5 mm', g: 'Spiral wound', m: 3, y: 69, en: { A: [20,40,60,80,100,160,320], L: {0:[[10,null,10],[],[],[],[10],[],[],[null,null,10]],1:[[10,10,12],[null,10],[null,10],[null,10],[10,10],[null,10],[null,10],[null,10,10]],2:[[10,19,33],[null,10],[null,10],[null,10],[10,10],[null,10],[null,10],[null,10,10]],3:[[29,70,174],[],[],[],[10,20],[null,10],[null,14],[null,26,168]],4:[[null,140,231],[],[],[],[],[],[null,82],[null,88,230]],5:[[null,154,290],[],[],[],[],[],[null,101],[null,123,288]],6:[[null,167],[],[],[],[],[],[],[null,157]],7:[[null,180],[],[],[],[],[],[],[null,192]],8:[[null,194],[],[],[],[],[],[],[null,258]]}, S: [[20,297,0.99]] } },
        swo: { n: 'Spiral wound, graphite, outer ring only, 4.5 mm', g: 'Spiral wound', m: 3, y: 69, en: { A: [20,40,60,80,100,160], L: {0:[[10,30,35],[],[null,10,10],[null,10,10],[null,10,10],[null,10,10],[10,10,11]],1:[[49,37,57],[],[],[null,10,43],[null,10,11],[null,10,10],[10,10,12]],2:[[63,62,71],[],[],[],[null,19,25],[null,10,17],[10,10,15]],3:[[74,80,87],[],[],[],[null,80],[null,28,32],[10,19,28]],4:[[98,126,104],[],[],[],[],[],[24,71,40]]}, S: [[20,125,0.99]] } },
        swp: { n: 'Spiral wound, PTFE, inner and outer ring, 5.1 mm', g: 'Spiral wound', m: 3, y: 69, en: { A: [60,120,180,240,300,480], L: {1:[[30,58],[null,30],[null,30],[null,30],[null,30],[null,30],[30,30]],2:[[39,74],[],[null,30],[null,30],[null,30],[null,30],[30,30]],3:[[52,90],[],[null,30],[null,30],[null,30],[null,30],[30,30]],4:[[69,105],[],[null,43],[null,30],[null,30],[null,30],[30,30]],5:[[101,125],[],[],[null,30],[null,30],[null,30],[30,30]],6:[[149,166],[],[],[null,97],[null,47],[null,48],[35,34]],7:[[353,428],[],[],[],[],[],[132,372]]}, S: [[20,360,0.98],[150,360,0.98],[225,360,0.99]] } },
        kamm: { n: 'Grooved metal with graphite faces, 4 mm', g: 'Metal with graphite', m: 4, y: 27.6, en: { A: [20,40,60,80,100,160,320], L: {'-1':[[null,null,null,29],[],[],[],[],[],[null,null,null,10],[]],0:[[null,null,10,37],[null,null,10],[null,null,10],[null,null,10],[null,null,10],[null,null,10],[null,null,10,10],[null,null,10]],1:[[null,10,33,50],[null,10],[null,10,30],[null,10,17],[null,10,14],[null,10,10],[null,10,10,23],[null,10,10]],2:[[null,12,45,62],[null,12],[null,16],[null,18,32],[null,14,24],[null,13,23],[null,17,10,43],[null,10,20]],3:[[null,28,53,69],[],[null,27],[null,29,46],[null,22,35],[null,20,33],[null,24,32,62],[null,18,30]],4:[[null,47,60,76],[],[],[null,46],[null,31,50],[null,31,46],[null,34,42,82],[null,32,55]],5:[[null,59,71,101],[],[],[],[null,46,66],[null,43,70],[null,48,59,101],[null,77,97]],6:[[null,71,83,126],[],[],[],[null,64],[null,73,86],[null,73,76,121],[null,123,125]],7:[[null,111,110,138],[],[],[],[],[],[null,108,149,141],[null,170,154]],8:[[null,138,null,160],[],[],[],[],[],[null,139,null,160],[null,255]],9:[[null,308],[],[],[],[],[],[],[null,316]]}, S: [[20,600,1],[300,450,0.94],[450,400,0.8]] } },
        kamms: { n: 'Grooved metal with graphite faces and a metal seal, 4.1 mm', g: 'Metal with graphite', m: 4, y: 27.6, en: { A: [20,40,60,80,100,160,320], L: {7:[[null,34],[],[],[null,34],[],[],[],[]],8:[[null,41],[],[],[null,34],[],[],[],[]],9:[[null,47],[],[],[null,34],[],[],[],[]],10:[[null,54],[],[],[null,45],[],[],[],[]]}, S: [[20,328,1],[300,328,0.98],[450,328,0.96]] } },
        corr: { n: 'Corrugated metal with graphite faces, 3.2 mm', g: 'Metal with graphite', m: 3.5, y: 44.8, en: { A: [20,40,60,80,100,160,320], L: {1:[[null,10],[null,10],[null,10],[null,10],[null,10],[null,10],[null,10],[null,10]],2:[[null,11],[null,10],[null,10],[null,10],[null,10],[null,10],[null,10],[null,17]],3:[[null,17,10,20],[null,10],[null,10],[null,10],[null,10],[null,10],[null,10,null,10],[null,24,10]],4:[[null,21,75,30],[],[null,33],[null,13],[null,17],[null,27],[null,24,null,20],[null,32,10]],5:[[null,45,104,40],[],[],[null,18],[null,27],[null,46],[null,36,null,28],[null,37,33]],6:[[null,52,165,95],[],[],[null,32],[null,36],[null,66],[null,68,null,35],[null,116,74]],7:[[null,57,295,152],[],[],[],[null,73],[null,86],[null,159,null,95],[null,165,243]],8:[[null,306],[],[],[],[],[],[],[null,305]]}, S: [[20,400,1],[300,200,0.72],[450,180,0.52]] } },
        corre: { n: 'Corrugated metal with graphite faces and eyelets, 2.3 mm', g: 'Metal with graphite', m: 3.5, y: 44.8, en: { A: [20,40,60,80,100,160,320], L: {2:[[null,11],[null,10],[null,10],[null,10],[null,10],[null,10],[null,10],[]],3:[[10,22],[null,10],[null,10],[null,10],[null,10],[null,10],[10,10],[]],4:[[14,28],[],[null,10],[null,10],[null,10],[null,10],[11,10],[null,10]],5:[[41,35],[],[null,25],[null,10],[null,10],[null,10],[20,10],[]],6:[[84,68],[],[],[],[null,10],[null,10],[null,10],[]],7:[[100,80],[],[],[],[],[null,44],[null,10],[]]}, S: [[20,120,0.9],[300,120,0.5],[400,120,0.4]] } },
        jack: { n: 'Metal jacket with graphite filler, 3.2 mm', g: 'Metal with graphite', m: 3.75, y: 62.1, en: { A: [20,40,60,80,100,160,320], L: {'-1':[[null,34],[],[null,10],[null,10],[null,10],[null,10],[null,10],[null,10,20]],0:[[null,55,63,120],[],[],[null,26],[null,23],[null,21],[null,10],[null,10,20]],1:[[null,96,187],[],[],[],[],[],[null,56],[null,14,20]],2:[[null,171,287],[],[],[],[],[],[],[null,35,40]],3:[[null,253],[],[],[],[],[],[],[null,133]]}, S: [[20,400,1],[300,400,0.93],[450,400,0.87]] } },
        jackg: { n: 'Metal jacket with graphite faces and filler, outer ring, 4.5 mm', g: 'Metal with graphite', m: 3.75, y: 62.1, en: { A: [20,40,60,80,100,160,320], L: {1:[[null,null,13,28],[null,10],[null,10],[null,10],[null,10],[null,10],[null,10,null,20],[null,10,10]],2:[[null,14,32,73],[null,10],[null,10],[null,10],[null,10],[null,10],[null,10,null,32],[null,10,10]],3:[[null,60,69],[],[],[],[null,33],[null,25],[null,24],[null,22,34]],4:[[null,218],[],[],[],[],[],[],[null,131]]}, S: [[20,400,0.98]] } },
        jackh: { n: 'Metal jacket with graphite faces and filler, outer ring, second type, 4.8 mm', g: 'Metal with graphite', m: 3.75, y: 62.1, en: { A: [20,40,60,80,100,160,320], L: {3:[[null,10],[null,10],[null,10],[null,10],[null,10],[null,10],[null,10],[]],4:[[10,15],[null,10],[null,10],[null,10],[null,10],[null,10],[null,10],[]],5:[[14,23],[],[null,10],[null,10],[null,10],[null,10],[null,10],[]],6:[[20,33],[],[null,15],[null,10],[null,10],[null,10],[10,10],[]],7:[[31,60],[],[],[],[null,38],[null,32],[14,28],[]],8:[[50],[],[],[],[],[],[127],[]]}, S: [[20,120,1],[300,120,1],[400,120,1]] } },
        eptfe: { n: 'Expanded PTFE sheet, typical values', g: 'PTFE sheet', m: 2.5, y: 19.3, en: { typ: true, q: { 1: [24, 10], 2: [37, 14] }, S: [[20, 100, 0.75]] } },
        r1: { n: 'Rubber sheet under 75 Shore A', g: 'Rubber and metal', m: 0.5, y: 0, en: null }, r2: { n: 'Rubber sheet of 75 Shore A or more', g: 'Rubber and metal', m: 1, y: 1.4, en: null }, al: { n: 'Solid soft aluminium', g: 'Rubber and metal', m: 4, y: 60.7, en: null }, st: { n: 'Solid soft steel or iron', g: 'Rubber and metal', m: 5.5, y: 124.1, en: null }, ss: { n: 'Solid stainless steel', g: 'Rubber and metal', m: 6.5, y: 179.3, en: null },
        rj: { n: 'Ring joint, soft steel or iron', g: 'Rubber and metal', m: 5.5, y: 124.1, en: null, ring: true }, rjs: { n: 'Ring joint, stainless steel', g: 'Rubber and metal', m: 6.5, y: 179.3, en: null, ring: true }
    };
    /* the value of a cell of EN 1591-2 for the test pressure at or next above p in bar, or the highest one tested */
    var PT = [10, 40, 80, 160];
    function cell(a, p) { var i = 0, k; if (!a) { return null; } while (i < 3 && p > PT[i] + 1e-9) { i++; } for (k = i; k < 4; k++) { if (a[k]) { return { v: a[k], p: PT[k] }; } } for (k = i; k >= 0; k--) { if (a[k]) { return { v: a[k], p: PT[k] }; } } return null; }
    /* the limits of a gasket for the tightness class 10^-n mg/(s m), the pressure p in bar and the temperature T in °C. q1 is Qmin, q2(QA) is QSmin after the stress QA at
       assembly, q0 the highest stress when cold, qs when hot, k the share left after creep, Tm the highest temperature tested, pt the test pressure. q1 is null for a class without a value */
    function limits(g, n, p, T) {
        var e = g.en, S = e.S, r = {}, i, row = null, a, pts, c; r.q0 = S[0][1]; r.Tm = S[S.length - 1][0]; r.hot = T > r.Tm + 1e-9 && r.Tm > 20 ? true : T > 40 && r.Tm <= 20;
        for (i = 0; i < S.length - 1 && T > S[i + 1][0]; i++) { } a = S[i]; c = S[Math.min(i + 1, S.length - 1)]; pts = c === a || T <= a[0] ? 0 : Math.min(1, (T - a[0]) / (c[0] - a[0])); r.qs = a[1] + pts * (c[1] - a[1]); r.k = a[2] + pts * (c[2] - a[2]);
        r.q1 = null; if (e.typ) { row = e.q[Math.max(1, n)]; if (row) { r.q1 = row[0]; r.q2 = function () { return row[1]; }; r.pt = 40; } return r; }
        for (i = n; i <= 11 && !row; i++) { if (e.L[i] && cell(e.L[i][0], p)) { row = e.L[i]; } } if (!row) { return r; }                 /* a gasket that meets a tighter class meets this one */
        c = cell(row[0], p); r.q1 = c.v; r.pt = c.p; pts = [[c.v, c.v]]; e.A.forEach(function (A, j) { var x = cell(row[j + 1], p); if (x && A > c.v) { pts.push([A, Math.min(x.v, A)]); } });
        r.q2 = function (Q) { var j; if (Q <= pts[0][0]) { return pts[0][1]; } for (j = 1; j < pts.length; j++) { if (Q <= pts[j][0]) { return pts[j - 1][1] + (pts[j][1] - pts[j - 1][1]) * (Q - pts[j - 1][0]) / (pts[j][0] - pts[j - 1][0]); } } return pts[pts.length - 1][1]; };
        return r;
    }
    /* bolt materials: name, yield strength, allowable stress when cold, largest thread in mm. ASTM bolts have their allowable stresses of ASME II Part D, Table 3 instead:
       name, highest temperature for ASME VIII Division 1 in °C, then for each range of sizes the largest thread, the yield strength and the stress at each temperature of TB.
       A pair [stress, n] stands for n equal values */
    var TB = [40, 65, 100, 125, 150, 175, 200, 225, 250, 275, 300, 325, 350, 375, 400, 425, 450, 475, 500, 525, 550, 575, 600, 625, 650, 675, 700, 725, 750, 775, 800, 825];
    var A8 = [130, 122, 114, 108, 103, 99.1, 95.7, 92.8, 90.1, 87.2, 84.5, 83.1, 82.5, 81.1, 79.2, 77.3, 76, 74.8, 73.6, 72.4, 70.8, 68.9, 65.4, 51, 41, 32.9, 26.5, 21.3, 17.2, 13.9, 11.1, 8.73],
        A8M = [130, 127, 121, 114, 107, 103, 99.2, 95.9, 92.8, 90.2, 88.1, 86.1, 84.4, 83.2, 82, 80.7, 80.1, 79.5, 78.8, 78.2, 77.6, 77.1, 74.7, 65.5, 50.4, 38.6, 29.6, 23, 17.7, 13.4, 10.4, 8.05];
    var B7 = [[64, 725, [[172, 14], 162, 146, 118, 92.7, 68.8, 43.6, 18.9]], [100, 655, [[159, 13], 158, 153, 139, 117, 93, 68.6, 43.7, 18.9]], [175, 515, [[130, 15], 125, 115, 93.7, 68.4, 43.8, 18.9]]];
    var BOLTS = [['ISO 898-1, class 5.6', 300, 75, 39], ['ISO 898-1, class 8.8', 640, 160, 39], ['ISO 898-1, class 10.9', 940, 208, 39], ['ISO 3506-1, A2-70', 450, 112, 39], ['ISO 3506-1, A4-80', 600, 150, 39],
        ['ASTM A193 B7', 538, B7], ['ASTM A193 B16', 593, [[64, 725, [[172, 16], 164, 148, 122, 91.8, 60.8, 34.6, 13.7]], [100, 655, [[152, 16], 147, 133, 114, 90.4, 61.1, 34.5, 13.7]], [175, 585, [[138, 16], 132, 119, 105, 87.7, 61.7, 34.3, 13.8]]]],
        ['ASTM A320 L7', 427, [[64, 725, [[172, 14], 162, 146, 118]]]], ['ASTM A193 B8, class 1', 816, [[1e3, 205, A8]]],
        ['ASTM A193 B7M', 538, [[64, 550, [[138, 15], 128, 115, 93.6, 68.4, 43.7, 18.9]]]], ['ASTM A193 B6', 482, [[100, 585, [[147, 16], 125, 92.4, 68.4]]]],
        ['ASTM A193 B8, class 2', 538, [[19.1, 690, [[172, 19], 169, 164]], [25.5, 550, [[138, 21]]], [32, 450, [130, 121, 115, 114, [112, 17]]], [38.2, 345, [130, 122, 114, 108, 103, 99.2, 95.7, 92.6, 89.9, 87.8, 86.5, [86.2, 10]]]]],
        ['ASTM A193 B8M, class 1', 816, [[1e3, 205, A8M]]],
        ['ASTM A193 B8M, class 2', 427, [[19.1, 655, [[152, 17]]], [25.5, 550, [[138, 17]]], [32, 450, [130, 127, 121, 115, [112, 13]]], [38.2, 345, [130, 127, 121, 114, 107, 103, 99.2, 96, 92.9, 90.1, 87.8, 86.5, [86.2, 5]]]]]];
    BOLTS.forEach(function (b) { if (Array.isArray(b[2])) { b[2] = b[2].map(function (q) { var a = []; q[2].forEach(function (x) { if (Array.isArray(x)) { for (var i = 0; i < x[1]; i++) { a.push(x[0]); } } else { a.push(x); } }); return [q[0], q[1], a]; }); } });
    /* the stress at a temperature, between the values of the table and rounded as its notes ask */
    function hot(a, T) {
        var i, x, d; if (T <= TB[0]) { return a[0]; }
        for (i = 1; i < a.length; i++) { if (T <= TB[i]) { x = a[i - 1] + (a[i] - a[i - 1]) * (T - TB[i - 1]) / (TB[i] - TB[i - 1]); d = a[i] >= 100 ? 0 : a[i] >= 10 ? 1 : 2; return Math.round(x * Math.pow(10, d) + 1e-9) / Math.pow(10, d); } }
        return null;
    }
    /* the values for a thread of size d at the temperature T: name, yield strength, stress when cold, whether the standard covers the size, its largest thread,
       stress at T (null for ISO bolts, 0 above the highest temperature), highest temperature */
    function boltOf(i, d, T) {
        var b = BOLTS[i], L, q, k; if (!Array.isArray(b[2])) { return [b[0], b[1], b[2], d <= b[3] + 1e-9, b[3], null, null]; }
        L = b[2]; for (k = 0; k < L.length - 1 && d > L[k][0] + 1e-9; k++) { } q = L[k];
        return [b[0], q[1], q[2][0], d <= q[0] + 1e-9, q[0], T > b[1] + 1e-9 ? 0 : hot(q[2], T), b[1]];
    }
    /* threads: name, size and pitch in mm */
    var THREADS = [[10, 1.5], [12, 1.75], [14, 2], [16, 2], [18, 2.5], [20, 2.5], [22, 2.5], [24, 3], [27, 3], [30, 3.5], [33, 3.5], [36, 4], [39, 4], [42, 4.5], [45, 4.5], [48, 5], [52, 5], [56, 5.5], [64, 6]].map(function (q) { return { id: 'M' + q[0], n: 'M' + q[0], d: q[0], P: q[1], k: 1.226869, a: 0.9382 }; })
        .concat([['3/8', 0.375, 16], ['7/16', 0.4375, 14], ['1/2', 0.5, 13], ['5/8', 0.625, 11], ['3/4', 0.75, 10], ['7/8', 0.875, 9], ['1', 1, 8], ['1 1/8', 1.125, 8], ['1 1/4', 1.25, 8], ['1 3/8', 1.375, 8], ['1 1/2', 1.5, 8], ['1 5/8', 1.625, 8], ['1 3/4', 1.75, 8], ['1 7/8', 1.875, 8], ['2', 2, 8], ['2 1/4', 2.25, 8], ['2 1/2', 2.5, 8], ['3', 3, 8]]
            .map(function (q) { return { id: 'U' + q[1], n: q[0] + '-' + q[2] + ' UN', inch: true, d: q[1] * 25.4, P: 25.4 / q[2], k: 1.299038, a: 0.9743 }; }));
    /* the hole of a bolt in a flange in mm: EN 1092-1, and 1/8 in over the bolt for inch threads */
    var HOLE = { 10: 11, 12: 14, 14: 16, 16: 18, 18: 20, 20: 22, 22: 24, 24: 26, 27: 30, 30: 33, 33: 36, 36: 39, 39: 42, 42: 45, 45: 48, 48: 52, 52: 56, 56: 62, 64: 70 };
    function holeOf(t) { return t.inch ? t.d + 3.175 : HOLE[t.d] || 1.1 * t.d; }
    /* the width across flats of the nut in mm: ISO 4032, and heavy hex of ASME B18.2.2 for inch threads. Nuts on centres closer than this overlap */
    var NUT = { 10: 16, 12: 18, 14: 21, 16: 24, 18: 27, 20: 30, 22: 34, 24: 36, 27: 41, 30: 46, 33: 50, 36: 55, 39: 60, 42: 65, 45: 70, 48: 75, 52: 80, 56: 85, 64: 95 };
    function nutOf(t) { return t.inch ? 1.5 * t.d + 3.175 : NUT[t.d] || 1.5 * t.d; }
    /* scatter of the load of one bolt by the way of tightening, prEN 1591-1:2021 Table B.1: name, share below, share above, factor of the friction added to both, whether the tool twists the bolt */
    var TIGHT = { feel: ['Spanner, by feel', 0.3, 0.3, 0.5, true], impact: ['Impact wrench', 0.2, 0.2, 0.5, true], torque: ['Torque wrench', 0.1, 0.1, 0.5, true], hyd: ['Hydraulic tensioner, by oil pressure', 0.2, 0.4, 0, false], length: ['Bolt elongation measured', 0.15, 0.15, 0, true], yield: ['By angle, close to yield', 0.1, 0.1, 0, true], both: ['By torque and angle, close to yield', 0.07, 0.07, 0, true] };
    /* scatter of one bolt and of all n bolts together, below and above */
    function scatter(id, mu, n) { var t = TIGHT[id] || TIGHT.torque, f = (1 + 3 / Math.sqrt(n)) / 4, a = t[1] + t[3] * mu, b = t[2] + t[3] * mu; return { lo1: a, hi1: b, lo: a * f, hi: b * f, twist: t[4] }; }

    /* o: Gi, Go (contact), ring, m, y, thread, n, C, Sa, Sb, Re, P, FA, ME (N·mm), q1 (Qmin or null), q2 (QSmin as a value or a function of the stress at assembly, or null), qs, qh (highest stress cold and hot), k (fraction remaining after creep), tool (key of TIGHT), mu, Fb (load of a bolt, null for the least) */
    function calc(o) {
        var r = {}, t = o.thread;
        if (!(o.n >= 1) || o.n !== Math.round(o.n)) { return { err: 'The number of bolts must be a whole number.' }; }
        if (o.Go <= o.Gi) { return { err: 'The outside diameter of the gasket must be larger than the inside diameter.' }; }
        /* ASME VIII */
        r.N = (o.Go - o.Gi) / 2; r.b0 = o.ring ? r.N / 8 : r.N / 2; r.wide = r.b0 > 6.35; r.b = r.wide ? 2.52 * Math.sqrt(r.b0) : r.b0; r.G = r.wide ? o.Go - 2 * r.b : (o.Go + o.Gi) / 2;
        r.H = PI / 4 * r.G * r.G * o.P; r.Hp = 2 * r.b * PI * r.G * o.m * o.P; r.Fx = o.FA + 4 * o.ME / r.G; r.Wo = r.H + r.Hp; r.Wt = r.Wo + r.Fx; r.Wg = PI * r.b * r.G * o.y;
        r.dr = t.d - t.k * t.P; r.d2 = t.d - 0.649519 * t.P; r.Ar = PI / 4 * r.dr * r.dr; r.As = PI / 4 * Math.pow(t.d - t.a * t.P, 2);
        r.Am1 = r.Wt / o.Sb; r.Am2 = r.Wg / o.Sa; r.Am = Math.max(r.Am1, r.Am2); r.Ab = o.n * r.Ar; r.W = (r.Am + r.Ab) * o.Sa / 2;
        r.Nmin = o.y > 0 ? r.Ab * o.Sa / (2 * PI * o.y * r.G) : 0; r.Wa = Math.max(r.Wt, r.Wg);
        /* the gasket stress over the whole contact, with the values of EN 13555 */
        r.dm = (o.Go + o.Gi) / 2; r.AG = PI * r.dm * r.N; r.FQ = PI / 4 * r.dm * r.dm * o.P; r.FR = o.FA + 4 * o.ME / r.dm;
        r.h1 = o.q1 !== null; r.h2 = o.q2 !== null; r.en = r.h1 && r.h2; r.k = o.k;              /* each value of the gasket counts on its own. The tightness is shown only when both are there */
        r.F1 = r.h1 ? r.AG * o.q1 : 0; r.F2 = 0; var qs = r.h2 ? typeof o.q2 === 'function' ? o.q2 : function () { return o.q2; } : null, Fs = r.Wt / o.k;      /* the operating load of ASME VIII must remain after creep */
        if (r.h2) {
            /* the least load that leaves enough stress on the gasket: the stress needed in operation falls with the stress reached at assembly */
            var left = function (Q) { return (o.k * Q * r.AG - r.FQ - r.FR) / r.AG - qs(Q); }, Q0 = o.q1 || 0, Q1, i, st = Math.max(0.05, 0.002 * Q0); for (i = 0; i < 40000 && left(Q0) < 0; i++) { Q0 += st; }
            if (i) { Q1 = Q0 - st; for (i = 0; i < 50; i++) { var mid = (Q0 + Q1) / 2; if (left(mid) < 0) { Q1 = mid; } else { Q0 = mid; } } } Fs = Math.max(Fs, Q0 * r.AG);
        }
        r.need = Math.max(r.Wa, r.F1, Fs); r.e = scatter(o.tool, o.mu, o.n); r.auto = r.need / (1 - r.e.lo) / o.n; r.Fb = o.Fb === null ? r.auto : o.Fb; r.F = r.Fb * o.n;
        r.Flo = r.F * (1 - r.e.lo); r.Fhi = r.F * (1 + r.e.hi); r.F1lo = r.Fb * (1 - r.e.lo1); r.F1hi = r.Fb * (1 + r.e.hi1);
        r.Q = [r.Flo / r.AG, r.F / r.AG, r.Fhi / r.AG]; r.Qo = (r.k * r.Flo - r.FQ - r.FR) / r.AG; r.Qh = (r.Fhi - r.FQ - r.FR) / r.AG; r.q2 = r.h2 ? qs(r.Q[0]) : null; r.F2 = r.h2 ? (r.AG * r.q2 + r.FQ + r.FR) / o.k : 0;
        r.by = r.need <= r.Wa * (1 + 1e-9) ? 'asme' : r.need <= r.F1 * (1 + 1e-9) ? 'seat' : r.need <= r.Wt / o.k * (1 + 1e-9) ? 'creep' : 'op';
        /* the tension of the bolt and the torsion that the thread torque leaves in it, on the plastic torsion modulus of the stress area */
        r.ds = t.d - t.a * t.P; r.kt = t.P / (2 * PI) + 0.57735 * r.d2 * o.mu; r.IB = PI / 12 * Math.pow(r.ds, 3); r.tw = r.e.twist ? r.kt / r.IB : 0;
        r.per = Math.sqrt(1 / (r.As * r.As) + 3 * r.tw * r.tw); r.sb = [r.Fb / r.As, r.F1hi / r.As]; r.tau = r.F1hi * r.tw; r.se = r.F1hi * r.per;
        r.Fy = o.n * o.Re / 1.05 / r.per * (1 + r.e.hi) / (1 + r.e.hi1);                      /* load of all bolts at which the tightest one reaches its limit */
        r.T = r.Fb * (r.kt + 0.65 * t.d * o.mu); r.pitch = o.C * Math.sin(PI / o.n); r.dh = holeOf(t); r.web = r.pitch - r.dh; r.nut = nutOf(t);          /* distance of the bolt centres in a straight line, and the metal left between two holes */
        var e = 1 - 1e-9;
        r.ck = { A: r.Ab >= r.Am * e ? 1 : -1, W: r.Flo >= r.Wa * e ? 1 : -1, s: r.se <= o.Re / 1.05 / e ? 1 : -1, h: o.tool === 'feel' ? 0 : 1, c: o.Go <= o.C - r.dh + 1e-9 ? 1 : -1, o: r.web > 1e-9 ? 1 : -1, w: r.pitch >= 2.2 * t.d ? 1 : r.pitch >= r.nut - 1e-9 ? 0 : -1, m: o.covered === false ? 0 : 1 };
        if (r.h1) { r.ck.q1 = r.Q[0] >= o.q1 * e ? 1 : -1; } r.Wk = r.k * r.Flo; r.ck.k = r.Wk >= r.Wt * e ? 1 : -1; r.ck.q2 = r.Qo <= 0 || (r.h2 && r.Qo < r.q2 * e) ? -1 : 1; r.ck.en = r.en ? 1 : 0;
        if (o.qs) { r.ck.qs = r.Q[2] <= o.qs / e ? 1 : -1; } if (o.qh) { r.ck.qh = r.Qh <= o.qh / e ? 1 : -1; }
        if (r.Nmin > 0 && !o.ring) { r.ck.n = r.N >= r.Nmin * e ? 1 : 0; }
        r.level = Math.min.apply(null, Object.keys(r.ck).map(function (x) { return r.ck[x]; }));
        return r;
    }

    /* ── Drawings ── */
    /* the two flanges bolted together, the axis upright. V: r, o, W, lab {Gi, G, Go, C, p} */
    function joint(V) {
        var P = new D.Pen(), o = V.o, r = V.r, d = o.thread.d, big = o.C + 2.6 * d, k = 250 / big, rc = o.C / 2 * k, ro = big / 2 * k, ri = o.Gi / 2 * k, rg = o.Go / 2 * k, bw = Math.max(4, d * k), tf = Math.max(20, Math.min(34, 1.6 * bw + 10)), tg = 6, pr = Math.max(8, Math.min(ri - 3, ri * 0.92)), nk = 30, wl = Math.max(4, Math.min(10, 0.1 * pr + 3));
        [-1, 1].forEach(function (v) {
            [-1, 1].forEach(function (u) {
                var y0 = v * tg / 2, y1 = v * (tg / 2 + 3), y2 = v * (tg / 2 + 3 + tf), y3 = v * (tg / 2 + 3 + tf + nk);
                P.poly([[u * pr, y0], [u * Math.min(rg + 2, rc - bw / 2 - 1), y0], [u * Math.min(rg + 2, rc - bw / 2 - 1), y1], [u * ro, y1], [u * ro, y2], [u * (pr + wl * 2.2), y2], [u * (pr + wl), y3], [u * pr, y3]], v < 0 ? 'sd-hub' : 'wd-part');
            });
            P.box(-pr, 0, pr, v * (tg / 2 + 3 + tf + nk), 'hy-press');
        });
        var top = tg / 2 + 3 + tf, hd = Math.max(5, 0.7 * bw);
        [-1, 1].forEach(function (u) {
            P.box(u * ri, -tg / 2, u * rg, tg / 2, 'kj-key', 'The gasket');
            P.box(u * rc - bw / 2, -top, u * rc + bw / 2, top, 'kj-bore'); P.box(u * rc - bw / 2 + 0.6, -top - hd - 3, u * rc + bw / 2 - 0.6, top + hd + 3, 'gk-bolt');
            [-1, 1].forEach(function (v) { P.box(u * rc - bw * 0.8, v * top, u * rc + bw * 0.8, v * (top + hd), 'gk-bolt'); });
            P.line(u * rc, -top - hd - 9, u * rc, top + hd + 6, 'wd-axis');
        });
        P.line(0, -top - nk - 10, 0, top + nk + 6, 'wd-axis');
        P.arrow(-pr * 0.5, -6, -pr * 0.5, -top - nk + 6); P.arrow(-pr * 0.5, 6, -pr * 0.5, top + nk - 6); P.label(-pr * 0.5 - 8, -14, V.lab.p, 'wd-ltxt', 'end');
        var y = top + nk + 24; [[ri, V.lab.Gi, tg / 2], [r.G / 2 * k, V.lab.G, tg / 2], [rg, V.lab.Go, tg / 2], [rc, V.lab.C, top + hd + 6]].forEach(function (q, i) { P.dimH(-q[0], q[0], q[2], y + i * 21, q[1]); });
        return P.svg('The flanges, gasket and bolts in section', V.W);
    }
    /* the gasket between the faces enlarged, the axis on the left. V: r, o, W, lab {N, b, Q, G} */
    function seat(V) {
        var P = new D.Pen(), r = V.r, o = V.o, w = 190, t = 18, h = 40, e = 26, k = w / r.N, be = Math.max(3, Math.min(w, (r.wide ? 2 * r.b : 2 * r.b0) * k)), a = (o.Go / 2 - r.G / 2) * k, xG = w - a, x1 = Math.min(w, xG + be / 2), x0 = Math.max(0, xG - be / 2);
        P.box(-e, 0, w + e, -h, 'sd-hub wd-cutface'); P.box(-e, t, w + e, t + h, 'wd-part wd-cutface');
        P.line(-e, 0, w + e, 0, 'kj-edge'); P.line(-e, t, w + e, t, 'kj-edge'); [-h, t + h].forEach(function (y) { P.line(-e, y, w + e, y, 'sd-break'); }); [-e, w + e].forEach(function (x) { P.brk(x, 0, x, -h); P.brk(x, t, x, t + h); });
        P.box(-e, 0, 0, t, 'hy-press'); P.box(0, 0, w, t, 'kj-key', 'The gasket'); P.box(x0, 0, x1, t, 'gk-eff', 'Width that counts for the bolt loads of ASME VIII');
        P.line(xG, -h - 8, xG, t + h + 8, 'wd-axis'); P.label(xG, -h - 14, V.lab.G, null, 'middle');
        for (var i = 0; i < 7; i++) { var x = w * (i + 0.5) / 7; if (Math.abs(x - xG) > 9) { P.arrow(x, -h + 6, x, -2); } }
        var inB = x1 - x0 < w - 1; P.dimH(x0, x1, [t, t], t + h + (inB ? 26 : 48), V.lab.b, 'l'); P.dimH(0, w, [t, t], t + h + (inB ? 48 : 26), V.lab.N);
        return P.svg('The gasket pressed between the flange faces', V.W);
    }
    /* the loads needed as bars, with the range of the bolt load and the most the bolts take. V: rows [[name, value]], lo, hi, cap, W, name, f (text of a value), label */
    function bars(V) {
        var C = window.CORE, P = new D.Pen(), L = V.W < 420 ? 118 : 172, W = Math.max(280, V.W) - 14, top = Math.max(V.hi, V.cap && V.cap < 3 * V.hi ? V.cap : 0, Math.max.apply(null, V.rows.map(function (q) { return q[1]; }))) * 1.06 * V.k, H = V.rows.length * 28;
        if (!(top > 1e-6)) { top = 1; }                                             /* no load at all: an empty scale */
        var s = top / (W < 420 ? 3 : 5), m = Math.pow(10, Math.floor(Math.log10(s))), st = [1, 2, 2.5, 5, 10].map(function (q) { return q * m; }).filter(function (q) { return q >= s; })[0];
        function X(v) { return L + v * V.k / top * (W - L); }
        P.label(L, -26, V.name, 'wd-gtxt');
        for (var v = 0; v <= top + 1e-9; v += st) { P.line(X(v / V.k), 0, X(v / V.k), H, 'or-grid'); P.label(X(v / V.k), H + 16, C.num(+v.toPrecision(8), st < 1 ? 1 : 0), 'wd-dtxt', 'middle'); }
        P.box(X(V.lo), 0, X(V.hi), H, 'or-band', V.tip); P.line(X(V.lo), -4, X(V.lo), H, 'fr-req');
        if (V.cap && X(V.cap) <= W + 1) { P.line(X(V.cap), -4, X(V.cap), H, 'fr-max'); }
        V.rows.forEach(function (q, i) { var y = i * 28 + 6; P.label(L - 8, y + 12, q[0], 'wd-dtxt', 'end'); if (q[1] > 0) { P.box(X(0), y, X(q[1]), y + 16, 'or-range', q[0] + ': ' + V.f(q[1]), 2); } });
        P.line(L, 0, L, H, 'or-axis');
        return P.svg(V.label, V.W);
    }
    window.GASKET = { nutOf: nutOf, holeOf: holeOf, limits: limits, GASKETS: GASKETS, BOLTS: BOLTS, boltOf: boltOf, THREADS: THREADS, TIGHT: TIGHT, scatter: scatter, calc: calc, joint: joint, seat: seat, bars: bars };
})();
