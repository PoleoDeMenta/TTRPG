
// Consulta de misiones, nodos y etapas del reloj.
window.JRPG = window.JRPG || {};
JRPG.misiones = {
  lista: function () { return DB.misiones; },

  get: function (id) {
    return DB.misiones.filter(function (m) {
      return m.id === id;
    })[0] || DB.misiones[0];
  },

  // Devuelve los nodos de una misión.
  nodos: function (idMision) {
    var m = this.get(idMision);
    return m && Array.isArray(m.nodos) ? m.nodos : [];
  },

  // Devuelve un nodo concreto por su número.
  getNodo: function (idMision, numero) {
    var nodos = this.nodos(idMision);
    return nodos.filter(function (n) {
      return Number(n.nodo) === Number(numero);
    })[0] || null;
  },

  // Etapa (1-3) según la casilla del reloj.
  etapaPorCasilla: function (m, casilla) {
    for (var i = 0; i < m.etapas.length; i++) {
      if (casilla >= m.etapas[i][0] && casilla <= m.etapas[i][1]) {
        return i + 1;
      }
    }
    if (m.etapas.length && casilla > m.etapas[m.etapas.length - 1][1]) {
      return m.etapas.length;
    }
    return m.etapas.length ? 1 : null;
  },

  terreno: function (id) {
    return DB.terrenos.filter(function (t) {
      return t.id === id;
    })[0];
  },

  familia: function (id) {
    return DB.familias.filter(function (f) {
      return f.id === id;
    })[0];
  },

  // Enemigo de una familia y rango (o undefined).
  enemigo: function (fam, rango) {
    return DB.enemigos.filter(function (e) {
      return e.familia === fam && e.rango === rango;
    })[0];
  },

  completo: function (e) {
    return !!e && e.ps != null;
  }
};
