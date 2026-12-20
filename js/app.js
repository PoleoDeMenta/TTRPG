
// Navegación, inicio de sesión y gestión de partidas.
window.JRPG = window.JRPG || {};

JRPG.app = (function () {
  var ui = JRPG.ui;
  var KEY = 'jrpg-tab-v1';
  var SESSION = 'jrpg-session-v1';
  var VISTAS = ['heroes', 'generador', 'batalla', 'informacion'];
  var busy = false;

  var cur = JRPG.store.get(KEY);
  if (VISTAS.indexOf(cur) < 0) cur = 'heroes';

  function badge() {
    var b = ui.$('badge');
    if (b) b.textContent = JRPG.combate.resumen();
  }

  function go(v) {
    if (VISTAS.indexOf(v) < 0) v = 'heroes';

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

  function showApp() {
    var session = JRPG.store.get(SESSION);

    ui.$('welcome').hidden = true;
    ui.$('app-ui').hidden = false;

    document.querySelectorAll('[data-nav]').forEach(function (b) {
      var view = b.getAttribute('data-nav');
      b.hidden = session.role !== 'director' &&
        view !== 'heroes' && view !== 'informacion';
    });

    if (session.role !== 'director' &&
        cur !== 'heroes' && cur !== 'informacion') {
      cur = 'heroes';
    }

    JRPG.heroes.mount(session);
    JRPG.bestiario.mount(session);
    JRPG.combate.mount(session);
    JRPG.info.mount(session);

    go(cur);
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
        '<input id="player-name" maxlength="30" autocomplete="off" placeholder="¿Cómo te llamas en la partida?">' +
      '</div>' +

      '<div id="auth-error" class="muted small" style="color:var(--danger);margin-top:10px"></div>' +

      '<div class="acts">' +
        '<button class="btn" data-start="home">Volver</button>' +
        '<button class="btn gold" data-start="' + (creating ? 'create' : 'join') + '">' +
          (creating ? 'Crear partida' : 'Unirse') +
        '</button>' +
      '</div>';
  }

  function renderLobby(session) {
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
        '<button class="btn gold" data-start="enter">Entrar en la aventura</button>' +
      '</div>';

    JRPG.seleccion.mount(session, ui.$('selection-root'));
  }

  function showError(message) {
    var el = ui.$('auth-error');
    if (el) el.textContent = message;
  }

  async function createGame() {
    if (busy) return;

    var name = ui.$('player-name').value.trim();

    if (!name) {
      showError('Escribe tu nombre para continuar.');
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
    else if (action === 'create') createGame();
    else if (action === 'join') joinGame();
  });

  welcomeHome();

  return {
    go: go,
    badge: badge
  };
})();
