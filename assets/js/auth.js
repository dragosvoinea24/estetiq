(function () {
  "use strict";

  var client = window.EstetiqSupabase;
  var statusBox = document.getElementById("auth-status");
  var configNotice = document.getElementById("config-notice");

  function showStatus(message, type) {
    if (!statusBox) return;
    statusBox.textContent = message;
    statusBox.className = "status show" + (type ? " " + type : "");
  }

  function clearStatus() {
    if (!statusBox) return;
    statusBox.textContent = "";
    statusBox.className = "status";
  }

  function friendlyError(error) {
    var message = String((error && error.message) || "");
    var lower = message.toLowerCase();
    if (error && error.code === "ESTETIQ_NOT_CONFIGURED") {
      return "Configurația publică Supabase trebuie completată înainte de publicare. Conturile nu pot fi folosite încă în această versiune locală.";
    }
    if (lower.indexOf("invalid login credentials") !== -1) {
      return "Emailul sau parola nu sunt corecte. Verifică datele și încearcă din nou.";
    }
    if (lower.indexOf("email not confirmed") !== -1) {
      return "Adresa de email nu este confirmată încă. Deschide emailul de confirmare și urmează linkul.";
    }
    if (lower.indexOf("user already registered") !== -1 || lower.indexOf("already registered") !== -1) {
      return "Există deja un cont cu acest email. Autentifică-te sau resetează parola.";
    }
    if (lower.indexOf("password") !== -1 && (lower.indexOf("least") !== -1 || lower.indexOf("short") !== -1 || lower.indexOf("weak") !== -1)) {
      return "Parola trebuie să aibă minim 8 caractere și să nu fie ușor de ghicit.";
    }
    if (lower.indexOf("rate limit") !== -1 || (error && error.status === 429)) {
      return "Au fost prea multe încercări într-un timp scurt. Așteaptă puțin și încearcă din nou.";
    }
    if (lower.indexOf("failed to fetch") !== -1 || lower.indexOf("network") !== -1) {
      return "Conexiunea a eșuat. Verifică internetul și încearcă din nou.";
    }
    return "Ceva nu a funcționat. Verifică datele introduse și încearcă din nou.";
  }

  function setBusy(form, busy) {
    if (!form) return;
    form.querySelectorAll("button, input").forEach(function (element) {
      element.disabled = busy;
    });
    form.setAttribute("aria-busy", String(busy));
  }

  function validEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  }

  document.querySelectorAll("[data-toggle-password]").forEach(function (button) {
    button.addEventListener("click", function () {
      var input = document.getElementById(button.getAttribute("data-toggle-password"));
      if (!input) return;
      var showing = input.type === "text";
      input.type = showing ? "password" : "text";
      button.textContent = showing ? "Arată" : "Ascunde";
      button.setAttribute("aria-label", showing ? "Arată parola" : "Ascunde parola");
      input.focus();
    });
  });

  if (configNotice && client && !client.isConfigured()) {
    configNotice.hidden = false;
  }

  var loginForm = document.getElementById("login-form");
  if (loginForm) {
    loginForm.addEventListener("submit", async function (event) {
      event.preventDefault();
      clearStatus();
      var email = document.getElementById("login-email").value.trim().toLowerCase();
      var password = document.getElementById("login-password").value;
      if (!validEmail(email)) {
        showStatus("Introdu o adresă de email validă.", "error");
        return;
      }
      if (password.length < 8) {
        showStatus("Parola trebuie să aibă minim 8 caractere.", "error");
        return;
      }
      setBusy(loginForm, true);
      try {
        await client.signIn(email, password);
        showStatus("Autentificare reușită. Te ducem la dashboard…", "success");
        window.location.assign("dashboard.html");
      } catch (error) {
        showStatus(friendlyError(error), "error");
      } finally {
        setBusy(loginForm, false);
      }
    });
  }

  var resetForm = document.getElementById("reset-form");
  if (resetForm) {
    resetForm.addEventListener("submit", async function (event) {
      event.preventDefault();
      clearStatus();
      var email = document.getElementById("reset-email").value.trim().toLowerCase();
      if (!validEmail(email)) {
        showStatus("Introdu o adresă de email validă.", "error");
        return;
      }
      setBusy(resetForm, true);
      try {
        await client.requestPasswordReset(email);
        showStatus("Dacă există un cont cu acest email, linkul de resetare a fost trimis. Verifică și folderul Spam.", "success");
        resetForm.reset();
      } catch (error) {
        showStatus(friendlyError(error), "error");
      } finally {
        setBusy(resetForm, false);
      }
    });
  }

  var recoveryToken = null;
  var newPasswordForm = document.getElementById("new-password-form");
  if (newPasswordForm && window.location.hash) {
    var hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    if (hash.get("type") === "recovery" && hash.get("access_token")) {
      recoveryToken = hash.get("access_token");
      newPasswordForm.classList.remove("hidden");
      showStatus("Linkul de resetare este valid. Alege o parolă nouă mai jos.", "success");
      window.history.replaceState(null, document.title, window.location.pathname + window.location.search);
      var newPasswordInput = document.getElementById("new-password");
      if (newPasswordInput) newPasswordInput.focus();
    } else if (hash.get("error_description")) {
      showStatus("Linkul de confirmare sau resetare nu mai este valid. Cere un link nou.", "error");
      window.history.replaceState(null, document.title, window.location.pathname + window.location.search);
    }
  }

  if (newPasswordForm) {
    newPasswordForm.addEventListener("submit", async function (event) {
      event.preventDefault();
      clearStatus();
      var password = document.getElementById("new-password").value;
      if (!recoveryToken) {
        showStatus("Linkul de resetare lipsește sau a expirat. Cere un link nou.", "error");
        return;
      }
      if (password.length < 8) {
        showStatus("Parola nouă trebuie să aibă minim 8 caractere.", "error");
        return;
      }
      setBusy(newPasswordForm, true);
      try {
        await client.updatePassword(recoveryToken, password);
        recoveryToken = null;
        newPasswordForm.reset();
        newPasswordForm.classList.add("hidden");
        showStatus("Parola a fost schimbată. Autentifică-te cu parola nouă.", "success");
      } catch (error) {
        showStatus(friendlyError(error), "error");
      } finally {
        setBusy(newPasswordForm, false);
      }
    });
  }

  var signupForm = document.getElementById("signup-form");
  if (signupForm) {
    signupForm.addEventListener("submit", async function (event) {
      event.preventDefault();
      clearStatus();
      var fullName = document.getElementById("signup-name").value.trim();
      var email = document.getElementById("signup-email").value.trim().toLowerCase();
      var password = document.getElementById("signup-password").value;
      if (!validEmail(email)) {
        showStatus("Introdu o adresă de email validă.", "error");
        return;
      }
      if (password.length < 8) {
        showStatus("Parola trebuie să aibă minim 8 caractere.", "error");
        return;
      }
      setBusy(signupForm, true);
      try {
        var result = await client.signUp(email, password, fullName);
        signupForm.reset();
        if (result && result.access_token) {
          showStatus("Cont creat. Te ducem la dashboard…", "success");
          window.location.assign("dashboard.html");
        } else {
          showStatus("Contul a fost creat. Verifică emailul și confirmă adresa înainte de autentificare.", "success");
        }
      } catch (error) {
        showStatus(friendlyError(error), "error");
      } finally {
        setBusy(signupForm, false);
      }
    });
  }

  var profilePanel = document.getElementById("profile-panel");
  var profileForm = document.getElementById("profile-form");
  var logoutButton = document.getElementById("logout-button");

  async function loadProfile() {
    if (!profilePanel || !client || !client.isConfigured()) return;
    try {
      var session = await client.getSession();
      if (!session) return;
      var user = await client.getUser(session);
      var profile = await client.getOwnProfile(session);
      profilePanel.classList.remove("hidden");
      var emailLine = document.getElementById("profile-email");
      if (emailLine) emailLine.textContent = "Autentificat ca " + (user.email || "utilizator ESTETIQ FIT") + ".";
      if (profile) {
        document.getElementById("profile-name").value = profile.full_name || "";
        document.getElementById("profile-username").value = profile.username || "";
        document.getElementById("profile-avatar").value = profile.avatar_url || "";
      }
    } catch (error) {
      showStatus(friendlyError(error), "error");
    }
  }

  if (profileForm) {
    profileForm.addEventListener("submit", async function (event) {
      event.preventDefault();
      clearStatus();
      var username = document.getElementById("profile-username").value.trim();
      var avatarUrl = document.getElementById("profile-avatar").value.trim();
      if (username && !/^[A-Za-z0-9_.-]+$/.test(username)) {
        showStatus("Numele de utilizator poate conține doar litere, cifre, punct, cratimă sau underscore.", "error");
        return;
      }
      if (avatarUrl && !/^https:\/\//i.test(avatarUrl)) {
        showStatus("Fotografia de profil trebuie să fie un URL HTTPS valid.", "error");
        return;
      }
      setBusy(profileForm, true);
      try {
        var updated = await client.updateOwnProfile(null, {
          full_name: document.getElementById("profile-name").value.trim(),
          username: username,
          avatar_url: avatarUrl
        });
        if (Array.isArray(updated) && updated.length === 0) {
          showStatus("Contul există, dar rândul de profil lipsește încă. Administratorul trebuie să verifice triggerul de creare a profilului în Supabase.", "error");
          return;
        }
        showStatus("Profilul a fost salvat.", "success");
      } catch (error) {
        showStatus(friendlyError(error), "error");
      } finally {
        setBusy(profileForm, false);
      }
    });
  }

  if (logoutButton) {
    logoutButton.addEventListener("click", async function () {
      await client.signOut();
      window.location.assign("login.html");
    });
  }

  loadProfile();
})();
