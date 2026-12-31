// Edición de enemigos y jefes (solo director): lee y guarda CSV/Enemigos.csv directamente en GitHub.
window.JRPG = window.JRPG || {};

JRPG.editor = (function () {
  var ui = JRPG.ui;
  var API = 'https://api.github.com/repos/PoleoDeMenta/TTRPG/contents/CSV/Enemigos.csv';
  var RAMA = 'main';
  var TOKEN = 'jrpg-gh-token';
  var BORRADOR = 'jrpg-editor-borrador-v1';

  var doc = null;       // {sha, sep, eol, bom, head, rows, dirty}
  var familia = null;   // nombre de la familia abierta
  var aviso = '';       // mensaje para el director
  var ocupado = false;

  var FAMILIA = ['Máximo', 'Rango de XP', 'Comportamiento', 'Fases por PS'];
  var VARIANTE = ['Variante', 'Rango', 'Fase', 'PS', 'ATQ', 'DEF', 'MAG', 'RES', 'D.ATQ', 'D.DEF', 'D.MAG', 'D.RES',
    'Débil', 'Resiste', 'Absorbe', 'Inmune', 'Nº mínimo', 'Nº máximo'];
  var ATAQUE = ['d10', 'Ataque', 'Tipo', 'Objetivo y movimiento', 'Alcance', 'Dados base',
    'Extra R1', 'Extra R2', 'Extra R3', 'Extra R4', 'Efecto'];
  var LARGOS = ['Comportamiento', 'Fases por PS', 'Efecto'];
  var ANCHOS = ['Variante', 'Ataque', 'Objetivo y movimiento'];
  var NUMEROS = ['Máximo', 'Rango de XP', 'Rango', 'PS', 'ATQ', 'DEF', 'MAG', 'RES', 'Nº mínimo', 'Nº máximo',
    'Alcance', 'Extra R1', 'Extra R2', 'Extra R3', 'Extra R4'];
  var OPCIONES = {
    'Fase': ['', 'Muy rápida', 'Rápida', 'Normal', 'Lenta'],
    'Tipo': ['', 'Físico', 'Mágico', 'Cura', 'Otro'],
    'Dados base': ['ATQ', 'MAG', 'RES', 'Fijos', '-']
  };

  // ---- CSV ----
  function leerCSV(texto) {
    var bom = texto.charAt(0) === '\uFEFF';
    if (bom) texto = texto.slice(1);
    var primera = texto.split('\n')[0];
    var sep = primera.split(';').length > primera.split(',').length ? ';' : ',';
    var eol = /\r\n/.test(primera + '\n') || primera.slice(-1) === '\r' ? '\r\n' : '\n';
    var filas = [], fila = [], celda = '', comillas = false;
    for (var i = 0; i < texto.length; i++) {
      var c = texto[i];
      if (comillas) {
        if (c !== '"') celda += c;
        else if (texto[i + 1] === '"') { celda += '"'; i++; }
        else comillas = false;
      }
      else if (c === '"') comillas = true;
      else if (c === sep) { fila.push(celda); celda = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && texto[i + 1] === '\n') i++;
        fila.push(celda); celda = ''; filas.push(fila); fila = [];
      }
      else celda += c;
    }
    if (celda !== '' || fila.length) { fila.push(celda); filas.push(fila); }
    var head = filas.shift();
    return {sep: sep, eol: eol, bom: bom, head: head, rows: filas};
  }

  function escribirCSV(d) {
    return (d.bom ? '\uFEFF' : '') + [d.head].concat(d.rows).map(function (fila) {
      return fila.map(function (v) {
        return v.indexOf(d.sep) >= 0 || /["\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
      }).join(d.sep);
    }).join(d.eol) + d.eol;
  }

  function get(fila, col) { return fila[doc.head.indexOf(col)] || ''; }
  function set(fila, col, v) {
    var i = doc.head.indexOf(col);
    while (fila.length <= i) fila.push('');
    fila[i] = v;
  }
  function filas(registro, fam) {
    return doc.rows.filter(function (r) {
      return get(r, 'Registro').trim().toLowerCase() === registro && (fam === undefined || get(r, 'Familia') === fam);
    });
  }
  function nueva(registro, fam, valores) {
    var r = doc.head.map(function () { return ''; });
    set(r, 'Registro', registro);
    set(r, 'Familia', fam);
    Object.keys(valores || {}).forEach(function (k) { set(r, k, valores[k]); });
    return r;
  }

  // ---- GitHub ----
  function token() { return JRPG.store.get(TOKEN); }

  function pedir(url, opciones) {
    opciones = opciones || {};
    opciones.cache = 'no-store';
    opciones.headers = {Authorization: 'Bearer ' + token(), Accept: 'application/vnd.github+json'};
    return fetch(url, opciones).then(function (res) {
      if (res.ok) return res.json();
      var e = new Error(
        res.status === 401 ? 'La clave no es válida o ha caducado.' :
        res.status === 403 || res.status === 404 ? 'La clave no tiene permiso sobre el repositorio (Contents: Read and write).' :
        res.status === 409 || res.status === 422 ? 'El CSV ha cambiado en GitHub desde que lo abriste. Pulsa «Volver a cargar» y repite tus cambios.' :
        'GitHub ha respondido con el error ' + res.status + '.'
      );
      throw e;
    }, function () { throw new Error('Sin conexión con GitHub.'); });
  }

  function deBase64(b) {
    var bin = atob(b.replace(/\s/g, ''));
    var bytes = Uint8Array.from(bin, function (c) { return c.charCodeAt(0); });
    return new TextDecoder('utf-8', {ignoreBOM: true}).decode(bytes);
  }
  function aBase64(t) {
    var bin = '';
    new TextEncoder().encode(t).forEach(function (b) { bin += String.fromCharCode(b); });
    return btoa(bin);
  }

  function cargar() {
    ocupado = true; aviso = 'Cargando…'; pintar();
    pedir(API + '?ref=' + RAMA).then(function (j) {
      doc = leerCSV(deBase64(j.content));
      doc.sha = j.sha;
      doc.dirty = false;
      familia = null;
      JRPG.store.del(BORRADOR);
      aviso = '';
    }).catch(function (e) { aviso = e.message; }).then(function () { ocupado = false; pintar(); });
  }

  function guardar() {
    var errores = validar();
    if (errores.length) { aviso = 'No se ha guardado:\n' + errores.join('\n'); pintar(); window.scrollTo(0, 0); return; }
    ocupado = true; aviso = 'Guardando…'; pintar();
    pedir(API, {method: 'PUT', body: JSON.stringify({
      message: 'Editar enemigos desde la app',
      content: aBase64(escribirCSV(doc)),
      sha: doc.sha,
      branch: RAMA
    })}).then(function (j) {
      doc.sha = j.content.sha;
      doc.dirty = false;
      JRPG.store.del(BORRADOR);
      aviso = 'Guardado. La app tarda unos minutos en actualizarse; después recárgala.';
    }).catch(function (e) { aviso = e.message; }).then(function () {
      ocupado = false; pintar(); window.scrollTo(0, 0);
    });
  }

  // Las mismas comprobaciones que hace crear_kit.py con los enemigos.
  function validar() {
    var errores = [], nombres = {};
    var entero = function (v) { return /^\s*\d+\s*$/.test(v) && +v >= 1; };

    doc.rows.forEach(function (r) {
      NUMEROS.forEach(function (c) {
        var v = get(r, c).trim();
        if (v && v !== 'null' && isNaN(Number(v))) errores.push(get(r, 'Familia') + ': «' + c + '» debe ser un número (pone «' + v + '»).');
      });
    });

    filas('familia').forEach(function (f) {
      var n = get(f, 'Familia');
      if (nombres[n]) errores.push('La familia «' + n + '» está repetida.');
      nombres[n] = true;

      if (!get(f, 'Rango de XP').trim()) {
        filas('enemigo', n).forEach(function (e) {
          var min = get(e, 'Nº mínimo'), max = get(e, 'Nº máximo');
          if (!entero(min) || !entero(max) || +max < +min) {
            errores.push(n + ', rango ' + get(e, 'Rango') + ': revisa Nº mínimo y Nº máximo.');
          }
        });
      }

      var ataques = filas('ataque', n);
      if (!ataques.length) return;
      var veces = {};
      for (var i = 0; i < ataques.length; i++) {
        var d = get(ataques[i], 'd10').trim();
        if (!/^([1-9]|10)(-([1-9]|10))?$/.test(d)) { errores.push(n + ': d10 no válido «' + d + '».'); return; }
        ui.valores(d).forEach(function (x) { veces[x] = (veces[x] || 0) + 1; });
      }
      for (var k = 1; k <= 10; k++) {
        if (veces[k] !== 1) { errores.push(n + ': los ataques deben cubrir del 1 al 10 sin repetirse (revisa el ' + k + ').'); return; }
      }
    });
    return errores;
  }

  // ---- Acciones ----
  function cambiado() {
    doc.dirty = true;
    JRPG.store.set(BORRADOR, doc);
  }

  function crear(origen) {
    var nombre = (window.prompt(origen ? 'Nombre de la copia:' : 'Nombre del enemigo nuevo:') || '').trim();
    if (!nombre) return;
    if (filas('familia', nombre).length) { alert('Ya existe «' + nombre + '».'); return; }

    if (origen) {
      doc.rows.filter(function (r) { return get(r, 'Familia') === origen; }).forEach(function (r) {
        var copia = r.slice();
        set(copia, 'Familia', nombre);
        if (get(copia, 'Variante') === origen) set(copia, 'Variante', nombre);
        doc.rows.push(copia);
      });
    } else {
      doc.rows.push(nueva('familia', nombre, {'Máximo': '3'}));
      [1, 2, 3, 4].forEach(function (rango) {
        doc.rows.push(nueva('enemigo', nombre, {
          'Rango': String(rango), 'Variante': nombre, 'Fase': 'Normal', 'PS': '10',
          'ATQ': '5', 'DEF': '5', 'MAG': '5', 'RES': '5', 'D.ATQ': '2', 'D.DEF': '2', 'D.MAG': '2', 'D.RES': '2',
          'Nº mínimo': '1', 'Nº máximo': '2'
        }));
      });
      doc.rows.push(nueva('ataque', nombre, {
        'd10': '1-10', 'Ataque': 'Golpe', 'Tipo': 'Físico', 'Objetivo y movimiento': 'Un héroe dentro del alcance',
        'Alcance': '1', 'Dados base': 'ATQ', 'Extra R1': '0', 'Extra R2': '0', 'Extra R3': '0', 'Extra R4': '0'
      }));
    }
    familia = nombre;
    cambiado();
  }

  function accion(que, el) {
    if (que === 'token') {
      var v = ui.$('ed-token').value.trim();
      if (!v) return;
      JRPG.store.set(TOKEN, v);
      cargar();
    }
    else if (que === 'olvidar') {
      if (!window.confirm('¿Borrar la clave de este dispositivo?')) return;
      JRPG.store.del(TOKEN); aviso = ''; pintar();
    }
    else if (que === 'cargar') {
      if (doc && doc.dirty && !window.confirm('Se perderán los cambios sin guardar.')) return;
      cargar();
    }
    else if (que === 'guardar') guardar();
    else if (que === 'abrir') { familia = el.getAttribute('data-fam'); aviso = ''; pintar(); window.scrollTo(0, 0); }
    else if (que === 'lista') { familia = null; aviso = ''; pintar(); window.scrollTo(0, 0); }
    else if (que === 'nueva') { crear(null); pintar(); }
    else if (que === 'duplicar') { crear(familia); pintar(); window.scrollTo(0, 0); }
    else if (que === 'borrar') {
      if (!window.confirm('¿Borrar «' + familia + '»? Si alguna misión o terreno lo usa, la publicación fallará.')) return;
      doc.rows = doc.rows.filter(function (r) { return get(r, 'Familia') !== familia; });
      familia = null; cambiado(); pintar();
    }
    else if (que === 'ataque') {
      var r = nueva('ataque', familia, {'Dados base': 'ATQ', 'Alcance': '1', 'Extra R1': '0', 'Extra R2': '0', 'Extra R3': '0', 'Extra R4': '0'});
      r.abierta = true;
      var ultima = 0;
      doc.rows.forEach(function (x, i) { if (get(x, 'Familia') === familia) ultima = i; });
      doc.rows.splice(ultima + 1, 0, r);
      cambiado(); pintar();
    }
    else if (que === 'quitar') {
      if (!window.confirm('¿Quitar este ataque?')) return;
      doc.rows.splice(+el.getAttribute('data-fila'), 1);
      cambiado(); pintar();
    }
  }

  // ---- Pantallas ----
  function campo(r, col) {
    var i = doc.rows.indexOf(r), v = get(r, col), id = 'ed-' + i + '-' + doc.head.indexOf(col);
    var attrs = ' id="' + id + '" data-fila="' + i + '" data-col="' + ui.esc(col) + '"';
    var control;
    if (LARGOS.indexOf(col) >= 0) control = '<textarea rows="3"' + attrs + '>' + ui.esc(v) + '</textarea>';
    else if (OPCIONES[col]) {
      var ops = OPCIONES[col].indexOf(v) < 0 ? OPCIONES[col].concat(v) : OPCIONES[col];
      control = '<select' + attrs + '>' + ops.map(function (o) {
        return '<option value="' + ui.esc(o) + '"' + (o === v ? ' selected' : '') + '>' + ui.esc(o || '(vacío)') + '</option>';
      }).join('') + '</select>';
    }
    else control = '<input autocomplete="off"' + attrs + ' value="' + ui.esc(v) + '">';
    var ancho = LARGOS.indexOf(col) >= 0 || ANCHOS.indexOf(col) >= 0;
    return '<div class="field' + (ancho ? ' ed-ancho' : '') + '"><label class="label" for="' + id + '">' + ui.esc(col) + '</label>' + control + '</div>';
  }

  function campos(r, cols) {
    return '<div class="ed-campos">' + cols.map(function (c) { return campo(r, c); }).join('') + '</div>';
  }

  function plegable(r, titulo, contenido) {
    return '<details class="sub" data-det="' + doc.rows.indexOf(r) + '"' + (r.abierta ? ' open' : '') + '>' +
      '<summary>' + ui.esc(titulo) + '</summary>' + contenido + '</details>';
  }

  function boton(que, texto, clase, extra) {
    return '<button class="btn' + (clase ? ' ' + clase : '') + '" data-ed="' + que + '"' + (extra || '') +
      (ocupado ? ' disabled' : '') + '>' + texto + '</button>';
  }

  function listaHtml() {
    var grupos = {'Jefes': [], 'Semijefes': [], 'Enemigos': []};
    filas('familia').forEach(function (f) {
      var xp = get(f, 'Rango de XP').trim();
      grupos[!xp ? 'Enemigos' : xp === '2' ? 'Semijefes' : 'Jefes'].push(get(f, 'Familia'));
    });
    return Object.keys(grupos).map(function (g) {
      if (!grupos[g].length) return '';
      return '<div class="label">' + g + '</div><div class="ed-lista">' + grupos[g].map(function (n) {
        return boton('abrir', ui.esc(n), '', ' data-fam="' + ui.esc(n) + '"');
      }).join('') + '</div>';
    }).join('') + '<div class="acts">' + boton('nueva', 'Nuevo enemigo') + '</div>';
  }

  function fichaHtml() {
    var f = filas('familia', familia)[0];
    return '<div class="acts">' + boton('lista', '‹ Lista') + boton('duplicar', 'Duplicar') + boton('borrar', 'Borrar') + '</div>' +
      '<h2>' + ui.esc(familia) + '</h2>' +
      '<div class="muted small">Rango de XP: vacío = enemigo normal, 2 = semijefe, 3 = jefe.</div>' +
      campos(f, FAMILIA) +
      '<div class="label">Variantes por rango</div>' +
      filas('enemigo', familia).map(function (r) {
        return plegable(r, 'Rango ' + get(r, 'Rango') + ' · ' + get(r, 'Variante') + ' · PS ' + get(r, 'PS'), campos(r, VARIANTE));
      }).join('') +
      '<div class="label">Ataques (d10)</div>' +
      filas('ataque', familia).map(function (r) {
        return plegable(r, (get(r, 'd10') || '?') + ' · ' + (get(r, 'Ataque') || 'Ataque nuevo'),
          campos(r, ATAQUE) + '<div class="acts">' + boton('quitar', 'Quitar ataque', '', ' data-fila="' + doc.rows.indexOf(r) + '"') + '</div>');
      }).join('') +
      '<div class="acts">' + boton('ataque', 'Añadir ataque') + '</div>';
  }

  function pintar() {
    var el = ui.$('info-editor');
    if (!el) return;
    var msg = aviso ? '<div class="sub aviso" role="status" style="white-space:pre-line">' + ui.esc(aviso) + '</div>' : '';

    if (!token()) {
      el.innerHTML = '<h2>Edición · solo director</h2>' + msg +
        '<p class="muted">Pega aquí tu clave de GitHub. Se guarda solo en este dispositivo.</p>' +
        '<div class="field"><label class="label" for="ed-token">Clave</label><input id="ed-token" type="password" autocomplete="off"></div>' +
        '<div class="acts">' + boton('token', 'Entrar', 'gold') + '</div>';
      return;
    }

    el.innerHTML = '<h2>Enemigos y jefes</h2>' + msg +
      (doc ? (familia ? fichaHtml() : listaHtml()) +
        '<div class="acts">' + boton('cargar', 'Volver a cargar') + boton('olvidar', 'Olvidar clave', 'ghost') + '</div>' +
        '<div class="ed-pie">' + boton('guardar', 'Guardar en GitHub', 'gold', doc.dirty ? '' : ' disabled') + '</div>'
        : '<div class="acts">' + boton('cargar', 'Cargar') + boton('olvidar', 'Olvidar clave', 'ghost') + '</div>');
  }

  function render() {
    if (!doc && !ocupado && token()) {
      var b = JRPG.store.get(BORRADOR);
      if (b && b.dirty) { doc = b; aviso = 'Tienes cambios sin guardar.'; }
      else { cargar(); return; }
    }
    pintar();
  }

  // ---- Eventos ----
  function escribir(e) {
    var el = e.target, col = el.getAttribute && el.getAttribute('data-col');
    if (!col || !doc || !el.closest('#info-editor')) return;
    var r = doc.rows[+el.getAttribute('data-fila')];
    if (get(r, col) === el.value) return;
    set(r, col, el.value);
    cambiado();
    var g = ui.$('info-editor').querySelector('[data-ed="guardar"]');
    if (g) g.disabled = false;
  }
  document.addEventListener('input', escribir);
  document.addEventListener('change', escribir);
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-ed]');
    if (b && !b.disabled) accion(b.getAttribute('data-ed'), b);
  });
  // Recuerda qué bloques están abiertos.
  document.addEventListener('toggle', function (e) {
    var i = e.target.getAttribute && e.target.getAttribute('data-det');
    if (i !== null && i !== undefined && doc && doc.rows[+i]) doc.rows[+i].abierta = e.target.open;
  }, true);

  return {render: render};
})();
