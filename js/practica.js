// Práctica «Preparar una disolución» · simulaciencia.es
// Banco de laboratorio en SVG a una sola escala (2 px/mm), vista frontal ortográfica.
// Sin ruido oculto: la concentración final sale de lo que de verdad pasa en el banco
// (soluto que se queda en el vidrio o en el vaso, agua de más o de menos, falta de mezcla).
(function () {
  'use strict';

  // ===== Constantes de dibujo (las del boceto aprobado) =====
  var NS = 'http://www.w3.org/2000/svg', FAM = 'system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif';
  var W = 946, H = 692, APOYO = 552, CANTO = APOYO + 12, K = 2;
  var FR = 98, BX0 = 196, BW = 340, BCX = BX0 + BW / 2, BTOP = APOYO - 112, PX = 612, VX = 752, LX = 878;
  var VR = 50, VH = 140, VTOP = APOYO - VH;
  var ZOOM = 5, DIST_OJO = 500;            // el ojo está a 25 cm del matraz
  var RISE = 3, LAM = 6;                   // menisco: subida de 1,5 mm en la pared
  var ESC = { x: 741, y: 84, w: 164, h: 12 }, EMBX = 823, EMBY = 152, TAPX = 808, PIPX = 690;   // repisa de embudos y sitios de reposo
  var JM = APOYO - 176, YSOL = APOYO - 82;  // boca del frasco y nivel de los cristales dentro
  var GOTA = 0.05, PELICULA = 1.2;         // mL por gota; mL que quedan mojando el vaso al verter
  var MATRACES = {                         // medidas reales en px (2 px/mm)
    50: { h: 280, rb: 50, hb: 134, rin: 11, rout: 14, tol: 0.06 },
    100: { h: 340, rb: 62, hb: 166, rin: 13, rout: 16, tol: 0.10 },
    250: { h: 440, rb: 80, hb: 214, rin: 15, rout: 18, tol: 0.15 }
  };

  // ===== Utilidades =====
  function el(t, a, p) { var e = document.createElementNS(NS, t); for (var k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; }
  // Idiomas: T('texto en español', { var }) devuelve el texto en el idioma de la página (js/i18n.js).
  function T(s, v) { return window.i18n ? i18n.t(s, v) : (v ? s.replace(/\{(\w+)\}/g, function (m, k) { return k in v ? v[k] : m; }) : s); }
  var EN = !!(window.i18n && i18n.lang === 'en');   // en inglés, punto decimal
  function txt(p, x, y, s, a) { var t = el('text', Object.assign({ x: x, y: y, 'font-family': FAM }, a || {}), p); s = String(s); if (/[A-Za-zÁÉÍÓÚáéíóúñ]{2}/.test(s)) s = T(s); if (EN) s = s.replace(/(\d),(\d)/g, '$1.$2'); t.textContent = s; return t; }
  // Si un texto traducido no cabe en su sitio, se estrecha hasta el ancho que tiene
  function encaja(t, max) { try { if (t.getComputedTextLength() > max) { t.setAttribute('textLength', max); t.setAttribute('lengthAdjust', 'spacingAndGlyphs'); } } catch (e) { } return t; }
  function vaciar(g) { while (g.firstChild) g.removeChild(g.firstChild); }
  function coma(v, d) { var x = v.toFixed(d); return (EN ? x : x.replace('.', ',')).replace('-', '−'); }
  function num(s) {
    if (s == null) return NaN;
    s = String(s).trim().replace(/\s/g, '').replace('−', '-').replace(',', '.');
    if (!/^-?\d*\.?\d+$/.test(s) && !/^-?\d+\.?$/.test(s)) return NaN;
    return parseFloat(s);
  }
  function decimales(s) { s = String(s).trim().replace('.', ','); var i = s.indexOf(','); return i < 0 ? 0 : s.length - i - 1; }
  function cifras(s) { s = String(s).trim().replace(/[−-]/, '').replace(/[.,]/, '').replace(/^0+/, ''); return s.length; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function sig(v, n) { if (!v) return '0'; var d = Math.max(0, n - 1 - Math.floor(Math.log10(Math.abs(v)))); return coma(v, d); }
  var $ = function (s) { return document.querySelector(s); };
  var semilla = 7; function azar() { semilla = (semilla * 16807) % 2147483647; return semilla / 2147483647; }

  // ===== Estado =====
  var P = new URLSearchParams(location.search);
  var st = {
    nivel: P.get('nivel') === 'libre' ? 'libre' : 'guiada',
    curso: P.get('curso') === 'bach' ? 'bach' : 'eso',
    enc: null, zona: 'pesar'
  };
  (function () {
    var e = (P.get('encargo') || '').toUpperCase();
    if (st.nivel === 'guiada') st.enc = ENCARGOS.guiada[e] ? e : 'A';
    else st.enc = ENCARGOS.libre[+e] ? String(+e) : '1';
    semilla = 7 + (Date.now() % 100000);
  })();
  function datos() { return st.nivel === 'guiada' ? ENCARGOS.guiada[st.enc] : ENCARGOS.libre[st.enc]; }
  function nombreEnc(id, nivel) { return (nivel || st.nivel) === 'guiada' ? T('Encargo {id}', { id: id }) : T('Encargo n.º {id}', { id: id }); }
  function bach() { return st.curso === 'bach'; }
  function masaObjetivo() { var d = datos(); return bach() ? d.M * d.V / 1000 * REACTIVO.M : d.gL * d.V / 1000; }
  function concTexto() { var d = datos(); return bach() ? sig(d.M, 3) + ' mol/L' : coma(d.gL, 1) + ' g/L'; }
  var movil = window.matchMedia('(max-width:900px)');

  var lab, MZ;                             // estado del banco y geometría del matraz
  var drag = null;                         // lo que se lleva en la mano
  function reiniciarLab() {
    var d = datos(); drag = null;
    MZ = geometria(d.V);
    lab = {
      epi: false, abierto: false, sinEpi: false, devuelto: false,
      bal: { on: false, tara: 0 },
      vid: { en: 'mesa', ms: 0, mojado: false },
      pesada: null, residuo: 0,
      vaso: { ms: 0, dis: 0, vw: 0 },
      mat: { ms: 0, vol: 0, mix: 1, embudo: false, tapon: true, inv: 0, pasado: false, enrasado: false },
      vertidos: 0, enjuagues: 0, derrame: 0, vasoLleno: false, lav: 310,
      ojo: MZ.yAforo - 56,
      hold: null, anim: null, gotas: [], gotero: 0, tAgua: 0, entregado: false,
      esp: { carga: 0, origen: null, dentro: false, prof: 0, enMonton: false, acc: 0, dir: 0 },
      pip: false, giro: 0, agita: 0, tArr: 0, ultLect: null
    };
  }

  // Geometría del matraz: forma del boceto y tabla volumen → altura (integrando r² del bulbo)
  function geometria(V) {
    var m = MATRACES[V], g = { V: V, rin: m.rin, rout: m.rout, rb: m.rb, hb: m.hb, tol: m.tol };
    g.yTop = APOYO - m.h; g.yc = APOYO - m.hb; g.yAforo = Math.round(g.yc - 0.46 * (g.yc - g.yTop));
    var rmm = m.rin / K; g.ppm = K * 1000 / (Math.PI * rmm * rmm);      // px de cuello por mL
    g.cuello = (g.yc - g.yAforo) / g.ppm;                                  // mL de cuello bajo el aforo
    // lado izquierdo del bulbo: dos cúbicas (de arriba abajo), en coordenadas relativas a PX
    var c1 = [[-m.rout, g.yc], [-m.rout, g.yc + .205 * m.hb], [-m.rb, g.yc + .30 * m.hb], [-m.rb, g.yc + .60 * m.hb]];
    var c2 = [[-m.rb, g.yc + .60 * m.hb], [-m.rb, APOYO - .13 * m.hb], [-.71 * m.rb, APOYO], [-.48 * m.rb, APOYO]];
    function bez(c, t) { var u = 1 - t; return [u * u * u * c[0][0] + 3 * u * u * t * c[1][0] + 3 * u * t * t * c[2][0] + t * t * t * c[3][0], u * u * u * c[0][1] + 3 * u * u * t * c[1][1] + 3 * u * t * t * c[2][1] + t * t * t * c[3][1]]; }
    var pts = [], i;
    for (i = 0; i <= 40; i++) pts.push(bez(c1, i / 40));
    for (i = 1; i <= 40; i++) pts.push(bez(c2, i / 40));
    function radio(y) { for (var j = 1; j < pts.length; j++) if (pts[j][1] >= y) { var a = pts[j - 1], b = pts[j], f = (y - a[1]) / ((b[1] - a[1]) || 1); return Math.max(2, -(a[0] + (b[0] - a[0]) * f) - 3); } return 2; }
    var fondo = APOYO - 5, tabla = [[fondo, 0]], acc = 0;
    for (var y = fondo - 1; y >= g.yc; y--) { var r = radio(y + .5); acc += r * r; tabla.push([y, acc]); }
    var Vb = V - g.cuello; tabla.forEach(function (q) { q[1] = q[1] / acc * Vb; });
    g.tabla = tabla; g.Vmax = V + (g.yAforo - (g.yTop + 8)) / g.ppm;
    g.nivel = function (vol) {
      if (vol >= Vb) return g.yAforo - (vol - V) * g.ppm;
      for (var j = 1; j < tabla.length; j++) if (tabla[j][1] >= vol) { var a = tabla[j - 1], b = tabla[j]; return a[0] + (b[0] - a[0]) * (vol - a[1]) / ((b[1] - a[1]) || 1); }
      return g.yc;
    };
    g.forma = function (o) {
      var rc = m.rout - o, rb = m.rb - o, yb = APOYO - o * 1.6, L = PX, yc = g.yc, hb = m.hb;
      return 'M' + (L - rc) + ' ' + g.yTop + ' L' + (L - rc) + ' ' + yc + ' C' + (L - rc) + ' ' + (yc + .205 * hb) + ' ' + (L - rb) + ' ' + (yc + .30 * hb) + ' ' + (L - rb) + ' ' + (yc + .60 * hb) +
        ' C' + (L - rb) + ' ' + (APOYO - .13 * hb) + ' ' + (L - .71 * rb) + ' ' + yb + ' ' + (L - .48 * rb) + ' ' + yb + ' L' + (L + .48 * rb) + ' ' + yb +
        ' C' + (L + .71 * rb) + ' ' + yb + ' ' + (L + rb) + ' ' + (APOYO - .13 * hb) + ' ' + (L + rb) + ' ' + (yc + .60 * hb) +
        ' C' + (L + rb) + ' ' + (yc + .30 * hb) + ' ' + (L + rc) + ' ' + (yc + .205 * hb) + ' ' + (L + rc) + ' ' + yc + ' L' + (L + rc) + ' ' + g.yTop + ' Z';
    };
    return g;
  }

  // ===== Magnitudes del banco =====
  function masaPlato() { return lab.vid.en === 'plato' ? datos().vid + lab.vid.ms + (lab.vid.mojado ? 0.31 : 0) : 0; }
  function lectura() { return Math.round((masaPlato() - lab.bal.tara) * 100) / 100; }
  function nivelMat() { return MZ.nivel(lab.mat.vol); }
  function exceso() { return lab.mat.vol - MZ.V; }                           // mL respecto al aforo
  function gotasExceso() { return Math.round(exceso() / GOTA); }
  function enCuello() { return lab.mat.vol >= MZ.V - MZ.cuello; }
  function alfa(c) { return clamp(.08 + c * 15, 0, .86); }                  // c en g/mL
  function ojoOk() { return Math.abs(lab.ojo - MZ.yAforo) <= 2; }

  // ===== Cuaderno =====
  var cu;
  function campo() { return { v: '', ok: false, rara: false }; }
  function reiniciarCuaderno() {
    cu = { mcalc: campo(), mpes: campo(), V: campo(), n: campo(), c: campo(), uc: campo(), tecnico: null, guionAbierto: true, guionTocado: false, mitad: null, residuo: null };
    if (st.nivel === 'guiada') tecnico('info', 'Lee el encargo del cartel y calcula cuánto soluto necesitas. Escribe y pulsa Intro.');
  }

  // ===== SVG: capas y degradados =====
  var svg = $('#svg'), defs = el('defs', {}, svg), dyn = el('defs', {}, svg);
  var capaFondo = el('g', {}, svg), capaCartel = el('g', {}, svg), capa = el('g', {}, svg), capaLupa = el('g', {}, svg), capaMano = el('g', { 'pointer-events': 'none' }, svg);
  function grad(id, horizontal, stops, donde) {
    var g = el('linearGradient', horizontal ? { id: id, x1: 0, y1: 0, x2: 1, y2: 0 } : { id: id, x1: 0, y1: 0, x2: 0, y2: 1 }, donde || defs);
    stops.forEach(function (s) { el('stop', { offset: s[0], 'stop-color': s[1], 'stop-opacity': s[2] == null ? 1 : s[2] }, g); });
    return g;
  }
  grad('gPared', false, [[0, '#f2f5f7'], [.7, '#e5ebef'], [1, '#d7dfe5']]);
  var gl = el('radialGradient', { id: 'gLuz', cx: .55, cy: -.2, r: .9 }, defs); el('stop', { offset: 0, 'stop-color': '#fff', 'stop-opacity': .95 }, gl); el('stop', { offset: 1, 'stop-color': '#fff', 'stop-opacity': 0 }, gl);
  grad('gEnc', false, [[0, '#eef1f3'], [1, '#cdd5db']]);
  grad('gCanto', false, [[0, '#6a7783'], [.2, '#56636e'], [1, '#434f59']]);
  grad('gMueble', false, [[0, '#d6dde2'], [1, '#c6ced5']]);
  grad('gCarc', false, [[0, '#ffffff'], [.1, '#f3f6f8'], [.2, '#e6ebef'], [.24, '#f4f6f8'], [.7, '#e0e6ea'], [1, '#b4bec7']]);
  grad('gCarcLat', true, [[0, '#8e9aa4', .35], [.06, '#8e9aa4', 0], [.94, '#6f7c87', 0], [1, '#6f7c87', .4]]);
  grad('gPanel', false, [[0, '#3b4651'], [1, '#252d35']]);
  grad('gLCD', false, [[0, '#d6dfd1'], [1, '#bcc8b7']]);
  grad('gAcero', true, [[0, '#9eaab4'], [.18, '#e9eef1'], [.34, '#fbfcfd'], [.6, '#cfd7dd'], [.85, '#e3e8ec'], [1, '#96a2ad']]);
  grad('gAceroV', false, [[0, '#fff', .7], [.4, '#fff', 0], [1, '#4b5964', .35]]);
  grad('gTecla', false, [[0, '#fbfcfd'], [1, '#d5dce2']]);
  grad('gVidrio', true, [[0, '#48657a', .7], [.05, '#8fa9ba', .4], [.11, '#fff', .1], [.17, '#fff', .7], [.23, '#fff', .08], [.78, '#eaf2f7', .05], [.88, '#fff', .3], [.93, '#93abbb', .35], [1, '#405d72', .75]]);
  grad('gPE', true, [[0, '#b9c5ce'], [.12, '#eef2f5'], [.26, '#ffffff'], [.62, '#eaeff3'], [.88, '#d3dbe2'], [1, '#a9b6c0']]);
  grad('gTapon', true, [[0, '#1c5a94'], [.3, '#3f8fd0'], [.6, '#2a74b5'], [1, '#174d80']]);
  grad('gTopacio', true, [[0, '#2a1203'], [.06, '#5f2f0c'], [.2, '#a25a1e'], [.33, '#c47c32'], [.5, '#a05819'], [.82, '#6f3810'], [.95, '#4a2408'], [1, '#241003']]);
  grad('gTapaN', true, [[0, '#07090b'], [.16, '#2c353c'], [.3, '#56626b'], [.44, '#262e34'], [.85, '#10151a'], [1, '#050607']]);
  grad('gSomV', false, [[0, '#000', .34], [.14, '#000', 0], [.82, '#000', 0], [1, '#000', .34]]);
  grad('gCurva', true, [[0, '#1d2a35', .2], [.14, '#1d2a35', 0], [.24, '#fff', .35], [.36, '#fff', 0], [.8, '#1d2a35', 0], [1, '#1d2a35', .22]]);
  grad('gBulbo', true, [[0, '#2f4f65', .5], [.06, '#6a8ba0', .24], [.2, '#fff', 0], [.8, '#fff', 0], [.93, '#6a8ba0', .22], [1, '#2f4f65', .52]]);
  grad('gLiqH', true, [[0, '#0d3f73', .34], [.14, '#0d3f73', .05], [.5, '#fff', .07], [.86, '#0d3f73', .05], [1, '#0d3f73', .36]]);
  grad('gAgua', true, [[0, '#2f76b4', .46], [.16, '#5fa6de', .22], [.5, '#8cc4ee', .16], [.86, '#4f96d2', .24], [1, '#2a6aa5', .5]]);
  grad('gHaya', false, [[0, '#e9cfa3'], [.5, '#d9b481'], [1, '#bf9560']]);
  grad('gEsp', false, [[0, '#f7fafb'], [.45, '#c3ccd3'], [1, '#7d8a95']]);
  grad('gGoma', true, [[0, '#8f2a2a'], [.35, '#d05a50'], [1, '#7c2323']]);
  function filtro(id, attrs, hijos) { var f = el('filter', Object.assign({ id: id }, attrs), defs); hijos.forEach(function (h) { el(h[0], h[1], f); }); }
  filtro('fS', { x: '-50%', y: '-400%', width: '200%', height: '900%' }, [['feGaussianBlur', { stdDeviation: 6 }]]);
  filtro('fMuro', { x: '-30%', y: '-30%', width: '170%', height: '170%' }, [['feGaussianBlur', { stdDeviation: 11 }]]);
  filtro('fS2', { x: '-50%', y: '-400%', width: '200%', height: '900%' }, [['feGaussianBlur', { stdDeviation: 1.6 }]]);
  filtro('fHoja', { x: '-10%', y: '-10%', width: '125%', height: '125%' }, [['feDropShadow', { dx: 1, dy: 3, stdDeviation: 3, 'flood-color': '#1b2f40', 'flood-opacity': .18 }]]);
  filtro('fLupa', { x: '-20%', y: '-20%', width: '140%', height: '145%' }, [['feDropShadow', { dx: 0, dy: 4, stdDeviation: 7, 'flood-color': '#1b2f40', 'flood-opacity': .25 }]]);

  function sombra(p, cx, w, op) {
    el('ellipse', { cx: cx, cy: APOYO + 6, rx: w / 2, ry: 5, fill: '#1f2e3a', opacity: op, filter: 'url(#fS)' }, p);
    el('ellipse', { cx: cx, cy: APOYO + 1.5, rx: w / 2 * .9, ry: 1.6, fill: '#18232c', opacity: op * 1.1, filter: 'url(#fS2)' }, p);
  }
  function placa(p, cx, s) {
    s = T(s); if (EN) s = s.replace(/(\d),(\d)/g, '$1.$2');
    var w = s.length * 8.6 + 28, y = CANTO + 26;
    el('rect', { x: cx - w / 2, y: y, width: w, height: 28, rx: 3, fill: '#f7f9fa', stroke: '#9ba8b3' }, p);
    el('rect', { x: cx - w / 2 + 1, y: y + 1, width: w - 2, height: 5, rx: 2, fill: '#fff' }, p);
    [cx - w / 2 + 7, cx + w / 2 - 7].forEach(function (x) { el('circle', { cx: x, cy: y + 14, r: 1.8, fill: '#8e9ba6' }, p); });
    txt(p, cx, y + 19.5, s, { 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 600, fill: '#1e2b36' });
  }

  // ===== Dibujo estático: pared, encimera, mueble, placas =====
  function dibujarFondo() {
    vaciar(capaFondo); var g = capaFondo;
    el('rect', { x: 0, y: 0, width: W, height: APOYO, fill: 'url(#gPared)' }, g);
    el('rect', { x: 0, y: 0, width: W, height: APOYO, fill: 'url(#gLuz)' }, g);
    // alicatado blanco de 15 cm: juntas apenas marcadas, con su filo de luz
    for (var jx = 143; jx < W; jx += 300) { el('line', { x1: jx, y1: 0, x2: jx, y2: APOYO - 34, stroke: '#b9c4cc', 'stroke-width': 1.6, opacity: .55 }, g); el('line', { x1: jx + 1.4, y1: 0, x2: jx + 1.4, y2: APOYO - 34, stroke: '#fff', 'stroke-width': 1, opacity: .8 }, g); }
    [APOYO - 34 - 300, APOYO - 34 - 600].forEach(function (jy) { if (jy < 0) return; el('line', { x1: 0, y1: jy, x2: W, y2: jy, stroke: '#b9c4cc', 'stroke-width': 1.6, opacity: .55 }, g); el('line', { x1: 0, y1: jy + 1.4, x2: W, y2: jy + 1.4, stroke: '#fff', 'stroke-width': 1, opacity: .8 }, g); });
    // copete de la encimera contra la pared
    el('rect', { x: 0, y: APOYO - 34, width: W, height: 34, fill: 'url(#gEnc)' }, g);
    el('rect', { x: 0, y: APOYO - 34, width: W, height: 34, fill: '#aeb9c2', opacity: .22 }, g);
    el('line', { x1: 0, y1: APOYO - 33.2, x2: W, y2: APOYO - 33.2, stroke: '#fff', 'stroke-width': 1.6, opacity: .9 }, g);
    el('rect', { x: 0, y: APOYO - 40, width: W, height: 6, fill: '#1d2a35', opacity: .05 }, g);
    el('rect', { x: 0, y: APOYO - 5, width: W, height: 5, fill: '#1d2a35', opacity: .08 }, g);
    el('rect', { x: 0, y: APOYO, width: W, height: 12, fill: 'url(#gEnc)' }, g);
    el('rect', { x: 0, y: CANTO, width: W, height: 18, fill: 'url(#gCanto)' }, g);
    el('line', { x1: 0, y1: CANTO + .5, x2: W, y2: CANTO + .5, stroke: '#9aa6b0' }, g);
    el('rect', { x: 0, y: CANTO + 18, width: W, height: H - CANTO - 18, fill: 'url(#gMueble)' }, g);
    el('rect', { x: 0, y: CANTO + 18, width: W, height: 6, fill: '#1d2a35', opacity: .10 }, g);
    [184, 548, 684].forEach(function (x) { el('line', { x1: x, y1: CANTO + 24, x2: x, y2: H, stroke: '#aab4bd' }, g); el('line', { x1: x + 1, y1: CANTO + 24, x2: x + 1, y2: H, stroke: '#e6ebee' }, g); });
    escurridor(g);
    var ex = 34, ey = H - 34; el('path', { d: 'M' + ex + ' ' + (ey - 6) + ' L' + ex + ' ' + ey + ' L' + (ex + 80) + ' ' + ey + ' L' + (ex + 80) + ' ' + (ey - 6), fill: 'none', stroke: '#5b6873', 'stroke-width': 1.5 }, g);
    txt(g, ex + 40, ey + 20, '4 cm', { 'text-anchor': 'middle', 'font-size': 15, fill: '#4a5863' });
    placa(g, FR, 'Reactivo'); placa(g, BCX, 'Balanza · división 0,01 g'); placa(g, PX, T('Matraz {V} mL', { V: MZ.V })); placa(g, VX, 'Vaso'); placa(g, LX - 8, 'Agua');
  }

  // Repisa de embudos de pared: una tabla de haya con taladros; el embudo descansa de pie en uno, con el vástago colgando
  function tablaRepisa(g) {
    var x = ESC.x, w = ESC.w, y = EMBY - 16, h = ESC.h;
    el('rect', { x: x, y: y, width: w, height: h, rx: 2, fill: 'url(#gHaya)', stroke: '#8d6a40', 'stroke-width': .9 }, g);
    el('line', { x1: x + 2, y1: y + 1.4, x2: x + w - 2, y2: y + 1.4, stroke: '#f6e3c2', 'stroke-width': 1.2, opacity: .9 }, g);
    [[10, 3.6, 70], [52, 6.4, 58], [96, 4.6, 54], [30, 9, 86], [124, 8.4, 30]].forEach(function (q) { el('line', { x1: x + q[0], y1: y + q[1], x2: x + q[0] + q[2], y2: y + q[1] + .5, stroke: '#a67c4c', 'stroke-width': .6, opacity: .55 }, g); });
  }
  function escurridor(g) {
    var x = ESC.x, w = ESC.w, y = EMBY - 16, h = ESC.h;
    el('rect', { x: x + 4, y: y + 7, width: w, height: h + 2, rx: 3, fill: '#1d2a35', opacity: .2, filter: 'url(#fS2)' }, g);
    [x + 22, x + w - 22].forEach(function (bx) {   // escuadras de acero atornilladas a la pared
      el('rect', { x: bx - 3, y: y + h + 3, width: 9, height: 40, rx: 1.5, fill: '#1d2a35', opacity: .14, filter: 'url(#fS2)' }, g);
      el('rect', { x: bx - 5, y: y + h, width: 10, height: 40, rx: 1.5, fill: 'url(#gAcero)', stroke: '#7d8a95', 'stroke-width': .8 }, g);
      [12, 30].forEach(function (dy) { el('circle', { cx: bx, cy: y + h + dy, r: 2.3, fill: '#c9d1d7', stroke: '#6f7c86', 'stroke-width': .6 }, g); el('line', { x1: bx - 1.5, y1: y + h + dy + .9, x2: bx + 1.5, y2: y + h + dy - .9, stroke: '#5f6c76', 'stroke-width': .7 }, g); });
    });
    tablaRepisa(g);
  }

  // ===== Cartel del encargo =====
  function dibujarCartel() {
    vaciar(capaCartel);
    var em = $('#enc-movil'), dd = datos(); em.innerHTML = T('<b>{enc}</b> · {V} mL de <b>{c}</b>', { enc: nombreEnc(st.enc), V: dd.V, c: concTexto() });
    if (movil.matches) return;   // en el móvil el encargo va en una franja encima del banco
    var x = 30, y = 58, w = 200, h = 268, d = datos();
    var g = el('g', { filter: 'url(#fHoja)', transform: 'rotate(-.6 ' + (x + w / 2) + ' ' + (y + h / 2) + ')' }, capaCartel);
    el('rect', { x: x, y: y, width: w, height: h, rx: 2, fill: '#fdfdfb' }, g);
    el('rect', { x: x + .5, y: y + .5, width: w - 1, height: h - 1, rx: 2, fill: 'none', stroke: '#dfe3de' }, g);
    [[x + 26, -7], [x + w - 26, 6]].forEach(function (q) { el('rect', { x: q[0] - 19, y: y - 7, width: 38, height: 15, fill: '#efe9cf', opacity: .8, stroke: '#ddd5b4', 'stroke-width': .6, transform: 'rotate(' + q[1] + ' ' + q[0] + ' ' + y + ')' }, g); });
    txt(g, x + 16, y + 34, 'ENCARGO', { 'font-size': 15, 'font-weight': 700, 'letter-spacing': 1.6, fill: '#14202b' });
    txt(g, x + w - 16, y + 34, st.nivel === 'guiada' ? st.enc : T('n.º {n}', { n: st.enc }), { 'font-size': 15, 'text-anchor': 'end', 'font-weight': 600, fill: '#3a4855' });
    el('line', { x1: x + 16, y1: y + 44, x2: x + w - 16, y2: y + 44, stroke: '#14202b', 'stroke-width': 1.6 }, g);
    encaja(txt(g, x + 16, y + 66, 'Disolución de', { 'font-size': 15, fill: '#3a4855' }), w - 32);
    encaja(txt(g, x + 16, y + 86, 'sulfato de cobre(II)', { 'font-size': 16, 'font-weight': 700, fill: '#14202b' }), w - 32);
    [['Volumen', d.V + ' mL'], ['Conc.', concTexto()]].forEach(function (f, i) {
      var yy = y + 116 + i * 25; el('rect', { x: x + 10, y: yy - 17, width: w - 20, height: 24, fill: i % 2 ? '#fff' : '#f1f4f5' }, g);
      txt(g, x + 16, yy, f[0], { 'font-size': 15, fill: '#1e2b36' }); txt(g, x + w - 16, yy, f[1], { 'font-size': 15, 'text-anchor': 'end', 'font-weight': 700, fill: '#1e2b36' });
    });
    el('line', { x1: x + 16, y1: y + 158, x2: x + w - 16, y2: y + 158, stroke: '#14202b', 'stroke-width': .8 }, g);
    encaja(txt(g, x + 16, y + 180, 'Reactivo del frasco', { 'font-size': 15, fill: '#3a4855' }), w - 32);
    txt(g, x + 16, y + 201, REACTIVO.formula, { 'font-size': 15, 'font-weight': 700, fill: '#14202b' });
    encaja(txt(g, x + 16, y + 221, bach() ? 'M = ' + coma(249.69, 2) + ' g/mol' : 'g/L de cristales azules', { 'font-size': 15, fill: '#1e2b36' }), w - 32);
    el('rect', { x: x + 10, y: y + 232, width: w - 20, height: 27, rx: 3, fill: '#fff6dc', stroke: '#e3c873' }, g);
    encaja(txt(g, x + w / 2, y + 251, 'Gafas y guantes', { 'font-size': 15, 'font-weight': 650, 'text-anchor': 'middle', fill: '#4a3a05' }), w - 32);
  }

  // ===== Piezas =====
  function cristales(g, cx, cy, n, ancho, alto, sem) {
    var s = sem; function r() { s = (s * 16807) % 2147483647; return s / 2147483647; }
    for (var i = 0; i < n; i++) {
      var u = r() * 2 - 1, x = cx + u * ancho, top = alto * (1 - u * u), y = cy - r() * top, k = 2.2 + r() * 2.6, a = r() * 90, sk = (r() - .5) * k * .9;
      var c = ['#1259ad', '#1b74cf', '#2a8fe6', '#0d4690'][i % 4], tr = 'translate(' + x.toFixed(1) + ' ' + (y - k * .5).toFixed(1) + ') rotate(' + a.toFixed(0) + ')';
      el('path', { d: 'M' + (-k * .6) + ' ' + (k * .35) + ' L' + (-k * .35 + sk) + ' ' + (-k * .45) + ' L' + (k * .55 + sk) + ' ' + (-k * .4) + ' L' + (k * .6) + ' ' + (k * .3) + ' Z', fill: c, transform: tr }, g);
      if (i % 3 === 0) el('path', { d: 'M' + (-k * .3 + sk) + ' ' + (-k * .4) + ' L' + (k * .5 + sk) + ' ' + (-k * .36) + ' L' + (k * .3) + ' ' + (-k * .05) + ' Z', fill: '#8fd0ff', opacity: .75, transform: tr }, g);
    }
  }
  function ghs(g, cx, cy, r, tipo) {
    el('path', { d: 'M' + cx + ' ' + (cy - r) + ' L' + (cx + r) + ' ' + cy + ' L' + cx + ' ' + (cy + r) + ' L' + (cx - r) + ' ' + cy + ' Z', fill: '#fff', stroke: '#d0202a', 'stroke-width': 2.4 }, g);
    if (tipo === '!') { el('rect', { x: cx - 1.8, y: cy - r * .52, width: 3.6, height: r * .62, rx: 1.2, fill: '#111' }, g); el('circle', { cx: cx, cy: cy + r * .38, r: 2.1, fill: '#111' }, g); }
    else {
      el('path', { d: 'M' + (cx - r * .42) + ' ' + (cy + r * .3) + ' L' + (cx + r * .45) + ' ' + (cy + r * .3), stroke: '#111', 'stroke-width': 1.6 }, g);
      el('path', { d: 'M' + (cx - r * .2) + ' ' + (cy + r * .28) + ' L' + (cx - r * .2) + ' ' + (cy - r * .42) + ' M' + (cx - r * .2) + ' ' + (cy - r * .1) + ' l' + (-r * .22) + ' ' + (-r * .2) + ' M' + (cx - r * .2) + ' ' + (cy - r * .22) + ' l' + (r * .22) + ' ' + (-r * .2), stroke: '#111', 'stroke-width': 1.5, fill: 'none', 'stroke-linecap': 'round' }, g);
      el('path', { d: 'M' + (cx + r * .02) + ' ' + (cy + r * .12) + ' q' + (r * .2) + ' ' + (-r * .2) + ' ' + (r * .4) + ' 0 q' + (-r * .2) + ' ' + (r * .2) + ' ' + (-r * .4) + ' 0 l' + (-r * .1) + ' ' + (-r * .1) + ' l0 ' + (r * .2) + ' z', fill: '#111' }, g);
    }
  }
  function frasco(g) {
    var cx = FR, bw = 132, base = APOYO, bh = 150, ty = base - bh, x0 = cx - bw / 2;
    sombra(g, cx, bw + 10, .34);
    function tapa(x, y, n) {   // tapa negra de rosca, estriada
      el('rect', { x: x, y: y, width: 96, height: 30, rx: 4, fill: 'url(#gTapaN)', stroke: '#06080a' }, g);
      for (var i = 0; i < n; i++) { el('line', { x1: x + 5 + i * 6.2, y1: y + 5, x2: x + 5 + i * 6.2, y2: y + 28, stroke: '#000', opacity: .5 }, g); el('line', { x1: x + 6.2 + i * 6.2, y1: y + 5, x2: x + 6.2 + i * 6.2, y2: y + 28, stroke: '#8b98a2', opacity: .22 }, g); }
      el('rect', { x: x + 1, y: y + 1, width: 94, height: 3.6, rx: 2, fill: '#7a8791', opacity: .8 }, g);
      el('rect', { x: x + 14, y: y + 6, width: 9, height: 21, rx: 3, fill: '#fff', opacity: .16 }, g);
    }
    if (lab.abierto) tapa(x0 - 26, base - 30, 5);   // la tapa espera detrás del frasco
    var cuerpo = 'M' + (x0 + 8) + ' ' + base + ' Q' + x0 + ' ' + base + ' ' + x0 + ' ' + (base - 8) + ' L' + x0 + ' ' + (ty + 26) + ' Q' + x0 + ' ' + (ty + 8) + ' ' + (cx - 44) + ' ' + (ty + 4) + ' L' + (cx - 44) + ' ' + (ty - 6) + ' L' + (cx + 44) + ' ' + (ty - 6) + ' L' + (cx + 44) + ' ' + (ty + 4) + ' Q' + (cx + bw / 2) + ' ' + (ty + 8) + ' ' + (cx + bw / 2) + ' ' + (ty + 26) + ' L' + (cx + bw / 2) + ' ' + (base - 8) + ' Q' + (cx + bw / 2) + ' ' + base + ' ' + (cx + bw / 2 - 8) + ' ' + base + ' Z';
    var cp = el('clipPath', { id: 'cFrasco' }, dyn); el('path', { d: cuerpo }, cp);
    el('path', { d: cuerpo, fill: 'url(#gTopacio)' }, g);
    var gi = el('g', { 'clip-path': 'url(#cFrasco)' }, g);
    // el reactivo se adivina a través del vidrio topacio
    el('path', { d: 'M' + x0 + ' ' + (YSOL + 4) + ' Q' + (cx - 30) + ' ' + (YSOL - 5) + ' ' + cx + ' ' + (YSOL + 1) + ' T' + (x0 + bw) + ' ' + (YSOL + 3) + ' L' + (x0 + bw) + ' ' + base + ' L' + x0 + ' ' + base + ' Z', fill: '#1a1206', opacity: .42 }, gi);
    el('rect', { x: x0, y: ty - 8, width: bw, height: bh + 8, fill: 'url(#gSomV)' }, gi);
    el('rect', { x: x0, y: base - 9, width: bw, height: 9, fill: '#e2a15a', opacity: .28 }, gi);   // fondo grueso
    el('line', { x1: x0 + 10, y1: base - 9, x2: x0 + bw - 10, y2: base - 9, stroke: '#3a1c06', opacity: .5 }, gi);
    el('rect', { x: x0 + 8, y: ty + 20, width: 7, height: bh - 32, rx: 3.5, fill: '#ffd9a6', opacity: .62 }, gi);
    el('rect', { x: x0 + 18, y: ty + 26, width: 2.4, height: bh - 46, rx: 1.2, fill: '#ffe9cc', opacity: .4 }, gi);
    el('rect', { x: x0 + bw - 9, y: ty + 30, width: 3, height: bh - 48, rx: 1.5, fill: '#e9a865', opacity: .4 }, gi);
    el('path', { d: 'M' + (cx - 40) + ' ' + (ty + 9) + ' Q' + (x0 + 6) + ' ' + (ty + 11) + ' ' + (x0 + 5) + ' ' + (ty + 30), fill: 'none', stroke: '#ffd9a6', 'stroke-width': 2.2, opacity: .5, 'stroke-linecap': 'round' }, gi);
    el('path', { d: cuerpo, fill: 'none', stroke: '#2b1404', 'stroke-width': 1.2 }, g);
    if (lab.abierto) {   // boca roscada a la vista
      el('rect', { x: cx - 42, y: ty - 26, width: 84, height: 22, rx: 3, fill: 'url(#gTopacio)', stroke: '#2b1404' }, g);
      [0, 1, 2].forEach(function (i) { el('line', { x1: cx - 42, y1: ty - 21 + i * 6, x2: cx + 42, y2: ty - 19 + i * 6, stroke: '#2b1404', 'stroke-width': 1.6, opacity: .55 }, g); el('line', { x1: cx - 40, y1: ty - 22.4 + i * 6, x2: cx + 40, y2: ty - 20.4 + i * 6, stroke: '#f0b87a', 'stroke-width': .8, opacity: .55 }, g); });
      el('rect', { x: cx - 36, y: ty - 24, width: 5, height: 18, rx: 2, fill: '#ffd9a6', opacity: .5 }, g);
      el('ellipse', { cx: cx, cy: ty - 26, rx: 42, ry: 3.6, fill: '#1c0d03', stroke: '#7a4317' }, g);
      el('path', { d: 'M' + (cx - 40) + ' ' + (ty - 26.6) + ' Q' + cx + ' ' + (ty - 31) + ' ' + (cx + 40) + ' ' + (ty - 26.6), fill: 'none', stroke: '#e9a865', 'stroke-width': 1, opacity: .7 }, g);
    } else tapa(cx - 48, ty - 34, 15);
    // etiqueta de papel, curvada con el frasco
    el('rect', { x: cx - 58, y: ty + 24, width: 116, height: 112, rx: 2, fill: '#fdfdfb', stroke: '#c9d0d5' }, g);
    el('rect', { x: cx - 58, y: ty + 24, width: 116, height: 7, rx: 2, fill: '#1f5f9e' }, g);
    txt(g, cx, ty + 50, REACTIVO.formula, { 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700, fill: '#14202b', 'letter-spacing': -.2 });
    txt(g, cx, ty + 68, '249,69 g/mol', { 'text-anchor': 'middle', 'font-size': 15, fill: '#1e2b36', 'letter-spacing': -.2 });
    el('line', { x1: cx - 50, y1: ty + 75, x2: cx + 50, y2: ty + 75, stroke: '#14202b', 'stroke-width': .8 }, g);
    ghs(g, cx - 24, ty + 105, 20, '!'); ghs(g, cx + 24, ty + 105, 20, 'amb');
    el('rect', { x: cx - 58, y: ty + 24, width: 116, height: 112, rx: 2, fill: 'url(#gCurva)' }, g);
  }
  function sieteSeg(g, x, y, s, w, h, t) {
    var SEG = { '0': 'abcdef', '1': 'bc', '2': 'abged', '3': 'abgcd', '4': 'fgbc', '5': 'afgcd', '6': 'afgedc', '7': 'abc', '8': 'abcdefg', '9': 'abcdfg', '-': 'g', ' ': '' };
    var q = t / 2, m = h / 2, sk = .10, g1 = 1.3, N = 6;
    function Hs(x1, x2, yc) { return [[x1, yc], [x1 + q, yc - q], [x2 - q, yc - q], [x2, yc], [x2 - q, yc + q], [x1 + q, yc + q]]; }
    function Vs(xc, y1, y2) { return [[xc, y1], [xc + q, y1 + q], [xc + q, y2 - q], [xc, y2], [xc - q, y2 - q], [xc - q, y1 + q]]; }
    var seg = { a: Hs(q + g1, w - q - g1, q), g: Hs(q + g1, w - q - g1, m), d: Hs(q + g1, w - q - g1, h - q), f: Vs(q, q + g1, m - g1), b: Vs(w - q, q + g1, m - g1), e: Vs(q, m + g1, h - q - g1), c: Vs(w - q, m + g1, h - q - g1) };
    var ch = s == null ? '      ' : s.replace(',', '').replace('−', '-'), dp = N - 3;
    while (ch.length < N) ch = ' ' + ch;
    for (var i = 0; i < N; i++) {
      var dx = x + i * (w + 6.5) + (i > dp ? 8 : 0);
      'abcdefg'.split('').forEach(function (k) {
        var on = SEG[ch[i]].indexOf(k) >= 0;
        el('polygon', { points: seg[k].map(function (p) { return (dx + p[0] + sk * (h - p[1])).toFixed(1) + ',' + (y + p[1]).toFixed(1); }).join(' '), fill: '#161d18', opacity: on ? .92 : .05 }, g);
      });
      if (i === dp && s != null) el('rect', { x: dx + w + 3.2, y: y + h - t - .3, width: t + .6, height: t + .6, rx: 1, fill: '#161d18', opacity: .92 }, g);
    }
  }
  function espatula(g, x, y, ang, carga) {
    var e = el('g', { transform: 'translate(' + x + ' ' + y + ') rotate(' + ang + ')' }, g);
    el('rect', { x: -2, y: -2.2, width: 150, height: 4.4, rx: 2.2, fill: 'url(#gEsp)', stroke: '#6b7883', 'stroke-width': .7 }, e);
    el('path', { d: 'M0 -2.2 L-10 -6.5 L-36 -7.5 Q-43 0 -36 7.5 L-10 6.5 L0 2.2 Z', fill: 'url(#gEsp)', stroke: '#6b7883', 'stroke-width': .8, 'stroke-linejoin': 'round' }, e);
    el('path', { d: 'M146 -2.2 L156 -5 L186 -5 Q190 0 186 5 L156 5 L146 2.2 Z', fill: 'url(#gEsp)', stroke: '#6b7883', 'stroke-width': .8, 'stroke-linejoin': 'round' }, e);
    el('ellipse', { cx: -24, cy: .6, rx: 11, ry: 4.4, fill: '#8693a0', opacity: .35 }, e);
    el('line', { x1: -34, y1: -4.6, x2: -12, y2: -4, stroke: '#fff', 'stroke-width': 1.3, opacity: .95, 'stroke-linecap': 'round' }, e);
    el('line', { x1: 4, y1: -1, x2: 144, y2: -1, stroke: '#fff', 'stroke-width': 1.1, opacity: .9, 'stroke-linecap': 'round' }, e);
    el('line', { x1: 2, y1: 1.6, x2: 146, y2: 1.6, stroke: '#4b5964', 'stroke-width': .8, opacity: .45 }, e);
    el('line', { x1: 158, y1: -3, x2: 184, y2: -3, stroke: '#fff', 'stroke-width': 1.1, opacity: .9, 'stroke-linecap': 'round' }, e);
    if (carga) cristales(e, -24, -1, carga, 9, 4, 11);
  }
  function balanza(g) {
    var x0 = BX0, w = BW, cx = BCX, top = BTOP;
    sombra(g, cx, w + 6, .34);
    [x0 + 30, x0 + w - 30].forEach(function (px) { el('rect', { x: px - 16, y: APOYO - 7, width: 32, height: 7, rx: 2, fill: '#49545e' }, g); el('rect', { x: px - 16, y: APOYO - 7, width: 32, height: 2, fill: '#6d7984' }, g); });
    var carc = 'M' + (x0 + 10) + ' ' + (APOYO - 6) + ' Q' + x0 + ' ' + (APOYO - 6) + ' ' + x0 + ' ' + (APOYO - 16) + ' L' + (x0 + 6) + ' ' + (top + 14) + ' Q' + (x0 + 8) + ' ' + top + ' ' + (x0 + 24) + ' ' + top + ' L' + (x0 + w - 24) + ' ' + top + ' Q' + (x0 + w - 8) + ' ' + top + ' ' + (x0 + w - 6) + ' ' + (top + 14) + ' L' + (x0 + w) + ' ' + (APOYO - 16) + ' Q' + (x0 + w) + ' ' + (APOYO - 6) + ' ' + (x0 + w - 10) + ' ' + (APOYO - 6) + ' Z';
    el('path', { d: carc, fill: 'url(#gCarc)' }, g); el('path', { d: carc, fill: 'url(#gCarcLat)' }, g); el('path', { d: carc, fill: 'none', stroke: '#98a4ae' }, g);
    el('path', { d: 'M' + (x0 + 22) + ' ' + (top + 1.5) + ' L' + (x0 + w - 22) + ' ' + (top + 1.5), stroke: '#fff', 'stroke-width': 2, 'stroke-linecap': 'round' }, g);
    el('line', { x1: x0 + 5, y1: top + 22, x2: x0 + w - 5, y2: top + 22, stroke: '#b5bfc7' }, g); el('line', { x1: x0 + 5, y1: top + 23, x2: x0 + w - 5, y2: top + 23, stroke: '#fff' }, g);
    el('rect', { x: x0 + 9, y: top + 27, width: 3.4, height: 74, rx: 1.7, fill: '#fff', opacity: .85 }, g);
    el('rect', { x: x0 + w - 11, y: top + 30, width: 2, height: 70, rx: 1, fill: '#fff', opacity: .5 }, g);
    el('rect', { x: x0 + 4, y: APOYO - 13, width: w - 8, height: 7, rx: 3, fill: '#8f9ba6', opacity: .55 }, g);
    el('line', { x1: x0 + 8, y1: APOYO - 13, x2: x0 + w - 8, y2: APOYO - 13, stroke: '#fff', opacity: .8 }, g);
    el('rect', { x: x0 + 10.5, y: top + 30.5, width: w - 21, height: 65, rx: 10, fill: '#fff', opacity: .9 }, g);
    el('rect', { x: x0 + 12, y: top + 32, width: w - 24, height: 62, rx: 9, fill: 'url(#gPanel)' }, g);
    el('path', { d: 'M' + (x0 + 150) + ' ' + (top + 33) + ' L' + (x0 + w - 70) + ' ' + (top + 33) + ' L' + (x0 + w - 130) + ' ' + (top + 93) + ' L' + (x0 + 90) + ' ' + (top + 93) + ' Z', fill: '#fff', opacity: .045 }, g);
    el('rect', { x: x0 + 20, y: top + 40, width: 192, height: 46, rx: 3, fill: 'url(#gLCD)' }, g);
    el('rect', { x: x0 + 20, y: top + 40, width: 192, height: 46, rx: 3, fill: 'none', stroke: '#0d1114', 'stroke-width': 1.5, opacity: .7 }, g);
    el('rect', { x: x0 + 20, y: top + 40, width: 192, height: 4, fill: '#000', opacity: .2 }, g); el('rect', { x: x0 + 20, y: top + 40, width: 3, height: 46, fill: '#000', opacity: .12 }, g);
    el('line', { x1: x0 + 16, y1: top + 93, x2: x0 + w - 16, y2: top + 93, stroke: '#7a8792', opacity: .5 }, g);
    el('path', { d: 'M' + (x0 + 22) + ' ' + (top + 42) + ' L' + (x0 + 210) + ' ' + (top + 42) + ' L' + (x0 + 204) + ' ' + (top + 52) + ' L' + (x0 + 22) + ' ' + (top + 52) + ' Z', fill: '#fff', opacity: .13 }, g);
    sieteSeg(g, x0 + 48, top + 47, lab.bal.on ? coma(lectura(), 2) : null, 17, 32, 3.8);
    if (lab.bal.on) {
      txt(g, x0 + 200, top + 80, 'g', { 'text-anchor': 'start', 'font-size': 17, 'font-weight': 700, fill: '#161d18' });
      el('circle', { cx: x0 + 31, cy: top + 51, r: 3.8, fill: '#161d18', opacity: .9 }, g);
      if (lab.bal.tara) txt(g, x0 + 24, top + 81, T('TARA'), { 'font-size': 11, 'font-weight': 700, fill: '#161d18', 'letter-spacing': -.3 });
    }
    [['ON', x0 + 220, 'on'], ['TARA', x0 + 274, 'tara']].forEach(function (t) {
      var k = el('g', { role: 'button', tabindex: 0, 'aria-label': t[0] === 'ON' ? T('Encender o apagar la balanza') : T('Tarar la balanza'), 'data-tecla': t[2], style: 'cursor:pointer' }, g);
      el('rect', { x: t[1], y: top + 45, width: 48, height: 38, rx: 6, fill: '#0c1115' }, k);
      el('rect', { x: t[1], y: top + 43, width: 48, height: 38, rx: 6, fill: 'url(#gTecla)', stroke: '#005a80', 'stroke-width': 2 }, k);
      el('rect', { x: t[1] + 3, y: top + 45, width: 42, height: 5, rx: 2.5, fill: '#fff', opacity: .9 }, k);
      txt(k, t[1] + 24, top + 67.5, T(t[0]), { 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700, fill: '#14202b' });
    });
    encaja(txt(g, x0 + 18, top + 17, 'Máx 200 g', { 'font-size': 15, fill: '#3a4855' }), 80); txt(g, x0 + 104, top + 17, 'd = 0,01 g', { 'font-size': 15, fill: '#3a4855' });
    el('circle', { cx: x0 + w - 24, cy: top + 12, r: 6.5, fill: '#dcebdf', stroke: '#7f8c97' }, g); el('circle', { cx: x0 + w - 23, cy: top + 11.4, r: 2.1, fill: '#fff', stroke: '#93a79a', 'stroke-width': .5 }, g);
    el('rect', { x: cx - 98, y: top + 1, width: 196, height: 7, rx: 3, fill: '#1d2a35', opacity: .13, filter: 'url(#fS2)' }, g);
    el('rect', { x: cx - 24, y: top - 11, width: 48, height: 11, fill: 'url(#gTapaN)' }, g);
    el('rect', { x: cx - 104, y: top - 21, width: 208, height: 11, rx: 3, fill: 'url(#gAcero)' }, g);
    el('rect', { x: cx - 104, y: top - 21, width: 208, height: 11, rx: 3, fill: 'url(#gAceroV)' }, g);
    el('rect', { x: cx - 104, y: top - 21, width: 208, height: 11, rx: 3, fill: 'none', stroke: '#6f7c87', 'stroke-width': .9 }, g);
    el('line', { x1: cx - 100, y1: top - 19.6, x2: cx + 100, y2: top - 19.6, stroke: '#fff', 'stroke-width': 1.2, opacity: .9 }, g);
    el('line', { x1: cx - 101, y1: top - 11.4, x2: cx + 101, y2: top - 11.4, stroke: '#4b5964', 'stroke-width': 1, opacity: .5 }, g);
  }
  function vidrio(g0, cx, yv, rot, aire) {
    var g = rot ? el('g', { transform: 'rotate(' + rot + ' ' + cx + ' ' + yv + ')' }, g0) : g0, v = lab.vid;
    var luna = 'M' + (cx - 80) + ' ' + (yv - 15) + ' Q' + cx + ' ' + (yv + 13) + ' ' + (cx + 80) + ' ' + (yv - 15) + ' Q' + cx + ' ' + (yv + 6.4) + ' ' + (cx - 80) + ' ' + (yv - 15) + ' Z';
    if (!rot && !aire) { el('ellipse', { cx: cx, cy: yv + 1.4, rx: 34, ry: 2.4, fill: '#141c23', opacity: .34, filter: 'url(#fS2)' }, g); el('ellipse', { cx: cx + 6, cy: yv + 2.6, rx: 22, ry: 1.2, fill: '#fff', opacity: .5 }, g); }
    if (v.ms > 0.004) { var n = clamp(Math.round(v.ms * 60), 3, 420), a = clamp(6 + 11 * Math.sqrt(v.ms), 6, 46), h = clamp(3 + 6 * Math.sqrt(v.ms), 3, 26); cristales(g, cx, yv - 3.5, n, a, h, 7); }
    if (v.mojado) [[-20, -6], [-6, -3], [12, -4], [26, -7]].forEach(function (q) { el('ellipse', { cx: cx + q[0], cy: yv + q[1], rx: 3.4, ry: 1.5, fill: '#cfe6f6', stroke: '#7fa9c6', 'stroke-width': .6 }, g); });
    el('path', { d: luna, fill: '#d3e2eb', opacity: .82, stroke: '#4f6f85', 'stroke-width': .9, 'stroke-linejoin': 'round' }, g);
    el('path', { d: 'M' + (cx - 62) + ' ' + (yv - 9.6) + ' Q' + (cx - 30) + ' ' + (yv + .6) + ' ' + (cx - 6) + ' ' + (yv + 1.3), fill: 'none', stroke: '#fff', 'stroke-width': 1.5, 'stroke-linecap': 'round', opacity: .95 }, g);
    el('path', { d: 'M' + (cx + 30) + ' ' + (yv - 1.4) + ' Q' + (cx + 52) + ' ' + (yv - 5.4) + ' ' + (cx + 66) + ' ' + (yv - 9.8), fill: 'none', stroke: '#fff', 'stroke-width': 1, 'stroke-linecap': 'round', opacity: .7 }, g);
  }
  function lavador(g, tr) {
    var cx = LX, bw = 118, base = APOYO, bh = 226, ty = base - bh, gg = el('g', tr ? { transform: tr } : {}, g);
    var cuerpo = 'M' + (cx - bw / 2 + 12) + ' ' + base + ' Q' + (cx - bw / 2) + ' ' + base + ' ' + (cx - bw / 2) + ' ' + (base - 12) + ' L' + (cx - bw / 2) + ' ' + (ty + 44) + ' Q' + (cx - bw / 2) + ' ' + (ty + 18) + ' ' + (cx - 34) + ' ' + (ty + 8) + ' Q' + (cx - 25) + ' ' + (ty + 4) + ' ' + (cx - 25) + ' ' + (ty - 4) + ' L' + (cx + 25) + ' ' + (ty - 4) + ' Q' + (cx + 25) + ' ' + (ty + 4) + ' ' + (cx + 34) + ' ' + (ty + 8) + ' Q' + (cx + bw / 2) + ' ' + (ty + 18) + ' ' + (cx + bw / 2) + ' ' + (ty + 44) + ' L' + (cx + bw / 2) + ' ' + (base - 12) + ' Q' + (cx + bw / 2) + ' ' + base + ' ' + (cx + bw / 2 - 12) + ' ' + base + ' Z';
    var cp = el('clipPath', { id: 'cFr' }, dyn); el('path', { d: cuerpo }, cp);
    el('path', { d: cuerpo, fill: 'url(#gPE)', opacity: .92 }, gg);
    var gi = el('g', { 'clip-path': 'url(#cFr)' }, gg), yw = base - bh * clamp(lab.lav / 500, .04, 1);
    el('rect', { x: cx - bw / 2, y: yw, width: bw, height: base - yw, fill: '#4f9bd6', opacity: .2 }, gi);
    el('rect', { x: cx - bw / 2, y: yw, width: bw, height: base - yw, fill: 'url(#gAgua)' }, gi);
    el('ellipse', { cx: cx, cy: yw + 1.5, rx: bw / 2 - 3, ry: 3, fill: '#eaf5fc', opacity: .55 }, gi);
    el('path', { d: 'M' + (cx - bw / 2) + ' ' + yw + ' Q' + cx + ' ' + (yw + 3) + ' ' + (cx + bw / 2) + ' ' + yw, fill: 'none', stroke: '#2f76b4', 'stroke-width': 1.4, opacity: .6 }, gi);
    el('line', { x1: cx + 3, y1: ty, x2: cx + 9, y2: base - 12, stroke: '#8fa2b1', 'stroke-width': 5, opacity: .33 }, gi);
    el('rect', { x: cx - bw / 2 + 13, y: ty + 40, width: 7, height: bh - 64, rx: 3.5, fill: '#fff', opacity: .9 }, gi);
    el('rect', { x: cx - bw / 2, y: ty - 6, width: bw, height: bh + 6, fill: 'url(#gSomV)', opacity: .32 }, gi);
    el('rect', { x: cx - bw / 2 + 24, y: ty + 46, width: 3, height: bh - 80, rx: 1.5, fill: '#fff', opacity: .55 }, gi);
    el('rect', { x: cx + bw / 2 - 12, y: ty + 50, width: 4, height: bh - 80, rx: 2, fill: '#fff', opacity: .4 }, gi);
    el('path', { d: 'M' + (cx - 30) + ' ' + (ty + 12) + ' Q' + (cx - bw / 2 + 6) + ' ' + (ty + 20) + ' ' + (cx - bw / 2 + 5) + ' ' + (ty + 46), fill: 'none', stroke: '#fff', 'stroke-width': 2.4, 'stroke-linecap': 'round', opacity: .8 }, gi);
    el('rect', { x: cx - bw / 2, y: base - 7, width: bw, height: 7, fill: '#8ea3b3', opacity: .3 }, gi);
    el('path', { d: cuerpo, fill: 'none', stroke: '#74889a', 'stroke-width': 1.2 }, gg);
    el('rect', { x: cx - 46, y: base - 150, width: 92, height: 62, rx: 3, fill: '#fff', stroke: '#1f5f9e', 'stroke-width': 1.6 }, gg);
    el('rect', { x: cx - 46, y: base - 150, width: 92, height: 9, fill: '#1f5f9e' }, gg);
    txt(gg, cx, base - 119, 'AGUA', { 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700, 'letter-spacing': 1.2, fill: '#14305c' });
    txt(gg, cx, base - 100, 'destilada', { 'text-anchor': 'middle', 'font-size': 15, fill: '#14305c' });
    el('rect', { x: cx - 46, y: base - 150, width: 92, height: 62, rx: 3, fill: 'url(#gCurva)', opacity: .7 }, gg);
    el('rect', { x: cx - 29, y: ty - 34, width: 58, height: 32, rx: 4, fill: 'url(#gTapon)', stroke: '#123f6b' }, gg);
    for (var i = 0; i < 9; i++) { el('line', { x1: cx - 24 + i * 6, y1: ty - 29, x2: cx - 24 + i * 6, y2: ty - 5, stroke: '#0b2c4d', opacity: .55 }, gg); el('line', { x1: cx - 23 + i * 6, y1: ty - 29, x2: cx - 23 + i * 6, y2: ty - 5, stroke: '#8cc4ee', opacity: .3 }, gg); }
    el('rect', { x: cx - 28, y: ty - 33, width: 56, height: 3.4, rx: 1.7, fill: '#9fd0f2', opacity: .7 }, gg);
    var tb = 'M' + cx + ' ' + (ty - 34) + ' L' + cx + ' ' + (ty - 70) + ' Q' + cx + ' ' + (ty - 86) + ' ' + (cx - 16) + ' ' + (ty - 84) + ' L' + (cx - 64) + ' ' + (ty - 72);
    el('path', { d: tb, fill: 'none', stroke: '#93a4b1', 'stroke-width': 8, 'stroke-linecap': 'round' }, gg);
    el('path', { d: tb, fill: 'none', stroke: '#e9eef2', 'stroke-width': 6, 'stroke-linecap': 'round' }, gg);
    el('path', { d: 'M' + (cx - 1.6) + ' ' + (ty - 38) + ' L' + (cx - 1.6) + ' ' + (ty - 70) + ' Q' + (cx - 2) + ' ' + (ty - 84.5) + ' ' + (cx - 16) + ' ' + (ty - 85.6) + ' L' + (cx - 60) + ' ' + (ty - 74.6), fill: 'none', stroke: '#fff', 'stroke-width': 1.5, 'stroke-linecap': 'round', opacity: .95 }, gg);
    el('path', { d: 'M' + (cx - 62) + ' ' + (ty - 76.5) + ' L' + (cx - 86) + ' ' + (ty - 66) + ' L' + (cx - 64) + ' ' + (ty - 68) + ' Z', fill: '#e9eef2', stroke: '#93a4b1', 'stroke-linejoin': 'round' }, gg);
  }
  var LAV_PUNTA = [LX - 86, APOYO - 226 - 66];
  function varillaSeg(g, xa, ya, xb, yb, dentro) {   // varilla maciza de vidrio; bajo el líquido se ve desplazada y más gruesa
    var w = dentro ? 7.4 : 6.2;
    el('line', { x1: xa, y1: ya, x2: xb, y2: yb, stroke: dentro ? '#4f7fa8' : '#5f7f95', 'stroke-width': w, 'stroke-linecap': 'round', opacity: .85 }, g);
    el('line', { x1: xa, y1: ya, x2: xb, y2: yb, stroke: dentro ? '#d6e8f5' : '#e9f1f5', 'stroke-width': w - 2.2, 'stroke-linecap': 'round' }, g);
    el('line', { x1: xa - 1, y1: ya, x2: xb - 1, y2: yb, stroke: '#fff', 'stroke-width': 1.3, 'stroke-linecap': 'round', opacity: .95 }, g);
  }
  function vaso(g, tr, sinVarilla, t) {
    var cx = VX, r = VR, ty = VTOP, gg = el('g', tr ? { transform: tr } : {}, g), v = lab.vaso;
    var cuerpo = 'M' + (cx - r - 7) + ' ' + (ty - 2) + ' Q' + (cx - r) + ' ' + ty + ' ' + (cx - r) + ' ' + (ty + 8) + ' L' + (cx - r) + ' ' + (APOYO - 10) + ' Q' + (cx - r) + ' ' + APOYO + ' ' + (cx - r + 10) + ' ' + APOYO + ' L' + (cx + r - 10) + ' ' + APOYO + ' Q' + (cx + r) + ' ' + APOYO + ' ' + (cx + r) + ' ' + (APOYO - 10) + ' L' + (cx + r) + ' ' + (ty + 8) + ' Q' + (cx + r) + ' ' + ty + ' ' + (cx + r + 4) + ' ' + (ty - 2);
    var cp = el('clipPath', { id: 'cVaso' }, dyn); el('path', { d: cuerpo + ' Z' }, cp);
    el('path', { d: cuerpo + ' Z', fill: '#f3f7f9', opacity: .4 }, gg);
    var gi = el('g', { 'clip-path': 'url(#cVaso)' }, gg), yl = null;
    if (v.vw > 0.05 && t == null) {
      yl = APOYO - 7 - v.vw * 1.02; var c = v.vw > 0 ? v.ms * v.dis / v.vw : 0;
      el('rect', { x: cx - r, y: yl, width: 2 * r, height: APOYO - yl, fill: '#cfe6f6', opacity: .45 }, gi);
      el('rect', { x: cx - r, y: yl, width: 2 * r, height: APOYO - yl, fill: '#2f8fdc', opacity: alfa(c) }, gi);
      el('rect', { x: cx - r, y: yl, width: 2 * r, height: APOYO - yl, fill: 'url(#gLiqH)' }, gi);
    } else if (v.vw > 0.05) {   // mientras se vierte: lo que queda, hacia el pico
      el('rect', { x: cx - r, y: ty, width: 2 * r * (1 - t) * .55 + 6, height: VH, fill: '#2f8fdc', opacity: alfa(v.ms * v.dis / v.vw) * .8 + .1 }, gi);
    }
    var solido = v.ms * (1 - v.dis);
    if (solido > 0.004) cristales(gi, cx, APOYO - 9, clamp(Math.round(solido * 60), 3, 300), 38, clamp(3 + 5 * Math.sqrt(solido), 3, 18), 23);
    if (lab.vertidos > 0 && v.vw < 3 && t == null) {   // gotas que mojan el vaso: azules si aún llevan soluto
      var cg = v.vw > 0 ? v.ms / Math.max(v.vw, .2) : 0, azul = cg > 0.0008;
      [[-36, -34], [28, -70], [10, -22], [-30, -78], [36, -30]].forEach(function (q, i) { if (i < 3 || azul) { el('ellipse', { cx: cx + q[0], cy: APOYO + q[1], rx: 2.8, ry: 4, fill: azul ? '#4aa3e4' : '#d6ebf8', stroke: azul ? '#2f76b4' : '#8db4cf', 'stroke-width': .6, opacity: azul ? clamp(.35 + cg * 12, .35, .9) : 1 }, gi); el('circle', { cx: cx + q[0] - .8, cy: APOYO + q[1] - 1.4, r: .8, fill: '#fff', opacity: .9 }, gi); } });
      if (azul) el('rect', { x: cx - r, y: APOYO - 11, width: 2 * r, height: 5, fill: '#3f9ade', opacity: clamp(.25 + cg * 10, .25, .7) }, gi);
    }
    if (!sinVarilla) {
      var a = lab.hold === 'remover' ? Math.sin(performance.now() / 70) * 12 : 0;
      var x1 = cx - 34 + a, y1 = APOYO - 11, x2 = cx + 62 - a * .6, y2 = ty - 66;
      if (drag && drag.tipo === 'varilla') { x2 = clamp(drag.x, cx - 26, cx + 84); x1 = clamp(cx - 34 - (x2 - cx - 62) * .55, cx - 42, cx + 42); }
      if (yl != null && yl < y1 - 6) { var s = (yl - y1) / (y2 - y1), xs = x1 + (x2 - x1) * s; varillaSeg(gg, x1 + 3.5, y1, xs + 3.5, yl, true); varillaSeg(gg, xs, yl, x2, y2); }
      else varillaSeg(gg, x1, y1, x2, y2);
    }
    if (yl != null) {   // superficie del líquido, con el menisco subiendo por las paredes
      el('ellipse', { cx: cx, cy: yl, rx: r - 2, ry: 2.4, fill: '#eef7fd', opacity: .75 }, gi);
      el('path', { d: 'M' + (cx - r + 1) + ' ' + (yl - 3.4) + ' Q' + (cx - r + 2) + ' ' + yl + ' ' + (cx - r + 9) + ' ' + yl + ' L' + (cx + r - 9) + ' ' + yl + ' Q' + (cx + r - 2) + ' ' + yl + ' ' + (cx + r - 1) + ' ' + (yl - 3.4), fill: 'none', stroke: '#2f6396', 'stroke-width': .9, opacity: .75 }, gi);
    }
    // vidrio: paredes con grosor, fondo grueso y reflejos
    el('rect', { x: cx - r, y: ty, width: 2 * r, height: VH, fill: 'url(#gVidrio)', opacity: .8 }, gi);
    el('path', { d: 'M' + (cx - r) + ' ' + (APOYO - 12) + ' Q' + cx + ' ' + (APOYO - 4.5) + ' ' + (cx + r) + ' ' + (APOYO - 12) + ' L' + (cx + r) + ' ' + APOYO + ' L' + (cx - r) + ' ' + APOYO + ' Z', fill: '#c6d8e3', opacity: .78 }, gi);
    el('path', { d: 'M' + (cx - r + 3) + ' ' + (APOYO - 11) + ' Q' + cx + ' ' + (APOYO - 4.5) + ' ' + (cx + r - 3) + ' ' + (APOYO - 11), fill: 'none', stroke: '#5b7c92', 'stroke-width': 1, opacity: .75 }, gi);
    el('line', { x1: cx - r + 14, y1: APOYO - 2.2, x2: cx + r - 14, y2: APOYO - 2.2, stroke: '#fff', 'stroke-width': 1.5, 'stroke-linecap': 'round', opacity: .95 }, gi);
    [cx - r + 3.2, cx + r - 3.2].forEach(function (x) { el('line', { x1: x, y1: ty + 5, x2: x, y2: APOYO - 12, stroke: '#7f9bae', 'stroke-width': .8, opacity: .6 }, gi); });
    el('rect', { x: cx - r + 7.5, y: ty + 12, width: 4.4, height: VH - 34, rx: 2.2, fill: '#fff', opacity: .9 }, gi);
    el('rect', { x: cx + r - 10, y: ty + 20, width: 1.8, height: VH - 50, rx: .9, fill: '#fff', opacity: .6 }, gi);
    el('path', { d: cuerpo, fill: 'none', stroke: '#48667c', 'stroke-width': 1.4, 'stroke-linejoin': 'round' }, gg);
    // borde rebordeado con pico
    el('path', { d: 'M' + (cx - r - 8) + ' ' + (ty - 3.2) + ' Q' + (cx - r - 2) + ' ' + (ty - 3.6) + ' ' + (cx - r + 4) + ' ' + (ty - 1.6) + ' L' + (cx + r + 3) + ' ' + (ty - 1.6) + ' Q' + (cx + r + 5.6) + ' ' + (ty - 1.6) + ' ' + (cx + r + 5.6) + ' ' + (ty + .6) + ' Q' + (cx + r + 5.6) + ' ' + (ty + 2.6) + ' ' + (cx + r + 2) + ' ' + (ty + 2.6) + ' L' + (cx - r + 1) + ' ' + (ty + 2.6) + ' Q' + (cx - r - 4) + ' ' + (ty + 1.6) + ' ' + (cx - r - 8) + ' ' + (ty - .4) + ' Z', fill: '#e6eff4', stroke: '#48667c', 'stroke-width': 1, 'stroke-linejoin': 'round' }, gg);
    el('line', { x1: cx - r + 6, y1: ty - .2, x2: cx + r - 2, y2: ty - .2, stroke: '#fff', 'stroke-width': 1.2, 'stroke-linecap': 'round' }, gg);
    // graduación esmaltada
    for (var q = 20; q <= 100; q += 20) { var y = APOYO - 7 - q * 1.02; el('line', { x1: cx - 20, y1: y, x2: cx + 4, y2: y, stroke: '#14305c', 'stroke-width': 1.2 }, gg); if (q < 100) el('line', { x1: cx - 12, y1: y - 10.2, x2: cx + 4, y2: y - 10.2, stroke: '#14305c', 'stroke-width': .8 }, gg); txt(gg, cx + 8, y + 5, String(q), { 'font-size': 13, 'font-weight': 700, fill: '#14305c' }); }
    txt(gg, cx + 8, APOYO - 7 - 115, 'mL', { 'font-size': 13, 'font-weight': 700, fill: '#14305c' });
  }
  function perfil(x, ya, rin) { return ya - RISE * Math.cosh((x - PX) / LAM) / Math.cosh(rin / LAM); }
  function menisco(g, X, Y, ya, rin, e, id, relleno) {
    var n = 50, yr = ya - RISE, d = '', xa = PX - rin, xb = PX + rin;
    for (var i = 0; i <= n; i++) { var x = xa + (xb - xa) * i / n; d += (i ? 'L' : 'M') + X(x).toFixed(1) + ' ' + Y(perfil(x, ya, rin)).toFixed(1) + ' '; }
    var lg = el('linearGradient', { id: id, gradientUnits: 'userSpaceOnUse', x1: 0, y1: Y(yr), x2: 0, y2: Y(ya) }, dyn);
    el('stop', { offset: 0, 'stop-color': '#eef6fb', 'stop-opacity': .55 }, lg); el('stop', { offset: .45, 'stop-color': '#c3ddef', 'stop-opacity': .45 }, lg); el('stop', { offset: 1, 'stop-color': '#79a9d1', 'stop-opacity': .5 }, lg);
    relleno(d);
    el('path', { d: d + 'L' + X(xb) + ' ' + Y(yr) + ' L' + X(xa) + ' ' + Y(yr) + ' Z', fill: 'url(#' + id + ')' }, g);
    var w = e > 1 ? 2 : 1;
    el('line', { x1: X(xa), y1: Y(yr), x2: X(xb), y2: Y(yr), stroke: '#6d95b6', 'stroke-width': .5 * w, opacity: .6 }, g);
    el('path', { d: d, fill: 'none', stroke: '#3b6c98', 'stroke-width': .8 * w, opacity: .7, 'stroke-linecap': 'round' }, g);
  }
  function coloresMatraz() {   // concentración arriba y abajo según lo mezclado
    var m = lab.mat, c = m.vol > 0 ? m.ms / m.vol : 0;
    return { arriba: alfa(c * m.mix * m.mix), abajo: alfa(c * (1 + 1.5 * (1 - m.mix))), medio: alfa(c) };
  }
  function matraz(g, tr, girando) {
    var m = lab.mat, gg = el('g', tr ? { transform: tr } : {}, g), RB = MZ.rb, yc = MZ.yc, yT = MZ.yTop, ro = MZ.rout, ri = MZ.rin;
    var cp = el('clipPath', { id: 'cMat' }, dyn); el('path', { d: MZ.forma(3) }, cp);
    el('path', { d: MZ.forma(0), fill: '#eef4f8', opacity: .55 }, gg);
    var gi = el('g', { 'clip-path': 'url(#cMat)' }, gg);
    if (m.vol > 0.05) {
      var col = coloresMatraz();
      if (girando) {
        el('rect', { x: PX - RB, y: yT + 30, width: 2 * RB, height: APOYO - yT - 30, fill: '#cfe6f6', opacity: .4 }, gi);
        el('rect', { x: PX - RB, y: yT + 30, width: 2 * RB, height: APOYO - yT - 30, fill: '#2f8fdc', opacity: col.medio }, gi);
      } else {
        var yn = nivelMat(), lg = el('linearGradient', { id: 'gDis', gradientUnits: 'userSpaceOnUse', x1: 0, y1: Math.min(yn, yc), x2: 0, y2: APOYO }, dyn);
        el('stop', { offset: 0, 'stop-color': '#2f8fdc', 'stop-opacity': col.arriba }, lg); el('stop', { offset: .35, 'stop-color': '#2f8fdc', 'stop-opacity': col.arriba * .7 + col.medio * .3 }, lg);
        el('stop', { offset: .62, 'stop-color': '#2580d2', 'stop-opacity': col.medio * .5 + col.abajo * .5 }, lg); el('stop', { offset: 1, 'stop-color': '#1668bd', 'stop-opacity': col.abajo }, lg);
        var cuerpoLiq = function (d) {
          var p = d + 'L' + (PX + ri) + ' ' + (yc + 2) + ' L' + (PX + RB + 4) + ' ' + (yc + 2) + ' L' + (PX + RB + 4) + ' ' + APOYO + ' L' + (PX - RB - 4) + ' ' + APOYO + ' L' + (PX - RB - 4) + ' ' + (yc + 2) + ' L' + (PX - ri) + ' ' + (yc + 2) + ' Z';
          el('path', { d: p, fill: '#cfe6f6', opacity: .4 }, gi); el('path', { d: p, fill: 'url(#gDis)' }, gi);
        };
        if (yn < yc - 1) menisco(gi, function (x) { return x; }, function (y) { return y; }, yn, ri, 1, 'gMenP', cuerpoLiq);
        else {
          el('rect', { x: PX - RB, y: yn, width: 2 * RB, height: APOYO - yn, fill: '#cfe6f6', opacity: .4 }, gi);
          el('rect', { x: PX - RB, y: yn, width: 2 * RB, height: APOYO - yn, fill: 'url(#gDis)' }, gi);
          el('ellipse', { cx: PX, cy: yn, rx: RB, ry: 2.4, fill: '#eaf5fc', opacity: .7 }, gi);
          el('line', { x1: PX - RB, y1: yn, x2: PX + RB, y2: yn, stroke: '#3b6c98', 'stroke-width': .8, opacity: .7 }, gi);
        }
        el('rect', { x: PX - RB, y: yc + 40, width: 9, height: APOYO - yc - 40, fill: '#0f4f9a', opacity: .16 * (col.medio > .1 ? 1 : 0) }, gi);
      }
    }
    // vidrio: bordes más oscuros, fondo grueso y reflejos de la ventana
    var hb = MZ.hb, yf = APOYO - 1.5, xb = .48 * RB;
    el('path', { d: MZ.forma(0), fill: 'url(#gBulbo)' }, gg);
    el('path', { d: 'M' + (PX - xb - 14) + ' ' + (yf - 6) + ' Q' + PX + ' ' + (yf - 12) + ' ' + (PX + xb + 14) + ' ' + (yf - 6) + ' L' + (PX + xb + 6) + ' ' + yf + ' L' + (PX - xb - 6) + ' ' + yf + ' Z', fill: '#c4d6e1', opacity: .8 }, gi);
    el('path', { d: 'M' + (PX - xb - 10) + ' ' + (yf - 6.4) + ' Q' + PX + ' ' + (yf - 12) + ' ' + (PX + xb + 10) + ' ' + (yf - 6.4), fill: 'none', stroke: '#5b7c92', 'stroke-width': 1, opacity: .7 }, gi);
    el('line', { x1: PX - .4 * RB, y1: yf - 1.6, x2: PX + .4 * RB, y2: yf - 1.6, stroke: '#fff', 'stroke-width': 1.5, 'stroke-linecap': 'round', opacity: .95 }, gg);
    var hl = 'M' + (PX - RB + 12) + ' ' + (yc + .47 * hb) + ' Q' + (PX - RB + 8) + ' ' + (APOYO - .28 * hb) + ' ' + (PX - .62 * RB) + ' ' + (APOYO - 13);
    el('path', { d: hl, fill: 'none', stroke: '#fff', 'stroke-width': 9, 'stroke-linecap': 'round', opacity: .26 }, gg);
    el('path', { d: hl, fill: 'none', stroke: '#fff', 'stroke-width': 2.8, 'stroke-linecap': 'round', opacity: .95 }, gg);
    var wx = PX - ro - (RB - ro) * .56, wy = yc + .33 * hb, ws = RB / 62;   // la ventana, reflejada en el hombro
    el('path', { d: 'M' + wx + ' ' + wy + ' l' + (10 * ws) + ' ' + (-9 * ws) + ' l' + (4 * ws) + ' ' + (15 * ws) + ' l' + (-10 * ws) + ' ' + (12 * ws) + ' Z', fill: '#fff', opacity: .85 }, gg);
    el('path', { d: 'M' + (wx + 5 * ws) + ' ' + (wy - 4.5 * ws) + ' l' + (4 * ws) + ' ' + (15 * ws) + ' M' + (wx + 2 * ws) + ' ' + (wy + 8.5 * ws) + ' l' + (10 * ws) + ' ' + (-10 * ws), stroke: '#b9cddb', 'stroke-width': 1, fill: 'none' }, gg);
    var hr = 'M' + (PX + RB - 9) + ' ' + (yc + .55 * hb) + ' Q' + (PX + RB - 6) + ' ' + (APOYO - .3 * hb) + ' ' + (PX + .66 * RB) + ' ' + (APOYO - 17);
    el('path', { d: hr, fill: 'none', stroke: '#fff', 'stroke-width': 6, 'stroke-linecap': 'round', opacity: .16 }, gg);
    el('path', { d: hr, fill: 'none', stroke: '#fff', 'stroke-width': 1.6, 'stroke-linecap': 'round', opacity: .6 }, gg);
    // cuello: paredes, boca esmerilada y labio
    el('rect', { x: PX - ro, y: yT + 2, width: 2 * ro, height: yc - yT + 4, fill: 'url(#gVidrio)', opacity: .8 }, gg);
    el('rect', { x: PX - ro + 1, y: yT + 4, width: 2 * ro - 2, height: 36, fill: '#eef3f6', opacity: .72 }, gg);
    for (var he = 0; he < 14; he++) el('line', { x1: PX - ro + 2, y1: yT + 6 + he * 2.5, x2: PX + ro - 2, y2: yT + 6 + he * 2.5, stroke: he % 2 ? '#fff' : '#a9bcc9', 'stroke-width': .6, opacity: .55 }, gg);
    el('path', { d: MZ.forma(0), fill: 'none', stroke: '#3f5f75', 'stroke-width': 1.4, 'stroke-linejoin': 'round' }, gg);
    el('path', { d: MZ.forma(3), fill: 'none', stroke: '#8fa9ba', 'stroke-width': .7, opacity: .8 }, gg);
    el('rect', { x: PX - ro - 3.5, y: yT - 3.4, width: 2 * ro + 7, height: 7.6, rx: 3.8, fill: '#e6eff4', stroke: '#3f5f75', 'stroke-width': 1.1 }, gg);
    el('line', { x1: PX - ro, y1: yT - 1.2, x2: PX + ro - 5, y2: yT - 1.2, stroke: '#fff', 'stroke-width': 1.4, 'stroke-linecap': 'round' }, gg);
    // aforo: un anillo grabado alrededor del cuello
    el('path', { d: 'M' + (PX - ro) + ' ' + MZ.yAforo + ' Q' + PX + ' ' + (MZ.yAforo - 1.8) + ' ' + (PX + ro) + ' ' + MZ.yAforo, fill: 'none', stroke: '#14305c', 'stroke-width': .8, opacity: .4 }, gg);
    el('path', { d: 'M' + (PX - ro) + ' ' + MZ.yAforo + ' Q' + PX + ' ' + (MZ.yAforo + 1.2) + ' ' + (PX + ro) + ' ' + MZ.yAforo, fill: 'none', stroke: '#14305c', 'stroke-width': 1.5 }, gg);
    var etq = etiquetada(), ys = yc + .53 * MZ.hb;
    txt(gg, PX, ys - (etq ? 10 : 0), MZ.V + ' mL', { 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700, fill: '#14305c' });
    if (!etq && MZ.V > 50) { txt(gg, PX, ys + 19, '± ' + coma(MZ.tol, 2) + ' mL', { 'text-anchor': 'middle', 'font-size': 15, fill: '#14305c' }); txt(gg, PX, ys + 38, 'In 20 °C  A', { 'text-anchor': 'middle', 'font-size': 15, fill: '#14305c' }); }
    else if (!etq) txt(gg, PX, ys + 19, '± ' + coma(MZ.tol, 2), { 'text-anchor': 'middle', 'font-size': 15, fill: '#14305c' });
    if (m.tapon) tapon(gg, PX, yT - 4);
    if (m.embudo) embudo(gg, PX, yT - 14);
    if (etq) {
      var ey = APOYO - Math.min(64, .42 * MZ.hb), w = Math.min(114, 2 * RB - 12), rot = 'rotate(-1.5 ' + PX + ' ' + (ey + 25) + ')';
      el('rect', { x: PX - w / 2, y: ey, width: w, height: 50, rx: 2, fill: '#fdfdfb', stroke: '#b8c2ca', transform: rot }, gg);
      txt(gg, PX, ey + 20, 'CuSO₄ ' + cu.c.v + (bach() ? ' mol/L' : ' g/L'), { 'text-anchor': 'middle', 'font-size': w < 100 ? 10.5 : 12, 'font-weight': 650, fill: '#1a2f6b', transform: rot });
      txt(gg, PX, ey + 39, hoy() + ' · ' + (st.nivel === 'guiada' ? st.enc : T('n.º {n}', { n: st.enc })), { 'text-anchor': 'middle', 'font-size': w < 100 ? 10.5 : 12, fill: '#1a2f6b', transform: rot });
    }
  }
  function tapon(g, cx, y, inv) {   // tapón hueco de polietileno
    var ro = MZ.rout, ri = MZ.rin, t = el('g', { transform: 'translate(' + cx + ' ' + y + ')' + (inv ? ' scale(1 -1)' : '') }, g);
    el('path', { d: 'M' + (-ri + 1) + ' 30 L' + (-ro + 2) + ' 0 L' + (ro - 2) + ' 0 L' + (ri - 1) + ' 30 Z', fill: 'url(#gPE)', opacity: .9, stroke: '#7f8d98', 'stroke-width': .9 }, t);
    el('line', { x1: -ro + 5, y1: 3, x2: -ri + 3.5, y2: 27, stroke: '#fff', 'stroke-width': 1.6, opacity: .9, 'stroke-linecap': 'round' }, t);
    el('line', { x1: -ri + 2, y1: 26, x2: ri - 2, y2: 26, stroke: '#9aa7b1', 'stroke-width': .8, opacity: .7 }, t);
    var cab = 'M' + (-ro - 6) + ' 0 L' + (-ro - 6) + ' -15 Q' + (-ro - 6) + ' -22 ' + (-ro + 1) + ' -22 L' + (ro - 1) + ' -22 Q' + (ro + 6) + ' -22 ' + (ro + 6) + ' -15 L' + (ro + 6) + ' 0 Z';
    el('path', { d: cab, fill: 'url(#gPE)', stroke: '#7f8d98', 'stroke-width': .9 }, t);
    for (var i = -2; i <= 2; i++) { el('line', { x1: i * (ro + 3) / 2.6, y1: -18, x2: i * (ro + 3) / 2.6, y2: -2.5, stroke: '#8f9ca7', 'stroke-width': 1, opacity: .5 }, t); el('line', { x1: i * (ro + 3) / 2.6 + 1, y1: -18, x2: i * (ro + 3) / 2.6 + 1, y2: -2.5, stroke: '#fff', 'stroke-width': .8, opacity: .8 }, t); }
    el('rect', { x: -ro - 5, y: -21, width: 2 * ro + 10, height: 3.4, rx: 1.7, fill: '#fff', opacity: .85 }, t);
    el('rect', { x: -ro - 6, y: -2.6, width: 2 * ro + 12, height: 2.6, fill: '#7f8d98', opacity: .28 }, t);
  }
  function embudo(g, cx, y, inv) {   // embudo de vidrio de vástago corto
    var t = el('g', { transform: 'translate(' + cx + ' ' + y + ')' + (inv ? ' scale(1 -1)' : '') }, g), e = 'M-58 -58 L-7 0 L-6 68 L6 76 L7 0 L58 -58';
    el('path', { d: e + ' Z', fill: '#eef4f8', opacity: .5 }, t);
    el('path', { d: e + ' Z', fill: 'url(#gVidrio)', opacity: .5 }, t);
    el('path', { d: 'M-53.5 -56 L-4.4 -.6 L-3.8 66 M53.5 -56 L4.4 -.6 L3.8 72', fill: 'none', stroke: '#7f9bae', 'stroke-width': .8, opacity: .7 }, t);
    el('path', { d: 'M-47 -53 L-41 -53 L-9.5 -15 L-12 -12 Z', fill: '#fff', opacity: .9 }, t);
    el('line', { x1: 40, y1: -50, x2: 13, y2: -17, stroke: '#fff', 'stroke-width': 1.5, 'stroke-linecap': 'round', opacity: .6 }, t);
    el('line', { x1: -3.2, y1: 6, x2: -2.8, y2: 60, stroke: '#fff', 'stroke-width': 1.3, 'stroke-linecap': 'round', opacity: .95 }, t);
    el('path', { d: e, fill: 'none', stroke: '#48667c', 'stroke-width': 1.4, 'stroke-linejoin': 'round' }, t);
    el('rect', { x: -60.5, y: -61, width: 121, height: 4.6, rx: 2.3, fill: '#e6eff4', stroke: '#48667c', 'stroke-width': 1 }, t);
    el('line', { x1: -54, y1: inv ? -57.6 : -59.6, x2: 30, y2: inv ? -57.6 : -59.6, stroke: '#fff', 'stroke-width': 1.2, 'stroke-linecap': 'round' }, t);
  }
  function hoy() { var d = new Date(); return d.getDate() + '-' + (d.getMonth() + 1) + '-' + String(d.getFullYear()).slice(2); }
  function etiquetada() { return st.nivel === 'guiada' && cu && cu.c.ok && (!bach() || cu.uc.ok) && lab.mat.inv >= 10; }
  function gotero(g, x, y1, conGota) {   // pipeta Pasteur con tetina de goma
    el('path', { d: 'M' + (x - 5.5) + ' ' + (y1 + 2) + ' L' + (x - 5.5) + ' ' + (y1 + 66) + ' L' + (x - 1.6) + ' ' + (y1 + 104) + ' L' + (x + 1.6) + ' ' + (y1 + 104) + ' L' + (x + 5.5) + ' ' + (y1 + 66) + ' L' + (x + 5.5) + ' ' + (y1 + 2) + ' Z', fill: '#eef4f8', opacity: .9, stroke: '#48667c', 'stroke-width': 1.1, 'stroke-linejoin': 'round' }, g);
    el('path', { d: 'M' + (x - 4) + ' ' + (y1 + 30) + ' L' + (x - 4) + ' ' + (y1 + 66) + ' L' + (x - 1) + ' ' + (y1 + 98) + ' L' + (x + 1) + ' ' + (y1 + 98) + ' L' + (x + 4) + ' ' + (y1 + 66) + ' L' + (x + 4) + ' ' + (y1 + 30) + ' Z', fill: '#7cc0ee', opacity: .62 }, g);
    el('line', { x1: x - 4, y1: y1 + 30, x2: x + 4, y2: y1 + 30, stroke: '#2f76b4', 'stroke-width': .8, opacity: .8 }, g);
    el('line', { x1: x - 3, y1: y1 + 8, x2: x - 3, y2: y1 + 64, stroke: '#fff', 'stroke-width': 1.3, 'stroke-linecap': 'round', opacity: .95 }, g);
    el('line', { x1: x + 3.6, y1: y1 + 10, x2: x + 3.6, y2: y1 + 60, stroke: '#48667c', 'stroke-width': .6, opacity: .5 }, g);
    el('path', { d: 'M' + (x - 7.5) + ' ' + (y1 + 6) + ' L' + (x - 7.5) + ' ' + (y1 - 6) + ' Q' + (x - 10) + ' ' + (y1 - 14) + ' ' + (x - 9.5) + ' ' + (y1 - 24) + ' Q' + (x - 9) + ' ' + (y1 - 36) + ' ' + x + ' ' + (y1 - 36) + ' Q' + (x + 9) + ' ' + (y1 - 36) + ' ' + (x + 9.5) + ' ' + (y1 - 24) + ' Q' + (x + 10) + ' ' + (y1 - 14) + ' ' + (x + 7.5) + ' ' + (y1 - 6) + ' L' + (x + 7.5) + ' ' + (y1 + 6) + ' Z', fill: 'url(#gGoma)', stroke: '#6a1c1c', 'stroke-width': .9 }, g);
    el('ellipse', { cx: x - 4, cy: y1 - 20, rx: 2, ry: 8, fill: '#ffd3cc', opacity: .7 }, g);
    el('rect', { x: x - 8, y: y1 + 2.4, width: 16, height: 3.6, rx: 1.8, fill: '#6a1c1c', opacity: .55 }, g);
    if (conGota) { el('path', { d: 'M' + x + ' ' + (y1 + 106) + ' q-3 5 0 7.6 q3 -2.6 0 -7.6 Z', fill: '#6db6ea', stroke: '#2f76b4', 'stroke-width': .7 }, g); el('circle', { cx: x - .8, cy: y1 + 110.4, r: .8, fill: '#fff' }, g); }
  }
  function gotaSvg(g, x, y) { el('path', { d: 'M' + x + ' ' + (y - 5) + ' q-3.2 5.2 0 8 q3.2 -2.8 0 -8 Z', fill: '#6db6ea', stroke: '#2f76b4', 'stroke-width': .7 }, g); }

  // ===== Dibujo dinámico =====
  function punta() { return { x: drag.x - 30, y: drag.y + 52 }; }   // extremo de la espátula que se lleva en la mano
  function enBoca(T) { return Math.abs(T.x - FR) < 38 && T.y > JM && T.y < APOYO; }
  function yBocaMat() { return lab.mat.embudo ? MZ.yTop - 72 : MZ.yTop; }
  function espMano(g, T) { var c = lab.esp.carga; espatula(g, T.x + 12, T.y - 20.8, -60, c > 0 ? clamp(Math.round(c * 46), 2, 24) : 0); }
  function lavEstado() {   // dónde está la punta del frasco lavador y si echa agua
    var h = lab.hold, vierte = h === 'aguaVaso' || h === 'aguaMatraz' || h === 'arrastrar';
    if (drag && drag.tipo === 'lavador' && drag.mov) return { x: LAV_PUNTA[0] + drag.x - drag.x0, y: LAV_PUNTA[1] + drag.y - drag.y0, vierte: vierte, mano: true };
    if (!vierte) return null;
    var o = h === 'aguaVaso' ? [VX + 10, VTOP - 16] : h === 'arrastrar' ? [VX - 30, VTOP - 44] : [PX + 4, yBocaMat() - 14];
    return { x: o[0], y: o[1], vierte: true };
  }
  // Sombra arrojada en la pared: la luz viene de arriba a la izquierda, así que cae abajo a la derecha y difusa
  function sombrasPared(g, k, a) {
    var s = el('g', { filter: 'url(#fMuro)', opacity: .26, fill: '#16242f', transform: 'translate(30 12)' }, g), m = lab.mat;
    el('rect', { x: FR - 66, y: APOYO - 150, width: 132, height: 150, rx: 12 }, s); el('rect', { x: FR - 46, y: APOYO - (lab.abierto ? 176 : 184), width: 92, height: 40 }, s);
    el('rect', { x: BX0 + 4, y: BTOP, width: BW - 8, height: 112, rx: 10 }, s); el('rect', { x: BCX - 104, y: BTOP - 21, width: 208, height: 22 }, s);
    if (!(a && a.tipo === 'invertir') && !lab.giro) { el('path', { d: MZ.forma(0) }, s); if (m.embudo) el('path', { d: 'M' + (PX - 58) + ' ' + (MZ.yTop - 72) + ' L' + PX + ' ' + (MZ.yTop - 10) + ' L' + (PX + 58) + ' ' + (MZ.yTop - 72) + ' Z', opacity: .6 }, s); }
    if (k !== 'vaso' && !(a && a.tipo === 'verter')) el('rect', { x: VX - VR, y: VTOP, width: 2 * VR, height: VH, rx: 6, opacity: .75 }, s);
    if (!lavEstado()) { el('rect', { x: LX - 59, y: APOYO - 222, width: 118, height: 222, rx: 22 }, s); el('rect', { x: LX - 29, y: APOYO - 260, width: 58, height: 40 }, s); }
    if (!m.embudo && k !== 'embudo') el('path', { d: 'M' + (EMBX - 58) + ' ' + (EMBY - 58) + ' L' + EMBX + ' ' + EMBY + ' L' + (EMBX + 58) + ' ' + (EMBY - 58) + ' Z', opacity: .55 }, s);
  }
  function dibujar() {
    vaciar(capa); vaciar(capaLupa); vaciar(capaMano); vaciar(dyn);
    var g = capa, gm = capaMano, a = lab.anim, now = performance.now(), D = drag && drag.mov ? drag : null, k = D ? D.tipo : null, m = lab.mat;
    var T = k === 'espatula' ? punta() : null, dentro = T && lab.abierto && enBoca(T);
    sombrasPared(g, k, a);
    if (dentro) espMano(g, T);   // dentro del frasco: se ve a través del vidrio topacio
    frasco(g); balanza(g);
    if (lab.vid.en === 'plato') vidrio(g, BCX, BTOP - 21);
    // espátula en reposo, delante de la balanza (o la animación de la vía de teclado)
    if (a && a.tipo === 'espatula') { var te = (now - a.t0) / a.dur, osc = Math.sin(te * Math.PI); espatula(g, BCX + 16, BTOP - 52 - (1 - osc) * 30, -34 + (a.signo < 0 ? 0 : osc * 18), te < .55 || a.signo < 0 ? a.n : 0); }
    else if (!T) espatula(g, 240, APOYO + 5, 0, 0);
    if (lab.vid.en === 'mesa') vidrio(g, 462, APOYO - 1);
    // matraz
    sombra(g, PX, 2 * MZ.rb + 26, .3);
    var cy = (MZ.yTop + APOYO) / 2;
    if (a && a.tipo === 'invertir') { var ti = (now - a.t0) / a.dur, ang = 180 * Math.sin(Math.PI * clamp(ti, 0, 1)); matraz(g, 'translate(0 ' + (-78 * Math.sin(Math.PI * clamp(ti, 0, 1))) + ') rotate(' + ang.toFixed(1) + ' ' + PX + ' ' + cy + ')', true); }
    else if (lab.giro) matraz(g, 'translate(0 ' + (-78 * Math.abs(lab.giro) / 180).toFixed(1) + ') rotate(' + lab.giro.toFixed(1) + ' ' + PX + ' ' + cy + ')', Math.abs(lab.giro) > 25);
    else matraz(g);
    if (lab.derrame > 0) el('ellipse', { cx: PX + MZ.rb + 8, cy: APOYO + 5, rx: 26, ry: 3.2, fill: '#3f9ade', opacity: .55 }, g);
    // vaso
    if (k !== 'vaso') sombra(g, VX, 2 * VR + 8, .26);
    if (a && a.tipo === 'verter') {
      var tv = clamp((now - a.t0) / a.dur, 0, 1), p = Math.min(1, tv * 5), q = Math.min(1, (1 - tv) * 5), yBoca = yBocaMat() - 12;
      var tx = PX + 34 - (VX - VR - 7), ty = yBoca - (VTOP - 2), de = a.de || { dx: 0, dy: 0 };
      var dx = tv < .2 ? de.dx + (tx - de.dx) * p : tx * q, dy = tv < .2 ? de.dy + (ty - de.dy) * p : ty * q;
      vaso(g, 'translate(' + dx.toFixed(1) + ' ' + dy.toFixed(1) + ') rotate(' + (-78 * Math.min(p, q)).toFixed(1) + ' ' + (VX - VR - 7) + ' ' + (VTOP - 2) + ')', true, tv);
      if (p >= 1 && q >= 1) { var xs = PX + 30, ys = yBoca + 2; el('path', { d: 'M' + xs + ' ' + ys + ' Q' + (PX + 8) + ' ' + (ys + 10) + ' ' + (PX + 4) + ' ' + (ys + 60), fill: 'none', stroke: '#3f9ade', 'stroke-width': 4, 'stroke-linecap': 'round', opacity: .7 }, g); }
    } else if (k === 'vaso') vaso(g, 'translate(' + (D.x - D.x0).toFixed(1) + ' ' + Math.min(0, D.y - D.y0).toFixed(1) + ')');
    else vaso(g);
    if (lab.vid.en === 'vaso') vidrio(g, VX - 30, VTOP + 11, 28);
    // embudo en reposo: de pie en la repisa (la tabla se repinta por delante del cono)
    if (!m.embudo && k !== 'embudo') { embudo(g, EMBX, EMBY); tablaRepisa(g); }
    // frasco lavador: en su sitio o en la mano
    var L = lavEstado();
    if (!L) { sombra(g, LX, 128, .28); lavador(g); }
    // tapón en reposo: boca arriba, para no manchar la mesa
    if (!m.tapon && k !== 'tapon') { el('ellipse', { cx: TAPX, cy: APOYO + 1, rx: MZ.rout + 9, ry: 2.2, fill: '#141c23', opacity: .34, filter: 'url(#fS2)' }, g); tapon(g, TAPX, APOYO - 22, true); }
    if (L) {
      g = L.mano ? gm : capa;
      lavador(g, 'translate(' + (L.x - LAV_PUNTA[0]).toFixed(1) + ' ' + (L.y - LAV_PUNTA[1]).toFixed(1) + ')' + (L.vierte ? ' rotate(-16 ' + LAV_PUNTA[0] + ' ' + LAV_PUNTA[1] + ')' : ''));
      if (L.vierte) {
        var h = lab.hold, fin = h === 'aguaVaso' ? APOYO - 8 - lab.vaso.vw * 1.02 : h === 'arrastrar' ? VTOP + 4 : m.embudo ? MZ.yTop - 34 : Math.max(nivelMat(), MZ.yTop + 10);
        el('line', { x1: L.x - 2, y1: L.y + 3, x2: L.x - 4, y2: Math.max(fin, L.y + 8), stroke: '#7fc0ee', 'stroke-width': 3, 'stroke-linecap': 'round', opacity: .85 }, g);
      }
    }
    g = capa;
    // cuentagotas: tumbado en la mesa, sobre la boca del matraz o en la mano
    if ((lab.pip || lab.gotero > now) && !m.tapon) gotero(g, PX + 1, MZ.yTop - 118, !lab.gotas.length);
    else if (k !== 'pip') gotero(el('g', { transform: 'translate(' + PIPX + ' ' + (APOYO + 6) + ') rotate(90)' }, g), 0, 0, false);
    lab.gotas.forEach(function (q) { var t = (now - q.t0) / q.dur; gotaSvg(g, PX + 1, q.y0 + (q.y1 - q.y0) * t * t); });
    // lo que se lleva en la mano va por delante
    if (k === 'vidrio') vidrio(gm, D.x, D.y + 8, 0, true);
    if (T && !dentro) espMano(gm, T);
    if (k === 'tapon') tapon(gm, D.x, D.y);
    if (k === 'embudo') embudo(gm, D.x, D.y + 14);
    if (k === 'pip') gotero(gm, D.x, D.y - 40, false);
    zonas(g);
    if (!(movil.matches && st.zona === 'pesar')) dibujarOjo();
    actualizarChip();
  }
  // Zonas que se pueden coger con el puntero (transparentes, encima del dibujo)
  function zonas(g) {
    if (drag && drag.mov) return;
    function z(k, x, y, w, h, cur) { el('rect', { x: x, y: y, width: w, height: h, fill: 'transparent', 'data-arr': k, style: 'cursor:' + (cur || 'grab') }, g); }
    var m = lab.mat, v = lab.vid, yT = MZ.yTop, ro = MZ.rout;
    z('frasco', FR - 68, APOYO - 190, 136, 190, 'pointer');
    z('lavador', LX - 62, APOYO - 300, 124, 300);
    z('vaso', VX - VR - 8, VTOP, 2 * VR + 16, VH);
    z('varilla', VX + 14, VTOP - 76, 66, 76);
    z('matraz', PX - ro - 8, yT, 2 * ro + 16, MZ.yc - yT, m.tapon ? 'grab' : 'default'); z('matraz', PX - MZ.rb, MZ.yc, 2 * MZ.rb, MZ.hb, m.tapon ? 'grab' : 'default');
    z('espatula', 195, APOYO - 5, 238, 20);
    if (v.en === 'mesa') z('vidrio', 380, APOYO - 20, 164, 28); else if (v.en === 'plato') z('vidrio', BCX - 84, BTOP - 64, 168, 50); else if (v.en === 'vaso') z('vidrio', VX - 106, VTOP - 40, 82, 62);
    if (m.tapon) z('tapon', PX - ro - 10, yT - 30, 2 * ro + 20, 34); else z('tapon', TAPX - ro - 10, APOYO - 56, 2 * ro + 20, 60);
    if (m.embudo) z('embudo', PX - 60, yT - 76, 120, 70); else z('embudo', EMBX - 60, EMBY - 62, 120, 140);
    if (lab.pip) z('pip', PX - 14, yT - 156, 30, 146, 'pointer'); else z('pip', PIPX - 106, APOYO - 4, 144, 20);
  }

  // ===== Ojo y vista ampliada del aforo =====
  function lupaC() { return movil.matches ? { x: 512, y: 184, r: 76 } : { x: 366, y: 204, r: 130 }; }
  function dibujarOjo() {
    var g = capaLupa, C = lupaC(), Z = movil.matches ? 4 : ZOOM, yo = lab.ojo, ro = MZ.rout, ri = MZ.rin, ex = PX + ro + 50, yA = MZ.yAforo;
    if (lab.giro || (lab.anim && lab.anim.tipo === 'invertir')) {   // mientras se voltea no hay nada que mirar en el cuello
      el('circle', { cx: C.x, cy: C.y, r: C.r + 7, fill: '#fff', filter: 'url(#fLupa)' }, g); el('circle', { cx: C.x, cy: C.y, r: C.r, fill: '#eef2f5', stroke: '#6f7f8c', 'stroke-width': 2.4 }, g);
      el('circle', { cx: C.x, cy: C.y, r: C.r + 7, fill: 'none', stroke: '#bcc6ce' }, g);
      if (!movil.matches) txt(g, C.x, C.y - C.r - 16, 'VISTA AMPLIADA ×5', { 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700, 'letter-spacing': 1.5, fill: '#14202b' });
      return;
    }
    el('line', { x1: ex + 6, y1: MZ.yTop + 14, x2: ex + 6, y2: MZ.yc, stroke: '#8a99a6', 'stroke-width': 1.2, 'stroke-dasharray': '2 5' }, g);
    el('line', { x1: PX + ro + 3, y1: yo, x2: ex - 17, y2: yo, stroke: '#14202b', 'stroke-width': 1.4, 'stroke-dasharray': '6 4' }, g);
    el('path', { d: 'M' + (PX + ro + 2) + ' ' + yo + ' l9 -4.5 l0 9 z', fill: '#14202b' }, g);
    var asa = el('g', { id: 'ojo', role: 'slider', tabindex: 0, 'aria-label': T('Altura del ojo'), 'aria-valuetext': T(ojoOk() ? 'A la altura del aforo' : (yo < yA ? 'Por encima del aforo' : 'Por debajo del aforo')), style: 'cursor:ns-resize' }, g);
    el('rect', { x: ex - 24, y: yo - 26, width: 60, height: 52, fill: 'transparent' }, asa);
    el('rect', { x: ex - 17, y: yo - 18, width: 46, height: 36, rx: 18, fill: '#fff', stroke: '#005a80', 'stroke-width': 2 }, asa);
    el('path', { d: 'M' + (ex - 9) + ' ' + yo + ' Q' + (ex + 6) + ' ' + (yo - 12) + ' ' + (ex + 21) + ' ' + yo + ' Q' + (ex + 6) + ' ' + (yo + 12) + ' ' + (ex - 9) + ' ' + yo + ' Z', fill: '#fff', stroke: '#14202b', 'stroke-width': 1.7 }, asa);
    el('circle', { cx: ex + 5, cy: yo, r: 5, fill: '#14202b' }, asa); el('circle', { cx: ex + 3.4, cy: yo - 1.6, r: 1.4, fill: '#fff' }, asa);
    el('path', { d: 'M' + ex + ' ' + (yo - 25) + ' l6 -7 l6 7 M' + ex + ' ' + (yo + 25) + ' l6 7 l6 -7', fill: 'none', stroke: '#005a80', 'stroke-width': 2.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, asa);
    var hz = C.r / Z, fx = PX - hz, fy = yo - hz, izq = C.x < PX;
    el('rect', { x: fx, y: fy, width: 2 * hz, height: 2 * hz, rx: 3, fill: 'none', stroke: '#2a3742', 'stroke-width': 1.3 }, g);
    var a1 = izq ? -.5 : Math.PI - 1.1, a2 = izq ? .62 : Math.PI - .2, qx = izq ? fx : fx + 2 * hz;
    el('line', { x1: qx, y1: fy, x2: C.x + C.r * Math.cos(a1), y2: C.y + C.r * Math.sin(a1), stroke: '#2a3742', 'stroke-width': 1 }, g);
    el('line', { x1: qx, y1: fy + 2 * hz, x2: C.x + C.r * Math.cos(a2), y2: C.y + C.r * Math.sin(a2), stroke: '#2a3742', 'stroke-width': 1 }, g);
    el('circle', { cx: C.x, cy: C.y, r: C.r + 7, fill: '#fff', filter: 'url(#fLupa)' }, g);
    var cp = el('clipPath', { id: 'cL' }, dyn); el('circle', { cx: C.x, cy: C.y, r: C.r }, cp);
    var v = el('g', { 'clip-path': 'url(#cL)' }, g), X = function (x) { return C.x + (x - PX) * Z; }, Y = function (y) { return C.y + (y - yo) * Z; };
    el('rect', { x: C.x - C.r, y: C.y - C.r, width: 2 * C.r, height: 2 * C.r, fill: '#eef2f5' }, v);
    el('rect', { x: X(PX - ri), y: C.y - C.r, width: 2 * ri * Z, height: 2 * C.r, fill: '#f7fafc' }, v);
    // disolución bajo el menisco
    var m = lab.mat, yn = nivelMat();
    if (m.vol > 0.05 && Y(yn) < C.y + C.r + 20) {
      var cpn = el('clipPath', { id: 'cLn' }, dyn); el('rect', { x: X(PX - ri), y: C.y - C.r, width: 2 * ri * Z, height: 2 * C.r }, cpn);
      var gi = el('g', { 'clip-path': 'url(#cLn)' }, v), col = coloresMatraz();
      if (yn < MZ.yc) menisco(gi, X, Y, yn, ri, Z, 'gMenL', function (d) { var p = d + 'L' + X(PX + ri) + ' ' + (C.y + C.r) + ' L' + X(PX - ri) + ' ' + (C.y + C.r) + ' Z'; el('path', { d: p, fill: '#cfe6f6', opacity: .45 }, gi); el('path', { d: p, fill: '#2f8fdc', opacity: col.arriba }, gi); });
    }
    lab.gotas.forEach(function (q) { var t = (performance.now() - q.t0) / q.dur, y = Y(q.y0 + (q.y1 - q.y0) * t * t); el('ellipse', { cx: C.x + 4, cy: y, rx: 9, ry: 12, fill: '#6db6ea', stroke: '#2f76b4', opacity: .9 }, v); });
    // paredes de vidrio
    [[PX - ro, 1], [PX + ri, -1]].forEach(function (q) {
      el('rect', { x: X(q[0]), y: C.y - C.r, width: (ro - ri) * Z, height: 2 * C.r, fill: '#b9cddb' }, v);
      el('rect', { x: q[1] > 0 ? X(q[0]) : X(q[0]) + (ro - ri) * Z - 4, y: C.y - C.r, width: 4, height: 2 * C.r, fill: '#55748a' }, v);
      el('rect', { x: q[1] > 0 ? X(q[0]) + 6 : X(q[0]) + 3, y: C.y - C.r, width: 3.5, height: 2 * C.r, fill: '#fff', opacity: .85 }, v);
    });
    // aforo: anillo grabado. A su altura se ve como una línea; desde arriba o abajo, como un óvalo.
    var s = (yA - yo) * ro / DIST_OJO * Z, ya = Y(yA), rx = ro * Z;
    if (Math.abs(s) < 1.2) el('line', { x1: X(PX - ro), y1: ya, x2: X(PX + ro), y2: ya, stroke: '#14305c', 'stroke-width': 3.2 }, v);
    else {
      var ry = Math.abs(s), del = s > 0 ? 1 : 0;   // con el ojo por encima, la parte delantera queda abajo
      el('path', { d: 'M' + (C.x - rx) + ' ' + ya + ' A' + rx + ' ' + ry + ' 0 0 ' + (1 - del) + ' ' + (C.x + rx) + ' ' + ya, fill: 'none', stroke: '#14305c', 'stroke-width': 2, opacity: .45 }, v);
      el('path', { d: 'M' + (C.x - rx) + ' ' + ya + ' A' + rx + ' ' + ry + ' 0 0 ' + del + ' ' + (C.x + rx) + ' ' + ya, fill: 'none', stroke: '#14305c', 'stroke-width': 3.2 }, v);
    }
    if (Math.abs(ya - C.y) < C.r - 14) txt(v, X(PX + ri) - 8, ya - 10 - Math.abs(s), 'aforo', { 'font-size': 15, 'font-weight': 700, 'text-anchor': 'end', fill: '#14305c' });
    el('path', { d: 'M' + (C.x + C.r) + ' ' + C.y + ' l-22 0 M' + (C.x + C.r - 26) + ' ' + C.y + ' l10 -5.5 l0 11 z', stroke: '#14202b', 'stroke-width': 2.2, fill: '#14202b' }, v);
    el('circle', { cx: C.x, cy: C.y, r: C.r, fill: 'none', stroke: '#6f7f8c', 'stroke-width': 2.4 }, g);
    el('circle', { cx: C.x, cy: C.y, r: C.r + 7, fill: 'none', stroke: '#bcc6ce' }, g);
    el('path', { d: 'M' + (C.x - C.r * .78) + ' ' + (C.y - C.r * .5) + ' A' + (C.r - 9) + ' ' + (C.r - 9) + ' 0 0 1 ' + (C.x - C.r * .2) + ' ' + (C.y - C.r + 12), fill: 'none', stroke: '#fff', 'stroke-width': 3, opacity: .75, 'stroke-linecap': 'round' }, g);
    if (!movil.matches) txt(g, C.x, C.y - C.r - 16, 'VISTA AMPLIADA ×5', { 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700, 'letter-spacing': 1.5, fill: '#14202b' });
  }
  var chip = $('#chip');
  function actualizarChip() {
    var s = null, mal = false;
    if (lab.mat.tapon && lab.mat.inv > 0 && lab.mat.inv < 10) s = T('Invertido {n} de 10', { n: lab.mat.inv });
    else if (lab.mat.inv >= 10) s = 'Disolución homogénea';
    else if (enCuello() && !lab.mat.tapon) {
      if (exceso() > GOTA * .6) { s = 'Te has pasado del aforo'; mal = true; }
      else if (ojoOk()) s = 'Ves el aforo como una sola línea';
      else { s = 'Ves el aforo como un óvalo: mueve el ojo'; mal = true; }
    } else if (lab.vid.en === 'plato' && lab.bal.on) s = 'Balanza estable';
    chip.hidden = !s; if (s) { chip.textContent = (mal ? '! ' : '✓ ') + T(s); chip.classList.toggle('mal', mal); }
  }

  // ===== Técnico y avisos =====
  var vivo = $('#vivo');
  function anunciar(s) { vivo.textContent = ''; setTimeout(function () { vivo.textContent = s; }, 30); }
  function tecnico(tipo, s, v) { if (!cu) return; cu.tecnico = { tipo: tipo, s: T(s, v) }; }
  function aviso(tipo, s, v) { s = T(s, v); if (st.nivel === 'guiada') { cu.tecnico = { tipo: tipo, s: s }; pintarCuaderno(); } else { cu.tecnico = { tipo: tipo, s: s }; pintarCuaderno(); } anunciar(s); }

  // ===== Acciones del banco =====
  function ponerEpi() { lab.epi = !lab.epi; if (lab.epi) aviso('bien', 'Gafas y guantes puestos. El sulfato de cobre(II) es nocivo e irrita los ojos.'); todo(); }
  function teclaBalanza(t) {
    if (t === 'on') { lab.bal.on = !lab.bal.on; lab.bal.tara = lab.bal.on ? masaPlato() : 0; }
    else if (lab.bal.on) { lab.bal.tara = masaPlato(); if (lab.vid.en === 'plato' && st.nivel === 'guiada' && pasoActual() === 1) aviso('bien', 'Tarado: la balanza marca 0,00 g con el vidrio encima. Lo que añadas ahora es solo soluto.'); }
    todo();
  }
  function accionFrasco() {
    if (!lab.abierto && !lab.epi) {
      if (st.nivel === 'guiada') { aviso('mal', 'Antes de abrir el frasco, ponte las gafas y los guantes. Mira los pictogramas de la etiqueta.'); return; }
      lab.sinEpi = true;
    }
    lab.abierto = !lab.abierto; todo();
  }
  function volcar() {   // el vidrio de reloj llega al vaso: caen los cristales, pero no todos
    var v = lab.vid;
    if (v.ms > 0.004 && lab.vertidos === 0 && lab.vaso.ms === 0) {
      lab.pesada = lab.ultLect; lab.masaReal = v.ms;
      var pegado = v.ms * (0.02 + 0.02 * azar());
      lab.vaso.ms += v.ms - pegado; lab.vaso.dis = 0; v.ms = pegado;
      aviso('info', 'Has volcado los cristales en el vaso. Mira el vidrio de reloj: ¿ha pasado todo?');
    }
  }
  function lavarVidrio() {   // el chorro arrastra lo que quedaba pegado
    var v = lab.vid; if (v.ms <= 0) return;
    lab.vaso.dis = (lab.vaso.ms * lab.vaso.dis) / (lab.vaso.ms + v.ms); lab.vaso.ms += v.ms; v.ms = 0; v.mojado = true;
    aviso('bien', 'El agua ha arrastrado al vaso los cristales que quedaban en el vidrio de reloj. Ahora sí está todo el soluto.');
  }
  function accionVidrio() {   // vía de teclado
    var v = lab.vid, pasado = lab.vaso.ms > 0 || lab.vertidos > 0;
    if (v.en === 'mesa') v.en = 'plato';
    else if (v.en === 'plato' && v.ms > 0.004 && !pasado) { lab.ultLect = lab.bal.on ? lectura() : null; v.en = 'vaso'; volcar(); }
    else v.en = 'mesa';
    todo();
  }
  function depositar(a) {   // de la espátula al vidrio de reloj
    var v = lab.vid, e = lab.esp;
    v.ms = Math.round((v.ms + a) * 100) / 100; e.carga = Math.max(0, Math.round((e.carga - a) * 100) / 100);
    if (!lab.bal.on && !lab.avisoOff) { lab.avisoOff = true; aviso('mal', 'La balanza está apagada: pulsa ON.'); }
  }
  function aResiduos(a) {
    if (a <= 0) return; lab.residuo += a;
    if (st.nivel === 'guiada' && !lab.avisoResiduo) { lab.avisoResiduo = true; aviso('info', 'Lo que sobra en la espátula va al recipiente de residuos, nunca de vuelta al frasco: lo contaminaría.'); }
  }
  function anadir(tipo) {
    var v = lab.vid, a;
    if (v.en !== 'plato') { aviso('mal', 'Pon primero el vidrio de reloj en la balanza: el soluto no se pesa sobre el plato.'); return; }
    if (tipo !== 'quitar' && !lab.abierto) { aviso('mal', 'El frasco de reactivo está cerrado.'); return; }
    if (lab.vaso.ms > 0 || lab.vertidos > 0) { aviso('mal', 'Ya has pasado el soluto al vaso. Si necesitas repetir, empieza de nuevo con ↺.'); return; }
    if (tipo === 'cuch') a = 0.28 + 0.24 * azar(); else if (tipo === 'pizca') a = 0.02 + 0.05 * azar(); else if (tipo === 'cristal') a = 0.01; else a = -Math.min(v.ms, 0.02 + 0.04 * azar());
    if (tipo === 'quitar' && v.ms <= 0) return;
    v.ms = Math.max(0, Math.round((v.ms + a) * 100) / 100);
    if (a < 0) { lab.residuo += -a; if (st.nivel === 'guiada' && !lab.avisoResiduo) { lab.avisoResiduo = true; aviso('info', 'Lo que retiras va al recipiente de residuos, nunca de vuelta al frasco: lo contaminaría.'); } }
    lab.anim = { tipo: 'espatula', t0: performance.now(), dur: 420, n: tipo === 'cuch' ? 22 : tipo === 'pizca' ? 6 : 2, signo: a < 0 ? -1 : 1 };
    if (!lab.bal.on && !lab.avisoOff) { lab.avisoOff = true; aviso('mal', 'La balanza está apagada: pulsa ON.'); }
    todo(); despertar();
  }
  function verter(de) {
    var v = lab.vaso, m = lab.mat;
    if (lab.anim) return;
    if (v.vw < 0.5 && v.ms <= 0) return;
    if (m.tapon) { aviso('mal', 'El matraz está tapado.'); return; }
    if (v.vw < 0.5) { aviso('mal', 'En el vaso no hay líquido que verter. Añade agua con el frasco lavador.'); return; }
    var esEnjuague = lab.vertidos > 0;
    lab.anim = { tipo: 'verter', t0: performance.now(), dur: 1500, de: de, fin: function () {
      var dis = v.ms * v.dis, sol = v.ms - dis, frac = clamp(1 - PELICULA / v.vw, 0, 1), agua = v.vw * frac, soluto = dis * frac;
      if (!m.embudo) { lab.derrame += soluto * .06; soluto *= .94; agua *= .94; aviso('mal', 'Sin embudo, parte de la disolución ha caído fuera del matraz. Ese soluto ya no está en tu disolución.'); }
      var antes = m.vol; m.vol = Math.min(MZ.Vmax, m.vol + agua); m.ms += soluto;
      m.mix = antes < 0.5 ? 1 : .5;
      v.vw -= v.vw * frac; v.ms = sol + dis * (1 - frac); v.dis = v.ms > 0 ? dis * (1 - frac) / v.ms : 0;
      lab.vertidos++; if (esEnjuague) lab.enjuagues++;
      if (st.nivel === 'guiada' && m.embudo) {
        if (sol > 0.01) aviso('mal', 'Quedan cristales sin disolver en el vaso. Añade un poco de agua, remueve y vuelve a verter.');
        else if (lab.enjuagues === 0) aviso('info', 'En el vaso quedan gotas azules: ahí hay soluto. Enjuaga con un poco de agua y viértelo también (tres veces).');
        else if (lab.enjuagues < 3) aviso('info', 'Enjuague {n} de 3. Cada enjuague arrastra la mayor parte de lo que quedaba.', { n: lab.enjuagues });
        else if (lab.enjuagues === 3) aviso('bien', 'Tres enjuagues: en el vaso ya no queda soluto que se note. Ahora añade agua al matraz hasta cerca del aforo.');
      }
      comprobarPasado();
    } };
    despertar();
  }
  function comprobarPasado() {
    var m = lab.mat;
    if (!m.pasado && exceso() > GOTA * 1.5) {
      m.pasado = true;
      aviso('mal', (exceso() >= 1 ? 'Te has pasado del aforo: {q} mL de más ({p} %). No se puede quitar agua, porque saldría también soluto.' : 'Te has pasado del aforo: {q} gotas de más ({p} %). No se puede quitar agua, porque saldría también soluto.'), { q: exceso() >= 1 ? coma(exceso(), 1) : gotasExceso(), p: coma(exceso() / MZ.V * 100, 2) });
      if (st.nivel === 'guiada') { cu.tecnico.s += ' ' + T('En el laboratorio hay que repetir: pulsa ↺.'); pintarCuaderno(); }
    }
  }
  function accionEmbudo() { var m = lab.mat; if (m.tapon) { aviso('mal', 'Quita antes el tapón.'); return; } m.embudo = !m.embudo; if (m.embudo) lab.pip = false; todo(); }
  function accionTapar() {
    var m = lab.mat;
    if (m.tapon) { m.tapon = false; todo(); return; }
    if (m.embudo) { aviso('mal', 'Quita el embudo antes de tapar.'); return; }
    if (st.nivel === 'guiada') {
      if (m.vol < 1) { aviso('mal', 'El matraz está vacío.'); return; }
      if (exceso() < -GOTA * 1.5) { aviso('mal', enCuello() ? 'Todavía no: el fondo del menisco no toca el aforo. Faltan unas {n} gotas.' : 'Todavía no: el fondo del menisco no toca el aforo. Añade agua hasta el cuello y después gota a gota.', { n: -gotasExceso() }); return; }
      if (m.pasado) { aviso('mal', 'Te has pasado del aforo y la disolución está más diluida de lo pedido. Hay que repetir: pulsa ↺.'); return; }
      m.enrasado = true; aviso('bien', 'Enrasado: el fondo del menisco toca el aforo. Tapa puesta. Ahora invierte el matraz diez veces.');
    }
    m.tapon = true; lab.pip = false; todo();
  }
  function invertir() {
    var m = lab.mat;
    if (lab.anim) return;
    if (!m.tapon) { aviso('mal', 'Sin tapón se derramaría todo. Tapa primero el matraz.'); return; }
    lab.anim = { tipo: 'invertir', t0: performance.now(), dur: 900, fin: contarInversion };
    despertar();
  }
  function contarInversion() {
    var m = lab.mat;
    if (!(st.nivel === 'guiada' ? m.enrasado : m.vol > 1)) return;   // voltear el matraz vacío o sin enrasar no cuenta
    m.inv++; m.mix = 1 - (1 - m.mix) * .55; if (m.inv >= 10) m.mix = 1;
    if (st.nivel === 'guiada') { if (m.inv === 1) aviso('info', 'Mira el color: abajo es más intenso que arriba. Recién enrasada, la disolución no es homogénea.'); else if (m.inv === 10) aviso('bien', 'Diez inversiones: el color es igual en todo el matraz. Calcula la concentración que has conseguido.'); }
  }
  function soltarGota() {
    var m = lab.mat, now = performance.now();
    if (m.tapon) { aviso('mal', 'El matraz está tapado.'); return; }
    if (m.embudo) { aviso('mal', 'Para enrasar gota a gota, quita el embudo: las gotas se quedarían en él.'); return; }
    lab.gotero = now + 1400;
    var y0 = MZ.yTop - 8, y1 = Math.max(nivelMat(), MZ.yTop + 6);
    lab.gotas.push({ t0: now, dur: 120 + Math.sqrt(Math.max(0, y1 - y0)) * 22, y0: y0, y1: y1 });
    despertar();
  }

  // ===== Mandos =====
  var barra = $('#mandos'), B = {};
  var GRUPOS = [
    { id: 'reactivo', cx: FR, fila: 0, zona: 'pesar', bot: [['frasco', 'Abrir frasco']] },
    { id: 'bal1', cx: BCX, fila: 0, zona: 'pesar', bot: [['cuch', '+ Cucharada'], ['pizca', '+ Pizca'], ['cristal', '+ Cristal'], ['quitar', '− Pizca']] },
    { id: 'bal2', cx: BCX, fila: 1, zona: 'pesar', bot: [['vidrio', 'Vidrio a la balanza'], ['arrastrar', 'Arrastrar con agua', true]] },
    { id: 'vaso', cx: VX, fila: 0, zona: 'matraz', bot: [['remover', 'Remover', true], ['verter', 'Verter']] },
    { id: 'matraz', cx: 598, fila: 1, zona: 'matraz', bot: [['embudo', 'Embudo'], ['tapar', 'Tapón'], ['invertir', 'Invertir']] },
    { id: 'lav', cx: 828, fila: 1, zona: 'matraz', rot: 'Agua:', bot: [['aguaVaso', 'Vaso', true], ['aguaMatraz', 'Matraz', true], ['gota', 'Gota', true]] }
  ];
  function crearMandos() {
    barra.innerHTML = '';
    GRUPOS.forEach(function (G) {
      var d = document.createElement('div'); d.className = 'mandos'; d.id = 'g-' + G.id; G.nodo = d;
      if (G.rot) { var s = document.createElement('span'); s.textContent = T(G.rot); s.style.cssText = 'align-self:center;font-weight:650;color:#14202b'; d.appendChild(s); }
      G.bot.forEach(function (b) {
        var n = document.createElement('button'); n.className = 'bot'; n.id = 'b-' + b[0]; n.textContent = T(b[1]); d.appendChild(n); B[b[0]] = n;
        if (b[2]) {
          var ini = function (ev) { if (ev.type === 'keydown' && ev.key !== ' ' && ev.key !== 'Enter') return; if (ev.repeat) { ev.preventDefault(); return; } ev.preventDefault(); if (n.disabled) return; empezarHold(b[0]); n.classList.add('pulsado'); };
          var fin = function () { if (lab.hold === b[0]) terminarHold(); n.classList.remove('pulsado'); };
          n.addEventListener('pointerdown', function (ev) { try { n.setPointerCapture(ev.pointerId); } catch (e) { } ini(ev); });
          n.addEventListener('pointerup', fin); n.addEventListener('pointercancel', fin); n.addEventListener('lostpointercapture', fin);
          n.addEventListener('keydown', ini); n.addEventListener('keyup', fin); n.addEventListener('blur', fin);
        }
      });
      barra.appendChild(d);
    });
    B.frasco.onclick = accionFrasco; B.vidrio.onclick = accionVidrio;
    B.cuch.onclick = function () { anadir('cuch'); }; B.pizca.onclick = function () { anadir('pizca'); }; B.cristal.onclick = function () { anadir('cristal'); }; B.quitar.onclick = function () { anadir('quitar'); };
    B.verter.onclick = function () { verter(); }; B.embudo.onclick = accionEmbudo; B.tapar.onclick = accionTapar; B.invertir.onclick = invertir;
  }
  function pintarMandos() {
    var v = lab.vid, pasado = lab.vaso.ms > 0 || lab.vertidos > 0;
    B.frasco.textContent = T(lab.abierto ? 'Cerrar frasco' : 'Abrir frasco');
    B.vidrio.textContent = T(v.en === 'mesa' ? 'Vidrio a la balanza' : (v.en === 'plato' && v.ms > 0.004 && !pasado ? 'Volcar en el vaso' : 'Retirar el vidrio'));
    B.frasco.classList.toggle('lleno', false);
    B.arrastrar.hidden = !(v.en === 'vaso' && v.ms > 0.004);
    ['cuch', 'pizca', 'cristal', 'quitar'].forEach(function (k) { B[k].disabled = v.en !== 'plato' || pasado || (k !== 'quitar' && !lab.abierto); });
    B.embudo.classList.toggle('lleno', lab.mat.embudo); B.embudo.setAttribute('aria-pressed', lab.mat.embudo);
    B.tapar.classList.toggle('lleno', lab.mat.tapon); B.tapar.setAttribute('aria-pressed', lab.mat.tapon);
    B.invertir.disabled = !lab.mat.tapon;
    B.verter.disabled = lab.vaso.vw < 0.5;
    B.remover.disabled = lab.vaso.vw < 0.5;
    var epi = $('#b-epi'); epi.setAttribute('aria-pressed', lab.epi); epi.setAttribute('aria-label', T(lab.epi ? 'Gafas y guantes puestos. Quitar' : 'Ponerme gafas y guantes'));
    epi.innerHTML = '<svg width="26" height="16" viewBox="0 0 26 16" aria-hidden="true"><path d="M2 5 Q2 2 5 2 L21 2 Q24 2 24 5 L23 10 Q22.5 13 19.5 13 L16.5 13 Q14.5 13 14 10.5 Q13 9 12 10.5 Q11.5 13 9.5 13 L6.5 13 Q3.5 13 3 10 Z" fill="' + (lab.epi ? '#dcefe4' : '#e4f1f7') + '" stroke="currentColor" stroke-width="1.6"/></svg>' + T(lab.epi ? '✓ Gafas y guantes' : 'Gafas y guantes');
    colocarMandos();
  }
  function colocarMandos() {
    var m = movil.matches;
    GRUPOS.forEach(function (G) {
      if (m) { G.nodo.style.left = ''; G.nodo.style.top = ''; G.nodo.hidden = G.zona !== st.zona; return; }
      G.nodo.hidden = false;
      var r = svg.getBoundingClientRect(), br = barra.getBoundingClientRect(), k = Math.min(r.width / W, r.height / H);
      var ox = r.left + (r.width - W * k) / 2 - br.left, oy = r.top + (r.height - H * k) / 2 - br.top;
      G.nodo.style.left = (ox + G.cx * k) + 'px'; G.nodo.style.top = (oy + (CANTO + 62 + G.fila * 32) * k - (1 - k) * 0) + 'px';
      G.nodo.style.transform = 'translateX(-50%) scale(' + Math.min(1, Math.max(.72, k)).toFixed(3) + ')'; G.nodo.style.transformOrigin = '50% 0';
    });
  }

  // ===== Acciones mantenidas y bucle =====
  function empezarHold(k) {
    var m = lab.mat;
    if (k === 'gota') { lab.hold = 'gota'; lab.tGota = 0; soltarGota(); despertar(); return; }
    if (k === 'aguaMatraz') { if (m.tapon) { aviso('mal', 'El matraz está tapado.'); return; } }
    if (k === 'remover' && lab.vaso.vw < 0.5) return;
    lab.hold = k; lab.tAgua = 0; lab.tArr = 0; despertar();
  }
  function terminarHold() {
    var k = lab.hold; lab.hold = null;
    if (k === 'aguaMatraz') comprobarPasado();
    if (k === 'aguaVaso' || k === 'arrastrar') {
      var total = lab.vaso.vw + lab.mat.vol;
      if (total > MZ.V * .85) aviso('mal', lab.vaso.ms > 0 || lab.vertidos > 0 ? 'Te has pasado de agua en el vaso: con lo que hay ya no caben los enjuagues sin pasar del aforo. No se puede tirar, porque se iría soluto con ella. Hay que empezar de nuevo: pulsa ↺.' : 'Te has pasado de agua en el vaso: con lo que hay ya no caben los enjuagues sin pasar del aforo. Hay que empezar de nuevo: pulsa ↺.');
      else if (st.nivel === 'guiada' && lab.vertidos === 0 && lab.vaso.vw > MZ.V * .6) aviso('mal', 'Mucha agua para disolver: con los enjuagues te pasarás del aforo. Lo normal es menos de la mitad del volumen del matraz. Si quieres hacerlo bien, empieza de nuevo con ↺.');
    }
    todo();
  }
  var despierto = false, tPrev = 0;
  function despertar() { if (!despierto) { despierto = true; tPrev = performance.now(); requestAnimationFrame(bucle); } }
  function bucle(t) {
    var dt = Math.min(.05, (t - tPrev) / 1000); tPrev = t;
    var v = lab.vaso, m = lab.mat, activo = false, h = lab.hold;
    if (h === 'arrastrar') { lab.tArr += dt; if (lab.tArr > .45 && lab.vid.ms > 0) lavarVidrio(); }
    if (h === 'aguaVaso' || h === 'arrastrar') { var q = (h === 'arrastrar' ? 5 : 9) * dt; v.vw += q; lab.lav -= q; if (v.vw > 118) { v.vw = 118; if (!lab.vasoLleno) { lab.vasoLleno = true; aviso('mal', 'El vaso está lleno.'); } } activo = true; }
    if (h === 'aguaMatraz') { var c = MZ.V / (enCuello() ? 60 : 14) * dt,   // en el cuello se aprieta menos el frasco
      antes = m.vol; m.vol = Math.min(MZ.Vmax, m.vol + c); lab.lav -= c; if (antes > 0.5 && m.ms > 0) m.mix *= Math.pow(antes / m.vol, .8); activo = true; }
    if (h === 'gota') { lab.tGota += dt; if (lab.tGota > .42) { lab.tGota = 0; soltarGota(); } activo = true; }
    if (h === 'remover' && !(drag && drag.tipo === 'varilla')) lab.agita = 1;
    // disolución en el vaso
    if (v.ms > 0 && v.vw > 0.5 && v.dis < 1) {
      var cap = Math.min(v.ms, v.vw * REACTIVO.solub), dis = v.ms * v.dis, vel = .02 + lab.agita * (.9 + v.vw * .02);
      if (dis < cap) { v.dis = Math.min(cap, dis + vel * dt) / v.ms; activo = true; if (v.dis >= .999) { v.dis = 1; if (st.nivel === 'guiada' && lab.vertidos === 0) { if (lab.vid.ms > 0.004) aviso('mal', 'En el vaso ya está disuelto, pero en el vidrio de reloj quedan cristales: son soluto que has pesado. Llévalo al vaso y apunta el chorro del frasco lavador hacia él.'); else aviso('bien', 'Disuelto: no queda ningún cristal. Destapa el matraz, coloca el embudo y vierte.'); } else pintarCuaderno(); } }
    }
    if (lab.agita > 0) { lab.agita = Math.max(0, lab.agita - dt * 1.4); activo = true; }
    if (h === 'remover' || (drag && drag.mov)) activo = true;
    // gotas que caen
    for (var i = lab.gotas.length - 1; i >= 0; i--) {
      var g = lab.gotas[i];
      if (t - g.t0 >= g.dur) { lab.gotas.splice(i, 1); m.vol = Math.min(MZ.Vmax, m.vol + GOTA); lab.lav -= GOTA; comprobarPasado(); if (!lab.gotas.length) { pintarCuaderno(); pintarMandos(); } }
      activo = true;
    }
    if (lab.gotero > t) activo = true;
    if (lab.anim) { if (t - lab.anim.t0 >= lab.anim.dur) { var f = lab.anim.fin; lab.anim = null; if (f) f(); todo(); } activo = true; }
    dibujar();
    if (activo) requestAnimationFrame(bucle); else { despierto = false; }
  }

  // ===== Puntero y teclado sobre el banco =====
  function punto(ev) { var p = svg.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); }
  var arrastraOjo = false;
  function moverOjo(y) { lab.ojo = clamp(y, MZ.yTop + 12, MZ.yc - 4); if (Math.abs(lab.ojo - MZ.yAforo) < 2.2) lab.ojo = MZ.yAforo; dibujar(); }
  function unaVez(tipo, s) { if (drag && !drag.avisado) { drag.avisado = true; aviso(tipo, s); } }
  function objetivoLav(T) {   // ¿sobre qué está la punta del frasco lavador?
    var m = lab.mat, v = lab.vid;
    if (Math.abs(T.x - VX) < VR - 6 && T.y > VTOP - 170 && T.y < VTOP + 12) return v.en === 'vaso' && v.ms > 0.004 && T.x < VX - 2 ? 'arrastrar' : 'aguaVaso';
    var yb = yBocaMat(), ancho = m.embudo ? 50 : MZ.rout + 6;
    if (Math.abs(T.x - PX) < ancho && T.y > yb - 150 && T.y < yb + 8) { if (m.tapon) { unaVez('mal', 'El matraz está tapado.'); return null; } return 'aguaMatraz'; }
    return null;
  }
  function moverEspatula() {
    var e = lab.esp, v = lab.vid, T = punta(), pasado = lab.vaso.ms > 0 || lab.vertidos > 0;
    if (!lab.abierto && Math.abs(T.x - FR) < 50 && T.y > APOYO - 188 && T.y < APOYO - 120) unaVez('mal', lab.epi || st.nivel !== 'guiada' ? 'El frasco está cerrado: tócalo para abrirlo.' : 'El frasco está cerrado. Antes de abrirlo, ponte las gafas y los guantes.');
    if (lab.abierto && enBoca(T)) {
      if (!e.dentro) {
        e.dentro = true; e.prof = 0;
        if (e.carga > 0 && e.origen === 'vidrio') { lab.devuelto = true; aviso('mal', 'Has devuelto soluto al frasco. Lo que ha salido no vuelve: puede contaminar todo el reactivo. Lo que sobra va al recipiente de residuos.'); }
        e.carga = 0;
      }
      e.prof = Math.max(e.prof, T.y - YSOL);
      return;
    }
    if (e.dentro) {
      e.dentro = false;
      if (e.prof > 0) { e.carga = Math.max(.01, Math.round(.5 * Math.pow(Math.min(e.prof, 44) / 40, 1.5) * (.85 + .3 * azar()) * 100) / 100); e.origen = 'frasco'; }
    }
    var sobre = Math.abs(T.x - BCX) < 76 && T.y > BTOP - 130 && T.y < BTOP - 6;
    if (!sobre) { e.enMonton = false; e.acc = 0; return; }
    if (v.en !== 'plato') { if (e.carga > 0) unaVez('mal', 'Pon primero el vidrio de reloj en la balanza: el soluto no se pesa sobre el plato.'); return; }
    if (pasado) { if (e.carga > 0) unaVez('mal', 'Ya has pasado el soluto al vaso. Si necesitas repetir, empieza de nuevo con ↺.'); return; }
    var yToca = BTOP - 34 - clamp(6 * Math.sqrt(v.ms), 0, 22);
    if (T.y > yToca) {
      if (!e.enMonton) {
        e.enMonton = true;
        if (e.carga > 0) depositar(e.carga);
        else if (v.ms > 0.004) { var a = Math.min(v.ms, Math.round((.02 + .04 * azar()) * 100) / 100); v.ms = Math.round((v.ms - a) * 100) / 100; e.carga = a; e.origen = 'vidrio'; }
      }
    } else {
      if (T.y < yToca - 14) e.enMonton = false;
      var dx = drag.x - drag.px;
      if (e.carga > 0 && dx) {   // golpecitos: cada vaivén suelta un cristal
        var sg = dx > 0 ? 1 : -1;
        if (sg !== e.dir) { if (e.dir && Math.abs(e.acc) > 3) depositar(Math.min(e.carga, .01)); e.acc = 0; e.dir = sg; }
        e.acc += dx;
      }
    }
  }
  function girar() {
    var ang = clamp((drag.x - drag.x0) * 1.5, -180, 180), a = Math.abs(ang); lab.giro = ang;
    if (a >= 165) drag.arriba = true;
    else if (a <= 25 && drag.arriba) { drag.arriba = false; contarInversion(); pintarCuaderno(); }
  }
  function empezarArr(k) {
    var v = lab.vid, m = lab.mat;
    if (k === 'vidrio') { if (v.en === 'plato') lab.ultLect = lab.bal.on ? lectura() : null; v.en = 'mano'; }
    else if (k === 'tapon') { m.tapon = false; lab.giro = 0; }
    else if (k === 'embudo') m.embudo = false;
    else if (k === 'pip') { clearTimeout(drag.reloj); if (lab.hold === 'gota') terminarHold(); lab.pip = false; }
    else if (k === 'matraz' && !m.tapon) { if (m.vol > 1) aviso('mal', 'Sin tapón se derramaría todo. Tapa primero el matraz.'); drag = null; return; }
    else if (k === 'espatula') { var e = lab.esp; e.carga = 0; e.dentro = false; e.enMonton = false; e.dir = 0; e.acc = 0; }
    pintarMandos();
  }
  function finArr() {
    if (!drag) return;
    var d = drag, k = d.tipo, v = lab.vid, m = lab.mat, e = lab.esp, cerca = d.y < MZ.yc + 30;
    drag = null; clearTimeout(d.reloj);
    if (!d.mov) {
      if (k === 'frasco') { accionFrasco(); return; }
      if (k === 'pip' && lab.pip) { if (lab.hold === 'gota') terminarHold(); else soltarGota(); }
      todo(); return;
    }
    if (k === 'espatula') {
      var T = { x: d.x - 30, y: d.y + 52 };
      if (e.carga > 0 && !e.dentro) {
        if (v.en === 'plato' && Math.abs(T.x - BCX) < 76 && T.y > BTOP - 130 && T.y < BTOP - 6 && lab.vaso.ms === 0 && lab.vertidos === 0) depositar(e.carga);
        else aResiduos(e.carga);
      }
      e.carga = 0; e.dentro = false; e.enMonton = false;
    } else if (k === 'vidrio') {
      if (Math.abs(d.x - BCX) < 125 && d.y > BTOP - 160 && d.y < APOYO - 60) v.en = 'plato';
      else if (Math.abs(d.x - VX) < 88 && d.y > VTOP - 160 && d.y < VTOP + 90) { v.en = 'vaso'; volcar(); }
      else v.en = 'mesa';
    } else if (k === 'lavador') { if (lab.hold) { terminarHold(); return; } }
    else if (k === 'varilla') lab.hold = null;
    else if (k === 'vaso') { var dx = d.x - d.x0, dy = Math.min(0, d.y - d.y0); if (Math.abs(VX - VR - 7 + dx - (PX + 34)) < 100 && dy < -25) verter({ dx: dx, dy: dy }); }
    else if (k === 'embudo') { if (Math.abs(d.x - PX) < 78 && cerca) { if (m.tapon) aviso('mal', 'Quita antes el tapón.'); else { m.embudo = true; lab.pip = false; } } }
    else if (k === 'tapon') { if (Math.abs(d.x - PX) < 66 && cerca) accionTapar(); }
    else if (k === 'pip') { if (Math.abs(d.x - PX) < 52 && cerca) { if (m.tapon) aviso('mal', 'El matraz está tapado.'); else if (m.embudo) aviso('mal', 'Para enrasar gota a gota, quita el embudo: las gotas se quedarían en él.'); else lab.pip = true; } }
    else if (k === 'matraz') { if (d.arriba) contarInversion(); lab.giro = 0; }
    todo();
  }
  svg.addEventListener('pointerdown', function (ev) {
    var t = ev.target.closest('[data-tecla]'); if (t) { teclaBalanza(t.getAttribute('data-tecla')); return; }
    if (ev.target.closest('#ojo')) { arrastraOjo = true; try { svg.setPointerCapture(ev.pointerId); } catch (e) { } ev.preventDefault(); return; }
    var h = ev.target.closest('[data-arr]');
    if (!h && movil.matches && !drag) { pan = { cx: ev.clientX, x0: vistaX, mov: false }; cancelAnimationFrame(animVista); return; }
    if (!h || lab.anim || drag) return;
    var p = punto(ev), k = h.getAttribute('data-arr');
    drag = { tipo: k, x0: p.x, y0: p.y, x: p.x, y: p.y, px: p.x, mov: false };
    try { svg.setPointerCapture(ev.pointerId); } catch (e) { }
    ev.preventDefault();
    if (k === 'pip' && lab.pip) drag.reloj = setTimeout(function () { if (drag && drag.tipo === 'pip' && !drag.mov) empezarHold('gota'); }, 350);
    if (k === 'varilla') { drag.mov = true; if (lab.vaso.vw >= 0.5) lab.hold = 'remover'; despertar(); }
  });
  svg.addEventListener('pointermove', function (ev) {
    if (arrastraOjo) { moverOjo(punto(ev).y); return; }
    if (pan) { var dx = (ev.clientX - pan.cx) * 520 / svg.clientWidth; if (Math.abs(dx) > 4) pan.mov = true; if (pan.mov) ponerVista(pan.x0 - dx); return; }
    if (!drag) return;
    var p = punto(ev), k = drag.tipo;
    if (!drag.mov) { if (Math.hypot(p.x - drag.x0, p.y - drag.y0) < 5) return; drag.mov = true; empezarArr(k); if (!drag) return; }
    drag.px = drag.x; drag.x = p.x; drag.y = p.y;
    if (k === 'espatula') moverEspatula();
    else if (k === 'lavador') { var o = objetivoLav({ x: LAV_PUNTA[0] + p.x - drag.x0, y: LAV_PUNTA[1] + p.y - drag.y0 }); if (o !== lab.hold) { var dd = drag; if (lab.hold) terminarHold(); drag = dd; if (o) empezarHold(o); } }
    else if (k === 'varilla') lab.agita = Math.min(1, lab.agita + Math.abs(drag.x - drag.px) / 90);
    else if (k === 'matraz') girar();
    else if (k === 'vidrio' && movil.matches) {   // en el móvil, el banco pasa de una zona a otra al llegar al borde
      if (st.zona === 'pesar' && p.x > 528) irZona('matraz');
      else if (st.zona === 'matraz' && p.x < 448) irZona('pesar');
    }
    if (despierto) return;
    dibujar();
  });
  var pan = null;
  function finPan() {   // al soltar, se queda en la zona hacia la que se ha deslizado
    var p = pan; pan = null; if (!p || !p.mov) return;
    var d = vistaX - p.x0; irZona(Math.abs(d) > 50 ? (d > 0 ? 'matraz' : 'pesar') : (p.x0 > (XP + XM) / 2 ? 'matraz' : 'pesar'));
  }
  ['pointerup', 'pointercancel'].forEach(function (kk) { svg.addEventListener(kk, function () { if (arrastraOjo) { arrastraOjo = false; pintarCuaderno(); } finPan(); finArr(); }); });
  svg.addEventListener('keydown', function (ev) {
    var t = ev.target.closest && ev.target.closest('[data-tecla]');
    if (t && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); var k = t.getAttribute('data-tecla'); teclaBalanza(k); var n = svg.querySelector('[data-tecla=' + k + ']'); if (n) n.focus(); return; }
    if (ev.target.closest && ev.target.closest('#ojo') && (ev.key === 'ArrowUp' || ev.key === 'ArrowDown')) { ev.preventDefault(); moverOjo(lab.ojo + (ev.key === 'ArrowUp' ? -2 : 2) * (ev.shiftKey ? 5 : 1)); var o = svg.querySelector('#ojo'); if (o) o.focus(); }
  });

  // ===== Pasos del guion (Guiada) =====
  var PASOS = [
    ['Calcular la masa de soluto', 'Masa = concentración · volumen. Ojo con las unidades: el volumen, en litros.'],
    ['Gafas, guantes y tarar el vidrio de reloj', 'Enciende la balanza, lleva el vidrio de reloj al plato y pulsa TARA. ¿Por qué? Así la balanza solo cuenta el soluto.'],
    ['Pesar el soluto poco a poco', 'Toca el frasco para abrirlo y lleva la espátula: cuanto más la hundes, más coge. Sobre el vidrio, bájala para volcarla o muévela a un lado y a otro para soltar cristal a cristal. Vale quedarse cerca (± 2 %). Lo que sobra no vuelve al frasco.'],
    ['Volcar en el vaso y disolver con poca agua', 'Lleva el vidrio de reloj al vaso, acerca el frasco lavador y mueve la varilla. El matraz no es para disolver: está calibrado para medir un solo volumen a 20 °C.'],
    ['Pasar al matraz y enjuagar tres veces', 'Destapa el matraz, coloca el embudo y lleva el vaso hasta la boca. ¿Por qué enjuagar? Lo que se queda en el vaso no está en tu disolución.'],
    ['Enrasar gota a gota', 'Quita el embudo, añade agua hasta cerca del aforo y termina con el cuentagotas: déjalo sobre la boca y tócalo para soltar cada gota. Enrasar es llevar el fondo del menisco hasta el aforo. Si te pasas, no se puede quitar agua.'],
    ['Tapar e invertir diez veces', 'Pon el tapón y voltea el matraz arrastrándolo hacia un lado. ¿Por qué? Recién enrasada, abajo está más concentrada que arriba.'],
    ['Calcular la concentración y etiquetar', 'Usa la masa que has pesado de verdad, no la que querías pesar.']
  ];
  function pasosCurso() { var p = PASOS.map(function (q) { return q.slice(); }); if (bach()) { p[0][1] = 'm = c · V · M. La masa molar es la del frasco: la sal lleva agua de hidratación.'; p[7][0] = 'Calcular c con su incertidumbre y etiquetar'; } return p.map(function (q) { return [T(q[0]), T(q[1])]; }); }
  function pasoActual() {
    if (!cu.mcalc.ok) return 0;
    if (!cu.mpes.ok) return lab.epi && lab.vid.en === 'plato' && lab.bal.on && lab.bal.tara > 1 ? 2 : 1;
    if (lab.vertidos === 0 && !(lab.vaso.ms > 0 && lab.vaso.dis >= .999 && lab.vid.ms <= 0.004)) return 3;
    if (lab.vertidos === 0 || lab.enjuagues < 3) return 4;
    if (!lab.mat.enrasado) return 5;
    if (lab.mat.inv < 10) return 6;
    if (!(cu.V.ok && cu.c.ok && (!bach() || (cu.n.ok && cu.uc.ok)))) return 7;
    return 8;
  }

  // ===== Comprobaciones del cuaderno =====
  function mPesada() { return num(cu.mpes.v); }
  function cEsperada() { var d = datos(); return bach() ? mPesada() / REACTIVO.M / (d.V / 1000) : mPesada() / (d.V / 1000); }
  function uRel() { var d = datos(); return Math.sqrt(Math.pow(0.01 / mPesada(), 2) + Math.pow(MZ.tol / d.V, 2)); }
  function comprobar(id) {
    var c = cu[id], v = num(c.v), d = datos(), obj = masaObjetivo();
    c.ok = false; c.rara = false;
    if (c.v === '') return;
    if (isNaN(v)) { c.rara = true; tecnico('mal', 'Escribe solo el número, con coma decimal. La unidad ya está al lado.'); return; }
    if (id === 'mcalc') {
      if (bach() && Math.abs(v - d.M * d.V / 1000 * 159.61) < 0.02) { c.rara = true; tecnico('mal', 'Has usado 159,61 g/mol, la masa molar del CuSO₄ sin agua. El frasco contiene la sal pentahidratada: 249,69 g/mol.'); return; }
      if (Math.abs(v - obj * 1000) < obj * 30) { c.rara = true; tecnico('mal', 'Revisa las unidades: {V} mL son {L} L.', { V: d.V, L: sig(d.V / 1000, 3) }); return; }
      if (Math.abs(v - obj) > 0.011) { c.rara = true; tecnico('mal', bach() ? 'No coincide. m = c · V · M, con V en litros y M = 249,69 g/mol.' : 'No coincide. m = c · V, con el volumen en litros.'); return; }
      if (decimales(c.v) !== 2) { c.rara = true; tecnico('mal', 'El valor es correcto. Escríbelo con dos decimales, que es lo que aprecia la balanza.'); return; }
      c.ok = true; tecnico('bien', 'Correcto: necesitas {m} g. Ponte las gafas y los guantes, enciende la balanza y tara el vidrio de reloj.', { m: coma(obj, 2) });
    } else if (id === 'mpes') {
      var ref = lab.pesada != null ? lab.pesada : lectura();
      if (lab.pesada == null && (lab.vid.en !== 'plato' || !lab.bal.on)) { c.rara = true; tecnico('mal', 'Todavía no has pesado nada: pon el vidrio de reloj en la balanza encendida.'); return; }
      if (Math.abs(v - ref) > 0.005) { c.rara = true; tecnico('mal', Math.abs(v - obj) < 0.005 ? 'Esa es la masa que querías. Anota la que marca la balanza de verdad.' : 'No es lo que marca la balanza. Cópialo tal cual, con sus dos decimales.'); return; }
      if (decimales(c.v) !== 2) { c.rara = true; tecnico('mal', 'Copia la lectura con sus dos decimales, aunque el último sea un cero: también es una cifra medida.'); return; }
      if (ref > obj + 20) { c.rara = true; tecnico('mal', 'Esa lectura incluye el vidrio de reloj. ¿Has pulsado TARA con el vidrio vacío encima?'); return; }
      if (Math.abs(ref - obj) > obj * .02 + 0.005) { c.rara = true; tecnico('mal', ref < obj ? 'Te falta soluto: vale cualquier masa entre {a} y {b} g.' : 'Te sobra soluto: vale cualquier masa entre {a} y {b} g.', { a: coma(obj * .98, 2), b: coma(obj * 1.02, 2) }); return; }
      c.ok = true; if (lab.pesada == null) { lab.pesadaFijada = ref; }
      tecnico('bien', lab.pesada == null ? 'Anotado: {m} ± 0,01 g. No hace falta clavar {o}: lo importante es saber cuánto has pesado. Vuelca los cristales en el vaso.' : 'Anotado: {m} ± 0,01 g. No hace falta clavar {o}: lo importante es saber cuánto has pesado.', { m: coma(ref, 2), o: coma(obj, 2) });
    } else if (id === 'V') {
      if (Math.abs(v - d.V) > 0.001) { c.rara = true; tecnico('mal', Math.abs(v - d.V / 1000) < 1e-6 ? 'Aquí en mL: la tabla lo pide en esa unidad.' : 'El matraz aforado mide un solo volumen: el que lleva grabado.'); return; }
      c.ok = true; tecnico('bien', 'El matraz contiene {V} ± {t} mL a 20 °C cuando el menisco toca el aforo.', { V: coma(d.V, 2), t: coma(MZ.tol, 2) });
    } else if (id === 'n') {
      var n = mPesada() / REACTIVO.M;
      if (Math.abs(v - n) > n * .004) { c.rara = true; tecnico('mal', 'n = m / M, con la masa que has pesado y M = 249,69 g/mol.'); return; }
      if (cifras(c.v) < 3 || cifras(c.v) > 4) { c.rara = true; tecnico('mal', 'El valor es correcto. La masa tiene tres cifras significativas: da n con tres o cuatro.'); return; }
      c.ok = true; tecnico('bien', 'Correcto: n = {n} mol.', { n: c.v });
    } else if (id === 'c') {
      if (!cu.mpes.ok) { c.rara = true; tecnico('mal', 'Primero anota la masa que has pesado.'); return; }
      var ce = cEsperada(), cObj = bach() ? d.M : d.gL;
      if (!bach() && Math.abs(v - ce / 1000) < ce / 1000 * .01) { c.rara = true; tecnico('mal', 'Eso son g/mL. Pasa el volumen a litros: {V} mL = {L} L.', { V: d.V, L: sig(d.V / 1000, 3) }); return; }
      if (Math.abs(v - ce) > ce * .004) { c.rara = true; tecnico('mal', Math.abs(v - cObj) < cObj * .0005 ? 'Esa es la concentración del encargo. Calcula la tuya con la masa que has pesado de verdad.' : (bach() ? 'No coincide. c = n / V, con V en litros.' : 'No coincide. c = m / V, con la masa pesada y V en litros.')); return; }
      if (cifras(c.v) < 3 || cifras(c.v) > 4) { c.rara = true; tecnico('mal', bach() ? 'El valor es correcto. Tus datos tienen tres cifras significativas: da el resultado con tres o cuatro.' : 'El valor es correcto. Tus datos tienen tres cifras significativas: da el resultado con tres.'); return; }
      c.ok = true; tecnico('bien', bach() ? 'Correcto: c = {c} mol/L. Falta su incertidumbre.' : 'Correcto: c = {c} g/L. Esa es la concentración de tu disolución, y va en la etiqueta.', { c: c.v });
    } else if (id === 'uc') {
      if (!cu.c.ok) { c.rara = true; tecnico('mal', 'Calcula primero la concentración.'); return; }
      var u = num(cu.c.v) * uRel();
      if (Math.abs(v - u) > u * .4) { c.rara = true; tecnico('mal', 'u(c) = c · √((u(m) / m)² + (u(V) / V)²), con u(m) = 0,01 g y u(V) = {t} mL.', { t: coma(MZ.tol, 2) }); return; }
      if (cifras(c.v) > 2) { c.rara = true; tecnico('mal', 'El valor es correcto. Una incertidumbre se da con una cifra significativa (dos como mucho).'); return; }
      c.ok = true; tecnico('bien', 'Correcto: c = {c} ± {u} mol/L.', { c: cu.c.v, u: c.v });
    }
  }

  // ===== Columna derecha =====
  var col = $('#col');
  function todo() { pintarMandos(); pintarCuaderno(); dibujar(); }
  function htmlGuion() {
    var pasos = pasosCurso(), d = datos();
    if (st.nivel === 'libre') {
      return '<section class="hoja libre" id="hoja-guion"><div class="cab"><h2>Práctica libre</h2><span class="nota">' + nombreEnc(st.enc) + '</span></div>' +
        '<div class="obj">' + T('<b>Objetivo:</b> preparar {V} mL de disolución de sulfato de cobre(II) de {c} y decir cuánto te fías de ella.', { V: d.V, c: concTexto() }) + '</div>' +
        '<ol class="proc">' + pasos.map(function (p, i) { return '<li><i>' + (i + 1) + '</i>' + p[0] + '</li>'; }).join('') + '</ol>' +
        '<div class="obj">El material se coge y se lleva con el puntero, como en el laboratorio. El frasco se abre tocándolo.</div></section>';
    }
    var a = pasoActual();
    if (a >= 7 && !cu.guionTocado) cu.guionAbierto = false;
    var cab = '<button class="cab" id="b-guion" aria-expanded="' + cu.guionAbierto + '"><h2>Guion de la práctica</h2><span class="nota"' + (a >= 8 ? ' style="color:var(--bien);font-weight:650"' : '') + '>' + (a >= 8 ? T('✓ 8 de 8') : T('Paso {n} de 8', { n: a + 1 })) + ' ' + (cu.guionAbierto ? '▴' : '▾') + '</span></button>';
    if (!cu.guionAbierto) return '<section class="hoja cerrada" id="hoja-guion">' + cab + '</section>';
    return '<section class="hoja" id="hoja-guion">' + cab +
      '<div class="obj">' + T('<b>Objetivo:</b> preparar la disolución del encargo.') + '</div>' +
      '<ol class="proc">' + pasos.map(function (p, i) {
        return i < a ? '<li class="hecho"><i>✓</i>' + p[0] + '</li>' : i === a ? '<li class="ahora"><i>' + (i + 1) + '</i><div><b>' + p[0] + '</b><span>' + p[1] + '</span></div></li>' : '<li><i>' + (i + 1) + '</i>' + p[0] + '</li>';
      }).join('') + '</ol></section>';
  }
  function caja(id) {
    var c = cu[id], cls = 'caja' + (c.ok ? ' hecha' : c.rara ? ' rara' : '');
    return '<input class="' + cls + '" id="c-' + id + '" value="' + c.v.replace(/"/g, '') + '" inputmode="decimal" autocomplete="off"' + (c.ok && st.nivel === 'guiada' ? ' readonly' : '') + ' aria-label="' + ({ mcalc: T('Masa que necesito'), mpes: T('Masa que he pesado'), V: T('Volumen del matraz'), n: 'n', c: 'c', uc: 'u(c)' }[id] || id) + '">';
  }
  function fila(sim, nom, id, inc) { return '<div class="fila"><div class="mag"><b>' + sim + '</b> <span>' + nom + '</span></div>' + caja(id) + '<div class="inc">' + inc + '</div><div class="tic">' + (cu[id].ok ? '✓' : '') + '</div></div>'; }
  function htmlFilas() {
    var d = datos(), h = '';
    h += fila('m', 'que necesito', 'mcalc', 'g');
    h += fila('m', 'que he pesado', 'mpes', '± ' + coma(0.01, 2) + ' g');
    h += fila('V', 'del matraz', 'V', '± ' + coma(MZ.tol, 2) + ' mL');
    if (bach()) { h += fila('n', '= m / M', 'n', 'mol'); h += fila('c', '= n / V', 'c', 'mol/L'); h += fila('u(c)', '', 'uc', 'mol/L'); }
    else h += fila('c', '= m / V', 'c', 'g/L');
    return h;
  }
  function real() {   // lo que de verdad hay en el matraz
    var m = lab.mat, d = datos(), mp = lab.masaReal || 0, c = m.vol > 0 ? m.ms / (m.vol / 1000) : 0;
    return { c: bach() ? c / REACTIVO.M : c, soluto: mp > 0 ? m.ms / mp : 0, vidrio: mp > 0 ? lab.vid.ms / mp : 0, vaso: mp > 0 ? lab.vaso.ms / mp : 0, derrame: mp > 0 ? lab.derrame / mp : 0, exc: exceso() / d.V };
  }
  function pct(x) { var a = Math.abs(x * 100); return coma(a, a < 0.095 ? 2 : 1) + ' %'; }
  function htmlInforme() {
    var r = real(), m = lab.mat, d = datos(), ud = bach() ? ' mol/L' : ' g/L', h = '';
    h += '<div class="res"><b>c = ' + cu.c.v + (bach() ? ' ± ' + cu.uc.v : '') + ud + '</b><br>' + T('El encargo pedía {c}.', { c: concTexto() }) + ' ' + (Math.abs(num(cu.c.v) - (bach() ? d.M : d.gL)) <= (bach() ? d.M : d.gL) * .021 ? T('Estás dentro del ± 2 %.') : '') + '</div>';
    h += '<div class="etiqueta-fin">CuSO₄ · ' + cu.c.v + ud + ' · ' + hoy() + '</div>';
    h += '<div class="fia"><b>Control del técnico</b><ul>';
    h += '<li>' + T('Soluto en el matraz: {s}', { s: r.soluto > .9995 ? T('todo') : coma(r.soluto * 100, 1) + ' %' }) + (r.vaso > .0005 ? '. ' + T('En el vaso se quedó el {p}', { p: pct(r.vaso) }) : '') + (r.vidrio > .0005 ? '. ' + T('En el vidrio de reloj, el {p}', { p: pct(r.vidrio) }) : '') + (r.derrame > .0005 ? '. ' + T('Derramado, el {p}', { p: pct(r.derrame) }) : '') + '.</li>';
    var ge = gotasExceso();
    h += '<li>' + T('Enrase: {e}', { e: ge === 0 ? T('en el aforo') : T(ge === 1 ? '1 gota de más' : ge > 1 ? '{n} gotas de más' : ge === -1 ? '1 gota de menos' : '{n} gotas de menos', { n: Math.abs(ge) }) + ' (' + pct(r.exc) + ')' }) + '.</li>';
    h += '<li>' + T('Homogénea: {n} inversiones.', { n: m.inv }) + '</li>';
    if (lab.devuelto) h += '<li>Reactivo: devolviste soluto al frasco. Lo que sale del frasco no vuelve.</li>';
    h += '<li>' + T('Concentración medida: <b>{c}</b>.', { c: sig(r.c, 4) + ud }) + '</li></ul></div>';
    var um = 0.01 / mPesada() * 100, uv = MZ.tol / d.V * 100;
    h += '<div class="fia"><b>' + T('¿Cuánto te fías?') + '</b> ' + T(um > uv ? 'La pesada aporta el {a} % y el matraz, el {b} %. Lo que limita tu disolución es la balanza.' : 'La pesada aporta el {a} % y el matraz, el {b} %. Lo que limita tu disolución es el matraz.', { a: coma(um, um < .095 ? 2 : 1), b: coma(uv, uv < .095 ? 2 : 1) }) + ' ' + T(r.soluto < .995 ? 'Pero el soluto que no llegó al matraz pesa más que las dos cosas juntas.' : 'Enjuagar bien importa más que cualquiera de las dos.') + '</div>';
    h += pregunta('mitad', 'Si viertes la mitad en otro frasco, ¿qué concentración tiene cada mitad?', ['La misma que antes', 'La mitad', 'El doble'], 0, 'Eso es: la concentración no depende de cuánta disolución cojas. Cambia la cantidad de soluto, no la proporción.', 'Piensa en el color: ¿cambia al repartir la disolución en dos vasos?');
    h += pregunta('residuo', '¿Dónde va el sulfato de cobre(II) que te ha sobrado?', ['Al fregadero, con mucha agua', 'Al bidón de residuos de sales metálicas', 'De vuelta al frasco'], 1, 'Correcto. Mira el pictograma del frasco: es peligroso para el medio acuático.', 'Mira los pictogramas del frasco y recuerda por qué no se devuelve nada al frasco.');
    return h;
  }
  function pregunta(id, enun, ops, buena, bien, mal) {
    var v = cu[id];
    enun = T(enun); ops = ops.map(function (o) { return T(o); }); bien = T(bien); mal = T(mal);
    return '<div class="opc"><p>' + enun + '</p><div class="opciones">' + ops.map(function (o, i) { return '<label class="' + (v === i ? (i === buena ? 'bien' : 'mal') : '') + '"><input type="radio" name="q-' + id + '" value="' + i + '"' + (v === i ? ' checked' : '') + ' data-buena="' + buena + '" data-bien="' + bien + '" data-mal="' + mal + '"> ' + o + '</label>'; }).join('') + '</div></div>';
  }
  function htmlCuaderno() {
    var h, d = datos();
    if (st.nivel === 'libre') {
      h = '<section class="hoja crece" id="hoja-cuaderno"><div class="cab"><h2>Tu hoja</h2><span class="nota">Aquí no se corrige</span></div>';
      if (cu.tecnico) h += '<p class="tecnico ' + (cu.tecnico.tipo === 'bien' ? '' : cu.tecnico.tipo) + '" role="status">' + cu.tecnico.s + '</p>';
      h += '<div class="scroll" id="cu-scroll"><p class="obj">Apunta tus medidas y cálculos en el guion en papel. Estas casillas son solo para exportarlas; nadie las revisa.</p>' + htmlFilas();
      h += '<p class="obj">' + T('<b>Material:</b> balanza de 0,01 g, matraz aforado de {V} mL (± {t} mL), vaso de 100 mL, embudo, varilla y frasco lavador.', { V: d.V, t: coma(MZ.tol, 2) }) + ' ' + (bach() ? 'M(CuSO₄·5H₂O) = ' + coma(249.69, 2) + ' g/mol.' : '') + '</p>';
      if (lab.entregado) { var r = real(); h += '<div class="fia"><b>' + T('Medida de control del técnico') + '</b><br>' + T('Concentración de tu disolución: <b>{c}</b>', { c: sig(r.c, 4) + (bach() ? ' mol/L' : ' g/L') }) + (lab.mat.inv < 8 ? '<br>' + T('La muestra de arriba y la de abajo no dan lo mismo: no es homogénea.') : '') + '<br>' + T('Compárala con la que has calculado y explica la diferencia en tu informe.') + '</div>'; }
      h += '</div><div class="pie"><button class="bot' + (lab.mat.tapon && !lab.entregado ? ' lleno' : '') + '" id="b-entregar"' + (lab.mat.tapon && lab.mat.vol > d.V * .5 ? '' : ' disabled') + '>Entregar al técnico</button><button class="bot" id="b-csv">⤓ Exportar CSV</button></div></section>';
      return h;
    }
    var fin = pasoActual() >= 8;
    h = '<section class="hoja crece" id="hoja-cuaderno"><div class="cab"><h2>Cuaderno</h2><span class="nota">' + (fin ? nombreEnc(st.enc) : T('Tú escribes; el técnico revisa')) + '</span></div>';
    if (cu.tecnico) h += '<p class="tecnico ' + (cu.tecnico.tipo === 'bien' ? '' : cu.tecnico.tipo) + '" role="status">' + cu.tecnico.s + '</p>';
    h += '<div class="scroll" id="cu-scroll">' + htmlFilas();
    if (fin) h += htmlInforme();
    h += '</div><div class="pie"><span class="nota">' + d.V + ' mL = ' + sig(d.V / 1000, 3) + ' L</span>' + (lab.mat.pasado ? '<button class="bot lleno" id="b-repetir">↺ Repetir</button>' : '<button class="bot" id="b-csv">⤓ Exportar CSV</button>') + '</div></section>';
    return h;
  }
  function pintarCuaderno() {
    var activo = document.activeElement, idFoco = activo && activo.id, selIni = activo && activo.selectionStart;
    var aMedias = activo && activo.classList && activo.classList.contains('caja') ? activo.value : null;
    var sc = $('#cu-scroll'), top = sc ? sc.scrollTop : 0;
    col.innerHTML = htmlGuion() + htmlCuaderno();
    if (window.i18n) i18n.translateTree(col);   // textos fijos del guion y del cuaderno
    var sc2 = $('#cu-scroll'); if (sc2) sc2.scrollTop = top;
    var bg = $('#b-guion'); if (bg) bg.onclick = function () { cu.guionAbierto = !cu.guionAbierto; cu.guionTocado = true; pintarCuaderno(); };
    col.querySelectorAll('input.caja').forEach(function (inp) {
      inp.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); confirmar(inp); } });
      inp.addEventListener('change', function () { confirmar(inp); });
    });
    col.querySelectorAll('.opciones input').forEach(function (r) { r.onchange = function () { var id = r.name.slice(2), ok = r.value === r.dataset.buena; cu[id] = +r.value; cu.tecnico = { tipo: ok ? 'bien' : 'mal', s: ok ? r.dataset.bien : r.dataset.mal }; pintarCuaderno(); anunciar(cu.tecnico.s); }; });
    var b;
    if ((b = $('#b-csv'))) b.onclick = exportarCSV;
    if ((b = $('#b-repetir'))) b.onclick = function () { empezar(); };
    if ((b = $('#b-entregar'))) b.onclick = function () { lab.entregado = true; cu.tecnico = null; pintarCuaderno(); anunciar(T('El técnico ha medido tu disolución.')); };
    if (idFoco && document.getElementById(idFoco)) {
      var n = document.getElementById(idFoco); n.focus({ preventScroll: true });
      if (aMedias != null && n.value !== aMedias && !n.classList.contains('hecha')) n.value = aMedias;
      if (selIni != null && n.setSelectionRange) try { n.setSelectionRange(selIni, selIni); } catch (e) { }
    }
  }
  function confirmar(inp) {
    var id = inp.id.slice(2), v = inp.value.trim(), c = cu[id];
    if (c.v === v && (c.ok || c.rara)) return;
    c.v = v;
    if (st.nivel === 'guiada') { comprobar(id); if (cu.tecnico) anunciar(cu.tecnico.s); }
    todo();
  }
  function exportarCSV() {
    var d = datos(), filas = [[T('Encargo'), st.nivel === 'guiada' ? st.enc : T('n.º {n}', { n: st.enc })], [T('Volumen (mL)'), d.V], [T('Concentración pedida'), concTexto()], [],
      [T('m que necesito (g)'), cu.mcalc.v], [T('m que he pesado (g)'), cu.mpes.v], [T('V del matraz (mL)'), cu.V.v]];
    if (bach()) filas.push(['n (mol)', cu.n.v], ['c (mol/L)', cu.c.v], ['u(c) (mol/L)', cu.uc.v]); else filas.push(['c (g/L)', cu.c.v]);
    if ((st.nivel === 'guiada' && pasoActual() >= 8) || lab.entregado) filas.push([], [T('Concentración medida por el técnico'), sig(real().c, 4) + (bach() ? ' mol/L' : ' g/L')]);
    var csv = '﻿' + filas.map(function (r) { return r.map(function (c) { return '"' + String(c == null ? '' : c) + '"'; }).join(EN ? ',' : ';'); }).join('\r\n');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = T('disolucion') + '-' + st.enc.toLowerCase() + '.csv'; document.body.appendChild(a); a.click(); a.remove();
  }

  // ===== Cabecera y arranque =====
  function pintarCabecera() {
    document.querySelectorAll('#nivel button').forEach(function (b) { b.classList.toggle('on', b.dataset.v === st.nivel); b.setAttribute('aria-pressed', b.dataset.v === st.nivel); });
    document.querySelectorAll('#curso button').forEach(function (b) { b.classList.toggle('on', b.dataset.v === st.curso); b.setAttribute('aria-pressed', b.dataset.v === st.curso); });
    var s = $('#encargo'), ids = Object.keys(st.nivel === 'guiada' ? ENCARGOS.guiada : ENCARGOS.libre);
    s.innerHTML = ids.map(function (id) { return '<option value="' + id + '"' + (id === st.enc ? ' selected' : '') + '>' + nombreEnc(id) + '</option>'; }).join('');
    var u = new URL(location.href); u.search = '';
    u.searchParams.set('nivel', st.nivel); u.searchParams.set('curso', st.curso); u.searchParams.set('encargo', st.enc);
    if (window.i18n && i18n.lang !== 'es') u.searchParams.set('lang', i18n.lang);   // el enlace y la recarga conservan el idioma
    $('#enlace-clase').value = u.toString();
    try { history.replaceState(null, '', '?' + u.searchParams.toString()); } catch (e) { }
  }
  // En el móvil el banco se ve por partes y se desliza con el dedo; cada parte enseña solo la altura que necesita
  var XP = 30, XM = 426, vistaX = XP, animVista = null;
  function arribaZona(z) { return z === 'pesar' ? 228 : clamp(Math.min(MZ.yTop - 120, ESC.y - 8), 0, 200); }
  function ponerVista(x) {
    vistaX = clamp(x, XP, XM);
    var t = (vistaX - XP) / (XM - XP), abajo = CANTO + 8, arriba = arribaZona('pesar') + (arribaZona('matraz') - arribaZona('pesar')) * t;
    svg.setAttribute('viewBox', vistaX.toFixed(1) + ' ' + arriba.toFixed(1) + ' 520 ' + (abajo - arriba).toFixed(1)); svg.style.aspectRatio = '520 / ' + (abajo - arriba).toFixed(1);
  }
  function irZona(z) {   // desliza hasta la zona con una animación corta
    var de = vistaX, a = z === 'pesar' ? XP : XM, t0 = performance.now();
    if (st.zona !== z) { st.zona = z; pintarMandos(); dibujar(); document.querySelectorAll('#partes button').forEach(function (b) { b.classList.toggle('on', b.dataset.z === z); }); }
    cancelAnimationFrame(animVista);
    (function paso(t) { var u = clamp((t - t0) / 240, 0, 1), e = 1 - Math.pow(1 - u, 3); ponerVista(de + (a - de) * e); if (u < 1) animVista = requestAnimationFrame(paso); else ajustarVista(); })(t0);
  }
  function ajustarVista() {
    if (movil.matches) ponerVista(st.zona === 'pesar' ? XP : XM);
    else { svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.style.aspectRatio = ''; }
    $('#banco').style.setProperty('--franja', movil.matches ? svg.offsetTop + 'px' : '0px');
    document.querySelectorAll('#partes button').forEach(function (b) { b.classList.toggle('on', b.dataset.z === st.zona); });
  }
  function empezar() {
    reiniciarLab(); reiniciarCuaderno();
    dibujarFondo(); dibujarCartel(); pintarCabecera(); ajustarVista(); todo();
  }
  var sello = document.querySelector('.sello');   // el sello lleva a la portada en el idioma de la página
  if (sello && window.i18n && ['en', 'ca', 'eu', 'gl', 'va'].indexOf(i18n.lang) >= 0) sello.href = 'https://simulaciencia.es/' + i18n.lang + '/';
  crearMandos();
  $('#b-epi').onclick = ponerEpi;
  document.querySelectorAll('#nivel button').forEach(function (b) { b.onclick = function () { if (st.nivel === b.dataset.v) return; st.nivel = b.dataset.v; st.enc = st.nivel === 'guiada' ? 'A' : '1'; empezar(); }; });
  document.querySelectorAll('#curso button').forEach(function (b) { b.onclick = function () { if (st.curso === b.dataset.v) return; st.curso = b.dataset.v; empezar(); }; });
  $('#encargo').onchange = function () { st.enc = this.value; empezar(); };
  $('#b-reiniciar').onclick = function () { empezar(); anunciar(T('Material limpio. Empiezas de nuevo.')); };
  $('#b-ajustes').onclick = function () { var p = $('#pop-ajustes'); p.hidden = !p.hidden; this.setAttribute('aria-expanded', !p.hidden); };
  $('#b-copiar').onclick = function () { var i = $('#enlace-clase'); i.select(); try { navigator.clipboard.writeText(i.value); } catch (e) { document.execCommand('copy'); } this.textContent = T('Copiado'); var b = this; setTimeout(function () { b.textContent = T('Copiar enlace'); }, 1500); };
  $('#b-pantalla').onclick = function () { if (document.fullscreenElement) document.exitFullscreen(); else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen(); };
  document.querySelectorAll('#partes button').forEach(function (b) { b.onclick = function () { irZona(b.dataset.z); }; });
  document.querySelectorAll('.pestanas button').forEach(function (b) { b.onclick = function () { document.body.dataset.p = b.dataset.p; document.querySelectorAll('.pestanas button').forEach(function (q) { q.classList.toggle('on', q === b); }); colocarMandos(); }; });
  document.body.dataset.p = 'banco';
  window.addEventListener('resize', function () { ajustarVista(); colocarMandos(); dibujar(); });
  if (movil.addEventListener) movil.addEventListener('change', function () { dibujarCartel(); ajustarVista(); todo(); });
  empezar();
  window.__lab = function () { return { lab: lab, cu: cu, MZ: MZ, paso: st.nivel === 'guiada' ? pasoActual() : null, real: real(), lectura: lectura() }; };
})();
