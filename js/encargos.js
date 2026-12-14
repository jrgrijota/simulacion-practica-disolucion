// Encargos de la práctica «Preparar una disolución».
// Guiada: encargos de práctica con letra (A, B, C). Libre: los 30 numerados, uno por alumno.
// Los dos juegos no coinciden, para que la Guiada no revele la clave de la Libre.
// Campos: V (mL del matraz aforado), gL (g de cristales por litro, ESO), M (mol/L, Bachillerato),
// vid (masa del vidrio de reloj en g). Reactivo: CuSO4·5H2O, 249,69 g/mol.
// La clave de los numerados (masa que hay que pesar) va en la guía docente: m = gL · V / 1000 (ESO)
// y m = M · V / 1000 · 249,69 (Bachillerato).
window.REACTIVO = { formula: 'CuSO₄·5H₂O', nombre: 'sulfato de cobre(II)', M: 249.69, solub: 0.32 };
window.ENCARGOS = {
  guiada: {
    A: { V: 100, gL: 25.0, M: 0.100, vid: 28.36 },
    B: { V: 250, gL: 20.0, M: 0.0500, vid: 27.91 },
    C: { V: 50, gL: 40.0, M: 0.200, vid: 28.74 }
  },
  libre: [
    [100,30,0.120],[250,16,0.0600],[50,36,0.160],[100,22,0.0800],[250,24,0.0800],
    [100,35,0.150],[50,44,0.180],[250,12,0.0400],[100,18,0.0900],[100,28,0.110],
    [250,18,0.0700],[50,32,0.140],[100,32,0.130],[250,14,0.0900],[100,26,0.140],
    [50,48,0.220],[100,38,0.0700],[250,22,0.110],[100,24,0.160],[50,52,0.240],
    [250,26,0.100],[100,34,0.170],[100,16,0.0600],[250,28,0.120],[50,56,0.260],
    [100,42,0.180],[250,32,0.130],[100,36,0.190],[50,60,0.280],[100,44,0.210]
  ].reduce(function (o, e, i) { o[i + 1] = { V: e[0], gL: e[1], M: e[2], vid: 27.6 + ((i * 37) % 23) / 20 }; return o; }, {})
};
