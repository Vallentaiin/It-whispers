'use strict';
/* Правила ничего не знают о DOM, времени анимаций и хранилище. */
const Voyage = (() => {
  const SUITS = ['♠', '♥', '♦', '♣'];
  const FACES = ['В', 'Д', 'К', 'Т'];
  const JOKERS = ['J1', 'J2'];
  const small = SUITS.flatMap((s) => Array.from({ length: 9 }, (_, i) => s + (i + 2)));
  const large = SUITS.flatMap((s) => FACES.map((f) => s + f)).concat(JOKERS);
  const last = large.length - JOKERS.length;
  const sum = (dice) => dice.reduce((a, b) => a + b, 0);
  const active = (s) => s.pages.at(-1);
  const visited = (s) => s.pages.map((p) => p.port);
  const lost = (s) => s.pages.flatMap((p) => p.losses.map((l) => l.port));
  const free = (s) => {
    const taken = new Set(lost(s));
    if (s.phase === 'doom') taken.add(active(s).port);
    return Array.from({ length: 31 }, (_, i) => 6 + i).filter((id) => !taken.has(id));
  };
  function shuffle(cards, rng) {
    const deck = [...cards];
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return deck;
  }
  // Число упорядоченных исходов для каждой суммы. Выбор среди допустимых
  // исходов равносилен перебросам до первого свободного порта.
  const ways = [[1]];
  for (let n = 1; n <= 6; n++) {
    const counts = Array(n * 6 + 1).fill(0);
    ways[n - 1].forEach((w, t) => {
      for (let d = 1; d <= 6; d++) counts[t + d] += w;
    });
    ways.push(counts);
  }
  function roll(ports, rng) {
    const dice = [];
    let total = 0;
    for (let n = 5; n >= 0; n--) {
      const weights = [1, 2, 3, 4, 5, 6].map((d) =>
        ports.reduce((w, t) => w + (ways[n][t - total - d] || 0), 0),
      );
      let choice = Math.floor(rng() * sum(weights));
      const value = weights.findIndex((w) => (choice -= w) < 0) + 1;
      if (!value) throw Error('Нет доступного исхода');
      total += value;
      dice.push(value);
    }
    return dice;
  }
  function create(rng = Math.random) {
    // Каждому джокеру нужна своя речь и ещё один переход до финала.
    const marked = shuffle(
      Array.from({ length: last - 1 }, (_, i) => i),
      rng,
    ).slice(0, 2);
    const deck = shuffle(large.slice(0, last), rng).flatMap((card, i) =>
      marked.includes(i) ? [JOKERS[marked.indexOf(i)], card] : [card],
    );
    return { version: 2, phase: 'roll', small: shuffle(small, rng), large: deck, pages: [] };
  }
  function recordLoss(s, entry) {
    if (s.phase !== 'doom' || !free(s).includes(entry.port)) throw Error('Этот порт недоступен');
    active(s).losses.push(entry);
    s.phase = 'loss';
  }
  function next(s, action, rng = Math.random) {
    if (action !== s.phase || s.phase === 'end') throw Error('Ход уже сделан');
    const page = active(s);
    switch (action) {
      case 'roll': {
        const dice = roll(free(s), rng);
        s.pages.push({
          dice,
          port: sum(dice),
          cards: page ? [page.cards[2]] : [],
          face: null,
          jokers: [],
          text: '',
          losses: [],
        });
        s.phase = 'small';
        break;
      }
      case 'small':
        page.cards.push(...s.small.splice(0, 3 - page.cards.length));
        s.phase = 'large';
        break;
      case 'large': {
        const card = s.large.shift();
        if (JOKERS.includes(card)) page.jokers.push(card);
        else page.face = card;
        s.phase = page.face ? 'write' : 'large';
        break;
      }
      case 'write':
        if (!page.text.trim()) throw Error('Запишите пророчество');
        s.phase = page.jokers.length ? 'doom' : after(s);
        break;
      case 'doom': {
        const dice = roll(free(s), rng);
        recordLoss(s, { port: sum(dice), dice, text: '' });
        break;
      }
      case 'loss':
        if (!page.losses.at(-1).text.trim()) throw Error('Оставьте запись о гибели порта');
        s.phase = after(s);
        break;
      default:
        throw Error('Неизвестный шаг');
    }
    return s;
  }
  function after(s) {
    return s.pages.length === last ? 'end' : 'roll';
  }
  function restore(json) {
    // Воспроизводим переходы до сохранённого шага, включая унаследованную карту.
    const s = JSON.parse(json);
    const invalid = () => {
      throw Error('Не удалось прочитать этот дневник');
    };
    if (![1, 2].includes(s.version) || !Array.isArray(s.pages) || s.pages.length > last) invalid();
    const validRoll = ({dice, port}) => Array.isArray(dice) && dice.length === 6 &&
      dice.every((d) => Number.isInteger(d) && d >= 1 && d <= 6) && sum(dice) === port;
    // В первой версии карта погибшего острова выбиралась вручную. Исторический бросок не придумываем.
    if (s.version === 1) {
      if (s.phase === 'choose') s.phase = 'doom';
      for (const p of s.pages) for (const l of p.losses) l.dice = null;
      s.version = 2;
    }
    const a = [],
      b = [];
    for (const [i, p] of s.pages.entries()) {
      if (
        !validRoll(p) ||
        typeof p.text !== 'string' ||
        !Array.isArray(p.cards) ||
        !Array.isArray(p.jokers) ||
        !p.jokers.every((j) => JOKERS.includes(j)) ||
        !Array.isArray(p.losses) ||
        p.losses.some((l) => typeof l.text !== 'string' || (l.dice !== null && !validRoll(l))) ||
        (i && p.cards[0] !== s.pages[i - 1].cards[2]) ||
        (p.face !== null && !FACES.includes(p.face[1]))
      )
        invalid();
      a.push(...p.cards.slice(i ? 1 : 0));
      b.push(...p.jokers);
      if (p.face) b.push(p.face);
    }
    const same = (x, y) => x.length === y.length && y.every((c) => x.includes(c));
    if (
      !Array.isArray(s.small) ||
      !Array.isArray(s.large) ||
      !same(a.concat(s.small), small) ||
      !same(b.concat(s.large), large) ||
      [...b, ...s.large].some(
        (c, i, all) => JOKERS.includes(c) && (i >= large.length - 2 || JOKERS.includes(all[i + 1])),
      )
    )
      invalid();
    const check = { phase: 'roll', small: a.concat(s.small), large: b.concat(s.large), pages: [] };
    for (const [i, p] of s.pages.entries()) {
      if (check.phase !== 'roll' || !free(check).includes(p.port)) invalid();
      const incomplete = i === s.pages.length - 1;
      const q = {
        port: p.port,
        cards: i ? [active(check).cards[2]] : [],
        jokers: [],
        face: null,
        losses: [],
        text: p.text,
      };
      check.pages.push(q);
      check.phase = 'small';
      if (p.cards.length === 3) next(check, 'small');
      if (!same(q.cards, p.cards)) invalid();
      if (p.jokers.length) next(check, 'large');
      if (p.face) next(check, 'large');
      if (q.face !== p.face || !same(q.jokers, p.jokers)) invalid();
      if (check.phase === 'write' && (!incomplete || s.phase !== 'write')) next(check, 'write');
      for (const [j, l] of p.losses.entries()) {
        recordLoss(check, l);
        if (!incomplete || j !== p.losses.length - 1 || s.phase !== 'loss') next(check, 'loss');
      }
    }
    if (check.phase !== s.phase) invalid();
    return s;
  }
  return { create, next, restore, active, visited, lost, free, last, SUITS, FACES, JOKERS, roll };
})();
if (typeof module !== 'undefined') module.exports = Voyage;
