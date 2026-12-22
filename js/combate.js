// Pantalla de batalla: PS, estados, acciones compartidas y recargas.
window.JRPG = window.JRPG || {};
JRPG.combate = (function () {
  var ui = JRPG.ui, M = JRPG.misiones, H = JRPG.heroes, KEY = 'jrpg-combate-v1';
  var PHASES = ['Muy rápida', 'Rápida', 'Normal', 'Lenta'], MAXST = 3;
  var C = JRPG.store.get(KEY) || nuevo();
  var pendiente = null, startPromptOpen = false;
  var SESSION = null, combatChannel = null, actionChannel = null;
  var remoteRound = false, remoteActions = [];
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

  async function loadActions() {
    if (!SESSION || !JRPG.supabase) return;
    try {
      var result = await JRPG.supabase.from('jrpg_actions')
        .select('game_id, hero_key, round, action_type, skill_id, target, status, updated_at')
        .eq('game_id', SESSION.gameId)
        .order('round', {ascending: true});

      if (result.error) throw result.error;
      remoteActions = result.data || [];
      render();
    } catch (error) {
      console.error('Error cargando acciones:', error.message || error);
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
    remoteRound = true;
    render();
    refreshBadge();
  }

  function mount(session) {
    SESSION = session;

    if (combatChannel) JRPG.supabase.removeChannel(combatChannel);
    if (actionChannel) JRPG.supabase.removeChannel(actionChannel);
    combatChannel = null;
    actionChannel = null;

    loadSharedRound();
    loadActions();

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
        remoteRound = true;
        render();
        refreshBadge();
      })
      .subscribe(function(status, error) {
        console.log('Realtime combate:', status, error || '');
      });

    actionChannel = JRPG.supabase
      .channel('jrpg-actions-' + session.gameId)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'jrpg_actions',
        filter: 'game_id=eq.' + session.gameId
      }, function() {
        loadActions();
      })
      .subscribe(function(status, error) {
        console.log('Realtime acciones:', status, error || '');
      });
  }

  function nuevo() {
    return {
      activo: false, ronda: 1, etiqueta: '', enemigos: [],
      next: 1, aviso: null, fin: null, abierto: {}, pendingStart: false,
      reacciones: {},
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
          states: [],
          sinXp: false,
          xpAwarded: false,
          roll: null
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

    var xp = Number(e.rango) || 1;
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
      heroes: vivos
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
          var h = vivos[Number(id)];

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

  function resetRecargas() {
    heroes().forEach(function (h) { h.cd = [0, 0, 0, 0]; });
    H.save();
  }

  function empezar(arr, etiqueta, sideMissionId) {
    C = nuevo();
    C.activo = true;
    C.etiqueta = etiqueta || 'Combate';
    C.sideMissionId = sideMissionId || null;
    C.sideMissionCompleted = false;
    anadir(arr);
    resetRecargas();
    C.pendingStart = true;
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

  function stName(id) {
    var d = H.stDef(id);
    return d ? d.name : id;
  }

  function enemyData(e) { return M.enemigo(e.fam, e.rango); }

  function enemyPhase(e) {
    var d = enemyData(e);
    var ph = d ? PHASES.indexOf(d.fase) + 1 : 3;
    if (ph < 1) ph = 3;
    e.states.forEach(function (s) {
      if (s.id === 'prisa') ph -= 1;
      if (s.id === 'freno') ph += 1;
    });
    return Math.max(1, Math.min(4, ph));
  }

  function enemyEffectiveData(e) {
    var base = enemyData(e) || {}, d = {}, k;
    for (k in base) d[k] = base[k];
    (e.states || []).forEach(function (s) {
      if (s.id === 'quemado' || s.id === 'quemadura') d.dA = Math.max(0, (d.dA || 0) - 1);
      if (s.id === 'veneno') d.dM = Math.max(0, (d.dM || 0) - 1);
    });
    return d;
  }

  function xpTotal() {
    var l = C.enemigos.filter(function (e) { return !e.sinXp; });
    if (!l.length) return 0;
    var sum = 0;
    l.forEach(function (e) {
      var f = M.familia(e.fam);
      sum += (f && f.xpRango) || e.rango;
    });
    return Math.max(1, Math.round(sum / l.length));
  }

  // ---- Acciones compartidas ----

  function heroIndex(key) {
    return parseInt(String(key).replace('J', ''), 10) - 1;
  }

  function actionHeroName(action) {
    var i = heroIndex(action.hero_key);
    var h = heroes()[i];
    return h ? (h.name || 'Héroe ' + (i + 1)) : action.hero_key;
  }

  function actionSkill(action) {
    return action.skill_id ? H.skill(action.skill_id) : null;
  }

  function pendingActionsHtml() {
    if (!SESSION || !isDirector()) return '';

    var list = remoteActions.filter(function (a) {
      return a.status === 'selected' || a.status === 'charging';
    });

    if (!list.length) {
      return '<section class="card"><h2>Acciones de los jugadores</h2>' +
        '<div class="muted">No hay acciones pendientes.</div></section>';
    }

    return '<section class="card"><h2>Acciones de los jugadores</h2>' +
      list.map(function (a) {
        var s = actionSkill(a);
        var charging = a.status === 'charging';
        var label = charging ? 'En carga' : 'Pendiente de confirmar';
        var skillName = s ? s.name : (a.skill_id || 'Acción');
        return '<div class="item"><div class="body">' +
          '<span class="t">' + ui.esc(actionHeroName(a)) + ' · ' +
          ui.esc(skillName) + '</span>' +
          '<span class="muted small">Ronda ' + a.round + ' · ' +
          ui.esc(label) + (a.action_type === 'charged' ? ' · Cargada' : '') +
          '</span></div><div class="acts">' +
          (!charging
            ? '<button class="btn dark" data-b="editAction" data-key="' +
              ui.esc(a.hero_key) + '" data-round="' + a.round + '">Modificar</button>' +
              '<button class="btn gold" data-b="acceptAction" data-key="' +
              ui.esc(a.hero_key) + '" data-round="' + a.round + '">Aceptar</button>' +
              '<button class="btn dark" data-b="interruptAction" data-key="' +
              ui.esc(a.hero_key) + '" data-round="' + a.round + '">Interrumpir</button>'
            : '<button class="btn dark" data-b="interruptAction" data-key="' +
              ui.esc(a.hero_key) + '" data-round="' + a.round + '">Interrumpir</button>') +
          '</div></div>';
      }).join('') + '</section>';
  }

  async function setActionStatus(action, status) {
    var result = await JRPG.supabase.rpc('jrpg_set_action_status', {
      p_game_id: SESSION.gameId,
      p_hero_key: action.hero_key,
      p_round: action.round,
      p_status: status
    });
    if (result.error) throw result.error;
  }

  async function acceptAction(key, round) {
    var action = remoteActions.filter(function (a) {
      return a.hero_key === key && a.round === round && a.status === 'selected';
    })[0];
    if (!action) return;

    var i = heroIndex(key), h = heroes()[i], s = actionSkill(action);
    if (!h || !s) {
      ui.openSheet({
        title: 'No se puede aceptar',
        hint: 'No se encuentra el héroe o la habilidad de esta acción.',
        opts: [], onPick: function () {}
      });
      return;
    }

    try {
      if (action.action_type === 'charged' || s.charged) {
        await setActionStatus(action, 'charging');
      } else {
        await setActionStatus(action, 'executed');
        var slot = h.skills.indexOf(action.skill_id);
        if (slot >= 0) h.cd[slot] = Number(s.cd) || 0;
        h.xp = (h.xp || 0) + 1;
        H.save();
      }
      await loadActions();
      render();
    } catch (error) {
      console.error('Error aceptando acción:', error);
      ui.openSheet({
        title: 'Error',
        hint: error.message || String(error),
        opts: [], onPick: function () {}
      });
    }
  }

  async function interruptAction(key, round) {
    var action = remoteActions.filter(function (a) {
      return a.hero_key === key && a.round === round &&
        (a.status === 'selected' || a.status === 'charging');
    })[0];
    if (!action) return;
    try {
      await setActionStatus(action, 'interrupted');
      await loadActions();
      render();
    } catch (error) {
      console.error('Error interrumpiendo acción:', error);
    }
  }

  function editAction(key, round) {
    var action = remoteActions.filter(function (a) {
      return a.hero_key === key && a.round === round && a.status === 'selected';
    })[0];
    if (!action) return;

    var i = heroIndex(key), h = heroes()[i];
    if (!h) return;

    var opts = (h.skills || []).filter(Boolean).map(function (id) {
      var s = H.skill(id);
      if (!s) return null;
      return {
        id: id,
        t: s.name,
        s: (s.charged ? 'Habilidad cargada' : 'Habilidad normal') +
          ' · Recarga ' + s.cd,
        cur: id === action.skill_id
      };
    }).filter(Boolean);

    ui.openSheet({
      title: 'Modificar acción de ' + (h.name || 'Héroe'),
      hint: 'Elige la habilidad que realizará este héroe.',
      opts: opts,
      onPick: async function (id) {
        var s = H.skill(id);
        if (!s) return;
        try {
          var result = await JRPG.supabase.rpc('jrpg_save_action', {
            p_game_id: SESSION.gameId,
            p_hero_key: key,
            p_round: round,
            p_action_type: s.charged ? 'charged' : 'skill',
            p_skill_id: id,
            p_target: ''
          });
          if (result.error) throw result.error;
          await loadActions();
        } catch (error) {
          console.error('Error modificando acción:', error);
        }
      }
    });
  }

  async function completeChargedActions() {
    if (!SESSION || !isDirector()) return [];
    var result = await JRPG.supabase.from('jrpg_actions')
      .select('hero_key, round, action_type, skill_id, status')
      .eq('game_id', SESSION.gameId)
      .eq('round', C.ronda)
      .eq('status', 'charging');

    if (result.error) throw result.error;

    var notices = [];
    for (var i = 0; i < (result.data || []).length; i++) {
      var action = result.data[i];
      var hi = heroIndex(action.hero_key), h = heroes()[hi];
      var s = H.skill(action.skill_id);
      if (h && s) {
        var slot = h.skills.indexOf(action.skill_id);
        if (slot >= 0) h.cd[slot] = Number(s.cd) || 0;
        h.xp = (h.xp || 0) + 1;
        await H.saveRemote(h);
        notices.push((h.name || 'Héroe') + ' usa la habilidad cargada ' + s.name);
      }
      await setActionStatus(action, 'executed');
    }
    if (notices.length) H.save();
    await loadActions();
    return notices;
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

  function statesBlock(o, list) {
    var h = '<div class="row" style="align-items:center"><span class="label">Estados ' +
      list.length + '/' + MAXST + '</span><button class="btn dark" data-b="stAdd" data-o="' +
      o + '"' + (list.length >= MAXST ? ' disabled' : '') + '>Añadir estado</button></div>';

    h += list.map(function (s, i) {
      return '<div class="state"><div class="body"><span class="t">' +
        ui.esc(stName(s.id)) + '</span></div><div class="stepper">' +
        '<button class="btn dark" data-b="stR" data-o="' + o + '" data-a="' + i +
        '" data-d="-1" aria-label="Una ronda menos">−</button>' +
        '<div class="val"><span class="label">Rondas</span><b>' + s.r + '</b></div>' +
        '<button class="btn dark" data-b="stR" data-o="' + o + '" data-a="' + i +
        '" data-d="1" aria-label="Una ronda más">+</button>' +
        '<button class="btn dark" data-b="stDel" data-o="' + o + '" data-a="' +
        i + '" aria-label="Quitar estado">✕</button></div></div>';
    }).join('');
    return h;
  }

  function reactionsBlock(heroKey) {
    var used = (C.reacciones || {})[heroKey] || {};
    var canEdit = !SESSION || isDirector();
    return '<div class="label">Reacciones de la ronda</div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center">' +
      [['contraatacar', 'Contraatacar'], ['bloquear', 'Bloquear'], ['esquivar', 'Esquivar']]
        .map(function (r) {
          var active = !!used[r[0]];
          var style = 'box-sizing:border-box;min-width:0;max-width:100%;' +
            'white-space:normal;overflow-wrap:anywhere;' +
            (active ? 'opacity:0.55;' : '');
          return '<button class="btn ' + (active ? 'dark' : 'gold') + '" style="' + style + '" data-b="reaction"' +
            ' data-key="' + heroKey + '" data-a="' + r[0] + '" aria-pressed="' + active + '"' +
            (active || !canEdit ? ' disabled' : '') + '>' + r[1] + '</button>';
        }).join('') + '</div>';
  }

  async function startChargedSkill(h, slot) {
    if (!SESSION || !isDirector()) return;

    var id = h.skills[slot];
    var s = H.skill(id);
    if (!s || (h.cd && h.cd[slot] > 0)) return;

    var key = 'J' + (heroes().indexOf(h) + 1);

    try {
      var result = await JRPG.supabase.rpc('jrpg_save_action', {
        p_game_id: SESSION.gameId,
        p_hero_key: key,
        p_round: C.ronda,
        p_action_type: 'charged',
        p_skill_id: id,
        p_target: ''
      });

      if (result.error) throw result.error;

      await setActionStatus({
        hero_key: key,
        round: C.ronda
      }, 'charging');

      await loadActions();
    } catch (error) {
      console.error('Error iniciando carga:', error);
      ui.openSheet({
        title: 'No se pudo iniciar la carga',
        hint: error.message || String(error),
        opts: [],
        onPick: function () {}
      });
    }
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
  var heroKey = 'J' + (i + 1);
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

    var left = (h.cd && h.cd[k]) || 0;
    var charging = remoteActions.some(function (a) {
      return a.hero_key === heroKey &&
        a.skill_id === id &&
        a.status === 'charging';
    });

    var action;

    if (charging) {
      action = '<span class="chip">En carga</span>';
    } else if (left) {
      action = '<span class="chip cool">Recarga ' + left +
        '</span><button class="btn dark" data-b="ready" data-o="' +
        o + '" data-a="' + k + '">Lista</button>';
    } else if (s.charged && SESSION && isDirector()) {
      action = '<button class="btn gold" data-b="startCharge" data-o="' +
        o + '" data-a="' + k + '">Iniciar carga</button>';
    } else {
      action = '<button class="btn gold" data-b="use" data-o="' +
        o + '" data-a="' + k + '">Usada</button>';
    }

    return '<div class="line"><div class="body"><span class="t">' +
      ui.esc(s.name) + '</span> <span class="muted small">recarga ' +
      s.cd + '</span></div>' + action + '</div>';
  }).join('');

  return '<div class="unit' + (dead ? ' dead' : '') +
    '"><div class="row" style="align-items:center"><div><div class="u-name">' +
    ui.esc(h.name || 'Sin nombre') + '</div><div class="muted small">' +
    ui.esc(cl ? cl.name : 'Sin clase') +
    (dead ? ' · Caído' : '') + '</div></div></div>' +
    statsHtml +
    '<div class="sub">' + psBlock(o, h.hp, H.maxHp(h), 'var(--mod)') + '</div>' +
'<div class="sub">' + xpBlock(o, h) + '</div>' +
    '<div class="sub">' + reactionsBlock(heroKey) + '</div>' +
    '<div class="sub">' + statesBlock(o, h.states) + '</div>' +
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
    var hit = e.roll ? e.roll : 0;
    return '<div class="row" style="align-items:center"><span class="label">Ataques (d10)</span>' +
      '<button class="btn gold" data-b="roll" data-o="e:' + e.uid + '">Tirar d10' +
      (e.roll ? ' (salió ' + e.roll + ')' : '') + '</button></div>' +
      rows.map(function (m) {
        var on = hit && JRPG.encuentros.valores(m.d10).indexOf(hit) >= 0;
        return '<div class="atk' + (on ? ' on' : '') + '"><div class="row" style="align-items:baseline"><b>' +
          ui.esc(m.ataque) + '</b><span class="chip">d10 ' + ui.esc(m.d10) + '</span></div>' +
          '<div class="muted small">' + ui.esc(m.tipo) + ' · alcance ' + m.alcance +
          ' · ' + ui.esc(dadosTxt(m, e, d)) + '</div><div class="small">' +
          ui.esc(m.objetivo) + '</div>' +
          (m.efecto ? '<div class="muted small">' + ui.esc(m.efecto) + '</div>' : '') +
          '</div>';
      }).join('');
  }

  function enemyCard(e) {
  var o = 'e:' + e.uid, d = enemyEffectiveData(e);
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
    psBlock(o, e.hp, e.max, 'var(--mod)') + '</div><div class="sub">' +
    statesBlock(o, e.states) + '</div><div class="acts"><button class="btn dark" data-b="deck" data-o="' +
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
    var xp = C.fin.xp;
    var rec = heroes().filter(function (h) { return h.hp > 0; });
    return '<section class="card"><h2>Fin del combate</h2><div class="muted">XP por media de rangos de los enemigos (mínimo 1; jefes y semijefes según datos). Revísala antes de aplicarla.</div>' +
      '<div class="sub"><div class="stepper" style="justify-content:center"><button class="btn dark" data-b="xpAdj" data-d="-1">−</button>' +
      '<div class="val"><span class="label">XP por héroe</span><b>' + xp +
      '</b></div><button class="btn dark" data-b="xpAdj" data-d="1">+</button></div>' +
      '<div class="muted small" style="text-align:center">La reciben: ' +
      (rec.length ? rec.map(function (h) { return ui.esc(h.name || 'Héroe'); }).join(', ') : 'nadie (todos caídos)') +
      '. Los caídos no ganan XP de combate.</div></div><div class="acts">' +
      '<button class="btn gold" data-b="finOk">Aplicar XP y cerrar</button>' +
      '<button class="btn dark" data-b="finNo">Cerrar sin XP</button>' +
      '<button class="btn dark" data-b="finBack">Volver al combate</button></div></section>';
  }

  function render() {
    var el = ui.$('bat');
    if (!el) return;

    if (!C.activo) {
      el.innerHTML = '<section class="card"><h2>Batalla</h2><div class="muted">No hay ningún combate en curso. Genera un encuentro en la pestaña Generador, o empieza uno a mano y añade los enemigos tú.</div>' +
        '<div class="acts"><button class="btn gold" data-b="goGen">Ir al generador</button><button class="btn" data-b="manual">Combate manual</button></div></section>';
      return;
    }

    var h = '';
    if (C.fin) h += finHtml();

    h += '<section class="card"><div class="row" style="align-items:center"><div><div class="label">' +
      ui.esc(C.etiqueta) + '</div><h2>Ronda ' + C.ronda + '</h2></div><div class="acts">' +
      '<button class="btn dark" data-b="addEnemy">Añadir enemigo</button><button class="btn dark" data-b="fin">Terminar combate</button></div></div>' +
      '<button class="btn gold" data-b="avanzar" style="min-height:52px;font-size:16px">Avanzar ronda</button>' +
      '<div class="muted small">Avanzar baja 1 ronda a todos los estados y 1 a las recargas.</div>' +
      (C.aviso ? '<div class="sub aviso"><div class="label">' +
        ui.esc(C.avisoTitulo || 'En esta ronda ' + C.ronda) + '</div>' +
        (C.aviso.length ? C.aviso.map(function (t) { return '<div>' + ui.esc(t) + '</div>'; }).join('') :
          '<div class="muted">No caduca nada.</div>') + '</div>' : '') + '</section>';

    h += pendingActionsHtml();
    h += faseHtml();
    h += '<div class="cols"><div class="col"><section class="card"><h2>Héroes</h2>' +
      heroes().map(heroCard).join('') + '</section></div><div class="col"><section class="card"><h2>Enemigos <span class="muted small">' +
      C.enemigos.filter(function (e) { return e.hp > 0; }).length + '/' + C.enemigos.length +
      ' en pie</span></h2>' + (C.enemigos.length ? C.enemigos.map(enemyCard).join('') :
        '<div class="muted">Sin enemigos. Pulsa «Añadir enemigo».</div>') +
      '</section></div></div>';

    el.innerHTML = h;
    promptStartDamage();
  }

  function startDamageEntries() {
    var out = [];
    function add(nombre, hpRef, states) {
      states.forEach(function (s) {
        if ((s.id === 'veneno' || s.id === 'quemado' || s.id === 'quemadura') && hpRef.hp > 0) {
          out.push({
            nombre: nombre,
            estado: s.id === 'quemado' || s.id === 'quemadura' ? 'Quemadura' : stName(s.id),
            ref: hpRef
          });
        }
      });
    }
    heroes().forEach(function (h) { add(h.name || 'Héroe', h, h.states || []); });
    C.enemigos.forEach(function (e) { add(e.nombre, e, e.states || []); });
    return out;
  }

  function promptStartDamage() {
    if (!C.activo || !C.pendingStart || startPromptOpen) return;
    var entries = startDamageEntries();
    if (!entries.length) {
      C.pendingStart = false;
      save();
      return;
    }
    startPromptOpen = true;
    var lines = entries.map(function (x) { return x.nombre + ' · ' + x.estado + ' · −1 PS'; });
    ui.openSheet({
      title: 'Daño al inicio de ronda',
      hint: lines.join(' | '),
      opts: [{id: 'apply', t: 'Aplicar daño', s: 'Se restará 1 PS por cada estado de daño.'}],
      onPick: function () {
        startPromptOpen = false;

        startDamageEntries().forEach(function (x) {
          var hpAnterior = x.ref.hp;
          x.ref.hp = Math.max(0, x.ref.hp - 1);

          if (hpAnterior > 0 && x.ref.hp <= 0 && C.enemigos.indexOf(x.ref) !== -1) {
            enemyDefeated(x.ref);
          }
        });

        C.pendingStart = false;
        comprobarVictoriaMision();
        H.save();
        save();
        render();
      },
      onCancel: function () { startPromptOpen = false; }
    });
  }

  async function avanzar() {
    var av = [];
    var hs = heroes();

    var cooldownsBefore = hs.map(function(h) {
      return (h.cd || []).slice();
    });

    try {
      var chargedNotices = await completeChargedActions();
      av = av.concat(chargedNotices);
    } catch (error) {
      console.error('Error resolviendo habilidades cargadas:', error);
      ui.openSheet({
        title: 'No se pudo avanzar',
        hint: error.message || String(error),
        opts: [], onPick: function () {}
      });
      return;
    }

    hs.forEach(function (h) {
      if (h.hp > 0 && (h.states || []).some(function (s) { return s.id === 'sangrado'; })) {
        h.hp = Math.max(0, h.hp - 1);
      }
    });

    C.enemigos.forEach(function (e) {
      if (e.hp > 0 && (e.states || []).some(function (s) { return s.id === 'sangrado'; })) {
        var hpAnterior = e.hp;
        e.hp = Math.max(0, e.hp - 1);

        if (hpAnterior > 0 && e.hp <= 0) {
          enemyDefeated(e);
        }
      }
    });

    function pasa(nombre, list) {
      for (var i = list.length - 1; i >= 0; i--) {
        if (list[i].appliedRound === C.ronda) {
          delete list[i].appliedRound;
          continue;
        }
        list[i].r -= 1;
        if (list[i].r < 1) {
          av.push('Termina ' + stName(list[i].id) + ' · ' + nombre);
          list.splice(i, 1);
        }
      }
    }

    hs.forEach(function (h, heroIndex) {
      pasa(h.name || 'Héroe', h.states);

      (h.skills || []).forEach(function (id, k) {
        if (id && h.cd && h.cd[k] > 0) {
          var cooldownAnterior = cooldownsBefore[heroIndex][k];
          if (h.cd[k] !== cooldownAnterior) return;

          h.cd[k] -= 1;

          if (h.cd[k] === 0) {
            var skill = H.skill(id);
            av.push('Lista ' + (skill ? skill.name : id) + ' · ' + (h.name || 'Héroe'));
          }
        }
      });
    });

    C.enemigos.forEach(function (e) { pasa(e.nombre, e.states); });

    C.ronda += 1;
    C.reacciones = {};
    C.aviso = av;
    C.avisoTitulo = 'En esta ronda ' + C.ronda;
    C.pendingStart = true;

    comprobarVictoriaMision();
    H.save();

    try {
      await Promise.all(hs.map(function(h) {
        return H.saveRemote(h);
      }));
    } catch (error) {
      console.error('Error sincronizando héroes:', error);
    }

    save();
    render();
    refreshBadge();
  }

  function act(a, o, ar, d, key, round) {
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
        C.pendingStart = true;
        resetRecargas();
        save();
        break;

      case 'acceptAction':
        acceptAction(key, +round);
        return;

      case 'interruptAction':
        interruptAction(key, +round);
        return;

      case 'editAction':
        editAction(key, +round);
        return;

      case 'reaction':
        if (SESSION && !isDirector()) return;
        if (!/^J[1-4]$/.test(key || '') ||
            ['contraatacar', 'bloquear', 'esquivar'].indexOf(ar) < 0) return;
        C.reacciones = C.reacciones || {};
        C.reacciones[key] = C.reacciones[key] || {};
        if (C.reacciones[key][ar]) return;
        C.reacciones[key][ar] = true;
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

      case 'stR':
        var s = u.states[+ar];
        s.r += (+d);
        if (s.r < 1) u.states.splice(+ar, 1);
        if (ow.t === 'h') H.save();
        break;

      case 'stDel':
        u.states.splice(+ar, 1);
        if (ow.t === 'h') H.save();
        break;

      case 'stAdd':
        var have = u.states.map(function (x) { return x.id; });
        ui.openSheet({
          title: 'Añadir estado',
          opts: DB.states.filter(function (x) { return have.indexOf(x.id) < 0; })
            .map(function (x) { return {id: x.id, t: x.name, s: x.note}; }),
          onPick: function (id) {
            var w = owner(o);
            if (w.u && w.u.states.length < MAXST) {
              w.u.states.push({id: id, r: 2, appliedRound: C.ronda});
              if (w.t === 'h') H.save();
            }
            save();
            render();
          }
        });
        return;

      case 'startCharge':
        startChargedSkill(u, +ar);
        return;

      case 'use':
        var sk = H.skill(u.skills[+ar]);
        if (sk) {
          u.cd[+ar] = sk.cd;
          u.xp = (u.xp || 0) + 1;
          H.save();
        }
        break;

      case 'ready':
        u.cd[+ar] = 0;
        H.save();
        break;

      case 'avanzar':
        if (C.pendingStart) {
          promptStartDamage();
          return;
        }
        avanzar();
        return;

      case 'quit':
        C.enemigos = C.enemigos.filter(function (e) { return e !== u; });
        break;

      case 'sinxp':
        u.sinXp = !u.sinXp;
        break;

      case 'deck':
        C.abierto[u.uid] = !C.abierto[u.uid];
        break;

      case 'roll':
        u.roll = ui.d10();
        C.abierto[u.uid] = true;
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
        C.fin = {xp: xpTotal()};
        break;

      case 'xpAdj':
        C.fin.xp = Math.max(0, C.fin.xp + (+d));
        break;

      case 'finBack':
        C.fin = null;
        break;

      case 'finOk':
        resetRecargas();
        C = nuevo();
        H.save();
        break;

      case 'finNo':
        resetRecargas();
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
        b.getAttribute('data-d'),
        b.getAttribute('data-key'),
        b.getAttribute('data-round')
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
    startPromptOpen = false;
    save();
    render();
    refreshBadge();
  }

  return {
    render: render,
    iniciar: iniciar,
    nuevaPartida: nuevaPartida,
    mount: mount,
    resumen: function () { return C.activo ? 'R' + C.ronda : ''; }
  };
})();