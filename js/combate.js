// Pantalla de batalla: vista general de PS, estados y recargas; avanzar ronda; fin de combate y XP.
// Los enemigos del combate son COPIAS: cambiarles los PS no toca los datos originales (datos/datos.js).
window.JRPG = window.JRPG || {};
JRPG.combate = (function () {
  var ui = JRPG.ui, M = JRPG.misiones, H = JRPG.heroes, KEY = 'jrpg-combate-v1';
  var PHASES = ['Muy rápida', 'Rápida', 'Normal', 'Lenta'], MAXST = 3;
  var C = JRPG.store.get(KEY) || nuevo();
  var pendiente = null, startPromptOpen = false;

  function nuevo() { return {activo: false, ronda: 1, etiqueta: '', enemigos: [], next: 1, aviso: null, fin: null, abierto: {}, pendingStart: false}; }
  function save() { JRPG.store.set(KEY, C); }
  function heroes() { return H.list(); }

  // ---- crear enemigos a partir de un encuentro ----
  function crear(lista) {
    var out = [], falta = [];
    lista.forEach(function (it) {
      var e = M.enemigo(it.familia, it.rango);
      if (!M.completo(e)) { falta.push(it.familia); return; }
      for (var i = 0; i < it.n; i++) out.push({fam: e.familia, rango: e.rango, base: e.nombre, hp: e.ps, max: e.ps, states: [], sinXp: false, roll: null});
    });
    return {out: out, falta: falta};
  }
  function anadir(arr) {
    arr.forEach(function (x) {
      x.uid = C.next++;
      x.nombre = x.base + ' ' + (C.enemigos.filter(function (y) { return y.base === x.base; }).length + 1);
      C.enemigos.push(x);
      if (JRPG.bestiario) JRPG.bestiario.registrar(x.fam, x.rango);
    });
  }
  function resetRecargas() { heroes().forEach(function (h) { h.cd = [0, 0, 0, 0]; }); H.save(); }
  function empezar(arr, etiqueta) {
    C = nuevo(); C.activo = true; C.etiqueta = etiqueta || 'Combate';
    anadir(arr); resetRecargas(); C.pendingStart = true; save();
    JRPG.app.go('batalla');
  }
  // lista: [{familia, rango, n}]
  function iniciar(lista, etiqueta) {
    var r = crear(lista);
    if (!r.out.length) { ui.openSheet({title: 'Faltan datos', hint: 'No hay datos completos para: ' + r.falta.join(', ') + '. Rellénalos en datos/datos.js.', opts: [], onPick: function () {}}); return; }
    if (C.activo && C.enemigos.length) {
      pendiente = {arr: r.out, et: etiqueta};
      ui.openSheet({title: 'Ya hay un combate en curso', hint: '¿Qué hago con los enemigos nuevos?', opts: [
        {id: 'add', t: 'Añadirlos al combate actual', s: 'Se mantienen los enemigos, PS y la ronda'},
        {id: 'replace', t: 'Sustituir el combate actual', s: 'Empieza uno nuevo desde la ronda 1'}
      ], onPick: function (id) {
        var p = pendiente; pendiente = null;
        if (id === 'add') { anadir(p.arr); save(); JRPG.app.go('batalla'); } else empezar(p.arr, p.et);
      }});
      return;
    }
    empezar(r.out, etiqueta);
  }

  // ---- utilidades de unidades ----
  function owner(o) {
    var p = o.split(':');
    if (p[0] === 'h') return {t: 'h', u: heroes()[+p[1]]};
    var u = C.enemigos.filter(function (e) { return e.uid === +p[1]; })[0];
    return {t: 'e', u: u};
  }
  function maxHp(ow) { return ow.t === 'h' ? H.maxHp(ow.u) : ow.u.max; }
  function stName(id) { var d = H.stDef(id); return d ? d.name : id; }
  function enemyData(e) { return M.enemigo(e.fam, e.rango); }
  function enemyPhase(e) {
    var d = enemyData(e), ph = d ? PHASES.indexOf(d.fase) + 1 : 3; if (ph < 1) ph = 3;
    e.states.forEach(function (s) { if (s.id === 'prisa') ph -= 1; if (s.id === 'freno') ph += 1; });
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
    l.forEach(function (e) { var f = M.familia(e.fam); sum += (f && f.xpRango) || e.rango; });
    return Math.max(1, Math.round(sum / l.length));
  }

  // ---- pantalla ----
  function psBlock(o, hp, max, color) {
    var pct = max ? Math.round(hp / max * 100) : 0;
    return '<div class="meter-head"><span class="label">Puntos de salud</span><b>' + hp + ' <span class="muted small">/ ' + max + '</span></b></div>' +
      '<div class="bar"><i style="width:' + pct + '%;background:' + color + '"></i></div>' +
      '<div class="btnrow">' + [-5, -1].map(function (d) { return '<button class="btn dark" data-b="ps" data-o="' + o + '" data-d="' + d + '">' + String(d).replace('-', '−') + '</button>'; }).join('') +
      '<input class="psin" type="number" inputmode="numeric" min="0" max="' + max + '" value="' + hp + '" data-ps="' + o + '" aria-label="PS directos">' +
      [1, 5].map(function (d) { return '<button class="btn dark" data-b="ps" data-o="' + o + '" data-d="' + d + '">+' + d + '</button>'; }).join('') + '</div>';
  }
  function statesBlock(o, list) {
    var h = '<div class="row" style="align-items:center"><span class="label">Estados ' + list.length + '/' + MAXST + '</span><button class="btn dark" data-b="stAdd" data-o="' + o + '"' + (list.length >= MAXST ? ' disabled' : '') + '>Añadir estado</button></div>';
    h += list.map(function (s, i) {
      return '<div class="state"><div class="body"><span class="t">' + ui.esc(stName(s.id)) + '</span></div><div class="stepper">' +
        '<button class="btn dark" data-b="stR" data-o="' + o + '" data-a="' + i + '" data-d="-1" aria-label="Una ronda menos">−</button>' +
        '<div class="val"><span class="label">Rondas</span><b>' + s.r + '</b></div>' +
        '<button class="btn dark" data-b="stR" data-o="' + o + '" data-a="' + i + '" data-d="1" aria-label="Una ronda más">+</button>' +
        '<button class="btn dark" data-b="stDel" data-o="' + o + '" data-a="' + i + '" aria-label="Quitar estado">✕</button></div></div>';
    }).join('');
    return h;
  }
  function heroCard(h, i) {
    var o = 'h:' + i, cl = H.cls(h.classId), dead = h.hp <= 0;
    var sk = (h.skills || []).map(function (id, k) {
      var s = id && H.skill(id); if (!s) return '';
      var left = (h.cd && h.cd[k]) || 0;
      return '<div class="line"><div class="body"><span class="t">' + ui.esc(s.name) + '</span> <span class="muted small">recarga ' + s.cd + '</span></div>' +
        (left ? '<span class="chip cool">Recarga ' + left + '</span><button class="btn dark" data-b="ready" data-o="' + o + '" data-a="' + k + '">Lista</button>' : '<button class="btn gold" data-b="use" data-o="' + o + '" data-a="' + k + '">Usada</button>') + '</div>';
    }).join('');
    return '<div class="unit' + (dead ? ' dead' : '') + '"><div class="row" style="align-items:center"><div><div class="u-name">' + ui.esc(h.name || 'Sin nombre') + '</div>' +
      '<div class="muted small">' + ui.esc(cl.name) + ' · ' + PHASES[H.phase(h) - 1] + (dead ? ' · Caído' : '') + '</div></div></div>' +
      '<div class="sub">' + psBlock(o, h.hp, H.maxHp(h), 'var(--hp)') + '</div>' +
      '<div class="sub">' + statesBlock(o, h.states) + '</div>' +
      (sk ? '<div class="sub"><span class="label">Habilidades</span>' + sk + '</div>' : '') + '</div>';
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
    return '<div class="row" style="align-items:center"><span class="label">Ataques (d10)</span><button class="btn gold" data-b="roll" data-o="e:' + e.uid + '">Tirar d10' + (e.roll ? ' (salió ' + e.roll + ')' : '') + '</button></div>' +
      rows.map(function (m) {
        var on = hit && JRPG.encuentros.valores(m.d10).indexOf(hit) >= 0;
        return '<div class="atk' + (on ? ' on' : '') + '"><div class="row" style="align-items:baseline"><b>' + ui.esc(m.ataque) + '</b><span class="chip">d10 ' + ui.esc(m.d10) + '</span></div>' +
          '<div class="muted small">' + ui.esc(m.tipo) + ' · alcance ' + m.alcance + ' · ' + ui.esc(dadosTxt(m, e, d)) + '</div>' +
          '<div class="small">' + ui.esc(m.objetivo) + '</div>' + (m.efecto ? '<div class="muted small">' + ui.esc(m.efecto) + '</div>' : '') + '</div>';
      }).join('');
  }
  function enemyCard(e) {
    var o = 'e:' + e.uid, d = enemyEffectiveData(e), dead = e.hp <= 0, open = !!C.abierto[e.uid];
    var res = [d.debil && 'Débil: ' + d.debil, d.resiste && 'Resiste: ' + d.resiste, d.absorbe && 'Absorbe: ' + d.absorbe, d.inmune && 'Inmune: ' + d.inmune].filter(Boolean);
    return '<div class="unit' + (dead ? ' dead' : '') + '"><div class="row" style="align-items:center"><div><div class="u-name">' + ui.esc(e.nombre) + '</div>' +
      '<div class="muted small">Rango ' + e.rango + ' · ' + PHASES[enemyPhase(e) - 1] + (dead ? ' · Derrotado' : '') + (e.sinXp ? ' · sin XP' : '') + '</div></div>' +
      '<button class="btn ghost" data-b="quit" data-o="' + o + '" aria-label="Quitar del combate">Quitar</button></div>' +
      '<div class="chips"><span class="chip">ATQ ' + d.atq + ' · ' + d.dA + 'd</span><span class="chip">DEF ' + d.def + ' · ' + d.dD + 'd</span><span class="chip">MAG ' + d.mag + ' · ' + d.dM + 'd</span><span class="chip">RES ' + d.res + ' · ' + d.dR + 'd</span>' +
      res.map(function (t) { return '<span class="chip cool">' + ui.esc(t) + '</span>'; }).join('') + '</div>' +
      '<div class="sub">' + psBlock(o, e.hp, e.max, 'var(--mod)') + '</div>' +
      '<div class="sub">' + statesBlock(o, e.states) + '</div>' +
      '<div class="acts"><button class="btn dark" data-b="deck" data-o="' + o + '">' + (open ? 'Ocultar ataques' : 'Ver ataques') + '</button>' +
      '<button class="btn dark" data-b="sinxp" data-o="' + o + '" aria-pressed="' + e.sinXp + '">' + (e.sinXp ? 'No da XP (invocado)' : 'Da XP') + '</button></div>' +
      (open ? '<div class="sub">' + deckHtml(e, d) + '</div>' : '') + '</div>';
  }
  function faseHtml() {
    var cols = [1, 2, 3, 4].map(function (p) {
      var names = [];
      heroes().forEach(function (h) { if (h.hp > 0 && H.phase(h) === p) names.push('<span class="chip">' + ui.esc(h.name || 'Héroe') + '</span>'); });
      C.enemigos.forEach(function (e) { if (e.hp > 0 && enemyPhase(e) === p) names.push('<span class="chip mod">' + ui.esc(e.nombre) + '</span>'); });
      return '<div class="tile"><span class="k">' + PHASES[p - 1].toUpperCase() + '</span><div class="chips" style="justify-content:center">' + (names.join('') || '<span class="muted small">—</span>') + '</div></div>';
    }).join('');
    return '<section class="card"><h2>Orden por fase</h2><div class="grid2">' + cols + '</div><div class="muted small">Los héroes actúan antes que los enemigos dentro de una fase. En naranja, enemigos.</div></section>';
  }
  function finHtml() {
    var xp = C.fin.xp, rec = heroes().filter(function (h) { return h.hp > 0; });
    return '<section class="card"><h2>Fin del combate</h2>' +
      '<div class="muted">XP por media de rangos de los enemigos (mínimo 1; jefes y semijefes según datos). Revísala antes de aplicarla.</div>' +
      '<div class="sub"><div class="stepper" style="justify-content:center"><button class="btn dark" data-b="xpAdj" data-d="-1">−</button><div class="val"><span class="label">XP por héroe</span><b>' + xp + '</b></div><button class="btn dark" data-b="xpAdj" data-d="1">+</button></div>' +
      '<div class="muted small" style="text-align:center">La reciben: ' + (rec.length ? rec.map(function (h) { return ui.esc(h.name || 'Héroe'); }).join(', ') : 'nadie (todos caídos)') + '. Los caídos no ganan XP de combate.</div></div>' +
      '<div class="acts"><button class="btn gold" data-b="finOk">Aplicar XP y cerrar</button><button class="btn dark" data-b="finNo">Cerrar sin XP</button><button class="btn dark" data-b="finBack">Volver al combate</button></div></section>';
  }
  function render() {
    var el = ui.$('bat'); if (!el) return;
    if (!C.activo) {
      el.innerHTML = '<section class="card"><h2>Batalla</h2><div class="muted">No hay ningún combate en curso. Genera un encuentro en la pestaña Generador, o empieza uno a mano y añade los enemigos tú.</div>' +
        '<div class="acts"><button class="btn gold" data-b="goGen">Ir al generador</button><button class="btn" data-b="manual">Combate manual</button></div></section>';
      return;
    }
    var h = '';
    if (C.fin) h += finHtml();
    h += '<section class="card"><div class="row" style="align-items:center"><div><div class="label">' + ui.esc(C.etiqueta) + '</div><h2>Ronda ' + C.ronda + '</h2></div>' +
      '<div class="acts"><button class="btn dark" data-b="addEnemy">Añadir enemigo</button><button class="btn dark" data-b="fin">Terminar combate</button></div></div>' +
      '<button class="btn gold" data-b="avanzar" style="min-height:52px;font-size:16px">Avanzar ronda</button>' +
      '<div class="muted small">Avanzar baja 1 ronda a todos los estados y 1 a las recargas.</div>' +
      (C.aviso ? '<div class="sub aviso"><div class="label">Al pasar a la ronda ' + C.ronda + '</div>' + (C.aviso.length ? C.aviso.map(function (t) { return '<div>' + ui.esc(t) + '</div>'; }).join('') : '<div class="muted">No caduca nada.</div>') + '</div>' : '') +
      '</section>';
    h += faseHtml();
    h += '<div class="cols"><div class="col"><section class="card"><h2>Héroes</h2>' + heroes().map(heroCard).join('') + '</section></div>' +
      '<div class="col"><section class="card"><h2>Enemigos <span class="muted small">' + C.enemigos.filter(function (e) { return e.hp > 0; }).length + '/' + C.enemigos.length + ' en pie</span></h2>' +
      (C.enemigos.length ? C.enemigos.map(enemyCard).join('') : '<div class="muted">Sin enemigos. Pulsa «Añadir enemigo».</div>') + '</section></div></div>';
    el.innerHTML = h;
    promptStartDamage();
  }

  // Daño agrupado al inicio de ronda: Veneno y Quemado (Quemadura).
  function startDamageEntries() {
    var out = [];
    function add(nombre, hpRef, states) {
      states.forEach(function (s) {
        if ((s.id === 'veneno' || s.id === 'quemado' || s.id === 'quemadura') && hpRef.hp > 0) {
          out.push({nombre: nombre, estado: s.id === 'quemado' || s.id === 'quemadura' ? 'Quemadura' : stName(s.id), ref: hpRef});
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
    if (!entries.length) { C.pendingStart = false; save(); return; }
    startPromptOpen = true;
    var lines = entries.map(function (x) { return x.nombre + ' · ' + x.estado + ' · −1 PS'; });
    ui.openSheet({
      title: 'Daño al inicio de ronda',
      hint: lines.join(' | '),
      opts: [{id: 'apply', t: 'Aplicar daño', s: 'Se restará 1 PS por cada estado de daño.'}],
      onPick: function () {
        startPromptOpen = false;
        // Recalcular para no aplicar daño a estados que se hayan retirado mientras el aviso estaba abierto.
        startDamageEntries().forEach(function (x) { x.ref.hp = Math.max(0, x.ref.hp - 1); });
        C.pendingStart = false; H.save(); save(); render();
      },
      onCancel: function () { startPromptOpen = false; }
    });
  }

  function avanzar() {
    var av = [];
    // Sangrado causa 1 PS al terminar la ronda, antes de reducir su duración.
    heroes().forEach(function (h) { if (h.hp > 0 && (h.states || []).some(function (s) { return s.id === 'sangrado'; })) h.hp = Math.max(0, h.hp - 1); });
    C.enemigos.forEach(function (e) { if (e.hp > 0 && (e.states || []).some(function (s) { return s.id === 'sangrado'; })) e.hp = Math.max(0, e.hp - 1); });
    function pasa(nombre, list) {
      for (var i = list.length - 1; i >= 0; i--) {
        // Un estado aplicado durante la ronda actual no consume duración
        // al cerrar esa misma ronda: empieza a contar en la siguiente.
        if (list[i].appliedRound === C.ronda) { delete list[i].appliedRound; continue; }
        list[i].r -= 1;
        if (list[i].r < 1) { av.push('Termina ' + stName(list[i].id) + ' · ' + nombre); list.splice(i, 1); }
      }
    }
    heroes().forEach(function (h) {
      pasa(h.name || 'Héroe', h.states);
      (h.skills || []).forEach(function (id, k) {
        if (id && h.cd && h.cd[k] > 0) { h.cd[k] -= 1; if (h.cd[k] === 0) av.push('Lista ' + H.skill(id).name + ' · ' + (h.name || 'Héroe')); }
      });
    });
    C.enemigos.forEach(function (e) { pasa(e.nombre, e.states); });
    C.ronda += 1; C.aviso = av; C.pendingStart = true; H.save();
  }

  function act(a, o, ar, d) {
    var ow = o ? owner(o) : null, u = ow && ow.u;
    switch (a) {
      case 'goGen': JRPG.app.go('generador'); return;
      case 'manual': C = nuevo(); C.activo = true; C.etiqueta = 'Combate manual'; C.pendingStart = true; resetRecargas(); save(); break;
      case 'ps': u.hp = Math.max(0, Math.min(maxHp(ow), u.hp + (+d))); if (ow.t === 'h') H.save(); break;
      case 'stR': var s = u.states[+ar]; s.r += (+d); if (s.r < 1) u.states.splice(+ar, 1); if (ow.t === 'h') H.save(); break;
      case 'stDel': u.states.splice(+ar, 1); if (ow.t === 'h') H.save(); break;
      case 'stAdd':
        var have = u.states.map(function (x) { return x.id; });
        ui.openSheet({title: 'Añadir estado', opts: DB.states.filter(function (x) { return have.indexOf(x.id) < 0; }).map(function (x) { return {id: x.id, t: x.name, s: x.note}; }),
          onPick: function (id) { var w = owner(o); if (w.u && w.u.states.length < MAXST) { w.u.states.push({id: id, r: 2, appliedRound: C.ronda}); if (w.t === 'h') H.save(); } save(); render(); }});
        return;
      case 'use': var sk = H.skill(u.skills[+ar]); if (sk) { u.cd[+ar] = sk.cd; u.xp = (u.xp || 0) + 2; H.save(); } break;
      case 'ready': u.cd[+ar] = 0; H.save(); break;
      case 'avanzar': if (C.pendingStart) { promptStartDamage(); return; } avanzar(); break;
      case 'quit': C.enemigos = C.enemigos.filter(function (e) { return e !== u; }); break;
      case 'sinxp': u.sinXp = !u.sinXp; break;
      case 'deck': C.abierto[u.uid] = !C.abierto[u.uid]; break;
      case 'roll': u.roll = ui.d10(); C.abierto[u.uid] = true; break;
      case 'addEnemy':
        var opts = [], last = null;
        DB.enemigos.forEach(function (e, i) {
          if (e.familia !== last) { opts.push({head: e.familia}); last = e.familia; }
          opts.push({id: String(i), t: e.nombre, s: M.completo(e) ? 'Rango ' + e.rango + ' · PS ' + e.ps + ' · ' + e.fase : 'Datos pendientes', dis: !M.completo(e)});
        });
        ui.openSheet({title: 'Añadir enemigo', hint: 'Sale de la base de datos del bestiario.', opts: opts, onPick: function (id) {
          var e = DB.enemigos[+id], r = crear([{familia: e.familia, rango: e.rango, n: 1}]); anadir(r.out); save(); render();
        }});
        return;
      case 'fin': C.fin = {xp: xpTotal()}; break;
      case 'xpAdj': C.fin.xp = Math.max(0, C.fin.xp + (+d)); break;
      case 'finBack': C.fin = null; break;
      case 'finOk':
        heroes().forEach(function (h) { if (h.hp > 0) h.xp += C.fin.xp; });
        resetRecargas(); C = nuevo(); H.save(); break;
      case 'finNo': resetRecargas(); C = nuevo(); break;
    }
    save(); render(); if (JRPG.app && JRPG.app.badge) JRPG.app.badge();
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-b]');
    if (b && !b.disabled) act(b.getAttribute('data-b'), b.getAttribute('data-o'), b.getAttribute('data-a'), b.getAttribute('data-d'));
  });
  document.addEventListener('change', function (e) {
    var el = e.target; if (!el.getAttribute || !el.getAttribute('data-ps')) return;
    var ow = owner(el.getAttribute('data-ps')); if (!ow.u) return;
    var v = parseInt(el.value, 10); if (isNaN(v)) v = ow.u.hp;
    ow.u.hp = Math.max(0, Math.min(maxHp(ow), v)); if (ow.t === 'h') H.save();
    save(); render();
  });

  function nuevaPartida(){ C=nuevo(); pendiente=null; startPromptOpen=false; save(); render(); }
  return {render: render, iniciar: iniciar, nuevaPartida:nuevaPartida, resumen: function () { return C.activo ? 'R' + C.ronda : ''; }};
})();
