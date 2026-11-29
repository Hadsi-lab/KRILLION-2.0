/*
 * "Guess as many as you can" modes. Each correct new answer is 1 point and resets
 * the timer; the game ends when the timer runs out. Pure state, no DOM.
 *   kind "songs":    songs by one artist, 10 seconds each
 *   kind "names":    any singer or band, 15 seconds each
 *   kind "anysongs": any song by any artist in the game, 15 seconds each;
 *                    the singer is optional ("Hello", "Hello by Adele", "Adele - Hello")
 */
window.SS = window.SS || {};

(function () {
  // ---- any-song matching ----
  let allSongs = null, songIndex = null, artistIndex = null;
  function buildAnySongs() {
    allSongs = [];
    SS.ARTISTS.forEach((a) => SS.validation.songItems(a.id).forEach((s) =>
      allSongs.push({ title: s.title, aliases: s.aliases, tier: s.tier, artistId: a.id })));
    allSongs.sort((x, y) => x.tier - y.tier); // most popular first
    songIndex = SS.validation.buildIndex(allSongs);
    artistIndex = SS.validation.buildIndex(SS.ARTISTS.map((a) => ({ title: a.name, artistId: a.id })));
  }

  // Ways a player might add the singer. Each returns [song, artist] guesses to try.
  function splitArtist(text) {
    const out = [];
    let m;
    if ((m = text.match(/^(.+?)\s+by\s+(.+)$/i))) out.push([m[1], m[2]]);
    if ((m = text.match(/^(.+?)\s+[-–—:]\s+(.+)$/))) { out.push([m[1], m[2]]); out.push([m[2], m[1]]); }
    if ((m = text.match(/^(.+?)\s*\(([^()]+)\)\s*$/))) out.push([m[1], m[2]]);
    return out;
  }

  const songKey = (artistId, title) => `${artistId}::${title}`;

  function matchAnySong(state, text) {
    if (!songIndex) buildAnySongs();
    const got = new Set(state.found.map((f) => f.key));
    // 1. "Song by Artist" style, when the artist part is a known artist.
    for (const [songPart, artistPart] of splitArtist(text)) {
      const artist = SS.validation.matchIndex(artistIndex, artistPart, { partial: "name" });
      if (!artist) continue;
      const m = SS.validation.match(artist.artistId, songPart);
      if (!m) return { status: "invalid", message: `We don't know "${songPart.trim()}" as a song by ${artist.title}.` };
      const key = songKey(artist.artistId, m.title);
      if (got.has(key)) return { status: "duplicate", title: `${m.title} by ${artist.title}` };
      return { status: "ok", found: { key, title: m.title, sub: artist.title } };
    }
    // 2. Just a song title: most popular match the player hasn't used yet.
    const cands = SS.validation.candidates(songIndex, text, { partial: "prefix" });
    if (!cands.length) return { status: "invalid", message: `We don't know "${text}" as a song.` };
    const next = cands.find((c) => !got.has(songKey(c.artistId, c.title)));
    if (!next) return { status: "duplicate", title: cands[0].title };
    const name = SS.ARTISTS_BY_ID[next.artistId].name;
    return { status: "ok", found: { key: songKey(next.artistId, next.title), title: next.title, sub: name } };
  }

  SS.sprint = {
    KINDS: {
      songs: { turnMs: 10000, unit: ["song", "songs"] },
      names: { turnMs: 15000, unit: ["point", "points"] },
      anysongs: { turnMs: 15000, unit: ["song", "songs"] }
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
    bestKey(state) { return state.kind === "songs" ? state.artistId : state.kind; },
    total(state) { return state.found.length; },

    /** Text shown for each kind of game. */
    describe(state) {
      if (state.kind === "names") return {
        label: "Name as many as you can", heading: "Singers & bands", placeholder: "Type a singer or band…",
        resultTitle: "Singers & bands", rowLabel: (i) => `${i + 1}`, bestFor: ""
      };
      if (state.kind === "anysongs") return {
        label: "Name as many as you can", heading: "Any songs", placeholder: "Type a song (add “by singer” if you like)…",
        resultTitle: "Any songs", rowLabel: (i, f) => `${i + 1} · ${f.sub}`, bestFor: ""
      };
      const name = SS.ARTISTS_BY_ID[state.artistId].name;
      return {
        label: "Name as many songs as you can by", heading: name, placeholder: "Type a song title…",
        resultTitle: name, rowLabel: (i) => `Song ${i + 1}`, bestFor: name
      };
    },

    /** { status: "ok", found } | { status: "duplicate", title } | { status: "invalid", message } */
    submit(state, text) {
      if (state.done) return null;
      if (state.kind === "anysongs") return matchAnySong(state, text);
      const title = state.kind === "names"
        ? SS.names.match(text)
        : (SS.validation.match(state.artistId, text) || {}).title;
      if (!title) {
        const message = state.kind === "names"
          ? `We don't know "${text}" as a singer or band.`
          : `We don't know "${text}" as a song by ${SS.ARTISTS_BY_ID[state.artistId].name}.`;
        return { status: "invalid", message };
      }
      if (state.found.some((f) => f.title === title)) return { status: "duplicate", title };
      const found = { title };
      state.found.push(found);
      return { status: "ok", found };
    },

    /** Adds an accepted answer (anysongs matching doesn't mutate state itself). */
    accept(state, found) {
      if (!state.found.includes(found)) state.found.push(found);
    },

    /** A few answers the player didn't give. */
    missed(state, count = 3) {
      if (state.kind === "anysongs") {
        if (!allSongs) buildAnySongs();
        const got = new Set(state.found.map((f) => f.key));
        return allSongs.filter((s) => s.tier === 0 && !got.has(songKey(s.artistId, s.title)))
          .sort(() => Math.random() - 0.5).slice(0, count)
          .map((s) => `${s.title} (${SS.ARTISTS_BY_ID[s.artistId].name})`);
      }
      const got = new Set(state.found.map((f) => f.title));
      const options = state.kind === "names"
        ? SS.names.famous(120)
        : SS.validation.songItems(state.artistId).map((s) => s.title);
      return options.filter((t) => !got.has(t)).sort(() => Math.random() - 0.5).slice(0, count);
    }
  };
})();
