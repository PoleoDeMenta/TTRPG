// Edición de enemigos, jefes, misiones y terrenos (solo director): lee y guarda los CSV directamente en GitHub.
window.JRPG = window.JRPG || {};

JRPG.editor = (function () {
  var ui = JRPG.ui;
  var API = 'https://api.github.com/repos/PoleoDeMenta/TTRPG/contents/CSV/';
  var ARCHIVOS = {
    enemigos: {titulo: 'Enemigos y jefes', csv: 'Enemigos.csv', borrador: 'jrpg-editor-borrador-v1'},
    misiones: {titulo: 'Misiones', csv: 'Misiones.csv', borrador: 'jrpg-editor-misiones-v1'},
    terrenos: {titulo: 'Terrenos', csv: 'Terrenos.csv', borrador: 'jrpg-editor-terrenos-v1'}
  };
  var RAMA = 'main';
  var NUEVO = '__nuevo';
  var TOKEN = 'jrpg-gh-token';

  var cual = 'enemigos'; // archivo que se está editando
  var docs = {};         // los abiertos
  var doc = null;       // {sha, sep, eol, bom, head, rows, dirty}
  var mision = null;    // ID de la misión abierta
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
    var k = cual;
    ocupado = true; aviso = 'Cargando…'; pintar();
    pedir(API + ARCHIVOS[k].csv + '?ref=' + RAMA).then(function (j) {
      var d = leerCSV(deBase64(j.content));
      d.sha = j.sha;
      d.dirty = false;
      docs[k] = doc = d;
      familia = mision = null;
      JRPG.store.del(ARCHIVOS[k].borrador);
      aviso = '';
    }).catch(function (e) { aviso = e.message; }).then(function () { ocupado = false; pintar(); });
  }

  function guardar() {
    var errores = cual === 'misiones' ? validarMisiones() : cual === 'terrenos' ? validarTerrenos() : validar();
    if (errores.length) { aviso = 'No se ha guardado:\n' + errores.join('\n'); pintar(); window.scrollTo(0, 0); return; }
    ocupado = true; aviso = 'Guardando…'; pintar();
    var k = cual;
    pedir(API + ARCHIVOS[k].csv, {method: 'PUT', body: JSON.stringify({
      message: 'Editar ' + k + ' desde la app',
      content: aBase64(escribirCSV(doc)),
      sha: doc.sha,
      branch: RAMA
    })}).then(function (j) {
      doc.sha = j.content.sha;
      doc.dirty = false;
      JRPG.store.del(ARCHIVOS[k].borrador);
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
    JRPG.store.set(ARCHIVOS[cual].borrador, doc);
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
    if (que.indexOf('m-') === 0) accionMision(que, el);
    else if (que.indexOf('t-') === 0) accionTerreno(que, el);
    else if (que === 'archivo') {
      cual = el.getAttribute('data-id');
      doc = docs[cual] || null;
      familia = mision = null; aviso = '';
      render();
    }
    else if (que === 'token') {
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

  // Familias publicadas y las ya guardadas desde el editor (aún sin recargar la app).
  function bestiario() {
    var out = DB.familias.map(function (f) { return {id: f.id, jefe: f.xpRango != null}; });
    var e = docs.enemigos;
    if (e && !e.dirty) {
      var iR = e.head.indexOf('Registro'), iF = e.head.indexOf('Familia'), iX = e.head.indexOf('Rango de XP');
      e.rows.forEach(function (r) {
        if (r[iR] === 'familia' && !out.some(function (f) { return f.id === r[iF]; })) out.push({id: r[iF], jefe: !!r[iX]});
      });
    }
    return out;
  }

  // ---- Misiones ----
  function tipo(r) { return get(r, 'Registro').trim().toLowerCase().replace('misión', 'mision'); }
  function registros(t) { return doc.rows.filter(function (r) { return tipo(r) === t; }); }
  function laMision(id) { return registros('mision').filter(function (r) { return get(r, 'ID') === id; })[0]; }
  function esSecundaria(r) { return get(r, 'Tipo').trim().toLowerCase() === 'secundaria'; }
  function lista(v) { return String(v || '').split(';').map(function (x) { return x.trim(); }).filter(Boolean); }
  function nodosDe(mid) {
    return registros('nodo').filter(function (r) { return get(r, 'ID misión') === mid; })
      .sort(function (a, b) { return get(a, 'Nº nodo') - get(b, 'Nº nodo'); });
  }
  // Los combates de una misión, agrupados por ID de encuentro.
  function encuentros(mid) {
    var grupos = [], por = {};
    registros('combate').forEach(function (r) {
      if (get(r, 'ID misión') !== mid) return;
      var id = get(r, 'ID encuentro');
      if (!por[id]) grupos.push(por[id] = {id: id, rows: []});
      por[id].rows.push(r);
    });
    return grupos;
  }
  function libre(prefijo, usados) {
    for (var i = 1; ; i++) {
      var id = prefijo + (i < 10 ? '0' : '') + i;
      if (usados.indexOf(id) < 0) return id;
    }
  }
  function columna(t, col) { return registros(t).map(function (r) { return get(r, col); }); }

  function filaMision(valores) {
    var r = doc.head.map(function () { return ''; });
    Object.keys(valores).forEach(function (k) { set(r, k, valores[k]); });
    return r;
  }
  function insertar(r, mid) {
    var ultima = -1;
    doc.rows.forEach(function (x, i) {
      if (get(x, 'ID misión') === mid && tipo(x) === tipo(r)) ultima = i;
    });
    doc.rows.splice(ultima < 0 ? doc.rows.length : ultima + 1, 0, r);
    r.abierta = true;
  }

  function crearMision(principal) {
    var nombre = (window.prompt(principal ? 'Nombre de la misión secundaria:' : 'Nombre de la misión nueva:') || '').trim();
    if (!nombre) return;
    var usados = columna('mision', 'ID'), id;
    if (principal) id = libre(principal, usados);
    else {
      id = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').filter(function (l) { return usados.indexOf(l) < 0; })[0];
      if (!id) { alert('No quedan letras libres.'); return; }
    }
    var valores = {'ID': id, 'Registro': 'mision', 'ID misión': id, 'Misión': nombre, 'Tipo': principal ? 'secundaria' : 'principal'};
    if (principal) { valores['Disponible en'] = principal; valores['Tipo secundaria'] = 'objeto'; valores['XP'] = '4'; }
    doc.rows.push(filaMision(valores));
    mision = id;
    cambiado();
  }

  function filaEnemigo(mid, eid) {
    return filaMision({'Registro': 'combate', 'ID misión': mid, 'ID encuentro': eid,
      'Familia enemiga': bestiario()[0].id, 'Rango': '1', 'Cantidad': '1'});
  }

  function accionMision(que, el) {
    var fila = el.getAttribute('data-fila'), r;
    if (que === 'm-abrir') { mision = el.getAttribute('data-id'); aviso = ''; pintar(); window.scrollTo(0, 0); }
    else if (que === 'm-lista') { mision = null; aviso = ''; pintar(); window.scrollTo(0, 0); }
    else if (que === 'm-nueva') { crearMision(null); pintar(); window.scrollTo(0, 0); }
    else if (que === 'm-secundaria') { crearMision(mision); pintar(); window.scrollTo(0, 0); }
    else if (que === 'm-borrar') {
      var secundaria = esSecundaria(laMision(mision));
      if (!window.confirm('¿Borrar la misión ' + mision + (secundaria ? '?' : ' con sus lugares, combates y secundarias?'))) return;
      // Las secundarias que solo existían para esta misión se borran con ella.
      var borradas = [mision];
      registros('mision').forEach(function (s) {
        var en = lista(get(s, 'Disponible en'));
        if (en.indexOf(mision) < 0) return;
        var resto = en.filter(function (x) { return x !== mision; });
        set(s, 'Disponible en', resto.join(';'));
        if (!resto.length) borradas.push(get(s, 'ID'));
      });
      doc.rows = doc.rows.filter(function (x) {
        return borradas.indexOf(get(x, 'ID misión')) < 0 && !(tipo(x) === 'mision' && borradas.indexOf(get(x, 'ID')) >= 0);
      });
      registros('nodo').forEach(function (n) {
        set(n, 'Desbloquea', lista(get(n, 'Desbloquea')).filter(function (x) { return borradas.indexOf(x) < 0; }).join(';'));
      });
      mision = null; cambiado(); pintar(); window.scrollTo(0, 0);
    }
    else if (que === 'm-nodo') {
      var numeros = nodosDe(mision).map(function (n) { return +get(n, 'Nº nodo') || 0; });
      r = filaMision({'ID': libre(mision + 'N', columna('nodo', 'ID')), 'Registro': 'nodo', 'ID misión': mision,
        'Nº nodo': String(Math.max.apply(null, numeros.concat(0)) + 1), 'Nombre nodo': 'Lugar nuevo'});
      insertar(r, mision); cambiado(); pintar();
    }
    else if (que === 'm-combate') {
      r = filaEnemigo(mision, libre(mision + 'E', columna('combate', 'ID encuentro')));
      set(r, 'Nombre encuentro', 'Combate nuevo');
      insertar(r, mision); cambiado(); pintar();
    }
    else if (que === 'm-enemigo') {
      r = filaEnemigo(el.getAttribute('data-mid'), el.getAttribute('data-id'));
      insertar(r, el.getAttribute('data-mid')); cambiado(); pintar();
    }
    else if (que === 'm-quitar') {
      if (!window.confirm('¿Quitar este bloque?')) return;
      r = doc.rows[+fila];
      // Si era la primera fila del combate, el nombre y la nota pasan a la siguiente.
      if (tipo(r) === 'combate') {
        var resto = doc.rows.filter(function (x) {
          return x !== r && tipo(x) === 'combate' && get(x, 'ID misión') === get(r, 'ID misión') && get(x, 'ID encuentro') === get(r, 'ID encuentro');
        });
        ['Nombre encuentro', 'Nota'].forEach(function (c) { if (resto.length && !get(resto[0], c)) set(resto[0], c, get(r, c)); });
      }
      doc.rows.splice(+fila, 1);
      cambiado(); pintar();
    }
    else if (que === 'm-marcar') {
      r = doc.rows[+fila];
      var col = el.getAttribute('data-col-marca'), id = el.getAttribute('data-id'), marcados = lista(get(r, col));
      var p = marcados.indexOf(id);
      if (p < 0) marcados.push(id); else marcados.splice(p, 1);
      set(r, col, marcados.join(';'));
      cambiado(); pintar();
    }
  }

  function marcas(r, col, etiqueta, opciones) {
    var marcados = lista(get(r, col)), i = doc.rows.indexOf(r);
    return '<div class="label">' + etiqueta + '</div>' + (opciones.length
      ? '<div class="acts">' + opciones.map(function (o) {
          var si = marcados.indexOf(o[0]) >= 0;
          return boton('m-marcar', (si ? '✓ ' : '') + ui.esc(o[1]), si ? 'gold' : '',
            ' data-fila="' + i + '" data-col-marca="' + col + '" data-id="' + ui.esc(o[0]) + '" aria-pressed="' + si + '"');
        }).join('') + '</div>'
      : '<div class="muted small">No hay ninguna todavía.</div>');
  }

  function opcionesEncuentro(mids) {
    var ops = [['', '(ninguno)'], [NUEVO, '+ Crear combate nuevo…']];
    mids.forEach(function (mid) {
      encuentros(mid).forEach(function (g) { ops.push([g.id, g.id + ' · ' + get(g.rows[0], 'Nombre encuentro')]); });
    });
    return ops;
  }

  function bloqueCombate(mid, g) {
    var primera = g.rows[0];
    var familias = bestiario().map(function (f) { return [f.id, f.id + (f.jefe ? ' (jefe)' : '')]; });
    return plegable(primera, g.id + ' · ' + get(primera, 'Nombre encuentro'),
      '<div class="ed-campos">' + campo(primera, 'Nombre encuentro', {ancho: true}) + campo(primera, 'Nota', {ancho: true}) + '</div>' +
      g.rows.map(function (r) {
        return '<div class="sub"><div class="ed-campos">' +
          campo(r, 'Familia enemiga', {opciones: familias, ancho: true}) + campo(r, 'Rango') + campo(r, 'Cantidad') +
          campo(r, 'Rango 2 desde') + campo(r, 'Rango 3 desde') + campo(r, 'Rango 4 desde') + '</div>' +
          '<div class="acts">' + boton('m-quitar', 'Quitar enemigo', '', ' data-fila="' + doc.rows.indexOf(r) + '"') + '</div></div>';
      }).join('') +
      '<div class="acts">' + boton('m-enemigo', 'Añadir enemigo', '', ' data-mid="' + ui.esc(mid) + '" data-id="' + ui.esc(g.id) + '"') + '</div>');
  }

  // Crea un combate desde un desplegable y lo deja elegido.
  function crearCombate(el) {
    var r = doc.rows[+el.getAttribute('data-fila')], col = el.getAttribute('data-col');
    var mid = tipo(r) === 'mision' ? (esSecundaria(r) ? lista(get(r, 'Disponible en'))[0] : get(r, 'ID')) : get(r, 'ID misión');
    if (!mid) { alert('Marca primero en qué misión está disponible.'); pintar(); return; }
    var nombre = (window.prompt('Nombre del combate:', col === 'Encuentro final' ? 'Jefe misión ' + mid : 'Combate nuevo') || '').trim();
    if (!nombre) { pintar(); return; }
    var id = libre(mid + 'E', columna('combate', 'ID encuentro'));
    var fila = filaEnemigo(mid, id);
    set(fila, 'Nombre encuentro', nombre);
    set(r, col, id);
    insertar(fila, mid);
    cambiado(); pintar();
    var bloque = ui.$('info-editor').querySelector('[data-det="' + doc.rows.indexOf(fila) + '"]');
    if (bloque) bloque.scrollIntoView({block: 'start'});
  }

  function listaMisionesHtml() {
    var todas = registros('mision');
    return todas.filter(function (r) { return !esSecundaria(r); }).map(function (p) {
      var id = get(p, 'ID');
      var hijas = todas.filter(function (r) { return esSecundaria(r) && lista(get(r, 'Disponible en')).indexOf(id) >= 0; });
      return '<div class="sub">' + [p].concat(hijas).map(function (r) {
        return boton('m-abrir', ui.esc(get(r, 'ID') + ' · ' + get(r, 'Misión')), r === p ? '' : 'dark', ' data-id="' + ui.esc(get(r, 'ID')) + '"');
      }).join('') + '</div>';
    }).join('') + '<div class="acts">' + boton('m-nueva', 'Nueva misión') + '</div>';
  }

  function misionHtml() {
    var m = laMision(mision);
    if (!m) { mision = null; return listaMisionesHtml(); }
    var h = '<div class="acts">' + boton('m-lista', '‹ Lista') + boton('m-borrar', 'Borrar misión') + '</div>' +
      '<h2>' + ui.esc(mision + ' · ' + get(m, 'Misión')) + '</h2>';
    var texto = {largo: true};

    if (esSecundaria(m)) {
      var principales = registros('mision').filter(function (r) { return !esSecundaria(r); });
      var en = lista(get(m, 'Disponible en'));
      var lugares = [['', '(ninguno)']];
      en.forEach(function (mid) {
        nodosDe(mid).forEach(function (n) { lugares.push([get(n, 'ID'), get(n, 'Nº nodo') + ' · ' + get(n, 'Nombre nodo')]); });
      });
      var combate = get(m, 'Tipo secundaria') === 'combate';
      return h + '<div class="muted small">Misión secundaria. Para descubrirla, márcala en el lugar correspondiente de su misión principal.</div>' +
        marcas(m, 'Disponible en', 'Disponible en', principales.map(function (r) { return [get(r, 'ID'), get(r, 'ID') + ' · ' + get(r, 'Misión')]; })) +
        '<div class="ed-campos">' +
        campo(m, 'Misión', {ancho: true}) +
        campo(m, 'Tipo secundaria', {opciones: [['combate', 'combate'], ['objeto', 'objeto']]}) +
        campo(m, 'Lugar', {opciones: lugares}) +
        (combate || get(m, 'ID encuentro') ? campo(m, 'ID encuentro', {etiqueta: 'Combate', opciones: opcionesEncuentro(en), ancho: true}) : '') +
        campo(m, 'Objeto', {etiqueta: 'Objeto (premio)'}) + campo(m, 'XP') +
        campo(m, 'Disponible desde') + campo(m, 'Límite') +
        campo(m, 'Descripción', texto) + campo(m, 'Objetivo', texto) +
        '</div>' +
        en.map(function (mid) {
          return encuentros(mid).filter(function (g) { return g.id === get(m, 'ID encuentro'); })
            .map(function (g) { return '<div class="label">Enemigos de este combate</div>' + bloqueCombate(mid, g); }).join('');
        }).join('');
    }

    var secundarias = registros('mision').filter(function (r) { return esSecundaria(r) && lista(get(r, 'Disponible en')).indexOf(mision) >= 0; })
      .map(function (r) { return [get(r, 'ID'), get(r, 'ID') + ' · ' + get(r, 'Misión')]; });

    h += '<div class="ed-campos">' +
      campo(m, 'Misión', {ancho: true}) + campo(m, 'Descripción', texto) + campo(m, 'Introducción', texto) +
      campo(m, 'Objetivo', texto) + campo(m, 'Objetos iniciales', texto) +
      campo(m, 'Límite') + campo(m, 'Etapas') +
      campo(m, 'Encuentro final', {opciones: opcionesEncuentro([mision]), ancho: true}) +
      campo(m, 'Texto final', texto) + '</div>';

    h += '<div class="label">Lugares</div>' + nodosDe(mision).map(function (n) {
      return plegable(n, get(n, 'Nº nodo') + ' · ' + get(n, 'Nombre nodo'),
        '<div class="ed-campos">' + campo(n, 'Nº nodo') + campo(n, 'Nombre nodo', {ancho: true}) +
        campo(n, 'Descripción', texto) + campo(n, 'Objetivo', texto) + campo(n, 'Al interactuar', texto) +
        campo(n, 'Combate', {opciones: opcionesEncuentro([mision]), ancho: true}) + '</div>' +
        marcas(n, 'Desbloquea', 'Descubre las secundarias', secundarias) +
        '<div class="acts">' + boton('m-quitar', 'Quitar lugar', '', ' data-fila="' + doc.rows.indexOf(n) + '"') + '</div>');
    }).join('') + '<div class="acts">' + boton('m-nodo', 'Añadir lugar') + '</div>';

    h += '<div class="label">Combates</div>' + encuentros(mision).map(function (g) { return bloqueCombate(mision, g); }).join('') +
      '<div class="acts">' + boton('m-combate', 'Añadir combate') + boton('m-secundaria', 'Nueva secundaria') + '</div>';
    return h;
  }

  // Las comprobaciones principales que hace crear_kit.py con las misiones.
  function validarMisiones() {
    var errores = [];
    var numericas = ['Nº nodo', 'Límite', 'Disponible desde', 'XP', 'Rango', 'Cantidad', 'Rango 2 desde', 'Rango 3 desde', 'Rango 4 desde'];
    doc.rows.forEach(function (r) {
      numericas.forEach(function (c) {
        var v = get(r, c).trim();
        if (v && v !== 'null' && !/^\d+$/.test(v)) errores.push((get(r, 'ID') || get(r, 'ID encuentro')) + ': «' + c + '» debe ser un número.');
      });
    });

    function hayEncuentro(mids, eid) {
      return mids.some(function (mid) {
        return encuentros(mid).some(function (g) { return g.id === eid && g.rows.some(function (r) { return get(r, 'Familia enemiga'); }); });
      });
    }

    registros('mision').forEach(function (m) {
      var id = get(m, 'ID'), limite = +get(m, 'Límite');
      if (!get(m, 'Misión').trim()) errores.push(id + ': falta el nombre.');

      if (esSecundaria(m)) {
        var en = lista(get(m, 'Disponible en')), sub = get(m, 'Tipo secundaria'), desde = +get(m, 'Disponible desde');
        if (!en.length) errores.push(id + ': marca en qué misión está disponible.');
        if (sub === 'objeto' && !get(m, 'Objeto').trim()) errores.push(id + ': indica el objeto a conseguir.');
        if (sub === 'combate' && get(m, 'ID encuentro') && !hayEncuentro(en, get(m, 'ID encuentro'))) errores.push(id + ': su combate no existe.');
        if (desde && limite && desde > limite) errores.push(id + ': «Disponible desde» es posterior al límite.');
        en.forEach(function (mid) {
          var p = laMision(mid);
          if (!p || esSecundaria(p)) { errores.push(id + ': «' + mid + '» no es una misión principal.'); return; }
          var tope = +get(p, 'Límite');
          if (tope && (desde > tope || limite > tope)) errores.push(id + ': supera el límite de la misión ' + mid + '.');
          var lugar = get(m, 'Lugar');
          if (lugar && !nodosDe(mid).some(function (n) { return get(n, 'ID') === lugar; })) errores.push(id + ': el lugar no pertenece a la misión ' + mid + '.');
        });
        return;
      }

      lista(get(m, 'Etapas')).forEach(function (t) {
        var x = t.match(/^(\d+)\s*-\s*(\d+)$/);
        if (!x || +x[1] < 1 || +x[2] < +x[1] || +x[2] > limite) errores.push(id + ': etapa «' + t + '» no válida (formato 1-9;10-16, dentro del límite).');
      });
      var final = get(m, 'Encuentro final');
      if (final && !hayEncuentro([id], final)) errores.push(id + ': el encuentro final no existe.');
      var numeros = {};
      nodosDe(id).forEach(function (n) {
        var num = +get(n, 'Nº nodo');
        if (!(num >= 1)) errores.push(get(n, 'ID') + ': pon un número de nodo.');
        else if (numeros[num]) errores.push(id + ': el nodo ' + num + ' está repetido.');
        numeros[num] = true;
        if (!get(n, 'Nombre nodo').trim()) errores.push(get(n, 'ID') + ': falta el nombre del lugar.');
        if (get(n, 'Combate') && !hayEncuentro([id], get(n, 'Combate'))) errores.push(get(n, 'ID') + ': su combate no existe.');
        lista(get(n, 'Desbloquea')).forEach(function (sid) {
          var s = laMision(sid);
          if (!s || !esSecundaria(s) || lista(get(s, 'Disponible en')).indexOf(id) < 0) errores.push(get(n, 'ID') + ': «' + sid + '» no es una secundaria de ' + id + '.');
        });
      });
      encuentros(id).forEach(function (g) {
        if (!get(g.rows[0], 'Nombre encuentro').trim()) errores.push(g.id + ': falta el nombre del combate.');
        g.rows.forEach(function (r) {
          if (get(r, 'Familia enemiga') && !(+get(r, 'Cantidad') >= 1)) errores.push(g.id + ': la cantidad debe ser 1 o más.');
          var u = [2, 3, 4].map(function (n) { return get(r, 'Rango ' + n + ' desde'); });
          if (u.some(Boolean) && (get(r, 'Rango') !== '1' || !(1 < +u[0] && +u[0] < +u[1] && +u[1] < +u[2]))) {
            errores.push(g.id + ': para evolucionar usa Rango 1 y tres casillas en orden creciente.');
          }
        });
      });
    });
    return errores;
  }

  // ---- Terrenos ----
  // Cada terreno guarda [familia, caras del d10]; aquí se trabaja con el número de caras.
  var COL_FAM = 'Familias y rangos (JSON)';

  function reparto(r) {
    try {
      return JSON.parse(get(r, COL_FAM) || '[]').map(function (x) { return {fam: x[0], n: ui.valores(x[1]).length}; });
    } catch (e) { return []; }
  }
  function rangos(lista) {
    var desde = 1;
    return lista.map(function (x) {
      var hasta = desde + x.n - 1;
      var texto = x.n === 1 ? String(desde) : desde + '-' + hasta;
      desde = hasta + 1;
      return [x.fam, texto];
    });
  }
  // El que más (o menos) caras tiene, sin contar el indicado.
  function extremo(lista, salvo, signo) {
    return lista.filter(function (x) { return x !== salvo; })
      .sort(function (a, b) { return (b.n - a.n) * signo; })[0];
  }

  function accionTerreno(que, el) {
    var r = doc.rows[+el.getAttribute('data-fila')], l = reparto(r);
    var x = l[+el.getAttribute('data-pos')], otro;

    if (que === 't-mas') {
      otro = extremo(l, x, 1);
      if (!otro || otro.n < 2) return;
      otro.n--; x.n++;
    }
    else if (que === 't-menos') {
      otro = extremo(l, x, -1);
      if (!otro || x.n < 2) return;
      x.n--; otro.n++;
    }
    else if (que === 't-quitar') {
      l.splice(l.indexOf(x), 1);
      if (l.length) extremo(l, null, -1).n += x.n;
    }
    else if (que === 't-anadir') {
      var fam = el.value;
      if (!fam) return;
      if (l.length >= 10) { alert('Un d10 no admite más de 10 enemigos.'); return; }
      if (!l.length) l.push({fam: fam, n: 10});
      else { extremo(l, null, 1).n--; l.push({fam: fam, n: 1}); }
    }
    else if (que === 't-igualar') {
      l.forEach(function (y, i) { y.n = Math.floor(10 / l.length) + (i < 10 % l.length ? 1 : 0); });
    }
    set(r, COL_FAM, JSON.stringify(rangos(l)));
    r.abierta = true;
    cambiado(); pintar();
  }

  function terrenosHtml() {
    var normales = bestiario().filter(function (f) { return !f.jefe; }).map(function (f) { return f.id; });
    var probabilidades = [['0', 'Nunca']].concat([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(function (n) {
      return [String(n), n === 1 ? 'con un 1' : 'con 1-' + n];
    }));

    return '<div class="muted small">Toca un terreno para elegir qué enemigos salen. Las caras del d10 se ajustan solas para sumar siempre 10.</div>' +
      doc.rows.map(function (r) {
        var i = doc.rows.indexOf(r), l = reparto(r), textos = rangos(l);
        var libres = normales.filter(function (n) { return !l.some(function (x) { return x.fam === n; }); });
        var datos = function (pos) { return ' data-fila="' + i + '" data-pos="' + pos + '"'; };

        return plegable(r, get(r, 'Terreno') + ' · ' + (l.map(function (x) { return x.fam; }).join(', ') || 'sin enemigos'),
          '<div class="ed-campos">' + campo(r, 'Tipo de encuentro', {etiqueta: 'Hay encuentro (d10)', opciones: probabilidades, ancho: true}) + '</div>' +
          l.map(function (x, pos) {
            return '<div class="line"><div class="body"><span class="ed-dado">' + textos[pos][1] + '</span> → ' + ui.esc(x.fam) + '</div>' +
              '<div class="btnrow">' + boton('t-menos', '−', 'dark', datos(pos)) + boton('t-mas', '+', 'dark', datos(pos)) +
              boton('t-quitar', '✕', 'dark', datos(pos)) + '</div></div>';
          }).join('') +
          '<div class="field"><label class="label" for="ed-add-' + i + '">Añadir enemigo</label>' +
          '<select id="ed-add-' + i + '" data-anadir data-fila="' + i + '"><option value="">Elegir…</option>' +
          libres.map(function (n) { return '<option value="' + ui.esc(n) + '">' + ui.esc(n) + '</option>'; }).join('') +
          '</select></div>' +
          (l.length > 1 ? '<div class="acts">' + boton('t-igualar', 'Repartir por igual', '', datos(0)) + '</div>' : ''));
      }).join('');
  }

  function validarTerrenos() {
    var errores = [];
    var familias = bestiario().map(function (f) { return f.id; });
    doc.rows.forEach(function (r) {
      var nombre = get(r, 'Terreno'), l = reparto(r);
      var caras = l.reduce(function (t, x) { return t + x.n; }, 0);
      if (+get(r, 'Tipo de encuentro') > 0 && !l.length) errores.push(nombre + ': añade algún enemigo o pon «Nunca».');
      if (l.length && caras !== 10) errores.push(nombre + ': los enemigos deben sumar las 10 caras del d10.');
      l.forEach(function (x) {
        if (familias.indexOf(x.fam) < 0) errores.push(nombre + ': «' + x.fam + '» no existe en el bestiario.');
      });
    });
    return errores;
  }

  // ---- Pantallas ----
  function campo(r, col, cfg) {
    cfg = cfg || {};
    var i = doc.rows.indexOf(r), v = get(r, col), id = 'ed-' + i + '-' + doc.head.indexOf(col);
    var attrs = ' id="' + id + '" data-fila="' + i + '" data-col="' + ui.esc(col) + '"';
    var largo = cfg.largo || LARGOS.indexOf(col) >= 0;
    var opciones = cfg.opciones || (OPCIONES[col] && OPCIONES[col].map(function (o) { return [o, o || '(vacío)']; }));
    var control;
    if (largo) control = '<textarea rows="3"' + attrs + '>' + ui.esc(v) + '</textarea>';
    else if (opciones) {
      if (!opciones.some(function (o) { return o[0] === v; })) opciones = opciones.concat([[v, v || '(vacío)']]);
      control = '<select' + attrs + '>' + opciones.map(function (o) {
        return '<option value="' + ui.esc(o[0]) + '"' + (o[0] === v ? ' selected' : '') + '>' + ui.esc(o[1]) + '</option>';
      }).join('') + '</select>';
    }
    else control = '<input autocomplete="off"' + attrs + ' value="' + ui.esc(v) + '">';
    var ancho = largo || cfg.ancho || ANCHOS.indexOf(col) >= 0;
    return '<div class="field' + (ancho ? ' ed-ancho' : '') + '"><label class="label" for="' + id + '">' +
      ui.esc(cfg.etiqueta || col) + '</label>' + control + '</div>';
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
      (get(f, 'Rango de XP').trim() ? '' : '<div class="muted small">Para que salga en Encuentros, añádelo a un terreno en la pestaña Terrenos.</div>') +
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

    var selector = '<div class="acts">' + Object.keys(ARCHIVOS).map(function (k) {
      return boton('archivo', ARCHIVOS[k].titulo, k === cual ? 'gold' : '', ' data-id="' + k + '"');
    }).join('') + '</div>';
    var cuerpo = !doc ? '' : cual === 'misiones'
      ? (mision ? misionHtml() : listaMisionesHtml())
      : cual === 'terrenos' ? terrenosHtml()
      : (familia ? fichaHtml() : listaHtml());

    el.innerHTML = selector + msg +
      (doc ? cuerpo +
        '<div class="acts">' + boton('cargar', 'Volver a cargar') + boton('olvidar', 'Olvidar clave', 'ghost') + '</div>' +
        '<div class="ed-pie">' + boton('guardar', 'Guardar en GitHub', 'gold', doc.dirty ? '' : ' disabled') + '</div>'
        : '<div class="acts">' + boton('cargar', 'Cargar') + boton('olvidar', 'Olvidar clave', 'ghost') + '</div>');
  }

  function render() {
    if (!doc && !ocupado && token()) {
      var b = JRPG.store.get(ARCHIVOS[cual].borrador);
      if (b && b.dirty) { docs[cual] = doc = b; aviso = 'Tienes cambios sin guardar.'; }
      else { cargar(); return; }
    }
    pintar();
  }

  // ---- Eventos ----
  function escribir(e) {
    var el = e.target, col = el.getAttribute && el.getAttribute('data-col');
    if (!col || !doc || !el.closest('#info-editor')) return;
    var r = doc.rows[+el.getAttribute('data-fila')];
    if (el.value === NUEVO) { if (e.type === 'change') crearCombate(el); return; }
    if (get(r, col) === el.value) return;
    set(r, col, el.value);
    cambiado();
    var g = ui.$('info-editor').querySelector('[data-ed="guardar"]');
    if (g) g.disabled = false;
  }
  document.addEventListener('input', escribir);
  document.addEventListener('change', function (e) {
    escribir(e);
    if (e.target.hasAttribute && e.target.hasAttribute('data-anadir')) accionTerreno('t-anadir', e.target);
    else if (cual !== 'enemigos' && e.target.tagName === 'SELECT' && e.target.closest('#info-editor')) pintar();
  });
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
