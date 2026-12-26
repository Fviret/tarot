// Affichage et déroulement de la partie. Les règles sont dans rules.js, les robots dans ai.js.
(function () {
  const R = TarotRules, A = TarotAI;
  const $ = (id) => document.getElementById(id);
  const SAVE = 'tarot-partie';
  const BOTS = ['Lucie', 'Marcel', 'Inès', 'Gaston'];
  const SPEEDS = { lent: 1.7, normal: 1, rapide: 0.4 };
  const LEVELS = { facile: 'Facile', normal: 'Normal', expert: 'Expert' };

  let G = null;       // partie en cours (sauvegardée) : { opts, s, totals, history }
  let run = 0;        // change à chaque nouvelle partie : arrête la boucle précédente
  let answer = null;  // réponse attendue du joueur
  let skip = null;    // termine l'attente en cours quand on clique sur la table
  let view = {};      // état d'affichage : picked, say, showcase, pause

  // ---------- Dessin des cartes ----------
  const SUIT_ART = [
    '<path d="M12 2C16 7 21 10.5 21 14.5 21 17.3 19 19 16.8 19 15.2 19 13.8 18.2 13 17 13.1 19.5 14 21.3 15.5 22.5H8.5C10 21.3 10.9 19.5 11 17 10.2 18.2 8.8 19 7.2 19 5 19 3 17.3 3 14.5 3 10.5 8 7 12 2Z"/>',
    '<path d="M12 21.5C5 15.5 2 11.7 2 7.9 2 4.9 4.2 3 6.8 3 9 3 11 4.2 12 6.2 13 4.2 15 3 17.2 3 19.8 3 22 4.9 22 7.9 22 11.7 19 15.5 12 21.5Z"/>',
    '<path d="M12 12.5L15.5 22.5H8.5Z"/><circle cx="12" cy="6.8" r="4.8"/><circle cx="6.6" cy="14" r="4.8"/><circle cx="17.4" cy="14" r="4.8"/><circle cx="12" cy="12" r="3"/>',
    '<path d="M12 1.5L20 12 12 22.5 4 12Z"/>',
  ];
  const INK = ['#1d2540', '#b3202c', '#1d2540', '#b3202c'];
  const RANK = (r) => ({ 14: 'R', 13: 'D', 12: 'C', 11: 'V' }[r] || String(r));
  const RANK_NAME = { 14: 'Roi', 13: 'Dame', 12: 'Cavalier', 11: 'Valet', 1: 'As' };
  const FIGURES = {
    14: '<path d="M8 40L4 10 19 22 30 3 41 22 56 10 52 40Z"/><path d="M8 44H52V50H8Z"/>',
    13: '<path d="M6 44Q30 28 54 44L56 24 44 30 38 14 30 26 22 14 16 30 4 24Z"/><circle cx="4" cy="20" r="3.5"/><circle cx="22" cy="10" r="3.5"/><circle cx="38" cy="10" r="3.5"/><circle cx="56" cy="20" r="3.5"/>',
    12: '<path d="M14 50C14 38 26 34 27 25 22 28 17 29 14 33L7 29C9 20 16 12 24 9L25 2 32 7C46 9 53 24 50 50Z"/><circle cx="25" cy="16" r="2.2" fill="#fbf6e9"/>',
    11: '<path d="M4 40Q30 28 56 40 50 48 30 48 10 48 4 40Z"/><path d="M14 34Q14 16 30 16 46 16 46 34 30 27 14 34Z"/><path d="M40 17Q44 2 58 3 54 16 42 21Z"/>',
  };
  const PIPS = {
    1: [[50, 90]], 2: [[50, 50], [50, 130]], 3: [[50, 50], [50, 90], [50, 130]], 4: [[33, 50], [67, 50], [33, 130], [67, 130]],
  };
  PIPS[5] = PIPS[4].concat([[50, 90]]);
  PIPS[6] = PIPS[4].concat([[33, 90], [67, 90]]);
  PIPS[7] = PIPS[6].concat([[50, 70]]);
  PIPS[8] = PIPS[7].concat([[50, 110]]);
  const quad = [46, 75, 105, 134].flatMap((y) => [[33, y], [67, y]]);
  PIPS[9] = quad.concat([[50, 90]]);
  PIPS[10] = quad.concat([[50, 60], [50, 120]]);

  const suitAt = (x, cx, cy, size) => `<g transform="translate(${cx - size / 2} ${cy - size / 2}) scale(${size / 24})">${SUIT_ART[x]}</g>`;
  const twice = (part) => part + `<g transform="rotate(180 50 90)">${part}</g>`;

  function drawCard(c) {
    let body;
    if (c === R.EXCUSE) {
      const hat = '<path d="M28 98C22 76 12 72 8 82 6 54 34 50 42 72 44 50 56 50 58 72 66 50 94 54 92 82 88 72 78 76 72 98Z" fill="#8a2f5c"/><path d="M26 101H74V110H26Z" fill="#e3b655"/><g fill="#e3b655"><circle cx="8" cy="85" r="5"/><circle cx="50" cy="52" r="5"/><circle cx="92" cy="85" r="5"/></g>';
      body = `<g fill="#8a2f5c">${twice('<text x="6" y="26" font-size="25" font-weight="700" font-family="Georgia, serif">★</text>')}</g>${hat}<text x="50" y="135" text-anchor="middle" font-size="19" font-style="italic" font-family="Georgia, serif" fill="#8a2f5c">Excuse</text>`;
    } else if (R.isTrump(c)) {
      const color = `hsl(${(200 + c * 47) % 360} 45% 36%)`, petals = Math.max(3, c);
      let rose = '';
      for (let i = 0; i < petals; i++) rose += `<ellipse cx="50" cy="64" rx="${Math.max(3, 34 / petals + 2)}" ry="22" transform="rotate(${(360 / petals) * i} 50 90)"/>`;
      const label = `<text x="5" y="27" font-size="26" font-weight="700" font-family="Georgia, serif"${c > 9 ? ' textLength="27" lengthAdjust="spacingAndGlyphs"' : ''}>${c}</text>`;
      body = `<g fill="#1f3f78">${twice(label)}</g><rect x="8" y="36" width="84" height="108" rx="4" fill="none" stroke="${color}" stroke-width="1.5"/>`
        + `<g fill="${color}" fill-opacity=".72">${rose}</g><circle cx="50" cy="90" r="16" fill="#fbf6e9" stroke="${color}" stroke-width="2"/>`
        + `<text x="50" y="97" text-anchor="middle" font-size="20" font-weight="700" font-family="Georgia, serif" fill="${color}">${c}</text>`;
    } else {
      const x = R.suitOf(c), r = R.rankOf(c);
      const label = `<text x="5" y="25" font-size="25" font-weight="700" font-family="Georgia, serif"${r === 10 ? ' textLength="24" lengthAdjust="spacingAndGlyphs"' : ''}>${RANK(r)}</text>`;
      const corner = label + suitAt(x, 14, 38, 17);
      if (r > 10) {
        const half = `<g transform="translate(26 ${r === 12 ? 32 : 34}) scale(.8)">${FIGURES[r]}</g>`;
        body = `<rect x="25" y="26" width="50" height="128" rx="4" fill="${INK[x]}" fill-opacity=".09" stroke="${INK[x]}" stroke-width="1"/><g fill="${INK[x]}">${twice(corner + half)}${suitAt(x, 50, 90, 24)}</g>`;
      } else {
        body = `<g fill="${INK[x]}">${twice(corner)}${PIPS[r].map(([px, py]) => suitAt(x, px, py, r === 1 ? 40 : 18)).join('')}</g>`;
      }
    }
    return `<svg viewBox="0 0 100 180" aria-hidden="true">${body}</svg>`;
  }

  function cardName(c) {
    if (c === R.EXCUSE) return 'Excuse';
    if (R.isTrump(c)) return c === 1 ? 'Petit (1 d’atout)' : `${c} d’atout`;
    return `${RANK_NAME[R.rankOf(c)] || R.rankOf(c)} de ${R.SUITS[R.suitOf(c)]}`;
  }
  const still = (c) => `<div class="card" role="img" aria-label="${cardName(c)}">${drawCard(c)}</div>`;

  // Atouts à gauche, puis les couleurs en alternant noir et rouge
  const ORDER = [1, 2, 3, 4, 0];
  const sortHand = (hand) => hand.slice().sort((a, b) => {
    if (a === R.EXCUSE || b === R.EXCUSE) return a === b ? 0 : a === R.EXCUSE ? -1 : 1;
    return ORDER[R.suitOf(a)] - ORDER[R.suitOf(b)] || b - a;
  });

  // ---------- Affichage ----------
  // Positions dans le sens du jeu : le joueur 1 est à ma droite
  const ME = { left: '98px', top: 'auto;bottom:0' };
  const SEATS = {
    3: [ME, { left: '84%', top: '10%' }, { left: '16%', top: '10%' }],
    4: [ME, { left: 'calc(100% - 98px)', top: '38%' }, { left: '50%', top: '10px' }, { left: '98px', top: '38%' }],
    5: [ME, { left: 'calc(100% - 98px)', top: '44%' }, { left: '72%', top: '10px' }, { left: '28%', top: '10px' }, { left: '98px', top: '44%' }],
  };
  const SLOTS = {
    3: [[0, 9], [13, -5], [-13, -5]],
    4: [[0, 10], [15, 0], [0, -10], [-15, 0]],
    5: [[0, 10], [19, 3], [8, -9], [-8, -9], [-19, 3]],
  };
  const name = (p) => (p === 0 ? 'Toi' : BOTS[p - 1]);
  const signed = (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v);
  const points = (v) => String(v).replace('.', ',').replace('-', '−');
  const calledPlayed = (s) => s.called !== null && s.tricks.concat([s.trick]).some((t) => t.cards.some((x) => x.c === s.called));

  function badge(s, p) {
    if (p === s.taker && s.phase !== 'bid') return '<span class="badge">Preneur</span>';
    // Le partenaire reste secret tant que la carte appelée n'est pas jouée
    if (p === s.partner && (p === 0 || calledPlayed(s) || s.phase === 'end')) return '<span class="badge ally">Appelé</span>';
    return '';
  }

  function render() {
    const s = G.s;
    const tricksOf = (p) => s.tricks.filter((t) => t.winner === p).length;
    $('seats').innerHTML = SEATS[s.n].map((pos, p) => {
      const count = tricksOf(p);
      const active = p === s.turn && !view.pause && ['bid', 'call', 'discard', 'slam', 'play'].includes(s.phase);
      return `<div class="seat${active ? ' turn' : ''}" style="left:${pos.left};top:${pos.top}">
        <div class="name">${name(p)} ${badge(s, p)}</div>
        <div class="info">${points(G.totals[p])} pts${s.phase === 'play' ? `, ${count} pli${count > 1 ? 's' : ''}` : p === s.dealer ? ', donneur' : ''}</div>
        ${p && view.say[p] ? `<div class="say">${view.say[p]}</div>` : ''}</div>`;
    }).join('');

    // Le pli reste visible un instant une fois terminé
    const shown = view.pause ? s.tricks[s.tricks.length - 1] : s.trick;
    const best = R.winning(shown.cards);
    const winner = view.pause ? shown.winner : best && best.p;
    $('trick').innerHTML = shown.cards.map(({ p, c }, i) => {
      const [x, y] = SLOTS[s.n][p];
      return `<div class="slot${view.fresh && i === shown.cards.length - 1 ? ' fresh' : ''}${p === winner ? ' win' : ''}" style="--x:calc(${x} * min(1vh, .75vw));--y:${y}vh">${still(c)}</div>`;
    }).join('');
    view.fresh = false;

    $('showcase').innerHTML = view.showcase ? `<h2>${view.showcase.title}</h2><div class="row">${sortHand(view.showcase.cards).map(still).join('')}</div>` : '';

    let info = '';
    if (s.taker !== null && s.phase !== 'bid') {
      info = `${R.CONTRACTS[s.contract]} : ${s.taker === 0 ? 'tu prends' : name(s.taker)}`;
      if (s.called !== null) info += `. Carte appelée : ${cardName(s.called)}${s.partner === 0 ? ' (c’est toi, garde le secret)' : ''}`;
      if (s.slam) info += '. Chelem annoncé';
      for (const h of s.handfuls) info += `. ${R.HANDFUL_NAMES[h.level]} : ${name(h.p)}`;
    }
    $('contract').textContent = info;
    $('btn-last').disabled = !s.tricks.length;
    renderHand();
  }

  function renderHand() {
    const s = G.s, hand = sortHand(s.hands[0]), box = $('hand');
    const myTurn = answer && s.turn === 0;
    let ok = null;
    if (myTurn && s.phase === 'play' && !R.pendingHandful(s)) ok = R.legal(s);
    if (myTurn && s.phase === 'discard') { const r = R.discardRules(hand, s.chien.length); ok = r.plain.concat(r.trumps); }
    box.innerHTML = hand.map((c) => {
      const cls = ['card'];
      if (ok) cls.push(ok.includes(c) ? 'ok' : 'off');
      if (s.phase === 'discard' && s.taker === 0 && s.chien.includes(c)) cls.push('dog');
      if (view.picked.includes(c)) cls.push('picked');
      return `<button type="button" class="${cls.join(' ')}" data-c="${c}" aria-label="${cardName(c)}"${ok && ok.includes(c) ? '' : ' tabindex="-1"'}>${drawCard(c)}</button>`;
    }).join('');
    layoutHand();
  }

  function layoutHand() {
    const cards = [...$('hand').children];
    if (!cards.length) return;
    const width = $('hand').clientWidth, w = cards[0].offsetWidth;
    const step = Math.min(w * 0.72, (width - w) / Math.max(1, cards.length - 1));
    const start = (width - w - step * (cards.length - 1)) / 2;
    cards.forEach((el, i) => { el.style.left = `${start + i * step}px`; });
  }

  // ---------- Attentes et réponses ----------
  const pause = (ms) => new Promise((done) => {
    const end = () => { clearTimeout(timer); skip = null; done(); };
    const timer = setTimeout(end, ms * SPEEDS[G.opts.speed]);
    skip = end;
  });

  // Attend une réponse du joueur ; `html` contient des boutons data-v="valeur"
  function ask(html) {
    $('prompt').innerHTML = html;
    return new Promise((done) => {
      answer = (v) => { answer = null; $('prompt').innerHTML = ''; done(v); };
      render();
    });
  }
  const button = (v, label, quiet) => `<button type="button" class="go${quiet ? ' quiet' : ''}" data-v="${v}">${label}</button>`;

  function save() {
    try { localStorage.setItem(SAVE, JSON.stringify(G)); } catch {}
  }
  function load() {
    try {
      const g = JSON.parse(localStorage.getItem(SAVE));
      return g && g.s && SEATS[g.s.n] && g.s.hands.length === g.s.n ? g : null;
    } catch { return null; }
  }

  // ---------- Déroulement ----------
  function newDeal(dealer) {
    G.s = R.deal(G.opts.n, dealer, Math.random);
    G.recorded = false;
    view = { picked: [], say: [], showcase: null, pause: false };
  }

  async function present(title, cards, ms) {
    view.showcase = { title, cards };
    render();
    await pause(ms);
    view.showcase = null;
  }

  const STEPS = {
    async petitsec(s) {
      await present(`Petit sec chez ${s.lonePetit === 0 ? 'toi' : name(s.lonePetit)} : la donne est annulée`, [R.PETIT], 3200);
      newDeal((s.dealer + 1) % s.n);
    },
    async passed(s) {
      $('prompt').textContent = 'Tout le monde passe, on redistribue.';
      render();
      await pause(1800);
      $('prompt').textContent = '';
      newDeal((s.dealer + 1) % s.n);
    },
    async bid(s, alive) {
      const p = s.turn;
      let level;
      if (p === 0) {
        level = Number(await ask('<span>Ton enchère :</span>' + R.CONTRACTS.map((label, i) => (i === 0 || i > s.contract ? button(i, label, i === 0) : '')).join('')));
      } else {
        render();
        await pause(750);
        level = A.chooseBid(s);
      }
      if (!alive()) return;
      R.bid(s, level);
      view.say[p] = R.CONTRACTS[level];
      if (s.phase !== 'bid') {
        render();
        await pause(1300);
        if (alive()) view.say = [];
      }
    },
    async call(s, alive) {
      let c;
      if (s.turn === 0) {
        const mine = s.hands[0];
        c = Number(await ask('<span>Quelle carte appelles-tu ?</span>' + R.callable(s).map((x) => button(x, cardName(x) + (mine.includes(x) ? ' (à toi : tu joues seul)' : ''), mine.includes(x))).join('')));
      } else { render(); await pause(800); c = A.chooseCall(s); }
      if (!alive()) return;
      const taker = s.taker;
      R.call(s, c);
      if (taker !== 0) await present(`${name(taker)} appelle`, [c], 1900);
    },
    async discard(s, alive) {
      if (s.taker === 0) {
        view.picked = [];
        const chosen = await ask(discardPrompt());
        if (!alive()) return;
        R.discard(s, chosen);
        view.picked = [];
        return;
      }
      await present(`Le chien de ${name(s.taker)}`, s.chien, 3200);
      if (!alive()) return;
      R.discard(s, A.chooseDiscard(s));
      if (s.shownDiscard.length) await present(`${name(s.taker)} écarte des atouts`, s.shownDiscard, 2400);
    },
    async slam(s, alive) {
      let slam;
      if (s.taker === 0) slam = (await ask('<span>Tout est prêt.</span>' + button('0', 'Jouer') + button('1', 'Annoncer le chelem', true))) === '1';
      else { render(); await pause(300); slam = A.chooseSlam(s, Math.random); }
      if (!alive()) return;
      R.startPlay(s, slam);
      if (slam && s.taker !== 0) { view.say[s.taker] = 'Chelem !'; render(); await pause(2000); if (alive()) view.say = []; }
    },
    async play(s, alive) {
      const p = s.turn;
      const handful = R.pendingHandful(s);
      if (handful) {
        const label = R.HANDFUL_NAMES[handful.level];
        const show = p !== 0 || (await ask(`<span>Tu as une ${label.toLowerCase()} (${handful.cards.length} atouts, ${R.HANDFUL_BONUS[handful.level]} points pour le camp gagnant).</span>` + button('1', 'La montrer') + button('0', 'La cacher', true))) === '1';
        if (!alive()) return;
        if (show && p !== 0) await present(`${label} de ${name(p)}`, handful.cards, 3400);
        if (!alive()) return;
        R.answerHandful(s, show);
      }
      let c;
      if (p === 0) {
        const options = R.legal(s);
        if (s.hands[0].length === 1) { render(); await pause(500); c = options[0]; }
        else c = await ask(`<span>${s.trick.cards.length ? 'À toi de jouer.' : 'À toi d’entamer.'}</span>`);
      } else {
        render();
        await pause(620);
        if (!alive()) return;
        c = A.choosePlay(s, G.opts.level, Math.random);
      }
      if (!alive()) return;
      const done = R.play(s, c);
      view.fresh = true;
      if (done) {
        save();
        view.pause = true;
        render();
        await pause(1500);
        if (alive()) view.pause = false;
      }
    },
    async end(s, alive) {
      const r = R.score(s);
      if (!G.recorded) {
        G.recorded = true;
        r.delta.forEach((d, p) => { G.totals[p] += d; });
        G.history.push({ contract: s.contract, taker: s.taker, won: r.won, delta: r.delta });
        save();
      }
      render();
      const next = await new Promise((done) => { answer = done; showResult(s, r); });
      answer = null;
      if (alive() && next) newDeal((s.dealer + 1) % s.n);
    },
  };

  async function loop() {
    const id = ++run;
    const alive = () => id === run;
    answer = null;
    $('prompt').innerHTML = '';
    if (skip) skip();
    while (alive()) {
      save();
      await STEPS[G.s.phase](G.s, alive);
    }
  }

  const discardPrompt = () => {
    const s = G.s, count = s.chien.length, ready = R.canDiscard(s.hands[0], view.picked, count);
    return `<span>Le chien est encadré en or. Choisis ton écart : ${view.picked.length} sur ${count}.</span><button type="button" class="go" data-discard${ready ? '' : ' disabled'}>Valider l’écart</button>`;
  };

  // ---------- Fenêtres ----------
  function openDialog(html, onClose) {
    const d = $('dialog');
    if (d.open) d.close();
    d.innerHTML = html;
    d.onclose = null;
    d.showModal();
    d.scrollTop = 0;
    // L'événement de fermeture de la fenêtre précédente arrive en retard : on l'ignore
    d.onclose = onClose ? () => { if (!d.open) onClose(); } : null;
  }
  const closeButton = '<div class="actions"><button type="button" class="go" data-close>Fermer</button></div>';

  function showResult(s, r) {
    const who = s.taker === 0 ? 'Tu' : name(s.taker);
    const verb = s.taker === 0 ? (r.won ? 'réussis' : 'chutes') : (r.won ? 'réussit' : 'chute');
    const team = s.partner !== null ? ` avec ${s.partner === 0 ? 'toi' : name(s.partner)}` : s.n === 5 ? ', sans partenaire' : '';
    const bouts = r.oudlers.length ? `${r.oudlers.length} bout${r.oudlers.length > 1 ? 's' : ''}` : '';
    const lines = [[`Contrat : (25 + ${r.diff}) × ${r.mult}`, r.base]];
    if (r.petit) lines.push([`Petit au bout pour ${r.petit === 'atk' ? 'l’attaque' : 'la défense'} : 10 × ${r.mult}`, r.petitBonus]);
    if (s.handfuls.length) lines.push(['Poignée, au camp gagnant', r.handfulBonus]);
    if (r.slamBonus) lines.push([r.slamSide === 'atk' ? 'Chelem réussi' : r.slamSide ? 'Chelem de la défense' : 'Chelem annoncé et manqué', r.slamBonus]);
    openDialog(`<h1>${who} ${verb} ${s.taker === 0 ? 'ta' : 'sa'} ${R.CONTRACTS[s.contract].toLowerCase()}${team}</h1>
      <p>L’attaque fait <strong>${points(r.points)} points</strong> ${bouts ? `avec ${bouts}` : 'sans aucun bout'}. Il en fallait ${r.target}.</p>
      <div class="columns"><div><h2>Calcul</h2><table>${lines.map(([a, v]) => `<tr><td>${a}</td><td>${signed(v)}</td></tr>`).join('')}
        <tr class="total"><td>Par défenseur</td><td>${signed(r.unit)}</td></tr></table></div>
      <div><h2>Scores</h2><table><tr><th scope="col">Joueur</th><th scope="col">Donne</th><th scope="col">Total</th></tr>
        ${r.delta.map((d, p) => `<tr><td>${name(p)}</td><td>${signed(d)}</td><td>${points(G.totals[p])}</td></tr>`).join('')}</table></div></div>
      <h2>${s.contract > 2 ? 'Le chien' : 'L’écart'}</h2><div class="row" style="--ch:104px;margin:8px 0 0;justify-content:start">${sortHand(s.aside).map(still).join('')}</div>
      <div class="actions"><button type="button" class="go" data-close>Donne suivante</button></div>`, () => { if (answer) answer(true); });
  }

  function showScores() {
    const n = G.opts.n, all = [...Array(n).keys()];
    openDialog(`<h1>Feuille de score</h1>${G.history.length ? `<table>
      <tr><th scope="col">Donne</th>${all.map((p) => `<th scope="col">${name(p)}</th>`).join('')}</tr>
      ${G.history.map((h, i) => `<tr><td>${i + 1}. ${R.CONTRACTS[h.contract]}, ${name(h.taker)} (${h.won ? 'réussie' : 'chutée'})</td>${h.delta.map((d) => `<td>${signed(d)}</td>`).join('')}</tr>`).join('')}
      <tr class="total"><td>Total</td>${all.map((p) => `<td>${points(G.totals[p])}</td>`).join('')}</tr></table>` : '<p>Aucune donne terminée pour l’instant.</p>'}${closeButton}`);
  }

  function showLast() {
    const t = G.s.tricks[G.s.tricks.length - 1];
    openDialog(`<h1>Dernier pli, gagné par ${t.winner === 0 ? 'toi' : name(t.winner)}</h1>
      <div class="row" style="--ch:min(170px, 28vw)">${t.cards.map((x) => `<figure>${still(x.c)}<figcaption>${name(x.p)}</figcaption></figure>`).join('')}</div>${closeButton}`);
  }

  function showRules() {
    openDialog(`<h1>Règles du tarot</h1>
      <h2>But du jeu</h2><p>Le preneur joue contre les autres. À 5, il appelle un Roi : celui qui l’a devient son partenaire, en secret. Le nombre de points à faire dépend des bouts (le 1 d’atout ou « Petit », le 21 et l’Excuse) gagnés par l’attaque :</p>
      <table><tr><th scope="col">Bouts</th><td>0</td><td>1</td><td>2</td><td>3</td></tr><tr><th scope="row">Points sur 91</th><td>56</td><td>51</td><td>41</td><td>36</td></tr></table>
      <h2>Valeur des cartes</h2><p>Bout ou Roi 4,5. Dame 3,5. Cavalier 2,5. Valet 1,5. Toutes les autres 0,5.</p>
      <h2>Enchères</h2><p>Chacun parle une fois et doit monter ou passer. Petite (×1) et Garde (×2) : le preneur prend le chien et fait son écart. Garde sans (×4) : le chien reste caché et compte pour l’attaque. Garde contre (×6) : il compte pour la défense.</p>
      <h2>Écart</h2><p>Ni Roi ni bout. Un atout seulement si tu n’as pas d’autre choix, et il est montré à tous.</p>
      <h2>Jeu de la carte</h2><p>Tu dois fournir la couleur demandée. Sinon tu dois couper, et monter sur le plus fort atout du pli si tu le peux. L’Excuse se joue quand tu veux et reste à ton camp, sauf au dernier pli où elle change de camp. À 5, personne n’entame le premier pli dans la couleur du Roi appelé, sauf avec ce Roi.</p>
      <h2>Marque</h2><p>(25 + écart au contrat) × multiplicateur. Petit au bout : 10 × multiplicateur. Poignée : 20, 30 ou 40. Chelem : 400 annoncé, 200 sans annonce, −200 si annoncé et manqué.</p>
      <table><tr><th scope="col">Atouts pour une poignée</th><th scope="col">Simple</th><th scope="col">Double</th><th scope="col">Triple</th></tr>
        ${[3, 4, 5].map((n) => `<tr><td>À ${n} joueurs</td>${R.SETUP[n].handful.map((x) => `<td>${x}</td>`).join('')}</tr>`).join('')}</table>
      <h2>Petit sec</h2><p>Si un joueur a le Petit comme seul atout, sans l’Excuse, la donne est annulée.</p>${closeButton}`);
  }

  function showStart(canCancel) {
    const o = G ? G.opts : { n: 4, level: 'normal', speed: 'normal' };
    const radios = (key, legend, items) => `<fieldset><legend>${legend}</legend><div class="choices">${items.map(([v, label]) =>
      `<label><input type="radio" name="${key}" value="${v}"${String(o[key]) === String(v) ? ' checked' : ''}><span>${label}</span></label>`).join('')}</div></fieldset>`;
    openDialog(`<form><h1>${canCancel ? 'Nouvelle partie' : 'Une partie de tarot ?'}</h1><p>Tu joues contre des robots, qui ne voient jamais tes cartes.</p>
      ${radios('n', 'Joueurs', [[3, 'Toi et 2 robots'], [4, 'Toi et 3 robots'], [5, 'Toi et 4 robots']])}
      ${radios('level', 'Niveau des robots', Object.entries(LEVELS))}
      ${radios('speed', 'Vitesse', [['lent', 'Lente'], ['normal', 'Normale'], ['rapide', 'Rapide']])}
      <div class="actions">${canCancel ? '<button type="button" class="go quiet" data-close>Continuer la partie en cours</button>' : ''}<button type="submit" class="go">Distribuer</button></div></form>`,
    canCancel ? null : () => { if (!G) showStart(false); });
  }

  function startGame(form) {
    const f = new FormData(form);
    const opts = { n: Number(f.get('n')), level: f.get('level'), speed: f.get('speed') };
    G = { opts, s: null, totals: Array(opts.n).fill(0), history: [], recorded: false };
    newDeal(Math.floor(Math.random() * opts.n));
    $('dialog').onclose = null;
    $('dialog').close();
    loop();
  }

  // ---------- Événements ----------
  $('prompt').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || !answer) return;
    if ('discard' in b.dataset) { if (R.canDiscard(G.s.hands[0], view.picked, G.s.chien.length)) answer(view.picked.slice()); } else answer(b.dataset.v);
  });
  $('hand').addEventListener('click', (e) => {
    const b = e.target.closest('.card.ok');
    if (!b || !answer) return;
    const c = Number(b.dataset.c);
    if (G.s.phase === 'play') { answer(c); return; }
    if (view.picked.includes(c)) view.picked = view.picked.filter((x) => x !== c);
    else if (view.picked.length < G.s.chien.length) view.picked.push(c);
    $('prompt').innerHTML = discardPrompt();
    renderHand();
    $('hand').querySelector(`[data-c="${c}"]`).focus({ preventScroll: true });
  });
  $('table').addEventListener('click', () => { if (skip) skip(); });
  $('dialog').addEventListener('click', (e) => { if (e.target.closest('[data-close]')) $('dialog').close(); });
  $('dialog').addEventListener('submit', (e) => { e.preventDefault(); startGame(e.target); });
  // Ces fenêtres ne remplacent jamais le résultat d'une donne : il est modal, la barre n'est pas cliquable
  $('btn-last').onclick = showLast;
  $('btn-scores').onclick = () => { if (G) showScores(); };
  $('btn-rules').onclick = showRules;
  $('btn-new').onclick = () => showStart(!!G);
  window.addEventListener('resize', () => { if (G) layoutHand(); });

  $('btn-last').disabled = true;
  G = load();
  if (G) { view = { picked: [], say: [], showcase: null, pause: false }; loop(); } else showStart(false);
})();
