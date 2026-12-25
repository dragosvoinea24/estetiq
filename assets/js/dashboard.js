(function () {
  "use strict";

  var client = window.EstetiqSupabase;
  var statusBox = document.getElementById("dashboard-status");
  var configNotice = document.getElementById("config-notice");
  var profileName = document.getElementById("profile-name");
  var profileMeta = document.getElementById("profile-meta");
  var programsGrid = document.getElementById("programs-grid");
  var articlesGrid = document.getElementById("articles-grid");
  var logoutButton = document.getElementById("logout-button");
  var messagesGrid = document.getElementById("messages-grid");
  var messageForm = document.getElementById("message-form");

  function showStatus(message, type) {
    if (!statusBox) return;
    statusBox.textContent = message;
    statusBox.className = "status show" + (type ? " " + type : "");
  }

  function element(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function emptyCard(message) {
    return element("div", "empty", message);
  }

  function contentCard(item, kind) {
    var card = element("article", "content-card");
    var isPremium = Boolean(item.is_premium);
    var badge = element(
      "span",
      "badge" + (isPremium ? " premium" : ""),
      isPremium ? "Premium" : "Gratuit"
    );
    card.appendChild(badge);

    var title = item.title || item.name || (kind === "program" ? "Program ESTETIQ FIT" : "Articol ESTETIQ FIT");
    card.appendChild(element("h3", "", title));

    var description = item.description || item.excerpt || item.summary || item.category || "";
    if (description) {
      card.appendChild(element("p", "", description));
    } else {
      card.appendChild(element("p", "", kind === "program"
        ? "Program disponibil contului tău."
        : "Articol disponibil contului tău."));
    }

    if (item.category && description !== item.category) {
      var meta = element("p", "small", "Categorie: " + item.category);
      card.appendChild(meta);
    }
    return card;
  }

  function renderList(container, items, kind, emptyMessage) {
    container.replaceChildren();
    if (!Array.isArray(items) || items.length === 0) {
      container.appendChild(emptyCard(emptyMessage));
      return;
    }
    items.forEach(function (item) {
      container.appendChild(contentCard(item || {}, kind));
    });
  }

  async function selectWithFallback(table, queries, session) {
    var lastError = null;
    for (var i = 0; i < queries.length; i += 1) {
      try {
        return await client.restSelect(table, queries[i], session);
      } catch (error) {
        lastError = error;
        /* Dacă o coloană opțională lipsește din schemă, încercăm o selecție mai simplă. */
        if (!(error.status === 400 || error.status === 404)) throw error;
      }
    }
    throw lastError;
  }

  async function loadDashboard() {
    if (!client || !client.isConfigured()) {
      if (configNotice) configNotice.hidden = false;
      profileName.textContent = "Configurație incompletă";
      profileMeta.textContent = "Adaugă cheia publishable în assets/js/config.js înainte de publicare.";
      renderList(programsGrid, [], "program", "Programele vor apărea după completarea configurației publice Supabase.");
      renderList(articlesGrid, [], "article", "Articolele vor apărea după completarea configurației publice Supabase.");
      return;
    }

    var session = await client.getSession();
    if (!session) {
      window.location.replace("login.html");
      return;
    }

    try {
      var user = await client.getUser(session);
      var profile = null;
      try {
        profile = await client.getOwnProfile(session);
      } catch (error) {
        profile = null;
      }

      var displayName =
        (profile && (profile.full_name || profile.username)) ||
        (user && user.email) ||
        "Cont ESTETIQ FIT";
      profileName.textContent = displayName;

      var role = profile && profile.role ? String(profile.role) : "utilizator";
      profileMeta.textContent = "Rol: " + role + (user && user.email ? " · " + user.email : "");

      var results = await Promise.allSettled([
        selectWithFallback("programs", [
          "select=id,title,description,category,is_premium&order=sort_order.asc",
          "select=id,title,description,category,is_premium",
          "select=id,title,is_premium"
        ], session),
        selectWithFallback("articles", [
          "select=id,title,excerpt,category,is_premium&order=created_at.desc",
          "select=id,title,description,category,is_premium",
          "select=id,title,is_premium"
        ], session)
      ]);

      if (results[0].status === "fulfilled") {
        renderList(
          programsGrid,
          results[0].value,
          "program",
          "Nu există programe disponibile pentru contul tău în acest moment."
        );
      } else {
        renderList(programsGrid, [], "program", "Programele nu au putut fi încărcate acum. Reîncarcă pagina peste puțin timp.");
      }

      if (results[1].status === "fulfilled") {
        renderList(
          articlesGrid,
          results[1].value,
          "article",
          "Nu există articole disponibile pentru contul tău în acest moment."
        );
      } else {
        renderList(articlesGrid, [], "article", "Articolele nu au putut fi încărcate acum. Reîncarcă pagina peste puțin timp.");
      }

      if (results.some(function (result) { return result.status === "rejected"; })) {
        showStatus("O parte din conținut nu a putut fi încărcată. Accesul rămâne controlat de RLS; verifică schema și politicile Supabase.", "error");
      }
    } catch (error) {
      if (error && error.status === 401) {
        await client.signOut();
        window.location.replace("login.html");
        return;
      }
      profileName.textContent = "Nu am putut încărca dashboardul";
      profileMeta.textContent = "Verifică conexiunea și încearcă din nou.";
      renderList(programsGrid, [], "program", "Programele nu au putut fi încărcate acum.");
      renderList(articlesGrid, [], "article", "Articolele nu au putut fi încărcate acum.");
      showStatus("Dashboardul nu a putut fi încărcat. Nicio dată nu a fost modificată.", "error");
    }
  }

  if (logoutButton) {
    logoutButton.addEventListener("click", async function () {
      await client.signOut();
      window.location.assign("login.html");
    });
  }

  async function loadMessages() {
    if (!messagesGrid || !client.getOwnMessages) return;
    try {
      var messages = await client.getOwnMessages();
      messagesGrid.replaceChildren();
      if (!messages.length) { messagesGrid.appendChild(emptyCard("Nu ai trimis încă niciun mesaj.")); return; }
      messages.forEach(function (m) {
        var card = element("article", "content-card");
        card.appendChild(element("span", "badge", m.status || "new"));
        card.appendChild(element("h3", "", m.subject || "Mesaj ESTETIQ FIT"));
        card.appendChild(element("p", "", m.body || ""));
        card.appendChild(element("p", "small", new Date(m.created_at).toLocaleString("ro-RO")));
        messagesGrid.appendChild(card);
      });
    } catch (error) {
      messagesGrid.replaceChildren(emptyCard("Mesajele nu au putut fi încărcate acum."));
    }
  }
  if (messageForm) {
    messageForm.addEventListener("submit", async function (event) {
      event.preventDefault();
      var subject = document.getElementById("message-subject").value.trim();
      var body = document.getElementById("message-body").value.trim();
      if (body.length < 2) { showStatus("Scrie mesajul înainte de trimitere.", "error"); return; }
      try {
        await client.sendMessage(subject, body);
        document.getElementById("message-body").value = "";
        showStatus("Mesaj trimis. Îl vezi salvat în contul tău.", "success");
        loadMessages();
      } catch (error) {
        showStatus("Mesajul nu a putut fi trimis acum. Încearcă din nou peste puțin timp.", "error");
      }
    });
  }
  loadDashboard().then(loadMessages);
})();
