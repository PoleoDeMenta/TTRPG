// Utilidades comunes: textos seguros, ventana de selección (hoja) y dado.
window.JRPG = window.JRPG || {};
JRPG.ui = (function () {
  var cb = null, cbCancel = null;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function d10() { return Math.floor(Math.random() * 10) + 1; }
  function $(id) { return document.getElementById(id); }

  // Equipo en bloques: cada línea del CSV «Título: objetos» es un bloque.
  function equipo(texto) {
    return String(texto || '').split(/\r?\n/).filter(function (l) { return l.trim(); }).map(function (l) {
      var p = l.indexOf(':');
      if (p < 0) return '<p>' + esc(l.trim()) + '</p>';
      return '<p><b>' + esc(l.slice(0, p).trim()) + '</b><br>' + esc(l.slice(p + 1).trim()) + '</p>';
    }).join('');
  }

  // opts: [{id,t,s,cur,dis}] o [{head:'Título de grupo'}]
  function openSheet(cfg) {
    cb = cfg.onPick; cbCancel = cfg.onCancel || null;
    var h = '<div class="row" style="align-items:center"><h2>' + esc(cfg.title) + '</h2><button class="btn" data-ui="close">' + esc(cfg.closeText || 'Cancelar') + '</button></div>' +
      (cfg.hint ? '<div class="muted small">' + esc(cfg.hint) + '</div>' : '') +
      cfg.opts.map(function (o) {
        if (o.head) return '<div class="label" style="padding-top:8px">' + esc(o.head) + '</div>';
        return '<button class="opt" data-ui="pick" data-id="' + esc(o.id) + '"' + (o.cur ? ' aria-current="true"' : '') + (o.dis ? ' disabled' : '') + '>' +
          '<span class="t">' + esc(o.t) + '</span>' + (o.s ? '<span class="muted small">' + esc(o.s) + '</span>' : '') + '</button>';
      }).join('');
    $('sheetG-panel').innerHTML = h;
    $('sheetG').hidden = false;
    var f = $('sheetG-panel').querySelector('.opt:not([disabled])'); if (f) f.focus();
  }
  function closeSheet(notifyCancel) { var cancel = cbCancel; cb = null; cbCancel = null; $('sheetG').hidden = true; if (notifyCancel && cancel) cancel(); }

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-ui]');
    if (b && !b.disabled) {
      if (b.getAttribute('data-ui') === 'close') closeSheet(true);
      else if (b.getAttribute('data-ui') === 'pick') { var f = cb, id = b.getAttribute('data-id'); closeSheet(false); if (f) f(id); }
      return;
    }
    if (e.target === $('sheetG')) closeSheet(true);
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && cb) closeSheet(true); });

  function valores(str) { // '1-4, 6' -> [1,2,3,4,6]
    var out = [];
    String(str).split(',').forEach(function (p) {
      var m = p.trim().match(/^(\d+)(?:-(\d+))?$/); if (!m) return;
      var a = +m[1], b = m[2] ? +m[2] : a; for (var i = a; i <= b; i++) out.push(i);
    });
    return out;
  }
  return { valores: valores, equipo: equipo, esc: esc, d10: d10, $: $, openSheet: openSheet, closeSheet: closeSheet };
})();
