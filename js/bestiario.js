
// Bestiario descubierto: progreso compartido entre todos los jugadores.
window.JRPG = window.JRPG || {};
JRPG.bestiario = (function () {
  var KEY = 'jrpg-bestiario-descubierto-v1';
  var vistos = JRPG.store.get(KEY) || {};
  var SESSION = null;
  var channel = null;
  var remoteReady = false;

  function key(familia, rango) {
    return String(familia) + '|' + String(rango);
  }

  function guardarLocal() {
    JRPG.store.set(KEY, vistos);
  }

  async function guardarRemoto(familia, rango) {
    if (!SESSION || !remoteReady || !JRPG.supabase) return;

    var result = await JRPG.supabase.rpc('jrpg_discover_enemy', {
      p_game_id: SESSION.gameId,
      p_family: String(familia),
      p_rank: Number(rango)
    });

    if (result.error) {
      console.error('Error guardando descubrimiento:', result.error);
    }
  }

  async function mount(session) {
    SESSION = session || null;
    remoteReady = false;

    if (!SESSION || !JRPG.supabase) return;

    try {
      var result = await JRPG.supabase
        .from('jrpg_games')
        .select('discovered_enemies')
        .eq('id', SESSION.gameId)
        .single();

      if (result.error) throw result.error;

      var remoto = result.data.discovered_enemies || {};
      var anteriores = Object.keys(vistos);

      Object.keys(remoto).forEach(function (k) {
        vistos[k] = true;
      });

      guardarLocal();
      remoteReady = true;

      // Compartir también los descubrimientos que ya tenía el director.
      for (var i = 0; i < anteriores.length; i++) {
        if (!remoto[anteriores[i]]) {
          var partes = anteriores[i].split('|');
          await guardarRemoto(partes[0], partes[1]);
        }
      }

      if (channel) {
        JRPG.supabase.removeChannel(channel);
      }

      channel = JRPG.supabase
        .channel('bestiario-' + SESSION.gameId)
        .on('postgres_changes', {
          event: 'UPDATE',
          schema: 'public',
          table: 'jrpg_games',
          filter: 'id=eq.' + SESSION.gameId
        }, function (payload) {
          var nuevos = payload.new.discovered_enemies || {};
          Object.keys(nuevos).forEach(function (k) {
            vistos[k] = true;
          });
          guardarLocal();
          render();
        })
        .subscribe();

      render();
    } catch (error) {
      console.error('Error cargando el bestiario compartido:', error);
    }
  }

  function registrar(familia, rango) {
    var k = key(familia, rango);

    if (!vistos[k]) {
      vistos[k] = true;
      guardarLocal();
      render();
      guardarRemoto(familia, rango);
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
    mount: mount
  };
})();
