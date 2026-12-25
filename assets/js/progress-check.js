(function () {
  "use strict";

  var CATEGORIES = ["Antrenament", "Alimentație", "Recuperare", "Consecvență"];
  var QUESTIONS = [
    "Am un plan de antrenament clar, nu aleg exercițiile complet la întâmplare.",
    "Urmăresc în timp cel puțin câteva repere: exerciții, repetări, greutăți sau calitatea execuției.",
    "Ajustez efortul atunci când tehnica sau recuperarea îmi arată că este nevoie.",
    "Am o structură a meselor care mă ajută să-mi susțin obiectivul și programul zilnic.",
    "Includ în mod regulat surse de proteine, legume/fructe și alimente care îmi oferă sațietate.",
    "Pot să fac alegeri echilibrate și în afara rutinei perfecte: la restaurant, în weekend sau când sunt ocupat.",
    "Am, în general, un program de somn suficient de constant pentru nevoile mele.",
    "Las timp pentru recuperare și nu transform fiecare antrenament într-un test maximal.",
    "Observ cum influențează somnul, stresul și oboseala felul în care mă antrenez.",
    "Am un program realist pe care îl pot respecta în majoritatea săptămânilor.",
    "Revin la rutină după o zi sau o săptămână mai puțin organizată, fără să abandonez planul.",
    "Știu care este următorul pas concret pe care vreau să-l îmbunătățesc."
  ];
  var OPTIONS = [
    "Nu / aproape niciodată",
    "Uneori / inconsistent",
    "Da / în mod consecvent"
  ];
  var INTERPRETATIONS = [
    "Aici ai cel mai clar spațiu de lucru. Alege un singur comportament de îmbunătățit.",
    "Ai câteva lucruri funcționale, dar probabil îți lipsește constanța sau o structură mai clară.",
    "Este o zonă care pare bine susținută în perioada evaluată. Menține ce funcționează și verifică dacă rezultatele confirmă."
  ];
  var DAYS = [
    "Notează situația actuală. Ce faci acum și ce te încurcă cel mai des?",
    "Alege o acțiune concretă care ține de prioritatea ta.",
    "Aplic-o și observă ce a fost ușor sau dificil.",
    "Ajustează acțiunea ca să se potrivească mai bine programului tău.",
    "Repet-o. Nu căuta perfecțiunea, urmărește consecvența.",
    "Observă ce s-a schimbat și ce obstacol a rămas.",
    "Evaluează: păstrezi, ajustezi sau alegi un alt pas?"
  ];
  var STORAGE_KEY = "estetiq_progress_check_v2";

  var app = document.getElementById("check-app");
  var stepLabel = document.getElementById("check-step");
  var progressFill = document.getElementById("progress-fill");
  if (!app) return;

  function freshState() {
    return {
      screen: "intro",
      question: 0,
      answers: new Array(12).fill(null),
      priority: null,
      observation: "",
      test: "",
      days: new Array(7).fill(false),
      focus: "",
      sign: ""
    };
  }

  function loadState() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return freshState();
      var parsed = JSON.parse(raw);
      var state = freshState();
      if (!parsed || !Array.isArray(parsed.answers) || parsed.answers.length !== 12) return state;
      if (!Array.isArray(parsed.days) || parsed.days.length !== 7) return state;
      Object.keys(state).forEach(function (key) {
        if (parsed[key] !== undefined) state[key] = parsed[key];
      });
      if (["intro", "question", "result", "priority", "plan", "end"].indexOf(state.screen) === -1) {
        state.screen = "intro";
      }
      if (typeof state.question !== "number" || state.question < 0 || state.question > 11) {
        state.question = 0;
      }
      state.answers = state.answers.map(function (value) {
        return value === 0 || value === 1 || value === 2 ? value : null;
      });
      state.days = state.days.map(Boolean);
      return state;
    } catch (error) {
      return freshState();
    }
  }

  var state = loadState();
  var locked = false;
  var resetArmed = false;
  var resetTimer = null;

  function save() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      /* Fluxul rămâne funcțional chiar dacă browserul blochează stocarea locală. */
    }
  }

  function answeredCount() {
    return state.answers.filter(function (value) { return value !== null; }).length;
  }

  function allAnswered() {
    return answeredCount() === 12;
  }

  function scores() {
    var result = [0, 0, 0, 0];
    state.answers.forEach(function (value, index) {
      result[Math.floor(index / 3)] += value || 0;
    });
    return result;
  }

  function band(score) {
    if (score <= 2) return 0;
    if (score <= 4) return 1;
    return 2;
  }

  function lowestCategories(values) {
    var min = Math.min.apply(null, values);
    var max = Math.max.apply(null, values);
    if (min === max) return [];
    return values
      .map(function (value, index) { return value === min ? index : -1; })
      .filter(function (index) { return index !== -1; });
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function button(label, className, action, value) {
    var node = el("button", className || "btn btn-primary", label);
    node.type = "button";
    node.dataset.action = action;
    if (value !== undefined) node.dataset.value = String(value);
    return node;
  }

  function heading(text, level) {
    var node = el(level || "h1", "question", text);
    node.id = "check-heading";
    node.tabIndex = -1;
    return node;
  }

  function setProgress() {
    var percent = 0;
    if (state.screen === "question") percent = Math.round((answeredCount() / 12) * 100);
    else if (state.screen !== "intro") percent = 100;
    progressFill.style.width = percent + "%";
    if (state.screen === "question") {
      stepLabel.textContent = "Întrebarea " + (state.question + 1) + " / 12";
    } else if (state.screen === "intro") {
      stepLabel.textContent = "PROGRESS CHECK";
    } else {
      stepLabel.textContent = "Rezultat și plan";
    }
  }

  function renderIntro() {
    var fragment = document.createDocumentFragment();
    fragment.appendChild(el("p", "eyebrow", "12 întrebări · 4 zone · 2–3 minute"));
    fragment.appendChild(heading("Înțelege ce funcționează. Identifică ce poți îmbunătăți."));
    fragment.appendChild(el("p", "lead", "Un punct de plecare mai clar pentru progresul tău, fără diagnostic și fără promisiuni."));
    fragment.appendChild(el("p", "small", "Nu este un test medical. Răspunsurile rămân pe dispozitivul tău și pot fi șterse oricând prin reluarea evaluării."));
    var actions = el("div", "actions");
    var label = "Începe evaluarea";
    if (answeredCount() > 0 && !allAnswered()) label = "Continuă evaluarea";
    if (allAnswered()) label = "Vezi rezultatul";
    actions.appendChild(button(label, "btn btn-primary", "start"));
    fragment.appendChild(actions);
    return fragment;
  }

  function renderQuestion() {
    var index = state.question;
    var category = Math.floor(index / 3);
    var fragment = document.createDocumentFragment();
    fragment.appendChild(el("p", "eyebrow", CATEGORIES[category]));
    fragment.appendChild(el("p", "small", "Gândește-te la ultimele 3–4 săptămâni, nu la cea mai bună săptămână a ta."));
    fragment.appendChild(heading(QUESTIONS[index], "h2"));

    var group = el("div", "options");
    group.setAttribute("role", "radiogroup");
    group.setAttribute("aria-labelledby", "check-heading");
    OPTIONS.forEach(function (option, value) {
      var optionButton = el("button", "option");
      optionButton.type = "button";
      optionButton.dataset.action = "answer";
      optionButton.dataset.value = String(value);
      optionButton.setAttribute("role", "radio");
      optionButton.setAttribute("aria-checked", String(state.answers[index] === value));
      optionButton.appendChild(el("b", "", value));
      optionButton.appendChild(el("span", "", option));
      group.appendChild(optionButton);
    });
    fragment.appendChild(group);

    var nav = el("div", "check-nav");
    nav.appendChild(button("Înapoi", "btn btn-ghost", "back"));
    if (state.answers[index] !== null) {
      nav.appendChild(button(index < 11 ? "Continuă" : "Vezi rezultatul", "btn btn-primary", "forward"));
    }
    fragment.appendChild(nav);
    fragment.appendChild(el("p", "small", "Poți răspunde și cu tastele 0, 1 sau 2."));
    return fragment;
  }

  function renderResult() {
    var values = scores();
    var lowest = lowestCategories(values);
    var fragment = document.createDocumentFragment();
    fragment.appendChild(el("p", "eyebrow", "Rezultatul tău"));
    fragment.appendChild(heading("Unde merită să începi?", "h2"));
    fragment.appendChild(el("p", "lead", "Scorul nu definește nivelul tău. Îți oferă un punct de plecare."));

    var list = el("div", "result-list");
    CATEGORIES.forEach(function (category, index) {
      var card = el("article", "result-card" + (lowest.indexOf(index) !== -1 ? " low" : ""));
      var head = el("div", "result-head");
      head.appendChild(el("h3", "", category));
      var score = el("span", "score", values[index]);
      score.appendChild(el("small", "", "/6"));
      head.appendChild(score);
      card.appendChild(head);
      var meter = el("div", "meter");
      meter.setAttribute("aria-hidden", "true");
      var fill = el("i");
      fill.style.width = Math.round((values[index] / 6) * 100) + "%";
      meter.appendChild(fill);
      card.appendChild(meter);
      if (lowest.indexOf(index) !== -1) {
        card.appendChild(el("span", "badge premium", "Merită examinată prima"));
      }
      card.appendChild(el("p", "", INTERPRETATIONS[band(values[index])]));
      list.appendChild(card);
    });
    fragment.appendChild(list);
    fragment.appendChild(el("p", "small", "Scorul cel mai mic nu identifică automat cauza stagnării. El indică zona pe care merită să o examinezi prima. Scorurile sunt un instrument de reflecție, nu o măsură a valorii tale sau o evaluare clinică."));

    var nav = el("div", "check-nav");
    nav.appendChild(button("Modifică răspunsurile", "btn btn-ghost", "back"));
    nav.appendChild(button("Alege prioritatea", "btn btn-primary", "to-priority"));
    fragment.appendChild(nav);
    return fragment;
  }

  function textareaField(id, label, value, placeholder) {
    var wrapper = el("div", "field");
    var labelNode = el("label", "", label);
    labelNode.htmlFor = id;
    wrapper.appendChild(labelNode);
    var input = el("textarea");
    input.id = id;
    input.maxLength = 240;
    input.rows = 2;
    input.value = value || "";
    input.placeholder = placeholder || "";
    input.dataset.field = id;
    wrapper.appendChild(input);
    return wrapper;
  }

  function renderPriority() {
    var values = scores();
    var fragment = document.createDocumentFragment();
    fragment.appendChild(el("p", "eyebrow", "Prioritatea ta"));
    fragment.appendChild(heading("Zona pe care alegi să o îmbunătățești prima.", "h2"));

    var grid = el("div", "priority-grid");
    grid.setAttribute("role", "radiogroup");
    grid.setAttribute("aria-labelledby", "check-heading");
    CATEGORIES.forEach(function (category, index) {
      var option = el("button", "option");
      option.type = "button";
      option.dataset.action = "pick";
      option.dataset.value = String(index);
      option.setAttribute("role", "radio");
      option.setAttribute("aria-checked", String(state.priority === index));
      option.appendChild(el("b", "", values[index] + "/6"));
      option.appendChild(el("span", "", category));
      grid.appendChild(option);
    });
    fragment.appendChild(grid);
    fragment.appendChild(textareaField("observation", "Ce observ concret în viața mea?", state.observation, "O frază este suficientă"));
    fragment.appendChild(textareaField("test", "Ce schimbare mică pot testa în următoarele 7 zile?", state.test, "Ceva suficient de mic ca să-l repeți"));

    var nav = el("div", "check-nav");
    nav.appendChild(button("Înapoi la rezultat", "btn btn-ghost", "to-result"));
    var planButton = button("Creează planul de 7 zile", "btn btn-primary", "to-plan");
    planButton.disabled = state.priority === null;
    planButton.id = "plan-button";
    nav.appendChild(planButton);
    fragment.appendChild(nav);
    return fragment;
  }

  function renderPlan() {
    var fragment = document.createDocumentFragment();
    fragment.appendChild(el("p", "eyebrow", "Planul tău de 7 zile"));
    fragment.appendChild(heading("Mai puține promisiuni. Un pas pe care chiar îl faci.", "h2"));
    if (state.priority !== null) {
      fragment.appendChild(el("span", "badge premium", "Prioritate: " + CATEGORIES[state.priority]));
    }
    var done = state.days.filter(Boolean).length;
    var counter = el("p", "small", done + " / 7 zile bifate");
    counter.id = "days-counter";
    fragment.appendChild(counter);

    var list = el("div", "day-list");
    list.setAttribute("role", "group");
    list.setAttribute("aria-label", "Planul de 7 zile");
    DAYS.forEach(function (day, index) {
      var dayButton = el("button", "day");
      dayButton.type = "button";
      dayButton.dataset.action = "day";
      dayButton.dataset.value = String(index);
      dayButton.setAttribute("role", "checkbox");
      dayButton.setAttribute("aria-checked", String(state.days[index]));
      dayButton.appendChild(el("span", "", "Ziua " + (index + 1)));
      dayButton.appendChild(el("span", "", day));
      dayButton.appendChild(el("span", "box", state.days[index] ? "✓" : ""));
      list.appendChild(dayButton);
    });
    fragment.appendChild(list);
    fragment.appendChild(textareaField("focus", "În următoarele 7 zile mă concentrez pe:", state.focus || state.test, ""));
    fragment.appendChild(textareaField("sign", "Voi ști că am făcut un pas înainte atunci când:", state.sign, ""));
    fragment.appendChild(el("p", "standard-line", "Nu am nevoie de o săptămână perfectă. Am nevoie de un pas repetabil."));

    var nav = el("div", "check-nav");
    nav.appendChild(button("Înapoi", "btn btn-ghost", "to-priority"));
    nav.appendChild(button("Copiază rezumatul", "btn btn-ghost", "copy"));
    nav.appendChild(button("Continuă", "btn btn-primary", "to-end"));
    fragment.appendChild(nav);
    return fragment;
  }

  function renderEnd() {
    var fragment = document.createDocumentFragment();
    fragment.appendChild(el("p", "eyebrow", "Claritatea este începutul"));
    fragment.appendChild(heading("Un pas repetabil bate o săptămână perfectă.", "h2"));
    fragment.appendChild(el("p", "lead", "Păstrează prioritatea simplă, observă ce se întâmplă și ajustează. Așa se construiește progresul: inteligent și conștient."));
    fragment.appendChild(el("p", "small", "Acest material are scop educațional și de auto-reflecție. Nu înlocuiește evaluarea individuală sau recomandările profesioniștilor medicali și de nutriție atunci când acestea sunt necesare."));

    var actions = el("div", "actions");
    var instagram = el("a", "btn btn-primary", "Instagram @dododragos");
    instagram.href = "https://www.instagram.com/dododragos/";
    instagram.target = "_blank";
    instagram.rel = "noopener noreferrer";
    actions.appendChild(instagram);
    actions.appendChild(button("Înapoi la plan", "btn btn-ghost", "to-plan"));
    actions.appendChild(button("Reia evaluarea", "btn btn-ghost", "reset"));
    fragment.appendChild(actions);
    return fragment;
  }

  function render(focusHeading) {
    var content;
    if (state.screen === "question") content = renderQuestion();
    else if (state.screen === "result") content = renderResult();
    else if (state.screen === "priority") content = renderPriority();
    else if (state.screen === "plan") content = renderPlan();
    else if (state.screen === "end") content = renderEnd();
    else content = renderIntro();

    app.replaceChildren(content);
    setProgress();
    if (state.screen === "result") window.scrollTo({ top: 0, behavior: "auto" });
    if (focusHeading) {
      var title = document.getElementById("check-heading");
      if (title) title.focus({ preventScroll: true });
    }
  }

  function go(screen, question) {
    state.screen = screen;
    if (typeof question === "number") state.question = question;
    save();
    render(true);
  }

  function firstUnanswered() {
    return state.answers.indexOf(null);
  }

  function summaryText() {
    var values = scores();
    var lines = ["ESTETIQ FIT — PROGRESS CHECK", ""];
    CATEGORIES.forEach(function (category, index) {
      lines.push(category + ": " + values[index] + "/6");
    });
    lines.push("");
    lines.push("Prioritate: " + (state.priority === null ? "—" : CATEGORIES[state.priority]));
    lines.push("Ce observ: " + (state.observation || "—"));
    lines.push("Schimbarea testată 7 zile: " + (state.focus || state.test || "—"));
    lines.push("Semn de progres: " + (state.sign || "—"));
    lines.push("");
    lines.push("Antrenează-te inteligent. Construiește conștient.");
    return lines.join("\n");
  }

  app.addEventListener("click", function (event) {
    var target = event.target.closest("[data-action]");
    if (!target) return;
    var action = target.dataset.action;
    var value = Number(target.dataset.value);

    if (action === "start") {
      var next = firstUnanswered();
      if (next === -1) go("result");
      else go("question", next);
    } else if (action === "answer") {
      if (locked) return;
      locked = true;
      state.answers[state.question] = value;
      save();
      app.querySelectorAll(".option").forEach(function (option) {
        option.setAttribute("aria-checked", String(option === target));
      });
      setProgress();
      window.setTimeout(function () {
        locked = false;
        if (state.screen !== "question") return;
        if (state.question < 11) go("question", state.question + 1);
        else go("result");
      }, 240);
    } else if (action === "back") {
      if (state.screen === "question") {
        if (state.question > 0) go("question", state.question - 1);
        else go("intro");
      } else if (state.screen === "result") {
        go("question", 11);
      }
    } else if (action === "forward") {
      if (state.answers[state.question] === null) return;
      if (state.question < 11) go("question", state.question + 1);
      else go("result");
    } else if (action === "to-priority") {
      if (!allAnswered()) {
        go("question", Math.max(0, firstUnanswered()));
        return;
      }
      if (state.priority === null) {
        var lowest = lowestCategories(scores());
        if (lowest.length === 1) state.priority = lowest[0];
      }
      go("priority");
    } else if (action === "to-result") {
      go("result");
    } else if (action === "pick") {
      state.priority = value;
      save();
      app.querySelectorAll(".priority-grid .option").forEach(function (option) {
        option.setAttribute("aria-checked", String(option === target));
      });
      var planButton = document.getElementById("plan-button");
      if (planButton) planButton.disabled = false;
    } else if (action === "to-plan") {
      if (state.priority === null) return;
      if (!state.focus && state.test) state.focus = state.test;
      go("plan");
    } else if (action === "day") {
      state.days[value] = !state.days[value];
      save();
      target.setAttribute("aria-checked", String(state.days[value]));
      var box = target.querySelector(".box");
      if (box) box.textContent = state.days[value] ? "✓" : "";
      var counter = document.getElementById("days-counter");
      if (counter) counter.textContent = state.days.filter(Boolean).length + " / 7 zile bifate";
    } else if (action === "to-end") {
      go("end");
    } else if (action === "copy") {
      var text = summaryText();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () {
          target.textContent = "Rezumat copiat";
        }).catch(function () {
          target.textContent = "Copierea a eșuat";
        });
      } else {
        target.textContent = "Copiere indisponibilă";
      }
    } else if (action === "reset") {
      if (!resetArmed) {
        resetArmed = true;
        target.textContent = "Sigur? Apasă din nou";
        window.clearTimeout(resetTimer);
        resetTimer = window.setTimeout(function () {
          resetArmed = false;
          if (target.isConnected) target.textContent = "Reia evaluarea";
        }, 3500);
      } else {
        resetArmed = false;
        window.clearTimeout(resetTimer);
        state = freshState();
        try {
          window.localStorage.removeItem(STORAGE_KEY);
        } catch (error) {
          /* Starea din memorie a fost deja resetată. */
        }
        render(true);
      }
    }
  });

  app.addEventListener("input", function (event) {
    var field = event.target.dataset && event.target.dataset.field;
    if (!field) return;
    if (["observation", "test", "focus", "sign"].indexOf(field) !== -1) {
      state[field] = event.target.value;
      save();
    }
  });

  document.addEventListener("keydown", function (event) {
    if (state.screen !== "question" || locked) return;
    var tag = event.target && event.target.tagName;
    if (tag === "TEXTAREA" || tag === "INPUT" || tag === "SELECT") return;
    if (["0", "1", "2"].indexOf(event.key) !== -1) {
      var option = app.querySelector('.option[data-value="' + event.key + '"]');
      if (option) option.click();
    }
  });

  if (state.screen === "question" && answeredCount() === 0 && state.question === 0) {
    state.screen = "intro";
  }
  render(false);
})();
