
// Información de la partida: misión activa, nodos, misiones secundarias y bestiario.
window.JRPG = window.JRPG || {};

JRPG.info = (function () {
  var ui = JRPG.ui;
  var session = null;
  var channel = null;
  var missionState = {};
  var currentTab = 'mision';
  var currentMapIndex = 0;
  var currentMapMissionId = null;
  var saving = false;
  var saveQueue = Promise.resolve();

  function esJugador() {
    return session && session.role === 'player';
  }

  function defaultMissionId() {
    var gen = JRPG.store.get('jrpg-gen-v1');
    if (gen && JRPG.misiones.lista().some(function (m) {
      return m.id === gen.mision && m.tipo !== 'secundaria';
    })) return gen.mision;

    var principal = JRPG.misiones.lista().filter(function (m) {
      return m.tipo === 'principal';
    })[0];

    return principal ? principal.id : JRPG.misiones.lista()[0].id;
  }

  function missionActual() {
    return JRPG.misiones.get(
      missionState.activeMissionId || defaultMissionId()
    );
  }

  function secundariasDisponibles() {
    var principal = missionActual();

    return JRPG.misiones.lista().filter(function (m) {
      if (m.tipo !== 'secundaria') return false;

      var disponibles = String(m.disponibleEn || '')
        .split(';')
        .map(function (id) { return id.trim(); });

      return disponibles.indexOf(principal.id) >= 0;
    });
  }

  function estaDescubierta(id) {
    return (missionState.unlockedSideMissions || []).indexOf(id) >= 0;
  }

  function estaCompletada(id) {
    return (missionState.completedSideMissions || []).indexOf(id) >= 0;
  }

  function estaNoCompletada(id) {
    return (missionState.failedSideMissions || []).indexOf(id) >= 0;
  }

  function guardarLista(campo, id) {
    if (!missionState[campo]) missionState[campo] = [];
    if (missionState[campo].indexOf(id) < 0) {
      missionState[campo].push(id);
    }
  }

  // Comprueba si un nodo ya está desbloqueado.
  function nodoDesbloqueado(id) {
    return (missionState.unlockedNodes || []).indexOf(id) >= 0;
  }

  // Devuelve los nodos desbloqueados de la misión actual.
  function nodosDesbloqueados(mision) {
    var nodos = mision && Array.isArray(mision.nodos)
      ? mision.nodos
      : [];

    return nodos.filter(function (n) {
      return nodoDesbloqueado(n.id);
    }).sort(function (a, b) {
      return Number(a.nodo) - Number(b.nodo);
    });
  }

  function casillaActual() {
    var estado = JRPG.encuentros &&
      JRPG.encuentros.getEstadoCompartido
      ? JRPG.encuentros.getEstadoCompartido()
      : null;

    return estado && Number(estado.casilla) >= 1
      ? Number(estado.casilla)
      : 1;
  }

  function estaDisponible(m) {
    return !m.disponibleDesde ||
      casillaActual() >= Number(m.disponibleDesde);
  }

  function estaEnPlazo(m) {
    return !m.limite ||
      casillaActual() <= Number(m.limite);
  }

  function puedeRealizarse(m) {
    return estaDisponible(m) &&
      estaEnPlazo(m) &&
      !estaCompletada(m.id) &&
      !estaNoCompletada(m.id);
  }

  // Marca automáticamente como no completadas las secundarias
  // cuyo límite se haya superado, aunque no se hayan descubierto.
  function actualizarLimitesSecundarias() {
    var casilla = casillaActual();
    var cambios = false;

    secundariasDisponibles().forEach(function (m) {
      if (!m.limite || casilla <= Number(m.limite)) return;
      if (estaCompletada(m.id) || estaNoCompletada(m.id)) return;

      guardarLista('failedSideMissions', m.id);
      cambios = true;
    });

    return cambios;
  }

  function encuentroSecundario(m) {
    var disponibles = String(m.disponibleEn || '')
      .split(';')
      .map(function (id) { return id.trim(); });

    for (var i = 0; i < disponibles.length; i++) {
      var principal = JRPG.misiones.get(disponibles[i]);
      var fijos = principal && principal.fijos ? principal.fijos : [];

      var encuentro = fijos.filter(function (e) {
        return e.id === m.idEncuentro;
      })[0];

      if (encuentro) return encuentro;
    }

    return null;
  }

  // Botones de todos los nodos para el director.
      function renderBotonesNodos(m) {
    var nodos = Array.isArray(m.nodos) ? m.nodos.slice() : [];
    var h = '';

    if (!nodos.length || esJugador()) return '';

    nodos.sort(function (a, b) {
      return Number(a.nodo) - Number(b.nodo);
    });

    h += '<div class="sub">';
    h += '<div class="label">DESBLOQUEAR NODOS</div>';
    h += '<p class="muted small">Selecciona el nodo al que han llegado los héroes.</p>';
    h += '<div class="acts">';

    nodos.forEach(function (n) {
      var desbloqueado = nodoDesbloqueado(n.id);

      h += '<button class="btn ' +
        (desbloqueado ? 'cool' : 'gold') + '" ' +
        (desbloqueado ? 'disabled' : '') + ' ' +
        'data-info-action="desbloquear-nodo" ' +
        'data-id="' + ui.esc(n.id) + '">' +
        'Nodo ' + ui.esc(n.nodo) + ' · ' +
        ui.esc(n.nombre) +
        (desbloqueado ? ' · Desbloqueado' : '') +
        '</button>';
    });

    h += '</div></div>';

    return h;
  }

  // Historia acumulada con los nodos desbloqueados.
    function renderDesarrolloHistoria(m) {
    var nodos = nodosDesbloqueados(m);
    var h = '';

    if (!nodos.length) return '';

    h += '<div class="sub">';
    h += '<div class="label">DESARROLLO DE LA HISTORIA</div>';

    nodos.forEach(function (n) {
      h += '<div class="item"><div class="body">';
      h += '<span class="t">' + ui.esc(n.nombre) + '</span>';

      if (n.descripcion) {
        h += '<span class="muted small">' +
          ui.esc(n.descripcion) + '</span>';
      }

      if (n.objetivo) {
        h += '<span class="small"><b>Objetivo:</b> ' +
          ui.esc(n.objetivo) + '</span>';
      }

      var esFinal = !!n.combate && n.combate === m.encuentroFinal;

      if (puedeInteractuar(n)) {
        if ((missionState.interactedNodes || []).indexOf(n.id) >= 0) {
          if (n.alInteractuar) {
            h += '<span class="small"><b>Al interactuar:</b> ' +
              ui.esc(n.alInteractuar) + '</span>';
          }
          if (n.combate) {
            if (encuentroVencido(m, n.combate)) {
              h += '<span class="chip">Combate vencido</span>';
            } else if (!esJugador()) {
              h += esFinal ? botonFinal(n)
                : '<div class="acts"><button class="btn gold" ' +
                  'data-info-action="combate-nodo" data-id="' +
                  ui.esc(n.id) + '">Iniciar combate</button></div>';
            }
          }
        } else if (!esJugador()) {
          h += esFinal ? botonFinal(n)
            : '<div class="acts"><button class="btn gold" ' +
              'data-info-action="interactuar" data-id="' +
              ui.esc(n.id) + '">Interactuar</button></div>';
        }
      }

      h += renderSecundariasDelLugar(n);

      h += '</div></div>';
    });

    h += '</div>';

    return h;
  }

  function botonFinal(n) {
    return '<div class="acts"><button class="btn gold" ' +
      'data-info-action="final" data-id="' + ui.esc(n.id) +
      '">Iniciar enfrentamiento final</button></div>';
  }

  // Muestra el texto del nodo y pide confirmación antes del jefe.
  function enfrentamientoFinal(id) {
    if (!session || esJugador()) return;

    var n = nodosDesbloqueados(missionActual()).filter(function (x) {
      return x.id === id;
    })[0];

    if (!n) return;

    ui.openSheet({
      title: 'Enfrentamiento final',
      hint: n.alInteractuar || '',
      closeText: 'Cerrar',
      opts: [{id: 'empezar', t: '¡Empezar el combate!'}],
      onPick: async function () {
        await interactuar(id);
        if ((missionState.interactedNodes || []).indexOf(id) >= 0) {
          iniciarCombateNodo(id);
        }
      }
    });
  }

  // Secundarias ya descubiertas que se resuelven en este nodo.
  function renderSecundariasDelLugar(n) {
    return secundariasDisponibles().filter(function (s) {
      return s.lugar === n.id && estaDescubierta(s.id);
    }).map(function (s) {
      var h = '<span class="small"><b>Misión:</b> ' + ui.esc(s.nombre) + '</span>';

      if (estaCompletada(s.id)) {
        h += '<span class="chip">Completada</span>';
      } else if (estaNoCompletada(s.id)) {
        h += '<span class="chip warnchip">No completada</span>';
      } else if (!puedeRealizarse(s)) {
        h += '<span class="muted small">Todavía no está disponible.</span>';
      } else if (!esJugador()) {
        var combate = s.tipoSecundaria === 'combate';
        h += '<div class="acts"><button class="btn gold" data-info-action="' +
          (combate ? 'iniciar-combate' : 'obtener-objeto') +
          '" data-id="' + ui.esc(s.id) + '">' +
          (combate ? 'Iniciar combate' : 'Interactuar') + '</button></div>';
      }

      return h;
    }).join('');
  }

  // Suma la XP fija de la misión a los héroes en pie.
  function darXpMision(xp) {
    if (!xp || !JRPG.heroes) return;

    JRPG.heroes.list().forEach(function (h) {
      if (h.hp <= 0) return;
      h.xp = (Number(h.xp) || 0) + Number(xp);
      JRPG.heroes.saveRemote(h);
    });

    JRPG.heroes.save();
  }

  function puedeInteractuar(n) {
    return !!(n.alInteractuar || n.combate ||
      (n.desbloquea && n.desbloquea.length));
  }

  function claveEncuentro(m, id) {
    return m.id + ':' + id;
  }

  function encuentroVencido(m, id) {
    return (missionState.defeatedEncounters || [])
      .indexOf(claveEncuentro(m, id)) >= 0;
  }

  // Aviso que verán todos (director y jugadores) al sincronizar.
  function crearAviso(titulo, texto) {
    missionState.notice = {id: Date.now(), title: titulo, text: texto};
  }

  // Ventana propia: queda por debajo de las hojas (p. ej. golpe final).
  function mostrarAviso() {
    var a = missionState.notice;
    if (!a || !session) return;

    var key = 'jrpg-aviso-' + session.gameId;
    if (JRPG.store.get(key) === a.id) return;

    var el = ui.$('aviso-mision');
    if (!el) {
      el = document.createElement('div');
      el.id = 'aviso-mision';
      el.className = 'sheet';
      el.style.zIndex = '45';
      document.body.appendChild(el);
    }

    el.innerHTML = '<div class="sheet-panel" role="dialog" aria-modal="true">' +
      '<h2>' + ui.esc(a.title) + '</h2>' +
      '<p style="white-space:pre-line">' + ui.esc(a.text) + '</p>' +
      '<button class="btn gold">Continuar</button></div>';
    el.hidden = false;
    el.querySelector('button').onclick = function () {
      JRPG.store.set(key, a.id);
      el.hidden = true;
    };
  }

  function iniciarCombateNodo(id) {
    if (!session || esJugador()) return;

    var m = missionActual();
    var n = nodosDesbloqueados(m).filter(function (x) {
      return x.id === id;
    })[0];

    if (!n || !n.combate || encuentroVencido(m, n.combate)) return;

    var encuentro = (m.fijos || []).filter(function (e) {
      return e.id === n.combate;
    })[0];

    iniciarEncuentro(encuentro, n.nombre, 'nodo:' + n.combate);
  }

  // Victoria en un combate de nodo; si es el final, cierra la misión.
  async function vencerEncuentro(id) {
    if (!session || esJugador()) return;

    var m = missionActual();
    if (encuentroVencido(m, id)) return;

    var previous = JSON.parse(JSON.stringify(missionState));
    guardarLista('defeatedEncounters', claveEncuentro(m, id));

    if (m.encuentroFinal === id) {
      crearAviso('Misión completada',
        m.textoFinal || ('Habéis completado «' + m.nombre + '».'));
    } else {
      crearAviso('Victoria', 'Habéis vencido.');
    }

    try {
      await saveState();
      renderMission();
      mostrarAviso();
    } catch (error) {
      missionState = previous;
      renderMission();
      alert('No se ha podido guardar la victoria: ' + error.message);
    }
  }

  // Los combates usan 'nodo:ID'; las secundarias, el ID de la misión.
  function combateDerrotado(ref) {
    return String(ref).indexOf('nodo:') === 0
      ? vencerEncuentro(String(ref).slice(5))
      : completarMision(ref);
  }

  // Muestra la pista del nodo y descubre las secundarias asociadas.
  async function interactuar(id) {
    if (!session || esJugador() || saving) return;

    var n = nodosDesbloqueados(missionActual()).filter(function (x) {
      return x.id === id;
    })[0];

    if (!n || !puedeInteractuar(n) ||
        (missionState.interactedNodes || []).indexOf(id) >= 0) return;

    var previous = JSON.parse(JSON.stringify(missionState));
    var nuevas = [];

    guardarLista('interactedNodes', id);

    secundariasDisponibles().forEach(function (m) {
      if ((n.desbloquea || []).indexOf(m.id) < 0) return;
      if (estaDescubierta(m.id) || estaCompletada(m.id) ||
          estaNoCompletada(m.id)) return;

      guardarLista('unlockedSideMissions', m.id);
      nuevas.push(m.nombre);
    });

    saving = true;
    renderMission();

    try {
      await saveState();

      if (nuevas.length) {
        ui.openSheet({
          title: nuevas.length > 1
            ? 'Nuevas misiones secundarias' : 'Nueva misión secundaria',
          hint: nuevas.join(' | '),
          closeText: 'Cerrar',
          opts: [],
          onPick: function () {}
        });
      }
    } catch (error) {
      missionState = previous;
      renderMission();
      alert('No se ha podido interactuar: ' + error.message);
    } finally {
      saving = false;
    }
  }

    function renderSecundarias() {
    var secundarias = secundariasDisponibles();
    var h = '';

    if (!secundarias.length) return '';

    h += '<div class="sub"><div class="label">MISIONES SECUNDARIAS</div>';

    secundarias.forEach(function (m, i) {
      var descubierta = estaDescubierta(m.id);
      var completada = estaCompletada(m.id);
      var noCompletada = estaNoCompletada(m.id);
      var disponible = estaDisponible(m);
      var enPlazo = estaEnPlazo(m);
      var puede = puedeRealizarse(m);

      if (!descubierta && esJugador()) return;

      var nombre = String(m.nombre || '')
        .replace(/^\s*(?:nodo\s*\d+|[a-z]\d+)\s*[·:–—-]?\s*/i, '')
        .trim();

      h += '<div class="item"><div class="body">';

      if (!descubierta) {
        h += '<span class="t">Misión secundaria ' + (i + 1) + '</span>' +
          '<span class="muted small">Todavía no descubierta.</span>';
      } else {
        h += '<span class="t">' + ui.esc(nombre) + '</span>';

        if (m.descripcion) {
          h += '<span class="muted small">' +
            ui.esc(m.descripcion) + '</span>';
        }

        if (m.objetivo) {
          h += '<span class="small"><b>Objetivo:</b> ' +
            ui.esc(m.objetivo) + '</span>';
        }

        if (m.tipoSecundaria === 'combate') {
          h += '<span class="muted small">Objetivo: derrotar al enemigo del encuentro.</span>';
        } else if (m.tipoSecundaria === 'objeto') {
          h += '<span class="muted small">Objeto: ' +
            ui.esc(m.objeto || '') + '</span>';
        }

        if (m.tipoSecundaria === 'combate' && m.objeto) {
          h += '<span class="muted small">Recompensa: ' +
            ui.esc(m.objeto) + '</span>';
        }

        if (m.disponibleDesde) {
          h += '<span class="muted small">Disponible desde la casilla ' +
            m.disponibleDesde + '.</span>';
        }

        if (m.limite) {
          h += '<span class="muted small">Fecha límite: casilla ' +
            m.limite + '.</span>';
        }
      }

      if (completada) {
        h += '<span class="chip">Completada</span>';
      } else if (noCompletada) {
        h += '<span class="chip warnchip">No completada</span>';
      } else {
        h += '<span class="chip cool">Pendiente</span>';
      }

      if (descubierta && !completada && !noCompletada &&
          !disponible) {
        h += '<span class="muted small">Todavía no está disponible.</span>';
      }

      var lugares = (missionActual().nodos || []).filter(function (n) {
        return (n.desbloquea || []).indexOf(m.id) >= 0;
      }).map(function (n) { return n.nombre; });

      var sitio = (missionActual().nodos || []).filter(function (n) {
        return n.id === m.lugar;
      })[0];

      if (descubierta && sitio && !completada && !noCompletada) {
        h += '<span class="muted small">Se realiza en: ' +
          ui.esc(sitio.nombre) + '.</span>';
      }

      h += '</div>';

      if (!descubierta && !esJugador() && !noCompletada && !lugares.length) {
        h += '<div class="acts"><button class="btn gold" ' +
          'data-info-action="descubrir" data-id="' +
          ui.esc(m.id) + '">Descubrir misión</button></div>';
      } else if (descubierta && puede && !esJugador() && !sitio) {
        if (m.tipoSecundaria === 'combate') {
          h += '<div class="acts"><button class="btn gold" ' +
            'data-info-action="iniciar-combate" data-id="' +
            ui.esc(m.id) + '">Iniciar combate</button></div>';
        } else if (m.tipoSecundaria === 'objeto') {
          h += '<div class="acts"><button class="btn gold" ' +
            'data-info-action="obtener-objeto" data-id="' +
            ui.esc(m.id) + '">Objeto conseguido</button></div>';
        }
      }

      h += '</div>';
    });

    h += '</div>';
    return h;
  }

    // Muestra los mapas asociados a la misión activa.
  function renderMap() {
    var el = ui.$('info-mapa');
    if (!el) return;

    var m = missionActual();
    var mapas = DB.mapasMisiones &&
      Array.isArray(DB.mapasMisiones[m.id])
      ? DB.mapasMisiones[m.id]
      : [];

    if (currentMapMissionId !== m.id) {
      currentMapMissionId = m.id;
      currentMapIndex = 0;
    }

    if (!mapas.length) {
      el.innerHTML =
        '<div class="label">MAPAS DE LA MISIÓN</div>' +
        '<p class="muted">Esta misión todavía no tiene mapas disponibles.</p>';
      return;
    }

    if (currentMapIndex >= mapas.length) currentMapIndex = 0;

    var mapa = mapas[currentMapIndex];
    var h = '<div class="label">MAPAS DE LA MISIÓN</div>';

    if (mapas.length > 1) {
      h += '<div class="acts">';

      mapas.forEach(function (item, i) {
        h += '<button class="btn ' +
          (i === currentMapIndex ? 'gold' : '') + '" ' +
          'data-info-map="' + i + '">' +
          ui.esc(item.nombre || ('Mapa ' + (i + 1))) +
          '</button>';
      });

      h += '</div>';
    }

    h += '<h2>' + ui.esc(mapa.nombre || 'Mapa') + '</h2>';
    h += '<div style="width:100%; overflow:auto; text-align:center;">';
    h += '<img src="' + ui.esc(mapa.url) + '" ' +
      'alt="' + ui.esc(mapa.nombre || 'Mapa de la misión') + '" ' +
      'style="display:block; max-width:100%; height:auto; margin:0 auto; border-radius:12px;">';
    h += '</div>';

    el.innerHTML = h;
  }

  function renderMission() {
    var el = ui.$('info-mision');
    if (!el) return;

    var m = missionActual();
    var h = '<div class="label">AVENTURA ACTUAL</div>' +
      '<h2>' + ui.esc(m.nombre) + '</h2>';

    if (m.descripcion) {
      h += '<div class="sub"><div class="label">Descripción</div>' +
        '<p>' + ui.esc(m.descripcion) + '</p></div>';
    }

    if (m.objetivo) {
      h += '<div class="sub"><div class="label">Objetivo</div>' +
        '<p>' + ui.esc(m.objetivo) + '</p></div>';
    }

    if (m.objetosIniciales) {
      h += '<div class="sub"><div class="label">Equipo disponible</div>' +
        ui.equipo(m.objetosIniciales) + '</div>';
    }

    h += '<div class="sub"><div class="label">Límite del reloj</div>' +
      '<p>' + (m.limite ? 'Casilla ' + m.limite : 'Sin límite definido') + '</p></div>';

    h += renderBotonesNodos(m);
    h += renderDesarrolloHistoria(m);
    h += renderSecundarias();

    if (session && !esJugador()) {
      h += '<div class="acts"><button class="btn" data-info-action="cambiar">Cambiar misión</button></div>';
    }

    el.innerHTML = h;
  }

    function render() {
    var mission = ui.$('info-mision');
    var bestiary = ui.$('bestiario');
    var map = ui.$('info-mapa');

    if (mission) mission.hidden = currentTab !== 'mision';
    if (bestiary) bestiary.hidden = currentTab !== 'bestiario';
    if (map) map.hidden = currentTab !== 'mapa';

    document.querySelectorAll('[data-info]').forEach(function (b) {
      b.setAttribute(
        'aria-pressed',
        String(b.getAttribute('data-info') === currentTab)
      );
    });

    if (currentTab === 'mision') renderMission();
    if (currentTab === 'bestiario') JRPG.bestiario.render();
    if (currentTab === 'mapa') renderMap();
    mostrarAviso();
  }

  function selectTab(tab) {
    currentTab = tab;
    render();
  }

  async function saveState() {
    var result = await JRPG.supabase.rpc('jrpg_set_mission_state', {
      p_game_id: session.gameId,
      p_mission_state: missionState
    });

    if (result.error) throw result.error;
  }

  function guardarEstadoEncuentros(state) {
    if (!session || esJugador() || !state) return Promise.resolve();

    missionState.encounters = state;

    var cambios = actualizarLimitesSecundarias();

    if (cambios) renderMission();

    saveQueue = saveQueue.then(function () {
      return saveState();
    }).catch(function (error) {
      console.error('Error guardando el estado del generador:', error);
      alert('No se ha podido guardar el reloj y el terreno: ' + error.message);
    });

    return saveQueue;
  }

  function aplicarEstadoEncuentros() {
    if (JRPG.encuentros && JRPG.encuentros.setEstadoCompartido) {
      JRPG.encuentros.setEstadoCompartido(missionState.encounters || null);
    }
  }

  async function saveMission(id) {
    if (!session || esJugador() || saving) return;

    var previous = JSON.parse(JSON.stringify(missionState));
    missionState.activeMissionId = id;
    saving = true;

    if (JRPG.encuentros && JRPG.encuentros.setMision) {
      JRPG.encuentros.setMision(id);
      if (JRPG.encuentros.getEstadoCompartido) {
        missionState.encounters = JRPG.encuentros.getEstadoCompartido();
      }
    }

    actualizarLimitesSecundarias();
    renderMission();

    try {
      await saveState();
    } catch (error) {
      missionState = previous;
      aplicarEstadoEncuentros();
      renderMission();
      alert('No se ha podido cambiar la misión: ' + error.message);
    } finally {
      saving = false;
    }
  }

  // Desbloquea un nodo y comparte el cambio con todos los jugadores.
  async function desbloquearNodo(id) {
    if (!session || esJugador() || saving) return;
    if (nodoDesbloqueado(id)) return;

    var m = missionActual();
    var nodos = Array.isArray(m.nodos) ? m.nodos : [];

    var nodo = nodos.filter(function (n) {
      return n.id === id;
    })[0];

    if (!nodo) return;

    var previous = JSON.parse(JSON.stringify(missionState));

    guardarLista('unlockedNodes', id);
    saving = true;
    renderMission();

    try {
      await saveState();
    } catch (error) {
      missionState = previous;
      renderMission();
      alert('No se ha podido desbloquear el nodo: ' + error.message);
    } finally {
      saving = false;
    }
  }

  async function descubrirMision(id) {
    if (!session || esJugador() || saving || estaDescubierta(id) ||
        estaNoCompletada(id)) return;

    var m = secundariasDisponibles().filter(function (x) {
      return x.id === id;
    })[0];

    if (!m || !estaDisponible(m) || !estaEnPlazo(m)) return;

    var previous = JSON.parse(JSON.stringify(missionState));
    guardarLista('unlockedSideMissions', id);
    saving = true;
    renderMission();

    try {
      await saveState();
    } catch (error) {
      missionState = previous;
      renderMission();
      alert('No se ha podido descubrir la misión: ' + error.message);
    } finally {
      saving = false;
    }
  }

  async function completarMision(id) {
    if (!session || esJugador() || saving || estaCompletada(id) ||
        estaNoCompletada(id)) return;

    if (!estaDescubierta(id)) return;

    var m = secundariasDisponibles().filter(function (x) {
      return x.id === id;
    })[0];

    if (!m || !puedeRealizarse(m)) return;

    var previous = JSON.parse(JSON.stringify(missionState));
    guardarLista('completedSideMissions', id);
    var premio = [m.objeto, m.xp ? m.xp + ' XP' : ''].filter(Boolean);
    crearAviso(
      m.tipoSecundaria === 'combate' ? '¡Habéis vencido!' : '¡Objeto conseguido!',
      premio.length
        ? 'Recompensa de misión: ' + premio.join(' · ')
        : 'Misión «' + m.nombre + '» completada.'
    );
    saving = true;
    renderMission();

    try {
      await saveState();
      darXpMision(m.xp);
      renderMission();
      mostrarAviso();
    } catch (error) {
      missionState = previous;
      renderMission();
      alert('No se ha podido completar la misión: ' + error.message);
    } finally {
      saving = false;
    }
  }

  function iniciarCombateSecundario(id) {
    if (!session || esJugador() || !puedeRealizarse(
      secundariasDisponibles().filter(function (x) {
        return x.id === id;
      })[0] || {}
    )) return;

    var m = secundariasDisponibles().filter(function (x) {
      return x.id === id;
    })[0];

    if (!m || !estaDescubierta(id)) return;

    iniciarEncuentro(encuentroSecundario(m), m.nombre, id);
  }

  function iniciarEncuentro(encuentro, nombre, ref) {
    if (!encuentro || !encuentro.enemigos || !encuentro.enemigos.length) {
      ui.openSheet({
        title: 'Encuentro no disponible',
        hint: 'No se ha encontrado el encuentro fijo ' +
          'fijo en Encuentros de misión.csv.',
        opts: [],
        onPick: function () {}
      });
      return;
    }

    var casilla = casillaActual();

    var lista = encuentro.enemigos.map(function (e) {
      var rango = Number(e.rango) || 1;

      if (e.rangosDesde) {
        e.rangosDesde.forEach(function (desde, i) {
          if (desde != null && casilla >= Number(desde)) {
            rango = i + 2;
          }
        });
      }

      return {
        familia: e.familia,
        rango: rango,
        n: e.n
      };
    });

    JRPG.combate.iniciar(
      lista,
      encuentro.nombre || nombre,
      ref
    );
  }

  function chooseMission() {
    if (!session || esJugador()) return;

    var missions = JRPG.misiones.lista().filter(function (m) {
      return m.tipo === 'principal';
    });

    ui.openSheet({
      title: 'Elegir misión',
      hint: 'Selecciona la misión principal de la partida.',
      opts: missions.map(function (m) {
        return {
          id: m.id,
          t: m.nombre,
          s: m.limite ? 'Límite: casilla ' + m.limite : 'Sin límite definido',
          cur: m.id === missionState.activeMissionId
        };
      }),
      onPick: function (id) {
        saveMission(id);
      }
    });
  }

  async function load() {
    if (!session) return;

    try {
      var result = await JRPG.supabase
        .from('jrpg_games')
        .select('mission_state')
        .eq('id', session.gameId)
        .single();

      if (result.error) throw result.error;

      missionState = result.data.mission_state || {};

      if (!missionState.activeMissionId) {
        missionState.activeMissionId = defaultMissionId();

        if (!esJugador()) {
          await saveMission(missionState.activeMissionId);
        }
      } else if (JRPG.encuentros && JRPG.encuentros.setMision) {
        JRPG.encuentros.setMision(missionState.activeMissionId);
      }

      aplicarEstadoEncuentros();

      if (!esJugador() && actualizarLimitesSecundarias()) {
        await saveState();
      }

      render();
    } catch (error) {
      console.error('Error cargando información de misión:', error);
      render();
    }
  }

  function mount(currentSession) {
    session = currentSession;

    if (channel) {
      JRPG.supabase.removeChannel(channel);
      channel = null;
    }

    load();

    channel = JRPG.supabase
      .channel('jrpg-mission-info-' + session.gameId)
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'jrpg_games',
        filter: 'id=eq.' + session.gameId
      }, function (payload) {
        if (!payload.new) return;

        missionState = payload.new.mission_state || {};

        if (missionState.activeMissionId &&
            JRPG.encuentros && JRPG.encuentros.setMision) {
          JRPG.encuentros.setMision(missionState.activeMissionId);
        }

        aplicarEstadoEncuentros();
        render();
      })
      .subscribe();

    render();
  }

    document.addEventListener('click', function (event) {
    var tab = event.target.closest('[data-info]');

    if (tab) {
      selectTab(tab.getAttribute('data-info'));
      return;
    }

    var mapButton = event.target.closest('[data-info-map]');

    if (mapButton) {
      currentMapIndex = Number(mapButton.getAttribute('data-info-map'));
      renderMap();
      return;
    }

    var action = event.target.closest('[data-info-action]');
    if (!action) return;

    var id = action.getAttribute('data-id');

    if (action.getAttribute('data-info-action') === 'cambiar') {
      chooseMission();
    }

    if (action.getAttribute('data-info-action') === 'desbloquear-nodo') {
      desbloquearNodo(id);
    }

    if (action.getAttribute('data-info-action') === 'interactuar') {
      interactuar(id);
    }

    if (action.getAttribute('data-info-action') === 'final') {
      enfrentamientoFinal(id);
    }

    if (action.getAttribute('data-info-action') === 'combate-nodo') {
      iniciarCombateNodo(id);
    }

    if (action.getAttribute('data-info-action') === 'descubrir') {
      descubrirMision(id);
    }

    if (action.getAttribute('data-info-action') === 'iniciar-combate') {
      iniciarCombateSecundario(id);
    }

    if (action.getAttribute('data-info-action') === 'obtener-objeto') {
      completarMision(id);
    }
  });

  return {
    mount: mount,
    render: render,
    refresh: load,
    guardarEstadoEncuentros: guardarEstadoEncuentros,
    combateSecundarioDerrotado: combateDerrotado
  };
})();
