// Guardado en el dispositivo (localStorage). Si el navegador lo bloquea, la app sigue funcionando sin guardar.
window.JRPG = window.JRPG || {};
JRPG.store = {
  get: function (k) {
    try { var r = localStorage.getItem(k); return r ? JSON.parse(r) : null; } catch (e) { return null; }
  },
  set: function (k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {}
  },
  del: function (k) {
    try { localStorage.removeItem(k); } catch (e) {}
  }
};
