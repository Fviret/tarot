const test = require('node:test');
const assert = require('node:assert');
const R = require('../rules.js');
const A = require('../ai.js');

// Hasard reproductible : même graine, mêmes donnes
function seededRng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const P = 0, C = 1, T = 2; // pique, cœur, trèfle
const c = R.card;
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

// Situation de jeu fabriquée à la main
const table = (n, hands, cards = [], extra = {}) => ({
  n, dealer: n - 1, hands, chien: [], phase: 'play', turn: cards.length, taker: 0, contract: 2, called: null, partner: null,
  aside: [], shownDiscard: [], slam: false, handfuls: [], handfulAsked: Array(n).fill(false), bids: Array(n).fill(0),
  trick: { leader: 0, cards: cards.map((x, p) => ({ p, c: x })) }, tricks: [], ...extra,
});
const sorted = (a) => a.slice().sort((x, y) => x - y);

// Donne terminée : le preneur (0) gagne les plis de `atk`, la défense ceux de `def`
function finished(n, atk, def, extra = {}) {
  const s = table(n, [], [], { phase: 'end', ...extra });
  const trick = (cards, winner) => ({ leader: 0, cards: cards.map((x, p) => ({ p, c: x })), winner });
  s.tricks = atk.map((x) => trick(x, 0)).concat(def.map((x) => trick(x, 1)));
  return s;
}

test('tarot : 78 cartes, 91 points, distribution correcte à 3, 4 et 5', () => {
  assert.equal(R.sumHalf(range(0, 77)), 182);
  for (const [n, cards, dog] of [[3, 24, 6], [4, 18, 6], [5, 15, 3]]) {
    const s = R.deal(n, 0, seededRng(n));
    assert.ok(s.hands.every((h) => h.length === cards));
    assert.equal(s.chien.length, dog);
    assert.deepEqual(sorted(s.hands.flat().concat(s.chien)), range(0, 77));
  }
});

test('tarot : petit sec, donne annulée (sauf avec l’Excuse ou un autre atout)', () => {
  const phase = (hand) => R.fromHands(4, 0, [hand, [], [], []], []).phase;
  assert.equal(phase([1, c(P, 3)]), 'petitsec');
  assert.equal(phase([1, 0, c(P, 3)]), 'bid');
  assert.equal(phase([1, 2, c(P, 3)]), 'bid');
});

test('tarot : enchères, un seul tour et obligation de surenchérir', () => {
  const start = () => R.fromHands(4, 3, [[], [], [], []], []);
  let s = start();
  R.bid(s, 1);
  assert.throws(() => R.bid(s, 1));
  R.bid(s, 2); R.bid(s, 0); R.bid(s, 0);
  assert.deepEqual([s.phase, s.taker, s.contract], ['discard', 1, 2]);
  s = start();
  for (let i = 0; i < 4; i++) R.bid(s, 0);
  assert.equal(s.phase, 'passed');
  s = start();
  R.bid(s, 4);
  assert.deepEqual([s.phase, s.taker], ['slam', 0], 'rien ne dépasse la garde contre');
});

test('tarot : fournir, couper, monter à l’atout', () => {
  const legal = (hand, cards) => sorted(R.legal(table(4, [[], [], hand, []], cards, { turn: 2 })));
  const p5 = c(P, 5), p8 = c(P, 8), h9 = c(C, 9);
  assert.deepEqual(legal([0, 5, p5, h9], [p8, c(P, 2)]), [0, p5], 'on fournit la couleur, l’Excuse est toujours permise');
  assert.deepEqual(legal([5, 12, h9], [p8, c(P, 2)]), [5, 12], 'sans la couleur, on coupe');
  assert.deepEqual(legal([5, 12, h9], [p8, 9]), [12], 'on surcoupe si possible, même son partenaire');
  assert.deepEqual(legal([5, 6, h9], [p8, 9]), [5, 6], 'sinon on joue un atout plus petit');
  assert.deepEqual(legal([h9, c(T, 1)], [p8, 9]), sorted([h9, c(T, 1)]), 'ni couleur ni atout : on défausse');
  assert.deepEqual(legal([3, 15, p5], [7, 10]), [15], 'on monte à l’atout');
  assert.deepEqual(legal([p5, h9], [0, p8]), [p5], 'après l’Excuse, la carte suivante fixe la couleur');
  assert.equal(legal([0, 5, p5, h9], [0]).length, 4);
});

test('tarot : à 5, pas d’entame dans la couleur du Roi appelé, sauf le Roi', () => {
  const king = c(C, 14);
  const s = table(5, [[c(C, 3), king, c(P, 4)], [], [], [], []], [], { called: king });
  assert.deepEqual(sorted(R.legal(s)), sorted([king, c(P, 4)]));
  s.tricks = [{}];
  assert.equal(R.legal(s).length, 3);
});

test('tarot : à 5, Dame appelable seulement avec les 4 Rois ; seul si le Roi est au chien', () => {
  const kings = range(0, 3).map((x) => c(x, 14));
  const make = (hand, chien) => {
    const s = R.fromHands(5, 4, [hand, [c(P, 14)], [], [], []], chien);
    R.bid(s, 2); for (let i = 0; i < 4; i++) R.bid(s, 0);
    return s;
  };
  assert.deepEqual(R.callable(make(kings, [])).map(R.rankOf), [13, 13, 13, 13]);
  let s = make([5], [c(C, 14)]);
  assert.deepEqual(R.callable(s), kings);
  R.call(s, c(P, 14)); assert.equal(s.partner, 1);
  s = make([5], [c(C, 14)]);
  R.call(s, c(C, 14)); assert.equal(s.partner, null);
});

test('tarot : écart sans Roi ni bout, atout seulement si nécessaire', () => {
  const low = range(1, 6).map((r) => c(P, r));
  assert.ok(R.canDiscard([...low, 5, 1], low, 6));
  assert.ok(!R.canDiscard([...low, 5], [...low.slice(1), 5], 6), 'atout refusé s’il reste des cartes basses');
  const hand = [...low.slice(0, 4), 1, 5, 6, 7, 21, 0, c(C, 14)];
  assert.ok(R.canDiscard(hand, [...low.slice(0, 4), 5, 6], 6));
  for (const bad of [0, 1, 21, c(C, 14)]) assert.ok(!R.canDiscard(hand, [...low.slice(0, 4), 5, bad], 6));
});

test('tarot : poignées selon le nombre de joueurs, Excuse montrée en dernier recours', () => {
  assert.equal(R.handfulFor(range(2, 10), 4), null);
  assert.equal(R.handfulFor(range(2, 11), 4).level, 1);
  assert.equal(R.handfulFor(range(2, 14), 4).level, 2);
  assert.equal(R.handfulFor(range(2, 16), 4).level, 3);
  assert.equal(R.handfulFor(range(2, 9), 5).level, 1);
  assert.equal(R.handfulFor(range(2, 13), 3), null);
  assert.ok(!R.handfulFor([0, ...range(2, 11)], 4).cards.includes(0));
  assert.ok(R.handfulFor([0, ...range(2, 10)], 4).cards.includes(0));
});

// 51 points avec un bout : le contrat est rempli tout juste. 78 cartes : atk + def + écart.
test('tarot : marque, seuils et multiplicateurs', () => {
  const kings = range(0, 3).map((x) => c(x, 14));
  const queens = range(0, 3).map((x) => c(x, 13));
  const run = (contract, atkCards, extra = {}) => {
    // L'Excuse en fin de liste : elle appartient alors à la défense
    const rest = range(0, 77).filter((x) => !atkCards.includes(x)).reverse();
    const s = finished(4, [atkCards], [rest.filter((x) => x !== 1), [1]], { contract, ...extra });
    return R.score(s);
  };
  // 4 Rois + 4 Dames + 21 = 73 demi-points ; 29 cartes basses de plus = 102 = 51 points
  const lows = [...range(2, 20), ...range(1, 10).map((r) => c(P, r))];
  const cards = [21, ...kings, ...queens, ...lows];
  let r = run(2, cards);
  assert.deepEqual([r.points, r.target, r.won, r.base], [51, 51, true, 50]);
  assert.deepEqual([r.petit, r.petitBonus], ['def', -20], 'petit au bout pour la défense');
  assert.deepEqual(r.delta, [90, -30, -30, -30]);
  r = run(2, cards.slice(0, -2));
  assert.deepEqual([r.points, r.won, r.base], [50, false, -52]);
  assert.equal(run(1, cards).base, 25);
  assert.equal(run(3, cards).base, 100);
  assert.equal(run(4, cards).base, 150);
  assert.equal(run(2, cards, { handfuls: [{ p: 1, level: 1 }] }).handfulBonus, 20, 'la poignée va au camp gagnant');
  assert.equal(run(2, cards.slice(0, -2), { handfuls: [{ p: 0, level: 2 }] }).handfulBonus, -30);
  assert.equal(run(2, cards, { slam: true }).slamBonus, -200, 'chelem annoncé et raté');
});

test('tarot : l’Excuse reste à son camp contre une carte basse, sauf au dernier pli', () => {
  const low = (r) => c(P, r);
  const points = (atk, def) => R.score(finished(4, atk, def, { contract: 2 })).points;
  // Excuse du preneur dans un pli perdu : il la garde (4,5) et rend une carte basse (0,5)
  assert.equal(points([[low(1), low(2)], [low(3)]], [[0, low(4)], [low(5)]]), 1.5 + 4.5 - 0.5);
  // Jouée au dernier pli, elle est perdue
  assert.equal(points([[low(1), low(2)]], [[low(5)], [0, low(4)]]), 1);
});

test('tarot : chelem, l’Excuse gagne le dernier pli et le petit est au bout à l’avant-dernier', () => {
  const last = 17;
  const tricks = Array.from({ length: last }, () => ({ leader: 0, cards: [], winner: 0 }));
  tricks[last - 1] = { leader: 0, cards: [{ p: 0, c: 1 }], winner: 0 };
  const s = table(4, [[0], [c(P, 3)], [c(P, 4)], [c(P, 5)]], [], { tricks, slam: true });
  [0, c(P, 3), c(P, 4), c(P, 5)].forEach((x) => R.play(s, x));
  assert.equal(s.tricks[last].winner, 0);
  const r = R.score(s);
  assert.deepEqual([r.slamSide, r.slamBonus, r.petit, r.oudlers.length], ['atk', 400, 'atk', 2]);
});

function playDeal(n, rng, level) {
  const s = R.deal(n, Math.floor(rng() * n), rng);
  while (s.phase === 'bid') R.bid(s, A.chooseBid(s));
  if (s.phase === 'call') R.call(s, A.chooseCall(s));
  if (s.phase === 'discard') R.discard(s, A.chooseDiscard(s));
  if (s.phase === 'slam') R.startPlay(s, A.chooseSlam(s, rng));
  while (s.phase === 'play') {
    if (R.pendingHandful(s)) R.answerHandful(s, true);
    R.play(s, A.choosePlay(s, level, rng));
  }
  return s;
}

test('tarot : donnes complètes entre robots, cartes et points conservés, somme nulle', () => {
  for (const n of [3, 4, 5]) {
    const rng = seededRng(100 + n);
    let played = 0;
    for (let i = 0; i < 150; i++) {
      const s = playDeal(n, rng, i < 5 ? 'normal' : 'facile');
      if (s.phase !== 'end') continue;
      played++;
      assert.deepEqual(sorted(s.tricks.flatMap((t) => t.cards.map((x) => x.c)).concat(s.aside)), range(0, 77));
      const r = R.score(s);
      assert.equal(r.delta.reduce((a, b) => a + b, 0), 0);
      assert.ok(r.points >= 0 && r.points <= 91);
    }
    assert.ok(played > 50, `${played} donnes jouées à ${n}`);
  }
});

test('tarot : les robots ne regardent pas les cartes cachées', () => {
  for (const n of [3, 4, 5]) {
    const rng = seededRng(40 + n);
    for (let i = 0; i < 12; i++) {
      const s = R.deal(n, 0, rng);
      if (s.phase !== 'bid') continue;
      while (s.phase === 'bid') R.bid(s, s.turn === 1 ? 2 : 0);
      if (s.phase === 'call') R.call(s, A.chooseCall(s));
      R.discard(s, A.chooseDiscard(s)); R.startPlay(s, false);
      for (let k = 0; k < 9; k++) R.play(s, A.choosePlay(s, 'facile', rng));
      // Autre répartition cachée, tout aussi plausible : le robot doit jouer la même carte
      const twin = A.imagine(s, s.turn, rng);
      assert.equal(A.choosePlay(s, 'normal', seededRng(i)), A.choosePlay(twin, 'normal', seededRng(i)));
    }
  }
});
