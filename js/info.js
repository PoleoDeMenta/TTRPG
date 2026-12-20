
// Información de la partida: misión activa y bestiario.
window.JRPG = window.JRPG || {};

JRPG.info = (function () {
  var ui = JRPG.ui;
  var session = null;
  var channel = null;
  var missionState = {};
  var currentTab = 'mision';
  var saving = false;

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
    return JRPG.misiones.get(missionState.activeMissionId || defaultMissionId());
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

    h += '<div class="sub"><div class="label">Límite del reloj</div>' +
      '<p>' + (m.limite ? 'Casilla ' + m.limite : 'Sin límite definido') + '</p></div>';

    if (session && !esJugador()) {
      h += '<div class="acts"><button class="btn" data-info-action="cambiar">Cambiar misión</button></div>';
    }

    el.innerHTML = h;
  }

  function render() {
    var mission = ui.$('info-mision');
    var bestiary = ui.$('bestiario');

    if (mission) mission.hidden = currentTab !== 'mision';
    if (bestiary) bestiary.hidden = currentTab !== 'bestiario';

    document.querySelectorAll('[data-info]').forEach(function (b) {
      b.setAttribute(
        'aria-pressed',
        String(b.getAttribute('data-info') === currentTab)
      );
    });

    if (currentTab === 'mision') renderMission();
    if (currentTab === 'bestiario') JRPG.bestiario.render();
  }

  function selectTab(tab) {
    currentTab = tab;
    render();
  }

  async function saveMission(id) {
    if (!session || esJugador() || saving) return;

    var previous = missionState.activeMissionId;
    missionState.activeMissionId = id;
    saving = true;
    renderMission();

    try {
      var result = await JRPG.supabase.rpc('jrpg_set_mission_state', {
        p_game_id: session.gameId,
        p_mission_state: missionState
      });

      if (result.error) throw result.error;

      if (JRPG.encuentros && JRPG.encuentros.setMision) {
        JRPG.encuentros.setMision(id);
      }
    } catch (error) {
      missionState.activeMissionId = previous;
      renderMission();
      alert('No se ha podido cambiar la misión: ' + error.message);
    } finally {
      saving = false;
    }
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

        var incoming = payload.new.mission_state || {};
        if (incoming.activeMissionId) {
          missionState = incoming;

          if (JRPG.encuentros && JRPG.encuentros.setMision) {
            JRPG.encuentros.setMision(incoming.activeMissionId);
          }

          render();
        }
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

    var action = event.target.closest('[data-info-action]');
    if (action && action.getAttribute('data-info-action') === 'cambiar') {
      chooseMission();
    }
  });

  return {
    mount: mount,
    render: render,
    refresh: load
  };
})();
