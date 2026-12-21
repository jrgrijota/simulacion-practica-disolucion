// Práctica «Diluir una disolución» · simulaciencia.es
// Segunda parte de «Preparar una disolución»: el mismo banco en SVG a una sola escala (2 px/mm), vista frontal.
// Sin ruido oculto: la concentración final sale de lo que de verdad pasa en el banco (lo que lleva la pipeta,
// agua en el vaso, aire aspirado, gota soplada, agua de más o de menos, falta de mezcla).
// Licencia de dibujo: las pipetas llevan el diámetro y el bulbo reales, pero los tubos más cortos, para que quepan.
(function () {
  'use strict';

  // ===== Constantes de dibujo =====
  var NS = 'http://www.w3.org/2000/svg', FAM = 'system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif';
  var W = 946, H = 692, APOYO = 552, CANTO = APOYO + 12, K = 2;
  var FR = 92, ASPX = 172, RX0 = 198, RCX = 362, PX = 612, VX = 752, LX = 878;
  var VR = 50, VH = 140, VTOP = APOYO - VH, PVX = VX - 16;   // PVX: por dónde entra la pipeta en el vaso
  var ZOOM = 5, DIST_OJO = 500;            // el ojo está a 25 cm del matraz
  var RISE = 3, LAM = 6;                   // menisco: subida de 1,5 mm en la pared
  var TAPX = 808, GOTX = 690;              // sitios de reposo del tapón y del cuentagotas
  var GOTA = 0.05;                         // mL por gota
  var MATRACES = {                         // medidas reales en px (2 px/mm)
    50: { h: 280, rb: 50, hb: 134, rin: 11, rout: 14, tol: 0.06 },
    100: { h: 340, rb: 62, hb: 166, rin: 13, rout: 16, tol: 0.10 },
    250: { h: 440, rb: 80, hb: 214, rin: 15, rout: 18, tol: 0.15 }
  };
  // Pipetas aforadas de clase A. rb: radio del bulbo; lb: largo del bulbo; código de color ISO.
  var PIPETAS = {
    5: { rb: 11, lb: 100, tol: 0.015, anillo: '#f4f6f7', fila: APOYO - 100 },
    10: { rb: 14, lb: 125, tol: 0.02, anillo: '#d0342c', fila: APOYO - 64 },
    25: { rb: 20, lb: 150, tol: 0.03, anillo: '#2f6fd0', fila: APOYO - 24 }
  };
  var PIP = { low: 80, up: 105, marca: 45, ro: 6.5, pared: 2, vLow: 0.30, ppm: 125.8, R: 0.03 };   // R: mL de la gota que queda en la punta
  var MADRE_Y = APOYO - 186, MADRE_X = FR - 31, MADRE_CAP = 200;   // labio izquierdo de la boca del frasco de la madre

  // ===== Utilidades =====
  function el(t, a, p) { var e = document.createElementNS(NS, t); for (var k in a) e.setAttribute(k, (k === 'aria-label' || k === 'aria-valuetext') ? i18n.t(a[k]) : a[k]); if (p) p.appendChild(e); return e; }
  function txt(p, x, y, s, a) { var t = el('text', Object.assign({ x: x, y: y, 'font-family': FAM }, a || {}), p); t.textContent = i18n.t(s); return t; }
  function vaciar(g) { while (g.firstChild) g.removeChild(g.firstChild); }
  function coma(v, d) { return v.toFixed(d).replace('.', i18n.lang === 'en' ? '.' : ',').replace('-', '−'); }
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
    enc: null, zona: 'izq', sol: false
  };
  (function () {
    var e = (P.get('encargo') || '').toUpperCase();
    if (st.nivel === 'guiada') st.enc = ENCARGOS.guiada[e] ? e : 'A';
    else st.enc = ENCARGOS.libre[+e] ? String(+e) : '1';
    semilla = 7 + (Date.now() % 100000);
  })();
  function datos() { return st.nivel === 'guiada' ? ENCARGOS.guiada[st.enc] : ENCARGOS.libre[st.enc]; }
  function nombreEnc(id, nivel) { return (nivel || st.nivel) === 'guiada' ? i18n.t('Encargo {id}', { id: id }) : i18n.t('Encargo n.º {id}', { id: id }); }
  function bach() { return st.curso === 'bach'; }
  function ud() { return bach() ? 'mol/L' : 'g/L'; }
  function c1() { var d = datos(); return bach() ? MADRES[d.m].M : MADRES[d.m].g; }          // concentración de la madre (mol/L o g/L)
  function c2() { var d = datos(); return c1() * d.pip / d.V; }                               // la que pide el encargo
  function c1gmL() { return (bach() ? c1() * REACTIVO.M : c1()) / 1000; }                     // madre en g de cristales por mL
  function aUd(gL) { return bach() ? gL / REACTIVO.M : gL; }
  function c1Texto() { return sig(c1(), 3) + ' ' + ud(); }
  function concTexto() { return sig(c2(), 3) + ' ' + ud(); }
  var movil = window.matchMedia('(max-width:900px)');

  var lab, MZ;                             // estado del banco y geometría del matraz
  var drag = null;                         // lo que se lleva en la mano
  function reiniciarLab() {
    var d = datos(); drag = null;
    MZ = geometria(d.V);
    lab = {
      epi: false, sinEpi: false,
      madre: { abierto: false, vol: 180 },
      vaso: { vw: 0, ms: 0, agua: 0 },
      pp: null,                            // pipeta en uso: { tipo, en: mano|vaso|matraz, y, vol, ms, aire, sobre, dren, gotaFinal }
      mat: { ms: 0, vol: 0, mix: 1, tapon: true, inv: 0, pasado: false, enrasado: false },
      trasv: 0, vEnt: 0, soplada: false, conAire: false, pipMal: null, deFrasco: false, lav: 310,
      ojo: MZ.yAforo - 56,
      hold: null, anim: null, gotas: [], gotero: 0, got: false, tGota: 0, entregado: false, giro: 0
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
    g.radio = function (y) { return y < g.yc ? m.rin : radio(y); };
    return g;
  }

  // Geometría de una pipeta: h es la altura sobre la punta
  function pipGeo(t) {
    var p = PIPETAS[t], g = { t: t, rb: p.rb, lb: p.lb, tol: p.tol, anillo: p.anillo, hB0: PIP.low, hB1: PIP.low + p.lb };
    g.hM = g.hB1 + PIP.marca; g.hTop = g.hB1 + PIP.up; g.vB = t - PIP.vLow - PIP.marca / PIP.ppm;
    g.vMax = t + (PIP.up - PIP.marca - 10) / PIP.ppm;
    g.tolE = p.tol * .6 + .004;            // margen para dar por buena la lectura en la marca
    return g;
  }
  function pipH(G, v) {
    if (v <= 0) return 0;
    if (v < PIP.vLow) return G.hB0 * v / PIP.vLow;
    if (v < PIP.vLow + G.vB) return G.hB0 + G.lb * (v - PIP.vLow) / G.vB;
    return G.hB1 + (v - PIP.vLow - G.vB) * PIP.ppm;
  }
  function pipV(G, h) {
    if (h <= 0) return 0;
    if (h < G.hB0) return PIP.vLow * h / G.hB0;
    if (h < G.hB1) return PIP.vLow + G.vB * (h - G.hB0) / G.lb;
    return PIP.vLow + G.vB + (h - G.hB1) / PIP.ppm;
  }
  function pipRe(G, h) {                   // radio exterior a la altura h
    if (h < 36) return 1.8 + (PIP.ro - 1.8) * h / 36;
    if (h <= G.hB0 || h >= G.hB1) return PIP.ro;
    var d = Math.min(h - G.hB0, G.hB1 - h), f = d >= 18 ? 1 : (1 - Math.cos(Math.PI * d / 18)) / 2;
    return PIP.ro + (G.rb - PIP.ro) * f;
  }
  function pipForma(G, o) {
    var izq = [], der = [], h, hs = [];
    for (h = 0; h <= G.hTop; h += 3) hs.push(h);
    hs.push(36, G.hB0, G.hB1, G.hTop); hs.sort(function (a, b) { return a - b; });
    hs.forEach(function (q) { var r = Math.max(.6, pipRe(G, q) - o); izq.push((-r).toFixed(2) + ' ' + (-q)); der.unshift(r.toFixed(2) + ' ' + (-q)); });
    return 'M' + izq.join(' L') + ' L' + der.join(' L') + ' Z';
  }

  // ===== Magnitudes del banco =====
  function nivelMat() { return MZ.nivel(lab.mat.vol); }
  function exceso() { return lab.mat.vol - MZ.V; }                           // mL respecto al aforo
  function gotasExceso() { return Math.round(exceso() / GOTA); }
  function enCuello() { return lab.mat.vol >= MZ.V - MZ.cuello; }
  function alfa(c) { return c <= 0 ? .05 : clamp(.05 + .8 * Math.pow(c / .125, .6), 0, .86); }   // c en g/mL
  function ojoOk() { return Math.abs(lab.ojo - MZ.yAforo) <= 2; }
  function Vp() { return datos().pip; }
  function yVaso() { return APOYO - 7 - lab.vaso.vw * 1.02; }                // superficie del líquido del vaso
  function cVaso() { var v = lab.vaso; return v.vw > 0.01 ? v.ms / v.vw : 0; }
  function ppG() { return lab.pp ? pipGeo(lab.pp.tipo) : null; }
  function ppLleno() { var p = lab.pp; return p ? p.vol + p.aire : 0; }
  function ppPos() {
    var p = lab.pp;
    if (p.en === 'vaso') return { x: PVX, y: p.y };
    if (p.en === 'matraz') return { x: PX, y: MZ.yTop + 26 };
    return { x: drag ? drag.x : PVX, y: drag ? Math.min(drag.y + drag.off, APOYO - 4) : p.y };
  }
  function pipEnrasada() { var p = lab.pp; return !!p && Math.abs(ppLleno() - p.tipo) <= ppG().tolE; }
  function lupaEn() { var p = lab.pp; return p && !p.dren && p.en !== 'matraz' && ppLleno() > 0.01 ? 'pipeta' : 'matraz'; }

  // ===== Cuaderno =====
  var cu;
  function campo() { return { v: '', ok: false, rara: false }; }
  function reiniciarCuaderno() {
    cu = { ms: campo(), V1: campo(), V2: campo(), f: campo(), c2: campo(), uc: campo(), tecnico: null, guionAbierto: true, guionTocado: false, mismo: null, agua: null, sobra: null };
    if (st.nivel === 'guiada') tecnico('info', i18n.t('Lee el encargo del cartel y calcula cuánta madre necesitas. Escribe y pulsa Intro.'));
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
    var w = i18n.t(s).length * 8.6 + 28, y = CANTO + 26;
    el('rect', { x: cx - w / 2, y: y, width: w, height: 28, rx: 3, fill: '#f7f9fa', stroke: '#9ba8b3' }, p);
    el('rect', { x: cx - w / 2 + 1, y: y + 1, width: w - 2, height: 5, rx: 2, fill: '#fff' }, p);
    [cx - w / 2 + 7, cx + w / 2 - 7].forEach(function (x) { el('circle', { cx: x, cy: y + 14, r: 1.8, fill: '#8e9ba6' }, p); });
    txt(p, cx, y + 19.5, s, { 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 600, fill: '#1e2b36' });
  }
  grad('gAspV', true, [[0, '#17643a'], [.22, '#3fb673'], [.45, '#2c9a5c'], [.8, '#1f7d48'], [1, '#12502e']]);
  grad('gAspR', true, [[0, '#8a1f1a'], [.22, '#e2574c'], [.45, '#c93a30'], [.8, '#a82b23'], [1, '#701713']]);
  grad('gGris', true, [[0, '#6f7b85'], [.3, '#c9d1d7'], [.6, '#9aa6b0'], [1, '#5b6772']]);
  grad('gRueda', false, [[0, '#59636c'], [.35, '#aab4bc'], [.6, '#6c7780'], [1, '#2d353c']]);
  grad('gPipV', true, [[0, '#48657a', .75], [.14, '#9fb6c5', .35], [.3, '#fff', .75], [.42, '#fff', .1], [.78, '#eaf2f7', .08], [.9, '#93abbb', .35], [1, '#405d72', .75]]);
  var PU = [], PV = []; (function () { var s = 4321; function r() { s = (s * 16807) % 2147483647; return s / 2147483647; } for (var i = 0; i < 700; i++) { PU.push(r()); PV.push(r()); } })();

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
    soporteSombra(g);
    var ex = 34, ey = H - 34; el('path', { d: 'M' + ex + ' ' + (ey - 6) + ' L' + ex + ' ' + ey + ' L' + (ex + 80) + ' ' + ey + ' L' + (ex + 80) + ' ' + (ey - 6), fill: 'none', stroke: '#5b6873', 'stroke-width': 1.5 }, g);
    txt(g, ex + 40, ey + 20, '4 cm', { 'text-anchor': 'middle', 'font-size': 15, fill: '#4a5863' });
    placa(g, FR + 6, 'Madre'); placa(g, RCX, 'Pipetas aforadas'); placa(g, PX, i18n.t('Matraz {V} mL', { V: MZ.V })); placa(g, VX, 'Vaso'); placa(g, LX - 8, 'Agua');
  }

  // ===== Cartel del encargo =====
  function dibujarCartel() {
    vaciar(capaCartel);
    var em = $('#enc-movil'), d = datos(), M = MADRES[d.m];
    em.innerHTML = i18n.t('<b>{enc}</b> · {V} mL de <b>{c}</b> a partir de la madre de {m}', { enc: nombreEnc(st.enc), V: d.V, c: concTexto(), m: c1Texto() });
    if (movil.matches) return;   // en el móvil el encargo va en una franja encima del banco
    var x = 30, y = 58, w = 200, h = 268;
    var g = el('g', { filter: 'url(#fHoja)', transform: 'rotate(-.6 ' + (x + w / 2) + ' ' + (y + h / 2) + ')' }, capaCartel);
    el('rect', { x: x, y: y, width: w, height: h, rx: 2, fill: '#fdfdfb' }, g);
    el('rect', { x: x + .5, y: y + .5, width: w - 1, height: h - 1, rx: 2, fill: 'none', stroke: '#dfe3de' }, g);
    [[x + 26, -7], [x + w - 26, 6]].forEach(function (q) { el('rect', { x: q[0] - 19, y: y - 7, width: 38, height: 15, fill: '#efe9cf', opacity: .8, stroke: '#ddd5b4', 'stroke-width': .6, transform: 'rotate(' + q[1] + ' ' + q[0] + ' ' + y + ')' }, g); });
    txt(g, x + 16, y + 34, 'ENCARGO', { 'font-size': 15, 'font-weight': 700, 'letter-spacing': 1.6, fill: '#14202b' });
    txt(g, x + w - 16, y + 34, st.nivel === 'guiada' ? st.enc : i18n.t('n.º {id}', { id: st.enc }), { 'font-size': 15, 'text-anchor': 'end', 'font-weight': 600, fill: '#3a4855' });
    el('line', { x1: x + 16, y1: y + 44, x2: x + w - 16, y2: y + 44, stroke: '#14202b', 'stroke-width': 1.6 }, g);
    txt(g, x + 16, y + 66, 'Disolución diluida de', { 'font-size': 15, fill: '#3a4855' });
    txt(g, x + 16, y + 86, 'sulfato de cobre(II)', { 'font-size': 16, 'font-weight': 700, fill: '#14202b' });
    [['Volumen', d.V + ' mL'], ['Conc.', concTexto()]].forEach(function (f, i) {
      var yy = y + 116 + i * 25; el('rect', { x: x + 10, y: yy - 17, width: w - 20, height: 24, fill: i % 2 ? '#fff' : '#f1f4f5' }, g);
      txt(g, x + 16, yy, f[0], { 'font-size': 15, fill: '#1e2b36' }); txt(g, x + w - 16, yy, f[1], { 'font-size': 15, 'text-anchor': 'end', 'font-weight': 700, fill: '#1e2b36' });
    });
    el('line', { x1: x + 16, y1: y + 158, x2: x + w - 16, y2: y + 158, stroke: '#14202b', 'stroke-width': .8 }, g);
    txt(g, x + 16, y + 180, 'A partir de la madre', { 'font-size': 15, fill: '#3a4855' });
    txt(g, x + 16, y + 201, 'CuSO₄ ' + c1Texto(), { 'font-size': 15, 'font-weight': 700, fill: '#14202b' });
    txt(g, x + 16, y + 221, bach() ? '± ' + sig(M.u, 1) + ' mol/L' : 'g/L de cristales azules', { 'font-size': 15, fill: '#1e2b36' });
    el('rect', { x: x + 10, y: y + 232, width: w - 20, height: 27, rx: 3, fill: '#fff6dc', stroke: '#e3c873' }, g);
    txt(g, x + w / 2, y + 251, 'Gafas y guantes', { 'font-size': 15, 'font-weight': 650, 'text-anchor': 'middle', fill: '#4a3a05' });
  }

  // ===== Piezas =====
  function ghs(g, cx, cy, r, tipo) {
    el('path', { d: 'M' + cx + ' ' + (cy - r) + ' L' + (cx + r) + ' ' + cy + ' L' + cx + ' ' + (cy + r) + ' L' + (cx - r) + ' ' + cy + ' Z', fill: '#fff', stroke: '#d0202a', 'stroke-width': 2.4 }, g);
    if (tipo === '!') { el('rect', { x: cx - 1.8, y: cy - r * .52, width: 3.6, height: r * .62, rx: 1.2, fill: '#111' }, g); el('circle', { cx: cx, cy: cy + r * .38, r: 2.1, fill: '#111' }, g); }
    else {
      el('path', { d: 'M' + (cx - r * .42) + ' ' + (cy + r * .3) + ' L' + (cx + r * .45) + ' ' + (cy + r * .3), stroke: '#111', 'stroke-width': 1.6 }, g);
      el('path', { d: 'M' + (cx - r * .2) + ' ' + (cy + r * .28) + ' L' + (cx - r * .2) + ' ' + (cy - r * .42) + ' M' + (cx - r * .2) + ' ' + (cy - r * .1) + ' l' + (-r * .22) + ' ' + (-r * .2) + ' M' + (cx - r * .2) + ' ' + (cy - r * .22) + ' l' + (r * .22) + ' ' + (-r * .2), stroke: '#111', 'stroke-width': 1.5, fill: 'none', 'stroke-linecap': 'round' }, g);
      el('path', { d: 'M' + (cx + r * .02) + ' ' + (cy + r * .12) + ' q' + (r * .2) + ' ' + (-r * .2) + ' ' + (r * .4) + ' 0 q' + (-r * .2) + ' ' + (r * .2) + ' ' + (-r * .4) + ' 0 l' + (-r * .1) + ' ' + (-r * .1) + ' l0 ' + (r * .2) + ' z', fill: '#111' }, g);
    }
  }
  // Frasco de la madre: frasco de laboratorio de 100 mL, de vidrio, con tapón azul de rosca
  function tapaMadre(g, x, y) {
    el('rect', { x: x, y: y, width: 84, height: 34, rx: 5, fill: 'url(#gTapon)', stroke: '#123f6b' }, g);
    for (var i = 0; i < 13; i++) { el('line', { x1: x + 6 + i * 6, y1: y + 6, x2: x + 6 + i * 6, y2: y + 31, stroke: '#0b2c4d', opacity: .55 }, g); el('line', { x1: x + 7 + i * 6, y1: y + 6, x2: x + 7 + i * 6, y2: y + 31, stroke: '#8cc4ee', opacity: .3 }, g); }
    el('rect', { x: x + 1, y: y + 1, width: 82, height: 3.6, rx: 1.8, fill: '#9fd0f2', opacity: .75 }, g);
    el('rect', { x: x + 12, y: y + 7, width: 8, height: 23, rx: 3, fill: '#fff', opacity: .18 }, g);
  }
  function madre(g, tr, vierte) {
    var cx = FR, bw = 124, base = APOYO, bh = 150, ty = base - bh, x0 = cx - bw / 2, nw = 31, M = lab.madre, gg = el('g', tr ? { transform: tr } : {}, g);
    var cuerpo = 'M' + (x0 + 10) + ' ' + base + ' Q' + x0 + ' ' + base + ' ' + x0 + ' ' + (base - 10) + ' L' + x0 + ' ' + (ty + 14) + ' Q' + x0 + ' ' + (ty - 2) + ' ' + (cx - nw - 6) + ' ' + (ty - 12) + ' Q' + (cx - nw) + ' ' + (ty - 15) + ' ' + (cx - nw) + ' ' + (ty - 22) + ' L' + (cx - nw) + ' ' + (ty - 36) + ' L' + (cx + nw) + ' ' + (ty - 36) + ' L' + (cx + nw) + ' ' + (ty - 22) + ' Q' + (cx + nw) + ' ' + (ty - 15) + ' ' + (cx + nw + 6) + ' ' + (ty - 12) + ' Q' + (x0 + bw) + ' ' + (ty - 2) + ' ' + (x0 + bw) + ' ' + (ty + 14) + ' L' + (x0 + bw) + ' ' + (base - 10) + ' Q' + (x0 + bw) + ' ' + base + ' ' + (x0 + bw - 10) + ' ' + base + ' Z';
    var cp = el('clipPath', { id: 'cMadre' }, dyn); el('path', { d: cuerpo }, cp);
    el('path', { d: cuerpo, fill: '#eef4f8', opacity: .55 }, gg);
    var gi = el('g', { 'clip-path': 'url(#cMadre)' }, gg), yw = base - 9 - (bh - 16) * clamp(M.vol / MADRE_CAP, 0, 1), a = alfa(c1gmL());
    if (M.vol > 0.5) {
      if (vierte) {   // inclinado: el líquido se va hacia la boca
        el('path', { d: 'M' + (x0 - 4) + ' ' + (ty - 40) + ' L' + (cx + nw) + ' ' + (ty - 40) + ' L' + (x0 + bw * (.25 + .6 * M.vol / MADRE_CAP)) + ' ' + (base + 4) + ' L' + (x0 - 4) + ' ' + (base + 4) + ' Z', fill: '#2f8fdc', opacity: a }, gi);
      } else {
        el('rect', { x: x0, y: yw, width: bw, height: base - yw, fill: '#cfe6f6', opacity: .45 }, gi);
        el('rect', { x: x0, y: yw, width: bw, height: base - yw, fill: '#2f8fdc', opacity: a }, gi);
        el('rect', { x: x0, y: yw, width: bw, height: base - yw, fill: 'url(#gLiqH)' }, gi);
        el('ellipse', { cx: cx, cy: yw, rx: bw / 2 - 3, ry: 2.6, fill: '#eef7fd', opacity: .6 }, gi);
        el('path', { d: 'M' + (x0 + 1) + ' ' + (yw - 3) + ' Q' + (x0 + 2) + ' ' + yw + ' ' + (x0 + 9) + ' ' + yw + ' L' + (x0 + bw - 9) + ' ' + yw + ' Q' + (x0 + bw - 2) + ' ' + yw + ' ' + (x0 + bw - 1) + ' ' + (yw - 3), fill: 'none', stroke: '#1d4f86', 'stroke-width': .9, opacity: .75 }, gi);
      }
    }
    // vidrio: paredes con grosor, fondo grueso y reflejos
    el('rect', { x: x0, y: ty - 40, width: bw, height: bh + 40, fill: 'url(#gVidrio)', opacity: .8 }, gi);
    el('path', { d: 'M' + x0 + ' ' + (base - 12) + ' Q' + cx + ' ' + (base - 4.5) + ' ' + (x0 + bw) + ' ' + (base - 12) + ' L' + (x0 + bw) + ' ' + base + ' L' + x0 + ' ' + base + ' Z', fill: '#c6d8e3', opacity: .78 }, gi);
    el('path', { d: 'M' + (x0 + 3) + ' ' + (base - 11) + ' Q' + cx + ' ' + (base - 4.5) + ' ' + (x0 + bw - 3) + ' ' + (base - 11), fill: 'none', stroke: '#5b7c92', 'stroke-width': 1, opacity: .75 }, gi);
    el('line', { x1: x0 + 16, y1: base - 2.2, x2: x0 + bw - 16, y2: base - 2.2, stroke: '#fff', 'stroke-width': 1.5, 'stroke-linecap': 'round', opacity: .95 }, gi);
    el('rect', { x: x0 + 7.5, y: ty + 14, width: 4.6, height: bh - 34, rx: 2.3, fill: '#fff', opacity: .9 }, gi);
    el('rect', { x: x0 + bw - 10, y: ty + 20, width: 2, height: bh - 48, rx: 1, fill: '#fff', opacity: .6 }, gi);
    el('path', { d: 'M' + (cx - nw - 2) + ' ' + (ty - 9) + ' Q' + (x0 + 7) + ' ' + (ty - 2) + ' ' + (x0 + 5.5) + ' ' + (ty + 18), fill: 'none', stroke: '#fff', 'stroke-width': 2.2, opacity: .8, 'stroke-linecap': 'round' }, gi);
    el('path', { d: cuerpo, fill: 'none', stroke: '#3f5f75', 'stroke-width': 1.4, 'stroke-linejoin': 'round' }, gg);
    // rosca del cuello y anillo de vertido
    if (M.abierto) {
      [0, 1, 2].forEach(function (i) { el('line', { x1: cx - nw, y1: ty - 32 + i * 5, x2: cx + nw, y2: ty - 30 + i * 5, stroke: '#3f5f75', 'stroke-width': 1.3, opacity: .55 }, gg); el('line', { x1: cx - nw + 2, y1: ty - 33.2 + i * 5, x2: cx + nw - 2, y2: ty - 31.2 + i * 5, stroke: '#fff', 'stroke-width': .8, opacity: .8 }, gg); });
      el('ellipse', { cx: cx, cy: ty - 36, rx: nw, ry: 3, fill: '#dbe7ee', stroke: '#3f5f75', 'stroke-width': 1 }, gg);
    }
    el('rect', { x: cx - nw - 4, y: ty - 19, width: 2 * nw + 8, height: 6, rx: 3, fill: 'url(#gTapon)', stroke: '#123f6b', 'stroke-width': .8 }, gg);
    if (!M.abierto) tapaMadre(gg, cx - 42, ty - 53);
    // etiqueta de papel: deja ver la disolución por los lados y por debajo
    var ly = ty + 34, lh = 86, lw = 98;
    el('rect', { x: cx - lw / 2, y: ly, width: lw, height: lh, rx: 2, fill: '#fdfdfb', stroke: '#c9d0d5' }, gg);
    el('rect', { x: cx - lw / 2, y: ly, width: lw, height: 6, rx: 2, fill: '#1f5f9e' }, gg);
    txt(gg, cx, ly + 23, 'MADRE', { 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700, 'letter-spacing': 1.2, fill: '#14202b' });
    txt(gg, cx, ly + 40, 'CuSO₄', { 'text-anchor': 'middle', 'font-size': 15, fill: '#1e2b36' });
    txt(gg, cx, ly + 57, c1Texto(), { 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700, fill: '#14202b', 'letter-spacing': -.6 });
    ghs(gg, cx - 14, ly + 72, 10, '!'); ghs(gg, cx + 14, ly + 72, 10, 'amb');
    el('rect', { x: cx - lw / 2, y: ly, width: lw, height: lh, rx: 2, fill: 'url(#gCurva)' }, gg);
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

  // Vaso de precipitados de 100 mL (el de «Preparar una disolución»), limpio y seco al empezar
  function vaso(g) {
    var cx = VX, r = VR, ty = VTOP, gg = g, v = lab.vaso;
    var cuerpo = 'M' + (cx - r - 7) + ' ' + (ty - 2) + ' Q' + (cx - r) + ' ' + ty + ' ' + (cx - r) + ' ' + (ty + 8) + ' L' + (cx - r) + ' ' + (APOYO - 10) + ' Q' + (cx - r) + ' ' + APOYO + ' ' + (cx - r + 10) + ' ' + APOYO + ' L' + (cx + r - 10) + ' ' + APOYO + ' Q' + (cx + r) + ' ' + APOYO + ' ' + (cx + r) + ' ' + (APOYO - 10) + ' L' + (cx + r) + ' ' + (ty + 8) + ' Q' + (cx + r) + ' ' + ty + ' ' + (cx + r + 4) + ' ' + (ty - 2);
    var cp = el('clipPath', { id: 'cVaso' }, dyn); el('path', { d: cuerpo + ' Z' }, cp);
    el('path', { d: cuerpo + ' Z', fill: '#f3f7f9', opacity: .4 }, gg);
    var gi = el('g', { 'clip-path': 'url(#cVaso)' }, gg), yl = null;
    if (v.vw > 0.05) {
      yl = yVaso();
      el('rect', { x: cx - r, y: yl, width: 2 * r, height: APOYO - yl, fill: '#cfe6f6', opacity: .45 }, gi);
      el('rect', { x: cx - r, y: yl, width: 2 * r, height: APOYO - yl, fill: '#2f8fdc', opacity: alfa(cVaso()) }, gi);
      el('rect', { x: cx - r, y: yl, width: 2 * r, height: APOYO - yl, fill: 'url(#gLiqH)' }, gi);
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
  function perfil(x, ya, rin, cx, rise) { var lam = Math.min(LAM, rin * .46); return ya - rise * Math.cosh((x - cx) / lam) / Math.cosh(rin / lam); }
  function menisco(g, X, Y, ya, rin, e, id, relleno, cx, rise) {
    cx = cx == null ? PX : cx; rise = rise || RISE;
    var n = 50, yr = ya - rise, d = '', xa = cx - rin, xb = cx + rin;
    for (var i = 0; i <= n; i++) { var x = xa + (xb - xa) * i / n; d += (i ? 'L' : 'M') + X(x).toFixed(1) + ' ' + Y(perfil(x, ya, rin, cx, rise)).toFixed(1) + ' '; }
    var lg = el('linearGradient', { id: id, gradientUnits: 'userSpaceOnUse', x1: 0, y1: Y(yr), x2: 0, y2: Y(ya) }, dyn);
    el('stop', { offset: 0, 'stop-color': '#eef6fb', 'stop-opacity': .55 }, lg); el('stop', { offset: .45, 'stop-color': '#c3ddef', 'stop-opacity': .45 }, lg); el('stop', { offset: 1, 'stop-color': '#79a9d1', 'stop-opacity': .5 }, lg);
    relleno(d);
    el('path', { d: d + 'L' + X(xb) + ' ' + Y(yr) + ' L' + X(xa) + ' ' + Y(yr) + ' Z', fill: 'url(#' + id + ')' }, g);
    var w = e > 1 ? 2 : 1;
    el('line', { x1: X(xa), y1: Y(yr), x2: X(xb), y2: Y(yr), stroke: '#6d95b6', 'stroke-width': .5 * w, opacity: .6 }, g);
    el('path', { d: d, fill: 'none', stroke: '#3b6c98', 'stroke-width': .8 * w, opacity: .7, 'stroke-linecap': 'round' }, g);
  }
  function coloresMatraz() {   // concentración arriba y abajo según lo mezclado: sin invertir, lo que salió de la pipeta sigue en el fondo
    var m = lab.mat, c = m.vol > 0 ? m.ms / m.vol : 0;
    return { arriba: alfa(c * m.mix * m.mix), abajo: alfa(c * (1 + 9 * (1 - m.mix))), medio: alfa(c) };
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
    var etq = etiquetada() && !st.sol, ys = yc + .53 * MZ.hb;
    txt(gg, PX, ys - (etq ? 10 : 0), MZ.V + ' mL', { 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700, fill: '#14305c' });
    if (!etq && MZ.V > 50) { txt(gg, PX, ys + 19, '± ' + coma(MZ.tol, 2) + ' mL', { 'text-anchor': 'middle', 'font-size': 15, fill: '#14305c' }); txt(gg, PX, ys + 38, 'In 20 °C  A', { 'text-anchor': 'middle', 'font-size': 15, fill: '#14305c' }); }
    else if (!etq) txt(gg, PX, ys + 19, '± ' + coma(MZ.tol, 2), { 'text-anchor': 'middle', 'font-size': 15, fill: '#14305c' });
    if (m.tapon) tapon(gg, PX, yT - 4);
    if (etq) {
      var ey = APOYO - Math.min(64, .42 * MZ.hb), w = Math.min(114, 2 * RB - 12), rot = 'rotate(-1.5 ' + PX + ' ' + (ey + 25) + ')';
      el('rect', { x: PX - w / 2, y: ey, width: w, height: 50, rx: 2, fill: '#fdfdfb', stroke: '#b8c2ca', transform: rot }, gg);
      txt(gg, PX, ey + 20, 'CuSO₄ ' + cu.c2.v + ' ' + ud(), { 'text-anchor': 'middle', 'font-size': w < 100 ? 10.5 : 12, 'font-weight': 650, fill: '#1a2f6b', transform: rot });
      txt(gg, PX, ey + 39, hoy() + ' · ' + (st.nivel === 'guiada' ? st.enc : i18n.t('n.º {id}', { id: st.enc })), { 'text-anchor': 'middle', 'font-size': w < 100 ? 10.5 : 12, fill: '#1a2f6b', transform: rot });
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
  function hoy() { var d = new Date(); return d.getDate() + '-' + (d.getMonth() + 1) + '-' + String(d.getFullYear()).slice(2); }
  function etiquetada() { return st.nivel === 'guiada' && cu && cu.c2.ok && (!bach() || cu.uc.ok) && lab.mat.inv >= 10; }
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

  // Pipeta aforada. Se dibuja de pie con la punta en (x, y); en el soporte, tumbada (rot = 90)
  function pipeta(g, t, x, y, o) {
    o = o || {};
    var G = pipGeo(t), gg = el('g', { transform: 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')' + (o.rot ? ' rotate(' + o.rot + ')' : '') }, g), id = 'cPip' + t + (o.id || '');
    var fuera = pipForma(G, 0), dentro = pipForma(G, PIP.pared);
    el('path', { d: fuera, fill: '#eef4f8', opacity: .6 }, gg);
    var cp = el('clipPath', { id: id }, dyn); el('path', { d: dentro }, cp);
    var gi = el('g', { 'clip-path': 'url(#' + id + ')' }, gg);
    var lleno = (o.vol || 0) + (o.aire || 0);
    if (lleno > 0.004) {
      var h1 = pipH(G, lleno), h0 = pipH(G, o.aire || 0), a = o.alfa == null ? .5 : o.alfa;
      el('rect', { x: -G.rb, y: -h1, width: 2 * G.rb, height: h1 - h0, fill: '#cfe6f6', opacity: .5 }, gi);
      el('rect', { x: -G.rb, y: -h1, width: 2 * G.rb, height: h1 - h0, fill: '#2f8fdc', opacity: a }, gi);
      el('rect', { x: -G.rb, y: -h1, width: 2 * G.rb, height: h1 - h0, fill: 'url(#gLiqH)', opacity: .7 }, gi);
      el('line', { x1: -G.rb, y1: -h1, x2: G.rb, y2: -h1, stroke: '#1d4f86', 'stroke-width': .9, opacity: .8 }, gi);
      if (o.aire > 0.004) [[-1.2, .3], [1.4, .62], [-.4, .85]].forEach(function (q) { el('circle', { cx: q[0], cy: -h0 * q[1], r: 1.5, fill: '#fff', stroke: '#6d95b6', 'stroke-width': .5 }, gi); });
    }
    if (o.gota) { el('rect', { x: -4, y: -11, width: 8, height: 11, fill: '#2f8fdc', opacity: clamp((o.alfa || .5) + .15, .3, .9) }, gi); }
    // vidrio: sombra en los bordes, reflejo de la ventana y pared
    var cpf = el('clipPath', { id: id + 'f' }, dyn); el('path', { d: fuera }, cpf);
    var gf = el('g', { 'clip-path': 'url(#' + id + 'f)' }, gg);
    el('rect', { x: -PIP.ro, y: -G.hTop, width: 2 * PIP.ro, height: G.hTop, fill: 'url(#gPipV)', opacity: .75 }, gf);
    el('rect', { x: -G.rb, y: -G.hB1, width: 2 * G.rb, height: G.lb, fill: 'url(#gBulbo)' }, gf);
    el('rect', { x: -G.rb + 4, y: -G.hB1 + 20, width: Math.max(2.4, G.rb * .22), height: G.lb - 40, rx: 1.6, fill: '#fff', opacity: .9 }, gf);
    el('rect', { x: G.rb - 5.5, y: -G.hB1 + 26, width: 1.5, height: G.lb - 52, rx: .7, fill: '#fff', opacity: .55 }, gf);
    el('path', { d: fuera, fill: 'none', stroke: '#3f5f75', 'stroke-width': 1.1, 'stroke-linejoin': 'round' }, gg);
    el('path', { d: dentro, fill: 'none', stroke: '#8fa9ba', 'stroke-width': .5, opacity: .7 }, gg);
    // boca superior, anillo de color y marca de aforo grabada alrededor del tubo
    el('rect', { x: -PIP.ro - .8, y: -G.hTop - 1.6, width: 2 * PIP.ro + 1.6, height: 3.2, rx: 1.6, fill: '#e6eff4', stroke: '#3f5f75', 'stroke-width': .8 }, gg);
    el('rect', { x: -PIP.ro, y: -G.hTop + 12, width: 2 * PIP.ro, height: 7, fill: G.anillo, stroke: t === 5 ? '#8a98a4' : 'none', 'stroke-width': .6, opacity: .95 }, gg);
    el('rect', { x: -PIP.ro + 1.6, y: -G.hTop + 12, width: 2, height: 7, fill: '#fff', opacity: .6 }, gg);
    el('path', { d: 'M' + (-PIP.ro) + ' ' + (-G.hM) + ' Q0 ' + (-G.hM - 1.2) + ' ' + PIP.ro + ' ' + (-G.hM), fill: 'none', stroke: '#14305c', 'stroke-width': .7, opacity: .4 }, gg);
    el('path', { d: 'M' + (-PIP.ro) + ' ' + (-G.hM) + ' Q0 ' + (-G.hM + 1) + ' ' + PIP.ro + ' ' + (-G.hM), fill: 'none', stroke: '#14305c', 'stroke-width': 1.4 }, gg);
    var ym = -(G.hB0 + G.lb / 2);
    txt(gg, 5, ym, t + ' mL', { 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700, fill: '#14305c', transform: 'rotate(-90 5 ' + ym + ')' });
    if (o.asp) aspirador(gg, 0, -G.hTop, t, o.frac || 0, o.ang || 0, o.activa);
    return G;
  }
  // Aspirador de pipetas de rueda (émbolo de cremallera). Verde hasta 10 mL; rojo para 25 mL
  function aspirador(g, x, y, t, frac, ang, activa) {
    var a = el('g', { transform: 'translate(' + x + ' ' + y + ')' }, g), col = t === 25 ? 'url(#gAspR)' : 'url(#gAspV)', osc = t === 25 ? '#5d120f' : '#0f4527';
    var ext = 5 + 38 * clamp(frac, 0, 1);
    // émbolo: cremallera blanca que sube al aspirar
    el('rect', { x: -5, y: -94 - ext, width: 10, height: ext + 6, fill: 'url(#gPE)', stroke: '#8f9ca7', 'stroke-width': .8 }, a);
    for (var i = 0; i * 4 < ext; i++) el('line', { x1: 0, y1: -93 - i * 4, x2: 5, y2: -93 - i * 4, stroke: '#8f9ca7', 'stroke-width': .8 }, a);
    el('rect', { x: -9, y: -100 - ext, width: 18, height: 7, rx: 2.5, fill: 'url(#gPE)', stroke: '#8f9ca7', 'stroke-width': .8 }, a);
    // rueda moleteada, que asoma por un lado
    var rw = el('g', { transform: 'translate(17 -54)' }, a);
    el('circle', { cx: 0, cy: 0, r: 16, fill: 'url(#gRueda)', stroke: '#20272d', 'stroke-width': 1 }, rw);
    for (var k = 0; k < 18; k++) { var th = (k * 20 + ang) * Math.PI / 180; el('line', { x1: 11.5 * Math.cos(th), y1: 11.5 * Math.sin(th), x2: 15.6 * Math.cos(th), y2: 15.6 * Math.sin(th), stroke: '#151b20', 'stroke-width': 1.5, opacity: .8 }, rw); }
    el('path', { d: 'M4 -14.5 A15 15 0 0 1 14 -5', fill: 'none', stroke: '#fff', 'stroke-width': 1.4, opacity: .6, 'stroke-linecap': 'round' }, rw);
    // palanca de vaciado
    el('path', { d: 'M-14 -78 L-25 -70 Q-27 -67 -24 -65 L-14 -66 Z', fill: 'url(#gPE)', stroke: '#8f9ca7', 'stroke-width': .8, 'stroke-linejoin': 'round' }, a);
    // cuerpo
    el('rect', { x: -15, y: -94, width: 30, height: 82, rx: 7, fill: col, stroke: osc, 'stroke-width': 1 }, a);
    el('rect', { x: -10.5, y: -88, width: 3.4, height: 68, rx: 1.7, fill: '#fff', opacity: .45 }, a);
    el('rect', { x: -15, y: -94, width: 30, height: 5, rx: 2.5, fill: '#fff', opacity: .25 }, a);
    el('rect', { x: 11, y: -70, width: 4, height: 32, fill: osc, opacity: .8 }, a);
    // cono de goma que abraza la pipeta
    el('path', { d: 'M-12 -13 L-8.5 9 L8.5 9 L12 -13 Z', fill: 'url(#gGris)', stroke: '#4b5964', 'stroke-width': .9, 'stroke-linejoin': 'round' }, a);
    el('line', { x1: -10.5, y1: -6, x2: 10.5, y2: -6, stroke: '#4b5964', 'stroke-width': .7, opacity: .6 }, a);
    el('line', { x1: -9.6, y1: 1, x2: 9.6, y2: 1, stroke: '#4b5964', 'stroke-width': .7, opacity: .6 }, a);
    if (activa) {   // dónde se coge: flechas junto a la rueda
      el('circle', { cx: 17, cy: -54, r: 19.5, fill: 'none', stroke: '#005a80', 'stroke-width': 2, opacity: .9 }, a);
      el('path', { d: 'M40 -64 l6 -8 l6 8 M40 -44 l6 8 l6 -8', fill: 'none', stroke: '#005a80', 'stroke-width': 2.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, a);
    }
  }
  // Soporte horizontal de pipetas: dos pies de polipropileno con cunas y una varilla que los une
  var PIES = [252, 455];
  function soporteSombra(g) { PIES.forEach(function (x) { el('ellipse', { cx: x, cy: APOYO + 4, rx: 30, ry: 4, fill: '#1f2e3a', opacity: .26, filter: 'url(#fS)' }, g); }); }
  function soporte(g, delante) {
    PIES.forEach(function (x) {
      if (!delante) {
        el('rect', { x: x - 7, y: APOYO - 124, width: 14, height: 120, rx: 3, fill: 'url(#gPE)', stroke: '#8a98a4', 'stroke-width': .9 }, g);
        el('rect', { x: x - 4.6, y: APOYO - 120, width: 2.4, height: 110, rx: 1.2, fill: '#fff', opacity: .85 }, g);
        el('path', { d: 'M' + (x - 26) + ' ' + APOYO + ' L' + (x - 22) + ' ' + (APOYO - 8) + ' L' + (x + 22) + ' ' + (APOYO - 8) + ' L' + (x + 26) + ' ' + APOYO + ' Z', fill: 'url(#gPE)', stroke: '#8a98a4', 'stroke-width': .9, 'stroke-linejoin': 'round' }, g);
        el('line', { x1: x - 20, y1: APOYO - 6.6, x2: x + 20, y2: APOYO - 6.6, stroke: '#fff', 'stroke-width': 1.2, opacity: .9 }, g);
      } else {   // cunas: abrazan cada pipeta por delante
        [5, 10, 25].forEach(function (t) { var yy = PIPETAS[t].fila + PIP.ro; el('path', { d: 'M' + (x - 9) + ' ' + (yy - 6) + ' L' + (x - 9) + ' ' + (yy + 3) + ' Q' + (x - 9) + ' ' + (yy + 6) + ' ' + (x - 6) + ' ' + (yy + 6) + ' L' + (x + 6) + ' ' + (yy + 6) + ' Q' + (x + 9) + ' ' + (yy + 6) + ' ' + (x + 9) + ' ' + (yy + 3) + ' L' + (x + 9) + ' ' + (yy - 6) + ' L' + (x + 6) + ' ' + (yy - 6) + ' L' + (x + 6) + ' ' + (yy + 2) + ' L' + (x - 6) + ' ' + (yy + 2) + ' L' + (x - 6) + ' ' + (yy - 6) + ' Z', fill: 'url(#gPE)', stroke: '#8a98a4', 'stroke-width': .8, 'stroke-linejoin': 'round' }, g); });
      }
    });
    if (!delante) { el('rect', { x: PIES[0], y: APOYO - 16, width: PIES[1] - PIES[0], height: 5, rx: 2.5, fill: 'url(#gAceroV)', stroke: '#7d8a95', 'stroke-width': .8 }, g); el('rect', { x: PIES[0], y: APOYO - 16, width: PIES[1] - PIES[0], height: 5, rx: 2.5, fill: '#c9d1d7', opacity: .8 }, g); el('line', { x1: PIES[0] + 4, y1: APOYO - 14.8, x2: PIES[1] - 4, y2: APOYO - 14.8, stroke: '#fff', 'stroke-width': 1, opacity: .9 }, g); }
  }
  // «Ver el soluto»: cada punto es la misma cantidad de soluto. Los puntos no aparecen ni desaparecen: cambian de recipiente
  function unidadPunto() { return Vp() * c1gmL() / 60; }
  function punto1(g, x, y) { el('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: 2.1, fill: '#0a2a66', stroke: '#fff', 'stroke-width': .7, opacity: .92 }, g); }
  function cuenta(g, x, y, n, ancla) {
    var s = '● ' + n, w = s.length * 9 + 16, x0 = ancla === 'end' ? x - w : x;
    el('rect', { x: x0, y: y - 14, width: w, height: 26, rx: 13, fill: '#fff', stroke: '#0a2a66', 'stroke-width': 1.4, opacity: .96 }, g);
    txt(g, x0 + w / 2, y + 4.5, s, { 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700, fill: '#0a2a66' });
  }
  function dibujarSoluto(g, gm) {
    var q = unidadPunto(), v = lab.vaso, m = lab.mat, p = lab.pp, i, n;
    n = Math.min(600, Math.round(v.ms / q));
    if (v.vw > 0.3) {
      var yl = yVaso();
      for (i = 0; i < n; i++) punto1(g, VX - VR + 5 + PU[i] * (2 * VR - 10), yl + 3 + PV[i] * (APOYO - 12 - yl));
      cuenta(g, VX + VR + 2, VTOP - 20, Math.round(v.ms / q), 'end');
    }
    n = Math.min(600, Math.round(m.ms / q));
    if (m.vol > 0.05 && !lab.giro && !(lab.anim && lab.anim.tipo === 'invertir')) {
      var kk = 1 + 4 * (1 - m.mix);       // sin mezclar, el soluto sigue abajo
      for (i = 0; i < n; i++) { var y = MZ.nivel(m.vol * Math.pow(PV[i], kk)), r = Math.max(1, MZ.radio(y) - 4); if (y > APOYO - 8) y = APOYO - 8; punto1(g, PX + (2 * PU[i] - 1) * r, Math.max(y, nivelMat() + 4)); }
      cuenta(g, PX - MZ.rb + 6, APOYO - MZ.hb - 6, Math.round(m.ms / q), 'end');
    }
    if (p && p.vol > 0.004) {
      var G = ppG(), pos = ppPos(), gp = p.en === 'mano' ? gm : g, np = Math.round(p.ms / q);
      for (i = 0; i < Math.min(600, np); i++) { var h = pipH(G, p.aire + p.vol * PV[i + 50]), rr = Math.max(.4, pipRe(G, h) - PIP.pared - 2.4); punto1(gp, pos.x + (2 * PU[i + 50] - 1) * rr, pos.y - Math.max(4, h - 2)); }
      if (pos.y - G.hB1 > 6) cuenta(gp, pos.x - G.rb - 8, pos.y - G.hB1 + 16, np, 'end');
    }
  }


  // ===== Dibujo dinámico =====
  function lavEstado() {   // dónde está la punta del frasco lavador y si echa agua
    var h = lab.hold, vierte = h === 'aguaVaso' || h === 'aguaMatraz';
    if (drag && drag.tipo === 'lavador' && drag.mov) return { x: LAV_PUNTA[0] + drag.x - drag.x0, y: LAV_PUNTA[1] + drag.y - drag.y0, vierte: vierte, mano: true };
    if (!vierte) return null;
    var o = h === 'aguaVaso' ? [VX + 10, VTOP - 16] : [PX + 4, MZ.yTop - 14];
    return { x: o[0], y: o[1], vierte: true };
  }
  function madreEstado() {   // el frasco de la madre en la mano (o vertiendo por la vía de teclado)
    if (drag && drag.tipo === 'madre' && drag.mov) return { dx: drag.x - drag.x0, dy: drag.y - drag.y0, vierte: lab.hold === 'madreVaso', mano: true };
    if (lab.hold === 'madreVaso') return { dx: VX - 30 - MADRE_X, dy: VTOP - 26 - MADRE_Y, vierte: true };
    return null;
  }
  // Sombra arrojada en la pared: la luz viene de arriba a la izquierda, así que cae abajo a la derecha y difusa
  function sombrasPared(g, k, a) {
    var s = el('g', { filter: 'url(#fMuro)', opacity: .26, fill: '#16242f', transform: 'translate(30 12)' }, g), m = lab.mat;
    if (!madreEstado()) { el('rect', { x: FR - 62, y: APOYO - 150, width: 124, height: 150, rx: 12 }, s); el('rect', { x: FR - 40, y: APOYO - 202, width: 80, height: 56 }, s); }
    PIES.forEach(function (x) { el('rect', { x: x - 7, y: APOYO - 124, width: 14, height: 124, opacity: .7 }, s); });
    if (!(a && a.tipo === 'invertir') && !lab.giro) el('path', { d: MZ.forma(0) }, s);
    el('rect', { x: VX - VR, y: VTOP, width: 2 * VR, height: VH, rx: 6, opacity: .75 }, s);
    if (!lavEstado()) { el('rect', { x: LX - 59, y: APOYO - 222, width: 118, height: 222, rx: 22 }, s); el('rect', { x: LX - 29, y: APOYO - 260, width: 58, height: 40 }, s); }
  }
  function ppDibujar(g) {
    var p = lab.pp, pos = ppPos(), G = ppG(), a = p.vol > 0 ? alfa(p.ms / p.vol) : .3;
    pipeta(g, p.tipo, pos.x, pos.y, { vol: p.vol, aire: p.aire, alfa: a, gota: p.gotaFinal, asp: true, frac: ppLleno() / G.vMax, ang: -pipH(G, ppLleno()) * 3, activa: p.en === 'vaso' && !(drag && drag.mov && drag.tipo !== 'rueda'), id: 'u' });
  }
  function dibujar() {
    vaciar(capa); vaciar(capaLupa); vaciar(capaMano); vaciar(dyn);
    var g = capa, gm = capaMano, a = lab.anim, now = performance.now(), D = drag && drag.mov ? drag : null, k = D ? D.tipo : null, m = lab.mat, p = lab.pp;
    sombrasPared(g, k, a);
    var ME = madreEstado();
    if (!ME) { sombra(g, FR, 134, .32); madre(g); }
    if (lab.madre.abierto) { el('ellipse', { cx: 48, cy: APOYO + 9, rx: 44, ry: 2.6, fill: '#141c23', opacity: .3, filter: 'url(#fS2)' }, g); tapaMadre(g, 6, APOYO - 26); }   // el tapón espera delante, boca arriba
    // aspirador en reposo, de pie junto al soporte
    if (!p) { el('ellipse', { cx: ASPX, cy: APOYO + 2, rx: 17, ry: 2.4, fill: '#141c23', opacity: .34, filter: 'url(#fS2)' }, g); aspirador(g, ASPX, APOYO - 9, 10, 0, 0, false); }
    // soporte con las pipetas que no se están usando
    soporte(g, false);
    [5, 10, 25].forEach(function (t) { if (!(p && p.tipo === t)) pipeta(g, t, RX0, PIPETAS[t].fila, { rot: 90 }); });
    soporte(g, true);
    // matraz (la pipeta que está en su boca se ve a través del cuello)
    sombra(g, PX, 2 * MZ.rb + 26, .3);
    var cy = (MZ.yTop + APOYO) / 2;
    if (p && p.en === 'matraz') {
      ppDibujar(g);
      if (p.dren) { var yn0 = Math.max(nivelMat(), MZ.yTop + 40); el('line', { x1: PX + 1, y1: MZ.yTop + 27, x2: PX + 3, y2: yn0, stroke: '#2f8fdc', 'stroke-width': 2.4, 'stroke-linecap': 'round', opacity: .8 }, g); }
    }
    if (a && a.tipo === 'invertir') { var ti = (now - a.t0) / a.dur, ang = 180 * Math.sin(Math.PI * clamp(ti, 0, 1)); matraz(g, 'translate(0 ' + (-78 * Math.sin(Math.PI * clamp(ti, 0, 1))) + ') rotate(' + ang.toFixed(1) + ' ' + PX + ' ' + cy + ')', true); }
    else if (lab.giro) matraz(g, 'translate(0 ' + (-78 * Math.abs(lab.giro) / 180).toFixed(1) + ') rotate(' + lab.giro.toFixed(1) + ' ' + PX + ' ' + cy + ')', Math.abs(lab.giro) > 25);
    else matraz(g);
    // vaso (la pipeta que descansa dentro se ve a través del vidrio)
    sombra(g, VX, 2 * VR + 8, .26);
    if (p && p.en === 'vaso') ppDibujar(g);
    vaso(g);
    // frasco lavador: en su sitio o en la mano
    var L = lavEstado();
    if (!L) { sombra(g, LX, 128, .28); lavador(g); }
    // tapón en reposo: boca arriba, para no manchar la mesa
    if (!m.tapon && k !== 'tapon') { el('ellipse', { cx: TAPX, cy: APOYO + 1, rx: MZ.rout + 9, ry: 2.2, fill: '#141c23', opacity: .34, filter: 'url(#fS2)' }, g); tapon(g, TAPX, APOYO - 22, true); }
    if (L) {
      g = L.mano ? gm : capa;
      lavador(g, 'translate(' + (L.x - LAV_PUNTA[0]).toFixed(1) + ' ' + (L.y - LAV_PUNTA[1]).toFixed(1) + ')' + (L.vierte ? ' rotate(-16 ' + LAV_PUNTA[0] + ' ' + LAV_PUNTA[1] + ')' : ''));
      if (L.vierte) {
        var fin = lab.hold === 'aguaVaso' ? yVaso() - 1 : Math.max(nivelMat(), MZ.yTop + 10);
        el('line', { x1: L.x - 2, y1: L.y + 3, x2: L.x - 4, y2: Math.max(fin, L.y + 8), stroke: '#7fc0ee', 'stroke-width': 3, 'stroke-linecap': 'round', opacity: .85 }, g);
      }
    }
    g = capa;
    // cuentagotas: tumbado en la mesa, sobre la boca del matraz o en la mano
    if ((lab.got || lab.gotero > now) && !m.tapon) gotero(g, PX + 1, MZ.yTop - 118, !lab.gotas.length);
    else if (k !== 'got') gotero(el('g', { transform: 'translate(' + GOTX + ' ' + (APOYO + 6) + ') rotate(90)' }, g), 0, 0, false);
    lab.gotas.forEach(function (q) { var t = (now - q.t0) / q.dur; gotaSvg(g, PX + 1, q.y0 + (q.y1 - q.y0) * t * t); });
    // frasco de la madre en la mano: se inclina y vierte al llegar al vaso
    if (ME) {
      var gq = ME.mano ? gm : capa, tr = 'translate(' + ME.dx.toFixed(1) + ' ' + ME.dy.toFixed(1) + ')' + (ME.vierte ? ' rotate(-74 ' + MADRE_X + ' ' + MADRE_Y + ')' : '');
      madre(gq, tr, ME.vierte);
      if (ME.vierte && lab.madre.vol > 0.5) { var mx = MADRE_X + ME.dx, my = MADRE_Y + ME.dy; el('path', { d: 'M' + (mx + 2) + ' ' + (my + 1) + ' Q' + (mx - 4) + ' ' + (my + 12) + ' ' + (mx - 4) + ' ' + Math.max(my + 16, yVaso() - 1), fill: 'none', stroke: '#2f8fdc', 'stroke-width': 4.5, 'stroke-linecap': 'round', opacity: clamp(alfa(c1gmL()) + .1, .3, .9) }, gq); }
    }
    // lo que se lleva en la mano va por delante
    if (k === 'tapon') tapon(gm, D.x, D.y);
    if (k === 'got') gotero(gm, D.x, D.y - 40, false);
    if (p && p.en === 'mano') ppDibujar(gm);
    if (st.sol) dibujarSoluto(capa, gm);
    zonas(capa);
    if (!(movil.matches && st.zona === 'izq')) dibujarLupa();
    actualizarChip();
  }
  // Zonas que se pueden coger con el puntero (transparentes, encima del dibujo)
  function zonas(g) {
    if (drag && drag.mov) return;
    function z(k, x, y, w, h, cur) { el('rect', { x: x, y: y, width: w, height: h, fill: 'transparent', 'data-arr': k, style: 'cursor:' + (cur || 'pointer') }, g); }
    var m = lab.mat, yT = MZ.yTop, ro = MZ.rout, p = lab.pp;
    z('madre', FR - 64, APOYO - 206, 128, 206);
    z('lavador', LX - 62, APOYO - 300, 124, 300);
    z('matraz', PX - ro - 8, yT, 2 * ro + 16, MZ.yc - yT, m.tapon ? 'pointer' : 'default'); z('matraz', PX - MZ.rb, MZ.yc, 2 * MZ.rb, MZ.hb, m.tapon ? 'pointer' : 'default');
    if (m.tapon) z('tapon', PX - ro - 10, yT - 30, 2 * ro + 20, 34); else z('tapon', TAPX - ro - 10, APOYO - 56, 2 * ro + 20, 60);
    if (lab.got) z('got', PX - 14, yT - 156, 30, 146); else z('got', GOTX - 106, APOYO - 4, 144, 20);
    [5, 10, 25].forEach(function (t) { if (!(p && p.tipo === t)) { var G = pipGeo(t); z('pip' + t, RX0 - 4, PIPETAS[t].fila - Math.max(12, G.rb + 2), G.hTop + 8, 2 * Math.max(12, G.rb + 2)); } });
    if (p && p.en !== 'mano') {
      var pos = ppPos(), G2 = ppG(), top = pos.y - G2.hTop;
      z('pipeta', pos.x - 22, Math.max(0, top + 4), 44, pos.y - Math.max(0, top + 4));
      if (p.en === 'vaso') z('rueda', pos.x - 26, top - 108, 84, 112, 'ns-resize');
    }
  }

  // ===== Vista ampliada: el aforo del matraz (con el ojo) o la marca de la pipeta =====
  function lupaC() { return movil.matches ? { x: 512, y: 184, r: 76 } : { x: 366, y: 204, r: 130 }; }
  function marcoLupa(g, C, titulo) {
    el('circle', { cx: C.x, cy: C.y, r: C.r, fill: 'none', stroke: '#6f7f8c', 'stroke-width': 2.4 }, g);
    el('circle', { cx: C.x, cy: C.y, r: C.r + 7, fill: 'none', stroke: '#bcc6ce' }, g);
    el('path', { d: 'M' + (C.x - C.r * .78) + ' ' + (C.y - C.r * .5) + ' A' + (C.r - 9) + ' ' + (C.r - 9) + ' 0 0 1 ' + (C.x - C.r * .2) + ' ' + (C.y - C.r + 12), fill: 'none', stroke: '#fff', 'stroke-width': 3, opacity: .75, 'stroke-linecap': 'round' }, g);
    if (!movil.matches) txt(g, C.x, C.y - C.r - 16, titulo, { 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700, 'letter-spacing': 1.3, fill: '#14202b' });
  }
  // Tubo de vidrio visto con aumento: paredes, líquido con su menisco y anillo grabado
  function tuboLupa(g, C, Z, o) {
    var cp = el('clipPath', { id: 'cL' }, dyn); el('circle', { cx: C.x, cy: C.y, r: C.r }, cp);
    var v = el('g', { 'clip-path': 'url(#cL)' }, g), X = function (x) { return C.x + (x - o.cx) * Z; }, Y = function (y) { return C.y + (y - o.yo) * Z; };
    el('rect', { x: C.x - C.r, y: C.y - C.r, width: 2 * C.r, height: 2 * C.r, fill: '#eef2f5' }, v);
    el('rect', { x: X(o.cx - o.ri), y: C.y - C.r, width: 2 * o.ri * Z, height: 2 * C.r, fill: '#f7fafc' }, v);
    if (o.nivel != null && Y(o.nivel) < C.y + C.r + 20) {
      var cpn = el('clipPath', { id: 'cLn' }, dyn); el('rect', { x: X(o.cx - o.ri), y: C.y - C.r, width: 2 * o.ri * Z, height: 2 * C.r }, cpn);
      var gi = el('g', { 'clip-path': 'url(#cLn)' }, v);
      menisco(gi, X, Y, o.nivel, o.ri, Z, 'gMenL', function (d) { var q = d + 'L' + X(o.cx + o.ri) + ' ' + (C.y + C.r) + ' L' + X(o.cx - o.ri) + ' ' + (C.y + C.r) + ' Z'; el('path', { d: q, fill: '#cfe6f6', opacity: .45 }, gi); el('path', { d: q, fill: '#2f8fdc', opacity: o.alfa }, gi); }, o.cx, o.rise);
    }
    lab.gotas.forEach(function (q) { if (o.gotas) { var t = (performance.now() - q.t0) / q.dur, y = Y(q.y0 + (q.y1 - q.y0) * t * t); el('ellipse', { cx: C.x + 4, cy: y, rx: 9, ry: 12, fill: '#6db6ea', stroke: '#2f76b4', opacity: .9 }, v); } });
    [[o.cx - o.ro, 1], [o.cx + o.ri, -1]].forEach(function (q) {
      var w = (o.ro - o.ri) * Z;
      el('rect', { x: X(q[0]), y: C.y - C.r, width: w, height: 2 * C.r, fill: '#b9cddb' }, v);
      el('rect', { x: q[1] > 0 ? X(q[0]) : X(q[0]) + w - 3, y: C.y - C.r, width: 3, height: 2 * C.r, fill: '#55748a' }, v);
      el('rect', { x: q[1] > 0 ? X(q[0]) + 4.5 : X(q[0]) + 2.5, y: C.y - C.r, width: Math.min(3.5, w * .3), height: 2 * C.r, fill: '#fff', opacity: .85 }, v);
    });
    // anillo grabado: a su altura se ve como una línea; desde arriba o abajo, como un óvalo
    var s = (o.yMarca - o.yo) * o.ro / DIST_OJO * Z, ya = Y(o.yMarca), rx = o.ro * Z;
    if (Math.abs(s) < 1.2) el('line', { x1: X(o.cx - o.ro), y1: ya, x2: X(o.cx + o.ro), y2: ya, stroke: '#14305c', 'stroke-width': 3.2 }, v);
    else {
      var ry = Math.abs(s), del = s > 0 ? 1 : 0;
      el('path', { d: 'M' + (C.x - rx) + ' ' + ya + ' A' + rx + ' ' + ry + ' 0 0 ' + (1 - del) + ' ' + (C.x + rx) + ' ' + ya, fill: 'none', stroke: '#14305c', 'stroke-width': 2, opacity: .45 }, v);
      el('path', { d: 'M' + (C.x - rx) + ' ' + ya + ' A' + rx + ' ' + ry + ' 0 0 ' + del + ' ' + (C.x + rx) + ' ' + ya, fill: 'none', stroke: '#14305c', 'stroke-width': 3.2 }, v);
    }
    if (Math.abs(ya - C.y) < C.r - 14) txt(v, o.rotIzq ? X(o.cx - o.ro) - 8 : X(o.cx + o.ri) - 8, ya - 10 - Math.abs(s), o.rotulo, { 'font-size': movil.matches ? 12 : 15, 'font-weight': 700, 'text-anchor': 'end', fill: '#14305c' });
    el('path', { d: 'M' + (C.x + C.r) + ' ' + C.y + ' l-22 0 M' + (C.x + C.r - 26) + ' ' + C.y + ' l10 -5.5 l0 11 z', stroke: '#14202b', 'stroke-width': 2.2, fill: '#14202b' }, v);
  }
  function dibujarLupa() {
    var g = capaLupa, C = lupaC(), Z = movil.matches ? 4 : ZOOM, yo = lab.ojo, ro = MZ.rout, ri = MZ.rin, ex = PX + ro + 50, yA = MZ.yAforo, hz = C.r / Z;
    if (lupaEn() === 'pipeta') {   // la pipeta se sube a la altura de los ojos: la marca se ve siempre como una línea
      var p = lab.pp, G = ppG(), pos = ppPos(), ym = pos.y - G.hM;
      el('rect', { x: pos.x - hz, y: ym - hz, width: 2 * hz, height: 2 * hz, rx: 3, fill: 'none', stroke: '#2a3742', 'stroke-width': 1.3 }, p.en === 'mano' ? capaMano : g);
      el('circle', { cx: C.x, cy: C.y, r: C.r + 7, fill: '#fff', filter: 'url(#fLupa)' }, g);
      tuboLupa(g, C, Z, { cx: pos.x, yo: ym, ro: PIP.ro, ri: PIP.ro - PIP.pared, yMarca: ym, nivel: pos.y - pipH(G, ppLleno()), alfa: p.vol > 0 ? alfa(p.ms / p.vol) : .2, rise: 1.6, rotulo: 'marca', rotIzq: true });
      marcoLupa(g, C, 'VISTA AMPLIADA 5x · PIPETA');
      return;
    }
    if (lab.giro || (lab.anim && lab.anim.tipo === 'invertir')) {   // mientras se voltea no hay nada que mirar en el cuello
      el('circle', { cx: C.x, cy: C.y, r: C.r + 7, fill: '#fff', filter: 'url(#fLupa)' }, g); el('circle', { cx: C.x, cy: C.y, r: C.r, fill: '#eef2f5' }, g);
      marcoLupa(g, C, 'VISTA AMPLIADA 5x · MATRAZ');
      return;
    }
    el('line', { x1: ex + 6, y1: MZ.yTop + 14, x2: ex + 6, y2: MZ.yc, stroke: '#8a99a6', 'stroke-width': 1.2, 'stroke-dasharray': '2 5' }, g);
    el('line', { x1: PX + ro + 3, y1: yo, x2: ex - 17, y2: yo, stroke: '#14202b', 'stroke-width': 1.4, 'stroke-dasharray': '6 4' }, g);
    el('path', { d: 'M' + (PX + ro + 2) + ' ' + yo + ' l9 -4.5 l0 9 z', fill: '#14202b' }, g);
    var asa = el('g', { id: 'ojo', role: 'slider', tabindex: 0, 'aria-label': 'Altura del ojo', 'aria-valuetext': ojoOk() ? 'A la altura del aforo' : (yo < yA ? 'Por encima del aforo' : 'Por debajo del aforo'), style: 'cursor:ns-resize' }, g);
    el('rect', { x: ex - 24, y: yo - 26, width: 60, height: 52, fill: 'transparent' }, asa);
    el('rect', { x: ex - 17, y: yo - 18, width: 46, height: 36, rx: 18, fill: '#fff', stroke: '#005a80', 'stroke-width': 2 }, asa);
    el('path', { d: 'M' + (ex - 9) + ' ' + yo + ' Q' + (ex + 6) + ' ' + (yo - 12) + ' ' + (ex + 21) + ' ' + yo + ' Q' + (ex + 6) + ' ' + (yo + 12) + ' ' + (ex - 9) + ' ' + yo + ' Z', fill: '#fff', stroke: '#14202b', 'stroke-width': 1.7 }, asa);
    el('circle', { cx: ex + 5, cy: yo, r: 5, fill: '#14202b' }, asa); el('circle', { cx: ex + 3.4, cy: yo - 1.6, r: 1.4, fill: '#fff' }, asa);
    el('path', { d: 'M' + ex + ' ' + (yo - 25) + ' l6 -7 l6 7 M' + ex + ' ' + (yo + 25) + ' l6 7 l6 -7', fill: 'none', stroke: '#005a80', 'stroke-width': 2.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, asa);
    var fx = PX - hz, fy = yo - hz, izq = C.x < PX;
    el('rect', { x: fx, y: fy, width: 2 * hz, height: 2 * hz, rx: 3, fill: 'none', stroke: '#2a3742', 'stroke-width': 1.3 }, g);
    var a1 = izq ? -.5 : Math.PI - 1.1, a2 = izq ? .62 : Math.PI - .2, qx = izq ? fx : fx + 2 * hz;
    el('line', { x1: qx, y1: fy, x2: C.x + C.r * Math.cos(a1), y2: C.y + C.r * Math.sin(a1), stroke: '#2a3742', 'stroke-width': 1 }, g);
    el('line', { x1: qx, y1: fy + 2 * hz, x2: C.x + C.r * Math.cos(a2), y2: C.y + C.r * Math.sin(a2), stroke: '#2a3742', 'stroke-width': 1 }, g);
    el('circle', { cx: C.x, cy: C.y, r: C.r + 7, fill: '#fff', filter: 'url(#fLupa)' }, g);
    var m = lab.mat, yn = nivelMat();
    tuboLupa(g, C, Z, { cx: PX, yo: yo, ro: ro, ri: ri, yMarca: yA, nivel: m.vol > 0.05 && yn < MZ.yc ? yn : null, alfa: coloresMatraz().arriba, rise: RISE, rotulo: 'aforo', gotas: true });
    marcoLupa(g, C, 'VISTA AMPLIADA 5x · MATRAZ');
  }
  var chip = $('#chip');
  function actualizarChip() {
    var s = null, mal = false, p = lab.pp, m = lab.mat;
    if (p && p.dren) s = i18n.t('La pipeta se vacía sola');
    else if (p && p.en !== 'matraz' && ppLleno() > 0.01) {
      if (p.aire > 0.02) { s = i18n.t('Hay aire en la pipeta'); mal = true; }
      else if (pipEnrasada()) s = i18n.t('Menisco en la marca de la pipeta');
      else if (ppLleno() > p.tipo) { s = i18n.t('Por encima de la marca: baja el menisco'); mal = true; }
    }
    else if (m.tapon && m.inv > 0 && m.inv < 10) s = i18n.t('Invertido {n} de 10', { n: m.inv });
    else if (m.inv >= 10) s = i18n.t('Disolución homogénea');
    else if (enCuello() && !m.tapon) {
      if (exceso() > GOTA * .6) { s = i18n.t('Te has pasado del aforo'); mal = true; }
      else if (ojoOk()) s = i18n.t('Ves el aforo como una sola línea');
      else { s = i18n.t('Ves el aforo como un óvalo: mueve el ojo'); mal = true; }
    }
    chip.hidden = !s; if (s) { chip.textContent = (mal ? '! ' : '✓ ') + s; chip.classList.toggle('mal', mal); }
  }

  // ===== Técnico y avisos =====
  var vivo = $('#vivo');
  function anunciar(s) { vivo.textContent = ''; setTimeout(function () { vivo.textContent = s; }, 30); }
  function tecnico(tipo, s) { if (!cu) return; cu.tecnico = { tipo: tipo, s: s }; }
  function aviso(tipo, s) { tecnico(tipo, s); pintarCuaderno(); anunciar(s); }
  function guiada() { return st.nivel === 'guiada'; }

  // ===== Acciones del banco =====
  function ponerEpi() { lab.epi = !lab.epi; if (lab.epi) aviso('bien', i18n.t('Gafas y guantes puestos. El sulfato de cobre(II) es nocivo e irrita los ojos.')); todo(); }
  function verSoluto() {
    st.sol = !st.sol;
    if (st.sol) aviso('info', i18n.t('Cada punto representa la misma cantidad de soluto (muchísimos iones, que no se ven ni con microscopio). Cuéntalos en la pipeta y después en el matraz.'));
    todo();
  }
  function accionFrasco() {
    var M = lab.madre;
    if (!M.abierto && !lab.epi) {
      if (guiada()) { aviso('mal', i18n.t('Antes de abrir el frasco, ponte las gafas y los guantes. Mira los pictogramas de la etiqueta.')); return; }
      lab.sinEpi = true;
    }
    M.abierto = !M.abierto; todo();
  }
  function avisoPorcion() {   // al dejar de verter la madre
    var v = lab.vaso, t = Vp();
    if (!guiada() || lab.trasv > 0) return;
    if (v.vw < 0.5) return;
    if (v.agua > 0.3) return;
    if (!cu.V1.ok) aviso('info', i18n.t('Ya hay madre en el vaso. Antes de pipetear, calcula cuánta necesitas.'));
    else if (v.vw < t + 8) aviso('mal', i18n.t('Poca: vas a pipetear {V} mL y la punta tiene que quedar siempre hundida. Vierte hasta unos {x} mL.', { V: t, x: Math.ceil((t + 12) / 10) * 10 }));
    else aviso('bien', i18n.t('Suficiente: hay unos {x} mL en el vaso. Cierra el frasco y coge del soporte la pipeta que mide justo lo que necesitas.', { x: Math.round(v.vw) }));
  }
  function tomarPipeta(t, enMano) {   // del soporte a la mano (o directamente al vaso, por la vía de teclado)
    var p = lab.pp;
    if (p && ppLleno() > 0.02) { aviso('mal', i18n.t('Ya tienes una pipeta con disolución. Vacíala antes de coger otra.')); return false; }
    if (p && p.tipo === t && !enMano) { lab.pp = null; todo(); return false; }   // la devuelve al soporte
    lab.pp = { tipo: t, en: enMano ? 'mano' : 'vaso', y: APOYO - 10, vol: 0, ms: 0, aire: 0, sobre: false, dren: false, gotaFinal: false, previo: null };
    if (!enMano) pipetaAlVaso(APOYO - 10);
    return true;
  }
  function pipetaAlVaso(y) {
    var p = lab.pp, t = Vp();
    p.en = 'vaso'; p.y = clamp(y, VTOP + 16, APOYO - 10);
    if (guiada() && cu.V1.ok && p.tipo !== t && ppLleno() < 0.02) aviso('mal', i18n.t('Esa pipeta mide {a} mL y tú necesitas {b} mL. Una pipeta aforada mide un solo volumen: déjala en el soporte y coge la de {b} mL.', { a: p.tipo, b: t }));
    else if (guiada() && ppLleno() < 0.02 && lab.vaso.vw >= 0.5) aviso('info', i18n.t('Con la punta hundida, arrastra hacia arriba la rueda del aspirador hasta pasar la marca. Después se baja despacio hasta ella.'));
    if (movil.matches && st.zona !== 'matraz') irZona('matraz');
  }
  function pipetaAlMatraz() {
    var p = lab.pp, m = lab.mat, G = ppG(), t = Vp();
    if (m.tapon) { aviso('mal', i18n.t('El matraz está tapado: quita antes el tapón.')); return false; }
    if (guiada() && ppLleno() > 0.02) {
      if (lab.vaso.agua > 0.3 && lab.trasv === 0) { aviso('mal', i18n.t('Lo que llevas en la pipeta no es madre: en el vaso había agua y no sabes su concentración. Hay que repetir: pulsa ↺.')); return false; }
      if (p.tipo !== t) { aviso('mal', i18n.t('Esa pipeta mide {a} mL y tú necesitas {b} mL. Vacíala en el vaso y coge la de {b} mL.', { a: p.tipo, b: t })); return false; }
      if (p.aire > 0.02) { aviso('mal', i18n.t('Hay aire dentro de la pipeta: lo que llevas no son {V} mL. Vacíala en el vaso y vuelve a llenarla con la punta siempre hundida.', { V: p.tipo })); return false; }
      if (Math.abs(ppLleno() - p.tipo) > Math.max(.05, p.tipo * .004)) { aviso('mal', i18n.t(ppLleno() > p.tipo ? 'El menisco está por encima de la marca: llevas más de {V} mL. Vuelve al vaso y bájalo con la rueda.' : 'El menisco no llega a la marca: llevas menos de {V} mL. Vuelve al vaso y aspira un poco más.', { V: p.tipo })); return false; }
    }
    lab.got = false; p.en = 'matraz';
    if (guiada() && ppLleno() > 0.02) aviso('info', i18n.t('Toca la pipeta para que se vacíe sola, sin empujar.'));
    return true;
  }
  function vaciarPipeta() {   // en la boca del matraz: se suelta la palanca y la pipeta escurre por gravedad
    var p = lab.pp, m = lab.mat;
    if (!p || p.en !== 'matraz' || p.dren) return;
    if (p.vol + p.aire <= 0.004) {
      if (p.gotaFinal) {   // empujar el émbolo con la pipeta ya vacía: sale la gota de la punta
        p.gotaFinal = false; lab.soplada = true; m.vol += PIP.R; m.ms += PIP.R * p.cUlt;
        aviso('mal', i18n.t('Has soplado la gota de la punta. La pipeta está calibrada contando con que esa gota se queda: ahora en el matraz hay un poco más de {V} mL de madre.', { V: p.tipo }));
        todo();
      }
      return;
    }
    p.dren = true; p.cUlt = p.vol > 0 ? p.ms / p.vol : 0; p.antes = m.vol; despertar();
  }
  function finVaciado() {
    var p = lab.pp;
    p.dren = false; p.vol = 0; p.ms = 0; p.aire = 0; p.gotaFinal = true; lab.trasv++;
    if (guiada()) aviso(lab.trasv > 1 ? 'mal' : 'bien', i18n.t(lab.trasv > 1 ? 'Has vaciado la pipeta en el matraz por segunda vez: ahora hay el doble de soluto del que querías. Hay que repetir: pulsa ↺.' : 'Ya está toda la madre en el matraz. En la punta queda una gota: no se sopla. Deja la pipeta en el soporte y añade agua hasta cerca del aforo.'));
    comprobarPasado(); todo();
  }
  function comprobarPasado() {
    var m = lab.mat;
    if (!m.pasado && exceso() > GOTA * 1.5) {
      m.pasado = true;
      aviso('mal', i18n.t(st.nivel === 'guiada' ? 'Te has pasado del aforo: {x} de más ({p} %). No se puede quitar agua, porque saldría también soluto. En el laboratorio hay que repetir: pulsa ↺.' : 'Te has pasado del aforo: {x} de más ({p} %). No se puede quitar agua, porque saldría también soluto.', { x: exceso() >= 1 ? coma(exceso(), 1) + ' mL' : i18n.t('{n} gotas', { n: gotasExceso() }), p: coma(exceso() / MZ.V * 100, 2) }));
    }
  }
  function accionTapar() {
    var m = lab.mat;
    if (m.tapon) { m.tapon = false; todo(); return; }
    if (lab.pp && lab.pp.en === 'matraz') { aviso('mal', i18n.t('Retira antes la pipeta.')); return; }
    if (guiada()) {
      if (m.vol < 1) { aviso('mal', i18n.t('El matraz está vacío.')); return; }
      if (m.ms <= 0) { aviso('mal', i18n.t('En el matraz solo hay agua: falta la madre.') + ' ' + (m.vol + Vp() > MZ.V ? i18n.t('Y ya no cabe: hay que repetir, pulsa ↺.') : i18n.t('Pásala con la pipeta antes de enrasar.'))); return; }
      if (exceso() < -GOTA * 1.5) { aviso('mal', i18n.t('Todavía no: el fondo del menisco no toca el aforo.') + ' ' + (enCuello() ? i18n.t('Faltan unas {n} gotas.', { n: -gotasExceso() }) : i18n.t('Añade agua hasta el cuello y después gota a gota.'))); return; }
      if (m.pasado) { aviso('mal', i18n.t('Te has pasado del aforo y la disolución está más diluida de lo pedido. Hay que repetir: pulsa ↺.')); return; }
      m.enrasado = true; aviso('bien', i18n.t('Enrasado: el fondo del menisco toca el aforo. Tapa puesta. Ahora invierte el matraz diez veces.'));
    }
    m.tapon = true; lab.got = false; todo();
  }
  function invertir() {
    var m = lab.mat;
    if (lab.anim) return;
    if (!m.tapon) { aviso('mal', i18n.t('Sin tapón se derramaría todo. Tapa primero el matraz.')); return; }
    lab.anim = { tipo: 'invertir', t0: performance.now(), dur: 900, fin: contarInversion };
    despertar();
  }
  function contarInversion() {
    var m = lab.mat;
    if (!(guiada() ? m.enrasado : m.vol > 1)) return;   // voltear el matraz vacío o sin enrasar no cuenta
    m.inv++; m.mix = 1 - (1 - m.mix) * .55; if (m.inv >= 10) m.mix = 1;
    if (guiada()) { if (m.inv === 1) aviso('info', i18n.t('Mira el color: abajo es más intenso que arriba. Lo que salió de la pipeta sigue en el fondo.')); else if (m.inv === 10) aviso('bien', i18n.t('Diez inversiones: el color es igual en todo el matraz. Calcula la concentración que has conseguido.')); }
  }
  function soltarGota() {
    var m = lab.mat, now = performance.now();
    if (m.tapon) { aviso('mal', i18n.t('El matraz está tapado.')); return; }
    if (lab.pp && lab.pp.en === 'matraz') { aviso('mal', i18n.t('Retira antes la pipeta.')); return; }
    lab.gotero = now + 1400;
    var y0 = MZ.yTop - 8, y1 = Math.max(nivelMat(), MZ.yTop + 6);
    lab.gotas.push({ t0: now, dur: 120 + Math.sqrt(Math.max(0, y1 - y0)) * 22, y0: y0, y1: y1 });
    despertar();
  }
  // Rueda del aspirador: dy < 0 (hacia arriba) aspira; dy > 0 suelta. En el tubo fino va más despacio, como el pulgar
  function girarRueda(dy) {
    var p = lab.pp, v = lab.vaso; if (!p || p.en !== 'vaso' || !dy) return;
    var G = ppG(), h0 = pipH(G, ppLleno()), fino = h0 >= G.hB1 - 1;
    var h1 = clamp(h0 - dy * (fino ? .4 : 1), 0, G.hTop - 10), dV = pipV(G, h1) - ppLleno();
    if (dV > 0) {
      var hundida = v.vw > 0.3 && p.y > yVaso() + 1.5;
      if (hundida) {
        var coge = Math.min(dV, Math.max(0, v.vw - 0.25)), c = cVaso();
        p.vol += coge; p.ms += coge * c; v.vw -= coge; v.ms -= coge * c;
        if (coge < dV - 1e-6) { p.aire += dV - coge; lab.conAire = true; unaVez('mal', i18n.t('El vaso se ha quedado sin líquido y la pipeta ha cogido aire. Hacía falta más madre en el vaso.')); }
      } else if (p.vol > 0.01) { p.aire += dV; lab.conAire = true; unaVez('mal', i18n.t('La punta ha salido del líquido y la pipeta ha cogido aire: lo que marque ya no es de fiar. Vacíala en el vaso y repite con la punta hundida.')); }
      else unaVez('mal', i18n.t(v.vw > 0.3 ? 'La punta no está dentro del líquido: baja más la pipeta.' : 'El vaso está vacío: vierte antes un poco de madre.'));
      if (ppLleno() >= p.tipo && !p.sobre) { p.sobre = true; if (guiada() && p.aire < 0.02) aviso('bien', i18n.t('Has pasado la marca. Ahora arrastra la rueda hacia abajo, despacio, hasta que el fondo del menisco toque la marca. Mira la vista ampliada.')); }
      if (h1 >= G.hTop - 10.5) unaVez('mal', i18n.t('¡Para! Si sigues, la disolución entra en el aspirador y lo estropea.'));
    } else if (dV < 0) {
      var sale = -dV, a = Math.min(p.aire, sale); p.aire -= a; sale -= a;
      var l = Math.min(p.vol, sale), cp = p.vol > 0 ? p.ms / p.vol : 0;
      p.vol -= l; p.ms -= l * cp; v.vw += l; v.ms += l * cp;
      if (p.vol < 1e-5) { p.vol = 0; p.ms = 0; }
    }
    lab.movRueda = true;
  }

  // ===== Mandos =====
  var barra = $('#mandos'), B = {};
  var GRUPOS = [
    { id: 'madre', cx: FR + 30, fila: 0, zona: 'izq', bot: [['frasco', 'Abrir frasco'], ['madreVaso', 'Verter en el vaso', true]] },
    { id: 'pips', cx: RCX, fila: 0, zona: 'izq', rot: 'Pipeta:', bot: [['p5', '5 mL'], ['p10', '10 mL'], ['p25', '25 mL']] },
    { id: 'pip', cx: 700, fila: 0, zona: 'matraz', bot: [['aspirar', '▲ Aspirar', true], ['soltar', '▼ Soltar', true], ['mover', 'Al matraz'], ['vaciar', 'Vaciar']] },
    { id: 'matraz', cx: 598, fila: 1, zona: 'matraz', bot: [['tapar', 'Tapón'], ['invertir', 'Invertir']] },
    { id: 'lav', cx: 828, fila: 1, zona: 'matraz', rot: 'Agua:', bot: [['aguaMatraz', 'Matraz', true], ['gota', 'Gota', true]] }
  ];
  function crearMandos() {
    barra.innerHTML = '';
    GRUPOS.forEach(function (G) {
      var d = document.createElement('div'); d.className = 'mandos'; d.id = 'g-' + G.id; G.nodo = d;
      if (G.rot) { var s = document.createElement('span'); s.textContent = i18n.t(G.rot); s.style.cssText = 'align-self:center;font-weight:650;color:#14202b'; d.appendChild(s); }
      G.bot.forEach(function (b) {
        var n = document.createElement('button'); n.className = 'bot'; n.id = 'b-' + b[0]; n.textContent = i18n.t(b[1]); d.appendChild(n); B[b[0]] = n;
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
    B.frasco.onclick = accionFrasco;
    [5, 10, 25].forEach(function (t) { B['p' + t].onclick = function () { tomarPipeta(t, false); todo(); }; });
    B.mover.onclick = function () { var p = lab.pp; if (!p) return; if (p.en === 'matraz') { if (p.dren) return; if (ppLleno() < 0.02) lab.pp = null; else pipetaAlVaso(APOYO - 10); } else pipetaAlMatraz(); todo(); };
    B.vaciar.onclick = vaciarPipeta; B.tapar.onclick = accionTapar; B.invertir.onclick = invertir;
  }
  function pintarMandos() {
    var p = lab.pp, m = lab.mat;
    B.frasco.textContent = i18n.t(lab.madre.abierto ? 'Cerrar frasco' : 'Abrir frasco');
    B.madreVaso.disabled = !lab.madre.abierto;
    [5, 10, 25].forEach(function (t) { var on = !!p && p.tipo === t; B['p' + t].classList.toggle('lleno', on); B['p' + t].setAttribute('aria-pressed', on); });
    B.aspirar.disabled = B.soltar.disabled = !(p && p.en === 'vaso');
    B.mover.disabled = !p; B.mover.textContent = i18n.t(p && p.en === 'matraz' ? (ppLleno() < 0.02 ? 'Al soporte' : 'Al vaso') : 'Al matraz');
    B.vaciar.disabled = !(p && p.en === 'matraz');
    B.tapar.classList.toggle('lleno', m.tapon); B.tapar.setAttribute('aria-pressed', m.tapon);
    B.invertir.disabled = !m.tapon;
    var epi = $('#b-epi'); epi.setAttribute('aria-pressed', lab.epi); epi.setAttribute('aria-label', i18n.t(lab.epi ? 'Gafas y guantes puestos. Quitar' : 'Ponerme gafas y guantes'));
    epi.innerHTML = '<svg width="26" height="16" viewBox="0 0 26 16" aria-hidden="true"><path d="M2 5 Q2 2 5 2 L21 2 Q24 2 24 5 L23 10 Q22.5 13 19.5 13 L16.5 13 Q14.5 13 14 10.5 Q13 9 12 10.5 Q11.5 13 9.5 13 L6.5 13 Q3.5 13 3 10 Z" fill="' + (lab.epi ? '#dcefe4' : '#e4f1f7') + '" stroke="currentColor" stroke-width="1.6"/></svg>' + (lab.epi ? '✓ ' : '') + i18n.t('Gafas y guantes');
    var sol = $('#b-sol'); sol.setAttribute('aria-pressed', st.sol);
    sol.innerHTML = '<svg width="20" height="16" viewBox="0 0 20 16" aria-hidden="true"><circle cx="4" cy="5" r="2.4" fill="currentColor"/><circle cx="12" cy="3.5" r="2.4" fill="currentColor"/><circle cx="8" cy="11.5" r="2.4" fill="currentColor"/><circle cx="16.5" cy="10" r="2.4" fill="currentColor"/></svg>' + (st.sol ? '✓ ' : '') + i18n.t('Ver el soluto');
    sol.style.left = movil.matches ? '' : (epi.offsetLeft + epi.offsetWidth + 8) + 'px';   // justo detrás del de las gafas, mida lo que mida su texto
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
    if (k === 'aguaMatraz') {
      if (m.tapon) { aviso('mal', i18n.t('El matraz está tapado.')); return; }
      if (lab.pp && lab.pp.en === 'matraz') { aviso('mal', i18n.t('Retira antes la pipeta.')); return; }
    }
    if (k === 'madreVaso') {
      if (!lab.madre.abierto) return;
      if (lab.madre.vol <= 0.5) { aviso('mal', i18n.t('El frasco de la madre está vacío.')); return; }
    }
    if ((k === 'aspirar' || k === 'soltar') && !(lab.pp && lab.pp.en === 'vaso')) return;
    lab.hold = k; despertar();
  }
  function terminarHold() {
    var k = lab.hold; lab.hold = null;
    if (k === 'aguaMatraz') { comprobarPasado(); if (guiada() && lab.trasv === 0 && lab.mat.ms <= 0 && !lab.avisoAgua) { lab.avisoAgua = true; aviso('info', i18n.t('Todavía no has pasado la madre. Puedes poner antes algo de agua, pero deja sitio de sobra para lo que trae la pipeta.')); } }
    if (k === 'madreVaso') avisoPorcion();
    if (k === 'aguaVaso' && lab.vaso.agua > 0.3 && !lab.avisoVaso) { lab.avisoVaso = true; aviso('mal', i18n.t(guiada() ? 'Has echado agua al vaso: lo que pipetees de ahí ya no será madre de {c}, sino algo más diluido que no conoces. El vaso tiene que estar limpio y seco. Empieza de nuevo con ↺.' : 'Has echado agua al vaso: lo que pipetees de ahí ya no será madre de {c}, sino algo más diluido que no conoces.', { c: c1Texto() })); }
    if (k === 'aspirar' || k === 'soltar') finRueda();
    todo();
  }
  function finRueda() { if (drag) drag.avisado = false; }
  var despierto = false, tPrev = 0;
  function despertar() { if (!despierto) { despierto = true; tPrev = performance.now(); requestAnimationFrame(bucle); } }
  function bucle(t) {
    var dt = clamp((t - tPrev) / 1000, 0, .05); tPrev = t;   // el primer fotograma puede traer una hora anterior a la del toque
    var v = lab.vaso, m = lab.mat, activo = false, h = lab.hold, p = lab.pp, M = lab.madre;
    if (h === 'aguaVaso') { var q = 9 * dt; v.vw += q; v.agua += q; lab.lav -= q; if (v.vw > 112) { v.vw = 112; if (!lab.vasoLleno) { lab.vasoLleno = true; aviso('mal', i18n.t('El vaso está lleno.')); } } activo = true; }
    if (h === 'madreVaso') {
      var cabe = Math.min(M.vol, 112 - v.vw), qm = Math.min(11 * dt, Math.max(0, cabe));
      if (cabe <= 0) { var lleno = v.vw >= 112; lab.hold = null; avisoPorcion(); if (lleno && !lab.vasoLleno) { lab.vasoLleno = true; aviso('mal', i18n.t('El vaso está lleno.')); } else if (M.vol <= 0.5) aviso('mal', i18n.t('El frasco de la madre está vacío.')); }
      else { M.vol -= qm; v.vw += qm; v.ms += qm * c1gmL(); }
      activo = true;
    }
    if (h === 'aguaMatraz') { var c = MZ.V / (enCuello() ? 60 : 14) * dt,   // en el cuello se aprieta menos el frasco
      antes = m.vol; m.vol = Math.min(MZ.Vmax, m.vol + c); lab.lav -= c; if (antes > 0.5 && m.ms > 0) m.mix *= Math.pow(antes / m.vol, .8); activo = true; }
    if (h === 'gota') { lab.tGota += dt; if (lab.tGota > .42) { lab.tGota = 0; soltarGota(); } activo = true; }
    if (h === 'aspirar' || h === 'soltar') { girarRueda((h === 'aspirar' ? -1 : 1) * 70 * dt); activo = true; }
    // la pipeta escurre en el matraz
    if (p && p.dren) {
      var sale = Math.min(p.vol + p.aire, p.tipo / 3.2 * dt), aire = Math.min(p.aire, sale), liq = sale - aire, cp = p.vol > 0 ? p.ms / p.vol : 0;
      p.aire -= aire; p.vol -= liq; p.ms -= liq * cp; m.ms += liq * cp; m.vol = Math.min(MZ.Vmax, m.vol + liq); lab.vEnt += liq;
      if (p.antes > 0.5) m.mix = Math.min(m.mix, .45);
      if (p.vol + p.aire <= 0.0005) finVaciado();
      activo = true;
    }
    // gotas que caen
    for (var i = lab.gotas.length - 1; i >= 0; i--) {
      var g = lab.gotas[i];
      if (t - g.t0 >= g.dur) { lab.gotas.splice(i, 1); var a0 = m.vol; m.vol = Math.min(MZ.Vmax, m.vol + GOTA); lab.lav -= GOTA; if (a0 > 0.5 && m.ms > 0) m.mix *= Math.pow(a0 / m.vol, .8); comprobarPasado(); if (!lab.gotas.length) { pintarCuaderno(); pintarMandos(); } }
      activo = true;
    }
    if (lab.gotero > t) activo = true;
    if (drag && drag.mov) activo = true;
    if (drag && drag.tipo === 'lavador' && drag.tVaso && !lab.hold && t - drag.tVaso >= 450) empezarHold('aguaVaso');
    if (lab.anim) { if (t - lab.anim.t0 >= lab.anim.dur) { var f = lab.anim.fin; lab.anim = null; if (f) f(); todo(); } activo = true; }
    dibujar();
    if (activo) requestAnimationFrame(bucle); else { despierto = false; }
  }

  // ===== Puntero y teclado sobre el banco =====
  function punto(ev) { var p = svg.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); }
  var arrastraOjo = false;
  function moverOjo(y) { lab.ojo = clamp(y, MZ.yTop + 12, MZ.yc - 4); if (Math.abs(lab.ojo - MZ.yAforo) < 2.2) lab.ojo = MZ.yAforo; dibujar(); }
  function unaVez(tipo, s) { if (drag) { if (drag.avisado === s) return; drag.avisado = s; aviso(tipo, s); } else if (lab.ultAviso !== s) { lab.ultAviso = s; aviso(tipo, s); } }
  function objetivoLav(T) {   // ¿sobre qué está la punta del frasco lavador?
    var m = lab.mat;
    if (Math.abs(T.x - VX) < VR - 6 && T.y > VTOP - 170 && T.y < VTOP + 12) return 'aguaVaso';
    var yb = MZ.yTop, ancho = MZ.rout + 6;
    if (Math.abs(T.x - PX) < ancho && T.y > yb - 150 && T.y < yb + 8) {
      if (m.tapon) { unaVez('mal', i18n.t('El matraz está tapado.')); return null; }
      if (lab.pp && lab.pp.en === 'matraz') { unaVez('mal', i18n.t('Retira antes la pipeta.')); return null; }
      return 'aguaMatraz';
    }
    return null;
  }
  function objetivoMadre() {   // ¿sobre qué está la boca del frasco de la madre?
    var x = MADRE_X + drag.x - drag.x0, y = MADRE_Y + drag.y - drag.y0;
    if (Math.abs(x - (VX - 20)) < VR + 4 && y > VTOP - 190 && y < VTOP + 14) { if (lab.madre.vol <= 0.5) { unaVez('mal', i18n.t('El frasco de la madre está vacío.')); return null; } return 'madreVaso'; }
    if (Math.abs(x - PX) < MZ.rout + 26 && y > MZ.yTop - 170 && y < MZ.yTop + 20) unaVez('mal', i18n.t('Con el frasco no se mide. La madre se pasa al matraz con la pipeta, que es la que dice cuánta llevas.'));
    return null;
  }
  function girar() {
    var ang = clamp((drag.x - drag.x0) * 1.5, -180, 180), a = Math.abs(ang); lab.giro = ang;
    if (a >= 165) drag.arriba = true;
    else if (a <= 25 && drag.arriba) { drag.arriba = false; contarInversion(); pintarCuaderno(); }
  }
  function empezarArr(k, p0) {
    var m = lab.mat, p = lab.pp;
    if (k === 'tapon') { m.tapon = false; lab.giro = 0; }
    else if (k === 'got') { clearTimeout(drag.reloj); if (lab.hold === 'gota') terminarHold(); lab.got = false; }
    else if (k === 'matraz' && !m.tapon) { if (m.vol > 1) aviso('mal', i18n.t('Sin tapón se derramaría todo. Tapa primero el matraz.')); drag = null; return; }
    else if (k === 'madre' && !lab.madre.abierto) { aviso('mal', i18n.t(lab.epi || !guiada() ? 'El frasco está cerrado: tócalo para abrirlo.' : 'El frasco está cerrado. Antes de abrirlo, ponte las gafas y los guantes.')); drag = null; return; }
    else if (k.slice(0, 3) === 'pip' && k !== 'pipeta') { var d0 = drag; if (!tomarPipeta(+k.slice(3), true)) { drag = null; todo(); return; } drag = d0; drag.tipo = 'pipeta'; drag.off = pipGeo(lab.pp.tipo).hB1 + 14; }
    else if (k === 'pipeta') { if (p.dren) { drag = null; return; } var pos = ppPos(); p.previo = p.en; drag.off = pos.y - p0.y; drag.x0 = p0.x; p.en = 'mano'; }
    pintarMandos();
  }
  function finArr() {
    if (!drag) return;
    var d = drag, k = d.tipo, m = lab.mat, p = lab.pp, cerca = d.y < MZ.yc + 30;
    drag = null; clearTimeout(d.reloj);
    if (!d.mov) {
      if (k === 'madre') { accionFrasco(); return; }
      if (k === 'got' && lab.got) { if (lab.hold === 'gota') terminarHold(); else soltarGota(); }
      if (k === 'pipeta' && p && p.en === 'matraz') vaciarPipeta();
      todo(); return;
    }
    if (k === 'lavador' || k === 'madre') { if (lab.hold) { terminarHold(); return; } }
    else if (k === 'rueda') { if (lab.hold) lab.hold = null; }
    else if (k === 'tapon') { if (Math.abs(d.x - PX) < 66 && cerca) accionTapar(); }
    else if (k === 'got') { if (Math.abs(d.x - PX) < 52 && cerca) { if (m.tapon) aviso('mal', i18n.t('El matraz está tapado.')); else if (p && p.en === 'matraz') aviso('mal', i18n.t('Retira antes la pipeta.')); else lab.got = true; } }
    else if (k === 'matraz') { if (d.arriba) contarInversion(); lab.giro = 0; }
    else if (k === 'pipeta' && p) {
      var x = d.x, y = Math.min(d.y + d.off, APOYO - 4), lleno = ppLleno() > 0.02, vuelve = function () { if (lleno) pipetaAlVaso(p.y); else lab.pp = null; };
      if (Math.abs(x - VX) < VR + 26 && y > VTOP - 60) pipetaAlVaso(y);
      else if (Math.abs(x - PX) < 64 && y < MZ.yc + 60 && y > MZ.yTop - 150) { if (!pipetaAlMatraz()) vuelve(); }
      else if (Math.abs(x - FR) < 66 && y > APOYO - 250) { lab.deFrasco = true; aviso('mal', i18n.t('Del frasco no se pipetea: si la pipeta lleva algo, estropeas toda la madre. Vierte un poco en el vaso y pipetea de ahí.')); vuelve(); }
      else if (lleno) { aviso('info', i18n.t('La pipeta tiene disolución dentro: no se deja en el soporte ni en la mesa. Vuelve al vaso.')); pipetaAlVaso(p.y); }
      else lab.pp = null;
    }
    todo();
  }
  // En los móviles, touch-action dentro de un SVG no basta: mientras hay algo cogido, se frena el desplazamiento de la página
  ['touchstart', 'touchmove'].forEach(function (kk) { svg.addEventListener(kk, function (ev) { if (drag || arrastraOjo) ev.preventDefault(); }, { passive: false }); });
  svg.addEventListener('pointerdown', function (ev) {
    if (ev.target.closest('#ojo')) { arrastraOjo = true; try { svg.setPointerCapture(ev.pointerId); } catch (e) { } ev.preventDefault(); return; }
    var h = ev.target.closest('[data-arr]');
    if (!h && movil.matches && !drag) { pan = { cx: ev.clientX, x0: vistaX, mov: false }; cancelAnimationFrame(animVista); return; }
    if (!h || lab.anim || drag) return;
    var p = punto(ev), k = h.getAttribute('data-arr');
    drag = { tipo: k, x0: p.x, y0: p.y, x: p.x, y: p.y, px: p.x, py: p.y, mov: false, off: 0 };
    try { svg.setPointerCapture(ev.pointerId); } catch (e) { }
    ev.preventDefault();
    if (k === 'got' && lab.got) drag.reloj = setTimeout(function () { if (drag && drag.tipo === 'got' && !drag.mov) empezarHold('gota'); }, 350);
    if (k === 'rueda') { drag.mov = true; lab.movRueda = false; despertar(); }
  });
  svg.addEventListener('pointermove', function (ev) {
    if (arrastraOjo) { moverOjo(punto(ev).y); return; }
    if (pan) { var dx = (ev.clientX - pan.cx) * 520 / svg.clientWidth; if (Math.abs(dx) > 4) pan.mov = true; if (pan.mov) ponerVista(pan.x0 - dx); return; }
    if (!drag) return;
    var p = punto(ev), k = drag.tipo;
    if (!drag.mov) { if (Math.hypot(p.x - drag.x0, p.y - drag.y0) < 5) return; drag.mov = true; empezarArr(k, p); if (!drag) return; k = drag.tipo; despertar(); }
    drag.px = drag.x; drag.py = drag.y; drag.x = p.x; drag.y = p.y;
    if (k === 'rueda') girarRueda(drag.y - drag.py);
    else if (k === 'lavador') {
      var o = objetivoLav({ x: LAV_PUNTA[0] + p.x - drag.x0, y: LAV_PUNTA[1] + p.y - drag.y0 });
      // sobre el vaso espera un momento antes de echar agua: al pasar de largo hacia el matraz no debe mojar la madre
      if (o === 'aguaVaso' && lab.hold !== 'aguaVaso') { if (!drag.tVaso) drag.tVaso = performance.now(); if (performance.now() - drag.tVaso < 450) o = null; } else if (o !== 'aguaVaso') drag.tVaso = 0;
      if (o !== lab.hold) { var dd = drag; if (lab.hold) terminarHold(); drag = dd; if (o) empezarHold(o); }
    }
    else if (k === 'madre') { var om = objetivoMadre(); if (om !== lab.hold) { var d2 = drag; if (lab.hold) terminarHold(); drag = d2; if (om) empezarHold(om); } }
    else if (k === 'matraz') girar();
    if ((k === 'pipeta' || k === 'madre') && movil.matches) {   // en el móvil, el banco pasa de una zona a otra al llegar al borde
      if (st.zona === 'izq' && p.x > 528) irZona('matraz');
      else if (st.zona === 'matraz' && p.x < 448) irZona('izq');
    }
    if (despierto) return;
    dibujar();
  });
  var pan = null;
  function finPan() {   // al soltar, se queda en la zona hacia la que se ha deslizado
    var p = pan; pan = null; if (!p || !p.mov) return;
    var d = vistaX - p.x0; irZona(Math.abs(d) > 50 ? (d > 0 ? 'matraz' : 'izq') : (p.x0 > (XP + XM) / 2 ? 'matraz' : 'izq'));
  }
  ['pointerup', 'pointercancel'].forEach(function (kk) { svg.addEventListener(kk, function () { if (arrastraOjo) { arrastraOjo = false; pintarCuaderno(); } finPan(); finArr(); }); });
  svg.addEventListener('keydown', function (ev) {
    if (ev.target.closest && ev.target.closest('#ojo') && (ev.key === 'ArrowUp' || ev.key === 'ArrowDown')) { ev.preventDefault(); moverOjo(lab.ojo + (ev.key === 'ArrowUp' ? -2 : 2) * (ev.shiftKey ? 5 : 1)); var o = svg.querySelector('#ojo'); if (o) o.focus(); }
  });


  // ===== Pasos del guion (Guiada) =====
  var PASOS = [
    ['Calcular cuánta madre necesitas', 'Primero, el soluto que debe tener tu disolución: m = c₂ · V₂, con V₂ en litros. Después, en qué volumen de madre está ese soluto: V₁ = m / c₁.'],
    ['Gafas, guantes y un poco de madre en el vaso', 'Toca el frasco para abrirlo y llévalo hasta el vaso: vierte algo más de lo que vas a pipetear. ¿Por qué no pipetear del frasco? Si la pipeta lleva algo, estropea toda la madre.'],
    ['Elegir la pipeta y llenarla por encima de la marca', 'Una pipeta aforada mide un solo volumen. Llévala al vaso, con la punta bien hundida, y arrastra hacia arriba la rueda del aspirador. Nunca se aspira con la boca.'],
    ['Enrasar la pipeta', 'Arrastra la rueda hacia abajo, despacio, hasta que el fondo del menisco toque la marca. Mira la vista ampliada.'],
    ['Pasar al matraz y dejar escurrir', 'Destapa el matraz, lleva la pipeta a su boca y tócala para que se vacíe sola. La gota que queda en la punta no se sopla: la pipeta está calibrada contando con ella.'],
    ['Añadir agua y enrasar gota a gota', 'Agua hasta cerca del aforo con el frasco lavador y, al final, con el cuentagotas: déjalo sobre la boca y tócalo. No se añade «tanta agua»: se llena hasta el aforo, que es lo que fija el volumen final.'],
    ['Tapar e invertir diez veces', 'Pon el tapón y voltea el matraz arrastrándolo hacia un lado. Antes, mira el color: abajo está lo que salió de la pipeta.'],
    ['Calcular la concentración y etiquetar', 'c₂ = c₁ · V₁ / V₂, con lo que has medido.']
  ];
  function pasosCurso() { var p = PASOS.map(function (q) { return [i18n.t(q[0]), i18n.t(q[1] || '')]; }); if (bach()) { p[0][1] = i18n.t('Primero, el soluto que debe tener tu disolución: n = c₂ · V₂, con V₂ en litros. Después, en qué volumen de madre está: V₁ = n / c₁. Es lo mismo que c₁ · V₁ = c₂ · V₂.'); p[7][0] = i18n.t('Calcular c₂ con su incertidumbre y etiquetar'); } return p; }
  function pasoActual() {
    var p = lab.pp, m = lab.mat, t = Vp();
    if (!(cu.ms.ok && cu.V1.ok)) return 0;
    if (lab.trasv === 0) {
      var suya = p && p.tipo === t, conLiq = suya && ppLleno() > 0.05;
      if (!conLiq && !(lab.epi && lab.vaso.vw >= t + 8)) return 1;
      if (!suya || (!p.sobre && !pipEnrasada())) return 2;
      if (p.en !== 'matraz' && !(pipEnrasada() && p.aire < 0.02)) return 3;
      return 4;
    }
    if (!m.enrasado) return 5;
    if (m.inv < 10) return 6;
    if (!(cu.V2.ok && cu.c2.ok && (!bach() || (cu.f.ok && cu.uc.ok)))) return 7;
    return 8;
  }

  // ===== Comprobaciones del cuaderno =====
  function solNec() { return c2() * datos().V / 1000; }                      // soluto que necesita la disolución (g o mol)
  function uRel() { var d = datos(); return Math.sqrt(Math.pow(MADRES[d.m].u / c1(), 2) + Math.pow(PIPETAS[d.pip].tol / d.pip, 2) + Math.pow(MZ.tol / d.V, 2)); }
  function comprobar(id) {
    var c = cu[id], v = num(c.v), d = datos(), sn = solNec(), us = bach() ? 'mol' : 'g', sim = bach() ? 'n' : 'm';
    c.ok = false; c.rara = false;
    if (/^\s*-?\d+\.\d+\s*$/.test(c.v)) c.v = c.v.trim().replace('.', ',');   // 1.25 se toma como 1,25
    if (c.v === '') return;
    if (isNaN(v)) { c.rara = true; tecnico('mal', i18n.t('Escribe solo el número, con coma decimal. La unidad ya está al lado.')); return; }
    if (id === 'ms') {
      if (Math.abs(v - sn * 1000) < sn * 10) { c.rara = true; tecnico('mal', i18n.t('Revisa las unidades: {V} mL son {L} L.', { V: d.V, L: sig(d.V / 1000, 3) })); return; }
      if (Math.abs(v - c1() * d.V / 1000) < sn * .005) { c.rara = true; tecnico('mal', i18n.t('Has usado la concentración de la madre. Tu disolución es la del encargo: {c}.', { c: concTexto() })); return; }
      if (Math.abs(v - sn) > sn * .006) { c.rara = true; tecnico('mal', i18n.t('No coincide. {s} = c₂ · V₂, con la concentración del encargo y el volumen en litros.', { s: sim })); return; }
      if (cifras(c.v) < 3 || cifras(c.v) > 4) { c.rara = true; tecnico('mal', i18n.t('El valor es correcto. Los datos tienen tres cifras significativas: escríbelo con tres.')); return; }
      c.ok = true; tecnico('bien', i18n.t('Correcto: tu disolución necesita {m} {u} de soluto. ¿En qué volumen de madre están?', { m: c.v, u: us }));
    } else if (id === 'V1') {
      if (!cu.ms.ok) { c.rara = true; tecnico('mal', i18n.t('Calcula primero cuánto soluto necesitas.')); return; }
      if (Math.abs(v - d.pip / 1000) < d.pip / 1000 * .01) { c.rara = true; tecnico('mal', i18n.t('Eso son litros. Aquí en mL, que es como se nombran las pipetas.')); return; }
      if (Math.abs(v - (d.V - d.pip)) < .01 * d.V && d.V - d.pip !== d.pip) { c.rara = true; tecnico('mal', i18n.t('Eso se parece al agua que vas a añadir. Se pregunta el volumen de madre, que es el que hay que medir bien.')); return; }
      if (Math.abs(v - d.pip) > d.pip * .006) { c.rara = true; tecnico('mal', i18n.t(v > d.V ? 'Sale más que el matraz entero: has dividido al revés. V₁ = {s} / c₁, con la concentración de la madre.' : 'No coincide. V₁ = {s} / c₁: el soluto que necesitas entre la concentración de la madre. Pásalo a mL.', { s: sim })); return; }
      c.ok = true; tecnico('bien', i18n.t('Correcto: en {V} mL de madre está justo ese soluto. Ponte las gafas y los guantes, abre el frasco y vierte un poco de madre en el vaso.', { V: d.pip }));
    } else if (id === 'V2') {
      if (Math.abs(v - d.V) > 0.001) { c.rara = true; tecnico('mal', i18n.t(Math.abs(v - d.V / 1000) < 1e-6 ? 'Aquí en mL: la tabla lo pide en esa unidad.' : 'El matraz aforado mide un solo volumen: el que lleva grabado.')); return; }
      c.ok = true; tecnico('bien', i18n.t('El matraz contiene {V} ± {t} mL a 20 °C cuando el menisco toca el aforo.', { V: coma(d.V, 2), t: coma(MZ.tol, 2) }));
    } else if (id === 'f') {
      var f = d.V / d.pip;
      if (Math.abs(v - 1 / f) < .01 / f) { c.rara = true; tecnico('mal', i18n.t('Al revés: el factor de dilución dice cuántas veces más diluida queda, V₂ / V₁.')); return; }
      if (Math.abs(v - f) > f * .01) { c.rara = true; tecnico('mal', i18n.t('No coincide. Factor de dilución = V₂ / V₁, con los dos volúmenes en la misma unidad.')); return; }
      c.ok = true; tecnico('bien', i18n.t('Correcto: tu disolución es {f} veces más diluida que la madre.', { f: c.v }));
    } else if (id === 'c2') {
      var ce = c2();
      if (Math.abs(v - c1()) < c1() * .0005) { c.rara = true; tecnico('mal', i18n.t('Esa es la concentración de la madre. La tuya es menor: el mismo soluto, en más volumen.')); return; }
      if (Math.abs(v - ce) > ce * .004) { c.rara = true; tecnico('mal', i18n.t('No coincide. c₂ = c₁ · V₁ / V₂, con V₁ = {a} mL y V₂ = {b} mL.', { a: d.pip, b: d.V })); return; }
      if (cifras(c.v) < 3 || cifras(c.v) > 4) { c.rara = true; tecnico('mal', i18n.t('El valor es correcto. Tus datos tienen tres cifras significativas: da el resultado con tres.')); return; }
      c.ok = true; tecnico('bien', i18n.t(bach() ? 'Correcto: c₂ = {c} mol/L. Falta su incertidumbre.' : 'Correcto: c₂ = {c} g/L. Esa es la concentración de tu disolución, y va en la etiqueta.', { c: c.v }));
    } else if (id === 'uc') {
      if (!cu.c2.ok) { c.rara = true; tecnico('mal', i18n.t('Calcula primero la concentración.')); return; }
      var u = num(cu.c2.v) * uRel();
      if (Math.abs(v - u) > u * .4) { c.rara = true; tecnico('mal', i18n.t('u(c₂) = c₂ · √((u(c₁) / c₁)² + (u(V₁) / V₁)² + (u(V₂) / V₂)²), con u(c₁) = {a} mol/L, u(V₁) = {b} mL y u(V₂) = {t} mL.', { a: sig(MADRES[d.m].u, 1), b: coma(PIPETAS[d.pip].tol, PIPETAS[d.pip].tol < .02 ? 3 : 2), t: coma(MZ.tol, 2) })); return; }
      if (cifras(c.v) > 2) { c.rara = true; tecnico('mal', i18n.t('El valor es correcto. Una incertidumbre se da con una cifra significativa (dos como mucho).')); return; }
      c.ok = true; tecnico('bien', i18n.t('Correcto: c₂ = {c} ± {u} mol/L.', { c: cu.c2.v, u: c.v }));
    }
  }

  // ===== Columna derecha =====
  var col = $('#col');
  function todo() { pintarMandos(); pintarCuaderno(); dibujar(); }
  function htmlGuion() {
    var pasos = pasosCurso(), d = datos();
    if (st.nivel === 'libre') {
      return '<section class="hoja libre" id="hoja-guion"><div class="cab"><h2>' + i18n.t('Práctica libre') + '</h2><span class="nota">' + nombreEnc(st.enc) + '</span></div>' +
        '<div class="obj">' + i18n.t('<b>Objetivo:</b> preparar {V} mL de disolución de sulfato de cobre(II) de {c} diluyendo la madre de {m}, y decir cuánto te fías de ella.', { V: d.V, c: concTexto(), m: c1Texto() }) + '</div>' +
        '<ol class="proc">' + pasos.map(function (p, i) { return '<li><i>' + (i + 1) + '</i>' + p[0] + '</li>'; }).join('') + '</ol>' +
        '<div class="obj">' + i18n.t('El material se coge y se lleva con el puntero, como en el laboratorio. El frasco se abre tocándolo y la rueda del aspirador se arrastra.') + '</div></section>';
    }
    var a = pasoActual();
    if (a >= 7 && !cu.guionTocado) cu.guionAbierto = false;
    var cab = '<button class="cab" id="b-guion" aria-expanded="' + cu.guionAbierto + '"><h2>' + i18n.t('Guion de la práctica') + '</h2><span class="nota"' + (a >= 8 ? ' style="color:var(--bien);font-weight:650"' : '') + '>' + (a >= 8 ? '✓ ' + i18n.t('8 de 8') : i18n.t('Paso {n} de 8', { n: a + 1 })) + ' ' + (cu.guionAbierto ? '▴' : '▾') + '</span></button>';
    if (!cu.guionAbierto) return '<section class="hoja cerrada" id="hoja-guion">' + cab + '</section>';
    return '<section class="hoja" id="hoja-guion">' + cab +
      '<div class="obj">' + i18n.t('<b>Objetivo:</b> preparar la disolución del encargo diluyendo la madre.') + '</div>' +
      '<ol class="proc">' + pasos.map(function (p, i) {
        return i < a ? '<li class="hecho"><i>✓</i>' + p[0] + '</li>' : i === a ? '<li class="ahora"><i>' + (i + 1) + '</i><div><b>' + p[0] + '</b><span>' + p[1] + '</span></div></li>' : '<li><i>' + (i + 1) + '</i>' + p[0] + '</li>';
      }).join('') + '</ol></section>';
  }
  function caja(id) {
    var c = cu[id], cls = 'caja' + (c.ok ? ' hecha' : c.rara ? ' rara' : '');
    return '<input class="' + cls + '" id="c-' + id + '" value="' + c.v.replace(/"/g, '') + '" inputmode="decimal" autocomplete="off"' + (c.ok && st.nivel === 'guiada' ? ' readonly' : '') + ' aria-label="' + id + '">';
  }
  function fila(sim, nom, id, inc) { return '<div class="fila"><div class="mag"><b>' + sim + '</b> <span>' + nom + '</span></div>' + caja(id) + '<div class="inc">' + inc + '</div><div class="tic">' + (cu[id].ok ? '✓' : '') + '</div></div>'; }
  function htmlFilas() {
    var d = datos(), h = '', tp = PIPETAS[d.pip].tol;
    h += fila(bach() ? 'n' : 'm', i18n.t('de soluto que necesito'), 'ms', bach() ? 'mol' : 'g');
    h += fila('V₁', i18n.t('de madre'), 'V1', cu.V1.ok ? '± ' + coma(tp, tp < .02 ? 3 : 2) + ' mL' : 'mL');
    h += fila('V₂', i18n.t('del matraz'), 'V2', '± ' + coma(MZ.tol, 2) + ' mL');
    if (bach()) h += fila('V₂ / V₁', i18n.t('factor'), 'f', '');
    h += fila('c₂', '= c₁ · V₁ / V₂', 'c2', ud());
    if (bach()) h += fila('u(c₂)', '', 'uc', 'mol/L');
    return h;
  }
  function real() {   // lo que de verdad hay en el matraz
    var m = lab.mat, d = datos(), ideal = d.pip * c1gmL(), cg = m.vol > 0 ? m.ms / (m.vol / 1000) : 0;
    return { c: aUd(cg), soluto: ideal > 0 ? m.ms / ideal : 0, exc: exceso() / d.V, vEnt: lab.vEnt };
  }
  function pct(x) { var a = Math.abs(x * 100); return coma(a, a < 0.095 ? 2 : 1) + ' %'; }
  function htmlInforme() {
    var r = real(), m = lab.mat, d = datos(), u = ' ' + ud(), h = '', v = lab.vaso;
    h += '<div class="res"><b>c₂ = ' + cu.c2.v + (bach() ? ' ± ' + cu.uc.v : '') + u + '</b><br>' + i18n.t('El encargo pedía {c}.', { c: concTexto() }) + '</div>';
    h += '<div class="etiqueta-fin">CuSO₄ · ' + cu.c2.v + u + ' · ' + hoy() + '</div>';
    h += '<div class="fia"><b>' + i18n.t('Control del técnico') + '</b><ul>';
    var dv = lab.vEnt - d.pip * lab.trasv, notas = [];
    if (lab.conAire) notas.push(i18n.t('entró aire en la pipeta'));
    if (lab.soplada) notas.push(i18n.t('soplaste la gota de la punta'));
    if (v.agua > 0.3) notas.push(i18n.t('había agua en el vaso'));
    h += '<li>' + i18n.t('Pipeta: pasaron {x} mL de madre', { x: coma(lab.vEnt + (lab.soplada ? PIP.R : 0), 2) }) + (Math.abs(dv) >= 0.005 ? ' (' + i18n.t(dv > 0 ? '{x} mL de más' : '{x} mL de menos', { x: coma(Math.abs(dv), 2) }) + ')' : '') + (notas.length ? '; ' + notas.join(', ') : '') + '.</li>';
    h += '<li>' + i18n.t('Soluto en el matraz: {x} del previsto', { x: coma(r.soluto * 100, 1) + ' %' }) + '.</li>';
    h += '<li>' + i18n.t('Enrase: {x}', { x: Math.abs(gotasExceso()) === 0 ? i18n.t('en el aforo') : (gotasExceso() > 0 ? i18n.t(gotasExceso() > 1 ? '{n} gotas de más' : '{n} gota de más', { n: gotasExceso() }) : i18n.t(gotasExceso() < -1 ? '{n} gotas de menos' : '{n} gota de menos', { n: -gotasExceso() })) + ' (' + pct(r.exc) + ')' }) + '.</li>';
    h += '<li>' + i18n.t('Homogénea: {n} inversiones.', { n: m.inv }) + '</li>';
    h += '<li>' + i18n.t('Concentración medida: {c}', { c: '<b>' + sig(r.c, 4) + u + '</b>' }) + '.</li></ul></div>';
    if (bach()) {
      var a = MADRES[d.m].u / c1() * 100, b = PIPETAS[d.pip].tol / d.pip * 100, e = MZ.tol / d.V * 100, f = function (x) { return coma(x, x < .095 ? 2 : 1); };
      h += '<div class="fia"><b>' + i18n.t('¿Cuánto te fías?') + '</b> ' + i18n.t('La madre aporta el {a} %, la pipeta el {b} % y el matraz el {e} %.', { a: f(a), b: f(b), e: f(e) }) + ' ' + i18n.t(a >= b && a >= e ? 'Lo que más pesa es la madre: una disolución diluida nunca es mejor que aquella de la que sale.' : 'Lo que más pesa es el material de vidrio: con una pipeta mayor, el error relativo sería menor.') + '</div>';
    }
    h += pregunta('mismo', i18n.t('¿Dónde hay más soluto: en los {a} mL que salieron de la pipeta o en los {b} mL de tu disolución?', { a: d.pip, b: d.V }), ['En la pipeta: estaba más concentrada', 'En el matraz: hay más líquido', 'El mismo en los dos'], 2, 'Eso es. El agua no añade ni quita soluto: el mismo soluto queda repartido en más volumen. De ahí sale c₁ · V₁ = c₂ · V₂.', 'Piensa qué has añadido al matraz después de vaciar la pipeta. ¿Llevaba soluto? Repítelo con «Ver el soluto» y cuenta los puntos.');
    h += pregunta('agua', i18n.t('Una compañera mide {a} mL de agua con una probeta y los añade a {b} mL de madre. ¿Consigue lo mismo que tú?', { a: d.V - d.pip, b: d.pip }), ['Sí, porque los volúmenes se suman', 'No: lo que hay que fijar es el volumen final, y eso lo hace el aforo', 'No: le queda siempre más concentrada'], 1, 'Correcto. Al mezclar, los volúmenes no se suman exactamente, y una probeta mide peor que un matraz aforado. Por eso no se añade «tanta agua»: se enrasa.', 'Piensa qué instrumento garantiza el volumen final de la disolución.');
    h += pregunta('sobra', '¿Qué haces con la madre que ha sobrado en el vaso?', ['Devolverla al frasco', 'Echarla al bidón de residuos de sales metálicas', 'Tirarla al fregadero con mucha agua'], 1, 'Correcto. Lo que sale del frasco no vuelve: podría estropear toda la madre. Y el cobre es tóxico para el medio acuático.', 'Recuerda por qué no has pipeteado directamente del frasco, y mira sus pictogramas.');
    return h;
  }
  function pregunta(id, enun, ops, buena, bien, mal) {
    var v = cu[id]; enun = i18n.t(enun); bien = i18n.t(bien); mal = i18n.t(mal); ops = ops.map(function (o) { return i18n.t(o); });
    return '<div class="opc"><p>' + enun + '</p><div class="opciones">' + ops.map(function (o, i) { return '<label class="' + (v === i ? (i === buena ? 'bien' : 'mal') : '') + '"><input type="radio" name="q-' + id + '" value="' + i + '"' + (v === i ? ' checked' : '') + ' data-buena="' + buena + '" data-bien="' + bien + '" data-mal="' + mal + '"> ' + o + '</label>'; }).join('') + '</div></div>';
  }
  function htmlCuaderno() {
    var h, d = datos(), tp = PIPETAS[d.pip].tol;
    if (st.nivel === 'libre') {
      h = '<section class="hoja crece" id="hoja-cuaderno"><div class="cab"><h2>' + i18n.t('Tu hoja') + '</h2><span class="nota">' + i18n.t('Aquí no se corrige') + '</span></div>';
      if (cu.tecnico) h += '<p class="tecnico ' + (cu.tecnico.tipo === 'bien' ? '' : cu.tecnico.tipo) + '" role="status">' + cu.tecnico.s + '</p>';
      h += '<div class="scroll" id="cu-scroll"><p class="obj">' + i18n.t('Apunta tus medidas y cálculos en el guion en papel. Estas casillas son solo para exportarlas; nadie las revisa.') + '</p>' + htmlFilas();
      h += '<p class="obj">' + i18n.t('<b>Material:</b> pipetas aforadas de 5 mL (± 0,015), 10 mL (± 0,02) y 25 mL (± 0,03), aspirador, matraz aforado de {V} mL (± {t} mL), vaso de 100 mL y frasco lavador.', { V: d.V, t: coma(MZ.tol, 2) }) + ' ' + (bach() ? i18n.t('Madre: {c} ± {u} mol/L.', { c: sig(c1(), 3), u: sig(MADRES[d.m].u, 1) }) : '') + '</p>';
      if (lab.entregado) { var r = real(); h += '<div class="fia"><b>' + i18n.t('Medida de control del técnico') + '</b><br>' + i18n.t('Concentración de tu disolución: {c}', { c: '<b>' + sig(r.c, 4) + ' ' + ud() + '</b>' }) + (lab.mat.inv < 8 ? '<br>' + i18n.t('La muestra de arriba y la de abajo no dan lo mismo: no es homogénea.') : '') + '<br>' + i18n.t('Compárala con la que has calculado y explica la diferencia en tu informe.') + '</div>'; }
      h += '</div><div class="pie"><button class="bot' + (lab.mat.tapon && !lab.entregado ? ' lleno' : '') + '" id="b-entregar"' + (lab.mat.tapon && lab.mat.vol > d.V * .5 ? '' : ' disabled') + '>' + i18n.t('Entregar al técnico') + '</button><button class="bot" id="b-csv">' + i18n.t('⤓ Exportar CSV') + '</button></div></section>';
      return h;
    }
    var fin = pasoActual() >= 8;
    h = '<section class="hoja crece" id="hoja-cuaderno"><div class="cab"><h2>' + i18n.t('Cuaderno') + '</h2><span class="nota">' + (fin ? nombreEnc(st.enc) : i18n.t('Tú escribes; el técnico revisa')) + '</span></div>';
    if (cu.tecnico) h += '<p class="tecnico ' + (cu.tecnico.tipo === 'bien' ? '' : cu.tecnico.tipo) + '" role="status">' + cu.tecnico.s + '</p>';
    h += '<div class="scroll" id="cu-scroll">' + htmlFilas();
    if (fin) h += htmlInforme();
    h += '</div><div class="pie"><span class="nota">' + i18n.t('Madre: {c}', { c: c1Texto() }) + '</span>' + (lab.mat.pasado || lab.trasv > 1 ? '<button class="bot lleno" id="b-repetir">' + i18n.t('↺ Repetir') + '</button>' : '<button class="bot" id="b-csv">' + i18n.t('⤓ Exportar CSV') + '</button>') + '</div></section>';
    return h;
  }
  function pintarCuaderno() {
    var activo = document.activeElement, idFoco = activo && activo.id, selIni = activo && activo.selectionStart;
    var aMedias = activo && activo.classList && activo.classList.contains('caja') ? activo.value : null;
    var sc = $('#cu-scroll'), top = sc ? sc.scrollTop : 0;
    col.innerHTML = htmlGuion() + htmlCuaderno();
    var sc2 = $('#cu-scroll'); if (sc2) sc2.scrollTop = top;
    var bg = $('#b-guion'); if (bg) bg.onclick = function () { cu.guionAbierto = !cu.guionAbierto; cu.guionTocado = true; pintarCuaderno(); };
    col.querySelectorAll('input.caja').forEach(function (inp) {
      inp.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); confirmar(inp); } });
      inp.addEventListener('change', function () { confirmar(inp); });
    });
    col.querySelectorAll('.opciones input').forEach(function (r) { r.onchange = function () { var id = r.name.slice(2), ok = r.value === r.dataset.buena; cu[id] = +r.value; tecnico(ok ? 'bien' : 'mal', ok ? r.dataset.bien : r.dataset.mal); pintarCuaderno(); anunciar(cu.tecnico.s); }; });
    var b;
    if ((b = $('#b-csv'))) b.onclick = exportarCSV;
    if ((b = $('#b-repetir'))) b.onclick = function () { empezar(); };
    if ((b = $('#b-entregar'))) b.onclick = function () { lab.entregado = true; cu.tecnico = null; pintarCuaderno(); anunciar(i18n.t('El técnico ha medido tu disolución.')); };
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
    var d = datos(), filas = [[i18n.t('Encargo'), st.nivel === 'guiada' ? st.enc : i18n.t('n.º {id}', { id: st.enc })], [i18n.t('Volumen (mL)'), d.V], [i18n.t('Concentración pedida'), concTexto()], [i18n.t('Concentración de la madre'), c1Texto()], [],
      [i18n.t(bach() ? 'n de soluto que necesito (mol)' : 'm de soluto que necesito (g)'), cu.ms.v], [i18n.t('V1 de madre (mL)'), cu.V1.v], [i18n.t('V2 del matraz (mL)'), cu.V2.v]];
    if (bach()) filas.push([i18n.t('Factor de dilución V2/V1'), cu.f.v], ['c2 (mol/L)', cu.c2.v], ['u(c2) (mol/L)', cu.uc.v]); else filas.push(['c2 (g/L)', cu.c2.v]);
    if ((st.nivel === 'guiada' && pasoActual() >= 8) || lab.entregado) filas.push([], [i18n.t('Concentración medida por el técnico'), sig(real().c, 4) + ' ' + ud()]);
    var csv = '\ufeff' + filas.map(function (r) { return r.map(function (c) { return '"' + String(c == null ? '' : c).replace(/"/g, '""') + '"'; }).join(';'); }).join('\r\n');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = 'dilucion-' + st.enc.toLowerCase() + '.csv'; document.body.appendChild(a); a.click(); a.remove();
  }

  // ===== Cabecera y arranque =====
  function pintarCabecera() {
    document.querySelectorAll('#nivel button').forEach(function (b) { b.classList.toggle('on', b.dataset.v === st.nivel); b.setAttribute('aria-pressed', b.dataset.v === st.nivel); });
    document.querySelectorAll('#curso button').forEach(function (b) { b.classList.toggle('on', b.dataset.v === st.curso); b.setAttribute('aria-pressed', b.dataset.v === st.curso); });
    var s = $('#encargo'), ids = Object.keys(st.nivel === 'guiada' ? ENCARGOS.guiada : ENCARGOS.libre);
    s.innerHTML = ids.map(function (id) { return '<option value="' + id + '"' + (id === st.enc ? ' selected' : '') + '>' + nombreEnc(id) + '</option>'; }).join('');
    var u = new URL(location.href); u.search = '';
    u.searchParams.set('nivel', st.nivel); u.searchParams.set('curso', st.curso); u.searchParams.set('encargo', st.enc);
    $('#enlace-clase').value = u.toString();
    try { history.replaceState(null, '', '?' + u.searchParams.toString()); } catch (e) { }
  }
  // En el móvil el banco se ve por partes y se desliza con el dedo; cada parte enseña solo la altura que necesita
  var XP = 30, XM = 426, vistaX = XP, animVista = null;
  function arribaZona(z) { return z === 'izq' ? 250 : 24; }
  function ponerVista(x) {
    vistaX = clamp(x, XP, XM);
    var t = (vistaX - XP) / (XM - XP), abajo = CANTO + 8, arriba = arribaZona('izq') + (arribaZona('matraz') - arribaZona('izq')) * t;
    svg.setAttribute('viewBox', vistaX.toFixed(1) + ' ' + arriba.toFixed(1) + ' 520 ' + (abajo - arriba).toFixed(1)); svg.style.aspectRatio = '520 / ' + (abajo - arriba).toFixed(1);
  }
  function irZona(z) {   // desliza hasta la zona con una animación corta
    var de = vistaX, a = z === 'izq' ? XP : XM, t0 = performance.now();
    if (st.zona !== z) { st.zona = z; pintarMandos(); dibujar(); document.querySelectorAll('#partes button').forEach(function (b) { b.classList.toggle('on', b.dataset.z === z); }); }
    cancelAnimationFrame(animVista);
    (function paso(t) { var u = clamp((t - t0) / 240, 0, 1), e = 1 - Math.pow(1 - u, 3); ponerVista(de + (a - de) * e); if (u < 1) animVista = requestAnimationFrame(paso); else ajustarVista(); })(t0);
  }
  function ajustarVista() {
    if (movil.matches) ponerVista(st.zona === 'izq' ? XP : XM);
    else { svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.style.aspectRatio = ''; }
    $('#banco').style.setProperty('--franja', movil.matches ? svg.offsetTop + 'px' : '0px');
    document.querySelectorAll('#partes button').forEach(function (b) { b.classList.toggle('on', b.dataset.z === st.zona); });
  }
  function empezar() {
    reiniciarLab(); reiniciarCuaderno(); st.zona = 'izq'; armado = null;
    dibujarFondo(); dibujarCartel(); pintarCabecera(); ajustarVista(); todo();
  }
  // Lo que borra el trabajo pide un segundo toque cuando ya hay algo hecho
  function hayTrabajo() { return !!lab && (lab.vaso.vw > 0.5 || lab.mat.vol > 0.5 || !!lab.pp || (cu && (cu.ms.v !== '' || cu.V1.v !== ''))); }
  var armado = null;
  function conSeguro(clave, fn) {
    if (!hayTrabajo() || (armado && armado.k === clave && Date.now() - armado.t < 6000)) { armado = null; fn(); return true; }
    armado = { k: clave, t: Date.now() };
    aviso('mal', i18n.t('Eso borra lo que llevas hecho. Si es lo que quieres, vuelve a pulsarlo.'));
    return false;
  }
  window.addEventListener('beforeunload', function (ev) { if (hayTrabajo() && !window.__sinAviso) { ev.preventDefault(); ev.returnValue = ''; } });
  crearMandos();
  $('#b-epi').onclick = ponerEpi;
  $('#b-sol').onclick = verSoluto;
  document.querySelectorAll('#nivel button').forEach(function (b) { b.onclick = function () { if (st.nivel === b.dataset.v) return; conSeguro('nivel' + b.dataset.v, function () { st.nivel = b.dataset.v; st.enc = st.nivel === 'guiada' ? 'A' : '1'; empezar(); }); }; });
  document.querySelectorAll('#curso button').forEach(function (b) { b.onclick = function () { if (st.curso === b.dataset.v) return; conSeguro('curso' + b.dataset.v, function () { st.curso = b.dataset.v; empezar(); }); }; });
  $('#encargo').onchange = function () { var v = this.value, s = this; if (!conSeguro('enc' + v, function () { st.enc = v; empezar(); })) s.value = st.enc; };
  $('#b-reiniciar').onclick = function () { conSeguro('reiniciar', function () { empezar(); anunciar(i18n.t('Material limpio. Empiezas de nuevo.')); }); };
  $('#b-ajustes').onclick = function () { var p = $('#pop-ajustes'); p.hidden = !p.hidden; this.setAttribute('aria-expanded', !p.hidden); };
  $('#b-copiar').onclick = function () { var i = $('#enlace-clase'); i.select(); try { navigator.clipboard.writeText(i.value).catch(function () { try { document.execCommand('copy'); } catch (e2) { } }); } catch (e) { document.execCommand('copy'); } this.textContent = i18n.t('Copiado'); var b = this; setTimeout(function () { b.textContent = i18n.t('Copiar enlace'); }, 1500); };
  $('#b-pantalla').onclick = function () { if (document.fullscreenElement) document.exitFullscreen(); else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen(); };
  document.querySelectorAll('#partes button').forEach(function (b) { b.onclick = function () { irZona(b.dataset.z); }; });
  document.querySelectorAll('.pestanas button').forEach(function (b) { b.onclick = function () { document.body.dataset.p = b.dataset.p; document.querySelectorAll('.pestanas button').forEach(function (q) { q.classList.toggle('on', q === b); }); colocarMandos(); }; });
  document.body.dataset.p = 'banco';
  window.addEventListener('resize', function () { ajustarVista(); colocarMandos(); dibujar(); });
  if (movil.addEventListener) movil.addEventListener('change', function () { dibujarCartel(); ajustarVista(); todo(); });
  empezar();
  window.__lab = function () { return { lab: lab, cu: cu, MZ: MZ, st: st, paso: st.nivel === 'guiada' ? pasoActual() : null, real: real(), pipG: ppG(), enrasada: pipEnrasada() }; };
})();
