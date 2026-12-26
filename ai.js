// Les robots. Ils ne trichent pas : chaque décision n'utilise que la main du robot et ce qui est
// public (enchères, chien retourné, cartes jouées, poignées montrées).
// Pour jouer une carte, un robot imagine plusieurs répartitions possibles des cartes cachées,
// termine la donne dans chacune d'elles, et garde la carte qui rapporte le plus en moyenne.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./rules.js'));
  else root.TarotAI = factory(root.TarotRules);
})(typeof self !== 'undefined' ? self : this, function (R) {
  const { EXCUSE, PETIT, MONDE, TRUMP, suitOf, rankOf, isTrump, isKing, half } = R;
  const SAMPLES = { facile: 0, normal: 10, expert: 100 };

  // Force de main nécessaire pour prendre, réglée par simulation : [Petite, Garde, Garde sans, Garde contre]
  const THRESHOLDS = { 3: [45, 52, 70, 82], 4: [39, 44, 58, 68], 5: [29, 35, 50, 62] };

  const bySuit = (hand) => {
    const out = [[], [], [], [], []];
    for (const c of hand) if (c !== EXCUSE) out[suitOf(c)].push(c);
    return out;
  };

  // ---------- Évaluation d'une main ----------
  function strength(hand, n) {
    const suits = bySuit(hand);
    const trumps = suits[TRUMP];
    const usual = R.SETUP[n].cards * 21 / 78;
    let v = trumps.length * 2;
    if (hand.includes(MONDE)) v += 10;
    if (hand.includes(EXCUSE)) v += 8;
    if (hand.includes(PETIT)) v += Math.max(0, Math.min(9, 4 + (trumps.length - usual) * 2));
    for (const t of trumps) if (t >= 16) v += 2;
    for (let x = 0; x < 4; x++) {
      const has = (r) => suits[x].includes(R.card(x, r));
      if (has(14)) v += has(13) ? 10 : 6; else if (has(13)) v += 3;
      if (has(12)) v += 2;
      if (has(11)) v += 1;
      if (!suits[x].length) v += 5; else if (suits[x].length === 1) v += 3;
      if (suits[x].length > R.SETUP[n].cards / 3) v += (suits[x].length - R.SETUP[n].cards / 3) * 2;
    }
    return v;
  }

  function chooseBid(s) {
    const v = strength(s.hands[s.turn], s.n);
    let level = 0;
    THRESHOLDS[s.n].forEach((t, i) => { if (v >= t) level = i + 1; });
    return level > s.contract ? level : 0;
  }

  function chooseCall(s) {
    const hand = s.hands[s.turn];
    const suits = bySuit(hand);
    const worth = (c) => {
      const mine = suits[suitOf(c)];
      return (hand.includes(c) ? -100 : 0) + Math.min(mine.length, 5)
        + (mine.some((x) => rankOf(x) === 13) ? 3 : 0) - (mine.length ? 0 : 3);
    };
    return R.callable(s).slice().sort((a, b) => worth(b) - worth(a))[0];
  }

  // ---------- Écart : mettre des points à l'abri et se créer des coupes ----------
  function chooseDiscard(s) {
    const hand = s.hands[s.turn], count = s.chien.length;
    const { plain, trumps, need } = R.discardRules(hand, count);
    if (need) return plain.concat(trumps.slice().sort((a, b) => a - b).slice(0, need));
    const value = (out) => {
      let v = 0;
      for (const c of out) v += half(c) * 0.9;
      const suits = bySuit(hand.filter((c) => !out.includes(c)));
      for (let x = 0; x < 4; x++) {
        const k = suits[x], king = k.some(isKing);
        if (!k.length) v += 7; else if (k.length === 1 && !king) v += 3;
        if (!king) for (const c of k) if (half(c) > 1) v -= half(c) * (k.length < 4 ? 0.7 : 0.35);
        if (king && k.some((c) => rankOf(c) === 13)) v += 3;
      }
      return v;
    };
    let best = plain.slice().sort((a, b) => half(b) - half(a)).slice(0, count);
    let bestV = value(best);
    // Toutes les façons de vider des couleurs servent de point de départ
    for (let mask = 1; mask < 16; mask++) {
      const first = plain.filter((c) => mask >> suitOf(c) & 1), rest = plain.filter((c) => !(mask >> suitOf(c) & 1));
      const out = first.concat(rest.sort((a, b) => half(b) - half(a))).slice(0, count);
      const v = value(out);
      if (v > bestV) { best = out; bestV = v; }
    }
    for (let improved = true; improved;) {
      improved = false;
      for (let i = 0; i < count; i++) for (const c of plain) {
        if (best.includes(c)) continue;
        const out = best.slice(); out[i] = c;
        const v = value(out);
        if (v > bestV + 1e-9) { best = out; bestV = v; improved = true; }
      }
    }
    return best;
  }

  // ---------- Ce que le jeu a révélé ----------
  function knowledge(s) {
    const voids = Array.from({ length: s.n }, () => [false, false, false, false]);
    const maxTrump = Array(s.n).fill(21);
    for (const t of s.tricks.concat([s.trick])) {
      let lead = null, top = 0;
      for (const { p, c } of t.cards) {
        if (c === EXCUSE) continue;
        const x = suitOf(c);
        if (lead === null) lead = x;
        else {
          if (x !== lead && lead !== TRUMP) voids[p][lead] = true;
          if (x === TRUMP) { if (c < top) maxTrump[p] = Math.min(maxTrump[p], top - 1); } else if (x !== lead) maxTrump[p] = 0;
        }
        if (x === TRUMP && c > top) top = c;
      }
    }
    return { voids, maxTrump };
  }

  // Une répartition possible des cartes cachées, du point de vue du joueur `me`
  function imagine(s, me, rng) {
    const n = s.n, ASIDE = n;
    const seen = new Set(s.hands[me]);
    for (const t of s.tricks.concat([s.trick])) for (const x of t.cards) seen.add(x.c);
    for (const c of s.shownDiscard) seen.add(c);
    const opened = s.contract <= 2;
    const knowsAside = opened && me === s.taker;
    if (knowsAside) for (const c of s.aside) seen.add(c);

    const room = s.hands.map((h, p) => (p === me ? 0 : h.length));
    room.push(knowsAside ? 0 : s.aside.length - s.shownDiscard.length);
    const got = Array.from({ length: n + 1 }, () => []);
    const put = (c, p) => { got[p].push(c); room[p]--; seen.add(c); };

    for (const h of s.handfuls) if (h.p !== me) for (const c of h.cards) if (!seen.has(c)) put(c, h.p);
    if (opened && me !== s.taker) {
      // Rois, bouts et atouts du chien retourné sont forcément restés chez le preneur
      for (const c of s.chien) if (!seen.has(c) && (c <= 21 || isKing(c))) put(c, s.taker);
    }

    const { voids, maxTrump } = knowledge(s);
    const allowed = (c, p) => {
      if (p === ASIDE) return !opened || (c > 21 && !isKing(c));
      if (p === me) return false;
      if (c === EXCUSE) return true;
      return isTrump(c) ? c <= maxTrump[p] : !voids[p][suitOf(c)];
    };
    const weight = (c, p) => {
      if (p === s.taker) return c === s.called ? 0.05 : c <= 21 ? 1.7 : 1;
      return 1;
    };
    const hidden = [];
    for (let c = 0; c < 78; c++) {
      if (seen.has(c)) continue;
      const who = [];
      for (let p = 0; p <= n; p++) if (room[p] > 0 && allowed(c, p)) who.push(p);
      hidden.push({ c, who });
    }

    let result = null;
    for (let attempt = 0; attempt < 25 && !result; attempt++) {
      const strict = attempt < 24; // dernier recours : ignorer les déductions plutôt que bloquer
      const left = room.slice(), add = got.map((g) => g.slice());
      const order = hidden.map((h) => ({ h, k: h.who.length + rng() })).sort((a, b) => a.k - b.k);
      let ok = true;
      for (const { h } of order) {
        let total = 0;
        const from = strict ? h.who : left.map((_, p) => p);
        for (const p of from) if (left[p] > 0) total += left[p] * weight(h.c, p);
        if (!total) { ok = false; break; }
        let r = rng() * total, pick = -1;
        for (const p of from) if (left[p] > 0) { pick = p; r -= left[p] * weight(h.c, p); if (r < 0) break; }
        add[pick].push(h.c); left[pick]--;
      }
      if (ok) result = add;
    }

    const hands = result.slice(0, n);
    hands[me] = s.hands[me].slice();
    const aside = knowsAside ? s.aside.slice() : result[ASIDE].concat(s.shownDiscard);
    let partner = null;
    if (s.called !== null) {
      let holder = hands.findIndex((h) => h.includes(s.called));
      for (const t of s.tricks.concat([s.trick])) for (const x of t.cards) if (x.c === s.called) holder = x.p;
      if (holder >= 0 && holder !== s.taker) partner = holder;
    }
    return { ...s, hands, aside, partner };
  }

  const copy = (s) => ({
    ...s, hands: s.hands.slice(), tricks: s.tricks.slice(),
    trick: { leader: s.trick.leader, cards: s.trick.cards.slice() },
  });

  // ---------- Jeu « de bon sens », rapide : sert à finir les donnes imaginées ----------
  const keep = (c) => (c === PETIT ? 60 : c === MONDE ? 40 : isTrump(c) ? 4 + c * 0.3 : half(c) * 3 + rankOf(c) * 0.1);
  const lowest = (cards) => cards.reduce((a, b) => (keep(b) < keep(a) ? b : a));

  function instinct(s) {
    const options = R.legal(s);
    if (options.length === 1) return options[0];
    const p = s.turn, hand = s.hands[p], mine = R.inAttack(s, p);
    const hasExcuse = options.includes(EXCUSE);
    if (hasExcuse && hand.length === 2 && !s.tricks.every((t) => R.inAttack(s, t.winner) === mine)) return EXCUSE;
    const cards = options.filter((c) => c !== EXCUSE);
    const best = R.winning(s.trick.cards);
    if (!best) return leadCard(cards, hand, mine);

    const lead = R.leadSuit(s.trick.cards), last = s.trick.cards.length === s.n - 1;
    const ally = R.inAttack(s, best.p) === mine;
    const beats = (c) => (suitOf(c) === suitOf(best.c) ? c > best.c : isTrump(c));
    if (ally && (last || best.c >= 19 && best.c <= 21)) {
      const gift = (c) => (c === PETIT ? 20 : c === MONDE ? -20 : isKing(c) ? 5 : isTrump(c) ? -c * 0.1 : half(c));
      return cards.reduce((a, b) => (gift(b) > gift(a) ? b : a));
    }
    const winners = cards.filter(beats);
    const low = lowest(cards);
    if (winners.length) {
      if (suitOf(winners[0]) !== TRUMP) {
        if (last) return winners.reduce((a, b) => (b > a ? b : a));
        const king = winners.find(isKing);
        if (king && lead === suitOf(king)) return king;
      } else if (last) return winners.includes(PETIT) ? PETIT : Math.min(...winners);
    }
    if (hasExcuse && (low === PETIT || half(low) >= 5)) return EXCUSE;
    return low;
  }

  function leadCard(cards, hand, attack) {
    const suits = bySuit(cards);
    const trumps = suits[TRUMP];
    if (attack && trumps.length > hand.length * 0.6 && Math.max(...trumps) >= 15) return Math.max(...trumps);
    let best = null, bestV = -Infinity;
    for (let x = 0; x < 4; x++) {
      if (!suits[x].length) continue;
      const king = suits[x].find(isKing);
      const v = suits[x].length + (king && suits[x].length <= 4 ? 3 : 0);
      if (v > bestV) { bestV = v; best = king && suits[x].length <= 4 ? king : lowest(suits[x]); }
    }
    return best !== null ? best : lowest(cards);
  }

  function finish(s) {
    while (s.phase === 'play') R.play(s, instinct(s));
    return s;
  }

  // Deux cartes voisines de même valeur se jouent de la même façon : n'en étudier qu'une
  function distinct(options) {
    const sorted = options.slice().sort((a, b) => a - b);
    return sorted.filter((c, i) => !(i && sorted[i - 1] === c - 1 && c > 1 && suitOf(c) === suitOf(c - 1) && half(c) === half(c - 1)));
  }

  function choosePlay(s, level, rng) {
    const me = s.turn;
    const options = distinct(R.legal(s));
    if (options.length === 1) return options[0];
    const samples = SAMPLES[level];
    if (!samples) return instinct(imagine(s, me, rng));
    const total = options.map(() => 0);
    for (let k = 0; k < samples; k++) {
      const world = imagine(s, me, rng);
      options.forEach((c, i) => {
        const w = copy(world);
        R.play(w, c);
        total[i] += R.score(finish(w)).delta[me];
      });
    }
    let best = 0;
    options.forEach((c, i) => { if (total[i] > total[best] || total[i] === total[best] && keep(c) < keep(options[best])) best = i; });
    return options[best];
  }

  // Chelem annoncé seulement s'il passe dans presque toutes les répartitions imaginées
  function chooseSlam(s, rng) {
    const hand = s.hands[s.taker];
    if (strength(hand, s.n) < THRESHOLDS[s.n][3]) return false;
    let ok = 0;
    for (let k = 0; k < 40; k++) {
      const w = copy(imagine(s, s.taker, rng));
      R.startPlay(w, true);
      if (R.score(finish(w)).slamSide === 'atk') ok++;
    }
    return ok >= 36;
  }

  return { SAMPLES, THRESHOLDS, strength, chooseBid, chooseCall, chooseDiscard, chooseSlam, choosePlay, imagine, instinct, knowledge };
});
