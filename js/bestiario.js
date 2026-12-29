
// Bestiario descubierto: enemigos que ya han aparecido en la partida.
window.JRPG = window.JRPG || {};
JRPG.bestiario = (function () {
  var KEY = 'jrpg-bestiario-descubierto-v1';
  var vistos = JRPG.store.get(KEY) || {};
  function key(familia, rango) {
    return String(familia) + '|' + String(rango);
  }

  function guardarLocal() {
    JRPG.store.set(KEY, vistos);
  }

  function nuevaPartida() {
    vistos = {};
    elegido = {};
    guardarLocal();
  }

  function registrar(familia, rango) {
    var k = key(familia, rango);

    if (!vistos[k]) {
      vistos[k] = true;
      guardarLocal();
      render();
    }
  }

  function esc(s) {
    return JRPG.ui.esc(s == null ? '' : s);
  }

  function chips(v) {
    if (!v) return '<span class="muted">—</span>';
    return String(v).split(/[,;]+/).map(function (x) {
      return x.trim();
    }).filter(Boolean).map(function (x) {
      return '<span class="chip">' + esc(x) + '</span>';
    }).join('');
  }

  // Rango que se está viendo en la ficha de cada familia.
  var elegido = {};

  // Filtro de arriba: '' todos, 'enemigo' o 'jefe' (incluye semijefes).
  var tipoVer = '';

  function datosFamilia(nombre) {
    return DB.familias.filter(function (f) { return f.id === nombre; })[0] || {};
  }

  function tipoJefe(nombre) {
    var xp = Number(datosFamilia(nombre).xpRango);
    if (xp === 2) return 'Semijefe';
    if (xp === 3) return 'Jefe';
    return '';
  }

  // Orden: jefes, semijefes y enemigos; dentro de cada grupo, el de Familias.csv.
  function orden(g) {
    var tipo = tipoJefe(g.familia);
    var base = tipo === 'Jefe' ? 0 : tipo === 'Semijefe' ? 1 : 2;
    var pos = DB.familias.map(function (f) { return f.id; }).indexOf(g.familia);
    return base * 1000 + pos;
  }

  function grupos() {
    var out = [];
    var porFamilia = {};

    DB.enemigos.forEach(function (e) {
      if (!vistos[key(e.familia, e.rango)]) return;

      if (!porFamilia[e.familia]) {
        porFamilia[e.familia] = { familia: e.familia, rangos: [] };
        out.push(porFamilia[e.familia]);
      }

      porFamilia[e.familia].rangos.push(e);
    });

    out.forEach(function (g) {
      g.rangos.sort(function (a, b) { return a.rango - b.rango; });
    });

    out.sort(function (a, b) { return orden(a) - orden(b); });
    return out;
  }

  function actual(g) {
    return g.rangos.filter(function (e) {
      return String(e.rango) === String(elegido[g.familia]);
    })[0] || g.rangos[0];
  }

  // Texto por el que se busca: la familia y todas las variantes descubiertas.
  function textoBusqueda(g) {
    return [g.familia].concat(g.rangos.map(function (e) {
      return e.nombre;
    })).join(' ').toLowerCase();
  }

  function bloque(titulo, lineas) {
    lineas = lineas.filter(Boolean);
    if (!lineas.length) return '';
    return '<div><div class="label">' + titulo + '</div>' + lineas.map(function (t) {
      return '<div class="small">' + esc(t) + '</div>';
    }).join('') + '</div>';
  }

  function ficha(g) {
    var f = datosFamilia(g.familia);
    var tipo = tipoJefe(g.familia);
    var e = actual(g);
    var attacks = DB.mazos.filter(function (a) {
      return a.familia === g.familia;
    });

    var attrs = [
      ['ATQ',e.atq],['DEF',e.def],['MAG',e.mag],['RES',e.res],
      ['D. ATQ',e.dA],['D. DEF',e.dD],['D. MAG',e.dM],['D. RES',e.dR]
    ];

    var effects = [
      ['Débil',e.debil],['Resiste',e.resiste],
      ['Absorbe',e.absorbe],['Inmune',e.inmune]
    ].filter(function (x) { return x[1]; });

    return (tipo ? '<div class="best-banner">- ' + tipo + ' -</div>' : '') +
      '<div class="row"><div><div class="label">' + esc(g.familia) + '</div><div class="u-name">' + esc(e.nombre) + '</div></div><span class="chip cool">' + esc(e.fase || '—') + '</span></div>' +
      '<div class="acts best-rangos"><span class="label">Rango:</span>' + g.rangos.map(function (r) {
        var on = r === e;
        return '<button class="btn' + (on ? ' gold' : '') + '" data-best-rango="' + esc(r.rango) + '" aria-pressed="' + on + '">' + esc(r.rango) + '</button>';
      }).join('') + '</div>' +
      '<div class="tile"><span class="k">PUNTOS DE SALUD</span><span class="v">' + (e.ps == null ? '—' : e.ps) + '</span></div>' +
      '<div class="grid4">' + attrs.map(function (a) {
        return '<div class="tile' + (a[0].indexOf('D. ') === 0 ? ' dado' : '') + '"><span class="k">' + a[0] + '</span><span class="v">' + (a[1] == null ? '—' : a[1]) + '</span></div>';
      }).join('') + '</div>' +
      (effects.length ? '<div><div class="label">Afinidades elementales</div><div class="chips">' + effects.map(function (x) {
        return '<span class="chip">' + x[0] + ': ' + esc(x[1]) + '</span>';
      }).join('') + '</div></div>' : '') +
      bloque('Comportamiento y movimiento', [f.comportamiento].concat(String(f.fases || '').split('|').map(function (t) { return t.trim(); }))) +
      (attacks.length ? '<div><div class="label">Ataques</div><div class="best-atks">' + attacks.map(function (a) {
        return '<div class="line"><div class="body"><div><span class="best-dado">d10 ' + esc(a.d10) + '</span> · <b>' + esc(a.ataque) + '</b></div><div class="muted small">' + esc(a.tipo || '') + ' · ' + esc(a.objetivo || '') + ' · Alc. ' + esc(a.alcance) + '</div>' + (a.efecto ? '<div class="small">' + esc(a.efecto) + '</div>' : '') + '</div></div>';
      }).join('') + '</div></div>' : '<div class="muted small">No hay ataques registrados para esta familia.</div>');
  }

  function render() {
    var el = JRPG.ui.$('bestiario');
    if (!el) return;

    var list = grupos();
    var fams = list.map(function (g) { return g.familia; });

    var h = '<div class="row"><div><h2>Bestiario</h2><div class="muted small">Enemigos descubiertos en esta partida.</div></div><span class="badge">' + list.length + '</span></div>';

    if (!list.length) {
      el.innerHTML = h + '<div class="sub"><b>Aún no has descubierto enemigos.</b><div class="muted small">Cuando generes un encuentro o añadas un enemigo a un combate, aparecerá aquí con sus atributos, debilidades y ataques.</div></div>';
      return;
    }

    h += '<div class="best-tipos">' + [['', 'Todos'], ['enemigo', 'Enemigos'], ['jefe', 'Jefes']].map(function (t) {
      var on = tipoVer === t[0];
      return '<button class="btn' + (on ? ' gold' : '') + '" data-best-tipo="' + t[0] + '" aria-pressed="' + on + '">' + t[1] + '</button>';
    }).join('') + '</div>';

    h += '<div class="two"><div class="field"><label class="label" for="best-search">Buscar enemigo</label><input id="best-search" placeholder="Nombre o familia…" autocomplete="off"></div><div class="field"><label class="label" for="best-family">Familia</label><select id="best-family"><option value="">Todas las familias</option>' + fams.map(function (f) {
      return '<option value="' + esc(f) + '">' + esc(f) + '</option>';
    }).join('') + '</select></div></div>';

    h += '<div id="best-list">' + list.map(function (g) {
      var tipo = tipoJefe(g.familia);
      return '<article class="card best-entry' + (tipo ? ' best-' + tipo.toLowerCase() : '') + '" data-tipo="' + (tipo ? 'jefe' : 'enemigo') + '" data-name="' + esc(textoBusqueda(g)) + '" data-family="' + esc(g.familia) + '">' + ficha(g) + '</article>';
    }).join('') + '</div>';

    h += '<div id="best-vacio" class="muted small" hidden>No hay enemigos descubiertos con este filtro.</div>';
    el.innerHTML = h;
    filtrar();
  }

  document.addEventListener('input', function (e) {
    if (e.target.id === 'best-search') filtrar();
  });

  document.addEventListener('change', function (e) {
    if (e.target.id === 'best-family') filtrar();
  });

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-best-tipo]');
    if (!b) return;
    tipoVer = b.getAttribute('data-best-tipo');

    Array.prototype.forEach.call(document.querySelectorAll('[data-best-tipo]'), function (x) {
      var on = x === b;
      x.classList.toggle('gold', on);
      x.setAttribute('aria-pressed', on);
    });
    filtrar();
  });

  // Al pulsar un rango solo se redibuja esa ficha (se mantiene la búsqueda).
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-best-rango]');
    if (!b) return;

    var card = b.closest('.best-entry');
    var familia = card.getAttribute('data-family');
    elegido[familia] = b.getAttribute('data-best-rango');

    var g = grupos().filter(function (x) { return x.familia === familia; })[0];
    if (g) card.innerHTML = ficha(g);
  });

  function filtrar() {
    var q = (JRPG.ui.$('best-search') && JRPG.ui.$('best-search').value || '').toLowerCase();
    var f = JRPG.ui.$('best-family') && JRPG.ui.$('best-family').value || '';

    var visibles = 0;

    Array.prototype.forEach.call(document.querySelectorAll('.best-entry'), function (el) {
      el.hidden = !!((q && el.getAttribute('data-name').indexOf(q) < 0) ||
        (f && el.getAttribute('data-family') !== f) ||
        (tipoVer && el.getAttribute('data-tipo') !== tipoVer));
      if (!el.hidden) visibles++;
    });

    if (JRPG.ui.$('best-vacio')) JRPG.ui.$('best-vacio').hidden = visibles > 0;
  }

  return {
    registrar: registrar,
    render: render,
    nuevaPartida: nuevaPartida
  };
})();
