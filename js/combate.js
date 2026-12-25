// Pantalla de batalla: PS, XP, atributos y orden. Rondas, estados y dados van en mesa.
window.JRPG = window.JRPG || {};
JRPG.combate = (function () {
  var ui = JRPG.ui, M = JRPG.misiones, H = JRPG.heroes, KEY = 'jrpg-combate-v1';
  var PHASES = ['Muy rápida', 'Rápida', 'Normal', 'Lenta'];
  var C = JRPG.store.get(KEY) || nuevo();
  var pendiente = null;
  var SESSION = null, combatChannel = null;
  var loadingRemote = false, remoteSaveTimer = null;
  var localCombatChanges = 0, localSavePending = false;

  function heroes() {
  return H.list();
}

  function refreshBadge() {
    if (JRPG.app && JRPG.app.badge) JRPG.app.badge();
  }

  function isDirector() {
    return !!SESSION && (SESSION.role === 'director' || SESSION.isDirector === true);
  }

  function save() {
  JRPG.store.set(KEY, C);
  localCombatChanges++;

  if (!SESSION || !isDirector() || loadingRemote) return;

  localSavePending = true;

  if (remoteSaveTimer) clearTimeout(remoteSaveTimer);

  var versionToSave = localCombatChanges;

  remoteSaveTimer = setTimeout(async function () {
    try {
      var result = await JRPG.supabase.rpc('jrpg_save_combat', {
        p_game_id: SESSION.gameId,
        p_combat_data: C
      });

      if (result.error) throw result.error;

    } catch (error) {
      console.error('Error guardando el combate:', error.message || error);

    } finally {
      if (versionToSave === localCombatChanges) {
        localSavePending = false;
      }
    }
  }, 300);
}

function comprobarVictoriaMision() {
  if (
    !isDirector() ||
    !C.activo ||
    !C.sideMissionId ||
    C.sideMissionCompleted ||
    !C.enemigos.length
  ) return;

  var todosDerrotados = C.enemigos.every(function (e) {
    return e.hp <= 0;
  });

  if (!todosDerrotados) return;

  C.sideMissionCompleted = true;
  save();

  if (JRPG.info && JRPG.info.combateSecundarioDerrotado) {
    JRPG.info.combateSecundarioDerrotado(C.sideMissionId).catch(function (error) {
      console.error('Error completando misión secundaria:', error);
    });
  }
}

  async function loadSharedRound() {
    if (!SESSION) return;

    var versionAtStart = localCombatChanges;
    var result = await JRPG.supabase
      .from('jrpg_games')
      .select('combat_round, combat_data')
      .eq('id', SESSION.gameId)
      .single();

    if (result.error) {
      console.error('Error cargando combate compartido:', result.error.message);
      return;
    }

    if (versionAtStart !== localCombatChanges) {
      render();
      refreshBadge();
      return;
    }

    loadingRemote = true;
    if (result.data.combat_data) C = result.data.combat_data;
    C.ronda = result.data.combat_round;
    JRPG.store.set(KEY, C);
    loadingRemote = false;
    render();
    refreshBadge();
  }

  function mount(session) {
    SESSION = session;

    if (combatChannel) JRPG.supabase.removeChannel(combatChannel);
    combatChannel = null;

    loadSharedRound();

    combatChannel = JRPG.supabase
      .channel('jrpg-combat-' + session.gameId)
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'jrpg_games',
        filter: 'id=eq.' + session.gameId
      }, function(payload) {
        if (!payload.new || localSavePending) return;
        loadingRemote = true;
        if (payload.new.combat_data) C = payload.new.combat_data;
        if (payload.new.combat_round) C.ronda = payload.new.combat_round;
        JRPG.store.set(KEY, C);
        loadingRemote = false;
        render();
        refreshBadge();
      })
      .subscribe(function(status, error) {
        console.log('Realtime combate:', status, error || '');
      });

  }

  function nuevo() {
    return {
      activo: false, ronda: 1, etiqueta: '', enemigos: [],
      next: 1, fin: null, abierto: {},
      sideMissionId: null, sideMissionCompleted: false
    };
  }

  function crear(lista) {
    var out = [], falta = [];

    lista.forEach(function (it) {
      var e = M.enemigo(it.familia, it.rango);

      if (!M.completo(e)) {
        falta.push(it.familia);
        return;
      }

      for (var i = 0; i < it.n; i++) {
        out.push({
          fam: e.familia,
          rango: e.rango,
          base: e.nombre,
          hp: e.ps,
          max: e.ps,
          sinXp: false,
          xpAwarded: false
        });
      }
    });

    return {out: out, falta: falta};
  }

var finalBlowQueue = [];
var finalBlowPromptOpen = false;

function enemyDefeated(e) {
    if (SESSION && !isDirector()) return;
    if (e.xpAwarded) return;

    e.xpAwarded = true;

    if (e.sinXp) {
      save();
      return;
    }

    // Familias.xpRango multiplica el rango: vacío 1, 2 semijefe, 3 jefe, 0 sin XP.
    var fam = M.familia(e.fam);
    var mult = fam && fam.xpRango != null ? Number(fam.xpRango) : 1;
    var xp = (Number(e.rango) || 1) * mult;

    // Multiplicador 0: ni XP ni golpe final.
    if (!xp) {
      save();
      return;
    }
    var vivos = heroes().filter(function (h) {
      return h.hp > 0;
    });

    vivos.forEach(function (h) {
      h.xp = (Number(h.xp) || 0) + xp;

      if (SESSION) H.saveRemote(h);
    });

    H.save();
    save();

    if (!vivos.length) return;

    finalBlowQueue.push({
      enemigo: e,
      heroes: vivos,
      indices: vivos.map(function (h) { return heroes().indexOf(h); })
    });

    procesarFinalBlowQueue();
  }

  function procesarFinalBlowQueue() {
    if (finalBlowPromptOpen || !finalBlowQueue.length) return;

    var item = finalBlowQueue.shift();
    var vivos = item.heroes;

    finalBlowPromptOpen = true;

    ui.openSheet({
      title: '¿Quién dio el golpe final?',
      hint: item.enemigo.nombre + ' · Rango ' + item.enemigo.rango,
      opts: [{
        id: 'none',
        t: 'Ninguno (otra fuente de daño)',
        s: 'No se asigna la EXP adicional.'
      }].concat(vivos.map(function (h, i) {
        return {
          id: String(i),
          t: h.name || h.nombre || ('Héroe ' + (i + 1)),
          s: '+1 EXP'
        };
      })),
      onPick: function (id) {
        if (id !== 'none') {
          // Se busca de nuevo: la sincronización puede haber
          // sustituido al héroe mientras la ventana estaba abierta.
          var h = heroes()[item.indices[Number(id)]];

          if (h) {
            h.xp = (Number(h.xp) || 0) + 1;
            H.save();

            if (SESSION) H.saveRemote(h);
          }
        }

        save();
        render();

        finalBlowPromptOpen = false;
        procesarFinalBlowQueue();
      },
      onCancel: function () {
        finalBlowPromptOpen = false;
        procesarFinalBlowQueue();
      }
    });
  }

  function anadir(arr) {
  arr.forEach(function (x) {
    x.uid = C.next++;
    x.nombre =
      (C.enemigos.filter(function (y) { return y.base === x.base; }).length + 1) +
      '. ' + x.base;
    C.enemigos.push(x);
    if (JRPG.bestiario) JRPG.bestiario.registrar(x.fam, x.rango);
  });
}

  function empezar(arr, etiqueta, sideMissionId) {
    C = nuevo();
    C.activo = true;
    C.etiqueta = etiqueta || 'Combate';
    C.sideMissionId = sideMissionId || null;
    C.sideMissionCompleted = false;
    anadir(arr);
    save();
    JRPG.app.go('batalla');
    refreshBadge();
  }

  function iniciar(lista, etiqueta, sideMissionId) {
    var r = crear(lista);
    if (!r.out.length) {
      ui.openSheet({
        title: 'Faltan datos',
        hint: 'No hay datos completos para: ' + r.falta.join(', ') +
          '. Rellénalos en datos/datos.js.',
        opts: [], onPick: function () {}
      });
      return;
    }

    if (C.activo && C.enemigos.length) {
      pendiente = {
        arr: r.out,
        et: etiqueta,
        sideMissionId: sideMissionId || null
      };

      var opts = sideMissionId
        ? [
            {id: 'replace', t: 'Sustituir el combate actual', s: 'Empieza el encuentro de la misión secundaria desde la ronda 1'}
          ]
        : [
            {id: 'add', t: 'Añadirlos al combate actual', s: 'Se mantienen los enemigos, PS y la ronda'},
            {id: 'replace', t: 'Sustituir el combate actual', s: 'Empieza uno nuevo desde la ronda 1'}
          ];

      ui.openSheet({
        title: 'Ya hay un combate en curso',
        hint: sideMissionId
          ? 'Para iniciar esta misión secundaria hay que sustituir el combate actual.'
          : '¿Qué hago con los enemigos nuevos?',
        opts: opts,
        onPick: function (id) {
          var p = pendiente;
          pendiente = null;
          if (!p) return;

          if (id === 'add' && !p.sideMissionId) {
            anadir(p.arr);
            save();
            JRPG.app.go('batalla');
          } else if (id === 'replace') {
            empezar(p.arr, p.et, p.sideMissionId);
          }
        }
      });
      return;
    }
    empezar(r.out, etiqueta, sideMissionId);
  }

  function owner(o) {
    var p = o.split(':');
    if (p[0] === 'h') return {t: 'h', u: heroes()[+p[1]]};
    var u = C.enemigos.filter(function (e) { return e.uid === +p[1]; })[0];
    return {t: 'e', u: u};
  }

  function maxHp(ow) {
    return ow.t === 'h' ? H.maxHp(ow.u) : ow.u.max;
  }

  function enemyData(e) { return M.enemigo(e.fam, e.rango) || {}; }

  function enemyPhase(e) {
    var ph = PHASES.indexOf(enemyData(e).fase) + 1;
    return ph < 1 ? 3 : ph;
  }

  // ---- Pantalla ----
  function psBlock(o, hp, max, color) {
    var pct = max ? Math.round(hp / max * 100) : 0;

    return '<div class="meter-head"><span class="label">Puntos de salud</span><b>' +
      hp + ' <span class="muted small">/ ' + max + '</span></b></div>' +
      '<div class="bar"><i style="width:' + pct + '%;background:' + color + '"></i></div>' +
      '<div class="btnrow">' +
      [-5, -1].map(function (d) {
        return '<button class="btn dark" data-b="ps" data-o="' + o +
          '" data-d="' + d + '">' + String(d).replace('-', '−') + '</button>';
      }).join('') +
      '<input class="psin" type="number" inputmode="numeric" min="0" max="' +
      max + '" value="' + hp + '" data-ps="' + o + '" aria-label="PS directos">' +
      [1, 5].map(function (d) {
        return '<button class="btn dark" data-b="ps" data-o="' + o +
          '" data-d="' + d + '">+' + d + '</button>';
      }).join('') +
      '</div>';
  }

  function xpBlock(o, h) {
    var xp = Number(h.xp) || 0;
    var goal = H.xpGoal ? H.xpGoal(h) : 0;
    var pct = goal ? Math.min(100, Math.round(xp / goal * 100)) : 100;

    return '<div class="meter-head"><span class="label">Experiencia</span><b>' +
      xp + ' <span class="muted small">' +
      (goal ? '/ ' + goal : '· nivel máximo') + '</span></b></div>' +
      '<div class="bar"><i style="width:' + pct + '%;background:var(--xp)"></i></div>' +
      '<div class="btnrow">' +
      [-1, 1, 5].map(function (d) {
        return '<button class="btn dark" data-b="xp" data-o="' + o +
          '" data-d="' + d + '">' + (d > 0 ? '+' : '−') + Math.abs(d) + '</button>';
      }).join('') +
      '</div>';
  }

    function elementChips(h) {
    var slots = h && h.equip ? Object.keys(h.equip) : [];
    var items = window.DB && Array.isArray(DB.items) ? DB.items : [];

    var colors = {
      fuego: '#ef7d32',
      hielo: '#55b9e8',
      agua: '#1769c2',
      rayo: '#f2cf45',
      viento: '#55a96b',
      tierra: '#a66b3f',
      luz: '#fff4a3',
      oscuridad: '#673a91'
    };

    var found = [];

    slots.forEach(function (slot) {
      var itemId = h.equip[slot];
      if (!itemId) return;

      var equipped = items.filter(function (item) {
        return item.id === itemId;
      })[0];

      if (!equipped || !equipped.element) return;

      var values = Array.isArray(equipped.element)
        ? equipped.element
        : String(equipped.element).split(';');

      values.forEach(function (value) {
        var element = String(value || '').trim().toLowerCase();

        if (colors[element] && found.indexOf(element) < 0) {
          found.push(element);
        }
      });
    });

    if (!found.length) return '';

    return found.map(function (element) {
      var label = element.charAt(0).toUpperCase() + element.slice(1);

      return '<span class="chip"><span style="display:inline-block;width:8px;height:8px;min-width:8px;border-radius:50%;background:' +
        colors[element] + ';margin-right:5px;vertical-align:middle"></span>' +
        label + '</span>';
    }).join('');
  }

  function heroCard(h, i) {
  var o = 'h:' + i;
  var cl = H.cls(h.classId);
  var dead = h.hp <= 0;
  var stats = H.stats ? H.stats(h) : null;

  var statsHtml = '';
  if (stats) {
    statsHtml =
      '<div class="chips">' +
      '<span class="chip">ATQ ' + stats.atq + ' · ' + stats.dA + 'd</span>' +
      '<span class="chip">DEF ' + stats.def + ' · ' + stats.dD + 'd</span>' +
      '<span class="chip">MAG ' + stats.mag + ' · ' + stats.dM + 'd</span>' +
      '<span class="chip">RES ' + stats.res + ' · ' + stats.dR + 'd</span>' +
      '<span class="chip">Fase: ' + PHASES[H.phase(h) - 1] + '</span>' +
      elementChips(h) +
      '</div>';
  }

  var sk = (h.skills || []).map(function (id, k) {
    var s = id && H.skill(id);
    if (!s) return '';

    return '<div class="line"><div class="body"><span class="t">' +
      ui.esc(s.name) + '</span> <span class="muted small">recarga ' +
      s.cd + '</span></div><button class="btn gold" data-b="use" data-o="' +
      o + '" data-a="' + k + '">Usada · +1 XP</button></div>';
  }).join('');

  return '<div class="unit' + (dead ? ' dead' : '') +
    '"><div class="row" style="align-items:center"><div><div class="u-name">' +
    ui.esc(h.name || 'Sin nombre') + '</div><div class="muted small">' +
    ui.esc(cl ? cl.name : 'Sin clase') +
    (dead ? ' · Caído' : '') + '</div></div></div>' +
    statsHtml +
    '<div class="sub">' + psBlock(o, h.hp, H.maxHp(h), 'var(--mod)') + '</div>' +
'<div class="sub">' + xpBlock(o, h) + '</div>' +
    (sk ? '<div class="sub"><span class="label">Habilidades</span>' +
    sk + '</div>' : '') + '</div>';
}

  function dadosTxt(m, e, d) {
    var ex = (m.extra && m.extra[e.rango - 1]) || 0;
    if (m.dados === 'ATQ') return 'ATQ ' + d.atq + ' · ' + Math.max(0, d.dA + ex) + ' dados';
    if (m.dados === 'MAG') return 'MAG ' + d.mag + ' · ' + Math.max(0, d.dM + ex) + ' dados';
    if (m.dados === 'Fijos') return ex + ' dados fijos';
    return m.tipo === 'Cura' ? 'valor ' + ex : '—';
  }

  function deckHtml(e, d) {
    var rows = DB.mazos.filter(function (m) { return m.familia === e.fam; });
    if (!rows.length) return '<div class="muted small">Esta familia aún no tiene ataques en datos/datos.js.</div>';
    return '<span class="label">Ataques · tira un d10</span>' +
      rows.map(function (m) {
        return '<div class="atk"><div class="row" style="align-items:baseline"><b>' +
          ui.esc(m.ataque) + '</b><span class="chip">d10 ' + ui.esc(m.d10) + '</span></div>' +
          '<div class="muted small">' + ui.esc(m.tipo) + ' · alcance ' + m.alcance +
          ' · ' + ui.esc(dadosTxt(m, e, d)) + '</div><div class="small">' +
          ui.esc(m.objetivo) + '</div>' +
          (m.efecto ? '<div class="muted small">' + ui.esc(m.efecto) + '</div>' : '') +
          '</div>';
      }).join('');
  }

  function enemyCard(e) {
  var o = 'e:' + e.uid, d = enemyData(e);
  var dead = e.hp <= 0, open = !!C.abierto[e.uid];
  var res = [
    d.debil && 'Débil: ' + d.debil,
    d.resiste && 'Resiste: ' + d.resiste,
    d.absorbe && 'Absorbe: ' + d.absorbe,
    d.inmune && 'Inmune: ' + d.inmune
  ].filter(Boolean);

  return '<div class="unit' + (dead ? ' dead' : '') +
    '"><div class="row" style="align-items:center"><div><div class="u-name">' +
    ui.esc(e.nombre) + '</div><div class="muted small">Rango ' + e.rango +
    (dead ? ' · Derrotado' : '') +
    (e.sinXp ? ' · sin XP' : '') + '</div></div><button class="btn ghost" data-b="quit" data-o="' +
    o + '" aria-label="Quitar del combate">Quitar</button></div>' +
    '<div class="chips"><span class="chip">ATQ ' + d.atq + ' · ' + d.dA +
    'd</span><span class="chip">DEF ' + d.def + ' · ' + d.dD +
    'd</span><span class="chip">MAG ' + d.mag + ' · ' + d.dM +
    'd</span><span class="chip">RES ' + d.res + ' · ' + d.dR +
    'd</span><span class="chip">Fase: ' + PHASES[enemyPhase(e) - 1] +
    '</span>' + res.map(function (t) {
      return '<span class="chip cool">' + ui.esc(t) + '</span>';
    }).join('') + '</div><div class="sub">' +
    psBlock(o, e.hp, e.max, 'var(--mod)') + '</div><div class="acts"><button class="btn dark" data-b="deck" data-o="' +
    o + '">' + (open ? 'Ocultar ataques' : 'Ver ataques') +
    '</button><button class="btn dark" data-b="sinxp" data-o="' + o +
    '" aria-pressed="' + e.sinXp + '">' + (e.sinXp ? 'No da XP (invocado)' : 'Da XP') +
    '</button></div>' + (open ? '<div class="sub">' + deckHtml(e, d) + '</div>' : '') +
    '</div>';
}

  function faseHtml() {
    var cols = [1, 2, 3, 4].map(function (p) {
      var names = [];
      heroes().forEach(function (h) {
        if (h.hp > 0 && H.phase(h) === p) names.push('<span class="chip">' + ui.esc(h.name || 'Héroe') + '</span>');
      });
      C.enemigos.forEach(function (e) {
        if (e.hp > 0 && enemyPhase(e) === p) names.push('<span class="chip mod">' + ui.esc(e.nombre) + '</span>');
      });
      return '<div class="tile"><span class="k">' + PHASES[p - 1].toUpperCase() +
        '</span><div class="chips" style="justify-content:center">' +
        (names.join('') || '<span class="muted small">—</span>') + '</div></div>';
    }).join('');
    return '<section class="card"><h2>Orden por fase</h2><div class="grid2">' + cols +
      '</div><div class="muted small">Los héroes actúan antes que los enemigos dentro de una fase. En naranja, enemigos.</div></section>';
  }

  function finHtml() {
    return '<section class="card"><h2>Terminar combate</h2><div class="muted">Se cerrará el combate.</div>' +
      '<div class="acts"><button class="btn gold" data-b="finOk">Cerrar combate</button>' +
      '<button class="btn dark" data-b="finBack">Volver al combate</button></div></section>';
  }

  function render() {
    var el = ui.$('bat');
    if (!el) return;

    if (!C.activo) {
      el.innerHTML = '<section class="card"><h2>Batalla</h2><div class="muted">No hay ningún combate en curso. Consulta la pestaña Encuentros, o empieza uno a mano y añade los enemigos tú.</div>' +
        '<div class="acts"><button class="btn gold" data-b="goGen">Ir a Encuentros</button><button class="btn" data-b="manual">Combate manual</button></div></section>';
      return;
    }

    var h = '';
    if (C.fin) h += finHtml();

    h += '<section class="card"><div class="row" style="align-items:center"><h2>' +
      ui.esc(C.etiqueta) + '</h2><div class="acts">' +
      '<button class="btn dark" data-b="addEnemy">Añadir enemigo</button><button class="btn dark" data-b="fin">Terminar combate</button></div></div></section>';

    h += faseHtml();
    h += '<div class="cols"><div class="col"><section class="card"><h2>Héroes</h2>' +
      heroes().map(heroCard).join('') + '</section></div><div class="col"><section class="card"><h2>Enemigos <span class="muted small">' +
      C.enemigos.filter(function (e) { return e.hp > 0; }).length + '/' + C.enemigos.length +
      ' en pie</span></h2>' + (C.enemigos.length ? C.enemigos.map(enemyCard).join('') :
        '<div class="muted">Sin enemigos. Pulsa «Añadir enemigo».</div>') +
      '</section></div></div>';

    el.innerHTML = h;
  }

  function act(a, o, ar, d) {
    var ow = o ? owner(o) : null;
    var u = ow && ow.u;

    switch (a) {
      case 'goGen':
        JRPG.app.go('generador');
        return;

      case 'manual':
        C = nuevo();
        C.activo = true;
        C.etiqueta = 'Combate manual';
        save();
        break;

      case 'ps':
        var hpAnterior = u.hp;
        u.hp = Math.max(0, Math.min(maxHp(ow), u.hp + (+d)));
        if (ow.t === 'h') {
          H.save();
        } else if (hpAnterior > 0 && u.hp <= 0) {
          enemyDefeated(u);
        }
        comprobarVictoriaMision();
        break;

case 'xp':
  if (ow.t === 'h') {
    u.xp = Math.max(0, (Number(u.xp) || 0) + Number(d));
    H.save();
  }
  break;

      case 'use':
        if (H.skill(u.skills[+ar])) {
          u.xp = (Number(u.xp) || 0) + 1;
          H.save();
          if (SESSION) H.saveRemote(u);
        }
        break;

      case 'quit':
        C.enemigos = C.enemigos.filter(function (e) { return e !== u; });
        break;

      case 'sinxp':
        u.sinXp = !u.sinXp;
        break;

      case 'deck':
        C.abierto[u.uid] = !C.abierto[u.uid];
        break;

      case 'addEnemy':
        var opts = [], last = null;
        DB.enemigos.forEach(function (e, i) {
          if (e.familia !== last) {
            opts.push({head: e.familia});
            last = e.familia;
          }
          opts.push({
            id: String(i), t: e.nombre,
            s: M.completo(e) ? 'Rango ' + e.rango + ' · PS ' + e.ps + ' · ' + e.fase : 'Datos pendientes',
            dis: !M.completo(e)
          });
        });
        ui.openSheet({
          title: 'Añadir enemigo',
          hint: 'Sale de la base de datos del bestiario.',
          opts: opts,
          onPick: function (id) {
            var e = DB.enemigos[+id];
            var r = crear([{familia: e.familia, rango: e.rango, n: 1}]);
            anadir(r.out);
            save();
            render();
          }
        });
        return;

      case 'fin':
        C.fin = true;
        break;

      case 'finBack':
        C.fin = null;
        break;

      case 'finOk':
        C = nuevo();
        break;
    }

    save();
    render();
    refreshBadge();
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-b]');
    if (b && !b.disabled) {
      act(
        b.getAttribute('data-b'),
        b.getAttribute('data-o'),
        b.getAttribute('data-a'),
        b.getAttribute('data-d')
      );
    }
  });

  document.addEventListener('change', function (e) {
    var el = e.target;
    if (!el.getAttribute || !el.getAttribute('data-ps')) return;
    var ow = owner(el.getAttribute('data-ps'));
    if (!ow.u) return;
    var hpAnterior = ow.u.hp;
    var v = parseInt(el.value, 10);
    if (isNaN(v)) v = ow.u.hp;
    ow.u.hp = Math.max(0, Math.min(maxHp(ow), v));

    if (ow.t === 'h') {
      H.save();
    } else if (hpAnterior > 0 && ow.u.hp <= 0) {
      enemyDefeated(ow.u);
    }

    comprobarVictoriaMision();
    save();
    render();
  });

  function nuevaPartida() {
    C = nuevo();
    pendiente = null;
    save();
    render();
    refreshBadge();
  }

  return {
    render: render,
    iniciar: iniciar,
    nuevaPartida: nuevaPartida,
    mount: mount,
    resumen: function () { return C.activo ? '●' : ''; }
  };
})();