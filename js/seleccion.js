
// Selección y reserva compartida de héroes.
window.JRPG = window.JRPG || {};

JRPG.seleccion = (function () {
  var supabase = JRPG.supabase;
  var root = null;
  var session = null;
  var channel = null;
  var busy = false;
  var onStatus = null;

  function esc(value) {
    return JRPG.ui.esc(value);
  }

  function notifyStatus(complete) {
    if (typeof onStatus === 'function') {
      onStatus(complete);
    }
  }

  function renderMessage(message) {
    if (root) {
      root.innerHTML =
        '<section class="card">' +
          '<p class="muted">' + esc(message) + '</p>' +
        '</section>';
    }

    notifyStatus(false);
  }

  async function load() {
    if (!root || !session) return;

    try {
      var results = await Promise.all([
        supabase
          .from('jrpg_heroes')
          .select('hero_key, display_name, assigned_player_id, hero_data')
          .eq('game_id', session.gameId)
          .order('hero_key'),

        supabase
          .from('jrpg_players')
          .select('id, display_name, role')
          .eq('game_id', session.gameId)
      ]);

      if (results[0].error) throw results[0].error;
      if (results[1].error) throw results[1].error;

      draw(results[0].data || [], results[1].data || []);

    } catch (error) {
      renderMessage(error.message || 'No se han podido cargar los héroes.');
    }
  }

  function draw(heroes, players) {
    if (!root) return;

    var playerMap = {};

    players.forEach(function (player) {
      playerMap[player.id] = player;
    });

    var complete = heroes.length === 4 &&
      heroes.every(function (hero) {
        return !!hero.assigned_player_id;
      });

    var html =
      '<section class="card">' +
        '<div>' +
          '<div class="label">PREPARACIÓN DE PARTIDA</div>' +
          '<h2>Selección de héroes</h2>' +
          '<p class="muted small">Cada jugador puede elegir uno o varios héroes.</p>' +
          '<p class="muted small">' +
            (complete
              ? 'Los cuatro héroes están seleccionados.'
              : 'Hay ' + heroes.filter(function (hero) {
                  return !!hero.assigned_player_id;
                }).length + ' de 4 héroes seleccionados.') +
          '</p>' +
        '</div>';

    heroes.forEach(function (hero) {
      var owner = hero.assigned_player_id
        ? playerMap[hero.assigned_player_id]
        : null;

      var mine = hero.assigned_player_id === session.playerId;
      var free = !hero.assigned_player_id;

      var heroName = hero.hero_data && hero.hero_data.name
        ? hero.hero_data.name
        : hero.display_name;

      var classId = hero.hero_data && hero.hero_data.classId
        ? hero.hero_data.classId
        : null;

      var heroClass = classId && window.DB && Array.isArray(window.DB.classes)
        ? window.DB.classes.filter(function (c) {
            return c.id === classId;
          })[0]
        : null;

      var className = heroClass ? heroClass.name : 'Sin clase';

      html +=
        '<div class="item">' +
          '<div class="body">' +
            '<div class="t">' + esc(hero.hero_key) + ' · ' +
              esc(heroName) + ' · ' + esc(className) + '</div>' +
            '<div class="muted small">' +
              (free
                ? 'Disponible'
                : 'Controlado por ' + esc(owner ? owner.display_name : 'otro jugador')) +
            '</div>' +
          '</div>';

      if (mine) {
        html +=
          '<button class="btn" data-hero-action="release" data-hero="' +
          esc(hero.hero_key) + '"' + (busy ? ' disabled' : '') +
          '>Liberar</button>';

      } else if (free) {
        html +=
          '<button class="btn gold" data-hero-action="claim" data-hero="' +
          esc(hero.hero_key) + '"' + (busy ? ' disabled' : '') +
          '>Elegir</button>';

      } else {
        html += '<span class="chip">Ocupado</span>';
      }

      html += '</div>';
    });

    html +=
        '<div id="selection-error" class="muted small" ' +
        'style="color:var(--danger)"></div>' +
      '</section>';

    root.innerHTML = html;

    notifyStatus(complete);
  }

  async function act(action, heroKey) {
    if (busy) return;

    busy = true;
    await load();

    var buttons = root.querySelectorAll('[data-hero-action]');

    buttons.forEach(function (button) {
      button.disabled = true;
    });

    try {
      var result = await supabase.rpc(
        action === 'claim' ? 'jrpg_claim_hero' : 'jrpg_release_hero',
        {
          p_game_id: session.gameId,
          p_hero_key: heroKey
        }
      );

      if (result.error) throw result.error;

      await load();

    } catch (error) {
      await load();

      var message = root.querySelector('#selection-error');

      if (message) {
        message.textContent =
          error.message || 'No se ha podido realizar la operación.';
      }

    } finally {
      busy = false;
      await load();
    }
  }

  function mount(currentSession, container, statusCallback) {
    session = currentSession;
    root = container;
    onStatus = statusCallback || null;

    notifyStatus(false);

    if (channel) {
      supabase.removeChannel(channel);
      channel = null;
    }

    load();

    channel = supabase
      .channel('jrpg-selection-' + session.gameId)

      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'jrpg_heroes',
        filter: 'game_id=eq.' + session.gameId
      }, function (payload) {
        console.log('Cambio recibido en héroes:', payload);
        load();
      })

      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'jrpg_players',
        filter: 'game_id=eq.' + session.gameId
      }, function (payload) {
        console.log('Cambio recibido en jugadores:', payload);
        load();
      })

      .subscribe(function (status, error) {
        console.log('Realtime selección:', status, error || '');
      });
  }

  document.addEventListener('click', function (event) {
    var button = event.target.closest('[data-hero-action]');

    if (!button || button.disabled || !root || !root.contains(button)) {
      return;
    }

    act(
      button.getAttribute('data-hero-action'),
      button.getAttribute('data-hero')
    );
  });

  return {
    mount: mount,
    refresh: load
  };
})();
