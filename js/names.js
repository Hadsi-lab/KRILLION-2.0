/*
 * Name pool for "Guess as many singers as possible": every singer, every band,
 * and every song-mode artist, de-duplicated. Most famous first, so partial names
 * ("Michael", "Arctic") resolve to the best-known match.
 */
window.SS = window.SS || {};

(function () {
  let pool = null;
  let index = null;

  function build() {
    const seen = new Set();
    pool = [];
    const add = (title, aliases = []) => {
      const key = SS.validation.normalize(title);
      if (!key || seen.has(key)) return;
      seen.add(key);
      pool.push({ title, aliases });
    };
    const singers = SS.singers.list.slice().sort((a, b) => b.popularity - a.popularity);
    const bands = SS.BANDS_RAW.trim().split("\n").map((line) => {
      const [name, ...aliases] = line.split("|").map((s) => s.trim());
      return { name, aliases: aliases.filter(Boolean) };
    });
    // Interleave so famous singers and famous bands both come before obscure ones.
    const n = Math.max(singers.length, bands.length);
    for (let i = 0; i < n; i++) {
      if (singers[i]) add(singers[i].name, singers[i].aliases);
      if (bands[i]) add(bands[i].name, bands[i].aliases);
    }
    SS.ARTISTS.forEach((a) => add(a.name));
    index = SS.validation.buildIndex(pool);
  }

  SS.names = {
    /** Canonical name of a known singer/band, or null. */
    match(input) {
      if (!index) build();
      const hit = SS.validation.matchIndex(index, input, { partial: "name" });
      return hit ? hit.title : null;
    },
    /** Well-known names, for "you could also have said". */
    famous(count) {
      if (!pool) build();
      return pool.slice(0, count).map((p) => p.title);
    },
    size() {
      if (!pool) build();
      return pool.length;
    }
  };
})();
