// Encargos de la práctica «Diluir una disolución».
// Guiada: encargos de práctica con letra (A, B, C). Libre: los 30 numerados, uno por alumno.
// Los dos juegos no coinciden, para que la Guiada no revele la clave de la Libre.
// Campos: m (índice de la disolución madre), V (mL del matraz aforado) y pip (mL de la pipeta aforada
// que hace falta; es la clave de los numerados y va en la guía docente).
// La concentración que pide el encargo se calcula: c2 = c1 · pip / V.
// Madres: g (g de cristales por litro, ESO), M (mol/L, Bachillerato) y u (incertidumbre de M en mol/L).
// Reactivo: CuSO4·5H2O, 249,69 g/mol.
window.REACTIVO = { formula: 'CuSO₄·5H₂O', nombre: 'sulfato de cobre(II)', M: 249.69 };
window.MADRES = [
  { g: 125, M: 0.500, u: 0.002 },
  { g: 100, M: 0.400, u: 0.002 },
  { g: 75.0, M: 0.250, u: 0.001 },
  { g: 50.0, M: 0.200, u: 0.001 }
];
window.ENCARGOS = {
  guiada: {
    A: { m: 0, V: 100, pip: 10 },
    B: { m: 1, V: 250, pip: 25 },
    C: { m: 0, V: 50, pip: 25 }
  },
  libre: [
    [2,50,10],[1,250,10],[1,50,5],[1,50,25],[3,100,10],[1,50,10],[3,50,10],[1,100,25],[2,50,5],[0,100,5],
    [1,250,5],[1,100,5],[0,250,10],[0,250,25],[0,50,10],[3,250,25],[0,250,5],[2,50,25],[2,100,5],[3,100,25],
    [0,50,5],[1,100,10],[2,250,5],[2,250,10],[3,250,10],[3,50,5],[3,100,5],[3,50,25],[2,250,25],[3,250,5]
  ].reduce(function (o, e, i) { o[i + 1] = { m: e[0], V: e[1], pip: e[2] }; return o; }, {})
};
