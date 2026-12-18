// Importar enemigos y ataques desde archivos CSV (por ejemplo, descargados de Google Sheets).
// Los datos importados se guardan en este dispositivo y sustituyen a los de datos/datos.js, familia a familia.
window.JRPG = window.JRPG || {};
JRPG.datos = (function () {
  var ui = JRPG.ui, KEY = 'jrpg-datos-v1', PHASES = ['Muy rápida', 'Rápida', 'Normal', 'Lenta'];
  var log = null, armed = false;
  var orig = {enemigos: JSON.parse(JSON.stringify(DB.enemigos)), mazos: JSON.parse(JSON.stringify(DB.mazos)), familias: JSON.parse(JSON.stringify(DB.familias))};
  var saved = JRPG.store.get(KEY);
  if (saved && saved.enemigos && saved.mazos && saved.familias) { DB.enemigos = saved.enemigos; DB.mazos = saved.mazos; DB.familias = saved.familias; }

  function norm(s) { return String(s || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  function parseCSV(t) {
    t = t.replace(/^\uFEFF/, '');
    var first = t.split('\n')[0], sep = first.split(';').length > first.split(',').length ? ';' : ',';
    var rows = [], row = [], f = '', q = false;
    for (var i = 0; i < t.length; i++) {
      var c = t[i];
      if (q) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
      else if (c === '"') q = true;
      else if (c === sep) { row.push(f); f = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; row.push(f); f = ''; rows.push(row); row = []; }
      else f += c;
    }
    if (f !== '' || row.length) { row.push(f); rows.push(row); }
    return rows.filter(function (r) { return r.some(function (x) { return x.trim() !== ''; }); });
  }
  function col(h, name) { for (var i = 0; i < h.length; i++) if (norm(h[i]) === name) return i; return -1; }
  function num(v) { v = String(v == null ? '' : v).trim().replace(',', '.'); if (v === '' || v === '-') return null; var n = Number(v); return isNaN(n) ? NaN : n; }

  function fam(id, out) {
    if (!DB.familias.some(function (f) { return f.id === id; })) { DB.familias.push({id: id, max: 3}); out.push('Familia nueva «' + id + '»: máximo 3 por encuentro (cámbialo en datos.js si hace falta).'); }
  }
  function impEnemigos(rows, out) {
    var h = rows[0], ix = {}, names = ['familia', 'variante', 'rango', 'fase', 'ps', 'atq', 'def', 'mag', 'res', 'd.atq', 'd.def', 'd.mag', 'd.res', 'debil', 'resiste', 'absorbe', 'inmune'];
    names.forEach(function (n) { ix[n] = col(h, n); });
    var miss = names.slice(0, 13).filter(function (n) { return ix[n] < 0; });
    if (miss.length) { out.push('✗ Faltan columnas: ' + miss.join(', ')); return; }
    var nuevos = [], fams = [];
    rows.slice(1).forEach(function (r, k) {
      var g = function (n) { return ix[n] < 0 ? '' : (r[ix[n]] || '').trim(); };
      if (!g('familia') || !g('variante')) return;
      var v = {atq: num(g('atq')), def: num(g('def')), mag: num(g('mag')), res: num(g('res')), dA: num(g('d.atq')), dD: num(g('d.def')), dM: num(g('d.mag')), dR: num(g('d.res'))}, ps = num(g('ps')), rango = num(g('rango')) || 1;
      var e = {familia: g('familia'), nombre: g('variante'), rango: rango};
      if (ps === null) { e.ps = null; out.push('Pendiente: «' + e.nombre + '» no tiene PS; no saldrá hasta completarlo.'); }
      else {
        var bad = [ps].concat(Object.keys(v).map(function (x) { return v[x]; })).some(function (x) { return x === null || isNaN(x); });
        if (bad) { out.push('✗ Fila ' + (k + 2) + ' («' + e.nombre + '»): hay números vacíos o con letras.'); return; }
        var fase = g('fase'); if (PHASES.indexOf(fase) < 0) { out.push('Fase no reconocida en «' + e.nombre + '» («' + fase + '»). Usa: ' + PHASES.join(', ') + '.'); }
        e.fase = fase; e.ps = ps; for (var x in v) e[x] = v[x];
        e.debil = g('debil'); e.resiste = g('resiste'); e.absorbe = g('absorbe'); e.inmune = g('inmune');
      }
      nuevos.push(e); if (fams.indexOf(e.familia) < 0) fams.push(e.familia);
    });
    if (!nuevos.length) { out.push('✗ No he encontrado enemigos en el archivo.'); return; }
    DB.enemigos = DB.enemigos.filter(function (e) { return fams.indexOf(e.familia) < 0; }).concat(nuevos);
    fams.forEach(function (f) { fam(f, out); });
    out.push('✓ ' + nuevos.length + ' enemigos importados (familias: ' + fams.join(', ') + ').');
  }
  function impMazos(rows, out) {
    var h = rows[0], iD = -1;
    for (var i = 0; i < h.length; i++) { var n = norm(h[i]); if (n === 'd10' || n === 'd8') { iD = i; if (n === 'd8') { out.push('✗ La columna se llama «d8»: el juego usa d10. Cambia el encabezado a «d10» y los rangos (1-4, 5-7, 8-9, 10) y vuelve a importar.'); return; } } }
    var ix = {familia: col(h, 'familia'), ataque: col(h, 'ataque'), tipo: col(h, 'tipo'), obj: col(h, 'objetivo y movimiento'), alc: col(h, 'alcance'), dados: col(h, 'dados base'), r1: col(h, 'extra r1'), efecto: col(h, 'efecto')};
    if (iD < 0 || ix.familia < 0 || ix.ataque < 0 || ix.dados < 0 || ix.r1 < 0) { out.push('✗ Faltan columnas (Familia, d10, Ataque, Tipo, Objetivo y movimiento, Alcance, Dados base, Extra R1-R4, Efecto).'); return; }
    var nuevos = [], fams = [];
    rows.slice(1).forEach(function (r) {
      var g = function (k) { return ix[k] < 0 ? '' : (r[ix[k]] || '').trim(); };
      if (!g('familia') || !g('ataque')) return;
      var ex = [0, 1, 2, 3].map(function (j) { var v = num(r[ix.r1 + j]); return v === null || isNaN(v) ? 0 : v; });
      var d = g('dados') || '-'; if (['ATQ', 'MAG', 'Fijos', '-'].indexOf(d) < 0) out.push('Dados base «' + d + '» en «' + g('ataque') + '»: usa ATQ, MAG, Fijos o -.');
      nuevos.push({familia: g('familia'), d10: (r[iD] || '').trim(), ataque: g('ataque'), tipo: g('tipo'), objetivo: g('obj'), alcance: num(g('alc')) || 0, dados: d, extra: ex, efecto: g('efecto')});
      if (fams.indexOf(g('familia')) < 0) fams.push(g('familia'));
    });
    if (!nuevos.length) { out.push('✗ No he encontrado ataques en el archivo.'); return; }
    fams.forEach(function (f) {
      var cubre = {}; nuevos.filter(function (m) { return m.familia === f; }).forEach(function (m) { ui.valores(m.d10).forEach(function (v) { cubre[v] = 1; }); });
      var falta = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter(function (v) { return !cubre[v]; });
      if (falta.length) out.push('Aviso: en ' + f + ' el d10 no cubre ' + falta.join(', ') + '.');
    });
    DB.mazos = DB.mazos.filter(function (m) { return fams.indexOf(m.familia) < 0; }).concat(nuevos);
    out.push('✓ ' + nuevos.length + ' ataques importados (familias: ' + fams.join(', ') + ').');
  }
  function procesar(nombre, texto) {
    var out = [], rows = parseCSV(texto);
    if (rows.length < 2) out.push('✗ El archivo está vacío.');
    else {
      var h = rows[0].map(norm);
      if (h.indexOf('variante') >= 0 && h.indexOf('ps') >= 0) impEnemigos(rows, out);
      else if (h.indexOf('ataque') >= 0) impMazos(rows, out);
      else out.push('✗ No reconozco este archivo (debe ser la tabla de enemigos o la de ataques).');
    }
    return {nombre: nombre, out: out};
  }
  function guardar() { JRPG.store.set(KEY, {enemigos: DB.enemigos, mazos: DB.mazos, familias: DB.familias, fecha: new Date().toISOString()}); }

  function render() {
    var el = ui.$('datos'); if (!el) return;
    var pend = DB.enemigos.filter(function (e) { return e.ps == null; }).length, imp = JRPG.store.get(KEY);
    var h = '<h2>Datos del juego</h2>' +
      '<div class="muted">Aquí cargas enemigos y ataques desde hojas de cálculo. En Google Sheets: abre la pestaña, <b>Archivo → Descargar → Valores separados por comas (.csv)</b>, y elige aquí los archivos. Puedes cargar los dos a la vez.</div>' +
      '<div class="sub"><div class="label">Estado actual</div><div>' + DB.enemigos.length + ' enemigos · ' + DB.familias.length + ' familias · ' + DB.mazos.length + ' ataques' + (pend ? ' · ' + pend + ' con datos pendientes' : '') + '</div>' +
      '<div class="muted small">' + (imp ? 'Datos importados el ' + new Date(imp.fecha).toLocaleString('es-ES') : 'Se usan los datos originales de datos/datos.js') + '</div></div>' +
      '<label class="btn gold filebtn">Elegir archivos CSV<input type="file" id="csvin" accept=".csv,text/csv,text/plain" multiple hidden></label>' +
      '<div class="muted small">Tabla de enemigos: Familia, Variante, Rango, Fase, PS, ATQ, DEF, MAG, RES, D.ATQ, D.DEF, D.MAG, D.RES, Débil, Resiste, Absorbe, Inmune.<br>Tabla de ataques: Familia, d10, Ataque, Tipo, Objetivo y movimiento, Alcance, Dados base, Extra R1-R4, Efecto.<br>Al importar una familia se sustituyen todos sus enemigos (o ataques) por los del archivo; las demás no se tocan.</div>';
    if (log) h += '<div class="sub aviso"><div class="label">Resultado</div>' + log.map(function (f) { return '<div><b>' + ui.esc(f.nombre) + '</b></div>' + f.out.map(function (t) { return '<div class="' + (t.charAt(0) === '✗' ? 'warn' : '') + '">' + ui.esc(t) + '</div>'; }).join(''); }).join('') + '</div>';
    if (imp) h += '<button class="btn ghost" data-d="reset">' + (armed ? '¿Seguro? Pulsa otra vez' : 'Volver a los datos originales') + '</button>';
    el.innerHTML = h;
  }

  document.addEventListener('change', function (e) {
    if (e.target.id !== 'csvin') return;
    var files = Array.prototype.slice.call(e.target.files || []);
    Promise.all(files.map(function (f) { return f.text().then(function (t) { return {n: f.name, t: t}; }); })).then(function (list) {
      log = list.map(function (x) { return procesar(x.n, x.t); });
      guardar(); render();
    });
  });
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-d]'); if (!b) return;
    if (!armed) { armed = true; render(); setTimeout(function () { armed = false; render(); }, 4000); return; }
    DB.enemigos = JSON.parse(JSON.stringify(orig.enemigos)); DB.mazos = JSON.parse(JSON.stringify(orig.mazos)); DB.familias = JSON.parse(JSON.stringify(orig.familias));
    JRPG.store.del(KEY); armed = false; log = [{nombre: 'Datos originales', out: ['✓ Restaurados los datos de datos/datos.js.']}]; render();
  });
  return {render: render};
})();
