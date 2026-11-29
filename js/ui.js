/* UI controller: wires DOM to the engine, scoring, validation and storage modules. */
(function () {
  const { engine, scoring, storage } = SS;
  const $ = (id) => document.getElementById(id);

  const screens = {
    home: $("screen-home"), game: $("screen-game"), results: $("screen-results"),
    sprintSetup: $("screen-sprint-setup"), sprint: $("screen-sprint"), ready: $("screen-ready")
  };
  const ocean = $("ocean");
  const RING_LENGTH = 119.38; // 2πr for r = 19

  let round = null;
  let sprint = null;       // current/last sprint state
  let lastPlayed = null;   // "round" | "sprint" — what "Play again" repeats
  let deadline = 0;
  let timerId = null;

  // ---------- helpers ----------
  function show(name) {
    Object.entries(screens).forEach(([key, el]) => {
      el.hidden = key !== name;
      if (key === name) { el.classList.remove("enter"); void el.offsetWidth; el.classList.add("enter"); }
    });
    window.scrollTo(0, 0);
  }

  function toast(msg) {
    const t = $("toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toast.id);
    toast.id = setTimeout(() => t.classList.remove("show"), 2200);
  }

  function tierBadge(tierIndex, small) {
    const el = document.createElement("span");
    if (tierIndex == null) {
      el.className = `tier-badge tmiss${small ? " sm" : ""}`;
      el.innerHTML = `<span class="tier-name">No answer</span>`;
      return el;
    }
    const tier = scoring.TIERS[tierIndex];
    el.className = `tier-badge t${tierIndex}${small ? " sm" : ""}`;
    el.innerHTML = `<span class="tier-name">${tier.name}</span><span class="tier-word">${tier.word}</span>`;
    return el;
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  // ---------- ocean ----------
  function sink(points) {
    ocean.classList.remove("rising");
    ocean.style.transform = `translate3d(0, ${-80 * scoring.depthFraction(points)}%, 0)`;
    spawnBubbles(Math.round(4 + points / 6));
  }

  // Home: squash the whole gradient into one screen (light top -> deep blue bottom).
  function homeBackdrop() {
    ocean.classList.add("rising");
    ocean.style.transform = "translate3d(0, 0, 0) scaleY(0.233)";
  }

  function setDepth(fraction) {
    ocean.classList.remove("rising");
    ocean.style.transform = `translate3d(0, ${-80 * Math.max(0, Math.min(1, fraction))}%, 0)`;
  }

  function surface() {
    ocean.classList.add("rising");
    ocean.style.transform = "translate3d(0, 0, 0)";
  }

  function spawnBubbles(count) {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const layer = $("bubbles");
    for (let i = 0; i < count; i++) {
      const b = document.createElement("span");
      const size = 6 + Math.random() * 18;
      b.className = "bubble";
      b.style.width = b.style.height = `${size}px`;
      b.style.left = `${Math.random() * 100}%`;
      b.style.setProperty("--drift", `${(Math.random() - 0.5) * 80}px`);
      b.style.animationDuration = `${2.2 + Math.random() * 2.5}s`;
      b.style.animationDelay = `${Math.random() * 0.8}s`;
      b.addEventListener("animationend", () => b.remove());
      layer.appendChild(b);
    }
  }

  // ---------- home ----------
  function renderHome() {
    const stats = storage.getStats();
    document.querySelectorAll("[data-stat]").forEach((el) => {
      el.textContent = stats[el.dataset.stat].toLocaleString();
    });
    $("btn-resume").hidden = !storage.loadRound();
    homeBackdrop();
    show("home");
  }

  function renderTierLegend() {
    const list = $("tier-list");
    scoring.TIERS.slice().reverse().forEach((tier, i) => {
      const li = document.createElement("li");
      li.appendChild(tierBadge(scoring.TIERS.length - 1 - i, true));
      li.insertAdjacentHTML("beforeend", `<span class="pts">${tier.points} pts</span>`);
      list.appendChild(li);
    });
  }

  // ---------- game ----------
  function startRound(modeId, existing) {
    round = existing || engine.newRound(modeId);
    $("answer-input").placeholder = engine.mode(round).placeholder;
    storage.saveRound(round);
    show("game");
    if (round.phase === "feedback") renderFeedback(round.answers[round.answers.length - 1], false);
    else renderQuestion();
  }

  function renderHud() {
    $("hud-question").textContent = `${engine.mode(round).hudWord} ${Math.min(round.index + 1, engine.QUESTIONS_PER_ROUND)} / ${engine.QUESTIONS_PER_ROUND}`;
    $("hud-score").textContent = `${engine.total(round)} pts`;
    const prog = $("progress");
    prog.innerHTML = "";
    for (let i = 0; i < engine.QUESTIONS_PER_ROUND; i++) {
      const s = document.createElement("span");
      if (i < round.answers.length) s.className = "done";
      else if (i === round.index) s.className = "current";
      prog.appendChild(s);
    }
  }

  function renderQuestion() {
    surface();
    renderPrompt(engine.currentQuestion(round));
    $("answer-form").hidden = false;
    $("feedback").hidden = true;
    $("answer-error").textContent = "";
    const input = $("answer-input");
    input.value = "";
    input.disabled = false;
    renderHud();
    input.focus();
    startTimer();
  }

  function renderPrompt(q) {
    const p = engine.prompt(round, q);
    $("prompt-label").textContent = p.label;
    $("artist-name").textContent = p.heading;
  }

  function startTimer() {
    stopTimer();
    deadline = Date.now() + engine.TIME_LIMIT_MS;
    tick();
    timerId = setInterval(tick, 100);
  }

  function stopTimer() {
    clearInterval(timerId);
    timerId = null;
  }

  function tick() {
    const remaining = Math.max(0, deadline - Date.now());
    const secs = Math.ceil(remaining / 1000);
    $("timer-text").textContent = secs;
    $("timer-ring").style.strokeDashoffset = RING_LENGTH * (1 - remaining / engine.TIME_LIMIT_MS);
    $("timer").classList.toggle("low", remaining <= 5000);
    if (remaining <= 0) {
      stopTimer();
      const answer = engine.timeout(round);
      if (answer) { storage.saveRound(round); renderFeedback(answer, true); }
    }
  }

  function onSubmit(e) {
    if (e) e.preventDefault();
    if (!round || round.phase !== "question") return;
    const input = $("answer-input");
    const text = input.value.trim();
    if (!text) return;
    const result = engine.submit(round, text);
    if (result.status === "invalid") {
      $("answer-error").textContent = result.message;
      const form = $("answer-form");
      form.classList.remove("shake"); void form.offsetWidth; form.classList.add("shake");
      input.select();
      return;
    }
    stopTimer();
    storage.saveRound(round);
    renderFeedback(result.answer, true);
  }

  function renderFeedback(answer, animate) {
    stopTimer();
    $("answer-form").hidden = true;
    $("answer-error").textContent = "";
    $("feedback").hidden = false;
    renderPrompt(answer.q);
    renderHud();

    const badge = $("fb-badge");
    badge.replaceWith(Object.assign(tierBadge(answer.tierIndex), { id: "fb-badge" }));

    if (answer.timedOut) {
      $("fb-answer").innerHTML = "Time's up!";
    } else {
      $("fb-answer").innerHTML = `You said <strong>${escapeHtml(answer.answer)}</strong>`;
    }
    $("fb-rare").textContent = answer.tierIndex === 5 ? "Nobody saw that one coming."
      : `A Snuffy answer: ${engine.rarestExample(round, answer.q)}`;

    countUp($("fb-points"), answer.points, animate ? 900 : 0);
    if (animate) sink(answer.points);
    else { ocean.classList.add("rising"); ocean.style.transform = `translate3d(0, ${-80 * scoring.depthFraction(answer.points)}%, 0)`; }

    const isLast = round.index + 1 >= engine.QUESTIONS_PER_ROUND;
    const next = $("btn-next");
    next.textContent = isLast ? "See results" : "Next";
    next.focus({ preventScroll: true });
  }

  function countUp(el, target, duration) {
    if (!duration) { el.textContent = `+${target}`; return; }
    const start = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - start) / duration);
      el.textContent = `+${Math.round(target * (1 - Math.pow(1 - p, 3)))}`;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function onNext() {
    if (!round || round.phase !== "feedback") return;
    engine.next(round);
    if (round.phase === "done") return finishRound();
    storage.saveRound(round);
    renderQuestion();
  }

  // ---------- results ----------
  function finishRound() {
    stopTimer();
    surface();
    lastPlayed = "round";
    const total = engine.total(round);
    const isHigh = storage.recordSprint(`round-${round.mode}`, total) && total > 0; // per-game high score
    storage.recordRound(total);

    $("results-label").textContent = "Round complete";
    $("final-score").textContent = total;
    $("final-max").textContent = ` / ${engine.maxTotal()}`;
    const best = round.answers.reduce((a, b) => (b.points > a.points ? b : a));
    $("final-note").textContent = (isHigh ? "New high score! " : "") + (best.points
      ? `Deepest answer: ${best.answer} (${best.points} pts)`
      : "No answers this time. Dive back in!");

    const list = $("result-list");
    list.innerHTML = "";
    round.answers.forEach((a, i) => {
      const li = document.createElement("li");
      li.style.animationDelay = `${i * 70}ms`;
      li.innerHTML = `
        <span class="r-artist">${escapeHtml(engine.prompt(round, a.q).heading)}</span>
        <span class="r-song${a.answer ? "" : " miss"}">${a.answer ? escapeHtml(a.answer) : "Time ran out"}</span>
        <span class="r-right"><span class="r-points">${a.points}</span></span>`;
      li.querySelector(".r-right").appendChild(tierBadge(a.tierIndex, true));
      list.appendChild(li);
    });
    show("results");
    $("btn-again").focus({ preventScroll: true });
  }

  function shareText() {
    if (lastPlayed === "sprint") {
      const n = sprint.found.length;
      const what = sprint.kind === "names" ? "singers and bands" : sprint.kind === "anysongs" ? "songs"
        : `${SS.ARTISTS_BY_ID[sprint.artistId].name} songs`;
      const lines = sprint.found.map((f, i) => `${i + 1}. ${f.title}${f.sub ? ` (${f.sub})` : ""}`);
      return `Snuffleupagus Songs: I named ${n} ${what} in a row!\n${lines.join("\n")}`;
    }
    const lines = round.answers.map((a, i) => {
      const tier = a.tierIndex == null ? "—" : scoring.TIERS[a.tierIndex].name;
      return `${i + 1}. ${engine.prompt(round, a.q).heading}: ${tier} (${a.points})`;
    });
    return `Snuffleupagus Songs (${engine.mode(round).name}): ${engine.total(round)}/${engine.maxTotal()}\n${lines.join("\n")}`;
  }

  async function onShare() {
    try {
      await navigator.clipboard.writeText(shareText());
      toast("Results copied!");
    } catch (e) {
      toast("Couldn't copy on this device");
    }
  }

  // ---------- sprint: guess as many songs as you can ----------
  let sprintDeadline = 0;
  let sprintTimerId = null;

  function openSprintSetup() {
    const best = storage.getSprintBest().overall;
    $("sprint-best-overall").textContent = best ? `Your best: ${best} song${best === 1 ? "" : "s"}` : "";
    $("sprint-options").hidden = false;
    $("sprint-picker").hidden = true;
    surface();
    show("sprintSetup");
  }

  function openPicker() {
    $("sprint-options").hidden = true;
    $("sprint-picker").hidden = false;
    $("picker-search").value = "";
    renderPicker("");
    $("picker-search").focus();
  }

  function renderPicker(filter) {
    const q = SS.validation.normalize(filter);
    const list = $("picker-list");
    list.innerHTML = "";
    SS.ARTISTS.slice()
      .sort((a, b) => a.name.replace(/^the /i, "").localeCompare(b.name.replace(/^the /i, "")))
      .filter((a) => !q || SS.validation.normalize(a.name).includes(q))
      .forEach((a) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "picker-item";
        b.setAttribute("role", "listitem");
        b.textContent = a.name;
        b.addEventListener("click", () => openReady("songs", a.id));
        list.appendChild(b);
      });
    if (!list.children.length) list.innerHTML = `<p class="picker-empty">No singers match "${escapeHtml(filter)}".</p>`;
  }

  function startSprint(kind, artistId) {
    sprint = SS.sprint.start(kind, artistId);
    const d = SS.sprint.describe(sprint);
    $("sprint-label").textContent = d.label;
    $("sprint-artist").textContent = d.heading;
    $("sprint-input").placeholder = d.placeholder;
    $("sprint-found").innerHTML = "";
    $("sprint-error").textContent = "";
    $("sprint-input").value = "";
    $("btn-sprint-quit").textContent = "Quit";
    renderSprintHud();
    surface();
    show("sprint");
    $("sprint-input").focus();
    clearInterval(sprintTimerId);
    resetSprintTimer();
    sprintTimerId = setInterval(sprintTick, 100);
  }

  function resetSprintTimer() {
    sprintDeadline = Date.now() + SS.sprint.turnMs(sprint);
    sprintTick();
  }

  function renderSprintHud() {
    const n = sprint.found.length;
    $("sprint-count").textContent = `${n} ${SS.sprint.unit(sprint, n)}`;
    const best = Math.max(storage.getSprintBest(SS.sprint.bestKey(sprint)).artist, n);
    $("sprint-score").textContent = `Best ${best}`;
  }

  function sprintTick() {
    const remaining = Math.max(0, sprintDeadline - Date.now());
    $("sprint-time").textContent = Math.ceil(remaining / 1000);
    $("sprint-ring").style.strokeDashoffset = RING_LENGTH * (1 - remaining / SS.sprint.turnMs(sprint));
    $("sprint-timer").classList.toggle("low", remaining <= 3000);
    if (remaining <= 0) finishSprint();
  }

  function onSprintSubmit(e) {
    if (e) e.preventDefault();
    if (!sprint || sprint.done) return;
    const input = $("sprint-input");
    const text = input.value.trim();
    if (!text) return;
    const result = SS.sprint.submit(sprint, text);
    const err = $("sprint-error");
    if (result.status !== "ok") {
      err.textContent = result.status === "duplicate" ? `You've already got ${result.title}.` : result.message;
      const form = $("sprint-form");
      form.classList.remove("shake"); void form.offsetWidth; form.classList.add("shake");
      input.select();
      return;
    }
    SS.sprint.accept(sprint, result.found);
    err.textContent = "";
    input.value = "";
    resetSprintTimer();
    const n = sprint.found.length;
    const li = document.createElement("li");
    li.className = "found-item";
    li.innerHTML = `<span class="found-num">${n}</span><span class="found-title">${escapeHtml(result.found.title)}${result.found.sub ? `<small class="found-sub">${escapeHtml(result.found.sub)}</small>` : ""}</span><span class="found-pts">+1</span>`;
    $("sprint-found").prepend(li);
    renderSprintHud();
    setDepth(n / SS.sprint.FULL_DEPTH);
    spawnBubbles(6);
  }

  function finishSprint() {
    clearInterval(sprintTimerId);
    sprintTimerId = null;
    if (!sprint || sprint.done) return;
    sprint.done = true;
    lastPlayed = "sprint";
    const n = sprint.found.length;
    const key = SS.sprint.bestKey(sprint);
    const prevBest = storage.getSprintBest(key).artist;
    const isBest = storage.recordSprint(key, n);
    storage.recordGame(n); // also counts towards the home-screen stats
    surface();

    const d = SS.sprint.describe(sprint);
    $("results-label").textContent = `${d.resultTitle}: time's up`;
    $("final-score").textContent = n;
    $("final-max").textContent = ` ${SS.sprint.unit(sprint, n)}`;
    const missed = SS.sprint.missed(sprint);
    const bestLine = isBest && n ? (d.bestFor ? "New personal best for this singer! " : "New personal best! ")
      : prevBest ? (d.bestFor ? `Your best for ${d.bestFor}: ${prevBest}. ` : `Your best: ${prevBest}. `) : "";
    $("final-note").textContent = bestLine + (missed.length ? `You could also have said: ${missed.join(", ")}` : "You named every song we know!");

    const list = $("result-list");
    list.innerHTML = "";
    if (!n) list.innerHTML = `<li><span class="r-song miss">Nothing this time. Have another go!</span></li>`;
    sprint.found.forEach((f, i) => {
      const li = document.createElement("li");
      li.style.animationDelay = `${Math.min(i, 12) * 50}ms`;
      li.innerHTML = `
        <span class="r-artist">${escapeHtml(d.rowLabel(i, f))}</span>
        <span class="r-song">${escapeHtml(f.title)}</span>
        <span class="r-right"><span class="r-points">+1</span></span>`;
      list.appendChild(li);
    });
    show("results");
    $("btn-again").focus({ preventScroll: true });
  }

  // ---------- ready screen (before every game) ----------
  // Games: "song" / "singer" (7-question rounds), "songs" (one singer), "names", "anysongs".
  const GAME_INFO = {
    song: { title: "Guess the Rarest Song", desc: "7 singers, 25 seconds each. Name one of their songs. The rarer the song, the more points.", unit: "points", key: "round-song" },
    singer: { title: "Guess the Rarest Singer", desc: "7 categories, 25 seconds each. Name a singer that fits. The rarer the singer, the more points.", unit: "points", key: "round-singer" },
    names: { title: "Guess as Many Singers as Possible", desc: "15 seconds to name a singer or band. Each new one is 1 point and resets the timer.", unit: "points", key: "names" },
    anysongs: { title: "Guess as Many Songs as Possible", desc: "15 seconds to name any song. Each new one is 1 point and resets the timer. Add the singer if you like.", unit: "songs", key: "anysongs" }
  };
  let pending = null; // the game the Start button will launch

  function openReady(game, artistId = null) {
    pending = { game, artistId };
    const info = game === "songs"
      ? { title: `Songs by ${SS.ARTISTS_BY_ID[artistId].name}`, desc: "10 seconds to name a song. Each new one is 1 point and resets the timer.", unit: "songs", key: artistId }
      : GAME_INFO[game];
    const high = storage.getSprintBest(info.key).artist;
    $("ready-title").textContent = info.title;
    $("ready-desc").textContent = info.desc;
    $("ready-high").textContent = high;
    $("ready-unit").textContent = high ? info.unit : "No games yet. Set the first one!";
    surface();
    show("ready");
  }

  function startPending() {
    if (!pending) return;
    const { game, artistId } = pending;
    if (game === "song" || game === "singer") { storage.clearRound(); startRound(game); }
    else startSprint(game, artistId);
  }

  // ---------- wiring ----------
  $("btn-start").addEventListener("click", startPending);
  $("btn-ready-back").addEventListener("click", () => (pending && pending.game === "songs" ? openSprintSetup() : renderHome()));
  $("btn-sprint").addEventListener("click", openSprintSetup);
  $("btn-sprint-choose").addEventListener("click", openPicker);
  $("btn-sprint-random").addEventListener("click", () => openReady("songs", SS.sprint.randomArtistId()));
  $("btn-names").addEventListener("click", () => openReady("names"));
  $("btn-anysongs").addEventListener("click", () => openReady("anysongs"));
  $("btn-sprint-back").addEventListener("click", () =>
    $("sprint-picker").hidden ? renderHome() : openSprintSetup());
  $("picker-search").addEventListener("input", (e) => renderPicker(e.target.value));
  $("picker-search").addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault(); // don't let this Enter also press the next screen's Start button
      const first = $("picker-list").querySelector(".picker-item");
      if (first) first.click();
    }
  });
  $("sprint-submit").addEventListener("click", onSprintSubmit);
  $("sprint-input").addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.isComposing) onSprintSubmit(e);
  });
  let sprintQuitArmed = null;
  $("btn-sprint-quit").addEventListener("click", () => {
    const btn = $("btn-sprint-quit");
    if (!sprintQuitArmed) {
      btn.textContent = "Tap again to quit";
      sprintQuitArmed = setTimeout(() => { sprintQuitArmed = null; btn.textContent = "Quit"; }, 3000);
      return;
    }
    clearTimeout(sprintQuitArmed); sprintQuitArmed = null;
    clearInterval(sprintTimerId); sprint.done = true; renderHome();
  });

  $("btn-play").addEventListener("click", () => openReady("song"));
  $("btn-singer").addEventListener("click", () => openReady("singer"));
  $("btn-resume").addEventListener("click", () => { const r = storage.loadRound(); startRound(r.mode, r); });
  // Handle Enter and the button directly: sandboxed hosts block real form submission.
  $("answer-form").addEventListener("submit", onSubmit);
  $("btn-submit").addEventListener("click", onSubmit);
  $("answer-input").addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.isComposing) onSubmit(e);
  });
  $("btn-next").addEventListener("click", onNext);
  // Two-tap quit (no browser pop-up, which sandboxed pages block).
  let quitArmed = null;
  $("btn-quit").addEventListener("click", () => {
    const btn = $("btn-quit");
    if (!quitArmed) {
      btn.textContent = "Tap again to quit (progress is lost)";
      quitArmed = setTimeout(() => { quitArmed = null; btn.textContent = "Quit round"; }, 3000);
      return;
    }
    clearTimeout(quitArmed); quitArmed = null; btn.textContent = "Quit round";
    stopTimer(); storage.clearRound(); round = null; renderHome();
  });
  $("btn-again").addEventListener("click", () =>
    lastPlayed === "sprint" ? openReady(sprint.kind, sprint.artistId) : openReady(round.mode));
  $("btn-home").addEventListener("click", renderHome);
  $("btn-share").addEventListener("click", onShare);

  renderTierLegend();
  renderHome();
})();
