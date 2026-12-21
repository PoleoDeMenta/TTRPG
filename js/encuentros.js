
// Generador de encuentros: misión + terreno + avance del reloj -> qué enemigos pueden aparecer.
// Las reglas (tablas, probabilidades, cantidades) están en los datos.
window.JRPG = window.JRPG || {};
JRPG.encuentros = (function () {
  var ui = JRPG.ui, M = JRPG.misiones, KEY = 'jrpg-gen-v1';
  var G = JRPG.store.get(KEY) || {
    mision: 'A', terreno: 'bosque', casilla: 1,
    etapa: 1, manual: false, res: null, fr: {}
  };

  if (!M.lista().some(function (m) {
    return m.id === G.mision && m.tipo !== 'secundaria';
  })) G.mision = M.lista().filter(function (m) {
    return m.tipo === 'principal';
  })[0].id;

  if (!M.terreno(G.terreno)) G.terreno = DB.terrenos[0].id;
  if (!G.fr) G.fr = {};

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

    G.res = null;
    save();
    render();
  }

  function guardarEstadoCompartido() {
    if (JRPG.info && JRPG.info.guardarEstadoEncuentros) {
      JRPG.info.guardarEstadoEncuentros(getEstadoCompartido());
    }
  }

  function nuevaPartida(misionId) {
    setMision(misionId);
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
    G.res = null;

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

  function cantidad(e, fam, rango) {
    if (
      e &&
      Number.isInteger(Number(e.nMin)) &&
      Number.isInteger(Number(e.nMax)) &&
      Number(e.nMin) >= 1 &&
      Number(e.nMax) >= Number(e.nMin)
    ) {
      var min = Number(e.nMin);
      var max = Number(e.nMax);
      return Math.floor(Math.random() * (max - min + 1)) + min;
    }

    // Compatibilidad con jefes y enemigos sin cantidades configuradas.
    var c = DB.config.cantidad[rango];

    if (c === 'max') {
      var f = M.familia(fam);
      return f ? f.max : 1;
    }

    return c || 1;
  }

  function tablaFamilias() {
    return M.terreno(G.terreno).familias.map(function (x) {
      return {
        familia: x[0],
        rango: x[1],
        p: valores(x[1]).length / 10
      };
    });
  }

  function tablaRangos() {
    var t = DB.config.rangosEtapa[G.etapa] || {};
    return Object.keys(t).map(function (r) {
      return {
        rango: +r,
        rangoD10: t[r],
        p: valores(t[r]).length / 10
      };
    });
  }

  function posibles() {
  var out = [];
  tablaFamilias().forEach(function (f) {
    tablaRangos().forEach(function (r) {
      var e = M.enemigo(f.familia, r.rango);
      out.push({
        familia: f.familia,
        rango: r.rango,
        p: f.p * r.p,
        completo: M.completo(e),
        nombre: e ? e.nombre : f.familia + ' (sin datos)',
        e: e
      });
    });
  });
  return out;
}

  function elegirPorDado(tabla, d, claveRango) {
    for (var i = 0; i < tabla.length; i++) {
      if (valores(tabla[i][claveRango]).indexOf(d) >= 0) {
        return tabla[i];
      }
    }
    return null;
  }

  function generar() {
    var tf = M.terreno(G.terreno).familias.map(function (x) {
      return {familia: x[0], r: x[1]};
    });
    var tr = tablaRangos();

    if (!tf.length) return {sinEncuentros: true};

    var d1 = ui.d10(), f = elegirPorDado(tf, d1, 'r');
    var d2 = ui.d10(), r = elegirPorDado(tr, d2, 'rangoD10');

    if (!f || !r) {
      return {error: 'Las tablas no cubren todo el d10 (revisa los datos).'};
    }

    var e = M.enemigo(f.familia, r.rango);

    return {
      dF: d1, dR: d2, familia: f.familia, rango: r.rango,
      n: cantidad(e, f.familia, r.rango),
      completo: M.completo(e),
      nombre: e ? e.nombre : f.familia + ' (sin datos)',
      e: e
    };
  }

  function trayecto() {
    var t = M.terreno(G.terreno), d = ui.d10();

    if (!t.encuentro) {
      return {
        trayecto: {d: d, umbral: 0, hay: false},
        sinEncuentros: true
      };
    }

    var hay = d <= t.encuentro;
    var res = {trayecto: {d: d, umbral: t.encuentro, hay: hay}};

    if (hay) {
      var g = generar();
      for (var k in g) res[k] = g[k];
    }

    return res;
  }

  function pct(p) {
    var v = Math.round(p * 1000) / 10;
    return (v % 1 === 0 ? v : v.toFixed(1))
      .toString().replace('.', ',') + ' %';
  }

  // Devuelve el rango del enemigo fijo según la casilla actual.
  function rangoFijo(en) {
    if (!en.rangosDesde) return en.rango;

    var rango = Number(en.rango) || 1;

    en.rangosDesde.forEach(function (desde, i) {
      if (desde != null && G.casilla >= Number(desde)) {
        rango = i + 2;
      }
    });

    return rango;
  }

  // ---- pantalla ----
  function resumenEnemigo(e) {
    if (!e) return '';
    return 'PS ' + e.ps + ' · ' + e.fase +
      ' · ATQ ' + e.atq + ' DEF ' + e.def +
      ' MAG ' + e.mag + ' RES ' + e.res;
  }

  function encHtml(r) {
    if (r.sinEncuentros) {
      return '<div class="muted">En este terreno no hay encuentros aleatorios.</div>';
    }

    if (r.error) {
      return '<div class="warn">' + ui.esc(r.error) + '</div>';
    }

    var h = '<div class="enc"><div class="enc-t">' +
      r.n + ' × ' + ui.esc(r.nombre) +
      '</div><div class="muted small">Rango ' + r.rango +
      (r.e ? ' · ' + ui.esc(resumenEnemigo(r.e)) : '') +
      '</div></div>';

    if (!r.completo) {
      h += '<div class="warn">Faltan los datos de este enemigo. Puedes tirar otra vez.</div>';
    }

    return h;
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

    var h = '<div class="row"><h2>Generador de encuentros</h2>' +
      '<span class="small muted">Progreso compartido de la partida</span></div>';

    h += '<div class="sub"><div class="label">Misión activa</div>' +
      '<div class="opt"><span class="t">' + ui.esc(m.nombre) +
      '</span><span class="muted small">La misión se cambia desde Información.</span></div>' +
      '<div class="label">Terreno</div><div class="chipgrid">' +
      DB.terrenos.map(function (x) {
        return '<button class="hbtn" data-g="terreno" data-a="' + x.id +
          '" aria-pressed="' + (x.id === G.terreno) + '">' +
          '<span class="nm">' + ui.esc(x.nombre) + '</span>' +
          '<span class="cl">' + (x.encuentro
            ? 'trayecto 1-' + x.encuentro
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

    h += '<div class="btnrow">' +
      '<button class="btn gold" data-g="trayecto"' +
      (t.encuentro ? '' : ' disabled') +
      '>Tirar trayecto (d10 ≤ ' + t.encuentro + ')</button>' +
      '<button class="btn" data-g="azar"' +
      (t.encuentro ? '' : ' disabled') +
      '>Generar encuentro</button></div>';

    if (G.res) {
      var r = G.res, lines = '';

      if (r.trayecto) {
        lines += '<div>Trayecto: d10 = <b>' + r.trayecto.d +
          '</b> ' + (r.trayecto.umbral
            ? (r.trayecto.hay
              ? '→ ¡hay encuentro!'
              : '→ sin encuentro (hacía falta ≤ ' + r.trayecto.umbral + ')')
            : '') + '</div>';
      }

      if (r.dF) {
        lines += '<div>Familia: d10 = <b>' + r.dF +
          '</b> → ' + ui.esc(r.familia) +
          ' · Rango: d10 = <b>' + r.dR + '</b> → R' +
          r.rango + '</div>';
      }

      h += '<div class="sub result"><div class="label">Resultado</div>' + lines;

      if (!(r.trayecto && !r.trayecto.hay && !r.sinEncuentros)) {
        h += encHtml(r);

        if (r.dF && r.completo) {
          h += '<button class="btn gold" data-g="iniciar">Iniciar combate</button>';
        }
      }

      h += '</div>';
    }

    var ps = posibles();

    h += '<div class="sub"><div class="label">Posibles encuentros · etapa ' +
      G.etapa + ' · ' + ui.esc(t.nombre) + '</div>';

    if (!ps.length) {
      h += '<div class="muted">En ' + ui.esc(t.nombre) +
        ' no hay encuentros aleatorios.</div>';
    }

    ps.sort(function (a, b) { return b.p - a.p; });

    h += ps.map(function (x, i) {
      return '<div class="line"><div class="body"><b>' +
        ui.esc(x.nombre) +
        '</b> <span class="muted small">rango ' + x.rango + '</span>' +
        (x.completo ? '' : ' <span class="chip warnchip">sin datos</span>') +
        '</div><span class="chip cool">' + pct(x.p) + '</span>' +
        '<button class="btn dark" data-g="elegir" data-a="' + i + '"' +
        (x.completo ? '' : ' disabled') + '>Elegir</button></div>';
    }).join('') +
      (ps.length
        ? '<div class="muted small">Los porcentajes son familia × rango. La cantidad de enemigos se sortea entre el mínimo y el máximo configurado para cada variante.</div>'
        : '') +
      '</div>';

    G._ps = ps;

    if (m.fijos && m.fijos.length) {
      h += '<div class="sub"><div class="label">Combates fijos de la misión</div>' +
        m.fijos.map(function (f, i) {
          var key = m.id + ':' + i;
          var listo = f.enemigos.length > 0;
          var rk = '';

          f.enemigos.forEach(function (en) {
            var disp = DB.enemigos.filter(function (x) {
              return x.familia === en.familia && M.completo(x);
            }).map(function (x) { return x.rango; });

            if (!disp.length) {
              listo = false;
            } else if (en.rango == null) {
              rk += '<div class="chipgrid">' +
                disp.map(function (rg) {
                  return '<button class="hbtn" data-g="frango" data-a="' +
                    key + '" data-b="' + rg +
                    '" aria-pressed="' + (G.fr[key] === rg) + '">' +
                    '<span class="nm">Rango ' + rg + '</span></button>';
                }).join('') + '</div>';

              if (!G.fr[key]) listo = false;
            } else {
              var rangoActual = rangoFijo(en);
              if (disp.indexOf(rangoActual) < 0) listo = false;

              rk += '<div class="muted small">Rango actual: ' +
                rangoActual + (en.rangosDesde
                  ? ' (según casilla ' + G.casilla + ')'
                  : '') + '</div>';
            }
          });

          return '<div class="item"><div class="body">' +
            '<span class="t">' + ui.esc(f.nombre) + '</span>' +
            (f.nota
              ? '<span class="muted small">' + ui.esc(f.nota) + '</span>'
              : '') +
            rk + '</div><div class="acts">' +
            '<button class="btn gold" data-g="fijo" data-a="' + i + '"' +
            (listo ? '' : ' disabled') + '>' +
            (listo ? 'Iniciar combate' : 'Datos pendientes') +
            '</button></div></div>';
        }).join('') + '</div>';
    }

    el.innerHTML = h;
    save();
  }

  function etiqueta() {
    return M.get(G.mision).nombre + ' · ' + M.terreno(G.terreno).nombre;
  }

  function act(a, x, y) {
    var m = M.get(G.mision);
    var compartir = false;

    switch (a) {
      case 'terreno':
        G.terreno = x;
        G.res = null;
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

      case 'trayecto':
        G.res = trayecto();
        break;

      case 'azar':
        G.res = generar();
        break;

      case 'elegir':
        var p = G._ps[+x];
        if (p) {
          JRPG.combate.iniciar(
            [{familia: p.familia, rango: p.rango, n: cantidad(p.e, p.familia, p.rango)}],
            etiqueta()
          );
        }
        return;

      case 'iniciar':
        if (G.res && G.res.completo) {
          JRPG.combate.iniciar(
            [{
              familia: G.res.familia,
              rango: G.res.rango,
              n: G.res.n
            }],
            etiqueta()
          );
        }
        return;

      case 'frango':
        G.fr[x] = +y;
        break;

      case 'fijo':
        var f = m.fijos[+x];
        JRPG.combate.iniciar(f.enemigos.map(function (en) {
          return {
            familia: en.familia,
            rango: en.rango == null
              ? G.fr[m.id + ':' + x]
              : rangoFijo(en),
            n: en.n
          };
        }), f.nombre);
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
        b.getAttribute('data-a'),
        b.getAttribute('data-b')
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
