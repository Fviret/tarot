// Règles du tarot à 3, 4 et 5 joueurs. Aucun affichage ici : tout est testé par tests/tarot.test.js.
//
// Une carte est un nombre : 0 = Excuse, 1 à 21 = atouts, puis 4 couleurs de 14 cartes
// (1 à 10, Valet 11, Cavalier 12, Dame 13, Roi 14).
// Les joueurs sont numérotés dans le sens du jeu : le joueur suivant est le voisin de droite.
// Les points sont comptés en demi-points (182 au total) pour rester en nombres entiers.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TarotRules = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  const EXCUSE = 0, PETIT = 1, MONDE = 21;
  const TRUMP = 4; // « couleur » des atouts
  const SUITS = ['pique', 'cœur', 'trèfle', 'carreau'];
  const CONTRACTS = ['Passe', 'Petite', 'Garde', 'Garde sans', 'Garde contre'];
  const MULT = [0, 1, 2, 4, 6];
  const TARGETS = [56, 51, 41, 36]; // points à faire selon le nombre de bouts
  const SETUP = {
    3: { cards: 24, dog: 6, packet: 4, handful: [13, 15, 18] },
    4: { cards: 18, dog: 6, packet: 3, handful: [10, 13, 15] },
    5: { cards: 15, dog: 3, packet: 3, handful: [8, 10, 13] },
  };
  const HANDFUL_NAMES = ['', 'Simple poignée', 'Double poignée', 'Triple poignée'];
  const HANDFUL_BONUS = [0, 20, 30, 40];

  const suitOf = (c) => (c === EXCUSE ? -1 : c <= 21 ? TRUMP : Math.floor((c - 22) / 14));
  const rankOf = (c) => (c <= 21 ? c : ((c - 22) % 14) + 1);
  const card = (suit, rank) => (suit === TRUMP ? rank : 22 + suit * 14 + rank - 1);
  const isTrump = (c) => c >= 1 && c <= 21;
  const isOudler = (c) => c === EXCUSE || c === PETIT || c === MONDE;
  const isKing = (c) => c > 21 && rankOf(c) === 14;
  const half = (c) => {
    if (isOudler(c)) return 9;
    if (c <= 21) return 1;
    return [9, 7, 5, 3][14 - rankOf(c)] || 1;
  };
  const sumHalf = (cards) => cards.reduce((t, c) => t + half(c), 0);
  const minus = (a, b) => a.filter((c) => !b.includes(c));

  // ---------- Donne ----------
  function deal(n, dealer, rng) {
    const deck = Array.from({ length: 78 }, (_, i) => i);
    for (let i = 77; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    const { dog, packet } = SETUP[n];
    const packets = (78 - dog) / packet;
    // Le chien se constitue carte par carte, jamais avec la première ni la dernière du paquet
    const gaps = new Set();
    while (gaps.size < dog) gaps.add(Math.floor(rng() * (packets - 1)));
    const hands = Array.from({ length: n }, () => []);
    const chien = [];
    let at = 0;
    for (let i = 0; i < packets; i++) {
      hands[(dealer + 1 + i) % n].push(...deck.slice(at, at + packet));
      at += packet;
      if (gaps.has(i)) chien.push(deck[at++]);
    }
    return fromHands(n, dealer, hands, chien);
  }

  const hasLonePetit = (hand) => hand.includes(PETIT) && !hand.includes(EXCUSE) && hand.filter(isTrump).length === 1;

  function fromHands(n, dealer, hands, chien) {
    const lone = hands.findIndex(hasLonePetit);
    return {
      n, dealer, hands, chien,
      phase: lone >= 0 ? 'petitsec' : 'bid', lonePetit: lone,
      turn: (dealer + 1) % n,
      bids: Array(n).fill(null),
      taker: null, contract: 0,
      called: null, partner: null,
      aside: [], shownDiscard: [],
      slam: false, handfuls: [], handfulAsked: Array(n).fill(false),
      trick: { leader: null, cards: [] }, tricks: [],
    };
  }

  // ---------- Enchères : un seul tour de parole ----------
  function bid(s, level) {
    if (s.phase !== 'bid') throw new Error('Ce ne sont pas les enchères');
    if (level !== 0 && (level <= s.contract || level > 4)) throw new Error('Il faut surenchérir ou passer');
    s.bids[s.turn] = level;
    if (level) { s.contract = level; s.taker = s.turn; }
    s.turn = (s.turn + 1) % s.n;
    if (s.contract === 4 || s.bids[s.turn] !== null) endAuction(s);
  }

  function endAuction(s) {
    if (s.taker === null) { s.phase = 'passed'; return; }
    s.turn = s.taker;
    if (s.n === 5) s.phase = 'call'; else openDog(s);
  }

  // ---------- Roi appelé (à 5) ----------
  // Un Roi ; une Dame seulement si le preneur a les 4 Rois, un Cavalier s'il a aussi les 4 Dames...
  function callable(s) {
    const hand = s.hands[s.taker];
    let rank = 14;
    while (rank > 11 && [0, 1, 2, 3].every((x) => hand.includes(card(x, rank)))) rank--;
    return [0, 1, 2, 3].map((x) => card(x, rank));
  }

  function call(s, c) {
    if (s.phase !== 'call' || !callable(s).includes(c)) throw new Error('Carte impossible à appeler');
    s.called = c;
    const holder = s.hands.findIndex((h) => h.includes(c));
    // Roi au chien ou dans sa propre main : le preneur joue seul contre quatre
    s.partner = holder >= 0 && holder !== s.taker ? holder : null;
    openDog(s);
  }

  // ---------- Chien et écart ----------
  function openDog(s) {
    if (s.contract <= 2) {
      s.hands[s.taker] = s.hands[s.taker].concat(s.chien);
      s.phase = 'discard';
    } else {
      s.aside = s.chien.slice(); // jamais regardé avant la fin de la donne
      s.phase = 'slam';
    }
  }

  // Ni Roi ni bout ; un atout seulement si on ne peut pas faire autrement
  function discardRules(hand, count) {
    const plain = hand.filter((c) => c > 21 && !isKing(c));
    const trumps = hand.filter((c) => isTrump(c) && !isOudler(c));
    const need = Math.max(0, count - plain.length);
    return { plain, trumps: need ? trumps : [], need };
  }

  function canDiscard(hand, cards, count) {
    if (cards.length !== count || new Set(cards).size !== count) return false;
    const r = discardRules(hand, count);
    return cards.every((c) => r.plain.includes(c) || r.trumps.includes(c)) && cards.filter(isTrump).length === r.need;
  }

  function discard(s, cards) {
    if (s.phase !== 'discard' || !canDiscard(s.hands[s.taker], cards, s.chien.length)) throw new Error('Écart interdit');
    s.aside = cards.slice();
    s.shownDiscard = cards.filter(isTrump); // un atout écarté se montre
    s.hands[s.taker] = minus(s.hands[s.taker], cards);
    s.phase = 'slam';
  }

  // ---------- Chelem annoncé : l'annonceur entame ----------
  function startPlay(s, slam) {
    if (s.phase !== 'slam') throw new Error('Trop tôt pour jouer');
    s.slam = !!slam;
    s.turn = slam ? s.taker : (s.dealer + 1) % s.n;
    s.trick = { leader: s.turn, cards: [] };
    s.phase = 'play';
  }

  // ---------- Poignées ----------
  function handfulFor(hand, n) {
    const trumps = hand.filter(isTrump).sort((a, b) => b - a);
    const total = trumps.length + (hand.includes(EXCUSE) ? 1 : 0);
    const level = SETUP[n].handful.filter((x) => total >= x).length;
    if (!level) return null;
    const size = SETUP[n].handful[level - 1];
    // L'Excuse n'est montrée que s'il n'y a plus d'autre atout à montrer
    const cards = trumps.length >= size
      ? trumps.filter((c) => c !== PETIT || trumps.length === size).slice(-size)
      : trumps.concat(EXCUSE);
    return { level, cards };
  }

  // Une poignée se présente juste avant de jouer sa première carte
  function pendingHandful(s) {
    if (s.phase !== 'play' || s.tricks.length || s.handfulAsked[s.turn]) return null;
    return handfulFor(s.hands[s.turn], s.n);
  }

  function answerHandful(s, show) {
    const h = pendingHandful(s);
    if (h && show) s.handfuls.push({ p: s.turn, level: h.level, cards: h.cards });
    s.handfulAsked[s.turn] = true;
  }

  // ---------- Jeu de la carte ----------
  function leadSuit(cards) {
    for (const x of cards) if (x.c !== EXCUSE) return suitOf(x.c);
    return null; // rien, ou seulement l'Excuse : la carte suivante fixe la couleur
  }

  function topTrump(cards) {
    let top = 0;
    for (const x of cards) if (isTrump(x.c) && x.c > top) top = x.c;
    return top;
  }

  function legal(s) {
    const hand = s.hands[s.turn];
    const lead = leadSuit(s.trick.cards);
    if (lead === null) {
      // À 5, la couleur du Roi appelé est interdite à l'entame, sauf le Roi lui-même
      if (s.called !== null && !s.tricks.length && !s.trick.cards.length) {
        const ok = hand.filter((c) => suitOf(c) !== suitOf(s.called) || c === s.called);
        if (ok.length) return ok;
      }
      return hand.slice();
    }
    const excuse = hand.includes(EXCUSE) ? [EXCUSE] : [];
    if (lead !== TRUMP) {
      const same = hand.filter((c) => suitOf(c) === lead);
      if (same.length) return same.concat(excuse);
    }
    const trumps = hand.filter(isTrump);
    if (!trumps.length) return hand.slice();
    const top = topTrump(s.trick.cards);
    const over = trumps.filter((c) => c > top);
    return (over.length ? over : trumps).concat(excuse);
  }

  // Carte maîtresse d'un pli ({p, c}) ; null s'il n'y a que l'Excuse
  function winning(cards) {
    const lead = leadSuit(cards);
    let best = null;
    for (const x of cards) {
      if (x.c === EXCUSE) continue;
      if (!best) { best = x; continue; }
      const a = suitOf(x.c), b = suitOf(best.c);
      if (a === b ? x.c > best.c : a === TRUMP && b === lead) best = x;
    }
    return best;
  }

  const inAttack = (s, p) => p === s.taker || p === s.partner;

  function play(s, c) {
    if (s.phase !== 'play') throw new Error('La donne ne se joue pas');
    if (!legal(s).includes(c)) throw new Error('Carte interdite');
    const p = s.turn;
    s.hands[p] = s.hands[p].filter((x) => x !== c);
    s.trick.cards.push({ p, c });
    if (s.trick.cards.length < s.n) { s.turn = (p + 1) % s.n; return null; }
    let winner = winning(s.trick.cards).p;
    const last = s.tricks.length === SETUP[s.n].cards - 1;
    if (last) {
      // Chelem : l'Excuse gardée pour la fin remporte le dernier pli
      const ex = s.trick.cards.find((x) => x.c === EXCUSE);
      if (ex && s.tricks.every((t) => inAttack(s, t.winner) === inAttack(s, ex.p))) winner = ex.p;
    }
    const done = { leader: s.trick.leader, cards: s.trick.cards, winner };
    s.tricks.push(done);
    s.trick = { leader: winner, cards: [] };
    s.turn = winner;
    if (last) s.phase = 'end';
    return done;
  }

  // ---------- Décompte ----------
  function score(s) {
    const piles = { atk: [], def: [] };
    const side = (p) => (inAttack(s, p) ? 'atk' : 'def');
    const other = (x) => (x === 'atk' ? 'def' : 'atk');
    piles[s.contract === 4 ? 'def' : 'atk'].push(...s.aside);
    const count = s.tricks.length;
    const slamSide = ['atk', 'def'].find((x) => s.tricks.every((t) => side(t.winner) === x)) || null;
    let owes = null; // camp qui doit une carte basse en échange de son Excuse
    s.tricks.forEach((t, i) => {
      const w = side(t.winner);
      for (const { p, c } of t.cards) {
        if (c !== EXCUSE) { piles[w].push(c); continue; }
        const mine = side(p);
        if (i === count - 1) piles[slamSide === mine ? mine : other(mine)].push(c); // au dernier pli, elle change de camp
        else { piles[mine].push(c); if (w !== mine) owes = mine; }
      }
    });
    if (owes) {
      const k = piles[owes].findIndex((c) => half(c) === 1);
      const give = k >= 0 ? k : piles[owes].indexOf(EXCUSE); // rien à donner : l'Excuse est perdue
      piles[other(owes)].push(piles[owes].splice(give, 1)[0]);
    }

    const oudlers = piles.atk.filter(isOudler);
    const points = sumHalf(piles.atk) / 2;
    const target = TARGETS[oudlers.length];
    const won = points >= target;
    const diff = Math.ceil(Math.abs(points - target)); // à 3 et 5, le demi-point profite au camp gagnant
    const mult = MULT[s.contract];
    const sign = won ? 1 : -1;
    const base = sign * (25 + diff) * mult;

    // Petit au bout : au dernier pli, ou à l'avant-dernier si un chelem se termine par l'Excuse
    let petit = null;
    const lastT = s.tricks[count - 1], prevT = s.tricks[count - 2];
    const hasPetit = (t) => t && t.cards.some((x) => x.c === PETIT);
    if (hasPetit(lastT)) petit = side(lastT.winner);
    else if (slamSide && hasPetit(prevT) && lastT.cards.some((x) => x.c === EXCUSE && side(x.p) === slamSide)) petit = slamSide;
    const petitBonus = petit ? (petit === 'atk' ? 10 : -10) * mult : 0;

    // La prime de poignée va au camp gagnant, quel que soit celui qui l'a montrée
    const handfulBonus = sign * s.handfuls.reduce((t, h) => t + HANDFUL_BONUS[h.level], 0);

    let slamBonus = 0;
    if (slamSide === 'atk') slamBonus = s.slam ? 400 : 200;
    else {
      if (s.slam) slamBonus -= 200;
      if (slamSide === 'def') slamBonus -= 200;
    }

    const unit = base + petitBonus + handfulBonus + slamBonus;
    const delta = Array(s.n).fill(-unit);
    if (s.partner !== null) { delta[s.taker] = 2 * unit; delta[s.partner] = unit; } else delta[s.taker] = (s.n - 1) * unit;
    return { won, points, target, diff, oudlers, mult, base, petit, petitBonus, handfulBonus, slamSide, slamBonus, unit, delta };
  }

  return {
    EXCUSE, PETIT, MONDE, TRUMP, SUITS, CONTRACTS, MULT, TARGETS, SETUP, HANDFUL_NAMES, HANDFUL_BONUS,
    suitOf, rankOf, card, isTrump, isOudler, isKing, half, sumHalf,
    deal, fromHands, bid, callable, call, discardRules, canDiscard, discard, startPlay,
    handfulFor, pendingHandful, answerHandful, leadSuit, topTrump, legal, winning, inAttack, play, score,
  };
});
