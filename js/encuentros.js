
// Tabla de encuentros: misión + terreno + etapa -> qué sale con cada d10.
// Los dados se tiran en mesa; aquí solo se consulta y se marca el resultado.
window.JRPG = window.JRPG || {};
JRPG.encuentros = (function () {
  var ui = JRPG.ui, M = JRPG.misiones, KEY = 'jrpg-gen-v1';
  var G = JRPG.store.get(KEY) || {
    mision: 'A', terreno: 'bosque', casilla: 1,
    etapa: 1, manual: false, sel: {}
  };

  if (!M.lista().some(function (m) {
    return m.id === G.mision && m.tipo !== 'secundaria';
  })) G.mision = M.lista().filter(function (m) {
    return m.tipo === 'principal';
  })[0].id;

  if (!M.terreno(G.terreno)) G.terreno = DB.terrenos[0].id;
  if (!G.sel) G.sel = {};

  function save() {
    JRPG.store.set(KEY, G);
  }

  function getEstadoCompartido() {
    return {
      casilla: G.casilla,
      terreno: G.terreno,
      etapa: G.etapa,
      manual: G.manual
    };
  }

  function setEstadoCompartido(state) {
    if (!state) return;

    var m = M.get(G.mision);

    if (typeof state.casilla === 'number' && state.casilla >= 1) {
      G.casilla = Math.floor(state.casilla);
      if (m.limite) G.casilla = Math.min(m.limite, G.casilla);
    }

    if (state.terreno && M.terreno(state.terreno)) {
      G.terreno = state.terreno;
    }

    if (typeof state.etapa === 'number' && state.etapa >= 1) {
      G.etapa = Math.floor(state.etapa);
    }

    if (typeof state.manual === 'boolean') {
      G.manual = state.manual;
    }

    save();
    render();
  }

  function guardarEstadoCompartido() {
    if (JRPG.info && JRPG.info.guardarEstadoEncuentros) {
      JRPG.info.guardarEstadoEncuentros(getEstadoCompartido());
    }
  }

  // Partida nueva: reloj, terreno y tiradas desde cero.
  function nuevaPartida(misionId) {
    var m = M.get(misionId);
    G = {
      mision: m.id, terreno: M.terreno('bosque') ? 'bosque' : DB.terrenos[0].id,
      casilla: 1, etapa: M.etapaPorCasilla(m, 1) || 1, manual: false, sel: {}
    };
    save();
    render();
  }

  // Cambia la misión activa sin perder el terreno.
  function setMision(misionId) {
    var nueva = M.get(misionId);

    if (!nueva || nueva.tipo === 'secundaria') return;

    if (G.mision === misionId) {
      save();
      return;
    }

    G.mision = misionId;
    G.casilla = 1;
    G.manual = false;
    G.sel = {};

    var etapa = M.etapaPorCasilla(nueva, 1);
    G.etapa = etapa || 1;

    save();
    render();
  }

  // ---- lógica ----
  function valores(str) {
    var out = [];
    String(str).split(',').forEach(function (p) {
      var m = p.trim().match(/^(\d+)(?:-(\d+))?$/);
      if (!m) return;
      var a = +m[1], b = m[2] ? +m[2] : a;
      for (var i = a; i <= b; i++) out.push(i);
    });
    return out;
  }

  // Reparte un d10 entre el mínimo y el máximo de enemigos.
  function tablaCantidad(e, fam, rango) {
    var min = Number(e && e.nMin), max = Number(e && e.nMax);

    // Jefes y enemigos sin cantidades configuradas: número fijo.
    if (!(min >= 1 && max >= min)) {
      var c = DB.config.cantidad[rango];
      var f = M.familia(fam);
      min = max = c === 'max' ? (f ? f.max : 1) : (c || 1);
    }

    var total = max - min + 1;
    var out = [];

    for (var i = 0; i < total; i++) {
      var a = Math.floor(i * 10 / total) + 1;
      var b = Math.floor((i + 1) * 10 / total);
      out.push({n: min + i, d10: a === b ? String(a) : a + '-' + b});
    }

    return out;
  }

  // ---- pantalla ----
  function fila(tipo, valor, d10, texto, activa, nota, desactivada) {
    return '<button class="opt" data-g="' + tipo + '" data-a="' + ui.esc(valor) + '"' +
      (activa ? ' aria-current="true"' : '') +
      (desactivada ? ' disabled' : '') + '>' +
      '<span class="t">' + ui.esc(d10) + ' → ' + ui.esc(texto) + '</span>' +
      (nota ? '<span class="muted small">' + ui.esc(nota) + '</span>' : '') +
      '</button>';
  }

  function tablasHtml(t) {
    if (!t.encuentro || !t.familias.length) {
      return '<div class="sub"><div class="muted">En ' + ui.esc(t.nombre) +
        ' no hay encuentros aleatorios.</div></div>';
    }

    var familias = t.familias.map(function (x) { return {familia: x[0], d10: x[1]}; });
    var tr = DB.config.rangosEtapa[G.etapa] || {};
    var sel = G.sel;

    // Se descarta lo marcado si ya no existe en la tabla actual.
    if (!familias.some(function (f) { return f.familia === sel.fam; })) sel.fam = null;
    if (!tr[sel.rango]) sel.rango = null;

    var h = '<div class="sub"><div class="label">1 · ¿Hay encuentro?</div>' +
      '<div>Tira un d10: hay encuentro con <b>1-' + t.encuentro + '</b>.</div></div>';

    h += '<div class="sub"><div class="label">2 · Enemigo (d10)</div>' +
      familias.map(function (f) {
        return fila('fam', f.familia, f.d10, f.familia, sel.fam === f.familia);
      }).join('') + '</div>';

    h += '<div class="sub"><div class="label">3 · Rango (d10) · etapa ' + G.etapa + '</div>' +
      Object.keys(tr).map(function (r) {
        return fila('rango', r, tr[r], 'Rango ' + r, String(sel.rango) === r);
      }).join('') + '</div>';

    h += '<div class="sub"><div class="label">4 · Cantidad (d10)</div>';

    if (!sel.fam || !sel.rango) {
      return h + '<div class="muted">Marca el enemigo y el rango que han salido.</div></div>';
    }

    var e = M.enemigo(sel.fam, +sel.rango);

    if (!M.completo(e)) {
      return h + '<div class="warn">Faltan los datos de ' + ui.esc(sel.fam) +
        ' de rango ' + sel.rango + '. Tira de nuevo.</div></div>';
    }

    var cant = tablaCantidad(e, sel.fam, +sel.rango);
    if (cant.length === 1) sel.n = cant[0].n;
    if (!cant.some(function (x) { return x.n === sel.n; })) sel.n = null;

    h += '<div class="enc"><div class="enc-t">' + ui.esc(e.nombre) +
      '</div><div class="muted small">PS ' + e.ps + ' · ' + ui.esc(e.fase) +
      ' · ATQ ' + e.atq + ' DEF ' + e.def + ' MAG ' + e.mag + ' RES ' + e.res +
      '</div></div>';

    h += cant.length === 1
      ? '<div>Siempre ' + cant[0].n + '.</div>'
      : cant.map(function (x) {
          return fila('num', x.n, x.d10,
            x.n + (x.n === 1 ? ' enemigo' : ' enemigos'), sel.n === x.n);
        }).join('');

    h += '<button class="btn gold" data-g="iniciar"' + (sel.n ? '' : ' disabled') +
      '>Iniciar combate' + (sel.n ? ' (' + sel.n + ')' : '') + '</button>';

    return h + '</div>';
  }

  function render() {
    var m = M.get(G.mision);
    var t = M.terreno(G.terreno);
    var el = ui.$('gen');

    if (!el) return;

    var etapaAuto = M.etapaPorCasilla(m, G.casilla);
    if (etapaAuto && !G.manual) G.etapa = etapaAuto;

    var nEt = Math.max(
      Object.keys(DB.config.rangosEtapa).length,
      m.etapas.length
    );

    var h = '<div class="row"><h2>Tabla de encuentros</h2>' +
      '<span class="small muted">Los dados se tiran en mesa</span></div>';

    h += '<div class="sub"><div class="label">Misión activa</div>' +
      '<div class="opt"><span class="t">' + ui.esc(m.nombre) +
      '</span><span class="muted small">La misión se cambia desde Información.</span></div>' +
      '<div class="label">Terreno</div><div class="chipgrid">' +
      DB.terrenos.map(function (x) {
        return '<button class="hbtn" data-g="terreno" data-a="' + x.id +
          '" aria-pressed="' + (x.id === G.terreno) + '">' +
          '<span class="nm">' + ui.esc(x.nombre) + '</span>' +
          '<span class="cl">' + (x.encuentro
            ? 'encuentro 1-' + x.encuentro
            : 'sin encuentros') + '</span></button>';
      }).join('') +
      '</div>' +
      '<div class="label">Reloj</div><div class="row" style="align-items:center">' +
      '<div class="stepper">' +
      '<button class="btn dark" data-g="cas" data-a="-5">−5</button>' +
      '<button class="btn dark" data-g="cas" data-a="-1">−1</button>' +
      '<div class="val"><span class="label">Casilla</span><b>' +
      G.casilla + '</b></div>' +
      '<button class="btn dark" data-g="cas" data-a="1">+1</button>' +
      '<button class="btn dark" data-g="cas" data-a="5">+5</button>' +
      '</div><div class="chipgrid" style="flex:1 1 200px">' +
      Array.apply(null, Array(nEt)).map(function (_, i) {
        return '<button class="hbtn" data-g="etapa" data-a="' +
          (i + 1) + '" aria-pressed="' + (G.etapa === i + 1) + '">' +
          '<span class="nm">Etapa ' + (i + 1) + '</span></button>';
      }).join('') +
      '</div></div>' +
      '<div class="muted small">' +
      (m.etapas.length && !G.manual
        ? 'La etapa sale de la casilla del reloj según la misión.'
        : G.manual
          ? 'Etapa elegida a mano. <button class="link" data-g="auto">Volver a automática</button>'
          : 'Esta misión no tiene casillas por etapa: elige la etapa a mano.') +
      '</div></div>';

    h += tablasHtml(t);

    el.innerHTML = h;
    save();
  }

  function etiqueta() {
    return M.get(G.mision).nombre + ' · ' + M.terreno(G.terreno).nombre;
  }

  function act(a, x) {
    var m = M.get(G.mision);
    var compartir = false;

    switch (a) {
      case 'terreno':
        if (G.terreno !== x) G.sel = {};
        G.terreno = x;
        compartir = true;
        break;

      case 'cas':
        G.casilla = Math.max(
          1,
          Math.min(m.limite || Infinity, G.casilla + (+x))
        );
        G.manual = false;
        compartir = true;
        break;

      case 'etapa':
        G.etapa = +x;
        G.manual = true;
        compartir = true;
        break;

      case 'auto':
        G.manual = false;
        compartir = true;
        break;

      case 'fam':
        G.sel.fam = x;
        G.sel.n = null;
        break;

      case 'rango':
        G.sel.rango = +x;
        G.sel.n = null;
        break;

      case 'num':
        G.sel.n = +x;
        break;

      case 'iniciar':
        if (G.sel.fam && G.sel.rango && G.sel.n) {
          var enemigos = [{familia: G.sel.fam, rango: G.sel.rango, n: G.sel.n}];
          G.sel = {};
          render();
          JRPG.combate.iniciar(enemigos, etiqueta());
        }
        return;
    }

    render();

    if (compartir) guardarEstadoCompartido();
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-g]');
    if (b && !b.disabled) {
      act(
        b.getAttribute('data-g'),
        b.getAttribute('data-a')
      );
    }
  });

  return {
    render: render,
    valores: valores,
    nuevaPartida: nuevaPartida,
    setMision: setMision,
    getEstadoCompartido: getEstadoCompartido,
    setEstadoCompartido: setEstadoCompartido
  };
})();
