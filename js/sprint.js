/*
 * "Guess as many as you can" modes. Each correct new answer is 1 point and resets
 * the timer; the game ends when the timer runs out. Pure state, no DOM.
 *   kind "songs": songs by one artist, 10 seconds each
 *   kind "names": any singer or band, 15 seconds each
 */
window.SS = window.SS || {};

SS.sprint = {
  KINDS: {
    songs: { turnMs: 10000, unit: ["song", "songs"] },
    names: { turnMs: 15000, unit: ["point", "points"] }
  },
  /** Number of answers at which the background reaches its deepest point. */
  FULL_DEPTH: 30,

  randomArtistId() {
    const list = SS.ARTISTS;
    return list[Math.floor(Math.random() * list.length)].id;
  },

  start(kind, artistId = null) {
    return { kind, artistId, found: [], done: false };
  },

  turnMs(state) { return this.KINDS[state.kind].turnMs; },
  unit(state, n) { return this.KINDS[state.kind].unit[n === 1 ? 0 : 1]; },
  /** Key used for saving best scores. */
  bestKey(state) { return state.kind === "names" ? "names" : state.artistId; },
  total(state) { return state.found.length; },

  /** { status: "ok", found } | { status: "duplicate", title } | { status: "invalid" } */
  submit(state, text) {
    if (state.done) return null;
    const title = state.kind === "names"
      ? SS.names.match(text)
      : (SS.validation.match(state.artistId, text) || {}).title;
    if (!title) return { status: "invalid" };
    if (state.found.some((f) => f.title === title)) return { status: "duplicate", title };
    const found = { title };
    state.found.push(found);
    return { status: "ok", found };
  },

  /** A few answers the player didn't give. */
  missed(state, count = 3) {
    const got = new Set(state.found.map((f) => f.title));
    const options = state.kind === "names"
      ? SS.names.famous(120)
      : SS.validation.songItems(state.artistId).map((s) => s.title);
    return options.filter((t) => !got.has(t)).sort(() => Math.random() - 0.5).slice(0, count);
  }
};
