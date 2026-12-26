// Illustrations des atouts, sur les thèmes traditionnels du tarot français :
// folies, âges de la vie, heures du jour, éléments, loisirs, saisons.
// Une scène occupe un cadre de 86 × 57 ; la carte la montre deux fois, tête-bêche.
(function (root) {
  const INK = '#2b2230', SKIN = '#f3cfae';
  const RED = '#b5433a', BLUE = '#3f6590', GREEN = '#5d8453', GOLD = '#dba83f', PLUM = '#7a4a6b', BROWN = '#7b5a3c', CREAM = '#f4ead0', GREY = '#8d8f98';

  const p = (d, fill, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;
  const line = (d, color = INK, w = 1) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}"/>`;
  const dot = (x, y, r, fill, extra = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${extra}/>`;
  const box = (x, y, w, h, fill, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${extra}/>`;
  const at = (x, y, s, art, flip) => `<g transform="translate(${x} ${y}) scale(${flip ? -s : s} ${s})">${art}</g>`;
  const land = (sky, ground, y = 44) => box(0, 0, 86, 57, sky, 'stroke="none"') + p(`M-2 ${y + 2}Q24 ${y - 4} 46 ${y + 1}T88 ${y}V60H-2Z`, ground);
  const room = (wall, floor, y = 44) => box(0, 0, 86, 57, wall, 'stroke="none"') + box(-2, y, 90, 20, floor);

  // Personnages : pieds au point (0, 0), 36 à 40 de haut
  const arm = (d, color) => (d ? line(d, INK, 3.6) + line(d, color, 2.2) : '');
  const man = (coat, { hat = 'haut', arms = '', legs = '#4a4350' } = {}) =>
    line('M-2.5 -14L-3.5 -1M2.500 -14L3.500 -1', legs, 3.4) + line('M-5.500 -.5H-2M2 -.5H5.500', INK, 1.8)
    + p('M-5 -27Q0 -30 5 -27L6 -11H-6Z', coat) + dot(0, -31.500, 3.600, SKIN) + arm(arms, coat)
    + ({ haut: p('M-3 -34V-41H3V-34Z', INK) + line('M-5.500 -34H5.500', INK, 1.600), paille: p('M-3 -34V-37H3V-34Z', GOLD) + line('M-6 -34H6', GOLD, 1.800), casquette: p('M-4 -33Q-3 -38 4 -34L7 -33Z', BROWN), nu: p('M-3.800 -31Q-4 -36 0 -36 4 -36 3.800 -32 1 -34 -3.800 -31Z', BROWN), blanc: p('M-3.800 -31Q-4 -36 0 -36 4 -36 3.800 -32 1 -34 -3.800 -31Z', '#eee') }[hat] || '');
  const woman = (dress, { hat = 'chignon', arms = '', top = dress } = {}) =>
    p('M-3 -20Q-5 -8 -10 0H10Q5 -8 3 -20Z', dress) + p('M-4 -27.500H4L3 -19H-3Z', top) + dot(0, -31, 3.500, SKIN) + arm(arms, top)
    + ({ chignon: p('M-3.700 -30Q-4 -35.500 0 -35.500 4 -35.500 3.700 -31 0 -34 -3.700 -30Z', BROWN) + dot(-1, -36.500, 2, BROWN), chapeau: p('M-3.500 -34Q0 -39 3.500 -34Z', RED) + line('M-7 -33.500Q0 -35.500 7 -33.500', RED, 1.800), blanc: p('M-4 -30Q-4 -36 0 -36 4 -36 4 -30 0 -34 -4 -30Z', '#eee') }[hat] || '');

  const tree = (color) => box(-1.500, -14, 3, 14, BROWN) + p('M0 -36Q9 -36 9 -28 14 -24 9 -18 4 -11 0 -14 -5 -11 -9 -18 -14 -24 -9 -28 -9 -36 0 -36Z', color);
  const bare = line('M0 0V-18M0 -10L-7 -20M0 -13L7 -24M0 -18L-3 -28M0 -18L3 -27', BROWN, 1.600);
  const house = (wall, roof) => box(-9, -13, 18, 13, wall) + p('M-11 -13L0 -22 11 -13Z', roof) + box(-2, -7, 4, 7, BROWN) + box(4, -9, 3, 3, CREAM);
  const cloud = p('M-9 0Q-12 -5 -6 -6 -4 -11 2 -8 8 -9 8 -4 12 0 7 0Z', '#fff');
  const sun = (x, y, r, color = GOLD) => dot(x, y, r, color) + Array.from({ length: 12 }, (_, i) => {
    const a = i * Math.PI / 6, c = Math.cos(a), s = Math.sin(a), f = (v) => v.toFixed(1);
    return line(`M${f(x + c * (r + 2))} ${f(y + s * (r + 2))}L${f(x + c * (r + 5))} ${f(y + s * (r + 5))}`, color, 1.200);
  }).join('');
  const dots = (list, r, fill) => list.map(([x, y]) => dot(x, y, r, fill, 'stroke="none"')).join('');
  const horse = p('M-15 -17Q-6 -21 6 -18L12 -28 17 -27 21 -21 18 -19 14 -20 11 -11 11 0H8L7 -10H-7L-9 0H-12L-12 -10 -16 -14 -19 -5 -18 -14Z', BROWN);
  const jester = (a, b, arms) => line('M-2.500 -14L-4 -1M2.500 -14L4 -1', a, 3.400) + p('M-5 -27H5L7 -11 3.500 -14 0 -10 -3.500 -14 -7 -11Z', b) + p('M0 -28V-10L3.500 -14 7 -11 5 -27Z', a)
    + dot(0, -31, 3.500, SKIN) + arm(arms, b) + p('M-4 -32Q-9 -42 -12 -34 -8 -36 -4 -32Q0 -46 4 -32 8 -36 12 -34 9 -42 4 -32Z', a) + dots([[-12, -33], [12, -33], [0, -40]], 1.500, GOLD);
  const table = (y = 0) => p(`M-14 ${y - 13}H14V${y - 10}H-14Z`, BROWN) + line(`M-11 ${y - 10}V${y}M11 ${y - 10}V${y}`, BROWN, 1.800);

  const SCENES = {
    1: () => room('#ead9b5', '#b98f63') + p('M-2 -2H18Q16 24 5 34H-2ZM88 -2H68Q70 24 81 34H88Z', RED) // la folie d'un seul
      + at(43, 50, 1.150, jester(RED, GOLD, 'M-4 -25L-13 -31M4 -25L13 -31')) + dots([[27, 9], [22, 18], [59, 9], [64, 18]], 2.200, BLUE),
    2: () => land('#dcebee', '#a9c088') + at(74, 46, 0.900, tree(GREEN)) // l'enfance
      + at(24, 50, 0.720, woman(RED, { arms: 'M3 -25L14 -22' })) + line('M35 34A9 9 0 1 0 35.100 34', GOLD, 1.800)
      + at(55, 50, 0.700, man(BLUE, { hat: 'paille', arms: 'M4 -25L12 -34' })) + line('M63 26Q68 18 64 12', INK, 0.700) + p('M64 13L58 6 64 1 70 6Z', GOLD),
    3: () => land('#e6e3cf', '#9bb57c') + at(12, 46, 1, tree(GREEN)) + at(76, 45, 0.900, tree('#7d9a5a')) // la jeunesse
      + at(37, 50, 1, man(BLUE, { hat: 'paille', arms: 'M4 -25L12 -21' })) + at(54, 50, 1, woman('#d98a94', { arms: 'M-3 -25L-6 -20', hat: 'chapeau' })) + dots([[24, 50], [30, 53], [66, 51]], 1.500, RED),
    4: () => room('#e3d3b4', '#a87c58') + box(8, 7, 15, 20, '#bcd8e2') + line('M15.500 7V27M8 17H23') // la maturité
      + at(35, 51, 1, man(BROWN, { hat: 'nu', arms: 'M4 -25L10 -18' })) + at(54, 51, 1, woman(GREEN, { arms: 'M-3 -25L-8 -18' })) + at(45, 52, 0.560, man(RED, { hat: 'nu' }))
      + box(66, 13, 14, 32, BROWN) + line('M66 23H80M66 33H80'),
    5: () => room('#d9c9b6', '#93705a') + box(62, 16, 20, 29, GREY) + box(66, 25, 12, 20, INK) + p('M68 45Q67 37 72 32 77 38 76 45Z', '#e07a35') // la vieillesse
      + at(27, 51, 0.960, man('#5a5f74', { hat: 'blanc', arms: 'M4 -25L10 -17' })) + line('M37 34V51', BROWN, 1.600)
      + at(48, 51, 0.940, woman(PLUM, { hat: 'blanc', arms: 'M3 -25L8 -18' })) + dot(15, 14, 6, CREAM) + line('M15 10V14L18 15'),
    6: () => land('#f6dcb2', '#b7c27f', 40) + sun(66, 32, 8, '#eda24a') + p('M44 41Q66 34 90 41V60H44Z', '#a4b56d') + at(17, 41, 0.900, house(CREAM, RED)) // le matin
      + at(41, 51, 0.950, man(BLUE, { hat: 'paille', arms: 'M4 -25L10 -19' })) + line('M52 18L49 50', BROWN, 1.400) + at(66, 52, 0.450, p('M-9 -6Q-9 -16 2 -15L6 -22 11 -20 9 -10Q6 -4 -2 -4ZM-9 -8L-17 -17 -13 -4Z', RED) + line('M0 -4V0M3 -4V0', GOLD, 2)),
    7: () => land('#bfe0ee', '#9dbb72') + sun(72, 11, 5) + at(28, 14, 0.900, cloud) + at(13, 46, 1.050, tree(GREEN)) // l'après-midi
      + p('M26 51L34 43H64L58 51Z', CREAM) + line('M37 47H56M45 43L41 51', RED, 0.900) + at(40, 47, 0.640, woman('#d98a94', { hat: 'chapeau' })) + at(58, 47, 0.680, man(BROWN, { hat: 'paille', arms: 'M-4 -25L-13 -20' })) + dots([[48, 46], [51, 47]], 1.600, RED),
    8: () => land('#e59a63', '#6f6a55', 41) + dot(44, 40, 11, '#f3c55c') + p('M-2 42Q24 36 46 41T88 40V60H-2Z', '#6f6a55') + at(75, 43, 0.900, house('#b98a68', '#6d3b3b')) // le soir
      + at(22, 50, 0.720, horse) + p('M-2 34H9V46H-2Z', BROWN) + dot(4, 47, 4.500, CREAM) + line('M4 43V51M0 47H8') + at(53, 51, 0.920, man(PLUM, { hat: 'casquette', arms: 'M4 -25L9 -18' })),
    9: () => land('#26335c', '#1d2a3e', 45) + dot(68, 12, 7, CREAM) + dot(71.500, 10, 6, '#26335c', 'stroke="none"') + dots([[10, 8], [22, 14], [36, 6], [48, 13], [80, 24], [56, 5]], 0.900, CREAM) // la nuit
      + at(15, 47, 1, house('#4d5576', '#33284a')) + box(19, 38, 3, 3, GOLD) + line('M58 50V24', GREY, 1.800) + p('M54 24L55.500 17H60.500L62 24Z', GOLD) + at(40, 52, 0.980, man('#5b4a78', { arms: 'M4 -25L11 -23' })) + p('M49 29H54V35H49Z', GOLD),
    12: () => room('#f0dcc2', '#c39a6b') + line('M4 6Q22 16 43 6 64 16 82 6', RED, 1.600) + dots([[15, 11], [30, 11], [56, 11], [71, 11]], 2.200, GOLD) // la danse
      + at(36, 51, 1, man(INK, { hat: 'nu', arms: 'M4 -25L12 -28', legs: '#4a4350' })) + at(51, 51, 1, woman(RED, { arms: 'M-3 -25L-3 -29' }))
      + at(14, 51, 0.760, woman(BLUE, { arms: 'M3 -25L10 -30' })) + at(73, 51, 0.800, man(GREEN, { hat: 'nu', arms: 'M-4 -25L-12 -30' })),
    13: () => land('#e4e2d4', '#c5b594', 46) + box(44, 8, 42, 38, '#cfa777') + box(50, 23, 26, 17, '#cfe3e8') + [0, 1, 2, 3, 4, 5].map((i) => p(`M${47 + i * 6} 13H${53 + i * 6}L${52 + i * 6} 22H${46 + i * 6}Z`, i % 2 ? CREAM : RED)).join('') // les achats
      + p('M54 40Q54 31 59 31T64 40Z', PLUM) + dot(70, 36, 4, GOLD) + at(18, 52, 1, woman(GREEN, { hat: 'chapeau', arms: 'M3 -25L8 -16' })) + p('M22 36H30L29 43H23Z', GOLD) + at(38, 52, 0.980, man(BLUE, { arms: 'M4 -25L12 -26' })),
    14: () => land('#cfe6ee', '#94b56c') + at(74, 14, 0.800, cloud) + at(9, 45, 0.900, tree(GREEN)) // le plein air
      + dot(33, 45, 8, 'none', 'stroke-width="1.6"') + dot(59, 45, 8, 'none', 'stroke-width="1.6"') + line('M33 45L41 33H54L59 45 46 45 41 33M54 33L52 28H57M46 45L54 33M41 33L40 29', RED, 1.600)
      + at(43, 43, 0.780, line('M0 -12L4 -5 1 1', '#4a4350', 3) + p('M-4 -14L4 -27 9 -23 3 -10Z', BLUE) + arm('M6 -24L14 -19', BLUE) + dot(9, -29, 3.500, SKIN) + p('M5 -31Q8 -36 13 -31L16 -31Z', BROWN)),
    15: () => room('#dfd6c4', '#a9845f') + box(8, 6, 15, 12, GOLD) + box(10, 8, 11, 8, '#9fc4d4') + box(69, 5, 11, 15, GOLD) + box(71, 7, 7, 11, '#c9867c') // les arts
      + line('M50 50L56 14L62 50M56 30V48', BROWN, 1.600) + box(46, 17, 20, 17, CREAM) + p('M47 33L53 25 58 30 61 27 65 33Z', GREEN, 'stroke="none"') + dot(61, 21, 1.800, GOLD)
      + at(33, 51, 1, man(PLUM, { hat: 'casquette', arms: 'M4 -25L13 -27' })) + dot(26, 34, 3.500, BROWN) + dots([[25, 33], [27, 35]], 0.900, GOLD),
    16: () => land('#d5ebee', '#a3c66f') + at(73, 46, 1, tree('#efb3bd')) + at(14, 45, 0.900, tree('#f3c7cd')) // le printemps
      + at(42, 51, 1, woman('#e6c34f', { hat: 'chapeau', arms: 'M3 -25L11 -21' })) + dots([[53, 29], [56, 27], [55, 31]], 2, RED) + dots([[24, 51], [31, 54], [61, 52], [67, 54], [79, 52], [8, 53]], 1.500, '#e07a92') + p('M30 16Q33 10 35 15 38 10 40 16 36 20 35 16 33 21 30 16Z', GOLD),
    17: () => land('#f3e3a8', '#dcae48') + sun(70, 12, 6, '#e58a35') + [6, 16, 76].map((x) => at(x, 48, 0.800, p('M-6 0L-2 -12 -6 -22 0 -19 6 -22 2 -12 6 0Z', GOLD) + line('M-3 -12H3', BROWN, 1.600))).join('') // l'été
      + at(37, 51, 1, man(CREAM, { hat: 'paille', arms: 'M4 -25L12 -20', legs: BLUE })) + line('M44 42L54 20Q66 18 70 26', INK, 1.300) + at(58, 52, 0.900, woman(BLUE, { hat: 'chapeau', arms: 'M-3 -25L-8 -20', top: CREAM })),
    18: () => land('#eedcbc', '#b98d50') + at(12, 46, 1, tree('#cf7a35')) + at(75, 46, 0.950, tree('#b5523a')) // l'automne
      + p('M44 40H64L62 52H46Z', BROWN) + line('M45 45H63') + dots([[48, 38], [52, 37], [56, 38], [60, 38], [54, 34], [50, 35], [58, 35]], 2.300, PLUM) + at(33, 51, 1, woman(GREEN, { arms: 'M3 -25L13 -18', top: CREAM })) + dots([[22, 53], [68, 52], [73, 54], [26, 24], [64, 20]], 1.400, '#cf7a35'),
    19: () => land('#d3dde6', '#f7f8fa') + at(12, 46, 1, bare) + at(76, 47, 0.900, house(CREAM, '#f7f8fa')) + dots([[7, 9], [22, 6], [34, 14], [46, 7], [60, 12], [80, 8], [28, 24], [55, 24], [70, 18]], 1.200, '#fff') // l'hiver
      + at(33, 51, 1, man(RED, { hat: 'casquette', arms: 'M4 -25L11 -22' })) + dot(54, 45, 6.500, '#fff') + dot(54, 35, 4.500, '#fff') + p('M51 31V26H57V31Z', INK) + line('M54 35H60', '#e58a35', 1.500) + dots([[52.500, 34], [55.500, 34]], 0.600, INK),
    20: () => room('#5f7f68', '#8a6243') + dot(43, 6, 5, GOLD) + line('M43 -2V2') // le jeu
      + at(21, 52, 0.960, man(BLUE, { hat: 'nu', arms: 'M4 -25L12 -20' })) + at(65, 52, 0.960, woman(RED, { arms: 'M-3 -25L-11 -20' })) + at(43, 44, 0.900, man(BROWN, { hat: 'haut' })) + at(43, 53, 1.050, table())
      + box(32, 32, 4, 6, CREAM, 'transform="rotate(-14 34 35)"') + box(50, 32, 4, 6, CREAM, 'transform="rotate(14 52 35)"') + box(40, 37, 6, 3, CREAM),
    21: () => land('#4a2c58', '#36203f', 46) + [[14, 12, GOLD], [72, 11, '#e98a6a'], [44, 7, '#a9d3e0']].map(([x, y, c]) => sun(x, y, 1.500, c)).join('') // la folie de tous
      + line('M0 21Q22 30 43 21 64 30 86 21', GOLD, 1) + dots([[11, 24], [22, 26], [33, 24], [54, 24], [65, 26], [76, 24]], 1.700, RED)
      + at(16, 53, 0.720, woman(GOLD, { arms: 'M3 -25L11 -32M-3 -25L-10 -30' })) + at(33, 53, 0.740, jester(BLUE, CREAM, 'M-4 -25L-11 -31M4 -25L11 -31')) + at(52, 53, 0.720, woman(RED, { arms: 'M3 -25L10 -32M-3 -25L-9 -31' })) + at(70, 53, 0.740, jester(RED, GOLD, 'M-4 -25L-11 -31M4 -25L11 -31')),
  };
  // Deux éléments par carte : une moitié chacun
  const earth = () => land('#d9e6d2', '#a4794f', 40) + line('M2 48Q30 43 84 48M2 53Q30 48 84 53', '#7d5937', 1) + at(56, 49, 0.880, horse, true) + at(20, 51, 0.950, man(BLUE, { hat: 'paille', arms: 'M4 -25L12 -17' })) + line('M31 34L36 47 26 50', BROWN, 2) + line('M34 40L47 36', BROWN, 1.200);
  const air = () => box(0, 0, 86, 57, '#b9ddec', 'stroke="none"') + at(14, 18, 0.900, cloud) + at(72, 42, 1, cloud) + p('M43 5Q60 5 60 21 59 30 48 38H38Q27 30 26 21 26 5 43 5Z', RED) + p('M43 5Q50 8 50 21 49 31 45 38H41Q37 31 36 21 36 8 43 5Z', GOLD) + line('M39 38L40 44M47 38L46 44') + box(39, 44, 8, 6, BROWN) + line('M12 40Q15 36 18 40 21 36 24 40M66 14Q69 10 72 14 75 10 78 14');
  const water = () => land('#cfe5ec', '#4f87a6', 36) + p('M22 40H62L55 49H29Z', BROWN) + p('M41 38V7L60 35H41Z', CREAM) + p('M39 38V12L25 35H39Z', RED) + line('M2 44Q7 41 12 44T22 44M64 46Q69 43 74 46T84 46M8 53Q13 50 18 53T28 53M54 54Q59 51 64 54T74 54', '#dcecf2', 1.200);
  const fire = () => room('#8a4b3a', '#4b3430') + p('M50 45V22Q50 12 64 12T78 22V45Z', INK) + p('M54 45Q51 34 58 29 58 35 62 33 60 24 67 19 66 28 71 32 76 37 73 45Z', '#ea8a33') + p('M60 45Q58 38 63 35 65 39 68 37 71 42 68 45Z', '#f7d25a') + at(25, 51, 1, man(BROWN, { hat: 'nu', arms: 'M4 -25L13 -29' })) + line('M35 26L41 17', INK, 1.600) + p('M37 14L45 18 43 22 35 18Z', GREY) + p('M33 43H48L45 46H43V51H38V46H36Z', GREY);

  const half = (scene, turned) => {
    const art = `<svg x="7" y="33" width="86" height="57" viewBox="0 0 86 57"><g stroke="${INK}" stroke-width=".7" stroke-linejoin="round" stroke-linecap="round">${scene()}</g></svg>`;
    return turned ? `<g transform="rotate(180 50 90)">${art}</g>` : art;
  };
  const label = (n, x) => `<text x="${x}" y="27" text-anchor="middle" font-size="24" font-weight="700" font-family="Georgia, serif"${n > 9 ? ' textLength="25" lengthAdjust="spacingAndGlyphs"' : ''}>${n}</text>`;

  function trump(n) {
    const [top, bottom] = n === 10 ? [earth, air] : n === 11 ? [water, fire] : [SCENES[n], SCENES[n]];
    const numbers = label(n, 18) + label(n, 82);
    return `<g fill="${INK}">${numbers}<g transform="rotate(180 50 90)">${numbers}</g></g>${half(top)}${half(bottom, true)}`
      + `<rect x="7" y="33" width="86" height="114" fill="none" stroke="${INK}" stroke-width="1.4"/><path d="M7 90H93" stroke="${INK}" stroke-width="1.4"/>`;
  }

  // L'Excuse : le musicien ambulant et son luth
  function excuse() {
    const star = `<text x="6" y="26" font-size="25" font-weight="700" font-family="Georgia, serif" fill="${RED}">★</text>`;
    const lute = p('M-9 4Q-15 -5 -6 -9 2 -11 4 -3 3 7 -9 4Z', GOLD) + dot(-5, -3, 2, INK) + line('M3 -6L17 -14', BROWN, 2.600) + line('M15 -17L20 -13', INK, 2);
    return `${star}<g transform="rotate(180 50 90)">${star}</g><svg x="7" y="33" width="86" height="114" viewBox="0 0 86 114"><g stroke="${INK}" stroke-width=".7" stroke-linejoin="round" stroke-linecap="round">`
      + box(0, 0, 86, 114, '#e9dfc2', 'stroke="none"') + p('M-2 88Q30 78 88 90V116H-2Z', '#a9bb7c') + at(70, 88, 0.700, house(CREAM, RED)) + at(13, 88, 0.900, tree(GREEN))
      + at(42, 104, 2.050, jester(RED, BLUE, '')) + at(42, 66, 1.450, lute) + `<g transform="translate(42 104) scale(2.05)">${arm('M-4 -25L-9 -19 -3 -17', BLUE)}${arm('M4 -25L10 -21', RED)}</g>`
      + line('M40 42.500Q42 45 44.500 42.500', INK, 1) + dots([[39.500, 38.500], [45, 38.500]], 0.900, INK) + '</g></svg>'
      + `<rect x="7" y="33" width="86" height="114" fill="none" stroke="${INK}" stroke-width="1.4"/><text x="62" y="25" text-anchor="middle" font-size="17" font-style="italic" font-family="Georgia, serif" fill="${INK}">Excuse</text>`;
  }

  root.TarotArt = { trump, excuse };
})(typeof self !== 'undefined' ? self : this);
