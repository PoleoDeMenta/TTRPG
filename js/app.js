// Menú de inicio, creación de partida y navegación. Un solo dispositivo, sin conexión a servidores.
window.JRPG = window.JRPG || {};

JRPG.app = (function () {
  var ui = JRPG.ui, H = JRPG.heroes;
  var TAB = 'jrpg-tab-v1';
  var META = 'jrpg-partida-v1';
  // Todo lo que forma una partida guardada.
  var CLAVES = [META, 'panel-heroes-v4', 'jrpg-mision-v1', 'jrpg-gen-v1',
    'jrpg-combate-v1', 'jrpg-bestiario-descubierto-v1', 'jrpg-aviso-v1', TAB];
  var VISTAS = ['heroes', 'generador', 'batalla', 'informacion'];
  var borrador = null; // partida que se está preparando

  function badge() {
    var b = ui.$('badge');
    if (b) b.textContent = JRPG.combate.resumen();
  }

  function go(v) {
    if (VISTAS.indexOf(v) < 0) v = 'heroes';
    JRPG.store.set(TAB, v);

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

  // ---- Pantallas previas al juego ----
  function pantalla(html, ancha) {
    var w = ui.$('welcome');
    ui.$('app-ui').hidden = true;
    ui.$('menu').hidden = true;
    w.hidden = false;
    w.className = 'card welcome' + (ancha ? ' wide' : '');
    w.innerHTML = html;
    window.scrollTo(0, 0);
  }

  function entrar(vista) {
    ui.$('welcome').hidden = true;
    ui.$('app-ui').hidden = false;
    ui.$('menu').hidden = false;
    go(vista);
  }

  function hayPartida() {
    return !!JRPG.store.get(META);
  }

  function cabecera(etiqueta, titulo, texto) {
    return '<div class="welcome-brand"><div class="label">' + etiqueta + '</div>' +
      '<h1>' + titulo + '</h1>' +
      (texto ? '<p class="muted">' + texto + '</p>' : '') + '</div>';
  }

  function resumenPartida() {
    if (!hayPartida()) return 'No hay ninguna partida guardada en este dispositivo.';
    var mision = JRPG.store.get('jrpg-mision-v1') || {};
    var gen = JRPG.store.get('jrpg-gen-v1') || {};
    return ui.esc(JRPG.misiones.get(mision.activeMissionId).nombre) +
      ' · casilla ' + (gen.casilla || 1) + '<br>' +
      H.list().map(function (h) {
        var c = H.cls(h.classId);
        return ui.esc(h.name) + (c ? ' (' + ui.esc(c.name) + ')' : '');
      }).join(', ');
  }

  function inicio() {
    var hay = hayPartida();
    pantalla(
      cabecera('AYUDA DE MESA', 'JRPG · Aventura', '') +
      '<button class="welcome-choice" data-start="resume"' + (hay ? '' : ' disabled') + '>' +
        '<b>Reanudar partida</b><span class="muted small">' + resumenPartida() + '</span></button>' +
      '<button class="welcome-choice" data-start="new">' +
        '<b>Nueva partida</b><span class="muted small">Elegir misión y crear el grupo.</span></button>' +
      '<div class="sub"><div class="label">Copia de seguridad</div>' +
        '<p class="muted small">La partida se guarda sola en este dispositivo. ' +
        'La copia sirve para recuperarla si se borran los datos del navegador o para pasarla a otro.</p>' +
        '<div class="acts">' +
          '<button class="btn" data-start="export"' + (hay ? '' : ' disabled') + '>Guardar copia</button>' +
          '<button class="btn" data-start="import">Cargar copia</button>' +
        '</div>' +
        '<input type="file" id="copia" accept=".json,application/json" hidden>' +
      '</div>'
    );
  }

  function elegirMision() {
    var misiones = JRPG.misiones.lista().filter(function (m) {
      return m.tipo === 'principal';
    });

    pantalla(
      cabecera('NUEVA PARTIDA · 1 de 2', 'Elige misión',
        hayPartida() ? 'Al comenzar la aventura se sustituirá la partida guardada.' : '') +
      misiones.map(function (m) {
        return '<button class="welcome-choice" data-start="mission" data-id="' + ui.esc(m.id) + '">' +
          '<b>' + ui.esc(m.nombre) + '</b>' +
          (m.descripcion ? '<span class="muted small">' + ui.esc(m.descripcion) + '</span>' : '') +
          '<span class="small">' + (m.limite ? 'Límite: casilla ' + m.limite : 'Sin límite definido') + '</span>' +
          '</button>';
      }).join('') +
      '<div class="acts"><button class="btn" data-start="home">Volver</button></div>'
    );
  }

  function clasesIniciales() {
    return DB.classes.filter(function (c) { return c.lvl === 1; });
  }

  function fichaClase(id) {
    var c = H.cls(id);
    function tile(k, v, s) {
      return '<div class="tile"><span class="k">' + k + '</span><span class="v">' + v +
        '</span><span class="s">' + s + '</span></div>';
    }
    return '<div class="grid4">' +
        tile('ATQ', c.atq, c.dA + ' dados') + tile('DEF', c.def, c.dD + ' dados') +
        tile('MAG', c.mag, c.dM + ' dados') + tile('RES', c.res, c.dR + ' dados') +
      '</div>' +
      '<div class="chips">' +
        '<span class="chip">PS ' + c.hp + '</span>' +
        '<span class="chip">Fase: ' + H.PHASES[c.phase - 1] + '</span>' +
        '<span class="chip">Movimiento ' + H.MOVE[c.phase - 1] + '</span>' +
      '</div>' +
      '<div class="small">' + H.passiveHtml(c.passive) + '</div>';
  }

  function prepararGrupo() {
    var clases = clasesIniciales();

    pantalla(
      cabecera('NUEVA PARTIDA · 2 de 2', 'Héroes y jugadores',
        ui.esc(JRPG.misiones.get(borrador.mision).nombre)) +
      '<div class="setup-heroes">' +
      borrador.heroes.map(function (h, i) {
        return '<div class="sub setup-hero">' +
          '<div class="label">Héroe ' + (i + 1) + '</div>' +
          '<div class="field"><label class="label" for="n' + i + '">Nombre del héroe</label>' +
            '<input id="n' + i + '" data-hero="' + i + '" data-field="name" maxlength="20" autocomplete="off" ' +
            'placeholder="Héroe ' + (i + 1) + '" value="' + ui.esc(h.name) + '"></div>' +
          '<div class="field"><label class="label" for="p' + i + '">Jugador</label>' +
            '<input id="p' + i + '" data-hero="' + i + '" data-field="player" maxlength="30" autocomplete="off" ' +
            'placeholder="¿Quién lo controla?" value="' + ui.esc(h.player) + '"></div>' +
          '<div class="field"><label class="label" for="c' + i + '">Clase inicial</label>' +
            '<select id="c' + i + '" data-hero="' + i + '" data-field="classId">' +
            clases.map(function (c) {
              return '<option value="' + c.id + '"' + (c.id === h.classId ? ' selected' : '') + '>' +
                ui.esc(c.name) + '</option>';
            }).join('') +
          '</select></div>' +
          '<div class="sub" id="ficha' + i + '">' + fichaClase(h.classId) + '</div>' +
        '</div>';
      }).join('') +
      '</div>' +
      '<div class="acts"><button class="btn" data-start="new">Volver</button>' +
      '<button class="btn gold" data-start="intro">Continuar</button></div>',
      true
    );
  }

  function mostrarIntro() {
    var m = JRPG.misiones.get(borrador.mision);

    function bloque(titulo, texto) {
      return texto
        ? '<div class="sub"><div class="label">' + titulo + '</div>' +
          '<p style="white-space:pre-line">' + ui.esc(texto) + '</p></div>'
        : '';
    }

    pantalla(
      cabecera('VUESTRA AVENTURA', ui.esc(m.nombre), '') +
      bloque('Historia', m.introduccion || m.descripcion) +
      bloque('Objetivo', m.objetivo) +
      (m.objetosIniciales
        ? '<div class="sub"><div class="label">Equipo disponible</div>' +
          ui.equipo(m.objetosIniciales) + '</div>'
        : '') +
      bloque('Límite del reloj', m.limite ? 'Casilla ' + m.limite : '') +
      '<div class="acts"><button class="btn" data-start="group">Volver</button>' +
      '<button class="btn gold" data-start="begin">Comenzar aventura</button></div>'
    );
  }

  function comenzar() {
    H.nuevaPartida(borrador.heroes);
    JRPG.combate.nuevaPartida();
    JRPG.bestiario.nuevaPartida();
    JRPG.info.nuevaPartida(borrador.mision);
    JRPG.store.set(META, {creada: new Date().toISOString()});
    borrador = null;
    entrar('informacion');
  }

  function reanudar() {
    var vista = JRPG.store.get(TAB);
    JRPG.info.load();
    entrar(vista);
  }

  // ---- Copia de seguridad en archivo ----
  function exportar() {
    var datos = {};
    CLAVES.forEach(function (k) { datos[k] = JRPG.store.get(k); });

    var url = URL.createObjectURL(new Blob(
      [JSON.stringify({app: 'jrpg', version: 1, datos: datos})],
      {type: 'application/json'}
    ));
    var a = document.createElement('a');
    a.href = url;
    a.download = 'partida-jrpg-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function importar(archivo) {
    var lector = new FileReader();
    lector.onload = function () {
      var copia = null;
      try { copia = JSON.parse(lector.result); } catch (e) {}

      var heroes = copia && copia.datos && copia.datos['panel-heroes-v4'];
      if (!copia || copia.app !== 'jrpg' || !heroes || !heroes.heroes || !copia.datos[META]) {
        alert('Ese archivo no es una copia de partida válida.');
        return;
      }

      if (hayPartida() && !window.confirm('Se sustituirá la partida guardada. ¿Continuar?')) return;

      CLAVES.forEach(function (k) { JRPG.store.set(k, copia.datos[k]); });
      window.location.reload();
    };
    lector.readAsText(archivo);
  }

  // ---- Eventos ----
  function guardarCampo(e) {
    var el = e.target;
    if (!borrador || !el.getAttribute || !el.getAttribute('data-field')) return;
    var i = +el.getAttribute('data-hero'), campo = el.getAttribute('data-field');
    borrador.heroes[i][campo] = el.value;
    if (campo === 'classId') ui.$('ficha' + i).innerHTML = fichaClase(el.value);
  }

  document.addEventListener('input', guardarCampo);

  document.addEventListener('change', function (e) {
    if (e.target.id === 'copia') {
      if (e.target.files[0]) importar(e.target.files[0]);
      e.target.value = '';
      return;
    }
    guardarCampo(e);
  });

  document.addEventListener('click', function (e) {
    var nav = e.target.closest('[data-nav]');
    if (nav) {
      go(nav.getAttribute('data-nav'));
      return;
    }

    var s = e.target.closest('[data-start]');
    if (!s || s.disabled) return;

    var action = s.getAttribute('data-start');

    if (action === 'home') { borrador = null; inicio(); }
    else if (action === 'resume') reanudar();
    else if (action === 'new') elegirMision();
    else if (action === 'mission') {
      var clases = clasesIniciales();
      var anteriores = borrador ? borrador.heroes : null;
      borrador = {
        mision: s.getAttribute('data-id'),
        heroes: anteriores || [0, 1, 2, 3].map(function (i) {
          return {name: '', player: '', classId: clases[i % clases.length].id};
        })
      };
      prepararGrupo();
    }
    else if (action === 'group') prepararGrupo();
    else if (action === 'intro') mostrarIntro();
    else if (action === 'begin') comenzar();
    else if (action === 'export') exportar();
    else if (action === 'import') ui.$('copia').click();
  });

  inicio();

  return {
    go: go,
    badge: badge
  };
})();
