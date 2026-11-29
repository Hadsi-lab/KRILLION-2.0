/*
 * "Guess as many songs as you can by the singer": one artist, 10 seconds to name
 * a song; each correct new song is 1 point and resets the timer. The game ends
 * when the timer runs out. Pure state, no DOM.
 */
window.SS = window.SS || {};

SS.sprint = {
  TURN_MS: 10000,
  /** Number of songs at which the background reaches its deepest point. */
  FULL_DEPTH_SONGS: 30,

  randomArtistId() {
    const list = SS.ARTISTS;
    return list[Math.floor(Math.random() * list.length)].id;
  },

  start(artistId) {
    return { artistId, found: [], done: false };
  },

  total(state) { return state.found.length; },

  /** { status: "ok", found } | { status: "duplicate", title } | { status: "invalid" } */
  submit(state, text) {
    if (state.done) return null;
    const m = SS.validation.match(state.artistId, text);
    if (!m) return { status: "invalid" };
    if (state.found.some((f) => f.title === m.title)) return { status: "duplicate", title: m.title };
    const found = { title: m.title };
    state.found.push(found);
    return { status: "ok", found };
  },

  /** A few of the artist's songs the player didn't name. */
  missed(state, count = 3) {
    const got = new Set(state.found.map((f) => f.title));
    return SS.validation.songItems(state.artistId)
      .filter((s) => !got.has(s.title))
      .sort(() => Math.random() - 0.5)
      .slice(0, count)
      .map((s) => s.title);
  }
};
