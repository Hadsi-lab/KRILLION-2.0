/*
 * Answer validation: matches typed text against song titles or singer names
 * (case, punctuation, aliases, small typos, partial names). Knows nothing about scoring.
 */
window.SS = window.SS || {};

(function () {
  // Lowercase words without accents/punctuation; drops a leading "the/a/an".
  function words(text) {
    return String(text)
      .normalize("NFD").replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/&/g, " and ")
      .replace(/['’‘`]/g, "")
      .replace(/[^a-z0-9 ]+/g, " ")
      .trim()
      .replace(/^(the|a|an) /, "")
      .split(/\s+/)
      .filter(Boolean);
  }

  function normalize(text) {
    return words(text).join("");
  }

  // Keys a title can be matched by: full title, title without "(...)",
  // and the bracketed part itself when it is a substantial phrase.
  function keysForTitle(title) {
    const keys = new Set([normalize(title)]);
    const stripped = title.replace(/\([^)]*\)/g, " ").trim();
    if (stripped) keys.add(normalize(stripped));
    const inner = (title.match(/\(([^)]*)\)/g) || []).map((m) => normalize(m.slice(1, -1)));
    inner.filter((k) => k.length >= 8).forEach((k) => keys.add(k));
    keys.delete("");
    return [...keys];
  }

  // Edit distance where a missing, extra or wrong letter, or two swapped
  // neighbouring letters ("Coldpaly"), each count as one typo.
  function typoDistance(a, b) {
    if (a === b) return 0;
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) {
      for (let j = 1; j <= b.length; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
    return d[a.length][b.length];
  }

  // Typos allowed grow with length (letters only, spaces ignored). Very short answers must be exact.
  function allowedTypos(len) {
    if (len <= 3) return 0;
    if (len <= 6) return 1;
    if (len <= 10) return 2;
    return 3;
  }

  // A typed word matches a name word exactly, or with one typo if it's 6+ letters.
  function wordMatches(typed, word) {
    return typed === word || (typed.length >= 6 && word.length >= 6 && typoDistance(typed, word) <= 1);
  }

  /**
   * items: [{ title, tier, aliases? }], most popular first -> searchable entries.
   * entries.words holds each name split into words, for partial-name matching.
   */
  function buildIndex(items) {
    const entries = [];
    entries.words = [];
    items.forEach((item) => {
      [item.title, ...(item.aliases || [])].forEach((name) => {
        keysForTitle(name).forEach((key) => entries.push({ key, item }));
        const stripped = name.replace(/\([^)]*\)/g, " ");
        entries.words.push({ tokens: words(stripped), item });
      });
    });
    return entries;
  }

  /*
   * Partial match: the typed words are the start of a name ("Michael" -> Michael Jackson,
   * "Bohemian" -> Bohemian Rhapsody), or with mode "name", a surname ("Swift").
   * Returns the first (most popular) match.
   */
  function partialMatch(entries, input, mode) {
    const typed = words(input);
    if (typed.join("").length < 3) return null;
    for (const w of entries.words) {
      if (w.tokens.length <= typed.length) continue;
      const prefix = typed.every((t, i) => wordMatches(t, w.tokens[i]));
      const surname = mode === "name" && typed.length === 1 && wordMatches(typed[0], w.tokens[w.tokens.length - 1]);
      if (prefix || surname) return w.item;
    }
    return null;
  }

  /**
   * Returns the matched item, or null. Exact key first, then (if options.partial is
   * "prefix" or "name") a partial name, then the closest typo match.
   */
  function matchIndex(entries, input, options = {}) {
    const key = normalize(input);
    if (key.length < 1) return null;
    const exact = entries.find((e) => e.key === key);
    if (exact) return exact.item;
    const partial = options.partial ? partialMatch(entries, input, options.partial) : null;
    if (partial) return partial;
    let best = null;
    for (const e of entries) {
      const limit = allowedTypos(Math.min(e.key.length, key.length));
      if (limit === 0 || Math.abs(e.key.length - key.length) > limit) continue;
      const d = typoDistance(key, e.key);
      if (d <= limit && (!best || d < best.d)) best = { d, e };
    }
    return best ? best.e.item : null;
  }

  /**
   * Like matchIndex, but returns every item tied for the best match (in index
   * order, i.e. most popular first). Used when several songs share a title.
   */
  function candidates(entries, input, options = {}) {
    const key = normalize(input);
    if (!key) return [];
    const uniq = (items) => [...new Set(items)];
    const exact = uniq(entries.filter((e) => e.key === key).map((e) => e.item));
    if (exact.length) return exact;
    if (options.partial) {
      const typed = words(input);
      if (typed.join("").length >= 3) {
        const partial = uniq(entries.words
          .filter((w) => w.tokens.length > typed.length && typed.every((t, i) => wordMatches(t, w.tokens[i])))
          .map((w) => w.item));
        if (partial.length) return partial;
      }
    }
    let bestD = Infinity, best = [];
    for (const e of entries) {
      const limit = allowedTypos(Math.min(e.key.length, key.length));
      if (limit === 0 || Math.abs(e.key.length - key.length) > limit) continue;
      const d = typoDistance(key, e.key);
      if (d > limit) continue;
      if (d < bestD) { bestD = d; best = [e.item]; } else if (d === bestD) best.push(e.item);
    }
    return uniq(best);
  }

  const songIndexCache = {};
  // The data lists songs from most to least popular (grouped by tier); the scored
  // tier comes from each song's rank, using the shared tier shares in scoring.js.
  function songItems(artistId) {
    const artist = SS.ARTISTS_BY_ID[artistId];
    const titles = artist.tiers.flat();
    return titles.map((title, i) => ({
      title, tier: SS.scoring.tierForRank(i, titles.length), aliases: (artist.aliases || {})[title] || []
    }));
  }

  function songIndex(artistId) {
    if (songIndexCache[artistId]) return songIndexCache[artistId];
    return (songIndexCache[artistId] = buildIndex(songItems(artistId)));
  }

  SS.validation = {
    normalize,
    buildIndex,
    matchIndex,
    candidates,
    songItems,
    /** Song mode: returns { title, tier } or null if not a known song by the artist. */
    match(artistId, input) {
      const item = matchIndex(songIndex(artistId), input, { partial: "prefix" });
      return item ? { title: item.title, tier: item.tier } : null;
    }
  };
})();
