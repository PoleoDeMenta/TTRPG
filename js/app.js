// Navegación entre pestañas y arranque.
window.JRPG = window.JRPG || {};
JRPG.app = (function () {
  var ui = JRPG.ui, KEY = 'jrpg-tab-v1', VISTAS = ['heroes', 'generador', 'batalla', 'datos'];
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
    if (v === 'datos') JRPG.datos.render();
    badge(); window.scrollTo(0, 0);
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-nav]'); if (b) go(b.getAttribute('data-nav'));
  });
  go(cur);
  return {go: go, badge: badge};
})();
