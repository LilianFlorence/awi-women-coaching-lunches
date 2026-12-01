// Reads CONFIG from js/config.js. Session ids, MAX_SLOTS, and WEB_APP_URL
// are edited there — and the same ids and limit live in google-apps-script/Code.gs.

(function () {
  const sessionsEl = document.getElementById("session-list");
  const bannerEl = document.getElementById("banner");
  const sheetStatusEl = document.getElementById("sheet-status");
  const formPanel = document.getElementById("signup-form");
  const confirmationEl = document.getElementById("confirmation");
  const confirmationText = document.getElementById("confirmation-text");
  const formStatusEl = document.getElementById("form-status");
  const submitBtn = document.getElementById("submit-btn");
  const nameInput = document.getElementById("name");
  const emailInput = document.getElementById("email");
  const nameError = document.getElementById("name-error");
  const emailError = document.getElementById("email-error");
  const sessionHint = document.getElementById("session-hint");
  const anotherBtn = document.getElementById("another-btn");
  const heroImg = document.getElementById("hero-image");

  const signups = {};
  CONFIG.SESSIONS.forEach(function (session) {
    signups[session.id] = [];
  });

  let selectedId = null;
  let submitting = false;
  let introduced = false;

  function webAppUrl() {
    return String(CONFIG.WEB_APP_URL || "").trim();
  }

  function resolveFromPage(path) {
    if (!path) return "";
    try {
      return new URL(path, window.location.href).href;
    } catch (err) {
      return path;
    }
  }

  function sessionById(id) {
    return CONFIG.SESSIONS.find(function (session) {
      return session.id === id;
    });
  }

  function countFor(id) {
    return (signups[id] || []).length;
  }

  function isFull(id) {
    return countFor(id) >= CONFIG.MAX_SLOTS;
  }

  function showBanner(messages) {
    bannerEl.replaceChildren();
    messages.forEach(function (message) {
      const p = document.createElement("p");
      p.textContent = message;
      bannerEl.appendChild(p);
    });
    bannerEl.hidden = messages.length === 0;
  }

  function connectionWarnings() {
    const messages = [];
    if (window.location.protocol === "file:") {
      messages.push(
        "This page was opened as a file. Live seat counts need a web address — use the GitHub Pages link, not a downloaded file."
      );
    }
    if (!webAppUrl()) {
      messages.push(
        "The signup sheet is not connected yet. Add the Apps Script web app URL to WEB_APP_URL in js/config.js, then hard-refresh (Ctrl+F5)."
      );
    }
    return messages;
  }

  function setFieldError(input, errorEl, message) {
    errorEl.textContent = message;
    input.setAttribute("aria-invalid", message ? "true" : "false");
  }

  function validateName(value) {
    const name = String(value || "").trim();
    if (!name) return "Please enter your name.";
    if (name.length < 2) return "Name should be at least 2 characters.";
    if (name.length > 80) return "Name should be 80 characters or fewer.";
    return "";
  }

  function validateEmail(value) {
    const email = String(value || "").trim();
    if (!email) return "Please enter your email.";
    if (email.length > 254) return "Email should be 254 characters or fewer.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "Enter a valid email address.";
    return "";
  }

  function setSheetStatus(message) {
    sheetStatusEl.textContent = message;
  }

  function applySignups(sessions) {
    CONFIG.SESSIONS.forEach(function (session) {
      const list = sessions && sessions[session.id];
      signups[session.id] = Array.isArray(list)
        ? list.map(function (name) {
            return String(name);
          })
        : [];
    });
    if (selectedId && isFull(selectedId)) {
      selectedId = null;
    }
  }

  async function loadSignups() {
    const base = webAppUrl();
    if (!base) {
      setSheetStatus("Seat counts appear here once the sheet is connected.");
      render();
      return;
    }

    setSheetStatus("Checking seats…");
    try {
      const url = new URL(base);
      url.searchParams.set("action", "signups");
      url.searchParams.set("_", String(Date.now()));
      const response = await fetch(url.toString(), { cache: "no-store" });
      const payload = await readJson(response);
      if (!payload || payload.error || !payload.sessions) {
        throw new Error((payload && payload.error) || "Unexpected response");
      }
      applySignups(payload.sessions);
      setSheetStatus("Seat counts are live from the signup sheet.");
    } catch (err) {
      setSheetStatus("Could not load signups. Check the web app URL and that the script is deployed for anyone.");
    }
    render();
  }

  async function readJson(response) {
    const text = await response.text();
    try {
      return JSON.parse(text);
    } catch (err) {
      return null;
    }
  }

  function render() {
    if (introduced) sessionsEl.classList.add("is-settled");
    sessionsEl.replaceChildren();
    CONFIG.SESSIONS.forEach(function (session, index) {
      sessionsEl.appendChild(buildCard(session, index));
    });
    updateFormChrome();
  }

  function buildCard(session, index) {
    const full = isFull(session.id);
    const count = countFor(session.id);
    const selected = selectedId === session.id;
    const names = signups[session.id] || [];

    const button = document.createElement("button");
    button.type = "button";
    button.className = "session-card" + (selected ? " is-selected" : "") + (full ? " is-full" : "");
    button.style.setProperty("--i", String(index));
    button.setAttribute("aria-pressed", selected ? "true" : "false");
    button.dataset.sessionId = session.id;
    if (full) {
      button.disabled = true;
      button.setAttribute("aria-disabled", "true");
    }

    const date = document.createElement("span");
    date.className = "session-date";
    const weekday = document.createElement("span");
    weekday.className = "session-weekday";
    weekday.textContent = session.weekday;
    const day = document.createElement("span");
    day.className = "session-day";
    day.textContent = dayNumber(session);
    const month = document.createElement("span");
    month.className = "session-month";
    month.textContent = monthLabel(session);
    date.append(weekday, day, month);

    const time = document.createElement("span");
    time.className = "session-time";
    time.textContent = session.time + " · 2027";

    const meta = document.createElement("span");
    meta.className = "session-meta";

    const meter = document.createElement("span");
    meter.className = "meter";
    meter.setAttribute("aria-hidden", "true");
    const fill = document.createElement("span");
    const ratio = Math.min(count / CONFIG.MAX_SLOTS, 1);
    fill.style.width = Math.round(ratio * 100) + "%";
    meter.appendChild(fill);

    const countEl = document.createElement("span");
    countEl.className = "session-count";
    if (full) {
      const badge = document.createElement("span");
      badge.className = "pill";
      badge.textContent = "Full";
      countEl.appendChild(badge);
    } else {
      countEl.textContent = count + "/" + CONFIG.MAX_SLOTS + " filled";
    }

    const selectedMark = document.createElement("span");
    selectedMark.className = "selected-mark";
    selectedMark.textContent = selected ? "Selected" : full ? "No seats left" : "Take a seat";

    meta.append(meter, countEl, selectedMark);

    const people = document.createElement("span");
    people.className = "people";
    const peopleLabel = document.createElement("span");
    peopleLabel.className = "people-label";
    peopleLabel.textContent = "At the table";
    people.appendChild(peopleLabel);

    if (names.length === 0) {
      const empty = document.createElement("span");
      empty.className = "name-empty";
      empty.textContent = "Be the first to take a seat.";
      people.appendChild(empty);
    } else {
      const list = document.createElement("span");
      list.className = "name-list";
      names.forEach(function (name) {
        const item = document.createElement("span");
        item.className = "name-chip";
        item.textContent = name;
        list.appendChild(item);
      });
      people.appendChild(list);
    }

    button.append(date, time, meta, people);
    button.addEventListener("click", function () {
      selectSession(session.id);
    });
    return button;
  }

  function dayNumber(session) {
    const match = String(session.dateLabel).match(/\d{1,2}/);
    return match ? match[0] : session.dateLabel;
  }

  function monthLabel(session) {
    return String(session.dateLabel).replace(/^\d{1,2}\s*/, "");
  }

  function selectSession(id) {
    if (isFull(id) || submitting) return;
    selectedId = id;
    showForm();
    formStatusEl.textContent = "";
    render();
    nameInput.focus();
  }

  function showForm() {
    formPanel.hidden = false;
    confirmationEl.hidden = true;
  }

  function showConfirmation(name, session) {
    formPanel.hidden = true;
    confirmationEl.hidden = false;
    const when = session
      ? session.weekday + " " + session.dateLabel + ", " + session.time
      : "your chosen Friday";
    confirmationText.textContent = "A seat is saved for " + name + ". See you on " + when + ".";
  }

  function updateFormChrome() {
    const session = selectedId ? sessionById(selectedId) : null;
    const canSubmit = Boolean(webAppUrl()) && Boolean(session) && !isFull(selectedId) && !submitting;
    submitBtn.disabled = !canSubmit;
    const when = session ? session.weekday + " " + session.dateLabel + " · " + session.time : "";
    if (!session && !webAppUrl()) {
      sessionHint.textContent = "Choose a Friday. Signup opens once the sheet is connected.";
    } else if (!session) {
      sessionHint.textContent = "Choose a Friday first.";
    } else if (!webAppUrl()) {
      sessionHint.textContent = when + ". Signup opens once the sheet is connected.";
    } else {
      sessionHint.textContent = when;
    }
    submitBtn.textContent = submitting ? "Saving…" : "Save my seat";
  }

  function validateForm() {
    const nameMessage = validateName(nameInput.value);
    const emailMessage = validateEmail(emailInput.value);
    setFieldError(nameInput, nameError, nameMessage);
    setFieldError(emailInput, emailError, emailMessage);
    if (!selectedId) {
      formStatusEl.textContent = "Choose a Friday first.";
      return null;
    }
    if (isFull(selectedId)) {
      formStatusEl.textContent = "That session just filled. Choose another Friday.";
      return null;
    }
    if (nameMessage || emailMessage) {
      formStatusEl.textContent = "Check the highlighted fields.";
      return null;
    }
    formStatusEl.textContent = "";
    return {
      name: nameInput.value.trim(),
      email: emailInput.value.trim(),
      sessionId: selectedId,
    };
  }

  async function onSubmit(event) {
    event.preventDefault();
    if (submitting) return;
    const body = validateForm();
    if (!body || !webAppUrl()) return;

    submitting = true;
    updateFormChrome();
    formStatusEl.textContent = "Saving your seat…";

    try {
      const response = await fetch(webAppUrl(), {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(body),
        cache: "no-store",
      });
      const payload = await readJson(response);
      if (!payload || payload.error || payload.success !== true) {
        const message = (payload && payload.error) || "The signup was not saved. Please try again.";
        formStatusEl.textContent = message;
        await loadSignups();
        return;
      }
      const session = sessionById(body.sessionId);
      showConfirmation(body.name, session);
      nameInput.value = "";
      emailInput.value = "";
      setFieldError(nameInput, nameError, "");
      setFieldError(emailInput, emailError, "");
      await loadSignups();
    } catch (err) {
      formStatusEl.textContent = "Could not reach the signup sheet. Please try again.";
      await loadSignups();
    } finally {
      submitting = false;
      updateFormChrome();
    }
  }

  function resetForAnother() {
    selectedId = null;
    showForm();
    formStatusEl.textContent = "";
    render();
    const firstOpen = sessionsEl.querySelector("button:not(:disabled)");
    if (firstOpen) firstOpen.focus();
  }

  const heroUrl = resolveFromPage(CONFIG.HERO_IMAGE);
  if (heroUrl) {
    heroImg.src = heroUrl;
    heroImg.addEventListener("error", function () {
      heroImg.hidden = true;
    });
  }

  showBanner(connectionWarnings());
  formPanel.addEventListener("submit", onSubmit);
  anotherBtn.addEventListener("click", resetForAnother);
  nameInput.addEventListener("blur", function () {
    if (nameInput.value.trim()) setFieldError(nameInput, nameError, validateName(nameInput.value));
  });
  emailInput.addEventListener("blur", function () {
    if (emailInput.value.trim()) setFieldError(emailInput, emailError, validateEmail(emailInput.value));
  });

  render();
  loadSignups();
  requestAnimationFrame(function () {
    introduced = true;
  });
})();
