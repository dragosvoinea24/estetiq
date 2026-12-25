/*
  Client Supabase minimal, scris pentru ESTETIQ FIT v2.

  Folosește direct API-urile publice Auth + PostgREST, fără dependență CDN.
  Securitatea reală este server-side: Row Level Security în Supabase.
  Codul din browser doar transportă sesiunea utilizatorului și afișează
  datele pe care RLS le permite.
*/
(function () {
  "use strict";

  var config = window.ESTETIQ_CONFIG || {};
  var baseUrl = String(config.supabaseUrl || "").replace(/\/+$/, "");
  var publishableKey = String(config.supabasePublishableKey || "");
  var configured = Boolean(
    baseUrl &&
    publishableKey &&
    publishableKey.indexOf("REPLACE_WITH_") !== 0
  );
  var storageKey = "estetiq_fit_session_v2";

  function nowSeconds() {
    return Math.floor(Date.now() / 1000);
  }

  function readSession() {
    try {
      var raw = window.localStorage.getItem(storageKey);
      if (!raw) return null;
      var session = JSON.parse(raw);
      if (!session || !session.access_token || !session.refresh_token) return null;
      return session;
    } catch (error) {
      return null;
    }
  }

  function saveSession(session) {
    if (!session || !session.access_token) return null;
    var normalized = {
      access_token: session.access_token,
      refresh_token: session.refresh_token || "",
      token_type: session.token_type || "bearer",
      expires_at: session.expires_at || (nowSeconds() + Number(session.expires_in || 3600)),
      user: session.user || null
    };
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(normalized));
    } catch (error) {
      /* Sesiunea rămâne utilizabilă în pagina curentă chiar dacă stocarea e blocată. */
    }
    return normalized;
  }

  function clearSession() {
    try {
      window.localStorage.removeItem(storageKey);
    } catch (error) {
      /* Nimic de făcut: deconectarea locală este best-effort. */
    }
  }

  function assertConfigured() {
    if (!configured) {
      var error = new Error("Configurația publică Supabase nu este completată încă.");
      error.code = "ESTETIQ_NOT_CONFIGURED";
      throw error;
    }
  }

  async function parseResponse(response) {
    var text = await response.text();
    var data = null;
    if (text) {
      try {
        data = JSON.parse(text);
      } catch (error) {
        data = { message: text };
      }
    }
    if (!response.ok) {
      var message =
        (data && (data.msg || data.message || data.error_description || data.error)) ||
        "Cererea nu a putut fi finalizată.";
      var requestError = new Error(message);
      requestError.status = response.status;
      requestError.data = data;
      throw requestError;
    }
    return data;
  }

  async function request(path, options) {
    assertConfigured();
    var opts = options || {};
    var headers = Object.assign(
      {
        apikey: publishableKey,
        "Content-Type": "application/json"
      },
      opts.headers || {}
    );

    var response = await window.fetch(baseUrl + path, {
      method: opts.method || "GET",
      headers: headers,
      body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
      credentials: "omit",
      referrerPolicy: "no-referrer"
    });
    return parseResponse(response);
  }

  function authHeaders(session) {
    return {
      Authorization: "Bearer " + (session && session.access_token ? session.access_token : publishableKey)
    };
  }

  function redirectUrl(page) {
    var origin = window.location.origin;
    if (!origin || origin === "null") return undefined;
    return origin + "/" + page;
  }

  async function refreshSession(session) {
    if (!session || !session.refresh_token) return null;
    var data = await request("/auth/v1/token?grant_type=refresh_token", {
      method: "POST",
      body: { refresh_token: session.refresh_token }
    });
    return saveSession(data);
  }

  async function getSession() {
    var session = readSession();
    if (!session) return null;
    if (session.expires_at && session.expires_at <= nowSeconds() + 30) {
      try {
        return await refreshSession(session);
      } catch (error) {
        clearSession();
        return null;
      }
    }
    return session;
  }

  async function getUser(session) {
    var active = session || (await getSession());
    if (!active) return null;
    try {
      return await request("/auth/v1/user", {
        headers: authHeaders(active)
      });
    } catch (error) {
      if (error.status === 401) clearSession();
      throw error;
    }
  }

  async function signIn(email, password) {
    var data = await request("/auth/v1/token?grant_type=password", {
      method: "POST",
      body: { email: email, password: password }
    });
    return saveSession(data);
  }

  async function signUp(email, password, fullName) {
    var payload = {
      email: email,
      password: password,
      data: fullName ? { full_name: fullName } : {}
    };
    var emailRedirectTo = redirectUrl("login.html");
    var path = "/auth/v1/signup" + (emailRedirectTo ? "?redirect_to=" + encodeURIComponent(emailRedirectTo) : "");
    var data = await request(path, { method: "POST", body: payload });
    if (data && data.access_token) saveSession(data);
    return data;
  }

  async function requestPasswordReset(email) {
    var redirectTo = redirectUrl("login.html");
    var path = "/auth/v1/recover" + (redirectTo ? "?redirect_to=" + encodeURIComponent(redirectTo) : "");
    return request(path, { method: "POST", body: { email: email } });
  }

  async function updatePassword(accessToken, password) {
    return request("/auth/v1/user", {
      method: "PUT",
      headers: { Authorization: "Bearer " + accessToken },
      body: { password: password }
    });
  }

  async function signOut() {
    var session = readSession();
    clearSession();
    if (!configured || !session || !session.access_token) return;
    try {
      await request("/auth/v1/logout", {
        method: "POST",
        headers: authHeaders(session)
      });
    } catch (error) {
      /* Sesiunea locală a fost deja ștearsă. */
    }
  }

  async function restSelect(table, query, session) {
    var active = session || (await getSession());
    return request("/rest/v1/" + table + "?" + query, {
      headers: Object.assign(authHeaders(active), {
        Accept: "application/json"
      })
    });
  }

  async function getOwnProfile(session) {
    var active = session || (await getSession());
    if (!active) return null;
    var user = active.user && active.user.id ? active.user : await getUser(active);
    if (!user || !user.id) return null;
    var rows = await restSelect(
      "profiles",
      "select=id,full_name,username,avatar_url,role,plan_level&id=eq." + encodeURIComponent(user.id) + "&limit=1",
      active
    );
    return Array.isArray(rows) && rows.length ? rows[0] : null;
  }

  async function updateOwnProfile(session, values) {
    var active = session || (await getSession());
    if (!active) throw new Error("Trebuie să fii autentificat.");
    var user = active.user && active.user.id ? active.user : await getUser(active);
    var allowed = {};
    ["full_name", "username", "avatar_url"].forEach(function (field) {
      if (Object.prototype.hasOwnProperty.call(values, field)) {
        allowed[field] = values[field] || null;
      }
    });
    return request("/rest/v1/profiles?id=eq." + encodeURIComponent(user.id), {
      method: "PATCH",
      headers: Object.assign(authHeaders(active), {
        Prefer: "return=representation"
      }),
      body: allowed
    });
  }

  async function sendMessage(subject, body) {
    var session = await getSession();
    if (!session) throw new Error("Trebuie să fii autentificat.");
    var user = session.user && session.user.id ? session.user : await getUser(session);
    return request("/rest/v1/messages", {
      method: "POST",
      headers: Object.assign(authHeaders(session), { Prefer: "return=representation" }),
      body: { user_id: user.id, email: user.email, subject: subject || "Mesaj ESTETIQ FIT", body: body }
    });
  }

  async function getOwnMessages() {
    var session = await getSession();
    if (!session) return [];
    return restSelect("messages", "select=id,subject,body,status,created_at&order=created_at.desc&limit=20", session);
  }

  window.EstetiqSupabase = Object.freeze({
    isConfigured: function () { return configured; },
    getSession: getSession,
    getUser: getUser,
    signIn: signIn,
    signUp: signUp,
    requestPasswordReset: requestPasswordReset,
    updatePassword: updatePassword,
    signOut: signOut,
    sendMessage: sendMessage,
    getOwnMessages: getOwnMessages,
    restSelect: restSelect,
    getOwnProfile: getOwnProfile,
    updateOwnProfile: updateOwnProfile,
    saveSession: saveSession,
    clearSession: clearSession
  });
})();
