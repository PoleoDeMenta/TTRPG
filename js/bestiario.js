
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

  function render() {
    var el = JRPG.ui.$('bestiario');
    if (!el) return;

    var list = DB.enemigos.filter(function (e) {
      return !!vistos[key(e.familia, e.rango)];
    });

    var fams = [];
    list.forEach(function (e) {
      if (fams.indexOf(e.familia) < 0) fams.push(e.familia);
    });

    var h = '<div class="row"><div><h2>Bestiario</h2><div class="muted small">Enemigos descubiertos en esta partida.</div></div><span class="badge">' + list.length + '</span></div>';

    if (!list.length) {
      el.innerHTML = h + '<div class="sub"><b>Aún no has descubierto enemigos.</b><div class="muted small">Cuando generes un encuentro o añadas un enemigo a un combate, aparecerá aquí con sus atributos, debilidades y ataques.</div></div>';
      return;
    }

    h += '<div class="two"><div class="field"><label class="label" for="best-search">Buscar enemigo</label><input id="best-search" placeholder="Nombre o familia…" autocomplete="off"></div><div class="field"><label class="label" for="best-family">Familia</label><select id="best-family"><option value="">Todas las familias</option>' + fams.map(function (f) {
      return '<option value="' + esc(f) + '">' + esc(f) + '</option>';
    }).join('') + '</select></div></div>';

    h += '<div id="best-list">' + list.map(function (e) {
      var attacks = DB.mazos.filter(function (a) {
        return a.familia === e.familia;
      });

      var attrs = [
        ['ATQ',e.atq],['DEF',e.def],['MAG',e.mag],['RES',e.res],
        ['D. ATQ',e.dA],['D. DEF',e.dD],['D. MAG',e.dM],['D. RES',e.dR]
      ];

      var effects = [
        ['Débil',e.debil],['Resiste',e.resiste],
        ['Absorbe',e.absorbe],['Inmune',e.inmune]
      ].filter(function (x) { return x[1]; });

      return '<article class="card best-entry" data-name="' + esc((e.nombre + ' ' + e.familia).toLowerCase()) + '" data-family="' + esc(e.familia) + '">' +
        '<div class="row"><div><div class="label">' + esc(e.familia) + ' · Rango ' + e.rango + '</div><div class="u-name">' + esc(e.nombre) + '</div></div><span class="chip cool">' + esc(e.fase || '—') + '</span></div>' +
        '<div class="tile"><span class="k">PUNTOS DE SALUD</span><span class="v">' + (e.ps == null ? '—' : e.ps) + '</span></div>' +
        '<div class="grid4">' + attrs.map(function (a) {
          return '<div class="tile"><span class="k">' + a[0] + '</span><span class="v">' + (a[1] == null ? '—' : a[1]) + '</span></div>';
        }).join('') + '</div>' +
        (effects.length ? '<div><div class="label">Afinidades elementales</div><div class="chips">' + effects.map(function (x) {
          return '<span class="chip">' + x[0] + ': ' + esc(x[1]) + '</span>';
        }).join('') + '</div></div>' : '') +
        (attacks.length ? '<div><div class="label">Ataques</div>' + attacks.map(function (a) {
          return '<div class="line"><div class="body"><b>' + esc(a.ataque) + '</b><div class="muted small">d10 ' + esc(a.d10) + ' · ' + esc(a.tipo || '') + ' · ' + esc(a.objetivo || '') + ' · Alc. ' + esc(a.alcance) + '</div>' + (a.efecto ? '<div class="small">' + esc(a.efecto) + '</div>' : '') + '</div></div>';
        }).join('') + '</div>' : '<div class="muted small">No hay ataques registrados para esta familia.</div>') +
        '</article>';
    }).join('') + '</div>';

    el.innerHTML = h;
  }

  document.addEventListener('input', function (e) {
    if (e.target.id === 'best-search') filtrar();
  });

  document.addEventListener('change', function (e) {
    if (e.target.id === 'best-family') filtrar();
  });

  function filtrar() {
    var q = (JRPG.ui.$('best-search') && JRPG.ui.$('best-search').value || '').toLowerCase();
    var f = JRPG.ui.$('best-family') && JRPG.ui.$('best-family').value || '';

    Array.prototype.forEach.call(document.querySelectorAll('.best-entry'), function (el) {
      el.hidden = (q && el.getAttribute('data-name').indexOf(q) < 0) ||
        (f && el.getAttribute('data-family') !== f);
    });
  }

  return {
    registrar: registrar,
    render: render,
    nuevaPartida: nuevaPartida
  };
})();
