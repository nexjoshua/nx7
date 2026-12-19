/* nx7 sign-in (Supabase + Google + Facebook), shared by login.html, signup.html and app.html.
 *
 * Use the SAME Supabase project as Ainexbot so one Google account works on both:
 *   Supabase > Project settings > API Keys: the Project URL and the publishable key go below.
 *   Supabase > Authentication > URL configuration: add https://YOUR-NX7-DOMAIN/app.html to Redirect URLs.
 *   Supabase > Authentication > Providers: turn on Google and Facebook (see README, "Sign in with Google and Facebook").
 *   Run supabase/schema.sql once in the SQL editor.
 * While url/anonKey are empty, the pages run in demo mode (no real accounts).
 */
window.NX7_AUTH_CONFIG = {
  url: "https://nowrqacpfeggidryuygl.supabase.co",
  anonKey: "sb_publishable_nGoF_PY8GLQsozB5QOqZew_KVxzCPPZ"   // publishable key: safe in the browser; row level security protects the data
};

(function () {
  var C = window.NX7_AUTH_CONFIG;
  var live = !!(C.url && C.anonKey && window.supabase && window.supabase.createClient);
  var sb = live ? window.supabase.createClient(C.url, C.anonKey) : null;
  var appUrl = function () { return new URL("app.html", location.href).href; };
  var demoUser = { id: "demo", email: "demo@nx7.app", name: "Demo User", avatar: "", provider: "google", demo: true };

  window.NX7Auth = {
    live: live,
    client: sb,
    // provider: "google" or "facebook"
    signIn: function (provider, plan) {
      try { if (plan) localStorage.setItem("nx7_plan_pick", plan); } catch (e) {}
      if (!live) { try { localStorage.setItem("nx7_demo", "1"); } catch (e) {} location.href = "app.html#overview"; return Promise.resolve(); }
      var opts = { redirectTo: appUrl() };
      if (provider === "facebook") opts.scopes = "email public_profile";
      return sb.auth.signInWithOAuth({ provider: provider, options: opts }).then(function (r) { if (r && r.error) throw r.error; return r; });
    },
    signInGoogle: function (plan) { return window.NX7Auth.signIn("google", plan); },
    signInFacebook: function (plan) { return window.NX7Auth.signIn("facebook", plan); },
    getUser: function () {
      if (!live) { var d = null; try { d = localStorage.getItem("nx7_demo"); } catch (e) {} return Promise.resolve(d ? demoUser : null); }
      return sb.auth.getSession().then(function (r) {
        var u = r.data && r.data.session && r.data.session.user;
        if (!u) return null;
        var m = u.user_metadata || {};
        return { id: u.id, email: u.email, name: m.full_name || m.name || u.email, avatar: m.avatar_url || m.picture || "", provider: (u.app_metadata && u.app_metadata.provider) || "" };
      });
    },
    signOut: function () {
      try { localStorage.removeItem("nx7_demo"); } catch (e) {}
      var go = function () { location.href = "login.html"; };
      return live ? sb.auth.signOut().then(go, go) : Promise.resolve(go());
    }
  };
})();
