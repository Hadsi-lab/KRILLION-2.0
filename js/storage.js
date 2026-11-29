/* Player profile & progress persistence (localStorage). */
window.SS = window.SS || {};

(function () {
  const KEY = "snuffleupagus-songs.v1";

  function load() {
    try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; }
  }
  function save(data) {
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* storage unavailable */ }
  }
  function today() {
    const d = new Date();
    return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  }

  SS.storage = {
    getStats() {
      const s = load().stats || {};
      const isToday = s.day === today();
      return {
        totalPoints: s.totalPoints || 0,
        roundsPlayed: s.roundsPlayed || 0,
        bestScore: s.bestScore || 0,
        roundsToday: isToday ? s.roundsToday || 0 : 0,
        bestToday: isToday ? s.bestToday || 0 : 0,
        day: today()
      };
    },

    /** Adds a finished game from any mode to the home-screen stats. */
    recordGame(score, { clearRound = false } = {}) {
      const data = load();
      const s = this.getStats();
      s.totalPoints += score;
      s.roundsPlayed += 1;
      s.bestScore = Math.max(s.bestScore, score);
      s.roundsToday += 1;
      s.bestToday = Math.max(s.bestToday, score);
      data.stats = s;
      if (clearRound) delete data.current;
      save(data);
      return s;
    },

    /** Records a finished 7-question round and clears it from "resume". */
    recordRound(score) {
      return this.recordGame(score, { clearRound: true });
    },

    /** Best number of songs in one "guess as many as you can" game, overall and per artist. */
    getSprintBest(artistId) {
      const b = load().sprintBest || {};
      return { overall: b.overall || 0, artist: (b.byArtist || {})[artistId] || 0 };
    },

    /** Records a finished game; returns whether it beat the player's best for that artist. */
    recordSprint(artistId, count) {
      const data = load();
      const b = data.sprintBest || { overall: 0, byArtist: {} };
      b.byArtist = b.byArtist || {};
      const prev = b.byArtist[artistId] || 0;
      b.byArtist[artistId] = Math.max(prev, count);
      if (SS.ARTISTS_BY_ID[artistId]) b.overall = Math.max(b.overall || 0, count); // overall = one-singer song games only
      data.sprintBest = b;
      save(data);
      return count > prev;
    },

    saveRound(round) { const d = load(); d.current = round; save(d); },
    loadRound() {
      const r = load().current;
      return r && r.mode && SS.modes[r.mode] ? r : null; // ignore rounds saved by older versions
    },
    clearRound() { const d = load(); delete d.current; save(d); }
  };
})();
