
// Navegación, inicio de sesión y gestión de partidas.
window.JRPG = window.JRPG || {};

JRPG.app = (function () {
  var ui = JRPG.ui;
  var KEY = 'jrpg-tab-v1';
  var SESSION = 'jrpg-session-v1';
  var VISTAS = ['heroes', 'generador', 'batalla', 'informacion'];
  var busy = false;
  var heroesComplete = false;
  var heroesConfigured = false;
  var preparing = false;
  var adventureStarted = false;

  var cur = JRPG.store.get(KEY);
  if (VISTAS.indexOf(cur) < 0) cur = 'heroes';

  function badge() {
    var b = ui.$('badge');
    if (b) b.textContent = JRPG.combate.resumen();
  }

  function go(v) {
    if (VISTAS.indexOf(v) < 0) v = 'heroes';

    if (preparing && !adventureStarted && v !== 'heroes') {
      v = 'heroes';
    }

    cur = v;
    JRPG.store.set(KEY, v);

    VISTAS.forEach(function (n) {
      ui.$('vista-' + n).hidden = n !== v;
    });

    document.querySelectorAll('[data-nav]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-nav') === v));
    });

    if (v === 'heroes') JRPG.heroes.render();
    if (v === 'generador') JRPG.encuentros.render();
    if (v === 'batalla') JRPG.combate.render();
    if (v === 'informacion') JRPG.info.render();

    badge();
    window.scrollTo(0, 0);
  }

  function updateNavigation() {
    var session = JRPG.store.get(SESSION);

    document.querySelectorAll('[data-nav]').forEach(function (b) {
      var view = b.getAttribute('data-nav');

      if (preparing && !adventureStarted) {
        b.hidden = view !== 'heroes';
        return;
      }

      b.hidden = session.role !== 'director' &&
        view !== 'heroes' && view !== 'informacion';
    });
  }

  function createSetupBar() {
    var view = ui.$('vista-heroes');
    if (!view) return null;

    var bar = document.getElementById('hero-setup-status');

    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'hero-setup-status';
      bar.className = 'sub';
      view.insertBefore(bar, view.firstChild);
    }

    return bar;
  }

  function updateHeroesSetup(complete) {
    heroesConfigured = !!complete;

    var bar = createSetupBar();
    if (!bar || adventureStarted) return;

    bar.innerHTML =
      '<div class="label">PREPARACIÓN DE PARTIDA</div>' +
      '<h2>Configuración de héroes</h2>' +
      '<p class="muted">' +
        (heroesConfigured
          ? 'Los cuatro héroes tienen nombre y clase inicial. Ya podéis comenzar la aventura.'
          : 'Cada jugador debe asignar un nombre y una clase inicial a sus héroes.') +
      '</p>' +
      '<button class="btn gold" data-start="begin-adventure"' +
        (heroesConfigured ? '' : ' disabled') + '>' +
        (heroesConfigured ? 'Comenzar aventura' : 'Esperando a que se configuren los 4 héroes') +
      '</button>';
  }

  function startPreparation(session) {
    preparing = true;
    adventureStarted = false;
    heroesConfigured = false;

    ui.$('welcome').hidden = true;
    ui.$('app-ui').hidden = false;

    updateNavigation();

    JRPG.heroes.mount(session, updateHeroesSetup);
    JRPG.bestiario.mount(session);
    JRPG.combate.mount(session);
    JRPG.info.mount(session);

    createSetupBar();
    updateHeroesSetup(false);
    go('heroes');
  }

  function startAdventure() {
    if (!heroesConfigured || adventureStarted) return;

    adventureStarted = true;
    preparing = false;

    var bar = document.getElementById('hero-setup-status');
    if (bar) bar.remove();

    updateNavigation();
    go('informacion');
  }

  // Presentación de la misión antes de configurar los héroes.
  async function showApp() {
    var session = JRPG.store.get(SESSION);
    if (!session || busy) return;

    busy = true;
    var id = null;

    try {
      var result = await JRPG.supabase.from('jrpg_games')
        .select('mission_state').eq('id', session.gameId).single();
      if (result.error) throw result.error;
      id = (result.data.mission_state || {}).activeMissionId;
    } catch (error) {
      console.error('No se ha podido leer la misión:', error.message || error);
    } finally {
      busy = false;
    }

    if (!id) {
      startPreparation(session);
      return;
    }

    showIntro(JRPG.misiones.get(id));
  }

  function showIntro(m) {
    function bloque(titulo, texto) {
      return texto
        ? '<div class="sub"><div class="label">' + titulo + '</div>' +
          '<p style="white-space:pre-line">' + ui.esc(texto) + '</p></div>'
        : '';
    }

    ui.$('welcome').innerHTML =
      '<div class="welcome-brand"><div class="label">VUESTRA AVENTURA</div>' +
      '<h1>' + ui.esc(m.nombre) + '</h1></div>' +
      bloque('Historia', m.introduccion || m.descripcion) +
      bloque('Objetivo', m.objetivo) +
      (m.objetosIniciales
        ? '<div class="sub"><div class="label">Equipo disponible</div>' +
          ui.equipo(m.objetosIniciales) + '</div>'
        : '') +
      bloque('Límite del reloj', m.limite ? 'Casilla ' + m.limite : '') +
      '<div class="acts"><button class="btn gold" data-start="intro-ok">' +
      'Preparar los héroes</button></div>';

    window.scrollTo(0, 0);
  }

  function leaveGame() {
    JRPG.store.set(SESSION, null);
    JRPG.store.set('jrpg-bestiario-descubierto-v1', {});
    window.location.reload();
  }

  function welcomeHome() {
    var session = JRPG.store.get(SESSION);

    ui.$('app-ui').hidden = true;
    ui.$('welcome').hidden = false;

    if (session && session.gameId) {
      renderLobby(session);
      return;
    }

    ui.$('welcome').innerHTML =
      '<div class="welcome-brand">' +
        '<div class="label">AYUDA DE MESA</div>' +
        '<h1>JRPG · Aventura</h1>' +
        '<p class="muted">Prepara tu grupo y comienza una aventura.</p>' +
      '</div>' +
      '<button class="welcome-choice" data-start="create-form">' +
        '<b>Crear partida</b>' +
        '<span class="muted small">Crear una partida nueva como director.</span>' +
      '</button>' +
      '<button class="welcome-choice" data-start="join-form">' +
        '<b>Unirse a partida</b>' +
        '<span class="muted small">Entrar en una partida mediante un código.</span>' +
      '</button>';
  }

  function showForm(mode) {
    var creating = mode === 'create';
    var missionOptions = '';

    if (creating) {
      var missions = JRPG.misiones.lista().filter(function (m) {
        return m.tipo === 'principal';
      });

      missions.forEach(function (m, i) {
        missionOptions +=
          '<option value="' + ui.esc(m.id) + '"' +
          (i === 0 ? ' selected' : '') + '>' +
          ui.esc(m.nombre) +
          '</option>';
      });
    }

    ui.$('welcome').innerHTML =
      '<div class="welcome-brand">' +
        '<div class="label">' + (creating ? 'NUEVA PARTIDA' : 'UNIRSE A UNA PARTIDA') + '</div>' +
        '<h1>' + (creating ? 'Crear partida' : 'Entrar en partida') + '</h1>' +
        '<p class="muted">' +
          (creating ? 'Serás el director de la aventura.' : 'Introduce el código que te ha facilitado el director.') +
        '</p>' +
      '</div>' +

      (creating ? '' :
        '<div class="field">' +
          '<label class="label" for="game-code">Código de partida</label>' +
          '<input id="game-code" maxlength="8" autocomplete="off" placeholder="Ej. BADB4D4D" style="text-transform:uppercase">' +
        '</div>'
      ) +

      '<div class="field">' +
        '<label class="label" for="player-name">Tu nombre</label>' +
        '<input id="player-name" maxlength="30" autocomplete="off" placeholder="¿Quién eres?">' +
      '</div>' +

      (creating ?
        '<div class="field">' +
          '<label class="label" for="initial-mission">Misión principal</label>' +
          '<select id="initial-mission">' +
            missionOptions +
          '</select>' +
        '</div>'
        : ''
      ) +

      '<div id="auth-error" class="muted small" style="color:var(--danger);margin-top:10px"></div>' +

      '<div class="acts">' +
        '<button class="btn" data-start="home">Volver</button>' +
        '<button class="btn gold" data-start="' + (creating ? 'create' : 'join') + '">' +
          (creating ? 'Crear partida' : 'Unirse') +
        '</button>' +
      '</div>';
  }

  function updateEnterButton(complete) {
    heroesComplete = complete;

    var button = ui.$('welcome').querySelector('[data-start="enter"]');
    if (!button) return;

    button.disabled = !complete;
    button.textContent = complete
      ? 'Configurar héroes'
      : 'Esperando a que se seleccionen los 4 héroes';
  }

  function renderLobby(session) {
    heroesComplete = false;

    ui.$('welcome').innerHTML =
      '<div class="welcome-brand">' +
        '<div class="label">PARTIDA CONECTADA</div>' +
        '<h1>' + ui.esc(session.displayName) + '</h1>' +
        '<p class="muted">' +
          (session.role === 'director'
            ? 'Eres el director de esta aventura.'
            : 'Te has unido como jugador.') +
        '</p>' +
      '</div>' +
      '<div class="sub">' +
        '<div class="label">Código de partida</div>' +
        '<h2 style="text-align:center;letter-spacing:4px">' +
          ui.esc(session.code) +
        '</h2>' +
        '<p class="muted small" style="text-align:center">' +
          'Comparte este código con los demás jugadores.' +
        '</p>' +
      '</div>' +
      '<div id="selection-root"></div>' +
      '<div class="acts">' +
        '<button class="btn" data-start="leave">Salir de la partida</button>' +
        '<button class="btn gold" data-start="enter" disabled>' +
          'Esperando a que se seleccionen los 4 héroes' +
        '</button>' +
      '</div>';

    JRPG.seleccion.mount(
      session,
      ui.$('selection-root'),
      updateEnterButton
    );
  }

  function showError(message) {
    var el = ui.$('auth-error');
    if (el) el.textContent = message;
  }

  async function createGame() {
    if (busy) return;

    var name = ui.$('player-name').value.trim();
    var missionId = ui.$('initial-mission').value;

    if (!name) {
      showError('Escribe tu nombre para continuar.');
      return;
    }

    if (!missionId) {
      showError('Selecciona una misión principal.');
      return;
    }

    busy = true;
    showError('Creando partida...');

    try {
      await JRPG.authReady;

      var result = await JRPG.supabase.rpc('jrpg_create_game', {
        p_display_name: name
      });

      if (result.error) throw result.error;

      var row = Array.isArray(result.data) ? result.data[0] : result.data;

      var session = {
        gameId: row.game_id,
        code: row.game_code,
        playerId: row.player_id,
        displayName: name,
        role: 'director'
      };

      var missionResult = await JRPG.supabase.rpc('jrpg_set_mission_state', {
        p_game_id: session.gameId,
        p_mission_state: {
          activeMissionId: missionId
        }
      });

      if (missionResult.error) throw missionResult.error;

      JRPG.store.set(SESSION, session);
      renderLobby(session);

    } catch (error) {
      showError(error.message || 'No se ha podido crear la partida.');
    } finally {
      busy = false;
    }
  }

  async function joinGame() {
    if (busy) return;

    var name = ui.$('player-name').value.trim();
    var code = ui.$('game-code').value.trim().toUpperCase();

    if (!name || !code) {
      showError('Introduce tu nombre y el código de partida.');
      return;
    }

    busy = true;
    showError('Conectando con la partida...');

    try {
      await JRPG.authReady;

      var result = await JRPG.supabase.rpc('jrpg_join_game', {
        p_code: code,
        p_display_name: name
      });

      if (result.error) throw result.error;

      var row = Array.isArray(result.data) ? result.data[0] : result.data;

      var session = {
        gameId: row.game_id,
        code: row.game_code,
        playerId: row.player_id,
        displayName: name,
        role: 'player'
      };

      JRPG.store.set(SESSION, session);
      renderLobby(session);

    } catch (error) {
      showError(error.message || 'No se ha podido entrar en la partida.');
    } finally {
      busy = false;
    }
  }

  document.addEventListener('click', function (e) {
    var nav = e.target.closest('[data-nav]');

    if (nav) {
      go(nav.getAttribute('data-nav'));
      return;
    }

    var s = e.target.closest('[data-start]');
    if (!s || s.disabled) return;

    var action = s.getAttribute('data-start');

    if (action === 'create-form') showForm('create');
    else if (action === 'join-form') showForm('join');
    else if (action === 'home') welcomeHome();
    else if (action === 'leave') leaveGame();
    else if (action === 'enter') showApp();
    else if (action === 'intro-ok') startPreparation(JRPG.store.get(SESSION));
    else if (action === 'begin-adventure') startAdventure();
    else if (action === 'create') createGame();
    else if (action === 'join') joinGame();
  });

  welcomeHome();

  return {
    go: go,
    badge: badge
  };
})();
