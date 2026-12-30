/* ballscrew.js – the Ball Screw page: the calculation and drawings. */
/* ── Calculation ── ball screw drive: speed and lead, the duty cycle of the drive, the equivalent loads of a nut with
   or without preload (ISO 3408-5), the load ratings (ISO 3408-5 and ANSI B5.48), service life, axial rigidity
   (ISO 3408-4), travel tolerances (ISO 3408-3), preload drag torque, efficiency, thermal elongation, and the checks of
   the shaft for stress, buckling, sag and critical speed.
   Everything in mm, N, MPa, min⁻¹, s, kg, h, °C; rigidity in N/µm and deformation in µm.
   opt.g sets gravity (9.80665 m/s² unless given). */
(function () {
    'use strict';
    var T = {"mount":[{"n":"Fixed - Fixed","lam":4.73,"bf":4,"sag":0.0026041666666666665,"kSR":0.65},{"n":"Fixed - Supported","lam":3.927,"bf":2,"sag":0.0054,"kSR":0.8},{"n":"Supported - Supported","lam":3.14159,"bf":1,"sag":0.013020833333333334,"kSR":1},{"n":"Fixed - Free end","lam":1.875,"bf":0.25,"sag":0.125,"kSR":2.1}],"rel":[["90 %",1.0],["91 %",0.93],["92 %",0.86],["93 %",0.78],["94 %",0.7],["95 %",0.62],["96 %",0.53],["97 %",0.44],["98 %",0.33],["99 %",0.21],["99.5 %",0.13],["99.9 %",0.045]],"tolEp":[[315.0,4.0,6.0,12.0,23.0],[400.0,5.0,7.0,13.0,25.0],[500.0,6.0,8.0,15.0,27.0],[630.0,6.0,9.0,16.0,32.0],[800.0,7.0,10.0,18.0,36.0],[1000.0,8.0,11.0,21.0,40.0],[1250.0,9.0,13.0,24.0,47.0],[1600.0,11.0,15.0,29.0,55.0],[2000.0,null,18.0,35.0,65.0],[2500.0,null,22.0,41.0,78.0],[3150.0,null,26.0,50.0,96.0],[4000.0,null,32.0,62.0,115.0],[5000.0,null,null,76.0,140.0],[6300.0,null,null,90.0,170.0],[8000.0,null,null,110.0,213.0],[10000.0,null,null,null,265.0],[12500.0,null,null,null,320.0]],"tolUu":[[315.0,3.5,5.0,8.0,18.0],[400.0,3.5,5.0,10.0,20.0],[500.0,4.0,5.0,10.0,20.0],[630.0,4.0,6.0,12.0,23.0],[800.0,5.0,7.0,13.0,25.0],[1000.0,6.0,8.0,15.0,27.0],[1250.0,6.0,9.0,16.0,30.0],[1600.0,7.0,10.0,18.0,35.0],[2000.0,null,11.0,21.0,40.0],[2500.0,null,13.0,24.0,46.0],[3150.0,null,15.0,29.0,54.0],[4000.0,null,18.0,35.0,65.0],[5000.0,null,null,41.0,77.0],[6300.0,null,null,50.0,93.0],[8000.0,null,null,60.0,115.0],[10000.0,null,null,null,140.0],[12500.0,null,null,null,170.0]],"dn":[[1.0,130000.0],[15.0,120000.0],[30.0,110000.0],[50.0,100000.0],[80.0,90000.0],[100.0,80000.0],[130.0,70000.0],[150.0,65000.0],[200.0,60000.0],[250.0,55000.0]],"drag":[[[0.2,30.0,35.0,40.0,50.0,null,null],[0.4,25.0,30.0,35.0,40.0,null,null],[0.6,20.0,25.0,30.0,35.0,40.0,null],[1.0,15.0,20.0,25.0,30.0,35.0,null],[2.5,10.0,15.0,20.0,25.0,30.0,null],[6.3,null,null,15.0,20.0,30.0,null],[10.0,null,null,null,null,null,null]],[[0.2,40.0,40.0,50.0,60.0,null,null],[0.4,35.0,35.0,40.0,45.0,null,null],[0.6,30.0,30.0,35.0,40.0,45.0,null],[1.0,25.0,25.0,30.0,35.0,40.0,null],[2.5,20.0,20.0,25.0,30.0,35.0,null],[6.3,null,null,20.0,25.0,35.0,null],[10.0,null,null,null,null,null,null]],[[0.2,null,null,null,null,null,null],[0.4,null,null,null,null,null,null],[0.6,null,null,40.0,45.0,50.0,null],[1.0,null,null,35.0,40.0,45.0,null],[2.5,null,null,30.0,35.0,40.0,null],[6.3,null,null,25.0,30.0,35.0,null],[10.0,null,null,null,null,null,null]]],"acc":[[0.0,0.6,1.0],[1.0,0.6,1.0],[3.0,0.55,1.0],[5.0,0.5,1.0],[7.0,0.4,0.9],[10.0,0.4,0.7]],"balls":[0.6,0.8,1.0,1.2,1.25,1.5,1.588,1.75,2.0,2.381,2.5,3.0,3.175,3.5,3.969,4.762,5.0,5.556,6.0,6.35,7.144,7.938,8.0,9.525,10.0,10.319,12.7,20.0,20.638,25.4,30.0,31.75,38.1,40.0,44.45,50.0],"iso":[[6.0,1.0,0.8,0.8,0.8,12.0,2],[6.0,2.0,1.0,1.2,1.25,12.0,2],[6.0,2.5,1.0,1.2,1.25,12.0,1],[8.0,1.0,0.8,0.8,0.8,16.0,2],[8.0,2.0,1.25,1.5,1.588,16.0,2],[8.0,2.5,1.25,1.5,1.588,16.0,1],[8.0,3.0,1.25,1.5,1.588,16.0,2],[10.0,1.0,0.8,0.8,0.8,19.0,2],[10.0,2.0,1.25,1.5,1.588,19.0,2],[10.0,2.5,1.5,1.588,1.75,19.0,1],[10.0,3.0,1.588,1.75,2.0,19.0,2],[10.0,4.0,1.75,2.0,2.381,19.0,2],[10.0,5.0,1.75,2.0,2.381,19.0,1],[10.0,6.0,1.75,2.0,2.381,19.0,2],[12.0,2.0,1.588,1.75,1.75,24.0,2],[12.0,2.5,1.75,2.0,2.381,24.0,1],[12.0,3.0,1.75,2.0,2.381,24.0,2],[12.0,4.0,2.0,2.381,2.5,24.0,2],[12.0,5.0,2.0,2.381,2.5,24.0,1],[12.0,6.0,2.0,2.381,2.5,24.0,2],[12.0,8.0,2.381,2.5,3.0,24.0,2],[12.0,10.0,2.5,3.0,3.175,24.0,1],[12.0,12.0,2.5,3.0,3.175,24.0,2],[16.0,2.0,1.75,1.75,1.75,28.0,2],[16.0,2.5,2.0,2.0,2.0,28.0,1],[16.0,3.0,2.0,2.381,2.5,28.0,2],[16.0,4.0,2.381,2.5,3.0,28.0,2],[16.0,5.0,2.5,3.0,3.175,28.0,1],[16.0,6.0,2.5,3.0,3.175,32.0,2],[16.0,8.0,2.5,3.0,3.175,32.0,2],[16.0,10.0,3.0,3.175,3.5,32.0,1],[16.0,12.0,3.175,3.5,3.969,32.0,2],[16.0,16.0,3.175,3.5,3.969,32.0,2],[20.0,2.0,1.75,1.75,1.75,36.0,0],[20.0,2.5,2.0,2.0,2.0,36.0,0],[20.0,3.0,2.5,2.5,2.5,36.0,2],[20.0,4.0,2.5,3.0,3.175,36.0,2],[20.0,5.0,3.0,3.175,3.5,36.0,1],[20.0,6.0,3.175,3.5,3.969,36.0,2],[20.0,8.0,3.175,3.5,3.969,36.0,2],[20.0,10.0,3.5,3.969,4.762,36.0,1],[20.0,12.0,3.5,3.969,4.762,36.0,2],[20.0,16.0,3.969,4.762,5.0,36.0,2],[20.0,20.0,3.969,4.762,5.0,36.0,1],[25.0,4.0,3.175,3.5,3.969,40.0,2],[25.0,5.0,3.5,3.969,4.762,40.0,1],[25.0,6.0,3.5,3.969,4.762,40.0,2],[25.0,8.0,3.969,4.762,5.0,40.0,2],[25.0,10.0,3.969,4.762,5.0,40.0,1],[25.0,12.0,3.969,4.762,5.0,40.0,2],[25.0,16.0,3.969,4.762,5.0,40.0,2],[25.0,20.0,5.0,5.556,6.0,40.0,1],[25.0,25.0,5.0,5.556,6.0,40.0,2],[32.0,4.0,3.5,3.5,3.5,50.0,2],[32.0,5.0,3.969,3.969,3.969,50.0,1],[32.0,6.0,3.969,4.762,5.0,50.0,2],[32.0,8.0,3.969,4.762,5.0,50.0,2],[32.0,10.0,5.0,5.556,6.0,50.0,1],[32.0,12.0,5.0,5.556,6.0,56.0,2],[32.0,16.0,5.556,6.0,6.35,56.0,2],[32.0,20.0,5.556,6.0,6.35,56.0,1],[32.0,25.0,6.0,6.35,7.144,56.0,2],[32.0,32.0,6.35,7.144,7.938,56.0,2],[40.0,4.0,3.5,3.5,3.5,63.0,2],[40.0,5.0,3.969,3.969,3.969,63.0,1],[40.0,6.0,5.0,5.556,5.556,63.0,2],[40.0,8.0,5.556,6.0,6.35,63.0,2],[40.0,10.0,5.556,6.0,6.35,63.0,1],[40.0,12.0,6.0,6.35,7.144,63.0,2],[40.0,16.0,6.35,7.144,7.938,63.0,2],[40.0,20.0,6.35,7.144,7.938,63.0,1],[40.0,25.0,7.144,7.938,8.0,63.0,2],[40.0,32.0,7.144,7.938,8.0,63.0,2],[40.0,40.0,8.0,9.525,10.0,63.0,1],[50.0,5.0,3.969,3.969,3.969,75.0,1],[50.0,6.0,5.556,5.556,5.556,75.0,2],[50.0,8.0,6.35,7.144,7.938,75.0,2],[50.0,10.0,6.35,7.144,7.938,75.0,1],[50.0,12.0,7.144,7.938,8.0,75.0,2],[50.0,16.0,7.144,7.938,8.0,75.0,2],[50.0,20.0,8.0,9.525,10.0,75.0,1],[50.0,25.0,8.0,9.525,10.0,75.0,2],[50.0,32.0,8.0,9.525,10.0,75.0,2],[50.0,40.0,9.525,10.0,10.319,75.0,1],[63.0,5.0,3.969,3.969,3.969,90.0,1],[63.0,6.0,5.556,5.556,5.556,90.0,2],[63.0,8.0,7.144,7.144,7.144,90.0,2],[63.0,10.0,8.0,8.0,8.0,90.0,1],[63.0,12.0,8.0,9.525,10.0,95.0,2],[63.0,16.0,8.0,9.525,10.0,95.0,2],[63.0,20.0,9.525,10.0,10.319,95.0,1],[63.0,25.0,10.0,10.319,12.7,95.0,2],[63.0,32.0,10.319,12.7,20.0,95.0,2],[63.0,40.0,10.319,12.7,20.0,95.0,1],[80.0,5.0,3.969,3.969,3.969,105.0,0],[80.0,6.0,5.556,5.556,5.556,105.0,2],[80.0,8.0,7.144,7.144,7.144,105.0,2],[80.0,10.0,8.0,8.0,8.0,105.0,1],[80.0,12.0,9.525,10.0,10.319,125.0,2],[80.0,16.0,10.319,12.7,12.7,125.0,2],[80.0,20.0,10.319,12.7,12.7,125.0,1],[80.0,25.0,10.319,12.7,20.0,125.0,2],[80.0,32.0,12.7,20.0,20.638,125.0,2],[80.0,40.0,12.7,20.0,20.638,125.0,1],[100.0,10.0,8.0,8.0,8.0,125.0,1],[100.0,12.0,10.319,10.319,10.319,150.0,2],[100.0,16.0,10.319,12.7,12.7,150.0,2],[100.0,20.0,12.7,12.7,12.7,150.0,1],[100.0,25.0,12.7,20.0,20.638,150.0,2],[100.0,32.0,12.7,20.0,20.638,150.0,2],[100.0,40.0,12.7,20.0,20.638,150.0,1],[125.0,10.0,8.0,8.0,8.0,150.0,1],[125.0,12.0,10.319,10.319,10.319,170.0,2],[125.0,16.0,12.7,12.7,12.7,170.0,2],[125.0,20.0,12.7,12.7,12.7,170.0,1],[125.0,25.0,12.7,20.0,20.638,170.0,2],[125.0,32.0,12.7,20.0,20.638,170.0,2],[125.0,40.0,12.7,20.0,20.638,170.0,1],[160.0,12.0,10.319,10.319,10.319,210.0,2],[160.0,16.0,12.7,12.7,12.7,210.0,2],[160.0,20.0,12.7,12.7,12.7,210.0,1],[160.0,25.0,12.7,20.0,20.638,210.0,2],[160.0,32.0,20.638,25.4,30.0,210.0,2],[160.0,40.0,20.638,25.4,30.0,210.0,1],[200.0,12.0,10.319,10.319,10.319,260.0,2],[200.0,16.0,12.7,12.7,12.7,260.0,2],[200.0,20.0,12.7,12.7,12.7,260.0,1],[200.0,25.0,20.638,20.638,20.638,260.0,2],[200.0,32.0,20.638,25.4,30.0,260.0,2],[200.0,40.0,25.4,30.0,31.75,260.0,1]],"ansi":[[0.25,0.08,1.0,1.2,1.25,0.5,2],[0.25,0.1,1.0,1.2,1.25,0.5,2],[0.3125,0.1,1.25,1.5,1.588,0.625,2],[0.3125,0.125,1.25,1.5,1.588,0.625,2],[0.375,0.1,1.5,1.588,1.75,0.75,2],[0.375,0.125,1.588,1.75,2.0,0.75,2],[0.375,0.16,1.588,1.75,2.0,0.75,2],[0.5,0.1,1.75,2.0,2.381,1.0,2],[0.5,0.125,1.75,2.0,2.381,1.0,2],[0.5,0.16,2.0,2.381,2.5,1.0,2],[0.5,0.2,2.0,2.381,2.5,1.0,1],[0.625,0.1,2.0,2.381,2.5,1.125,2],[0.625,0.125,2.0,2.381,2.5,1.125,2],[0.625,0.16,2.381,2.5,3.0,1.125,2],[0.625,0.2,2.5,3.0,3.175,1.125,1],[0.625,0.25,2.5,3.0,3.175,1.125,1],[0.75,0.125,2.5,3.0,3.0,1.312,2],[0.75,0.16,2.5,3.0,3.175,1.312,2],[0.75,0.2,2.5,3.0,3.175,1.312,1],[0.75,0.25,3.0,3.175,3.5,1.312,1],[0.75,0.333,3.175,3.5,3.969,1.312,2],[0.75,0.375,3.175,3.5,3.969,1.312,2],[0.875,0.125,2.5,3.0,3.0,1.5,2],[0.875,0.16,3.0,3.175,3.5,1.5,2],[0.875,0.2,3.175,3.5,3.969,1.5,1],[0.875,0.25,3.175,3.5,3.969,1.5,1],[0.875,0.333,3.5,3.969,4.762,1.5,2],[0.875,0.375,3.5,3.969,4.762,1.5,2],[1.0,0.16,3.175,3.5,3.969,1.625,2],[1.0,0.2,3.5,3.969,4.762,1.625,1],[1.0,0.25,3.5,3.969,4.762,1.625,1],[1.0,0.333,3.969,4.762,5.0,1.625,2],[1.0,0.375,3.969,4.762,5.0,1.625,2],[1.0,0.4,3.969,4.762,5.0,1.625,2],[1.25,0.16,3.969,3.5,3.5,1.995,2],[1.25,0.2,3.969,4.762,5.0,1.995,1],[1.25,0.25,3.969,4.762,5.0,1.995,1],[1.25,0.333,4.762,5.0,5.556,1.995,2],[1.25,0.375,4.762,5.0,5.556,1.995,2],[1.25,0.4,5.0,5.556,6.0,1.995,2],[1.25,0.5,5.0,5.556,6.0,1.995,1],[1.5,0.16,3.969,3.5,3.5,2.625,2],[1.5,0.2,4.762,5.0,5.0,2.625,1],[1.5,0.25,5.0,5.556,6.0,2.625,1],[1.5,0.333,5.0,5.556,6.0,2.625,2],[1.5,0.375,5.556,6.0,6.35,2.625,2],[1.5,0.4,5.556,6.0,6.35,2.625,2],[1.5,0.5,6.0,6.35,7.144,2.625,1],[1.75,0.2,5.0,4.762,4.762,3.375,1],[1.75,0.25,5.556,6.0,6.0,3.375,1],[1.75,0.333,6.0,6.35,7.144,3.375,2],[1.75,0.375,6.0,6.35,7.144,3.375,2],[1.75,0.4,6.35,7.144,7.938,3.375,2],[1.75,0.5,6.35,7.144,7.938,3.375,1],[2.0,0.2,5.556,4.762,4.762,3.5,1],[2.0,0.25,6.0,6.0,6.0,3.5,1],[2.0,0.333,6.35,7.144,7.938,3.5,2],[2.0,0.375,6.35,7.144,7.938,3.5,2],[2.0,0.4,6.35,7.144,7.938,3.5,2],[2.0,0.5,7.144,7.938,8.0,3.5,1],[2.0,0.75,8.0,9.525,10.0,3.5,2],[2.25,0.25,6.35,6.0,6.0,4.0,1],[2.25,0.333,7.144,7.938,8.0,4.0,2],[2.25,0.375,7.144,7.938,8.0,4.0,2],[2.25,0.4,7.144,7.938,8.0,4.0,2],[2.25,0.5,8.0,9.525,10.0,4.0,1],[2.25,0.75,8.0,9.525,10.0,4.0,2],[2.5,0.25,7.144,6.0,6.0,4.25,1],[2.5,0.333,7.144,7.938,8.0,4.25,2],[2.5,0.375,8.0,8.0,8.0,4.25,2],[2.5,0.4,8.0,9.525,10.0,4.25,2],[2.5,0.5,8.0,9.525,10.0,4.25,1],[2.5,0.75,9.525,10.0,10.319,4.25,2],[2.5,1.0,10.0,10.319,12.7,4.25,2],[3.0,0.333,8.0,8.0,8.0,5.0,2],[3.0,0.375,8.0,8.0,8.0,5.0,2],[3.0,0.4,8.0,9.525,10.0,5.0,2],[3.0,0.5,9.525,10.0,10.319,5.0,1],[3.0,0.75,10.319,12.7,12.7,5.0,2],[3.0,1.0,10.319,12.7,20.0,5.0,2],[3.5,0.333,9.525,8.0,8.0,5.5,2],[3.5,0.375,10.0,8.0,8.0,5.5,2],[3.5,0.4,10.319,9.525,9.525,5.5,2],[3.5,0.5,10.319,10.319,10.319,5.5,1],[3.5,0.75,10.319,12.7,12.7,5.5,2],[3.5,1.0,12.7,20.0,20.638,5.5,2],[4.0,0.333,10.319,8.0,8.0,6.0,2],[4.0,0.375,10.319,8.0,8.0,6.0,2],[4.0,0.4,10.319,9.525,9.525,6.0,2],[4.0,0.5,10.319,10.319,10.319,6.0,1],[4.0,0.75,12.7,12.7,12.7,6.0,2],[4.0,1.0,12.7,20.0,20.638,6.0,2],[4.5,0.375,10.319,8.0,8.0,6.5,2],[4.5,0.4,10.319,9.525,9.525,6.5,2],[4.5,0.5,12.7,10.319,10.319,6.5,1],[4.5,0.75,12.7,12.7,12.7,6.5,2],[4.5,1.0,12.7,20.0,20.638,6.5,2],[5.0,0.4,12.7,9.525,9.525,7.0,2],[5.0,0.5,12.7,10.319,10.319,7.0,1],[5.0,0.75,12.7,12.7,12.7,7.0,2],[5.0,1.0,12.7,20.0,20.638,7.0,2],[6.0,0.4,12.7,9.525,9.525,8.0,2],[6.0,0.5,12.7,10.319,10.319,8.0,1],[6.0,0.75,12.7,12.7,12.7,8.0,2],[6.0,1.0,12.7,20.0,20.638,8.0,2],[8.0,0.4,12.7,9.525,9.525,10.5,2],[8.0,0.5,12.7,10.319,10.319,10.5,1],[8.0,0.75,20.638,12.7,12.7,10.5,2],[8.0,1.0,20.638,20.638,20.638,10.5,2]],"mat":[{"n":"Steel (structural)","rho":7850,"E":206000,"Rm":380,"Rp":220},{"n":"Steel (structural)","rho":7850,"E":206000,"Rm":420,"Rp":245},{"n":"Steel (structural)","rho":7850,"E":206000,"Rm":510,"Rp":280},{"n":"Hardened steel","rho":7850,"E":206000,"Rm":580,"Rp":320},{"n":"Hardened steel","rho":7850,"E":206000,"Rm":640,"Rp":350},{"n":"Cast iron","rho":7200,"E":120000,"Rm":200,"Rp":100},{"n":"Cast iron","rho":7200,"E":120000,"Rm":275,"Rp":140},{"n":"Bronze","rho":8800,"E":100000,"Rm":200,"Rp":110},{"n":"Bronze","rho":8700,"E":120000,"Rm":250,"Rp":138}],"oil":[["Mineral oil",0.05],["Synthetic oil",0.04],["Gear oil",0.1]],"vg":[["VG2",3.28,1.86],["VG3",5.255,2.61],["VG5",8.3,3.62],["VG7",13.6,5.12],["VG10",21.8,7.32],["VG15",36.1,10.56],["VG22",58.4,14.95],["VG32",95.3,20.8],["VG46",152.5,28.7],["VG68",251.0,40.75],["VG100",405.0,57.7],["VG150",663.0,83.55],["VG220",1053.5,118.5],["VG320",1665.0,166.5],["VG460",2610.0,232.0],["VG680",4220.0,330.0],["VG1000",6800.0,467.0],["VG1500",11225.0,673.5]]};
    var PI = Math.PI, IN = 25.4, LBF = 4.44822;
    var CLASS = ['IT 0', 'IT 1', 'IT 3', 'IT 5', 'IT 7', 'IT 10'];
    var U300 = [3.5, 6, 12, 23, 52, 210], U2PI = [3, 4, 6, 8, null, null];

    function rad(d) { return d * PI / 180; }
    /* a size the calculator suggests (ball, nut length), to d decimal places; the results themselves are not rounded */
    function roundTo(x, d) { var k = Math.pow(10, d); return Math.round(x * k) / k; }
    function pos(x) { return typeof x === 'number' && isFinite(x) && x > 0; }
    function given(x) { return typeof x === 'number' && isFinite(x); }

    /* the row of a band table [to, …] that holds x (the last row past the end) */
    function band(tbl, x) {
        for (var k = 0; k < tbl.length; k++) { if (x <= tbl[k][0]) { return tbl[k]; } }
        return tbl[tbl.length - 1];
    }
    /* the last row of a table [from, …] whose start is not above x, or null */
    function from(tbl, x) {
        var r = null;
        for (var k = 0; k < tbl.length; k++) { if (tbl[k][0] <= x) { r = tbl[k]; } else { break; } }
        return r;
    }

    /* ── Screw sizes: the ISO 3408-2 metric table or the ANSI B5.48 inch table, with the light, middle or heavy ball ── */
    function sizes(series, ball) {
        var b = ball === 1 ? 3 : ball === 2 ? 4 : 2, out = [];
        /* a listed ball too big for the lead gives way to the largest standard ball up to 0.95 Ph */
        function fit(Dw, Ph) {
            if (Dw <= 0.95 * Ph + 1e-9) { return Dw; }
            var best = T.balls[0];
            T.balls.forEach(function (d) { if (d <= 0.95 * Ph + 1e-9) { best = d; } });
            return best;
        }
        if (series === 'ansi') {
            T.ansi.forEach(function (r) { out.push({ d1: r[0] * IN, Ph: r[1] * IN, Dw: fit(r[b], r[1] * IN), D1: r[5] * IN, d1in: r[0], Phin: r[1], prio: r[6] }); });
        } else {
            T.iso.forEach(function (r) { out.push({ d1: r[0], Ph: r[1], Dw: fit(r[b], r[1]), D1: r[5], prio: r[6] }); });
        }
        return out;
    }

    /* pitch circle from the nominal diameter and the ball */
    function dpwOf(d1, Dw) { return d1 + 2 * Dw * (Dw < 5.5 ? 0.12 : 0.125); }
    /* a ball size that suits the diameter and lead */
    function dwSuggest(d1, Ph) { return roundTo(Math.min(Math.pow(d1, 0.7) * Math.pow(Ph, 0.25) / 4, Ph * 0.95), 3); }

    /* ── Load ratings. s: d1, Dw, Ph, Dpw, alpha (°), frn, frs, i (loaded turns), zu (unloaded balls), HV, fac, fm ── */
    function ratings(s) {
        var a = rad(s.alpha), phi = Math.atan(s.Ph / (PI * s.Dpw)), Dw = s.Dw;
        var z1 = Math.floor(s.Dpw * PI / (Math.cos(phi) * Dw) - (s.zu || 0));
        var r11 = 2 / Dw, r12 = -1 / (s.frs * Dw), r22 = Math.cos(a) / (s.Dpw / 2 - Math.cos(a) * Dw / 2);
        var k0 = 27.74 / (Dw * Math.sqrt((r11 + r12) * (r11 + r22)));
        var C0a = k0 * z1 * s.i * Math.sin(a) * Dw * Dw * Math.cos(phi);
        var gam = Dw / s.Dpw * Math.cos(a);
        var f1 = 10 * (1 - Math.sin(a) / 3);
        var f2 = Math.pow(gam, 0.3) * Math.pow(1 - gam, 1.39) / Math.pow(1 + gam, 1 / 3);
        var fc = 9.32 * f1 * f2 * Math.pow(2 * s.frs / (2 * s.frs - 1), 0.41);
        var f3 = Math.pow((1 - gam) / (1 + gam), 1.7233333);
        var csn = f3 * Math.pow((2 - 1 / s.frn) / (2 - 1 / s.frs), 0.41);
        var Cs = fc * Math.pow(Math.cos(a), 0.86) * Math.pow(z1, 2 / 3) * Math.pow(Dw, 1.8) * Math.tan(a) * Math.pow(Math.cos(phi), 1.3);
        var Cn = Cs / csn, Ci = Cs * Math.pow(1 + Math.pow(csn, 10 / 3), -0.3);
        var Ca = Ci * Math.pow(s.i, 0.86);
        var HV = given(s.HV) ? s.HV : 654, fh0 = Math.min(Math.pow(HV / 654, 3), 1), fh = Math.min(Math.pow(HV / 654, 2), 1);
        var fac = given(s.fac) ? s.fac : 1, fm = given(s.fm) ? s.fm : 1;
        /* ANSI B5.48: basic load rating for a million inches of travel and the static thrust capacity, in lbf */
        var din = Dw / IN, pin = s.Ph / IN;
        var Pi = 4500 * Math.pow(z1, 2 / 3) * Math.pow(din, 1.8) * Math.pow(s.i, 0.86) * Math.pow(pin, 1 / 3);
        var Ti = 10000 * s.i * z1 * din * din;
        return {
            z1: z1, phi: phi, k0: k0, r11: r11, r12: r12, r22: r22, C0a: C0a, gam: gam, f1: f1, f2: f2, f3: f3, fc: fc, csn: csn,
            Cs: Cs, Cn: Cn, Ci: Ci, Ca: Ca, fh0: fh0, fh: fh, fac: fac, fm: fm, C0am: C0a * fh0 * fac, Cam: Ca * fh * fac * fm,
            Pi: Pi * LBF, Ti: Ti * LBF, CaOfPi: Pi * LBF * Math.pow(IN / s.Ph, 1 / 3)
        };
    }

    /* ── Viscosity of an ISO VG oil at a temperature (Walther, through its values at 20 °C and 50 °C) ── */
    function viscosity(vg, t) {
        var r = T.vg[vg], lg = Math.log10;
        var B = (lg(lg(r[2] + 0.7)) - lg(lg(r[1] + 0.7))) / (lg(293.15) - lg(323.15));
        var A = lg(lg(r[2] + 0.7)) + B * lg(323.15);
        return Math.pow(10, Math.pow(10, A - B * lg(t + 273.15))) - 0.7;
    }
    /* the grade that suits the screw size and the speed (index into T.vg) */
    function vgSuggest(d1, n) {
        var rows = d1 <= 16 ? [16, 14, 13, 11, 10, 10] : d1 <= 40 ? [15, 14, 12, 10, 9, 9] : [14, 13, 11, 9, 9, 9];
        var k = n < 10 ? 0 : n < 50 ? 1 : n < 200 ? 2 : n < 500 ? 3 : n < 1000 ? 4 : 5;
        return rows[k] - 1;
    }

    /* ── The duty cycle of the drive. C: {L (full screw length, mm), beta (° from horizontal), m (kg), Ia2, Ia1 (kg·m²,
       gears at the screw and at the motor), fs (slide friction), eta (auto), etaR (auto, driven back), Tbr (auto), rows [{ne (motor speed at the
       end, min⁻¹), dt (s), F (outside axial force, N)}]}. P: {Ph, d1, db0 (bore), Dpw, d2, Ls, rho, ratio, Fpr}.
       A step that runs through standstill is split where the speed passes zero, so in every part the friction and the
       drags act against one direction of travel. The axial load of the nut (friction, weight, outside force and m a)
       times the speed says which way the power runs through the screw: divided by the efficiency when the screw drives
       the nut, times the efficiency driven back when the nut drives the screw ── */
    function cycle(C, P, g) {
        var ii = 1 / P.ratio, Phm = P.Ph / 1000;
        var L = (pos(C.L) ? C.L : P.Ls + 10 * P.d1) / 1000;
        var phi = Math.atan(P.Ph / (PI * P.Dpw)), tp = Math.tan(phi);
        var Iw = C.m * Math.pow(Phm / (2 * PI), 2);
        var d1m = P.d1 / 1000, dbm = (P.db0 || 0) / 1000, Is = PI * P.rho * L * (Math.pow(d1m, 4) - Math.pow(dbm, 4)) / 32;       /* a hollow screw lacks the inertia of its bore */
        var Iacc = (Iw + Is + (C.Ia2 || 0)) * ii * ii + (C.Ia1 || 0);
        var Tpr = 0.05 * Math.pow(tp, -0.5) * P.Fpr * Phm / (2 * PI);
        var etaAuto = (1 - 0.005 * tp) / (1 + 0.005 / tp), eta = pos(C.eta) ? C.eta : etaAuto;
        /* driven back, from the friction coefficient that gives the forward efficiency */
        var mu = tp * (1 - eta) / (tp * tp + eta), etaRAuto = (1 - mu / tp) / (1 + mu * tp), etaR = given(C.etaR) ? C.etaR : etaRAuto;
        var b = rad(C.beta || 0), Ffr = C.m * g * Math.cos(b) * (C.fs || 0), Fmg = C.m * g * Math.sin(b);
        var rows = [], t = 0, s = 0, nPrev = 0;
        for (var k = 0; k < C.rows.length; k++) {
            var r = C.rows[k];
            if (!pos(r.dt)) { break; }
            var n0 = nPrev, n1 = given(r.ne) ? r.ne : 0, dt = r.dt; nPrev = n1; t += dt;
            var al = 2 * PI / 60 * (n1 - n0) / dt, tb = t - dt;
            var F = given(r.F) ? r.F : 0, f = n0 * n1 < 0 ? Math.abs(n0) / (Math.abs(n0) + Math.abs(n1)) : null;
            (f === null ? [[n0, n1, dt]] : [[n0, 0, dt * f], [0, n1, dt * (1 - f)]]).forEach(function (p) {
                var s0 = p[0] * ii, s1 = p[1] * ii, sm = (s0 + s1) / 2, dp = p[2];
                var v0 = s0 / 60 * Phm, v1 = s1 / 60 * Phm, vm = (v0 + v1) / 2, acc = al * ii / (2 * PI) * Phm;
                var ds = vm * dp; s += ds;
                var Facc = C.m * acc, sg = Math.sign(vm), Fsum = sg * Ffr + Fmg + F + Facc;
                /* the way of the power: 1 the screw drives the nut, -1 the nut drives the screw, 0 at rest */
                var way = Math.sign(Fsum * vm), e = way > 0 ? 1 / eta : way < 0 ? etaR : 1;
                var Tacc = al * (Iacc - Iw * ii * ii), T0 = Fsum * Phm * ii / (2 * PI) * e + Tacc + sg * Tpr * ii;
                rows.push({ step: k + 1, ne0: p[0], ne1: p[1], dt: dp, t0: tb, t1: tb + dp, ns0: s0, ns1: s1, nsm: sm, alpha: al, v0: v0, v1: v1, vm: vm,
                    a: acc, ds: ds * 1000, s: s * 1000, F: F, Facc: Facc, Fsum: Fsum, Tacc: Tacc, T0: T0, sg: sg, way: way });
                tb += dp;
            });
        }
        return {
            L: L * 1000, end: Math.abs(s) < 1e-9 ? 0 : s * 1000, lo: rows.reduce(function (m, r) { return Math.min(m, r.s); }, 0), hi: rows.reduce(function (m, r) { return Math.max(m, r.s); }, 0), Iw: Iw, Is: Is, Iacc: Iacc, Tpr: Tpr, eta: eta, etaAuto: etaAuto, etaR: etaR, etaRAuto: etaRAuto, Ffr: Ffr, Fmg: Fmg,
            rows: rows, ii: ii, T: t, Phm: Phm,
            /* the load table the cycle makes, each part at its own mean speed, nPeak the top speed reached */
            table: rows.map(function (r) {
                return { F: r.Fsum, n: Math.abs(r.nsm), t: r.dt, nPeak: Math.max(Math.abs(r.ns0), Math.abs(r.ns1)) };
            }),
            /* the torques, once the bearing friction torque is known, with the power (kW) at both ends of each part and the
               work of the motor (J) */
            finish: function (Tbr) {
                rows.forEach(function (r) {
                    r.Tsum = r.T0 + r.sg * Tbr * ii;
                    r.P0 = r.Tsum * r.ne0 * PI / 3e4; r.P1 = r.Tsum * r.ne1 * PI / 3e4;
                    r.W = (r.P0 + r.P1) / 2 * r.dt * 1000;
                });
            }
        };
    }

    /* ── Equivalent loads and speeds from a table of loads {F (signed, N), n (min⁻¹), t (s)}, with the preload Fpr and
       the operating preload factor fop (ISO 3408-5) ── */
    function equivalent(rows, Fpr, fop) {
        var P = fop * Fpr, Flim = Math.pow(2, 1.5) * Fpr, k = Math.pow(2, 1.5), sumT = 0;
        rows = rows.filter(function (r) { return pos(r.t); });
        rows.forEach(function (r) { sumT += r.t; });
        var out = rows.map(function (r) {
            var F = given(r.F) ? r.F : 0, aF = Math.abs(F), n = Math.abs(given(r.n) ? r.n : 0), M, N;
            if (F === 0) { M = P; N = M; }
            else if (F > 0) { M = aF <= Flim ? P * Math.pow(1 + aF / (k * P), 1.5) : aF; N = Math.abs(M - aF); }
            else { N = aF <= Flim ? P * Math.pow(1 + aF / (k * P), 1.5) : aF; M = Math.abs(N - aF); }
            var q = r.t / sumT;
            return { F: F, n: n, t: r.t, q: q * 100, Fa1: M, Fa2: N, q1: M > 0 ? q : 0, q2: N > 0 ? q : 0, lost: aF > Flim && Fpr > 0 };
        });
        /* the means over the whole cycle (ISO 3408-5): a step in which a nut half carries nothing still runs, so it counts
           in the mean speed with no load, and the life in hours follows the time that really passes */
        var nm1 = 0, nm2 = 0, A1 = 0, A2 = 0, Fmax = 0, nmax = 0;
        out.forEach(function (r, i) {
            var w = r.t / sumT * r.n;
            nm1 += w; nm2 += w; A1 += w * Math.pow(r.Fa1, 3); A2 += w * Math.pow(r.Fa2, 3);
            Fmax = Math.max(Fmax, Math.abs(r.F), r.Fa1, r.Fa2); nmax = Math.max(nmax, r.n, given(rows[i].nPeak) ? rows[i].nPeak : 0);
        });
        if (!(A1 > 0)) { nm1 = 0; }
        if (!(A2 > 0)) { nm2 = 0; }
        return {
            rows: out, Flim: Flim, T: sumT,
            nm1: nm1, nm2: nm2, Fma1: nm1 > 0 ? Math.pow(A1 / nm1, 1 / 3) : 0, Fma2: nm2 > 0 ? Math.pow(A2 / nm2, 1 / 3) : 0,
            Fmax: Fmax, nmax: nmax
        };
    }

    /* ── The whole calculation ── */
    function solve(I, opt) {
        opt = opt || {};
        var g = opt.g || 9.80665, R = { warn: [] };
        var s = I.screw, M = I.mat, mt = I.mount, ls = I.life, lu = I.lube, th = I.therm || {};
        var pre = I.nut.type > 0, dbl = I.nut.type === 2;

        /* geometry */
        var Dpw = pos(s.Dpw) ? s.Dpw : dpwOf(s.d1, s.Dw), db0 = pos(s.db0) ? s.db0 : 0;
        var a = rad(s.alpha), ca = Math.cos(a), phi = Math.atan(s.Ph / (PI * Dpw)), tp = Math.tan(phi);
        var d2 = Dpw - s.Dw, D2 = Dpw + s.Dw, D3 = 2 * Dpw - s.d1, dc = Dpw - s.Dw * ca, Dc = Dpw + s.Dw * ca;
        var LnAuto = roundTo(s.Ph * (1.2 * s.i + 1) * (dbl ? 2 : 1), 1), Ln = pos(s.Ln) ? s.Ln : LnAuto;
        var Lu = mt.Ls - Ln;
        R.geo = { Dpw: Dpw, DpwAuto: dpwOf(s.d1, s.Dw), db0: db0, phi: phi * 180 / PI, d2: d2, D2: D2, D3: D3, dc: dc, Dc: Dc, Ln: Ln,
            LnAuto: LnAuto, Lu: Lu, DwAuto: dwSuggest(s.d1, s.Ph), D1: s.D1 };

        /* speed and lead */
        var sp = I.spd, ns;
        if (sp.mode === 'ns') { ns = sp.ns; } else if (sp.mode === 'ne') { ns = sp.ne / sp.ratio; } else { ns = sp.v * 60 / s.Ph; }
        R.spd = { ns: ns, v: ns * s.Ph / 60, ne: ns * sp.ratio, ratio: sp.ratio };

        /* accuracy and ratings */
        var acc = T.acc[I.acc] || T.acc[2];
        var rt = ratings({ d1: s.d1, Dw: s.Dw, Ph: s.Ph, Dpw: Dpw, alpha: s.alpha, frn: s.frn, frs: s.frs, i: s.i, zu: s.zu, HV: s.HV, fac: acc[2], fm: s.fm });
        var Ca = s.own && pos(s.Ca) ? s.Ca : rt.Cam, C0a = s.own && pos(s.C0a) ? s.C0a : rt.C0am;
        R.rt = rt; R.Ca = Ca; R.C0a = C0a;

        /* loads */
        var FprIn = pre ? (I.nut.Fpr || 0) : 0, L = I.load, cyc = null, eq;
        if (L.mode === 'cycle') {
            cyc = cycle(L.cyc, { Ph: s.Ph, d1: s.d1, db0: db0, Dpw: Dpw, d2: d2, Ls: mt.Ls, rho: M.rho, ratio: sp.ratio, Fpr: FprIn }, g);
            eq = equivalent(cyc.table, FprIn, L.fop);
        } else if (L.mode === 'table') {
            eq = equivalent(L.rows, FprIn, L.fop);
            /* the largest speed reached, where the speeds of the table are the means of its steps */
            if (pos(L.nPk)) { R.nPk = L.nPk; eq.nmax = Math.max(eq.nmax, L.nPk); }
        } else {
            var e = L.eq;
            eq = { Fma1: e.Fma1 || 0, nm1: e.nm1 || 0, Fma2: e.Fma2 || 0, nm2: e.nm2 || 0,
                Fmax: pos(e.Fmax) ? e.Fmax : Math.max(e.Fma1 || 0, e.Fma2 || 0), nmax: pos(e.nmax) ? e.nmax : ns,
                Flim: Math.pow(2, 1.5) * FprIn, rows: [] };
        }
        R.eq = eq; R.cyc = cyc;
        var Fa1 = eq.Fma1 > 1e-4 ? eq.Fma1 : 1e-4, Fa2 = eq.Fma2 > 1e-4 ? eq.Fma2 : 1e-4;
        var n1 = eq.nm1 < 1e-4 ? 1e-4 : eq.nm1, n2 = eq.nm2 < 1e-4 ? 1e-4 : eq.nm2;
        var Fmax = eq.Fmax, nmax = eq.nmax;
        var dom = n1 * Math.pow(Fa1, 3) > n2 * Math.pow(Fa2, 3) ? 1 : 2;
        var FD = dom === 1 ? Fa1 : Fa2, nD = dom === 1 ? n1 : n2;
        R.dom = { dir: dom, F: FD, n: nD };

        /* life wanted, in hours */
        var fw = ls.fw, far = T.rel[ls.rel][1];
        var Lh = ls.unit === 'rev' ? ls.Lreq / (60 * nD) : ls.unit === 'm' ? ls.Lreq * 1000 / s.Ph / (60 * nD) : ls.Lreq;
        var A1 = Math.max(60 * n1 * Lh * Math.pow(fw * Fa1, 3) / 1e6, 0.001), A2 = Math.max(60 * n2 * Lh * Math.pow(fw * Fa2, 3) / 1e6, 0.001);
        var CaReq = Math.pow(Math.pow(Math.pow(A1 / far, 10 / 9) + Math.pow(A2 / far, 10 / 9), 0.9), 1 / 3);
        R.req = { Lh: Lh, far: far, Ca: CaReq, Pi: CaReq / Math.pow(IN / s.Ph, 1 / 3) };

        /* the preload in the calculation */
        var Fpr = pre ? Math.max(FprIn, CaReq * 0.003) : 0;
        R.pre = { Fpr: Fpr, Flim: Math.pow(2, 1.5) * Fpr, lost: pre && Fmax > Math.pow(2, 1.5) * Fpr,
            low: pre && Fpr < CaReq * 0.005, high: pre && Fpr > CaReq * 0.3, typ: [CaReq * 0.03, CaReq * 0.1] };

        /* life */
        var cond = eq.Fma1 > 1e-4 && eq.Fma2 > 1e-4 && eq.nm1 > 1e-4 && eq.nm2 > 1e-4 ? 2 : 1;
        var Lrev = Math.pow(Ca / (FD * fw), 3) * 1e6, Lhu = Lrev / (60 * nD), Lmu = Lrev * s.Ph / 1000;
        var L1 = Math.pow(Ca / (fw * Fa1), 3) * 1e6, L2 = Math.pow(Ca / (fw * Fa2), 3) * 1e6;
        var Lh1 = L1 / (60 * n1), Lh2 = L2 / (60 * n2);
        var Lr = Math.pow(Math.pow(L1, -10 / 9) + Math.pow(L2, -10 / 9), -0.9);
        var Lrh = Math.pow(Math.pow(Lh1, -10 / 9) + Math.pow(Lh2, -10 / 9), -0.9);
        R.life = {
            cond: cond, L: Lrev, Lh: Lhu, Lm: Lmu, Lhr: far * Lhu, Lmr: far * Lmu,
            L1: L1, Lh1: Lh1, L2: L2, Lh2: Lh2, Lr: Lr, Lrh: Lrh, Lrm: Lr * s.Ph / 1000, Lrhr: far * Lrh, Lrmr: far * Lr * s.Ph / 1000
        };
        R.life.res = cond === 1 ? R.life.Lhr : R.life.Lrhr;
        R.life.resM = cond === 1 ? R.life.Lmr : R.life.Lrmr;

        /* rigidity (ISO 3408-4) */
        var E = M.Es, AE = PI * (dc * dc - db0 * db0) * E;
        var Rs1 = AE / (4 * mt.Ls * 1000), Rs2 = mt.Ls2 > 0 && mt.Ls2 < mt.Ls ? AE / (4 * mt.Ls2 * 1000) * (mt.Ls / (mt.Ls - mt.Ls2)) : NaN;
        var Rs2min = AE / (mt.Ls * 1000);
        var D1 = s.D1, Rns = 2 * PI * s.i * s.Ph * M.En * Math.pow(Math.tan(a), 2) /
            (((D1 * D1 + Dc * Dc) / (D1 * D1 - Dc * Dc) + (dc * dc + db0 * db0) / (dc * dc - db0 * db0)) * 1000);
        var Rnspr = pre ? 2 * Rns : 0;
        var Dw = s.Dw;
        var Ss = 4 / Dw - 1 / (s.frs * Dw) + 2 * ca / (Dpw - Dw * ca);
        var Sn = 4 / Dw - 1 / (s.frn * Dw) - 2 * ca / (Dpw + Dw * ca);
        var cts = Math.abs((-1 / (s.frs * Dw) - 2 * ca / (Dpw - Dw * ca)) / Ss);
        var ctn = Math.abs((-1 / (s.frn * Dw) + 2 * ca / (Dpw + Dw * ca)) / Sn);
        var sts = Math.sqrt(1 - cts * cts), stn = Math.sqrt(1 - ctn * ctn);
        function shape(x) { return 1.282 * (-0.154 * Math.pow(x, 0.25) + 1.348 * Math.sqrt(x) - 0.194 * x); }
        var ks = shape(sts), kn = shape(stn);
        var E0s = M.Es / (1 - M.nus * M.nus), E0b = M.Eb / (1 - M.nub * M.nub);
        var cE = Math.pow(11550 * (E0s + E0b) / (E0s * E0b), 1 / 3);
        var X = ks * Math.pow(Ss, 1 / 3) + kn * Math.pow(Sn, 1 / 3);
        var kk = rt.z1 * Math.pow(Math.sin(a), 2.5) * Math.pow(Math.cos(phi), 2.5) / (Math.pow(cE, 3) * Math.pow(X, 1.5));
        var Rbt = 1.5 * Math.pow(FD * Math.pow(s.i * kk, 2), 1 / 3);
        var Rbtpr = Math.pow(2, 1.5) * Math.pow(Fpr * Math.pow(s.i * kk, 2), 1 / 3);
        var Rnu = 1 / (1 / Rbt + 1 / Rns), Rnupr = Fpr === 0 ? 0 : 1 / (1 / Rbtpr + 1 / Rnspr);
        var farR = acc[1], RsUse = mt.stiff === 1 ? Rs2min : Rs1;
        var Rtot = 1 / (1 / RsUse + 1 / (Rnu * farR) + 1 / mt.RS + 1 / mt.RB);
        var Rtotpr = Fpr === 0 ? 0 : 1 / (1 / RsUse + 1 / (Rnupr * farR) + 1 / mt.RS + 1 / mt.RB);
        var Rsys = pre ? Rtotpr : Rtot;
        R.rig = {
            dc: dc, Dc: Dc, Rs1: Rs1, Rs2: Rs2, Rs2min: Rs2min, Rns: Rns, Rnspr: Rnspr, Rbt: Rbt, Rbtpr: Rbtpr, Rnu: Rnu, Rnupr: Rnupr,
            far: farR, Rnuar: Rnu * farR, Rnuprar: Rnupr * farR, R: Rtot, Rpr: Rtotpr, Rsys: Rsys, dmax: Fmax / Rsys,
            k: kk, cE: cE, Ss: Ss, Sn: Sn, ks: ks, kn: kn
        };
        /* the rigidity of the whole drive with the nut at x from the fixed end (mounting A) or from one end (mounting B) */
        R.rigAt = function (x) {
            var rs = mt.stiff === 1 ? AE / (4 * x * 1000) * (mt.Ls / (mt.Ls - x)) : AE / (4 * x * 1000);
            var rn = pre ? Rnupr * farR : Rnu * farR;
            return 1 / (1 / rs + 1 / rn + 1 / mt.RS + 1 / mt.RB);
        };

        /* the preloaded nut measured as ISO 3408-3 describes */
        var ms = I.meas || {}, Rm = Rnupr * farR;
        var F1 = pos(ms.F1) ? ms.F1 : Fpr * 0.5, F2 = pos(ms.F2) ? ms.F2 : Fpr * 2;
        var dL1a = Rm > 0 ? Fpr / Rm : 0, dL2a = Rm > 0 ? 3 * Fpr / Rm + dL1a : 0;
        var dL1 = pos(ms.dL1) ? ms.dL1 : dL1a, dL2 = pos(ms.dL2) ? ms.dL2 : dL2a;
        R.meas = { F1: F1, F2: F2, dL1: dL1, dL2: dL2, dL1a: dL1a, dL2a: dL2a, F1a: Fpr * 0.5, F2a: Fpr * 2,
            R1: dL1 > 0 ? 2 * F1 / dL1 : 0, R2: dL2 > dL1 ? 2 * (F2 - F1) / (dL2 - dL1) : 0 };

        /* travel tolerances (ISO 3408-3) over the useful travel */
        var ep = band(T.tolEp, Lu), uu = band(T.tolUu, Lu), tol = [];
        for (var c = 0; c < 6; c++) {
            tol.push({ cls: CLASS[c], ep: c < 4 ? ep[c + 1] : null, ex: Lu / 300 * U300[c], uup: c < 4 ? uu[c + 1] : null, u300: U300[c], u2pi: U2PI[c] });
        }
        var ci = I.acc;
        R.tol = { rows: tol, Lu: Lu, cls: ci, ep: ci < 4 ? tol[ci].ep : tol[ci].ex, epIsX: ci >= 4 };

        /* preload drag torque and its permissible deviation */
        var Tp0 = 0.05 * Math.pow(tp, -0.5) * Fpr * (s.Ph / 1000) / (2 * PI);
        var dtab = mt.Ls <= 4000 ? (mt.Ls / s.d1 < 40 ? 0 : 1) : 2, drow = from(T.drag[dtab], Tp0 - 1e-7);
        var dpc = drow ? drow[ci + 1] : null;
        R.drag = { Tp0: Tp0, pct: dpc, dT: given(dpc) ? dpc * Tp0 / 100 : null, tab: dtab };

        /* efficiency, from the rolling and sliding friction of the balls (oil lubrication) */
        var vgAuto = vgSuggest(s.d1, nD), vg = given(lu.vg) && lu.vg >= 0 ? lu.vg : vgAuto;
        var viscAuto = viscosity(vg, lu.T), visc = pos(lu.visc) ? lu.visc : viscAuto;
        var musl = T.oil[lu.oil][1];
        var Fe = (FD + Fpr) / s.i, dp4n2 = 7.83e-13 * Math.pow(Dpw, 4) * nD * nD;
        var Grr = 6.34e-7 * Math.pow(Dpw, 1.97) * Math.pow(dp4n2 + 1.41 * Fe, 0.54);
        var Gsl = 7.56e-3 * Math.pow(Dpw, 0.26) * (Math.pow(dp4n2, 4 / 3) + 1.21 * Math.pow(Fe, 4 / 3));
        var Mrr = Grr * Math.pow(visc * nD, 0.6) / 1000 * s.i, Msl = Gsl * musl / 1000 * s.i;
        var BSc = Math.min(Math.max(Math.pow(Ca / CaReq, 0.2), 1), 2.5);
        var Mb = 0.5 * 0.002 * FD * s.d1 / 1000;
        var Msum = (Mrr + Msl) * BSc + (lu.bearings ? Mb : 0);
        var Mld = Math.max(FD * s.Ph / (2000 * PI), 1e-4);
        var etaC = Math.max(1 - Msum / Mld, 0.5);
        var fAuto = Math.max(tp * (1 - etaC) / (tp * tp + etaC), 0.002), f = pos(lu.f) ? lu.f : fAuto;
        var eta = (1 - f * tp) / (1 + f / tp), etaR = (1 - f / tp) / (1 + f * tp);
        R.eff = { vg: vg, vgAuto: vgAuto, visc: visc, viscAuto: viscAuto, musl: musl, Grr: Grr, Gsl: Gsl, Mrr: Mrr, Msl: Msl, BSc: BSc,
            Mb: Mb, Msum: Msum, Mload: Mld, etaC: etaC, f: f, fAuto: fAuto, eta: eta, etaR: etaR };

        /* drive torque and power at the largest load and speed */
        var Mk = Fmax * s.Ph / (2000 * PI * eta);
        R.drive = { Mk: Mk, P: Mk / 9550 * nmax, MkD: FD * s.Ph / (2000 * PI * eta), PD: FD * s.Ph / (2000 * PI * eta) / 9550 * nD };

        /* the duty cycle torques, with the friction torque of the screw bearings */
        if (cyc) {
            var Lfull = cyc.L / 1000;
            var Fbr = Math.max(eq.Fma1, eq.Fma2) + cyc.Fmg + PI * (d2 * d2 - db0 * db0) / 4e6 * Lfull * M.rho * g;
            var TbrAuto = 2 * 0.5 * 0.002 * Fbr * s.d1 / 1000;
            cyc.TbrAuto = TbrAuto; cyc.Tbr = given(L.cyc.Tbr) && L.cyc.Tbr >= 0 ? L.cyc.Tbr : TbrAuto;
            cyc.finish(cyc.Tbr);
            /* the peaks at the ends of the parts: power given by the motor and power returned to it */
            var Tm = 0, Pm = 0, Pr = 0, Wm = 0, Wr = 0;
            cyc.rows.forEach(function (r) {
                Tm = Math.max(Tm, Math.abs(r.Tsum)); Pm = Math.max(Pm, r.P0, r.P1); Pr = Math.max(Pr, -r.P0, -r.P1);
                if (r.W > 0) { Wm += r.W; } else { Wr -= r.W; }
            });
            cyc.Tmax = Tm; cyc.Pmax = Pm; cyc.Pregen = Pr; cyc.Wm = Wm; cyc.Wr = Wr;
        }

        /* checks of the shaft: sag, stress, buckling, critical speed, static load */
        var mrow = T.mount[mt.ends];
        var Ar = PI / 4 * (d2 * d2 - db0 * db0), Ix = PI / 64 * (Math.pow(d2, 4) - Math.pow(db0, 4));
        var mass = Ar / 1e6 * mt.Ls / 1000 * M.rho, q = mass * g / (mt.Ls / 1000);
        var ymax = mrow.sag * q * Math.pow(mt.Ls / 1000, 4) / (E * 1e6 * Ix * 1e-12) * 1000, ylim = mt.Ls * 0.0003;
        var Fadd = th.Fadd || 0, Fl = Fmax + Fadd;
        var sig = Fl / Ar, tau = 16 * Mk * 1000 * d2 / (PI * (Math.pow(d2, 4) - Math.pow(db0, 4)));
        var sred = Math.sqrt(sig * sig + 3 * tau * tau);
        var rx = Math.sqrt(Ix / Ar), SR = mt.Ls * mrow.kSR / rx;
        var SRs = 0.5 * Math.sqrt(E / (M.Rp * 0.5)), SRl = Math.sqrt(E * PI * PI / (M.Rp * 0.5));
        var Fb = mrow.bf * PI * PI * E * Ix / (mt.Ls * mt.Ls);
        var SFbRec = SR < SRs ? 1.75 : SR > SRl ? 3.5 : 1.75 * (1 + (SR - SRs) / (SRl - SRs));
        var ncr = 60 * mrow.lam * mrow.lam / (2 * PI) * Math.sqrt(E * Ix / (M.rho * 1e-12 * Ar * Math.pow(mt.Ls, 4)));
        var dn = from(T.dn, s.d1) || T.dn[0];
        R.chk = {
            mount: mrow.n, A: Ar, Ix: Ix, mass: mass, q: q, ymax: ymax, ylim: ylim, Fl: Fl, Mk: Mk, sig: sig, tau: tau, sred: sred,
            SFc: M.Rp / sred, SFcRec: 2, rx: rx, bf: mrow.bf, SRk: mrow.kSR, SR: SR, SRs: SRs, SRl: SRl, Fb: Fb, SFb: Fb / Fl, SFbRec: SFbRec,
            lam: mrow.lam, ncr: ncr, nperm: 0.8 * ncr, rn: nmax / ncr, SFs: C0a / Fmax, SFsRec: Math.min(Math.max((fw - 1) * 2 + 1, 1), 7),
            Dn: s.d1 * nmax, DnLim: dn[1], Fperm: 0.5 * Fb
        };

        /* thermal elongation and the stretch that takes it up */
        var dLs = mt.Ls * (th.dT || 0) * M.aT * 1e-6, dLp = given(th.dLp) && th.dLp >= 0 ? th.dLp : dLs;
        R.therm = { dLs: dLs, dLp: dLp, FT: E * (dLp / mt.Ls) * Ar };

        /* suggested nominal diameter from the size table, with 5 and 1 loaded turns */
        R.sugg = function (series, ball) {
            var list = sizes(series, ball), res = {};
            [5, 1].forEach(function (nt) {
                var best = null;
                list.forEach(function (z) {
                    var r = ratings({ d1: z.d1, Dw: z.Dw, Ph: z.Ph, Dpw: dpwOf(z.d1, z.Dw), alpha: s.alpha, frn: s.frn, frs: s.frs, i: nt, zu: s.zu, HV: s.HV, fac: acc[2], fm: s.fm });
                    if (r.Cam >= CaReq && (!best || z.d1 < best.d1)) { best = z; }
                });
                res[nt] = best;
            });
            return res;
        };

        /* warnings */
        var w = R.warn;
        if (mt.Ls > 40 * s.d1) { w.push('ls'); }
        if (R.chk.Dn > R.chk.DnLim) { w.push('dn'); }
        if (Fmax < Math.max(eq.Fma1, eq.Fma2) - 1e-6) { w.push('fmax'); }
        if (nmax < Math.max(eq.nm1, eq.nm2) - 1e-6) { w.push('nmax'); }
        if (R.pre.low || R.pre.high) { w.push('fpr'); }
        if (R.pre.lost) { w.push('lost'); }
        if (s.Dw < R.geo.DwAuto / 2 || s.Dw > R.geo.DwAuto * 2) { w.push('dw'); }
        if (s.Ph < s.Dw * 1.05) { w.push('ph'); }
        if (Dpw < s.d1 + s.Dw * 0.05 || Dpw > s.d1 + s.Dw / 2) { w.push('dpw'); }
        if (Ca < CaReq) { w.push('ca'); }
        if (R.life.res < Lh) { w.push('life'); }
        if (ymax > ylim) { w.push('sag'); }
        if (R.chk.SFc < 2) { w.push('sfc'); }
        if (R.chk.SFb < SFbRec) { w.push('sfb'); }
        if (R.chk.SFs < R.chk.SFsRec) { w.push('sfs'); }
        if (R.chk.rn > 0.8) { w.push('ncr'); }
        if (D1 <= Dc) { w.push('d1'); }
        return R;
    }

    window.BALLSCREW = {
        T: T, CLASS: CLASS, sizes: sizes, dpwOf: dpwOf, dwSuggest: dwSuggest, ratings: ratings, viscosity: viscosity,
        vgSuggest: vgSuggest, cycle: cycle, equivalent: equivalent, solve: solve
    };
})();

/* ── Drawings ── drawings for the Ball Screw page: the drive between its bearings, the balls in the grooves seen in
   an axial section, and the nut seen end on. The charts use chart-draw.js. Shared code: calc-core.js. */
(function () {
    'use strict';
    var C = window.CORE;
    function f(v) { v = +v; return isFinite(v) ? +v.toFixed(1) : 0; }   /* a value off the page (from inputs that make no sense) draws at nought, never as NaN */
    function esc(s) { return C.esc(String(s).replace(/-?NaN|-?Infinity/g, '–')); }   /* a label from inputs that make no sense reads as a dash */
    function Pen() { this.s = ''; }
    Pen.prototype.add = function (s) { this.s += s; };
    Pen.prototype.line = function (x1, y1, x2, y2, cls) { this.s += '<line x1="' + f(x1) + '" y1="' + f(y1) + '" x2="' + f(x2) + '" y2="' + f(y2) + '" class="' + cls + '"/>'; };
    Pen.prototype.rect = function (x, y, w, h, cls) { this.s += '<rect x="' + f(Math.min(x, x + w)) + '" y="' + f(Math.min(y, y + h)) + '" width="' + f(Math.abs(w)) + '" height="' + f(Math.abs(h)) + '" class="' + cls + '"/>'; };
    Pen.prototype.circle = function (x, y, r, cls) { this.s += '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(Math.max(0, r)) + '" class="' + cls + '"/>'; };
    Pen.prototype.poly = function (pts, cls, open) { this.s += '<' + (open ? 'polyline' : 'polygon') + ' points="' + pts.map(function (p) { return f(p[0]) + ',' + f(p[1]); }).join(' ') + '" class="' + cls + '"/>'; };
    Pen.prototype.path = function (d, cls) { this.s += '<path d="' + d + '" class="' + cls + '"/>'; };
    Pen.prototype.text = function (x, y, t, cls, anchor) { this.s += '<text x="' + f(x) + '" y="' + f(y) + '" class="' + cls + '"' + (anchor ? ' text-anchor="' + anchor + '"' : '') + '>' + esc(t) + '</text>'; };
    Pen.prototype.arrowHead = function (x, y, ang, cls, size) { if (cls === 'bs-dimhead') { window.CORE.slash(this, x, y, ang); return; }
        var s = size || 7, a1 = ang + 2.7, a2 = ang - 2.7;
        this.poly([[x, y], [x + s * Math.cos(a1), y + s * Math.sin(a1)], [x + s * Math.cos(a2), y + s * Math.sin(a2)]], cls);
    };
    /* a horizontal dimension with arrows at both ends and the text above */
    Pen.prototype.hdim = function (x1, x2, y, t, below) { t = window.CORE.mm(t);
        this.line(x1, y, x2, y, 'wd-dim');
        this.arrowHead(x1, y, Math.PI, 'bs-dimhead', 6); this.arrowHead(x2, y, 0, 'bs-dimhead', 6);
        this.text((x1 + x2) / 2, below ? y + 16 : y - 6, t, 'wd-dtxt cd-bg', 'middle');
    };
    Pen.prototype.vdim = function (x, y1, y2, t, side) { t = window.CORE.mm(t);
        this.line(x, y1, x, y2, 'wd-dim');
        this.arrowHead(x, y1, -Math.PI / 2, 'bs-dimhead', 6); this.arrowHead(x, y2, Math.PI / 2, 'bs-dimhead', 6);
        this.text(side === 'l' ? x - 5 : x + 5, (y1 + y2) / 2 + 4, t, 'wd-dtxt cd-bg', side === 'l' ? 'end' : 'start');
    };
    function svg(W, H, P, label) {
        return '<svg viewBox="0 0 ' + f(W) + ' ' + f(H) + '" width="' + f(W) + '" height="' + f(H) + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + esc(label) + '">' + P.s + '</svg>';
    }
    function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }

    /* ── The drive. o: W, Ls, d1, D1, Ln, dbl, ends (0 fixed–fixed, 1 fixed–supported, 2 supported–supported, 3 fixed–free),
       at (nut middle from the left bearing), Lu, F (text for the load arrow), t {Ls, Ln, Lu, d1, D1}, ratio (text) ── */
    function arrange(o) {
        var W = Math.max(320, Math.round(o.W || 900)), narrow = W < 560, H = narrow ? 210 : 230, P = new Pen();
        var xm = narrow ? 52 : 92, x0 = xm + (narrow ? 24 : 36), x1 = W - (narrow ? 26 : 40), k = (x1 - x0) / o.Ls, yc = narrow ? 92 : 100;
        var hs = clamp(o.d1 * k, 14, narrow ? 24 : 30) / 2, hn = clamp(hs * o.D1 / o.d1, hs + 6, narrow ? 40 : 52);
        var ends = [[2, 2], [2, 1], [1, 1], [2, 0]][o.ends] || [2, 1];
        /* the motor and the coupling */
        var mw = narrow ? 40 : 58, mh = narrow ? 44 : 54, mx = xm - mw - 4;
        if (mx < 4) { mx = 4; }
        P.rect(mx, yc - mh / 2, mw, mh, 'bs-motor');
        P.text(mx + mw / 2, yc + 4, 'Motor', 'wd-small', 'middle');
        if (o.ratio) { P.text(mx + mw / 2, yc + mh / 2 + 16, o.ratio, 'wd-small', 'middle'); }
        P.rect(mx + mw, yc - hs * 0.8, xm - mx - mw + 6, hs * 1.6, 'wd-part2');
        /* the shaft and its thread */
        var xe = ends[1] === 0 ? x1 + 8 : x1 + (narrow ? 12 : 18);
        P.rect(xm + 6, yc - hs * 0.75, x0 - xm - 6, hs * 1.5, 'wd-part');
        P.rect(x0, yc - hs, xe - x0, hs * 2, 'wd-part');
        var step = Math.max(7, (o.Ph || 5) * k), lines = '';
        for (var x = x0 + 4; x < xe - 2; x += step) { lines += 'M' + f(x) + ' ' + f(yc + hs) + 'L' + f(Math.min(x + hs * 0.7, xe)) + ' ' + f(yc - hs); }
        P.path(lines, 'bs-thread');
        P.line(xm - 10, yc, xe + 12, yc, 'wd-axis');
        /* the bearings: 2 fixed (a pair), 1 supported, 0 free */
        [[x0, ends[0]], [x1, ends[1]]].forEach(function (b) {
            if (!b[1]) { return; }
            var bw = b[1] === 2 ? (narrow ? 20 : 26) : (narrow ? 11 : 14), top = yc - hs - 16, bot = yc + hs + 16;
            P.rect(b[0] - bw / 2, top - 6, bw, bot - top + 12, 'pl-sup');
            [[top, yc - hs], [yc + hs, bot]].forEach(function (r) {
                var n = b[1], w = bw / n;
                for (var j = 0; j < n; j++) {
                    var xa = b[0] - bw / 2 + j * w;
                    P.line(xa + 2, r[0] + 1, xa + w - 2, r[1] - 1, 'bs-brg'); P.line(xa + w - 2, r[0] + 1, xa + 2, r[1] - 1, 'bs-brg');
                }
            });
            P.line(b[0] - bw / 2 - 8, bot + 6, b[0] + bw / 2 + 8, bot + 6, 'pl-ground');
            for (var g = b[0] - bw / 2 - 6; g < b[0] + bw / 2 + 8; g += 6) { P.line(g, bot + 6, g - 5, bot + 12, 'pl-hatch'); }
        });
        /* the nut, its flange, and the second half of a double nut */
        var ln = Math.max(o.Ln * k, 22), xc = x0 + clamp(o.at, 0, o.Ls) * k, xa0 = clamp(xc - ln / 2, x0 + 4, x1 - 4 - ln);
        var fl = Math.max(5, ln * 0.1);
        P.rect(xa0, yc - hn, ln, hn * 2, 'bs-nut');
        P.rect(xa0, yc - hn - 7, fl, hn * 2 + 14, 'bs-nut');
        if (o.dbl) { P.line(xa0 + ln / 2, yc - hn, xa0 + ln / 2, yc + hn, 'bs-split'); }
        P.line(xa0 + ln / 2, yc - hn - 18, xa0 + ln / 2, yc + hn + 4, 'wd-axis');
        /* the load on the nut */
        var ay = yc - hn - 26, ax = xa0 + ln + (narrow ? 34 : 50);
        if (ax > x1 - 10) { ax = xa0 - (narrow ? 34 : 50); }
        P.line(ax, ay, ax > xa0 ? xa0 + ln + 2 : xa0 - 2, ay, 'wd-load');
        P.arrowHead(ax > xa0 ? xa0 + ln + 2 : xa0 - 2, ay, ax > xa0 ? Math.PI : 0, 'wd-loadhead', 9);
        P.text(ax + (ax > xa0 ? 4 : -4), ay + 4, o.F || 'F', 'wd-ltxt', ax > xa0 ? 'start' : 'end');
        /* dimensions */
        P.hdim(xa0, xa0 + ln, yc - hn - 44, o.t.Ln);
        var yd = yc + hn + (narrow ? 26 : 34), st = Math.min(o.St || 0, o.Lu);
        if (st * k > 40 && o.t.St) {                                                /* the travel of the duty cycle, inside the useful travel */
            var ts = (o.Ls - st) / 2 * k; yd += 10; H += 10;
            P.line(x0 + ts, yd - 8, x0 + ts, yd + 4, 'wd-ext'); P.line(x1 - ts, yd - 8, x1 - ts, yd + 4, 'wd-ext');
            P.hdim(x0 + ts, x1 - ts, yd, o.t.St); yd += 30; H += 30;
        }
        P.line(x0, yc + hs + 24, x0, yd + 34, 'wd-ext'); P.line(x1, yc + hs + 24, x1, yd + 34, 'wd-ext');
        var tu = (o.Ls - (o.Lu > 0 ? o.Lu : 0)) / 2 * k;
        if (o.Lu > 0) {
            P.line(x0 + tu, yd - 8, x0 + tu, yd + 4, 'wd-ext'); P.line(x1 - tu, yd - 8, x1 - tu, yd + 4, 'wd-ext');
            P.hdim(x0 + tu, x1 - tu, yd, o.t.Lu);
        }
        P.hdim(x0, x1, yd + 30, o.t.Ls);
        /* diameters, by leader */
        var lx = Math.min(x1 - 30, xa0 + ln + (narrow ? 50 : 90));
        if (lx > xa0 + ln + 20) {
            P.line(lx, yc - hs, lx + 14, yc - hs - 14, 'wd-ext'); P.text(lx + 16, yc - hs - 16, o.t.d1, 'wd-dtxt cd-bg');
        }
        if (narrow || o.Lu > 0 && (o.Ls - o.Lu) / 2 * k > xa0 + ln * 0.6 - x0 - 70) {
            P.line(xa0 + ln * 0.25, yc - hn, xa0 - 6, yc - hn - 16, 'wd-ext'); P.text(xa0 - 8, yc - hn - 18, o.t.D1, 'wd-dtxt cd-bg', 'end');
        } else {
            P.line(xa0 + ln * 0.6, yc + hn, xa0 + ln * 0.6 + 14, yc + hn + 14, 'wd-ext'); P.text(xa0 + ln * 0.6 + 16, yc + hn + 18, o.t.D1, 'wd-dtxt cd-bg');
        }
        return svg(W, H + (narrow ? 8 : 0), P, 'The ball screw between its bearings, with the nut');
    }

    /* ── The grooves in an axial section. o: W, H, Dw, Ph, Dpw, d1, alpha (°), frn, frs, t {Ph, Dw, d1, Dpw, D3, d2, a} ── */
    function groove(o) {
        var W = Math.max(280, Math.round(o.W || 420)), H = o.H || 260, P = new Pen();
        var Dw = o.Dw, Ph = o.Ph, Rb = o.Dpw / 2, a = o.alpha * Math.PI / 180, R1 = o.d1 / 2, R3 = o.Dpw - o.d1 / 2;
        var rs = o.frs * Dw, rn = o.frn * Dw, es = rs - Dw / 2, en = rn - Dw / 2;
        var Xw = Ph + 2.8 * Dw, Yw = 3.2 * Dw;
        var longest = [o.t.D3, o.t.Dpw, o.t.d1, o.t.d2].reduce(function (m, t) { return Math.max(m, String(t).length); }, 0);
        var mL = 44, mR = Math.round(longest * 7 + 24), mT = 34, mB = 40, s = Math.min((W - mL - mR) / Xw, (H - mT - mB) / Yw);
        var cx = mL + (W - mL - mR) / 2, cy = mT + (H - mT - mB) / 2;
        function X(x) { return cx + (x - Ph / 2) * s; }
        function Y(y) { return cy - (y - Rb) * s; }
        var xa = Ph / 2 - Xw / 2, xb = Ph / 2 + Xw / 2, yb = Rb - Yw / 2, yt = Rb + Yw / 2, n = 160;
        function centre(x) { return Math.round(x / Ph) * Ph; }
        function shaftY(x) {
            var xc = centre(x), d = x - xc, sg = d >= 0 ? 1 : -1, Cx = xc - sg * es * Math.sin(a), Cy = Rb + es * Math.cos(a), q = rs * rs - (x - Cx) * (x - Cx);
            return Math.min(R1, q >= 0 ? Cy - Math.sqrt(q) : R1);
        }
        function nutY(x) {
            var xc = centre(x), d = x - xc, sg = d >= 0 ? 1 : -1, Cx = xc - sg * en * Math.sin(a), Cy = Rb - en * Math.cos(a), q = rn * rn - (x - Cx) * (x - Cx);
            return Math.max(R3, q >= 0 ? Cy + Math.sqrt(q) : R3);
        }
        var sh = [[X(xa), Y(yb)]], nu = [[X(xa), Y(yt)]];
        for (var j = 0; j <= n; j++) { var x = xa + (xb - xa) * j / n; sh.push([X(x), Y(Math.max(yb, shaftY(x)))]); nu.push([X(x), Y(Math.min(yt, nutY(x)))]); }
        sh.push([X(xb), Y(yb)]); nu.push([X(xb), Y(yt)]);
        P.poly(sh, 'wd-part'); P.poly(nu, 'wd-part2');
        /* break lines at the ends of the cut */
        P.line(X(xa), Y(yb), X(xa), Y(yt), 'bs-break'); P.line(X(xb), Y(yb), X(xb), Y(yt), 'bs-break');
        P.line(X(xa) - 6, Y(Rb), X(xb) + 6, Y(Rb), 'cd-pitch');
        var balls = [];
        for (var c = Math.ceil(xa / Ph) * Ph; c <= xb + 1e-9; c += Ph) { if (c - Dw / 2 >= xa - 1e-9 && c + Dw / 2 <= xb + 1e-9) { balls.push(c); } }
        balls.forEach(function (c) { P.circle(X(c), Y(Rb), Dw / 2 * s, 'cd-roll2'); });
        /* the load line through the middle ball, and its angle */
        var c0 = balls.length ? balls[0] : 0, L = Dw * 0.95;
        P.line(X(c0 - L * Math.sin(a)), Y(Rb - L * Math.cos(a)), X(c0 + L * Math.sin(a)), Y(Rb + L * Math.cos(a)), 'bs-contact');
        P.line(X(c0), Y(Rb - L), X(c0), Y(Rb + L), 'wd-axis');
        var ra = Dw * 0.75 * s, ar0 = -Math.PI / 2, ar1 = -Math.PI / 2 + a;
        P.path('M' + f(X(c0) + ra * Math.cos(ar0)) + ' ' + f(Y(Rb) + ra * Math.sin(ar0)) + 'A' + f(ra) + ' ' + f(ra) + ' 0 0 1 ' + f(X(c0) + ra * Math.cos(ar1)) + ' ' + f(Y(Rb) + ra * Math.sin(ar1)), 'wd-dimarc');
        /* labels sit above the section, joined to what they name by a leader */
        var am = [X(c0) + ra * Math.cos((ar0 + ar1) / 2), Y(Rb) + ra * Math.sin((ar0 + ar1) / 2)], ty = mT - 16, aTx = am[0] + 6;
        P.line(am[0], am[1], aTx - 2, ty + 4, 'wd-ext'); P.text(aTx, ty, o.t.a, 'wd-dtxt cd-bg');
        var aEnd = aTx + String(o.t.a).length * 6.6;
        /* the lead between two ball centres, below */
        if (balls.length > 1) {
            var yy = H - 14, b1 = balls[0], b2 = balls[1];
            P.line(X(b1), Y(Rb) + Dw / 2 * s + 2, X(b1), yy + 4, 'wd-ext'); P.line(X(b2), Y(Rb) + Dw / 2 * s + 2, X(b2), yy + 4, 'wd-ext');
            P.hdim(X(b1), X(b2), yy, o.t.Ph);
        }
        /* the ball diameter across the last ball, its label above the section (on a second row if the angle is in the way) */
        if (balls.length) {
            var bl = balls[balls.length - 1], q = Dw / 2 * s * 0.71, dTx = X(bl) + q + 6, dTy = ty;
            P.line(X(bl) - q, Y(Rb) + q, X(bl) + q, Y(Rb) - q, 'wd-dim');
            P.arrowHead(X(bl) - q, Y(Rb) + q, Math.PI * 0.75, 'bs-dimhead', 5); P.arrowHead(X(bl) + q, Y(Rb) - q, -Math.PI * 0.25, 'bs-dimhead', 5);
            if (dTx < aEnd + 8) { if (aEnd + 8 + String(o.t.Dw).length * 6.6 < W - 2) { dTx = aEnd + 8; } else { dTy = ty + 14; } }
            dTx = Math.min(dTx, W - 2 - String(o.t.Dw).length * 6.6);
            P.line(X(bl) + q, Y(Rb) - q, dTx - 2, dTy + 4, 'wd-ext'); P.text(dTx, dTy, o.t.Dw, 'wd-dtxt cd-bg');
        }
        /* the diameters at the right */
        var xr = X(xb) + 6, labs = [[R3, o.t.D3], [Rb, o.t.Dpw], [R1, o.t.d1], [Rb - Dw / 2, o.t.d2]].map(function (r) { return { y: Y(r[0]), t: r[1] }; });
        labs.sort(function (p, q) { return p.y - q.y; });
        labs.forEach(function (l, i) { l.ly = i ? Math.max(l.y, labs[i - 1].ly + 13) : l.y; });
        var over = labs[labs.length - 1].ly - (H - 6);
        if (over > 0) { labs.forEach(function (l) { l.ly -= over; }); }
        labs.forEach(function (l) {
            P.line(xr - 4, l.y, xr + 4, l.y, 'wd-dim'); P.line(xr + 4, l.y, xr + 12, l.ly, 'wd-ext'); P.text(xr + 14, l.ly + 4, l.t, 'wd-small');
        });
        P.text(X(xa) - 6, (Y(yt) + Y(R3)) / 2 + 4, 'Nut', 'wd-small', 'end');
        P.text(X(xa) - 6, (Y(yb) + Y(R1)) / 2 + 4, 'Shaft', 'wd-small', 'end');
        return svg(W, H, P, 'The balls in the grooves of the shaft and the nut, in an axial section');
    }

    /* ── The nut end on. o: W, H, d1, d2, Dpw, Dw, D1, D3, db0, z1, t {D1, d1, Dpw, z} ── */
    function cross(o) {
        var W = Math.max(260, Math.round(o.W || 360)), H = o.H || 260, P = new Pen();
        /* the leader labels sit beside the nut at 45°: on a narrow figure the nut is drawn smaller so the longest still fits */
        var tw = 7 * [o.t.D1, o.t.Dpw, o.t.d1].reduce(function (m, t) { return Math.max(m, String(t).length); }, 0);
        var s = Math.min((H - 76) / o.D1, (W - 170) / o.D1, Math.max(60, 2 * ((W / 2 - 16 - tw) / Math.SQRT1_2 - 16)) / o.D1), cx = W / 2, cy = (H - 22) / 2 + 2;
        P.circle(cx, cy, o.D1 / 2 * s, 'wd-part2');
        P.circle(cx, cy, o.D3 / 2 * s, 'cd-bore');
        P.circle(cx, cy, o.d1 / 2 * s, 'wd-part');
        P.circle(cx, cy, o.d2 / 2 * s, 'cd-hidden');
        if (o.db0 > 0) { P.circle(cx, cy, o.db0 / 2 * s, 'cd-bore'); }
        P.circle(cx, cy, o.Dpw / 2 * s, 'cd-pitch');
        var z = Math.max(1, Math.min(200, o.z1 | 0));
        for (var i = 0; i < z; i++) {
            var t = -Math.PI / 2 + 2 * Math.PI * i / z;
            P.circle(cx + o.Dpw / 2 * s * Math.cos(t), cy + o.Dpw / 2 * s * Math.sin(t), Math.max(1, o.Dw / 2 * s * 0.96), 'cd-roll2');
        }
        var r1 = o.D1 / 2 * s + 10;
        P.line(cx - r1, cy, cx + r1, cy, 'wd-axis'); P.line(cx, cy - r1, cx, cy + r1, 'wd-axis');
        /* labels by leader */
        var Rout = o.D1 / 2 * s + 16;
        function lead(d, ang, t) {
            var c = Math.cos(ang), n = Math.sin(ang), x0 = cx + d / 2 * s * c, y0 = cy - d / 2 * s * n, x1 = cx + Rout * c, y1 = cy - Rout * n;
            P.line(x0, y0, x1, y1, 'wd-ext'); P.line(x1, y1, x1 + (c > 0 ? 10 : -10), y1, 'wd-ext');
            P.text(x1 + (c > 0 ? 12 : -12), y1 + 4, t, 'wd-dtxt cd-bg', c > 0 ? 'start' : 'end');
        }
        lead(o.D1, Math.PI * 0.25, o.t.D1); lead(o.Dpw, Math.PI * 0.75, o.t.Dpw); lead(o.d1, Math.PI * 1.25, o.t.d1);
        P.text(cx, H - 6, o.t.z, 'wd-small', 'middle');
        return svg(W, H, P, 'End view of the nut, with the balls of one turn');
    }

    window.BSDRAW = { arrange: arrange, groove: groove, cross: cross };
})();
