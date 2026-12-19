
// Conexión con Supabase
window.JRPG = window.JRPG || {};

(function () {
  var URL = 'https://dhzodmmfwrmnpgknrjxr.supabase.co';
  var KEY = 'sb_publishable_eiLVGO7EsBmo8IsPMoRBUw_ZzZ1L1sC';

  if (!window.supabase) {
    console.error('No se ha podido cargar Supabase.');
    return;
  }

  JRPG.supabase = window.supabase.createClient(URL, KEY);

  // Recuperar la sesión o crear una identidad anónima.
  JRPG.authReady = (async function () {
    var result = await JRPG.supabase.auth.getSession();

    if (result.error) throw result.error;

    if (!result.data.session) {
      result = await JRPG.supabase.auth.signInAnonymously();
      if (result.error) throw result.error;
    }

    console.log('Sesión preparada:', result.data.session.user.id);
    return result.data.session;
  })();

  console.log('Conexión con Supabase preparada.');
})();
