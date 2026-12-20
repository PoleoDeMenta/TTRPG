
// Información de la partida: misión activa y bestiario.
window.JRPG = window.JRPG || {};

JRPG.info = (function () {
  var ui = JRPG.ui;
  var session = null;
  var channel = null;
  var activeMissionId = null;
  var currentTab = 'mision';

  function missionActual() {
    var id = activeMissionId;

    // Mientras no se haya establecido una misión compartida,
    // se utiliza la selección actual del generador.
    if (!id) {
      var gen = JRPG.store.get('jrpg-gen-v1');
      id = gen && gen.mision ? gen.mision : 'A';
    }

    return JRPG.misiones.get(id);
  }

  function renderMission() {
    var el = ui.$('info-mision');
    if (!el) return;

    var m = missionActual();

    el.innerHTML =
      '<div class="label">AVENTURA ACTUAL</div>' +
      '<h2>' + ui.esc(m.nombre) + '</h2>' +
      (m.descripcion
        ? '<div class="sub"><div class="label">Descripción</div>' +
          '<p>' + ui.esc(m.descripcion) + '</p></div>'
        : '') +
      (m.objetivo
        ? '<div class="sub"><div class="label">Objetivo</div>' +
          '<p>' + ui.esc(m.objetivo) + '</p></div>'
        : '') +
      (m.limite
        ? '<div class="sub"><div class="label">Límite del reloj</div>' +
          '<p>Casilla ' + m.limite + '</p></div>'
        : '');
  }

  function selectTab(tab) {
    currentTab = tab;

    var mission = ui.$('info-mision');
    var bestiary = ui.$('bestiario');

    if (mission) mission.hidden = tab !== 'mision';
    if (bestiary) bestiary.hidden = tab !== 'bestiario';

    document.querySelectorAll('[data-info]').forEach(function (b) {
      b.setAttribute(
        'aria-pressed',
        String(b.getAttribute('data-info') === tab)
      );
    });

    if (tab === 'mision') renderMission();
    if (tab === 'bestiario') JRPG.bestiario.render();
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

      var state = result.data.mission_state || {};
      activeMissionId = state.activeMissionId || null;

      renderMission();
    } catch (error) {
      console.error('Error cargando información de misión:', error);
      renderMission();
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

        var state = payload.new.mission_state || {};
        activeMissionId = state.activeMissionId || null;
        renderMission();
      })
      .subscribe(function (status, error) {
        console.log('Realtime información:', status, error || '');
      });

    selectTab(currentTab);
  }

  document.addEventListener('click', function (event) {
    var button = event.target.closest('[data-info]');
    if (!button) return;

    selectTab(button.getAttribute('data-info'));
  });

  function render() {
    selectTab(currentTab);
  }

  return {
    mount: mount,
    render: render,
    refresh: load
  };
})();
