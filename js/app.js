// Navegación, inicio de sesión y arranque.
window.JRPG = window.JRPG || {};
JRPG.app = (function () {
  var ui = JRPG.ui, KEY = 'jrpg-tab-v1', SESSION = 'jrpg-session-v1';
  var VISTAS = ['heroes', 'generador', 'batalla', 'bestiario'];
  var cur = JRPG.store.get(KEY);
  if (VISTAS.indexOf(cur) < 0) cur = 'heroes';
  function badge() { var b = ui.$('badge'); if (b) b.textContent = JRPG.combate.resumen(); }
  function go(v) {
    cur = v; JRPG.store.set(KEY, v);
    VISTAS.forEach(function (n) { ui.$('vista-' + n).hidden = n !== v; });
    Array.prototype.forEach.call(document.querySelectorAll('[data-nav]'), function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-nav') === v)); });
    if (v === 'heroes') JRPG.heroes.render();
    if (v === 'generador') JRPG.encuentros.render();
    if (v === 'batalla') JRPG.combate.render();
    if (v === 'bestiario') JRPG.bestiario.render();
    badge(); window.scrollTo(0, 0);
  }
  function showApp() { ui.$('welcome').hidden = true; ui.$('app-ui').hidden = false; go(cur); }
  function welcomeHome() {
    var has = !!(JRPG.store.get(SESSION) || JRPG.heroes.hadSaved);
    ui.$('app-ui').hidden = true; ui.$('welcome').hidden = false;
    ui.$('welcome').innerHTML = '<div class="welcome-brand"><div class="label">AYUDA DE MESA</div><h1>JRPG · Aventura</h1><p class="muted">Prepara tu grupo y continúa tu aventura.</p></div>' +
      (has ? '<button class="welcome-choice" data-start="continue"><b>Continuar última sesión</b><span class="muted small">Recuperar héroes, misión, progreso y combate guardados.</span></button>' : '') +
      '<button class="welcome-choice" data-start="setup"><b>Nueva partida</b><span class="muted small">Elegir misión y clases iniciales de los cuatro héroes.</span></button>';
  }
  function setup() {
    var missions = JRPG.misiones.lista(), classes = DB.classes.filter(function (c) { return c.lvl === 1; });
    var defaults = ['guerrero','mago','picaro','monje'];
    var h = '<div class="welcome-brand"><div class="label">NUEVA AVENTURA</div><h1>Preparar partida</h1><p class="muted">Selecciona la misión y la clase inicial de cada héroe.</p></div>' +
      '<div class="field"><label class="label" for="new-mission">Misión</label><select id="new-mission">' + missions.map(function (m) { return '<option value="' + ui.esc(m.id) + '">' + ui.esc(m.nombre) + '</option>'; }).join('') + '</select></div>' +
      '<div class="setup-heroes">' + [0,1,2,3].map(function (i) { return '<div class="field"><label class="label" for="new-class-' + i + '">Héroe ' + (i+1) + ' · Clase inicial</label><select id="new-class-' + i + '">' + classes.map(function (c) { return '<option value="' + ui.esc(c.id) + '"' + (c.id === defaults[i] ? ' selected' : '') + '>' + ui.esc(c.name) + '</option>'; }).join('') + '</select></div>'; }).join('') + '</div>' +
      '<div class="sub small">La nueva partida sustituirá los datos de la sesión anterior en este navegador. El bestiario descubierto se conservará.</div>' +
      '<div class="acts"><button class="btn" data-start="back">Volver</button><button class="btn gold" data-start="create">Crear partida</button></div>';
    ui.$('welcome').innerHTML = h;
  }
  function create() {
    var mission = ui.$('new-mission').value;
    var ids = [0,1,2,3].map(function (i) { return ui.$('new-class-' + i).value; });
    if ((JRPG.store.get(SESSION) || JRPG.heroes.hadSaved) && !window.confirm('¿Crear una nueva partida? Se sustituirá la sesión guardada.')) return;
    JRPG.heroes.nuevaPartida(ids);
    JRPG.encuentros.nuevaPartida(mission);
    JRPG.combate.nuevaPartida();
    JRPG.store.set(SESSION, {created: new Date().toISOString(), mission: mission});
    cur = 'heroes'; showApp();
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-nav]'); if (b) { go(b.getAttribute('data-nav')); return; }
    var s = e.target.closest('[data-start]'); if (!s) return;
    var a = s.getAttribute('data-start');
    if (a === 'continue') showApp();
    else if (a === 'setup') setup();
    else if (a === 'back') welcomeHome();
    else if (a === 'create') create();
  });
  welcomeHome();
  return {go: go, badge: badge};
})();
